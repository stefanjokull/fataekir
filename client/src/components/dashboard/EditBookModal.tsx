import { useState, useEffect } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { X, Calendar, MapPin, Trash2, Search, Book } from "lucide-react";

interface EditBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  book: any;
  meeting?: any;
}

export default function EditBookModal({ isOpen, onClose, book, meeting }: EditBookModalProps) {
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    isbn: '',
    description: '',
    coverImageUrl: ''
  });
  const [meetingData, setMeetingData] = useState({
    meetingDate: '',
    location: '',
    status: '',
    summary: ''
  });
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [attendanceData, setAttendanceData] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [manualBookData, setManualBookData] = useState({
    title: '',
    author: '',
    isbn: '',
    imageUrl: '',
    description: '',
    pageCount: '',
    categories: ''
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: users, isLoading: usersLoading, error: usersError } = useQuery({
    queryKey: ['/api/users'],
    enabled: true,
    retry: false,
    staleTime: 0,
    refetchOnMount: true,
    queryFn: async () => {
      console.log('Fetching users...');
      const response = await fetch('/api/users', {
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      console.log('Users response status:', response.status);
      if (!response.ok) {
        const errorText = await response.text();
        console.log('Users error response:', errorText);
        throw new Error(`${response.status}: ${errorText}`);
      }
      const data = await response.json();
      console.log('Users data:', data);
      return data;
    },
  });

  const { data: existingAttendance } = useQuery({
    queryKey: ['/api/attendance', meeting?.meeting?.id],
    enabled: !!isOpen && !!meeting?.meeting?.id,
  });

  useEffect(() => {
    if (book) {
      setFormData({
        title: book.title || '',
        author: book.author || '',
        isbn: book.isbn || '',
        description: book.description || '',
        coverImageUrl: book.coverImageUrl || ''
      });
    }
  }, [book]);

  useEffect(() => {
    if (meeting?.meeting) {
      setMeetingData({
        meetingDate: meeting.meeting.meetingDate ? new Date(meeting.meeting.meetingDate).toISOString().slice(0, 16) : '',
        location: meeting.meeting.location || '',
        status: meeting.meeting.status || '',
        summary: meeting.meeting.summary || ''
      });
    }
  }, [meeting]);

  useEffect(() => {
    if (existingAttendance && Array.isArray(existingAttendance)) {
      console.log('Existing attendance data:', existingAttendance);
      setAttendanceData(existingAttendance.map((att: any) => ({
        userId: att.userId,
        attended: att.attended,
        attendanceType: att.attendanceType || 'physical',
        rating: att.rating || 0,
        notes: att.notes || ''
      })));
      setSelectedUsers(existingAttendance.map((att: any) => att.userId));
    }
  }, [existingAttendance]);

  // Search for books
  const searchBooks = async () => {
    if (!searchQuery.trim()) {
      toast({
        title: "Error",
        description: "Please enter a search query",
        variant: "destructive",
      });
      return;
    }

    setIsSearching(true);
    try {
      const response = await apiRequest('POST', `/api/books/${book.id}/search-replace`, {
        searchQuery: searchQuery.trim(),
        authorQuery: formData.author
      });
      const searchResults = await response.json();
      console.log('Search results received:', searchResults);
      setSearchResults(searchResults);
    } catch (error) {
      console.error("Error searching books:", error);
      
      // Handle specific error cases
      const errorMessage = error instanceof Error ? error.message : String(error);
      if (errorMessage.includes("404")) {
        toast({
          title: "No Books Found",
          description: "Try searching with different terms or just the author name.",
          variant: "destructive",
        });
      } else if (errorMessage.includes("401")) {
        toast({
          title: "Unauthorized",
          description: "Please log in again to search books.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Search Error",
          description: "Failed to search books. Please try again with different terms.",
          variant: "destructive",
        });
      }
    } finally {
      setIsSearching(false);
    }
  };

  // Replace book with selected result
  const replaceBook = async (googleBooksData: any) => {
    try {
      const response = await apiRequest('POST', `/api/books/${book.id}/replace`, {
        googleBooksData
      });
      const updatedBook = await response.json();
      
      // Update local form data
      setFormData({
        title: updatedBook.title || '',
        author: updatedBook.author || '',
        isbn: updatedBook.isbn || '',
        description: updatedBook.description || '',
        coverImageUrl: updatedBook.coverImageUrl || ''
      });

      toast({
        title: "Success",
        description: "Book information updated successfully!",
      });

      // Refresh the data
      queryClient.invalidateQueries({ queryKey: ['/api/meetings/completed'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/advanced'] });
      
      // Clear search results
      setSearchResults([]);
      setSearchQuery('');
    } catch (error) {
      console.error("Error replacing book:", error);
      toast({
        title: "Error",
        description: "Failed to replace book. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Replace book with manual data
  const replaceBookManually = async () => {
    try {
      const manualData = {
        title: manualBookData.title,
        author: manualBookData.author,
        isbn: manualBookData.isbn,
        imageUrl: manualBookData.imageUrl,
        description: manualBookData.description,
        pageCount: manualBookData.pageCount ? parseInt(manualBookData.pageCount) : null,
        categories: manualBookData.categories ? manualBookData.categories.split(',').map(c => c.trim()) : null,
      };

      const response = await apiRequest('POST', `/api/books/${book.id}/replace`, {
        googleBooksData: manualData
      });
      const updatedBook = await response.json();
      
      // Update local form data
      setFormData({
        title: updatedBook.title || '',
        author: updatedBook.author || '',
        isbn: updatedBook.isbn || '',
        description: updatedBook.description || '',
        coverImageUrl: updatedBook.coverImageUrl || ''
      });

      toast({
        title: "Success",
        description: "Book information updated successfully!",
      });

      // Refresh the data
      queryClient.invalidateQueries({ queryKey: ['/api/meetings/completed'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/advanced'] });
      
      // Clear manual entry
      setManualBookData({
        title: '',
        author: '',
        isbn: '',
        imageUrl: '',
        description: '',
        pageCount: '',
        categories: ''
      });
      setShowManualEntry(false);
    } catch (error) {
      console.error("Error replacing book manually:", error);
      toast({
        title: "Error",
        description: "Failed to replace book. Please try again.",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    if (isOpen) {
      console.log('Modal opened, triggering users fetch');
      queryClient.refetchQueries({ queryKey: ['/api/users'] });
    }
  }, [isOpen, queryClient]);

  const updateBookMutation = useMutation({
    mutationFn: async (bookData: any) => {
      await apiRequest('PUT', `/api/books/${book.id}`, bookData);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Book updated successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/books'] });
      queryClient.invalidateQueries({ queryKey: ['/api/meetings/completed'] });
      onClose();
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
        description: "Failed to update book. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateMeetingMutation = useMutation({
    mutationFn: async (data: any) => {
      if (meeting?.meeting?.id) {
        await apiRequest('PUT', `/api/meetings/${meeting.meeting.id}`, data);
      }
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Meeting updated successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/meetings/completed'] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update meeting. Please try again.",
        variant: "destructive",
      });
    },
  });

  const saveAttendanceMutation = useMutation({
    mutationFn: async (attendanceList: any[]) => {
      if (meeting?.meeting?.id) {
        // Include both attended and non-attended users so we can update/remove attendance
        const processedAttendance = attendanceList.map(att => ({
          userId: att.userId,
          attended: att.attended,
          attendanceType: att.attendanceType || 'physical',
          rating: att.attended ? att.rating : null,
          notes: att.attended ? att.notes : null
        }));
        
        console.log('Saving attendance data:', {
          meetingId: meeting.meeting.id,
          attendanceList: processedAttendance
        });
        
        await apiRequest('POST', `/api/attendance/bulk`, {
          meetingId: meeting.meeting.id,
          attendanceList: processedAttendance
        });
      }
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Attendance updated successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/meetings/completed'] });
      queryClient.invalidateQueries({ queryKey: ['/api/attendance', meeting?.meeting?.id] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update attendance. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteBookMutation = useMutation({
    mutationFn: async () => {
      console.log('Attempting to delete book with ID:', book.id);
      await apiRequest('DELETE', `/api/books/${book.id}`);
    },
    onSuccess: () => {
      console.log('Book deleted successfully!');
      toast({
        title: "Success",
        description: "Book and meeting deleted successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/books'] });
      queryClient.invalidateQueries({ queryKey: ['/api/meetings/completed'] });
      queryClient.invalidateQueries({ queryKey: ['/api/meetings/upcoming'] });
      onClose();
    },
    onError: (error) => {
      console.error('Delete book error:', error);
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
        description: `Failed to delete book: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateBookMutation.mutate(formData);
  };

  const handleDelete = () => {
    console.log('Delete button clicked for book:', book.title, 'ID:', book.id);
    if (confirm(`Are you sure you want to delete "${book.title}"? This action cannot be undone and will also delete the associated meeting and attendance data.`)) {
      console.log('User confirmed deletion, proceeding...');
      deleteBookMutation.mutate();
    } else {
      console.log('User cancelled deletion');
    }
  };

  const handleSaveAttendance = () => {
    saveAttendanceMutation.mutate(attendanceData);
  };

  const handleSaveMeeting = () => {
    const meetingPayload = {
      ...meetingData,
      meetingDate: meetingData.meetingDate ? new Date(meetingData.meetingDate).toISOString() : null
    };
    updateMeetingMutation.mutate(meetingPayload);
  };

  // Unified save function that saves both meeting details and attendance
  const handleSaveAll = async () => {
    try {
      // Save meeting details first
      if (meeting?.meeting?.id) {
        const meetingPayload = {
          ...meetingData,
          meetingDate: meetingData.meetingDate ? new Date(meetingData.meetingDate).toISOString() : null
        };
        await updateMeetingMutation.mutateAsync(meetingPayload);
      }
      
      // Then save attendance data
      if (attendanceData.length > 0) {
        await saveAttendanceMutation.mutateAsync(attendanceData);
      }
      
      toast({
        title: "Success",
        description: "Meeting details and attendance saved successfully!",
      });
    } catch (error) {
      console.error('Save all failed:', error);
      toast({
        title: "Error",
        description: "Failed to save some data. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleMeetingChange = (field: string, value: string) => {
    setMeetingData(prev => ({ ...prev, [field]: value }));
  };

  const handleAttendanceChange = (userId: string, field: string, value: any) => {
    setAttendanceData(attendanceData.map(att => 
      att.userId === userId ? { ...att, [field]: value } : att
    ));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Book, Meeting & Attendees</DialogTitle>
        </DialogHeader>
        
        <Tabs defaultValue="book" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="book">Book Details</TabsTrigger>
            <TabsTrigger value="search">Book Search</TabsTrigger>
            <TabsTrigger value="meeting">Meeting Details</TabsTrigger>
            <TabsTrigger value="attendees">Attendees</TabsTrigger>
          </TabsList>
          
          <TabsContent value="book" className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => handleChange('title', e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="author">Author</Label>
                <Input
                  id="author"
                  value={formData.author}
                  onChange={(e) => handleChange('author', e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="isbn">ISBN</Label>
                <Input
                  id="isbn"
                  value={formData.isbn}
                  onChange={(e) => handleChange('isbn', e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                  rows={3}
                  placeholder="Optional"
                />
              </div>
              <div>
                <Label htmlFor="coverImageUrl">Cover Image URL</Label>
                <Input
                  id="coverImageUrl"
                  value={formData.coverImageUrl}
                  onChange={(e) => handleChange('coverImageUrl', e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div className="flex justify-between">
                <Button 
                  type="button" 
                  variant="destructive" 
                  onClick={handleDelete}
                  disabled={deleteBookMutation.isPending}
                  className="flex items-center space-x-2"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{deleteBookMutation.isPending ? 'Deleting...' : 'Delete Event'}</span>
                </Button>
                <div className="flex space-x-2">
                  <Button type="button" variant="outline" onClick={onClose}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={updateBookMutation.isPending}>
                    {updateBookMutation.isPending ? 'Updating...' : 'Update Book'}
                  </Button>
                </div>
              </div>
            </form>
          </TabsContent>
          
          <TabsContent value="search" className="space-y-4">
            <div className="space-y-4">
              <div className="p-4 border rounded-lg bg-amber-50 border-amber-200">
                <div className="flex items-center gap-2 mb-2">
                  <Search className="w-4 h-4 text-amber-600" />
                  <h3 className="font-semibold text-amber-800">Search & Replace Book</h3>
                </div>
                <p className="text-sm text-amber-700">
                  Search for a book to replace the current book information with accurate data from Google Books.
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="search-query">Search Query</Label>
                <div className="flex gap-2">
                  <Input
                    id="search-query"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Enter book title or author..."
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        searchBooks();
                      }
                    }}
                  />
                  <Button 
                    onClick={searchBooks} 
                    disabled={isSearching || !searchQuery.trim()}
                    className="flex items-center gap-2"
                  >
                    <Search className="w-4 h-4" />
                    {isSearching ? 'Searching...' : 'Search'}
                  </Button>
                </div>
                <p className="text-sm text-gray-600">
                  Current book: "{formData.title}" by {formData.author}
                </p>
              </div>

              <div className="border-t pt-4">
                <div className="flex justify-between items-center">
                  <Label>Search Options</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowManualEntry(!showManualEntry)}
                  >
                    {showManualEntry ? 'Search Books' : 'Enter Manually'}
                  </Button>
                </div>
              </div>

              {showManualEntry && (
                <div className="space-y-4 border rounded-lg p-4 bg-blue-50 border-blue-200">
                  <div className="flex items-center gap-2 mb-4">
                    <Book className="w-4 h-4 text-blue-600" />
                    <h3 className="font-semibold text-blue-800">Manual Book Entry</h3>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="manual-title">Title *</Label>
                      <Input
                        id="manual-title"
                        value={manualBookData.title}
                        onChange={(e) => setManualBookData({...manualBookData, title: e.target.value})}
                        placeholder="Book title"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="manual-author">Author *</Label>
                      <Input
                        id="manual-author"
                        value={manualBookData.author}
                        onChange={(e) => setManualBookData({...manualBookData, author: e.target.value})}
                        placeholder="Author name"
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="manual-isbn">ISBN</Label>
                      <Input
                        id="manual-isbn"
                        value={manualBookData.isbn}
                        onChange={(e) => setManualBookData({...manualBookData, isbn: e.target.value})}
                        placeholder="ISBN number"
                      />
                    </div>
                    <div>
                      <Label htmlFor="manual-pages">Page Count</Label>
                      <Input
                        id="manual-pages"
                        type="number"
                        value={manualBookData.pageCount}
                        onChange={(e) => setManualBookData({...manualBookData, pageCount: e.target.value})}
                        placeholder="Number of pages"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="manual-image">Cover Image URL</Label>
                    <Input
                      id="manual-image"
                      value={manualBookData.imageUrl}
                      onChange={(e) => setManualBookData({...manualBookData, imageUrl: e.target.value})}
                      placeholder="https://example.com/cover.jpg"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="manual-categories">Categories</Label>
                    <Input
                      id="manual-categories"
                      value={manualBookData.categories}
                      onChange={(e) => setManualBookData({...manualBookData, categories: e.target.value})}
                      placeholder="Fiction, Mystery, Thriller (comma-separated)"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="manual-description">Description</Label>
                    <Textarea
                      id="manual-description"
                      value={manualBookData.description}
                      onChange={(e) => setManualBookData({...manualBookData, description: e.target.value})}
                      placeholder="Book description"
                      rows={3}
                    />
                  </div>
                  
                  <div className="flex justify-end">
                    <Button
                      onClick={replaceBookManually}
                      disabled={!manualBookData.title || !manualBookData.author}
                      className="flex items-center gap-2"
                    >
                      <Book className="w-4 h-4" />
                      Update Book Information
                    </Button>
                  </div>
                </div>
              )}
              
              {!showManualEntry && searchResults.length > 0 && (
                <div className="space-y-2">
                  <Label>Search Results ({searchResults.length} found)</Label>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {searchResults.map((result, index) => {
                      console.log('Rendering search result:', result);
                      return (
                        <div key={index} className="p-3 border rounded-lg hover:bg-gray-50">
                        <div className="flex gap-3">
                          {result.imageUrl && (
                            <img 
                              src={result.imageUrl} 
                              alt={result.title}
                              className="w-12 h-16 object-cover rounded"
                            />
                          )}
                          <div className="flex-1">
                            <h4 className="font-medium">{result.title}</h4>
                            <p className="text-sm text-gray-600">{result.author}</p>
                            {result.pageCount && (
                              <p className="text-xs text-gray-500">{result.pageCount} pages</p>
                            )}
                            {result.categories && result.categories.length > 0 && (
                              <p className="text-xs text-gray-500">
                                {result.categories.join(', ')}
                              </p>
                            )}
                            <div className="mt-2">
                              <Button 
                                size="sm" 
                                onClick={() => replaceBook(result)}
                                className="flex items-center gap-1"
                              >
                                <Book className="w-3 h-3" />
                                Replace Current Book
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                </div>
              )}
              
              {!showManualEntry && searchResults.length === 0 && searchQuery && !isSearching && (
                <div className="text-center py-8 text-gray-500">
                  <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="mb-4">No books found. Try a different search query.</p>
                  <div className="text-sm space-y-2">
                    <p className="font-medium">Search tips:</p>
                    <ul className="text-left max-w-md mx-auto space-y-1">
                      <li>• Try searching with just the author name</li>
                      <li>• Use English version of the title if available</li>
                      <li>• Search for similar books by the same author</li>
                      <li>• Try removing special characters or accents</li>
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="meeting" className="space-y-4">
            {meeting?.meeting ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="meetingDate">Meeting Date & Time</Label>
                    <Input
                      id="meetingDate"
                      type="datetime-local"
                      value={meetingData.meetingDate}
                      onChange={(e) => handleMeetingChange('meetingDate', e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      value={meetingData.location}
                      onChange={(e) => handleMeetingChange('location', e.target.value)}
                      placeholder="Meeting location"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="status">Status</Label>
                    <Select value={meetingData.status} onValueChange={(value) => handleMeetingChange('status', value)}>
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
                
                <div>
                  <Label htmlFor="summary">Meeting Summary</Label>
                  <Textarea
                    id="summary"
                    value={meetingData.summary}
                    onChange={(e) => handleMeetingChange('summary', e.target.value)}
                    rows={4}
                    placeholder="Meeting notes and summary..."
                  />
                </div>
                
                <div className="border-t pt-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold">Manage Attendees</h3>
                    <div className="text-sm text-gray-600">
                      {attendanceData.filter(att => att.attended).length} attended • {users?.length || 0} total users
                    </div>
                  </div>
                  
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {console.log('EDIT MODAL DEBUG - Users:', users, 'UsersLoading:', usersLoading, 'UsersError:', usersError, 'Users Length:', users?.length, 'Attendance:', attendanceData.length)}
                    {usersLoading ? (
                      <div className="text-center py-8 text-gray-500">Loading users...</div>
                    ) : usersError ? (
                      <div className="text-center py-8 text-red-500">
                        Error loading users: {usersError.message}
                        {isUnauthorizedError(usersError) && (
                          <Button 
                            onClick={() => window.location.href = '/api/login'}
                            className="mt-2 block mx-auto"
                            size="sm"
                          >
                            Login Again
                          </Button>
                        )}
                      </div>
                    ) : !users || users.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">No users found</div>
                    ) : (
                      users.map((user: any) => {
                        const userAttendance = attendanceData.find(att => att.userId === user.id);
                        const isAttended = userAttendance?.attended || false;
                        
                        return (
                          <div key={user.id} className="border rounded-lg p-4 bg-white">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center space-x-3">
                                <Avatar className="w-10 h-10">
                                  <AvatarImage src={user.profileImageUrl || ''} />
                                  <AvatarFallback>
                                    {user.firstName?.[0]}{user.lastName?.[0]}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <p className="font-medium">{user.firstName} {user.lastName}</p>
                                  <p className="text-sm text-gray-500">{user.email}</p>
                                </div>
                              </div>
                              
                              <div className="flex items-center space-x-2">
                                <Checkbox
                                  id={`meeting-attended-${user.id}`}
                                  checked={isAttended}
                                  onCheckedChange={(checked) => {
                                    if (checked) {
                                      if (!userAttendance) {
                                        setAttendanceData([...attendanceData, {
                                          userId: user.id,
                                          attended: true,
                                          attendanceType: 'physical',
                                          rating: 0,
                                          notes: ''
                                        }]);
                                      } else {
                                        handleAttendanceChange(user.id, 'attended', true);
                                      }
                                    } else {
                                      handleAttendanceChange(user.id, 'attended', false);
                                    }
                                  }}
                                />
                                <Label htmlFor={`meeting-attended-${user.id}`} className="text-sm font-medium">
                                  Mark as Attended
                                </Label>
                              </div>
                            </div>
                            
                            {isAttended && (
                              <div className="grid grid-cols-2 gap-4 mt-3 pt-3 border-t">
                                <div>
                                  <Label className="text-sm font-medium">Attendance Type</Label>
                                  <Select
                                    value={userAttendance?.attendanceType || 'physical'}
                                    onValueChange={(value) => handleAttendanceChange(user.id, 'attendanceType', value)}
                                  >
                                    <SelectTrigger className="mt-1">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="physical">Physical</SelectItem>
                                      <SelectItem value="remote">Remote</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                
                                <div>
                                  <Label className="text-sm font-medium">Rating (1-5)</Label>
                                  <Input
                                    type="number"
                                    min="1"
                                    max="5"
                                    step="0.1"
                                    value={userAttendance?.rating || ''}
                                    onChange={(e) => handleAttendanceChange(user.id, 'rating', parseFloat(e.target.value) || 0)}
                                    className="mt-1"
                                    placeholder="0.0"
                                  />
                                </div>
                                
                                <div className="col-span-2">
                                  <Label className="text-sm font-medium">Notes</Label>
                                  <Textarea
                                    value={userAttendance?.notes || ''}
                                    onChange={(e) => handleAttendanceChange(user.id, 'notes', e.target.value)}
                                    rows={2}
                                    className="mt-1"
                                    placeholder="Additional notes..."
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
                
                <div className="flex justify-end space-x-2 pt-4 border-t">
                  <Button type="button" variant="outline" onClick={onClose}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleSaveAll} 
                    disabled={saveAttendanceMutation.isPending || updateMeetingMutation.isPending}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {(saveAttendanceMutation.isPending || updateMeetingMutation.isPending) ? 'Saving...' : 'Save All Changes'}
                  </Button>
                  <Button onClick={handleSaveAttendance} disabled={saveAttendanceMutation.isPending} variant="secondary">
                    {saveAttendanceMutation.isPending ? 'Saving...' : 'Save Attendance Only'}
                  </Button>
                  <Button onClick={handleSaveMeeting} disabled={updateMeetingMutation.isPending} variant="secondary">
                    {updateMeetingMutation.isPending ? 'Saving...' : 'Save Meeting Only'}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No meeting associated with this book.</p>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="attendees" className="space-y-4">
            {meeting ? (
              <>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Meeting Attendees</h3>
                </div>
                
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {users?.map((user: any) => {
                    const userAttendance = attendanceData.find(att => att.userId === user.id);
                    const isAttended = userAttendance?.attended || false;
                    
                    return (
                      <div key={user.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <Avatar>
                              <AvatarImage src={user.profileImageUrl || ''} />
                              <AvatarFallback>
                                {user.firstName?.[0]}{user.lastName?.[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{user.firstName} {user.lastName}</p>
                              <p className="text-sm text-gray-500">{user.email}</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <Checkbox
                              id={`attendees-attended-${user.id}`}
                              checked={isAttended}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  if (!userAttendance) {
                                    setAttendanceData([...attendanceData, {
                                      userId: user.id,
                                      attended: true,
                                      attendanceType: 'physical',
                                      rating: 0,
                                      notes: ''
                                    }]);
                                  } else {
                                    handleAttendanceChange(user.id, 'attended', true);
                                  }
                                } else {
                                  handleAttendanceChange(user.id, 'attended', false);
                                }
                              }}
                            />
                            <Label htmlFor={`attendees-attended-${user.id}`} className="text-sm">
                              Attended
                            </Label>
                          </div>
                        </div>
                        
                        {isAttended && (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <Label className="text-sm font-medium">Attendance Type</Label>
                              <Select
                                value={userAttendance?.attendanceType || 'physical'}
                                onValueChange={(value) => handleAttendanceChange(user.id, 'attendanceType', value)}
                              >
                                <SelectTrigger className="w-32">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="physical">Physical</SelectItem>
                                  <SelectItem value="remote">Remote</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            
                            <div className="flex items-center justify-between">
                              <Label className="text-sm font-medium">Rating (1-5)</Label>
                              <Input
                                type="number"
                                min="1"
                                max="5"
                                step="0.1"
                                value={userAttendance?.rating || ''}
                                onChange={(e) => handleAttendanceChange(user.id, 'rating', parseFloat(e.target.value) || 0)}
                                className="w-20"
                                placeholder="0.0"
                              />
                            </div>
                            
                            <div>
                              <Label className="text-sm font-medium mb-2 block">Notes</Label>
                              <Textarea
                                value={userAttendance?.notes || ''}
                                onChange={(e) => handleAttendanceChange(user.id, 'notes', e.target.value)}
                                placeholder="Add notes or memo..."
                                className="text-sm"
                                rows={2}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                
                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={onClose}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleSaveAll} 
                    disabled={saveAttendanceMutation.isPending || updateMeetingMutation.isPending}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {(saveAttendanceMutation.isPending || updateMeetingMutation.isPending) ? 'Saving...' : 'Save All Changes'}
                  </Button>
                  <Button onClick={handleSaveAttendance} disabled={saveAttendanceMutation.isPending} variant="secondary">
                    {saveAttendanceMutation.isPending ? 'Saving...' : 'Save Attendance Only'}
                  </Button>
                </div>
              </>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500">This book doesn't have an associated meeting yet.</p>
                <p className="text-sm text-gray-400 mt-2">You can only manage attendees for books that have scheduled meetings.</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}