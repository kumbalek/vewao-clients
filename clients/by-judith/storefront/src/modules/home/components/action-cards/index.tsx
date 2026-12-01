import { listMenuCategories } from "@lib/data/categories"
import { listActiveSales } from "@lib/data/sale-labels"
import { findMenuCategory, type MenuCategory } from "@lib/util/menu-categories"

import ActionCardsClient, { type ActionCard } from "./action-cards"

/**
 * The Christmas actions on the home page (owner, 2026-12-01), their texts
 * from the owner's document "Texty základ na akce web a tisk", sections 1-4
 * (prices as written there; "Baby Botox", not "botulotoxin", as the document
 * corrects). A card shows while one of its sales runs in the e-shop
 * administration, so its prices never outlive the campaign; its link and
 * image are its category's. Prototype: the cards live here, like the hero's
 * slides.
 */
const ACTIONS: (Omit<ActionCard, "href" | "image"> & { sales: string[]; category: string })[] = [
  {
    key: "ultherapy",
    sales: ["VANOCE-ULTHERAPY-10", "VANOCE-ULTHERAPY-20", "VANOCE-ULTHERAPY-PLUS-10", "VANOCE-ULTHERAPY-PLUS-20"],
    category: "ultherapy",
    brand: "Clinic by JuditH · Ultherapy®",
    title: "Daruj mládí bez skalpelu",
    lead: [
      "Darujte pod stromeček to nejcennější – pocit sebevědomí a přirozeně mladistvý vzhled bez jediného řezu.",
      "Neinvazivní lifting Ultherapy® Prime cílí přesně do hlubokých vrstev pokožky (SMAS), kde probouzí tvorbu vlastního kolagenu. Žádná rekonvalescence, žádné jizvy – pouze postupné, přirozené zpevnění kontur s efektem přetrvávajícím 1 až 2 roky.",
    ],
    offersTitle: "Vánoční edice dárkových voucherů Clinic by JuditH",
    offers: [
      { name: "1 oblast", text: "sleva 10 % (např. Brow lift za 5 400 Kč)" },
      { name: "Kombinace 2 oblastí", text: "sleva 20 % na obě zóny (např. Lower face + krk se slevou 7 400 Kč)" },
      {
        name: "Varianta Facelift nebo Fullfacelift",
        text: "bezplatný vánoční upgrade na verzi Prime+ s větším počtem impulsů (ušetříte 15 000 Kč)",
      },
    ],
    note: "Platnost voucheru je 6 měsíců – obdarovaná si termín v klidu zvolí až do konce června.",
    cta: "Vybrat voucher",
  },
  {
    key: "beauty",
    sales: ["Vánoční ceny"],
    category: "estetika",
    brand: "Clinic by JuditH",
    title: "Daruj krásu",
    lead: [],
    offers: [
      {
        name: "Modelace a hydratace rtů Lips by Boris Jegorov",
        text: "Přirozená plnost, dokonalé kontury a hloubková hydratace. To jsou oblíbené Jegorovky, neboli rty od MUDr. Borise Jegorova. Letos je můžete darovat za cenu, která potěší každého Ježíška.",
        detail: "1 ml Neuvia HA",
        was: "7 900 Kč",
        now: "6 600 Kč",
      },
      {
        name: "Vyhlazení mimických vrásek – Baby Botox",
        text: "Prémiový Baby Botox pro uvolnění vrásek na čele, mezi obočím (glabela) a v okolí očí. Výsledkem je odpočatý, mladistvý výraz při zachování přirozené mimiky, který potěší nejen pod stromečkem.",
        detail: "50 jednotek látky Bocouture",
        was: "6 900 Kč",
        now: "5 600 Kč",
      },
      {
        name: "Blefaroplastika – plastická operace horních očních víček",
        text: "Precizní chirurgický zákrok pod vedením zkušeného plastického chirurga, který odstraní nadbytečnou kůži víček, otevře pohled a zbaví obličej unaveného výrazu na mnoho let, nejen na Vánoce.",
        was: "17 000 Kč",
        now: "11 900 Kč",
      },
    ],
    cta: "Vybrat voucher",
  },
  {
    key: "herbs",
    sales: ["VANOCE-HERBS-2PLUS1"],
    category: "herbs",
    brand: "Herbs by JuditH",
    title: "Darujte zdraví s vánoční akcí 2 + 1 ZDARMA",
    lead: [
      "Podpořte imunitu, vitalitu a celkovou harmonii organismu svých blízkých silou tradiční čínské fytoterapie. Při nákupu dvou balení bylinných tablet Herbs by JuditH získáváte třetí balení ZDARMA.",
    ],
    offers: [
      {
        name: "Ideální pod stromeček",
        text: "Nakombinujte bylinnou kúru pro sebe i své blízké a využijte vánoční zvýhodnění 2 + 1 dle vašeho výběru zdarma do vyprodání zásob.",
      },
    ],
    cta: "Vybrat bylinky",
  },
  {
    key: "acupuncture",
    sales: ["Vánoční ceny"],
    category: "vychodni-medicina",
    brand: "Acupuncture by JuditH",
    title: "Vouchery na celostní diagnostiku a akupunkturu",
    lead: [
      "Zdraví a vnitřní rovnováha jsou tím nejcennějším dárkem. Využijte mimořádné vánoční cenové zvýhodnění na vstupní diagnostiku i ucelenou terapeutickou kúru:",
    ],
    offers: [
      {
        name: "Vstupní osobní diagnostika Judity Halvové",
        tag: "sleva 50 %",
        text: "Komplexní 45minutové vyšetření podle principů tradiční čínské medicíny (diagnostika z jazyka, pulzu a celkové konstituce), na jehož základě stanovíme přesný plán terapie a úpravy životosprávy na míru.",
        was: "3 000 Kč",
        now: "1 500 Kč",
      },
      {
        name: "Balíček 5× akupunktura u senior terapeuta",
        tag: "sleva 5 000 Kč",
        text: "Ucelená terapeutická kúra zaměřená na odstranění chronických bolestí, harmonizaci nervového systému, podporu spánku a hlubokou regeneraci organismu pod vedením našich senior terapeutů.",
        was: "15 000 Kč",
        now: "10 000 Kč",
      },
    ],
    cta: "Vybrat voucher",
  },
]

export default async function ActionCards() {
  const active = await listActiveSales()
  const running = new Set([...active.promotions, ...active.price_lists])
  const actions = ACTIONS.filter((action) => action.sales.some((code) => running.has(code)))
  if (!actions.length) return null

  const categories = await listMenuCategories().catch(() => [] as MenuCategory[])
  const cards = actions.map<ActionCard>(({ sales: _sales, category: handle, ...card }) => {
    const category = findMenuCategory(categories, handle)
    return { ...card, href: category ? `/categories/${category.handle}` : "/shop", image: category?.image ?? null }
  })
  return <ActionCardsClient cards={cards} />
}
