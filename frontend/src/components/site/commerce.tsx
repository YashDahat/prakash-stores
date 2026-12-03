// Commerce + engagement components: ThreadTimeline, ProductCard, WaysToEarn, CartWorkflowNotice, FavouriteButton.
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatINR, humanMinutes } from '@/lib/site';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/cart';
import {
  useEarnRules, useFavouriteIds, useToggleFavourite, type GuideStage, type ShopItem,
} from '@/services/siteApi';
import { SmartImage, Stamp } from './ui';

/** Workflow progress as a stitched thread; completed stages get a madder stamp. */
export function ThreadTimeline({ stages, current, overrides }: {
  stages: GuideStage[]; current: string | null | undefined; overrides?: Record<string, string>;
}) {
  const cancelled = current === 'CANCELLED';
  const flow = stages.filter((s) => s.code !== 'CANCELLED');
  const idx = flow.findIndex((s) => s.code === current);
  return (
    <ol className="relative space-y-0" aria-label="Progress">
      {flow.map((s, i) => {
        const done = !cancelled && idx >= 0 && i < idx;
        const now = !cancelled && i === idx;
        const isLastDone = now && s.terminal;
        const hint = overrides?.[s.code] ?? humanMinutes(s.targetMinutes);
        return (
          <li key={s.code} className="relative flex gap-4 pb-6 last:pb-0" aria-current={now ? 'step' : undefined}>
            {i < flow.length - 1 && (
              <span aria-hidden="true" className="absolute left-[1.1rem] top-9 bottom-0 w-[2px]"
                style={{ backgroundImage: `repeating-linear-gradient(180deg, hsl(var(${done ? '--stitch' : '--border'})) 0 8px, transparent 8px 14px)` }} />
            )}
            <span className={cn('relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-sm border-2 text-sm font-bold',
              done || isLastDone ? 'border-[hsl(var(--madder))] text-[hsl(var(--madder))]' : now ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground')}>
              {done || isLastDone ? '✓' : i + 1}
            </span>
            <div className="pt-1">
              <p className={cn('font-semibold', !done && !now && 'text-muted-foreground')}>
                {s.friendlyLabel ?? s.label}
                {(done || isLastDone) && <Stamp press className="ml-3 text-xs">Done</Stamp>}
              </p>
              {now && !s.terminal && hint && <p className="text-sm text-muted-foreground">Next update {hint}</p>}
              {!done && !now && hint && <p className="text-sm text-muted-foreground">Usually {hint}</p>}
            </div>
          </li>
        );
      })}
      {cancelled && (
        <li className="flex gap-4 pt-2">
          <Stamp>Cancelled</Stamp>
          <p className="text-sm text-muted-foreground">This was cancelled.</p>
        </li>
      )}
    </ol>
  );
}

export function FavouriteButton({ productId, name, className }: { productId: number; name: string; className?: string }) {
  const { isAuthenticated } = useAuth();
  const { data: ids } = useFavouriteIds();
  const toggle = useToggleFavourite();
  const on = !!ids?.includes(productId);
  if (!isAuthenticated) {
    return (
      <Link to="/login" className={cn('grid h-11 w-11 place-items-center rounded-sm bg-card/90 text-foreground', className)} aria-label={`Sign in to save ${name} to favourites`}>
        <Heart className="h-5 w-5" aria-hidden="true" />
      </Link>
    );
  }
  return (
    <button type="button" aria-pressed={on} aria-label={on ? `Remove ${name} from favourites` : `Save ${name} to favourites`}
      onClick={() => toggle.mutate({ productId, on: !on })} disabled={toggle.isPending}
      className={cn('grid h-11 w-11 place-items-center rounded-sm bg-card/90 text-foreground', className)}>
      <Heart className={cn('h-5 w-5', on && 'fill-[hsl(var(--madder))] text-[hsl(var(--madder))]')} aria-hidden="true" />
    </button>
  );
}

export function ProductCard({ item }: { item: ShopItem }) {
  const p = item.product;
  const sizes = p.variants.map((v) => v.label);
  return (
    <article className="group relative flex flex-col">
      <Link to={`/shop/${p.slug}`} className="block">
        <div className="fold relative aspect-[4/5] text-white">
          <SmartImage src={p.imageUrl} alt={p.name} className="h-full w-full" sizes="(min-width:1536px) 18vw, (min-width:1024px) 23vw, 48vw" />
          {item.facet?.newArrival && <span className="absolute left-2 top-2 bg-card px-2 py-0.5 text-xs font-bold text-foreground">New</span>}
        </div>
        <h3 className="mt-3 font-semibold leading-snug group-hover:underline">{p.name}</h3>
      </Link>
      <p className="text-sm text-muted-foreground">{formatINR(p.price)}{sizes.length > 0 && <> · {sizes.length === 1 ? sizes[0] : `${sizes[0]}–${sizes[sizes.length - 1]}`}</>}</p>
      <FavouriteButton productId={p.id} name={p.name} className="absolute right-2 top-2" />
    </article>
  );
}

export function WaysToEarn({ compact }: { compact?: boolean }) {
  const { data: rules, isLoading } = useEarnRules();
  if (isLoading) return <p className="text-sm text-muted-foreground">Loading ways to earn…</p>;
  if (!rules || rules.length === 0) return <p className="text-sm text-muted-foreground">Rewards are paused right now.</p>;
  return (
    <ul className={cn('grid gap-3', compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 xl:grid-cols-3')}>
      {rules.map((r) => (
        <li key={r.eventType} className="flex items-center gap-3 rounded-sm border bg-card p-3">
          <Stamp className="shrink-0">+{r.points}</Stamp>
          <div>
            <p className="font-semibold leading-tight">{r.label}</p>
            <p className="text-xs text-muted-foreground">
              {r.onceOnly ? 'Once' : r.perDayCap ? `Up to ${r.perDayCap} a day` : 'Each time'} · coins
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Coins a given rule earns, for inline prompts ("earns 20 coins"). */
export function useRuleCoins(eventType: string): number | null {
  const { data } = useEarnRules();
  return data?.find((r) => r.eventType === eventType)?.points ?? null;
}

/** Warns if the bag mixes services (one workflow per order). Visits never go through the bag, so this is a guard. */
export function CartWorkflowNotice() {
  const { cartItems } = useCart();
  const codes = new Set(cartItems.map((c) => String((c.metadata as { workflowCode?: string } | undefined)?.workflowCode ?? 'click-collect')));
  if (codes.size <= 1) return null;
  return (
    <p role="status" className="rounded-sm border border-[hsl(var(--madder))] p-3 text-sm">
      Your bag has items from two different services. Please check out one at a time.
    </p>
  );
}
