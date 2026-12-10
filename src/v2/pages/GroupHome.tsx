import { useSearchParams } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import { Shell, ErrorBox } from '@/v2/components/Shell';
import { usePoolPage } from '@/v2/pages/pool/usePoolPage';
import { BankHome } from './joined/BankHome';
import { AccountActivity } from './joined/AccountActivity';
import { More } from './joined/More';
import { MyGroups } from './joined/GroupCards';
import { Announcements } from './joined/Announcements';

export default function GroupHome() {
  const page = usePoolPage();
  const [params] = useSearchParams();
  const view = params.get('view');
  return <Shell>
    {page.isResolving ? <div aria-busy="true"><Skeleton className="h-8 w-48" /><Skeleton className="mt-6 h-64 rounded-2xl" /></div> : page.error ? <ErrorBox message={page.error.message} onRetry={() => void page.refresh()} /> : !page.membership ? <ErrorBox message="You’re not a member of this group, or it is no longer available." /> : view === 'groups' ? <MyGroups /> : view === 'announcements' ? <Announcements page={page} /> : view === 'activity' ? <AccountActivity page={page} /> : view === 'more' ? <More page={page} /> : <BankHome page={page} />}
  </Shell>;
}
