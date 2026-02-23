"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Loader2,
  ShoppingBag,
  Search,
  BadgeDollarSign,
  Watch,
  Car,
  Ship,
  Key,
  Gem,
  Palette,
  Wrench,
  Camera,
  X,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import Image from "next/image";

const createProductSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(100),
  description: z.string().max(2000).optional(),
  price: z.string().min(1, "Price is required").refine((v) => !isNaN(Number(v)) && Number(v) > 0, "Must be a positive number"),
  currency: z.string(),
  category: z.string().min(1, "Please select a category"),
  postType: z.string().min(1, "Please select a post type"),
  condition: z.string().optional(),
  brand: z.string().max(100).optional(),
  location: z.string().max(100).optional(),
});

type CreateProductForm = z.infer<typeof createProductSchema>;

const POST_TYPES = [
  { value: "PRODUCT", label: "For Sale", icon: ShoppingBag, description: "Sell an item", color: "text-trova-success" },
  { value: "FAVOR", label: "Looking For", icon: Search, description: "Request an item", color: "text-trova-blue" },
  { value: "FINDER_FEE", label: "Finder Fee", icon: BadgeDollarSign, description: "Reward for finding", color: "text-trova-gold" },
];

const CATEGORIES = [
  { value: "WATCHES", label: "Watches", icon: Watch },
  { value: "HANDBAGS", label: "Handbags", icon: ShoppingBag },
  { value: "CARS", label: "Cars", icon: Car },
  { value: "BOATS", label: "Boats", icon: Ship },
  { value: "RENTALS", label: "Rentals", icon: Key },
  { value: "JEWELRY", label: "Jewelry", icon: Gem },
  { value: "ART", label: "Art", icon: Palette },
  { value: "SERVICES", label: "Services", icon: Wrench },
];

const CONDITIONS = [
  { value: "NEW", label: "New" },
  { value: "LIKE_NEW", label: "Like New" },
  { value: "EXCELLENT", label: "Excellent" },
  { value: "GOOD", label: "Good" },
  { value: "FAIR", label: "Fair" },
];

