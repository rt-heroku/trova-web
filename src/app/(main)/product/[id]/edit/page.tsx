"use client";

import { useState, useEffect, use } from "react";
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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import Image from "next/image";

const editProductSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(100),
  description: z.string().max(2000).optional(),
  price: z.string().min(1, "Price is required").refine((v) => !isNaN(Number(v)) && Number(v) > 0, "Must be a positive number"),
  category: z.string().min(1, "Please select a category"),
  postType: z.string().min(1, "Please select a post type"),
  condition: z.string().optional(),
  brand: z.string().max(100).optional(),
  location: z.string().max(100).optional(),
});

type EditProductForm = z.infer<typeof editProductSchema>;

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

interface ProductImage {
  id: string;
  url: string;
  thumbnailUrl: string | null;
}

export default function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [existingImages, setExistingImages] = useState<ProductImage[]>([]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<EditProductForm>({
    resolver: zodResolver(editProductSchema),
  });

  const postType = watch("postType");
  const category = watch("category");

  useEffect(() => {
    async function fetchProduct() {
      try {
        const res = await fetch(`/api/products/${id}`);
        const data = await res.json();
        if (!data.success) {
          toast.error("Product not found");
          router.push("/");
          return;
        }
        const product = data.data;
        reset({
          title: product.title,
          description: product.description ?? "",
          price: String(product.price),
          category: product.category,
          postType: product.postType,
          condition: product.condition ?? "",
          brand: product.brand ?? "",
          location: product.location ?? "",
        });
        setExistingImages(product.images ?? []);
      } catch {
        toast.error("Failed to load product");
        router.push("/");
      } finally {
        setIsLoading(false);
      }
    }
    fetchProduct();
  }, [id, reset, router]);

  async function onSubmit(data: EditProductForm) {
    setIsSaving(true);
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: data.title,
          description: data.description || undefined,
          price: Number(data.price),
          category: data.category,
          postType: data.postType,
          condition: data.condition || undefined,
          brand: data.brand || undefined,
          location: data.location || undefined,
        }),
      });

      const result = await res.json();
      if (result.success) {
        toast.success("Listing updated!");
        router.push(`/product/${id}`);
      } else {
        toast.error(result.error?.message ?? "Failed to update listing");
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-trova-gold" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      <h1 className="mb-6 font-playfair text-2xl font-bold text-trova-charcoal dark:text-trova-white">
        Edit Listing
      </h1>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Existing Photos (read-only preview) */}
        {existingImages.length > 0 && (
          <div>
            <Label className="mb-3 block text-sm font-semibold">
              Photos <span className="font-normal text-trova-warm-gray">({existingImages.length})</span>
            </Label>
            <div className="grid grid-cols-3 gap-2">
              {existingImages.map((img) => (
                <div key={img.id} className="relative aspect-square overflow-hidden rounded-xl border border-trova-sand/30 dark:border-trova-slate/30">
                  <Image src={img.thumbnailUrl ?? img.url} alt="" fill className="object-cover" />
                </div>
              ))}
            </div>
          </div>
        )}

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
                  onClick={() => setValue("postType", pt.value, { shouldValidate: true })}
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
        {postType === "PRODUCT" && (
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

        {/* Buttons */}
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            className="flex-1 rounded-xl"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSaving}
            className="flex-1 rounded-xl bg-trova-gold text-white hover:bg-trova-gold-dark"
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
