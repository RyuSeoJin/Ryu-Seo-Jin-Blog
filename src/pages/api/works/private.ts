import type { NextApiRequest, NextApiResponse } from "next"
import { fail, HttpError } from "src/lib/server/github"
import { ownerAuth } from "src/lib/server/repo"
import { getAllWorks, getHiddenBody } from "src/lib/server/works"

/**
 * GET /api/works/private            → 숨긴 항목까지 담긴 작업물 목록
 * GET /api/works/private?doc=a/b    → 숨긴 문서 하나의 본문
 * 블로그 주인으로 로그인했을 때만 답합니다.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "private, no-store")
  try {
    if (req.method !== "GET") throw new HttpError(405, "GET 만 받습니다.")
    await ownerAuth(req, res)
    const doc = typeof req.query.doc === "string" ? req.query.doc.split("/") : null
    if (!doc) return res.status(200).json({ works: await getAllWorks() })
    const body = await getHiddenBody(doc[0], doc[1])
    if (!body) throw new HttpError(404, "없는 문서입니다.")
    res.status(200).json({ body })
  } catch (e) {
    fail(res, e)
  }
}
