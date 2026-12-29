import Link from "next/link"
import { CONFIG } from "site.config"
import { docUrl, dots, splitDocs, workUrl, type DocMeta, type Pipeline, type Work } from "src/lib/works"
import type { Pick3 } from "src/lib/insights"

/** 여러 화면이 함께 쓰는 작은 조각들 */

export const Lock = () => <span className="lock">나만</span>

export const workHref = (w: Work) => (w.lock ? `/mine?work=${w.id}` : workUrl(w))
export const docHref = (w: Work, d: DocMeta) => (w.lock || d.lock ? `/mine?doc=${w.id}/${d.id}` : docUrl(w, d))
export const tint = (w: Work) => ({ "--tint": w.color || "#111217" }) as React.CSSProperties
export const repoUrl = (w: Work) => (w.repo ? `https://github.com/${CONFIG.profile.github}/${w.repo}` : "")

export function Numbers({ items }: { items: [string, string][] }) {
  return <div className="numbers">{items.map(([n, label]) => <div key={label}><b>{n}</b><span>{label}</span></div>)}</div>
}

export function Facts({ rows }: { rows: [string, string][] }) {
  return <dl className="facts">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}

type Item = { href: string; mark: string; title: string; note?: string; lock?: boolean }
export function ItemList({ items, single }: { items: Item[]; single?: boolean }) {
  return (
    <ul className={single ? "items single" : "items"}>
      {items.map((x) => (
        <li key={x.href}>
          <Link href={x.href}>
            <span className="items-mark">{x.mark}</span>
            <span><b>{x.title}</b>{x.note && <small>{x.note}</small>}</span>
            {x.lock && <Lock />}
          </Link>
        </li>
      ))}
    </ul>
  )
}
const KIND: Record<string, string> = { md: "문서", html: "문서", xlsx: "표", csv: "표" }
export const docItems = (w: Work, docs: DocMeta[]): Item[] => docs.map((d) => ({ href: docHref(w, d), mark: KIND[d.ext] || d.ext, title: d.title, note: d.note, lock: d.lock }))
export const markOf = (w: Work) => (w.kind === "rule" ? "규칙" : w.kind === "game" ? "게임" : w.label || "도구")

/** 프로젝트의 문서: 대표 3개는 표지로, 나머지는 접어서 */
export function DocShelf({ work: w }: { work: Work }) {
  const { top, rest } = splitDocs(w)
  return (
    <>
      <div className="shelf">
        {top.map((d) => (
          <Link key={d.id} href={docHref(w, d)}>
            {d.cover ? <img className="cover" src={d.cover} alt="" loading="lazy" decoding="async" /> : <span className="cover cover-text" style={{ background: w.color }}>{d.title}</span>}
            <b>{d.title} {d.lock && <Lock />}</b>
            {d.note && <small>{d.note}</small>}
          </Link>
        ))}
      </div>
      {rest.length > 0 && <details className="shelf-more"><summary>문서 {rest.length}개 더 보기</summary><ItemList items={docItems(w, rest)} /></details>}
    </>
  )
}

/** 프로젝트가 따르는 규칙과 파이프라인 */
export function howItems(w: Work, works: Work[], pipes: Pipeline[]): Item[] {
  return [
    ...works.filter((r) => w.rules.includes(r.id)).map((r) => ({ href: workHref(r), mark: "규칙", title: r.title })),
    ...pipes.map((p) => ({ href: `/pipelines/${p.id}`, mark: "과정", title: p.name })),
  ]
}

/** 파이프라인 한 줄: 제목 · 왜 · 단계 선. 단계를 누르면 그 단계 설명으로 바로 갑니다 */
export function PipelineLine({ pipe }: { pipe: Pipeline }) {
  const href = `/pipelines/${pipe.id}`
  return (
    <article className="pipe">
      <div className="section-head"><h3><Link href={href}>{pipe.title}</Link></h3><Link className="more" href={href}>단계별로 보기</Link></div>
      <p>{pipe.why}</p>
      <ol className="track">
        {pipe.steps.map((s, i) => (
          <li key={s.name}>
            <Link href={`${href}#step-${i + 1}`}>
              <span className="track-no">{i + 1}</span>
              <b>{s.name}</b>
              <small>{s.output}</small>
              {s.gate && <em>확정 후 진행</em>}
            </Link>
          </li>
        ))}
      </ol>
    </article>
  )
}

export function Steps({ steps }: { steps: NonNullable<Work["steps"]> }) {
  return <ol className="steps">{steps.items.map((s) => <li key={s} className={s === steps.current ? "now" : undefined}>{s}</li>)}</ol>
}

export function WorkLinks({ work }: { work: Work }) {
  return (
    <>
      {work.link && <a href={work.link} target="_blank" rel="noopener noreferrer">웹에서 쓰기 ↗</a>}
      {work.repo && <a href={repoUrl(work)} target="_blank" rel="noopener noreferrer">GitHub ↗</a>}
    </>
  )
}

export function Picks({ picks }: { picks: Pick3[] }) {
  return (
    <div className="picks">
      {picks.map((p) => (
        <Link key={p.slug} href={`/${p.slug}`}>
          {p.image && <img src={p.image} alt="" loading="lazy" decoding="async" />}
          <h3>{p.title}</h3>
          <p>{p.lead}</p>
        </Link>
      ))}
    </div>
  )
}

export function Cover({ work, className = "cover" }: { work: Work; className?: string }) {
  return work.cover ? <img className={className} src={work.cover} alt="" loading="lazy" decoding="async" /> : <span className={`${className} cover-text`} style={{ background: work.color }}>{work.title}</span>
}

export function Contact() {
  return (
    <section className="contact">
      <div className="wrap">
        <h2>함께 만들 이야기가 있다면<br />편하게 남겨 주세요.</h2>
        <div className="btns">
          <Link className="main" href="/guestbook">방명록에 남기기</Link>
          <a href={`mailto:${CONFIG.profile.email}`}>{CONFIG.profile.email}</a>
          <a href={`https://github.com/${CONFIG.profile.github}`} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
        </div>
      </div>
    </section>
  )
}

export const updatedText = (w: Work) => dots(w.updated) || ""
