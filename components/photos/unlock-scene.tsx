"use client"

import { useEffect, useRef, type RefObject } from "react"
import * as THREE from "three"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"

type UnlockSceneProps = {
  anchorRef: RefObject<HTMLElement | null>
  // The scene is built while the password is being checked; it starts playing once play turns true
  play: boolean
  // Called when the lock fills the screen, so the blur behind it can go
  onCovered: () => void
}

const CAMERA_Z = 10
const FOV = 40
// Timeline, in seconds
const RISE = [0, 1.0]
const VIGNETTE_IN = [0, 0.7]
const PUSH_IN = [0.6, 2.3]
const KEY_IN = [0.9, 1.6]
const KEY_TURN = [1.75, 2.3]
const CLICK = 2.3
const SNAP = [CLICK, 2.44]
const SWING = [2.45, 3.0]
const FLY = [3.0, 3.8]
const FADE = [3.65, 4.0]

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const progress = (t: number, [a, b]: number[]) => clamp01((t - a) / (b - a))
const easeOut = (v: number) => 1 - (1 - v) ** 3
const easeIn = (v: number) => v ** 2
const easeInOut = (v: number) => (v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2)
const easeOutBack = (v: number) => 1 + 2.70158 * (v - 1) ** 3 + 1.70158 * (v - 1) ** 2

// Gothic shield: flat chamfered top, straight sides, pointed bottom
function shieldShape(s: number) {
  const shape = new THREE.Shape()
  shape.moveTo(-1 * s, 0.95 * s)
  shape.lineTo(-0.85 * s, 1.1 * s)
  shape.lineTo(0.85 * s, 1.1 * s)
  shape.lineTo(1 * s, 0.95 * s)
  shape.lineTo(1 * s, -0.1 * s)
  shape.bezierCurveTo(1 * s, -0.7 * s, 0.45 * s, -1 * s, 0, -1.3 * s)
  shape.bezierCurveTo(-0.45 * s, -1 * s, -1 * s, -0.7 * s, -1 * s, -0.1 * s)
  shape.closePath()
  return shape
}

// Pointed-arch escutcheon with a keyhole cut through it
function keyholePlateShape() {
  const plate = new THREE.Shape()
  plate.moveTo(-0.22, -0.38)
  plate.lineTo(-0.22, 0.08)
  plate.quadraticCurveTo(-0.22, 0.32, 0, 0.48)
  plate.quadraticCurveTo(0.22, 0.32, 0.22, 0.08)
  plate.lineTo(0.22, -0.38)
  plate.closePath()
  const hole = new THREE.Path()
  hole.absarc(0, 0.06, 0.075, -Math.PI * 0.3, Math.PI * 1.3, false)
  hole.lineTo(-0.05, -0.2)
  hole.lineTo(0.05, -0.2)
  hole.closePath()
  plate.holes.push(hole)
  return plate
}

const extrude = (shape: THREE.Shape, depth: number, bevel: number) =>
  new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 40,
  })

