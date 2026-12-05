import { HttpTypes } from "@medusajs/types"
import { clx } from "@medusajs/ui"
import { getTranslations } from "next-intl/server"

import { listMenuCategories } from "@lib/data/categories"
import { listProducts } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import type { MenuCategory } from "@lib/util/menu-categories"
import { Badge } from "@modules/design-system"
import CategoryBox from "@modules/layout/components/category-box"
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
 * The home page's shop (owner, 2026-12-02), without a visible headline: the
 * shop's categories as the Shop menu shows them, then the bestsellers, the
 * shop's product cards with a "Bestseller" badge, four columns from 1024px,
 * two on tablets, one under another on phones. A product that is not
 * published or cannot be loaded is left out; with no categories and no
 * products, no section. Ceník shows it too, under its price list, with a
 * line of text above it (owner, 2026-12-05, #128).
 */
export default async function HomeShop({
  countryCode,
  className,
  intro,
}: {
  countryCode: string
  className?: string
  /** A sentence above the categories; the home page has none. */
  intro?: string
}) {
  const region = await getRegion(countryCode)
  if (!region) return null

  const [t, found, categories] = await Promise.all([
    getTranslations("homeShop"),
    listProducts({
      regionId: region.id,
      queryParams: { handle: BESTSELLERS, limit: BESTSELLERS.length },
    })
      .then(({ response }) => response.products)
      .catch(() => [] as HttpTypes.StoreProduct[]),
    listMenuCategories().catch(() => [] as MenuCategory[]),
  ])
  const products = BESTSELLERS.flatMap((handle) =>
    found.filter((product) => product.handle === handle)
  )
  if (!products.length && !categories.length) return null

  return (
    <section
      aria-labelledby="home-shop-heading"
      className={clx("content-container max-w-7xl py-12 small:py-24", className)}
      data-testid="home-shop"
    >
      {/* No visible headline on the home page (owner, 2026-12-02); its name for screen readers. */}
      <h2 id="home-shop-heading" className="sr-only">
        {t("heading")}
      </h2>
      {intro && (
        <p className="mx-auto mb-10 max-w-2xl text-center text-lg text-ink-subtle [text-wrap:balance] small:mb-12" data-testid="home-shop-intro">
          {intro}
        </p>
      )}
      {categories.length > 0 && (
        // The Shop menu's boxes, top-level categories only: here their
        // subcategories would push the products down on hover.
        <ul
          aria-label={t("categories")}
          className="mb-16 grid grid-cols-1 gap-[0.8rem] xsmall:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))]"
          data-testid="home-shop-categories"
        >
          {categories.map((category) => (
            <li key={category.id}>
              <CategoryBox
                href={`/categories/${category.handle}`}
                title={category.title}
                subtitle={category.subtitle}
                image={category.image}
                className="h-full"
              />
            </li>
          ))}
        </ul>
      )}
      {products.length > 0 && (
        <ul
          aria-label={t("bestsellers")}
          className="grid grid-cols-1 gap-x-6 gap-y-12 xsmall:grid-cols-2 small:grid-cols-4"
          data-testid="bestsellers"
        >
          {products.map((product) => (
            <li key={product.id}>
              <ProductPreview
                product={product}
                region={region}
                isFeatured
                badges={<Badge>{t("bestseller")}</Badge>}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
