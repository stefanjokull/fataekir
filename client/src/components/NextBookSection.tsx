import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Calendar, MapPin, Edit } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

export default function NextBookSection() {
  const { user } = useAuth();
  
  const { data: upcomingData, isLoading: isUpcomingLoading } = useQuery({
    queryKey: ['/api/meetings/upcoming'],
  });

  if (isUpcomingLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <BookOpen className="h-5 w-5" />
            <span>Next Book</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-2">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const upcomingMeeting = upcomingData?.meeting;
  const book = upcomingData?.book;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <BookOpen className="h-5 w-5" />
            <span>Next Book</span>
          </div>
          {user?.id === "44529746" && upcomingMeeting && (
            <Button variant="outline" size="sm">
              <Edit className="h-4 w-4 mr-2" />
              Edit Meeting
            </Button>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {upcomingMeeting && book ? (
          <div className="space-y-4">
            <div className="flex space-x-4">
              {book.coverImageUrl && (
                <img
                  src={book.coverImageUrl}
                  alt={book.title}
                  className="w-16 h-24 object-cover rounded shadow"
                />
              )}
              <div className="flex-1">
                <h3 className="font-semibold text-lg">{book.title}</h3>
                <p className="text-gray-600">{book.author}</p>
                {book.pages && (
                  <p className="text-sm text-gray-500 mt-1">{book.pages} pages</p>
                )}
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex items-center space-x-2">
                <Calendar className="h-4 w-4 text-gray-500" />
                <span>{new Date(upcomingMeeting.meetingDate).toLocaleDateString('en-GB', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })}</span>
                <span className="text-gray-500">at {upcomingMeeting.meetingTime}</span>
              </div>
              {upcomingMeeting.location && (
                <div className="flex items-center space-x-2">
                  <MapPin className="h-4 w-4 text-gray-500" />
                  <span>{upcomingMeeting.location}</span>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <BookOpen className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600 mb-2">No upcoming book scheduled</p>
            <p className="text-sm text-gray-500">The next book will be announced soon!</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}