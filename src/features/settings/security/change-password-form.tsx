import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { KeyRound, Loader2 } from 'lucide-react'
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
import { authApi } from '@/lib/api'

export function ChangePasswordForm() {
  const { t } = useTranslation()

  const schema = z
    .object({
      currentPassword: z
        .string()
        .min(
          1,
          t(
            'settings.security.currentPasswordRequired',
            'Current password is required'
          )
        ),
      newPassword: z
        .string()
        .min(
          8,
          t('auth.passwordMinLength', 'Password must be at least 8 characters')
        )
        .max(
          100,
          t(
            'auth.passwordMaxLength',
            'Password must be less than 100 characters'
          )
        ),
      confirmPassword: z.string(),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: t('auth.passwordsDoNotMatch', 'Passwords do not match'),
      path: ['confirmPassword'],
    })

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  })

  const newPasswordValue = form.watch('newPassword')

  const mutation = useMutation({
    mutationFn: (values: z.infer<typeof schema>) =>
      authApi.changePassword(values.currentPassword, values.newPassword),
    onSuccess: () => {
      form.reset()
      toast.success(
        t('settings.security.passwordChanged', 'Password updated successfully.')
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
          'settings.security.passwordChangeError',
          'Unable to change password. Please verify your current password.'
        )
      form.setError('root', { type: 'manual', message })
      toast.error(message)
    },
  })

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit((data) => {
          if (form.formState.errors.root) form.clearErrors('root')
          mutation.mutate(data)
        })}
        className='space-y-4'
      >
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
          name='currentPassword'
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                {t('settings.security.currentPassword', 'Current Password')}
              </FormLabel>
              <FormControl>
                <PasswordInput
                  autoComplete='current-password'
                  placeholder={t(
                    'settings.security.currentPasswordPlaceholder',
                    'Enter your current password'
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
          name='newPassword'
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                {t('settings.security.newPassword', 'New Password')}
              </FormLabel>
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
              <PasswordStrength password={newPasswordValue} />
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

        <Button type='submit' disabled={mutation.isPending}>
          {mutation.isPending ? (
            <>
              <Loader2 className='mr-2 h-4 w-4 animate-spin' />
              {t('common.saving', 'Saving...')}
            </>
          ) : (
            <>
              <KeyRound className='mr-2 h-4 w-4' />
              {t('settings.security.updatePassword', 'Update Password')}
            </>
          )}
        </Button>
      </form>
    </Form>
  )
}
