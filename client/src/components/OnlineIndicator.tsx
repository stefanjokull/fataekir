import { Circle } from "lucide-react";
import { useIsUserOnline } from "@/hooks/use-online-status";
import { cn } from "@/lib/utils";

interface OnlineIndicatorProps {
  userId: number | undefined;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function OnlineIndicator({ userId, className, size = "sm" }: OnlineIndicatorProps) {
  const isOnline = useIsUserOnline(userId);

  if (!userId || !isOnline) {
    return null;
  }

  const sizeClasses = {
    sm: "h-2 w-2",
    md: "h-3 w-3", 
    lg: "h-4 w-4"
  };

  return (
    <Circle 
      className={cn(
        "fill-green-500 text-green-500 animate-pulse",
        sizeClasses[size],
        className
      )} 
    />
  );
}