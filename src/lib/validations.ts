import { z } from "zod";
import { Category, PostType, Condition } from "@prisma/client";

// ---------------------------------------------------------------------------
// Auth Schemas
// ---------------------------------------------------------------------------

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      "Password must contain uppercase, lowercase, and a number"
    ),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must be at most 30 characters")
    .regex(
      /^[a-zA-Z0-9_]+$/,
      "Username can only contain letters, numbers, and underscores"
    ),
  displayName: z
    .string()
    .min(1, "Display name is required")
    .max(50, "Display name must be at most 50 characters"),
  inviteCode: z
    .string()
    .length(8, "Invite code must be 8 characters")
    .regex(/^[A-Z0-9]+$/, "Invalid invite code format"),
});

export type RegisterInput = z.infer<typeof registerSchema>;

// ---------------------------------------------------------------------------
// Product Schemas
// ---------------------------------------------------------------------------

const categoryValues = Object.values(Category) as [string, ...string[]];
const postTypeValues = Object.values(PostType) as [string, ...string[]];
const conditionValues = Object.values(Condition) as [string, ...string[]];

export const createProductSchema = z.object({
  title: z
    .string()
    .min(3, "Title must be at least 3 characters")
    .max(120, "Title must be at most 120 characters"),
  description: z
    .string()
    .max(2000, "Description must be at most 2000 characters")
    .optional(),
  price: z
    .number()
    .positive("Price must be positive")
    .max(999_999_999, "Price is too large"),
  currency: z.string().length(3, "Currency must be a 3-letter code").default("MXN"),
  category: z.enum(categoryValues) as z.ZodType<Category>,
  postType: z.enum(postTypeValues).default("PRODUCT") as z.ZodType<PostType>,
  condition: (z.enum(conditionValues) as z.ZodType<Condition>).optional(),
  brand: z.string().max(80, "Brand must be at most 80 characters").optional(),
  location: z.string().max(100, "Location must be at most 100 characters").optional(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;

export const updateProductSchema = createProductSchema.partial();

export type UpdateProductInput = z.infer<typeof updateProductSchema>;

// ---------------------------------------------------------------------------
// Message Schemas
// ---------------------------------------------------------------------------

export const createMessageSchema = z.object({
  content: z
    .string()
    .min(1, "Message cannot be empty")
    .max(2000, "Message must be at most 2000 characters"),
  threadId: z.string().min(1, "Thread ID is required"),
  imageUrl: z.string().url("Invalid image URL").optional(),
});

export type CreateMessageInput = z.infer<typeof createMessageSchema>;

// ---------------------------------------------------------------------------
// Transaction Schemas
// ---------------------------------------------------------------------------

export const createOfferSchema = z.object({
  productId: z.string().min(1, "Product ID is required"),
  threadId: z.string().min(1, "Thread ID is required"),
  price: z
    .number()
    .positive("Offer price must be positive")
    .max(999_999_999, "Price is too large"),
  currency: z.string().length(3, "Currency must be a 3-letter code").default("MXN"),
  message: z.string().max(500, "Message must be at most 500 characters").optional(),
});

export type CreateOfferInput = z.infer<typeof createOfferSchema>;

// ---------------------------------------------------------------------------
// Profile Schemas
// ---------------------------------------------------------------------------

export const updateProfileSchema = z.object({
  displayName: z
    .string()
    .min(1, "Display name is required")
    .max(50, "Display name must be at most 50 characters")
    .optional(),
  bio: z.string().max(300, "Bio must be at most 300 characters").optional(),
  location: z.string().max(100, "Location must be at most 100 characters").optional(),
  avatarUrl: z.string().url("Invalid avatar URL").optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

// ---------------------------------------------------------------------------
// Search / Feed Filter Schemas
// ---------------------------------------------------------------------------

export const searchFiltersSchema = z.object({
  query: z.string().max(200).optional(),
  category: (z.enum(categoryValues) as z.ZodType<Category>).optional(),
  postType: (z.enum(postTypeValues) as z.ZodType<PostType>).optional(),
  condition: (z.enum(conditionValues) as z.ZodType<Condition>).optional(),
  minPrice: z.number().min(0).optional(),
  maxPrice: z.number().min(0).optional(),
  sort: z
    .enum(["newest", "oldest", "price_asc", "price_desc", "popular"] as const)
    .default("newest")
    .optional(),
});

export type SearchFiltersInput = z.infer<typeof searchFiltersSchema>;

// ---------------------------------------------------------------------------
// Invite Code Schema
// ---------------------------------------------------------------------------

export const inviteCodeSchema = z.object({
  code: z
    .string()
    .length(8, "Invite code must be 8 characters")
    .regex(/^[A-Z0-9]+$/, "Invalid invite code format"),
});

export type InviteCodeInput = z.infer<typeof inviteCodeSchema>;

// ---------------------------------------------------------------------------
// Pagination Schema
// ---------------------------------------------------------------------------

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationInput = z.infer<typeof paginationSchema>;
