import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Calendar, Clock, MapPin, Star, Users, BookOpen, UserCheck, MonitorSpeaker } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { UserAvatar } from "@/components/UserAvatar";
import { useUserDetail } from "@/contexts/UserDetailContext";

interface MeetingDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  meetingData: any;
}

export default function MeetingDetailsModal({ isOpen, onClose, meetingData }: MeetingDetailsModalProps) {
  const { openUserDetail } = useUserDetail();
  
  if (!meetingData) return null;

  const { meeting, book, avgRating, attendeeCount, attendees } = meetingData;

  // Fetch detailed attendance data including non-attendees
  const { data: allAttendanceData, isLoading: isLoadingAttendance } = useQuery({
    queryKey: [`/api/meetings/${meeting.id}/attendance-details`],
    enabled: isOpen && !!meeting.id,
  });

  // Separate attendees and non-attendees from the detailed data
  const detailedAttendees = allAttendanceData?.filter((person: any) => person.attended) || [];
  const nonAttendees = allAttendanceData?.filter((person: any) => !person.attended) || [];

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

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            Meeting Details
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Book Information with Rating */}
          <Card className="border-2 border-blue-100">
            <CardContent className="pt-6">
              <div className="flex items-start space-x-4">
                <img 
                  src={book?.coverImageUrl || '/placeholder-book.jpg'} 
                  alt={book?.title || 'Book cover'} 
                  className="w-24 h-32 rounded object-cover shadow-md flex-shrink-0"
                />
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">{book?.title}</h2>
                  <p className="text-lg text-gray-600 mb-3">by {book?.author}</p>
                  
                  {/* Meeting Details - Horizontal under author */}
                  <div className="flex items-center space-x-4 mb-4 text-sm text-gray-600">
                    <div className="flex items-center">
                      <Calendar className="w-4 h-4 mr-1" />
                      <span>{new Date(meeting.meetingDate).toLocaleDateString('en-GB', { 
                        day: 'numeric', 
                        month: 'long', 
                        year: 'numeric' 
                      })}</span>
                    </div>
                    <div className="flex items-center">
                      <Clock className="w-4 h-4 mr-1" />
                      <span>{new Date(meeting.meetingDate).toLocaleTimeString('en-GB', { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}</span>
                    </div>
                    {meeting.location && (
                      <div className="flex items-center">
                        <MapPin className="w-4 h-4 mr-1" />
                        <span>{meeting.location}</span>
                      </div>
                    )}
                    <div className="flex items-center">
                      <Users className="w-4 h-4 mr-1" />
                      <span>{attendeeCount} attendees</span>
                    </div>
                  </div>
                  
                  {/* Average Rating - Prominent Display */}
                  <div className="flex items-center space-x-3 mb-4 p-3 bg-yellow-50 rounded-lg">
                    <div className="flex">
                      {renderStars(Number(avgRating))}
                    </div>
                    <div className="text-xl font-bold text-gray-900">
                      {Number(avgRating).toFixed(1)}
                    </div>
                    <div className="text-sm text-gray-600">
                      average rating
                    </div>
                  </div>

                  {book?.description && (
                    <p className="text-sm text-gray-700 line-clamp-3">{book.description}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Meeting Summary - Prominent if available */}
          {meeting.summary && (
            <Card className="border-2 border-green-100">
              <CardHeader>
                <CardTitle className="text-xl text-green-800">What We Discussed</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose prose-sm max-w-none">
                  <p className="text-gray-700 leading-relaxed text-base">{meeting.summary}</p>
                </div>
              </CardContent>
            </Card>
          )}



          {/* Attendees */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Attendees & Individual Ratings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {isLoadingAttendance ? (
                  <p className="text-gray-500 text-center py-4">Loading attendance data...</p>
                ) : (
                  <>
                    {/* Present Attendees */}
                    {detailedAttendees && detailedAttendees.length > 0 && (
                      detailedAttendees.map((attendee: any, index: number) => (
                        <div key={`attendee-${index}`} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center space-x-3">
                            <UserAvatar 
                              user={attendee} 
                              size="md" 
                              onClick={() => openUserDetail(attendee.id)}
                              className="w-10 h-10"
                            />
                            <div>
                              <div 
                                className="font-medium text-gray-900 cursor-pointer hover:text-primary transition-colors"
                                onClick={() => openUserDetail(attendee.id)}
                              >
                                {attendee.firstName} {attendee.lastName}
                              </div>
                              <div className="flex items-center space-x-2 mt-1">
                                {attendee.attendanceType === 'physical' ? (
                                  <div className="flex items-center space-x-1 text-green-600">
                                    <UserCheck className="w-3 h-3" />
                                    <span className="text-xs">Physical</span>
                                  </div>
                                ) : (
                                  <div className="flex items-center space-x-1 text-blue-600">
                                    <MonitorSpeaker className="w-3 h-3" />
                                    <span className="text-xs">Remote</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <div className="flex">
                              {renderStars(parseFloat(attendee.rating) || 0)}
                            </div>
                            <span className="text-sm font-medium text-gray-900 min-w-[2rem]">
                              {attendee.rating ? `${parseFloat(attendee.rating).toFixed(1)}/5` : 'No rating'}
                            </span>
                          </div>
                        </div>
                      ))
                    )}

                    {/* Non-Attendees (Grayed Out) */}
                    {nonAttendees && nonAttendees.length > 0 && (
                      <>
                        {detailedAttendees && detailedAttendees.length > 0 && (
                          <Separator className="my-4" />
                        )}
                        <div className="text-sm font-medium text-gray-500 mb-2">Did Not Attend</div>
                        {nonAttendees.map((nonAttendee: any, index: number) => (
                          <div key={`non-attendee-${index}`} className="flex items-center justify-between p-3 bg-gray-100 rounded-lg opacity-60">
                            <div className="flex items-center space-x-3">
                              <div className="grayscale">
                                <UserAvatar 
                                  user={nonAttendee} 
                                  size="md" 
                                  onClick={() => openUserDetail(nonAttendee.id)}
                                  className="w-10 h-10"
                                />
                              </div>
                              <div>
                                <div 
                                  className="font-medium text-gray-500 cursor-pointer hover:text-gray-700 transition-colors"
                                  onClick={() => openUserDetail(nonAttendee.id)}
                                >
                                  {nonAttendee.firstName} {nonAttendee.lastName}
                                </div>
                                <div className="flex items-center space-x-2 mt-1">
                                  <div className="flex items-center space-x-1 text-gray-400">
                                    <span className="text-xs">Did not attend</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="text-sm font-medium text-gray-400 min-w-[2rem]">
                                No rating
                              </span>
                            </div>
                          </div>
                        ))}
                      </>
                    )}

                    {(!detailedAttendees || detailedAttendees.length === 0) && (!nonAttendees || nonAttendees.length === 0) && (
                      <p className="text-gray-500 text-center py-4">No attendance data available</p>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>


        </div>
      </DialogContent>
    </Dialog>
  );
}