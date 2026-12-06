import type { CollectionConfig } from 'payload'

import { isEditor, publishedOrPreview } from '../access/roles'
import { pageBlocks } from '../blocks'
import { previewAdmin, shareLinkField } from '../fields/preview'
import { procedurePath, procedureSlugField } from '../fields/procedure-slug'
import { seoField } from '../fields/seo'
import { revalidateOnDelete, revalidateOnPublish } from '../hooks/revalidate-storefront'

// cms:pages: the list of pages, for the sitemap.
const tags = (doc: Record<string, unknown>) => (doc.slug ? ['cms:pages', `cms:pages:${doc.slug}`] : ['cms:pages'])
// Spike: CMS pages render at /cz/cms/<slug> so they never replace live pages.
// Microsites and other pages share /cz/<slug> with the procedures (vewao-clients#103).
const pathFor = procedurePath

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Stránka', plural: 'Stránky a microsity' },
  admin: {
    useAsTitle: 'title',
    description: 'Samostatné stránky na /cz/<slug>, např. microsity pro kampaně. Úvodní blok na začátku je nadpis stránky (H1); bez něj je nadpisem Název.',
    defaultColumns: ['title', 'slug', '_status', 'updatedAt'],
    ...previewAdmin(pathFor),
  },
  access: { read: publishedOrPreview, create: isEditor, update: isEditor, delete: isEditor },
  versions: {
    drafts: { autosave: { interval: 800 }, schedulePublish: true },
    maxPerDoc: 100,
  },
  hooks: { afterChange: [revalidateOnPublish(tags)], afterDelete: [revalidateOnDelete(tags)] },
  fields: [
    { name: 'title', label: 'Název', type: 'text', required: true },
    procedureSlugField('pages', 'Např. ultherapy. Stránka bude na /cz/<slug>.'),
    shareLinkField(pathFor),
    {
      type: 'tabs',
      tabs: [
        { label: 'Obsah', fields: [{ name: 'layout', label: 'Obsah stránky', type: 'blocks', blocks: pageBlocks }] },
        { label: 'SEO', fields: [seoField] },
      ],
    },
  ],
}