export default function CreateListingPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [images, setImages] = useState<{ file: File; preview: string }[]>([]);
  const [selectedPostType, setSelectedPostType] = useState<string>("");

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreateProductForm>({
    resolver: zodResolver(createProductSchema),
    defaultValues: { currency: "MXN", postType: "", category: "" },
  });

  const postType = watch("postType");
  const category = watch("category");

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const newImages = files.slice(0, 6 - images.length).map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setImages((prev) => [...prev, ...newImages]);
  };

  const removeImage = (index: number) => {
    setImages((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  async function onSubmit(data: CreateProductForm) {
    if (images.length === 0) {
      toast.error("Please add at least one photo");
      return;
    }

    setIsSubmitting(true);
    try {
      // Upload images first
      const uploadedImages = [];
      for (const img of images) {
        const formData = new FormData();
        formData.append("file", img.file);
        const uploadRes = await fetch("/api/upload", { method: "POST", body: formData });
        const uploadData = await uploadRes.json();
        if (uploadData.success) {
          uploadedImages.push(uploadData.data);
        }
      }

      // Create product
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          price: Number(data.price),
          images: uploadedImages,
        }),
      });

      const result = await res.json();
      if (result.success) {
        toast.success("Listing created!");
        router.push(`/product/${result.data.id}`);
      } else {
        toast.error(result.error?.message ?? "Failed to create listing");
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      <h1 className="mb-6 font-playfair text-2xl font-bold text-trova-charcoal dark:text-trova-white">
        Create Listing
      </h1>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Post Type Selection */}
        <div>
          <Label className="mb-3 block text-sm font-semibold">What type of post?</Label>
          <div className="grid grid-cols-3 gap-2">
            {POST_TYPES.map((pt) => {
              const Icon = pt.icon;
              const isSelected = postType === pt.value;
              return (
                <button
                  key={pt.value}
                  type="button"
                  onClick={() => {
                    setValue("postType", pt.value, { shouldValidate: true });
                    setSelectedPostType(pt.value);
                  }}
                  className={cn(
                    "flex flex-col items-center gap-2 rounded-2xl border-2 p-4 text-center transition-all",
                    isSelected
                      ? "border-trova-gold bg-trova-gold/5"
                      : "border-trova-sand/30 hover:border-trova-gold/30 dark:border-trova-slate/30"
                  )}
                >
                  <Icon className={cn("h-6 w-6", isSelected ? pt.color : "text-trova-warm-gray")} />
                  <div>
                    <p className={cn("text-sm font-semibold", isSelected ? "text-trova-charcoal dark:text-trova-white" : "text-trova-warm-gray")}>
                      {pt.label}
                    </p>
                    <p className="text-[10px] text-trova-warm-gray">{pt.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
          {errors.postType && <p className="mt-1 text-xs text-trova-error">{errors.postType.message}</p>}
        </div>

        {/* Photos */}
        <div>
          <Label className="mb-3 block text-sm font-semibold">
            Photos <span className="font-normal text-trova-warm-gray">({images.length}/6)</span>
          </Label>
          <div className="grid grid-cols-3 gap-2">
            {images.map((img, i) => (
              <div key={i} className="relative aspect-square overflow-hidden rounded-xl border border-trova-sand/30 dark:border-trova-slate/30">
                <Image src={img.preview} alt={`Photo ${i + 1}`} fill className="object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-trova-black/60 text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {images.length < 6 && (
              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-trova-sand/50 text-trova-warm-gray transition-colors hover:border-trova-gold/50 hover:text-trova-gold dark:border-trova-slate/50">
                <Camera className="mb-1 h-6 w-6" />
                <span className="text-xs">Add Photo</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handleImageSelect}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        {/* Category */}
        <div>
          <Label className="mb-3 block text-sm font-semibold">Category</Label>
          <div className="grid grid-cols-4 gap-2">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isSelected = category === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setValue("category", cat.value, { shouldValidate: true })}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-xl border p-2.5 text-xs transition-colors",
                    isSelected
                      ? "border-trova-gold bg-trova-gold/10 text-trova-gold"
                      : "border-trova-sand/30 text-trova-warm-gray hover:border-trova-gold/30 dark:border-trova-slate/30"
                  )}
                >
                  <Icon className="h-5 w-5" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
          {errors.category && <p className="mt-1 text-xs text-trova-error">{errors.category.message}</p>}
        </div>

        {/* Title */}
        <div className="space-y-2">
          <Label htmlFor="title" className="text-sm font-semibold">Title</Label>
          <Input
            id="title"
            placeholder="e.g., Rolex Submariner Date 2023"
            className="h-11 rounded-xl border-trova-sand/50 focus-visible:ring-trova-gold dark:border-trova-slate/50"
            {...register("title")}
          />
          {errors.title && <p className="text-xs text-trova-error">{errors.title.message}</p>}
        </div>

        {/* Description */}
        <div className="space-y-2">
          <Label htmlFor="description" className="text-sm font-semibold">Description</Label>
          <Textarea
            id="description"
            placeholder="Describe your item in detail..."
            rows={4}
            className="rounded-xl border-trova-sand/50 focus-visible:ring-trova-gold dark:border-trova-slate/50"
            {...register("description")}
          />
        </div>

        {/* Price & Brand row */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="price" className="text-sm font-semibold">Price (MXN)</Label>
            <Input
              id="price"
              type="number"
              placeholder="0.00"
              className="h-11 rounded-xl border-trova-sand/50 focus-visible:ring-trova-gold dark:border-trova-slate/50"
              {...register("price")}
            />
            {errors.price && <p className="text-xs text-trova-error">{errors.price.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="brand" className="text-sm font-semibold">Brand</Label>
            <Input
              id="brand"
              placeholder="e.g., Rolex"
              className="h-11 rounded-xl border-trova-sand/50 focus-visible:ring-trova-gold dark:border-trova-slate/50"
              {...register("brand")}
            />
          </div>
        </div>

        {/* Condition */}
        {selectedPostType === "PRODUCT" && (
          <div className="space-y-2">
            <Label className="text-sm font-semibold">Condition</Label>
            <div className="flex flex-wrap gap-2">
              {CONDITIONS.map((c) => {
                const isSelected = watch("condition") === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setValue("condition", c.value)}
                    className={cn(
                      "rounded-full border px-4 py-1.5 text-sm transition-colors",
                      isSelected
                        ? "border-trova-gold bg-trova-gold/10 text-trova-gold"
                        : "border-trova-sand/50 text-trova-warm-gray dark:border-trova-slate/50"
                    )}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Location */}
        <div className="space-y-2">
          <Label htmlFor="location" className="text-sm font-semibold">Location</Label>
          <Input
            id="location"
            placeholder="e.g., Mexico City"
            className="h-11 rounded-xl border-trova-sand/50 focus-visible:ring-trova-gold dark:border-trova-slate/50"
            {...register("location")}
          />
        </div>

        {/* Submit */}
        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-12 w-full rounded-xl bg-trova-gold text-lg font-semibold text-white hover:bg-trova-gold-dark"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Publishing...
            </>
          ) : (
            "Publish Listing"
          )}
        </Button>
      </form>
    </div>
  );
}
