import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";
import { OnlineIndicator } from "@/components/OnlineIndicator";
import { Settings, LogOut, BookOpen, TrendingUp, Lightbulb } from "lucide-react";
import logoImg from "@assets/ChatGPT Image Jul 10, 2025, 11_23_06 PM_1752189806199.png";

export default function TopNavigation() {
  const { user, logoutMutation } = useAuth();
  const [location] = useLocation();

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const navigationTabs = [
    {
      name: "Read books",
      href: "/",
      icon: BookOpen,
      active: location === "/" || location === "/admin"
    },
    {
      name: "Book suggestions",
      href: "/suggestions",
      icon: Lightbulb,
      active: location === "/suggestions"
    },
    {
      name: "Statistics",
      href: "/stats",
      icon: TrendingUp,
      active: location === "/stats"
    }
  ];

  if (!user) return null;

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-4">
          {/* Logo */}
          <Link href="/">
            <div className="flex items-center space-x-3 cursor-pointer hover:opacity-80 transition-opacity">
              <img src={logoImg} alt="Logo" className="h-8 w-8" />
              <h1 className="text-xl font-bold text-gray-900">Bókaklúbburinn</h1>
            </div>
          </Link>

          {/* Main Navigation */}
          <nav className="hidden md:flex items-center space-x-1">
            {navigationTabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <Link key={tab.href} href={tab.href}>
                  <Button
                    variant={tab.active ? "default" : "ghost"}
                    size="sm"
                    className="flex items-center space-x-2"
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.name}</span>
                  </Button>
                </Link>
              );
            })}
          </nav>

          {/* Mobile Navigation */}
          <nav className="md:hidden flex items-center space-x-1">
            {navigationTabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <Link key={tab.href} href={tab.href}>
                  <Button
                    variant={tab.active ? "default" : "ghost"}
                    size="sm"
                    className="p-2"
                  >
                    <Icon className="h-4 w-4" />
                  </Button>
                </Link>
              );
            })}
          </nav>

          {/* Profile Dropdown */}
          <div className="flex items-center space-x-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                  <Avatar className="h-10 w-10">
                    <AvatarImage 
                      src={user.profileImageUrl || ''} 
                      alt={`${user.firstName} ${user.lastName}`} 
                    />
                    <AvatarFallback className="bg-blue-100 text-blue-700">
                      {user.firstName?.[0]}{user.lastName?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  <OnlineIndicator 
                    userId={user.id} 
                    className="absolute bottom-0 right-0 border-2 border-white rounded-full"
                    size="md"
                  />
                  {user.role === "admin" && (
                    <Badge 
                      variant="secondary" 
                      className="absolute -top-1 -right-1 text-xs px-1 py-0 h-5 bg-green-100 text-green-700"
                    >
                      Admin
                    </Badge>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <div className="flex items-center justify-start gap-2 p-2">
                  <div className="flex flex-col space-y-1 leading-none">
                    <p className="font-medium">{user.firstName} {user.lastName}</p>
                    <p className="w-[200px] truncate text-sm text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                </div>
                <DropdownMenuSeparator />
                {user.role === "admin" && (
                  <>
                    <Link href="/admin">
                      <DropdownMenuItem>
                        <Settings className="mr-2 h-4 w-4" />
                        <span>Admin Settings</span>
                      </DropdownMenuItem>
                    </Link>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
}