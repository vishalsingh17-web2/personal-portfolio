import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { Suspense, useRef, useState, useEffect, type ReactNode, type RefObject } from 'react'
import { useReducedMotion } from 'framer-motion'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

// Built by blender/build_device.py, which uses the same screen size and scale.
const DEVICE_URL = '/models/hero/hero-device.glb'
const SCREEN_WIDTH = 390
const SCREEN_HEIGHT = 840
const SCREEN_RADIUS = 60
const SCREEN_UNIT = 0.294 / 40 // model units per CSS pixel
const SCREEN_Z = 0.173

useLoader.preload(GLTFLoader, DEVICE_URL)

function Device() {
  const { scene } = useLoader(GLTFLoader, DEVICE_URL)
  return <primitive object={scene} />
}

// A small studio of softboxes, rendered once into a reflection map. No HDR download or shadows.
const SOFTBOXES: { size: [number, number]; position: [number, number, number]; intensity: number }[] = [
  { size: [3, 12], position: [-9, 2, 3], intensity: 7 },
  { size: [3, 11], position: [9, 1, 1], intensity: 8 },
  { size: [4, 11], position: [6.5, 1, -7.5], intensity: 3.5 }, // lights the visible side of the frame
  { size: [11, 2.5], position: [0, 9, 3], intensity: 6 },
  { size: [8, 1], position: [0, -8, 4], intensity: 1.5 },
]

function StudioReflections() {
  const { gl, scene, invalidate } = useThree()
  useEffect(() => {
    const studio = new THREE.Scene()
    studio.background = new THREE.Color(0x07080a)
    const plane = new THREE.PlaneGeometry()
    const materials = SOFTBOXES.map(({ size, position, intensity }) => {
      const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
      material.color.setScalar(intensity)
      const mesh = new THREE.Mesh(plane, material)
      mesh.scale.set(...size, 1)
      mesh.position.set(...position)
      mesh.lookAt(0, 0, 0)
      studio.add(mesh)
      return material
    })
    const generator = new THREE.PMREMGenerator(gl)
    const target = generator.fromScene(studio, 0.02)
    scene.environment = target.texture
    invalidate()
    generator.dispose()
    plane.dispose()
    materials.forEach(material => material.dispose())
    return () => {
      scene.environment = null
      target.dispose()
    }
  }, [gl, scene, invalidate])
  return null
}

// Maps CSS pixels on the HTML screen to the front glass of the model. A single projected
// matrix, rather than nested CSS perspective, because Chrome left the nested version
// misplaced after a resize.
const screenToModel = new THREE.Matrix4().set(
  SCREEN_UNIT, 0, 0, -SCREEN_WIDTH / 2 * SCREEN_UNIT,
  0, -SCREEN_UNIT, 0, SCREEN_HEIGHT / 2 * SCREEN_UNIT,
  0, 0, 1, SCREEN_Z,
  0, 0, 0, 1,
)
const projected = new THREE.Matrix4()
const viewport = new THREE.Matrix4()

function placeScreen(element: HTMLElement, model: THREE.Object3D, camera: THREE.Camera, width: number, height: number) {
  model.updateWorldMatrix(true, false)
  viewport.set(width / 2, 0, 0, width / 2, 0, -height / 2, 0, height / 2, 0, 0, 1, 0, 0, 0, 0, 1)
  projected.copy(viewport)
    .multiply(camera.projectionMatrix)
    .multiply(camera.matrixWorldInverse)
    .multiply(model.matrixWorld)
    .multiply(screenToModel)
  const m = projected.elements.map(value => value / projected.elements[15])
  // The screen is flat, so depth is left alone.
  element.style.transform = `matrix3d(${[m[0], m[1], 0, m[3], m[4], m[5], 0, m[7], 0, 0, 1, 0, m[12], m[13], 0, 1].map(value => value.toFixed(8)).join()})`
  element.style.visibility = 'visible'
}

interface InteractivePhoneProps {
  screen: RefObject<HTMLDivElement | null>
  visible: boolean
  facing: boolean
}

