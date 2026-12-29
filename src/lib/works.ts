/** 작업물(프로젝트 · 문서) 자료의 모양. 화면과 서버가 함께 씁니다. 자료는 scripts/collect.mjs 가 빌드 전에 만듭니다. */
export type DocMeta = {
  id: string
  title: string
  note?: string
  /** 화면에 보이는 파일 종류: md, xlsx, 앱 … */
  ext: string
  view: "md" | "sheet" | "frame" | "app"
  /** 있으면 포트폴리오 화면에 표지로 나옵니다 */
  category?: string
  cover?: string
  /** 표지 그림 크기 (자리를 미리 잡아 화면이 밀리지 않게) */
  size?: [number, number]
  src?: string
  path?: string
  tab?: string
  /** 프로젝트 화면에 먼저 크게 보일 대표 문서 (3개까지) */
  pin?: boolean
  /** 나만 보는 문서 */
  lock?: boolean
}

export type Work = {
  id: string
  kind: "program" | "game" | "rule"
  title: string
  summary: string
  status: string
  label?: string
  year?: number
  color?: string
  cover?: string
  link?: string
  repo?: string
  /** 진행 중인 프로젝트 화면에 모아 볼지 */
  live?: boolean
  /** 아직 아이디어 단계인지 */
  idea?: boolean
  /** 이 작업을 소개한 블로그 글 주소 */
  post?: string
  facts?: Record<string, string>
  numbers?: [string, string][]
  steps?: { title: string; items: string[]; current?: string }
  case?: { order: number; label: string; role: string; when: string; tool: string; question: string; did: string; result: string; image?: string }
  rules: string[]
  usedBy: string[]
  updated?: string
  sections: { name: string; docs: DocMeta[] }[]
  lock?: boolean
}

export type Pipeline = {
  id: string
  name: string
  title: string
  why: string
  work?: string
  numbers?: [string, string][]
  steps: { name: string; what: string; tool: string; output: string; doc?: string; gate?: string }[]
  use: { when: string; how: string }[]
}

type Row = { when: string; name: string; role?: string; did?: string[] }
export type About = {
  intro: string
  skills: { name: string; items: string[]; work: string }[]
  career: Row[]
  tools: Row[]
  activities: Row[]
  education: Row[]
}

export const docsOf = (w: Work): DocMeta[] => w.sections.flatMap((s) => s.docs)
/** 먼저 보일 대표 문서 3개와 접어 둘 나머지. 대표를 정하지 않았으면 앞에서부터 3개 */
export function splitDocs(w: Work): { top: DocMeta[]; rest: DocMeta[] } {
  const docs = docsOf(w), pins = docs.filter((d) => d.pin)
  const top = (pins.length ? pins : docs).slice(0, 3)
  return { top, rest: docs.filter((d) => !top.includes(d)) }
}
export const workUrl = (w: { id: string }) => `/work/${w.id}`
export const docUrl = (w: { id: string }, d: { id: string }) => `/work/${w.id}/${d.id}`
/** 어느 문서인지 제목만으로 알기 어려우면 프로젝트 이름을 앞에 붙입니다 */
export const fullTitle = (w: Work, d: DocMeta) => (["프로젝트 정리", "소개", "프로젝트 개요"].includes(d.title) ? `${w.title} ${d.title}` : d.title)
export const dots = (d?: string) => (d ? d.replace(/-/g, ".") : "")

/** 상단 메뉴 */
export const AREAS = [
  { href: "/about", name: "About me" },
  { href: "/portfolio", name: "포트폴리오" },
  { href: "/pipelines", name: "파이프라인" },
  { href: "/projects", name: "진행 중인 프로젝트" },
  { href: "/insights", name: "인사이트" },
] as const
export const areaOf = (w: Work): { href: string; name: string } => (w.kind === "rule" ? AREAS[2] : w.live || w.idea ? AREAS[3] : AREAS[1])

export const byShow = (a: Work, b: Work) => (a.case?.order || 9) - (b.case?.order || 9) || (b.year || 9999) - (a.year || 9999)
export const liveWorks = (all: Work[]) =>
  all.filter((w) => w.live).sort((a, b) => Number(b.kind === "game") - Number(a.kind === "game") || Number(a.kind === "rule") - Number(b.kind === "rule"))
/** 프로젝트 화면 아래 "앞 · 다음"에 이어질 이웃 */
export function neighbours(all: Work[], w: Work): Work[] {
  if (w.kind === "rule") return all.filter((x) => x.kind === "rule")
  if (w.idea) return all.filter((x) => x.idea)
  if (w.live) return liveWorks(all)
  return all.filter((x) => x.kind !== "rule" && !x.live && !x.idea).sort(byShow)
}
export const caseWorks = (all: Work[]) => all.filter((w) => w.case).sort(byShow)

export const CATEGORIES = ["QA", "게임 기획", "도구"] as const
/** 포트폴리오 표지: 분야를 번갈아 가며 섞습니다 */
export function folioItems(all: Work[]): { work: Work; doc: DocMeta }[] {
  const sorted = [...all].sort(byShow)
  const groups = CATEGORIES.map((c) => sorted.flatMap((work) => docsOf(work).filter((d) => d.category === c).map((doc) => ({ work, doc }))))
  const out: { work: Work; doc: DocMeta }[] = []
  for (let i = 0; groups.some((g) => g[i]); i++) for (const g of groups) if (g[i]) out.push(g[i])
  return out
}

export const pipelinesOf = (pipes: Pipeline[], w: Work) => pipes.filter((p) => p.work && (p.work === w.id || w.rules.includes(p.work)))
export function basicFacts(w: Work): [string, string][] {
  const rows: [string, string][] = [["상태", w.status]]
  if (w.case) rows.push(["맡은 일", w.case.role])
  Object.entries(w.facts || {}).forEach(([k, v]) => rows.some(([x]) => x === k) || rows.push([k, String(v)]))
  if (w.case && !rows.some(([k]) => k === "도구")) rows.push(["도구", w.case.tool])
  if (w.updated) rows.push(["마지막 변경", dots(w.updated)])
  return rows
}
