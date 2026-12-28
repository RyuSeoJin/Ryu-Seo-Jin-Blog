import type { GetStaticPaths, GetStaticProps } from "next"
import ArticleView from "src/components/ArticleView"
import PostSide, { useMedia } from "src/components/PostSide"
import Seo from "src/components/Seo"
import Where, { Ends } from "src/components/site/Where"
import { byTitle, shortTitle, topicOf } from "src/lib/insights"
import { renderMarkdown, type Heading } from "src/lib/markdown"
import { getListedPosts, getPostSource, getReachablePosts, type PostMeta } from "src/lib/posts"
import { getWorks } from "src/lib/server/works"
import { AREAS, docsOf, workUrl } from "src/lib/works"

type Near = { slug: string; title: string }
type Props = { post: PostMeta; html: string; headings: Heading[]; near: Near[]; about: { href: string; title: string } | null }

// 사이트의 다른 주소와 겹치는 이름은 글 주소로 쓰지 않습니다
const RESERVED = new Set(["about", "fx", "admin", "feed", "guestbook", "write", "portfolio", "pipelines", "projects", "insights", "work", "mine", "w", "repo", "api", "images"])

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: getReachablePosts().filter((p) => !RESERVED.has(p.slug)).map((p) => ({ params: { slug: p.slug } })),
  fallback: false,
})

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const src = getPostSource(String(params?.slug))
  if (!src) return { notFound: true }
  const { content, ...post } = src
  const { html, headings } = await renderMarkdown(content)
  // 앞 · 다음은 같은 주제 안에서 잇습니다
  const near = getListedPosts().filter((p) => topicOf(p) === topicOf(post)).sort(byTitle).map(({ slug, title }) => ({ slug, title: shortTitle(title) }))
  const w = (await getWorks()).find((w) => w.post === post.slug || docsOf(w).some((d) => d.path === `content/posts/${post.slug}.md`))
  return { props: { post, html, headings, near, about: w ? { href: workUrl(w), title: w.title } : null } }
}

export default function PostPage({ post, html, headings, near, about }: Props) {
  // 넓은 화면이면 목차와 댓글을 오른쪽 칸에, 아니면 댓글을 본문 아래에 둡니다
  const wide = useMedia("(min-width: 1200px)")
  const at = near.findIndex((p) => p.slug === post.slug)
  return (
    <>
      <Seo title={post.title} description={post.summary} path={`/${post.slug}`} image={post.thumbnail || undefined} type="article" date={post.date} />
      <Where path={[AREAS[4]]} here={shortTitle(post.title)} headings={headings} />
      <div className={wide ? "container article-wrap with-side" : "container article-wrap"}>
        <article className="article">
          <ArticleView key={post.slug} post={post} html={html} work={about} showComments={wide === false} />
          {at >= 0 && <Ends items={near.map((p) => ({ href: `/${p.slug}`, name: p.title }))} at={at} up={{ href: "/insights", name: "글 목록" }} />}
        </article>
        {wide && <PostSide headings={headings} />}
      </div>
    </>
  )
}
