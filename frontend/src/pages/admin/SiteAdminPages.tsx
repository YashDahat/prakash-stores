// Prakash Stores admin: shop details (facets), pickup windows + day list, stock count, visit slots/blackouts/visits,
// suggestions and site settings. Every entity grid has AdminDataGrid + BulkUploadDialog; backend records audit events.
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Trash2, CheckCircle2, CalendarClock } from 'lucide-react';
import type { ColDef } from 'ag-grid-community';
import { AdminDataGrid } from '@/components/admin/AdminDataGrid';
import { type RowAction } from '@/components/admin/RowActionsCell';
import { BulkUploadDialog } from '@/components/admin/BulkUploadDialog';
import { StepperSheet, type WizardStep } from '@/components/admin/StepperSheet';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { withToast } from '@/lib/apiToast';
import { isoDate } from '@/lib/site';
import {
  siteApi, type FacetDto, type PickupWindowAdmin, type VisitSlotAdmin, type BlackoutAdmin, type VisitDto,
  type SuggestionDto, type SuggestionStatus, type SiteSettingAdmin, type AdminPickupPlanRow,
} from '@/services/siteApi';

const inv = 'border-destructive focus-visible:ring-destructive';
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function Header({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-2xl font-bold">{title}</h1><div className="flex flex-wrap gap-2">{children}</div></div>;
}
function ErrorBar({ errors }: { errors: string[] }) {
  if (!errors.length) return null;
  return <div role="alert" className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive"><ul className="list-disc pl-5">{errors.map((e) => <li key={e}>{e}</li>)}</ul></div>;
}
function useInvalidate(key: string) { const qc = useQueryClient(); return () => qc.invalidateQueries({ queryKey: [key] }); }

// ───────────────────────── Shop details (facets) ─────────────────────────
type FacetForm = { id: number | null; productSlug: string; audience: string; brand: string; colour: string; colourHex: string; fabric: string; occasion: string; sizeChartCode: string; isNew: boolean; festive: boolean; sortWeight: string };
const AUDS = ['MEN', 'WOMEN', 'KIDS', 'FAMILY'];

export function AdminShopDetailsPage() {
  const q = useQuery({ queryKey: ['admin-facets'], queryFn: siteApi.admin.facets });
  const refresh = useInvalidate('admin-facets');
  const [form, setForm] = useState<FacetForm | null>(null);
  const [del, setDel] = useState<FacetDto | null>(null);
  const save = useMutation({
    mutationFn: (f: FacetForm) => {
      const body = { productSlug: f.productSlug.trim(), audience: f.audience as FacetDto['audience'], brand: f.brand || null, colour: f.colour || null, colourHex: f.colourHex || null, fabric: f.fabric || null, occasion: f.occasion || null, sizeChartCode: f.sizeChartCode || null, isNew: f.isNew, newArrival: f.isNew, festive: f.festive, sortWeight: f.sortWeight ? Number(f.sortWeight) : null };
      return withToast(f.id == null ? siteApi.admin.upsertFacet(body) : siteApi.admin.updateFacet(f.id, body), 'Shop details saved');
    },
    onSuccess: () => { refresh(); setForm(null); },
  });
  const remove = useMutation({ mutationFn: (id: number) => withToast(siteApi.admin.deleteFacet(id), 'Deleted'), onSuccess: () => { refresh(); setDel(null); } });

  const errors: string[] = [];
  if (form) {
    if (!form.productSlug.trim()) errors.push('Product slug is required.');
    if (!AUDS.includes(form.audience)) errors.push('Audience is required.');
    if (form.colourHex && !/^#[0-9a-fA-F]{6}$/.test(form.colourHex)) errors.push('Colour hex must look like #1A3A6D.');
    if (form.sortWeight && Number.isNaN(Number(form.sortWeight))) errors.push('Sort weight must be a number.');
  }
  const steps: WizardStep[] = form ? [
    { id: 'what', title: 'Product', error: errors.length > 0, complete: errors.length === 0, content: (
      <div className="space-y-3">
        <ErrorBar errors={errors} />
        <Label htmlFor="f-slug">Product slug</Label>
        <Input id="f-slug" value={form.productSlug} disabled={form.id != null} className={!form.productSlug.trim() ? inv : undefined} onChange={(e) => setForm({ ...form, productSlug: e.target.value })} />
        <Label htmlFor="f-aud">Audience</Label>
        <select id="f-aud" className="block h-10 w-full rounded-md border bg-background px-2" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>{AUDS.map((a) => <option key={a}>{a}</option>)}</select>
        <Label htmlFor="f-brand">Brand (only if verified)</Label>
        <Input id="f-brand" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
      </div>) },
    { id: 'look', title: 'Look & fit', content: (
      <div className="space-y-3">
        <Label htmlFor="f-col">Colour</Label><Input id="f-col" value={form.colour} onChange={(e) => setForm({ ...form, colour: e.target.value })} />
        <Label htmlFor="f-hex">Colour hex</Label><Input id="f-hex" value={form.colourHex} placeholder="#1A3A6D" className={form.colourHex && !/^#[0-9a-fA-F]{6}$/.test(form.colourHex) ? inv : undefined} onChange={(e) => setForm({ ...form, colourHex: e.target.value })} />
        <Label htmlFor="f-fab">Fabric</Label><Input id="f-fab" value={form.fabric} onChange={(e) => setForm({ ...form, fabric: e.target.value })} />
        <Label htmlFor="f-occ">Occasion</Label><Input id="f-occ" value={form.occasion} onChange={(e) => setForm({ ...form, occasion: e.target.value })} />
        <Label htmlFor="f-chart">Size chart code</Label><Input id="f-chart" value={form.sizeChartCode} placeholder="men-tops" onChange={(e) => setForm({ ...form, sizeChartCode: e.target.value })} />
      </div>) },
    { id: 'flags', title: 'Flags', content: (
      <div className="space-y-4">
        <div className="flex items-center gap-3"><Switch id="f-new" checked={form.isNew} onCheckedChange={(v) => setForm({ ...form, isNew: v })} /><Label htmlFor="f-new">New arrival</Label></div>
        <div className="flex items-center gap-3"><Switch id="f-fest" checked={form.festive} onCheckedChange={(v) => setForm({ ...form, festive: v })} /><Label htmlFor="f-fest">Festive edit</Label></div>
        <Label htmlFor="f-sort">Sort weight</Label><Input id="f-sort" inputMode="numeric" value={form.sortWeight} onChange={(e) => setForm({ ...form, sortWeight: e.target.value })} />
      </div>) },
  ] : [];

  const cols: ColDef<FacetDto>[] = [
    { field: 'productName', headerName: 'Product', flex: 2 }, { field: 'audience' }, { field: 'colour' }, { field: 'fabric' },
    { field: 'occasion' }, { field: 'sizeChartCode', headerName: 'Size chart' }, { field: 'newArrival', headerName: 'New' }, { field: 'festive' },
  ];
  const actions: RowAction<FacetDto>[] = [
    { label: 'Edit', icon: Pencil, onClick: (r) => setForm({ id: r.id, productSlug: r.productSlug, audience: r.audience ?? 'MEN', brand: r.brand ?? '', colour: r.colour ?? '', colourHex: r.colourHex ?? '', fabric: r.fabric ?? '', occasion: r.occasion ?? '', sizeChartCode: r.sizeChartCode ?? '', isNew: r.newArrival, festive: r.festive, sortWeight: r.sortWeight != null ? String(r.sortWeight) : '' }) },
    { label: 'Delete', icon: Trash2, danger: true, onClick: (r) => setDel(r) },
  ];
  return (
    <div className="space-y-4">
      <Header title="Shop details">
        <BulkUploadDialog title="Bulk upload shop details" templateName="shop-details-template.csv"
          columns={['productslug', 'audience', 'brand', 'colour', 'colourhex', 'fabric', 'occasion', 'sizechartcode', 'isnew', 'festive', 'sortweight']}
          sampleRow={['mens-cotton-kurta', 'MEN', '', 'Indigo', '#1A3A6D', 'Cotton', 'Festival', 'men-tops', 'true', 'true', '10']}
          onUpload={async (f) => { const r = await siteApi.admin.uploadFacets(f); refresh(); return r; }} />
        <Button onClick={() => setForm({ id: null, productSlug: '', audience: 'MEN', brand: '', colour: '', colourHex: '', fabric: '', occasion: '', sizeChartCode: '', isNew: false, festive: false, sortWeight: '' })}>Add details</Button>
      </Header>
      <p className="text-sm text-muted-foreground">Audience, colour, fabric and flags that power the shop filters. Products, prices and sizes are edited in Products.</p>
      {q.isLoading ? <p>Loading…</p> : <AdminDataGrid<FacetDto> rowData={q.data ?? []} columnDefs={cols} actions={actions} emptyMessage="No shop details yet." />}
      <StepperSheet open={form != null} onOpenChange={(o) => !o && setForm(null)} title={form?.id == null ? 'Add shop details' : `Edit — ${form?.productSlug}`} steps={steps} canSave={errors.length === 0} saving={save.isPending} onSave={() => form && save.mutate(form)} />
      <ConfirmDialog open={del != null} onOpenChange={(o) => !o && setDel(null)} title="Delete these shop details?" description={del?.productName} destructive pending={remove.isPending} onConfirm={() => del && remove.mutate(del.id)} />
    </div>
  );
}

// ───────────────────────── Pickup windows + counter day list ─────────────────────────
type WinForm = Omit<PickupWindowAdmin, 'id' | 'sortOrder'> & { id: number | null; sortOrder: string };
export function AdminPickupPage() {
  const q = useQuery({ queryKey: ['admin-windows'], queryFn: siteApi.admin.windows });
  const [day, setDay] = useState(isoDate(new Date()));
  const plans = useQuery({ queryKey: ['admin-pickup-plans', day], queryFn: () => siteApi.admin.pickupPlans(day) });
  const refresh = useInvalidate('admin-windows');
  const [form, setForm] = useState<WinForm | null>(null);
  const [del, setDel] = useState<PickupWindowAdmin | null>(null);
  const save = useMutation({
    mutationFn: (f: WinForm) => { const b = { label: f.label.trim(), startTime: f.startTime, endTime: f.endTime, weekdays: f.weekdays, active: f.active, sortOrder: Number(f.sortOrder || 0) }; return withToast(f.id == null ? siteApi.admin.createWindow(b) : siteApi.admin.updateWindow(f.id, b), 'Pickup window saved'); },
    onSuccess: () => { refresh(); setForm(null); },
  });
  const remove = useMutation({ mutationFn: (id: number) => withToast(siteApi.admin.deleteWindow(id), 'Deleted'), onSuccess: () => { refresh(); setDel(null); } });
  const errors: string[] = [];
  if (form) {
    if (!form.label.trim() || form.label.length > 40) errors.push('Label is required (max 40 characters).');
    if (!TIME_RE.test(form.startTime) || !TIME_RE.test(form.endTime)) errors.push('Times must be HH:mm (24-hour).');
    else if (form.startTime >= form.endTime) errors.push('Start must be before end.');
    if (form.weekdays.length === 0) errors.push('Pick at least one weekday.');
  }
  const steps: WizardStep[] = form ? [{ id: 'w', title: 'Window', error: errors.length > 0, complete: errors.length === 0, content: (
    <div className="space-y-3">
      <ErrorBar errors={errors} />
      <Label htmlFor="w-label">Label</Label><Input id="w-label" maxLength={40} value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
      <div className="grid grid-cols-2 gap-3">
        <div><Label htmlFor="w-s">Start (HH:mm)</Label><Input id="w-s" value={form.startTime} className={!TIME_RE.test(form.startTime) ? inv : undefined} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></div>
        <div><Label htmlFor="w-e">End (HH:mm)</Label><Input id="w-e" value={form.endTime} className={!TIME_RE.test(form.endTime) ? inv : undefined} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></div>
      </div>
      <fieldset><legend className="text-sm font-medium">Weekdays</legend><div className="mt-1 flex flex-wrap gap-2">{WEEKDAYS.map((w, i) => { const on = form.weekdays.includes(i + 1); return <Button key={w} type="button" size="sm" variant={on ? 'default' : 'outline'} onClick={() => setForm({ ...form, weekdays: on ? form.weekdays.filter((x) => x !== i + 1) : [...form.weekdays, i + 1].sort() })}>{w}</Button>; })}</div></fieldset>
      <div className="flex items-center gap-3"><Switch id="w-act" checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} /><Label htmlFor="w-act">Active</Label></div>
      <Label htmlFor="w-sort">Sort order</Label><Input id="w-sort" inputMode="numeric" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
    </div>) }] : [];
  const cols: ColDef<PickupWindowAdmin>[] = [
    { field: 'label', flex: 2 }, { field: 'startTime' }, { field: 'endTime' },
    { headerName: 'Days', valueGetter: (p) => (p.data?.weekdays ?? []).map((d) => WEEKDAYS[d - 1]).join(' ') }, { field: 'active' }, { field: 'sortOrder' },
  ];
  const planCols: ColDef<AdminPickupPlanRow>[] = [
    { field: 'orderNumber', headerName: 'Order' }, { headerName: 'Date', valueGetter: (p) => p.data?.plan.pickupDate }, { headerName: 'Window', valueGetter: (p) => p.data?.plan.windowLabel },
    { headerName: 'Counter', valueGetter: (p) => p.data?.plan.branchName }, { headerName: 'Collector', valueGetter: (p) => p.data?.plan.collectorName ?? '' },
    { field: 'currentStageCode', headerName: 'Stage' }, { field: 'paymentMode', headerName: 'Payment' }, { field: 'paymentState', headerName: 'Paid?' },
  ];
  return (
    <div className="space-y-4">
      <Header title="Click & Collect pickup">
        <BulkUploadDialog title="Bulk upload pickup windows" templateName="pickup-windows-template.csv" columns={['label', 'starttime', 'endtime', 'weekdays', 'active', 'sortorder']}
          sampleRow={['11 am – 1 pm', '11:00', '13:00', '1,2,3,4,5,6,7', 'true', '1']} onUpload={async (f) => { const r = await siteApi.admin.uploadWindows(f); refresh(); return r; }} />
        <Button onClick={() => setForm({ id: null, label: '', startTime: '11:00', endTime: '13:00', weekdays: [1, 2, 3, 4, 5, 6, 7], active: true, sortOrder: '0' })}>New window</Button>
      </Header>
      <p className="text-sm text-muted-foreground">Store hours are 11 am – 9 pm. Pay-at-counter orders: use “Mark paid” on the order board before moving to Collected.</p>
      {q.isLoading ? <p>Loading…</p> : <AdminDataGrid<PickupWindowAdmin> rowData={q.data ?? []} columnDefs={cols} height="320px"
        actions={[{ label: 'Edit', icon: Pencil, onClick: (r) => setForm({ ...r, sortOrder: String(r.sortOrder ?? 0), startTime: r.startTime.slice(0, 5), endTime: r.endTime.slice(0, 5) }) }, { label: 'Delete', icon: Trash2, danger: true, onClick: (r) => setDel(r) }]} emptyMessage="No pickup windows." />}
      <div className="flex flex-wrap items-end gap-3 pt-4">
        <h2 className="text-xl font-semibold">Counter day list</h2>
        <div><Label htmlFor="pp-day" className="sr-only">Day</Label><Input id="pp-day" type="date" value={day} onChange={(e) => setDay(e.target.value)} /></div>
      </div>
      <AdminDataGrid<AdminPickupPlanRow> rowData={plans.data ?? []} columnDefs={planCols} height="360px" emptyMessage="No pickup plans for this day." />
      <StepperSheet open={form != null} onOpenChange={(o) => !o && setForm(null)} title={form?.id == null ? 'New pickup window' : `Edit — ${form?.label}`} steps={steps} canSave={errors.length === 0} saving={save.isPending} onSave={() => form && save.mutate(form)} />
      <ConfirmDialog open={del != null} onOpenChange={(o) => !o && setDel(null)} title="Delete this pickup window?" description={del?.label} destructive pending={remove.isPending} onConfirm={() => del && remove.mutate(del.id)} />
    </div>
  );
}

// ───────────────────────── Stock count ─────────────────────────
export function AdminStockCountPage() {
  return (
    <div className="max-w-2xl space-y-4">
      <Header title="Stock count" />
      <p>Upload a shelf count to sync online stock with the store. One row per SKU (e.g. <code>MSH-M</code>), with the units on the shelf that are free to sell. Orders already reserved are kept aside automatically.</p>
      <p className="text-sm text-muted-foreground">For products without sizes, use the product slug as the SKU. Each import is recorded in the admin logs.</p>
      <BulkUploadDialog buttonLabel="Upload stock count" title="Upload stock count" templateName="stock-count-template.csv" columns={['sku', 'stock']} sampleRow={['MSH-M', '6']} onUpload={(f) => siteApi.admin.stockCount(f)} />
    </div>
  );
}

// ───────────────────────── Visits: slots, blackout dates, bookings ─────────────────────────
type SlotForm = Omit<VisitSlotAdmin, 'id' | 'durationMinutes' | 'capacity'> & { id: number | null; durationMinutes: string; capacity: string };
export function AdminVisitsPage() {
  const slots = useQuery({ queryKey: ['admin-slots'], queryFn: siteApi.admin.slots });
  const blackouts = useQuery({ queryKey: ['admin-blackouts'], queryFn: siteApi.admin.blackouts });
  const from = isoDate(new Date());
  const visits = useQuery({ queryKey: ['admin-visits', from], queryFn: () => siteApi.admin.visits(from) });
  const rSlots = useInvalidate('admin-slots');
  const rBlack = useInvalidate('admin-blackouts');
  const [form, setForm] = useState<SlotForm | null>(null);
  const [bo, setBo] = useState<{ date: string; reason: string } | null>(null);
  const [del, setDel] = useState<{ kind: 'slot' | 'blackout'; id: number; label: string } | null>(null);
  const save = useMutation({
    mutationFn: (f: SlotForm) => { const b = { weekday: f.weekday, startTime: f.startTime, durationMinutes: Number(f.durationMinutes), capacity: Number(f.capacity), mode: f.mode, active: f.active }; return withToast(f.id == null ? siteApi.admin.createSlot(b) : siteApi.admin.updateSlot(f.id, b), 'Visit slot saved'); },
    onSuccess: () => { rSlots(); setForm(null); },
  });
  const saveBo = useMutation({ mutationFn: (b: { date: string; reason: string }) => withToast(siteApi.admin.createBlackout({ date: b.date, reason: b.reason || null }), 'Blackout date added'), onSuccess: () => { rBlack(); setBo(null); } });
  const remove = useMutation({
    mutationFn: (d: { kind: 'slot' | 'blackout'; id: number }) => withToast(d.kind === 'slot' ? siteApi.admin.deleteSlot(d.id) : siteApi.admin.deleteBlackout(d.id), 'Deleted'),
    onSuccess: () => { rSlots(); rBlack(); setDel(null); },
  });
  const errors: string[] = [];
  if (form) {
    if (!TIME_RE.test(form.startTime)) errors.push('Start time must be HH:mm (24-hour).');
    const dm = Number(form.durationMinutes), cap = Number(form.capacity);
    if (!Number.isInteger(dm) || dm < 15 || dm > 240) errors.push('Duration must be 15–240 minutes.');
    if (!Number.isInteger(cap) || cap < 1 || cap > 20) errors.push('Capacity must be 1–20.');
  }
  const boErrors: string[] = [];
  if (bo) { if (!bo.date) boErrors.push('Date is required.'); if (bo.reason.length > 120) boErrors.push('Reason must be 120 characters or fewer.'); }
  const steps: WizardStep[] = form ? [{ id: 's', title: 'Slot', error: errors.length > 0, complete: errors.length === 0, content: (
    <div className="space-y-3">
      <ErrorBar errors={errors} />
      <Label htmlFor="s-day">Weekday</Label>
      <select id="s-day" className="block h-10 w-full rounded-md border bg-background px-2" value={form.weekday} onChange={(e) => setForm({ ...form, weekday: Number(e.target.value) })}>{WEEKDAYS.map((w, i) => <option key={w} value={i + 1}>{w}</option>)}</select>
      <Label htmlFor="s-start">Start (HH:mm)</Label><Input id="s-start" value={form.startTime} className={!TIME_RE.test(form.startTime) ? inv : undefined} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
      <Label htmlFor="s-dur">Duration (minutes)</Label><Input id="s-dur" inputMode="numeric" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} />
      <Label htmlFor="s-cap">Capacity</Label><Input id="s-cap" inputMode="numeric" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
      <Label htmlFor="s-mode">Mode</Label>
      <select id="s-mode" className="block h-10 w-full rounded-md border bg-background px-2" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value as SlotForm['mode'] })}><option value="BOTH">Both</option><option value="IN_STORE">In store</option><option value="WHATSAPP_VIDEO">WhatsApp video</option></select>
      <div className="flex items-center gap-3"><Switch id="s-act" checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} /><Label htmlFor="s-act">Active</Label></div>
    </div>) }] : [];
  const slotCols: ColDef<VisitSlotAdmin>[] = [{ headerName: 'Day', valueGetter: (p) => WEEKDAYS[(p.data?.weekday ?? 1) - 1] }, { field: 'startTime' }, { field: 'durationMinutes', headerName: 'Minutes' }, { field: 'capacity' }, { field: 'mode' }, { field: 'active' }];
  const boCols: ColDef<BlackoutAdmin>[] = [{ field: 'date' }, { field: 'reason', flex: 2 }];
  const visitCols: ColDef<VisitDto>[] = [
    { field: 'orderNumber', headerName: 'Booking' }, { field: 'visitDate', headerName: 'Date' }, { field: 'slotStart', headerName: 'Time' }, { field: 'mode' },
    { field: 'branchName', headerName: 'Store' }, { headerName: 'For', valueGetter: (p) => p.data?.shoppingFor.join(', ') }, { field: 'occasion' }, { field: 'budgetBandLabel', headerName: 'Budget' },
    { field: 'peopleCount', headerName: 'People' }, { field: 'whatsappPhone', headerName: 'WhatsApp' }, { field: 'stageLabel', headerName: 'Stage' },
  ];
  return (
    <div className="space-y-4">
      <Header title="Personal shopping visits">
        <BulkUploadDialog title="Bulk upload visit slots" templateName="visit-slots-template.csv" columns={['weekday', 'starttime', 'durationminutes', 'capacity', 'mode', 'active']}
          sampleRow={['ALL', '11:30', '45', '2', 'BOTH', 'true']} onUpload={async (f) => { const r = await siteApi.admin.uploadSlots(f); rSlots(); return r; }} />
        <Button onClick={() => setForm({ id: null, weekday: 1, startTime: '11:30', durationMinutes: '45', capacity: '2', mode: 'BOTH', active: true })}>New slot</Button>
      </Header>
      <p className="text-sm text-muted-foreground">Bookings appear on the order board under “Personal shopping visit” (Stylist). Confirm on WhatsApp, then move to Confirmed.</p>
      <AdminDataGrid<VisitSlotAdmin> rowData={slots.data ?? []} columnDefs={slotCols} height="320px" emptyMessage="No slots."
        actions={[{ label: 'Edit', icon: Pencil, onClick: (r) => setForm({ ...r, startTime: r.startTime.slice(0, 5), durationMinutes: String(r.durationMinutes), capacity: String(r.capacity) }) }, { label: 'Delete', icon: Trash2, danger: true, onClick: (r) => setDel({ kind: 'slot', id: r.id, label: `${WEEKDAYS[r.weekday - 1]} ${r.startTime}` }) }]} />

      <div className="flex flex-wrap items-center justify-between gap-2 pt-4">
        <h2 className="text-xl font-semibold">Blackout dates</h2>
        <div className="flex gap-2">
          <BulkUploadDialog title="Bulk upload blackout dates" templateName="blackout-dates-template.csv" columns={['date', 'reason']} sampleRow={['2026-12-25', 'Stock-taking']}
            onUpload={async (f) => { const r = await siteApi.admin.uploadBlackouts(f); rBlack(); return r; }} />
          <Button variant="outline" onClick={() => setBo({ date: '', reason: '' })}><CalendarClock className="mr-1 h-4 w-4" aria-hidden="true" />Add date</Button>
        </div>
      </div>
      {bo && (
        <div className="space-y-3 rounded-md border p-3">
          <ErrorBar errors={boErrors} />
          <div className="flex flex-wrap items-end gap-3">
            <div><Label htmlFor="bo-d">Date</Label><Input id="bo-d" type="date" value={bo.date} className={!bo.date ? inv : undefined} onChange={(e) => setBo({ ...bo, date: e.target.value })} /></div>
            <div className="min-w-[14rem] flex-1"><Label htmlFor="bo-r">Reason</Label><Input id="bo-r" maxLength={120} value={bo.reason} onChange={(e) => setBo({ ...bo, reason: e.target.value })} /></div>
            <Button disabled={boErrors.length > 0 || saveBo.isPending} onClick={() => saveBo.mutate(bo)}>Save</Button>
            <Button variant="ghost" onClick={() => setBo(null)}>Cancel</Button>
          </div>
        </div>
      )}
      <AdminDataGrid<BlackoutAdmin> rowData={blackouts.data ?? []} columnDefs={boCols} height="260px" emptyMessage="No blackout dates."
        actions={[{ label: 'Delete', icon: Trash2, danger: true, onClick: (r) => setDel({ kind: 'blackout', id: r.id, label: r.date }) }]} />

      <h2 className="pt-4 text-xl font-semibold">Upcoming bookings</h2>
      <AdminDataGrid<VisitDto> rowData={visits.data ?? []} columnDefs={visitCols} height="400px" emptyMessage="No upcoming visits." />

      <StepperSheet open={form != null} onOpenChange={(o) => !o && setForm(null)} title={form?.id == null ? 'New visit slot' : 'Edit visit slot'} steps={steps} canSave={errors.length === 0} saving={save.isPending} onSave={() => form && save.mutate(form)} />
      <ConfirmDialog open={del != null} onOpenChange={(o) => !o && setDel(null)} title="Delete?" description={del?.label} destructive pending={remove.isPending} onConfirm={() => del && remove.mutate(del)} />
    </div>
  );
}

