import Link from "next/link"
import Seo from "src/components/Seo"

export default function NotFound() {
  return (
    <>
      <Seo title="페이지를 찾을 수 없어요" />
      <div className="container" style={{ paddingBlock: "96px", display: "flex", flexDirection: "column", gap: 16, alignItems: "flex-start" }}>
        <h1 style={{ margin: 0, fontSize: 30, letterSpacing: "-0.02em" }}>페이지를 찾을 수 없어요</h1>
        <p style={{ margin: 0, color: "var(--muted)" }}>주소가 바뀌었거나 삭제된 글일 수 있어요.</p>
        <div className="btns"><Link className="main" href="/">첫 화면으로</Link><Link href="/insights">글 목록</Link><Link href="/portfolio">포트폴리오</Link></div>
      </div>
    </>
  )
}
