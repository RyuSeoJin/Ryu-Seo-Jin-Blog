import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react"
import type { Heading } from "src/lib/markdown"

type Shape = { d: string; width: number; height: number; rows: [top: number, bottom: number][] }

/** 제목 단계(h2~h4)를 들여쓰기 단계로 바꿉니다. 중간 단계를 건너뛴 문서도 한 칸씩만 들어갑니다. */
function levels(headings: Heading[]): number[] {
  const open: number[] = []
  return headings.map((h) => {
    while (open.length && open[open.length - 1] >= h.depth) open.pop()
    return open.push(h.depth) - 1
  })
}

/**
 * 목차 목록. 단계마다 글자와 왼쪽 선이 함께 들어가고, 지금 화면에 보이는 제목들을 짙은 선이 묶어 따라갑니다.
 * 바깥 상자에 data-toc-scroll 이 있으면 긴 목차도 읽는 위치에 맞춰 스스로 스크롤합니다.
 */
export function TocList({ headings, onPick }: { headings: Heading[]; onPick?: () => void }) {
  const box = useRef<HTMLElement>(null)
  const level = useMemo(() => levels(headings), [headings])
  const [shape, setShape] = useState<Shape | null>(null)
  const [[from, to], setRange] = useState<[number, number]>([0, 0])

  // 선 그리기: 항목의 실제 높이를 재서 만들기 때문에 두 줄짜리 제목도 맞습니다
  useEffect(() => {
    const el = box.current
    if (!el) return
    const draw = () => {
      const items = [...el.querySelectorAll("a")]
      if (!el.offsetHeight || !items.length) return
      const rows = items.map((a): [number, number] => [a.offsetTop, a.offsetTop + a.offsetHeight])
      const x = level.map((l) => l * 14 + 2)
      const d = rows
        .map(([t, b], i) => `${i ? "L" : "M"}${x[i]} ${i && x[i - 1] !== x[i] ? t + 5 : t}L${x[i]} ${i + 1 < rows.length && x[i + 1] !== x[i] ? b - 5 : b}`)
        .join("")
      setShape({ d, width: Math.max(...x) + 4, height: el.offsetHeight, rows })
    }
    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(el)
    return () => ro.disconnect()
  }, [level])

  useEffect(() => {
    let frame = 0
    const read = () => {
      frame = 0
      const bar = document.querySelector(".where") || document.querySelector(".site-header")
      const top = Math.max(0, bar?.getBoundingClientRect().bottom || 0)
      const at = headings.map((h) => document.getElementById(h.id)?.getBoundingClientRect())
      let a = at.findIndex((r) => !!r && r.bottom > top && r.top < window.innerHeight)
      let b = a
      if (a < 0) {
        // 긴 문단이라 화면에 제목이 없으면 바로 앞 제목에 머뭅니다
        a = 0
        at.forEach((r, i) => { if (r && r.bottom <= top) a = i })
        b = a
      } else while (at[b + 1] && at[b + 1]!.top < window.innerHeight) b++
      setRange((old) => (old[0] === a && old[1] === b ? old : [a, b]))
    }
    const onMove = () => { if (!frame) frame = requestAnimationFrame(read) }
    read()
    window.addEventListener("scroll", onMove, { passive: true })
    window.addEventListener("resize", onMove)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", onMove)
      window.removeEventListener("resize", onMove)
    }
  }, [headings])

  useEffect(() => {
    const el = box.current
    const wrap = el?.closest<HTMLElement>("[data-toc-scroll]")
    if (!el || !wrap || wrap.scrollHeight <= wrap.clientHeight + 2) return
    const items = el.querySelectorAll("a")
    const o = wrap.getBoundingClientRect(), f = items[from]?.getBoundingClientRect(), l = items[to]?.getBoundingClientRect()
    if (!f || !l || (f.top >= o.top + 40 && l.bottom <= o.bottom - 40)) return
    wrap.scrollTo({ top: wrap.scrollTop + f.top - o.top - wrap.clientHeight / 3, behavior: calm() })
  }, [from, to])

  const jump = (e: MouseEvent, id: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    onPick?.()
    document.getElementById(id)?.scrollIntoView({ behavior: calm(), block: "start" })
    history.replaceState(history.state, "", `#${encodeURIComponent(id)}`)
  }

  const r = shape?.rows
  const clip = r && r[from] && r[to] ? `inset(${r[from][0] + 3}px -4px ${shape.height - r[to][1] + 3}px -4px)` : "inset(0 0 100% 0)"
  return (
    <nav className="toc-list" aria-label="목차" ref={box}>
      {shape && (
        <>
          <svg width={shape.width} height={shape.height} aria-hidden><path d={shape.d} /></svg>
          <svg width={shape.width} height={shape.height} aria-hidden className="on" style={{ clipPath: clip }}><path d={shape.d} /></svg>
        </>
      )}
      {headings.map((h, i) => (
        <a
          key={`${h.id}-${i}`}
          href={`#${h.id}`}
          data-level={level[i]}
          style={{ paddingLeft: level[i] * 14 + 16 }}
          className={i >= from && i <= to ? "on" : undefined}
          aria-current={i === from ? "location" : undefined}
          onClick={(e) => jump(e, h.id)}
        >
          {h.text}
        </a>
      ))}
    </nav>
  )
}
const calm = (): ScrollBehavior => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth")

/** 본문 오른쪽 목차 */
export default function Toc({ headings }: { headings: Heading[] }) {
  if (headings.length < 2) return null
  return (
    <div className="toc" data-toc-scroll>
      <p className="toc-head">목차</p>
      <TocList headings={headings} />
    </div>
  )
}
