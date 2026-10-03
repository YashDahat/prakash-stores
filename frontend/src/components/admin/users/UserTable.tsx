import type { ColDef } from 'ag-grid-community';
import { AdminDataGrid } from '@/components/admin/AdminDataGrid';
import type { UserDto } from '@/types/user';

interface UserTableProps {
  users: UserDto[];
}

export function UserTable({ users }: UserTableProps): React.JSX.Element {
  const columnDefs: ColDef<UserDto>[] = [
    { headerName: 'ID', field: 'id', width: 90, flex: 0 },
    { headerName: 'Name', valueGetter: (p) => `${p.data?.firstName ?? ''} ${p.data?.lastName ?? ''}`.trim() },
    { headerName: 'Email', field: 'email' },
    { headerName: 'Phone', field: 'phone' },
    { headerName: 'Role', field: 'role', width: 120, flex: 0 },
  ];
  return <AdminDataGrid testId="user-table" rowData={users} columnDefs={columnDefs} emptyMessage="No users found." />;
}
