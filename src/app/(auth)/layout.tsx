import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Welcome to Trova",
  description: "Sign in or create your account to access the luxury marketplace.",
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-trova-cream dark:bg-trova-black px-4 py-8">
      {/* Decorative gold gradient accent */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-1/2 -right-1/2 h-full w-full rounded-full bg-trova-gold/5 blur-3xl" />
        <div className="absolute -bottom-1/2 -left-1/2 h-full w-full rounded-full bg-trova-gold/5 blur-3xl" />
      </div>

      {/* Logo */}
      <div className="relative z-10 mb-8 text-center">
        <h1 className="font-playfair text-3xl font-bold tracking-tight text-trova-charcoal dark:text-trova-white">
          Trova
        </h1>
        <p className="mt-1 text-sm text-trova-warm-gray">
          Where Trust Meets Luxury
        </p>
      </div>

      {/* Auth card */}
      <div className="relative z-10 w-full max-w-md">
        <div className="rounded-2xl border border-trova-sand/30 bg-trova-white/80 p-6 shadow-lg backdrop-blur-sm dark:border-trova-slate/30 dark:bg-trova-charcoal/80 sm:p-8">
          {children}
        </div>
      </div>

      {/* Footer */}
      <p className="relative z-10 mt-8 text-center text-xs text-trova-warm-gray">
        &copy; {new Date().getFullYear()} Trova. Invitation only.
      </p>
    </div>
  );
}
