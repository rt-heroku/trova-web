import { NextResponse } from "next/server";
import {
  apiResponse,
  apiError,
  getAuthUser,
  ErrorCode,
  withErrorHandler,
} from "@/lib/api-helpers";

const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY;
const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET;
const CLOUDINARY_UPLOAD_PRESET = process.env.CLOUDINARY_UPLOAD_PRESET ?? "trova_uploads";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];

export const POST = withErrorHandler(async (request: Request) => {
  const user = await getAuthUser(request);

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    return apiError(
      ErrorCode.VALIDATION_ERROR,
      "Expected multipart/form-data",
      400
    );
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!file || !(file instanceof Blob)) {
    return apiError(ErrorCode.VALIDATION_ERROR, "No file provided", 400);
  }

  if (file.size > MAX_FILE_SIZE) {
    return apiError(
      ErrorCode.VALIDATION_ERROR,
      "File too large. Maximum size is 10MB",
      400
    );
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    return apiError(
      ErrorCode.VALIDATION_ERROR,
      `Invalid file type. Allowed: ${ALLOWED_TYPES.join(", ")}`,
      400
    );
  }

  // Upload to Cloudinary
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    return apiError(
      ErrorCode.INTERNAL_ERROR,
      "Cloudinary not configured",
      500
    );
  }

  const uploadFormData = new FormData();
  uploadFormData.append("file", file);
  uploadFormData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  uploadFormData.append("folder", `trova/${user.id}`);

  // Create signature for authenticated upload
  const timestamp = Math.floor(Date.now() / 1000).toString();
  uploadFormData.append("timestamp", timestamp);
  uploadFormData.append("api_key", CLOUDINARY_API_KEY);

  // Generate signature
  const paramsToSign = [
    `folder=trova/${user.id}`,
    `timestamp=${timestamp}`,
    `upload_preset=${CLOUDINARY_UPLOAD_PRESET}`,
  ]
    .sort()
    .join("&");

  const encoder = new TextEncoder();
  const data = encoder.encode(paramsToSign + CLOUDINARY_API_SECRET);
  const hashBuffer = await crypto.subtle.digest("SHA-1", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const signature = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");

  uploadFormData.append("signature", signature);

  const cloudinaryResponse = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
    {
      method: "POST",
      body: uploadFormData,
    }
  );

  if (!cloudinaryResponse.ok) {
    const error = await cloudinaryResponse.text();
    console.error("Cloudinary upload failed:", error);
    return apiError(ErrorCode.INTERNAL_ERROR, "Image upload failed", 500);
  }

  const result = await cloudinaryResponse.json();

  // Generate thumbnail URL
  const thumbnailUrl = result.secure_url.replace(
    "/upload/",
    "/upload/c_fill,w_400,h_400,q_auto/"
  );

  return apiResponse(
    {
      url: result.secure_url,
      publicId: result.public_id,
      thumbnailUrl,
      width: result.width,
      height: result.height,
    },
    201
  );
});
