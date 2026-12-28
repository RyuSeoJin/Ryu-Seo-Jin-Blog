import type { PostMeta } from "./posts"

/** 인사이트 화면의 주제. 글을 고치지 않아도 묶이도록 글 주소와 분류로 정합니다. */
export const TOPICS = [
  { id: "think", name: "게임 분석과 기획", note: "게임을 뜯어보고 이유를 정리한 글" },
  { id: "genre", name: "장르", note: "장르마다 무엇이 다른지" },
  { id: "term", name: "용어", note: "레벨 디자인과 게임 개발 용어" },
  { id: "light", name: "빛과 그림자", note: "공간의 분위기를 만드는 빛 공부" },
  { id: "tool", name: "엔진과 도구", note: "Unity, Unreal, Blender 사용 기록" },
  { id: "work", name: "작업 소개", note: "만든 게임과 도구를 소개한 글" },
  { id: "archive", name: "아카이브", note: "예전에 쓴 글과 자료" },
] as const
export type TopicId = (typeof TOPICS)[number]["id"]

export function topicOf(p: Pick<PostMeta, "slug" | "category">): TopicId {
  if (/프로젝트|깃허브/.test(p.category)) return "work"
  if (/아카이브/.test(p.category)) return "archive"
  if (p.slug.startsWith("wiki-genre")) return "genre"
  if (p.slug.startsWith("wiki-term")) return "term"
  if (p.slug.startsWith("wiki-study")) return "light"
  return /위키/.test(p.category) ? "think" : "tool"
}
export const topicName = (id: TopicId) => TOPICS.find((t) => t.id === id)!.name
/** "[Unity] 타일맵" → "타일맵" */
export const shortTitle = (title: string) => title.replace(/^\[[^\]]*\]\s*/, "")
const sortKey = (t: string) => shortTitle(t).replace(/^[^\p{L}\p{N}]+/u, "")
export const byTitle = <T extends { title: string }>(a: T, b: T) => sortKey(a.title).localeCompare(sortKey(b.title), "ko")

/** 첫 화면과 인사이트 위쪽에 크게 보여 줄 글 */
export type Pick3 = { slug: string; title: string; lead: string; image: string }
