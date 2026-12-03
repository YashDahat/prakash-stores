// /shop/:slug — product detail: size picker (with Family Size Card hints), size guide, add to bag for Click & Collect, reviews.
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { MessageCircle, Share2, Ruler } from 'lucide-react';
import { useCart } from '@/cart';
import { useBranch } from '@/context/BranchContext';
import { loyaltyService } from '@/services/loyaltyService';
import { useAuth } from '@/context/AuthContext';
import ProductReviews from '@/components/reviews/ProductReviews';
import RecommendationWidget from '@/components/recommendations/RecommendationWidget';
import { useShopProduct, useFamilySizes, type SizeChartDto } from '@/services/siteApi';
import { formatINR, usePageMeta, whatsappLink } from '@/lib/site';
import { SmartImage, EmptyState, Stamp } from '@/components/site/ui';
import { FavouriteButton, useRuleCoins, CartWorkflowNotice } from '@/components/site/commerce';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';

export function SizeChartTable({ chart }: { chart: SizeChartDto }) {
  const cols = (['chest', 'waist', 'length', 'age'] as const).filter((c) => chart.rows.some((r) => r[c]));
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <caption className="mb-2 text-left text-muted-foreground">{chart.title} · measurements in {chart.unit === 'IN' ? 'inches' : 'cm'}</caption>
        <thead>
          <tr className="border-b"><th scope="col" className="p-2 text-left">Size</th>{cols.map((c) => <th scope="col" key={c} className="p-2 text-left capitalize">{c}</th>)}</tr>
        </thead>
        <tbody>
          {chart.rows.map((r) => (
            <tr key={r.size} className="border-b border-dashed"><th scope="row" className="p-2 text-left">{r.size}</th>{cols.map((c) => <td key={c} className="p-2">{r[c] ?? '—'}</td>)}</tr>
          ))}
        </tbody>
      </table>
      {chart.howToMeasure && <p className="mt-3 text-sm text-muted-foreground">{chart.howToMeasure}</p>}
    </div>
  );
}

