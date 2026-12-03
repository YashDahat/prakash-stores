// Shared Sashiko × Kantha building blocks for Prakash Stores.
import { useEffect, useRef, useState, type ReactNode, type ElementType } from 'react';
import { Link } from 'react-router-dom';
import { Phone, MessageCircle, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { StoreInfo } from '@/lib/site';

/** Marks <html> once so reveal styles apply only when JS runs (content is never hidden without JS). */
function useRevealRoot() {
  useEffect(() => {
    document.documentElement.classList.add('js-reveal');
  }, []);
}

/** Reduced-motion-aware reveal: adds `.is-in` once the element scrolls into view. */
export function Reveal({ as, className, children, delay = 0 }: { as?: ElementType; className?: string; children: ReactNode; delay?: number }) {
  useRevealRoot();
  const Tag = (as ?? 'div') as ElementType;
  const ref = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { setInView(true); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setInView(true); io.disconnect(); }
    }, { rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={cn('reveal', inView && 'is-in', className)} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </Tag>
  );
}

/** The running-stitch rule that draws in (scaleX) once. */
export function StitchRule({ className, tone = 'saffron' }: { className?: string; tone?: 'saffron' | 'light' }) {
  useRevealRoot();
  const ref = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setInView(true); return; }
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setInView(true); io.disconnect(); } });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const color = tone === 'light' ? 'hsl(var(--on-deep-muted))' : 'hsl(var(--stitch))';
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn('stitch-draw h-[2px] w-full', inView && 'is-in', className)}
      style={{ backgroundImage: `repeating-linear-gradient(90deg, ${color} 0 10px, transparent 10px 18px)` }}
    />
  );
}

const DEV = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
function devanagari(n: string) { return n.split('').map((c) => DEV[Number(c)] ?? c).join(''); }

/** Numbered section head: "01 · ०१" label, stitched rule, brush heading. */
export function SectionHead({ num, title, kicker, className, light }: { num?: string; title: ReactNode; kicker?: ReactNode; className?: string; light?: boolean }) {
  return (
    <div className={cn('mb-8 space-y-3', className)}>
      {num && (
        <p className={cn('t-label', light ? 'text-saffron' : 'text-saffron')}>
          {num} <span aria-hidden="true">· {devanagari(num)}</span>
        </p>
      )}
      <StitchRule className="max-w-[12rem]" tone={light ? 'saffron' : 'saffron'} />
      <h2 className="t-h2">{title}</h2>
      {kicker && <div className={cn('max-w-2xl', light ? 'muted' : 'text-muted-foreground')}>{kicker}</div>}
    </div>
  );
}

export function Stamp({ children, className, press }: { children: ReactNode; className?: string; press?: boolean }) {
  return <span className={cn('stamp', press && 'stamp-press', className)}>{children}</span>;
}

/** Honest placeholder art for products without a photo: indigo sashiko cloth with the item initial. */
export function ClothArt({ label, className }: { label: string; className?: string }) {
  return (
    <div className={cn('sashiko flex items-end p-4 text-white', className)} role="img" aria-label={`${label} (photo coming soon)`}>
      <span className="font-display text-3xl opacity-90" aria-hidden="true">{label.charAt(0)}</span>
    </div>
  );
}

/** Product or storefront image that falls back to cloth art. */
export function SmartImage({ src, alt, className, sizes }: { src?: string | null; alt: string; className?: string; sizes?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <ClothArt label={alt} className={className} />;
  return <img src={src} alt={alt} loading="lazy" decoding="async" sizes={sizes} onError={() => setFailed(true)} className={cn('object-cover', className)} />;
}

export function ContactButtons({ store, className, compact }: { store: StoreInfo; className?: string; compact?: boolean }) {
  return (
    <div className={cn('flex flex-wrap gap-3', className)}>
      <a href={`tel:${store.tel}`} className={compact ? 'btn-line' : 'btn-saffron'}>
        <Phone className="h-4 w-4" aria-hidden="true" /> Call {store.short}
      </a>
      {store.whatsapp && (
        <a href={store.whatsapp} target="_blank" rel="noopener noreferrer" className="btn-line">
          <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp us
        </a>
      )}
      <a href={store.directions} target="_blank" rel="noopener noreferrer" className="btn-line">
        <MapPin className="h-4 w-4" aria-hidden="true" /> Directions
      </a>
    </div>
  );
}

/** One top-of-form error bar (role=alert), per the foundation form convention. */
export function FormErrors({ errors }: { errors: string[] }) {
  if (errors.length === 0) return null;
  return (
    <div role="alert" className="rounded-sm border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
      <p className="font-semibold">Please fix the following:</p>
      <ul className="ml-5 list-disc">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
    </div>
  );
}

export const invalidCls = 'border-destructive focus-visible:ring-destructive';

export function NeedHelp({ what = 'this order' }: { what?: string }) {
  return (
    <div className="stitch-box rounded-sm p-4 text-sm">
      <p className="font-semibold">Need help with {what}?</p>
      <p className="text-muted-foreground">
        Write to us from <Link to="/support" className="underline">Support</Link>. Our team replies in your Support thread, and we'll call if it's urgent. Or call{' '}
        <a href="tel:+919371025731" className="underline">+91 93710 25731</a>.
      </p>
      <p className="mt-2"><Link to="/account" className="underline">My account</Link> · <Link to="/my" className="underline">My orders & visits</Link></p>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="stitch-box rounded-sm p-6 text-center">
      <p className="font-semibold">{title}</p>
      {children && <div className="mt-2 text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}
