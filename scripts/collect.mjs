// 빌드 전에 실행: content/works/*.yaml (과 각 레포의 site.yaml) 에 적힌 파일만 모아 사이트 자료를 만듭니다.
//
//  - 목록에 없는 파일은 읽지도 복사하지도 않습니다.
//  - who: me 인 프로젝트 · 문서는 .generated/private.json 에만 들어갑니다. 이 파일은 public/ 밖에 있고,
//    주인으로 로그인했을 때만 /api/works/private 가 보내 줍니다.
//  - 레포 내려받기에 실패하면 빌드를 멈춥니다. Vercel 은 그동안 지금 사이트를 그대로 보여 줍니다.
//  - 목록에 적은 파일이 레포에 없으면 그 문서만 빼고 경고를 남깁니다 (글 올리기가 막히지 않게).
import fs from "node:fs"
import path from "node:path"
import { createHash } from "node:crypto"
import { execFileSync } from "node:child_process"
import { createRequire } from "node:module"
import matter from "gray-matter"
import readXlsx from "read-excel-file/node"

const require = createRequire(import.meta.url)
const { CONFIG } = require("../site.config.js")
const ROOT = process.cwd()
const CACHE = path.join(ROOT, ".cache", "repos")
const OUT = path.join(ROOT, ".generated")
const ASSETS = path.join(ROOT, "public", "w") // 다른 레포에서 가져온 그림 · HTML · 앱 (공개 문서 것만)
const OWNER = CONFIG.profile.github
const TOKEN = process.env.SITE_REPOS_TOKEN || ""
// 비공개 레포 이름은 공개된 이 레포에 적지 않고 환경 변수로만 받습니다 (쉼표로 구분)
const PRIVATE = new Set((process.env.SITE_PRIVATE_REPOS || "").split(",").map((s) => s.trim()).filter(Boolean))

const yaml = (src) => matter(`---\n${src}\n---\n`).data
const read = (f) => fs.readFileSync(f, "utf8")
const warn = (m) => console.warn(`  ⚠ ${m}`)
const list = (v) => (Array.isArray(v) ? v : [])

/** root 밖을 가리키는 경로는 막습니다 */
function inside(root, p) {
  const f = path.resolve(root, p)
  if (f !== root && !f.startsWith(root + path.sep)) throw new Error(`레포 밖을 가리키는 경로입니다: ${p}`)
  return f
}

/** 레포를 .cache/repos/이름 에 내려받습니다. 토큰은 비공개 레포에만 써서, 비공개 레포를 공개로 잘못 적으면 내려받기에서 멈춥니다.
 *   SITE_REPOS_DIR 이 있으면 그 폴더의 레포를 그대로 씁니다 (로컬 확인용). */
async function checkout(name) {
  if (process.env.SITE_REPOS_DIR) return path.resolve(process.env.SITE_REPOS_DIR, name)
  const dir = path.join(CACHE, name)
  const token = PRIVATE.has(name) ? TOKEN : ""
  const url = token ? `https://api.github.com/repos/${OWNER}/${name}/tarball` : `https://codeload.github.com/${OWNER}/${name}/tar.gz/HEAD`
  let last
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "ryuseojin-blog", ...(token ? { Authorization: `Bearer ${token}` } : {}) } })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      fs.rmSync(dir, { recursive: true, force: true })
      fs.mkdirSync(dir, { recursive: true })
      const file = `${dir}.tgz`
      fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()))
      execFileSync("tar", ["-xzf", path.basename(file), "--strip-components=1", "-C", name], { cwd: CACHE })
      return dir
    } catch (e) {
      last = e
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)))
    }
  }
  throw new Error(`${name} 레포를 내려받지 못했습니다 (${last?.message}). 비공개 레포라면 SITE_PRIVATE_REPOS 와 SITE_REPOS_TOKEN 을 확인해 주세요.`)
}

// ── 1) 목록 모으기: 블로그 레포의 content/works → 각 레포의 site.yaml (같은 id 면 레포 쪽이 이깁니다) ──
const worksDir = path.join(ROOT, "content", "works")
const works = new Map()
for (const f of fs.readdirSync(worksDir).filter((f) => f.endsWith(".yaml")).sort()) {
  const id = f.replace(/\.yaml$/, "")
  works.set(id, { id, ...yaml(read(path.join(worksDir, f))) })
}
const sources = new Set([...list(yaml(read(path.join(ROOT, "content", "site", "repos.yaml"))).repos), ...PRIVATE])
for (const w of works.values()) if (w.repo) sources.add(w.repo)
const roots = new Map()
for (const name of sources) {
  const dir = await checkout(name)
  roots.set(name, dir)
  const own = path.join(dir, "site.yaml")
  if (!fs.existsSync(own)) continue
  const data = yaml(read(own))
  for (const w of list(data.works).length ? data.works : [data]) {
    const id = w.id || name.toLowerCase()
    works.set(id, { ...w, id, repo: name })
  }
}

