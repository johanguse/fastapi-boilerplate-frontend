import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link2, Loader2, Unlink } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { authApi } from '@/lib/api'

function formatProviderName(provider: string): string {
  if (provider.toLowerCase() === 'github') return 'GitHub'
  return provider.charAt(0).toUpperCase() + provider.slice(1)
}

export function ConnectedAccounts() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['auth', 'oauth', 'connected'],
    queryFn: () => authApi.getConnectedOAuthAccounts(),
    retry: false,
  })

  const accounts = (data?.connected ?? []).filter((entry) => entry.connected)
  const hasPassword = data?.has_password ?? true
  const canDisconnect = hasPassword || accounts.length > 1

  const unlinkMutation = useMutation({
    mutationFn: (provider: string) => authApi.unlinkOAuthAccount(provider),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['auth', 'oauth', 'connected'],
      })
      toast.success(
        t(
          'settings.security.accountDisconnected',
          'Account disconnected successfully.'
        )
      )
    },
    onError: (error: unknown) => {
      const axiosError = error as {
        response?: { data?: { detail?: { message?: string } | string } }
        message?: string
      }
      const detail = axiosError.response?.data?.detail
      const message =
        (typeof detail === 'object' ? detail?.message : detail) ||
        axiosError.message ||
        t(
          'settings.security.disconnectError',
          'Could not disconnect this account.'
        )
      toast.error(message)
    },
  })

  if (isLoading) {
    return (
      <div className='space-y-2'>
        <Skeleton className='h-14 w-full rounded-lg' />
      </div>
    )
  }

  if (accounts.length === 0) {
    return (
      <div className='rounded-lg border border-dashed p-4 text-muted-foreground text-sm'>
        {t(
          'settings.security.noConnectedAccounts',
          'No social accounts are currently linked to your profile.'
        )}
      </div>
    )
  }

  return (
    <div className='space-y-2.5'>
      {accounts.map((account) => (
        <div
          key={account.provider}
          className='flex items-center justify-between gap-3 rounded-lg border p-3.5'
        >
          <div className='flex items-center gap-3'>
            <div className='flex size-9 items-center justify-center rounded-md bg-muted'>
              <Link2 className='size-4 text-muted-foreground' />
            </div>
            <div className='flex items-center gap-2'>
              <p className='font-medium text-sm'>
                {formatProviderName(account.provider)}
              </p>
              <Badge variant='secondary' className='text-xs'>
                {t('settings.security.connected', 'Connected')}
              </Badge>
            </div>
          </div>
          <Button
            type='button'
            variant='outline'
            size='sm'
            disabled={unlinkMutation.isPending || !canDisconnect}
            title={
              canDisconnect
                ? undefined
                : t(
                    'settings.security.cannotDisconnectLastMethod',
                    'Set a password before disconnecting your only sign-in provider.'
                  )
            }
            onClick={() => unlinkMutation.mutate(account.provider)}
          >
            {unlinkMutation.isPending ? (
              <Loader2 className='mr-1.5 size-3.5 animate-spin' />
            ) : (
              <Unlink className='mr-1.5 size-3.5' />
            )}
            {t('settings.security.disconnect', 'Disconnect')}
          </Button>
        </div>
      ))}
    </div>
  )
}
