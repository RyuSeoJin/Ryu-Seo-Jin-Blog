import type { GetStaticProps } from "next"
import Link from "next/link"
import GuestStrip from "src/components/GuestStrip"
import Seo from "src/components/Seo"
import { useWorks } from "src/components/site/Mine"
import { Contact, Cover, docHref, Lock, PipelineLine, Picks, workHref } from "src/components/site/bits"
import { useCommunity } from "src/lib/community"
import type { Pick3 } from "src/lib/insights"
import { getListedPosts } from "src/lib/posts"
import { getPicks } from "src/lib/server/picks"
import { getPipelines, getWorks } from "src/lib/server/works"
import { nameScreen } from "src/lib/trail"
import { caseWorks, docsOf, fullTitle, liveWorks, type Pipeline, type Work } from "src/lib/works"
import { useEffect } from "react"

type Props = { works: Work[]; pipes: Pipeline[]; picks: Pick3[]; postCount: number }

export const getStaticProps: GetStaticProps<Props> = async () => ({
  props: { works: await getWorks(), pipes: getPipelines(), picks: await getPicks(), postCount: getListedPosts().length },
})

// 첫 화면 오른쪽 벽에 붙일 표지 (프로젝트/문서). 두 줄로 나눠 붙입니다.
const WALL = [
  ["lakaya/post", "qa-miyonchat/report", "fx/studio", "qa-miyonchat/tc-design"],
  ["markcont/intro", "hyeongseop/post", "lakaya/skill", "catple/post", "central-rules/intro"],
]

export default function Home({ works: shown, pipes, picks, postCount }: Props) {
  const works = useWorks(shown)
  const community = useCommunity()
  useEffect(() => nameScreen("/", "첫 화면"), [])
  const find = (key: string) => {
    const [id, doc] = key.split("/")
    const work = works.find((w) => w.id === id)
    const d = work && docsOf(work).find((x) => x.id === doc)
    return work && d?.cover ? { work, d } : null
  }
  return (
    <>
      <Seo />
      <div className="hero">
        <div className="hero-text">
          <h1>게임을 기획하고,<br />만들고, 검증합니다.</h1>
          <p>기획 문서와 QA 산출물, 직접 만든 도구를 한곳에 모았습니다. 표지를 누르면 원본이 열립니다.</p>
          <div className="btns"><Link className="main" href="/portfolio">포트폴리오 보기</Link><Link href="/about">About me</Link></div>
        </div>
        <div className="hero-wall">
          {WALL.map((col, i) => (
            <div key={i}>
              {col.map((key) => {
                const x = find(key)
                return x && <Link key={key} href={docHref(x.work, x.d)}><img src={x.d.cover} width={x.d.size?.[0]} height={x.d.size?.[1]} alt={fullTitle(x.work, x.d)} /></Link>
              })}
            </div>
          ))}
        </div>
      </div>

      <section className="wrap section">
        <div className="section-head"><h2>대표 작업</h2><Link className="more" href="/portfolio">포트폴리오 전체 보기</Link></div>
        <div className="best">
          {caseWorks(works).map((w) => (
            <Link key={w.id} href={workHref(w)}>
              <img src={w.case!.image || w.cover} alt={`${w.title} 화면`} loading="lazy" />
              <small>{w.title} · {w.case!.label}</small>
              <h3>{w.case!.question}</h3>
              <p>{w.case!.result}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <div className="section-head"><h2>직접 설계한 파이프라인</h2><Link className="more" href="/pipelines">파이프라인 전체 보기</Link><p>프로젝트가 바뀌어도 같은 순서와 기준으로 일하려고 만들었습니다.</p></div>
          {pipes.map((p) => <PipelineLine key={p.id} pipe={p} />)}
        </div>
      </section>

      <section className="wrap section">
        <div className="section-head"><h2>진행 중인 프로젝트</h2><Link className="more" href="/projects">한곳에 모아 보기</Link></div>
        <div className="cards">
          {liveWorks(works).map((w) => (
            <Link key={w.id} href={workHref(w)}>
              <Cover work={{ ...w, cover: undefined }} />
              <small>{w.status}{w.facts?.["시작"] && ` · ${w.facts["시작"]} 시작`} {w.lock && <Lock />}</small>
              <p>{w.summary}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="wrap section">
        <div className="section-head"><h2>인사이트</h2><Link className="more" href="/insights">글 {postCount}편 모두 보기</Link></div>
        <Picks picks={picks} />
      </section>

      <section className="wrap section"><GuestStrip status={community.status} data={community.data} /></section>
      <Contact />
    </>
  )
}
