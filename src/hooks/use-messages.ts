"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ApiResponse, Thread, Message, CreateMessageInput } from "@/types";

// ---------------------------------------------------------------------------
// useThreads - List all message threads for the current user
// ---------------------------------------------------------------------------

async function fetchThreads(): Promise<Thread[]> {
  const res = await fetch("/api/messages/threads");
  if (!res.ok) throw new Error(`Threads fetch failed: ${res.status}`);
  const json: ApiResponse<Thread[]> = await res.json();
  if (!json.success || !json.data) throw new Error(json.error?.message ?? "Failed");
  return json.data;
}

export function useThreads() {
  const query = useQuery({
    queryKey: ["threads"],
    queryFn: fetchThreads,
    refetchInterval: 15_000, // Poll every 15 seconds for new threads
  });

  return {
    threads: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}

// ---------------------------------------------------------------------------
// useThread - Get messages for a specific thread
// ---------------------------------------------------------------------------

async function fetchMessages(threadId: string): Promise<Message[]> {
  const res = await fetch(`/api/messages/threads/${threadId}`);
  if (!res.ok) throw new Error(`Messages fetch failed: ${res.status}`);
  const json: ApiResponse<Message[]> = await res.json();
  if (!json.success || !json.data) throw new Error(json.error?.message ?? "Failed");
  return json.data;
}

export function useThread(threadId: string | undefined) {
  const queryClient = useQueryClient();

  const messagesQuery = useQuery({
    queryKey: ["thread-messages", threadId],
    queryFn: () => fetchMessages(threadId!),
    enabled: !!threadId,
    refetchInterval: 5_000, // Poll every 5 seconds when viewing a thread
  });

  const sendMutation = useMutation({
    mutationFn: async (input: Omit<CreateMessageInput, "threadId">) => {
      const res = await fetch(`/api/messages/threads/${threadId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, threadId }),
      });
      if (!res.ok) throw new Error(`Send message failed: ${res.status}`);
      const json: ApiResponse<Message> = await res.json();
      if (!json.success || !json.data) throw new Error(json.error?.message ?? "Failed");
      return json.data;
    },
    onSuccess: (newMessage) => {
      // Optimistically append the new message
      queryClient.setQueryData<Message[]>(
        ["thread-messages", threadId],
        (old) => (old ? [...old, newMessage] : [newMessage])
      );
      // Refresh threads list to update last message preview
      queryClient.invalidateQueries({ queryKey: ["threads"] });
    },
  });

  return {
    messages: messagesQuery.data ?? [],
    isLoading: messagesQuery.isLoading,
    error: messagesQuery.error,
    sendMessage: sendMutation.mutateAsync,
    isSending: sendMutation.isPending,
    refetch: messagesQuery.refetch,
  };
}
