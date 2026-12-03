// Story, size guide, stores, area (SEO) pages, ways to earn, and suggestions.
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { useSizeCharts, usePublicSuggestions, siteApi, type SuggestionCategory } from '@/services/siteApi';
import { AREAS, BUSINESS, STORES, usePageMeta } from '@/lib/site';
import { Reveal, SectionHead, ContactButtons, FormErrors, invalidCls, SmartImage, Stamp, EmptyState } from '@/components/site/ui';
import { WaysToEarn, useRuleCoins } from '@/components/site/commerce';
import { SizeChartTable } from '@/pages/ShopProductPage';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

// ── /story ──
const BEATS = [
  { title: 'The counter', body: 'Showroom No. 1 opens its doors at Madhukunj, Aundh Road: a family clothing store for the neighbourhood.' },
  { title: 'Two counters', body: 'A second Prakash Stores serves families at 43 Elphinston Road, Khadki.' },
  { title: 'The cloth', body: 'Sizes for every age, kept on the shelf: shirts and jeans, kurtis and kurta sets, frocks and hoodies.' },
  { title: 'The help', body: 'Families across both neighbourhoods rate us 4.2★ on Google, for staff who help you find the fit.' },
  { title: 'December 2026: now online', body: 'Our online shelf opens, with Click & Collect and free personal shopping visits.' },
  { title: 'Next: your ideas', body: 'Tell us what to stock, what to fix, what to try next.', href: '/suggest' },
];

export function StoryPage() {
  usePageMeta('Our story', 'Prakash Stores: family clothing on Aundh Road and in Khadki, Pune.');
  return (
    <div>
      <section className="band-deep section">
        <div className="site-container grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="t-label text-saffron">Our story · आमची गोष्ट</p>
            <h1 className="t-display mt-3">Cloth, counters and the right fit.</h1>
          </div>
          <p className="muted text-lg lg:col-span-5 lg:self-end">We’re a family clothing store. Our story is simple: keep the shelves full for every age, and help each family find what fits.</p>
        </div>
      </section>
      <div className="page page--text">
        <ol className="relative">
          {BEATS.map((b, i) => (
            <Reveal as="li" key={b.title} className="relative flex gap-5 pb-10 last:pb-0">
              {i < BEATS.length - 1 && <span aria-hidden="true" className="absolute left-[1.1rem] top-10 bottom-0 w-[2px]" style={{ backgroundImage: 'repeating-linear-gradient(180deg, hsl(var(--stitch)) 0 8px, transparent 8px 14px)' }} />}
              <span className="relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-sm border-2 border-[hsl(var(--madder))] font-bold text-madder">{i + 1}</span>
              <div>
                <h2 className="t-h3">{b.title}</h2>
                <p className="text-muted-foreground">{b.body}</p>
                {b.href && <Link to={b.href} className="mt-2 inline-block font-semibold underline">Suggest an idea</Link>}
              </div>
            </Reveal>
          ))}
        </ol>
        <SmartImage src={BUSINESS.storefrontPhoto} alt="Prakash Stores showroom on Aundh Road" className="fold mt-12 aspect-[16/9] w-full" sizes="(min-width:768px) 46rem, 100vw" />
        <div className="mt-8 flex flex-wrap gap-3"><Link to="/shop" className="btn-saffron">Shop &amp; collect</Link><Link to="/visit" className="btn-line">Book a free visit</Link></div>
      </div>
    </div>
  );
}

// ── /size-guide ──
export function SizeGuidePage() {
  usePageMeta('Size guide', 'General size charts for men, women and kids at Prakash Stores.');
  const { data, isLoading } = useSizeCharts();
  return (
    <div className="page page--text space-y-6">
      <h1 className="t-h1">Size guide</h1>
      <p className="text-muted-foreground">A general guide; fit varies by style. Unsure? <Link to="/visit" className="underline">Book a free visit</Link> or try it on when you collect.</p>
      {isLoading ? <p>Loading…</p> : !data || data.length === 0 ? <EmptyState title="Size charts are coming soon." /> : (
        <Tabs defaultValue={data[0].code}>
          <TabsList className="flex h-auto flex-wrap">
            {data.map((c) => <TabsTrigger key={c.code} value={c.code} className="min-h-11">{c.title}</TabsTrigger>)}
          </TabsList>
          {data.map((c) => <TabsContent key={c.code} value={c.code} className="pt-4"><SizeChartTable chart={c} /></TabsContent>)}
        </Tabs>
      )}
      <p><Link to="/my/family-sizes" className="underline">Save your family’s sizes</Link> to see them highlighted while you shop.</p>
    </div>
  );
}

