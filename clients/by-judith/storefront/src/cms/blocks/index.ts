import type { Block } from 'payload'

// Page sections. Each maps to one storefront component built on the design
// system, so editors fill in content and never style it.

export const Hero: Block = {
  slug: 'hero',
  labels: { singular: 'Úvodní blok', plural: 'Úvodní bloky' },
  fields: [
    { name: 'heading', label: 'Nadpis', type: 'text', required: true },
    { name: 'text', label: 'Text', type: 'textarea' },
    { name: 'image', label: 'Obrázek', type: 'upload', relationTo: 'media' },
    {
      name: 'cta',
      label: 'Tlačítko',
      type: 'group',
      fields: [
        { name: 'label', label: 'Text tlačítka', type: 'text' },
        { name: 'href', label: 'Odkaz (např. /store)', type: 'text' },
      ],
    },
  ],
}

export const RichText: Block = {
  slug: 'richText',
  labels: { singular: 'Text', plural: 'Texty' },
  fields: [{ name: 'content', label: 'Obsah', type: 'richText', required: true }],
}

export const NewsList: Block = {
  slug: 'newsList',
  labels: { singular: 'Novinky', plural: 'Novinky' },
  fields: [
    { name: 'heading', label: 'Nadpis', type: 'text', defaultValue: 'Novinky a slevy' },
    { name: 'limit', label: 'Počet novinek', type: 'number', defaultValue: 3, min: 1, max: 12 },
  ],
}

export const ProductFeature: Block = {
  slug: 'productFeature',
  labels: { singular: 'Produkt', plural: 'Produkty' },
  fields: [
    { name: 'product', label: 'Produkt', type: 'relationship', relationTo: 'products', required: true },
    { name: 'note', label: 'Doprovodný text', type: 'textarea' },
  ],
}

/** A testimonial or a quote, with who said it (microsites, vewao-clients#103). */
export const Quote: Block = {
  slug: 'quote',
  labels: { singular: 'Citace', plural: 'Citace' },
  fields: [
    { name: 'heading', label: 'Nadpis (H2, nepovinný)', type: 'text' },
    { name: 'text', label: 'Citace', type: 'textarea', required: true },
    { name: 'author', label: 'Autor', type: 'text', required: true },
    { name: 'role', label: 'Kdo to je', type: 'text', admin: { description: 'Např. herečka a zpěvačka.' } },
    // A small round portrait beside the name (owner, 2026-12-05).
    {
      name: 'portrait',
      label: 'Portrét',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Malá kulatá fotka vlevo vedle jména, nejlépe čtvercová. Prázdné = počáteční písmeno.' },
    },
  ],
}

/** A comparison table, e.g. the original against copies. The first column names the rows. */
export const ComparisonTable: Block = {
  slug: 'comparisonTable',
  labels: { singular: 'Srovnávací tabulka', plural: 'Srovnávací tabulky' },
  fields: [
    { name: 'heading', label: 'Nadpis (H2)', type: 'text' },
    { name: 'intro', label: 'Úvod', type: 'textarea' },
    {
      name: 'columns',
      label: 'Sloupce',
      type: 'array',
      required: true,
      minRows: 2,
      maxRows: 5,
      labels: { singular: 'Sloupec', plural: 'Sloupce' },
      fields: [{ name: 'label', label: 'Záhlaví', type: 'text', required: true }],
    },
    {
      name: 'rows',
      label: 'Řádky',
      type: 'array',
      required: true,
      minRows: 1,
      labels: { singular: 'Řádek', plural: 'Řádky' },
      fields: [
        {
          name: 'cells',
          label: 'Buňky (zleva, jako sloupce)',
          type: 'array',
          required: true,
          minRows: 2,
          maxRows: 5,
          labels: { singular: 'Buňka', plural: 'Buňky' },
          fields: [{ name: 'text', label: 'Text', type: 'text', required: true }],
        },
      ],
    },
    {
      name: 'highlightColumn',
      label: 'Zvýraznit sloupec (číslo)',
      type: 'number',
      min: 2,
      max: 5,
      admin: { description: 'Např. 2 = druhý sloupec, naše nabídka.' },
    },
  ],
}

/** Products of a shop category with their prices and add-to-cart, e.g. the Herbs. */
export const ProductRail: Block = {
  slug: 'productRail',
  labels: { singular: 'Produkty z kategorie', plural: 'Produkty z kategorie' },
  fields: [
    { name: 'heading', label: 'Nadpis (H2)', type: 'text' },
    { name: 'category', label: 'Kategorie e-shopu (handle)', type: 'text', required: true, admin: { description: 'Např. gold-edition, acute, ultherapy.' } },
    { name: 'limit', label: 'Počet produktů', type: 'number', defaultValue: 8, min: 1, max: 24 },
    { name: 'linkLabel', label: 'Text odkazu na kategorii', type: 'text', admin: { description: 'Např. Zobrazit celou řadu. Prázdné = bez odkazu.' } },
  ],
}

/** Products an editor picks from the shop's, in their order: one row that scrolls sideways (owner, 2026-12-05). */
export const SelectedProducts: Block = {
  slug: 'selectedProducts',
  labels: { singular: 'Vybrané produkty', plural: 'Vybrané produkty' },
  fields: [
    { name: 'heading', label: 'Nadpis (H2)', type: 'text' },
    {
      name: 'products',
      label: 'Produkty',
      type: 'relationship',
      relationTo: 'products',
      hasMany: true,
      required: true,
      admin: { description: 'V řadě v tomto pořadí (přetažením). Produkt, který se v e-shopu neprodává, se nezobrazí.' },
    },
  ],
}

/** A closing call to action: heading, text and one button. */
export const CtaBand: Block = {
  slug: 'ctaBand',
  labels: { singular: 'Výzva k akci', plural: 'Výzvy k akci' },
  fields: [
    { name: 'heading', label: 'Nadpis (H2)', type: 'text', required: true },
    { name: 'text', label: 'Text', type: 'textarea' },
    { name: 'buttonLabel', label: 'Text tlačítka', type: 'text', required: true },
    { name: 'buttonHref', label: 'Odkaz (např. /contact)', type: 'text', required: true },
  ],
}

export const pageBlocks = [Hero, RichText, Quote, ComparisonTable, ProductFeature, ProductRail, SelectedProducts, NewsList, CtaBand]
