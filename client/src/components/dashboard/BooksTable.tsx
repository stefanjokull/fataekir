import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Eye, Edit, Plus, ArrowUpDown, Star, Trash2, BookOpen } from "lucide-react";
import AddBookModal from "./AddBookModal";
import MeetingDetailsModal from "./MeetingDetailsModal";
import EditMeetingModal from "./EditMeetingModal";
import EditBookModal from "./EditBookModal";

export default function BooksTable() {
  const [sortBy, setSortBy] = useState("date");
  const [isAddBookOpen, setIsAddBookOpen] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState<any>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedBook, setSelectedBook] = useState<any>(null);
  const [isEditBookOpen, setIsEditBookOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: completedMeetings, isLoading } = useQuery({
    queryKey: ['/api/meetings/completed'],
  });

  const handleViewDetails = (meeting: any) => {
    setSelectedMeeting(meeting);
    setIsDetailsOpen(true);
  };

  const handleEditMeeting = (meeting: any) => {
    setSelectedMeeting(meeting);
    setIsEditOpen(true);
  };

  const handleEditBook = (book: any, meeting?: any) => {
    setSelectedBook(book);
    setSelectedMeeting(meeting);
    setIsEditBookOpen(true);
  };

  const deleteBookMutation = useMutation({
    mutationFn: async (bookId: number) => {
      await apiRequest('DELETE', `/api/books/${bookId}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Book deleted successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/books'] });
      queryClient.invalidateQueries({ queryKey: ['/api/meetings/completed'] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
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
      toast({
        title: "Error",
        description: "Failed to delete book. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleDeleteBook = (book: any) => {
    if (confirm(`Are you sure you want to delete "${book.title}"? This action cannot be undone.`)) {
      deleteBookMutation.mutate(book.id);
    }
  };

  const renderStars = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    for (let i = 0; i < fullStars; i++) {
      stars.push(<Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />);
    }

    if (hasHalfStar) {
      stars.push(<Star key="half" className="w-4 h-4 fill-yellow-400 text-yellow-400 opacity-50" />);
    }

    const remainingStars = 5 - stars.length;
    for (let i = 0; i < remainingStars; i++) {
      stars.push(<Star key={`empty-${i}`} className="w-4 h-4 text-gray-300" />);
    }

    return stars;
  };

  const renderAttendees = (attendees: any[]) => {
    if (!attendees || attendees.length === 0) return null;

    const visibleAttendees = attendees.slice(0, 3);
    const remainingCount = attendees.length - 3;

    return (
      <div className="flex items-center">
        <div className="flex -space-x-2 mr-3">
          {visibleAttendees.map((attendee, index) => (
            <Avatar key={index} className="w-8 h-8 border-2 border-white">
              <AvatarImage src={attendee.profileImageUrl || ''} alt={attendee.firstName} />
              <AvatarFallback>
                {attendee.firstName?.[0]}{attendee.lastName?.[0]}
              </AvatarFallback>
            </Avatar>
          ))}
          {remainingCount > 0 && (
            <div className="w-8 h-8 rounded-full border-2 border-white bg-gray-100 flex items-center justify-center">
              <span className="text-xs font-medium text-gray-600">+{remainingCount}</span>
            </div>
          )}
        </div>
        <span className="text-sm text-gray-500">{attendees.length} people</span>
      </div>
    );
  };

  const sortedMeetings = completedMeetings?.sort((a, b) => {
    switch (sortBy) {
      case "rating":
        return Number(b.avgRating) - Number(a.avgRating);
      case "date":
        return new Date(b.meeting.meetingDate).getTime() - new Date(a.meeting.meetingDate).getTime();
      case "title":
        return a.book.title.localeCompare(b.book.title);
      default:
        return 0;
    }
  });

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
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-gray-900">Previous Meetings</h2>
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2">
                <label className="text-sm font-medium text-gray-700">Sort by:</label>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="date">Date</SelectItem>
                    <SelectItem value="rating">Rating</SelectItem>
                    <SelectItem value="title">Title</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button 
                variant="outline" 
                onClick={() => setIsAddBookOpen(true)}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Book
              </Button>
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
            <div className="overflow-x-auto">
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
                    <TableRow key={meeting.meeting.id} className="hover:bg-gray-50">
                      <TableCell>
                        <div className="flex items-center space-x-4">
                          <div className="flex-shrink-0">
                            <img 
                              src={meeting.book.coverImageUrl || '/placeholder-book.jpg'} 
                              alt={meeting.book.title} 
                              className="w-10 h-14 rounded object-cover shadow-sm"
                            />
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
                            {Number(meeting.avgRating).toFixed(1)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {renderAttendees(meeting.attendees)}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-900">
                          {new Date(meeting.meeting.meetingDate).toLocaleDateString()}
                        </div>
                        <div className="text-sm text-gray-500">
                          {new Date(meeting.meeting.meetingDate).toLocaleTimeString()}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleViewDetails(meeting)}
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleEditMeeting(meeting)}
                            title="Edit Meeting"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleEditBook(meeting.book, meeting)}
                            title="Edit Book & Attendees"
                          >
                            <BookOpen className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleDeleteBook(meeting.book)}
                            title="Delete Book"
                            className="text-red-600 hover:text-red-800"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <AddBookModal 
        isOpen={isAddBookOpen}
        onClose={() => setIsAddBookOpen(false)}
      />

      <MeetingDetailsModal
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        meetingData={selectedMeeting}
      />

      <EditMeetingModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        meetingData={selectedMeeting}
      />

      <EditBookModal
        isOpen={isEditBookOpen}
        onClose={() => setIsEditBookOpen(false)}
        book={selectedBook}
        meeting={selectedMeeting}
      />
    </>
  );
}
