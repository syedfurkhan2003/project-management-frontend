import { useQuery } from "@tanstack/react-query";
import { authFetch } from "@/lib/api";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Activity } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface ActivityLog {
  id: string;
  action: string;
  details: string | null;
  taskId: string | null;
  createdAt: string;
  user: {
    id: string;
    username: string;
    email: string;
  };
}

interface ActivityLogProps {
  projectId: string;
}

const getActionLabel = (action: string) => {
  switch (action) {
    case "created_project":
      return "created the project";
    case "updated_project":
      return "updated project settings";
    case "created_task":
      return "created a task";
    case "updated_task":
      return "updated a task";
    case "deleted_task":
      return "deleted a task";
    case "added_comment":
      return "added a comment";
    case "uploaded_file":
      return "uploaded a file";
    case "deleted_file":
      return "deleted a file";
    case "invited_member":
      return "invited a team member";
    default:
      return action.replace(/_/g, " ");
  }
};

export function ActivityLogPanel({ projectId }: ActivityLogProps) {
  const { data: logs, isLoading } = useQuery<ActivityLog[]>({
    queryKey: ["/api/projects", projectId, "activity"],
    queryFn: () => authFetch(`/api/projects/${projectId}/activity?limit=50`),
  });

  const getInitials = (name: string) => name.slice(0, 2).toUpperCase();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }

  if (!logs || logs.length === 0) {
    return (
      <div className="text-center py-8">
        <Activity className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground">No activity yet</p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-[400px]">
      <div className="space-y-4 pr-4">
        {logs.map((log) => (
          <div key={log.id} className="flex gap-3">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="text-xs">{getInitials(log.user.username)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm">
                <span className="font-medium">{log.user.username}</span>{" "}
                <span className="text-muted-foreground">{getActionLabel(log.action)}</span>
              </p>
              {log.details && (
                <p className="text-sm text-muted-foreground truncate">{log.details}</p>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}
              </p>
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
