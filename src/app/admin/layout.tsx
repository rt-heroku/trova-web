import type { Metadata } from "next";
import Link from "next/link";
import {
  LayoutDashboard,
  Shield,
  CreditCard,
  Users,
  Ticket,
  Package,
  ArrowRightLeft,
  ScrollText,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

const ADMIN_NAV = [
  { href: "/admin", icon: LayoutDashboard, label: "Overview" },
  { href: "/admin/moderation", icon: Shield, label: "Moderation" },
  { href: "/admin/payments", icon: CreditCard, label: "Payments" },
  { href: "/admin/products", icon: Package, label: "Products" },
  { href: "/admin/transactions", icon: ArrowRightLeft, label: "Transactions" },
  { href: "/admin/users", icon: Users, label: "Users" },
  { href: "/admin/invites", icon: Ticket, label: "Invites" },
  { href: "/admin/audit", icon: ScrollText, label: "Audit" },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-trova-cream/30 dark:bg-trova-black">
      {/* Admin top nav */}
      <header className="sticky top-0 z-20 border-b border-trova-sand/20 bg-trova-white/90 backdrop-blur-sm dark:border-trova-slate/20 dark:bg-trova-charcoal/90">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/admin" className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-trova-gold text-white">
              <Shield className="h-4 w-4" />
            </div>
            <span className="font-playfair text-lg font-semibold text-trova-charcoal dark:text-trova-white">
              Trova Admin
            </span>
          </Link>
          <Link href="/" className="text-sm text-trova-warm-gray hover:text-trova-gold">
            Back to App
          </Link>
        </div>

        {/* Tabs */}
        <div className="mx-auto max-w-6xl overflow-x-auto scrollbar-hide">
          <nav className="flex gap-1 px-4">
            {ADMIN_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex shrink-0 items-center gap-1.5 border-b-2 border-transparent px-3 py-2.5 text-sm font-medium text-trova-warm-gray transition-colors hover:text-trova-charcoal dark:hover:text-trova-cream [&.active]:border-trova-gold [&.active]:text-trova-gold"
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {children}
      </main>
    </div>
  );
}