// ── /stores ──
export function StoresPage() {
  usePageMeta('Our stores', 'Prakash Stores on Aundh Road (Madhukunj) and in Khadki, Pune. Open 11 am to 9 pm.');
  return (
    <div className="page space-y-8">
      <SectionHead title={<span className="t-h1">Our stores</span>} kicker={`Both open ${BUSINESS.hours}. Collect online orders or book a visit at either.`} />
      <div className="grid gap-8 md:grid-cols-2">
        {STORES.map((s) => (
          <article key={s.slug} className="rounded-sm border bg-card p-6">
            <h2 className="t-h2">{s.short}</h2>
            <p className="mt-2">{s.address}</p>
            <p className="text-muted-foreground">{s.phoneDisplay} · {BUSINESS.hours}</p>
            <ContactButtons store={s} className="mt-4" />
          </article>
        ))}
      </div>
    </div>
  );
}

// ── /near/:area ──
export function NearPage() {
  const { area } = useParams<{ area: string }>();
  const a = AREAS.find((x) => x.slug === area) ?? AREAS[0];
  usePageMeta(`Family clothing near ${a.name}, Pune`, `Prakash Stores: clothes for men, women and kids near ${a.name}. Shop online and collect at our counter, open 11 am to 9 pm.`);
  const ld = useMemo(() => JSON.stringify({
    '@context': 'https://schema.org', '@type': 'ClothingStore', name: 'Prakash Stores', telephone: '+91 93710 25731',
    address: { '@type': 'PostalAddress', streetAddress: 'Showroom No 1, 90 Madhukunj, Aundh Rd', addressLocality: 'Pune', postalCode: '411020', addressRegion: 'MH', addressCountry: 'IN' },
    openingHours: 'Mo-Su 11:00-21:00', areaServed: a.name,
  }), [a]);
  const store = a.slug === 'khadki' ? STORES[1] : STORES[0];
  return (
    <div className="page page--text space-y-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld }} />
      <h1 className="t-h1">Family clothing near {a.name}</h1>
      <p className="text-lg">{a.note} Open {BUSINESS.hours}.</p>
      <p>We stock clothes for men, women and kids: shirts, jeans and kurtas; kurtis, kurta sets and stoles; frocks, kurta-pyjama sets and hoodies for children.</p>
      <p>Order online and collect at the counter (try it on, pay by UPI or at the counter), or book a free personal shopping visit.</p>
      <div className="flex flex-wrap gap-3"><Link to="/shop" className="btn-saffron">Shop &amp; collect</Link><Link to="/visit" className="btn-line">Book a free visit</Link></div>
      <div className="rounded-sm border bg-card p-4">
        <p className="font-semibold">{store.name}</p>
        <p className="text-sm text-muted-foreground">{store.address}</p>
        <ContactButtons store={store} compact className="mt-3" />
      </div>
      <p className="text-sm">Also near: {AREAS.filter((x) => x.slug !== a.slug).map((x, i) => <span key={x.slug}>{i > 0 && ' · '}<Link to={`/near/${x.slug}`} className="underline">{x.name}</Link></span>)}</p>
    </div>
  );
}

// ── /ways-to-earn ──
export function WaysToEarnPage() {
  usePageMeta('Ways to earn coins');
  return (
    <div className="page page--narrow space-y-6">
      <h1 className="t-h1">Ways to earn coins</h1>
      <p className="text-muted-foreground">Coins are a discount on your next Click &amp; Collect order; turn on “use coins” at checkout. Coins are for taking part, never for a good rating. See <Link to="/loyalty-terms" className="underline">loyalty terms</Link>.</p>
      <WaysToEarn />
      <p><Link to="/account" className="underline">See your balance in My account</Link></p>
    </div>
  );
}

