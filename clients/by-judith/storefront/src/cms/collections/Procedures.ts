import { APIError, type CollectionBeforeDeleteHook, type CollectionBeforeValidateHook, type CollectionConfig, type Field, type Validate, type Where } from 'payload'

import { isEditor, publishedOrPreview } from '../access/roles'
import { ComparisonTable, ProductFeature, ProductRail, Quote, SelectedProducts } from '../blocks'
import { preparationPoints, procedureSections } from '../blocks/sections'
import { previewAdmin, shareLinkField } from '../fields/preview'
import { procedurePath, procedureSlugField } from '../fields/procedure-slug'
import { seoField } from '../fields/seo'
import { validateVariant } from '../lib/medusa-variants'
import { revalidateOnDelete, revalidateOnPublish } from '../hooks/revalidate-storefront'

// The menu, the category pages, the procedures and Ceník share one list.
const tags = () => ['cms:procedures']

type Ref = number | { id: number } | null | undefined
const refId = (value: Ref) => (value && typeof value === 'object' ? value.id : value) ?? null

/** A sub-procedure takes its parent's category, so it is stored only once. */
const categoryFromParent: CollectionBeforeValidateHook = ({ data, originalDoc }) => {
  // A partial update may leave the parent out; then the stored one applies.
  const parent = data && 'parent' in data ? data.parent : originalDoc?.parent
  if (data && refId(parent)) data.category = null
  return data
}

/** One level of sub-procedures: the parent must itself be a procedure without a parent. */
const validateParent: Validate = async (value: Ref, { req, id }) => {
  const parentId = refId(value)
  if (!parentId) return true
  if (id !== undefined && parentId === Number(id)) return 'Procedura nemůže být nadřazená sama sobě.'
  const parent = await req.payload.findByID({ collection: 'procedures', id: parentId, depth: 0, draft: true, overrideAccess: true, req })
  if (refId(parent.parent as Ref)) return 'Vyberte proceduru bez nadřazené procedury: podprocedury mají jen jednu úroveň.'
  if (id !== undefined) {
    const { totalDocs } = await req.payload.count({ collection: 'procedures', where: { parent: { equals: id } }, overrideAccess: true, req })
    if (totalDocs > 0) return 'Tato procedura má vlastní podprocedury, nemůže být podprocedurou.'
  }
  return true
}

const validateCategory: Validate = (value: Ref, { siblingData }) =>
  refId(value) || refId((siblingData as { parent?: Ref }).parent) ? true : 'Vyberte kategorii, nebo nadřazenou proceduru.'

/**
 * The shop's product a price comes from (#128): its price and a link to it
 * stand in for the typed price. A product with several variants (Ultherapy
 * areas) takes one by name; without one, its cheapest price, "od …" if they differ.
 */
const productFields = (product: string, variant: string): Field => ({
  type: 'row',
  fields: [
    {
      name: product,
      label: 'Produkt v e-shopu',
      type: 'relationship',
      relationTo: 'products',
      admin: { width: '55%', description: 'Nepovinné. Zobrazí se cena produktu z e-shopu a odkaz na něj.' },
    },
    {
      name: variant,
      label: 'Varianta',
      type: 'text',
      validate: validateVariant(product),
      admin: {
        width: '45%',
        condition: (_data, siblingData) => Boolean(siblingData?.[product]),
        description: 'Název varianty v e-shopu, např. Brow lift. Prázdné = nejnižší cena produktu, u více cen „od …“.',
      },
    },
  ],
})

/** A row's price: typed, or from its product. */
const priceOrProduct: Validate = (value, { siblingData }) =>
  (typeof value === 'string' && value.trim()) || (siblingData as { product?: unknown }).product ? true : 'Vyplňte cenu, nebo vyberte produkt.'

/** Deleting a procedure would leave its sub-procedures without a place in the menu. */
const keepSubProcedures: CollectionBeforeDeleteHook = async ({ req, id }) => {
  const { totalDocs } = await req.payload.count({ collection: 'procedures', where: { parent: { equals: id } }, overrideAccess: true, req })
  if (totalDocs > 0) throw new APIError('Procedura má podprocedury: nejdřív je přesuňte, nebo smažte.', 400, null, true)
}

/**
 * Procedures and their sub-procedures (#43). A procedure belongs to a
 * category; a sub-procedure (western medicine) belongs to a procedure and
 * takes its category. Prices live here, so Ceník and the procedure pages
 * never disagree.
 */
