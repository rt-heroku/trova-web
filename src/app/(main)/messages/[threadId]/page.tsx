"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Send, ArrowLeft, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AvatarDisplay } from "@/components/profile/avatar-display";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import Image from "next/image";
import Link from "next/link";

interface Message {
  id: string;
  content: string;
  messageType: string;
  senderId: string;
  isFlagged: boolean;
  createdAt: string;
  sender: {
    id: string;
    username: string;
    avatarUrl: string | null;
  };
}

interface ThreadInfo {
  id: string;
  product: {
    id: string;
    title: string;
    price: string;
    images: { url: string; thumbnailUrl: string | null }[];
  };
  otherUser: {
    id: string;
    username: string;
    avatarUrl: string | null;
  };
  currentUserId: string;
}

export default function ThreadPage() {
  const params = useParams();
  const router = useRouter();
  const threadId = params.threadId as string;
  const [messages, setMessages] = useState<Message[]>([]);
  const [threadInfo, setThreadInfo] = useState<ThreadInfo | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  // Fetch messages
  const fetchMessages = useCallback(async () => {
    try {
      const res = await fetch(`/api/messages/threads/${threadId}`);
      const data = await res.json();
      if (data.success) {
        setMessages(data.data.messages ?? []);
        if (data.data.thread) {
          setThreadInfo(data.data.thread);
        }
      }
    } catch { /* ignore */ } finally {
      setIsLoading(false);
    }
  }, [threadId]);

  // Initial fetch
  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  // Poll every 5 seconds
  useEffect(() => {
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, [fetchMessages]);

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || isSending) return;

    setIsSending(true);
    try {
      const res = await fetch(`/api/messages/threads/${threadId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newMessage.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setNewMessage("");
        // Add message immediately for responsiveness
        if (data.data.message) {
          setMessages((prev) => [...prev, data.data.message]);
        }
        // Also add system message if flagged
        if (data.data.systemMessage) {
          setMessages((prev) => [...prev, data.data.systemMessage]);
        }
      } else {
        toast.error(data.error?.message ?? "Failed to send message");
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[calc(100dvh-8rem)] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-trova-gold border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100dvh-8rem)] flex-col lg:h-[calc(100dvh-2rem)]">
      {/* Thread header with product info */}
      {threadInfo && (
        <div className="flex items-center gap-3 border-b border-trova-sand/20 px-4 py-3 dark:border-trova-slate/20">
          <Link href={`/product/${threadInfo.product.id}`} className="flex items-center gap-3 flex-1 min-w-0">
            {threadInfo.product.images?.[0] && (
              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                <Image
                  src={threadInfo.product.images[0].thumbnailUrl || threadInfo.product.images[0].url}
                  alt={threadInfo.product.title}
                  fill
                  className="object-cover"
                />
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-trova-charcoal dark:text-trova-white">
                {threadInfo.product.title}
              </p>
              <p className="text-xs text-trova-warm-gray">
                with @{threadInfo.otherUser.username}
              </p>
            </div>
          </Link>
          <Button
            variant="outline"
            size="sm"
            className="shrink-0 rounded-lg border-trova-gold/50 text-trova-gold"
            onClick={() => router.push(`/product/${threadInfo.product.id}`)}
          >
            <DollarSign className="mr-1 h-3.5 w-3.5" />
            Make Offer
          </Button>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="space-y-3">
          {messages.map((msg) => {
            const isOwn = msg.senderId === threadInfo?.currentUserId;
            const isSystem = msg.messageType === "SYSTEM";

            if (isSystem) {
              return (
                <div key={msg.id} className="flex justify-center">
                  <div className="max-w-[80%] rounded-xl bg-trova-cream/50 px-4 py-2 text-center dark:bg-trova-slate/30">
                    <p className="text-xs font-medium text-trova-gold">Trova Bot</p>
                    <p className="text-xs text-trova-warm-gray">{msg.content}</p>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className={cn("flex gap-2", isOwn ? "flex-row-reverse" : "flex-row")}
              >
                {!isOwn && (
                  <AvatarDisplay
                    src={msg.sender.avatarUrl}
                    name={msg.sender.username}
                    size="sm"
                  />
                )}
                <div
                  className={cn(
                    "max-w-[75%] rounded-2xl px-3.5 py-2.5",
                    isOwn
                      ? "rounded-br-md bg-trova-gold text-white"
                      : "rounded-bl-md bg-trova-cream dark:bg-trova-slate",
                    msg.isFlagged && "border border-trova-warning/50"
                  )}
                >
                  <p className={cn(
                    "text-sm",
                    isOwn ? "text-white" : "text-trova-charcoal dark:text-trova-cream"
                  )}>
                    {msg.content}
                  </p>
                  <p className={cn(
                    "mt-1 text-[10px]",
                    isOwn ? "text-white/70" : "text-trova-warm-gray"
                  )}>
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-trova-sand/20 bg-trova-white px-4 py-3 dark:border-trova-slate/20 dark:bg-trova-charcoal">
        <form onSubmit={sendMessage} className="flex gap-2">
          <Input
            ref={inputRef}
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            disabled={isSending}
            className="h-10 flex-1 rounded-xl border-trova-sand/50 focus-visible:ring-trova-gold dark:border-trova-slate/50"
          />
          <Button
            type="submit"
            disabled={!newMessage.trim() || isSending}
            size="icon"
            className="h-10 w-10 rounded-xl bg-trova-gold text-white hover:bg-trova-gold-dark disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
