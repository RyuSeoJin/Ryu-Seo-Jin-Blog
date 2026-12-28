import { useEffect, useState } from "react"
import { CONFIG } from "site.config"
import { isOwner } from "./session"

/** 지금 보는 사람이 블로그 주인인지 (로그인 정보가 바뀌면 다시 계산) */
export function useIsOwner(): boolean {
  const [owner, setOwner] = useState(false)
  useEffect(() => {
    const read = () => setOwner(isOwner(CONFIG.profile.github))
    read()
    window.addEventListener("sessionchange", read)
    window.addEventListener("storage", read)
    return () => {
      window.removeEventListener("sessionchange", read)
      window.removeEventListener("storage", read)
    }
  }, [])
  return owner
}
