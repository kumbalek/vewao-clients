import type {
  ActionCard,
  ActionMedia,
  ActionOffer,
} from "@modules/common/components/action-cards"

type Upload = { url?: string | null; alt?: string | null }

/** A home page action as Payload gives it (Úvodní stránka → Akce), its uploads populated or not. */
export type HomeActionDoc = {
  id: number | string
  badge?: string | null
  badgeIcon?: "gift" | "none" | null
  brand?: string | null
  title: string
  lead?: string | null
  offersTitle?: string | null
  offers?:
    | {
        name: string
        tag?: string | null
        text?: string | null
        detail?: string | null
        was?: string | null
        now?: string | null
      }[]
    | null
  note?: string | null
  ctaLabel: string
  ctaHref: string
  image?: Upload | number | null
  video?: (Upload & { poster?: Upload | number | null }) | number | null
  sales?: string[] | null
}

const clean = (value: string | null | undefined) => value?.trim() || undefined

/** An upload that was populated and has a file. */
const populated = <T extends Upload>(upload: T | number | null | undefined) =>
  typeof upload === "object" && upload?.url
    ? (upload as T & { url: string })
    : null

/** A textarea's paragraphs: separated by a blank line, trimmed, empty ones left out. */
export function paragraphs(text: string | null | undefined): string[] {
  return (text ?? "")
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
}

/** A card without sales always shows; with them, while one of them runs (a promotion's code or a price list's name). */
export function isActionRunning(
  sales: readonly string[] | null | undefined,
  running: ReadonlySet<string>
): boolean {
  const codes = (sales ?? []).map((code) => code.trim()).filter(Boolean)
  return !codes.length || codes.some((code) => running.has(code))
}

/** The card's media: its video if it has one, else its image. */
function actionMedia(
  doc: HomeActionDoc,
  fileSrc: (url: string) => string
): ActionMedia | null {
  const video = populated(doc.video)
  if (video) {
    const poster = populated(video.poster ?? null)
    return {
      kind: "video",
      src: fileSrc(video.url),
      label: video.alt?.trim() ?? "",
      poster: poster ? fileSrc(poster.url) : undefined,
    }
  }
  const image = populated(doc.image)
  return image
    ? { kind: "image", src: fileSrc(image.url), alt: image.alt?.trim() ?? "" }
    : null
}

/** The card's props; `fileSrc` turns an upload's URL into the one to render. */
export function homeActionCard(
  doc: HomeActionDoc,
  fileSrc: (url: string) => string = (url) => url
): ActionCard {
  const badge = clean(doc.badge)
  return {
    key: String(doc.id),
    badge: badge
      ? { label: badge, icon: doc.badgeIcon === "gift" ? "gift" : undefined }
      : undefined,
    brand: clean(doc.brand),
    title: doc.title.trim(),
    lead: paragraphs(doc.lead),
    offersTitle: clean(doc.offersTitle),
    offers: (doc.offers ?? []).flatMap<ActionOffer>((offer) => {
      const name = clean(offer.name)
      if (!name) return []
      return [
        {
          name,
          tag: clean(offer.tag),
          text: clean(offer.text),
          detail: clean(offer.detail),
          was: clean(offer.was),
          now: clean(offer.now),
        },
      ]
    }),
    note: clean(doc.note),
    href: doc.ctaHref.trim(),
    cta: doc.ctaLabel.trim(),
    media: actionMedia(doc, fileSrc),
  }
}
