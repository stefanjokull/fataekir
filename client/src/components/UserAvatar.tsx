import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface User {
  id: string;
  firstName: string;
  lastName?: string;
  profileImageUrl?: string | null;
}

interface UserAvatarProps {
  user: User;
  size?: "sm" | "md" | "lg";
  showName?: boolean;
  onClick?: () => void;
  className?: string;
}

export function UserAvatar({ 
  user, 
  size = "md", 
  showName = false, 
  onClick, 
  className 
}: UserAvatarProps) {
  const sizeClasses = {
    sm: "h-6 w-6",
    md: "h-8 w-8", 
    lg: "h-10 w-10"
  };

  const textSizes = {
    sm: "text-xs",
    md: "text-sm",
    lg: "text-base"
  };

  const avatarElement = (
    <Avatar className={cn(sizeClasses[size], onClick && "cursor-pointer hover:ring-2 hover:ring-primary/20 transition-all")}>
      <AvatarImage src={user.profileImageUrl || ""} alt={user.firstName} />
      <AvatarFallback className={textSizes[size]}>
        {user.firstName?.[0]}{user.lastName?.[0]}
      </AvatarFallback>
    </Avatar>
  );

  const nameElement = showName && (
    <span className={cn(
      "font-medium truncate",
      textSizes[size],
      onClick && "cursor-pointer hover:text-primary transition-colors"
    )}>
      {user.firstName} {user.lastName}
    </span>
  );

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onClick?.();
  };

  if (showName) {
    return (
      <div 
        className={cn("flex items-center space-x-2", className)}
        onClick={handleClick}
      >
        {avatarElement}
        {nameElement}
      </div>
    );
  }

  return (
    <div className={className} onClick={handleClick}>
      {avatarElement}
    </div>
  );
}