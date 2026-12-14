import V2Services from '@/v2/pages/modules/Services';
import V2ModuleHub from '@/v2/pages/modules/ModuleHub';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ThemeProvider } from "next-themes";

// Pages
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Payments from "./pages/Payments";
import PaymentSubmit from "./pages/PaymentSubmit";
import Loans from "./pages/Loans";
import LoanRequest from "./pages/LoanRequest";
import Profile from "./pages/Profile";
import Install from "./pages/Install";
import ResetPassword from "./pages/ResetPassword";
import MyWallet from "./pages/MyWallet";
import Activity from "./pages/Activity";
import Statement from "./pages/Statement";
import OAuthConsent from "./pages/OAuthConsent";

// Admin Pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import SuperAdminDashboard from "./pages/admin/SuperAdminDashboard";
import PersonalLoanDashboard from "./pages/admin/PersonalLoanDashboard";
import AdminMembers from "./pages/admin/AdminMembers";
import AdminVerify from "./pages/admin/AdminVerify";
import AdminPersonalLoans from "./pages/admin/AdminPersonalLoans";
import AdminPersonalLoanReports from "./pages/admin/AdminPersonalLoanReports";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminReports from "./pages/admin/AdminReports";
import AdminContributionSettings from "./pages/admin/AdminContributionSettings";
import AdminCycles from "./pages/admin/AdminCycles";
import AdminRoles from "./pages/admin/AdminRoles";
import AdminLedger from "./pages/admin/AdminLedger";
import AdminMigrationValidation from "./pages/admin/AdminMigrationValidation";

import { retiredModulePaths } from "./lib/coreShell";

import NotFound from "./pages/NotFound";

// Dabu v2 (mounted beside legacy routes until cutover)
import V2RequireAuth from "./v2/components/RequireAuth";
import V2Welcome from "./v2/pages/Welcome";
import V2SignIn from "./v2/pages/SignIn";
import V2Groups from "./v2/pages/Groups";
import V2CreateGroup from "./v2/pages/CreateGroup";
import V2JoinGroup from "./v2/pages/JoinGroup";
import V2GroupHome from "./v2/pages/GroupHome";
import V2PoolCycles from "./v2/pages/pool/Cycles";
import V2PoolContribute from "./v2/pages/pool/Contribute";
import V2PoolVerify from "./v2/pages/pool/Verify";
import V2PoolStatement from "./v2/pages/pool/Statement";
import V2Register from "./v2/pages/register/Register";
import V2Lines from "./v2/pages/committee/Lines";
import V2Members from "./v2/pages/committee/Members";
import V2Funeral from "./v2/pages/funeral/Funeral";
import V2Documents from "./v2/pages/documents/Documents";
import V2Stokfella from "./v2/pages/stokfella/Stokfella";
import V2GroupLoans from "./v2/pages/stokfella/Loans";
import V2Reports from "./v2/pages/reports/Reports";
import V2Officers from "./v2/pages/officers/Officers";
import V2PublicFuneral from "./v2/pages/funeral/PublicFuneral";
import V2PlatformLayout from "./v2/pages/platform/PlatformLayout";
import V2PlatformDashboard from "./v2/pages/platform/Dashboard";
import V2PlatformApprovals from "./v2/pages/platform/Approvals";
import V2PlatformOperators from "./v2/pages/platform/Operators";
import V2ControlRoom from "./v2/pages/platform/ControlRoom";
import { OrgProvider } from "./v2/lib/org-context";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/app" replace />} />
            <Route path="/auth" element={<Navigate to="/app/signin" replace />} />
            <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
            <Route path="/dashboard" element={<Navigate to="/app" replace />} />
            <Route path="/payments" element={<Payments />} />
            <Route path="/payments/submit" element={<PaymentSubmit />} />
            <Route path="/loans" element={<Loans />} />
            <Route path="/loans/request" element={<LoanRequest />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/wallet" element={<MyWallet />} />
            <Route path="/activity" element={<Activity />} />
            <Route path="/statement" element={<Statement />} />
            <Route path="/install" element={<Install />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            
            {/* Admin Routes */}
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/dashboard" element={<SuperAdminDashboard />} />
            <Route path="/admin/personal-loan-dashboard" element={<PersonalLoanDashboard />} />
            <Route path="/admin/members" element={<AdminMembers />} />
            <Route path="/admin/verify" element={<AdminVerify />} />
            <Route path="/admin/cycles" element={<AdminCycles />} />
            <Route path="/admin/personal-loans" element={<AdminPersonalLoans />} />
            <Route path="/admin/personal-loan-reports" element={<AdminPersonalLoanReports />} />
            <Route path="/admin/settings" element={<AdminSettings />} />
            <Route path="/admin/reports" element={<AdminReports />} />
            <Route path="/admin/contribution-settings" element={<AdminContributionSettings />} />
            <Route path="/admin/roles" element={<AdminRoles />} />
            <Route path="/admin/ledger" element={<AdminLedger />} />
            <Route path="/admin/loan-management" element={<Navigate to="/admin/personal-loans" replace />} />
            <Route path="/admin/migration-validation" element={<AdminMigrationValidation />} />
            
            {retiredModulePaths.map(path => (
              <Route key={path} path={path} element={<Navigate to="/dashboard" replace />} />
            ))}
            <Route path="/admin/loans" element={<Navigate to="/admin/personal-loans" replace />} />
            <Route path="/welcome" element={<OrgProvider><V2Welcome /></OrgProvider>} />
            <Route path="/f/:token" element={<V2PublicFuneral />} />
            <Route path="/platform" element={<V2RequireAuth />}>
              <Route element={<V2PlatformLayout />}>
                <Route index element={<V2PlatformDashboard />} />
                <Route path="approvals" element={<V2PlatformApprovals />} />
                <Route path="operators" element={<V2PlatformOperators />} />
                <Route path="societies" element={<V2ControlRoom key="societies" />} />
                <Route path="billing" element={<V2ControlRoom key="billing" billing />} />
              </Route>
            </Route>
            <Route path="/app/signin" element={<V2SignIn />} />
            <Route path="/app" element={<V2RequireAuth />}>
              <Route index element={<V2Services />} />
              <Route path="m/:moduleKey" element={<V2ModuleHub />} />
              <Route path="new" element={<V2CreateGroup />} />
              <Route path="join" element={<V2JoinGroup />} />
              <Route path=":orgId" element={<V2GroupHome />} />
              <Route path=":orgId/cycles" element={<V2PoolCycles />} />
              <Route path=":orgId/contribute" element={<V2PoolContribute />} />
              <Route path=":orgId/verify" element={<V2PoolVerify />} />
              <Route path=":orgId/statement" element={<V2PoolStatement />} />
              <Route path=":orgId/register" element={<V2Register />} />
              <Route path=":orgId/lines" element={<V2Lines />} />
              <Route path=":orgId/members" element={<V2Members />} />
              <Route path=":orgId/funeral" element={<V2Funeral />} />
              <Route path=":orgId/documents" element={<V2Documents />} />
              <Route path=":orgId/stokfella" element={<V2Stokfella />} />
              <Route path=":orgId/loans" element={<V2GroupLoans />} />
              <Route path=":orgId/reports" element={<V2Reports />} />
              <Route path=":orgId/officers" element={<V2Officers />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
