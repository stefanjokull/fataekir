import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Edit, ArrowUpDown, Star, BookOpen, Share2 } from "lucide-react";
import { renderHeatColoredStars } from "@/lib/ratingUtils";
import { UserAvatar } from "@/components/UserAvatar";
import { OnlineIndicator } from "@/components/OnlineIndicator";
import { useUserDetail } from "@/contexts/UserDetailContext";

import MeetingDetailsModal from "./MeetingDetailsModal";
import EditBookModal from "./EditBookModal";
import { SocialImageModal } from "../SocialImageModal";

export default function BooksTable() {
  const [sortBy, setSortBy] = useState("date");
  const { openUserDetail } = useUserDetail();

  const [selectedMeeting, setSelectedMeeting] = useState<any>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedBook, setSelectedBook] = useState<any>(null);
  const [isEditBookOpen, setIsEditBookOpen] = useState(false);
  const [isSocialImageOpen, setIsSocialImageOpen] = useState(false);
  const [selectedBookForShare, setSelectedBookForShare] = useState<any>(null);

  const { data: completedMeetings, isLoading } = useQuery({
    queryKey: ['/api/meetings/completed'],
  });

  const handleViewDetails = (meeting: any) => {
    setSelectedMeeting(meeting);
    setIsDetailsOpen(true);
  };

  const handleEditBook = (book: any, meeting?: any) => {
    setSelectedBook(book);
    setSelectedMeeting(meeting);
    setIsEditBookOpen(true);
  };

  const handleShareBook = (book: any, meeting?: any) => {
    setSelectedBookForShare({ ...book, meeting });
    setIsSocialImageOpen(true);
  };

  const renderStars = (rating: number) => {
    return renderHeatColoredStars(rating, "w-4 h-4");
  };

  const renderAttendees = (attendees: any[]) => {
    if (!attendees || attendees.length === 0) return null;

    const visibleAttendees = attendees.slice(0, 3);
    const remainingCount = attendees.length - 3;

    return (
      <div className="flex items-center">
        <div className="flex -space-x-1 mr-3">
          {visibleAttendees.map((attendee, index) => (
            <div key={index} className="ring-1 ring-white rounded-full relative">
              <UserAvatar 
                user={attendee} 
                size="md"
                onClick={() => openUserDetail(attendee.id)}
              />
              <OnlineIndicator 
                userId={attendee.id} 
                className="absolute bottom-0 right-0 border-2 border-white rounded-full"
                size="sm"
              />
            </div>
          ))}
          {remainingCount > 0 && (
            <div className="w-8 h-8 rounded-full ring-1 ring-white bg-gray-100 flex items-center justify-center">
              <span className="text-xs font-medium text-gray-600">+{remainingCount}</span>
            </div>
          )}
        </div>
        <span className="text-sm text-gray-500">{attendees.length} people</span>
      </div>
    );
  };

  const sortedMeetings = completedMeetings && Array.isArray(completedMeetings) ? completedMeetings.sort((a: any, b: any) => {
    switch (sortBy) {
      case "rating":
        return Number(b.avgRating || 0) - Number(a.avgRating || 0);
      case "date":
        return new Date(b.meeting.meetingDate).getTime() - new Date(a.meeting.meetingDate).getTime();
      case "title":
        return a.book.title.localeCompare(b.book.title);
      default:
        return 0;
    }
  }) : [];

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div className="h-6 bg-gray-200 rounded w-1/4 animate-pulse"></div>
            <div className="h-8 bg-gray-200 rounded w-1/6 animate-pulse"></div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center space-x-4 animate-pulse">
                <div className="w-10 h-14 bg-gray-200 rounded"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <h2 className="text-base sm:text-lg font-semibold text-gray-900">Previous Meetings</h2>
            <div className="flex items-center space-x-2">
              <label className="text-xs sm:text-sm font-medium text-gray-700 hidden sm:inline">Sort by:</label>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full sm:w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date">Date</SelectItem>
                  <SelectItem value="rating">Rating</SelectItem>
                  <SelectItem value="title">Title</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {!sortedMeetings || sortedMeetings.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600">No completed meetings yet.</p>
              <p className="text-sm text-gray-500 mt-2">Complete your first meeting to see it here.</p>
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="block sm:hidden space-y-4">
                {sortedMeetings?.slice(0, 10).map((item) => (
                  <Card key={item.meeting.id} className="p-4">
                    <div className="flex space-x-4">
                      {item.book.coverImageUrl ? (
                        <img
                          src={item.book.coverImageUrl}
                          alt={item.book.title}
                          className="w-16 h-20 object-cover rounded shadow-sm flex-shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-20 bg-gray-200 rounded flex items-center justify-center flex-shrink-0">
                          <BookOpen className="h-6 w-6 text-gray-400" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-sm truncate">{item.book.title}</h3>
                        <p className="text-xs text-gray-600 mb-2">{item.book.author}</p>
                        <div className="flex items-center space-x-2 mb-2">
                          {renderStars(Number(item.avgRating) || 0)}
                          <span className="text-xs text-gray-500">
                            {item.avgRating ? Number(item.avgRating).toFixed(1) : 'N/A'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500">
                            {new Date(item.meeting.meetingDate).toLocaleDateString()}
                          </span>
                          <div className="flex gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewDetails(item.meeting)}
                              className="text-xs px-2 py-1"
                            >
                              Details
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleShareBook(item.book, item.meeting);
                              }}
                              className="text-xs px-1 py-1"
                              title="Share on Social Media"
                            >
                              <Share2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden sm:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Book</TableHead>
                    <TableHead>
                      <Button variant="ghost" size="sm" onClick={() => setSortBy("rating")}>
                        Rating <ArrowUpDown className="w-4 h-4 ml-1" />
                      </Button>
                    </TableHead>
                    <TableHead>Attendees</TableHead>
                    <TableHead>
                      <Button variant="ghost" size="sm" onClick={() => setSortBy("date")}>
                        Date <ArrowUpDown className="w-4 h-4 ml-1" />
                      </Button>
                    </TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedMeetings.map((meeting) => (
                    <TableRow 
                      key={meeting.meeting.id} 
                      className="hover:bg-gray-50 cursor-pointer" 
                      onClick={() => handleViewDetails(meeting)}
                    >
                      <TableCell>
                        <div className="flex items-center space-x-4">
                          <div className="flex-shrink-0">
                            {meeting.book.coverImageUrl ? (
                              <img 
                                src={meeting.book.coverImageUrl} 
                                alt={meeting.book.title} 
                                className="w-10 h-14 rounded object-cover shadow-sm"
                              />
                            ) : (
                              <div className="w-10 h-14 bg-gray-200 rounded flex items-center justify-center">
                                <BookOpen className="h-5 w-5 text-gray-400" />
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="text-sm font-medium text-gray-900">{meeting.book.title}</div>
                            <div className="text-sm text-gray-500">by {meeting.book.author}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <div className="flex">
                            {renderStars(Number(meeting.avgRating))}
                          </div>
                          <span className="text-sm font-medium text-gray-900">
                            {Number(meeting.avgRating || 0).toFixed(1)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {renderAttendees(meeting.attendees)}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-900">
                          {new Date(meeting.meeting.meetingDate).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </div>
                        <div className="text-sm text-gray-500">
                          {new Date(meeting.meeting.meetingDate).toLocaleTimeString('en-GB', {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: false
                          })}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditBook(meeting.book, meeting);
                            }}
                            title="Edit Event"
                          >
                            <Edit className="w-4 h-4 mr-2" />
                            Edit Event
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleShareBook(meeting.book, meeting.meeting);
                            }}
                            title="Share on Social Media"
                          >
                            <Share2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            </>
          )}
        </CardContent>
      </Card>



      <MeetingDetailsModal
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        meetingData={selectedMeeting}
      />

      <EditBookModal
        isOpen={isEditBookOpen}
        onClose={() => setIsEditBookOpen(false)}
        book={selectedBook}
        meeting={selectedMeeting}
      />
      
      <SocialImageModal
        isOpen={isSocialImageOpen}
        onClose={() => setIsSocialImageOpen(false)}
        bookId={selectedBookForShare?.id}
        bookTitle={selectedBookForShare?.title || ''}
      />
    </>
  );
}
