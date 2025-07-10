import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Search, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

interface AddBookModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AddBookModal({ isOpen, onClose }: AddBookModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBook, setSelectedBook] = useState<any>(null);
  const [meetingDate, setMeetingDate] = useState("");
  const [location, setLocation] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  console.log('AddBookModal rendered, isOpen:', isOpen);
  
  useEffect(() => {
    console.log('AddBookModal useEffect - isOpen changed to:', isOpen);
    if (isOpen) {
      console.log('Modal should be visible now');
    }
  }, [isOpen]);

  // Search books from Google Books API
  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ['/api/books/search', searchQuery],
    enabled: searchQuery.length > 2 && isOpen,
    queryFn: async () => {
      const response = await fetch(`/api/books/search?q=${encodeURIComponent(searchQuery)}`);
      if (!response.ok) throw new Error('Search failed');
      return response.json();
    },
  });

  const createBookMutation = useMutation({
    mutationFn: async (bookData: any) => {
      await apiRequest('POST', '/api/books', bookData);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Book added successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/books'] });
      onClose();
      resetForm();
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
        description: "Failed to add book. Please try again.",
        variant: "destructive",
      });
    },
  });

  const createMeetingMutation = useMutation({
    mutationFn: async (meetingData: any) => {
      await apiRequest('POST', '/api/meetings', meetingData);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Meeting scheduled successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/meetings/upcoming'] });
      onClose();
      resetForm();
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
        description: "Failed to schedule meeting. Please try again.",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setSearchQuery("");
    setSelectedBook(null);
    setMeetingDate("");
    setLocation("");
  };

  const handleBookSelect = (book: any) => {
    setSelectedBook(book);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedBook || !meetingDate) {
      toast({
        title: "Error",
        description: "Please select a book and set a meeting date.",
        variant: "destructive",
      });
      return;
    }

    try {
      // First create the book
      const bookResponse = await apiRequest('POST', '/api/books', {
        title: selectedBook.title,
        author: selectedBook.author,
        isbn: selectedBook.isbn,
        googleBooksId: selectedBook.googleBooksId,
        coverImageUrl: selectedBook.coverImageUrl,
        description: selectedBook.description,
      });

      const bookData = await bookResponse.json();

      // Then create the meeting
      await createMeetingMutation.mutateAsync({
        bookId: bookData.id,
        meetingDate: new Date(meetingDate).toISOString(),
        location,
        status: 'upcoming',
      });
    } catch (error) {
      console.error('Error creating book and meeting:', error);
    }
  };

  if (!isOpen) {
    console.log('AddBookModal: isOpen is false, not rendering dialog');
    return null;
  }

  console.log('AddBookModal: Rendering dialog with isOpen:', isOpen);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add New Book & Schedule Meeting</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Book Search */}
          <div>
            <Label htmlFor="search" className="text-sm font-medium text-gray-700">
              Search for a Book
            </Label>
            <div className="relative mt-2">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                id="search"
                type="text"
                placeholder="Enter book title or author..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Search Results */}
          {searchQuery.length > 2 && (
            <div className="max-h-60 overflow-y-auto space-y-2">
              {isSearching ? (
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>
                </div>
              ) : searchResults?.length > 0 ? (
                searchResults.map((book: any, index: number) => (
                  <Card 
                    key={index} 
                    className={`cursor-pointer transition-colors ${
                      selectedBook === book ? 'ring-2 ring-primary' : 'hover:bg-gray-50'
                    }`}
                    onClick={() => handleBookSelect(book)}
                  >
                    <CardContent className="p-3">
                      <div className="flex items-center space-x-3">
                        <img 
                          src={book.coverImageUrl || '/placeholder-book.jpg'} 
                          alt={book.title} 
                          className="w-12 h-16 rounded object-cover"
                        />
                        <div>
                          <h4 className="font-medium text-gray-900">{book.title}</h4>
                          <p className="text-sm text-gray-600">{book.author}</p>
                          {book.isbn && (
                            <p className="text-xs text-gray-500">ISBN: {book.isbn}</p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <p className="text-center text-gray-500 py-4">No books found</p>
              )}
            </div>
          )}

          {/* Selected Book */}
          {selectedBook && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2">Selected Book:</h4>
              <div className="flex items-center space-x-3">
                <img 
                  src={selectedBook.coverImageUrl || '/placeholder-book.jpg'} 
                  alt={selectedBook.title} 
                  className="w-12 h-16 rounded object-cover"
                />
                <div>
                  <h5 className="font-medium text-blue-900">{selectedBook.title}</h5>
                  <p className="text-sm text-blue-700">{selectedBook.author}</p>
                </div>
              </div>
            </div>
          )}

          {/* Meeting Details */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="meetingDate" className="text-sm font-medium text-gray-700">
                Meeting Date & Time
              </Label>
              <Input
                id="meetingDate"
                type="datetime-local"
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
                className="mt-2"
                required
              />
            </div>

            <div>
              <Label htmlFor="location" className="text-sm font-medium text-gray-700">
                Location (Optional)
              </Label>
              <Input
                id="location"
                type="text"
                placeholder="e.g., Community Center, Online"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-2"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={createMeetingMutation.isPending || !selectedBook || !meetingDate}
              className="bg-primary hover:bg-primary/90"
            >
              {createMeetingMutation.isPending ? (
                "Creating..."
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Book & Schedule Meeting
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
