import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { BookOpen, ChevronUp, ChevronDown, Plus, Calendar, Trash2, Filter, MapPin } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/hooks/useAuth';
import AddBookSuggestionModal from './AddBookSuggestionModal';
import SelectBookForMeetingModal from './SelectBookForMeetingModal';

interface BookSuggestion {
  id: number;
  title: string;
  author: string;
  isbn?: string;
  coverImageUrl?: string;
  description?: string;
  pages?: number;
  categories?: string[];
  suggestedBy: string;
  suggestedByName: string;
  upVotes: number;
  downVotes: number;
  totalVotes: number;
  createdAt: string;
}

export default function NextBookSection() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedSuggestion, setSelectedSuggestion] = useState<BookSuggestion | null>(null);
  const [isSelectModalOpen, setIsSelectModalOpen] = useState(false);
  
  // Filtering state
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [lengthFilter, setLengthFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('votes');

  const [localSuggestions, setLocalSuggestions] = useState<any[]>([]);
  
  const { data: suggestions = [], isLoading, refetch: refetchSuggestions } = useQuery({
    queryKey: ['/api/book-suggestions'],
    onSuccess: (data) => {
      setLocalSuggestions(data);
    }
  });

  const { data: upcomingData, isLoading: isUpcomingLoading } = useQuery({
    queryKey: ['/api/meetings/upcoming'],
  });

  const voteMutation = useMutation({
    mutationFn: async ({ suggestionId, vote }: { suggestionId: number; vote: 'up' | 'down' }) => {
      return apiRequest('POST', `/api/book-suggestions/${suggestionId}/vote`, { vote });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/book-suggestions'] });
    },
  });

  const removeVoteMutation = useMutation({
    mutationFn: async (suggestionId: number) => {
      return apiRequest('DELETE', `/api/book-suggestions/${suggestionId}/vote`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/book-suggestions'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (suggestionId: number) => {
      return apiRequest('DELETE', `/api/book-suggestions/${suggestionId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/book-suggestions'] });
    },
  });

  // Use local suggestions that update immediately
  const allSuggestions = localSuggestions.length > 0 ? localSuggestions : suggestions;
  
  // Get unique categories for filtering
  const allCategories = Array.from(
    new Set(
      allSuggestions
        .flatMap((s: any) => s.categories || [])
        .filter(Boolean)
    )
  ).sort();
  
  // Filter and sort suggestions
  const filteredSuggestions = allSuggestions
    .filter((suggestion: any) => {
      // Basic data validation
      if (!suggestion || !suggestion.id || !suggestion.title) {
        console.log('Invalid suggestion data:', suggestion);
        return false;
      }

      // Category filter
      if (categoryFilter !== 'all') {
        if (!suggestion.categories?.includes(categoryFilter)) {
          return false;
        }
      }
      
      // Length filter - only apply if both filter is set AND book has page count
      if (lengthFilter !== 'all' && suggestion.pages) {
        const pages = parseInt(suggestion.pages) || 0;
        switch (lengthFilter) {
          case 'short':
            if (pages > 250) return false;
            break;
          case 'medium':
            if (pages <= 250 || pages > 400) return false;
            break;
          case 'long':
            if (pages <= 400) return false;
            break;
        }
      }
      
      return true;
    })
    .sort((a: any, b: any) => {
      switch (sortBy) {
        case 'votes':
          const aNet = (parseInt(a.upVotes) || 0) - (parseInt(a.downVotes) || 0);
          const bNet = (parseInt(b.upVotes) || 0) - (parseInt(b.downVotes) || 0);
          return bNet - aNet;
        case 'recent':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'pages':
          return (parseInt(a.pages) || 0) - (parseInt(b.pages) || 0);
        case 'title':
          return a.title.localeCompare(b.title);
        default:
          return 0;
      }
    });



  const handleVote = (suggestionId: number, vote: 'up' | 'down') => {
    voteMutation.mutate({ suggestionId, vote });
  };

  const handleRemoveVote = (suggestionId: number) => {
    removeVoteMutation.mutate(suggestionId);
  };

  const handleDelete = (suggestionId: number) => {
    if (confirm('Are you sure you want to delete this suggestion?')) {
      deleteMutation.mutate(suggestionId);
    }
  };

  const handleSelectForMeeting = (suggestion: BookSuggestion) => {
    setSelectedSuggestion(suggestion);
    setIsSelectModalOpen(true);
  };

  const getVoteScore = (suggestion: any) => {
    return (parseInt(suggestion.upVotes) || 0) - (parseInt(suggestion.downVotes) || 0);
  };

  const getPagesBadge = (pages?: number) => {
    if (!pages) return null;
    
    let variant: "default" | "secondary" | "destructive" | "outline" = "secondary";
    let label = `${pages}p`;
    
    if (pages <= 250) {
      variant = "default";
      label = `Short (${pages}p)`;
    } else if (pages <= 400) {
      variant = "secondary";
      label = `Medium (${pages}p)`;
    } else {
      variant = "outline";
      label = `Long (${pages}p)`;
    }
    
    return <Badge variant={variant} className="text-xs">{label}</Badge>;
  };

  if (isLoading || isUpcomingLoading) {
    return (
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Next Book</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-20 bg-gray-200 rounded"></div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Show upcoming book if one is scheduled
  if (upcomingData?.meeting && upcomingData?.book) {
    const { meeting, book } = upcomingData;
    return (
      <Card className="mb-6 border-l-4 border-l-green-500">
        <CardHeader>
          <CardTitle className="flex items-center">
            <BookOpen className="h-5 w-5 mr-2 text-green-600" />
            Next Book: {book.title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-start space-x-4">
            <div className="flex-shrink-0">
              {book.coverImageUrl ? (
                <img 
                  src={book.coverImageUrl} 
                  alt={book.title}
                  className="w-20 h-28 object-cover rounded shadow-sm"
                />
              ) : (
                <div className="w-20 h-28 bg-gray-200 rounded flex items-center justify-center">
                  <BookOpen className="h-10 w-10 text-gray-400" />
                </div>
              )}
            </div>
            
            <div className="flex-1">
              <h3 className="font-semibold text-xl text-gray-900 mb-1">
                {book.title}
              </h3>
              <p className="text-gray-600 mb-3">by {book.author}</p>
              
              <div className="flex items-center text-sm text-gray-500 space-x-4 mb-3">
                <div className="flex items-center">
                  <Calendar className="h-4 w-4 mr-1" />
                  {new Date(meeting.meetingDate).toLocaleDateString('en-GB', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })} at {new Date(meeting.meetingDate).toLocaleTimeString('en-GB', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false
                  })}
                </div>
                <div className="flex items-center">
                  <MapPin className="h-4 w-4 mr-1" />
                  {meeting.location}
                </div>
              </div>
              
              {book.pages && (
                <Badge variant="secondary" className="mr-2">
                  {book.pages} pages
                </Badge>
              )}
              
              {book.categories?.slice(0, 3).map(category => (
                <Badge key={category} variant="outline" className="mr-2 text-xs">
                  {category}
                </Badge>
              ))}
            </div>
          </div>
          
          {book.description && (
            <p className="text-sm text-gray-700 mt-4 line-clamp-3">
              {book.description}
            </p>
          )}
          
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-2">
                  Want to suggest a book for future meetings?
                </p>
                <Button 
                  onClick={() => {
                    console.log('Opening add modal from upcoming book section');
                    setIsAddModalOpen(true);
                  }} 
                  variant="outline" 
                  size="sm"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Suggest a Book
                </Button>
              </div>
              {user?.role === 'admin' && (
                <div className="flex space-x-2">
                  <Button 
                    onClick={() => {
                      // Open edit modal for this book/meeting
                      window.location.href = `/`; // Navigate to main page where edit functionality exists
                    }}
                    variant="default" 
                    size="sm"
                  >
                    Edit Meeting Details
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardContent>
        
        {/* Modals for upcoming book view */}
        <AddBookSuggestionModal 
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onSuggestionAdded={(newSuggestion: any) => {
            // Add new suggestion immediately to local state
            setLocalSuggestions(prev => [newSuggestion, ...prev]);
          }}
        />
      </Card>
    );
  }

  // Always show suggestions section
  return (
    <Card className="mb-6">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center">
            <BookOpen className="h-5 w-5 mr-2 text-blue-600" />
            Suggest Next Book
          </CardTitle>
          <Button onClick={() => setIsAddModalOpen(true)} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Suggest Book
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Filters */}
        <div className="flex flex-wrap gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-2">
            <Filter className="h-4 w-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-700">Filters:</span>
          </div>
          
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {allCategories.map(category => (
                <SelectItem key={category} value={category}>{category}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={lengthFilter} onValueChange={setLengthFilter}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="All Lengths" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Lengths</SelectItem>
              <SelectItem value="short">Short (≤250p)</SelectItem>
              <SelectItem value="medium">Medium (251-400p)</SelectItem>
              <SelectItem value="long">Long (400p+)</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="votes">Most Votes</SelectItem>
              <SelectItem value="recent">Most Recent</SelectItem>
              <SelectItem value="pages">Page Count</SelectItem>
              <SelectItem value="title">Title A-Z</SelectItem>
            </SelectContent>
          </Select>
          
          {(categoryFilter !== 'all' || lengthFilter !== 'all') && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => {
                setCategoryFilter('all');
                setLengthFilter('all');
              }}
            >
              Clear Filters
            </Button>
          )}
        </div>

        {/* Results Summary */}
        <div className="mb-4">
          <p className="text-sm text-gray-600">
            Showing {filteredSuggestions.length} of {suggestions.length} suggestions
          </p>
        </div>



        {/* Debug Info - temporary */}
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded">
          <div className="flex items-center justify-between">
            <p className="text-sm text-blue-800">
              Debug: Found {allSuggestions.length} total suggestions, {filteredSuggestions.length} after filtering
            </p>
            <Button 
              size="sm" 
              variant="outline"
              onClick={() => {
                console.log('Manual refresh triggered');
                refetchSuggestions();
              }}
            >
              Refresh Data
            </Button>
          </div>
          {allSuggestions.length > 0 && (
            <details className="mt-2">
              <summary className="text-xs text-blue-600 cursor-pointer">Show raw data</summary>
              <pre className="text-xs mt-2 bg-white p-2 rounded overflow-auto max-h-32">
                {JSON.stringify(allSuggestions.slice(0,2), null, 2)}
              </pre>
            </details>
          )}
        </div>

        {/* Suggestions List */}
        {filteredSuggestions.length === 0 ? (
          <div className="text-center py-8">
            <BookOpen className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600 mb-2">
              {allSuggestions.length === 0 ? 'No book suggestions yet.' : 'No suggestions match your filters.'}
            </p>
            <p className="text-sm text-gray-500 mb-4">
              {allSuggestions.length === 0 
                ? 'Be the first to suggest a book for the club to read!'
                : 'Try adjusting your filters to see more suggestions.'
              }
            </p>
            {allSuggestions.length === 0 && (
              <Button onClick={() => setIsAddModalOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Suggest First Book
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredSuggestions.map((suggestion: any) => (
              <Card key={suggestion.id} className="border-l-4 border-l-blue-500">
                <CardContent className="pt-4">
                  <div className="flex items-start space-x-4">
                    {/* Book Cover */}
                    <div className="flex-shrink-0">
                      {suggestion.coverImageUrl ? (
                        <img 
                          src={suggestion.coverImageUrl} 
                          alt={suggestion.title}
                          className="w-16 h-20 object-cover rounded shadow-sm"
                        />
                      ) : (
                        <div className="w-16 h-20 bg-gray-200 rounded flex items-center justify-center">
                          <BookOpen className="h-8 w-8 text-gray-400" />
                        </div>
                      )}
                    </div>
                    
                    {/* Book Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg text-gray-900 truncate">
                            {suggestion.title}
                          </h3>
                          <p className="text-gray-600 text-sm mb-2">by {suggestion.author}</p>
                          
                          {/* Badges */}
                          <div className="flex flex-wrap gap-2 mb-3">
                            {getPagesBadge(suggestion.pages)}
                            {suggestion.categories?.slice(0, 2).map(category => (
                              <Badge key={category} variant="outline" className="text-xs">
                                {category}
                              </Badge>
                            ))}
                            {suggestion.categories && suggestion.categories.length > 2 && (
                              <Badge variant="outline" className="text-xs">
                                +{suggestion.categories.length - 2} more
                              </Badge>
                            )}
                          </div>
                          
                          <p className="text-xs text-gray-500">
                            Suggested by {suggestion.suggestedByName} • {new Date(suggestion.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        
                        {/* Voting */}
                        <div className="flex items-center space-x-2 ml-4">
                          <div className="flex flex-col items-center">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleVote(suggestion.id, 'up')}
                              className="p-1 h-8 w-8"
                            >
                              <ChevronUp className="h-4 w-4" />
                            </Button>
                            <span className={`text-lg font-bold ${
                              getVoteScore(suggestion) > 0 ? 'text-green-600' : 
                              getVoteScore(suggestion) < 0 ? 'text-red-600' : 'text-gray-600'
                            }`}>
                              {getVoteScore(suggestion)}
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleVote(suggestion.id, 'down')}
                              className="p-1 h-8 w-8"
                            >
                              <ChevronDown className="h-4 w-4" />
                            </Button>
                          </div>
                          
                          {/* Action Buttons */}
                          <div className="flex flex-col space-y-1">
                            {user?.role === 'admin' && (
                              <Button
                                size="sm"
                                onClick={() => handleSelectForMeeting(suggestion)}
                                className="text-xs px-2 py-1 h-7"
                              >
                                <Calendar className="h-3 w-3 mr-1" />
                                Select
                              </Button>
                            )}
                            {(user?.role === 'admin' || suggestion.suggestedBy === user?.id) && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(suggestion.id)}
                                className="text-xs px-2 py-1 h-7 text-red-600 hover:text-red-700"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      {/* Description */}
                      {suggestion.description && (
                        <p className="text-sm text-gray-700 mt-3 line-clamp-2">
                          {suggestion.description}
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
      
      {/* Modals */}
      <AddBookSuggestionModal 
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />
      
      {selectedSuggestion && (
        <SelectBookForMeetingModal
          isOpen={isSelectModalOpen}
          onClose={() => {
            setIsSelectModalOpen(false);
            setSelectedSuggestion(null);
          }}
          suggestion={selectedSuggestion}
        />
      )}
    </Card>
  );
}