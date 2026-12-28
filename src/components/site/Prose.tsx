import { useRouter } from "next/router"
import { useEffect, useRef, type MouseEvent } from "react"
import { CONFIG } from "site.config"
import { useTheme } from "src/lib/theme"

const MERMAID = "https://cdn.jsdelivr.net/npm/mermaid@10.9.1/dist/mermaid.min.js"
let loading: Promise<any> | null = null
const loadMermaid = () =>
  (loading ||= new Promise((ok, no) => {
    const s = document.createElement("script")
    s.src = MERMAID
    s.onload = () => ok((window as any).mermaid)
    s.onerror = () => { loading = null; no(new Error("mermaid")) }
    document.head.append(s)
  }))

/** 마크다운 본문. 사이트 안 링크는 화면을 새로 열지 않고 옮겨 가고, mermaid 코드는 그림으로 그립니다. */
export default function Prose({ html }: { html: string }) {
  const router = useRouter()
  const box = useRef<HTMLDivElement>(null)
  const [theme] = useTheme()

  useEffect(() => {
    const codes = [...(box.current?.querySelectorAll<HTMLElement>("code.language-mermaid") || [])]
    if (!codes.length) return
    let alive = true
    loadMermaid()
      .then(async (m) => {
        m.initialize({ startOnLoad: false, theme: theme === "dark" ? "dark" : "neutral", fontFamily: "inherit" })
        for (const [i, code] of codes.entries()) {
          const pre = code.parentElement!
          const { svg } = await m.render(`flow-${Date.now()}-${i}`, code.textContent || "")
          if (!alive) return
          let view = pre.previousElementSibling
          if (!view?.classList.contains("flow")) { view = document.createElement("div"); view.className = "flow"; pre.before(view) }
          view.innerHTML = svg
          pre.hidden = true
        }
      })
      .catch(() => {}) // 그리지 못하면 코드가 그대로 보입니다
    return () => { alive = false }
  }, [html, theme])

  const onClick = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest?.("a[href]") as HTMLAnchorElement | null
    if (!a || a.target || a.hasAttribute("download") || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    const url = new URL(a.href)
    // 글에 적힌 https://ryuseojin.com/… 도 이 사이트 안에서 엽니다
    if (url.origin !== location.origin && url.origin !== CONFIG.link) return
    if (url.pathname === location.pathname && url.hash) return
    if (/^\/(api|feed|images|w|fx|admin)(\/|$)|\.\w+$/.test(url.pathname)) return
    e.preventDefault()
    router.push(url.pathname + url.search + url.hash)
  }
  return <div className="prose" ref={box} onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />
}
