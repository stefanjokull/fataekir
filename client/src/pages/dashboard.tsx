import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Bell, Settings, LogOut, Plus, BarChart3, Heart, Users, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import NextBookSection from "@/components/NextBookSection";
import BooksTable from "@/components/dashboard/BooksTable";
import SimpleAddBookModal from "@/components/dashboard/SimpleAddBookModal";
import BookClubStats from "@/components/dashboard/BookClubStats";
import { Link } from "wouter";
import logoImg from "@assets/ChatGPT Image Jul 10, 2025, 11_23_06 PM_1752189806199.png";

export default function Dashboard() {
  const [isAddBookOpen, setIsAddBookOpen] = useState(false);
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading } = useAuth();

  // Fetch users for the members section
  const { data: users, isLoading: isUsersLoading } = useQuery({
    queryKey: ['/api/users'],
    enabled: isAuthenticated,
  });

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
            <div className="flex items-center space-x-3">
              <img src={logoImg} alt="Logo" className="h-10 w-10" />
              <div>
                <h1 className="text-xl font-semibold text-gray-900">Bókaklúbburinn</h1>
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
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Next Book Section - Takes 2 columns */}
          <div className="lg:col-span-2">
            <NextBookSection />
          </div>
          
          {/* Quick Actions Sidebar - Takes 1 column */}
          <div className="space-y-4">
            {/* Admin Actions */}
            {user?.role === 'admin' && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button 
                    onClick={() => {
                      console.log('Dashboard button clicked! Setting isAddBookOpen to true');
                      setIsAddBookOpen(true);
                      console.log('State should now be true');
                    }}
                    className="w-full bg-primary hover:bg-primary/90"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Book & Schedule Meeting
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Club Members */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <Users className="h-5 w-5 mr-2" />
                  Club Members
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isUsersLoading ? (
                  <div className="grid grid-cols-2 gap-3">
                    {[...Array(6)].map((_, i) => (
                      <div key={i} className="flex items-center space-x-2">
                        <div className="w-8 h-8 bg-gray-200 rounded-full animate-pulse flex-shrink-0" />
                        <div className="h-3 bg-gray-200 rounded animate-pulse flex-1" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {users?.slice(0, 8).map((member) => (
                      <div key={member.id} className="flex items-center space-x-2 min-w-0">
                        {member.profileImageUrl ? (
                          <img
                            src={member.profileImageUrl}
                            alt={`${member.firstName} ${member.lastName}`}
                            className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                          />
                        ) : (
                          <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0">
                            <User className="h-4 w-4 text-gray-600" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-gray-900 truncate">
                            {member.firstName}
                            {member.role === 'admin' && (
                              <Badge variant="secondary" className="text-xs ml-1 px-1">
                                A
                              </Badge>
                            )}
                          </p>
                        </div>
                      </div>
                    ))}
                    {users && users.length > 8 && (
                      <div className="col-span-2 text-xs text-gray-500 text-center pt-1 border-t">
                        +{users.length - 8} more
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Navigation Links */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Explore</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link href="/suggestions" className="block">
                  <Button variant="outline" className="w-full text-sm">
                    <Heart className="h-4 w-4 mr-2" />
                    Book Suggestions & Voting
                  </Button>
                </Link>
                <Link href="/stats" className="block">
                  <Button variant="outline" className="w-full text-sm">
                    <BarChart3 className="h-4 w-4 mr-2" />
                    View Advanced Statistics
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Book Club Statistics */}
        <BookClubStats />

        <BooksTable />
        
        {/* Add Book Modal */}
        <SimpleAddBookModal 
          isOpen={isAddBookOpen}
          onClose={() => setIsAddBookOpen(false)}
        />
      </main>
    </div>
  );
}
