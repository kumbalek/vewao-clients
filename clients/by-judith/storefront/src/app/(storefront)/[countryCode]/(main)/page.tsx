import { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { isShopOnly } from "@lib/site-mode"
import DiamondHero from "@modules/home/components/diamond-hero"
import GoogleReviews from "@modules/home/components/google-reviews"
import HomeActions from "@modules/home/components/home-actions"
import HomeMagazine from "@modules/home/components/home-magazine"
import HomeMedicine from "@modules/home/components/home-medicine"
import HomeNewsletter from "@modules/home/components/home-newsletter"
import HomeShop from "@modules/home/components/home-shop"
import ShopFront from "@modules/home/templates/shop-front"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata")
  // While only the e-shop is live (#47), the home page is the e-shop's front page.
  // The brand alone, without the site's " | JuditH" after it.
  const title = { absolute: t("homeTitle") }
  if (isShopOnly()) return { title, description: t("shopDescription") }
  return { title, description: t("homeDescription") }
}

/**
 * The clinic's landing page; the e-shop's front page is at /shop. While only
 * the e-shop is live (SITE_MODE=shop, #47), the home page is the e-shop's.
 */
export default async function Home(props: { params: Promise<{ countryCode: string }> }) {
  const { countryCode } = await props.params
  if (isShopOnly()) return <ShopFront countryCode={countryCode} />
  // Polishing on localhost (owner, 2026-11-30): the diamond hero from the
  // prototype branch, the actions from the CMS, the clinic's Google rating
  // and the shop under it (2026-12-01/02), then Východní and Západní
  // medicína beside the doctor's clips (2026-12-02, #106), and the editors'
  // magazine articles (2026-12-03, #122) with the newsletter band under them
  // (2026-12-04, #123).
  return (
    <>
      <DiamondHero />
      <HomeActions />
      <GoogleReviews />
      <HomeShop countryCode={countryCode} />
      <HomeMedicine />
      <HomeMagazine />
      <HomeNewsletter />
    </>
  )
}