export default function ShopProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data, isLoading, isError } = useShopProduct(slug);
  const { addItem } = useCart();
  const { selectedBranchId } = useBranch();
  const { isAuthenticated } = useAuth();
  const family = useFamilySizes();
  const reviewCoins = useRuleCoins('REVIEW');
  const [variantId, setVariantId] = useState<number | null>(null);
  const [guide, setGuide] = useState(false);
  const p = data?.product;
  usePageMeta(p ? `${p.name} · ${formatINR(p.price)}` : 'Shop', p?.description ?? undefined);

  useEffect(() => { setVariantId(null); }, [slug]);
  useEffect(() => {
    if (!p || !isAuthenticated) return;
    const t = window.setTimeout(() => loyaltyService.recordActivity({ type: 'PRODUCT_VIEW', itemType: 'PRODUCT', itemId: p.id }), 10_000);
    return () => window.clearTimeout(t);
  }, [p, isAuthenticated]);

  const sizeHints = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const f of family.data ?? []) {
      for (const s of [f.topSize, f.bottomSize, f.ageBand]) {
        if (!s) continue;
        const k = s.trim().toLowerCase();
        m.set(k, [...(m.get(k) ?? []), f.name]);
      }
    }
    return m;
  }, [family.data]);

  if (isLoading) return <p className="page text-muted-foreground">Loading…</p>;
  if (isError || !p) {
    return <div className="page page--narrow"><EmptyState title="We couldn’t find that item."><Link to="/shop" className="underline">Back to the shop</Link> · <Link to="/support" className="underline">Support</Link></EmptyState></div>;
  }

  const variants = p.variants ?? [];
  const chosen = variants.find((v) => v.id === variantId) ?? null;
  const needsSize = variants.length > 0;
  const outOf = (v: typeof variants[number]) => v.stockTracked && (v.available ?? v.stock ?? 0) <= 0;
  const lowStock = chosen && chosen.stockTracked && chosen.available != null && chosen.available > 0 && chosen.available <= 3 ? chosen.available : null;
  const url = typeof window !== 'undefined' ? window.location.href : '';

  const add = () => {
    if (needsSize && !chosen) { toast.message('Pick a size first'); return; }
    addItem({
      id: `PRODUCT:${p.id}`,
      name: chosen ? `${p.name} (${chosen.label})` : p.name,
      unitPrice: p.price,
      imageUrl: p.imageUrl ?? null,
      variantKey: chosen ? String(chosen.id) : undefined,
      metadata: { itemType: 'PRODUCT', itemId: p.id, workflowCode: p.workflowCode ?? 'click-collect', size: chosen?.label },
    });
    if (isAuthenticated) loyaltyService.recordActivity({ type: 'ADD_TO_CART', itemType: 'PRODUCT', itemId: p.id });
    toast.success('Added to your bag', { action: { label: 'View bag', onClick: () => { window.location.href = '/cart'; } } });
  };

  const share = async () => {
    const text = `${p.name} at Prakash Stores, ${formatINR(p.price)}`;
    if (navigator.share) { try { await navigator.share({ title: p.name, text, url }); } catch { /* cancelled */ } }
    else window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank', 'noopener');
  };

  return (
    <div className="page">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground"><Link to="/shop" className="underline">Shop</Link> / {p.category ?? 'Clothing'}</nav>
      <CartWorkflowNotice />
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="relative lg:col-span-6">
          <SmartImage src={p.imageUrl} alt={p.name} className="fold aspect-[4/5] w-full text-white" sizes="(min-width:1024px) 50vw, 100vw" />
          <FavouriteButton productId={p.id} name={p.name} className="absolute right-3 top-3" />
        </div>
        <div className="space-y-6 lg:col-span-6">
          <div>
            {data.facet?.newArrival && <Stamp className="mb-2">New</Stamp>}
            <h1 className="t-h1">{p.name}</h1>
            <p className="mt-2 text-2xl font-bold">{formatINR(p.price)}</p>
            <p className="text-sm text-muted-foreground">Placeholder price, confirm at the counter.</p>
          </div>
          {p.description && <p>{p.description}</p>}

          {needsSize && (
            <fieldset>
              <div className="mb-2 flex items-center justify-between">
                <legend className="t-label">Choose a size</legend>
                {data.sizeChart && (
                  <button type="button" className="inline-flex min-h-11 items-center gap-1 text-sm underline" onClick={() => setGuide(true)}>
                    <Ruler className="h-4 w-4" aria-hidden="true" /> Size guide
                  </button>
                )}
              </div>
              <div role="radiogroup" aria-label="Size" className="flex flex-wrap gap-2">
                {variants.map((v) => {
                  const who = sizeHints.get(v.label.trim().toLowerCase());
                  return (
                    <button key={v.id} type="button" role="radio" aria-checked={variantId === v.id} disabled={outOf(v)}
                      className="size-tag relative" onClick={() => setVariantId(v.id)}
                      title={who ? `Your Size Card: ${who.join(', ')}` : undefined}>
                      {v.label}
                      {who && <span className="absolute -right-1 -top-2 rounded-sm bg-[hsl(var(--saffron))] px-1 text-[0.65rem] font-bold text-[hsl(222_22%_15%)]">{who[0]}</span>}
                    </button>
                  );
                })}
              </div>
              {sizeHints.size > 0 && <p className="mt-2 text-sm text-muted-foreground">Saffron tags show sizes from your Family Size Card.</p>}
              {isAuthenticated && sizeHints.size === 0 && <p className="mt-2 text-sm"><Link to="/my/family-sizes" className="underline">Save your family’s sizes</Link> to see them here.</p>}
              {lowStock && <p className="mt-2 text-sm font-semibold text-madder">Only {lowStock} left in {chosen!.label}</p>}
            </fieldset>
          )}

          <div className="space-y-3">
            <button type="button" className="btn-saffron w-full sm:w-auto" onClick={add}>Add to bag, collect in store</button>
            <p className="text-sm">Try before you pay: reserve now, pay at the counter for what fits.</p>
            <p className="text-sm">Unsure of the size? <Link to="/visit" className="font-semibold underline">Book a free visit</Link></p>
          </div>

          {p.features && p.features.length > 0 && (
            <ul className="space-y-1">{p.features.map((f) => <li key={f} className="flex gap-2"><span aria-hidden="true" className="text-saffron">—</span>{f}</li>)}</ul>
          )}

          <div className="flex flex-wrap gap-3">
            <a className="btn-line" target="_blank" rel="noopener noreferrer"
              href={whatsappLink(`Hi Prakash Stores, is ${p.name} available in size ${chosen?.label ?? '___'}? ${url}`)}>
              <MessageCircle className="h-4 w-4" aria-hidden="true" /> Ask about this item
            </a>
            <button type="button" className="btn-line" onClick={share}><Share2 className="h-4 w-4" aria-hidden="true" /> Share</button>
          </div>
        </div>
      </div>

      <section id="reviews" className="mt-16 space-y-4" aria-labelledby="reviews-title">
        <h2 id="reviews-title" className="t-h2">Ratings</h2>
        <p className="text-sm text-muted-foreground">
          Rate it{reviewCoins ? `: earns ${reviewCoins} coins` : ''} for any honest rating, good or bad. We never hide or reorder reviews. <Link to="/loyalty-terms" className="underline">Loyalty terms</Link>
        </p>
        <ProductReviews productId={p.id} />
      </section>

      <section className="mt-16 space-y-10">
        <RecommendationWidget itemType="PRODUCT" itemId={p.id} type="CROSS_SELL" branchId={selectedBranchId ?? undefined} />
        <RecommendationWidget itemType="PRODUCT" itemId={p.id} type="UPSELL" branchId={selectedBranchId ?? undefined} />
      </section>

      {data.sizeChart && (
        <Sheet open={guide} onOpenChange={setGuide}>
          <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
            <SheetHeader><SheetTitle>Size guide</SheetTitle></SheetHeader>
            <div className="py-4"><SizeChartTable chart={data.sizeChart} /></div>
            <p className="text-sm text-muted-foreground">A general guide; fit varies by style. Unsure? <Link to="/visit" className="underline">Book a free visit</Link>.</p>
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}
