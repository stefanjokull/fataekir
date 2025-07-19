import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Search, Plus } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

const suggestionSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  author: z.string().min(1, 'Author is required'),
  isbn: z.string().optional(),
  description: z.string().optional(),
  pages: z.number().min(1).max(10000).optional(),
});

type SuggestionForm = z.infer<typeof suggestionSchema>;

interface GoogleBookResult {
  id: string;
  volumeInfo: {
    title: string;
    authors?: string[];
    description?: string;
    pageCount?: number;
    categories?: string[];
    imageLinks?: {
      thumbnail?: string;
    };
    industryIdentifiers?: Array<{
      type: string;
      identifier: string;
    }>;
  };
}

interface AddBookSuggestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuggestionAdded?: (suggestion: any) => void;
}

export default function AddBookSuggestionModal({ isOpen, onClose, onSuggestionAdded }: AddBookSuggestionModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GoogleBookResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedBook, setSelectedBook] = useState<GoogleBookResult | null>(null);
  const [showManualForm, setShowManualForm] = useState(false);

  const form = useForm<SuggestionForm>({
    resolver: zodResolver(suggestionSchema),
    defaultValues: {
      title: '',
      author: '',
      isbn: '',
      description: '',
      pages: undefined,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      console.log('Creating suggestion with data:', data);
      const response = await apiRequest('POST', '/api/book-suggestions', data);
      console.log('Suggestion created successfully:', response);
      return response;
    },
    onSuccess: (data) => {
      console.log('Mutation success, adding to UI immediately');
      
      // Add to local state immediately
      if (onSuggestionAdded) {
        onSuggestionAdded({
          ...data,
          suggestedByName: 'You', // Temporary until we get user data
          upVotes: 0,
          downVotes: 0,
          totalVotes: 0,
          createdAt: new Date().toISOString()
        });
      }
      
      // Also refresh the cache
      queryClient.invalidateQueries({ queryKey: ['/api/book-suggestions'] });
      
      toast({
        title: "Success",
        description: "Book suggestion added successfully!",
      });
      onClose();
      resetForm();
    },
    onError: (error) => {
      console.error('Error creating suggestion:', error);
      toast({
        title: "Error",
        description: "Failed to add book suggestion. Please try again.",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    form.reset();
    setSearchQuery('');
    setSearchResults([]);
    setSelectedBook(null);
    setShowManualForm(false);
  };

  const handleClose = () => {
    onClose();
    resetForm();
  };

  const searchBooks = async () => {
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    try {
      const response = await fetch(`/api/books/search?q=${encodeURIComponent(searchQuery)}&maxResults=8`);
      const data = await response.json();
      
      if (Array.isArray(data)) {
        // API returns array of processed books from our backend
        setSearchResults(data.map(book => ({
          id: book.googleBooksId,
          volumeInfo: {
            title: book.title,
            authors: book.author ? book.author.split(', ') : [],
            description: book.description,
            pageCount: book.pageCount,
            categories: book.categories || [],
            imageLinks: book.imageUrl ? { thumbnail: book.imageUrl } : undefined,
            industryIdentifiers: book.isbn ? [{ type: 'ISBN_13', identifier: book.isbn }] : []
          }
        })));
      } else {
        setSearchResults([]);
      }
    } catch (error) {
      console.error('Search error:', error);
      toast({
        title: "Search Error",
        description: "Failed to search books. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSearching(false);
    }
  };

  const selectGoogleBook = (book: GoogleBookResult) => {
    setSelectedBook(book);
    
    // Extract ISBN
    const isbn = book.volumeInfo.industryIdentifiers?.find(
      id => id.type === 'ISBN_13' || id.type === 'ISBN_10'
    )?.identifier;

    // Pre-fill form with Google Books data
    form.setValue('title', book.volumeInfo.title);
    form.setValue('author', book.volumeInfo.authors?.join(', ') || '');
    form.setValue('isbn', isbn || '');
    form.setValue('description', book.volumeInfo.description || '');
    form.setValue('pages', book.volumeInfo.pageCount);
  };

  const onSubmit = (data: SuggestionForm) => {
    const suggestionData = {
      ...data,
      googleBooksId: selectedBook?.id,
      coverImageUrl: selectedBook?.volumeInfo.imageLinks?.thumbnail?.replace('http:', 'https:'),
      categories: selectedBook?.volumeInfo.categories || [],
    };

    createMutation.mutate(suggestionData);
  };

  const getBookCover = (book: GoogleBookResult) => {
    const imageUrl = book.volumeInfo.imageLinks?.thumbnail?.replace('http:', 'https:');
    return imageUrl ? (
      <img 
        src={imageUrl} 
        alt={book.volumeInfo.title}
        className="w-12 h-16 object-cover rounded shadow-sm"
      />
    ) : (
      <div className="w-12 h-16 bg-gray-200 rounded flex items-center justify-center">
        <BookOpen className="h-6 w-6 text-gray-400" />
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Suggest a Book</DialogTitle>

        </DialogHeader>

        <div className="space-y-6">
          {!selectedBook && !showManualForm && (
            <>
              {/* Search Section */}
              <div className="space-y-4">
                <div className="flex space-x-2">
                  <Input
                    placeholder="Search for books..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && searchBooks()}
                  />
                  <Button onClick={searchBooks} disabled={isSearching}>
                    <Search className="h-4 w-4 mr-2" />
                    {isSearching ? 'Searching...' : 'Search'}
                  </Button>
                </div>

                {/* Search Results */}
                {searchResults.length > 0 && (
                  <div className="space-y-3 max-h-60 overflow-y-auto">
                    {searchResults.map((book) => (
                      <Card key={book.id} className="cursor-pointer hover:bg-gray-50" onClick={() => selectGoogleBook(book)}>
                        <CardContent className="p-3">
                          <div className="flex items-start space-x-3">
                            {getBookCover(book)}
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium text-sm truncate">{book.volumeInfo.title}</h4>
                              <p className="text-xs text-gray-600 truncate">
                                by {book.volumeInfo.authors?.join(', ') || 'Unknown Author'}
                              </p>
                              {book.volumeInfo.pageCount && (
                                <p className="text-xs text-gray-500">{book.volumeInfo.pageCount} pages</p>
                              )}
                              {book.volumeInfo.categories && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {book.volumeInfo.categories.slice(0, 2).map(category => (
                                    <Badge key={category} variant="outline" className="text-xs">
                                      {category}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}

                {/* Manual Entry Option */}
                <div className="text-center">
                  <Button 
                    variant="outline" 
                    onClick={() => setShowManualForm(true)}
                    className="text-sm"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Can't find your book? Add manually
                  </Button>
                </div>
              </div>
            </>
          )}

          {/* Selected Book or Manual Form */}
          {(selectedBook || showManualForm) && (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                {selectedBook && (
                  <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg">
                    {getBookCover(selectedBook)}
                    <div>
                      <p className="font-medium text-sm">Selected: {selectedBook.volumeInfo.title}</p>
                      <p className="text-xs text-gray-600">
                        by {selectedBook.volumeInfo.authors?.join(', ') || 'Unknown Author'}
                      </p>
                      <Button 
                        type="button"
                        variant="ghost" 
                        size="sm"
                        onClick={() => {
                          setSelectedBook(null);
                          form.reset();
                        }}
                        className="text-xs mt-1 p-0 h-auto"
                      >
                        Choose different book
                      </Button>
                    </div>
                  </div>
                )}

                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title *</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="author"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Author *</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="isbn"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>ISBN</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="pages"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pages</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field}
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea {...field} rows={3} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={handleClose}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? 'Adding...' : 'Add Suggestion'}
                  </Button>
                </div>
              </form>
            </Form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}