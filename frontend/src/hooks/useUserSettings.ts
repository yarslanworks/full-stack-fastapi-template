import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import {
  type UpdatePassword,
  type UserUpdateMe,
  usersDeleteUserMe,
  usersUpdatePasswordMe,
  usersUpdateUserMe,
} from '@/client'
import useCustomToast from '@/hooks/useCustomToast'
import { handleError } from '@/utils'

export const useUpdatePasswordMutation = (options?: {
  onSuccess?: () => void
}) => {
  const { t } = useTranslation()
  const { showSuccessToast, showErrorToast } = useCustomToast()

  return useMutation({
    mutationFn: (data: UpdatePassword) => usersUpdatePasswordMe({ body: data }),
    onSuccess: () => {
      showSuccessToast(t('settings.successPasswordUpdated'))
      options?.onSuccess?.()
    },
    onError: handleError.bind(showErrorToast),
  })
}

export const useUpdateProfileMutation = (options?: {
  onSuccess?: () => void
}) => {
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { showSuccessToast, showErrorToast } = useCustomToast()

  return useMutation({
    mutationFn: (data: UserUpdateMe) => usersUpdateUserMe({ body: data }),
    onSuccess: () => {
      showSuccessToast(t('settings.successProfileUpdated'))
      options?.onSuccess?.()
    },
    onError: handleError.bind(showErrorToast),
    onSettled: () => {
      queryClient.invalidateQueries()
    },
  })
}

export const useDeleteAccountMutation = (options?: {
  onSuccess?: () => Promise<void> | void
}) => {
  const queryClient = useQueryClient()
  const { showErrorToast } = useCustomToast()

  return useMutation({
    mutationFn: () => usersDeleteUserMe(),
    onSuccess: async () => {
      await options?.onSuccess?.()
    },
    onError: handleError.bind(showErrorToast),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] })
    },
  })
}
