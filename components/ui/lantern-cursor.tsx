"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useI18n } from "@/lib/i18n/context"

const LANTERN_SIZE = 76
// Fuel cell relative to the cursor, before tilt. Like a real sky lantern it sits at the centre of the
// bottom opening, on the crossbar. Measured from the rendered image: body centre is 13px left of the
// cursor (the image's translateX(-5px) plus its own off-centre body), crossbar is 30px below
const FUEL_OFFSET = { x: -13, y: 29 }
// Same points in the 192px sprite, for lanterns drawn on the canvas
const SPRITE = { size: 192, bodyX: 95.5, bodyY: 95.5, fuelY: 172 }
const DUSK = { fine: 0.5, coarse: 0.36, fadeIn: 1.6 }
const LIGHT_RADIUS = 380
const TRAIL_LIFE = 2.2
const MAX_EMBERS = 40
const MAX_RELEASED = 14
const AMBIENT_COUNT = 4
const HINT_DELAY = 2.5
const CTA_BURST = 7
const CTA_NAVIGATE_MS = 900

type Ember = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; seed: number }
type SkyLantern = { x: number; y: number; vx: number; vy: number; scale: number; age: number; seed: number; tilt: number; ambient: boolean }
type TrailPoint = { x: number; y: number; born: number }

