import type { GetStaticProps } from "next"
import Link from "next/link"
import { CONFIG } from "site.config"
import Seo from "src/components/Seo"
import { useWorks } from "src/components/site/Mine"
import Where from "src/components/site/Where"
import { Contact, workHref } from "src/components/site/bits"
import { getAbout, getWorks } from "src/lib/server/works"
import type { About as AboutData, Work } from "src/lib/works"

type Props = { about: AboutData; works: Work[] }
export const getStaticProps: GetStaticProps<Props> = async () => ({ props: { about: getAbout(), works: await getWorks() } })

const yearOf = (w: Work) => w.year || Number(String(w.case?.when || w.facts?.["시작"] || w.updated || "").slice(0, 4)) || new Date().getFullYear()

function Rows({ title, rows }: { title: string; rows: AboutData["career"] }) {
  if (!rows?.length) return null
  return (
    <section className="section">
      <div className="section-head"><h2>{title}</h2></div>
      <ul className="history">
        {rows.map((r) => (
          <li key={r.when + r.name}>
            <span>{r.when}</span>
            <div><b>{r.name}</b>{r.role && <p>{r.role}</p>}{r.did && <ul>{r.did.map((d) => <li key={d}>{d}</li>)}</ul>}</div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function About({ about, works: shown }: Props) {
  const works = useWorks(shown)
  const made = works.filter((w) => w.kind !== "rule" && !w.idea)
  const years = [...new Set(made.map(yearOf))].sort((a, b) => b - a)
  return (
    <>
      <Seo title="About me" description={about.intro} path="/about" />
      <Where here="About me" />
      <div className="wrap">
        <header className="about-head">
          <h1>{CONFIG.profile.name}<small>{CONFIG.profile.nameEn}</small></h1>
          <div>
            <p>{about.intro}</p>
            <div className="btns"><Link className="main" href="/portfolio">포트폴리오 보기</Link><Link href="/guestbook">방명록에 남기기</Link></div>
          </div>
        </header>
        <section className="section">
          <div className="section-head"><h2>할 수 있는 일</h2></div>
          <div className="skills">
            {about.skills.map((s) => {
              const w = works.find((x) => x.id === s.work)
              return <div key={s.name}><h3>{s.name}</h3><ul>{s.items.map((i) => <li key={i}>{i}</li>)}</ul>{w && <Link className="more" href={workHref(w)}>{w.title}에서 확인하기</Link>}</div>
            })}
          </div>
        </section>
        <Rows title="경력" rows={about.career} />
        <section className="section">
          <div className="section-head"><h2>만든 것들</h2></div>
          <ul className="history">
            {years.map((y) => <li key={y}><span>{y}</span><div className="made">{made.filter((w) => yearOf(w) === y).map((w) => <Link key={w.id} href={workHref(w)}>{w.title}</Link>)}</div></li>)}
          </ul>
        </section>
        <Rows title="다루는 도구" rows={about.tools} />
        <Rows title="발표 · 전시 · 수상 · 자격" rows={about.activities} />
        <Rows title="학력" rows={about.education} />
      </div>
      <Contact />
    </>
  )
}
