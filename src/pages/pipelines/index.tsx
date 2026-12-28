import type { GetStaticProps } from "next"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import Seo from "src/components/Seo"
import { useWorks } from "src/components/site/Mine"
import Where from "src/components/site/Where"
import { Lock, PipelineLine, workHref } from "src/components/site/bits"
import { getPipelines, getWorks } from "src/lib/server/works"
import type { Pipeline, Work } from "src/lib/works"

type Props = { works: Work[]; pipes: Pipeline[] }
export const getStaticProps: GetStaticProps<Props> = async () => ({ props: { works: await getWorks(), pipes: getPipelines() } })

export default function Pipelines({ works: shown, pipes }: Props) {
  const works = useWorks(shown)
  return (
    <>
      <Seo title="파이프라인" description="프로젝트가 바뀌어도 같은 순서와 기준으로 일하는 방법입니다." path="/pipelines" />
      <Where here="파이프라인" />
      <div className="wrap">
        <header className="page-title"><h1>파이프라인</h1><p>프로젝트를 시작할 때마다 방식을 새로 정하지 않도록, 일하는 순서와 확인 기준을 정해 두었습니다.</p></header>
        {pipes.map((p) => <PipelineLine key={p.id} pipe={p} />)}
        <RuleMap works={works} />
      </div>
    </>
  )
}

/** 규칙과 그 규칙을 받아 쓰는 프로젝트를 선으로 잇습니다 */
function RuleMap({ works }: { works: Work[] }) {
  const box = useRef<HTMLDivElement>(null)
  const [lines, setLines] = useState<{ d: string; x: number; y: number }[]>([])
  const rules = works.filter((w) => w.kind === "rule")
  const users = works.filter((w) => rules.some((r) => r.usedBy.includes(w.id)))
  const key = rules.map((r) => r.id + r.usedBy.join()).join("|")
  useEffect(() => {
    const el = box.current
    if (!el) return
    const draw = () => {
      const o = el.getBoundingClientRect()
      setLines(
        key.split("|").flatMap((_k, i) => {
          const r = rules[i]
          const a = el.querySelector(`[data-rule="${r?.id}"]`)?.getBoundingClientRect()
          return (r?.usedBy || []).flatMap((u) => {
            const b = el.querySelector(`[data-user="${u}"]`)?.getBoundingClientRect()
            if (!a || !b) return []
            const x1 = a.right - o.left, y1 = a.top + a.height / 2 - o.top, x2 = b.left - o.left, y2 = b.top + b.height / 2 - o.top, c = (x1 + x2) / 2
            return [{ d: `M${x1} ${y1}C${c} ${y1} ${c} ${y2} ${x2} ${y2}`, x: x2, y: y2 }]
          })
        })
      )
    }
    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(el)
    return () => ro.disconnect()
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!users.length) return null
  return (
    <section className="section">
      <div className="section-head"><h2>규칙이 쓰이는 곳</h2><p>규칙을 고치면 연결된 프로젝트가 다음 작업 때 받아 갑니다.</p></div>
      <div className="rule-map" ref={box}>
        <svg aria-hidden>{lines.map((l) => <g key={l.d}><path d={l.d} /><circle cx={l.x} cy={l.y} r={6} /></g>)}</svg>
        <div>{rules.map((r) => <Link key={r.id} data-rule={r.id} href={workHref(r)} className={r.usedBy.length ? "rule on" : "rule"}>{r.lock && <Lock />}<b>{r.title}</b><small>{r.summary}</small></Link>)}</div>
        <div>{users.map((w) => <Link key={w.id} data-user={w.id} href={workHref(w)} className="user">{w.title}{w.lock && <Lock />}</Link>)}</div>
      </div>
    </section>
  )
}
