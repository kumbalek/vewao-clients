import { readFileSync } from "node:fs"
import { basename, resolve } from "node:path"

import config from "@payload-config"
import { getPayload } from "payload"

/**
 * Creates the home page's actions (Úvodní stránka → Akce, owner 2026-12-02)
 * from seed/home-actions.json:
 *
 *   pnpm cms:import-home-actions ../seed/home-actions.json
 *
 * Only actions whose title does not exist yet are created, published, in the
 * file's order; an existing one is left exactly as editors made it. Each image
 * is downloaded from its URL and uploaded to the CMS's media with its alt.
 */

type Action = {
  title: string
  image?: { url: string; alt: string }
  [field: string]: unknown
}

async function main() {
  const file = process.argv.at(-1)
  if (!file?.endsWith(".json")) throw new Error("Pass the file, e.g. ../seed/home-actions.json")
  const { actions } = JSON.parse(readFileSync(resolve(file), "utf8")) as { actions: Action[] }
  const payload = await getPayload({ config })
  const counts = { created: 0, existing: 0 }

  for (const { image, ...action } of actions) {
    const { docs } = await payload.find({
      collection: "home-actions", where: { title: { equals: action.title } }, draft: true, depth: 0, limit: 1, overrideAccess: true,
    })
    if (docs.length) {
      console.log(`exists  ${action.title}`)
      counts.existing++
      continue
    }

    let mediaId: number | undefined
    if (image) {
      const response = await fetch(image.url)
      if (!response.ok) throw new Error(`${image.url}: HTTP ${response.status}`)
      const data = Buffer.from(await response.arrayBuffer())
      const media = await payload.create({
        collection: "media",
        data: { alt: image.alt },
        file: {
          data,
          mimetype: response.headers.get("content-type") ?? "image/jpeg",
          name: basename(new URL(image.url).pathname),
          size: data.length,
        },
        overrideAccess: true,
      })
      mediaId = media.id as number
    }

    await payload.create({
      collection: "home-actions",
      data: { ...action, ...(mediaId ? { image: mediaId } : {}), _status: "published" } as never,
      overrideAccess: true,
    })
    console.log(`created ${action.title}`)
    counts.created++
  }
  console.log(`Home actions: ${counts.created} created, ${counts.existing} already there`)
}

// `payload run` exits once the module has been evaluated; see import-product-texts.ts.
// @ts-expect-error TS1378
await main()