// ───────────────────────── Suggestions ─────────────────────────
type StatusForm = { id: number; title: string; status: SuggestionStatus; publicNote: string; showPublic: boolean };
export function AdminSuggestionsPage() {
  const q = useQuery({ queryKey: ['admin-suggestions'], queryFn: siteApi.admin.suggestions });
  const refresh = useInvalidate('admin-suggestions');
  const [form, setForm] = useState<StatusForm | null>(null);
  const [del, setDel] = useState<SuggestionDto | null>(null);
  const save = useMutation({ mutationFn: (f: StatusForm) => withToast(siteApi.admin.setSuggestionStatus(f.id, { status: f.status, publicNote: f.publicNote || undefined, showPublic: f.showPublic }), 'Suggestion updated'), onSuccess: () => { refresh(); setForm(null); } });
  const remove = useMutation({ mutationFn: (id: number) => withToast(siteApi.admin.deleteSuggestion(id), 'Deleted'), onSuccess: () => { refresh(); setDel(null); } });
  const errors: string[] = [];
  if (form) { if (form.publicNote.length > 300) errors.push('Public note must be 300 characters or fewer.'); if (form.showPublic && form.status === 'NEW') errors.push('Only Planned or Done ideas can be shown publicly.'); }
  const steps: WizardStep[] = form ? [{ id: 'st', title: 'Status', error: errors.length > 0, complete: errors.length === 0, content: (
    <div className="space-y-3">
      <ErrorBar errors={errors} />
      <p className="font-medium">{form.title}</p>
      <Label htmlFor="sg-st">Status</Label>
      <select id="sg-st" className="block h-10 w-full rounded-md border bg-background px-2" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as SuggestionStatus })}><option value="NEW">New</option><option value="PLANNED">Planned</option><option value="DONE">Done</option></select>
      <Label htmlFor="sg-note">Public note</Label><Textarea id="sg-note" maxLength={300} value={form.publicNote} className={form.publicNote.length > 300 ? inv : undefined} onChange={(e) => setForm({ ...form, publicNote: e.target.value })} />
      <div className="flex items-center gap-3"><Switch id="sg-pub" checked={form.showPublic} onCheckedChange={(v) => setForm({ ...form, showPublic: v })} /><Label htmlFor="sg-pub">Show in “Ideas we acted on”</Label></div>
    </div>) }] : [];
  const cols: ColDef<SuggestionDto>[] = [{ field: 'title', flex: 2 }, { field: 'category' }, { field: 'status' }, { field: 'showPublic', headerName: 'Public' }, { field: 'details', flex: 2 }, { field: 'updatedAt', headerName: 'Updated' }];
  return (
    <div className="space-y-4">
      <Header title="Suggestions">
        <BulkUploadDialog title="Bulk upload suggestions" templateName="suggestions-template.csv" columns={['title', 'details', 'category', 'status', 'publicnote', 'showpublic']}
          sampleRow={['Stock more school uniforms', 'Before June', 'RANGE', 'PLANNED', 'Coming before the new term', 'true']} onUpload={async (f) => { const r = await siteApi.admin.uploadSuggestions(f); refresh(); return r; }} />
      </Header>
      {q.isLoading ? <p>Loading…</p> : <AdminDataGrid<SuggestionDto> rowData={q.data ?? []} columnDefs={cols} emptyMessage="No suggestions yet."
        actions={[{ label: 'Set status', icon: CheckCircle2, onClick: (r) => setForm({ id: r.id, title: r.title, status: r.status, publicNote: r.publicNote ?? '', showPublic: r.showPublic }) }, { label: 'Delete', icon: Trash2, danger: true, onClick: (r) => setDel(r) }]} />}
      <StepperSheet open={form != null} onOpenChange={(o) => !o && setForm(null)} title="Update suggestion" steps={steps} canSave={errors.length === 0} saving={save.isPending} onSave={() => form && save.mutate(form)} />
      <ConfirmDialog open={del != null} onOpenChange={(o) => !o && setDel(null)} title="Delete this suggestion?" description={del?.title} destructive pending={remove.isPending} onConfirm={() => del && remove.mutate(del.id)} />
    </div>
  );
}

