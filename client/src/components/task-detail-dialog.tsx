import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { authFetch, authRequest } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { TaskComments } from "./task-comments";
import { FileAttachments } from "./file-attachments";
import {
  CalendarIcon,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  User,
  MessageSquare,
  Paperclip,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import type { Task, TaskStatus, MemberRole } from "@shared/schema";

interface ProjectMember {
  id: string;
  userId: string;
  role: MemberRole;
  user: {
    id: string;
    username: string;
    email: string;
  };
}

interface TaskWithDetails extends Task {
  assignee?: {
    id: string;
    username: string;
    email: string;
  };
  comments: any[];
  attachments: any[];
}

const taskSchema = z.object({
  title: z.string().min(1, "Task title is required"),
  description: z.string().optional(),
  status: z.enum(["todo", "in-progress", "done"]).default("todo"),
  dueDate: z.date().nullable().optional(),
  assigneeId: z.string().nullable().optional(),
});

type TaskFormData = z.infer<typeof taskSchema>;

interface TaskDetailDialogProps {
  projectId: string;
  taskId: string;
  userRole: MemberRole;
  members: ProjectMember[];
  ownerId: string;
  ownerUsername: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TaskDetailDialog({
  projectId,
  taskId,
  userRole,
  members,
  ownerId,
  ownerUsername,
  open,
  onOpenChange,
}: TaskDetailDialogProps) {
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);

  const canEdit = userRole !== "viewer";

  const { data: task, isLoading } = useQuery<TaskWithDetails>({
    queryKey: ["/api/projects", projectId, "tasks", taskId],
    queryFn: () => authFetch(`/api/projects/${projectId}/tasks/${taskId}`),
    enabled: open && !!taskId,
  });

  const updateMutation = useMutation({
    mutationFn: (data: TaskFormData) =>
      authRequest("PUT", `/api/projects/${projectId}/tasks/${taskId}`, {
        ...data,
        dueDate: data.dueDate?.toISOString() || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "tasks", taskId] });
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId] });
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({ title: "Task updated" });
      setIsEditing(false);
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });

  const form = useForm<TaskFormData>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: "",
      description: "",
      status: "todo",
      dueDate: null,
      assigneeId: null,
    },
  });

  const startEditing = () => {
    if (task) {
      form.reset({
        title: task.title,
        description: task.description || "",
        status: task.status,
        dueDate: task.dueDate ? new Date(task.dueDate) : null,
        assigneeId: task.assigneeId || null,
      });
      setIsEditing(true);
    }
  };

  const getStatusIcon = (status: TaskStatus) => {
    switch (status) {
      case "todo":
        return <Circle className="w-4 h-4 text-muted-foreground" />;
      case "in-progress":
        return <Clock className="w-4 h-4 text-primary" />;
      case "done":
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
    }
  };

  const getStatusBadge = (status: TaskStatus) => {
    switch (status) {
      case "todo":
        return <Badge variant="secondary">Todo</Badge>;
      case "in-progress":
        return <Badge variant="default">In Progress</Badge>;
      case "done":
        return <Badge variant="outline">Done</Badge>;
    }
  };

  const getInitials = (name: string) => name.slice(0, 2).toUpperCase();

  const allAssignees = [
    { id: ownerId, username: ownerUsername },
    ...members.map((m) => ({ id: m.userId, username: m.user.username })),
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : task ? (
          <>
            <DialogHeader>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  {isEditing ? (
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit((data) => updateMutation.mutate(data))} className="space-y-4">
                        <FormField
                          control={form.control}
                          name="title"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Input
                                  {...field}
                                  className="text-lg font-semibold"
                                  data-testid="input-task-title-edit"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="description"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Textarea
                                  {...field}
                                  placeholder="Add description..."
                                  className="resize-none"
                                  rows={3}
                                  data-testid="input-task-desc-edit"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="status"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Status</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                    <SelectTrigger data-testid="select-status-edit">
                                      <SelectValue />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="todo">Todo</SelectItem>
                                    <SelectItem value="in-progress">In Progress</SelectItem>
                                    <SelectItem value="done">Done</SelectItem>
                                  </SelectContent>
                                </Select>
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="assigneeId"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Assignee</FormLabel>
                                <Select
                                  onValueChange={(v) => field.onChange(v === "unassigned" ? null : v)}
                                  value={field.value || "unassigned"}
                                >
                                  <FormControl>
                                    <SelectTrigger data-testid="select-assignee-edit">
                                      <SelectValue />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="unassigned">Unassigned</SelectItem>
                                    {allAssignees.map((user) => (
                                      <SelectItem key={user.id} value={user.id}>
                                        {user.username}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </FormItem>
                            )}
                          />
                        </div>
                        <FormField
                          control={form.control}
                          name="dueDate"
                          render={({ field }) => (
                            <FormItem className="flex flex-col">
                              <FormLabel>Due Date</FormLabel>
                              <Popover>
                                <PopoverTrigger asChild>
                                  <FormControl>
                                    <Button
                                      variant="outline"
                                      className={cn(
                                        "w-full pl-3 text-left font-normal",
                                        !field.value && "text-muted-foreground"
                                      )}
                                    >
                                      {field.value ? format(field.value, "PPP") : "Pick a date"}
                                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                    </Button>
                                  </FormControl>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                  <Calendar
                                    mode="single"
                                    selected={field.value || undefined}
                                    onSelect={field.onChange}
                                    initialFocus
                                  />
                                </PopoverContent>
                              </Popover>
                            </FormItem>
                          )}
                        />
                        <div className="flex gap-2">
                          <Button type="submit" disabled={updateMutation.isPending} data-testid="button-save-task">
                            {updateMutation.isPending ? (
                              <Loader2 className="w-4 h-4 animate-spin mr-2" />
                            ) : null}
                            Save Changes
                          </Button>
                          <Button type="button" variant="outline" onClick={() => setIsEditing(false)}>
                            Cancel
                          </Button>
                        </div>
                      </form>
                    </Form>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-start justify-between">
                        <DialogTitle className="text-xl">{task.title}</DialogTitle>
                        {canEdit && (
                          <Button variant="outline" size="sm" onClick={startEditing} data-testid="button-edit-task">
                            Edit
                          </Button>
                        )}
                      </div>
                      {task.description && (
                        <p className="text-muted-foreground">{task.description}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(task.status)}
                          {getStatusBadge(task.status)}
                        </div>
                        {task.assignee && (
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-muted-foreground" />
                            <Avatar className="h-6 w-6">
                              <AvatarFallback className="text-xs">
                                {getInitials(task.assignee.username)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm">{task.assignee.username}</span>
                          </div>
                        )}
                        {task.dueDate && (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <CalendarIcon className="w-4 h-4" />
                            {format(new Date(task.dueDate), "MMM d, yyyy")}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </DialogHeader>

            {!isEditing && (
              <>
                <Separator className="my-4" />
                <Tabs defaultValue="comments" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="comments" className="flex items-center gap-2">
                      <MessageSquare className="w-4 h-4" />
                      Comments
                    </TabsTrigger>
                    <TabsTrigger value="attachments" className="flex items-center gap-2">
                      <Paperclip className="w-4 h-4" />
                      Files
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="comments" className="mt-4">
                    <TaskComments projectId={projectId} taskId={taskId} canComment={canEdit} />
                  </TabsContent>
                  <TabsContent value="attachments" className="mt-4">
                    <FileAttachments projectId={projectId} taskId={taskId} canUpload={canEdit} />
                  </TabsContent>
                </Tabs>
              </>
            )}
          </>
        ) : (
          <div className="text-center py-8">
            <p className="text-muted-foreground">Task not found</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
