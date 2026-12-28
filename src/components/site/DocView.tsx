import Link from "next/link"
import { useRouter } from "next/router"
import { useEffect, useRef, useState } from "react"
import type { DocBody } from "src/lib/server/works"
import { useTheme } from "src/lib/theme"
import { areaOf, docsOf, type DocMeta, type Work } from "src/lib/works"
import Toc from "src/components/Toc"
import Prose from "./Prose"
import Where, { Ends } from "./Where"
import { docHref, Lock, repoUrl, workHref } from "./bits"

type Props = { work: Work; doc: DocMeta; body: DocBody }

export default function DocView({ work: w, doc: d, body }: Props) {
  const router = useRouter()
  const docs = docsOf(w)
  const headings = body?.kind === "md" ? body.headings : []
  const wide = d.view !== "md"
  return (
    <>
      <Where path={[areaOf(w), { href: workHref(w), name: w.title }]} here={d.title} headings={headings} />
      <div className={wide ? "wrap doc wide" : headings.length > 1 ? "wrap doc" : "wrap doc no-toc"}>
        {!wide && (
          <aside className="doc-nav" aria-label="이 프로젝트의 문서">
            {w.sections.map((s) => (
              <div key={s.name}>
                <p>{s.name}</p>
                {s.docs.map((x) => <Link key={x.id} href={docHref(w, x)} aria-current={x.id === d.id ? "page" : undefined}>{x.title}</Link>)}
              </div>
            ))}
          </aside>
        )}
        <article>
          <header className="doc-head">
            <div><h1>{d.title} {(d.lock || w.lock) && <Lock />}</h1><p>{d.path && w.repo ? `${w.repo} / ${d.path}` : w.title}</p></div>
            <div className="btns">
              {docs.length > 1 && (
                <select aria-label="이 프로젝트의 다른 문서" value={d.id} onChange={(e) => { const x = docs.find((y) => y.id === e.target.value); if (x) router.push(docHref(w, x)) }}>
                  {w.sections.map((s) => <optgroup key={s.name} label={s.name}>{s.docs.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</optgroup>)}
                </select>
              )}
              {d.path && w.repo && <a href={`${repoUrl(w)}/blob/HEAD/${encodeURI(d.path)}`} target="_blank" rel="noopener noreferrer">GitHub 원본 ↗</a>}
            </div>
          </header>
          {body?.kind === "md" && <Prose html={body.html} />}
          {body?.kind === "sheet" && <Sheet tabs={body.tabs} first={d.tab} />}
          {(d.src || body?.kind === "html") && <Frame doc={d} html={body?.kind === "html" ? body.html : undefined} />}
          <Ends items={docs.map((x) => ({ href: docHref(w, x), name: x.title }))} at={docs.findIndex((x) => x.id === d.id)} up={{ href: workHref(w), name: `${w.title} 페이지` }} />
        </article>
        {!wide && headings.length > 1 && <aside className="doc-toc"><Toc headings={headings} /></aside>}
      </div>
    </>
  )
}

function Sheet({ tabs, first }: { tabs: { name: string; rows: string[][] }[]; first?: string }) {
  const [at, setAt] = useState(Math.max(0, tabs.findIndex((t) => t.name === first)))
  const rows = tabs[at]?.rows || []
  const width = Math.max(0, ...rows.map((r) => r.length))
  return (
    <>
      {tabs.length > 1 && (
        <div className="sheet-tabs" role="group" aria-label="시트">
          {tabs.map((t, i) => <button key={t.name} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>{t.name} ({t.rows.length}행)</button>)}
        </div>
      )}
      <div className="sheet"><table><tbody>{rows.map((r, i) => <tr key={i}>{Array.from({ length: width }, (_, k) => <td key={k}>{r[k] ?? ""}</td>)}</tr>)}</tbody></table></div>
    </>
  )
}

/** HTML 문서와 실행되는 앱. 문서 안에서 다른 문서로 가는 링크를 누르면 위치 줄과 이전 단추도 따라갑니다. */
function Frame({ doc, html }: { doc: DocMeta; html?: string }) {
  const router = useRouter()
  const frame = useRef<HTMLIFrameElement>(null)
  const [theme] = useTheme()
  const isFx = !!doc.src?.startsWith("/fx/")
  // 도트 이펙트 작업대는 사이트와 같은 테마를 씁니다
  const sendTheme = () => { if (isFx) frame.current?.contentWindow?.postMessage({ type: "theme", theme }, window.location.origin) }
  useEffect(sendTheme, [theme]) // eslint-disable-line react-hooks/exhaustive-deps
  const onLoad = () => {
    sendTheme()
    try {
      frame.current?.contentDocument?.addEventListener("click", (e) => {
        const a = (e.target as HTMLElement).closest?.("a[data-work]") as HTMLAnchorElement | null
        if (!a) return
        e.preventDefault()
        router.push(a.getAttribute("href")!)
      })
    } catch {}
  }
  return <iframe ref={frame} className="doc-frame" title={doc.title} onLoad={onLoad} {...(html ? { srcDoc: html } : { src: doc.src })} />
}
