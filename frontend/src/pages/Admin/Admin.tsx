import { Suspense } from 'react'
import { useTranslation } from 'react-i18next'

import type { UserPublic } from '@/client'
import AddUser from '@/components/Admin/AddUser'
import { columns, type UserTableData } from '@/components/Admin/columns'
import { DataTable } from '@/components/Common/DataTable'
import PendingUsers from '@/components/Pending/PendingUsers'
import useAuth from '@/hooks/useAuth'
import { useUsersSuspenseQuery } from '@/hooks/useUsers'

function UsersTableContent() {
  const { user: currentUser } = useAuth()
  const { data: users } = useUsersSuspenseQuery()

  const tableData: UserTableData[] = users.data.map((user: UserPublic) => ({
    ...user,
    isCurrentUser: currentUser?.id === user.id,
  }))

  return <DataTable columns={columns} data={tableData} />
}

function UsersTable() {
  return (
    <Suspense fallback={<PendingUsers />}>
      <UsersTableContent />
    </Suspense>
  )
}

export default function Admin() {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {t('admin.title')}
          </h1>
          <p className="text-muted-foreground">{t('admin.description')}</p>
        </div>
        <AddUser />
      </div>
      <UsersTable />
    </div>
  )
}
