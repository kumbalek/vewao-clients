import Image from "next/image"

import { renderLexical, type LexicalBlock, type LexicalMedia, type LexicalState } from "@lib/cms/lexical"
import { sameOriginPath } from "@lib/cms/media-url"
import IconList, { type IconListBlock } from "./icon-list"

/** An image in CMS rich text, resized by next/image. Without known dimensions the renderer's plain <img> applies. */
function cmsImage(media: LexicalMedia, key: number) {
  if (!media.width || !media.height) return undefined
  return (
    <Image
      key={key}
      src={sameOriginPath(media.url)}
      alt={media.alt}
      width={media.width}
      height={media.height}
      sizes="(min-width: 1024px) 800px, 100vw"
      className="h-auto w-full"
    />
  )
}

/** Content blocks editors place in rich text (vewao-clients#101). */
function cmsBlock(block: LexicalBlock, key: number) {
  if (block.blockType === "iconList") return <IconList key={key} block={block as IconListBlock} />
  return undefined
}

/** CMS rich text (Payload Lexical), images and content blocks included. Works in server and client components. */
export default function CmsRichText({ state }: { state: LexicalState }) {
  return <>{renderLexical(state, { image: cmsImage, block: cmsBlock })}</>
}
