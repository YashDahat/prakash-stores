// /click-and-collect — how buying online and collecting at the counter works, with FAQ.
import { Link } from 'react-router-dom';
import { useSiteSettings } from '@/services/siteApi';
import { STORES, BUSINESS, usePageMeta } from '@/lib/site';
import { SectionHead, Reveal } from '@/components/site/ui';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

export default function ClickCollectPage() {
  usePageMeta('Click & Collect', 'Order online, try it on at our Aundh Road or Khadki counter, pay by UPI or at the counter.');
  const hold = useSiteSettings().data?.holdHours ?? 48;
  const steps = [
    ['Choose online', 'Pick the item and size on our shop. Add it to your bag.'],
    ['Pick your counter and how to pay', 'Choose Aundh Road or Khadki at checkout. Pay now by UPI or card, or choose “Pay at the counter when you collect”.'],
    ['We pick your sizes', `We email you when it’s ready, and hold it for ${hold} hours. You can set a pickup day and time, or send someone to collect for you.`],
    ['Try it on, take home what fits', `Open ${BUSINESS.hours}. Show your order number at the counter.`],
  ];
  const faq = [
    ['How long do you hold my order?', `${hold} hours from your “Ready” message.`],
    ['Can I pay at the counter?', 'Yes. Choose “Pay at the counter” at checkout and pay by UPI, card or cash when you collect.'],
    ['Can I cancel?', 'Yes, any time until you collect. Online payments are refunded in full to your UPI or card (usually 5–7 working days).'],
    ['Can someone else collect for me?', 'Yes. Add their name and phone on your order page after you place it.'],
    ['Exchanges?', 'Ask at the counter; we’ll help as per store policy.'],
    ['Do you deliver?', 'Not yet. Collect from either counter for now; tell us if you’d like delivery via Suggest an idea.'],
  ];
  return (
    <div className="page page--text">
      <SectionHead title={<span className="t-h1">Click &amp; Collect</span>} kicker="Shop online, collect at the counter. Free, and you try it on before you take it home." />
      <ol className="space-y-6">
        {steps.map(([t, b], i) => (
          <Reveal as="li" key={t} className="flex gap-4">
            <span className="font-display text-4xl text-saffron" aria-hidden="true">{i + 1}</span>
            <div><p className="t-h3">{t}</p><p className="text-muted-foreground">{b}</p></div>
          </Reveal>
        ))}
      </ol>
      <Link to="/shop" className="btn-saffron mt-8">Shop &amp; collect</Link>

      <h2 className="t-h2 mt-14 mb-4">Questions</h2>
      <Accordion type="single" collapsible>
        {faq.map(([q, a]) => (
          <AccordionItem key={q} value={q}><AccordionTrigger className="text-left">{q}</AccordionTrigger><AccordionContent>{a}</AccordionContent></AccordionItem>
        ))}
      </Accordion>

      <h2 className="t-h2 mt-14 mb-4">Where to collect</h2>
      <ul className="grid gap-4 sm:grid-cols-2">
        {STORES.map((s) => (
          <li key={s.slug} className="rounded-sm border bg-card p-4">
            <p className="font-semibold">{s.name}</p>
            <p className="text-sm text-muted-foreground">{s.address}</p>
            <p className="text-sm"><a className="underline" href={`tel:${s.tel}`}>{s.phoneDisplay}</a> · <a className="underline" href={s.directions} target="_blank" rel="noopener noreferrer">Directions</a></p>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm">Questions about an order? <Link to="/support" className="underline">Support</Link></p>
    </div>
  );
}
