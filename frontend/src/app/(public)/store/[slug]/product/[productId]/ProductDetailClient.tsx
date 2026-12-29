"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronRight, Check, Eye, Flag, MessageCircle, PlayCircle, Share2, ShoppingCart, Store as StoreIcon, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { Badge, Button, EmptyState, LoadingPanel, ProductCardSkeleton, Skeleton } from "@/components/ui";
import { ImageGallery } from "@/components/domain/ImageGallery";
import { WhatsAppButton } from "@/components/domain/WhatsAppButton";
import { StockBadge, DeliveryBadge } from "@/components/domain/StatusBadges";
import { WishlistButton } from "@/components/domain/WishlistButton";
import { ChatWidget } from "@/components/domain/ChatWidget";
import { StarRating } from "@/components/storefront/StarRating";
import { ProductReviews } from "@/components/storefront/ProductReviews";
import { AddToCartButton, BuyNowButton } from "@/components/storefront/CartButtons";
import { canOrderOnline } from "@/lib/cart";
import { ProductCard } from "@/components/domain/ProductCard";
import { CodNotice } from "@/components/domain/CodNotice";
import { ProductVariantSelector } from "@/components/domain/ProductVariantSelector";
import {
  useGetProductQuery,
  useGetRelatedProductsQuery,
  useGetStoreProductsQuery,
} from "@/store/apiSlice";
import { discountPercent, effectivePrice, formatCount, formatPrice } from "@/lib/utils";
import { useCurrency } from "@/lib/currency";
import { API_BASE } from "@/lib/api";
import type { Store } from "@/lib/types";

const REPORT_REASONS = [
  { value: "prohibited_product", label: "Prohibited / Illegal Product" },
  { value: "fake_product", label: "Fake / Counterfeit Product" },
  { value: "wrong_category", label: "Wrong Category / Misleading" },
  { value: "spam", label: "Spam / Duplicate Listing" },
  { value: "other", label: "Other" },
] as const;