export const Procedures: CollectionConfig = {
  slug: 'procedures',
  labels: { singular: 'Procedura', plural: 'Procedury' },
  // Editors drag procedures into menu order in the list view.
  orderable: true,
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'category', 'parent', '_status'],
    listSearchableFields: ['name', 'slug'],
    group: 'Procedury',
    ...previewAdmin(procedurePath),
  },
  access: { read: publishedOrPreview, create: isEditor, update: isEditor, delete: isEditor },
  versions: { drafts: { autosave: { interval: 800 }, schedulePublish: true }, maxPerDoc: 100 },
  hooks: {
    beforeValidate: [categoryFromParent],
    beforeDelete: [keepSubProcedures],
    afterChange: [revalidateOnPublish(tags)],
    afterDelete: [revalidateOnDelete(tags)],
  },
  fields: [
    { name: 'name', label: 'Název v menu', type: 'text', required: true },
    procedureSlugField('procedures', 'Např. modelace-rtu. Procedura bude na /cz/<slug>.'),
    {
      name: 'category',
      label: 'Kategorie',
      type: 'relationship',
      relationTo: 'procedure-categories',
      validate: validateCategory,
      admin: {
        position: 'sidebar',
        condition: (data) => !refId(data?.parent),
        description: 'Podprocedury přebírají kategorii nadřazené procedury.',
      },
    },
    {
      name: 'parent',
      label: 'Nadřazená procedura',
      type: 'relationship',
      relationTo: 'procedures',
      validate: validateParent,
      filterOptions: ({ id }) => {
        const topLevel: Where[] = [{ parent: { exists: false } }]
        return { and: id ? [...topLevel, { id: { not_equals: id } }] : topLevel }
      },
      admin: { position: 'sidebar', description: 'Jen u podprocedur, např. Modelace rtů → Injekční aplikace.' },
    },
    shareLinkField(procedurePath),
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Obsah',
          fields: [
            { name: 'title', label: 'Nadpis stránky (H1)', type: 'text', admin: { description: 'Krátký, např. Ultherapy® Prime v Praze. Prázdné = název v menu.' } },
            // The long H1 sentences split in two (owner, 2026-12-05): a short title in the diamond headline, the rest under it.
            {
              name: 'subtitle',
              label: 'Podnadpis',
              type: 'text',
              admin: { description: 'Menší řádek pod nadpisem, např. Budoucnost liftingu bez skalpelu a rekonvalescence.' },
            },
            // One card like the home page's actions under the headline, on every procedure: how the
            // procedure goes in numbered points, under a small heading of its own (owner, 2026-12-05).
            {
              name: 'card',
              label: 'Karta pod nadpisem',
              type: 'group',
              admin: {
                description: 'Karta s videem jako akce na úvodní stránce: jak procedura probíhá, v očíslovaných bodech. Tlačítko karty je Text a Odkaz tlačítka níže.',
              },
              fields: [
                {
                  name: 'heading',
                  label: 'Nadpis karty',
                  type: 'text',
                  admin: { description: 'Malý nadpis nad body. Prázdné = Jak probíhá procedura.' },
                },
                {
                  name: 'points',
                  label: 'Jak procedura probíhá',
                  type: 'array',
                  labels: { singular: 'Bod', plural: 'Body' },
                  admin: {
                    description: 'Krátký název v odznaku s číslem, pod ním popis, např. Diagnostika z pulzu / Čtení stavu vnitřních orgánových okruhů. Prázdné = zatím zástupné body (jak dlouho trvá, pro koho je, co dělá).',
                  },
                  fields: [
                    {
                      type: 'row',
                      fields: [
                        { name: 'label', label: 'Název', type: 'text', required: true, admin: { width: '30%', description: 'Krátký, např. Osobní konzultace' } },
                        { name: 'text', label: 'Text', type: 'textarea', required: true, admin: { width: '70%' } },
                      ],
                    },
                  ],
                },
                {
                  name: 'video',
                  label: 'Video',
                  type: 'upload',
                  relationTo: 'videos',
                  admin: { description: 'V pravém sloupci vedle perexu. Prázdné = obrázek procedury, bez něj zatím video z akce Vouchery na celostní diagnostiku a akupunkturu.' },
                },
              ],
            },
            { name: 'perex', label: 'Perex', type: 'textarea' },
            // The device or preparation of a short procedure (Dermapen™ 4), in its own box in the
            // left column under the card, apart from the content (owner, 2026-12-05).
            {
              name: 'details',
              label: 'Box s podrobnostmi',
              type: 'group',
              admin: {
                description:
                  'Box v levém sloupci pod kartou, např. přístroj nebo preparát krátké procedury (Dermapen™ 4): název, podtitul a vlastnosti. Prázdné = box se neukáže.',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'name', label: 'Název', type: 'text', admin: { width: '50%', description: 'Např. Dermapen™ 4' } },
                    { name: 'tagline', label: 'Podtitul', type: 'text', admin: { width: '50%' } },
                  ],
                },
                preparationPoints,
              ],
            },
            {
              name: 'image',
              label: 'Obrázek',
              type: 'upload',
              relationTo: 'media',
              admin: { description: 'Na kartě procedury v rozcestníku, při sdílení odkazu a na stránce procedury místo videa, když procedura video nemá.' },
            },
            // Procedures also take the microsites' sections, merged into them (owner, 2026-11-30).
            {
              name: 'sections',
              label: 'Obsah stránky',
              type: 'blocks',
              blocks: [...procedureSections, Quote, ComparisonTable, ProductFeature, ProductRail, SelectedProducts],
            },
            // No default button: the clinic has no online booking and vouchers for
            // only some procedures, so editors place each button (owner, 2026-11-30).
            {
              type: 'row',
              fields: [
                { name: 'ctaLabel', label: 'Text tlačítka', type: 'text', admin: { width: '50%', description: 'Např. Koupit jako dárkový poukaz.' } },
                {
                  name: 'ctaHref',
                  label: 'Odkaz tlačítka',
                  type: 'text',
                  validate: (value: unknown) =>
                    !value || /^(\/(?![/\\])|https:\/\/)/.test(String(value)) ? true : 'Odkaz začíná / (stránka e-shopu) nebo https://.',
                  admin: { width: '50%', description: 'Např. /products/<handle poukazu>. Tlačítko se ukáže, jen když je vyplněný text i odkaz.' },
                },
              ],
            },
          ],
        },
        {
          label: 'Rozcestník',
          description: 'Krátké představení na stránce kategorie, u podprocedur na stránce nadřazené procedury.',
          fields: [
            { name: 'annotation', label: 'Anotace', type: 'textarea' },
            { name: 'annotationLink', label: 'Text odkazu', type: 'text', admin: { description: 'Např. Více o vstupní diagnostice TCM →' } },
          ],
        },
        {
          label: 'Cena',
          description:
            'Zobrazí se u procedury i v Ceníku. Ceny jsou volný text, např. „od 4.500 Kč“ nebo „dle doporučení“. U ceny s vybraným produktem se zobrazí cena z e-shopu a odkaz na produkt.',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'priceSummary', label: 'Cena (krátce)', type: 'text', admin: { width: '50%', description: 'Např. od 1.000 Kč. S produktem jen náhrada, když produkt e-shop nenabízí.' } },
                { name: 'duration', label: 'Délka', type: 'text', admin: { width: '50%', description: 'Např. 45 minut' } },
              ],
            },
            productFields('priceProduct', 'priceVariant'),
            {
              name: 'priceRows',
              label: 'Ceník',
              type: 'array',
              labels: { singular: 'Řádek ceníku', plural: 'Řádky ceníku' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'item', label: 'Položka', type: 'text', admin: { width: '55%', description: 'Prázdné = cena celé procedury.' } },
                    {
                      name: 'price',
                      label: 'Cena',
                      type: 'text',
                      validate: priceOrProduct,
                      admin: { width: '35%', description: 'S produktem jen náhrada, když produkt e-shop nenabízí.' },
                    },
                    { name: 'hidden', label: 'Skrýt', type: 'checkbox', admin: { width: '10%' } },
                  ],
                },
                productFields('product', 'variant'),
                // Ultherapy® Prime and Prime Plus, or a senior therapist and Judita herself (#128).
                {
                  name: 'group',
                  label: 'Skupina',
                  type: 'text',
                  admin: { description: 'Nepovinné. Řádky jdoucí po sobě se stejnou skupinou mají společný nadpis, např. Ultherapy® Prime Plus.' },
                },
              ],
            },
          ],
        },
        { label: 'SEO', fields: [seoField] },
      ],
    },
  ],
}
