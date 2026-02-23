import type {
  User as PrismaUser,
  Product as PrismaProduct,
  ProductImage as PrismaProductImage,
  MessageThread as PrismaMessageThread,
  Message as PrismaMessage,
  Transaction as PrismaTransaction,
  TransactionStatusLog as PrismaTransactionStatusLog,
  Friendship as PrismaFriendship,
  FriendRequest as PrismaFriendRequest,
  Notification as PrismaNotification,
  Like as PrismaLike,
  Bookmark as PrismaBookmark,
  InviteCode as PrismaInviteCode,
  ModerationAction as PrismaModerationAction,
} from "@prisma/client";

// Re-export all Prisma enums for convenience
export {
  Role,
  Category,
  PostType,
  Condition,
  ProductStatus,
  FriendRequestStatus,
  MessageType,
  TransactionStatus,
  ModerationTargetType,
} from "@prisma/client";

// Re-export Prisma types that are used directly
export type {
  PrismaUser,
  PrismaProduct,
  PrismaProductImage,
  PrismaMessageThread,
  PrismaMessage,
  PrismaTransaction,
  PrismaTransactionStatusLog,
  PrismaFriendship,
  PrismaFriendRequest,
  PrismaNotification,
  PrismaLike,
  PrismaBookmark,
  PrismaInviteCode,
  PrismaModerationAction,
};

// ---------------------------------------------------------------------------
// API Response Envelope
// ---------------------------------------------------------------------------

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: Pagination;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ---------------------------------------------------------------------------
// User Types
// ---------------------------------------------------------------------------

/** Safe public user info (no email, no sensitive fields). */
export interface PublicUser {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  avatarType: string;
  bio: string | null;
  trustScore: number;
  createdAt: Date;
}

/** Full user info for the authenticated user's own profile. */
export interface PrivateUser extends PublicUser {
  email: string;
  role: PrismaUser["role"];
  isActive: boolean;
  updatedAt: Date;
}

/** Extended user profile with social counts. */
export interface UserProfile extends PublicUser {
  friendCount: number;
  productCount: number;
  completedTransactions: number;
  trustLevel: TrustLevel;
  isFriend: boolean;
  hasPendingRequest: boolean;
}

export type TrustLevel = "platinum" | "gold" | "silver" | "bronze" | "new";

// ---------------------------------------------------------------------------
// Product Types
// ---------------------------------------------------------------------------

/** Minimal product data for feed cards. */
export interface ProductCard {
  id: string;
  title: string;
  price: string; // serialized Decimal
  currency: string;
  category: PrismaProduct["category"];
  postType: PrismaProduct["postType"];
  condition: PrismaProduct["condition"];
  status: PrismaProduct["status"];
  location: string | null;
  createdAt: Date;
  thumbnailUrl: string | null;
  likeCount: number;
  isLiked: boolean;
  isBookmarked: boolean;
  user: PublicUser;
}

/** Full product detail including all images. */
export interface ProductDetail extends ProductCard {
  description: string | null;
  brand: string | null;
  viewCount: number;
  updatedAt: Date;
  images: ProductImageData[];
  bookmarkCount: number;
}

export interface ProductImageData {
  id: string;
  url: string;
  thumbnailUrl: string | null;
  sortOrder: number;
  width: number | null;
  height: number | null;
}

export interface CreateProductInput {
  title: string;
  description?: string;
  price: number;
  currency: string;
  category: PrismaProduct["category"];
  postType: PrismaProduct["postType"];
  condition?: PrismaProduct["condition"];
  brand?: string;
  location?: string;
  images?: File[];
}

export interface UpdateProductInput extends Partial<CreateProductInput> {
  removeImageIds?: string[];
}

// ---------------------------------------------------------------------------
// Feed Types
// ---------------------------------------------------------------------------

export interface FeedItem extends ProductCard {
  feedScore?: number;
}

export interface FeedFilters {
  query?: string;
  category?: PrismaProduct["category"];
  postType?: PrismaProduct["postType"];
  condition?: PrismaProduct["condition"];
  minPrice?: number;
  maxPrice?: number;
  sort?: FeedSort;
}

export type FeedSort = "newest" | "oldest" | "price_asc" | "price_desc" | "popular";

export interface FeedResponse {
  items: FeedItem[];
  pagination: Pagination;
}

// ---------------------------------------------------------------------------
// Message Types
// ---------------------------------------------------------------------------

export interface Thread {
  id: string;
  productId: string;
  productTitle: string;
  productThumbnail: string | null;
  otherUser: PublicUser;
  lastMessage: MessagePreview | null;
  unreadCount: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface MessagePreview {
  id: string;
  content: string;
  senderId: string;
  createdAt: Date;
}

export interface Message {
  id: string;
  threadId: string;
  senderId: string;
  content: string;
  imageUrl: string | null;
  messageType: PrismaMessage["messageType"];
  isFlagged: boolean;
  createdAt: Date;
}

export interface CreateMessageInput {
  content: string;
  threadId: string;
  imageUrl?: string;
}

// ---------------------------------------------------------------------------
// Transaction Types
// ---------------------------------------------------------------------------

export interface TransactionSummary {
  id: string;
  productId: string;
  productTitle: string;
  productThumbnail: string | null;
  otherUser: PublicUser;
  offeredPrice: string;
  agreedPrice: string | null;
  currency: string;
  status: PrismaTransaction["status"];
  createdAt: Date;
  updatedAt: Date;
}

export interface TransactionWithDetails extends TransactionSummary {
  threadId: string;
  buyer: PublicUser;
  seller: PublicUser;
  paymentProofUrl: string | null;
  paymentRef: string | null;
  trackingNumber: string | null;
  shippingMethod: string | null;
  cancelReason: string | null;
  statusLogs: TransactionStatusLogEntry[];
}

export interface TransactionStatusLogEntry {
  id: string;
  fromStatus: string;
  toStatus: string;
  changedBy: string;
  note: string | null;
  createdAt: Date;
}

export interface CreateOfferInput {
  productId: string;
  threadId: string;
  price: number;
  currency: string;
  message?: string;
}

// ---------------------------------------------------------------------------
// Social Types
// ---------------------------------------------------------------------------

export interface FriendRequestData {
  id: string;
  sender: PublicUser;
  receiver: PublicUser;
  status: PrismaFriendRequest["status"];
  createdAt: Date;
}

export interface FriendshipData {
  id: string;
  friend: PublicUser;
  createdAt: Date;
}

// ---------------------------------------------------------------------------
// Notification Types
// ---------------------------------------------------------------------------

export type NotificationType =
  | "friend_request"
  | "friend_accepted"
  | "new_message"
  | "offer_received"
  | "offer_accepted"
  | "offer_declined"
  | "transaction_update"
  | "product_liked"
  | "product_sold"
  | "system";

export interface NotificationData {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  isRead: boolean;
  createdAt: Date;
}

// ---------------------------------------------------------------------------
// Cloudinary Types
// ---------------------------------------------------------------------------

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  thumbnailUrl: string;
}

export interface ImageTransformOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: "auto" | "webp" | "avif" | "jpg" | "png";
  crop?: "fill" | "fit" | "limit" | "scale";
}

// ---------------------------------------------------------------------------
// AI / Moderation Types
// ---------------------------------------------------------------------------

export interface ModerationResult {
  safe: boolean;
  redactedContent: string;
  originalContent: string;
  flagReason?: string;
}

export interface ContactDetectionResult {
  hasContactInfo: boolean;
  matches: string[];
  redactedText: string;
}

export interface ChatCompletionOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}
