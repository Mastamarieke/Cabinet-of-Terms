import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { resolveRelative, pathToRoot, joinSegments, FullSlug } from "../util/path"
// @ts-ignore
import script from "./scripts/cardFinder.inline"
// @ts-ignore
import style from "./styles/cardFinder.scss"

// "Got a card? Type the term here." (02-12-2026). Since 16-12-2026 with a line to the card stand
// (quartz/static/kaartenstandaard/), for whoever has no card at hand.
// The QR code on the printed talk cards leads
// to the front page, and there are many of them, so the way from a card to its entry starts
// here: a field at the top of the front page that finds the card by the word printed on it.
// The cards are the entries with a Narrative Typography drawing (entry_image); a new drawing
// is a new card without further work. Only finding: the moments in which a term first happens
// to the visitor (after Dries Depoorter) stay in quartz/static/prototype-kaart.html (local).

// where the word on the printed card differs from the entry's name
const ON_CARD: Record<string, string> = {
  "IRL (In Real Life)": "In Real Life",
  "Dual-Use Technology": "Dual Use Technology",
  "Sycophancy (AI)": "Sycophancy",
  "Flood the Zone": "Flood the Zone with Shit",
}

export default (() => {
  const CardFinder: QuartzComponent = ({ fileData, allFiles }: QuartzComponentProps) => {
    if (fileData.slug !== "index") return null
    const root = pathToRoot(fileData.slug!)
    const cards = allFiles
      .filter((f) => typeof f.frontmatter?.entry_image === "string" && !(f.slug ?? "").includes("/Sources/"))
      .map((f) => {
        const fm = f.frontmatter as Record<string, unknown>
        const name = String(fm.title ?? fm.term ?? f.slug)
        const img = String(fm.entry_image).replace(/\.[a-z]+$/i, "") + ".png"
        return {
          name,
          also: ON_CARD[name] ?? "",
          href: resolveRelative(fileData.slug!, f.slug as FullSlug),
          img: joinSegments(root, "static", "drawings-small", img),
        }
      })
      .sort((a, b) => a.name.localeCompare(b.name))
    if (cards.length === 0) return null
    return (
      <div class="card-finder">
        <label for="card-q">
          Got a card? <span>Type the term here.</span>
        </label>
        <input id="card-q" type="text" autocomplete="off" autocapitalize="off" spellcheck={false} placeholder="for example: fomo" />
        <ul class="card-hits" aria-live="polite"></ul>
        <p class="card-stand-link">
          No card at hand? <a data-router-ignore="" href={joinSegments(root, "static", "kaartenstandaard") + "/"}>Pick one from the card stand →</a>
        </p>
        <script type="application/json" class="card-data" dangerouslySetInnerHTML={{ __html: JSON.stringify(cards).replace(/</g, "\\u003c") }} />
      </div>
    )
  }
  CardFinder.css = style
  CardFinder.afterDOMLoaded = script
  return CardFinder
}) satisfies QuartzComponentConstructor
