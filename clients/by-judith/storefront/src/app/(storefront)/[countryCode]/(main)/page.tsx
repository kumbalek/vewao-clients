import { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { isShopOnly } from "@lib/site-mode"
import Bestsellers from "@modules/home/components/bestsellers"
import DiamondHero from "@modules/home/components/diamond-hero"
import HomeActions from "@modules/home/components/home-actions"
import ShopFront from "@modules/home/templates/shop-front"
import HeroAnimation from "@modules/landing/components/hero-animation"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata")
  // While only the e-shop is live (#47), the home page is the e-shop's front page.
  if (isShopOnly()) return { title: t("homeTitle"), description: t("shopDescription") }
  return { title: t("homeTitle"), description: t("homeDescription") }
}

/**
 * The clinic's landing page; the e-shop's front page is at /shop. While only
 * the e-shop is live (SITE_MODE=shop, #47), the home page is the e-shop's.
 */
export default async function Home(props: { params: Promise<{ countryCode: string }> }) {
  const { countryCode } = await props.params
  if (isShopOnly()) return <ShopFront countryCode={countryCode} />
  // Polishing on localhost (owner, 2026-11-30): the diamond hero from the
  // prototype branch, the actions from the CMS and the bestsellers under it
  // (2026-12-01), then the doctor's scroll story.
  return (
    <>
      <DiamondHero />
      <HomeActions />
      <Bestsellers countryCode={countryCode} />
      <HeroAnimation belowContent />
    </>
  )
}
