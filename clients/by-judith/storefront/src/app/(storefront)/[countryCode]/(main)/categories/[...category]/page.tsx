import { Metadata } from "next"
import { notFound } from "next/navigation"

import { getCategoryByHandle, listCategories } from "@lib/data/categories"
import { listRegions } from "@lib/data/regions"
import { StoreRegion } from "@medusajs/types"
import CategoryTemplate from "@modules/categories/templates"
import { listRunningSaleLabels } from "@lib/data/sale-labels"
import { saleLabelsForCategories } from "@lib/util/sale-labels"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"

type Props = {
  params: Promise<{ category: string[]; countryCode: string }>
  searchParams: Promise<{
    sortBy?: SortOptions
    page?: string
  }>
}

// Resolve catalogue routes on demand; building the app does not require a live backend.
export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  try {
    const productCategory = await getCategoryByHandle(params.category)

    // The brand comes from the site's title template; the canonical address
    // and hreflang from the path (lib/util/seo.ts).
    return {
      title: productCategory.name,
      description: productCategory.description || productCategory.name,
    }
  } catch (error) {
    notFound()
  }
}

export default async function CategoryPage(props: Props) {
  const searchParams = await props.searchParams
  const params = await props.params
  const { sortBy, page } = searchParams

  const [productCategory, sales] = await Promise.all([getCategoryByHandle(params.category), listRunningSaleLabels()])

  if (!productCategory) {
    notFound()
  }

  return (
    <CategoryTemplate
      category={productCategory}
      sortBy={sortBy}
      page={page}
      countryCode={params.countryCode}
      saleLabels={saleLabelsForCategories(sales.labels, [productCategory])}
    />
  )
}