// ── 2) 적힌 파일만 읽어 화면에서 열 수 있는 모양으로 바꾸기 ──
fs.rmSync(OUT, { recursive: true, force: true })
fs.rmSync(ASSETS, { recursive: true, force: true })
fs.mkdirSync(OUT, { recursive: true })
const save = (rel, data) => {
  const f = path.join(ASSETS, rel)
  fs.mkdirSync(path.dirname(f), { recursive: true })
  fs.writeFileSync(f, data)
  return `/w/${rel}`
}
const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".svg": "image/svg+xml" }
/** 공개 문서의 그림은 public/w 로 옮기고, 나만 보는 문서의 그림은 글 안에 넣어 밖에서 열 수 없게 합니다 */
function image(file, hidden) {
  const ext = path.extname(file).toLowerCase()
  if (!MIME[ext] || !fs.existsSync(file)) return ""
  const b = fs.readFileSync(file)
  if (hidden) return `data:${MIME[ext]};base64,${b.toString("base64")}`
  return save(`img/${createHash("sha1").update(b).digest("hex").slice(0, 10)}${ext}`, b)
}
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : d.isFile() ? [path.join(dir, d.name)] : []))
function csv(src) {
  const rows = [[""]]
  let quoted = false
  for (let i = 0; i < src.length; i++) {
    const c = src[i], row = rows[rows.length - 1]
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { row[row.length - 1] += '"'; i++ }
      else if (c === '"') quoted = false
      else row[row.length - 1] += c
    } else if (c === '"') quoted = true
    else if (c === ",") row.push("")
    else if (c === "\n") rows.push([""])
    else if (c !== "\r") row[row.length - 1] += c
  }
  return rows.filter((r) => r.some(Boolean))
}
const cell = (v) => (v == null ? "" : v instanceof Date ? v.toISOString().slice(0, 10) : String(v))

const all = [...works.values()]
const rootOf = (w) => (w.repo ? roots.get(w.repo) : ROOT)
const hiddenDoc = (w, d) => w.who === "me" || d.who === "me"
// 문서끼리 이어진 링크를 사이트 주소로 바꾸려면 어떤 파일이 목록에 있는지 먼저 알아야 합니다
const listed = new Map()
for (const w of all) for (const s of list(w.sections)) for (const d of list(s.docs)) if (d.path) listed.set(path.join(rootOf(w), d.path), { url: `/work/${w.id}/${d.id}`, hidden: hiddenDoc(w, d) })

for (const w of all) {
  if (PRIVATE.has(w.repo)) continue
  const n = w.who === "me" ? 1 : list(w.sections).flatMap((s) => list(s.docs)).filter((d) => d.who === "me").length
  if (n) warn(`${w.id}: "나만" 항목이 공개 레포에 적혀 있습니다. 사이트에서는 숨겨도 GitHub 에서는 누구나 볼 수 있습니다`)
}

