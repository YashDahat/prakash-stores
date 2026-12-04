// Prakash Stores — shared business facts and small helpers used across the generated site.
import { useEffect } from 'react';

export const BUSINESS = {
  name: 'Prakash Stores',
  nameMr: 'प्रकाश स्टोअर्स',
  tagline: 'Clothes for the whole family, picked out with you, ready at our counter.',
  hours: '11 am – 9 pm, every day',
  rating: 4.2,
  reviewCount: 75,
  googleReviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJXYK9-O-_wjsRN8Gkw95vQ5g',
  mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJXYK9-O-_wjsRN8Gkw95vQ5g',
  storefrontPhoto:
    'https://lh3.googleusercontent.com/gps-cs-s/AHRPTWmM42fmzKpCwCpTWod6axGOJYijzlcskx8Wxkey2Yuzhq1LijRvPpKBT5QKTsXtl9NQYCFPMhFJ_LhGkTP_A31VjolBSsf3RM4zx_MUTGs7TLOGweonohsdqBlc04UV_i1K_kgdlA=w426-h240-k-no',
};

export interface StoreInfo {
  slug: 'aundh-road' | 'khadki';
  name: string;
  short: string;
  address: string;
  phoneDisplay: string;
  tel: string;
  whatsapp: string | null;
  directions: string;
}

export const STORES: StoreInfo[] = [
  {
    slug: 'aundh-road',
    name: 'Prakash Stores, Aundh Road',
    short: 'Aundh Road',
    address: 'Showroom No 1, 90 Madhukunj, Aundh Rd, Pune, Maharashtra 411020',
    phoneDisplay: '+91 93710 25731',
    tel: '+919371025731',
    whatsapp: 'https://wa.me/919371025731',
    directions:
      'https://www.google.com/maps/dir/?api=1&destination=18.5621959,73.8331163&destination_place_id=ChIJXYK9-O-_wjsRN8Gkw95vQ5g',
  },
  {
    slug: 'khadki',
    name: 'Prakash Stores, Khadki',
    short: 'Khadki',
    address: '43 Elphinston Rd, Khadki, Pune, Maharashtra 411003',
    phoneDisplay: '+91 98505 01343',
    tel: '+919850501343',
    whatsapp: null,
    directions: 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent('Prakash Stores, 43 Elphinston Rd, Khadki, Pune 411003'),
  },
];

export const MAIN_STORE = STORES[0];

export function whatsappLink(text: string): string {
  return `https://wa.me/919371025731?text=${encodeURIComponent(text)}`;
}

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export function formatINR(n: number | null | undefined): string {
  return inr.format(Number(n ?? 0));
}

/** Indian mobile: 10 digits starting 6–9, optional +91 / 0 prefix. */
export function isIndianMobile(v: string): boolean {
  const d = v.replace(/[\s-]/g, '').replace(/^(\+91|0)/, '');
  return /^[6-9]\d{9}$/.test(d);
}

export function humanMinutes(m: number | null | undefined): string | null {
  if (m == null) return null;
  if (m < 60) return `within ${m} min`;
  if (m < 60 * 24) return `within ${Math.round(m / 60)} hour${m >= 120 ? 's' : ''}`;
  return `within ${Math.round(m / 60 / 24)} day${m >= 2880 ? 's' : ''}`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso.length <= 10 ? `${iso}T00:00:00` : iso);
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function formatTime(hhmm: string | null | undefined): string {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(2000, 0, 1, h, m);
  return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

export function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** Sets the document title + meta description (no helmet provider in the shell). */
export function usePageMeta(title: string, description?: string) {
  useEffect(() => {
    document.title = title.includes('Prakash') ? title : `${title} · Prakash Stores, Pune`;
    if (description) {
      let m = document.querySelector('meta[name="description"]');
      if (!m) {
        m = document.createElement('meta');
        m.setAttribute('name', 'description');
        document.head.appendChild(m);
      }
      m.setAttribute('content', description);
    }
  }, [title, description]);
}

/** Read a localStorage flag safely (private mode / blocked storage → fallback). */
export function readFlag(key: string): boolean {
  try { return localStorage.getItem(key) === '1'; } catch { return false; }
}
export function writeFlag(key: string) {
  try { localStorage.setItem(key, '1'); } catch { /* ignore */ }
}

export const AREAS: { slug: string; name: string; note: string }[] = [
  { slug: 'aundh', name: 'Aundh', note: 'Our Aundh Road showroom is right in the neighbourhood, at Madhukunj.' },
  { slug: 'bopodi', name: 'Bopodi', note: 'A short drive along Aundh Road from Bopodi to our Madhukunj showroom.' },
  { slug: 'dapodi', name: 'Dapodi', note: 'From Dapodi, our Aundh Road and Khadki stores are both a short ride away.' },
  { slug: 'sangvi', name: 'Sangvi', note: 'Cross over to Aundh Road from Sangvi and you are at our Madhukunj showroom.' },
  { slug: 'university-area', name: 'University area', note: 'From the University area, head down Aundh Road to our Madhukunj showroom.' },
  { slug: 'khadki', name: 'Khadki', note: 'Our Khadki store is at 43 Elphinston Road.' },
];
