import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { useIsOwner } from "src/lib/owner"
import { docsOf, type Work } from "src/lib/works"

/**
 * 주인에게만 숨긴 항목을 함께 보여 줍니다. 화면은 방문자와 같고, 숨긴 항목에 "나만" 표시가 붙습니다.
 * 숨긴 자료는 페이지에 들어 있지 않고, 서버가 주인인지 확인한 뒤에만 보내 줍니다 (/api/works/private).
 */
type Mine = { on: boolean; hidden: number; works: Work[] | null; toggle: () => void }
const Context = createContext<Mine>({ on: false, hidden: 0, works: null, toggle: () => {} })
const KEY = "site-mine"

export function MineProvider({ children }: { children: ReactNode }) {
  const owner = useIsOwner()
  const [works, setWorks] = useState<Work[] | null>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (!owner) return setWorks(null)
    try { setOn(localStorage.getItem(KEY) === "1") } catch {}
    let alive = true
    fetch("/api/works/private")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (alive && d?.works) setWorks(d.works) })
      .catch(() => {})
    return () => { alive = false }
  }, [owner])
  const value = useMemo(() => {
    const hidden = (works || []).reduce((n, w) => n + (w.lock ? 1 : docsOf(w).filter((d) => d.lock).length), 0)
    const toggle = () => setOn((v) => { try { localStorage.setItem(KEY, v ? "0" : "1") } catch {} return !v })
    return { on: owner && on && hidden > 0, hidden: owner ? hidden : 0, works, toggle }
  }, [owner, on, works])
  return <Context.Provider value={value}>{children}</Context.Provider>
}

export const useMine = () => useContext(Context)

/** 방문자에게 보이는 목록을 받아, 주인이 "숨긴 항목"을 켰으면 숨긴 것까지 담긴 목록으로 바꿉니다 */
export function useWorks(shown: Work[]): Work[] {
  const { on, works } = useMine()
  return useMemo(() => {
    if (!on || !works) return shown
    const sizes = new Map(shown.flatMap((w) => docsOf(w).map((d) => [`${w.id}/${d.id}`, d.size])))
    return works.map((w) => ({ ...w, sections: w.sections.map((s) => ({ ...s, docs: s.docs.map((d) => ({ ...d, size: d.size || sizes.get(`${w.id}/${d.id}`) })) })) }))
  }, [on, works, shown])
}
