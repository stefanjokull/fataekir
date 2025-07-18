import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowLeft, TrendingUp, TrendingDown, Users, BookOpen, Calendar, Star, Award, Target, BarChart3, Tag } from "lucide-react";
import { useUserDetail } from "@/contexts/UserDetailContext";
import logoImg from "@assets/ChatGPT Image Jul 10, 2025, 11_23_06 PM_1752189806199.png";

export default function StatsPage() {
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading } = useAuth();
  const { openUserDetail } = useUserDetail();

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['/api/stats/advanced'],
    enabled: isAuthenticated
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

  if (isLoading || statsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  const renderStarRating = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    
    for (let i = 0; i < fullStars; i++) {
      stars.push(<Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />);
    }
    
    if (hasHalfStar) {
      stars.push(<Star key="half" className="w-4 h-4 fill-yellow-400/50 text-yellow-400" />);
    }
    
    const emptyStars = 5 - Math.ceil(rating);
    for (let i = 0; i < emptyStars; i++) {
      stars.push(<Star key={`empty-${i}`} className="w-4 h-4 text-gray-300" />);
    }
    
    return stars;
  };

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
                <p className="text-sm text-gray-500">Advanced Statistics</p>
              </div>
            </div>
            
            <Link href="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Individual Member Stats */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
            <Users className="h-6 w-6 mr-2 text-blue-600" />
            Individual Member Stats
          </h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Average Rating Given */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center">
                  <Target className="h-5 w-5 mr-2 text-green-600" />
                  Rating Patterns
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats?.memberRatingStats?.map((member: any) => (
                    <div key={member.userId} className="flex justify-between items-center">
                      <div className="flex items-center space-x-2">
                        <span 
                          className="text-sm font-medium cursor-pointer hover:text-primary transition-colors"
                          onClick={() => openUserDetail(member.userId)}
                        >
                          {member.firstName}
                        </span>
                        <Badge variant={member.avgRating > 4 ? "default" : member.avgRating > 3 ? "secondary" : "destructive"}>
                          {member.avgRating > 4 ? "Easy" : member.avgRating > 3 ? "Fair" : "Tough"}
                        </Badge>
                      </div>
                      <div className="flex items-center space-x-1">
                        {renderStarRating(member.avgRating)}
                        <span className="text-sm text-gray-600 ml-1">({member.avgRating.toFixed(1)})</span>
                      </div>
                    </div>
                  )) || <p className="text-gray-500">No rating data available</p>}
                </div>
              </CardContent>
            </Card>

            {/* Most Active Member */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center">
                  <Award className="h-5 w-5 mr-2 text-purple-600" />
                  Most Active Members
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats?.mostActiveMembers?.map((member: any, index: number) => (
                    <div key={member.userId} className="flex justify-between items-center">
                      <div className="flex items-center space-x-2">
                        <span 
                          className="text-sm font-medium cursor-pointer hover:text-primary transition-colors"
                          onClick={() => openUserDetail(member.userId)}
                        >
                          {member.firstName}
                        </span>
                        {index === 0 && <Badge className="bg-yellow-100 text-yellow-800">🏆 Most Active</Badge>}
                      </div>
                      <span className="text-sm text-gray-600">{member.meetingCount} meetings</span>
                    </div>
                  )) || <p className="text-gray-500">No activity data available</p>}
                </div>
              </CardContent>
            </Card>

            {/* Rating Deviation */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center">
                  <BarChart3 className="h-5 w-5 mr-2 text-orange-600" />
                  Rating Consistency
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats?.ratingDeviations?.map((member: any) => (
                    <div key={member.userId} className="flex justify-between items-center">
                      <div className="flex items-center space-x-2">
                        <span 
                          className="text-sm font-medium cursor-pointer hover:text-primary transition-colors"
                          onClick={() => openUserDetail(member.userId)}
                        >
                          {member.firstName}
                        </span>
                        <Badge variant={member.deviation < 0.5 ? "default" : member.deviation < 1 ? "secondary" : "destructive"}>
                          {member.deviation < 0.5 ? "Consistent" : member.deviation < 1 ? "Moderate" : "Variable"}
                        </Badge>
                      </div>
                      <span className="text-sm text-gray-600">±{member.deviation.toFixed(1)}</span>
                    </div>
                  )) || <p className="text-gray-500">No deviation data available</p>}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Genre/Category Stats */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
            <Tag className="h-6 w-6 mr-2 text-purple-600" />
            Genre & Category Analysis
          </h2>
          
          <div className="grid md:grid-cols-2 gap-6">
            {/* Most Popular Genres */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center">
                  <TrendingUp className="h-5 w-5 mr-2 text-purple-600" />
                  Most Popular Genres
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats?.mostPopularGenres && stats.mostPopularGenres.length > 0 ? (
                    stats.mostPopularGenres.map((genre, index) => (
                      <div key={index} className="flex justify-between items-center">
                        <span className="text-sm font-medium">{genre.category}</span>
                        <div className="flex items-center space-x-2">
                          <Badge variant="secondary" className="text-xs">
                            {genre.bookCount} book{genre.bookCount !== 1 ? 's' : ''}
                          </Badge>
                          <span className="text-sm text-gray-600">
                            {genre.avgRating.toFixed(1)}⭐
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-500">No genre data available yet</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Highest Rated Genres */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center">
                  <Award className="h-5 w-5 mr-2 text-yellow-600" />
                  Highest Rated Genres
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats?.highestRatedGenres && stats.highestRatedGenres.length > 0 ? (
                    stats.highestRatedGenres.map((genre, index) => (
                      <div key={index} className="flex justify-between items-center">
                        <span className="text-sm font-medium">{genre.category}</span>
                        <div className="flex items-center space-x-2">
                          <div className="flex items-center space-x-1">
                            {renderStarRating(genre.avgRating)}
                            <span className="text-sm text-gray-600 ml-1">({genre.avgRating.toFixed(1)})</span>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {genre.bookCount} book{genre.bookCount !== 1 ? 's' : ''}
                          </Badge>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-500">No genre rating data available yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Book Stats */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
            <BookOpen className="h-6 w-6 mr-2 text-green-600" />
            Book Statistics
          </h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Highest & Lowest Rated Books */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center">
                  <TrendingUp className="h-5 w-5 mr-2 text-green-600" />
                  Rating Extremes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {stats?.highestRatedBook && (
                    <div>
                      <p className="text-sm font-medium text-green-600 mb-1">Highest Rated</p>
                      <p className="text-sm font-semibold">{stats.highestRatedBook.title}</p>
                      <div className="flex items-center space-x-1 mt-1">
                        {renderStarRating(stats.highestRatedBook.avgRating)}
                        <span className="text-sm text-gray-600 ml-1">({stats.highestRatedBook.avgRating.toFixed(1)})</span>
                      </div>
                    </div>
                  )}
                  
                  {stats?.lowestRatedBook && (
                    <div>
                      <p className="text-sm font-medium text-red-600 mb-1">Lowest Rated</p>
                      <p className="text-sm font-semibold">{stats.lowestRatedBook.title}</p>
                      <div className="flex items-center space-x-1 mt-1">
                        {renderStarRating(stats.lowestRatedBook.avgRating)}
                        <span className="text-sm text-gray-600 ml-1">({stats.lowestRatedBook.avgRating.toFixed(1)})</span>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Most Divisive Book */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center">
                  <TrendingDown className="h-5 w-5 mr-2 text-red-600" />
                  Most Divisive
                </CardTitle>
              </CardHeader>
              <CardContent>
                {stats?.mostDivisiveBook ? (
                  <div>
                    <p className="text-sm font-semibold mb-2">{stats.mostDivisiveBook.title}</p>
                    <div className="flex items-center space-x-1 mb-2">
                      {renderStarRating(stats.mostDivisiveBook.avgRating)}
                      <span className="text-sm text-gray-600 ml-1">({stats.mostDivisiveBook.avgRating.toFixed(1)})</span>
                    </div>
                    <p className="text-xs text-gray-500">
                      Standard deviation: {stats.mostDivisiveBook.ratingStdDev.toFixed(2)}
                    </p>
                  </div>
                ) : (
                  <p className="text-gray-500">No divisive book data available</p>
                )}
              </CardContent>
            </Card>

            {/* Page Count Stats */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center">
                  <BookOpen className="h-5 w-5 mr-2 text-blue-600" />
                  Page Count Stats
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats?.pageStats && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Shortest:</span>
                        <span className="text-sm font-medium">{stats.pageStats.shortest} pages</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Longest:</span>
                        <span className="text-sm font-medium">{stats.pageStats.longest} pages</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Average:</span>
                        <span className="text-sm font-medium">{Math.round(stats.pageStats.average)} pages</span>
                      </div>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Club Stats Over Time */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
            <Calendar className="h-6 w-6 mr-2 text-purple-600" />
            Club Trends Over Time
          </h2>
          
          <div className="grid md:grid-cols-2 gap-6">
            {/* Rating Trends */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center">
                  <TrendingUp className="h-5 w-5 mr-2 text-green-600" />
                  Rating Trends
                </CardTitle>
              </CardHeader>
              <CardContent>
                {stats?.ratingTrends && stats.ratingTrends.length > 0 ? (
                  <div className="space-y-3">
                    {stats.ratingTrends.slice(0, 5).map((trend: any, index: number) => (
                      <div key={index} className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">{trend.monthYear}</span>
                        <div className="flex items-center space-x-1">
                          {renderStarRating(trend.avgRating)}
                          <span className="text-sm text-gray-600 ml-1">({trend.avgRating.toFixed(1)})</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No rating trend data available</p>
                )}
              </CardContent>
            </Card>

            {/* Attendance vs Enjoyment */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center">
                  <Users className="h-5 w-5 mr-2 text-blue-600" />
                  Attendance vs Enjoyment
                </CardTitle>
              </CardHeader>
              <CardContent>
                {stats?.attendanceVsEnjoyment ? (
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Correlation:</span>
                      <span className="text-sm font-medium">
                        {stats.attendanceVsEnjoyment.correlation > 0.3 ? "Strong positive" : 
                         stats.attendanceVsEnjoyment.correlation > 0.1 ? "Moderate positive" : 
                         stats.attendanceVsEnjoyment.correlation > -0.1 ? "Weak" : "Negative"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">High-rated meetings:</span>
                      <span className="text-sm font-medium">{stats.attendanceVsEnjoyment.highRatedAvgAttendance.toFixed(1)} avg attendees</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Low-rated meetings:</span>
                      <span className="text-sm font-medium">{stats.attendanceVsEnjoyment.lowRatedAvgAttendance.toFixed(1)} avg attendees</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-500">No attendance correlation data available</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}