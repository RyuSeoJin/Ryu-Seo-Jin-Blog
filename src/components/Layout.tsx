import Link from "next/link"
import { useRouter } from "next/router"
import { ReactNode, useEffect, useRef, useState } from "react"
import { CONFIG } from "site.config"
import { useIsOwner } from "src/lib/owner"
import { adminNewPost, getViewer, hasSession, login, logout, syncSession, type Viewer } from "src/lib/session"
import { useTheme } from "src/lib/theme"
import { AREAS } from "src/lib/works"
import { MineProvider, useMine } from "./site/Mine"
import { GithubIcon, MoonIcon, PenIcon, RssIcon, SunIcon } from "./Icons"

function ThemeToggle() {
  const [theme, setTheme] = useTheme()
  const next = theme === "dark" ? "light" : "dark"
  return (
    <button className="icon-btn" onClick={() => setTheme(next)} aria-label={next === "dark" ? "어두운 화면으로" : "밝은 화면으로"} title={next === "dark" ? "어두운 화면" : "밝은 화면"}>
      {theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}

/** 관리자일 때만 헤더에 보이는 글쓰기 버튼 */
function WriteButton() {
  const owner = useIsOwner()
  if (!owner) return null
  return (
    <a className="write-btn" href={adminNewPost} title="새 글 쓰기">
      <PenIcon /> <span>글쓰기</span>
    </a>
  )
}

/** 사이트 공통 GitHub 로그인. 로그인하면 모든 글 댓글과 방명록에 바로 쓸 수 있어요. */
function Account() {
  const [s, setS] = useState<{ ready: boolean; session: boolean; viewer: Viewer | null }>({ ready: false, session: false, viewer: null })
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const mine = useMine()

  useEffect(() => {
    const read = () => setS({ ready: true, session: hasSession(), viewer: getViewer() })
    read()
    // 서버의 로그인 쿠키와 맞춥니다 (다른 기기에서 로그아웃했거나 방금 로그인하고 돌아온 경우)
    syncSession()
    // 로그인이 실패해 돌아왔으면 이유를 알려 주고 주소에서 지웁니다
    const url = new URL(window.location.href)
    const why = url.searchParams.get("login_error")
    if (why) {
      url.searchParams.delete("login_error")
      history.replaceState(history.state, "", url.pathname + url.search + url.hash)
      setTimeout(() => alert(`GitHub 로그인에 실패했어요.
${why}`), 100)
    }
    window.addEventListener("sessionchange", read)
    window.addEventListener("storage", read)
    return () => {
      window.removeEventListener("sessionchange", read)
      window.removeEventListener("storage", read)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    document.addEventListener("mousedown", onDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  if (!s.ready) return <span className="account-ph" aria-hidden />
  if (!s.session)
    return (
      <button className="login-btn" onClick={() => login()} title="GitHub로 로그인하면 댓글과 방명록을 바로 쓸 수 있어요">
        <GithubIcon /> <span>로그인</span>
      </button>
    )
  const v = s.viewer
  return (
    <div className="account" ref={box}>
      <button className="avatar-btn" aria-haspopup="menu" aria-expanded={open} aria-label="내 계정" onClick={() => setOpen(!open)}>
        {v ? <img src={v.avatarUrl} alt="" width={28} height={28} /> : <GithubIcon />}
      </button>
      {open && (
        <div className="account-menu" role="menu">
          <div className="who">
            <b>{v ? `@${v.login}` : "GitHub로 로그인됨"}</b>
            <span>글 댓글과 방명록을 바로 쓸 수 있어요</span>
          </div>
          {v && v.login.toLowerCase() === CONFIG.profile.github.toLowerCase() && (
            <>
              <a href={adminNewPost} role="menuitem">✏️ 새 글 쓰기</a>
              <a href="/admin" role="menuitem">글 관리 (관리자 화면)</a>
              {mine.hidden > 0 && (
                <button role="menuitemcheckbox" aria-checked={mine.on} onClick={mine.toggle}>
                  {mine.on ? "방문자로 보기" : `숨긴 항목 함께 보기 (${mine.hidden}개)`}
                </button>
              )}
            </>
          )}
          <Link href="/guestbook" role="menuitem" onClick={() => setOpen(false)}>방명록 쓰기</Link>
          {v && <a href={v.url} target="_blank" rel="noopener noreferrer" role="menuitem">GitHub 프로필</a>}
          <button role="menuitem" onClick={() => { setOpen(false); logout() }}>로그아웃</button>
        </div>
      )}
    </div>
  )
}

/** 화면마다 어느 메뉴에 속하는지. 작업물 화면은 페이지가 알려 준 정보(work)로 정합니다 */
function useArea(): string {
  const { pathname } = useRouter()
  if (pathname === "/[slug]") return "/insights"
  if (pathname.startsWith("/pipelines")) return "/pipelines"
  return pathname
}

export default function Layout({ children, area }: { children: ReactNode; area?: string }) {
  const { pathname } = useRouter()
  const byPath = useArea()
  const here = area || byPath
  return (
    <MineProvider>
      <header className="site-header">
        <div className="wrap">
          <Link href="/" className="wordmark" aria-label="첫 화면">{CONFIG.profile.name}<small>{CONFIG.profile.nameEn}</small></Link>
          <nav className="nav" aria-label="주 메뉴">
            {AREAS.map((a) => (
              <Link key={a.href} href={a.href} aria-current={here === a.href ? "page" : undefined}>
                {a.href === "/projects" ? <>진행 중<span>인 프로젝트</span></> : a.name}
              </Link>
            ))}
          </nav>
          <div className="tools"><ThemeToggle /><WriteButton /><Account /></div>
        </div>
      </header>
      {/* 화면이 바뀌면 새 화면이 부드럽게 나타납니다 */}
      <main key={pathname} className="page-in">{children}</main>
      <footer className="site-footer">
        <div className="wrap">
          <div><b>{CONFIG.profile.name}</b>{CONFIG.profile.nameEn}</div>
          <nav aria-label="아래 메뉴">
            {AREAS.map((a) => <Link key={a.href} href={a.href}>{a.name}</Link>)}
            <Link href="/guestbook">방명록</Link>
            <a href={`https://github.com/${CONFIG.profile.github}`} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
          </nav>
          <p>
            <span>© {CONFIG.since}–{new Date().getFullYear()} {CONFIG.profile.nameEn}</span>
            <a href="/feed"><RssIcon /> RSS</a>
            <a href="/admin">관리자</a>
          </p>
        </div>
      </footer>
    </MineProvider>
  )
}
