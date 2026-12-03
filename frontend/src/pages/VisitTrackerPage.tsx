// /visits/:orderId — personal shopping visit confirmation + tracker, .ics download, cancel, feedback.
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarPlus } from 'lucide-react';
import { useOrder, useCancelOrder } from '@/hooks/orderHooks';
import FeedbackForm from '@/components/FeedbackForm';
import { siteApi, useWorkflowGuide, type VisitDto } from '@/services/siteApi';
import { BUSINESS, STORES, formatDate, formatTime, usePageMeta } from '@/lib/site';
import { ThreadTimeline, useRuleCoins } from '@/components/site/commerce';
import { NeedHelp, Stamp, ContactButtons } from '@/components/site/ui';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

function downloadIcs(v: VisitDto, where: string) {
  const [y, m, d] = v.visitDate.split('-').map(Number);
  const [hh, mm] = v.slotStart.split(':').map(Number);
  const start = new Date(y, m - 1, d, hh, mm);
  const end = new Date(start.getTime() + (v.durationMinutes || 45) * 60_000);
  const f = (x: Date) => x.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Prakash Stores//Visit//EN', 'BEGIN:VEVENT',
    `UID:visit-${v.orderId}@prakash-stores`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(start)}`, `DTEND:${f(end)}`,
    `SUMMARY:Personal shopping visit · Prakash Stores`, `LOCATION:${where.replace(/,/g, '\\,')}`,
    `DESCRIPTION:Booking ${v.orderNumber}. Questions? +91 93710 25731`, 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  const a = document.createElement('a');
  a.href = url; a.download = `prakash-stores-visit-${v.orderNumber}.ics`; a.click();
  URL.revokeObjectURL(url);
}

export default function VisitTrackerPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const [params] = useSearchParams();
  const id = orderId ? Number(orderId) : null;
  const { data: order } = useOrder(id);
  const visit = useQuery({ queryKey: ['visit', id], queryFn: () => siteApi.visit(id as number), enabled: id != null });
  const guide = useWorkflowGuide('style-visit');
  const cancel = useCancelOrder();
  const feedbackCoins = useRuleCoins('FEEDBACK');
  const [confirming, setConfirming] = useState(false);
  usePageMeta('Your personal shopping visit');

  if (visit.isLoading) return <p className="page page--narrow text-muted-foreground">Loading your visit…</p>;
  const v = visit.data;
  if (!v) return <div className="page page--narrow"><p>We couldn’t find that visit.</p><p className="mt-2"><Link to="/my" className="underline">My orders & visits</Link> · <Link to="/support" className="underline">Support</Link></p></div>;

  const stage = order?.currentStageCode ?? v.currentStageCode;
  const store = STORES.find((s) => s.slug === v.branchSlug) ?? STORES[0];
  const where = v.mode === 'IN_STORE' ? `${store.name}, ${store.address}` : 'WhatsApp video call';
  const cancelled = stage === 'CANCELLED';
  const visited = stage === 'VISITED';

  return (
    <div className="page page--narrow space-y-8">
      <div>
        <p className="t-label text-saffron">Personal shopping visit · {v.orderNumber}</p>
        <h1 className="t-h1 mt-1">{cancelled ? 'Visit cancelled' : visited ? 'Thanks for visiting' : params.get('new') ? 'You’re booked in' : 'Your visit'}</h1>
        {params.get('new') && !cancelled && <Stamp press className="mt-3">Booked</Stamp>}
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="t-h3 mb-4">Progress</h2>
          {guide.data && <ThreadTimeline stages={guide.data.stages} current={stage} overrides={{ BOOKED: 'we’ll WhatsApp you within 2 hours to confirm' }} />}
        </div>
        <div className="space-y-4">
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-sm border bg-card p-4">
            <dt className="font-semibold">When</dt><dd>{formatDate(v.visitDate)}, {formatTime(v.slotStart)} · about {v.durationMinutes} min</dd>
            <dt className="font-semibold">Where</dt><dd>{v.mode === 'IN_STORE' ? `${store.short} showroom` : 'WhatsApp video call'}</dd>
            <dt className="font-semibold">For</dt><dd>{v.shoppingFor.join(', ')} · {v.peopleCount}</dd>
            <dt className="font-semibold">Occasion</dt><dd>{v.occasion}</dd>
            <dt className="font-semibold">Budget</dt><dd>{v.budgetBandLabel}</dd>
            {v.sizesNote && <><dt className="font-semibold">Sizes</dt><dd>{v.sizesNote}</dd></>}
            <dt className="font-semibold">WhatsApp</dt><dd>{v.whatsappPhone}</dd>
          </dl>
          {!cancelled && !visited && (
            <button type="button" className="btn-line" onClick={() => downloadIcs(v, where)}><CalendarPlus className="h-4 w-4" aria-hidden="true" /> Add to calendar</button>
          )}
          {v.mode === 'IN_STORE' && <ContactButtons store={store} compact />}
        </div>
      </div>

      {visited && order && (
        <section className="space-y-3 rounded-sm border bg-card p-4">
          <h2 className="t-h3">How was your visit?</h2>
          {!order.feedbackSubmitted ? <><p>Tell us{feedbackCoins ? `: earns ${feedbackCoins} coins` : ''}.</p><FeedbackForm orderId={order.id} /></> : <p className="text-muted-foreground">Thanks for your feedback.</p>}
          <p>Bought something? <Link to="/my" className="underline">Rate it from your orders</Link>.</p>
          <p className="text-sm">Happy? <a href={BUSINESS.googleReviewUrl} className="underline" target="_blank" rel="noopener noreferrer">A Google review helps neighbours find us</a>.</p>
        </section>
      )}

      {order?.cancellable && !cancelled && (
        <div>
          <button type="button" className="btn-line" onClick={() => setConfirming(true)}>Cancel visit</button>
          <p className="mt-1 text-sm text-muted-foreground">Free visit, nothing to refund.</p>
        </div>
      )}

      <NeedHelp what="this visit" />

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader><DialogTitle>Cancel this visit?</DialogTitle><DialogDescription>It’s free, so there’s nothing to refund. You can book again any time.</DialogDescription></DialogHeader>
          <DialogFooter className="gap-2">
            <button type="button" className="btn-line" onClick={() => setConfirming(false)}>Keep my visit</button>
            <button type="button" className="btn-saffron" disabled={cancel.isPending || !order}
              onClick={() => order && cancel.mutate({ id: order.id, reason: 'Cancelled by customer' }, { onSuccess: () => { setConfirming(false); visit.refetch(); } })}>
              {cancel.isPending ? 'Cancelling…' : 'Yes, cancel'}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
