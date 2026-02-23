"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface HeaderProps {
  showBack?: boolean;
  onBack?: () => void;
  unreadNotifications?: number;
  hideOnScroll?: boolean;
  className?: string;
}

export function Header({
  showBack = false,
  onBack,
  unreadNotifications = 0,
  hideOnScroll = false,
  className,
}: HeaderProps) {
  const router = useRouter();
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!hideOnScroll) return;

    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      setHidden(currentScrollY > lastScrollY && currentScrollY > 60);
      lastScrollY = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [hideOnScroll]);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      router.back();
    }
  };

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-30 lg:hidden",
        "glass dark:glass-dark border-b border-border/50",
        "transition-transform duration-300",
        hidden && "-translate-y-full",
        className
      )}
    >
      <div className="flex h-14 items-center justify-between px-4">
        {/* Left: Back button or spacer */}
        <div className="w-10">
          {showBack && (
            <Button
              variant="ghost"
              size="icon"
              onClick={handleBack}
              className="rounded-xl"
              aria-label="Go back"
            >
              <ArrowLeft className="size-5" />
            </Button>
          )}
        </div>

        {/* Center: Logo */}
        <Link href="/" className="flex items-center">
          <span className="text-gradient-gold font-playfair text-xl font-bold">
            Trova
          </span>
        </Link>

        {/* Right: Notifications */}
        <div className="w-10">
          <Link href="/notifications" aria-label="Notifications">
            <Button variant="ghost" size="icon" className="relative rounded-xl" asChild>
              <span>
                <Bell className="size-5" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-trova-error text-[10px] font-bold text-white">
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </span>
                )}
              </span>
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
