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
  { size: [4, 11], position: [6.5, 1, -7.5], intensity: 3.5 }, // these two light the sides of the frame
  { size: [4, 11], position: [-6.5, 1, -7.5], intensity: 3.5 },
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

// Turned to show the metal edge until the cursor moves.
const REST = { pitch: 0.05, yaw: -0.34 }

interface InteractivePhoneProps {
  screen: RefObject<HTMLDivElement | null>
  visible: boolean
}

// The phone looks at the cursor: straight ahead when the cursor is over its centre, turning
// further the farther away it is. Mouse input updates refs rather than React state.
function InteractivePhone({ screen, visible }: InteractivePhoneProps) {
  const groupRef = useRef<THREE.Group>(null)
  const target = useRef(REST)
  const reduceMotion = useReducedMotion()
  const canvas = useThree(state => state.gl.domElement)
  const invalidate = useThree(state => state.invalidate)
  const size = useThree(state => state.size)

  // Also runs on resize, so the HTML screen follows the new canvas size.
  useEffect(() => {
    if (!visible) return
    invalidate()
    if (reduceMotion) return

    const move = (event: MouseEvent) => {
      const { left, top, width, height } = canvas.getBoundingClientRect()
      const x = (event.clientX - left - width / 2) / width
      const y = (event.clientY - top - height / 2) / height
      target.current = { pitch: 0.16 * Math.tanh(y * 1.4), yaw: 0.38 * Math.tanh(x * 1.2) }
      invalidate()
    }
    const leave = () => {
      target.current = REST
      invalidate()
    }
    window.addEventListener('mousemove', move)
    document.addEventListener('mouseleave', leave)
    return () => {
      window.removeEventListener('mousemove', move)
      document.removeEventListener('mouseleave', leave)
    }
  }, [canvas, invalidate, reduceMotion, visible, size])

  useFrame((state, delta) => {
    const group = groupRef.current
    if (!group || !visible) return
    if (reduceMotion) {
      group.rotation.set(0.03, -0.12, 0)
    } else {
      const { pitch, yaw } = target.current
      const step = Math.min(delta, 0.05)
      group.rotation.x = THREE.MathUtils.damp(group.rotation.x, pitch, 7, step)
      group.rotation.y = THREE.MathUtils.damp(group.rotation.y, yaw, 7, step)

      // Stop requesting frames once settled.
      if (Math.abs(group.rotation.x - pitch) > 0.0001 || Math.abs(group.rotation.y - yaw) > 0.0001) invalidate()
    }
    if (screen.current) placeScreen(screen.current, group, state.camera, state.size.width, state.size.height)
  })

  return (
    <group ref={groupRef} rotation={[REST.pitch, REST.yaw, 0]}>
      <Suspense fallback={null}><Device /></Suspense>
    </group>
  )
}

interface IPhone3DProps {
  children: ReactNode
  className?: string
}

export function IPhone3D({ children, className = '' }: IPhone3DProps) {
  const screenRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(() => !document.hidden)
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
        <InteractivePhone screen={screenRef} visible={visible} />
      </Canvas>
      <div
        ref={screenRef}
        className="phone-screen"
        style={{ width: SCREEN_WIDTH, height: SCREEN_HEIGHT, borderRadius: SCREEN_RADIUS }}
      >
        {children}
        <span className="phone-camera" aria-hidden="true" />
      </div>
    </div>
  )
}

export default IPhone3D
