import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { UserDetailProvider, useUserDetail } from "@/contexts/UserDetailContext";
import { UserDetailDrawer } from "@/components/UserDetailDrawer";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import AdminPanel from "@/pages/admin";
import StatsPage from "@/pages/stats";
import Suggestions from "@/pages/suggestions";
import UserProfile from "@/pages/user-profile";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {isLoading || !isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <>
          <Route path="/" component={Dashboard} />
          <Route path="/admin" component={AdminPanel} />
          <Route path="/stats" component={StatsPage} />
          <Route path="/suggestions" component={Suggestions} />
          <Route path="/users/:id" component={UserProfile} />
        </>
      )}
      <Route component={NotFound} />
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
      <TooltipProvider>
        <UserDetailProvider>
          <Toaster />
          <AppContent />
        </UserDetailProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