// ── /suggest ──
const CATS: { v: SuggestionCategory; l: string }[] = [
  { v: 'RANGE', l: 'What to stock' }, { v: 'SIZES', l: 'Sizes' }, { v: 'SERVICE', l: 'Service' }, { v: 'WEBSITE', l: 'Website' }, { v: 'OTHER', l: 'Other' },
];
export function SuggestPage() {
  usePageMeta('Suggest an idea');
  const { isAuthenticated } = useAuth();
  const coins = useRuleCoins('SUGGESTION');
  const ideas = usePublicSuggestions();
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [category, setCategory] = useState<SuggestionCategory>('RANGE');
  const [touched, setTouched] = useState(false);
  const [sent, setSent] = useState(false);
  const errors: string[] = [];
  if (title.trim().length < 3) errors.push('Give your idea a short title (at least 3 characters).');
  if (title.length > 80) errors.push('Title must be 80 characters or fewer.');
  if (details.length > 500) errors.push('Details must be 500 characters or fewer.');
  const send = useMutation({
    mutationFn: () => siteApi.suggest({ title: title.trim(), details: details.trim() || undefined, category }),
    onSuccess: (r) => {
      toast.success(r.rewardEligible && r.rewardCoins > 0 ? `+${r.rewardCoins} coins, thank you! We read every idea.` : 'Thank you! We read every idea.');
      setSent(true); setTitle(''); setDetails(''); setTouched(false);
      qc.invalidateQueries({ queryKey: ['get-started'] }); qc.invalidateQueries({ queryKey: ['suggestions', 'mine'] });
    },
  });
  return (
    <div>
      <div className="page page--form space-y-4">
        <h1 className="t-h1">Suggest an idea</h1>
        <p className="text-muted-foreground">What should we stock, change or try? {coins ? `Earns up to ${coins} coins for sending an idea.` : ''}</p>
        {sent && <p role="status"><Stamp press>Received</Stamp></p>}
        {!isAuthenticated ? (
          <p><Link to="/login?redirect=%2Fsuggest" className="btn-saffron">Sign in to send an idea</Link></p>
        ) : (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); setTouched(true); if (errors.length === 0) send.mutate(); }}>
            {touched && <FormErrors errors={errors} />}
            <div>
              <Label htmlFor="s-title">Your idea</Label>
              <Input id="s-title" maxLength={80} value={title} className={touched && (title.trim().length < 3 || title.length > 80) ? invalidCls : undefined} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">About</legend>
              <div className="flex flex-wrap gap-2">{CATS.map((c) => <button key={c.v} type="button" className="size-tag text-sm" aria-pressed={category === c.v} onClick={() => setCategory(c.v)}>{c.l}</button>)}</div>
            </fieldset>
            <div>
              <Label htmlFor="s-details">Details (optional)</Label>
              <Textarea id="s-details" maxLength={500} value={details} className={touched && details.length > 500 ? invalidCls : undefined} onChange={(e) => setDetails(e.target.value)} />
            </div>
            <button type="submit" className="btn-saffron" disabled={send.isPending || (touched && errors.length > 0)}>{send.isPending ? 'Sending…' : 'Send idea'}</button>
          </form>
        )}
      </div>
      <div className="page page--narrow pt-0">
        <h2 className="t-h2 mb-4">Ideas we acted on</h2>
        {(ideas.data ?? []).length === 0 ? <p className="text-muted-foreground">Be the first: the ideas we take up will show here.</p> : (
          <ul className="grid gap-3 md:grid-cols-2">
            {ideas.data!.map((i) => (
              <li key={i.id} className="rounded-sm border bg-card p-4">
                <Stamp className="text-xs">{i.status === 'DONE' ? 'Done' : 'Planned'}</Stamp>
                <p className="mt-2 font-semibold">{i.title}</p>
                {i.publicNote && <p className="text-sm text-muted-foreground">{i.publicNote}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
