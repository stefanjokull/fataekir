import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Star, MapPin, Users } from "lucide-react";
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
  const [attendanceData, setAttendanceData] = useState<Record<string, { 
    attended: boolean; 
    attendanceType: 'physical' | 'remote';
    rating: number | null; 
    notes: string;
  }>>({});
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

  const handleAttendanceChange = (userId: string, field: 'attended' | 'attendanceType' | 'rating' | 'notes', value: boolean | string | number) => {
    setAttendanceData(prev => ({
      ...prev,
      [userId]: {
        attended: prev[userId]?.attended || false,
        attendanceType: prev[userId]?.attendanceType || 'physical',
        rating: prev[userId]?.rating || null,
        notes: prev[userId]?.notes || '',
        [field]: value,
      }
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const attendance = Object.entries(attendanceData)
      .filter(([_, data]) => data.attended)
      .map(([userId, data]) => ({
        userId,
        attended: data.attended,
        attendanceType: data.attendanceType,
        rating: data.rating,
        notes: data.notes,
      }));

    completeMeetingMutation.mutate({
      summary,
      attendance,
    });
  };

  const renderAttendeeCard = (user: any) => {
    const userAttendance = attendanceData[user.id];
    const isAttended = userAttendance?.attended || false;
    
    return (
      <div key={user.id} className="p-4 border rounded-lg bg-white">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-3">
            <Checkbox
              checked={isAttended}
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
          {isAttended && (
            <div className="flex items-center space-x-2">
              {userAttendance?.attendanceType === 'physical' ? (
                <div className="flex items-center space-x-1 text-green-600">
                  <MapPin className="w-4 h-4" />
                  <span className="text-xs">Physical</span>
                </div>
              ) : (
                <div className="flex items-center space-x-1 text-blue-600">
                  <Users className="w-4 h-4" />
                  <span className="text-xs">Remote</span>
                </div>
              )}
            </div>
          )}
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
                onChange={(e) => handleAttendanceChange(user.id, 'rating', parseFloat(e.target.value) || null)}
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
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {users?.map((user: any) => renderAttendeeCard(user))}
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
