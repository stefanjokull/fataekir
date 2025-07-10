import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Calendar, MapPin, Clock, Users, Star, Edit3 } from "lucide-react";

interface EditMeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
  meetingData: any;
}

export default function EditMeetingModal({ isOpen, onClose, meetingData }: EditMeetingModalProps) {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    meetingDate: meetingData?.meeting?.meetingDate ? new Date(meetingData.meeting.meetingDate).toISOString().split('T')[0] : '',
    location: meetingData?.meeting?.location || '',
    notes: meetingData?.meeting?.notes || '',
    status: meetingData?.meeting?.status || 'upcoming'
  });

  const updateMeetingMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest(`/api/meetings/${meetingData.meeting.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Meeting updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/meetings'] });
      queryClient.invalidateQueries({ queryKey: ['/api/meetings/completed'] });
      queryClient.invalidateQueries({ queryKey: ['/api/meetings/upcoming'] });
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
        description: "Failed to update meeting",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMeetingMutation.mutate({
      ...formData,
      meetingDate: new Date(formData.meetingDate).toISOString()
    });
  };

  if (!meetingData) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit3 className="h-5 w-5" />
            Edit Meeting
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Meeting Details */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold mb-3">Meeting Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium">Date:</span>
                <span className="text-sm">{format(new Date(meetingData.meeting.meetingDate), 'PPP')}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium">Location:</span>
                <span className="text-sm">{meetingData.meeting.location}</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium">Status:</span>
                <Badge variant={meetingData.meeting.status === 'completed' ? 'default' : 'secondary'}>
                  {meetingData.meeting.status}
                </Badge>
              </div>
            </div>
          </div>

          {/* Book Details */}
          {meetingData.book && (
            <div className="bg-blue-50 rounded-lg p-4">
              <h3 className="font-semibold mb-3">Book Details</h3>
              <div className="flex gap-4">
                {meetingData.book.coverUrl && (
                  <img 
                    src={meetingData.book.coverUrl} 
                    alt={meetingData.book.title}
                    className="w-16 h-24 object-cover rounded"
                  />
                )}
                <div className="flex-1">
                  <h4 className="font-medium">{meetingData.book.title}</h4>
                  <p className="text-sm text-gray-600 mb-2">{meetingData.book.author}</p>
                  {meetingData.book.description && (
                    <p className="text-sm text-gray-700 line-clamp-3">{meetingData.book.description}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Edit Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="meetingDate">Meeting Date</Label>
                <Input
                  id="meetingDate"
                  type="date"
                  value={formData.meetingDate}
                  onChange={(e) => setFormData({ ...formData, meetingDate: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="Enter meeting location"
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="status">Status</Label>
              <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="upcoming">Upcoming</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Add any meeting notes or updates..."
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateMeetingMutation.isPending}>
                {updateMeetingMutation.isPending ? "Updating..." : "Update Meeting"}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}