// ───────────────────────── Site settings ─────────────────────────
export function AdminSiteSettingsPage() {
  const q = useQuery({ queryKey: ['admin-settings'], queryFn: siteApi.admin.settings });
  const qc = useQueryClient();
  const [form, setForm] = useState<{ key: string; value: string; allowed: string[] | null } | null>(null);
  const save = useMutation({ mutationFn: (f: { key: string; value: string }) => withToast(siteApi.admin.setSetting(f.key, f.value), 'Setting saved'), onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-settings'] }); qc.invalidateQueries({ queryKey: ['site-settings'] }); setForm(null); } });
  const errors: string[] = [];
  if (form) {
    if (!form.value.trim()) errors.push('Value is required.');
    if (form.key === 'holdHours' && !(Number.isInteger(Number(form.value)) && Number(form.value) >= 1 && Number(form.value) <= 168)) errors.push('Hold hours must be 1–168.');
  }
  const steps: WizardStep[] = form ? [{ id: 'v', title: 'Value', error: errors.length > 0, complete: errors.length === 0, content: (
    <div className="space-y-3">
      <ErrorBar errors={errors} />
      <Label htmlFor="ss-v">{form.key}</Label>
      {form.allowed && form.allowed.length > 0 && form.key !== 'holdHours' ? (
        <select id="ss-v" className="block h-10 w-full rounded-md border bg-background px-2" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })}>{form.allowed.map((a) => <option key={a}>{a}</option>)}</select>
      ) : <Input id="ss-v" value={form.value} className={errors.length ? inv : undefined} onChange={(e) => setForm({ ...form, value: e.target.value })} />}
    </div>) }] : [];
  const cols: ColDef<SiteSettingAdmin>[] = [{ field: 'key' }, { field: 'value' }, { headerName: 'Allowed', valueGetter: (p) => (p.data?.allowedValues ?? []).join(', '), flex: 2 }, { field: 'updatedAt', headerName: 'Updated' }];
  return (
    <div className="space-y-4">
      <Header title="Site settings">
        <BulkUploadDialog title="Bulk upload settings" templateName="site-settings-template.csv" columns={['key', 'value']} sampleRow={['seasonalBanner', 'sankranti']}
          onUpload={async (f) => { const r = await siteApi.admin.uploadSettings(f); qc.invalidateQueries({ queryKey: ['admin-settings'] }); return r; }} />
      </Header>
      <p className="text-sm text-muted-foreground">seasonalBanner switches the home-page festival band (winter, sankranti, padwa, wedding, diwali or none). holdHours is how long Click &amp; Collect orders are held.</p>
      {q.isLoading ? <p>Loading…</p> : <AdminDataGrid<SiteSettingAdmin> rowData={q.data ?? []} columnDefs={cols} height="300px" emptyMessage="No settings."
        actions={[{ label: 'Edit', icon: Pencil, onClick: (r) => setForm({ key: r.key, value: r.value, allowed: r.allowedValues }) }]} />}
      <StepperSheet open={form != null} onOpenChange={(o) => !o && setForm(null)} title={`Edit — ${form?.key ?? ''}`} steps={steps} canSave={errors.length === 0} saving={save.isPending} onSave={() => form && save.mutate(form)} />
    </div>
  );
}
