import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Calendar, MapPin } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

const meetingSchema = z.object({
  meetingDate: z.string().min(1, 'Meeting date is required'),
  location: z.string().min(1, 'Location is required'),
});

type MeetingForm = z.infer<typeof meetingSchema>;

interface BookSuggestion {
  id: number;
  title: string;
  author: string;
  coverImageUrl?: string;
  description?: string;
  pages?: number;
  categories?: string[];
  suggestedByName: string;
}

interface SelectBookForMeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
  suggestion: BookSuggestion;
}

export default function SelectBookForMeetingModal({ 
  isOpen, 
  onClose, 
  suggestion 
}: SelectBookForMeetingModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<MeetingForm>({
    resolver: zodResolver(meetingSchema),
    defaultValues: {
      meetingDate: '',
      location: '',
    },
  });

  const selectMutation = useMutation({
    mutationFn: async (data: MeetingForm) => {
      return apiRequest('POST', `/api/book-suggestions/${suggestion.id}/select`, data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: `"${suggestion.title}" has been selected and meeting scheduled!`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/book-suggestions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/meetings/upcoming'] });
      queryClient.invalidateQueries({ queryKey: ['/api/meetings/completed'] });
      onClose();
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to schedule meeting. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleClose = () => {
    onClose();
    form.reset();
  };

  const onSubmit = (data: MeetingForm) => {
    selectMutation.mutate(data);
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

  // Get tomorrow's date as minimum
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Schedule Meeting</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Selected Book Info */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-start space-x-3">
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
              
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-lg text-gray-900">
                  {suggestion.title}
                </h3>
                <p className="text-gray-600 text-sm mb-2">by {suggestion.author}</p>
                
                <div className="flex flex-wrap gap-2 mb-2">
                  {getPagesBadge(suggestion.pages)}
                  {suggestion.categories?.slice(0, 2).map(category => (
                    <Badge key={category} variant="outline" className="text-xs">
                      {category}
                    </Badge>
                  ))}
                </div>
                
                <p className="text-xs text-gray-500">
                  Suggested by {suggestion.suggestedByName}
                </p>
              </div>
            </div>
            
            {suggestion.description && (
              <p className="text-sm text-gray-700 mt-3 line-clamp-3">
                {suggestion.description}
              </p>
            )}
          </div>

          {/* Meeting Form */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="meetingDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center">
                      <Calendar className="h-4 w-4 mr-2" />
                      Meeting Date *
                    </FormLabel>
                    <FormControl>
                      <Input 
                        type="datetime-local" 
                        {...field}
                        min={minDate + 'T00:00'}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center">
                      <MapPin className="h-4 w-4 mr-2" />
                      Location *
                    </FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        placeholder="e.g., Central Library, Online, Björn's place"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <p className="text-sm text-yellow-800">
                  <strong>Note:</strong> Selecting this book will:
                </p>
                <ul className="text-sm text-yellow-700 mt-1 space-y-1">
                  <li>• Create a new book entry and upcoming meeting</li>
                  <li>• Remove this suggestion from the list</li>
                  <li>• Set this as your next book club meeting</li>
                </ul>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={handleClose}>
                  Cancel
                </Button>
                <Button type="submit" disabled={selectMutation.isPending}>
                  {selectMutation.isPending ? 'Scheduling...' : 'Schedule Meeting'}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}