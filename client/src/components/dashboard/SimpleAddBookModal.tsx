import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { apiRequest } from "@/lib/queryClient";
import { Search, X, Plus } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface SimpleAddBookModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SimpleAddBookModal({ isOpen, onClose }: SimpleAddBookModalProps) {
  console.log('SimpleAddBookModal rendering with isOpen:', isOpen, 'Date:', new Date().getTime());
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedBook, setSelectedBook] = useState<any>(null);
  const [meetingDate, setMeetingDate] = useState("");
  const [meetingTime, setMeetingTime] = useState("");
  const [location, setLocation] = useState("");
  const [meetingStatus, setMeetingStatus] = useState("upcoming");
  const [isSearching, setIsSearching] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Search books
  const searchBooks = async () => {
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    try {
      const response = await fetch(`/api/books/search?q=${encodeURIComponent(searchQuery)}`);
      const data = await response.json();
      setSearchResults(data || []);
    } catch (error) {
      console.error("Error searching books:", error);
      toast({
        title: "Search Error",
        description: "Failed to search for books",
        variant: "destructive",
      });
    } finally {
      setIsSearching(false);
    }
  };

  // Create book and meeting
  const createBookAndMeeting = useMutation({
    mutationFn: async () => {
      if (!selectedBook || !meetingDate || !meetingTime) {
        throw new Error("Please fill in all required fields");
      }

      const meetingDateTime = new Date(`${meetingDate}T${meetingTime}`);

      // Create book
      const bookResponse = await apiRequest('/api/books', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: selectedBook.title,
          author: selectedBook.author,
          isbn: selectedBook.isbn || null,
          googleBooksId: selectedBook.googleBooksId || null,
          coverImageUrl: selectedBook.coverImageUrl || null,
          description: selectedBook.description || null,
        }),
      });

      console.log('Book created:', bookResponse);
      
      if (!bookResponse || !bookResponse.id) {
        throw new Error('Book creation failed - no ID returned');
      }

      // Create meeting with the book ID
      const meetingResponse = await apiRequest('/api/meetings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bookId: bookResponse.id,
          meetingDate: meetingDateTime.toISOString(),
          location: location || null,
          status: meetingStatus,
        }),
      });
      
      console.log('Meeting created:', meetingResponse);
      
      if (!meetingResponse || !meetingResponse.id) {
        throw new Error('Meeting creation failed - no ID returned');
      }

      return bookResponse;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Book and meeting created successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/meetings/upcoming'] });
      queryClient.invalidateQueries({ queryKey: ['/api/meetings/completed'] });
      queryClient.invalidateQueries({ queryKey: ['/api/books'] });
      resetForm();
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create book and meeting",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setSearchQuery("");
    setSearchResults([]);
    setSelectedBook(null);
    setMeetingDate("");
    setMeetingTime("");
    setLocation("");
    setMeetingStatus("upcoming");
  };

  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add New Book & Schedule Meeting</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Book Search */}
          {!selectedBook && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="search">Search for a book</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    id="search"
                    placeholder="Enter book title or author..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && searchBooks()}
                  />
                  <Button 
                    onClick={searchBooks}
                    disabled={isSearching || !searchQuery.trim()}
                  >
                    <Search className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Search Results */}
              {searchResults.length > 0 && (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  <Label>Search Results</Label>
                  {searchResults.map((book, index) => (
                    <div 
                      key={index}
                      className="border rounded-lg p-3 cursor-pointer hover:bg-gray-50"
                      onClick={() => setSelectedBook(book)}
                    >
                      <div className="flex gap-3">
                        {book.coverImageUrl && (
                          <img 
                            src={book.coverImageUrl}
                            alt={book.title}
                            className="w-12 h-16 object-cover rounded"
                          />
                        )}
                        <div>
                          <h4 className="font-medium">{book.title}</h4>
                          <p className="text-sm text-gray-600">
                            by {book.author}
                          </p>
                          {book.description && (
                            <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                              {book.description.slice(0, 150)}...
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Selected Book */}
          {selectedBook && (
            <div className="border rounded-lg p-4 bg-green-50">
              <div className="flex items-center justify-between mb-2">
                <Label>Selected Book</Label>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setSelectedBook(null)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex gap-3">
                {selectedBook.coverImageUrl && (
                  <img 
                    src={selectedBook.coverImageUrl}
                    alt={selectedBook.title}
                    className="w-16 h-20 object-cover rounded"
                  />
                )}
                <div>
                  <h4 className="font-medium">{selectedBook.title}</h4>
                  <p className="text-sm text-gray-600">
                    by {selectedBook.author}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Meeting Details */}
          {selectedBook && (
            <div className="space-y-4">
              <Label>Meeting Details</Label>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="date">Meeting Date *</Label>
                  <Input
                    id="date"
                    type="date"
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="time">Meeting Time *</Label>
                  <Input
                    id="time"
                    type="time"
                    value={meetingTime}
                    onChange={(e) => setMeetingTime(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="location">Location (optional)</Label>
                  <Input
                    id="location"
                    placeholder="Where will the meeting take place?"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="status">Meeting Status</Label>
                  <Select value={meetingStatus} onValueChange={setMeetingStatus}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="upcoming">Upcoming</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            {selectedBook && (
              <Button 
                onClick={() => createBookAndMeeting.mutate()}
                disabled={createBookAndMeeting.isPending || !meetingDate || !meetingTime}
              >
                <Plus className="w-4 h-4 mr-2" />
                {createBookAndMeeting.isPending ? "Creating..." : "Create Book & Meeting"}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}