import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { LoadingButton } from '@/components/ui/loading-button'
import { PasswordInput } from '@/components/ui/password-input'
import { useUpdatePasswordMutation } from '@/hooks/useUserSettings'

interface FormData {
  current_password: string
  new_password: string
  confirm_password: string
}

const ChangePassword = () => {
  const { t } = useTranslation()

  const formSchema = useMemo(
    () =>
      z
        .object({
          current_password: z
            .string()
            .min(1, { message: t('settings.currentPasswordRequired') }),
          new_password: z
            .string()
            .min(1, { message: t('settings.newPasswordRequired') })
            .min(8, { message: t('settings.newPasswordMin') }),
          confirm_password: z
            .string()
            .min(1, { message: t('settings.confirmNewPasswordRequired') }),
        })
        .refine((data) => data.new_password === data.confirm_password, {
          message: t('signup.passwordsMustMatch'),
          path: ['confirm_password'],
        }),
    [t],
  )

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    criteriaMode: 'all',
    defaultValues: {
      current_password: '',
      new_password: '',
      confirm_password: '',
    },
  })

  const mutation = useUpdatePasswordMutation({
    onSuccess: () => {
      form.reset()
    },
  })

  const onSubmit = async (data: FormData) => {
    mutation.mutate(data)
  }

  return (
    <div className="max-w-md">
      <h3 className="text-lg font-semibold py-4">
        {t('settings.passwordTitle')}
      </h3>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
        >
          <FormField
            control={form.control}
            name="current_password"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>{t('settings.currentPassword')}</FormLabel>
                <FormControl>
                  <PasswordInput
                    data-testid="current-password-input"
                    placeholder="••••••••"
                    aria-invalid={fieldState.invalid}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="new_password"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>{t('settings.newPassword')}</FormLabel>
                <FormControl>
                  <PasswordInput
                    data-testid="new-password-input"
                    placeholder="••••••••"
                    aria-invalid={fieldState.invalid}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="confirm_password"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>{t('settings.confirmNewPassword')}</FormLabel>
                <FormControl>
                  <PasswordInput
                    data-testid="confirm-password-input"
                    placeholder="••••••••"
                    aria-invalid={fieldState.invalid}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <LoadingButton
            type="submit"
            loading={mutation.isPending}
            className="self-start"
          >
            {t('settings.passwordTitle')}
          </LoadingButton>
        </form>
      </Form>
    </div>
  )
}

export default ChangePassword
