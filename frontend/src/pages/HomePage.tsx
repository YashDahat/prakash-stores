// Prakash Stores home: welcome → who we are → shelves → how Click & Collect works → visits → Size Card → why people return → visit us.
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Star } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { loyaltyService } from '@/services/loyaltyService';
import { useShopFacets, useShopProducts, useSiteSettings, useNextStep } from '@/services/siteApi';
import { BUSINESS, STORES, usePageMeta } from '@/lib/site';
import { Reveal, SectionHead, ContactButtons, SmartImage } from '@/components/site/ui';
import { ProductCard, WaysToEarn } from '@/components/site/commerce';
import { GetStartedCard } from '@/components/site/GetStarted';

const SEASON: Record<string, { title: string; body: string } | undefined> = {
  winter: { title: 'Winter layers', body: 'Thermals, stoles and hoodies for chilly Pune mornings.' },
  sankranti: { title: 'Black for Sankranti', body: 'Kurtas, kurtis and frocks in black for Makar Sankranti.' },
  padwa: { title: 'Gudi Padwa new clothes', body: 'Fresh festive wear for the whole family for the new year.' },
  wedding: { title: 'Wedding season', body: 'Kurta sets and festive outfits for every function on the calendar.' },
  diwali: { title: 'Diwali shopping', body: 'New clothes for everyone at home, picked out with you.' },
};

function WelcomeStrip() {
  const { isAuthenticated, user } = useAuth();
  const me = useQuery({ queryKey: ['loyalty-me'], queryFn: loyaltyService.getMe, enabled: isAuthenticated });
  const next = useNextStep();
  if (!isAuthenticated) {
    return (
      <div className="band-surface border-b">
        <div className="site-container flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
          <p>Join free to earn coins on every purchase and review. Browse first, no sign-up needed.</p>
          <Link to="/signup" className="font-semibold text-saffron underline">Join free</Link>
        </div>
      </div>
    );
  }
  const first = user?.username?.split('@')[0] ?? '';
  return (
    <div className="band-surface border-b">
      <div className="site-container flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
        <p>
          Welcome back{first ? `, ${first}` : ''}.{' '}
          {me.data && <>You have <strong>{me.data.coinBalance} coins</strong>.</>}
        </p>
        <div className="flex flex-wrap gap-4">
          {next.data && next.data.type !== 'NONE' && next.data.href && (
            <Link to={next.data.href} className="font-semibold text-saffron underline">{next.data.label ?? 'Continue'}</Link>
          )}
          <Link to="/account" className="underline">My account</Link>
        </div>
      </div>
    </div>
  );
}

const BANDS = [
  { label: 'Men', sub: 'Shirts, jeans, kurtas', href: '/shop?audience=MEN', cls: 'bg-primary text-primary-foreground' },
  { label: 'Women', sub: 'Kurtis, sets, stoles', href: '/shop?audience=WOMEN', cls: 'bg-[hsl(var(--madder))] text-white' },
  { label: 'Kids', sub: '2 to 13 years', href: '/shop?audience=KIDS', cls: 'bg-[hsl(var(--saffron))] text-[hsl(222_22%_15%)]' },
  { label: 'Book a visit', sub: 'Free, about 45 min', href: '/visit', cls: 'bg-card text-foreground border-2 border-dashed border-[hsl(var(--stitch))]' },
];

