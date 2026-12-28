import type { GetStaticPaths, GetStaticProps } from "next"
import Seo from "src/components/Seo"
import { useWorks } from "src/components/site/Mine"
import WorkView from "src/components/site/WorkView"
import { shortTitle } from "src/lib/insights"
import type { Heading } from "src/lib/markdown"
import { getListedPosts } from "src/lib/posts"
import { getDocBody, getPipelines, getWorks } from "src/lib/server/works"
import { docsOf, type Pipeline, type Work } from "src/lib/works"

type Props = { id: string; works: Work[]; pipes: Pipeline[]; post: { slug: string; title: string } | null; body: { html: string; headings: Heading[] } | null }

export const getStaticPaths: GetStaticPaths = async () => ({ paths: (await getWorks()).map((w) => ({ params: { id: w.id } })), fallback: false })
export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const works = await getWorks()
  const work = works.find((w) => w.id === params?.id)!
  const docs = docsOf(work)
  const only = docs.length === 1 && docs[0].view === "md" ? await getDocBody(work.id, docs[0].id) : null
  const post = getListedPosts().find((p) => p.slug === work.post)
  return {
    props: {
      id: work.id,
      works,
      pipes: getPipelines(),
      post: post ? { slug: post.slug, title: shortTitle(post.title) } : null,
      body: only?.kind === "md" ? { html: only.html, headings: only.headings } : null,
    },
  }
}

export default function WorkPage({ id, works: shown, pipes, post, body }: Props) {
  const works = useWorks(shown)
  const work = works.find((w) => w.id === id) || shown.find((w) => w.id === id)!
  return (
    <>
      <Seo title={work.title} description={work.summary} path={`/work/${id}`} image={work.cover} />
      <WorkView work={work} works={works} pipes={pipes} post={post} body={docsOf(work).length === 1 ? body : null} />
    </>
  )
}
