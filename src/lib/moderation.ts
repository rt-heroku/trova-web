import { moderate } from "@/lib/ai";
import type { ContactDetectionResult, ModerationResult } from "@/types";

// ---------------------------------------------------------------------------
// Contact Info Detection Patterns
// ---------------------------------------------------------------------------

const PHONE_PATTERNS = [
  // International format: +52 55 1234 5678, +1-555-123-4567
  /\+?\d{1,3}[\s.-]?\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4}/g,
  // Mexican format: 55 1234 5678, (55) 1234-5678
  /\(?\d{2,3}\)?[\s.-]?\d{4}[\s.-]?\d{4}/g,
  // US format: 555-123-4567, (555) 123-4567
  /\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g,
  // Written-out attempts: five five five...
  /(?:zero|one|two|three|four|five|six|seven|eight|nine)(?:\s+(?:zero|one|two|three|four|five|six|seven|eight|nine)){6,}/gi,
];

const EMAIL_PATTERN =
  /[a-zA-Z0-9._%+-]+\s*@\s*[a-zA-Z0-9.-]+\s*\.\s*[a-zA-Z]{2,}/g;

const URL_PATTERNS = [
  // Standard URLs
  /https?:\/\/[^\s<>"{}|\\^`[\]]+/gi,
  // www URLs
  /www\.[^\s<>"{}|\\^`[\]]+/gi,
  // Domain-like patterns: something.com, something.mx
  /[a-zA-Z0-9-]+\.(com|net|org|mx|io|co|me|info|xyz|app)\b/gi,
];

const SOCIAL_MEDIA_PATTERNS = [
  // @username mentions (Instagram, Twitter, etc.)
  /@[a-zA-Z0-9_.]{3,30}\b/g,
  // Platform names with handles
  /(?:instagram|ig|insta|whatsapp|wa|telegram|tg|facebook|fb|twitter|tiktok|snapchat|snap|signal|line)\s*[:@]?\s*[a-zA-Z0-9_.@]{2,30}/gi,
  // "find me on", "add me on", "DM me on"
  /(?:find|add|dm|message|contact|hit|reach)\s+(?:me|us)\s+(?:on|at|via)\s+\w+/gi,
  // WhatsApp / Telegram number references
  /(?:whatsapp|wa|telegram|tg)\s*[:.]?\s*\+?\d[\d\s.-]{6,}/gi,
];

// ---------------------------------------------------------------------------
// Detection Functions
// ---------------------------------------------------------------------------

/**
 * Detect contact information in text using regex patterns.
 */
export function detectContactInfo(text: string): ContactDetectionResult {
  const matches = new Set<string>();

  // Check each pattern category
  for (const pattern of PHONE_PATTERNS) {
    const phoneMatches = text.matchAll(new RegExp(pattern.source, pattern.flags));
    for (const m of phoneMatches) {
      if (m[0].replace(/\D/g, "").length >= 7) {
        matches.add(m[0].trim());
      }
    }
  }

  const emailMatches = text.matchAll(new RegExp(EMAIL_PATTERN.source, EMAIL_PATTERN.flags));
  for (const m of emailMatches) {
    matches.add(m[0].trim());
  }

  for (const pattern of URL_PATTERNS) {
    const urlMatches = text.matchAll(new RegExp(pattern.source, pattern.flags));
    for (const m of urlMatches) {
      matches.add(m[0].trim());
    }
  }

  for (const pattern of SOCIAL_MEDIA_PATTERNS) {
    const socialMatches = text.matchAll(new RegExp(pattern.source, pattern.flags));
    for (const m of socialMatches) {
      matches.add(m[0].trim());
    }
  }

  const matchArray = Array.from(matches);

  return {
    hasContactInfo: matchArray.length > 0,
    matches: matchArray,
    redactedText: matchArray.length > 0 ? redactText(text) : text,
  };
}

/**
 * Replace detected contact information with [redacted].
 */
export function redactText(text: string): string {
  let result = text;

  // Redact in order: URLs first, then emails, phones, social
  for (const pattern of URL_PATTERNS) {
    result = result.replace(new RegExp(pattern.source, pattern.flags), "[redacted]");
  }

  result = result.replace(new RegExp(EMAIL_PATTERN.source, EMAIL_PATTERN.flags), "[redacted]");

  for (const pattern of PHONE_PATTERNS) {
    result = result.replace(new RegExp(pattern.source, pattern.flags), (match) => {
      if (match.replace(/\D/g, "").length >= 7) return "[redacted]";
      return match;
    });
  }

  for (const pattern of SOCIAL_MEDIA_PATTERNS) {
    result = result.replace(new RegExp(pattern.source, pattern.flags), "[redacted]");
  }

  // Collapse multiple consecutive [redacted] markers
  result = result.replace(/(\[redacted\]\s*){2,}/g, "[redacted] ");

  return result.trim();
}

// ---------------------------------------------------------------------------
// Moderation Pipelines
// ---------------------------------------------------------------------------

/**
 * Moderate a user message using both regex and AI-based checks.
 */
export async function moderateMessage(text: string): Promise<ModerationResult> {
  // Step 1: Regex-based contact info detection
  const contactResult = detectContactInfo(text);
  let redactedContent = contactResult.redactedText;
  let flagReason: string | undefined;

  if (contactResult.hasContactInfo) {
    flagReason = `Contact info detected: ${contactResult.matches.join(", ")}`;
  }

  // Step 2: AI-based moderation on the original text
  const aiResult = await moderate(text);

  if (!aiResult.safe) {
    flagReason = flagReason
      ? `${flagReason}; AI flag: ${aiResult.reason}`
      : `AI flag: ${aiResult.reason}`;
  }

  // If contact info found, use the redacted version as the content
  // If AI flagged but no contact info, still allow but flag
  const safe = !flagReason;

  return {
    safe,
    redactedContent: contactResult.hasContactInfo ? redactedContent : text,
    originalContent: text,
    flagReason,
  };
}

/**
 * Moderate a product listing (title and description).
 * Checks for scams, inappropriate content, and prohibited items.
 */
export async function moderateProduct(
  title: string,
  description?: string
): Promise<ModerationResult> {
  const combinedText = description ? `${title}\n\n${description}` : title;

  // Check description for contact info
  const contactResult = detectContactInfo(combinedText);
  let flagReason: string | undefined;

  if (contactResult.hasContactInfo) {
    flagReason = `Contact info in listing: ${contactResult.matches.join(", ")}`;
  }

  // AI moderation for scams, prohibited items, etc.
  const aiResult = await moderate(combinedText);

  if (!aiResult.safe) {
    flagReason = flagReason
      ? `${flagReason}; AI flag: ${aiResult.reason}`
      : `AI flag: ${aiResult.reason}`;
  }

  const safe = !flagReason;

  return {
    safe,
    redactedContent: contactResult.hasContactInfo
      ? contactResult.redactedText
      : combinedText,
    originalContent: combinedText,
    flagReason,
  };
}
