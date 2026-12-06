import { Link, useLocation } from 'react-router-dom';
import { Home, Wallet, User, Users, FileCheck, BarChart3, DollarSign, Activity } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { AppRole } from '@/lib/roles';
import { getCoreDashboardRoute } from '@/lib/coreShell';

interface NavItem {
  href: string;
  label: string;
  icon: any;
}

const memberNavItems: NavItem[] = [
  { href: '/dashboard', label: 'Home', icon: Home },
  { href: '/wallet', label: 'Wallet', icon: Wallet },
  { href: '/loans', label: 'Loans', icon: DollarSign },
  { href: '/activity', label: 'Activity', icon: Activity },
  { href: '/profile', label: 'Profile', icon: User },
];

function getAdminNavItems(roles: AppRole[], dashRoute: string): NavItem[] {
  const isSuperOrAdmin = roles.includes('super_admin') || roles.includes('admin');

  if (isSuperOrAdmin) {
    return [
      { href: dashRoute, label: 'Dashboard', icon: Home },
      { href: '/admin/members', label: 'Members', icon: Users },
      { href: '/admin/verify', label: 'Verify', icon: FileCheck },
      { href: '/admin/personal-loans', label: 'Loans', icon: DollarSign },
      { href: '/admin/reports', label: 'Reports', icon: BarChart3 },
    ];
  }

  if (roles.includes('personal_loan_admin')) {
    return [
      { href: dashRoute, label: 'Dashboard', icon: Home },
      { href: '/admin/personal-loans', label: 'Personal Loans', icon: DollarSign },
      { href: '/admin/personal-loan-reports', label: 'Reports', icon: BarChart3 },
    ];
  }

  return [{ href: dashRoute, label: 'Dashboard', icon: Home }];
}

export function MobileNav() {
  const location = useLocation();
  const { isAdmin, userRoles } = useAuth();
  
  const isAdminRoute = location.pathname.startsWith('/admin');
  const adminDashRoute = getCoreDashboardRoute(userRoles);
  
  let navItems: NavItem[];
  if (isAdminRoute && isAdmin) {
    navItems = getAdminNavItems(userRoles, adminDashRoute);
  } else {
    navItems = memberNavItems;
  }

  const isScrollable = navItems.length > 5;

  return (
    <nav aria-label="Main navigation" className="fixed bottom-0 left-0 right-0 z-50 safe-area-bottom">
      <div className="w-full max-w-[720px] mx-auto px-2">
        <div className="bg-card rounded-t-2xl border border-b-0 border-border/50 shadow-nav">
          <div className={cn(
            "flex items-center h-[68px] px-2",
            isScrollable ? "overflow-x-auto gap-0.5 justify-start" : "justify-between"
          )}>
            {navItems.map((item) => {
              const isActive = location.pathname === item.href;
              const Icon = item.icon;
              
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    "flex flex-col items-center justify-center h-full gap-1 transition-all duration-200 rounded-xl",
                    isScrollable ? "min-w-[4rem] px-1.5" : "flex-1",
                    isActive 
                      ? "text-accent" 
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <div className={cn(
                    "flex items-center justify-center w-8 h-8 rounded-xl transition-all duration-200",
                    isActive && "bg-accent/10"
                  )}>
                    <Icon className={cn("h-5 w-5 transition-colors", isActive && "text-accent")} />
                  </div>
                  <span className={cn(
                    "text-[10px] font-medium whitespace-nowrap transition-colors",
                    isActive && "text-accent font-semibold"
                  )}>
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}
