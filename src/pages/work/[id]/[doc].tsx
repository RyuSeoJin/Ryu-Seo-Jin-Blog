import type { GetStaticPaths, GetStaticProps } from "next"
import Seo from "src/components/Seo"
import DocView from "src/components/site/DocView"
import { useWorks } from "src/components/site/Mine"
import { getDocBody, getWorks, type DocBody } from "src/lib/server/works"
import { docsOf, fullTitle, type Work } from "src/lib/works"

type Props = { work: Work; docId: string; body: DocBody }

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: (await getWorks()).flatMap((w) => docsOf(w).map((d) => ({ params: { id: w.id, doc: d.id } }))),
  fallback: false,
})
export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const id = String(params?.id), docId = String(params?.doc)
  return { props: { work: (await getWorks()).find((w) => w.id === id)!, docId, body: await getDocBody(id, docId) } }
}

export default function DocPage({ work: shown, docId, body }: Props) {
  const works = useWorks([shown])
  const work = works.find((w) => w.id === shown.id) || shown
  const doc = docsOf(shown).find((d) => d.id === docId)!
  return (
    <>
      <Seo title={fullTitle(work, doc)} description={doc.note || work.summary} path={`/work/${work.id}/${docId}`} image={doc.cover} />
      <DocView key={`${work.id}/${docId}`} work={work} doc={doc} body={body} />
    </>
  )
}
