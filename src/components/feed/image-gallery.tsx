"use client";

import { useState, useRef, useCallback, type TouchEvent } from "react";
import Image from "next/image";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";

type ImageInput = string | { url: string; alt?: string };

interface ImageGalleryProps {
  images: ImageInput[];
  alt?: string;
  aspectRatio?: string;
  className?: string;
}

function resolveUrl(img: ImageInput): string {
  return typeof img === "string" ? img : img.url;
}

function resolveAlt(img: ImageInput, fallback: string, index: number): string {
  if (typeof img === "string") return `${fallback} ${index + 1}`;
  return img.alt ?? `${fallback} ${index + 1}`;
}

export function ImageGallery({
  images,
  alt = "Product image",
  aspectRatio = "aspect-[4/3]",
  className,
}: ImageGalleryProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const touchStartX = useRef(0);
  const touchEndX = useRef(0);

  const goTo = useCallback(
    (index: number) => {
      if (index < 0) setCurrentIndex(images.length - 1);
      else if (index >= images.length) setCurrentIndex(0);
      else setCurrentIndex(index);
    },
    [images.length]
  );

  const handleTouchStart = (e: TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? 0;
  };

  const handleTouchMove = (e: TouchEvent) => {
    touchEndX.current = e.touches[0]?.clientX ?? 0;
  };

  const handleTouchEnd = () => {
    const diff = touchStartX.current - touchEndX.current;
    const minSwipe = 50;

    if (Math.abs(diff) > minSwipe) {
      if (diff > 0) goTo(currentIndex + 1);
      else goTo(currentIndex - 1);
    }
  };

  if (images.length === 0) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-muted",
          aspectRatio,
          className
        )}
      >
        <span className="text-sm text-muted-foreground">No images</span>
      </div>
    );
  }

  return (
    <>
      {/* Inline gallery */}
      <div
        className={cn("relative overflow-hidden", aspectRatio, className)}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <button
          type="button"
          onClick={() => setIsFullscreen(true)}
          className="block size-full cursor-zoom-in"
          aria-label="View fullscreen"
        >
          <Image
            src={images[currentIndex] ? resolveUrl(images[currentIndex]) : ""}
            alt={images[currentIndex] ? resolveAlt(images[currentIndex], alt, currentIndex) : alt}
            fill
            className="object-cover"
            sizes="(max-width: 1024px) 100vw, 600px"
          />
        </button>

        {/* Arrow navigation (desktop) */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => goTo(currentIndex - 1)}
              className="absolute left-2 top-1/2 hidden -translate-y-1/2 items-center justify-center rounded-full bg-black/40 p-1.5 text-white backdrop-blur-sm transition-opacity hover:bg-black/60 sm:flex"
              aria-label="Previous image"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => goTo(currentIndex + 1)}
              className="absolute right-2 top-1/2 hidden -translate-y-1/2 items-center justify-center rounded-full bg-black/40 p-1.5 text-white backdrop-blur-sm transition-opacity hover:bg-black/60 sm:flex"
              aria-label="Next image"
            >
              <ChevronRight className="size-4" />
            </button>
          </>
        )}

        {/* Dot indicators */}
        {images.length > 1 && (
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setCurrentIndex(i);
                }}
                className={cn(
                  "size-1.5 rounded-full transition-all",
                  i === currentIndex
                    ? "w-4 bg-white"
                    : "bg-white/50 hover:bg-white/70"
                )}
                aria-label={`Go to image ${i + 1}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Fullscreen overlay */}
      <AnimatePresence>
        {isFullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="absolute top-4 right-4 z-10 rounded-full bg-white/10 p-2 text-white backdrop-blur-sm transition-colors hover:bg-white/20"
              aria-label="Close fullscreen"
            >
              <X className="size-5" />
            </button>

            <Image
              src={images[currentIndex] ? resolveUrl(images[currentIndex]) : ""}
              alt={images[currentIndex] ? resolveAlt(images[currentIndex], alt, currentIndex) : alt}
              fill
              className="object-contain"
              sizes="100vw"
            />

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => goTo(currentIndex - 1)}
                  className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="size-6" />
                </button>
                <button
                  type="button"
                  onClick={() => goTo(currentIndex + 1)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                  aria-label="Next image"
                >
                  <ChevronRight className="size-6" />
                </button>
              </>
            )}

            {/* Dots */}
            {images.length > 1 && (
              <div className="absolute bottom-8 left-1/2 flex -translate-x-1/2 gap-2">
                {images.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setCurrentIndex(i)}
                    className={cn(
                      "size-2 rounded-full transition-all",
                      i === currentIndex
                        ? "w-6 bg-white"
                        : "bg-white/40 hover:bg-white/60"
                    )}
                    aria-label={`Go to image ${i + 1}`}
                  />
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
