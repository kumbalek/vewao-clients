import type { CollectionConfig } from 'payload'

import { isEditor } from '../access/roles'

/**
 * Videos, apart from Media (owner, 2026-12-02: an action card shows either
 * an image or a video), so no image field elsewhere offers a video the site
 * would show as a broken image. For the web: short, without sound, MP4
 * (H.264) or WebM, a few MB at most.
 */
export const Videos: CollectionConfig = {
  slug: 'videos',
  labels: { singular: 'Video', plural: 'Videa' },
  access: { read: () => true, create: isEditor, update: isEditor, delete: isEditor },
  admin: { description: 'Krátká videa bez zvuku pro web (MP4 nebo WebM, nejvýš pár MB).' },
  fields: [
    // What it shows, for screen readers.
    { name: 'alt', label: 'Popis videa', type: 'text', required: true },
    {
      name: 'poster',
      label: 'Náhledový obrázek',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Ukáže se, než se video načte, a místo videa, kde se samo nepouští.' },
    },
  ],
  upload: {
    mimeTypes: ['video/mp4', 'video/webm'],
    // Without S3 (dev, localhost) the files go into the media folder, which is
    // the server's cms-media volume; /app/videos would be lost on every deploy
    // and is not writable in the image. Relative to the working directory.
    staticDir: 'media/videos',
  },
}
