import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string
      action: string
      size: 'flexible'
      'response-field': false
      callback: (token: string) => void
      'expired-callback': () => void
      'error-callback': () => void
    }
  ) => string
  remove: (id: string) => void
}

type TurnstileWindow = Window & {
  turnstile?: TurnstileApi
  onAppTurnstileLoad?: () => void
}

const scriptUrl =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onAppTurnstileLoad'
let scriptPromise: Promise<TurnstileApi> | undefined

function loadTurnstile() {
  scriptPromise ??= new Promise<TurnstileApi>((resolve, reject) => {
    const turnstileWindow = window as TurnstileWindow
    const script = document.createElement('script')
    const timeout = window.setTimeout(fail, 15000)
    function cleanup() {
      window.clearTimeout(timeout)
      delete turnstileWindow.onAppTurnstileLoad
      script.onerror = null
    }
    function fail() {
      cleanup()
      script.remove()
      reject(new Error('Turnstile did not load'))
    }
    turnstileWindow.onAppTurnstileLoad = () => {
      const turnstile = turnstileWindow.turnstile
      if (!turnstile) return fail()
      cleanup()
      resolve(turnstile)
    }
    script.src = scriptUrl
    script.referrerPolicy = 'no-referrer'
    script.async = true
    script.onerror = fail
    document.head.appendChild(script)
  }).catch((error: unknown) => {
    scriptPromise = undefined
    throw error
  })
  return scriptPromise
}

/**
 * End-to-end Cloudflare Turnstile hook for public auth forms.
 * Reads the public `siteKey` from `/api/v1/auth/turnstile` (or falls back to
 * `VITE_TURNSTILE_SITE_KEY`), renders the widget when configured, exposes the
 * challenge `token` to attach as `x-captcha-response`, and provides a retry UI.
 */
export function useAuthTurnstile() {
  const { t } = useTranslation()
  const envSiteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY as string) || null

  const config = useQuery({
    queryKey: ['auth', 'turnstile'],
    queryFn: async () => {
      try {
        const res = await api.get<{ siteKey: string | null }>('/auth/turnstile')
        return { siteKey: res.data?.siteKey ?? envSiteKey }
      } catch {
        // When backend is unreachable or does not expose /auth/turnstile,
        // fall back to the build-time env var (null = disabled in dev/tests).
        return { siteKey: envSiteKey }
      }
    },
    staleTime: 60_000,
    retry: false,
    initialData: envSiteKey ? undefined : { siteKey: null },
  })

  const siteKey = config.data?.siteKey ?? null
  const [container, setContainer] = useState<HTMLDivElement | null>(null)
  const [token, setToken] = useState<string>()
  const [failed, setFailed] = useState(false)
  const [generation, setGeneration] = useState(0)

  const reset = () => {
    setToken(undefined)
    setFailed(false)
    setGeneration((previous) => previous + 1)
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: Each submitted token requires a new widget challenge.
  useEffect(() => {
    if (!siteKey || !container) return
    let active = true
    let remove: (() => void) | undefined

    function onError() {
      if (!active) return
      setToken(undefined)
      setFailed(true)
    }

    void loadTurnstile()
      .then((turnstile) => {
        if (!active) return
        const id = turnstile.render(container, {
          sitekey: siteKey,
          action: 'auth',
          size: 'flexible',
          'response-field': false,
          callback: (value) => {
            if (!active) return
            setFailed(false)
            setToken(value)
          },
          'expired-callback': () => {
            if (active) setToken(undefined)
          },
          'error-callback': onError,
        })
        remove = () => turnstile.remove(id)
      })
      .catch(onError)

    return () => {
      active = false
      remove?.()
    }
  }, [siteKey, container, generation])

  const widget =
    siteKey === null ? null : (
      <div>
        <div ref={setContainer} />
        {failed && (
          <div
            role='status'
            className='mt-2 space-y-2 text-muted-foreground text-sm'
          >
            <p>
              {t(
                'auth.securityCheckUnavailable',
                'The security check did not load.'
              )}
            </p>
            <Button type='button' variant='outline' size='sm' onClick={reset}>
              {t('auth.securityCheckRetry', 'Retry security check')}
            </Button>
          </div>
        )}
      </div>
    )

  return {
    token,
    ready: siteKey === null || Boolean(siteKey && token),
    reset,
    widget,
  }
}
