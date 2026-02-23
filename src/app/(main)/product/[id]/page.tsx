import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/product/product-detail";
import { ProductDetailSkeleton } from "@/components/product/product-detail-skeleton";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ProductPageProps) {
  const { id } = await params;
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/products/${id}`, { next: { revalidate: 60 } });
    if (!res.ok) return { title: "Product" };
    const data = await res.json();
    return {
      title: data.data?.title ?? "Product",
      description: data.data?.description?.slice(0, 160) ?? "View this listing on Trova",
    };
  } catch {
    return { title: "Product" };
  }
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;

  if (!id) notFound();

  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductDetail productId={id} />
    </Suspense>
  );
}
