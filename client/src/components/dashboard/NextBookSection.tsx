import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, MapPin, Plus, BookOpen } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import AddDetailsModal from "./AddDetailsModal";
import AddBookModal from "./AddBookModal";

export default function NextBookSection() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAddBookOpen, setIsAddBookOpen] = useState(false);
  const { user } = useAuth();
  
  console.log('NextBookSection render - isAddBookOpen:', isAddBookOpen);

  const { data: upcomingData, isLoading } = useQuery({
    queryKey: ['/api/meetings/upcoming'],
  });

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
        <div className="animate-pulse">
          <div className="flex space-x-4">
            <div className="w-16 h-24 bg-gray-200 rounded"></div>
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-gray-200 rounded w-1/4"></div>
              <div className="h-6 bg-gray-200 rounded w-1/2"></div>
              <div className="h-4 bg-gray-200 rounded w-1/3"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!upcomingData || !upcomingData.meeting) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
        <div className="text-center py-8">
          <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-gray-900 mb-2">No Upcoming Meeting</h2>
          <p className="text-gray-600 mb-4">Schedule your next book club meeting to get started.</p>
          {user?.role === 'admin' ? (
            <Button 
              onClick={() => {
                alert('Add Book button clicked!');
                console.log('Add book button clicked! Current state:', isAddBookOpen);
                console.log('User role:', user.role);
                console.log('Setting isAddBookOpen to true');
                setIsAddBookOpen(true);
                console.log('State update called');
              }}
              className="bg-primary hover:bg-primary/90"
              type="button"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Book & Schedule Meeting
            </Button>
          ) : (
            <div className="text-sm text-gray-500">
              Admin access required to add books
            </div>
          )}
        </div>
      </div>
    );
  }

  const { meeting, book } = upcomingData;

  return (
    <>
      <Card className="mb-8">
        <CardContent className="p-6">
          <div className="flex items-start justify-between">
            <div className="flex space-x-4">
              <div className="flex-shrink-0">
                <img 
                  src={book?.coverImageUrl || '/placeholder-book.jpg'} 
                  alt={book?.title || 'Book cover'} 
                  className="w-16 h-24 rounded object-cover shadow-sm"
                />
              </div>
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-2">
                  <h2 className="text-lg font-semibold text-gray-900">Up Next</h2>
                  <Badge variant="secondary" className="bg-green-100 text-green-800">
                    <Clock className="w-3 h-3 mr-1" />
                    Upcoming
                  </Badge>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{book?.title}</h3>
                <p className="text-gray-600 mb-3">by {book?.author}</p>
                <div className="flex items-center space-x-4 text-sm text-gray-500">
                  <div className="flex items-center">
                    <Calendar className="w-4 h-4 mr-2" />
                    <span>{new Date(meeting.meetingDate).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center">
                    <Clock className="w-4 h-4 mr-2" />
                    <span>{new Date(meeting.meetingDate).toLocaleTimeString()}</span>
                  </div>
                  {meeting.location && (
                    <div className="flex items-center">
                      <MapPin className="w-4 h-4 mr-2" />
                      <span>{meeting.location}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="flex-shrink-0">
              <Button 
                onClick={() => setIsModalOpen(true)}
                className="bg-primary hover:bg-primary/90"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Details
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <AddDetailsModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        meeting={meeting}
        book={book}
      />

      {console.log('Rendering AddBookModal with isOpen:', isAddBookOpen)}
      <AddBookModal 
        isOpen={isAddBookOpen}
        onClose={() => {
          console.log('Closing AddBookModal');
          setIsAddBookOpen(false);
        }}
      />
      
      {console.log('NextBookSection render: isAddBookOpen =', isAddBookOpen)}
      
      {/* Debug state display - Always visible */}
      <div style={{ position: 'fixed', top: '10px', right: '10px', background: 'yellow', padding: '10px', fontSize: '14px', zIndex: 9999, border: '2px solid red' }}>
        <strong>DEBUG:</strong><br />
        AddBookModal State: {isAddBookOpen ? 'OPEN' : 'CLOSED'}<br />
        <button onClick={() => {
          console.log('TEST OPEN clicked - setting state to true');
          setIsAddBookOpen(true);
        }} style={{ marginTop: '5px', padding: '5px 10px', fontSize: '12px', background: 'green', color: 'white', border: 'none', cursor: 'pointer' }}>
          TEST OPEN
        </button>
      </div>
    </>
  );
}
