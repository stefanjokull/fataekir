import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { OnlineStatusProvider } from "@/hooks/use-online-status";
import { UserDetailProvider, useUserDetail } from "@/contexts/UserDetailContext";
import { UserDetailDrawer } from "@/components/UserDetailDrawer";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import AdminPanel from "@/pages/admin";
import StatsPage from "@/pages/stats";
import Suggestions from "@/pages/suggestions";
import AuthPage from "@/pages/auth-page";

function Router() {
  const { user, isLoading } = useAuth();

  return (
    <Switch>
      {isLoading ? (
        <Route path="*">
          <div className="flex items-center justify-center min-h-screen">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </Route>
      ) : !user ? (
        <>
          <Route path="/auth" component={AuthPage} />
          <Route path="*" component={() => <AuthPage />} />
        </>
      ) : (
        <>
          <Route path="/" component={Dashboard} />
          <Route path="/admin" component={AdminPanel} />
          <Route path="/stats" component={StatsPage} />
          <Route path="/suggestions" component={Suggestions} />
          <Route path="/auth" component={() => <Dashboard />} />
          <Route path="*" component={NotFound} />
        </>
      )}
    </Switch>
  );
}

function AppContent() {
  const { selectedUserId, isOpen, closeUserDetail } = useUserDetail();
  
  return (
    <>
      <Router />
      <UserDetailDrawer 
        userId={selectedUserId}
        isOpen={isOpen}
        onClose={closeUserDetail}
      />
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <OnlineStatusProvider>
          <TooltipProvider>
            <UserDetailProvider>
              <Toaster />
              <AppContent />
            </UserDetailProvider>
          </TooltipProvider>
        </OnlineStatusProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
