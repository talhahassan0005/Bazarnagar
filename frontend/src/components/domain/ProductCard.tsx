import Link from "next/link";
import { Navigation } from "lucide-react";
import { Badge } from "@/components/ui";
import { ProductImage } from "./ProductImage";
import { StockBadge, DeliveryBadge } from "./StatusBadges";
import { WhatsAppButton } from "./WhatsAppButton";
import { WishlistButton } from "./WishlistButton";
import { AddToCartButton } from "@/components/storefront/CartButtons";
import type { Product, Store } from "@/lib/types";
import {
  discountPercent,
  effectivePrice,
  formatDistance,
  formatPrice,
  isBoosted,
  lowestVariantInfo,
} from "@/lib/utils";
import { useCurrency } from "@/lib/currency";

/** Customer-facing product card (SRS §7.2). */
export function ProductCard({
  product,
  store,
  distanceKm,
  index = 0,
}: {
  product: Product;
  store: Store;
  distanceKm?: number;
  index?: number;
}) {
  const href = `/store/${store.slug}/product/${product.id}`;
  const discount = discountPercent(product);
  const variantInfo = lowestVariantInfo(product);
  const hasVariants = !!variantInfo;
  const { formatConverted } = useCurrency();

  return (
    <div
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lg hover:shadow-brand-900/5"
      style={{
        animation: "fade-in-up 0.45s cubic-bezier(0.21,0.6,0.35,1) both",
        animationDelay: `${Math.min(index, 11) * 55}ms`,
      }}
    >
      <Link href={href} className="relative block aspect-[4/3] overflow-hidden bg-slate-100">
        <ProductImage
          src={product.images[0]}
          alt={product.name}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute left-2 top-2 flex flex-col gap-1">
          {isBoosted(product) && <Badge tone="amber">★ Featured</Badge>}
          {hasVariants && variantInfo!.discountPercent > 0
            ? <Badge tone="red">Up to {variantInfo!.discountPercent}% OFF</Badge>
            : discount && <Badge tone="red">{discount}% OFF</Badge>}
          {product.negotiable && <Badge tone="brand">Negotiable</Badge>}
        </div>
        {product.stockStatus === "out_of_stock" && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/60">
            <span className="rounded-full bg-slate-900/80 px-3 py-1 text-xs font-medium text-white">
              Sold out
            </span>
          </div>
        )}
        <WishlistButton productId={product.id} className="absolute right-2 top-2" />
      </Link>

      <div className="flex flex-1 flex-col p-3">
        <Link href={href}>
          <h3 className="clamp-2 text-sm font-medium text-slate-800 group-hover:text-brand-700">
            {product.name}
          </h3>
        </Link>

        <div className="mt-1.5 flex items-baseline gap-2">
          {hasVariants ? (
            <>
              <span className="text-base font-semibold text-slate-900">
                <span className="mr-0.5 text-xs font-normal text-slate-400">from</span>
                {formatConverted(variantInfo!.effective)}
              </span>
              {variantInfo!.discountPercent > 0 && (
                <span className="text-xs text-slate-400 line-through">
                  {formatConverted(variantInfo!.original)}
                </span>
              )}
            </>
          ) : (
            <>
              <span className="text-base font-semibold text-slate-900">
                {formatConverted(effectivePrice(product))}
              </span>
              {discount && (
                <span className="text-xs text-slate-400 line-through">
                  {formatConverted(product.price)}
                </span>
              )}
            </>
          )}
        </div>

        <div className="mt-2 flex flex-wrap gap-1">
          <StockBadge status={product.stockStatus} />
          <DeliveryBadge option={store.noDelivery ? "not_available" : product.deliveryOption} fee={product.deliveryFee} />
        </div>

        {typeof distanceKm === "number" && (
          <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-brand-700">
            <Navigation className="h-3 w-3" /> {formatDistance(distanceKm)} away
          </p>
        )}

        <div className="mt-auto space-y-2 pt-3">
          <AddToCartButton product={product} store={store} size="sm" fullWidth />
          <WhatsAppButton
            product={product}
            store={store}
            size="sm"
            fullWidth
            label="WhatsApp"
          />
        </div>
      </div>
    </div>
  );
}

/** Responsive grid wrapper for product cards. */
export function ProductGrid({
  products,
  stores,
}: {
  products: Product[];
  stores: Record<string, Store>;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} store={stores[p.storeId]} />
      ))}
    </div>
  );
}
