import { useQuery } from '@tanstack/react-query';
import { CalendarHeart, HandCoins, Phone, ShieldCheck, Users } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { BrandMark, ErrorBox, Shell } from '@/v2/components/Shell';
import { friendlyError } from '@/v2/components/countries';
import { funeralAdapter } from '@/v2/lib/funeral/adapter';
import { funeralMockAdapter } from '@/v2/lib/funeral/mock';
import { formatDate } from '@/v2/pages/pool/pool-utils';

function formatPublicAmount(amountMinor: number): string {
  return new Intl.NumberFormat('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amountMinor / 100);
}

const MOCK = import.meta.env.VITE_V2_MOCK === '1';
const adapter = MOCK ? funeralMockAdapter : funeralAdapter;

export default function PublicFuneral() {
  const { token = '' } = useParams();
  const event = useQuery({
    queryKey: ['v2', 'public-funeral', token],
    queryFn: () => adapter.publicEvent(token),
    enabled: Boolean(token),
    retry: false,
  });

  return (
    <Shell back={<BrandMark to="/welcome" />}>
      {event.isLoading ? (
        <div className="space-y-4" aria-busy="true"><Skeleton className="h-48 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-32 rounded-2xl" /></div>
      ) : event.error || !event.data ? (
        <div className="rounded-2xl bg-card p-6 shadow-sm"><ErrorBox message={event.error ? friendlyError(event.error.message) : 'This funeral event could not be found.'} onRetry={() => void event.refetch()} /><Button asChild variant="outline" className="mt-4 w-full rounded-xl"><a href="/welcome">Back to Dabu</a></Button></div>
      ) : (
        <>
          <section className="rounded-2xl bg-primary p-6 text-primary-foreground shadow-lg"><CalendarHeart className="h-8 w-8 text-accent" /><p className="mt-4 text-xs font-bold uppercase tracking-wider text-accent">{event.data.society_name}</p><h1 className="mt-1 text-2xl font-extrabold tracking-tight">{event.data.title}</h1><p className="mt-2 text-sm leading-6 text-primary-foreground/75">In loving memory of {event.data.deceased_name}. The village stands with the family.</p><span className="mt-4 inline-flex rounded-full bg-primary-foreground/10 px-3 py-1 text-xs font-bold">{event.data.status === 'collecting' ? 'Collection open' : event.data.status === 'disbursed' ? 'Funds handed over' : 'Event closed'}</span></section>

          {event.data.notice_text && <section className="mt-4 rounded-2xl bg-card p-5 shadow-sm"><h2 className="font-bold">Village notice</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{event.data.notice_text}</p></section>}

          <p className="mt-4 text-xs text-muted-foreground">Money amounts are shown in the society’s currency.</p>
          <section className="mt-2 grid grid-cols-2 gap-3" aria-label="Verified funeral totals"><div className="rounded-2xl bg-card p-4 shadow-sm"><HandCoins className="h-5 w-5 text-muted-foreground" /><p className="mt-3 text-xs text-muted-foreground">Verified total</p><p className="mt-1 text-xl font-extrabold">{formatPublicAmount(event.data.total_collected_minor)}</p></div><div className="rounded-2xl bg-card p-4 shadow-sm"><Users className="h-5 w-5 text-muted-foreground" /><p className="mt-3 text-xs text-muted-foreground">Members at target</p><p className="mt-1 text-xl font-extrabold">{event.data.paid_members}/{event.data.total_members}</p></div></section>

          <dl className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-card p-5 text-sm shadow-sm"><div><dt className="text-muted-foreground">Contribution target</dt><dd className="mt-1 font-semibold">{formatPublicAmount(event.data.target_per_member_minor)} per member</dd></div><div><dt className="text-muted-foreground">Deadline</dt><dd className="mt-1 font-semibold">{event.data.deadline_at ? formatDate(event.data.deadline_at) : 'Ask the committee'}</dd></div></dl>

          {event.data.deposit_instructions && <section className="mt-4 rounded-2xl bg-card p-5 shadow-sm"><h2 className="font-bold">How to contribute</h2><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{event.data.deposit_instructions}</p><p className="mt-4 rounded-xl bg-muted p-3 text-xs leading-5 text-muted-foreground"><ShieldCheck className="mr-1.5 inline h-4 w-4" />Protect yourself from WhatsApp scams: confirm any bank-detail change by calling a committee member you already know.</p></section>}

          {(event.data.family_contact_name || event.data.family_contact_phone) && <section className="mt-4 rounded-2xl bg-card p-5 shadow-sm"><h2 className="font-bold">Family contact</h2>{event.data.family_contact_name && <p className="mt-2 text-sm font-semibold">{event.data.family_contact_name}</p>}{event.data.family_contact_phone && <a href={`tel:${event.data.family_contact_phone}`} className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4"><Phone className="h-4 w-4" />{event.data.family_contact_phone}</a>}</section>}
          <p className="mt-6 text-center text-xs leading-5 text-muted-foreground">This public page shows verified totals only. It never lists arrears, individual payments or non-payers.</p>
        </>
      )}
    </Shell>
  );
}
