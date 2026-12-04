// Prakash Stores site configuration: branding, navigation and footer for the foundation shell.
import type { SiteConfig } from '@/shell';

export const siteConfig: SiteConfig = {
  header: {
    brandName: 'Prakash Stores',
    logoUrl: null,
    navLinks: [
      { label: 'Shop', href: '/shop' },
      { label: 'Book a visit', href: '/visit' },
      { label: 'Click & Collect', href: '/click-and-collect' },
      { label: 'Our story', href: '/story' },
      { label: 'Support', href: '/support' },
    ],
    ctaButton: { label: 'Shop & collect', href: '/shop' },
    showAuth: true,
    showCart: true,
    bgClass: 'bg-background seam-bottom site-header',
    textClass: 'text-foreground',
    hoverClass: 'hover:text-primary',
    ctaClass: 'btn-saffron rounded-sm',
  },
  footer: {
    brandName: 'Prakash Stores · प्रकाश स्टोअर्स',
    tagline:
      'Clothes for the whole family, picked out with you, ready at our counter. Questions? Write to us from Support and our team replies in your Support thread (we’ll also call if it’s urgent).',
    address: 'Showroom No 1, 90 Madhukunj, Aundh Rd, Pune 411020 · Also at 43 Elphinston Rd, Khadki, Pune 411003',
    phone: '+91 93710 25731',
    email: null,
    openingHours: '11 am – 9 pm, every day (both stores)',
    quickLinks: [
      { label: 'Shop', href: '/shop' },
      { label: 'Book a visit', href: '/visit' },
      { label: 'Click & Collect', href: '/click-and-collect' },
      { label: 'Size guide', href: '/size-guide' },
      { label: 'Our stores', href: '/stores' },
      { label: 'My orders & visits', href: '/my' },
      { label: 'My account', href: '/account' },
      { label: 'Ways to earn', href: '/ways-to-earn' },
      { label: 'Suggest an idea', href: '/suggest' },
      { label: 'Support', href: '/support' },
      { label: 'WhatsApp us', href: 'https://wa.me/919371025731', external: true },
      { label: 'Directions (Aundh Road)', href: 'https://www.google.com/maps/dir/?api=1&destination=18.5621959,73.8331163&destination_place_id=ChIJXYK9-O-_wjsRN8Gkw95vQ5g', external: true },
      { label: 'Near Aundh', href: '/near/aundh' },
      { label: 'Near Bopodi', href: '/near/bopodi' },
      { label: 'Near Dapodi', href: '/near/dapodi' },
      { label: 'Near Sangvi', href: '/near/sangvi' },
      { label: 'Near University area', href: '/near/university-area' },
      { label: 'Near Khadki', href: '/near/khadki' },
      { label: 'Loyalty terms', href: '/loyalty-terms' },
    ],
    socialLinks: [{ platform: 'whatsapp', url: 'https://wa.me/919371025731' }],
    bgClass: 'band-deep footer-deep seam-top',
    textClass: 'footer-deep-text',
    accentClass: 'hover:underline',
  },
};

export default siteConfig;
