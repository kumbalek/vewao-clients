import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload'

import { isEditor, publishedOrPreview } from '../access/roles'
import { revalidateOnDelete, revalidateOnPublish } from '../hooks/revalidate-storefront'

const tags = () => ['cms:home-magazine']

/** The list names each entry by the headline the home page shows: its own, else the article's. */
const fillLabel: CollectionBeforeChangeHook = async ({ data, req }) => {
  const own = typeof data.title === 'string' ? data.title.trim() : ''
  if (own) return { ...data, label: own }
  const article = data.article as number | { id: number } | null | undefined
  const id = typeof article === 'object' ? article?.id : article
  if (!id) return data
  try {
    const found = await req.payload.findByID({
      collection: 'articles',
      id,
      depth: 0,
      draft: true,
      overrideAccess: true,
      req,
      select: { title: true },
    })
    return { ...data, label: found.title }
  } catch {
    return data
  }
}

/**
 * The home page's Magazín (owner, 2026-12-03, vewao-clients#122): articles at
 * the foot of the page, each its photo beside a few paragraphs the editors
 * pick from it, under the article's title or a headline of their own
 * (2026-12-04). Editors drag them into order.
 */
export const HomeMagazine: CollectionConfig = {
  slug: 'home-magazine',
  labels: { singular: 'Článek z magazínu', plural: 'Magazín' },
  orderable: true,
  admin: {
    group: 'Úvodní stránka',
    useAsTitle: 'label',
    defaultColumns: ['label', 'article', '_status', 'updatedAt'],
    description:
      'Články na konci úvodní stránky, v tomto pořadí (přetáhněte je): fotka článku a vedle ní vybrané odstavce.',
  },
  access: { read: publishedOrPreview, create: isEditor, update: isEditor, delete: isEditor },
  versions: { drafts: { autosave: { interval: 800 } }, maxPerDoc: 50 },
  hooks: {
    beforeChange: [fillLabel],
    afterChange: [revalidateOnPublish(tags)],
    afterDelete: [revalidateOnDelete(tags)],
  },
  fields: [
    {
      name: 'article',
      label: 'Článek',
      type: 'relationship',
      relationTo: 'articles',
      required: true,
      admin: { description: 'Fotka a odkaz se vezmou z článku, nadpis také, pokud nevyplníte vlastní.' },
    },
    {
      name: 'title',
      label: 'Nadpis',
      type: 'text',
      admin: { description: 'Vlastní nadpis na úvodní stránce. Prázdné: nadpis článku.' },
    },
    {
      name: 'text',
      label: 'Odstavce',
      type: 'textarea',
      admin: {
        rows: 12,
        description: '2–3 odstavce z článku, oddělené prázdným řádkem. Prázdné: perex článku.',
      },
    },
    // Filled on save. Not hidden: the list leaves hidden fields out, its title column included.
    {
      name: 'label',
      label: 'V seznamu',
      type: 'text',
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Nadpis, který úvodní stránka ukáže; doplní se při uložení.',
      },
    },
  ],
}
