import type { Heading } from "src/lib/markdown"
import Link from "next/link"
import { areaOf, basicFacts, docsOf, neighbours, pipelinesOf, type Pipeline, type Work } from "src/lib/works"
import Toc from "src/components/Toc"
import Prose from "./Prose"
import Where, { Ends } from "./Where"
import { docHref, docItems, Facts, howItems, ItemList, Lock, Numbers, Steps, tint, workHref, WorkLinks } from "./bits"

type Props = {
  work: Work
  works: Work[]
  pipes: Pipeline[]
  /** 이 작업을 소개한 블로그 글 */
  post?: { slug: string; title: string } | null
  /** 문서가 글 하나뿐이면 프로젝트 화면에서 바로 보여 줍니다 */
  body?: { html: string; headings: Heading[] } | null
}

export default function WorkView({ work: w, works, pipes, post, body }: Props) {
  const docs = docsOf(w)
  const area = areaOf(w)
  const near = neighbours(works, w)
  const how = howItems(w, works, pipelinesOf(pipes, w))
  const side = (
    <>
      <section><h2>정보</h2><Facts rows={basicFacts(w)} /></section>
      {how.length > 0 && <section><h2>규칙과 파이프라인</h2><ItemList single items={how} /></section>}
      {post && <section><h2>관련 글</h2><ItemList single items={[{ href: `/${post.slug}`, mark: "글", title: post.title }]} /></section>}
    </>
  )
  // 아직 공개한 내용이 없는 프로젝트는 정보를 옆 칸이 아니라 본문 자리에 펼칩니다
  const bare = !w.case && !w.numbers && !w.steps && !body && docs.length === 0
  return (
    <>
      <Where path={[area]} here={w.title} headings={body?.headings} />
      <header className="work-head" style={tint(w)}>
        <div className={w.cover ? "wrap" : "wrap solo"}>
          <div>
            <span className="state">{w.status}</span> {w.lock && <Lock />}
            <h1>{w.title}</h1>
            <p>{w.summary}</p>
            <div className="btns">
              {!body && docs.filter((d) => d.pin).slice(0, 3).map((d, i) => <Link key={d.id} className={i ? undefined : "main"} href={docHref(w, d)}>{d.title}</Link>)}
              <WorkLinks work={w} />
            </div>
          </div>
          {w.cover && <img src={w.cover} alt={`${w.title} 화면`} />}
        </div>
      </header>
      <div className="wrap">
        {bare ? <div className="info bare">{side}</div> : (
        <div className="work-body">
          <div>
            {w.case && <section className="question"><h2>{w.case.question}</h2><p>{w.case.did}</p><p className="result">{w.case.result}</p></section>}
            {w.numbers && <section><h2>핵심 수치</h2><Numbers items={w.numbers} /></section>}
            {w.steps && <section><h2>{w.steps.title}</h2><Steps steps={w.steps} /></section>}
            {body ? <Prose html={body.html} /> : docs.length > 0 && (
              <section>
                <h2>문서 {docs.length}개</h2>
                {w.sections.map((s) => <div key={s.name}><h3 className="group">{s.name}</h3><ItemList items={docItems(w, s.docs)} /></div>)}
              </section>
            )}
          </div>
          <aside data-toc-scroll>
            {side}
            {body && <Toc headings={body.headings} />}
          </aside>
        </div>
        )}
        <Ends items={near.map((x) => ({ href: workHref(x), name: x.title }))} at={near.findIndex((x) => x.id === w.id)} up={{ href: area.href, name: `${area.name} 목록` }} />
      </div>
    </>
  )
}
