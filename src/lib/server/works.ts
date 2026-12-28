/** 빌드 전에 모아 둔 작업물 자료(.generated)와 소개 · 파이프라인 글을 읽습니다. 서버(빌드 · API)에서만 씁니다. */
import fs from "fs"
import path from "path"
import matter from "gray-matter"
import sharp from "sharp"
import { renderMarkdown, type DocMap, type Heading } from "src/lib/markdown"
import type { About, Pipeline, Work } from "src/lib/works"

type Body =
  | ({ kind: "md"; md: string } & DocMap)
  | { kind: "sheet"; tabs: { name: string; rows: string[][] }[] }
  | { kind: "html"; html: string }
type Bundle = { works: Work[]; bodies: Record<string, Body> }
export type DocBody = { kind: "md"; html: string; headings: Heading[] } | { kind: "sheet"; tabs: { name: string; rows: string[][] }[] } | { kind: "html"; html: string } | null

const file = (name: string) => path.join(process.cwd(), ".generated", name)
const cache = new Map<string, Bundle>()
function bundle(name: "public.json" | "private.json"): Bundle {
  const hit = cache.get(name)
  if (hit && process.env.NODE_ENV === "production") return hit
  if (!fs.existsSync(file(name))) throw new Error(".generated 가 없습니다. 먼저 `node scripts/collect.mjs` 를 실행해 주세요.")
  const b = JSON.parse(fs.readFileSync(file(name), "utf8")) as Bundle
  cache.set(name, b)
  return b
}

// JSON 으로 넘길 수 있게 undefined 를 지웁니다
const clean = <T,>(v: T): T => JSON.parse(JSON.stringify(v))

async function withSizes(works: Work[]): Promise<Work[]> {
  await Promise.all(
    works.flatMap((w) => w.sections.flatMap((s) => s.docs)).map(async (d) => {
      if (!d.cover?.startsWith("/") || d.size) return
      const m = await sharp(path.join(process.cwd(), "public", d.cover)).metadata().catch(() => null)
      if (m?.width && m.height) d.size = [m.width, m.pageHeight || m.height]
    })
  )
  return works
}

/** 방문자에게 보이는 작업물 */
export async function getWorks(): Promise<Work[]> {
  return clean(await withSizes(bundle("public.json").works))
}
/** 숨긴 항목까지 모두 (주인 확인을 거친 API 에서만) */
export async function getAllWorks(): Promise<Work[]> {
  return clean(bundle("private.json").works)
}

async function toBody(b: Body | undefined): Promise<DocBody> {
  if (!b) return null
  if (b.kind !== "md") return b
  const { html, headings } = await renderMarkdown(b.md, b)
  return { kind: "md", html, headings }
}
export const getDocBody = (work: string, doc: string) => toBody(bundle("public.json").bodies[`${work}/${doc}`])
export const getHiddenBody = (work: string, doc: string) => toBody(bundle("private.json").bodies[`${work}/${doc}`])

const yaml = <T,>(name: string): T => matter(`---\n${fs.readFileSync(path.join(process.cwd(), "content", "site", name), "utf8")}\n---\n`).data as T
export const getAbout = (): About => clean(yaml<About>("about.yaml"))
export const getPipelines = (): Pipeline[] => clean(Object.values(yaml<Record<string, Pipeline>>("pipelines.yaml")))