export default function HomePage() {
  usePageMeta('Prakash Stores · Family clothing on Aundh Road & Khadki, Pune',
    'Family clothing for men, women and kids. Shop online and collect at our Aundh Road or Khadki counter, or book a free personal shopping visit.');
  const { isAuthenticated } = useAuth();
  const facets = useShopFacets();
  const fresh = useShopProducts({ sort: 'new' });
  const settings = useSiteSettings();
  const season = settings.data ? SEASON[settings.data.seasonalBanner] : undefined;
  const holdHours = settings.data?.holdHours ?? 48;

  return (
    <div>
      <WelcomeStrip />

      {/* Hero: split, folded cloth stack */}
      <section className="band-deep section" aria-labelledby="hero-title">
        <div className="site-container grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <p className="t-label text-saffron">Showroom No. 1 · Madhukunj, Aundh Road · and Khadki</p>
            <h1 id="hero-title" className="t-display">Clothes for the whole family, ready at our counter.</h1>
            <p lang="mr" className="font-display text-2xl text-saffron">संपूर्ण कुटुंबासाठी कपडे</p>
            <p className="muted max-w-2xl text-lg">
              Pick online, try it on in the showroom, pay by UPI or at the counter. Not sure of a size? Book a free visit with our team.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/shop" className="btn-saffron">Shop &amp; collect <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
              <Link to="/visit" className="btn-line">Book a free visit</Link>
            </div>
            <a href={BUSINESS.mapsUrl} target="_blank" rel="noopener noreferrer" className="muted inline-flex items-center gap-2 text-sm underline">
              <Star className="h-4 w-4 fill-current text-saffron" aria-hidden="true" /> Rated {BUSINESS.rating}★ on Google by {BUSINESS.reviewCount} shoppers
            </a>
          </div>
          <ul className="lg:col-span-5 grid grid-cols-2 gap-3">
            {BANDS.map((b, i) => (
              <Reveal as="li" key={b.label} delay={i * 60}>
                <Link to={b.href} className={`fold flex min-h-[8.5rem] flex-col justify-between p-4 sm:min-h-[10rem] ${b.cls}`}>
                  <span className="font-display text-2xl sm:text-3xl">{b.label}</span>
                  <span className="pb-4 text-sm font-semibold">{b.sub}</span>
                </Link>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {isAuthenticated && (
        <div className="site-container pt-8"><GetStartedCard dismissible /></div>
      )}

      {/* 01 Who we are */}
      <section className="band-cotton section">
        <div className="site-container grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5"><SectionHead num="01" title="A family clothing store, two counters in Pune" /></div>
          <Reveal className="lg:col-span-7 space-y-4 text-lg">
            <p>
              Prakash Stores is a family clothing showroom on Aundh Road, with a second store in Khadki. We keep the shelves stocked for every age, from school-going kids to grandparents, and our counter staff help you find the right fit.
            </p>
            <p>Online, we’ve kept it just as simple: choose here, try it on with us, take home what fits.</p>
            <Link to="/story" className="inline-flex items-center gap-2 font-semibold text-saffron underline">Read our story <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </Reveal>
        </div>
      </section>

      {/* 02 On the shelves */}
      <section className="band-surface section">
        <div className="site-container">
          <SectionHead num="02" title="On the shelves" kicker="Men, women and kids. Everything here can be collected at either of our counters." />
          {facets.data && (
            <ul className="mb-8 flex flex-wrap gap-3">
              {facets.data.audiences.map((a) => (
                <li key={a}><Link to={`/shop?audience=${a}`} className="size-tag">{a.charAt(0) + a.slice(1).toLowerCase()}</Link></li>
              ))}
              {facets.data.sizes.length > 0 && <li className="self-center text-sm text-muted-foreground">{facets.data.sizes.length} sizes in stock</li>}
            </ul>
          )}
          {season && (
            <Reveal className="mb-10 fold sashiko p-6 text-white sm:p-8">
              <p className="t-label">This season</p>
              <p className="font-display text-3xl">{season.title}</p>
              <p className="mt-1 max-w-xl pb-4">{season.body}</p>
              <Link to="/shop?festive=true" className="btn-saffron">See the edit</Link>
            </Reveal>
          )}
          <h3 className="t-h3 mb-4">New on the shelf</h3>
          {fresh.isLoading ? (
            <p className="text-muted-foreground">Loading the shelf…</p>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 2xl:grid-cols-5">
              {(fresh.data ?? []).slice(0, 5).map((it, i) => (
                <div key={it.product.id} className={i === 4 ? 'hidden 2xl:block' : undefined}><ProductCard item={it} /></div>
              ))}
            </div>
          )}
          <Link to="/shop" className="btn-line mt-8">See everything</Link>
        </div>
      </section>

      {/* 03 Click & Collect */}
      <section className="band-deep section">
        <div className="site-container">
          <SectionHead num="03" light title="Shop online, collect at the counter" />
          <ol className="grid gap-6 md:grid-cols-3">
            {[
              ['Choose your size online', 'Pick from the shelf here, with sizes for the whole family.'],
              [`We pick and hold it for ${holdHours} hours`, 'We’ll tell you the moment it’s ready at Aundh Road or Khadki.'],
              ['Try it on, pay by UPI or at the counter', 'Pay online now, or reserve and pay only for what fits.'],
            ].map(([t, b], i) => (
              <Reveal as="li" key={t} delay={i * 80} className="border-t-2 border-dashed border-[hsl(var(--saffron-on-deep))] pt-4">
                <p className="font-display text-4xl text-saffron">{i + 1}</p>
                <p className="t-h3">{t}</p>
                <p className="muted">{b}</p>
              </Reveal>
            ))}
          </ol>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link to="/shop" className="btn-saffron">Shop &amp; collect</Link>
            <Link to="/click-and-collect" className="btn-line">How Click &amp; Collect works</Link>
          </div>
        </div>
      </section>

      {/* 04 Personal shopping visit */}
      <section className="band-cotton section">
        <div className="site-container grid items-center gap-10 lg:grid-cols-12">
          <Reveal className="lg:col-span-5 order-2 lg:order-1">
            <div className="fold sashiko aspect-[4/3] w-full" role="img" aria-label="Indigo cloth with running-stitch pattern" />
          </Reveal>
          <div className="lg:col-span-7 order-1 lg:order-2">
            <SectionHead num="04" title="Unsure of the size? Shop with us"
              kicker="Book a free 45-minute visit. Come to the showroom or join us on a WhatsApp video call; we’ll have options ready in your sizes and budget." />
            <Link to="/visit" className="btn-saffron">Book a free visit</Link>
          </div>
        </div>
      </section>

      {/* 05 Family Size Card */}
      <section className="band-surface section">
        <div className="site-container grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SectionHead num="05" title="Your Family Size Card"
              kicker="Save everyone’s sizes once: yours, your parents’, the kids’. We’ll highlight them while you shop and fill them in when you book a visit." />
            <Link to="/my/family-sizes" className="btn-line">Start your Size Card</Link>
          </div>
          <Reveal className="lg:col-span-5 stitch-box self-start rounded-sm bg-background p-6">
            <p className="t-label text-muted-foreground">Size Card</p>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
              <dt className="font-semibold">You</dt><dd>Top L · Waist 34</dd>
              <dt className="font-semibold">Aai</dt><dd>Kurti XL</dd>
              <dt className="font-semibold">Kids</dt><dd>6–7 y · 10–11 y</dd>
            </dl>
            <p className="mt-3 text-xs text-muted-foreground">An example of what yours could look like.</p>
          </Reveal>
        </div>
      </section>

      {/* 06 Why people come back */}
      <section className="band-cotton section">
        <div className="site-container grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHead num="06" title="Why people come back" />
            <p className="text-lg">Rated {BUSINESS.rating}★ on Google by {BUSINESS.reviewCount} shoppers.</p>
            <p className="mt-3 text-muted-foreground">
              Shopped with us? Rate what you bought here and earn coins (for any honest rating), or leave us a Google review to help neighbours find us.
            </p>
            <a href={BUSINESS.googleReviewUrl} target="_blank" rel="noopener noreferrer" className="btn-line mt-6">Review us on Google</a>
          </div>
          <div className="lg:col-span-7">
            <h3 className="t-h3 mb-4">Ways to earn coins</h3>
            <WaysToEarn compact />
            <p className="mt-4 text-sm"><Link to="/ways-to-earn" className="underline">All ways to earn</Link> · <Link to="/suggest" className="underline">Suggest an idea</Link></p>
          </div>
        </div>
      </section>

      {/* 07 Visit */}
      <section className="band-deep section">
        <div className="site-container">
          <SectionHead num="07" light title="Visit the showroom" kicker={<span>Open {BUSINESS.hours}.</span>} />
          <div className="grid gap-8 lg:grid-cols-12">
            <SmartImage src={BUSINESS.storefrontPhoto} alt="Prakash Stores showroom on Aundh Road" className="fold aspect-[16/9] w-full lg:col-span-6" sizes="(min-width:1024px) 50vw, 100vw" />
            <div className="grid gap-8 sm:grid-cols-2 lg:col-span-6">
              {STORES.map((s) => (
                <div key={s.slug} className="space-y-3">
                  <h3 className="t-h3">{s.short}</h3>
                  <p className="muted">{s.address}</p>
                  <p className="muted">{s.phoneDisplay} · {BUSINESS.hours}</p>
                  <ContactButtons store={s} compact />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
