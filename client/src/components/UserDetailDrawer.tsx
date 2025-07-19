import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserAvatar } from "./UserAvatar";
import { 
  User, 
  BookOpen, 
  Star, 
  Users, 
  TrendingUp, 
  MapPin, 
  Monitor,
  Calendar,
  Award,
  Target,
  BarChart3,
  Heart,
  Library
} from "lucide-react";
import { format } from "date-fns";

interface UserDetailDrawerProps {
  userId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

export function UserDetailDrawer({ userId, isOpen, onClose }: UserDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState("statistics");
  const [booksSortBy, setBooksSortBy] = useState<"date" | "rating">("date");
  
  const { data: userStats, isLoading } = useQuery({
    queryKey: ['/api/users', userId, 'stats'],
    enabled: !!userId && isOpen,
  });
  
  const { data: allBooks, isLoading: booksLoading } = useQuery({
    queryKey: ['/api/meetings/completed'],
    enabled: isOpen,
  });

  if (!userId) return null;

  // Process books data to include user ratings and attendance
  const userBooks = allBooks?.map((bookData: any) => {
    const attendance = bookData.attendance?.find((att: any) => att.userId === userId);
    return {
      ...bookData,
      userAttended: !!attendance?.attended,
      userRating: attendance?.rating || null,
      userNotes: attendance?.notes || null,
      attendanceType: attendance?.attendanceType || null,
    };
  }) || [];

  // Sort books based on selected criteria
  const sortedUserBooks = [...userBooks].sort((a, b) => {
    if (booksSortBy === "rating") {
      // Sort by rating, with non-attendees at the end
      if (!a.userAttended && !b.userAttended) return 0;
      if (!a.userAttended) return 1;
      if (!b.userAttended) return -1;
      return (b.userRating || 0) - (a.userRating || 0);
    } else {
      // Sort by date (default)
      return new Date(b.meeting.meetingDate).getTime() - new Date(a.meeting.meetingDate).getTime();
    }
  });

  const renderStarRating = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasDecimal = rating % 1 !== 0;
    
    for (let i = 0; i < fullStars; i++) {
      stars.push(<Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />);
    }
    
    if (hasDecimal) {
      stars.push(<Star key="decimal" className="w-4 h-4 fill-yellow-400/50 text-yellow-400" />);
    }
    
    const emptyStars = 5 - Math.ceil(rating);
    for (let i = 0; i < emptyStars; i++) {
      stars.push(<Star key={`empty-${i}`} className="w-4 h-4 text-gray-300" />);
    }
    
    return stars;
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent className="w-[600px] sm:max-w-[600px] overflow-y-auto">
        <SheetHeader className="space-y-4">
          {isLoading ? (
            <div className="animate-pulse">
              <div className="h-6 bg-gray-200 rounded w-32 mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-48"></div>
            </div>
          ) : userStats ? (
            <>
              <div className="flex items-center space-x-3">
                <UserAvatar user={userStats.user} size="lg" />
                <div>
                  <SheetTitle className="text-xl">
                    {userStats.user.firstName} {userStats.user.lastName}
                  </SheetTitle>
                  <SheetDescription className="text-sm text-muted-foreground">
                    Book Club Member Profile
                  </SheetDescription>
                </div>
              </div>
              
              {/* Member Ranking Badge */}
              <div className="flex items-center justify-between">
                <Badge variant="secondary" className="text-sm">
                  #{userStats.memberRanking} of {userStats.totalMembers} members
                </Badge>
                <Badge 
                  variant={userStats.attendanceRate >= 80 ? "default" : 
                           userStats.attendanceRate >= 60 ? "secondary" : "outline"}
                  className="text-sm"
                >
                  {userStats.attendanceRate}% attendance
                </Badge>
              </div>
            </>
          ) : null}
        </SheetHeader>

        {isLoading ? (
          <div className="space-y-4 mt-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-20 bg-gray-200 rounded"></div>
              </div>
            ))}
          </div>
        ) : userStats ? (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="statistics" className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Statistics
              </TabsTrigger>
              <TabsTrigger value="books" className="flex items-center gap-2">
                <Library className="h-4 w-4" />
                Read Books
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="statistics" className="space-y-6 mt-6">
            {/* Reading Overview */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center">
                  <BookOpen className="h-5 w-5 mr-2 text-blue-600" />
                  Reading Overview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {userStats.totalBooksRead}
                    </div>
                    <div className="text-sm text-muted-foreground">Books Read</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {userStats.totalPagesRead.toLocaleString()}
                    </div>
                    <div className="text-sm text-muted-foreground">Pages Read</div>
                  </div>
                </div>
                {userStats.totalPagesRead > 0 && (
                  <div className="mt-3 text-center text-sm text-muted-foreground">
                    Average: {Math.round(userStats.totalPagesRead / userStats.totalBooksRead)} pages per book
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Meeting Participation */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center">
                  <Users className="h-5 w-5 mr-2 text-purple-600" />
                  Meeting Participation
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span>Attendance Rate</span>
                      <span className="font-medium">{userStats.attendanceRate}%</span>
                    </div>
                    <Progress value={userStats.attendanceRate} className="h-2" />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div>
                      <div className="text-xl font-bold text-purple-600">
                        {userStats.totalMeetingsAttended}
                      </div>
                      <div className="text-sm text-muted-foreground">Attended</div>
                    </div>
                    <div>
                      <div className="text-xl font-bold text-gray-500">
                        {userStats.totalMeetings - userStats.totalMeetingsAttended}
                      </div>
                      <div className="text-sm text-muted-foreground">Missed</div>
                    </div>
                  </div>

                  {(userStats.physicalAttendance > 0 || userStats.remoteAttendance > 0) && (
                    <>
                      <Separator />
                      <div className="flex justify-between items-center">
                        <div className="flex items-center text-sm">
                          <MapPin className="h-4 w-4 mr-1 text-orange-600" />
                          Physical: {userStats.physicalAttendance}
                        </div>
                        <div className="flex items-center text-sm">
                          <Monitor className="h-4 w-4 mr-1 text-blue-600" />
                          Remote: {userStats.remoteAttendance}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Rating Profile */}
            {userStats.averageRating > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center">
                    <Star className="h-5 w-5 mr-2 text-yellow-600" />
                    Rating Profile
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-yellow-600">
                        {userStats.averageRating}
                      </div>
                      <div className="text-sm text-muted-foreground">Average Rating</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Range: {userStats.ratingRange.min} - {userStats.ratingRange.max}
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Rating Style</span>
                      <Badge variant="outline" className="text-xs">
                        {userStats.ratingConsistency < 0.5 ? "Very Consistent" :
                         userStats.ratingConsistency < 1.0 ? "Consistent" :
                         userStats.ratingConsistency < 1.5 ? "Moderate" : "Diverse"}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Streaks & Achievements */}
            {(userStats.currentStreak > 0 || userStats.longestStreak > 0) && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center">
                    <Award className="h-5 w-5 mr-2 text-emerald-600" />
                    Streaks & Achievements
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div>
                      <div className="text-xl font-bold text-emerald-600">
                        {userStats.currentStreak}
                      </div>
                      <div className="text-sm text-muted-foreground">Current Streak</div>
                    </div>
                    <div>
                      <div className="text-xl font-bold text-orange-600">
                        {userStats.longestStreak}
                      </div>
                      <div className="text-sm text-muted-foreground">Best Streak</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Favorite Genres */}
            {userStats.favoriteGenres && userStats.favoriteGenres.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center">
                    <Heart className="h-5 w-5 mr-2 text-pink-600" />
                    Favorite Genres
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {userStats.favoriteGenres.map((genre: string, index: number) => (
                      <Badge key={genre} variant={index === 0 ? "default" : "secondary"}>
                        {genre}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Recent Books */}
            {userStats.recentBooks && userStats.recentBooks.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center">
                    <Calendar className="h-5 w-5 mr-2 text-indigo-600" />
                    Recent Books
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {userStats.recentBooks.slice(0, 3).map((book: any) => (
                      <div key={`${book.title}-${book.meetingDate}`} className="flex justify-between items-center">
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">{book.title}</div>
                          <div className="text-xs text-muted-foreground truncate">
                            {book.author} • {format(new Date(book.meetingDate), 'MMM yyyy')}
                          </div>
                        </div>
                        <div className="flex items-center space-x-1 ml-2">
                          <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                          <span className="text-sm font-medium">{book.rating}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
            </TabsContent>
            
            <TabsContent value="books" className="space-y-4 mt-6">
              {/* Sort Controls */}
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-700">Books Read</h3>
                <div className="flex items-center space-x-2">
                  <label className="text-xs text-gray-500">Sort by:</label>
                  <select 
                    value={booksSortBy}
                    onChange={(e) => setBooksSortBy(e.target.value as "date" | "rating")}
                    className="text-xs border border-gray-300 rounded px-2 py-1"
                  >
                    <option value="date">Date</option>
                    <option value="rating">Rating</option>
                  </select>
                </div>
              </div>
              
              {booksLoading ? (
                <div className="space-y-3">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-16 bg-gray-200 rounded"></div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {sortedUserBooks.map((bookData: any) => (
                    <Card key={bookData.meeting.id} className={`${!bookData.userAttended ? 'opacity-50 grayscale' : ''}`}>
                      <CardContent className="pt-3 pb-3">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start space-x-3 flex-1 min-w-0">
                            {/* Book Cover */}
                            <div className="flex-shrink-0">
                              {bookData.book.coverImageUrl ? (
                                <img 
                                  src={bookData.book.coverImageUrl} 
                                  alt={bookData.book.title}
                                  className="w-12 h-16 object-cover rounded shadow-sm"
                                />
                              ) : (
                                <div className="w-12 h-16 bg-gray-200 rounded flex items-center justify-center">
                                  <BookOpen className="h-6 w-6 text-gray-400" />
                                </div>
                              )}
                            </div>
                            
                            {/* Book Info */}
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm truncate">{bookData.book.title}</div>
                              <div className="text-xs text-muted-foreground truncate mt-1">
                                {bookData.book.author} • {format(new Date(bookData.meeting.meetingDate), 'MMM yyyy')}
                              </div>
                              
                              {/* Attendance status */}
                              {bookData.userAttended ? (
                                <div className="flex items-center mt-2">
                                  <span className={`text-xs px-2 py-1 rounded-full ${
                                    bookData.attendanceType === 'physical' 
                                      ? 'bg-green-100 text-green-800' 
                                      : 'bg-blue-100 text-blue-800'
                                  }`}>
                                    {bookData.attendanceType === 'physical' ? 'Physical' : 'Remote'}
                                  </span>
                                </div>
                              ) : (
                                <div className="text-xs text-muted-foreground mt-2">
                                  Did not attend
                                </div>
                              )}
                              
                              {/* User's notes */}
                              {bookData.userNotes && (
                                <div className="text-xs text-muted-foreground mt-2 italic bg-gray-50 p-2 rounded">
                                  "{bookData.userNotes}"
                                </div>
                              )}
                            </div>
                          </div>
                          
                          {/* Rating on the right */}
                          <div className="flex-shrink-0 ml-4">
                            {bookData.userAttended && bookData.userRating ? (
                              <div className="text-right">
                                <div className="flex items-center justify-end space-x-1 mb-1">
                                  {renderStarRating(bookData.userRating)}
                                </div>
                                <div className="text-sm font-bold text-gray-900 bg-yellow-50 px-2 py-1 rounded">
                                  {bookData.userRating.toFixed(1)}
                                </div>
                              </div>
                            ) : bookData.userAttended ? (
                              <div className="text-xs text-muted-foreground">
                                No rating
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {userBooks.length === 0 && (
                    <div className="text-center text-muted-foreground">
                      No books found
                    </div>
                  )}
                </div>
              )}
            </TabsContent>
          </Tabs>
        ) : (
          <div className="text-center text-muted-foreground mt-8">
            Failed to load user details
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}