import { PageLayout, SharedLayout } from "./quartz/cfg"
import * as Component from "./quartz/components"
import { isWholeVaultPage } from "./quartz/components/VaultMap"

// components shared across all pages
export const sharedPageComponents: SharedLayout = {
  head: Component.Head(),
  header: [],
  // the red band with the name of the Cabinet and the title row (07-11-2026)
  afterBody: [Component.Masthead()],
  footer: Component.Footer({
    links: {
      // the Quartz credit stays; Quartz's own Discord is not a place for this project (08-11-2026)
      GitHub: "https://github.com/jackyzha0/quartz",
    },
  }),
}

// the three pages about the Cabinet (07-11-2026: the front page split in three); they link to
// no terms of their own, so a local graph there showed one lonely dot
const ABOUT_PAGES = ["index", "how-it-is-made", "how-an-entry-grows"]

// components for pages that display a single page (e.g. a single note)
export const defaultContentPageLayout: PageLayout = {
  beforeBody: [
    Component.ConditionalRender({
      component: Component.Breadcrumbs(),
      condition: (page) => page.fileData.slug !== "index",
    }),
    Component.ArticleTitle(),
    // the news band on the front page (14-09, switched on again 08-10 to be discussed); it
    // renders only on the front page, but its script also opens #news- links on every entry.
    // Since 08-11-2026 one thin line right under the pink head, before the date line: returning
    // readers see the news at once, new readers read past it to the introduction
    Component.Ticker(),
    // "Got a card? Type the term here." (02-12-2026): the QR code on the printed talk cards
    // leads to the front page, so the way from a card to its entry starts at the top of it
    Component.CardFinder(),
    // where an entry has a drawing (01-12-2026, Marieke): the opening question as the head of
    // the page, level with the menu, then the drawing, its credit, the date line, the field
    Component.EntryHook(),
    Component.EntryDrawing(),
    Component.ContentMeta(),
    Component.TagList(),
    // the field as one group, set after Literal meaning by renderPage (01-12-2026)
    Component.FieldGroup({
      components: [
        Component.ConditionalRender({
          component: Component.Graph({ localGraph: { showTags: false }, globalGraph: { removeTags: ["source"] } }),
          condition: (page) => !ABOUT_PAGES.includes(page.fileData.slug ?? ""),
        }),
        Component.GraphStory(),
        Component.AttentionChart(),
        Component.Outward(),
      ],
    }),
    Component.Voice(),
    Component.RelatedTerms(),
    Component.Citations(),
    Component.VaultMap(),
  ],
  left: [
    Component.PageTitle(),
    Component.MobileOnly(Component.Spacer()),
    Component.Flex({
      components: [
        {
          Component: Component.Search(),
          grow: true,
        },
        { Component: Component.Darkmode() },
      ],
    }),
    Component.Explorer({
      useSavedState: false,
      // the pages about the Cabinet stand under their own heading below (AboutPages, 08-11-2026)
      filterFn: (node) =>
        node.slugSegment !== "tags" &&
        !["how-it-is-made", "how-an-entry-grows", "Reading-the-graph", "Disclaimer-of-the-Cabinet-of-Digital-Terms", "changelog"].includes(
          node.slugSegment,
        ),
    }),
    Component.DesktopOnly(Component.AboutPages()),
  ],
  right: [
    Component.DesktopOnly(Component.TableOfContents()),
    Component.Backlinks(),
  ],

}

// components for pages that display lists of pages  (e.g. tags or folders)
export const defaultListPageLayout: PageLayout = {
  beforeBody: [
    Component.Breadcrumbs(),
    Component.ArticleTitle(),
    Component.EntryHook(),
    Component.EntryDrawing(),
    Component.ContentMeta(),
    // Every page that is about one thing keeps its own graph: a cluster's About page, a term
    // in its own folder, a Sources/ overview. The folder root and the tag pages have no links
    // of their own, so their local graph was always an empty box; there the map is the picture.
    Component.FieldGroup({
      components: [
        Component.ConditionalRender({
          component: Component.Graph({ localGraph: { depth: 1, scale: 0.9, showTags: false }, globalGraph: { removeTags: ["source"] } }),
          condition: (page) => !isWholeVaultPage(page.fileData.slug ?? ""),
        }),
        Component.GraphStory(),
        Component.AttentionChart(),
        Component.Outward(),
      ],
    }),
    Component.Voice(),
    Component.RelatedTerms(),
    Component.Citations(),
    Component.VaultMap({ showPanel: true }),
    Component.Ticker(),
  ],
  left: [
    Component.PageTitle(),
    Component.MobileOnly(Component.Spacer()),
    Component.Flex({
      components: [
        {
          Component: Component.Search(),
          grow: true,
        },
        { Component: Component.Darkmode() },
      ],
    }),
    Component.Explorer({
      useSavedState: false,
      // the pages about the Cabinet stand under their own heading below (AboutPages, 08-11-2026)
      filterFn: (node) =>
        node.slugSegment !== "tags" &&
        !["how-it-is-made", "how-an-entry-grows", "Reading-the-graph", "Disclaimer-of-the-Cabinet-of-Digital-Terms", "changelog"].includes(
          node.slugSegment,
        ),
    }),
    Component.DesktopOnly(Component.AboutPages()),
  ],
  right: [
    Component.Backlinks(),
  ],
}
