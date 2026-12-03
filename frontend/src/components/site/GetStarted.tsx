// "Get started" checklist with stamp progress (signed-in only). Home shows a dismissible card; /my shows it in full.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { useGetStarted } from '@/services/siteApi';
import { readFlag, writeFlag } from '@/lib/site';
import { Stamp } from './ui';

// Map backend keys to this site's routes (backend hrefs are hints).
const HREF: Record<string, string> = {
  account: '/account',
  'family-sizes': '/my/family-sizes',
  'first-collect': '/shop',
  'first-visit': '/visit',
  review: '/my',
  feedback: '/my',
  suggestion: '/suggest',
};

export function GetStartedCard({ dismissible }: { dismissible?: boolean }) {
  const { data } = useGetStarted();
  const [hidden, setHidden] = useState(() => dismissible && readFlag('ps-getstarted-hidden'));
  if (!data || hidden) return null;
  const done = data.filter((i) => i.done).length;
  if (dismissible && done === data.length) return null;
  return (
    <section aria-labelledby="gs-title" className="relative rounded-sm border bg-card p-5">
      {dismissible && (
        <button type="button" aria-label="Hide the checklist" className="absolute right-2 top-2 grid h-11 w-11 place-items-center"
          onClick={() => { writeFlag('ps-getstarted-hidden'); setHidden(true); }}>
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
      <h2 id="gs-title" className="t-h3">Get started <span className="text-sm font-normal text-muted-foreground">· {done} of {data.length} done</span></h2>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-sm bg-muted" aria-hidden="true">
        <div className="h-full bg-[hsl(var(--saffron))] transition-[width] duration-500" style={{ width: `${(done / Math.max(1, data.length)) * 100}%` }} />
      </div>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {data.map((i) => (
          <li key={i.key} className="flex min-h-11 items-center gap-3">
            {i.done ? <Stamp press className="text-xs">Done</Stamp> : <span className="inline-block h-5 w-5 rounded-sm border-2 border-dashed border-[hsl(var(--stitch))]" aria-hidden="true" />}
            {i.done ? <span className="text-muted-foreground">{i.label}</span> : <Link to={HREF[i.key] ?? i.href} className="underline">{i.label}</Link>}
          </li>
        ))}
      </ul>
    </section>
  );
}
