import Link from "next/link"
import type { PostMeta } from "src/lib/posts"
import { tagLabel } from "src/lib/tags"
import { adminEditPost } from "src/lib/session"
import Comments from "./Comments"
import { PenIcon } from "./Icons"
import Prose from "./site/Prose"
import { useIsOwner } from "src/lib/owner"

type Props = {
  post: PostMeta
  html: string
  /** 이 글이 소개하는 프로젝트 */
  work?: { href: string; title: string } | null
  /** 댓글을 본문 아래에 둘지 (넓은 화면에서는 오른쪽 목차 아래로 옮기므로 false) */
  showComments?: boolean
}

/** 글 본문 화면 */
export default function ArticleView({ post, html, work, showComments = true }: Props) {
  const owner = useIsOwner()
  return (
    <>
      <header className="article-head">
        {post.category && <span className="cat">{post.category}</span>}
        <h1>{post.title}</h1>
        <div className="meta">
          <time dateTime={post.date}>{post.date.replace(/-/g, ".")}</time>
          <span className="dot" />읽는 데 {post.readMinutes}분
          {owner && (
            <a className="edit-link" href={adminEditPost(post.slug)} title="글쓰기 화면에서 이 글 고치기">
              <PenIcon /> 이 글 수정
            </a>
          )}
        </div>
        {work && <div className="btns"><Link href={work.href}>{work.title} 프로젝트 보기</Link></div>}
        {post.tags.length > 0 && (
          <div className="tags">
            {post.tags.map((t) => (
              <Link key={t} href={{ pathname: "/insights", query: { tag: t } }}>
                #{tagLabel(t)}
              </Link>
            ))}
          </div>
        )}
      </header>
      <Prose html={html} />
      {showComments && <Comments />}
    </>
  )
}
