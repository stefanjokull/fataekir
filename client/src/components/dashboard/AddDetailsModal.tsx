import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Star } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

interface AddDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  meeting: any;
  book: any;
}

export default function AddDetailsModal({ isOpen, onClose, meeting, book }: AddDetailsModalProps) {
  const [summary, setSummary] = useState("");
  const [attendanceData, setAttendanceData] = useState<Record<string, { attended: boolean; rating: number }>>({});
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all users for attendance tracking
  const { data: users } = useQuery({
    queryKey: ['/api/users'],
    enabled: isOpen,
  });

  const completeMeetingMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest('POST', `/api/meetings/${meeting.id}/complete`, data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Meeting details saved successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/meetings/upcoming'] });
      queryClient.invalidateQueries({ queryKey: ['/api/meetings/completed'] });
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
        description: "Failed to save meeting details. Please try again.",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setSummary("");
    setAttendanceData({});
  };

  const handleAttendanceChange = (userId: string, field: 'attended' | 'rating', value: boolean | number) => {
    setAttendanceData(prev => ({
      ...prev,
      [userId]: {
        ...prev[userId],
        [field]: value,
      }
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const attendance = Object.entries(attendanceData).map(([userId, data]) => ({
      userId,
      attended: data.attended || false,
      rating: data.attended ? data.rating || 0 : null,
    }));

    completeMeetingMutation.mutate({
      summary,
      attendance,
    });
  };

  const renderStarRating = (userId: string, currentRating: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <button
          key={i}
          type="button"
          className={`${i <= currentRating ? 'text-yellow-400' : 'text-gray-300'} hover:text-yellow-400 transition-colors`}
          onClick={() => handleAttendanceChange(userId, 'rating', i)}
        >
          <Star className="w-4 h-4" />
        </button>
      );
    }
    return stars;
  };

  if (!meeting || !book) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add Meeting Details</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="summary" className="text-sm font-medium text-gray-700">
              Meeting Summary
            </Label>
            <Textarea
              id="summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Write a brief summary of the meeting discussion..."
              className="mt-2"
              rows={3}
            />
          </div>

          <div>
            <Label className="text-sm font-medium text-gray-700 mb-4 block">
              Attendees & Ratings
            </Label>
            <div className="space-y-3">
              {users?.map((user: any) => (
                <div key={user.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                  <div className="flex items-center space-x-3">
                    <Checkbox
                      checked={attendanceData[user.id]?.attended || false}
                      onCheckedChange={(checked) => 
                        handleAttendanceChange(user.id, 'attended', checked as boolean)
                      }
                    />
                    <Avatar className="w-8 h-8">
                      <AvatarImage src={user.profileImageUrl || ''} alt={user.firstName} />
                      <AvatarFallback>
                        {user.firstName?.[0]}{user.lastName?.[0]}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium text-gray-900">
                      {user.firstName} {user.lastName}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-500">Rating:</span>
                    <div className="flex space-x-1">
                      {renderStarRating(user.id, attendanceData[user.id]?.rating || 0)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={completeMeetingMutation.isPending}
              className="bg-primary hover:bg-primary/90"
            >
              {completeMeetingMutation.isPending ? "Saving..." : "Save Meeting"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
