import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ---------------------------------------------------------------------------
// Currency Formatting
// ---------------------------------------------------------------------------

const currencyFormatters = new Map<string, Intl.NumberFormat>();

function getCurrencyFormatter(currency: string): Intl.NumberFormat {
  let formatter = currencyFormatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
    currencyFormatters.set(currency, formatter);
  }
  return formatter;
}

/**
 * Format a price amount with currency symbol.
 * @example formatPrice(12500, "MXN") => "MX$12,500"
 * @example formatPrice(999.99, "USD") => "$999.99"
 */
export function formatPrice(amount: number | string, currency = "MXN"): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(num)) return `${currency} 0`;
  return getCurrencyFormatter(currency).format(num);
}

// ---------------------------------------------------------------------------
// Relative Time
// ---------------------------------------------------------------------------

const MINUTE = 60;
const HOUR = MINUTE * 60;
const DAY = HOUR * 24;
const WEEK = DAY * 7;
const MONTH = DAY * 30;
const YEAR = DAY * 365;

/**
 * Format a date as relative time.
 * @example formatRelativeTime(new Date(Date.now() - 7200000)) => "2h ago"
 */
export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const now = Date.now();
  const diffSeconds = Math.floor((now - d.getTime()) / 1000);

  if (diffSeconds < 0) return "just now";
  if (diffSeconds < MINUTE) return "just now";
  if (diffSeconds < HOUR) return `${Math.floor(diffSeconds / MINUTE)}m ago`;
  if (diffSeconds < DAY) return `${Math.floor(diffSeconds / HOUR)}h ago`;
  if (diffSeconds < WEEK) return `${Math.floor(diffSeconds / DAY)}d ago`;
  if (diffSeconds < MONTH) return `${Math.floor(diffSeconds / WEEK)}w ago`;
  if (diffSeconds < YEAR) return `${Math.floor(diffSeconds / MONTH)}mo ago`;
  return `${Math.floor(diffSeconds / YEAR)}y ago`;
}

// ---------------------------------------------------------------------------
// Invite Code Generator
// ---------------------------------------------------------------------------

const INVITE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous chars

/**
 * Generate a random 8-character alphanumeric invite code.
 */
export function generateInviteCode(): string {
  let code = "";
  const array = new Uint8Array(8);
  crypto.getRandomValues(array);
  for (let i = 0; i < 8; i++) {
    code += INVITE_CHARS[array[i] % INVITE_CHARS.length];
  }
  return code;
}

// ---------------------------------------------------------------------------
// Text Utilities
// ---------------------------------------------------------------------------

/**
 * Truncate text with ellipsis.
 * @example truncateText("Hello world", 5) => "Hello..."
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd() + "...";
}

/**
 * Get initials from a name (up to 2 characters).
 * @example getInitials("Roberto Torres") => "RT"
 * @example getInitials("madonna") => "MA"
 */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Convert text to a URL-safe slug.
 * @example slugify("Hello World!") => "hello-world"
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove diacritics
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

// ---------------------------------------------------------------------------
// Debounce
// ---------------------------------------------------------------------------

/**
 * Standard debounce function.
 * @example const debouncedSearch = debounce((q: string) => search(q), 300)
 */
export function debounce<T extends (...args: Parameters<T>) => void>(
  fn: T,
  ms: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), ms);
  };
}
