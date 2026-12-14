import { Skeleton } from '@/components/ui/skeleton';
import { Shell, ErrorBox } from '@/v2/components/Shell';
import { usePoolPage } from './usePoolPage';
import { AccountActivity } from '@/v2/pages/joined/AccountActivity';

export default function Statement() {
  const page = usePoolPage();
  return <Shell>{page.isResolving ? <Skeleton className="h-48 rounded-2xl" /> : page.error ? <ErrorBox message={page.error.message} /> : !page.membership ? <ErrorBox message="This group is not available to your account." /> : <AccountActivity page={page} defaultTab="statements" />}</Shell>;
}
