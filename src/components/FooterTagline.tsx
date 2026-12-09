'use client';

import { usePathname } from 'next/navigation';
import { parsePath, type Lang } from '@/i18n/ui';

/** The footer sign-off. The Gen Z page has its own tagline and must never show the main one. */
export function FooterTagline({ lang }: { lang: Lang }) {
  const { path } = parsePath(usePathname());
  if (path === '/genz') return <p lang="en">KILF × Gen Z · PAUSE. REFLECT. THINK.</p>;
  return <p>KILF 2027 · {lang === 'ml' ? 'വാക്കുകൾ ലോകത്തെ കണ്ടുമുട്ടുന്നിടം' : 'Where words meet the world'}</p>;
}
