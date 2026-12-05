import { clx } from "@medusajs/ui"
import Image from "next/image"

import { cmsMediaUrl, type CmsMedia } from "@lib/cms/client"
import { getCategoryByHandle } from "@lib/data/categories"
import { listProducts } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import { monogram } from "@lib/util/clinic"
import { inSelectedOrder, selectedHandles } from "@lib/util/selected-products"
import ProductPreview from "@modules/products/components/product-preview"
import ProductRow from "@modules/products/components/product-row"

/**
 * Section bodies shared by CMS pages and procedure pages (vewao-clients#103):
 * the caller supplies the band, heading and width around them.
 */

/**
 * A quote and who said it, with a small round portrait on the left of the
 * name (owner, 2026-12-05); without one, the name's initial in its place, as
 * the team's cards do.
 */
export function QuoteFigure({
  text,
  author,
  role,
  portrait,
}: {
  text: string
  author: string
  role?: string | null
  portrait?: CmsMedia | number | null
}) {
  const photo = portrait && typeof portrait === "object" && portrait.url ? portrait : null
  return (
    <figure className="flex flex-col gap-6 rounded-card bg-surface p-8 small:p-10" data-testid="cms-quote">
      <blockquote className="whitespace-pre-line text-lg italic leading-8 text-ink">„{text}“</blockquote>
      <figcaption className="flex items-center gap-4 text-sm text-ink-subtle">
        <span
          className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-cream text-xl text-gold"
          data-testid="cms-quote-portrait"
          aria-hidden={photo ? undefined : true}
        >
          {photo ? (
            <Image src={cmsMediaUrl(photo)} alt={photo.alt || author} fill sizes="48px" className="object-cover" />
          ) : (
            monogram(author)
          )}
        </span>
        <span>
          <span className="font-medium text-ink">{author}</span>
          {role && <>, {role}</>}
        </span>
      </figcaption>
    </figure>
  )
}

type Table = {
  columns: { id?: string | null; label: string }[]
  rows: { id?: string | null; cells?: { id?: string | null; text: string }[] | null }[]
  highlightColumn?: number | null
}

/** The first column names the rows; one column can be highlighted (our offer). */
export function ComparisonTable({ columns, rows, highlightColumn }: Table) {
  const highlight = (highlightColumn ?? 0) - 1
  return (
    <div className="overflow-x-auto" data-testid="cms-comparison">
      <table className="w-full min-w-[36rem] border-collapse text-left text-sm small:text-base">
        <thead>
          <tr>
            {columns.map((column, index) => (
              <th
                key={column.id ?? index}
                scope="col"
                className={clx("border-b border-line p-3 font-medium", index === highlight ? "rounded-t-2xl bg-surface text-ink" : "text-ink-subtle")}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={row.id ?? rowIndex}>
              {(row.cells ?? []).map((cell, index) =>
                index === 0 ? (
                  <th key={cell.id ?? index} scope="row" className="border-b border-line p-3 align-top font-medium text-ink">
                    {cell.text}
                  </th>
                ) : (
                  <td
                    key={cell.id ?? index}
                    className={clx("border-b border-line p-3 align-top", index === highlight ? "bg-surface font-medium text-ink" : "text-ink-subtle")}
                  >
                    {cell.text}
                  </td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * Product cards of a shop category, with prices and add-to-cart. `column`:
 * inside a page's text column (procedures), else the shop's full grid.
 */
export async function CategoryProducts({
  countryCode,
  category,
  limit,
  column = false,
}: {
  countryCode: string
  category: string
  limit?: number | null
  column?: boolean
}) {
  const region = await getRegion(countryCode)
  const found = region ? await getCategoryByHandle([category]).catch(() => undefined) : undefined
  if (!region || !found?.id) return null
  const { response } = await listProducts({ countryCode, queryParams: { category_id: [found.id], limit: limit ?? 8 } })
  if (!response.products.length) return null
  return (
    <ul
      className={clx(
        "grid grid-cols-1 gap-x-6 gap-y-8 xsmall:grid-cols-2",
        column ? "medium:grid-cols-3" : "small:grid-cols-3 medium:grid-cols-4"
      )}
      data-testid="cms-product-rail"
    >
      {response.products.map((product) => (
        <li key={product.id}>
          <ProductPreview product={product} region={region} />
        </li>
      ))}
    </ul>
  )
}

/**
 * The products an editor picked (Vybrané produkty), in their order, with
 * prices and add-to-cart, in the shop front's row that scrolls sideways.
 */
export async function SelectedProducts({
  countryCode,
  products,
}: {
  countryCode: string
  products: Parameters<typeof selectedHandles>[0]
}) {
  const handles = selectedHandles(products)
  const region = handles.length ? await getRegion(countryCode) : null
  if (!region) return null
  const { response } = await listProducts({ countryCode, queryParams: { handle: handles, limit: handles.length } })
  const found = inSelectedOrder(response.products, handles)
  if (!found.length) return null
  return <ProductRow products={found} region={region} data-testid="cms-selected-products" />
}

/** One product's card, found by its handle. */
export async function ProductCard({ countryCode, handle }: { countryCode: string; handle: string }) {
  const region = await getRegion(countryCode)
  const product = region
    ? (await listProducts({ countryCode, queryParams: { handle, limit: 1 } })).response.products[0]
    : undefined
  return product && region ? <ProductPreview product={product} region={region} /> : null
}
