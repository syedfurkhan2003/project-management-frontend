import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { authFetch, authRequest } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import {
  Users,
  UserPlus,
  Crown,
  Shield,
  User,
  Eye,
  MoreHorizontal,
  Trash2,
  Loader2,
  Mail,
  Clock,
} from "lucide-react";
import type { MemberRole } from "@shared/schema";

interface TeamMember {
  id: string;
  userId: string;
  role: MemberRole;
  user: {
    id: string;
    username: string;
    email: string;
  };
}

interface Invitation {
  id: string;
  email: string;
  role: MemberRole;
  status: string;
  createdAt: string;
}

interface Owner {
  id: string;
  username: string;
  email: string;
}

interface TeamData {
  members: TeamMember[];
  invitations: Invitation[];
  owner: Owner | null;
}

const inviteSchema = z.object({
  email: z.string().email("Valid email required"),
  role: z.enum(["admin", "member", "viewer"]).default("member"),
});

type InviteFormData = z.infer<typeof inviteSchema>;

interface TeamManagementProps {
  projectId: string;
  userRole: MemberRole;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TeamManagement({ projectId, userRole, open, onOpenChange }: TeamManagementProps) {
  const { toast } = useToast();
  const [isInviting, setIsInviting] = useState(false);

  const { data: teamData, isLoading } = useQuery<TeamData>({
    queryKey: ["/api/projects", projectId, "members"],
    queryFn: () => authFetch(`/api/projects/${projectId}/members`),
    enabled: open,
  });

  const inviteMutation = useMutation({
    mutationFn: (data: InviteFormData) =>
      authRequest("POST", `/api/projects/${projectId}/members/invite`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "members"] });
      toast({ title: "Invitation sent", description: "The user will receive an invitation." });
      setIsInviting(false);
      inviteForm.reset();
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ memberId, role }: { memberId: string; role: MemberRole }) =>
      authRequest("PUT", `/api/projects/${projectId}/members/${memberId}`, { role }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "members"] });
      toast({ title: "Role updated", description: "Member role has been changed." });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: (memberId: string) =>
      authRequest("DELETE", `/api/projects/${projectId}/members/${memberId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "members"] });
      toast({ title: "Member removed", description: "The member has been removed from the project." });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });

  const inviteForm = useForm<InviteFormData>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      email: "",
      role: "member",
    },
  });

  const canManageMembers = userRole === "owner" || userRole === "admin";

  const getRoleIcon = (role: MemberRole) => {
    switch (role) {
      case "owner":
        return <Crown className="w-4 h-4 text-amber-500" />;
      case "admin":
        return <Shield className="w-4 h-4 text-primary" />;
      case "member":
        return <User className="w-4 h-4 text-muted-foreground" />;
      case "viewer":
        return <Eye className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getRoleBadge = (role: MemberRole) => {
    switch (role) {
      case "owner":
        return <Badge variant="default">Owner</Badge>;
      case "admin":
        return <Badge variant="secondary">Admin</Badge>;
      case "member":
        return <Badge variant="outline">Member</Badge>;
      case "viewer":
        return <Badge variant="outline">Viewer</Badge>;
    }
  };

  const getInitials = (name: string) => {
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Team Members
          </DialogTitle>
          <DialogDescription>
            Manage who has access to this project
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : (
          <ScrollArea className="max-h-[400px] pr-4">
            <div className="space-y-4">
              {teamData?.owner && (
                <div className="flex items-center gap-3 p-2 rounded-lg">
                  <Avatar>
                    <AvatarFallback>{getInitials(teamData.owner.username)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{teamData.owner.username}</p>
                    <p className="text-xs text-muted-foreground truncate">{teamData.owner.email}</p>
                  </div>
                  {getRoleBadge("owner")}
                </div>
              )}

              {teamData?.members && teamData.members.length > 0 && (
                <>
                  <Separator />
                  {teamData.members.map((member) => (
                    <div key={member.id} className="flex items-center gap-3 p-2 rounded-lg">
                      <Avatar>
                        <AvatarFallback>{getInitials(member.user.username)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{member.user.username}</p>
                        <p className="text-xs text-muted-foreground truncate">{member.user.email}</p>
                      </div>
                      {getRoleBadge(member.role)}
                      {canManageMembers && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => updateRoleMutation.mutate({ memberId: member.id, role: "admin" })}
                              disabled={member.role === "admin"}
                            >
                              <Shield className="w-4 h-4 mr-2" />
                              Make Admin
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => updateRoleMutation.mutate({ memberId: member.id, role: "member" })}
                              disabled={member.role === "member"}
                            >
                              <User className="w-4 h-4 mr-2" />
                              Make Member
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => updateRoleMutation.mutate({ memberId: member.id, role: "viewer" })}
                              disabled={member.role === "viewer"}
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Make Viewer
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => removeMemberMutation.mutate(member.id)}
                              className="text-destructive focus:text-destructive"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Remove
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  ))}
                </>
              )}

              {teamData?.invitations && teamData.invitations.length > 0 && (
                <>
                  <Separator />
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Pending Invitations
                  </p>
                  {teamData.invitations.map((invitation) => (
                    <div key={invitation.id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/50">
                      <Avatar>
                        <AvatarFallback>
                          <Mail className="w-4 h-4" />
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm truncate">{invitation.email}</p>
                        <p className="text-xs text-muted-foreground">Pending invitation</p>
                      </div>
                      {getRoleBadge(invitation.role)}
                    </div>
                  ))}
                </>
              )}
            </div>
          </ScrollArea>
        )}

        {canManageMembers && (
          <>
            <Separator />
            {isInviting ? (
              <Form {...inviteForm}>
                <form onSubmit={inviteForm.handleSubmit((data) => inviteMutation.mutate(data))} className="space-y-4">
                  <FormField
                    control={inviteForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email address</FormLabel>
                        <FormControl>
                          <Input placeholder="team@example.com" data-testid="input-invite-email" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={inviteForm.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Role</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-invite-role">
                              <SelectValue placeholder="Select role" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="admin">Admin - Can manage project</SelectItem>
                            <SelectItem value="member">Member - Can create and edit tasks</SelectItem>
                            <SelectItem value="viewer">Viewer - Read only access</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setIsInviting(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={inviteMutation.isPending} data-testid="button-send-invite">
                      {inviteMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        "Send Invite"
                      )}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            ) : (
              <Button onClick={() => setIsInviting(true)} className="w-full" data-testid="button-invite-member">
                <UserPlus className="w-4 h-4 mr-2" />
                Invite Team Member
              </Button>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
