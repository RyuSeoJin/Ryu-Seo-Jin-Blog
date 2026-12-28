import path from "path"
import sharp from "sharp"
import { CONFIG } from "site.config"
import { shortTitle, type Pick3 } from "src/lib/insights"
import { getPostSource } from "src/lib/posts"

const plain = (md: string) =>
  md.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/<[^>]+>/g, "").replace(/[*_`~]/g, "").trim()

/** site.config.js 의 picks: 글에서 첫 문단과 큰 그림을 하나 골라 옵니다 */
export async function getPicks(): Promise<Pick3[]> {
  const out: Pick3[] = []
  for (const slug of ((CONFIG as any).picks || []) as string[]) {
    const post = getPostSource(slug)
    if (!post) continue
    const lead = post.content.split(/\n\s*\n/).filter((b) => !/^\s*([#>|\-*<]|\d+\.)/.test(b)).map(plain).find((t) => t.length > 35) || post.summary
    let image = ""
    for (const m of post.content.matchAll(/!\[[^\]]*\]\((\/images\/[^)\s]+)/g)) {
      const size = await sharp(path.join(process.cwd(), "public", decodeURI(m[1]))).metadata().catch(() => null)
      if (size?.width && size.height && size.width > 400 && size.height > 250) { image = m[1]; break }
    }
    out.push({ slug, title: shortTitle(post.title), lead: lead.length > 110 ? `${lead.slice(0, 110).replace(/\s\S*$/, "")}…` : lead, image: image || post.thumbnail })
  }
  return out
}
