import type { Block } from 'payload'

/**
 * A list with icons (vewao-clients#101): short highlighted points, e.g. a
 * product's key ingredients. A block inside rich text, so editors can place it
 * in any text. On a computer the items stand in a row, icon above text; on a
 * phone in a column, icon left of the text. Without an icon the storefront
 * draws a circle with a gradient in the logo's colours.
 */
export const IconList: Block = {
  slug: 'iconList',
  labels: { singular: 'Seznam s ikonami', plural: 'Seznamy s ikonami' },
  fields: [
    { name: 'heading', label: 'Nadpis (nepovinný)', type: 'text' },
    {
      name: 'items',
      label: 'Položky',
      type: 'array',
      required: true,
      minRows: 1,
      maxRows: 8,
      labels: { singular: 'Položka', plural: 'Položky' },
      admin: { initCollapsed: false },
      fields: [
        {
          name: 'icon',
          label: 'Ikona',
          type: 'upload',
          relationTo: 'media',
          admin: { description: 'Nepovinná. Bez ikony se ukáže kruh s barevným přechodem z barev loga.' },
        },
        { name: 'title', label: 'Název', type: 'text', required: true },
        { name: 'subtitle', label: 'Podnázev', type: 'text', admin: { description: 'Drobný řádek pod názvem, např. latinský název.' } },
        { name: 'text', label: 'Text', type: 'textarea', admin: { description: 'Krátký text, nejvýš pár vět.' } },
      ],
    },
  ],
}
