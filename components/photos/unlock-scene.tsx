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
const LOCK_HEIGHT_PX = 170
const HEART_COUNT = 24
// Timeline, in seconds
const APPEAR = [0, 0.35]
const KEY_IN = [0.12, 0.4]
const KEY_TURN = [0.4, 0.58]
const CLICK = 0.58
const SNAP = [CLICK, 0.7]
const SWING = [0.7, 0.95]
const BURST = 0.62
const FLY = [0.9, 1.6]
const FADE = [1.52, 1.78]

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const progress = (t: number, [a, b]: number[]) => clamp01((t - a) / (b - a))
const easeOut = (v: number) => 1 - (1 - v) ** 3
const easeIn = (v: number) => v ** 2
const easeInOut = (v: number) => (v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2)
const easeOutBack = (v: number) => 1 + 2.70158 * (v - 1) ** 3 + 1.70158 * (v - 1) ** 2

function heartShape() {
  const s = new THREE.Shape()
  s.moveTo(5, 5)
  s.bezierCurveTo(5, 5, 4, 0, 0, 0)
  s.bezierCurveTo(-6, 0, -6, 7, -6, 7)
  s.bezierCurveTo(-6, 11, -3, 15.4, 5, 19)
  s.bezierCurveTo(12, 15.4, 16, 11, 16, 7)
  s.bezierCurveTo(16, 7, 16, 0, 10, 0)
  s.bezierCurveTo(7, 0, 5, 5, 5, 5)
  return s
}

function heartGeometry(scale: number, depth: number, bevel: number) {
  const g = new THREE.ExtrudeGeometry(heartShape(), {
    depth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 32,
  })
  g.center()
  g.rotateZ(Math.PI) // the path draws the heart upside down
  g.scale(scale, scale, scale)
  g.computeBoundingBox()
  return g
}

// Oval escutcheon with a keyhole cut through it
function keyholePlateGeometry() {
  const plate = new THREE.Shape()
  plate.absellipse(0, 0, 0.26, 0.36, 0, Math.PI * 2, false, 0)
  const hole = new THREE.Path()
  hole.absarc(0, 0.08, 0.075, -Math.PI * 0.3, Math.PI * 1.3, false)
  hole.lineTo(-0.05, -0.16)
  hole.lineTo(0.05, -0.16)
  hole.closePath()
  plate.holes.push(hole)
  return new THREE.ExtrudeGeometry(plate, {
    depth: 0.03,
    bevelEnabled: true,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    bevelSegments: 3,
    curveSegments: 40,
  })
}