// Mouse input updates refs rather than rebuilding geometry on every pointer move.
function InteractivePhone({ screen, visible, facing }: InteractivePhoneProps) {
  const groupRef = useRef<THREE.Group>(null)
  const mouse = useRef({ x: 0, y: 0 })
  const activeUntil = useRef(0)
  const reduceMotion = useReducedMotion()
  const invalidate = useThree(state => state.invalidate)
  const size = useThree(state => state.size)

  // Also runs on resize, so the HTML screen follows the new canvas size.
  useEffect(() => {
    if (!visible) return
    activeUntil.current = performance.now() + 1200
    invalidate()
    if (reduceMotion) return

    const wake = () => {
      activeUntil.current = performance.now() + 1200
      invalidate()
    }
    const move = (event: MouseEvent) => {
      mouse.current.x = (event.clientX / window.innerWidth) * 2 - 1
      mouse.current.y = -(event.clientY / window.innerHeight) * 2 + 1
      wake()
    }
    const leave = () => {
      mouse.current = { x: 0, y: 0 }
      wake()
    }
    window.addEventListener('mousemove', move)
    document.addEventListener('mouseleave', leave)
    return () => {
      window.removeEventListener('mousemove', move)
      document.removeEventListener('mouseleave', leave)
    }
  }, [invalidate, reduceMotion, visible, facing, size])

  useFrame((state, delta) => {
    const group = groupRef.current
    if (!group || !visible) return
    if (reduceMotion) {
      group.rotation.set(0.03, -0.12, 0)
      group.position.y = 0
    } else {
      const active = performance.now() < activeUntil.current
      // Rest turned to show the metal edge; face the visitor while they use the screen.
      const targetX = facing ? 0.01 - mouse.current.y * 0.02 : 0.05 - mouse.current.y * 0.06
      const targetY = facing ? -0.06 + mouse.current.x * 0.03 : -0.34 + mouse.current.x * 0.1
      const targetBob = active ? Math.sin(state.clock.elapsedTime * 0.75) * 0.025 : 0
      const ease = 1 - Math.exp(-6 * Math.min(delta, 0.05))
      group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, targetX, ease)
      group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, targetY, ease)
      group.position.y = THREE.MathUtils.lerp(group.position.y, targetBob, ease)

      // Settle after interaction, then stop requesting frames while idle.
      if (active || Math.abs(group.rotation.x - targetX) > 0.0001 ||
        Math.abs(group.rotation.y - targetY) > 0.0001 || Math.abs(group.position.y) > 0.0001) invalidate()
    }
    if (screen.current) placeScreen(screen.current, group, state.camera, state.size.width, state.size.height)
  })

  return (
    <group ref={groupRef} rotation={[0.05, -0.34, 0]}>
      <Suspense fallback={null}><Device /></Suspense>
    </group>
  )
}

interface IPhone3DProps {
  children: ReactNode
  reading?: boolean
  className?: string
}

export function IPhone3D({ children, reading = false, className = '' }: IPhone3DProps) {
  const screenRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(() => !document.hidden)
  const [engaged, setEngaged] = useState(false)
  const [glError, setGlError] = useState<unknown>(null)
  useEffect(() => {
    const update = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])

  // R3F starts the renderer asynchronously, so rethrow here where the error boundary can catch it.
  if (glError) throw glError

  return (
    <div className={`relative w-full h-full bg-transparent ${className}`}>
      <Canvas camera={{ position: [0, 0, 9.1], fov: 45 }}
        resize={{ offsetSize: true }} // ignore the entrance scale, or the canvas stays 10% small
        dpr={[1, 2]} frameloop={visible ? 'demand' : 'never'}
        gl={defaults => {
          try {
            return new THREE.WebGLRenderer({ ...defaults, antialias: true, alpha: true, powerPreference: 'low-power' })
          } catch (error) {
            setGlError(error ?? new Error('WebGL could not start'))
            throw error
          }
        }}
        aria-hidden="true"
        style={{ width: '100%', height: '100%' }}>
        <StudioReflections />
        <directionalLight position={[-5, 6, 7]} intensity={1.2} />
        <InteractivePhone screen={screenRef} visible={visible} facing={reading || engaged} />
      </Canvas>
      <div
        ref={screenRef}
        className="phone-screen"
        style={{ width: SCREEN_WIDTH, height: SCREEN_HEIGHT, borderRadius: SCREEN_RADIUS }}
        onPointerEnter={() => setEngaged(true)}
        onPointerLeave={() => setEngaged(false)}
        onFocus={() => setEngaged(true)}
        onBlur={() => setEngaged(false)}
      >
        {children}
        <span className="phone-camera" aria-hidden="true" />
      </div>
    </div>
  )
}

export default IPhone3D
