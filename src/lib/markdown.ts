import path from "path"
import { unified } from "unified"
import remarkParse from "remark-parse"
import remarkGfm from "remark-gfm"
import remarkRehype from "remark-rehype"
import rehypeRaw from "rehype-raw"
import rehypeSlug from "rehype-slug"
import rehypeHighlight from "rehype-highlight"
import rehypeStringify from "rehype-stringify"
import { visit } from "unist-util-visit"
import { toString } from "hast-util-to-string"
import sharp from "sharp"

export type Heading = { id: string; text: string; depth: 2 | 3 | 4 }

type HastNode = {
  type: string
  tagName?: string
  properties?: Record<string, any>
  children?: HastNode[]
  value?: string
}

/** h2~h4 를 모아 목차를 만듭니다 */
function rehypeCollectHeadings(out: Heading[]) {
  return () => (tree: HastNode) => {
    visit(tree as any, "element", (node: HastNode) => {
      if (!/^h[2-4]$/.test(node.tagName || "")) return
      const id = node.properties?.id
      const text = toString(node as any).trim()
      if (id && text) out.push({ id: String(id), text, depth: Number(node.tagName![1]) as Heading["depth"] })
    })
  }
}

/** 로컬 이미지에 가로·세로 크기와 지연 로딩을 붙여 레이아웃 흔들림을 막습니다 */
function rehypeImages() {
  return async (tree: HastNode) => {
    const jobs: Promise<void>[] = []
    visit(tree as any, "element", (node: HastNode) => {
      if (node.tagName !== "img") return
      const p = (node.properties ||= {})
      p.loading = "lazy"
      p.decoding = "async"
      const src = String(p.src || "")
      if (src.startsWith("/") && !p.width) {
        const file = path.join(process.cwd(), "public", decodeURIComponent(src))
        jobs.push(
          sharp(file)
            .metadata()
            .then((m) => {
              if (m.width && m.height) {
                p.width = m.width
                p.height = m.pageHeight || m.height
              }
            })
            .catch(() => {})
        )
      }
    })
    await Promise.all(jobs)
  }
}

/** 외부 링크는 새 탭, 표는 가로 스크롤 상자로 감쌉니다 */
function rehypeTweaks() {
  return (tree: HastNode) => {
    visit(tree as any, "element", (node: HastNode, index: number | undefined, parent: HastNode | undefined) => {
      if (node.tagName === "a") {
        const href = String(node.properties?.href || "")
        if (/^https?:\/\//.test(href) && !href.startsWith("https://ryuseojin.com")) {
          node.properties = { ...node.properties, target: "_blank", rel: "noopener noreferrer" }
        }
      }
      if (node.tagName === "table" && parent && typeof index === "number" && parent.tagName !== "div") {
        parent.children![index] = {
          type: "element",
          tagName: "div",
          properties: { className: ["table-wrap"] },
          children: [node],
        }
      }
      if (node.tagName === "iframe") {
        node.properties = { ...node.properties, loading: "lazy" }
      }
    })
  }
}

/**
 * 한글 조사가 바로 붙은 굵은 글씨(**`값`**이, **(예시)**는)는 마크다운 표준으로는 풀리지 않아 별표가 그대로 보입니다.
 * 코드 밖에서 이런 자리만 <strong> 으로 바꿉니다.
 */
const fixBold = (md: string) =>
  md
    .split(/(^```[\s\S]*?^```)/m)
    .map((part, i) =>
      i % 2
        ? part
        : part.replace(/(`+)(?:(?!\1)[\s\S])*?\1|\*\*(?!\s)([^*\n]*?[^\s*])\*\*(?=[가-힣])/g, (all, _tick, bold) => {
            if (!bold || !/[^\p{L}\p{N}]$/u.test(bold)) return all
            return `<strong>${bold.replace(/`([^`]+)`/g, (_m: string, c: string) => `<code>${c.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</code>`)}</strong>`
          })
          // 노션에서 옮길 때 남은, 문장 부호만 굵게 한 표시(**.** 같은)는 부호만 남깁니다
          .replace(/(`+)(?:(?!\1)[\s\S])*?\1|\*\*([.,!?]+)\*\*/g, (all, _tick, mark) => mark || all)
    )
    .join("")

export type DocMap = { links: Record<string, string>; images: Record<string, string> }

/** 다른 레포에서 온 문서: 상대 주소를 사이트 주소로 바꾸고, 목록에 없는 파일로 가는 링크는 글자만 남깁니다 */
function rehypeDocMap(map?: DocMap) {
  return () => (tree: HastNode) => {
    if (!map) return
    const h1 = (tree.children || []).filter((n) => n.tagName === "h1")
    // 문서 제목은 화면 머리말에 있으므로 하나뿐인 h1 은 뺍니다
    if (h1.length === 1) tree.children = tree.children!.filter((n) => n !== h1[0])
    visit(tree as any, "element", (node: HastNode) => {
      const p = (node.properties ||= {})
      if (node.tagName === "script") { node.tagName = "span"; node.properties = {}; node.children = [] }
      if (node.tagName === "img") {
        const src = decodeURI(String(p.src || ""))
        const to = map.images[src] ?? map.images[String(p.src)]
        if (to) p.src = to
        else if (to === "" || !/^(https?:|data:|\/)/.test(src)) { node.tagName = "span"; node.properties = { className: ["no-img"] }; node.children = [{ type: "text", value: String(p.alt || "그림") }] }
      }
      if (node.tagName === "a") {
        const href = decodeURI(String(p.href || ""))
        const to = map.links[href] ?? map.links[String(p.href)]
        if (to) p.href = to
        else if (to === "") { node.tagName = "span"; node.properties = { className: ["no-link"], title: "사이트에 올리지 않은 문서" } }
      }
    })
  }
}

/** GitHub 식 알림(> [!NOTE])의 표시 글자를 지웁니다 */
const plainAlerts = (md: string) => md.replace(/^(>\s*)\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\][ \t]*\n/gm, "")

export async function renderMarkdown(source: string, map?: DocMap): Promise<{ html: string; headings: Heading[] }> {
  const md = fixBold(map ? plainAlerts(source) : source)
  const headings: Heading[] = []
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeDocMap(map))
    .use(rehypeSlug)
    .use(rehypeCollectHeadings(headings))
    .use(rehypeHighlight, { detect: false, ignoreMissing: true } as any)
    .use(rehypeImages)
    .use(rehypeTweaks)
    .use(rehypeStringify)
    .process(md)
  return { html: String(file), headings }
}
