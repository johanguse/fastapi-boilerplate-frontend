import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { KeyRound, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod/v4'
import { PasswordInput } from '@/components/password-input'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { PasswordStrength } from '@/features/auth/components/password-strength'
import { useAuthTurnstile } from '@/features/auth/turnstile'
import { authApi } from '@/lib/api'

type ResetPasswordFormProps = {
  readonly token: string
}

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const turnstile = useAuthTurnstile()
  const [tokenExpired, setTokenExpired] = useState(false)

  const formSchema = z
    .object({
      password: z
        .string()
        .min(8, {
          message: t(
            'auth.passwordMinLength',
            'Password must be at least 8 characters'
          ),
        })
        .max(100, {
          message: t(
            'auth.passwordMaxLength',
            'Password must be less than 100 characters'
          ),
        }),
      confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t('auth.passwordsDoNotMatch', 'Passwords do not match'),
      path: ['confirmPassword'],
    })

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  })

  const passwordValue = form.watch('password')

  const resetMutation = useMutation({
    mutationFn: (password: string) =>
      authApi.resetPassword(token, password, turnstile.token),
    onSuccess: () => {
      turnstile.reset()
      toast.success(
        t(
          'auth.resetPasswordSuccess',
          'Password reset successfully! You can now sign in with your new password.'
        )
      )
      navigate({ to: '/sign-in', replace: true })
    },
    onError: (error: unknown) => {
      turnstile.reset()
      const axiosError = error as {
        response?: {
          status?: number
          data?: {
            detail?: { error?: string; message?: string } | string
            error?: string
            message?: string
          }
        }
        message?: string
      }

      const detail = axiosError.response?.data?.detail
      const code =
        (typeof detail === 'object' ? detail?.error : undefined) ||
        axiosError.response?.data?.error
      const isBadToken =
        code === 'RESET_PASSWORD_BAD_TOKEN' ||
        axiosError.response?.status === 400

      if (isBadToken) {
        setTokenExpired(true)
        return
      }

      const message =
        (typeof detail === 'object' ? detail?.message : detail) ||
        axiosError.response?.data?.message ||
        axiosError.message ||
        t(
          'auth.resetPasswordError',
          'Failed to reset password. The link may have expired. Please request a new one.'
        )

      form.setError('root', { type: 'manual', message })
      toast.error(message)
    },
  })

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit((data) =>
          resetMutation.mutate(data.password)
        )}
        className='grid gap-4'
      >
        {tokenExpired && (
          <div
            role='alert'
            className='space-y-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm'
          >
            <p className='font-medium text-destructive'>
              {t(
                'auth.resetPasswordExpired',
                'This password reset link is invalid or has expired.'
              )}
            </p>
            <Button asChild size='sm' variant='outline'>
              <Link to='/forgot-password'>
                {t('auth.requestNewResetLink', 'Request a new reset link')}
              </Link>
            </Button>
          </div>
        )}

        {form.formState.errors.root && (
          <div
            role='alert'
            className='rounded-md border border-destructive/40 bg-destructive/10 p-3'
          >
            <p className='font-medium text-destructive text-sm'>
              {form.formState.errors.root.message}
            </p>
          </div>
        )}

        <FormField
          control={form.control}
          name='password'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.newPassword', 'New Password')}</FormLabel>
              <FormControl>
                <PasswordInput
                  autoComplete='new-password'
                  placeholder={t(
                    'auth.newPasswordPlaceholder',
                    'Enter your new password'
                  )}
                  {...field}
                />
              </FormControl>
              <PasswordStrength password={passwordValue} />
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='confirmPassword'
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                {t('auth.confirmPassword', 'Confirm Password')}
              </FormLabel>
              <FormControl>
                <PasswordInput
                  autoComplete='new-password'
                  placeholder={t(
                    'auth.confirmPasswordPlaceholder',
                    'Confirm your new password'
                  )}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {turnstile.widget}

        <Button
          type='submit'
          className='mt-1'
          disabled={resetMutation.isPending || !turnstile.ready}
        >
          {resetMutation.isPending ? (
            <>
              <Loader2 className='mr-2 h-4 w-4 animate-spin' />
              {t('auth.resettingPassword', 'Resetting...')}
            </>
          ) : (
            <>
              <KeyRound className='mr-2 h-4 w-4' />
              {t('auth.resetPasswordButton', 'Reset Password')}
            </>
          )}
        </Button>
      </form>
    </Form>
  )
}
