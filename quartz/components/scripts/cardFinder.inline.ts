// The field at the top of the front page that leads from a printed talk card to its entry
// (CardFinder.tsx, 02-12-2026). Typing filters the cards by the word on them; a tap or Enter
// opens the entry. Only finding (Marieke: two scenarios one after the other were confusing);
// the moments in which a term first happens to you stay in quartz/static/prototype-kaart.html,
// to be used elsewhere.

type Card = { name: string; also: string; href: string; img: string }

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9%]/g, "")

function go(href: string) {
  const url = new URL(href, window.location.toString())
  if (window.spaNavigate) window.spaNavigate(url)
  else window.location.assign(url)
}

document.addEventListener("nav", () => {
  const box = document.querySelector<HTMLElement>(".card-finder")
  if (!box) return
  const q = box.querySelector<HTMLInputElement>("#card-q")!
  const hits = box.querySelector<HTMLElement>(".card-hits")!
  const cards: Card[] = JSON.parse(box.querySelector(".card-data")?.textContent ?? "[]")

  const match = (v: string) => {
    const n = norm(v)
    if (n.length < 2) return []
    return cards
      .filter((c) => [c.name, c.also].some((s) => s && norm(s).includes(n)))
      .sort((a, b) => norm(a.name).indexOf(n) - norm(b.name).indexOf(n))
      .slice(0, 4)
  }
  const render = () => {
    const list = match(q.value)
    hits.innerHTML = ""
    if (q.value.trim().length >= 2 && list.length === 0) {
      const li = document.createElement("li")
      li.className = "none"
      li.textContent = "Not one of the cards. Search the Cabinet with the search field in the menu."
      hits.append(li)
      return
    }
    for (const c of list) {
      const li = document.createElement("li")
      const b = document.createElement("button")
      b.type = "button"
      b.innerHTML = `<img alt="" loading="lazy"><b></b><span class="arrow">→</span>`
      b.querySelector("img")!.src = c.img
      b.querySelector("b")!.textContent = c.name
      b.onclick = () => go(c.href)
      li.append(b)
      hits.append(li)
    }
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      const l = match(q.value)
      if (l[0]) go(l[0].href)
    }
  }
  q.addEventListener("input", render)
  q.addEventListener("keydown", onKey)
  window.addCleanup(() => {
    q.removeEventListener("input", render)
    q.removeEventListener("keydown", onKey)
  })
  render()
})
