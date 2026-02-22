import type { CloudinaryUploadResult, ImageTransformOptions } from "@/types";

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME!;
const API_KEY = process.env.CLOUDINARY_API_KEY!;
const API_SECRET = process.env.CLOUDINARY_API_SECRET!;

const UPLOAD_PRESET = "trova_unsigned";
const BASE_URL = `https://res.cloudinary.com/${CLOUD_NAME}/image/upload`;

// ---------------------------------------------------------------------------
// Image Size Presets
// ---------------------------------------------------------------------------

export const PRODUCT_IMAGE_SIZES = {
  thumbnail: { width: 300, height: 300, crop: "fill" as const },
  medium: { width: 600, height: 600, crop: "fill" as const },
  large: { width: 1200, height: 1200, crop: "fit" as const },
} as const;

export const AVATAR_SIZES = {
  small: { width: 64, height: 64, crop: "fill" as const },
  medium: { width: 128, height: 128, crop: "fill" as const },
  large: { width: 256, height: 256, crop: "fill" as const },
} as const;

// ---------------------------------------------------------------------------
// Transform URL Helper
// ---------------------------------------------------------------------------

/**
 * Build a Cloudinary transformation URL from a public ID or existing URL.
 *
 * @example
 * transformUrl("products/abc123", { width: 300, height: 300, crop: "fill" })
 * // => "https://res.cloudinary.com/CLOUD/image/upload/c_fill,w_300,h_300,q_auto,f_auto/products/abc123"
 */
export function transformUrl(
  publicIdOrUrl: string,
  options: ImageTransformOptions = {}
): string {
  const {
    width,
    height,
    quality = "auto",
    format = "auto",
    crop = "fill",
  } = options;

  // If it's already a full URL, extract the public ID
  let publicId = publicIdOrUrl;
  if (publicIdOrUrl.startsWith("http")) {
    const match = publicIdOrUrl.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.\w+)?$/);
    if (match) {
      publicId = match[1];
    }
  }

  const transforms: string[] = [];
  if (crop) transforms.push(`c_${crop}`);
  if (width) transforms.push(`w_${width}`);
  if (height) transforms.push(`h_${height}`);
  transforms.push(`q_${quality}`);
  transforms.push(`f_${format}`);

  return `${BASE_URL}/${transforms.join(",")}/${publicId}`;
}

/**
 * Get a product thumbnail URL (300x300 fill).
 */
export function getProductThumbnail(publicIdOrUrl: string): string {
  return transformUrl(publicIdOrUrl, PRODUCT_IMAGE_SIZES.thumbnail);
}

/**
 * Get an avatar URL at a given size.
 */
export function getAvatarUrl(
  publicIdOrUrl: string,
  size: keyof typeof AVATAR_SIZES = "medium"
): string {
  return transformUrl(publicIdOrUrl, AVATAR_SIZES[size]);
}

// ---------------------------------------------------------------------------
// Upload (Client-side, unsigned)
// ---------------------------------------------------------------------------

/**
 * Upload a file to Cloudinary using an unsigned upload preset.
 * Intended for client-side use (browser FormData upload).
 */
export async function uploadImage(
  file: File,
  folder = "products"
): Promise<CloudinaryUploadResult> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);
  formData.append("folder", `trova/${folder}`);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const errorMessage =
      errorBody && typeof errorBody === "object" && "error" in errorBody
        ? String((errorBody as { error: { message?: string } }).error?.message ?? "Unknown error")
        : `Upload failed with status ${response.status}`;
    throw new Error(errorMessage);
  }

  const data = await response.json();

  return {
    url: data.secure_url as string,
    publicId: data.public_id as string,
    thumbnailUrl: transformUrl(data.public_id as string, PRODUCT_IMAGE_SIZES.thumbnail),
  };
}

// ---------------------------------------------------------------------------
// Delete (Server-side, requires API secret)
// ---------------------------------------------------------------------------

/**
 * Delete an image from Cloudinary by public ID.
 * Must be called server-side (API route / Server Action) since it needs the API secret.
 */
export async function deleteImage(publicId: string): Promise<boolean> {
  const timestamp = Math.floor(Date.now() / 1000);
  const signatureString = `public_id=${publicId}&timestamp=${timestamp}${API_SECRET}`;

  // Use SubtleCrypto for SHA-1 signature
  const encoder = new TextEncoder();
  const data = encoder.encode(signatureString);
  const hashBuffer = await crypto.subtle.digest("SHA-1", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const signature = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");

  const formData = new FormData();
  formData.append("public_id", publicId);
  formData.append("timestamp", timestamp.toString());
  formData.append("api_key", API_KEY);
  formData.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/destroy`,
    {
      method: "POST",
      body: formData,
    }
  );

  if (!response.ok) {
    console.error("Cloudinary delete failed:", response.status);
    return false;
  }

  const result = await response.json();
  return result.result === "ok";
}
