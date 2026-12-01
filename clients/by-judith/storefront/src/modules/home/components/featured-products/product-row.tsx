import { HttpTypes } from "@medusajs/types"

import ProductPreview from "@modules/products/components/product-preview"

/**
 * A heading and a row of product cards that scrolls sideways: the e-shop's
 * category rails, and the home page's bestsellers (owner, 2026-12-01).
 */
export default function ProductRow({
  title,
  products,
  region,
}: {
  title: string
  products: HttpTypes.StoreProduct[]
  region: HttpTypes.StoreRegion
}) {
  return (
    <>
      <h2 className="mb-16 text-4xl leading-tight text-ui-fg-base small:text-6xl">{title}</h2>
      <div className="w-full">
        {/* 3rem between the cards and the scrollbar (the padding), 6rem under it (owner, 2026-11-25). */}
        <ul className="mb-24 flex overflow-x-auto gap-4 pb-12 small:scrollbar px-px1">
          {products.map((product) => (
            <li key={product.id} className="flex-shrink-0 w-64 small:w-96">
              <ProductPreview product={product} region={region} isFeatured />
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
