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
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { X } from "lucide-react";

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
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [attendanceData, setAttendanceData] = useState<any[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: users } = useQuery({
    queryKey: ['/api/users'],
    enabled: isOpen,
  });

  const { data: existingAttendance } = useQuery({
    queryKey: ['/api/attendance', meeting?.meeting?.id],
    enabled: isOpen && meeting?.meeting?.id,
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
    if (existingAttendance) {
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

  const saveAttendanceMutation = useMutation({
    mutationFn: async (attendanceList: any[]) => {
      if (meeting?.meeting?.id) {
        await apiRequest('POST', `/api/attendance/bulk`, {
          meetingId: meeting.meeting.id,
          attendanceList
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateBookMutation.mutate(formData);
  };

  const handleSaveAttendance = () => {
    saveAttendanceMutation.mutate(attendanceData);
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAddUser = (userId: string) => {
    if (!selectedUsers.includes(userId)) {
      setSelectedUsers([...selectedUsers, userId]);
      setAttendanceData([...attendanceData, {
        userId,
        attended: true,
        attendanceType: 'physical',
        rating: 0,
        notes: ''
      }]);
    }
  };

  const handleRemoveUser = (userId: string) => {
    setSelectedUsers(selectedUsers.filter(id => id !== userId));
    setAttendanceData(attendanceData.filter(att => att.userId !== userId));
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
          <DialogTitle>Edit Book & Attendees</DialogTitle>
        </DialogHeader>
        
        <Tabs defaultValue="book" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="book">Book Details</TabsTrigger>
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
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" disabled={updateBookMutation.isPending}>
                  {updateBookMutation.isPending ? 'Updating...' : 'Update Book'}
                </Button>
              </div>
            </form>
          </TabsContent>
          
          <TabsContent value="attendees" className="space-y-4">
            {meeting ? (
              <>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Meeting Attendees</h3>
                  <Select onValueChange={handleAddUser}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Add attendee" />
                    </SelectTrigger>
                    <SelectContent>
                      {users?.filter((user: any) => !selectedUsers.includes(user.id)).map((user: any) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.firstName} {user.lastName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-4">
                  {attendanceData.map((attendance) => {
                    const user = users?.find((u: any) => u.id === attendance.userId);
                    return (
                      <div key={attendance.userId} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <Avatar>
                              <AvatarImage src={user?.profileImageUrl || ''} />
                              <AvatarFallback>
                                {user?.firstName?.[0]}{user?.lastName?.[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{user?.firstName} {user?.lastName}</p>
                              <p className="text-sm text-gray-500">{user?.email}</p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveUser(attendance.userId)}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label>Attendance Type</Label>
                            <Select
                              value={attendance.attendanceType}
                              onValueChange={(value) => handleAttendanceChange(attendance.userId, 'attendanceType', value)}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="physical">Physical</SelectItem>
                                <SelectItem value="remote">Remote</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          
                          <div>
                            <Label>Rating (1.0 - 5.0)</Label>
                            <Input
                              type="number"
                              min="1"
                              max="5"
                              step="0.1"
                              value={attendance.rating}
                              onChange={(e) => handleAttendanceChange(attendance.userId, 'rating', parseFloat(e.target.value) || 0)}
                            />
                          </div>
                        </div>
                        
                        <div className="mt-3">
                          <Label>Notes</Label>
                          <Textarea
                            value={attendance.notes}
                            onChange={(e) => handleAttendanceChange(attendance.userId, 'notes', e.target.value)}
                            rows={2}
                            placeholder="Optional notes..."
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={onClose}>
                    Cancel
                  </Button>
                  <Button onClick={handleSaveAttendance} disabled={saveAttendanceMutation.isPending}>
                    {saveAttendanceMutation.isPending ? 'Saving...' : 'Save Attendance'}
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