import type { GetStaticProps } from "next"
import Link from "next/link"
import { useRouter } from "next/router"
import { useMemo } from "react"
import Seo from "src/components/Seo"
import Where from "src/components/site/Where"
import { Picks } from "src/components/site/bits"
import { ago, useCommunity } from "src/lib/community"
import { byTitle, shortTitle, TOPICS, topicName, topicOf, type Pick3 } from "src/lib/insights"
import { getListedPosts, type PostMeta } from "src/lib/posts"
import { getPicks } from "src/lib/server/picks"
import { tagLabel } from "src/lib/tags"
import { dots } from "src/lib/works"

type Post = Pick<PostMeta, "slug" | "title" | "date" | "category" | "tags" | "summary">
type Props = { posts: Post[]; picks: Pick3[] }
export const getStaticProps: GetStaticProps<Props> = async () => ({
  props: { posts: getListedPosts().map(({ slug, title, date, category, tags, summary }) => ({ slug, title, date, category, tags, summary })), picks: await getPicks() },
})

const one = (v: unknown) => (typeof v === "string" ? v : "")

export default function Insights({ posts, picks }: Props) {
  const router = useRouter()
  const q = one(router.query.q), sort = one(router.query.sort), tag = one(router.query.tag), category = one(router.query.category)
  const set = (patch: Record<string, string>) => {
    const next: Record<string, string> = { q, sort, tag, category, ...patch }
    Object.keys(next).forEach((k) => !next[k] && delete next[k])
    router.replace({ pathname: "/insights", query: next }, undefined, { shallow: true, scroll: false })
  }
  const community = useCommunity()
  const counts = community.data?.commentCounts || {}
  const needle = q.trim().toLowerCase()
  const found = useMemo(
    () => posts.filter((p) => (!tag || p.tags.includes(tag)) && (!category || p.category === category) && (!needle || [p.title, p.summary, p.category, topicName(topicOf(p)), ...p.tags].join(" ").toLowerCase().includes(needle))),
    [posts, needle, tag, category]
  )
  const filtering = !!(needle || tag || category)
  return (
    <>
      <Seo title="인사이트" description="게임을 분석하고 공부하면서 정리한 글입니다." path="/insights" />
      <Where here="인사이트" />
      <div className="wrap">
        <header className="page-title"><h1>인사이트</h1><p>게임을 분석하고 공부하면서 정리한 글입니다.</p></header>
        <div className="controls">
          <div className="switch" role="group" aria-label="보기 방식">
            {[["", "주제별"], ["new", "최신순"]].map(([k, name]) => <button key={k} type="button" aria-pressed={sort === k} onClick={() => set({ sort: k })}>{name}</button>)}
          </div>
          {(tag || category) && <button type="button" className="filter-on" onClick={() => set({ tag: "", category: "" })}>{tag ? tagLabel(tag) : category} 해제 ×</button>}
          <input type="search" id="post-q" aria-label="글 찾기" placeholder="글 찾기" value={q} onChange={(e) => set({ q: e.target.value })} />
        </div>
        {filtering || sort ? (
          <ul className="post-list">
            {found.map((p) => (
              <li key={p.slug}>
                <Link href={`/${p.slug}`}><b>{shortTitle(p.title)}</b><small>{topicName(topicOf(p))} · {dots(p.date)}{counts[p.slug] ? ` · 댓글 ${counts[p.slug]}` : ""}</small></Link>
              </li>
            ))}
            {!found.length && <li className="none">맞는 글이 없습니다. 다른 말로 찾아보세요.</li>}
          </ul>
        ) : (
          <>
            <Picks picks={picks} />
            <div className="topics">
              {TOPICS.map((t) => {
                const list = posts.filter((p) => topicOf(p) === t.id).sort(byTitle)
                return list.length > 0 && (
                  <section key={t.id}>
                    <div><h2>{t.name}</h2><p>{t.note}</p><small>{list.length}편</small></div>
                    <ul>{list.map((p) => <li key={p.slug}><Link href={`/${p.slug}`}>{shortTitle(p.title)}</Link>{counts[p.slug] ? <em>댓글 {counts[p.slug]}</em> : null}</li>)}</ul>
                  </section>
                )
              })}
            </div>
          </>
        )}
        {!!community.data?.recent.length && (
          <section className="section">
            <div className="section-head"><h2>최근 댓글</h2></div>
            <div className="recent">
              {community.data.recent.map((c) => (
                <Link key={c.id} href={`/${c.slug}`} className="recent-item">
                  <span className="recent-who">{c.login} · {ago(c.createdAt)}</span>
                  <span className="recent-body">“{c.body || "(내용 없음)"}”</span>
                  <span className="recent-post">↳ {posts.find((p) => p.slug === c.slug)?.title || c.slug}</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  )
}
