"use client"

import { useEffect } from "react"

const STUCK_AFTER_MS = 2000

/**
 * A tab left open across a new deploy can stop navigating: links are clicked but nothing happens.
 * If an internal link click hasn't changed the page within a couple of seconds, load it fully instead.
 */
export function NavigationFallback() {
  useEffect(() => {
    let timer = 0
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented === false || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return
      const url = new URL(link.href, location.href)
      if (url.origin !== location.origin || url.pathname === location.pathname) return
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        if (location.pathname !== url.pathname) location.assign(url.href)
      }, STUCK_AFTER_MS)
    }
    // Bubble phase on window: Next's Link has already called preventDefault for client navigations by then
    window.addEventListener("click", onClick)
    return () => {
      window.removeEventListener("click", onClick)
      window.clearTimeout(timer)
    }
  }, [])
  return null
}