export function UnlockScene({ anchorRef, play, onCovered }: UnlockSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const playRef = useRef(play)
  playRef.current = play
  const onCoveredRef = useRef(onCovered)
  onCoveredRef.current = onCovered

  useEffect(() => {
    const canvas = canvasRef.current!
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

    // Heart-shaped love lock: iron faces, polished silver rim
    const lock = new THREE.Group()
    const model = new THREE.Group()
    lock.add(model)
    const bodyGeo = heartGeometry(0.095, 6, 1.3)
    const box = bodyGeo.boundingBox!
    const front = box.max.z
    model.add(mesh(bodyGeo, [iron, silver]))

    const plate = mesh(keyholePlateGeometry(), silver)
    plate.position.set(0, -0.05, front - 0.01)
    model.add(plate)
    for (const y of [0.3, -0.4]) {
      const rivet = mesh(new THREE.SphereGeometry(0.035, 16, 12), silver)
      rivet.position.set(0, y - 0.05, front + 0.03)
      model.add(rivet)
    }

    // Shackle hinged on its left leg, legs sunk into the heart's lobes
    const R = (box.max.x - box.min.x) * 0.25
    const legLength = 0.75
    const pivotY = box.max.y - 0.3
    const pivot = new THREE.Group()
    pivot.position.set(-R, pivotY, 0)
    const shackle = new THREE.Group()
    shackle.position.x = R
    const arc = mesh(new THREE.TorusGeometry(R, 0.12, 20, 48, Math.PI), silver)
    arc.position.y = legLength
    shackle.add(arc)
    for (const x of [-R, R]) {
      const leg = mesh(new THREE.CylinderGeometry(0.12, 0.12, legLength, 20), silver)
      leg.position.set(x, legLength / 2, 0)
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
    const keyhole = new THREE.Vector3(0, 0.03, front - 0.03)
    model.add(key)

    // Centre the lock (heart + shackle) on its origin
    const lockHeight = pivotY + legLength + R + 0.12 - box.min.y
    model.position.y = -(box.min.y + lockHeight / 2)
    scene.add(lock)

    // Start where the password card is
    const rect = anchorRef.current?.getBoundingClientRect()
    const ndc = new THREE.Vector3(
      rect ? ((rect.left + rect.width / 2) / width) * 2 - 1 : 0,
      rect ? -((rect.top + rect.height / 2) / height) * 2 + 1 : 0,
      0.5,
    ).unproject(camera)
    const dir = ndc.sub(camera.position).normalize()
    const start = camera.position.clone().add(dir.multiplyScalar(-CAMERA_Z / dir.z))
    const end = new THREE.Vector3(0, 0, CAMERA_Z - 0.7) // just in front of the lens
    const visibleHeight = 2 * CAMERA_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    const lockScale = ((LOCK_HEIGHT_PX / height) * visibleHeight) / lockHeight
    lock.position.copy(start)
    flash.position.copy(start).add(new THREE.Vector3(0, 0, 1.5))

    // Click shockwave
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 })
    const ring = mesh(new THREE.RingGeometry(0.9, 1, 64), ringMat)
    ring.position.copy(start)
    scene.add(ring)

    // Hearts that burst out on the click
    const heartGeo = heartGeometry(0.022, 4, 1.5)
    geometries.push(heartGeo)
    const heartMats = [
      new THREE.MeshStandardMaterial({ color: 0x236130, metalness: 0.3, roughness: 0.35, transparent: true }),
      new THREE.MeshStandardMaterial({ color: 0xf3efe6, metalness: 0.2, roughness: 0.3, transparent: true }),
    ]
    const hearts = Array.from({ length: HEART_COUNT }, (_, i) => {
      const h = new THREE.Mesh(heartGeo, heartMats[i % 2])
      const angle = (i / HEART_COUNT) * Math.PI * 2 + Math.random() * 0.4
      const speed = (1.6 + Math.random() * 1.8) * lockScale * 2.5
      h.visible = false
      scene.add(h)
      return {
        mesh: h,
        velocity: new THREE.Vector3(Math.cos(angle) * speed, Math.sin(angle) * speed, 1 + Math.random() * 4),
        spin: new THREE.Vector3(Math.random() * 4 - 2, Math.random() * 4 - 2, Math.random() * 2 - 1),
        size: lockScale * (0.6 + Math.random() * 0.8),
      }
    })

    // Compile shaders up front, so the first animated frame doesn't stutter
    renderer.compile(scene, camera)
    lock.scale.setScalar(0.0001)

    let frame = 0
    let startTime: number | null = null
    let covered = false
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      if (!playRef.current) return
      startTime ??= now
      const t = (now - startTime) / 1000

      // Spin in to a three-quarter view
      const appear = progress(t, APPEAR)
      lock.scale.setScalar(Math.max(0.0001, lockScale * easeOutBack(appear)))
      const fly = easeIn(progress(t, FLY))
      lock.rotation.y = -2.2 * (1 - easeOut(appear)) - 0.35 + 0.25 * progress(t, [0.4, 0.9]) + fly * Math.PI * 1.2
      lock.rotation.x = 0.12 + fly * 0.5

      // Key slides in and turns
      key.position.copy(keyhole).add(new THREE.Vector3(0, 0, 1.2 * (1 - easeOut(progress(t, KEY_IN)))))
      key.rotation.z = (-Math.PI / 2) * easeInOut(progress(t, KEY_TURN))

      // Click: shackle snaps up, lock recoils, flash, shockwave, small camera shake
      const sinceClick = t - CLICK
      const kick = sinceClick > 0 ? Math.exp(-sinceClick * 18) : 0
      pivot.position.y = pivotY + 0.4 * easeOutBack(progress(t, SNAP))
      pivot.rotation.y = -1.9 * easeInOut(progress(t, SWING))
      const recoil = sinceClick > 0 ? -0.5 * Math.sin(sinceClick * 40) * kick * lockScale : 0
      lock.position.lerpVectors(start, end, fly)
      lock.position.y += recoil
      camera.position.set(Math.sin(t * 90) * 0.02 * kick, Math.cos(t * 75) * 0.02 * kick, CAMERA_Z)
      flash.intensity = 60 * kick
      const wave = progress(t, [CLICK, CLICK + 0.45])
      ring.scale.setScalar(lockScale * (1 + 2.5 * easeOut(wave)))
      ringMat.opacity = sinceClick > 0 ? 0.7 * (1 - wave) : 0

      const burst = t - BURST
      for (const h of hearts) {
        h.mesh.visible = burst > 0
        if (burst <= 0) continue
        h.mesh.position.copy(start).addScaledVector(h.velocity, easeOut(clamp01(burst / 1.2)) * 1.2)
        h.mesh.rotation.set(h.spin.x * burst, h.spin.y * burst, h.spin.z * burst)
        h.mesh.scale.setScalar(h.size * easeOutBack(clamp01(burst / 0.3)))
      }
      for (const m of heartMats) m.opacity = 1 - clamp01((burst - 0.6) / 0.4)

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
      ;[iron, silver, ringMat, ...heartMats].forEach((m) => m.dispose())
      scene.environment?.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }, [anchorRef])

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100] h-screen w-screen" />
}
