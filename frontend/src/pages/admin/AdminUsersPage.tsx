import React from 'react';
import { UserTable } from '@/components/admin/users/UserTable';
import { useAdminGetAllUsers } from '@/hooks/userHooks';
import { Skeleton } from '@/components/ui/skeleton';

const AdminUsersPage = (): React.JSX.Element => {
  const { data: users, isLoading, isError } = useAdminGetAllUsers();

  if (isLoading) {
    return (
      <div className="container mx-auto py-4">
        <Skeleton className="h-10 w-48 mb-6" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }
  if (isError) {
    return <div className="container mx-auto py-4 text-red-500">Error loading users.</div>;
  }

  return (
    <div className="container mx-auto py-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Users</h1>
        <span className="text-sm text-muted-foreground">{(users || []).length} registered</span>
      </div>
      <UserTable users={users || []} />
    </div>
  );
};

export default AdminUsersPage;
