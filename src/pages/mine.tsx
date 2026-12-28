import type { GetStaticProps } from "next"
import Head from "next/head"
import Link from "next/link"
import { useRouter } from "next/router"
import { useEffect, useState } from "react"
import DocView from "src/components/site/DocView"
import { useMine } from "src/components/site/Mine"
import WorkView from "src/components/site/WorkView"
import Where from "src/components/site/Where"
import type { DocBody } from "src/lib/server/works"
import { getPipelines } from "src/lib/server/works"
import { docsOf, type Pipeline } from "src/lib/works"

/**
 * 숨긴 프로젝트와 문서를 여는 화면 (/mine?work=… , /mine?doc=프로젝트/문서). 모양은 방문자 화면과 같습니다.
 * 이 페이지에는 아무 자료도 들어 있지 않고, 주인으로 로그인했을 때만 서버에서 받아 옵니다.
 */
export const getStaticProps: GetStaticProps<{ pipes: Pipeline[] }> = async () => ({ props: { pipes: getPipelines() } })

export default function MinePage({ pipes }: { pipes: Pipeline[] }) {
  const { query } = useRouter()
  const { works } = useMine()
  const key = typeof query.doc === "string" ? query.doc : ""
  const [id, docId] = key ? key.split("/") : [String(query.work || ""), ""]
  const work = works?.find((w) => w.id === id)
  const doc = work && docsOf(work).find((d) => d.id === docId)
  const [body, setBody] = useState<{ key: string; body: DocBody } | null>(null)
  useEffect(() => {
    if (!doc) return
    let alive = true
    fetch(`/api/works/private?doc=${encodeURIComponent(key)}`).then((r) => (r.ok ? r.json() : null)).then((d) => { if (alive) setBody({ key, body: d?.body || null }) }).catch(() => {})
    return () => { alive = false }
  }, [key, !!doc]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <Head><title>나만 보기 | Ryu Seo Jin</title><meta name="robots" content="noindex" /></Head>
      {doc ? <DocView key={key} work={work!} doc={doc} body={body?.key === key ? body.body : null} />
        : work ? <WorkView work={work} works={works!} pipes={pipes} />
        : (
          <>
            <Where here="나만 보기" />
            <div className="wrap"><div className="nothing"><b>이 주소에는 보여 드릴 화면이 없습니다</b><p>주소가 바뀌었거나 공개하지 않은 항목입니다.</p><div className="btns"><Link className="main" href="/">첫 화면으로</Link></div></div></div>
          </>
        )}
    </>
  )
}