function ReportButton({ productId }: { productId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>("prohibited_product");
  const [details, setDetails] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch(`${API_BASE}/public/products/${productId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, details: details.trim() || undefined, productUrl: window.location.href }),
      });
      setDone(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Report this product"
        className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
      >
        <Flag className="h-3.5 w-3.5" />
        Report
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {done ? (
              <div className="py-4 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
                  <Check className="h-6 w-6 text-green-600" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">Report submitted</h3>
                <p className="mt-1 text-sm text-slate-500">Thank you. We&apos;ll review this listing shortly.</p>
                <button onClick={() => { setOpen(false); setDone(false); setDetails(""); }} className="mt-4 rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200">
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <h3 className="text-base font-semibold text-slate-900">Report this product</h3>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-600">Reason</label>
                  <select
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  >
                    {REPORT_REASONS.map((r) => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-600">Additional details <span className="text-slate-400">(optional)</span></label>
                  <textarea
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    rows={3}
                    maxLength={1000}
                    placeholder="Describe the issue…"
                    className="w-full resize-none rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setOpen(false)} className="flex-1 rounded-lg border border-slate-200 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">
                    Cancel
                  </button>
                  <button type="submit" disabled={loading} className="flex-1 rounded-lg bg-red-600 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60">
                    {loading ? "Submitting…" : "Submit report"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function ShareButton({ name }: { name: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: name, url }); } catch { /* cancelled */ }
    } else {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      title="Share product"
      className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Share2 className="h-3.5 w-3.5" />}
      {copied ? "Copied!" : "Share"}
    </button>
  );
}

export function ProductDetailClient() {
  const { productId } = useParams<{ productId: string }>();
  const { data: product, isLoading } = useGetProductQuery(productId);
  const [variantPrice, setVariantPrice] = useState<number | null>(null);
  const [variantLabel, setVariantLabel] = useState<string>("");
  const { formatConverted } = useCurrency();

  if (isLoading) return <LoadingPanel label="Loading product…" />;

  if (!product) {
    return (
      <div className="mx-auto w-full max-w-[1600px] px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState
          title="Product not found"
          description="This product may no longer be available."
          action={<Button href="/search">Browse products</Button>}
        />
      </div>
    );
  }

  const { store } = product;
  const discount = discountPercent(product);
  const displayPrice = variantPrice ?? effectivePrice(product);

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav className="mb-4 flex items-center gap-1 text-sm text-slate-500">
        <Link href={`/store/${store.slug}`} className="hover:text-brand-700">
          {store.name}
        </Link>
        <ChevronRight className="h-4 w-4" />
        <Link href={`/store/${store.slug}/products`} className="hover:text-brand-700">
          Products
        </Link>
        <ChevronRight className="h-4 w-4" />
        <span className="truncate text-slate-700">{product.name}</span>
      </nav>

      {/* Top: image + purchase panel */}
      <div className="grid gap-8 lg:grid-cols-2">
        <ImageGallery images={product.images} alt={product.name} />

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">{product.category}</Badge>
            <StockBadge status={product.stockStatus} />
            {product.negotiable && <Badge tone="amber">Negotiable</Badge>}
            <DeliveryBadge option={store.noDelivery ? "not_available" : product.deliveryOption} fee={product.deliveryFee} />
            {product.condition && (
              <Badge tone="gray">{product.condition === "new" ? "Brand new" : "Second hand"}</Badge>
            )}
            <div className="ml-auto flex items-center gap-2">
              <ShareButton name={product.name} />
              <WishlistButton productId={product.id} />
              <ReportButton productId={product.id} />
            </div>
          </div>

          <h1 className="mt-3 text-2xl font-bold text-slate-900">{product.name}</h1>
          {product.brand && (
            <p className="mt-1 text-sm text-slate-500">
              Brand: <span className="font-medium text-slate-700">{product.brand}</span>
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
            {product.rating && product.rating.count > 0 && (
              <span className="flex items-center gap-1.5">
                <StarRating value={product.rating.average} size={15} />
                {product.rating.average.toFixed(1)} ({product.rating.count})
              </span>
            )}
            {product.views != null && (
              <span className="flex items-center gap-1">
                <Eye className="h-4 w-4" /> {formatCount(product.views)} views
              </span>
            )}
            {product.whatsappClicks != null && (
              <span className="flex items-center gap-1">
                <MessageCircle className="h-4 w-4" /> {formatCount(product.whatsappClicks)} WhatsApp inquiries
              </span>
            )}
            {product.addToCartClicks != null && (
              <span className="flex items-center gap-1">
                <ShoppingCart className="h-4 w-4" /> {formatCount(product.addToCartClicks)} add to cart
              </span>
            )}
            {product.buyNowClicks != null && (
              <span className="flex items-center gap-1">
                <Zap className="h-4 w-4" /> {formatCount(product.buyNowClicks)} buy now
              </span>
            )}
          </div>

          <div className="mt-3 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-slate-900">{formatConverted(displayPrice)}</span>
            {discount && !(product.variants && product.variants.length > 0) && (
              <>
                <span className="text-lg text-slate-400 line-through">{formatConverted(product.price)}</span>
                <Badge tone="red">{discount}% OFF</Badge>
              </>
            )}
          </div>

          {product.variants && product.variants.length > 0 && (
            <ProductVariantSelector
              variants={product.variants}
              onPriceChange={setVariantPrice}
              onVariantChange={setVariantLabel}
            />
          )}

          {product.description && (
            <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-slate-600">
              {product.description}
            </p>
          )}

          {product.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {product.tags.map((t) => (
                <span key={t} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-500">
                  #{t}
                </span>
              ))}
            </div>
          )}

          {product.videoUrl && (
            <a
              href={product.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-brand-700 hover:underline"
            >
              <PlayCircle className="h-4 w-4" /> Watch product video
            </a>
          )}

          {/* Store strip */}
          <Link
            href={`/store/${store.slug}`}
            className="mt-6 flex items-center gap-3 rounded-xl border border-slate-200 p-3 transition hover:bg-slate-50"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
              <StoreIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-800">{store.name}</p>
              <p className="text-xs text-slate-400">
                {[store.area, store.city].filter(Boolean).join(", ")}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </Link>

          {canOrderOnline(product, store) ? (
            <div className="mt-6 space-y-3">
              <BuyNowButton product={product} store={store} fullWidth />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <AddToCartButton product={product} store={store} size="lg" fullWidth />
                <WhatsAppButton
                  product={product}
                  store={store}
                  size="lg"
                  fullWidth
                  label={product.negotiable ? "Negotiate on WhatsApp" : "Inquire on WhatsApp"}
                  variantLabel={variantLabel || undefined}
                  variantPrice={variantPrice}
                />
              </div>
              <CodNotice compact />
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                <span className="font-semibold text-slate-800">No delivery.</span> This item can&apos;t be ordered
                online — contact the seller on WhatsApp to buy it or arrange pickup.
              </p>
              <WhatsAppButton
                product={product}
                store={store}
                size="lg"
                fullWidth
                label={product.negotiable ? "Negotiate on WhatsApp" : "Contact seller on WhatsApp"}
                variantLabel={variantLabel || undefined}
                variantPrice={variantPrice}
              />
            </div>
          )}
        </div>
      </div>

      {/* Full description below */}
      {product.description && (
        <div className="mt-10">
          <h2 className="text-lg font-semibold text-slate-900">Product Description</h2>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
            {product.description}
          </p>
          {product.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {product.tags.map((t) => (
                <span key={t} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-500">
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <ProductReviews productId={product.id} />

      <RelatedAndMore productId={product.id} category={product.category} store={store} />

      <ChatWidget storeId={store.id} storeName={store.name} productId={product.id} productName={product.name} />
    </div>
  );
}

const PRODUCT_GRID =
  "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6";

function SectionHeader({ title, href }: { title: ReactNode; href?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
      {href && (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-brand-700 hover:underline"
        >
          View all <ChevronRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

function RelatedAndMore({ productId, category, store }: { productId: string; category: string; store: Store }) {
  const { data: related, isLoading: relatedLoading } = useGetRelatedProductsQuery(productId);
  const { data: allProducts } = useGetStoreProductsQuery({ storeId: store.id, publicOnly: true });

  const relatedIds = new Set([productId, ...(related ?? []).map((p) => p.id)]);
  const others = (allProducts ?? []).filter((p) => !relatedIds.has(p.id));

  return (
    <>
      {relatedLoading ? (
        <div className="mt-12">
          <Skeleton className="mb-4 h-6 w-48" />
          <div className={PRODUCT_GRID}>
            {Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        </div>
      ) : related && related.length > 0 ? (
        <section className="mt-12">
          <SectionHeader
            title={<>Related products in <span className="text-brand-700">{category}</span></>}
            href={`/search?category=${encodeURIComponent(category)}`}
          />
          <div className={PRODUCT_GRID}>
            {related.map((p, i) => <ProductCard key={p.id} product={p} store={p.store} index={i} />)}
          </div>
        </section>
      ) : null}

      {others.length > 0 && (
        <section className="mt-12">
          <SectionHeader
            title={<>More from <span className="text-brand-700">{store.name}</span></>}
            href={others.length > 6 ? `/store/${store.slug}/products` : undefined}
          />
          <div className={PRODUCT_GRID}>
            {others.slice(0, 6).map((p, i) => <ProductCard key={p.id} product={p} store={store} index={i} />)}
          </div>
        </section>
      )}
    </>
  );
}