const bodies = { public: {}, private: {} }
const isLocal = (u) => u && !/^([a-z][a-z0-9+.-]*:|#|\/\/)/i.test(u)

async function convert(w, d) {
  const hidden = hiddenDoc(w, d)
  if (d.src) return { ...d, ext: "앱", view: "app" }
  const root = rootOf(w)
  const file = inside(root, d.path)
  if (!fs.existsSync(file)) { warn(`${w.id}/${d.id}: ${d.path} 파일이 없어 뺍니다`); return null }
  const ext = path.extname(file).slice(1).toLowerCase()
  const dir = path.dirname(file)
  /** 문서 안 상대 주소 → 실제 파일. "/" 로 시작하면 블로그는 public, 다른 레포는 레포 맨 위를 봅니다 */
  const target = (u) => {
    const p = decodeURI(u.split(/[?#]/)[0])
    return p.startsWith("/") ? path.join(root, w.repo ? "" : "public", p) : path.resolve(dir, p)
  }
  const linkTo = (u) => { const to = listed.get(target(u)); return to && (hidden || !to.hidden) ? to.url : "" }
  const key = `${w.id}/${d.id}`
  const put = (body) => { bodies[hidden ? "private" : "public"][key] = body }

  if (d.app) {
    if (hidden) { warn(`${key}: 실행되는 앱은 "나만"으로 둘 수 없어 뺍니다`); return null }
    const base = inside(root, d.app)
    for (const f of walk(base)) save(`${w.id}/${d.id}/${path.relative(base, f).split(path.sep).join("/")}`, fs.readFileSync(f))
    return { ...d, ext: "앱", view: "app", src: `/w/${w.id}/${d.id}/${path.relative(base, file).split(path.sep).join("/")}` }
  }
  if (ext === "html") {
    // 목록에 있는 문서로 가는 링크만 살리고, 나머지 레포 안 링크는 눌리지 않게 둡니다
    const html = read(file).replace(/(<a\b[^>]*?)\shref="([^"]+)"/gi, (m, a, u) => {
      if (!isLocal(u)) return m
      const to = linkTo(u)
      return to ? `${a} href="${to}" data-work` : `${a} data-off style="opacity:.45;pointer-events:none"`
    })
    if (hidden) { put({ kind: "html", html }); return { ...d, ext, view: "frame" } }
    return { ...d, ext, view: "frame", src: save(`${w.id}/${d.id}.html`, html) }
  }
  if (ext === "xlsx" || ext === "csv") {
    const tabs = ext === "csv" ? [["표", csv(read(file).replace(/^\uFEFF/, ""))]] : []
    if (ext === "xlsx") for (const s of await readXlsx(file)) tabs.push([s.sheet, s.data.map((r) => r.map(cell))])
    put({ kind: "sheet", tabs: tabs.map(([name, rows]) => ({ name, rows: rows.filter((r) => r.some(Boolean)) })) })
    return { ...d, ext, view: "sheet" }
  }
  if (ext !== "md") { warn(`${key}: .${ext} 파일은 아직 열 수 없어 뺍니다`); return null }
  const md = read(file).replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---\r?\n/, "").replace(/<!--[\s\S]*?-->/g, "")
  const links = {}, images = {}
  const see = (u) => {
    if (!isLocal(u)) return
    if (MIME[path.extname(u.split(/[?#]/)[0]).toLowerCase()]) { if (w.repo || !u.startsWith("/")) images[u] ??= image(target(u), hidden) }
    else links[u] ??= linkTo(u)
  }
  for (const m of md.matchAll(/\]\(\s*<?([^)\s>]+)/g)) see(m[1])
  for (const m of md.matchAll(/\s(?:src|href)=["']([^"']+)["']/gi)) see(m[1])
  for (const m of md.matchAll(/^\s*\[[^\]]+\]:\s*(\S+)/gm)) see(m[1])
  put({ kind: "md", md, links, images })
  return { ...d, ext, view: "md" }
}

/** 표지 · 대표 그림: "/" 로 시작하면 이 블로그의 그림, 아니면 그 레포의 그림 */
const picture = (w, p) => (!p ? undefined : p.startsWith("/") ? p : image(inside(rootOf(w), p), w.who === "me") || undefined)

const done = []
for (const w of all) {
  const sections = []
  for (const s of list(w.sections)) {
    const docs = []
    for (const d of list(s.docs)) { const x = await convert(w, d); if (x) docs.push(x) }
    if (docs.length) sections.push({ name: s.name, docs })
  }
  const root = rootOf(w)
  done.push({
    ...w,
    private: PRIVATE.has(w.repo),
    sections,
    cover: picture(w, w.cover),
    case: w.case && { ...w.case, image: picture(w, w.case.image) },
    // 내려받은 묶음의 파일 시각은 마지막 커밋 시각입니다
    updated: w.repo && !process.env.SITE_REPOS_DIR ? new Date(Math.max(...fs.readdirSync(root).map((f) => fs.statSync(path.join(root, f)).mtimeMs))).toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }) : undefined,
  })
}

// ── 3) 공개 자료와 나만 자료를 따로 씁니다 ──
const shown = new Set(done.filter((w) => w.who !== "me").map((w) => w.id))
const strip = ({ who, private: priv, ...w }, mine) => ({
  ...w,
  ...(priv ? { repo: undefined } : {}), // 비공개 레포는 이름도 보여 주지 않습니다
  ...(mine && who === "me" ? { lock: true } : {}),
  rules: list(w.rules).filter((r) => mine || shown.has(r)),
  usedBy: list(w.usedBy).filter((r) => mine || shown.has(r)),
  sections: w.sections
    .map((s) => ({
      name: s.name,
      docs: s.docs.filter((d) => mine || !hiddenDoc({ who }, d)).map(({ who: dw, app, path: p, ...d }) => ({ ...d, ...(priv && !mine ? {} : { path: p }), ...(mine && dw === "me" ? { lock: true } : {}) })),
    }))
    .filter((s) => s.docs.length),
})
const count = (o) => Object.keys(o).length
fs.writeFileSync(path.join(OUT, "public.json"), JSON.stringify({ works: done.filter((w) => w.who !== "me").map((w) => strip(w, false)), bodies: bodies.public }))
fs.writeFileSync(path.join(OUT, "private.json"), JSON.stringify({ works: done.map((w) => strip(w, true)), bodies: bodies.private }))
console.log(`works: 프로젝트 ${shown.size}개 · 읽는 문서 ${count(bodies.public)}개 (나만: 프로젝트 ${done.length - shown.size}개 · 문서 ${count(bodies.private)}개)`)