// Smooth, irregular 0..1 flicker: incommensurate sines never line up into a visible loop
function flicker(t: number) {
  const n = 0.5 * Math.sin(t * 7.3) + 0.3 * Math.sin(t * 13.1 + 1.3) + 0.2 * Math.sin(t * 23.7 + 0.7)
  const gust = 0.5 + 0.5 * Math.sin(t * 1.3) * Math.sin(t * 0.7 + 2)
  return 0.5 + 0.35 * n * (0.6 + 0.4 * gust)
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

export function LanternCursor() {
  const { t: copy } = useI18n()
  const router = useRouter()
  const [hint, setHint] = useState<"click" | "tap" | null>(null)
  const hintRef = useRef<HTMLParagraphElement>(null)
  const lanternRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const glowRef = useRef<HTMLSpanElement>(null)
  const flameRef = useRef<HTMLCanvasElement>(null)
  const duskRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const landing = document.querySelector<HTMLElement>(".thank-you-section")
    const cta = landing?.querySelector<HTMLElement>("[data-lantern-cta]")
    const hintEl = hintRef.current
    const lantern = lanternRef.current!
    const image = imageRef.current!
    const glow = glowRef.current!
    const flameCanvas = flameRef.current!
    const duskCanvas = duskRef.current!
    const ctx = flameCanvas.getContext("2d")
    const dusk = duskCanvas.getContext("2d")
    if (!landing || !ctx || !dusk) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const fine = window.matchMedia("(pointer: fine)").matches
    setHint(fine ? "click" : "tap")
    router.prefetch("/photos")

    let width = 0
    let height = 0
    let inLanding = true
    let running = false
    let pointerIn = false
    let pointer = { x: -100, y: -100 }
    let last = { x: -100, y: -100 }
    let targetTilt = 0
    let tilt = 0
    let velocityX = 0
    let lean = 0
    let relitAt = -10
    let embers: Ember[] = []
    let emberDebt = 0
    let trail: TrailPoint[] = []
    let sky: SkyLantern[] = []
    let frame = 0
    let previous = performance.now()
    let startedAt = -1
    let released = false
    let magnet = { x: 0, y: 0 }

    const resize = () => {
      // Canvases cover the landing only, so the dusk never spills onto the next section
      width = landing.clientWidth
      height = landing.clientHeight
      const dpr = Math.min(window.devicePixelRatio, 2)
      flameCanvas.width = width * dpr
      flameCanvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      // The dusk layer is all soft gradients: half resolution looks the same and is 4x cheaper
      duskCanvas.width = width / 2
      duskCanvas.height = height / 2
      dusk.setTransform(0.5, 0, 0, 0.5, 0, 0)
    }
    resize()

    const spawnAmbient = (initial: boolean): SkyLantern => ({
      x: width * (0.08 + Math.random() * 0.84),
      y: initial ? height * (0.08 + Math.random() * 0.32) : height * (0.4 + Math.random() * 0.08),
      vx: (Math.random() - 0.5) * 4,
      vy: -(6 + Math.random() * 7),
      scale: 0.16 + Math.random() * 0.14,
      age: initial ? Math.random() * 3 : 0,
      seed: Math.random() * 10,
      tilt: 0,
      ambient: true,
    })
    sky = Array.from({ length: AMBIENT_COUNT }, () => spawnAmbient(true))

    const drawFlame = (x: number, y: number, f: number, s: number, leanPx: number, now: number) => {
      const height = (15 + 12 * f) * s
      const width = (5 + 2 * f) * s
      const tipX = x + leanPx + Math.sin(now / 90) * 1.2 * f * s

      const halo = ctx.createRadialGradient(x, y - height * 0.6, 0, x, y - height * 0.6, LANTERN_SIZE * 0.75 * s)
      halo.addColorStop(0, `rgba(255, 170, 60, ${0.32 + 0.25 * f})`)
      halo.addColorStop(1, "rgba(255, 120, 30, 0)")
      ctx.fillStyle = halo
      ctx.fillRect(x - LANTERN_SIZE * s, y - LANTERN_SIZE * 1.5 * s, LANTERN_SIZE * 2 * s, LANTERN_SIZE * 2 * s)

      const teardrop = (w: number, h: number, tip: number) => {
        ctx.beginPath()
        ctx.moveTo(x - w, y)
        ctx.bezierCurveTo(x - w * 1.1, y - h * 0.45, tip - w * 0.15, y - h * 0.8, tip, y - h)
        ctx.bezierCurveTo(tip + w * 0.15, y - h * 0.8, x + w * 1.1, y - h * 0.45, x + w, y)
        ctx.quadraticCurveTo(x, y + w * 0.9, x - w, y)
        ctx.fill()
      }
      ctx.filter = `blur(${1.5 * s}px)`
      const body = ctx.createLinearGradient(x, y, tipX, y - height)
      body.addColorStop(0, "rgba(255, 150, 40, 0.95)")
      body.addColorStop(0.55, "rgba(255, 90, 20, 0.75)")
      body.addColorStop(1, "rgba(200, 40, 10, 0)")
      ctx.fillStyle = body
      teardrop(width, height, tipX)
      ctx.filter = `blur(${0.8 * s}px)`
      const core = ctx.createLinearGradient(x, y, tipX, y - height * 0.6)
      core.addColorStop(0, "rgba(255, 255, 235, 1)")
      core.addColorStop(0.6, "rgba(255, 225, 140, 0.85)")
      core.addColorStop(1, "rgba(255, 200, 90, 0)")
      ctx.fillStyle = core
      teardrop(width * 0.5, height * 0.6, x + (tipX - x) * 0.6)
      ctx.filter = "none"
      const cell = ctx.createRadialGradient(x, y + 1, 0, x, y + 1, 5 * s)
      cell.addColorStop(0, "rgba(255, 240, 200, 0.95)")
      cell.addColorStop(1, "rgba(255, 140, 40, 0)")
      ctx.fillStyle = cell
      ctx.fillRect(x - 6 * s, y - 5 * s, 12 * s, 12 * s)
    }

    // A lantern drawn on the canvas, centred on its body; the canvas is screen-blended like the cursor image
    const drawSkyLantern = (l: SkyLantern, f: number, alpha: number, now: number) => {
      const k = (LANTERN_SIZE / SPRITE.size) * l.scale
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.translate(l.x, l.y)
      ctx.rotate((l.tilt * Math.PI) / 180)
      ctx.filter = `brightness(${0.88 + 0.28 * f})`
      ctx.drawImage(image, -SPRITE.bodyX * k, -SPRITE.bodyY * k, SPRITE.size * k, SPRITE.size * k)
      ctx.filter = "none"
      drawFlame(0, (SPRITE.fuelY - SPRITE.bodyY) * k, f, l.scale, 0, now)
      ctx.restore()
    }

    // Soft hole in the dusk layer: light from a lantern
    const light = (x: number, y: number, r: number, strength: number) => {
      if (r <= 0 || strength <= 0) return
      const g = dusk.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, `rgba(0, 0, 0, ${strength})`)
      g.addColorStop(0.35, `rgba(0, 0, 0, ${strength * 0.85})`)
      g.addColorStop(1, "rgba(0, 0, 0, 0)")
      dusk.fillStyle = g
      dusk.fillRect(x - r, y - r, r * 2, r * 2)
    }

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - previous) / 1000)
      previous = now
      const t = now / 1000
      if (startedAt < 0) startedAt = t
      const f = flicker(t)
      // Everything is drawn in landing coordinates; the pointer is in viewport coordinates
      const rect = landing.getBoundingClientRect()
      const px = pointer.x - rect.left
      const py = pointer.y - rect.top

      // Cursor lantern: tilts with movement and settles; the flame leans away from the motion
      targetTilt *= Math.exp(-dt * 6)
      tilt += (targetTilt - tilt) * (1 - Math.exp(-dt * 10))
      velocityX *= Math.exp(-dt * 8)
      lean += (Math.max(-9, Math.min(9, -velocityX * 0.012)) - lean) * (1 - Math.exp(-dt * 12))
      const relight = clamp01((t - relitAt) / 0.9)
      const showCursor = fine && pointerIn && inLanding
      lantern.style.transform = `translate(-50%, -50%) rotate(${tilt}deg)`
      lantern.style.opacity = showCursor ? String(relight) : "0"
      image.style.filter = `saturate(1.1) contrast(1.08) brightness(${0.88 + 0.28 * f}) drop-shadow(0 0 ${8 + 8 * f}px rgba(255, 180, 70, 0.9))`
      glow.style.opacity = String((0.7 + 0.35 * f) * relight)
      glow.style.transform = `scale(${0.95 + 0.08 * f})`

      const rad = (tilt * Math.PI) / 180
      const fx = px + FUEL_OFFSET.x * Math.cos(rad) - FUEL_OFFSET.y * Math.sin(rad)
      const fy = py + FUEL_OFFSET.x * Math.sin(rad) + FUEL_OFFSET.y * Math.cos(rad)

      // Light lingers where the lantern has been, like a long exposure
      const lastTrail = trail[trail.length - 1]
      if (showCursor && (!lastTrail || Math.hypot(px - lastTrail.x, py - lastTrail.y) > 36)) {
        trail.push({ x: px, y: py, born: t })
      }
      trail = trail.filter((p) => t - p.born < TRAIL_LIFE)

      // Released lanterns rise, sway and shrink into the distance; ambient ones drift and respawn
      for (const l of sky) {
        l.age += dt
        if (!l.ambient) l.vy = Math.max(-75, l.vy - 7 * dt)
        l.x += (l.vx + Math.sin(t * 0.8 + l.seed) * (l.ambient ? 3 : 10)) * dt
        l.y += l.vy * dt
        l.tilt = Math.sin(t * 0.9 + l.seed) * (l.ambient ? 4 : 7)
        if (!l.ambient) l.scale = Math.max(0.2, l.scale - dt * 0.07)
      }
      sky = sky.filter((l) => l.y > -120 && (l.ambient || l.age < 14))
      while (sky.filter((l) => l.ambient).length < AMBIENT_COUNT) sky.push(spawnAmbient(false))
      const skyAlpha = (l: SkyLantern) => clamp01(l.age / 1.5) * (l.ambient ? 0.75 : clamp01((14 - l.age) / 3)) * clamp01((l.y + 120) / 200)

      // Dusk: blue hour fades in, lanterns punch soft warm holes in it
      const duskAlpha = (fine ? DUSK.fine : DUSK.coarse) * clamp01((t - startedAt) / DUSK.fadeIn)
      dusk.globalCompositeOperation = "source-over"
      dusk.clearRect(0, 0, width, height)
      dusk.fillStyle = `rgba(8, 13, 30, ${duskAlpha})`
      dusk.fillRect(0, 0, width, height)
      dusk.globalCompositeOperation = "destination-out"
      if (showCursor) light(px - 13, py, LIGHT_RADIUS * (0.95 + 0.08 * f) * (0.5 + 0.5 * relight), 1)
      for (const p of trail) {
        const k = (t - p.born) / TRAIL_LIFE
        light(p.x - 13, p.y, LIGHT_RADIUS * 0.6 * (1 - k * 0.5), 0.55 * (1 - k) ** 1.5)
      }
      for (const l of sky) light(l.x, l.y, (l.ambient ? 110 : 220) * l.scale * (0.95 + 0.1 * f), skyAlpha(l) * 0.9)

      // Flames, sky lanterns and warm light are added on the screen-blended canvas
      ctx.clearRect(0, 0, width, height)
      ctx.globalCompositeOperation = "lighter"
      for (const l of sky) drawSkyLantern(l, flicker(t + l.seed), skyAlpha(l), now)
      if (showCursor) {
        const pool = ctx.createRadialGradient(px - 13, py, 0, px - 13, py, 320)
        pool.addColorStop(0, `rgba(255, 170, 80, ${(0.1 + 0.05 * f) * relight})`)
        pool.addColorStop(1, "rgba(255, 140, 60, 0)")
        ctx.fillStyle = pool
        ctx.fillRect(px - 333, py - 320, 640, 640)
        ctx.globalAlpha = relight
        drawFlame(fx, fy, f, 1, lean, now)
        ctx.globalAlpha = 1

        emberDebt += dt * (3 + Math.min(10, Math.abs(velocityX) * 0.01)) * relight
        while (emberDebt > 1 && embers.length < MAX_EMBERS) {
          emberDebt -= 1
          embers.push({
            x: fx + (Math.random() - 0.5) * 4,
            y: fy - 4,
            vx: (Math.random() - 0.5) * 14,
            vy: -18 - Math.random() * 26,
            age: 0,
            life: 0.8 + Math.random() * 1.1,
            size: 0.7 + Math.random() * 1.1,
            seed: Math.random() * 10,
          })
        }
      }
      embers = embers.filter((e) => (e.age += dt) < e.life)
      for (const e of embers) {
        e.x += (e.vx + Math.sin(t * 3 + e.seed) * 8) * dt
        e.y += e.vy * dt
        const k = e.age / e.life
        const alpha = (1 - k) * (k < 0.1 ? k * 10 : 1)
        const g = Math.round(220 - 140 * k)
        const spark = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.size * 3)
        spark.addColorStop(0, `rgba(255, ${g}, 80, ${alpha})`)
        spark.addColorStop(1, "rgba(255, 80, 20, 0)")
        ctx.fillStyle = spark
        ctx.fillRect(e.x - e.size * 3, e.y - e.size * 3, e.size * 6, e.size * 6)
      }
      ctx.globalCompositeOperation = "source-over"

      let ctaDistance = Infinity
      // The button catches the lantern's light and leans toward it in 3D
      if (cta) {
        const r = cta.getBoundingClientRect()
        const dx = pointer.x - 13 - (r.left + r.width / 2 - magnet.x)
        const dy = pointer.y - (r.top + r.height / 2 - magnet.y)
        const d = Math.hypot(dx, dy)
        ctaDistance = d
        const near = showCursor ? clamp01(1 - d / 260) : 0
        const pull = 1 - Math.exp(-dt * 10)
        magnet.x += (dx * 0.14 * near - magnet.x) * pull
        magnet.y += (dy * 0.14 * near - magnet.y) * pull
        cta.style.setProperty("--cta-glow", (showCursor ? clamp01(1 - d / 380) * (0.8 + 0.2 * f) * relight : 0).toFixed(3))
        cta.style.setProperty("--cta-lx", `${pointer.x - 13 - r.left}px`)
        cta.style.setProperty("--cta-ly", `${pointer.y - r.top}px`)
        cta.style.transform = `perspective(700px) translate(${magnet.x}px, ${magnet.y}px) rotateX(${(-dy / r.height) * 6 * near}deg) rotateY(${(dx / r.width) * 14 * near}deg)`
      }

      // The hint rides under the lantern on desktop, and sits under the button on phones
      if (hintEl) {
        const show = !released && t - startedAt > HINT_DELAY && (fine ? showCursor && ctaDistance > 170 : inLanding)
        hintEl.style.opacity = show ? "1" : "0"
        if (fine) {
          hintEl.style.left = `${px - 13}px`
          hintEl.style.top = `${py + 62}px`
        } else if (cta) {
          const rect = landing.getBoundingClientRect()
          const r = cta.getBoundingClientRect()
          hintEl.style.left = `${r.left + r.width / 2 - rect.left}px`
          hintEl.style.top = `${r.bottom - rect.top + 28}px`
        }
      }
    }

    const start = () => {
      if (running) return
      running = true
      previous = performance.now()
      frame = requestAnimationFrame(tick)
    }
    const stop = () => {
      if (!running) return
      running = false
      cancelAnimationFrame(frame)
      ctx.clearRect(0, 0, width, height)
      dusk.clearRect(0, 0, width, height)
      lantern.style.opacity = "0"
      embers = []
      trail = []
    }

    const move = (event: PointerEvent) => {
      if (!fine || event.pointerType !== "mouse") return
      const dx = event.clientX - last.x
      const dy = event.clientY - last.y
      last = { x: event.clientX, y: event.clientY }
      pointer = last
      pointerIn = true
      targetTilt = Math.max(-30, Math.min(30, dx * 1.15 - dy * 0.32))
      velocityX = velocityX * 0.6 + dx * 60 * 0.4
      lantern.style.left = `${pointer.x}px`
      lantern.style.top = `${pointer.y}px`
    }
    const leave = () => {
      pointerIn = false
    }
    // Clicking the photo (not a link or button) lets the lantern go; a new one lights up in its place
    const release = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      if (!inLanding || !landing.contains(target) || target.closest("a, button, input, textarea, select, label")) return
      if (sky.filter((l) => !l.ambient).length >= MAX_RELEASED) return
      const fromCursor = fine && pointerIn
      const rect = landing.getBoundingClientRect()
      sky.push({
        x: (fromCursor ? pointer.x - 13 : event.clientX) - rect.left,
        y: event.clientY - rect.top,
        vx: (Math.random() - 0.5) * 12,
        vy: -22,
        scale: fromCursor ? 1 : 0.8,
        age: 1.5, // already fully lit
        seed: Math.random() * 10,
        tilt: fromCursor ? tilt : 0,
        ambient: false,
      })
      if (fromCursor) relitAt = performance.now() / 1000
      released = true
    }
    // Pressing the button sends a cluster of lanterns up from it, then opens the photos.
    // Capture phase, so it runs before the link's own navigation; modified clicks still open a new tab
    const launch = (event: MouseEvent) => {
      const link = (event.target as HTMLElement).closest<HTMLAnchorElement>("[data-lantern-cta] a")
      if (!link || !cta || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      event.stopPropagation()
      if (released && sky.some((l) => !l.ambient && l.age < 1.6)) return // already launching
      const rect = landing.getBoundingClientRect()
      const r = cta.getBoundingClientRect()
      for (let i = 0; i < CTA_BURST; i++) {
        sky.push({
          x: r.left - rect.left + r.width * ((i + 0.5) / CTA_BURST) + (Math.random() - 0.5) * 16,
          y: r.top - rect.top + r.height / 2 + (Math.random() - 0.5) * 10,
          vx: (i / (CTA_BURST - 1) - 0.5) * 40,
          vy: -40 - Math.random() * 40,
          scale: 0.5 + Math.random() * 0.4,
          age: 1.2,
          seed: Math.random() * 10,
          tilt: 0,
          ambient: false,
        })
      }
      cta.classList.add("is-launching")
      released = true
      window.setTimeout(() => router.push(link.getAttribute("href") ?? "/photos"), CTA_NAVIGATE_MS)
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        inLanding = entry.isIntersecting
        if (inLanding) start()
        else stop()
      },
      { threshold: 0.15 },
    )
    observer.observe(landing)
    start()
    window.addEventListener("pointermove", move)
    window.addEventListener("click", release)
    window.addEventListener("click", launch, true)
    window.addEventListener("resize", resize)
    document.documentElement.addEventListener("pointerleave", leave)
    return () => {
      stop()
      observer.disconnect()
      window.removeEventListener("pointermove", move)
      window.removeEventListener("click", release)
      window.removeEventListener("click", launch, true)
      if (cta) cta.style.transform = ""
      window.removeEventListener("resize", resize)
      document.documentElement.removeEventListener("pointerleave", leave)
    }
  }, [router])

  return (
    <>
      <canvas ref={duskRef} aria-hidden="true" className="lantern-dusk" />
      <canvas ref={flameRef} aria-hidden="true" className="lantern-cursor-flame" />
      <div ref={lanternRef} aria-hidden="true" className="lantern-cursor">
        <span ref={glowRef} className="lantern-cursor__glow" />
        <img ref={imageRef} className="lantern-cursor__image" src="/images/sky-lantern-cursor-sm.png" alt="" />
      </div>
      <p ref={hintRef} aria-hidden="true" className="lantern-hint">
        {hint === "click" ? copy.landing.lanternHintClick : hint === "tap" ? copy.landing.lanternHintTap : null}
      </p>
    </>
  )
}
