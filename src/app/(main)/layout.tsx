import type { Metadata } from "next";
import { AppShell } from "@/components/navigation/app-shell";

export const metadata: Metadata = {
  title: {
    default: "Trova",
    template: "%s | Trova",
  },
};

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
