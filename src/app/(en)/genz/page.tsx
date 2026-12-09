import { buildMetadata } from '@/lib/seo';
import { GenZ } from '@/views/GenZ';

export const metadata = buildMetadata({
  lang: 'en',
  path: '/genz',
  title: 'KILF × Gen Z',
  description: 'KILF × Gen Z. Your stage. Your pause. Discovering the future speakers, thinkers, poets and writers at KILF 2027, Kollam.',
});

export default function Page() {
  return <GenZ lang="en" />;
}
