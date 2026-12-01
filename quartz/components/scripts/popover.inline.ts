import { computePosition, flip, inline, offset, shift } from "@floating-ui/dom"
import { normalizeRelativeURLs } from "../../util/path"
import { fetchCanonical } from "./util"
import { previewCard } from "./previewCard"

const p = new DOMParser()

let activeAnchor: HTMLAnchorElement | null = null

async function mouseEnterHandler(
  this: HTMLAnchorElement,
  { clientX, clientY }: { clientX: number; clientY: number },
) {
  const link = (activeAnchor = this)
  if (link.dataset.noPopover === "true") {
    return
  }

  async function setPosition(popoverElement: HTMLElement) {
    // in the menu the card opens to the right of the whole menu, level with the link, so the
    // menu itself stays visible (a short name would otherwise put the card over longer ones)
    const menu = link.closest(".explorer") as HTMLElement | null
    const inMenu = !!menu
    const reference = menu
      ? {
          getBoundingClientRect: () => {
            const l = link.getBoundingClientRect()
            const right = menu.getBoundingClientRect().right
            return { x: right, y: l.top, left: right, right, top: l.top, bottom: l.bottom, width: 0, height: l.height }
          },
        }
      : link
    const { x, y } = await computePosition(reference, popoverElement, {
      strategy: "fixed",
      placement: inMenu ? "right-start" : "bottom",
      middleware: inMenu
        ? [offset(12), flip(), shift({ padding: 8 })]
        : [inline({ x: clientX, y: clientY }), shift(), flip()],
    })
    Object.assign(popoverElement.style, {
      transform: `translate(${x.toFixed()}px, ${y.toFixed()}px)`,
    })
  }

  function showPopover(popoverElement: HTMLElement) {
    clearActivePopover()
    popoverElement.classList.add("active-popover")
    setPosition(popoverElement as HTMLElement)

    if (hash !== "") {
      const targetAnchor = `#popover-internal-${hash.slice(1)}`
      const heading = popoverInner.querySelector(targetAnchor) as HTMLElement | null
      if (heading) {
        // leave ~12px of buffer when scrolling to a heading
        popoverInner.scroll({ top: heading.offsetTop - 12, behavior: "instant" })
      }
    }
  }

  const targetUrl = new URL(link.href)
  const hash = decodeURIComponent(targetUrl.hash)
  targetUrl.hash = ""
  targetUrl.search = ""
  const popoverId = `popover-${link.pathname}`
  const prevPopoverElement = document.getElementById(popoverId)

  // dont refetch if there's already a popover
  if (!!document.getElementById(popoverId)) {
    showPopover(prevPopoverElement as HTMLElement)
    return
  }

  const response = await fetchCanonical(targetUrl).catch((err) => {
    console.error(err)
  })

  if (!response) return
  const [contentType] = response.headers.get("Content-Type")!.split(";")
  const [contentTypeCategory, typeInfo] = contentType.split("/")

  const popoverElement = document.createElement("div")
  popoverElement.id = popoverId
  popoverElement.classList.add("popover")
  const popoverInner = document.createElement("div")
  popoverInner.classList.add("popover-inner")
  popoverInner.dataset.contentType = contentType ?? undefined
  popoverElement.appendChild(popoverInner)

  switch (contentTypeCategory) {
    case "image":
      const img = document.createElement("img")
      img.src = targetUrl.toString()
      img.alt = targetUrl.pathname

      popoverInner.appendChild(img)
      break
    case "application":
      switch (typeInfo) {
        case "pdf":
          const pdf = document.createElement("iframe")
          pdf.src = targetUrl.toString()
          popoverInner.appendChild(pdf)
          break
        default:
          break
      }
      break
    default:
      const contents = await response.text()
      const html = p.parseFromString(contents, "text/html")
      normalizeRelativeURLs(html, targetUrl)
      // prepend all IDs inside popovers to prevent duplicates
      html.querySelectorAll("[id]").forEach((el) => {
        const targetID = `popover-internal-${el.id}`
        el.id = targetID
      })
      // an entry or a cluster page: the short card (previewCard.ts, shared with search)
      if (previewCard(html, targetUrl, popoverInner)) break
      // in the menu only terms and clusters get a preview; other pages would be a long block
      if (link.closest(".explorer")) return
      const elts = [...html.getElementsByClassName("popover-hint")]
      if (elts.length === 0) return

      elts.forEach((elt) => popoverInner.appendChild(elt))
  }

  if (!!document.getElementById(popoverId)) {
    return
  }

  document.body.appendChild(popoverElement)
  if (activeAnchor !== this) {
    return
  }

  showPopover(popoverElement)
}

function clearActivePopover() {
  activeAnchor = null
  const allPopoverElements = document.querySelectorAll(".popover")
  allPopoverElements.forEach((popoverElement) => popoverElement.classList.remove("active-popover"))
}

document.addEventListener("nav", () => {
  const links = [...document.querySelectorAll("a.internal")] as HTMLAnchorElement[]

  // the cluster in the title line at the top (26-11-2026, proef): pointing at it shows the
  // cluster's card, with the question the cluster asks. The line is built by masthead.inline.ts,
  // perhaps after this runs, so it is reached through the document
  let headLink: HTMLAnchorElement | null = null
  const headOver = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest?.("#page-head a.cl") as HTMLAnchorElement | null
    if (!a || a === headLink) return
    headLink = a
    mouseEnterHandler.call(a, e)
  }
  const headOut = (e: MouseEvent) => {
    if (!headLink) return
    const to = e.relatedTarget as Node | null
    if (to && headLink.contains(to)) return
    headLink = null
    clearActivePopover()
  }
  document.addEventListener("mouseover", headOver)
  document.addEventListener("mouseout", headOut)
  window.addCleanup(() => {
    document.removeEventListener("mouseover", headOver)
    document.removeEventListener("mouseout", headOut)
  })
  for (const link of links) {
    link.addEventListener("mouseenter", mouseEnterHandler)
    link.addEventListener("mouseleave", clearActivePopover)
    window.addCleanup(() => {
      link.removeEventListener("mouseenter", mouseEnterHandler)
      link.removeEventListener("mouseleave", clearActivePopover)
    })
  }

  // the menu on the left (10-11-2026): its links are built by the explorer script after this
  // runs, so they are reached through the explorer itself, one link at a time
  for (const explorer of document.querySelectorAll<HTMLElement>(".explorer")) {
    let current: HTMLAnchorElement | null = null
    const over = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.("a[href]") as HTMLAnchorElement | null
      if (!a || a === current || !explorer.contains(a)) return
      current = a
      mouseEnterHandler.call(a, e)
    }
    const out = (e: MouseEvent) => {
      if (!current) return
      const to = e.relatedTarget as Node | null
      if (to && current.contains(to)) return
      current = null
      clearActivePopover()
    }
    explorer.addEventListener("mouseover", over)
    explorer.addEventListener("mouseout", out)
    window.addCleanup(() => {
      explorer.removeEventListener("mouseover", over)
      explorer.removeEventListener("mouseout", out)
    })
  }
})
