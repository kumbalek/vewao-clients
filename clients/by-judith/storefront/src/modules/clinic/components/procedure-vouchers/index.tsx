import type { HttpTypes } from "@medusajs/types"
import { clx } from "@medusajs/ui"

import VoucherCarousel from "@modules/clinic/components/voucher-carousel"
import { Card, Heading } from "@modules/design-system"
import ProductPreview from "@modules/products/components/product-preview"

/**
 * A procedure's "Zakoupit poukaz" box (owner, 2026-12-05): the shop's cards
 * of the products its prices come from, without their photos, with prices
 * and add-to-cart; more than one as a carousel.
 */
export default function ProcedureVouchers({
  products,
  region,
  heading,
  labels,
  className,
}: {
  products: HttpTypes.StoreProduct[]
  region: HttpTypes.StoreRegion
  heading: string
  labels: { previous: string; next: string; slideOf: (index: number, total: number) => string }
  className?: string
}) {
  const cards = products.map((product) => (
    <ProductPreview key={product.id} product={product} region={region} withImage={false} />
  ))
  return (
    <Card as="section" tone="outline" className={clx("min-w-0", className)} aria-labelledby="procedure-vouchers" data-testid="procedure-vouchers">
      <Heading id="procedure-vouchers" level={2} size="sm">
        {heading}
      </Heading>
      <div className="mt-6">
        {cards.length > 1 ? (
          <VoucherCarousel
            label={heading}
            slideLabels={cards.map((_, index) => labels.slideOf(index + 1, cards.length))}
            labels={{ previous: labels.previous, next: labels.next }}
          >
            {cards}
          </VoucherCarousel>
        ) : (
          cards
        )}
      </div>
    </Card>
  )
}
