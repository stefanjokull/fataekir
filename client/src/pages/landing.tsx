import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, Users, Calendar, Star } from "lucide-react";
import logoImg from "@assets/ChatGPT Image Jul 10, 2025, 11_23_06 PM_1752189806199.png";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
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
            
            <Button 
              onClick={() => window.location.href = '/api/login'}
              className="bg-primary hover:bg-primary/90"
            >
              Sign In
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Manage Your Book Club with Ease
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Track meetings, manage member attendance, collect ratings, and discover new books together.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          <Card className="text-center">
            <CardHeader>
              <BookOpen className="h-12 w-12 text-primary mx-auto mb-4" />
              <CardTitle className="text-lg">Book Management</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Organize your reading list with automatic book cover integration from Google Books.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Users className="h-12 w-12 text-primary mx-auto mb-4" />
              <CardTitle className="text-lg">Member Tracking</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Track attendance and manage member roles with admin and reader permissions.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Calendar className="h-12 w-12 text-primary mx-auto mb-4" />
              <CardTitle className="text-lg">Meeting Scheduler</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Schedule and manage book club meetings with location and time tracking.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Star className="h-12 w-12 text-primary mx-auto mb-4" />
              <CardTitle className="text-lg">Rating System</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Collect individual ratings from members and calculate average scores.
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        {/* Call to Action */}
        <div className="text-center">
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle className="text-2xl">Ready to Get Started?</CardTitle>
              <CardDescription className="text-lg">
                Join your book club or create one today. Sign in to access your dashboard.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={() => window.location.href = '/api/login'}
                size="lg"
                className="bg-primary hover:bg-primary/90"
              >
                Sign In to Continue
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
