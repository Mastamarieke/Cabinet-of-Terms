import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { pathToRoot, joinSegments } from "../util/path"
// @ts-ignore
import style from "./styles/entryDrawing.scss"

// The Narrative Typography drawing of an entry, above the semantic field (26-11-2026, Marieke:
// "eerst de tekening dan semantic field"): feel first, then the relations. It reads entry_image,
// entry_image_caption and entry_image_alt from the frontmatter. While the drawing still stands in
// the text itself (![](name.jpg) above the definition quote) it renders nothing, so an entry
// moves over only when its inline drawing is taken out.
const TYPOGRAPHY_URL =
  "https://digitale-alertheid.nl/narrative-typography-the-metaphoric-visualisation-of-terms/"

function hasInlineImage(node: any, name: string): boolean {
  if (!node) return false
  if (node.type === "element" && node.tagName === "img") {
    const src = String(node.properties?.src ?? "")
    if (src.endsWith(name)) return true
  }
  return Array.isArray(node.children) && node.children.some((c: any) => hasInlineImage(c, name))
}

// The opening question (the hook) is the first paragraph in bold italics, ***…***, which
// becomes <p><em><strong>…</strong></em></p>. Under the drawing it is read before the map
// (26-11-2026, proef): look, then the question, then the relations. The paragraph in the text
// is hidden by entryDrawing.scss once the hook stands here.
function textOf(node: any): string {
  if (!node) return ""
  if (node.type === "text") return String(node.value ?? "")
  return Array.isArray(node.children) ? node.children.map(textOf).join("") : ""
}

function findHookNode(tree: any): any | null {
  const top = (tree?.children ?? []).filter((c: any) => c.type === "element")
  const first = top[0]
  if (!first || first.tagName !== "p") return null
  const kids = (first.children ?? []).filter(
    (c: any) => !(c.type === "text" && !String(c.value).trim()),
  )
  if (kids.length !== 1 || kids[0].tagName !== "em") return null
  const inner = (kids[0].children ?? []).filter(
    (c: any) => !(c.type === "text" && !String(c.value).trim()),
  )
  if (inner.length !== 1 || inner[0].tagName !== "strong") return null
  return textOf(inner[0]).trim() ? inner[0] : null
}

// the hook as plain text, except a flip word (Algospeak, 09-12-2026), which keeps its span so the
// tap that turns it into the real word also works in the head of the page
function hookParts(node: any): any[] {
  return (node.children ?? []).map((c: any) => {
    if (c.type === "text") return String(c.value ?? "")
    const cls = c.properties?.className
    const isFlip = c.tagName === "span" && (Array.isArray(cls) ? cls.includes("flip") : cls === "flip")
    if (isFlip) return <span class="flip" data-real={String(c.properties?.dataReal ?? "")}>{textOf(c)}</span>
    return textOf(c)
  })
}

const EntryDrawing: QuartzComponent = ({ fileData, tree }: QuartzComponentProps) => {
  const fm = fileData.frontmatter as Record<string, unknown> | undefined
  const imageName = fm?.entry_image as string | undefined
  if (!imageName) return null
  if (hasInlineImage(tree, imageName)) return null

  const caption = (fm?.entry_image_caption as string | undefined) ?? ""
  const alt = (fm?.entry_image_alt as string | undefined) ?? caption
  const slug = fileData.slug!
  const pageDir = slug.split("/").slice(0, -1).join("/")
  const src = joinSegments(pathToRoot(slug), pageDir, imageName)
  // "By Narrative Typographer Name": the two words become the link to what Narrative Typography is
  const m = caption.match(/^By (?:the )?Narrative Typographer (.+)$/)

  return (
    <figure class="entry-drawing">
      <img src={src} alt={alt} />
      {caption && (
        <figcaption>
          {m ? (
            <>
              By{" "}
              <a href={TYPOGRAPHY_URL} title="Read about Narrative Typography.">
                Narrative Typographer
              </a>{" "}
              {m[1]}
            </>
          ) : (
            caption
          )}
        </figcaption>
      )}
    </figure>
  )
}

EntryDrawing.css = style

// The opening question as the head of the page, level with the menu and the backlinks, before
// the drawing and the date line (01-12-2026, Marieke). On every entry whose hook is a real
// question, with or without a drawing; an entry whose hook is still a statement keeps it in the
// text until it is revised, so an old hook never stands large at the top.
const EntryHookBlock: QuartzComponent = ({ tree }: QuartzComponentProps) => {
  const node = findHookNode(tree)
  if (!node || !textOf(node).trim().endsWith("?")) return null
  return (
    <p class="entry-hook">
      <em>
        <strong>{hookParts(node)}</strong>
      </em>
    </p>
  )
}

export const EntryHook = (() => EntryHookBlock) satisfies QuartzComponentConstructor

export default (() => EntryDrawing) satisfies QuartzComponentConstructor
