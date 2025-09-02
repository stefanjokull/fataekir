import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Calendar, MapPin, Edit, CheckCircle } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import EditBookModal from './dashboard/EditBookModal';
import AddDetailsModal from './dashboard/AddDetailsModal';

export default function NextBookSection() {
  const { user } = useAuth();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState(false);
  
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

  const upcomingMeeting = (upcomingData as any)?.meeting;
  const book = (upcomingData as any)?.book;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center space-x-2">
            <BookOpen className="h-5 w-5" />
            <span>Next Book</span>
          </div>
          {user?.role === "admin" && upcomingMeeting && (
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <Button 
                variant="default" 
                size="sm"
                onClick={() => setIsCompleteModalOpen(true)}
                className="bg-green-600 hover:bg-green-700 w-full sm:w-auto"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Mark as Completed</span>
                <span className="sm:hidden">Complete</span>
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setIsEditModalOpen(true)}
                className="w-full sm:w-auto"
              >
                <Edit className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Edit Meeting</span>
                <span className="sm:hidden">Edit</span>
              </Button>
            </div>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {upcomingMeeting && book ? (
          <div className="space-y-6">
            {/* Book Cover and Basic Info */}
            <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-6">
              {book.coverImageUrl ? (
                <img
                  src={book.coverImageUrl}
                  alt={book.title}
                  className="w-20 h-30 sm:w-24 sm:h-36 object-cover rounded-lg shadow-lg mx-auto sm:mx-0 flex-shrink-0"
                />
              ) : (
                <div className="w-20 h-30 sm:w-24 sm:h-36 bg-gray-200 rounded-lg flex items-center justify-center mx-auto sm:mx-0 flex-shrink-0">
                  <BookOpen className="h-6 w-6 sm:h-8 sm:w-8 text-gray-400" />
                </div>
              )}
              
              <div className="flex-1 min-w-0 text-center sm:text-left">
                <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-2">{book.title}</h3>
                <p className="text-base sm:text-lg text-gray-700 mb-3">{book.author}</p>
                
                <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                  {book.pages && (
                    <div className="flex items-center space-x-1">
                      <BookOpen className="h-4 w-4" />
                      <span>{book.pages} pages</span>
                    </div>
                  )}
                  {book.isbn && (
                    <div>
                      <span className="font-medium">ISBN:</span> {book.isbn}
                    </div>
                  )}
                </div>

                {book.categories && book.categories.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {book.categories.slice(0, 3).map((category: string, index: number) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {category}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Description */}
            {book.description && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-2">About this book</h4>
                <p className="text-sm text-gray-700 leading-relaxed">
                  {book.description.length > 300 
                    ? book.description.substring(0, 300) + '...'
                    : book.description
                  }
                </p>
              </div>
            )}

            {/* Meeting Details */}
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-semibold text-blue-900 mb-3 flex items-center">
                <Calendar className="h-4 w-4 mr-2" />
                Meeting Details
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center space-x-2 text-blue-800">
                  <Calendar className="h-4 w-4" />
                  <span className="font-medium">
                    {new Date(upcomingMeeting.meetingDate).toLocaleDateString('en-GB', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </span>
                  <span>at {upcomingMeeting.meetingTime}</span>
                </div>
                {upcomingMeeting.location && (
                  <div className="flex items-center space-x-2 text-blue-800">
                    <MapPin className="h-4 w-4" />
                    <span>{upcomingMeeting.location}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-12">
            <BookOpen className="h-16 w-16 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No upcoming book scheduled</h3>
            <p className="text-gray-600 mb-4">The next book will be announced soon!</p>
            <p className="text-sm text-gray-500">
              Check the suggestions page to vote on books for future meetings.
            </p>
          </div>
        )}
      </CardContent>
      
      {/* Edit Modal */}
      {upcomingMeeting && book && (
        <EditBookModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          book={{
            id: book.id,
            title: book.title,
            author: book.author,
            isbn: book.isbn,
            coverImageUrl: book.coverImageUrl,
            description: book.description,
            pages: book.pages,
            categories: book.categories
          }}
          meeting={upcomingMeeting}
        />
      )}

      {/* Complete Meeting Modal */}
      {upcomingMeeting && book && (
        <AddDetailsModal
          isOpen={isCompleteModalOpen}
          onClose={() => setIsCompleteModalOpen(false)}
          meeting={upcomingMeeting}
          book={book}
        />
      )}
    </Card>
  );
}