"use client"

import { useEffect, useRef, useState } from "react"

const LANTERN_SIZE = 76
// Fuel cell relative to the cursor, before tilt. Like a real sky lantern it sits at the centre of the
// bottom opening, on the crossbar. Measured from the rendered image: body centre is 13px left of the
// cursor (the image's translateX(-5px) plus its own off-centre body), crossbar is 30px below
const FUEL_OFFSET = { x: -13, y: 29 }
const MAX_EMBERS = 40
const REVEAL_RADIUS = 390

type Ember = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; seed: number }

// Smooth, irregular 0..1 flicker: incommensurate sines never line up into a visible loop
function flicker(t: number) {
  const n = 0.5 * Math.sin(t * 7.3) + 0.3 * Math.sin(t * 13.1 + 1.3) + 0.2 * Math.sin(t * 23.7 + 0.7)
  const gust = 0.5 + 0.5 * Math.sin(t * 1.3) * Math.sin(t * 0.7 + 2)
  return 0.5 + 0.35 * n * (0.6 + 0.4 * gust)
}

export function LanternCursor() {
  const [visible, setVisible] = useState(false)
  const lanternRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const glowRef = useRef<HTMLSpanElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const landing = document.querySelector(".thank-you-section")
    const lantern = lanternRef.current!
    const image = imageRef.current!
    const glow = glowRef.current!
    const canvas = canvasRef.current!
    const ctx = canvas.getContext("2d")
    if (!landing || !ctx || !window.matchMedia("(pointer: fine)").matches) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const root = document.documentElement.style
    let inLanding = true
    let active = false
    let pointer = { x: -100, y: -100 }
    let last = { x: -100, y: -100 }
    let targetTilt = 0
    let tilt = 0
    let velocityX = 0
    let lean = 0
    let embers: Ember[] = []
    let emberDebt = 0
    let frame = 0
    let previous = performance.now()

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio, 2)
      canvas.width = window.innerWidth * dpr
      canvas.height = window.innerHeight * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    const drawFlame = (x: number, y: number, f: number) => {
      const height = 15 + 12 * f
      const width = 5 + 2 * f
      const tipX = x + lean + Math.sin(performance.now() / 90) * 1.2 * f

      // Warm light the flame casts inside the paper
      const halo = ctx.createRadialGradient(x, y - height * 0.6, 0, x, y - height * 0.6, LANTERN_SIZE * 0.75)
      halo.addColorStop(0, `rgba(255, 170, 60, ${0.32 + 0.25 * f})`)
      halo.addColorStop(1, "rgba(255, 120, 30, 0)")
      ctx.fillStyle = halo
      ctx.fillRect(x - LANTERN_SIZE, y - LANTERN_SIZE * 1.5, LANTERN_SIZE * 2, LANTERN_SIZE * 2)

      const teardrop = (w: number, h: number, tip: number) => {
        ctx.beginPath()
        ctx.moveTo(x - w, y)
        ctx.bezierCurveTo(x - w * 1.1, y - h * 0.45, tip - w * 0.15, y - h * 0.8, tip, y - h)
        ctx.bezierCurveTo(tip + w * 0.15, y - h * 0.8, x + w * 1.1, y - h * 0.45, x + w, y)
        ctx.quadraticCurveTo(x, y + w * 0.9, x - w, y)
        ctx.fill()
      }
      // Outer flame: orange body fading to red edges
      ctx.filter = "blur(1.5px)"
      const body = ctx.createLinearGradient(x, y, tipX, y - height)
      body.addColorStop(0, "rgba(255, 150, 40, 0.95)")
      body.addColorStop(0.55, "rgba(255, 90, 20, 0.75)")
      body.addColorStop(1, "rgba(200, 40, 10, 0)")
      ctx.fillStyle = body
      teardrop(width, height, tipX)
      // Inner core: white-hot at the base
      ctx.filter = "blur(0.8px)"
      const core = ctx.createLinearGradient(x, y, tipX, y - height * 0.6)
      core.addColorStop(0, "rgba(255, 255, 235, 1)")
      core.addColorStop(0.6, "rgba(255, 225, 140, 0.85)")
      core.addColorStop(1, "rgba(255, 200, 90, 0)")
      ctx.fillStyle = core
      teardrop(width * 0.5, height * 0.6, x + (tipX - x) * 0.6)
      ctx.filter = "none"
      // Glowing fuel cell
      const cell = ctx.createRadialGradient(x, y + 1, 0, x, y + 1, 5)
      cell.addColorStop(0, "rgba(255, 240, 200, 0.95)")
      cell.addColorStop(1, "rgba(255, 140, 40, 0)")
      ctx.fillStyle = cell
      ctx.fillRect(x - 6, y - 5, 12, 12)
    }

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - previous) / 1000)
      previous = now
      const t = now / 1000
      const f = flicker(t)

      // Tilt follows movement and settles back; the flame leans away from the motion
      targetTilt *= Math.exp(-dt * 6)
      tilt += (targetTilt - tilt) * (1 - Math.exp(-dt * 10))
      velocityX *= Math.exp(-dt * 8)
      lean += (Math.max(-9, Math.min(9, -velocityX * 0.012)) - lean) * (1 - Math.exp(-dt * 12))
      lantern.style.transform = `translate(-50%, -50%) rotate(${tilt}deg)`

      // Light on the paper and on the scene breathes with the flame
      image.style.filter = `saturate(1.1) contrast(1.08) brightness(${0.88 + 0.28 * f}) drop-shadow(0 0 ${8 + 8 * f}px rgba(255, 180, 70, 0.9))`
      glow.style.opacity = String(0.7 + 0.35 * f)
      glow.style.transform = `scale(${0.95 + 0.08 * f})`
      root.setProperty("--lantern-r", `${REVEAL_RADIUS * (0.95 + 0.08 * f)}px`)

      const rad = (tilt * Math.PI) / 180
      const fx = pointer.x + FUEL_OFFSET.x * Math.cos(rad) - FUEL_OFFSET.y * Math.sin(rad)
      const fy = pointer.y + FUEL_OFFSET.x * Math.sin(rad) + FUEL_OFFSET.y * Math.cos(rad)

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
      ctx.globalCompositeOperation = "lighter"
      drawFlame(fx, fy, f)

      // A few embers drift up from the fuel cell and are left behind as the lantern moves
      emberDebt += dt * (3 + Math.min(10, Math.abs(velocityX) * 0.01))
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
    }

    const start = () => {
      if (active) return
      active = true
      previous = performance.now()
      frame = requestAnimationFrame(tick)
      setVisible(true)
    }
    const stop = () => {
      if (!active) return
      active = false
      cancelAnimationFrame(frame)
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
      embers = []
      setVisible(false)
    }

    const move = (event: PointerEvent) => {
      if (!inLanding) return
      const dx = event.clientX - last.x
      const dy = event.clientY - last.y
      last = { x: event.clientX, y: event.clientY }
      pointer = last
      targetTilt = Math.max(-30, Math.min(30, dx * 1.15 - dy * 0.32))
      velocityX = velocityX * 0.6 + dx * 60 * 0.4
      lantern.style.left = `${pointer.x}px`
      lantern.style.top = `${pointer.y}px`
      root.setProperty("--lantern-x", `${pointer.x}px`)
      root.setProperty("--lantern-y", `${pointer.y}px`)
      start()
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        inLanding = entry.isIntersecting
        if (!inLanding) stop()
      },
      { threshold: 0.15 },
    )
    observer.observe(landing)
    window.addEventListener("pointermove", move)
    window.addEventListener("resize", resize)
    document.documentElement.addEventListener("pointerleave", stop)
    return () => {
      stop()
      observer.disconnect()
      window.removeEventListener("pointermove", move)
      window.removeEventListener("resize", resize)
      document.documentElement.removeEventListener("pointerleave", stop)
    }
  }, [])

  return (
    <>
      <div aria-hidden="true" className={`lantern-reveal ${visible ? "is-visible" : ""}`} />
      <canvas ref={canvasRef} aria-hidden="true" className="lantern-cursor-flame" />
      <div ref={lanternRef} aria-hidden="true" className={`lantern-cursor ${visible ? "is-visible" : ""}`}>
        <span ref={glowRef} className="lantern-cursor__glow" />
        <img ref={imageRef} className="lantern-cursor__image" src="/images/sky-lantern-cursor-sm.png" alt="" />
      </div>
    </>
  )
}
