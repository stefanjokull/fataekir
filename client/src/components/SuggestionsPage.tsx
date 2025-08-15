import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { BookOpen, ChevronUp, ChevronDown, Plus, Search, ThumbsUp, Trash2, Users } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { OnlineIndicator } from '@/components/OnlineIndicator';
import AddBookSuggestionModal from './AddBookSuggestionModal';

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
  suggestedByProfileImage?: string;
  upVotes: number;
  downVotes: number;
  totalVotes: number;
  createdAt: string;
  hasUserVoted?: boolean;
  userVoteType?: 'up' | 'down';
  voters?: Array<{
    userId: string;
    userName: string;
    profileImage?: string;
    voteType: 'up' | 'down';
  }>;
}

export default function SuggestionsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [localSuggestions, setLocalSuggestions] = useState<BookSuggestion[]>([]);
  
  // Filtering state
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('votes');

  const { data: suggestions = [], isLoading } = useQuery<BookSuggestion[]>({
    queryKey: ['/api/book-suggestions'],
  });

  // Use local suggestions for immediate updates
  useEffect(() => {
    if (suggestions.length > 0) {
      setLocalSuggestions(suggestions);
    }
  }, [suggestions]);

  const voteMutation = useMutation({
    mutationFn: async ({ suggestionId, vote }: { suggestionId: number; vote: 'up' | 'down' }) => {
      return apiRequest('POST', `/api/book-suggestions/${suggestionId}/vote`, { vote });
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
      toast({
        title: "Success",
        description: "Book suggestion deleted successfully.",
      });
    },
  });

  // Get unique categories for filtering
  const allCategories = Array.from(
    new Set(
      localSuggestions
        .flatMap((s) => s.categories || [])
        .filter(Boolean)
    )
  ).sort();

  // Filter and sort suggestions
  const filteredSuggestions = localSuggestions
    .filter((suggestion) => {
      if (categoryFilter !== 'all') {
        return suggestion.categories?.includes(categoryFilter);
      }
      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'votes':
          return (b.upVotes - b.downVotes) - (a.upVotes - a.downVotes);
        case 'newest':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'title':
          return a.title.localeCompare(b.title);
        default:
          return 0;
      }
    });

  const handleVote = (suggestionId: number, vote: 'up' | 'down') => {
    voteMutation.mutate({ suggestionId, vote });
  };

  const handleDelete = (suggestionId: number) => {
    if (confirm('Are you sure you want to delete this suggestion?')) {
      deleteMutation.mutate(suggestionId);
    }
  };

  const handleSuggestionAdded = (newSuggestion: BookSuggestion) => {
    setLocalSuggestions(prev => [newSuggestion, ...prev]);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold">Book Suggestions</h2>
          <div className="animate-pulse bg-gray-200 h-10 w-32 rounded"></div>
        </div>
        <div className="grid gap-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="animate-pulse">
              <div className="bg-gray-200 h-32 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Book Suggestions</h2>
          <p className="text-gray-600">Suggest and vote on books for future meetings</p>
        </div>
        <Button onClick={() => setIsAddModalOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Suggest a Book
        </Button>
      </div>

      {/* Filters */}
      <div className="flex space-x-4">
        <div className="flex-1">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {allCategories.map(category => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex-1">
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger>
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="votes">Most Voted</SelectItem>
              <SelectItem value="newest">Newest First</SelectItem>
              <SelectItem value="oldest">Oldest First</SelectItem>
              <SelectItem value="title">Title A-Z</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Suggestions List */}
      {filteredSuggestions.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <BookOpen className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No book suggestions yet</h3>
            <p className="text-gray-600 mb-4">Be the first to suggest a book for the club to read!</p>
            <Button onClick={() => setIsAddModalOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Suggest a Book
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredSuggestions.map((suggestion) => (
            <Card key={suggestion.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex space-x-4">
                  {/* Book Cover */}
                  <div className="flex-shrink-0">
                    {suggestion.coverImageUrl ? (
                      <img
                        src={suggestion.coverImageUrl}
                        alt={suggestion.title}
                        className="w-16 h-24 object-cover rounded shadow"
                      />
                    ) : (
                      <div className="w-16 h-24 bg-gray-200 rounded flex items-center justify-center">
                        <BookOpen className="h-6 w-6 text-gray-400" />
                      </div>
                    )}
                  </div>

                  {/* Book Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">
                          {suggestion.title}
                        </h3>
                        <p className="text-gray-600 mb-2">{suggestion.author}</p>
                        
                        {suggestion.description && (
                          <p className="text-sm text-gray-500 mb-3 line-clamp-2">
                            {suggestion.description}
                          </p>
                        )}

                        {/* Suggested by section with profile */}
                        <div className="flex items-center space-x-3 mb-3">
                          <div className="relative">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={suggestion.suggestedByProfileImage || ''} alt={suggestion.suggestedByName} />
                              <AvatarFallback className="text-xs bg-blue-100 text-blue-700">
                                {suggestion.suggestedByName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                              </AvatarFallback>
                            </Avatar>
                            <OnlineIndicator 
                              userId={parseInt(suggestion.suggestedBy)} 
                              className="absolute bottom-0 right-0 border-2 border-white rounded-full"
                              size="sm"
                            />
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-gray-900">
                              Suggested by {suggestion.suggestedByName}
                            </span>
                            <span className="text-xs text-gray-500">
                              {new Date(suggestion.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-4 text-sm text-gray-500">
                          {suggestion.pages && (
                            <span>{suggestion.pages} pages</span>
                          )}
                        </div>

                        {suggestion.categories && suggestion.categories.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-3">
                            {suggestion.categories.map(category => (
                              <Badge key={category} variant="secondary" className="text-xs">
                                {category}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex items-start space-x-3">
                        {/* Voting */}
                        <div className="flex flex-col items-center space-y-3">
                          {/* Vote buttons */}
                          <div className="flex items-center space-x-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleVote(suggestion.id, 'up')}
                              className="p-2"
                            >
                              <ChevronUp className="h-4 w-4" />
                            </Button>
                            <span className="text-sm font-medium min-w-[2rem] text-center">
                              {suggestion.upVotes - suggestion.downVotes}
                            </span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleVote(suggestion.id, 'down')}
                              className="p-2"
                            >
                              <ChevronDown className="h-4 w-4" />
                            </Button>
                          </div>

                          {/* Voter profile pictures */}
                          {suggestion.voters && suggestion.voters.length > 0 && (
                            <TooltipProvider>
                              <div className="flex items-center space-x-1">
                                <Users className="h-3 w-3 text-gray-400" />
                                <div className="flex -space-x-1">
                                  {suggestion.voters.slice(0, 5).map((voter, index) => (
                                    <Tooltip key={voter.userId}>
                                      <TooltipTrigger>
                                        <div className="relative">
                                          <Avatar className="h-6 w-6 border border-white">
                                            <AvatarImage src={voter.profileImage || ''} alt={voter.userName} />
                                            <AvatarFallback className="text-xs">
                                              {voter.userName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                                            </AvatarFallback>
                                          </Avatar>
                                          <OnlineIndicator 
                                            userId={parseInt(voter.userId)} 
                                            className="absolute bottom-0 right-0 border border-white rounded-full"
                                            size="sm"
                                          />
                                        </div>
                                      </TooltipTrigger>
                                      <TooltipContent side="bottom">
                                        <p className="text-xs">
                                          {voter.userName} {voter.voteType === 'up' ? '👍' : '👎'}
                                        </p>
                                      </TooltipContent>
                                    </Tooltip>
                                  ))}
                                  {suggestion.voters.length > 5 && (
                                    <div className="h-6 w-6 rounded-full bg-gray-200 border border-white flex items-center justify-center">
                                      <span className="text-xs text-gray-600">+{suggestion.voters.length - 5}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </TooltipProvider>
                          )}
                        </div>

                        {/* Delete for admin or owner */}
                        {(user?.role === "admin" || user?.id?.toString() === suggestion.suggestedBy) && (
                          <div className="flex items-start pt-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDelete(suggestion.id)}
                              className="p-2 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Suggestion Modal */}
      <AddBookSuggestionModal 
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuggestionAdded={handleSuggestionAdded}
      />
    </div>
  );
}