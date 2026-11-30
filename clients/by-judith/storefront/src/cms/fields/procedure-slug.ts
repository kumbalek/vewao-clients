import type { TextField } from 'payload'

import { RESERVED_SLUGS } from '../lib/reserved-slugs'
import { slugFormat } from './preview'

type SlugCollection = 'procedure-categories' | 'procedures' | 'pages'

const owner: Record<SlugCollection, string> = {
  'procedure-categories': 'kategorie',
  procedures: 'procedura',
  pages: 'stránka',
}

/** Where categories, procedures, sub-procedures and pages (microsites) are on the shop: one flat level. */
export const procedurePath = (slug: unknown) => `/cz/${slug}`

/**
 * Categories, procedures and pages share /cz/<slug>: a slug must be free in
 * all three collections and must not be a shop page (cenik, magazin, …).
 */
export function procedureSlugField(own: SlugCollection, description: string): TextField {
  const others = (Object.keys(owner) as SlugCollection[]).filter((collection) => collection !== own)
  return {
    name: 'slug',
    label: 'Adresa (slug)',
    type: 'text',
    required: true,
    unique: true,
    index: true,
    admin: { position: 'sidebar', description },
    validate: async (value, { req }) => {
      const format = slugFormat(value)
      if (format !== true) return format
      if (RESERVED_SLUGS.includes(value as string)) return `Adresa /${value} patří jiné stránce webu.`
      for (const collection of others) {
        const { totalDocs } = await req.payload.count({
          collection,
          where: { slug: { equals: value } },
          overrideAccess: true,
          req,
        })
        if (totalDocs > 0) return `Adresu /${value} už má ${owner[collection]}.`
      }
      return true
    },
  }
}
