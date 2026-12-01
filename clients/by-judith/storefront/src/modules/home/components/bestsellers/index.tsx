import { HttpTypes } from "@medusajs/types"
import { getTranslations } from "next-intl/server"

import { listMenuCategories } from "@lib/data/categories"
import { listProducts } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import { findMenuCategory, type MenuCategory } from "@lib/util/menu-categories"
import { pickRandom } from "@lib/util/pick-random"
import ProductRow from "@modules/home/components/featured-products/product-row"

/** The voucher first (owner, 2026-12-01)... */
const VOUCHER = "vstupni-osobni-diagnostika-judity-halvove"
/** ...then this many herbs of each line, picked at random on every visit. */
const HERB_LINES = ["acute", "gold-edition"]
const PER_LINE = 2

/**
 * The home page's bestsellers: a row of product cards that scrolls sideways,
 * as the e-shop's category rails. A product that cannot be loaded is left
 * out; with none, no section.
 */
export default async function Bestsellers({ countryCode }: { countryCode: string }) {
  const region = await getRegion(countryCode)
  if (!region) return null

  const products = (query: HttpTypes.StoreProductListParams) =>
    listProducts({ regionId: region.id, queryParams: query })
      .then(({ response }) => response.products)
      .catch(() => [] as HttpTypes.StoreProduct[])

  const [t, categories] = await Promise.all([
    getTranslations("bestsellers"),
    listMenuCategories().catch(() => [] as MenuCategory[]),
  ])
  const [voucher, ...lines] = await Promise.all([
    products({ handle: [VOUCHER] }),
    ...HERB_LINES.map((handle) => {
      const line = findMenuCategory(categories, handle)
      return line ? products({ category_id: [line.id], limit: 50 }) : Promise.resolve([])
    }),
  ])

  const picked = [...voucher, ...lines.flatMap((line) => pickRandom(line, PER_LINE))]
  if (!picked.length) return null

  return (
    <section className="content-container max-w-7xl pt-12 small:pt-24" data-testid="bestsellers">
      <ProductRow title={t("heading")} products={picked} region={region} />
    </section>
  )
}
