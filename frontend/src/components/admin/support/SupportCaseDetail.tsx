import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SupportCaseDto, SupportStatus, SupportStatusValues, UpdateSupportCaseRequest } from '@/types/support';

interface SupportCaseDetailProps {
  supportCase: SupportCaseDto | null;
  onSave: (id: number, request: UpdateSupportCaseRequest) => void;
  onClose: () => void;
  isSaving?: boolean;
}

export function SupportCaseDetail({ supportCase, onSave, onClose, isSaving = false }: SupportCaseDetailProps): React.JSX.Element {
  const [status, setStatus] = useState<SupportStatus | undefined>(supportCase?.status);
  const [response, setResponse] = useState<string>(supportCase?.response ?? '');

  useEffect(() => {
    setStatus(supportCase?.status);
    setResponse(supportCase?.response ?? '');
  }, [supportCase?.id]);

  if (!supportCase) {
    return <Dialog open={false} onOpenChange={onClose} />;
  }

  const handleSave = (): void => {
    if (status) onSave(supportCase.id, { status, response });
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Support case #{supportCase.id}</DialogTitle>
          <DialogDescription>
            From {supportCase.customerName || 'Unknown'}{supportCase.customerEmail ? ` · ${supportCase.customerEmail}` : ''}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 py-2">
          <div><span className="font-semibold">Subject:</span> {supportCase.subject}</div>
          <div className="whitespace-pre-wrap rounded-md border bg-muted/40 p-3 text-sm">{supportCase.message}</div>
          <Separator />
          <div className="flex items-center gap-3">
            <span className="font-semibold">Status:</span>
            <Select value={status} onValueChange={(v) => setStatus(v as SupportStatus)}>
              <SelectTrigger className="w-[200px]" data-testid="support-status-select">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                {SupportStatusValues.map((s) => (
                  <SelectItem key={s} value={s}>{s.replace(/_/g, ' ')}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-sm font-semibold">Response to customer</label>
            <Textarea
              value={response}
              onChange={(e) => setResponse(e.target.value)}
              rows={4}
              placeholder="Write a reply the customer will see…"
              data-testid="support-response"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={handleSave} disabled={isSaving || !status} data-testid="support-save">
            {isSaving ? 'Saving…' : 'Save & Notify'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
