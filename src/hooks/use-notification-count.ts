"use client";

import { useState, useEffect, useCallback } from "react";

const POLL_INTERVAL = 30_000; // 30 seconds

export function useNotificationCount() {
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchCount = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications?limit=1");
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        setUnreadCount(data.data.unreadCount ?? 0);
      }
    } catch {
      // Silently fail — don't disrupt the UI
    }
  }, []);

  useEffect(() => {
    fetchCount();
    const interval = setInterval(fetchCount, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchCount]);

  return { unreadCount, refetch: fetchCount };
}
