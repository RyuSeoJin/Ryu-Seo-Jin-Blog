import type { GetStaticProps } from "next"
import Link from "next/link"
import { useRouter } from "next/router"
import type { ReactNode } from "react"
import Seo from "src/components/Seo"
import { useWorks } from "src/components/site/Mine"
import Where from "src/components/site/Where"
import { docHref, docItems, Facts, howItems, ItemList, Lock, Numbers, Steps, tint, workHref, WorkLinks } from "src/components/site/bits"
import { getListedPosts } from "src/lib/posts"
import { getPipelines, getWorks } from "src/lib/server/works"
import { basicFacts, docsOf, dots, liveWorks, pipelinesOf, type Pipeline, type Work } from "src/lib/works"

type PostLink = { slug: string; title: string; date: string }
type Props = { works: Work[]; pipes: Pipeline[]; posts: PostLink[] }

export const getStaticProps: GetStaticProps<Props> = async () => {
  const works = await getWorks()
  const wanted = new Set(works.map((w) => w.post))
  const posts = getListedPosts().filter((p) => wanted.has(p.slug)).map(({ slug, title, date }) => ({ slug, title: title.replace(/^\[[^\]]*\]\s*/, ""), date }))
  return { props: { works, pipes: getPipelines(), posts } }
}

const none = <span className="none">없음</span>

export default function Projects({ works: shown, pipes, posts }: Props) {
  const works = useWorks(shown)
  const router = useRouter()
  const all = liveWorks(works)
  const ideas = works.filter((w) => w.idea)
  const table = router.query.view === "table"
  const picked = all.find((w) => w.id === router.query.pick) || all[0]
  const set = (query: Record<string, string>) => router.replace({ pathname: "/projects", query }, undefined, { shallow: true, scroll: false })
  const postOf = (w: Work) => posts.find((p) => p.slug === w.post)

  return (
    <>
      <Seo title="진행 중인 프로젝트" description="지금 만들고 있거나 계속 고치고 있는 프로젝트입니다." path="/projects" />
      <Where here="진행 중인 프로젝트" />
      <div className="wrap">
        <header className="page-title"><h1>진행 중인 프로젝트</h1><p>지금 만들고 있거나 계속 고치고 있는 프로젝트의 상태와 문서, 규칙, 글을 한곳에 모았습니다.</p></header>
        <div className="controls center">
          <div className="switch" role="group" aria-label="보기 방식">
            <button type="button" aria-pressed={!table} onClick={() => set({})}>프로젝트별로 모아 보기</button>
            <button type="button" aria-pressed={table} onClick={() => set({ view: "table" })}>한 표로 비교</button>
          </div>
        </div>
        {table ? <Compare works={all} all={works} pipes={pipes} postOf={postOf} /> : picked && (
          <div className="gather">
            <nav aria-label="프로젝트 고르기">
              {all.map((w) => <button key={w.id} type="button" aria-pressed={w.id === picked.id} style={tint(w)} onClick={() => set({ pick: w.id })}><i /><b>{w.title}</b><small>{w.status}</small></button>)}
            </nav>
            <Gathered work={picked} works={works} pipes={pipes} post={postOf(picked)} />
          </div>
        )}
        {ideas.length > 0 && (
          <section className="section">
            <div className="section-head"><h2>아이디어</h2></div>
            <div className="ideas">{ideas.map((w) => <Link key={w.id} href={workHref(w)}><b>{w.title}</b> {w.lock && <Lock />}<p>{w.summary}</p></Link>)}</div>
          </section>
        )}
      </div>
    </>
  )
}

function Gathered({ work: w, works, pipes, post }: { work: Work; works: Work[]; pipes: Pipeline[]; post?: PostLink }) {
  const how = howItems(w, works, pipelinesOf(pipes, w))
  const docs = docsOf(w)
  return (
    <div>
      <div className="panel" style={tint(w)}>
        <span className="state">{w.status}</span> {w.lock && <Lock />}
        <h2>{w.title}</h2>
        <p>{w.summary}</p>
        <div className="btns"><Link className="main" href={workHref(w)}>프로젝트 페이지 열기</Link><WorkLinks work={w} /></div>
      </div>
      <div className="info">
        <section><h3>기본 정보</h3><Facts rows={basicFacts(w).filter(([k]) => k !== "상태")} /></section>
        {how.length > 0 && <section><h3>규칙과 파이프라인</h3><ItemList single items={how} /></section>}
        {w.numbers && <section><h3>핵심 수치</h3><Numbers items={w.numbers} /></section>}
        {w.steps && <section><h3>{w.steps.title}</h3><Steps steps={w.steps} /></section>}
        {docs.length > 0 && <section className="full"><h3>문서 {docs.length}개</h3>{w.sections.map((s) => <div key={s.name}><h4 className="group">{s.name}</h4><ItemList items={docItems(w, s.docs)} /></div>)}</section>}
        {post && <section className="full"><h3>관련 글</h3><ItemList single items={[{ href: `/${post.slug}`, mark: "글", title: post.title, note: dots(post.date) }]} /></section>}
      </div>
    </div>
  )
}

function Compare({ works, all, pipes, postOf }: { works: Work[]; all: Work[]; pipes: Pipeline[]; postOf: (w: Work) => PostLink | undefined }) {
  const links = (list: { href: string; title: string; lock?: boolean }[]) => list.length > 0 && <ul>{list.map((x) => <li key={x.href}><Link href={x.href}>{x.title}</Link> {x.lock && <Lock />}</li>)}</ul>
  const rows: [string, (w: Work) => ReactNode][] = [
    ["상태", (w) => <b>{w.status}</b>],
    ["시작", (w) => w.facts?.["시작"]],
    ["마지막 변경", (w) => dots(w.updated)],
    ["도구", (w) => w.facts?.["엔진"] || w.facts?.["도구"]],
    ["핵심 수치", (w) => w.numbers && <Numbers items={w.numbers.slice(0, 2)} />],
    ["문서", (w) => links(docsOf(w).map((d) => ({ href: docHref(w, d), title: d.title, lock: d.lock })))],
    ["규칙과 파이프라인", (w) => links(howItems(w, all, pipelinesOf(pipes, w)))],
    ["관련 글", (w) => { const p = postOf(w); return p && links([{ href: `/${p.slug}`, title: p.title }]) }],
    ["바로 가기", (w) => (w.link || w.repo) && <div className="btns"><WorkLinks work={w} /></div>],
  ]
  return (
    <div className="scroll-x">
      <table className="compare">
        <thead><tr><td />{works.map((w) => <th key={w.id} scope="col"><Link href={workHref(w)}>{w.title}</Link> {w.lock && <Lock />}</th>)}</tr></thead>
        <tbody>{rows.map(([name, cell]) => <tr key={name}><th scope="row">{name}</th>{works.map((w) => <td key={w.id}>{cell(w) || none}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}
