import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { OrgProvider } from '@/v2/lib/org-context';

export function FullPageSpinner() {
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-background" aria-busy="true">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" />
    </div>
  );
}

/** Signed-in area of /app. Access to any group is decided by the database, not here. */
export default function RequireAuth() {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) return <FullPageSpinner />;
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/app/signin?next=${next}`} replace />;
  }
  return (
    <OrgProvider>
      <Outlet />
    </OrgProvider>
  );
}
