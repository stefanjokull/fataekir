import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  BookOpen, 
  Star, 
  Users, 
  TrendingUp, 
  Calendar,
  Trophy,
  Activity
} from "lucide-react";

interface DashboardStats {
  totalBooks: number;
  totalMeetings: number;
  overallAvgRating: number;
  highestRatedBook: {
    title: string;
    rating: number;
  };
  mostActiveReader: {
    userId: string;
    firstName: string;
    lastName: string;
    meetingCount: number;
  } | null;
  mostRecentDate: string | null;
  totalAttendees: number;
  avgPages: number;
}

export default function BookClubStats() {
  const { data: stats, isLoading, error } = useQuery<DashboardStats>({
    queryKey: ['/api/stats/dashboard'],
    retry: 1,
  });

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 w-20 bg-gray-200 rounded"></div>
              <div className="h-4 w-4 bg-gray-200 rounded"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 w-16 bg-gray-200 rounded mb-2"></div>
              <div className="h-3 w-24 bg-gray-200 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="mb-6 p-4 border rounded-lg bg-red-50 text-red-700">
        <p className="text-sm">Unable to load club statistics</p>
      </div>
    );
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getRatingColor = (rating: number) => {
    if (rating >= 4.5) return "text-green-600";
    if (rating >= 4.0) return "text-blue-600";
    if (rating >= 3.5) return "text-yellow-600";
    return "text-gray-600";
  };

  const getStarDisplay = (rating: number) => {
    const stars = "★".repeat(Math.floor(rating)) + "☆".repeat(5 - Math.floor(rating));
    return `${stars} ${rating}`;
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
      {/* Total Books Read */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Books Read</CardTitle>
          <BookOpen className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-600">{stats.totalBooks}</div>
          <p className="text-xs text-muted-foreground">
            Completed discussions
          </p>
        </CardContent>
      </Card>

      {/* Overall Average Rating */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
          <Star className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className={`text-2xl font-bold ${getRatingColor(stats.overallAvgRating)}`}>
            {stats.overallAvgRating > 0 ? stats.overallAvgRating.toFixed(1) : "N/A"}
          </div>
          <p className="text-xs text-muted-foreground">
            {stats.overallAvgRating > 0 ? "Out of 5.0 stars" : "No ratings yet"}
          </p>
        </CardContent>
      </Card>

      {/* Most Active Reader */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Most Active</CardTitle>
          <Activity className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">
            {stats.mostActiveReader?.firstName || "N/A"}
          </div>
          <p className="text-xs text-muted-foreground">
            {stats.mostActiveReader ? 
              `${stats.mostActiveReader.meetingCount} meeting${stats.mostActiveReader.meetingCount !== 1 ? 's' : ''}` : 
              "No attendance yet"
            }
          </p>
        </CardContent>
      </Card>

      {/* Highest Rated Book */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Top Rated</CardTitle>
          <Trophy className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-yellow-600">
            {stats.highestRatedBook?.rating > 0 ? stats.highestRatedBook.rating.toFixed(1) : "N/A"}
          </div>
          <p className="text-xs text-muted-foreground truncate" title={stats.highestRatedBook?.title || "No books rated yet"}>
            {stats.highestRatedBook?.rating > 0 ? stats.highestRatedBook.title : "No books rated yet"}
          </p>
        </CardContent>
      </Card>

      {/* Average Pages */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Average Pages</CardTitle>
          <BookOpen className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-purple-600">
            {stats.avgPages > 0 ? stats.avgPages.toLocaleString() : "N/A"}
          </div>
          <p className="text-xs text-muted-foreground">
            {stats.avgPages > 0 ? "Pages per book" : "No page data yet"}
          </p>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Latest Meeting</CardTitle>
          <Calendar className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-indigo-600">
            {formatDate(stats.mostRecentDate)}
          </div>
          <p className="text-xs text-muted-foreground">
            {stats.totalMeetings} completed total
          </p>
        </CardContent>
      </Card>

      {/* Additional Stats Row */}
      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Users className="h-4 w-4" />
            Community Engagement
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Total Attendees</p>
              <p className="text-xs text-muted-foreground">
                Across all meetings
              </p>
            </div>
            <Badge variant="secondary" className="ml-2">
              {stats.totalAttendees} participants
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}