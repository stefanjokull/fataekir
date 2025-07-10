import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { BookOpen, Bell, Settings, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import NextBookSection from "@/components/dashboard/NextBookSection";
import BooksTable from "@/components/dashboard/BooksTable";
import { Link } from "wouter";

export default function Dashboard() {
  console.log('Dashboard component rendering...');
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading } = useAuth();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <BookOpen className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-xl font-semibold text-gray-900">Book Club Manager</h1>
                <p className="text-sm text-gray-500">Riverside Reading Society</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3">
                <span className="text-sm font-medium text-gray-700">
                  {user.firstName} {user.lastName}
                </span>
                <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                  {user.role === 'admin' ? 'Admin' : 'Reader'}
                </Badge>
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user.profileImageUrl || ''} alt="Profile" />
                  <AvatarFallback>
                    {user.firstName?.[0]}{user.lastName?.[0]}
                  </AvatarFallback>
                </Avatar>
              </div>
              
              <div className="flex items-center space-x-2">
                <Button variant="ghost" size="sm">
                  <Bell className="h-4 w-4" />
                </Button>
                {user.role === 'admin' && (
                  <Link href="/admin">
                    <Button variant="ghost" size="sm">
                      <Settings className="h-4 w-4" />
                    </Button>
                  </Link>
                )}
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => window.location.href = '/api/logout'}
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {console.log('About to render NextBookSection')}
      <NextBookSection />
      
      {/* Test Modal - Direct implementation */}
      <div style={{ position: 'fixed', top: '50px', right: '10px', background: 'red', padding: '20px', fontSize: '16px', zIndex: 9999, color: 'white' }}>
        <strong>EMERGENCY DEBUG</strong><br />
        <button onClick={() => {
          console.log('Emergency button clicked');
          // Try direct modal opening
          const modal = document.querySelector('[data-radix-dialog-content]');
          console.log('Found modal:', modal);
        }} style={{ padding: '10px', background: 'white', color: 'black', border: 'none', cursor: 'pointer', marginTop: '10px' }}>
          EMERGENCY TEST
        </button>
      </div>
        <BooksTable />
      </main>
    </div>
  );
}
