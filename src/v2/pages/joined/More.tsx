import { Link } from 'react-router-dom';
import { FileText, Users, ShieldCheck, KeyRound, ChevronRight, HeartHandshake, UserRound, WalletCards } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBox } from '@/v2/components/Shell';
import { useAuth } from '@/hooks/useAuth';
import { useDocuments } from '@/v2/lib/documents/useDocuments';
import { ROLE_LABELS } from '@/v2/lib/types';
import type { PoolPageState } from '@/v2/pages/pool/usePoolPage';
import { formatMoney } from '@/v2/pages/pool/pool-utils';
import { SignOutButton } from '@/v2/pages/Groups';
import { GroupCards } from './GroupCards';
import { productName } from './navigation';

export function More({ page }: { page: PoolPageState }) {
  const { user } = useAuth();
  const documents = useDocuments(page.ready ? page.membership?.organization_id : undefined);
  const m = page.membership;
  if (!m) return null;
  const org = m.organization;
  const base = `/app/${org.id}`;
  const rules = documents.rules;
  const descriptions = { village_funeral: 'Your community keeps a permanent register. When a funeral or emergency occurs, a once-off collection is opened and the funds are handed over.', burial_society: 'Your society keeps a permanent register and collects regular subs. Its constitution sets the membership, waiting period, benefits and claims rules.', contribution_pool: 'Your Stokfella collects contributions into savings and rounds. Savings distributions and loan repayments are recorded separately.' };
  const row = (to: string, title: string, Icon: typeof FileText) => <Button asChild variant="ghost" className="h-auto min-h-14 w-full justify-start rounded-none px-0"><Link to={to}><Icon className="mr-2 text-muted-foreground" /><span className="min-w-0 flex-1 whitespace-normal text-left">{title}</span><ChevronRight className="text-muted-foreground" /></Link></Button>;
  return <>
    <h1 className="text-2xl font-extrabold">More</h1>
    <section className="mt-6 flex items-center gap-4 border-b border-border pb-6"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent/15 text-accent-foreground"><UserRound className="h-6 w-6" /></span><div className="min-w-0"><h2 className="font-bold">{m.display_name}</h2><p className="mt-1 break-all text-xs text-muted-foreground">{user?.email}</p><p className="mt-1 text-xs text-muted-foreground">{ROLE_LABELS[m.role]} · {org.name}</p></div></section>
    <div className="mt-6"><GroupCards /></div>
    <section className="mt-6 border-b border-border pb-5"><h2 className="flex items-center gap-2 font-bold">{org.template === 'village_funeral' ? <HeartHandshake className="h-5 w-5 text-success" /> : org.template === 'burial_society' ? <ShieldCheck className="h-5 w-5 text-info" /> : <WalletCards className="h-5 w-5 text-accent" />}{productName(org.template)}</h2><p className="mt-3 text-sm leading-6 text-muted-foreground">{descriptions[org.template]}</p>
      {org.template !== 'village_funeral' && <>{documents.isLoading ? <Skeleton className="mt-4 h-24 rounded-xl" /> : documents.errors.rules ? <div className="mt-3"><ErrorBox message={documents.errors.rules.message} /></div> : rules && <dl className="mt-4 grid grid-cols-2 gap-4 text-sm"><div><dt className="text-muted-foreground">Contribution</dt><dd className="mt-1 font-semibold">{formatMoney(rules.amount_per_member_minor, org.currency)} · {rules.cycle_frequency}</dd></div><div><dt className="text-muted-foreground">Grace period</dt><dd className="mt-1 font-semibold">{rules.grace_days} days</dd></div>{org.template === 'burial_society' && <><div><dt className="text-muted-foreground">Funeral benefit</dt><dd className="mt-1 font-semibold">{formatMoney(rules.funeral_benefit_minor ?? rules.benefit_minor, org.currency)}</dd></div><div><dt className="text-muted-foreground">Waiting period</dt><dd className="mt-1 font-semibold">{rules.funeral_waiting_period_days ?? '—'} days</dd></div></>}</dl>}</>}
      <div className="mt-4 divide-y divide-border">{row(`${base}/documents`, 'Constitution, rules & notices', FileText)}{row(`${base}/register`, org.template === 'village_funeral' ? 'Permanent register & event contributions' : 'Member register', Users)}{org.template === 'contribution_pool' && row(`${base}/loans`, 'Loans & repayments', WalletCards)}</div>
    </section>
    <section className="mt-6 border-b border-border pb-5"><h2 className="font-bold">About Dabu</h2><p className="mt-3 text-sm leading-6 text-muted-foreground">Dabu keeps your groups and their records in one place. Your committee runs your group, verifies contributions and authorises handovers. Dabu records those decisions; it is not a bank and does not promise claim approval.</p><p className="mt-3 text-sm leading-6 text-muted-foreground">Each group’s records stay separate. Only authorised people can change its financial records, and access to the register follows the group’s privacy setting.</p></section>
    <section className="mt-6"><h2 className="font-bold">Account & security</h2><div className="mt-2 divide-y divide-border">{row('/reset-password', 'Password & account recovery', KeyRound)}{row('/app/join', 'Join with an invitation code', Users)}</div><div className="mt-4"><SignOutButton /></div></section>
  </>;
}
