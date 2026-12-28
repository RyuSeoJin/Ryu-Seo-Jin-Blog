import type { GetStaticProps } from "next"
import Link from "next/link"
import { useRouter } from "next/router"
import Seo from "src/components/Seo"
import { useWorks } from "src/components/site/Mine"
import Where from "src/components/site/Where"
import { Cover, docHref, Lock, workHref } from "src/components/site/bits"
import { getWorks } from "src/lib/server/works"
import { CATEGORIES, docsOf, folioItems, fullTitle, type Work } from "src/lib/works"

type Props = { works: Work[] }
export const getStaticProps: GetStaticProps<Props> = async () => ({ props: { works: await getWorks() } })

const one = (v: unknown) => (typeof v === "string" ? v : "")

export default function Portfolio({ works: shown }: Props) {
  const works = useWorks(shown)
  const router = useRouter()
  const category = one(router.query.category), by = one(router.query.by), q = one(router.query.q)
  // 고른 분야와 검색어는 주소에 남겨, 돌아왔을 때와 공유할 때 그대로 보이게 합니다
  const set = (patch: Record<string, string>) => {
    const next: Record<string, string> = { category, by, q, ...patch }
    Object.keys(next).forEach((k) => !next[k] && delete next[k])
    router.replace({ pathname: "/portfolio", query: next }, undefined, { shallow: true, scroll: false })
  }
  const needle = q.trim().toLowerCase()
  const hit = (...text: (string | undefined)[]) => !needle || text.join(" ").toLowerCase().includes(needle)
  const all = folioItems(works)
  const items = all.filter(({ work, doc }) => (!category || doc.category === category) && hit(doc.title, doc.note, doc.category, work.title))
  const projects = works.filter((w) => w.kind !== "rule" && !w.idea && (!category || docsOf(w).some((d) => d.category === category)) && hit(w.title, w.summary, w.label))
  const groups = [
    { name: "직접 만든 프로그램", list: projects.filter((w) => w.kind === "program") },
    { name: "게임", list: projects.filter((w) => w.kind === "game").sort((a, b) => (b.year || 9999) - (a.year || 9999)) },
  ].filter((g) => g.list.length)
  const none = <div className="nothing"><b>맞는 {by ? "프로젝트가" : "문서가"} 없습니다</b><p>다른 말로 찾거나 분야를 전체로 바꿔 보세요.</p></div>

  return (
    <>
      <Seo title="포트폴리오" description="기획서와 QA 산출물, 직접 만든 도구를 원본으로 볼 수 있습니다." path="/portfolio" />
      <Where here="포트폴리오" />
      <div className="wrap">
        <header className="page-title"><h1>포트폴리오</h1><p>기획서와 QA 산출물, 직접 만든 도구입니다. 표지를 누르면 문서 원본이 이 자리에서 열립니다.</p></header>
        <div className="controls">
          <div className="switch" role="group" aria-label="묶는 방식">
            {[["", "문서별"], ["project", "프로젝트별"]].map(([k, name]) => <button key={k} type="button" aria-pressed={by === k} onClick={() => set({ by: k })}>{name}</button>)}
          </div>
          <div className="pills" role="group" aria-label="분야">
            {["", ...CATEGORIES].map((c) => (
              <button key={c} type="button" aria-pressed={category === c} onClick={() => set({ category: c })}>{c || "전체"}<small>{c ? all.filter((x) => x.doc.category === c).length : all.length}</small></button>
            ))}
          </div>
          <input type="search" id="folio-q" aria-label="포트폴리오에서 찾기" placeholder="포트폴리오에서 찾기" value={q} onChange={(e) => set({ q: e.target.value })} />
        </div>
        {!by ? (
          items.length ? (
            <div className="gallery">
              {items.map(({ work, doc }) => {
                const title = fullTitle(work, doc)
                return (
                  <Link key={`${work.id}/${doc.id}`} href={docHref(work, doc)}>
                    {doc.cover ? <img src={doc.cover} width={doc.size?.[0]} height={doc.size?.[1]} alt="" loading="lazy" decoding="async" /> : <span className="cover cover-text" style={{ background: work.color }}>{title}</span>}
                    <b>{title} {doc.lock && <Lock />}</b>
                    <small>{[doc.category, title === doc.title && work.title, work.year].filter(Boolean).join(" · ")}</small>
                  </Link>
                )
              })}
            </div>
          ) : none
        ) : groups.length ? (
          groups.map((g) => (
            <section key={g.name} className="group-block">
              <div className="section-head"><h2>{g.name}</h2></div>
              <div className="cards">
                {g.list.map((w) => <Link key={w.id} href={workHref(w)}><Cover work={w} /><h3>{w.title} {w.lock && <Lock />}</h3><p>{w.summary}</p><small>{[w.label, w.year || w.status].filter(Boolean).join(" · ")}</small></Link>)}
              </div>
            </section>
          ))
        ) : none}
      </div>
    </>
  )
}
