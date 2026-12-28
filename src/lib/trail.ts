/**
 * 지나온 화면을 기억해 "← 이전: ○○" 단추에 돌아갈 곳의 이름을 보여 주고, 돌아갔을 때 보던 스크롤 자리로 되돌립니다.
 * 새로 고쳐도 남도록 sessionStorage 에 둡니다 (탭을 닫으면 사라집니다).
 */
import Router from "next/router"
import { useSyncExternalStore } from "react"

type Step = { url: string; y: number }
export type Place = { href: string; name: string }

const KEY = "site-trail"
/** 물음표 뒤(검색어 · 분야)는 같은 화면으로 봅니다. 나만 보는 화면(/mine)만 물음표 뒤로 문서를 가립니다 */
const pathOf = (url: string) => {
  const u = url.split("#")[0]
  return u.startsWith("/mine") ? u : u.split("?")[0] || "/"
}

let steps: Step[] = []
let names: Record<string, string> = {}
let mode: "" | "up" | "back" = ""
let popped = false
let version = 0
const listeners = new Set<() => void>()

function changed() {
  version++
  try { sessionStorage.setItem(KEY, JSON.stringify({ steps: steps.slice(-40), names })) } catch {}
  listeners.forEach((f) => f())
}
const lastIndex = (path: string) => { for (let i = steps.length - 1; i >= 0; i--) if (pathOf(steps[i].url) === path) return i; return -1 }

function restore(y: number) {
  requestAnimationFrame(() => {
    window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior })
    // 그림이나 글꼴이 늦게 떠서 화면이 아직 짧았으면 한 번 더 맞춥니다
    if (Math.abs(window.scrollY - y) > 4) setTimeout(() => window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior }), 150)
  })
}

function land(url: string) {
  const path = pathOf(url)
  const how = mode, back = popped
  mode = ""
  popped = false
  const last = steps[steps.length - 1]
  if (last && pathOf(last.url) === path) { last.url = url; return changed() } // 검색 · 분야만 바뀐 경우
  const k = lastIndex(path)
  if (k >= 0 && (how || back)) {
    steps = steps.slice(0, k + 1)
    steps[k].url = url
    restore(steps[k].y)
  } else {
    if (how === "back") steps = []
    // 브라우저 기록의 바로 앞이 어느 화면인지 적어 두면, 단추를 눌렀을 때 기록을 되감을 수 있습니다
    else if (!back && last) try { history.replaceState({ ...history.state, prev: pathOf(last.url) }, "") } catch {}
    steps.push({ url, y: 0 })
    if (back && !url.includes("#")) restore(0)
  }
  changed()
}

let started = false
export function startTrail() {
  if (started) return
  started = true
  history.scrollRestoration = "manual"
  const here = Router.asPath
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) || "null")
    if (saved?.steps?.length) { steps = saved.steps; names = { ...saved.names, ...names } }
  } catch {}
  const nav = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type
  const last = steps[steps.length - 1]
  const inside = document.referrer.startsWith(location.origin)
  const k = lastIndex(pathOf(here))
  if (last && pathOf(last.url) === pathOf(here)) { if (!location.hash) restore(last.y) }
  else if (nav === "back_forward" && k >= 0) { steps = steps.slice(0, k + 1); if (!location.hash) restore(steps[k].y) }
  else if (last && inside) steps.push({ url: here, y: 0 })
  else steps = [{ url: here, y: 0 }]
  changed()

  const keep = () => { const s = steps[steps.length - 1]; if (s) s.y = window.scrollY }
  Router.beforePopState(() => { popped = true; return true })
  Router.events.on("routeChangeStart", keep)
  Router.events.on("routeChangeComplete", land)
  Router.events.on("routeChangeError", () => { mode = ""; popped = false })
  window.addEventListener("pagehide", () => { keep(); changed() })
}

/** 지금 화면의 이름을 적어 둡니다. 다음 화면의 단추에 이 이름이 나옵니다 */
export function nameScreen(url: string, name: string) {
  const path = pathOf(url)
  if (names[path] === name) return
  names[path] = name
  changed()
}

const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }

function previous(here: string): Step | undefined {
  const last = steps[steps.length - 1]
  return last && pathOf(last.url) === pathOf(here) ? steps[steps.length - 2] : last
}

/** 단추가 돌아갈 곳: 지나온 화면이 있으면 그곳, 주소로 바로 들어왔으면 한 단계 위 */
export function usePrevious(here: string, parent: Place): Place {
  useSyncExternalStore(subscribe, () => version, () => 0)
  const p = previous(here)
  return p ? { href: p.url, name: names[pathOf(p.url)] || parent.name } : parent
}

export function goBack(here: string, to: Place) {
  mode = "back"
  if (history.state?.prev && history.state.prev === pathOf(to.href)) {
    history.back()
    // 문서 안 창(iframe)의 기록이 끼어 있어 화면이 그대로면 주소로 옮깁니다
    setTimeout(() => { if (!popped && mode === "back" && pathOf(Router.asPath) === pathOf(here)) Router.replace(to.href) }, 350)
  } else Router.replace(to.href)
}
/** 위 단계 · 목록으로 가는 링크: 지나온 적이 있으면 그 자리로 되돌립니다 */
export const goUp = () => { mode = "up" }
