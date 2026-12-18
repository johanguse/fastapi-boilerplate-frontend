import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowRight, Loader2, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod/v4'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { AuthStatusBadge } from '@/features/auth/components/auth-surface'
import { useAuthTurnstile } from '@/features/auth/turnstile'
import { authApi } from '@/lib/api'
import { cn } from '@/lib/utils'

export function ForgotPasswordForm({
  className,
  ...props
}: Readonly<React.HTMLAttributes<HTMLFormElement>>) {
  const { t } = useTranslation()
  const turnstile = useAuthTurnstile()
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null)

  const formSchema = z.object({
    email: z.email({
      error: (iss) =>
        iss.input === ''
          ? t('auth.forgotPasswordEmailRequired', 'Email is required')
          : t('auth.emailInvalid', 'Invalid email address'),
    }),
  })

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { email: '' },
  })

  const forgotMutation = useMutation({
    mutationFn: (email: string) =>
      authApi.forgotPassword(email, turnstile.token),
    onSuccess: (_res, email) => {
      turnstile.reset()
      setSubmittedEmail(email)
      form.reset()
    },
    onError: (error: unknown) => {
      turnstile.reset()
      const axiosError = error as {
        response?: { data?: { detail?: { message?: string } | string } }
        message?: string
      }
      const detail = axiosError.response?.data?.detail
      const message =
        (typeof detail === 'object' ? detail?.message : detail) ||
        axiosError.message ||
        t('common.error', 'An error occurred')
      toast.error(message)
    },
  })

  if (submittedEmail) {
    return (
      <div role='status' className='space-y-4 text-center'>
        <AuthStatusBadge tone='success'>
          <MailCheck className='size-6' aria-hidden='true' />
        </AuthStatusBadge>
        <div className='space-y-1.5'>
          <p className='font-medium text-foreground text-sm'>
            {t('auth.checkYourEmail', 'Check your email')}
          </p>
          <p className='text-muted-foreground text-sm'>
            {t(
              'auth.forgotPasswordConfirmation',
              'If an account exists for {{email}}, we sent a password reset link.',
              { email: submittedEmail }
            )}
          </p>
        </div>
        <div className='flex flex-col gap-2 pt-2'>
          <Button asChild>
            <Link to='/sign-in'>
              {t('auth.backToSignIn', 'Back to sign in')}
            </Link>
          </Button>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => setSubmittedEmail(null)}
          >
            {t('auth.tryAnotherEmail', 'Try another email')}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit((data) =>
          forgotMutation.mutate(data.email)
        )}
        className={cn('grid gap-3.5', className)}
        {...props}
      >
        <FormField
          control={form.control}
          name='email'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.email', 'Email')}</FormLabel>
              <FormControl>
                <Input
                  type='email'
                  inputMode='email'
                  autoComplete='email'
                  placeholder={t(
                    'auth.forgotPasswordEmailPlaceholder',
                    'Enter your email address'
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
          className='mt-1'
          disabled={forgotMutation.isPending || !turnstile.ready}
        >
          {t('auth.forgotPasswordContinue', 'Continue')}
          {forgotMutation.isPending ? (
            <Loader2 className='animate-spin' />
          ) : (
            <ArrowRight />
          )}
        </Button>
      </form>
    </Form>
  )
}
