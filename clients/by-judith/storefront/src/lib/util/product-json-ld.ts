import type { HttpTypes } from "@medusajs/types"

/**
 * schema.org Product data for a product page (pre-launch review, 2026-12-06):
 * search results can show the price and stock. One offer per priced variant,
 * in the country's currency. Pure, so unit tests load it directly.
 */
export function productJsonLd(
  product: Pick<HttpTypes.StoreProduct, "title" | "thumbnail" | "images" | "variants">,
  { url, description }: { url: string; description: string }
): Record<string, unknown> {
  const images = [product.thumbnail, ...(product.images ?? []).map((image) => image.url)].filter(
    (image, i, all): image is string => Boolean(image) && all.indexOf(image) === i
  )
  const offers = (product.variants ?? []).flatMap((variant) => {
    const price = variant.calculated_price
    if (price?.calculated_amount == null || !price.currency_code) return []
    // As inStock (lib/util/product.ts): untracked, backorders or stock on hand.
    const available =
      !variant.manage_inventory || Boolean(variant.allow_backorder) || (variant.inventory_quantity ?? 0) > 0
    return [
      {
        "@type": "Offer",
        ...(product.variants!.length > 1 && variant.title ? { name: variant.title } : {}),
        ...(variant.sku ? { sku: variant.sku } : {}),
        price: price.calculated_amount,
        priceCurrency: price.currency_code.toUpperCase(),
        availability: available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        itemCondition: "https://schema.org/NewCondition",
        url,
      },
    ]
  })
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    ...(description ? { description } : {}),
    ...(images.length ? { image: images } : {}),
    ...(offers.length ? { offers: offers.length === 1 ? offers[0] : offers } : {}),
  }
}
