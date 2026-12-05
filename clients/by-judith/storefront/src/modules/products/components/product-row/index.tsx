import { HttpTypes } from "@medusajs/types"
import { clx } from "@medusajs/ui"

import ProductPreview from "@modules/products/components/product-preview"

/**
 * Product cards in one row that scrolls sideways, as the shop front's
 * category rails have it from the old shop: 16rem cards, 24rem from 1024px,
 * 3rem between the cards and the scrollbar (owner, 2026-11-25).
 */
export default function ProductRow({
  products,
  region,
  className,
  "data-testid": testId,
}: {
  products: HttpTypes.StoreProduct[]
  region: HttpTypes.StoreRegion
  className?: string
  "data-testid"?: string
}) {
  return (
    <ul className={clx("flex gap-4 overflow-x-auto pb-12 small:scrollbar", className)} data-testid={testId}>
      {products.map((product) => (
        <li key={product.id} className="w-64 flex-shrink-0 small:w-96">
          <ProductPreview product={product} region={region} isFeatured />
        </li>
      ))}
    </ul>
  )
}
