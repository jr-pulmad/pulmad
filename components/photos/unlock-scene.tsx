"use client"

import { useEffect, useRef, type RefObject } from "react"
import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"

type UnlockSceneProps = {
  anchorRef: RefObject<HTMLElement | null>
  onFinish: () => void
}

const CAMERA_Z = 10
const FOV = 40
const LOCK_HEIGHT_PX = 150
const HEART_COUNT = 24
// Timeline, in seconds
const APPEAR_END = 0.55
const LIFT = [0.6, 0.8]
const SWING = [0.75, 1.05]
const BURST = 0.8
const FLY = [1.0, 1.8]
const FADE = [1.72, 2.0]

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const progress = (t: number, [a, b]: number[]) => clamp01((t - a) / (b - a))
const easeOut = (v: number) => 1 - (1 - v) ** 3
const easeIn = (v: number) => v ** 2
const easeOutBack = (v: number) => 1 + 2.70158 * (v - 1) ** 3 + 1.70158 * (v - 1) ** 2

function heartGeometry() {
  const s = new THREE.Shape()
  s.moveTo(5, 5)
  s.bezierCurveTo(5, 5, 4, 0, 0, 0)
  s.bezierCurveTo(-6, 0, -6, 7, -6, 7)
  s.bezierCurveTo(-6, 11, -3, 15.4, 5, 19)
  s.bezierCurveTo(12, 15.4, 16, 11, 16, 7)
  s.bezierCurveTo(16, 7, 16, 0, 10, 0)
  s.bezierCurveTo(7, 0, 5, 5, 5, 5)
  const g = new THREE.ExtrudeGeometry(s, { depth: 4, bevelEnabled: true, bevelSize: 1.5, bevelThickness: 1.5, bevelSegments: 3 })
  g.center()
  g.rotateZ(Math.PI) // the path above draws the heart upside down
  g.scale(0.022, 0.022, 0.022)
  return g
}

export function UnlockScene({ anchorRef, onFinish }: UnlockSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const onFinishRef = useRef(onFinish)
  onFinishRef.current = onFinish

  useEffect(() => {
    const canvas = canvasRef.current!
    const width = window.innerWidth
    const height = window.innerHeight
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
    } catch {
      onFinishRef.current() // no WebGL: just reveal the gallery
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height, false)
    renderer.toneMapping = THREE.ACESFilmicToneMapping

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    const light = new THREE.DirectionalLight(0xffffff, 2)
    light.position.set(3, 4, 6)
    scene.add(light)

    const camera = new THREE.PerspectiveCamera(FOV, width / height, 0.05, 100)
    camera.position.z = CAMERA_Z

    // Padlock: gold body, chrome shackle hinged on its left leg
    const gold = new THREE.MeshStandardMaterial({ color: 0xd8b36a, metalness: 1, roughness: 0.28 })
    const chrome = new THREE.MeshStandardMaterial({ color: 0xeeeeee, metalness: 1, roughness: 0.12 })
    const dark = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.6 })
    const geometries: THREE.BufferGeometry[] = []
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => {
      geometries.push(g)
      return new THREE.Mesh(g, m)
    }

    const lock = new THREE.Group()
    const model = new THREE.Group()
    model.position.y = -0.6 // centre the whole lock on its origin
    lock.add(model)
    model.add(mesh(new RoundedBoxGeometry(2, 1.6, 0.8, 4, 0.18), gold))
    const keyhole = mesh(new THREE.CircleGeometry(0.16, 32), dark)
    keyhole.position.set(0, 0.1, 0.401)
    const slot = mesh(new THREE.PlaneGeometry(0.1, 0.38), dark)
    slot.position.set(0, -0.12, 0.401)
    model.add(keyhole, slot)

    const R = 0.62
    const legLength = 0.7
    const pivotY = 0.55
    const pivot = new THREE.Group()
    pivot.position.set(-R, pivotY, 0)
    const shackle = new THREE.Group()
    shackle.position.x = R
    const arc = mesh(new THREE.TorusGeometry(R, 0.14, 20, 48, Math.PI), chrome)
    arc.position.y = legLength
    shackle.add(arc)
    for (const x of [-R, R]) {
      const leg = mesh(new THREE.CylinderGeometry(0.14, 0.14, legLength, 20), chrome)
      leg.position.set(x, legLength / 2, 0)
      shackle.add(leg)
    }
    pivot.add(shackle)
    model.add(pivot)
    scene.add(lock)

    // Start where the password card was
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
    const lockScale = ((LOCK_HEIGHT_PX / height) * visibleHeight) / 2.8
    lock.position.copy(start)

    // Hearts that burst out when the shackle opens
    const heartGeo = heartGeometry()
    geometries.push(heartGeo)
    const heartMats = [
      new THREE.MeshStandardMaterial({ color: 0x236130, metalness: 0.3, roughness: 0.35, transparent: true }),
      new THREE.MeshStandardMaterial({ color: 0xd8b36a, metalness: 0.8, roughness: 0.3, transparent: true }),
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

    let frame = 0
    const startTime = performance.now()
    const tick = () => {
      const t = (performance.now() - startTime) / 1000

      const appear = clamp01(t / APPEAR_END)
      lock.scale.setScalar(lockScale * easeOutBack(appear))
      pivot.position.y = pivotY + 0.45 * easeOut(progress(t, LIFT))
      pivot.rotation.y = -1.9 * easeOut(progress(t, SWING))

      const fly = easeIn(progress(t, FLY))
      lock.position.lerpVectors(start, end, fly)
      lock.rotation.y = (1 - easeOut(appear)) * -2.5 + fly * Math.PI * 1.2
      lock.rotation.x = fly * 0.5

      const burst = t - BURST
      for (const h of hearts) {
        h.mesh.visible = burst > 0
        if (burst <= 0) continue
        h.mesh.position.copy(start).addScaledVector(h.velocity, easeOut(clamp01(burst / 1.2)) * 1.2)
        h.mesh.rotation.set(h.spin.x * burst, h.spin.y * burst, h.spin.z * burst)
        h.mesh.scale.setScalar(h.size * easeOutBack(clamp01(burst / 0.3)))
      }
      for (const m of heartMats) m.opacity = 1 - clamp01((burst - 0.7) / 0.5)

      canvas.style.opacity = String(1 - progress(t, FADE))
      renderer.render(scene, camera)

      if (t >= FADE[1]) {
        onFinishRef.current()
        return
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      geometries.forEach((g) => g.dispose())
      ;[gold, chrome, dark, ...heartMats].forEach((m) => m.dispose())
      scene.environment?.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }, [anchorRef])

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100] h-screen w-screen" />
}
