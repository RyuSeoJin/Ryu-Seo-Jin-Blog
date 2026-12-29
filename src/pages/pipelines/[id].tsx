import type { GetStaticPaths, GetStaticProps } from "next"
import Link from "next/link"
import Seo from "src/components/Seo"
import { useWorks } from "src/components/site/Mine"
import Where, { Ends } from "src/components/site/Where"
import { ItemList, markOf, Numbers, workHref } from "src/components/site/bits"
import { getPipelines, getWorks } from "src/lib/server/works"
import { AREAS, docsOf, type Pipeline, type Work } from "src/lib/works"

type Props = { pipe: Pipeline; pipes: { id: string; name: string }[]; works: Work[] }
export const getStaticPaths: GetStaticPaths = async () => ({ paths: getPipelines().map((p) => ({ params: { id: p.id } })), fallback: false })
export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const pipes = getPipelines()
  return { props: { pipe: pipes.find((p) => p.id === params?.id)!, pipes: pipes.map(({ id, name }) => ({ id, name })), works: await getWorks() } }
}

export default function PipelinePage({ pipe, pipes, works: shown }: Props) {
  const works = useWorks(shown)
  const base = works.find((w) => w.id === pipe.work)
  const used = base ? [...works.filter((w) => base.usedBy.includes(w.id)), base] : []
  const docTitle = (key: string) => {
    const [id, doc] = key.split("/")
    return docsOf(works.find((w) => w.id === id) || ({ sections: [] } as any)).find((d) => d.id === doc)?.title
  }
  return (
    <>
      <Seo title={pipe.name} description={pipe.why} path={`/pipelines/${pipe.id}`} />
      <Where path={[AREAS[2]]} here={pipe.name} />
      <div className="wrap">
        <header className="page-title left"><h1>{pipe.title}</h1><p>{pipe.why}</p></header>
        {pipe.numbers && <Numbers items={pipe.numbers} />}
        <section className="section">
          <div className="section-head"><h2>단계</h2></div>
          <ol className="flow-steps">
            {pipe.steps.map((s, i) => (
              <li key={s.name} id={`step-${i + 1}`} data-no={i + 1}>
                <div><h3>{s.name}</h3><p>{s.what}</p></div>
                <dl className="facts">
                  <div><dt>도구</dt><dd>{s.tool}</dd></div>
                  <div><dt>결과물</dt><dd>{s.output}</dd></div>
                  {s.doc && docTitle(s.doc) && <div><dt>문서</dt><dd><Link className="more" href={`/work/${s.doc}`}>{docTitle(s.doc)}</Link></dd></div>}
                </dl>
                {s.gate && <p className="gate-note">확인을 받아야 넘어갑니다. {s.gate}</p>}
              </li>
            ))}
          </ol>
        </section>
        {pipe.use.length > 0 && (
          <section className="section"><div className="section-head"><h2>이럴 때 이렇게 씁니다</h2></div><ul className="uses">{pipe.use.map((u) => <li key={u.when}><b>{u.when}</b><p>{u.how}</p></li>)}</ul></section>
        )}
        {used.length > 0 && (
          <section className="section"><div className="section-head"><h2>적용한 프로젝트</h2></div><ItemList items={used.map((w) => ({ href: workHref(w), mark: markOf(w), title: w.title, note: w.summary, lock: w.lock }))} /></section>
        )}
        <Ends items={pipes.map((p) => ({ href: `/pipelines/${p.id}`, name: p.name }))} at={pipes.findIndex((p) => p.id === pipe.id)} up={{ href: "/pipelines", name: "파이프라인 목록" }} />
      </div>
    </>
  )
}
