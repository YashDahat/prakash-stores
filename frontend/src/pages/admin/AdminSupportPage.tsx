import React, { useState } from 'react';
import { SupportTable } from '@/components/admin/support/SupportTable';
import { SupportCaseDetail } from '@/components/admin/support/SupportCaseDetail';
import { useAllSupportCases, useRespondSupportCase } from '@/hooks/supportHooks';
import { SupportCaseDto, UpdateSupportCaseRequest } from '@/types/support';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';

const AdminSupportPage = (): React.JSX.Element => {
  const { data: cases, isLoading, isError } = useAllSupportCases();
  const { mutateAsync: respond, isPending } = useRespondSupportCase();
  const [selected, setSelected] = useState<SupportCaseDto | null>(null);

  const handleSave = async (id: number, request: UpdateSupportCaseRequest): Promise<void> => {
    try {
      await respond({ id, request });
      toast.success('Support case updated — customer notified.');
      setSelected(null);
    } catch (error) {
      toast.error(`Failed to update: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-4">
        <Skeleton className="h-10 w-48 mb-6" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }
  if (isError) {
    return <div className="container mx-auto py-4 text-red-500">Error loading support cases.</div>;
  }

  const list = cases || [];
  const open = list.filter((c) => c.status === 'OPEN' || c.status === 'IN_PROGRESS').length;

  return (
    <div className="container mx-auto py-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Support</h1>
        <span className="text-sm text-muted-foreground">{open} open · {list.length} total</span>
      </div>
      <SupportTable cases={list} onView={setSelected} />
      {selected && (
        <SupportCaseDetail
          supportCase={selected}
          onSave={handleSave}
          onClose={() => setSelected(null)}
          isSaving={isPending}
        />
      )}
    </div>
  );
};

export default AdminSupportPage;
