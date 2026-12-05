import Image from "next/image"

import { cmsMediaUrl, listCmsNews, type CmsBlock } from "@lib/cms/client"
import CmsRichText from "./cms-rich-text"
import { CategoryProducts, ComparisonTable, ProductCard, QuoteFigure, SelectedProducts } from "./shared-sections"
import type { LexicalNode, LexicalState } from "@lib/cms/lexical"
import { ButtonLink, Container, Heading, MediaFrame, Section, Text } from "@modules/design-system"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

import EditLink from "./edit-link"

type Context = { countryCode: string; draft: boolean; edit: boolean }

/** Rich text split into runs of text and single content blocks, which render wider. */
function segments(state: LexicalState): { wide: boolean; state: LexicalState }[] {
  const root = state?.root
  if (!root) return []
  const runs: { wide: boolean; nodes: LexicalNode[] }[] = []
  for (const node of root.children ?? []) {
    const wide = node.type === "block"
    const last = runs.at(-1)
    if (last && !wide && !last.wide) last.nodes.push(node)
    else runs.push({ wide, nodes: [node] })
  }
  return runs.map((run) => ({ wide: run.wide, state: { root: { ...root, children: run.nodes } } }))
}

/** Editors' button labels can be long: they wrap on a phone instead of widening the page. */
const wrappingButton = "h-auto min-h-11 max-w-full whitespace-normal py-3 text-center"

/** Internal links only: editors type paths such as /contact. */
const internal = (href: string | null | undefined) => (href && /^\/(?![/\\])/.test(href) ? href : null)

/** Renders CMS page sections on the design system; editors never style them. */
export default async function CmsBlocks({ blocks, context }: { blocks: CmsBlock[]; context: Context }) {
  return (
    <>
      {blocks.map((block, index) => (
        // A hero opening the page carries its H1 (microsites, vewao-clients#103).
        <CmsBlockView key={block.id} block={block} context={context} h1={index === 0 && block.blockType === "hero"} />
      ))}
    </>
  )
}

async function CmsBlockView({ block, context, h1 = false }: { block: CmsBlock; context: Context; h1?: boolean }) {
  switch (block.blockType) {
    case "hero":
      return (
        <Section spacing="md">
          <Container width="content" className="grid items-center gap-8 small:grid-cols-2">
            <div className="flex flex-col gap-4">
              <Heading level={h1 ? 1 : 2} size={h1 ? "display" : "xl"}>
                {block.heading}
              </Heading>
              {block.text && <Text size="lead" tone="subtle">{block.text}</Text>}
              {block.cta?.label && block.cta.href?.startsWith("/") && (
                <div>
                  <ButtonLink href={block.cta.href} className={wrappingButton}>{block.cta.label}</ButtonLink>
                </div>
              )}
            </div>
            {block.image && typeof block.image === "object" && (
              <MediaFrame ratio="landscape">
                <Image src={cmsMediaUrl(block.image)} alt={block.image.alt} fill unoptimized className="object-cover" sizes="(min-width: 1024px) 50vw, 100vw" />
              </MediaFrame>
            )}
          </Container>
        </Section>
      )
    case "richText":
      // Text keeps its reading width; a content block such as an icon list
      // (#101) gets the page's width, so its items stand in one row.
      return (
        <Section spacing="md" className="flex flex-col gap-8">
          {segments(block.content).map((segment, index) =>
            segment.wide ? (
              <Container key={index} width="content">
                <CmsRichText state={segment.state} />
              </Container>
            ) : (
              <Container key={index} width="text" className="prose-cms flex flex-col gap-4 text-ink [&_a]:underline [&_h2]:text-2xl [&_h3]:text-xl [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6">
                <CmsRichText state={segment.state} />
              </Container>
            )
          )}
        </Section>
      )
    case "newsList": {
      const news = await listCmsNews(block.limit ?? 3, context.draft)
      return (
        <Section spacing="md">
          <Container width="content" className="flex flex-col gap-8">
            {block.heading && <Heading level={2} size="lg" className="text-center">{block.heading}</Heading>}
            <ul className="grid gap-6 small:grid-cols-3" data-testid="cms-news">
              {news.map((item) => (
                <li key={item.id} className="flex flex-col gap-2 rounded-card bg-surface p-6">
                  <Heading level={3} size="md">{item.title}</Heading>
                  <Text tone="subtle">{item.perex}</Text>
                  {context.edit && <EditLink collection="news" id={item.id} label={`Upravit novinku ${item.title}`} />}
                </li>
              ))}
            </ul>
          </Container>
        </Section>
      )
    }
    case "productFeature": {
      const handle = typeof block.product === "object" ? block.product.handle : null
      if (!handle) return null
      return (
        <Section spacing="md">
          <Container width="content" className="grid items-center gap-8 small:grid-cols-[1fr_2fr]">
            <ProductCard countryCode={context.countryCode} handle={handle} />
            {block.note && <Text size="lead">{block.note}</Text>}
          </Container>
        </Section>
      )
    }
    case "quote":
      return (
        <Section spacing="md">
          <Container width="text" className="flex flex-col gap-6">
            {block.heading && <Heading level={2} size="lg">{block.heading}</Heading>}
            <QuoteFigure text={block.text} author={block.author} role={block.role} portrait={block.portrait} />
          </Container>
        </Section>
      )
    case "comparisonTable":
      return (
        <Section spacing="md">
          <Container width="content" className="flex flex-col gap-6">
            {block.heading && <Heading level={2} size="lg">{block.heading}</Heading>}
            {block.intro && <Text tone="subtle" className="max-w-3xl">{block.intro}</Text>}
            <ComparisonTable columns={block.columns} rows={block.rows} highlightColumn={block.highlightColumn} />
          </Container>
        </Section>
      )
    case "productRail":
      return (
        <Section spacing="md">
          <Container width="page" className="flex flex-col gap-8">
            {(block.heading || block.linkLabel) && (
              <div className="flex flex-wrap items-end justify-between gap-4">
                {block.heading && <Heading level={2} size="lg">{block.heading}</Heading>}
                {block.linkLabel && (
                  <LocalizedClientLink href={`/categories/${block.category}`} className="text-sm underline underline-offset-4">
                    {block.linkLabel}
                  </LocalizedClientLink>
                )}
              </div>
            )}
            <CategoryProducts countryCode={context.countryCode} category={block.category} limit={block.limit} />
          </Container>
        </Section>
      )
    case "selectedProducts":
      return (
        <Section spacing="md">
          <Container width="page" className="flex flex-col gap-8">
            {block.heading && <Heading level={2} size="lg">{block.heading}</Heading>}
            <SelectedProducts countryCode={context.countryCode} products={block.products} />
          </Container>
        </Section>
      )
    case "ctaBand": {
      const href = internal(block.buttonHref)
      return (
        <Section spacing="md">
          <Container width="content">
            <div className="flex flex-col items-start gap-4 rounded-card bg-surface p-8 small:flex-row small:items-center small:justify-between small:p-12" data-testid="cms-cta-band">
              <div className="flex max-w-2xl flex-col gap-2">
                <Heading level={2} size="lg">{block.heading}</Heading>
                {block.text && <Text tone="subtle">{block.text}</Text>}
              </div>
              {href && <ButtonLink href={href} className={wrappingButton}>{block.buttonLabel}</ButtonLink>}
            </div>
          </Container>
        </Section>
      )
    }
    default:
      return null
  }
}
