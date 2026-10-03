import type { CustomCellRendererProps } from 'ag-grid-react';
import type { ColDef } from 'ag-grid-community';
import { AdminDataGrid } from '@/components/admin/AdminDataGrid';
import type { RowAction } from '@/components/admin/RowActionsCell';
import { Badge } from '@/components/ui/badge';
import { SupportCaseDto, SupportStatus } from '@/types/support';

const StatusCell = (p: CustomCellRendererProps<SupportCaseDto>): React.JSX.Element => {
  const s = p.data?.status;
  const cls =
    s === SupportStatus.RESOLVED || s === SupportStatus.CLOSED ? 'bg-green-500'
      : s === SupportStatus.IN_PROGRESS ? 'bg-blue-500'
        : 'bg-yellow-500';
  return <Badge className={cls}>{s?.replace(/_/g, ' ')}</Badge>;
};

interface SupportTableProps {
  cases: SupportCaseDto[];
  onView: (c: SupportCaseDto) => void;
}

export function SupportTable({ cases, onView }: SupportTableProps): React.JSX.Element {
  const columnDefs: ColDef<SupportCaseDto>[] = [
    { headerName: 'ID', field: 'id', width: 90, flex: 0 },
    { headerName: 'Customer', field: 'customerName' },
    { headerName: 'Subject', field: 'subject', flex: 2 },
    { headerName: 'Status', field: 'status', cellRenderer: StatusCell, width: 150, flex: 0 },
    { headerName: 'Created', field: 'createdAt', valueFormatter: (p) => (p.value ? new Date(p.value).toLocaleDateString() : ''), width: 140, flex: 0 },
  ];
  const actions: RowAction<SupportCaseDto>[] = [{ label: 'View / Respond', onClick: onView }];
  return <AdminDataGrid testId="support-table" rowData={cases} columnDefs={columnDefs} actions={actions} emptyMessage="No support cases yet." />;
}
