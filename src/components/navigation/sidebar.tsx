"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Search,
  Plus,
  MessageCircle,
  User,
  PanelLeftClose,
  PanelLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AvatarDisplay } from "@/components/profile/avatar-display";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";

interface SidebarProps {
  user?: {
    name: string;
    username: string;
    avatarUrl?: string | null;
  };
  className?: string;
}

const navItems = [
  { href: "/", label: "Feed", icon: Home },
  { href: "/explore", label: "Explore", icon: Search },
  { href: "/create", label: "Create", icon: Plus },
  { href: "/messages", label: "Messages", icon: MessageCircle },
  { href: "/profile", label: "Profile", icon: User },
] as const;

export function Sidebar({ user, className }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "hidden lg:flex flex-col border-r border-border bg-card transition-all duration-300",
        collapsed ? "w-[72px]" : "w-60",
        className
      )}
    >
      {/* Logo */}
      <div className={cn("flex h-16 items-center border-b border-border px-4", collapsed && "justify-center")}>
        <Link href="/" className="flex items-center gap-2">
          <span className="text-gradient-gold font-playfair text-xl font-bold">T</span>
          {!collapsed && (
            <span className="text-gradient-gold font-playfair text-xl font-bold">
              rova
            </span>
          )}
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => {
          const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-trova-gold/10 text-trova-gold"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
                collapsed && "justify-center px-0"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              {/* Active indicator line */}
              {isActive && (
                <span className="absolute left-0 top-1/2 h-6 w-0.5 -translate-y-1/2 rounded-r-full bg-trova-gold" />
              )}
              <Icon className="size-5 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-border p-3 space-y-2">
        {/* Theme toggle */}
        <div className={cn("flex", collapsed ? "justify-center" : "px-1")}>
          <ThemeToggle />
        </div>

        {/* Collapse toggle */}
        <div className={cn("flex", collapsed ? "justify-center" : "px-1")}>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeft className="size-5" />
            ) : (
              <PanelLeftClose className="size-5" />
            )}
          </Button>
        </div>

        {/* User info */}
        {user && (
          <Link
            href="/profile"
            className={cn(
              "flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-muted",
              collapsed && "justify-center p-1"
            )}
          >
            <AvatarDisplay
              src={user.avatarUrl}
              name={user.name}
              size="sm"
            />
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {user.name}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  @{user.username}
                </p>
              </div>
            )}
          </Link>
        )}
      </div>
    </aside>
  );
}
