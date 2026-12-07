import { Building2, CalendarRange, CheckCircle2, HandCoins, UserCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBox } from '@/v2/components/Shell';
import { formatMinorAmount } from './platform-utils';
import { usePlatformPage } from './PlatformLayout';

const number = new Intl.NumberFormat('en-ZA', { maximumFractionDigits: 0 });

export default function Dashboard() {
  const platform = usePlatformPage();
  const overview = platform.overview;

  return (
    <section aria-labelledby="platform-overview-title">
      <h2 id="platform-overview-title" className="text-lg font-extrabold">Platform overview</h2>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">A live, platform-wide snapshot supplied by the server.</p>
      {platform.errors.overview ? (
        <div className="mt-5"><ErrorBox message={platform.errors.overview.message} onRetry={() => void platform.refresh()} /></div>
      ) : !overview ? (
        <div className="mt-5 grid grid-cols-2 gap-3" aria-busy="true">
          {Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-32 rounded-2xl" />)}
        </div>
      ) : (
        <dl className="mt-5 grid grid-cols-2 gap-3">
          <OverviewCard label="Organisations" value={number.format(overview.organizations)} icon={Building2} />
          <OverviewCard label="Active members" value={number.format(overview.members)} icon={Users} />
          <OverviewCard label="Verified payments" value={number.format(overview.verified_payments)} icon={CheckCircle2} />
          <OverviewCard label="Verified amount" value={formatMinorAmount(overview.verified_amount_minor)} icon={HandCoins} detail="Combined across groups" />
          <OverviewCard label="Open cycles" value={number.format(overview.open_cycles)} icon={CalendarRange} />
          <Link to="/platform/approvals" className="rounded-2xl bg-card p-4 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring hover:bg-accent/40">
            <dt className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"><UserCheck className="h-4 w-4" /> Pending requests</dt>
            <dd className="mt-3 text-2xl font-extrabold tracking-tight">{number.format(overview.pending_requests)}</dd>
            <span className="mt-2 block text-xs font-semibold text-muted-foreground">Review queue →</span>
          </Link>
        </dl>
      )}
      <div className="mt-5 rounded-2xl border bg-muted/40 p-4 text-sm leading-6 text-muted-foreground">
        Totals include no member names, balances, arrears, or group-level financial details.
      </div>
    </section>
  );
}

function OverviewCard({ label, value, detail, icon: Icon }: { label: string; value: string; detail?: string; icon: typeof Building2 }) {
  return (
    <div className="rounded-2xl bg-card p-4 shadow-sm">
      <dt className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"><Icon className="h-4 w-4 shrink-0" />{label}</dt>
      <dd className="mt-3 break-words text-2xl font-extrabold tracking-tight">{value}</dd>
      {detail && <span className="mt-2 block text-xs text-muted-foreground">{detail}</span>}
    </div>
  );
}
