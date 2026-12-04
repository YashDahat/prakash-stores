// /shop — the online shelf for Click & Collect, with filters for audience, size, colour, price, brand, search and sort.
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import { useBranch } from '@/context/BranchContext';
import { useShopFacets, useShopProducts, useMyVisits, type ShopQuery } from '@/services/siteApi';
import { usePageMeta, readFlag, writeFlag, whatsappLink } from '@/lib/site';
import { ProductCard, CartWorkflowNotice } from '@/components/site/commerce';
import { EmptyState } from '@/components/site/ui';
import { useAuth } from '@/context/AuthContext';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';

const PRICE_BANDS = [
  { key: 'u800', label: 'Under ₹800', min: undefined, max: 799 },
  { key: '800-1200', label: '₹800–₹1,200', min: 800, max: 1200 },
  { key: 'o1200', label: 'Over ₹1,200', min: 1201, max: undefined },
];
const AUD_LABEL: Record<string, string> = { MEN: 'Men', WOMEN: 'Women', KIDS: 'Kids', FAMILY: 'Family' };

export default function ShopPage() {
  usePageMeta('Shop family clothing online, collect in store', 'Shirts, jeans, kurtis, kurta sets and kidswear. Order online and collect at our Aundh Road or Khadki counter in Pune.');
  const [params, setParams] = useSearchParams();
  const { selectedBranchId } = useBranch();
  const { isAuthenticated } = useAuth();
  const visits = useMyVisits();
  const [sheet, setSheet] = useState(false);
  const [hintHidden, setHintHidden] = useState(() => readFlag('ps-hint-visit'));

  const band = PRICE_BANDS.find((b) => b.key === params.get('price'));
  const query: ShopQuery = useMemo(() => ({
    audience: params.get('audience') ?? undefined,
    size: params.get('size') ?? undefined,
    colour: params.get('colour') ?? undefined,
    brand: params.get('brand') ?? undefined,
    q: params.get('q') ?? undefined,
    sort: params.get('sort') ?? undefined,
    festive: params.get('festive') === 'true' ? true : undefined,
    minPrice: band?.min, maxPrice: band?.max,
    branchId: selectedBranchId ?? undefined,
  }), [params, band, selectedBranchId]);

  const facets = useShopFacets();
  const products = useShopProducts(query);

  const set = (k: string, v: string | null) => {
    const next = new URLSearchParams(params);
    if (v == null || v === '' || next.get(k) === v) next.delete(k); else next.set(k, v);
    setParams(next, { replace: true });
  };
  const activeCount = ['audience', 'size', 'colour', 'brand', 'price', 'festive', 'q'].filter((k) => params.get(k)).length;

  const filters = (
    <div className="space-y-6">
      <fieldset>
        <legend className="t-label mb-2">For</legend>
        <div className="flex flex-wrap gap-2">
          {(facets.data?.audiences ?? ['MEN', 'WOMEN', 'KIDS']).map((a) => (
            <button key={a} type="button" className="size-tag" aria-pressed={params.get('audience') === a} onClick={() => set('audience', a)}>{AUD_LABEL[a] ?? a}</button>
          ))}
        </div>
      </fieldset>
      {facets.data && facets.data.sizes.length > 0 && (
        <fieldset>
          <legend className="t-label mb-2">Size</legend>
          <div className="flex flex-wrap gap-2">
            {facets.data.sizes.map((s) => (
              <button key={s} type="button" className="size-tag text-sm" aria-pressed={params.get('size') === s} onClick={() => set('size', s)}>{s}</button>
            ))}
          </div>
        </fieldset>
      )}
      {facets.data && facets.data.colours.length > 0 && (
        <fieldset>
          <legend className="t-label mb-2">Colour</legend>
          <div className="flex flex-wrap gap-2">
            {facets.data.colours.map((c) => (
              <button key={c.name} type="button" className="size-tag gap-2 text-sm" aria-pressed={params.get('colour') === c.name} onClick={() => set('colour', c.name)}>
                {c.hex && <span aria-hidden="true" className="inline-block h-4 w-4 rounded-full border" style={{ background: c.hex }} />}{c.name}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend className="t-label mb-2">Price</legend>
        <div className="flex flex-wrap gap-2">
          {PRICE_BANDS.map((b) => (
            <button key={b.key} type="button" className="size-tag text-sm" aria-pressed={params.get('price') === b.key} onClick={() => set('price', b.key)}>{b.label}</button>
          ))}
        </div>
      </fieldset>
      {facets.data && facets.data.brands.length > 0 && (
        <fieldset>
          <legend className="t-label mb-2">Brand</legend>
          <div className="flex flex-wrap gap-2">
            {facets.data.brands.map((b) => (
              <button key={b} type="button" className="size-tag text-sm" aria-pressed={params.get('brand') === b} onClick={() => set('brand', b)}>{b}</button>
            ))}
          </div>
        </fieldset>
      )}
      <button type="button" className="size-tag text-sm" aria-pressed={params.get('festive') === 'true'} onClick={() => set('festive', 'true')}>Festive edit</button>
      {activeCount > 0 && <button type="button" className="block underline" onClick={() => setParams(new URLSearchParams(), { replace: true })}>Clear filters</button>}
    </div>
  );

  const showVisitHint = !hintHidden && (!isAuthenticated || (visits.data && visits.data.length === 0));

  return (
    <div className="page">
      <header className="mb-6 space-y-2">
        <h1 className="t-h1">Shop</h1>
        <p className="text-muted-foreground">Everything here can be collected at our Aundh Road or Khadki counter.</p>
      </header>
      <CartWorkflowNotice />
      {showVisitHint && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-sm border bg-card p-3 text-sm">
          <p><span className="stamp mr-2 text-xs">New</span>Not sure of the size? <Link to="/visit" className="font-semibold underline">Book a free personal shopping visit</Link>.</p>
          <button type="button" className="min-h-11 px-2 underline" onClick={() => { writeFlag('ps-hint-visit'); setHintHidden(true); }}>Dismiss</button>
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <Label htmlFor="shop-q">Search</Label>
          <Input id="shop-q" type="search" placeholder="Kurti, jeans, frock…" defaultValue={params.get('q') ?? ''}
            onKeyDown={(e) => { if (e.key === 'Enter') set('q', (e.target as HTMLInputElement).value.trim() || null); }}
            onBlur={(e) => { const v = e.target.value.trim(); if (v !== (params.get('q') ?? '')) set('q', v || null); }} />
        </div>
        <div>
          <Label htmlFor="shop-sort">Sort</Label>
          <select id="shop-sort" className="block h-11 rounded-sm border border-input bg-card px-3" value={params.get('sort') ?? 'featured'}
            onChange={(e) => set('sort', e.target.value === 'featured' ? null : e.target.value)}>
            <option value="featured">Featured</option>
            <option value="new">Newest</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
        </div>
        <button type="button" className="btn-line lg:hidden" onClick={() => setSheet(true)}>
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> Filters{activeCount ? ` (${activeCount})` : ''}
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-[16rem_1fr] 2xl:grid-cols-[18rem_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">{filters}</aside>
        <Sheet open={sheet} onOpenChange={setSheet}>
          <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
            <SheetHeader><SheetTitle>Filters</SheetTitle></SheetHeader>
            <div className="py-4">{filters}</div>
            <button type="button" className="btn-saffron w-full" onClick={() => setSheet(false)}>Show results</button>
          </SheetContent>
        </Sheet>

        <section aria-live="polite">
          {products.isLoading ? (
            <p className="text-muted-foreground">Loading the shelf…</p>
          ) : products.isError ? (
            <EmptyState title="We couldn’t load the shelf.">Please try again, or <Link to="/support" className="underline">contact Support</Link>.</EmptyState>
          ) : (products.data ?? []).length === 0 ? (
            <EmptyState title="Nothing in that combination yet.">
              <button type="button" className="underline" onClick={() => setParams(new URLSearchParams(), { replace: true })}>Clear filters</button> or{' '}
              <a href={whatsappLink('Hi Prakash Stores, I am looking for something on your website.')} className="underline" target="_blank" rel="noopener noreferrer">ask us on WhatsApp</a>.
            </EmptyState>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {products.data!.map((it) => <ProductCard key={it.product.id} item={it} />)}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
