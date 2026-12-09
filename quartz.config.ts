import { QuartzConfig } from "./quartz/cfg"
import * as Plugin from "./quartz/plugins"

/**
 * Quartz 4 Configuration
 *
 * See https://quartz.jzhao.xyz/configuration for more information.
 */
const config: QuartzConfig = {
  configuration: {
    pageTitle: "Cabinet of Digital Terms",
    pageTitleSuffix: "",
    enableSPA: true,
    enablePopovers: true,
    // Umami Cloud, no cookies (09-12-2026); Plausible was the Quartz default and had no account
    analytics: {
      provider: "umami",
      websiteId: "84ad61a3-f167-471f-81fa-2d57a49e05c7",
      host: "https://cloud.umami.is",
    },
    locale: "en-US",
    baseUrl: "cabinet.digitale-alertheid.nl",
    ignorePatterns: ["private", "templates", ".obsidian"],
    defaultDateType: "modified",
    theme: {
      fontOrigin: "googleFonts",
      cdnCaching: true,
      typography: {
        // one typeface for the whole project, as on digitale-alertheid.nl (15-10-2026):
        // Atkinson Hyperlegible Next, made for legibility (I, l and 1 cannot be confused)
        header: { name: "Atkinson Hyperlegible Next", weights: [600, 700] },
        body: { name: "Atkinson Hyperlegible Next", weights: [400, 600, 700], includeItalic: true },
        code: "IBM Plex Mono",
      },
      colors: {
        lightMode: {
          light: "#faf8f8",
          lightgray: "#e5e5e5",
          gray: "#b8b8b8",
          darkgray: "#4e4e4e",
          dark: "#2b2b2b",
          secondary: "#284b63",
          tertiary: "#84a59d",
          highlight: "rgba(143, 159, 169, 0.15)",
          textHighlight: "#fff23688",
        },
        darkMode: {
          light: "#161618",
          lightgray: "#393639",
          gray: "#646464",
          darkgray: "#d4d4d4",
          dark: "#ebebec",
          secondary: "#7b97aa",
          tertiary: "#84a59d",
          highlight: "rgba(143, 159, 169, 0.15)",
          textHighlight: "#b3aa0288",
        },
      },
    },
  },
  plugins: {
    transformers: [
      Plugin.ProjectName(),
      Plugin.FrontMatter(),
      Plugin.CreatedModifiedDate({
        priority: ["frontmatter", "git", "filesystem"],
      }),
      Plugin.SyntaxHighlighting({
        theme: {
          light: "github-light",
          dark: "github-dark",
        },
        keepBackground: false,
      }),
      // parseTags off: a hashtag in running text (#tradlife, Bower's "#tradwives") is the
      // phenomenon, not a tag, and became a link to a tag page that does not exist (19-09-2026)
      Plugin.ObsidianFlavoredMarkdown({ enableInHtmlEmbed: false, parseTags: false }),
      Plugin.GitHubFlavoredMarkdown(),
      Plugin.TableOfContents(),
      Plugin.CrawlLinks({ markdownLinkResolution: "shortest" }),
      Plugin.Description(),
      // no Latex plugin: the vault has no formulas, and with it on, two dollar amounts in one
      // paragraph ($100,000 … $35,000) were set as maths (Looksmaxxing, 15-09-2026)
    ],
    filters: [Plugin.RemoveDrafts()],
    emitters: [
      Plugin.AliasRedirects(),
      Plugin.ComponentResources(),
      Plugin.ContentPage(),
      Plugin.FolderPage(),
      Plugin.TagPage(),
      Plugin.ContentIndex({
        enableSiteMap: true,
        enableRSS: true,
      }),
      Plugin.Assets(),
      Plugin.Static(),
      Plugin.Favicon(),
      Plugin.NotFoundPage(),
      // Comment out CustomOgImages to speed up build time
      Plugin.CustomOgImages(),
    ],
  },
}

export default config
