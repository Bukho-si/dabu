import { Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBox } from '@/v2/components/Shell';
import { useDocuments } from '@/v2/lib/documents/useDocuments';
import type { PoolPageState } from '@/v2/pages/pool/usePoolPage';
import { formatDate } from '@/v2/pages/pool/pool-utils';

export function Announcements({ page }: { page: PoolPageState }) {
  const { documents, isLoading, errors } = useDocuments(page.ready ? page.membership?.organization_id : undefined);
  const notices = documents.filter((document) => document.kind === 'notice' && document.status === 'active');
  return <section className="space-y-5">
    <div><h1 className="text-xl font-bold">Announcements</h1><p className="mt-1 text-sm text-muted-foreground">{page.membership?.organization.name}</p></div>
    {isLoading ? <Skeleton className="h-40 rounded-2xl" /> : errors.documents ? <ErrorBox message={errors.documents.message} /> : notices.length === 0 ? <div className="py-12 text-center"><Bell className="mx-auto h-8 w-8 text-muted-foreground" /><p className="mt-4 font-semibold">No announcements yet</p></div> : notices.map((notice) => <article key={notice.id} className="rounded-2xl border border-border bg-card p-5 shadow-sm"><h2 className="font-bold">{notice.title}</h2><p className="mt-1 text-xs text-muted-foreground">{formatDate(notice.updated_at)}</p><p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed">{notice.content}</p></article>)}
    <Button asChild variant="outline"><Link to={`/app/${page.membership?.organization_id}`}>Back to home</Link></Button>
  </section>;
}