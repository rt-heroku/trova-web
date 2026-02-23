"use client";

import { useState, useRef, useCallback, type DragEvent, type ChangeEvent } from "react";
import { Upload, X, ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface UploadedImage {
  id: string;
  file: File;
  preview: string;
  progress: number;
}

interface ImageUploadProps {
  maxFiles?: number;
  maxSizeMB?: number;
  acceptedTypes?: string[];
  onFilesChange: (files: File[]) => void;
  className?: string;
}

const DEFAULT_ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const DEFAULT_MAX_SIZE_MB = 10;

export function ImageUpload({
  maxFiles = 10,
  maxSizeMB = DEFAULT_MAX_SIZE_MB,
  acceptedTypes = DEFAULT_ACCEPTED_TYPES,
  onFilesChange,
  className,
}: ImageUploadProps) {
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const maxSizeBytes = maxSizeMB * 1024 * 1024;

  const validateFile = useCallback(
    (file: File): string | null => {
      if (!acceptedTypes.includes(file.type)) {
        return `${file.name}: File type not supported. Use JPEG, PNG, or WebP.`;
      }
      if (file.size > maxSizeBytes) {
        return `${file.name}: File exceeds ${maxSizeMB}MB limit.`;
      }
      return null;
    },
    [acceptedTypes, maxSizeBytes, maxSizeMB]
  );

  const addFiles = useCallback(
    (files: FileList | File[]) => {
      const fileArray = Array.from(files);
      setError(null);

      const remaining = maxFiles - images.length;
      if (remaining <= 0) {
        setError(`Maximum ${maxFiles} images allowed.`);
        return;
      }

      const toAdd = fileArray.slice(0, remaining);
      const validationErrors: string[] = [];

      const validFiles: UploadedImage[] = [];
      for (const file of toAdd) {
        const err = validateFile(file);
        if (err) {
          validationErrors.push(err);
        } else {
          validFiles.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            file,
            preview: URL.createObjectURL(file),
            progress: 100,
          });
        }
      }

      if (validationErrors.length > 0) {
        setError(validationErrors[0] ?? null);
      }

      if (validFiles.length > 0) {
        const updated = [...images, ...validFiles];
        setImages(updated);
        onFilesChange(updated.map((img) => img.file));
      }
    },
    [images, maxFiles, onFilesChange, validateFile]
  );

  const removeImage = useCallback(
    (id: string) => {
      const target = images.find((img) => img.id === id);
      if (target) URL.revokeObjectURL(target.preview);

      const updated = images.filter((img) => img.id !== id);
      setImages(updated);
      onFilesChange(updated.map((img) => img.file));
      setError(null);
    },
    [images, onFilesChange]
  );

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files) addFiles(e.dataTransfer.files);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) addFiles(e.target.files);
    e.target.value = "";
  };

  return (
    <div className={cn("space-y-3", className)}>
      {/* Drop zone */}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 transition-colors",
          isDragOver
            ? "border-trova-gold bg-trova-gold/5"
            : "border-border hover:border-trova-gold/50 hover:bg-muted/50"
        )}
      >
        <Upload className="mb-2 size-8 text-muted-foreground" />
        <p className="text-sm font-medium text-foreground">
          Drag and drop or click to browse
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          JPEG, PNG, WebP up to {maxSizeMB}MB
        </p>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept={acceptedTypes.join(",")}
        multiple
        onChange={handleInputChange}
        className="hidden"
      />

      {/* Error message */}
      {error && (
        <p className="text-xs text-trova-error">{error}</p>
      )}

      {/* Preview grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {images.map((img) => (
            <div
              key={img.id}
              className="group relative aspect-square overflow-hidden rounded-xl bg-muted"
            >
              <img
                src={img.preview}
                alt="Upload preview"
                className="size-full object-cover"
              />
              {/* Progress overlay */}
              {img.progress < 100 && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                  <div className="h-1 w-3/4 overflow-hidden rounded-full bg-white/30">
                    <div
                      className="h-full rounded-full bg-trova-gold transition-all"
                      style={{ width: `${img.progress}%` }}
                    />
                  </div>
                </div>
              )}
              {/* Remove button */}
              <button
                type="button"
                onClick={() => removeImage(img.id)}
                className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
                aria-label="Remove image"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))}

          {/* Add more slot */}
          {images.length < maxFiles && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex aspect-square items-center justify-center rounded-xl border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-trova-gold/50 hover:text-trova-gold"
            >
              <ImageIcon className="size-6" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
