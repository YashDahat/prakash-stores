// /my — the account hub for site features (orders & visits, Size Card, favourites, checklist, earn, ideas, Support);
// /my/family-sizes — the Family Size Card editor. The foundation /account page stays untouched.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Pencil, Trash2, RotateCcw } from 'lucide-react';
import { useMyOrders } from '@/hooks/orderHooks';
import { loyaltyService } from '@/services/loyaltyService';
import { useCart } from '@/cart';
import {
  useMyVisits, useFavourites, useMySuggestions, useFamilySizes, useSaveFamilySize, useDeleteFamilySize,
  type FamilySize, type FamilySizeInput, type Audience,
} from '@/services/siteApi';
import { formatDate, formatINR, formatTime, usePageMeta } from '@/lib/site';
import { GetStartedCard } from '@/components/site/GetStarted';
import { WaysToEarn } from '@/components/site/commerce';
import { EmptyState, FormErrors, invalidCls, Stamp } from '@/components/site/ui';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { OrderDto } from '@/types/order';

const STAGE_LABEL: Record<string, string> = {
  PLACED: 'Order received', PACKING: 'Picking your sizes', READY: 'Ready at the counter', COLLECTED: 'Collected', CANCELLED: 'Cancelled',
  REQUESTED: 'Request sent', BOOKED: 'Booked', CONFIRMED: 'Confirmed', VISITED: 'Visit done',
};

function BuyAgain({ order }: { order: OrderDto }) {
  const { addItem } = useCart();
  const again = () => {
    for (const it of order.items) {
      addItem({
        id: `${it.itemType}:${it.itemId}`, name: it.variantLabel ? `${it.name} (${it.variantLabel})` : it.name, unitPrice: it.unitPrice,
        imageUrl: it.imageUrl ?? null, variantKey: it.variantKey ?? undefined,
        metadata: { itemType: it.itemType, itemId: it.itemId, workflowCode: 'click-collect' },
      }, it.quantity);
    }
    toast.success('Added to your bag');
  };
  return <button type="button" className="inline-flex min-h-11 items-center gap-1 text-sm underline" onClick={again}><RotateCcw className="h-4 w-4" aria-hidden="true" /> Buy again</button>;
}

