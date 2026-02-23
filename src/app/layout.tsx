import type { Metadata, Viewport } from "next";
import { Playfair_Display, Manrope } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { Providers } from "./providers";
import "./globals.css";

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair-display",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Trova \u2014 Where Trust Meets Luxury",
    template: "%s | Trova",
  },
  description:
    "Your trusted circle for extraordinary finds. An invitation-only luxury goods marketplace.",
  keywords: [
    "luxury",
    "marketplace",
    "watches",
    "handbags",
    "jewelry",
    "trusted",
    "invitation-only",
  ],
  authors: [{ name: "Trova" }],
  creator: "Trova",
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Trova",
    title: "Trova \u2014 Where Trust Meets Luxury",
    description:
      "Your trusted circle for extraordinary finds. An invitation-only luxury goods marketplace.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Trova \u2014 Where Trust Meets Luxury",
    description:
      "Your trusted circle for extraordinary finds. An invitation-only luxury goods marketplace.",
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAFAF8" },
    { media: "(prefers-color-scheme: dark)", color: "#0D0D0D" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${playfairDisplay.variable} ${manrope.variable} font-sans antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <TooltipProvider delayDuration={300}>
            <Providers>{children}</Providers>
          </TooltipProvider>
          <Toaster position="top-center" richColors />
        </ThemeProvider>
      </body>
    </html>
  );
}
