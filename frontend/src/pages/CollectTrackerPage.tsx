// /collect/:orderId — Click & Collect confirmation + tracker: stage thread, pickup plan, cancel with refund preview, feedback.
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useOrder, useCancelOrder } from '@/hooks/orderHooks';
import FeedbackForm from '@/components/FeedbackForm';
import { withToast } from '@/lib/apiToast';
import { siteApi, useWorkflowGuide, useSiteSettings, type PickupPlanInput } from '@/services/siteApi';
import { STORES, BUSINESS, addDays, formatDate, formatINR, isIndianMobile, isoDate, usePageMeta } from '@/lib/site';
import { ThreadTimeline, useRuleCoins } from '@/components/site/commerce';
import { FormErrors, NeedHelp, Stamp, ContactButtons, invalidCls } from '@/components/site/ui';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

function PickupPlanEditor({ orderId, defaultBranchSlug }: { orderId: number; defaultBranchSlug: string }) {
  const qc = useQueryClient();
  const plan = useQuery({ queryKey: ['pickup-plan', orderId], queryFn: () => siteApi.pickupPlan(orderId), retry: false });
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<PickupPlanInput>({ pickupDate: isoDate(new Date()), windowId: 0, branchSlug: defaultBranchSlug });
  const windows = useQuery({ queryKey: ['pickup-windows', form.pickupDate], queryFn: () => siteApi.pickupWindows(form.pickupDate), enabled: editing });
  const save = useMutation({
    mutationFn: (b: PickupPlanInput) => withToast(siteApi.savePickupPlan(orderId, b), 'Pickup plan saved'),
    onSuccess: (p) => { qc.setQueryData(['pickup-plan', orderId], p); setEditing(false); },
  });

  useEffect(() => {
    if (plan.data) setForm({
      pickupDate: plan.data.pickupDate, windowId: plan.data.windowId, branchSlug: plan.data.branchSlug,
      collectorName: plan.data.collectorName ?? '', collectorPhone: plan.data.collectorPhone ?? '', note: plan.data.note ?? '',
    });
  }, [plan.data]);

  const days = [0, 1, 2, 3].map((n) => isoDate(addDays(new Date(), n)));
  const errors: string[] = [];
  if (!form.windowId) errors.push('Choose a pickup time.');
  if (form.collectorName && form.collectorName.length > 60) errors.push('Collector name must be 60 characters or fewer.');
  if (form.collectorPhone && !isIndianMobile(form.collectorPhone)) errors.push('Collector phone must be a 10-digit Indian mobile number.');
  if (form.note && form.note.length > 200) errors.push('Note must be 200 characters or fewer.');
  const [touched, setTouched] = useState(false);

  const editable = plan.data?.editable ?? true;

  if (!editing) {
    return (
      <div className="rounded-sm border bg-card p-4">
        <h2 className="t-h3">Pickup plan</h2>
        {plan.data ? (
          <p className="mt-1">{formatDate(plan.data.pickupDate)}, {plan.data.windowLabel} at {plan.data.branchName}
            {plan.data.collectorName && <> · collected by {plan.data.collectorName}</>}</p>
        ) : (
          <p className="mt-1 text-muted-foreground">Any time within the hold period after your “Ready” message. Want a set time? Choose one below.</p>
        )}
        {editable && <button type="button" className="btn-line mt-3" onClick={() => setEditing(true)}>{plan.data ? 'Change pickup plan' : 'Choose pickup day & time'}</button>}
      </div>
    );
  }

  return (
    <form className="space-y-4 rounded-sm border bg-card p-4" onSubmit={(e) => { e.preventDefault(); setTouched(true); if (errors.length === 0) save.mutate({ ...form, collectorName: form.collectorName || undefined, collectorPhone: form.collectorPhone || undefined, note: form.note || undefined }); }}>
      <h2 className="t-h3">Pickup plan</h2>
      {touched && <FormErrors errors={errors} />}
      <fieldset>
        <legend className="t-label mb-2">Counter</legend>
        <div className="flex flex-wrap gap-2">
          {STORES.map((s) => (
            <button key={s.slug} type="button" className="size-tag" aria-pressed={form.branchSlug === s.slug} onClick={() => setForm({ ...form, branchSlug: s.slug })}>{s.short}</button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="t-label mb-2">Day</legend>
        <div className="flex flex-wrap gap-2">
          {days.map((d, i) => (
            <button key={d} type="button" className="size-tag" aria-pressed={form.pickupDate === d} onClick={() => setForm({ ...form, pickupDate: d, windowId: 0 })}>
              {i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : formatDate(d)}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="t-label mb-2">Time</legend>
        {windows.isLoading ? <p className="text-sm text-muted-foreground">Loading times…</p> : (
          <div className={`flex flex-wrap gap-2 rounded-sm ${touched && !form.windowId ? 'ring-2 ring-destructive' : ''}`}>
            {(windows.data ?? []).map((w) => (
              <button key={w.id} type="button" className="size-tag" disabled={!w.available} aria-pressed={form.windowId === w.id} onClick={() => setForm({ ...form, windowId: w.id })}>{w.label}</button>
            ))}
            {(windows.data ?? []).length === 0 && <p className="text-sm text-muted-foreground">No pickup times on this day.</p>}
          </div>
        )}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="pp-name">Someone else collecting? Their name (optional)</Label>
          <Input id="pp-name" value={form.collectorName ?? ''} maxLength={60} onChange={(e) => setForm({ ...form, collectorName: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="pp-phone">Their phone (optional)</Label>
          <Input id="pp-phone" inputMode="tel" placeholder="98xxxxxxxx" value={form.collectorPhone ?? ''}
            className={touched && form.collectorPhone && !isIndianMobile(form.collectorPhone) ? invalidCls : undefined}
            onChange={(e) => setForm({ ...form, collectorPhone: e.target.value })} />
        </div>
      </div>
      <div>
        <Label htmlFor="pp-note">Note for the counter (optional)</Label>
        <Textarea id="pp-note" maxLength={200} value={form.note ?? ''} onChange={(e) => setForm({ ...form, note: e.target.value })} />
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn-saffron" disabled={save.isPending || errors.length > 0}>{save.isPending ? 'Saving…' : 'Save pickup plan'}</button>
        <button type="button" className="btn-line" onClick={() => setEditing(false)}>Cancel</button>
      </div>
    </form>
  );
}

export default function CollectTrackerPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const [params] = useSearchParams();
  const id = orderId ? Number(orderId) : null;
  const { data: order, isLoading, isError } = useOrder(id);
  const guide = useWorkflowGuide('click-collect');
  const hold = useSiteSettings().data?.holdHours ?? 48;
  const cancel = useCancelOrder();
  const feedbackCoins = useRuleCoins('FEEDBACK');
  const reviewCoins = useRuleCoins('REVIEW');
  const [confirming, setConfirming] = useState(false);
  usePageMeta(order ? `Order ${order.orderNumber}` : 'Your order');

  const store = useMemo(() => {
    const name = order?.branchName?.toLowerCase() ?? '';
    return STORES.find((s) => name.includes(s.short.toLowerCase())) ?? STORES[0];
  }, [order]);

  if (isLoading) return <p className="page page--narrow text-muted-foreground">Loading your order…</p>;
  if (isError || !order) {
    return <div className="page page--narrow"><p>We couldn’t find that order.</p><p className="mt-2"><Link to="/my" className="underline">My orders & visits</Link> · <Link to="/support" className="underline">Support</Link></p></div>;
  }
  if (order.workflowCode !== 'click-collect') {
    return <div className="page page--narrow"><p>This isn’t a Click & Collect order. <Link to={`/orders/${order.id}`} className="underline">View it here</Link>.</p></div>;
  }

  const stage = order.currentStageCode;
  const collected = stage === 'COLLECTED';
  const cancelled = stage === 'CANCELLED';
  const paidOnline = order.paymentMode === 'ONLINE' && order.paymentState === 'PAID';
  const refundText = paidOnline && order.refundPreview != null && order.refundPreview > 0
    ? `${formatINR(order.refundPreview)} back to your UPI/card in 5–7 working days.`
    : 'Nothing to refund.';

  return (
    <div className="page page--narrow space-y-8">
      <div>
        <p className="t-label text-saffron">Click &amp; Collect · {order.orderNumber}</p>
        <h1 className="t-h1 mt-1">
          {cancelled ? 'Order cancelled' : collected ? 'Collected, enjoy!' : stage === 'READY' ? 'Ready at the counter' : params.get('new') ? 'Thank you, your order is in' : 'Your order'}
        </h1>
        {params.get('new') && !cancelled && <Stamp press className="mt-3">Order placed</Stamp>}
      </div>

      {order.paymentMode === 'ONLINE' && order.paymentState === 'AWAITING_PAYMENT' && (
        <p role="status" className="rounded-sm border border-[hsl(var(--madder))] p-3">Payment not completed yet. <Link to={`/orders/${order.id}`} className="underline">Pay from your order page</Link>, or call us to switch to pay at the counter.</p>
      )}

      <section aria-labelledby="progress-title" className="grid gap-8 md:grid-cols-2">
        <div>
          <h2 id="progress-title" className="t-h3 mb-4">Progress</h2>
          {guide.data ? (
            <ThreadTimeline stages={guide.data.stages} current={stage} overrides={{ READY: `we hold it for ${hold} hours` }} />
          ) : <p className="text-muted-foreground">{stage}</p>}
        </div>
        <div className="space-y-4">
          <div className="rounded-sm border bg-card p-4">
            <h2 className="t-h3">Items</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {order.items.map((it, i) => <li key={i} className="flex justify-between gap-3"><span>{it.name}{it.variantLabel ? ` (${it.variantLabel})` : ''} × {it.quantity}</span><span>{formatINR(it.unitPrice * it.quantity)}</span></li>)}
            </ul>
            {order.adjustments.map((a) => <p key={a.code} className="flex justify-between text-sm text-muted-foreground"><span>{a.label}</span><span>{formatINR(a.amount)}</span></p>)}
            <p className="mt-2 flex justify-between border-t pt-2 font-bold"><span>Total</span><span>{formatINR(order.total)}</span></p>
            <p className="text-sm text-muted-foreground">
              {order.paymentMode === 'PAY_AT_COUNTER' ? (order.paymentState === 'PAID' ? 'Paid at the counter' : 'Pay at the counter when you collect (UPI, card or cash)') : order.paymentState === 'PAID' ? 'Paid online' : order.paymentState.replace('_', ' ').toLowerCase()}
            </p>
          </div>
          <div className="rounded-sm border bg-card p-4">
            <h2 className="t-h3">{order.branchName ?? store.name}</h2>
            <p className="text-sm text-muted-foreground">{store.address} · {BUSINESS.hours}</p>
            <ContactButtons store={store} compact className="mt-3" />
          </div>
        </div>
      </section>

      {!cancelled && !collected && <PickupPlanEditor orderId={order.id} defaultBranchSlug={store.slug} />}

      {collected && (
        <section className="space-y-3 rounded-sm border bg-card p-4" aria-labelledby="after-title">
          <h2 id="after-title" className="t-h3">How did it go?</h2>
          {!order.feedbackSubmitted ? (
            <>
              <p>Tell us how it went{feedbackCoins ? `: earns ${feedbackCoins} coins` : ''}.</p>
              <FeedbackForm orderId={order.id} />
            </>
          ) : <p className="text-muted-foreground">Thanks for your feedback.</p>}
          <p className="font-semibold">Rate what you bought{reviewCoins ? ` (earns ${reviewCoins} coins for any honest rating)` : ''}:</p>
          <ul className="list-disc pl-5 text-sm">
            {order.items.map((it, i) => <li key={i}><Link className="underline" to={`/shop/p/${it.itemId}`}>{it.name}</Link></li>)}
          </ul>
          <p className="text-sm">Happy? <a href={BUSINESS.googleReviewUrl} className="underline" target="_blank" rel="noopener noreferrer">A Google review helps neighbours find us</a>.</p>
        </section>
      )}

      {order.cancellable && !cancelled && (
        <div>
          <button type="button" className="btn-line" onClick={() => setConfirming(true)}>Cancel order</button>
          <p className="mt-1 text-sm text-muted-foreground">You can cancel until you collect. {refundText}</p>
        </div>
      )}

      <NeedHelp />

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel this order?</DialogTitle>
            <DialogDescription>{refundText}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <button type="button" className="btn-line" onClick={() => setConfirming(false)}>Keep my order</button>
            <button type="button" className="btn-saffron" disabled={cancel.isPending}
              onClick={() => cancel.mutate({ id: order.id, reason: 'Cancelled by customer' }, { onSuccess: () => setConfirming(false) })}>
              {cancel.isPending ? 'Cancelling…' : 'Yes, cancel'}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
