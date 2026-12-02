import type { CollectionConfig } from 'payload'

import { isEditor, publishedOrPreview } from '../access/roles'
import { revalidateOnDelete, revalidateOnPublish } from '../hooks/revalidate-storefront'

const tags = () => ['cms:home-actions']

/**
 * The home page's actions (owner, 2026-12-01): the cards under the diamond
 * hero that stack as the page scrolls, each a text card with an image card
 * beside it. Editors drag them into order; a card shows while one of its
 * sales runs in the e-shop administration, or always without any.
 */
export const HomeActions: CollectionConfig = {
  slug: 'home-actions',
  labels: { singular: 'Akce', plural: 'Akce' },
  orderable: true,
  admin: {
    group: 'Úvodní stránka',
    useAsTitle: 'title',
    defaultColumns: ['title', 'brand', 'sales', '_status'],
    description: 'Karty pod diamantem na úvodní stránce, v tomto pořadí (přetáhněte je).',
  },
  access: { read: publishedOrPreview, create: isEditor, update: isEditor, delete: isEditor },
  versions: { drafts: { autosave: { interval: 800 } }, maxPerDoc: 50 },
  hooks: { afterChange: [revalidateOnPublish(tags)], afterDelete: [revalidateOnDelete(tags)] },
  fields: [
    // A badge on the text card's top left (owner, 2026-12-02: "Vánoční akce" with a gift).
    {
      type: 'row',
      fields: [
        {
          name: 'badge',
          label: 'Štítek nahoře',
          type: 'text',
          admin: { width: '70%', description: 'Krátce, např. Vánoční akce; prázdné: bez štítku.' },
        },
        {
          name: 'badgeIcon',
          label: 'Ikona štítku',
          type: 'select',
          defaultValue: 'gift',
          options: [
            { label: 'Dárek', value: 'gift' },
            { label: 'Bez ikony', value: 'none' },
          ],
          admin: { width: '30%' },
        },
      ],
    },
    { name: 'brand', label: 'Řádek nad nadpisem', type: 'text', admin: { description: 'Např. Clinic by JuditH.' } },
    { name: 'title', label: 'Nadpis', type: 'text', required: true },
    {
      name: 'lead',
      label: 'Úvodní text',
      type: 'textarea',
      admin: {
        description: 'Odstavce oddělte prázdným řádkem. Kde se karta na obrazovku nevejde, ukáže jen první odstavec, případně žádný.',
      },
    },
    { name: 'offersTitle', label: 'Nadpis nabídek', type: 'text' },
    {
      name: 'offers',
      label: 'Nabídky',
      type: 'array',
      labels: { singular: 'Nabídka', plural: 'Nabídky' },
      admin: { initCollapsed: true },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'name', label: 'Název', type: 'text', required: true, admin: { width: '70%' } },
            { name: 'tag', label: 'Štítek', type: 'text', admin: { width: '30%', description: 'Např. sleva 50 %.' } },
          ],
        },
        {
          name: 'text',
          label: 'Text',
          type: 'textarea',
          admin: {
            description: 'S cenou popis, který se na nízkých obrazovkách skryje; bez ceny podmínky, které následují za názvem a dvojtečkou.',
          },
        },
        {
          type: 'row',
          fields: [
            { name: 'detail', label: 'Za co', type: 'text', admin: { width: '40%', description: 'Např. 1 ml Neuvia HA.' } },
            { name: 'was', label: 'Původní cena', type: 'text', admin: { width: '30%', description: 'Např. 7 900 Kč.' } },
            { name: 'now', label: 'Cena', type: 'text', admin: { width: '30%' } },
          ],
        },
      ],
    },
    { name: 'note', label: 'Poznámka', type: 'textarea' },
    {
      type: 'row',
      fields: [
        { name: 'ctaLabel', label: 'Text tlačítka', type: 'text', required: true, admin: { width: '50%', description: 'Např. Vybrat voucher.' } },
        {
          name: 'ctaHref',
          label: 'Odkaz tlačítka',
          type: 'text',
          required: true,
          validate: (value: unknown) =>
            /^(\/(?![/\\])|https:\/\/)/.test(String(value ?? '')) ? true : 'Odkaz začíná / (stránka e-shopu) nebo https://.',
          admin: { width: '50%', description: 'Např. /categories/herbs.' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'image',
          label: 'Obrázek',
          type: 'upload',
          relationTo: 'media',
          admin: { width: '50%', description: 'Karta s obrázkem vedle textu (na mobilu za ním).' },
        },
        {
          name: 'video',
          label: 'Video',
          type: 'upload',
          relationTo: 'videos',
          admin: { width: '50%', description: 'Místo obrázku; když je vyplněné, obrázek se nepoužije.' },
        },
      ],
    },
    {
      name: 'sales',
      label: 'Kódy akcí',
      type: 'text',
      hasMany: true,
      admin: {
        description:
          'Karta se ukáže jen po dobu, kdy v administraci e-shopu běží některá z těchto akcí (kód promoakce nebo název cenového seznamu). Prázdné: pořád.',
      },
    },
  ],
}
