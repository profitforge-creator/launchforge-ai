import { notFound } from 'next/navigation';
import { PreviewHarness } from './PreviewHarness';

// TEMPORARY review harness: renders the signed-in screens with an empty week-1 store so they can be
// checked without an account. Never served in production; remove before the production merge.
export const dynamic = 'force-dynamic';

export default function PreviewPage() {
  if (process.env.VERCEL_ENV !== 'preview') notFound();
  return <PreviewHarness />;
}
