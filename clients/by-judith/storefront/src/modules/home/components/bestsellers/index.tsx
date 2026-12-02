import { HttpTypes } from "@medusajs/types"
import { getTranslations } from "next-intl/server"

import { listProducts } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import DiamondHeadline from "@modules/common/components/diamond-headline"
import ProductPreview from "@modules/products/components/product-preview"

/**
 * The best seller of each category but DP Dermaceuticals, in this order, as
 * the owner names them (2026-12-02: the new shop has too few orders yet to
 * count them): Herbs, Východní medicína, Západní medicína, Ultherapy®.
 */
const BESTSELLERS = [
  "antistress",
  "vstupni-osobni-diagnostika-judity-halvove",
  "modelace-a-hydratace-rtu-lips-by-boris-jegorov",
  "ultherapy-aplikace-na-jednotlive-partie",
]

/**
 * The home page's bestsellers: the shop's product cards in a row, four
 * columns from 1024px, two on tablets, one under another on phones. A
 * product that is not published or cannot be loaded is left out; with none,
 * no section.
 */
export default async function Bestsellers({
  countryCode,
}: {
  countryCode: string
}) {
  const region = await getRegion(countryCode)
  if (!region) return null

  const [t, found] = await Promise.all([
    getTranslations("bestsellers"),
    listProducts({
      regionId: region.id,
      queryParams: { handle: BESTSELLERS, limit: BESTSELLERS.length },
    })
      .then(({ response }) => response.products)
      .catch(() => [] as HttpTypes.StoreProduct[]),
  ])
  const products = BESTSELLERS.flatMap((handle) =>
    found.filter((product) => product.handle === handle)
  )
  if (!products.length) return null

  return (
    <section
      className="content-container max-w-7xl py-12 small:py-24"
      data-testid="bestsellers"
    >
      {/*
        The headline like the hero's intro claims, three pieces of the diamond
        around it (owner, 2026-12-02, kept over a glass slab); centred, about
        20% larger than the other sections' headings.
      */}
      <DiamondHeadline className="mb-16 text-[2.75rem] leading-tight text-ui-fg-base small:text-7xl">
        {t("heading")}
      </DiamondHeadline>
      <ul className="grid grid-cols-1 gap-x-6 gap-y-12 xsmall:grid-cols-2 small:grid-cols-4">
        {products.map((product) => (
          <li key={product.id}>
            <ProductPreview product={product} region={region} isFeatured />
          </li>
        ))}
      </ul>
    </section>
  )
}
