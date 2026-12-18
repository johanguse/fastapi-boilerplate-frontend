import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Loader2, UserPlus } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { SocialLogin } from '@/components/auth/social-login'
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
import { Input } from '@/components/ui/input'
import { PasswordStrength } from '@/features/auth/components/password-strength'
import { useAuthTurnstile } from '@/features/auth/turnstile'
import { getRegisterSchema, type RegisterFormData } from '@/lib/auth'
import { safeRedirectPath } from '@/lib/auth-gate'
import { cn } from '@/lib/utils'
import { useAuth } from '@/stores/auth-store'

interface SignUpFormProps extends React.HTMLAttributes<HTMLFormElement> {
  readonly defaultEmail?: string
  readonly redirectTo?: string
}

export function SignUpForm({
  className,
  defaultEmail,
  redirectTo,
  ...props
}: Readonly<SignUpFormProps>) {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { register } = useAuth()
  const turnstile = useAuthTurnstile()

  const safeTarget = safeRedirectPath(redirectTo, '/onboarding')

  const form = useForm<RegisterFormData>({
    resolver: zodResolver(getRegisterSchema()),
    defaultValues: {
      name: '',
      email: defaultEmail || '',
      password: '',
      confirmPassword: '',
    },
  })

  const passwordValue = form.watch('password')

  const registerMutation = useMutation({
    mutationFn: ({ name, email, password }: RegisterFormData) =>
      turnstile.token
        ? register(email, password, name, turnstile.token)
        : register(email, password, name),
    onSuccess: async () => {
      turnstile.reset()
      form.clearErrors()
      await new Promise((resolve) => setTimeout(resolve, 0))
      toast.success(
        t(
          'auth.signUpSuccess',
          'Account created successfully! A verification email has been sent.'
        )
      )
      navigate({
        href: safeTarget,
        replace: true,
      })
    },
    onError: (error: unknown) => {
      turnstile.reset()

      const axiosError = error as {
        response?: {
          status?: number
          data?: {
            detail?: string | { error?: string; message?: string }
            error?: string
            message?: string
          }
        }
        message?: string
      }

      const errorMessage = axiosError.message || ''
      const isUserExistsInMessage =
        errorMessage.toLowerCase().includes('already exists') ||
        errorMessage.toLowerCase().includes('already registered')

      if (isUserExistsInMessage) {
        const message = t(
          'auth.signUpEmailExists',
          'This email is already registered. Please sign in instead or use a different email.'
        )
        form.setError('email', { type: 'manual', message })
        toast.error(message)
        return
      }

      if (
        axiosError.response?.status === 400 ||
        axiosError.response?.status === 409
      ) {
        const detail = axiosError.response.data?.detail
        const errorData =
          typeof detail === 'object' ? detail : axiosError.response.data
        const detailMessage = typeof detail === 'string' ? detail : ''
        const isUserExists =
          axiosError.response.status === 409 ||
          errorData?.error === 'USER_EXISTS' ||
          detailMessage.toLowerCase().includes('already exists') ||
          detailMessage.toLowerCase().includes('already registered')

        if (isUserExists) {
          const message = t(
            'auth.signUpEmailExists',
            'This email is already registered. Please sign in instead or use a different email.'
          )
          form.setError('email', { type: 'manual', message })
          toast.error(message)
        } else {
          const message =
            errorData?.message ||
            detailMessage ||
            t(
              'auth.signUpRegistrationFailed',
              'Registration failed. Please try again.'
            )
          form.setError('root', { type: 'manual', message })
          toast.error(message)
        }
      } else if (axiosError.response?.status === 422) {
        const message = t(
          'auth.signUpCheckInformation',
          'Please check your information and try again.'
        )
        form.setError('root', { type: 'manual', message })
        toast.error(message)
      } else {
        const isNetworkError =
          axiosError.message?.toLowerCase().includes('network error') ||
          axiosError.message?.toLowerCase().includes('failed to fetch') ||
          !axiosError.response

        const message = isNetworkError
          ? t(
              'auth.networkError',
              'Network error. Please check your connection and try again.'
            )
          : errorMessage ||
            t(
              'auth.signUpRegistrationFailed',
              'Registration failed. Please try again.'
            )

        form.setError('root', { type: 'manual', message })
        toast.error(message)
      }
    },
  })

  function onSubmit(data: RegisterFormData) {
    if (form.formState.errors.root) form.clearErrors('root')
    registerMutation.mutate(data)
  }

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn('grid gap-3.5', className)}
        {...props}
      >
        <SocialLogin
          dividerPosition='bottom'
          redirectTo={safeRedirectPath(redirectTo, '/')}
        />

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
          name='name'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.signUpFullName', 'Full Name')}</FormLabel>
              <FormControl>
                <Input
                  autoComplete='name'
                  placeholder={t(
                    'auth.signUpFullNamePlaceholder',
                    'Enter your full name'
                  )}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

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
                    'auth.signUpEmailPlaceholder',
                    'Enter your email address'
                  )}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='password'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.password', 'Password')}</FormLabel>
              <FormControl>
                <PasswordInput
                  autoComplete='new-password'
                  placeholder={t(
                    'auth.signUpPasswordPlaceholder',
                    'Create a password'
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
                    'auth.signUpConfirmPasswordPlaceholder',
                    'Re-enter your password'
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
          disabled={registerMutation.isPending || !turnstile.ready}
        >
          {registerMutation.isPending ? (
            <Loader2 className='animate-spin' />
          ) : (
            <UserPlus />
          )}
          {t('auth.signUpCreateAccount', 'Create Account')}
        </Button>
      </form>
    </Form>
  )
}
