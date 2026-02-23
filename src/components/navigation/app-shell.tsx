"use client";

import { usePathname } from "next/navigation";
import { BottomNav } from "./bottom-nav";
import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { useNotificationCount } from "@/hooks/use-notification-count";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const { unreadCount } = useNotificationCount();

  // Detail pages show a back button
  const isDetailPage =
    pathname.startsWith("/product/") ||
    pathname.startsWith("/user/") ||
    (pathname.startsWith("/messages/") && pathname !== "/messages") ||
    (pathname.startsWith("/transactions/") && pathname !== "/transactions") ||
    pathname === "/profile/edit" ||
    pathname === "/profile/settings";

  return (
    <div className="flex min-h-dvh bg-trova-white dark:bg-trova-black">
      {/* Desktop sidebar */}
      <Sidebar />

      {/* Main content area */}
      <div className="flex flex-1 flex-col">
        {/* Mobile header */}
        <Header
          showBack={isDetailPage}
          hideOnScroll={pathname === "/"}
          unreadNotifications={unreadCount}
        />

        {/* Page content — padding accounts for fixed header (h-14) and bottom nav (h-14 + safe-area) */}
        <main className="flex-1 pt-14 pb-20 lg:pt-0 lg:pb-0">
          {children}
        </main>

        {/* Mobile bottom nav */}
        <BottomNav />
      </div>
    </div>
  );
}
