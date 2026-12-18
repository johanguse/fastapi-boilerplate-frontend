import { useTranslation } from 'react-i18next'
import { Separator } from '@/components/ui/separator'
import { ContentSection } from '../components/content-section'
import { ChangePasswordForm } from './change-password-form'
import { ConnectedAccounts } from './connected-accounts'

export default function SettingsSecurity() {
  const { t } = useTranslation()

  return (
    <ContentSection
      title={t('settings.security.title', 'Security')}
      desc={t(
        'settings.security.description',
        'Manage your password and connected authentication providers.'
      )}
    >
      <div className='space-y-8'>
        <section className='space-y-3'>
          <div>
            <h4 className='font-medium text-base'>
              {t('settings.security.changePasswordHeading', 'Change Password')}
            </h4>
            <p className='text-muted-foreground text-sm'>
              {t(
                'settings.security.changePasswordDesc',
                'Use a strong password with at least 8 characters.'
              )}
            </p>
          </div>
          <ChangePasswordForm />
        </section>

        <Separator />

        <section className='space-y-3'>
          <div>
            <h4 className='font-medium text-base'>
              {t(
                'settings.security.connectedAccountsHeading',
                'Connected Accounts'
              )}
            </h4>
            <p className='text-muted-foreground text-sm'>
              {t(
                'settings.security.connectedAccountsDesc',
                'Manage third-party sign-in providers linked to your account.'
              )}
            </p>
          </div>
          <ConnectedAccounts />
        </section>
      </div>
    </ContentSection>
  )
}
