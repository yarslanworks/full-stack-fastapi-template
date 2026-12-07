import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import {
  type UserCreate,
  type UserUpdate,
  usersCreateUser,
  usersDeleteUser,
  usersReadUsers,
  usersUpdateUser,
} from '@/client'
import useCustomToast from '@/hooks/useCustomToast'
import { handleError } from '@/utils'

export const usersQueryOptions = {
  queryKey: ['users'] as const,
  queryFn: () => usersReadUsers({ query: { skip: 0, limit: 100 } }),
}

export const useUsersSuspenseQuery = () => {
  return useSuspenseQuery(usersQueryOptions)
}

export const useCreateUserMutation = (options?: { onSuccess?: () => void }) => {
  const queryClient = useQueryClient()
  const { showErrorToast } = useCustomToast()

  return useMutation({
    mutationFn: (data: UserCreate) => usersCreateUser({ body: data }),
    onSuccess: () => {
      options?.onSuccess?.()
    },
    onError: handleError.bind(showErrorToast),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: usersQueryOptions.queryKey })
    },
  })
}

export const useUpdateUserMutation = (options?: { onSuccess?: () => void }) => {
  const queryClient = useQueryClient()
  const { showErrorToast } = useCustomToast()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UserUpdate }) =>
      usersUpdateUser({ path: { user_id: id }, body: data }),
    onSuccess: () => {
      options?.onSuccess?.()
    },
    onError: handleError.bind(showErrorToast),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: usersQueryOptions.queryKey })
    },
  })
}

export const useDeleteUserMutation = (options?: { onSuccess?: () => void }) => {
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { showSuccessToast, showErrorToast } = useCustomToast()

  return useMutation({
    mutationFn: (id: string) => usersDeleteUser({ path: { user_id: id } }),
    onSuccess: () => {
      showSuccessToast(t('admin.successDeleted'))
      options?.onSuccess?.()
    },
    onError: handleError.bind(showErrorToast),
    onSettled: () => {
      queryClient.invalidateQueries()
    },
  })
}
