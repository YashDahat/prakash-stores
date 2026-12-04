// /visit — book a free personal shopping visit (style-visit workflow): who & what → when & how → review & book.
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { siteApi, useVisitOptions, useFamilySizes, type VisitInput, type VisitMode } from '@/services/siteApi';
import { addDays, formatDate, formatTime, isIndianMobile, isoDate, usePageMeta, STORES } from '@/lib/site';
import { FormErrors, invalidCls } from '@/components/site/ui';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { withToast } from '@/lib/apiToast';

const DRAFT_KEY = 'ps-visit-draft';
type Draft = Omit<VisitInput, 'slotId'> & { slotId: number | null };

const blank = (): Draft => ({
  branchSlug: 'aundh-road', visitDate: '', slotId: null, mode: 'IN_STORE', shoppingFor: [], occasion: '', budgetBand: '',
  peopleCount: 1, sizesNote: '', notes: '', whatsappPhone: '', contactConsent: false,
});

function loadDraft(): Draft {
  try { const raw = sessionStorage.getItem(DRAFT_KEY); if (raw) return { ...blank(), ...JSON.parse(raw), contactConsent: false }; } catch { /* ignore */ }
  return blank();
}

export default function VisitPage() {
  usePageMeta('Book a free personal shopping visit', 'Free 45-minute visit with our team at Aundh Road or Khadki, or on a WhatsApp video call. We’ll have options ready in your sizes and budget.');
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const opts = useVisitOptions();
  const family = useFamilySizes();
  const [d, setD] = useState<Draft>(loadDraft);
  const [step, setStep] = useState(1);
  const [touched, setTouched] = useState<Record<number, boolean>>({});
  const [booking, setBooking] = useState(false);

  useEffect(() => { try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ ...d, contactConsent: false })); } catch { /* ignore */ } }, [d]);

  const from = isoDate(addDays(new Date(), opts.data?.minDaysAhead ?? 1));
  const to = isoDate(addDays(new Date(), Math.min(opts.data?.maxDaysAhead ?? 30, 30)));
  const avail = useQuery({
    queryKey: ['visit-availability', d.branchSlug, from, to],
    queryFn: () => siteApi.availability(from, to, d.branchSlug ?? 'aundh-road'),
    enabled: step >= 2,
  });
  const day = avail.data?.find((x) => x.date === d.visitDate);
  const slots = (day?.slots ?? []).filter((s) => s.mode === 'BOTH' || s.mode === d.mode);
  const slot = slots.find((s) => s.slotId === d.slotId);
  const pMin = opts.data?.peopleMin ?? 1;
  const pMax = opts.data?.peopleMax ?? 6;

  const errs1 = useMemo(() => {
    const e: string[] = [];
    if (d.shoppingFor.length === 0) e.push('Choose who you are shopping for.');
    if (!d.occasion) e.push('Choose the occasion.');
    if (!d.budgetBand) e.push('Choose a budget.');
    if (d.peopleCount < pMin || d.peopleCount > pMax) e.push(`People must be between ${pMin} and ${pMax}.`);
    if ((d.sizesNote ?? '').length > 300) e.push('Sizes note must be 300 characters or fewer.');
    if ((d.notes ?? '').length > 300) e.push('Notes must be 300 characters or fewer.');
    return e;
  }, [d, pMin, pMax]);
  const errs2 = useMemo(() => {
    const e: string[] = [];
    if (!d.visitDate) e.push('Choose a day.');
    if (!d.slotId) e.push('Choose a time.');
    else if (slot && slot.remaining <= 0) e.push('That time is full; choose another.');
    return e;
  }, [d, slot]);
  const errs3 = useMemo(() => {
    const e: string[] = [];
    if (!isIndianMobile(d.whatsappPhone)) e.push('Enter a 10-digit Indian mobile number for WhatsApp.');
    if (!d.contactConsent) e.push('Tick the box so we can WhatsApp you about this visit.');
    return e;
  }, [d]);

  const toggleFor = (v: string) => setD({ ...d, shoppingFor: d.shoppingFor.includes(v) ? d.shoppingFor.filter((x) => x !== v) : [...d.shoppingFor, v] });
  const next = (n: number, errs: string[]) => { setTouched({ ...touched, [n]: true }); if (errs.length === 0) { setStep(n + 1); window.scrollTo({ top: 0 }); } };

  const fillFromCard = () => {
    const txt = (family.data ?? []).map((f) => `${f.name}${f.relation ? ` (${f.relation})` : ''}: ${[f.topSize && `top ${f.topSize}`, f.bottomSize && `bottom ${f.bottomSize}`, f.ageBand].filter(Boolean).join(', ')}`).join('; ');
    setD({ ...d, sizesNote: txt.slice(0, 300) });
  };

  const book = async () => {
    setTouched({ 1: true, 2: true, 3: true });
    if (errs1.length || errs2.length || errs3.length) return;
    if (!isAuthenticated) { navigate('/login?redirect=%2Fvisit'); return; }
    setBooking(true);
    try {
      const res = await withToast(siteApi.bookVisit({ ...d, slotId: d.slotId as number, sizesNote: d.sizesNote || undefined, notes: d.notes || undefined }), 'Visit booked');
      try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
      navigate(`/visits/${res.orderId}?new=1`);
    } catch {
      avail.refetch();
    } finally { setBooking(false); }
  };

  const store = STORES.find((s) => s.slug === d.branchSlug) ?? STORES[0];

  return (
    <div className="page page--narrow space-y-8">
      <header className="space-y-2">
        <p className="t-label text-saffron">Free · about 45 minutes</p>
        <h1 className="t-h1">Book a free personal shopping visit</h1>
        <p className="text-muted-foreground">Tell us who you’re shopping for and we’ll have options ready, in the showroom or on a WhatsApp video call.</p>
      </header>

      <ol className="flex gap-2 text-sm" aria-label="Steps">
        {['Who & what', 'When & how', 'Review'].map((l, i) => (
          <li key={l} aria-current={step === i + 1 ? 'step' : undefined}
            className={`flex-1 border-t-4 pt-2 ${step >= i + 1 ? 'border-[hsl(var(--saffron))] font-semibold' : 'border-border text-muted-foreground'}`}>{i + 1}. {l}</li>
        ))}
      </ol>

      {step === 1 && (
        <section className="space-y-6">
          {touched[1] && <FormErrors errors={errs1} />}
          <fieldset>
            <legend className="t-label mb-2">Shopping for</legend>
            <div className={`flex flex-wrap gap-2 rounded-sm ${touched[1] && d.shoppingFor.length === 0 ? 'ring-2 ring-destructive' : ''}`}>
              {(opts.data?.shoppingFor ?? ['Men', 'Women', 'Kids', 'Whole family']).map((v) => (
                <button key={v} type="button" className="size-tag" aria-pressed={d.shoppingFor.includes(v)} onClick={() => toggleFor(v)}>{v}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="t-label mb-2">Occasion</legend>
            <div className={`flex flex-wrap gap-2 rounded-sm ${touched[1] && !d.occasion ? 'ring-2 ring-destructive' : ''}`}>
              {(opts.data?.occasions ?? []).map((v) => (
                <button key={v} type="button" className="size-tag" aria-pressed={d.occasion === v} onClick={() => setD({ ...d, occasion: v })}>{v}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="t-label mb-2">Budget</legend>
            <div className={`flex flex-wrap gap-2 rounded-sm ${touched[1] && !d.budgetBand ? 'ring-2 ring-destructive' : ''}`}>
              {(opts.data?.budgetBands ?? []).map((b) => (
                <button key={b.code} type="button" className="size-tag" aria-pressed={d.budgetBand === b.code} onClick={() => setD({ ...d, budgetBand: b.code })}>{b.label}</button>
              ))}
            </div>
          </fieldset>
          <div className="max-w-[10rem]">
            <Label htmlFor="v-people">How many people?</Label>
            <Input id="v-people" type="number" min={pMin} max={pMax} value={d.peopleCount}
              className={touched[1] && (d.peopleCount < pMin || d.peopleCount > pMax) ? invalidCls : undefined}
              onChange={(e) => setD({ ...d, peopleCount: Number(e.target.value) })} />
          </div>
          <div>
            <div className="flex flex-wrap items-end justify-between gap-2">
              <Label htmlFor="v-sizes">Sizes (optional)</Label>
              {isAuthenticated && (family.data?.length ?? 0) > 0 && <button type="button" className="min-h-11 text-sm underline" onClick={fillFromCard}>Fill from my Family Size Card</button>}
            </div>
            <Textarea id="v-sizes" maxLength={300} placeholder="e.g. Me: shirt L, waist 34; daughter: 6–7 y" value={d.sizesNote}
              className={touched[1] && (d.sizesNote ?? '').length > 300 ? invalidCls : undefined}
              onChange={(e) => setD({ ...d, sizesNote: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="v-notes">Anything else? (optional)</Label>
            <Textarea id="v-notes" maxLength={300} placeholder="Colours you like, a function date, fabrics to avoid…" value={d.notes} onChange={(e) => setD({ ...d, notes: e.target.value })} />
          </div>
          <button type="button" className="btn-saffron" onClick={() => next(1, errs1)}>Next: when &amp; how</button>
        </section>
      )}

      {step === 2 && (
        <section className="space-y-6">
          {touched[2] && <FormErrors errors={errs2} />}
          <fieldset>
            <legend className="t-label mb-2">How</legend>
            <div className="flex flex-wrap gap-2">
              {([['IN_STORE', 'In the showroom'], ['WHATSAPP_VIDEO', 'WhatsApp video call']] as [VisitMode, string][]).map(([m, l]) => (
                <button key={m} type="button" className="size-tag" aria-pressed={d.mode === m} onClick={() => setD({ ...d, mode: m, slotId: null })}>{l}</button>
              ))}
            </div>
          </fieldset>
          {d.mode === 'IN_STORE' && (
            <fieldset>
              <legend className="t-label mb-2">Which store</legend>
              <div className="flex flex-wrap gap-2">
                {(opts.data?.branches ?? STORES.map((s) => ({ slug: s.slug, name: s.name }))).map((b) => (
                  <button key={b.slug} type="button" className="size-tag" aria-pressed={d.branchSlug === b.slug} onClick={() => setD({ ...d, branchSlug: b.slug, slotId: null })}>{b.name.replace('Prakash Stores, ', '')}</button>
                ))}
              </div>
            </fieldset>
          )}
          <fieldset>
            <legend className="t-label mb-2">Day</legend>
            {avail.isLoading ? <p className="text-muted-foreground">Loading days…</p> : (
              <div className={`flex gap-2 overflow-x-auto pb-2 rounded-sm ${touched[2] && !d.visitDate ? 'ring-2 ring-destructive' : ''}`}>
                {(avail.data ?? []).map((x) => {
                  const free = x.slots.filter((s) => s.mode === 'BOTH' || s.mode === d.mode).reduce((n, s) => n + Math.max(0, s.remaining), 0);
                  return (
                    <button key={x.date} type="button" className="size-tag shrink-0 flex-col px-3 text-sm" disabled={x.blackout || free === 0}
                      aria-pressed={d.visitDate === x.date} onClick={() => setD({ ...d, visitDate: x.date, slotId: null })}
                      title={x.blackout ? x.blackoutReason ?? 'Closed' : undefined}>
                      {formatDate(x.date)}
                    </button>
                  );
                })}
              </div>
            )}
          </fieldset>
          {d.visitDate && (
            <fieldset>
              <legend className="t-label mb-2">Time</legend>
              <div className="flex flex-wrap gap-2">
                {slots.map((s) => (
                  <button key={s.slotId} type="button" className="size-tag flex-col text-sm" disabled={s.remaining <= 0}
                    aria-pressed={d.slotId === s.slotId} onClick={() => setD({ ...d, slotId: s.slotId })}>
                    <span>{formatTime(s.startTime)}</span>
                    <span className="text-xs opacity-80">{s.remaining > 0 ? `${s.remaining} left` : 'Full'}</span>
                  </button>
                ))}
                {slots.length === 0 && <p className="text-sm text-muted-foreground">No times on this day for this kind of visit.</p>}
              </div>
            </fieldset>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-line" onClick={() => setStep(1)}>Back</button>
            <button type="button" className="btn-saffron" onClick={() => next(2, errs2)}>Next: review</button>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="space-y-6">
          {touched[3] && <FormErrors errors={errs3} />}
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-sm border bg-card p-4">
            <dt className="font-semibold">When</dt><dd>{formatDate(d.visitDate)}, {slot ? formatTime(slot.startTime) : ''} · about {slot?.durationMinutes ?? 45} min</dd>
            <dt className="font-semibold">How</dt><dd>{d.mode === 'IN_STORE' ? `In the showroom, ${store.short}` : 'WhatsApp video call'}</dd>
            <dt className="font-semibold">For</dt><dd>{d.shoppingFor.join(', ')} · {d.peopleCount} {d.peopleCount === 1 ? 'person' : 'people'}</dd>
            <dt className="font-semibold">Occasion</dt><dd>{d.occasion}</dd>
            <dt className="font-semibold">Budget</dt><dd>{opts.data?.budgetBands.find((b) => b.code === d.budgetBand)?.label ?? d.budgetBand}</dd>
            <dt className="font-semibold">Price</dt><dd>Free, nothing to pay</dd>
          </dl>
          <div className="max-w-sm">
            <Label htmlFor="v-phone">WhatsApp number</Label>
            <Input id="v-phone" inputMode="tel" autoComplete="tel" placeholder="98xxxxxxxx" value={d.whatsappPhone}
              className={touched[3] && !isIndianMobile(d.whatsappPhone) ? invalidCls : undefined}
              onChange={(e) => setD({ ...d, whatsappPhone: e.target.value })} />
          </div>
          <label htmlFor="v-consent" className="flex min-h-11 items-start gap-3">
            <input id="v-consent" type="checkbox" className="mt-1 h-5 w-5" checked={d.contactConsent} onChange={(e) => setD({ ...d, contactConsent: e.target.checked })} />
            <span>You can contact me on WhatsApp about this visit.</span>
          </label>
          {!isAuthenticated && <p className="text-sm text-muted-foreground">You’ll sign in (or join free) to confirm. Your answers are kept.</p>}
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-line" onClick={() => setStep(2)}>Back</button>
            <button type="button" className="btn-saffron" disabled={booking || (touched[3] && errs3.length > 0)} onClick={book}>
              {booking ? 'Booking…' : isAuthenticated ? 'Book my visit' : 'Sign in to book'}
            </button>
          </div>
        </section>
      )}

      <p className="text-sm text-muted-foreground">Questions first? <Link to="/support" className="underline">Support</Link> · <a href="tel:+919371025731" className="underline">+91 93710 25731</a></p>
    </div>
  );
}
