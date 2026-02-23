"use client";

import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { AvatarDisplay } from "@/components/profile/avatar-display";

type MessageType = "sent" | "received" | "system";

interface ChatBubbleProps {
  type: MessageType;
  content: string;
  timestamp: string;
  senderName?: string;
  senderAvatar?: string | null;
  isFlagged?: boolean;
  className?: string;
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function ChatBubble({
  type,
  content,
  timestamp,
  senderName,
  senderAvatar,
  isFlagged = false,
  className,
}: ChatBubbleProps) {
  if (type === "system") {
    return (
      <div className={cn("flex justify-center py-2", className)}>
        <div className="max-w-xs rounded-xl bg-muted px-4 py-2 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Trova Bot
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">{content}</p>
          <p className="mt-1 text-[10px] text-muted-foreground/60">
            {formatTime(timestamp)}
          </p>
        </div>
      </div>
    );
  }

  const isSent = type === "sent";

  return (
    <div
      className={cn(
        "flex gap-2",
        isSent ? "flex-row-reverse" : "flex-row",
        className
      )}
    >
      {/* Avatar (receiver only) */}
      {!isSent && (
        <AvatarDisplay
          src={senderAvatar}
          name={senderName ?? "U"}
          size="xs"
          className="mt-1"
        />
      )}

      <div className={cn("max-w-[75%]", isSent && "items-end")}>
        <div
          className={cn(
            "rounded-2xl px-3.5 py-2.5",
            isSent
              ? "rounded-br-md bg-trova-gold/15 text-foreground dark:bg-trova-gold/20"
              : "rounded-bl-md bg-muted text-foreground",
            isFlagged && "ring-1 ring-trova-warning"
          )}
        >
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{content}</p>
        </div>

        <div
          className={cn(
            "mt-0.5 flex items-center gap-1 px-1",
            isSent ? "justify-end" : "justify-start"
          )}
        >
          {isFlagged && (
            <AlertTriangle className="size-3 text-trova-warning" />
          )}
          <span className="text-[10px] text-muted-foreground">
            {formatTime(timestamp)}
          </span>
        </div>
      </div>
    </div>
  );
}
