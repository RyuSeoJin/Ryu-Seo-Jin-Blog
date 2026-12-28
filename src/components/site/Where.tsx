import Link from "next/link"
import { useRouter } from "next/router"
import { useEffect, useRef, useState } from "react"
import type { Heading } from "src/lib/markdown"
import { goBack, goUp, nameScreen, usePrevious, type Place } from "src/lib/trail"
import { TocList } from "src/components/Toc"

const HOME: Place = { href: "/", name: "첫 화면" }

type Props = {
  /** 첫 화면과 지금 화면 사이의 단계 */
  path?: Place[]
  /** 지금 화면 이름 */
  here: string
  /** 있으면 좁은 화면에서 "목차" 단추가 생깁니다 */
  headings?: Heading[]
}

/** 화면 위 위치 줄: 이전 화면으로 가는 단추 · 지금 위치 · (좁은 화면) 목차 · 맨 위로 */
export default function Where({ path = [], here, headings }: Props) {
  const { asPath } = useRouter()
  const ups = [HOME, ...path]
  const prev = usePrevious(asPath, ups[ups.length - 1])
  const [open, setOpen] = useState(false)
  const bar = useRef<HTMLDivElement>(null)

  useEffect(() => { nameScreen(asPath, here) }, [asPath, here])
  useEffect(() => setOpen(false), [asPath])
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => !bar.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    document.addEventListener("mousedown", onDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  return (
    <div className="where" ref={bar}>
      <div className="wrap">
        <button type="button" className="where-back" onClick={() => goBack(asPath, prev)} aria-label={`이전 화면으로: ${prev.name}`}>
          <i aria-hidden>←</i><span>이전: {prev.name}</span>
        </button>
        <nav aria-label="현재 위치">
          {ups.map((p) => (
            <span key={p.href}><Link href={p.href} onClick={goUp}>{p.name}</Link><i aria-hidden>/</i></span>
          ))}
          <b aria-current="page">{here}</b>
        </nav>
        {headings && headings.length > 1 && (
          <button type="button" className="where-toc" aria-expanded={open} onClick={() => setOpen(!open)}>목차</button>
        )}
        <button type="button" className="where-top" aria-label="맨 위로" onClick={() => window.scrollTo({ top: 0 })}><span>맨 위로 </span>↑</button>
        {open && headings && (
          <div className="where-panel" data-toc-scroll>
            <p className="toc-head">목차</p>
            <TocList headings={headings} onPick={() => setOpen(false)} />
          </div>
        )}
      </div>
    </div>
  )
}

/** 화면 맨 아래: 앞 · 목록 · 다음 */
export function Ends({ items, at, up }: { items: Place[]; at: number; up: Place }) {
  const prev = items[at - 1], next = items[at + 1]
  return (
    <nav className="ends" aria-label="이어서 보기">
      {prev && <Link className="ends-prev" href={prev.href}><small>← 앞</small><b>{prev.name}</b></Link>}
      <Link className="ends-up" href={up.href} onClick={goUp}>{up.name}</Link>
      {next && <Link className="ends-next" href={next.href}><small>다음 →</small><b>{next.name}</b></Link>}
    </nav>
  )
}
