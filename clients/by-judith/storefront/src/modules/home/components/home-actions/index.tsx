import { getTranslations } from "next-intl/server"

import { cmsMediaUrl, listCmsHomeActions, type CmsMedia } from "@lib/cms/client"
import { listActiveSales } from "@lib/data/sale-labels"
import { homeActionCard, isActionRunning } from "@lib/util/home-actions"
import ActionCards from "@modules/common/components/action-cards"
import { homeActionsId } from "content/site"

/**
 * The home page's actions (owner, 2026-12-02): the editors' cards from the
 * CMS (Úvodní stránka → Akce), in their order, each while one of its sales
 * runs in the e-shop administration. Without the CMS, no section.
 */
export default async function HomeActions() {
  const [docs, active, t] = await Promise.all([
    listCmsHomeActions(false).catch((error) => {
      console.error("Home actions could not be loaded", error)
      return []
    }),
    listActiveSales(),
    getTranslations("actionCards"),
  ])
  const running = new Set([...active.promotions, ...active.price_lists])
  const cards = docs
    .filter((doc) => isActionRunning(doc.sales, running))
    .map((doc) =>
      homeActionCard(doc, (url) => cmsMediaUrl({ url } as CmsMedia))
    )
  return (
    <ActionCards
      cards={cards}
      // The menu's Akce leads here; the cards' own top padding clears the header.
      id={homeActionsId}
      // 8rem before the Google rating's band (owner, 2026-12-02).
      className="mb-32"
      labels={{
        section: t("heading"),
        pauseVideo: t("pauseVideo"),
        playVideo: t("playVideo"),
      }}
    />
  )
}
