import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Building2,
  CheckCircle2,
  Globe,
  Hash,
  Loader2,
  MapPin,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { authApi } from '@/lib/api'
import { COUNTRIES } from '@/lib/countries'
import {
  type BillingInfo,
  billingInfoDefaultValues,
  createBillingInfoSchema,
} from '@/shared/entities/billing'
import { useAuth } from '@/stores/auth-store'
import { lookupBrazilianPostalCode } from './brazilian-postal-code'

export function BillingForm() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const [lookingUpCep, setLookingUpCep] = useState(false)
  const lastLookedUpCep = useRef<string>('')

  const billingInfoSchema = createBillingInfoSchema(t)

  const formValues: BillingInfo = user
    ? {
        companyName: user.company_name || user.name || '',
        taxId: user.tax_id || '',
        country: user.country || '',
        addressStreet: user.address_street || '',
        addressCity: user.address_city || '',
        addressState: user.address_state || '',
        addressPostalCode: user.address_postal_code || '',
      }
    : billingInfoDefaultValues

  const form = useForm<BillingInfo>({
    resolver: zodResolver(billingInfoSchema),
    values: formValues,
    mode: 'onChange',
  })

  const { isValid } = form.formState
  const selectedCountry = form.watch('country')
  const postalCodeValue = form.watch('addressPostalCode')

  useEffect(() => {
    if (selectedCountry !== 'BR') return
    const digits = (postalCodeValue ?? '').replace(/\D/g, '')
    if (digits.length !== 8 || digits === lastLookedUpCep.current) return

    const controller = new AbortController()
    lastLookedUpCep.current = digits
    setLookingUpCep(true)

    void lookupBrazilianPostalCode(digits, controller.signal)
      .then((address) => {
        if (!address || controller.signal.aborted) return
        if (address.street) {
          form.setValue('addressStreet', address.street, {
            shouldValidate: true,
          })
        }
        if (address.city) {
          form.setValue('addressCity', address.city, { shouldValidate: true })
        }
        if (address.state) {
          form.setValue('addressState', address.state, { shouldValidate: true })
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLookingUpCep(false)
        }
      })

    return () => controller.abort()
  }, [selectedCountry, postalCodeValue, form])

  const updateProfileMutation = useMutation({
    mutationFn: (data: BillingInfo) =>
      authApi.updateProfile({
        company_name: data.companyName.trim(),
        tax_id: data.taxId.trim(),
        country: data.country,
        address_street: data.addressStreet.trim(),
        address_city: data.addressCity.trim(),
        address_state: data.addressState.trim(),
        address_postal_code: data.addressPostalCode.trim(),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'me'] })
      toast.success(
        t('settings.billing.success', 'Billing information updated.')
      )
    },
    onError: () => {
      toast.error(
        t(
          'billing.saveError',
          'Failed to save billing information. Please try again.'
        )
      )
    },
  })

  const onSubmit = (data: BillingInfo) => {
    updateProfileMutation.mutate(data)
  }

  if (!user) {
    return (
      <div className='flex h-40 items-center justify-center'>
        <Loader2 className='h-8 w-8 animate-spin text-muted-foreground' />
      </div>
    )
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4 py-4'>
        <FormField
          control={form.control}
          name='companyName'
          render={({ field }) => (
            <FormItem>
              <FormLabel className='flex items-center gap-2'>
                <Building2 className='h-4 w-4' />
                {t('billing.fields.companyName', 'Name / Company Name')}{' '}
                <span className='text-destructive'>*</span>
              </FormLabel>
              <FormControl>
                <Input
                  placeholder={t(
                    'billing.placeholders.companyName',
                    'Your name or company name'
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
          name='taxId'
          render={({ field }) => (
            <FormItem>
              <FormLabel className='flex items-center gap-2'>
                <Hash className='h-4 w-4' />
                {t('billing.fields.taxId', 'Tax ID / VAT Number')}{' '}
                <span className='text-destructive'>*</span>
              </FormLabel>
              <FormControl>
                <Input
                  placeholder='e.g., GB123456789, EU123456789, 12-3456789'
                  {...field}
                />
              </FormControl>
              <FormDescription>
                {t(
                  'billing.fields.taxIdDescription',
                  'VAT, GST, EIN, CPF, CNPJ or other tax identification number'
                )}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='country'
          render={({ field }) => (
            <FormItem>
              <FormLabel className='flex items-center gap-2'>
                <Globe className='h-4 w-4' />
                {t('billing.fields.country', 'Country')}{' '}
                <span className='text-destructive'>*</span>
              </FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue
                      placeholder={t(
                        'billing.placeholders.country',
                        'Select your country'
                      )}
                    />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {COUNTRIES.map((country) => (
                    <SelectItem key={country.code} value={country.code}>
                      {country.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='addressPostalCode'
          render={({ field }) => (
            <FormItem>
              <FormLabel className='flex items-center gap-2'>
                {t('billing.fields.addressPostalCode', 'Postcode / ZIP')}{' '}
                <span className='text-destructive'>*</span>
                {lookingUpCep && (
                  <Loader2 className='h-3.5 w-3.5 animate-spin text-muted-foreground' />
                )}
              </FormLabel>
              <FormControl>
                <Input
                  placeholder={selectedCountry === 'BR' ? '01310-100' : '10001'}
                  {...field}
                />
              </FormControl>
              {selectedCountry === 'BR' && (
                <FormDescription>
                  {t(
                    'billing.fields.cepAutoFill',
                    'Enter an 8-digit Brazilian CEP to auto-fill your address.'
                  )}
                </FormDescription>
              )}
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='addressStreet'
          render={({ field }) => (
            <FormItem>
              <FormLabel className='flex items-center gap-2'>
                <MapPin className='h-4 w-4' />
                {t('billing.fields.addressStreet', 'Street Address')}{' '}
                <span className='text-destructive'>*</span>
              </FormLabel>
              <FormControl>
                <Input placeholder='123 Main St, Suite 100' {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className='grid grid-cols-2 gap-3'>
          <FormField
            control={form.control}
            name='addressCity'
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('billing.fields.addressCity', 'City')}{' '}
                  <span className='text-destructive'>*</span>
                </FormLabel>
                <FormControl>
                  <Input placeholder='New York' {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='addressState'
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('billing.fields.addressState', 'State / Province')}{' '}
                  <span className='text-destructive'>*</span>
                </FormLabel>
                <FormControl>
                  <Input placeholder='NY' {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className='pt-4'>
          <Button
            type='submit'
            disabled={updateProfileMutation.isPending || !isValid}
            className='gap-2'
          >
            {updateProfileMutation.isPending ? (
              <>
                <Loader2 className='h-4 w-4 animate-spin' />
                {t('common.saving', 'Saving...')}
              </>
            ) : (
              <>
                <CheckCircle2 className='h-4 w-4' />
                {t('billing.saveChanges', 'Save Changes')}
              </>
            )}
          </Button>
        </div>
      </form>
    </Form>
  )
}