export function MyHubPage() {
  usePageMeta('Your corner');
  const me = useQuery({ queryKey: ['loyalty-me'], queryFn: loyaltyService.getMe });
  const orders = useMyOrders();
  const visits = useMyVisits();
  const favs = useFavourites();
  const ideas = useMySuggestions();
  const collects = (orders.data ?? []).filter((o) => o.workflowCode === 'click-collect');

  return (
    <div className="page page--narrow space-y-10">
      <header className="space-y-2">
        <h1 className="t-h1">Your corner</h1>
        {me.data && <p><Stamp>{me.data.coinBalance} coins</Stamp> <span className="ml-2 text-muted-foreground">{me.data.tierName ?? me.data.tier} member</span></p>}
        <p className="text-sm"><Link to="/account" className="underline">My account</Link> (profile, addresses, coin history) · <Link to="/support" className="underline">Support</Link> · <Link to="/loyalty-terms" className="underline">Loyalty terms</Link></p>
      </header>

      <GetStartedCard />

      <section aria-labelledby="my-orders" className="space-y-3">
        <h2 id="my-orders" className="t-h2">Click &amp; Collect orders</h2>
        {orders.isLoading ? <p className="text-muted-foreground">Loading…</p> : collects.length === 0 ? (
          <EmptyState title="No orders yet."><Link to="/shop" className="underline">Shop &amp; collect</Link>: try it on at the counter, pay for what fits.</EmptyState>
        ) : (
          <ul className="divide-y rounded-sm border bg-card">
            {collects.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <Link to={`/collect/${o.id}`} className="font-semibold underline">{o.orderNumber}</Link>
                  <p className="text-sm text-muted-foreground">{formatDate(o.createdAt)} · {o.items.length} item{o.items.length === 1 ? '' : 's'} · {formatINR(o.total)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={o.currentStageCode === 'READY' ? 'stamp' : 'text-sm'}>{STAGE_LABEL[o.currentStageCode ?? ''] ?? o.currentStageCode}</span>
                  {o.currentStageCode === 'COLLECTED' && <BuyAgain order={o} />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="my-visits" className="space-y-3">
        <h2 id="my-visits" className="t-h2">Personal shopping visits</h2>
        {(visits.data ?? []).length === 0 ? (
          <EmptyState title="No visits booked."><Link to="/visit" className="underline">Book a free visit</Link>: we’ll have options ready in your sizes.</EmptyState>
        ) : (
          <ul className="divide-y rounded-sm border bg-card">
            {visits.data!.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <Link to={`/visits/${v.orderId}`} className="font-semibold underline">{formatDate(v.visitDate)}, {formatTime(v.slotStart)}</Link>
                  <p className="text-sm text-muted-foreground">{v.mode === 'IN_STORE' ? v.branchName : 'WhatsApp video'} · {v.occasion}</p>
                </div>
                <span className="text-sm">{v.stageLabel ?? STAGE_LABEL[v.currentStageCode ?? ''] ?? v.currentStageCode}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-sm border bg-card p-4">
          <h2 className="t-h3">Family Size Card</h2>
          <p className="text-sm text-muted-foreground">Everyone’s sizes in one place, highlighted while you shop.</p>
          <Link to="/my/family-sizes" className="btn-line mt-3">Open Size Card</Link>
        </div>
        <div className="rounded-sm border bg-card p-4">
          <h2 className="t-h3">Favourites</h2>
          {(favs.data ?? []).length === 0 ? <p className="text-sm text-muted-foreground">Tap the heart on any item to save it here.</p> : (
            <ul className="mt-2 space-y-1 text-sm">{favs.data!.map((f) => <li key={f.productId}><Link to={`/shop/${f.slug}`} className="underline">{f.name}</Link> · {formatINR(f.price)}</li>)}</ul>
          )}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="t-h2">Ways to earn</h2>
        <WaysToEarn compact />
      </section>

      <section className="space-y-3">
        <h2 className="t-h2">Your ideas</h2>
        {(ideas.data ?? []).length === 0 ? <p className="text-muted-foreground">No ideas yet. <Link to="/suggest" className="underline">Suggest one</Link>.</p> : (
          <ul className="space-y-2">{ideas.data!.map((i) => <li key={i.id} className="flex justify-between gap-3 rounded-sm border bg-card p-3"><span>{i.title}</span><span className="text-sm text-muted-foreground">{i.status === 'NEW' ? 'Received' : i.status === 'PLANNED' ? 'Planned' : 'Done'}</span></li>)}</ul>
        )}
      </section>
    </div>
  );
}

const RELATIONS = ['Self', 'Partner', 'Child', 'Parent', 'Sibling', 'Grandparent', 'Other'];
const AUD: { v: Audience; l: string }[] = [{ v: 'MEN', l: 'Men' }, { v: 'WOMEN', l: 'Women' }, { v: 'KIDS', l: 'Kids' }];
const emptyForm = (): FamilySizeInput => ({ name: '', relation: 'Self', audience: 'MEN', topSize: '', bottomSize: '', ageBand: '', notes: '' });

export function FamilySizesPage() {
  usePageMeta('Family Size Card');
  const { data, isLoading } = useFamilySizes();
  const save = useSaveFamilySize();
  const remove = useDeleteFamilySize();
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<FamilySizeInput | null>(null);
  const [touched, setTouched] = useState(false);

  const errors: string[] = [];
  if (form) {
    if (!form.name.trim()) errors.push('Name is required.');
    if (form.name.length > 40) errors.push('Name must be 40 characters or fewer.');
    if ((form.topSize ?? '').length > 12 || (form.bottomSize ?? '').length > 12) errors.push('Sizes must be 12 characters or fewer.');
    if ((form.notes ?? '').length > 200) errors.push('Notes must be 200 characters or fewer.');
    if (!form.topSize && !form.bottomSize && !form.ageBand) errors.push('Add at least one size or an age band.');
  }
  const open = (f: FamilySize | null) => {
    setTouched(false);
    setEditId(f?.id ?? null);
    setForm(f ? { name: f.name, relation: f.relation ?? 'Other', audience: f.audience, topSize: f.topSize ?? '', bottomSize: f.bottomSize ?? '', ageBand: f.ageBand ?? '', notes: f.notes ?? '' } : emptyForm());
  };
  const submit = () => {
    setTouched(true);
    if (!form || errors.length) return;
    const body: FamilySizeInput = { ...form, name: form.name.trim(), topSize: form.topSize || null, bottomSize: form.bottomSize || null, ageBand: form.ageBand || null, notes: form.notes || null };
    save.mutate({ id: editId, body }, { onSuccess: () => setForm(null) });
  };
  const full = (data?.length ?? 0) >= 8;

  return (
    <div className="page page--narrow space-y-6">
      <p className="text-sm"><Link to="/my" className="underline">← Your corner</Link></p>
      <h1 className="t-h1">Family Size Card</h1>
      <p className="text-muted-foreground">Save sizes for up to 8 people. We highlight them on product pages and can fill them into a visit booking.</p>
      {isLoading ? <p>Loading…</p> : (data ?? []).length === 0 ? (
        <EmptyState title="Add the first person, it takes 20 seconds." />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {data!.map((f) => (
            <li key={f.id} className="rounded-sm border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{f.name} <span className="text-sm font-normal text-muted-foreground">{f.relation}</span></p>
                  <p className="text-sm">{[f.topSize && `Top ${f.topSize}`, f.bottomSize && `Bottom ${f.bottomSize}`, f.ageBand].filter(Boolean).join(' · ')}</p>
                  {f.notes && <p className="text-sm text-muted-foreground">{f.notes}</p>}
                </div>
                <div className="flex">
                  <button type="button" className="grid h-11 w-11 place-items-center" aria-label={`Edit ${f.name}`} onClick={() => open(f)}><Pencil className="h-4 w-4" aria-hidden="true" /></button>
                  <button type="button" className="grid h-11 w-11 place-items-center" aria-label={`Remove ${f.name}`} onClick={() => remove.mutate(f.id)}><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="btn-saffron" disabled={full} onClick={() => open(null)}>{full ? 'Size Card is full (8 people)' : 'Add a person'}</button>

      <Dialog open={form != null} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editId == null ? 'Add a person' : 'Edit sizes'}</DialogTitle></DialogHeader>
          {form && (
            <div className="space-y-4">
              {touched && <FormErrors errors={errors} />}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="fs-name">Name</Label>
                  <Input id="fs-name" maxLength={40} value={form.name} className={touched && !form.name.trim() ? invalidCls : undefined} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="fs-rel">Relation</Label>
                  <select id="fs-rel" className="block h-11 w-full rounded-sm border border-input bg-card px-3" value={form.relation ?? ''} onChange={(e) => setForm({ ...form, relation: e.target.value })}>
                    {RELATIONS.map((r) => <option key={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <fieldset>
                <legend className="mb-2 text-sm font-medium">Shops in</legend>
                <div className="flex gap-2">{AUD.map((a) => <button key={a.v} type="button" className="size-tag" aria-pressed={form.audience === a.v} onClick={() => setForm({ ...form, audience: a.v })}>{a.l}</button>)}</div>
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-3">
                <div><Label htmlFor="fs-top">Top size</Label><Input id="fs-top" maxLength={12} placeholder="L" value={form.topSize ?? ''} onChange={(e) => setForm({ ...form, topSize: e.target.value })} /></div>
                <div><Label htmlFor="fs-bot">Waist / bottom</Label><Input id="fs-bot" maxLength={12} placeholder="34" value={form.bottomSize ?? ''} onChange={(e) => setForm({ ...form, bottomSize: e.target.value })} /></div>
                <div><Label htmlFor="fs-age">Kids: age band</Label><Input id="fs-age" maxLength={20} placeholder="6–7 y" value={form.ageBand ?? ''} onChange={(e) => setForm({ ...form, ageBand: e.target.value })} /></div>
              </div>
              <div><Label htmlFor="fs-notes">Notes (optional)</Label><Input id="fs-notes" maxLength={200} placeholder="Prefers loose fit" value={form.notes ?? ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <button type="button" className="btn-line" onClick={() => setForm(null)}>Cancel</button>
            <button type="button" className="btn-saffron" disabled={save.isPending || (touched && errors.length > 0)} onClick={submit}>{save.isPending ? 'Saving…' : 'Save'}</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