export function UnlockScene({ anchorRef, play, onCovered }: UnlockSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const vignetteRef = useRef<HTMLDivElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)
  const playRef = useRef(play)
  playRef.current = play
  const onCoveredRef = useRef(onCovered)
  onCoveredRef.current = onCovered

  useEffect(() => {
    const canvas = canvasRef.current!
    const vignette = vignetteRef.current!
    const glow = glowRef.current!
    const width = window.innerWidth
    const height = window.innerHeight
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
    } catch {
      return // no WebGL: the gate's fallback timer reveals the gallery
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height, false)
    renderer.toneMapping = THREE.ACESFilmicToneMapping

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2)
    keyLight.position.set(3, 4, 6)
    const flash = new THREE.PointLight(0xffffff, 0, 0, 2)
    scene.add(keyLight, flash)

    const camera = new THREE.PerspectiveCamera(FOV, width / height, 0.05, 100)
    camera.position.z = CAMERA_Z
    camera.updateMatrixWorld() // unproject below needs the camera's real position

    const iron = new THREE.MeshStandardMaterial({ color: 0x232325, metalness: 0.85, roughness: 0.42 })
    const silver = new THREE.MeshStandardMaterial({ color: 0xdcdad5, metalness: 1, roughness: 0.2 })
    const geometries: THREE.BufferGeometry[] = []
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => {
      geometries.push(g)
      return new THREE.Mesh(g, m)
    }

    // Gothic padlock: iron shield with silver rim, inset frame, arched keyhole plate, rivets, silver cap
    const lock = new THREE.Group()
    const model = new THREE.Group()
    lock.add(model)
    const bodyDepth = 0.5
    const bodyBevel = 0.1
    const body = mesh(extrude(shieldShape(1), bodyDepth, bodyBevel), [iron, silver])
    body.position.z = -bodyDepth / 2
    model.add(body)
    const front = bodyDepth / 2 + bodyBevel

    const inset = mesh(extrude(shieldShape(0.78), 0.02, 0.03), [iron, silver])
    inset.position.set(0, -0.06, front - 0.02)
    model.add(inset)
    const insetFront = front + 0.05

    const plateY = -0.2
    const plate = mesh(extrude(keyholePlateShape(), 0.03, 0.025), silver)
    plate.position.set(0, plateY, insetFront - 0.02)
    model.add(plate)
    for (const [x, y] of [
      [-0.62, 0.7],
      [0.62, 0.7],
      [-0.55, -0.35],
      [0.55, -0.35],
      [0, -0.88],
    ]) {
      const rivet = mesh(new THREE.SphereGeometry(0.045, 16, 12), silver)
      rivet.position.set(x, y, insetFront)
      model.add(rivet)
    }
    const cap = mesh(new THREE.BoxGeometry(1.9, 0.2, bodyDepth + 0.3), silver)
    cap.position.y = 1.12
    model.add(cap)

    // Shackle hinged on its left leg, sunk into the cap
    const R = 0.58
    const tube = 0.14
    const legLength = 0.75
    const pivotY = 1.0
    const pivot = new THREE.Group()
    pivot.position.set(-R, pivotY, 0)
    const shackle = new THREE.Group()
    shackle.position.x = R
    const arc = mesh(new THREE.TorusGeometry(R, tube, 24, 56, Math.PI), silver)
    arc.position.y = legLength
    shackle.add(arc)
    // The hinge (left) leg runs deep into the body, so after the snap it still sits in its hole
    const hingeDepth = 0.6
    for (const x of [-R, R]) {
      const depth = x < 0 ? hingeDepth : 0
      const leg = mesh(new THREE.CylinderGeometry(tube, tube, legLength + depth, 24), silver)
      leg.position.set(x, (legLength - depth) / 2, 0)
      shackle.add(leg)
    }
    pivot.add(shackle)
    model.add(pivot)

    // Ornate key: ring bow with four beads, shaft along z, bit at the tip
    const key = new THREE.Group()
    const bow = mesh(new THREE.TorusGeometry(0.15, 0.035, 12, 40), silver)
    bow.rotation.y = Math.PI / 2
    bow.position.z = 0.62
    key.add(bow)
    for (let i = 0; i < 4; i++) {
      const bead = mesh(new THREE.SphereGeometry(0.045, 12, 10), silver)
      const a = (i / 4) * Math.PI * 2
      bead.position.set(0, Math.sin(a) * 0.15, 0.62 + Math.cos(a) * 0.15)
      key.add(bead)
    }
    const shaft = mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.5, 12), silver)
    shaft.rotation.x = Math.PI / 2
    shaft.position.z = 0.22
    const bit = mesh(new THREE.BoxGeometry(0.03, 0.12, 0.1), silver)
    bit.position.set(0, -0.08, 0.05)
    key.add(shaft, bit)
    key.scale.setScalar(1.5)
    const keyhole = new THREE.Vector3(0, plateY + 0.04, insetFront - 0.1)
    model.add(key)

    // Centre the lock (body bottom to shackle top) on its origin
    const bottom = -1.3 - bodyBevel
    const top = pivotY + legLength + R + tube
    const lockHeight = top - bottom
    model.position.y = -(bottom + top) / 2
    scene.add(lock)

    // Start where the password card is. On phones the card may be scrolled half off screen
    // (and the keyboard closes on unlock), so start from the centre of the screen
    const rect = window.matchMedia("(pointer: coarse)").matches ? null : anchorRef.current?.getBoundingClientRect()
    const cx = rect ? rect.left + rect.width / 2 : width / 2
    const cy = rect ? rect.top + rect.height / 2 : height / 2
    const ndc = new THREE.Vector3((cx / width) * 2 - 1, -(cy / height) * 2 + 1, 0.5).unproject(camera)
    const dir = ndc.sub(camera.position).normalize()
    const start = camera.position.clone().add(dir.multiplyScalar(-CAMERA_Z / dir.z))
    const end = new THREE.Vector3(0, 0, CAMERA_Z - 0.7) // just in front of the lens
    const lockPx = Math.min(230, height * 0.3)
    const visibleHeight = 2 * CAMERA_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    const lockScale = ((lockPx / height) * visibleHeight) / lockHeight
    lock.scale.setScalar(lockScale)
    lock.position.copy(start)
    flash.position.copy(start).add(new THREE.Vector3(0, 0, 1.5))

    // Compile shaders up front, so the first animated frame doesn't stutter
    renderer.compile(scene, camera)
    lock.visible = false

    const maxRadius = Math.hypot(width, height)
    let frame = 0
    let startTime: number | null = null
    let covered = false
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      if (!playRef.current) return
      startTime ??= now
      const t = (now - startTime) / 1000
      lock.visible = true

      // Rise out of the dark, turning to a three-quarter view
      const rise = easeOut(progress(t, RISE))
      const fly = easeIn(progress(t, FLY))
      const swing = easeInOut(progress(t, SWING))
      const tremble = t > KEY_TURN[0] - 0.15 && t < CLICK ? Math.sin(t * 70) * 0.004 : 0
      lock.rotation.y = -1.6 * (1 - rise) - 0.4 + 0.3 * swing + fly * Math.PI * 1.2 + tremble
      lock.rotation.x = 0.1 + fly * 0.5
      const from = start.clone().add(new THREE.Vector3(0, -0.6 * lockScale * 3, -4))
      lock.position.lerpVectors(from, start, rise)
      lock.position.lerp(end, fly)
      lock.position.y += Math.sin(t * 1.8) * 0.02 * lockScale * 3 * (1 - fly)

      // Key glides in and turns
      key.position.copy(keyhole).add(new THREE.Vector3(0, 0, 1.6 * (1 - easeInOut(progress(t, KEY_IN)))))
      key.rotation.z = (-Math.PI / 2) * easeInOut(progress(t, KEY_TURN))

      // Click: shackle snaps up, lock recoils, flash and shake, then the shackle swings open
      const sinceClick = t - CLICK
      const kick = sinceClick > 0 ? Math.exp(-sinceClick * 9) : 0
      pivot.position.y = pivotY + 0.45 * easeOutBack(progress(t, SNAP))
      pivot.rotation.y = -1.9 * swing
      lock.position.y += sinceClick > 0 ? -0.15 * Math.sin(sinceClick * 30) * kick * lockScale : 0
      const push = 0.7 * easeInOut(progress(t, PUSH_IN))
      camera.position.set(Math.sin(t * 90) * 0.03 * kick, Math.cos(t * 75) * 0.03 * kick, CAMERA_Z - push)
      flash.intensity = 80 * kick

      // Vignette closes in around the lock, pulses on the click, opens as the lock flies at the viewer
      const vx = cx + (width / 2 - cx) * fly
      const vy = cy + (height / 2 - cy) * fly
      const closing = easeInOut(progress(t, [0, CLICK]))
      const inner = lockPx * (1.6 - 0.7 * closing + 0.5 * kick) + maxRadius * fly
      vignette.style.background = `radial-gradient(circle at ${vx}px ${vy}px, rgba(0,0,0,0) ${inner}px, rgba(0,0,0,0.88) ${inner + lockPx * 1.6}px)`
      vignette.style.opacity = String(easeOut(progress(t, VIGNETTE_IN)) * (1 - 0.4 * kick) * (1 - progress(t, FADE)))
      glow.style.background = `radial-gradient(circle at ${vx}px ${vy}px, rgba(255,255,255,0.85), rgba(255,255,255,0) ${lockPx * 1.4}px)`
      glow.style.opacity = String(kick)

      if (!covered && t >= FLY[1]) {
        covered = true
        onCoveredRef.current()
      }
      canvas.style.opacity = String(1 - progress(t, FADE))
      renderer.render(scene, camera)
      if (t >= FADE[1]) cancelAnimationFrame(frame)
    }
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      geometries.forEach((g) => g.dispose())
      iron.dispose()
      silver.dispose()
      scene.environment?.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }, [anchorRef])

  return (
    <>
      <div ref={vignetteRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[98] opacity-0" />
      <div ref={glowRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[99] opacity-0" />
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100] h-screen w-screen" />
    </>
  )
}
