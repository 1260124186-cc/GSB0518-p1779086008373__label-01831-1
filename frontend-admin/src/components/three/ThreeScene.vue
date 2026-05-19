<template>
  <div ref="containerRef" class="three-root">
    <!-- 顶部工具栏 -->
    <div class="toolbar">
      <div class="toolbar-row">
        <!-- 视角预设 -->
        <div class="toolbar-group">
          <button
            v-for="preset in viewPresets"
            :key="preset.key"
            class="toolbar-btn"
            :class="{ active: activePreset === preset.key }"
            :title="preset.label"
            @click="applyPreset(preset.key)"
          >{{ preset.icon }}</button>
        </div>

        <div class="toolbar-divider" />

        <!-- 功能按钮 -->
        <div class="toolbar-group">
          <button class="toolbar-btn" :class="{ active: autoRotateOn }" title="自动旋转" @click="toggleAutoRotate">
            <span class="i-carbon-rotate-360" style="width:16px;height:16px;display:block;" />
          </button>
          <button class="toolbar-btn" :class="{ active: wireframeOn }" title="线框模式" @click="toggleWireframe">
            <span class="i-carbon-cube" style="width:16px;height:16px;display:block;" />
          </button>
          <button class="toolbar-btn" title="重置视角" @click="resetCamera">
            <span class="i-carbon-home" style="width:16px;height:16px;display:block;" />
          </button>
        </div>
      </div>

      <!-- 透明度滑块独立一行 -->
      <div class="toolbar-row">
        <div class="toolbar-group slider-group">
          <span class="slider-label">透明度</span>
          <input type="range" min="20" max="100" v-model.number="opacityPercent" class="slider" @input="updateOpacity" />
          <span class="slider-value">{{ opacityPercent }}%</span>
        </div>
      </div>
    </div>

    <!-- 3D 画布区域 -->
    <div ref="canvasWrapRef" class="canvas-wrap" />

    <!-- 底部提示 -->
    <div class="hint-bar">
      鼠标左键旋转 · 右键平移 · 滚轮缩放
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, toRaw } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { LoadingPlan, PlacedCargo } from '@/types'

const props = defineProps<{
  plan: LoadingPlan
  autoRotate?: boolean
}>()

// === 响应式状态 ===
const containerRef = ref<HTMLDivElement>()
const canvasWrapRef = ref<HTMLDivElement>()
const activePreset = ref('3d')
const autoRotateOn = ref(props.autoRotate ?? true)
const wireframeOn = ref(false)
const opacityPercent = ref(85)

// === 视角预设 ===
const viewPresets = [
  { key: '3d', label: '默认 3D 视角', icon: '3D' },
  { key: 'front', label: '前视图', icon: 'F' },
  { key: 'side', label: '侧视图', icon: 'S' },
  { key: 'top', label: '俯视图', icon: 'T' },
  { key: 'back', label: '后视图', icon: 'B' },
]

// === Three.js 内部变量 ===
let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let renderer: THREE.WebGLRenderer
let controls: OrbitControls
let animationId = 0
let cargoMeshes: { mesh: THREE.Mesh; placement: PlacedCargo }[] = []
let truckGroup: THREE.Group | null = null
let isBuilding = false
let needsRender = true // 按需渲染标记

const SCALE = 0.01

/** 标记需要重新渲染一帧 */
function requestRender() {
  needsRender = true
}

// === 获取车辆尺寸 ===
function getVehicleDims() {
  const v = props.plan.vehicle
  return { vl: v.length * SCALE, vw: v.width * SCALE, vh: v.height * SCALE }
}

// === 视角预设实现 ===
function applyPreset(key: string) {
  if (!camera || !controls) return
  activePreset.value = key
  const { vl, vw, vh } = getVehicleDims()
  const cx = vl / 2, cy = vh / 2, cz = vw / 2
  const dist = Math.max(vl, vw, vh) * 2

  controls.autoRotate = false
  autoRotateOn.value = false

  switch (key) {
    case '3d':
      camera.position.set(vl * 0.8, Math.max(vl, vw, vh) * 1.2, vw * 2)
      controls.target.set(cx, vh / 3, cz)
      autoRotateOn.value = true
      controls.autoRotate = true
      break
    case 'front':
      camera.position.set(cx, cy, cz + dist)
      controls.target.set(cx, cy, cz)
      break
    case 'back':
      camera.position.set(cx, cy, cz - dist)
      controls.target.set(cx, cy, cz)
      break
    case 'side':
      camera.position.set(cx + dist, cy, cz)
      controls.target.set(cx, cy, cz)
      break
    case 'top':
      camera.position.set(cx, cy + dist, cz + 0.01)
      controls.target.set(cx, cy, cz)
      break
  }
  controls.update()
  requestRender()
}

// === 工具栏功能 ===
function toggleAutoRotate() {
  autoRotateOn.value = !autoRotateOn.value
  if (controls) controls.autoRotate = autoRotateOn.value
  requestRender()
}

function toggleWireframe() {
  wireframeOn.value = !wireframeOn.value
  cargoMeshes.forEach(({ mesh }) => {
    const mat = mesh.material as THREE.MeshStandardMaterial
    mat.wireframe = wireframeOn.value
  })
  requestRender()
}

function updateOpacity() {
  const op = opacityPercent.value / 100
  cargoMeshes.forEach(({ mesh }) => {
    const mat = mesh.material as THREE.MeshStandardMaterial
    mat.opacity = op
  })
  requestRender()
}

function resetCamera() {
  applyPreset('3d')
}

// === 场景初始化 ===
function initScene() {
  if (!canvasWrapRef.value) {
    console.warn('[ThreeScene] initScene: canvasWrapRef is null')
    return
  }
  const el = canvasWrapRef.value
  const width = el.clientWidth
  const height = el.clientHeight
  console.log('[ThreeScene] initScene: container size =', width, 'x', height)

  if (width === 0 || height === 0) {
    console.warn('[ThreeScene] initScene: container has zero size, retrying in 200ms...')
    setTimeout(() => initScene(), 200)
    return
  }

  try {
    scene = new THREE.Scene()
    scene.background = new THREE.Color(0x1a1e2e)
  // 不使用雾效，避免远处箱子消失

  camera = new THREE.PerspectiveCamera(50, width / height, 0.01, 5000)
  camera.position.set(12, 10, 16)

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
  renderer.setSize(width, height)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.2
  // 保持自动清除，但通过"先加后删"策略避免空白帧
  renderer.autoClear = true
  // 开启对数深度缓冲，减少 z-fighting 闪烁
  renderer.sortObjects = true
  el.appendChild(renderer.domElement)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.autoRotate = autoRotateOn.value
  controls.autoRotateSpeed = 0.5
  controls.minDistance = 1
  controls.maxDistance = 200
  // 用户交互时标记需要渲染
  controls.addEventListener('change', requestRender)

  // 灯光
  scene.add(new THREE.AmbientLight(0xffffff, 0.5))
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.8)
  dirLight.position.set(10, 15, 10)
  dirLight.castShadow = true
  dirLight.shadow.mapSize.set(2048, 2048)
  scene.add(dirLight)
  const fillLight = new THREE.DirectionalLight(0x8ec5fc, 0.3)
  fillLight.position.set(-5, 5, -5)
  scene.add(fillLight)

  scene.add(new THREE.GridHelper(30, 30, 0x333355, 0x222244))

  buildScene()
  startAnimation()
  console.log('[ThreeScene] initScene completed successfully')
  } catch (e) {
    console.error('[ThreeScene] initScene error:', e)
  }
}

function startAnimation() {
  function loop() {
    animationId = requestAnimationFrame(loop)
    if (!controls || !renderer || !scene || !camera) return

    // OrbitControls.update() 返回 true 表示相机有变化（含 autoRotate / damping）
    const controlsChanged = controls.update()

    // 只在需要时渲染：控件变化 或 外部标记 needsRender
    if (controlsChanged || needsRender) {
      renderer.render(scene, camera)
      needsRender = false
    }
  }
  loop()
}

// === 清理场景 ===
function clearScene() {
  if (!scene) return
  for (const { mesh } of cargoMeshes) {
    mesh.traverse((child) => {
      if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose()
      const mat = (child as THREE.Mesh).material
      if (mat) {
        if (Array.isArray(mat)) mat.forEach(m => m.dispose())
        else (mat as THREE.Material).dispose()
      }
    })
    scene.remove(mesh)
  }
  cargoMeshes = []

  if (truckGroup) {
    truckGroup.traverse((child) => {
      if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose()
      const mat = (child as THREE.Mesh).material
      if (mat) {
        if (Array.isArray(mat)) mat.forEach(m => m.dispose())
        else (mat as THREE.Material).dispose()
      }
    })
    scene.remove(truckGroup)
    truckGroup = null
  }
}

// === 构建场景（无闪烁版：先构建新对象，再一次性替换旧对象） ===
function buildScene() {
  if (!scene || isBuilding) {
    console.warn('[ThreeScene] buildScene skipped: scene=', !!scene, 'isBuilding=', isBuilding)
    return
  }
  isBuilding = true
  try {
    // 暂停渲染，防止在替换过程中出现空白帧
    needsRender = false

    const plan = props.plan
    if (!plan) { isBuilding = false; return }

    const vehicle = toRaw(plan.vehicle)
    const placements = toRaw(plan.placements)
    const { vl, vw, vh } = getVehicleDims()

    console.log('[ThreeScene] buildScene: vehicle=', vehicle.name, 'placements=', placements.length, 'dims=', { vl, vw, vh })

    // ---- 第一步：在内存中构建所有新对象（不添加到 scene） ----
    const newTruckGroup = new THREE.Group()
    newTruckGroup.name = 'truck'
    const newCargoMeshes: { mesh: THREE.Mesh; placement: PlacedCargo }[] = []

    const isDouble = vehicle.category === 'double' && vehicle.sections && vehicle.sections.length >= 2

    if (isDouble) {
      for (const sec of vehicle.sections!) {
        const sl = sec.length * SCALE
        const sw = sec.width * SCALE
        const sh = sec.height * SCALE
        const sx = sec.offsetX * SCALE

        const floorGeo = new THREE.BoxGeometry(sl, 0.05, sw)
        const floorMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.3, roughness: 0.8 })
        floorMat.name = 'floor'
        const floor = new THREE.Mesh(floorGeo, floorMat)
        floor.position.set(sx + sl / 2, -0.025, sw / 2)
        floor.receiveShadow = true
        newTruckGroup.add(floor)

        const boxGeo = new THREE.BoxGeometry(sl, sh, sw)
        const edgesMat = new THREE.LineBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.4 })
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(boxGeo), edgesMat)
        edges.position.set(sx + sl / 2, sh / 2, sw / 2)
        newTruckGroup.add(edges)

        const wallMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false })
        wallMat.name = 'wall'
        const wall = new THREE.Mesh(boxGeo.clone(), wallMat)
        wall.position.set(sx + sl / 2, sh / 2, sw / 2)
        newTruckGroup.add(wall)
      }

      const sec0 = vehicle.sections![0]
      const sec1 = vehicle.sections![1]
      const gapStart = (sec0.offsetX + sec0.length) * SCALE
      const gapEnd = sec1.offsetX * SCALE
      if (gapEnd > gapStart) {
        const gapLen = gapEnd - gapStart
        const gapGeo = new THREE.BoxGeometry(gapLen, 0.02, vw)
        const gapMat = new THREE.MeshStandardMaterial({ color: 0xef4444, transparent: true, opacity: 0.3, depthWrite: false })
        const gapMesh = new THREE.Mesh(gapGeo, gapMat)
        gapMesh.position.set(gapStart + gapLen / 2, -0.01, vw / 2)
        newTruckGroup.add(gapMesh)
      }
    } else {
      const floorGeo = new THREE.BoxGeometry(vl, 0.05, vw)
      const floorMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.3, roughness: 0.8 })
      floorMat.name = 'floor'
      const floor = new THREE.Mesh(floorGeo, floorMat)
      floor.position.set(vl / 2, -0.025, vw / 2)
      floor.receiveShadow = true
      newTruckGroup.add(floor)

      const boxGeo = new THREE.BoxGeometry(vl, vh, vw)
      const edgesMat = new THREE.LineBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.4 })
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(boxGeo), edgesMat)
      edges.position.set(vl / 2, vh / 2, vw / 2)
      newTruckGroup.add(edges)

      const wallMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false })
      wallMat.name = 'wall'
      const wall = new THREE.Mesh(boxGeo.clone(), wallMat)
      wall.position.set(vl / 2, vh / 2, vw / 2)
      newTruckGroup.add(wall)
    }

    // 构建货物 mesh
    const op = opacityPercent.value / 100
    for (const p of placements) {
      const cl = p.actualLength * SCALE
      const cw = p.actualWidth * SCALE
      const ch = p.actualHeight * SCALE

      const geo = new THREE.BoxGeometry(cl, ch, cw)
      const color = new THREE.Color(p.cargo.color || '#3b82f6')
      const mat = new THREE.MeshStandardMaterial({
        color,
        metalness: 0.1,
        roughness: 0.6,
        transparent: true,
        opacity: op,
        wireframe: wireframeOn.value,
        depthWrite: false, // 透明物体不写深度，避免排序闪烁
      })

      const mesh = new THREE.Mesh(geo, mat)
      mesh.position.set(
        p.x * SCALE + cl / 2,
        p.y * SCALE + ch / 2,
        p.z * SCALE + cw / 2,
      )
      mesh.castShadow = true
      mesh.receiveShadow = true
      mesh.renderOrder = Math.round(p.y) // 按高度排序渲染，减少透明物体闪烁

      const edgeMat2 = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 })
      mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat2))

      newCargoMeshes.push({ mesh, placement: p })
    }

    // ---- 第二步：一次性替换 —— 先添加新的，再移除旧的，保证没有空白帧 ----
    // 添加新对象到场景
    scene.add(newTruckGroup)
    for (const { mesh } of newCargoMeshes) {
      scene.add(mesh)
    }

    // 移除并释放旧对象
    const oldCargoMeshes = cargoMeshes
    const oldTruckGroup = truckGroup

    // 更新引用
    cargoMeshes = newCargoMeshes
    truckGroup = newTruckGroup

    // 异步释放旧资源，不阻塞当前帧
    requestAnimationFrame(() => {
      for (const { mesh } of oldCargoMeshes) {
        mesh.traverse((child) => {
          if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose()
          const mat = (child as THREE.Mesh).material
          if (mat) {
            if (Array.isArray(mat)) mat.forEach(m => m.dispose())
            else (mat as THREE.Material).dispose()
          }
        })
        scene.remove(mesh)
      }
      if (oldTruckGroup) {
        oldTruckGroup.traverse((child) => {
          if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose()
          const mat = (child as THREE.Mesh).material
          if (mat) {
            if (Array.isArray(mat)) mat.forEach(m => m.dispose())
            else (mat as THREE.Material).dispose()
          }
        })
        scene.remove(oldTruckGroup)
      }
    })

    // 设置相机
    applyPreset('3d')
    // 更新 plan key 防止 watch 重复触发
    lastPlanKey = getPlanKey()
    // 重建完成后立即渲染一帧
    requestRender()
    console.log('[ThreeScene] buildScene completed, meshes=', cargoMeshes.length)
  } catch (e) {
    console.error('[ThreeScene] buildScene error:', e)
  } finally {
    isBuilding = false
  }
}

// === 窗口大小变化 ===
function onResize() {
  if (!canvasWrapRef.value || !renderer) return
  const w = canvasWrapRef.value.clientWidth
  const h = canvasWrapRef.value.clientHeight
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setSize(w, h)
  requestRender()
}

// === 监听 ===
// 缓存上一次的 plan 标识，避免重复重建
let lastPlanKey = ''

function getPlanKey() {
  const p = props.plan
  return p.vehicle.id + '|' + p.placements.length + '|' + p.placements.map(
    pl => `${pl.cargo.id}:${pl.x}:${pl.y}:${pl.z}`
  ).join(',')
}

// 监听 plan 对象的实际内容变化（通过序列化 key 判断）
// 使用定时轮询 + watch 双保险，确保切换方案时一定能触发重建
watch(
  () => {
    const p = props.plan
    // 返回一个包含关键信息的字符串，确保不同方案产生不同的值
    return p.vehicle.id + '|' + p.placements.length + '|' + p.placements.map(
      pl => `${pl.cargo.id}:${pl.x}:${pl.y}:${pl.z}`
    ).join(',')
  },
  (newKey) => {
    if (!scene) return
    if (newKey !== lastPlanKey) {
      buildScene()
    }
  },
)

watch(() => props.autoRotate, (val) => {
  autoRotateOn.value = val ?? true
  if (controls) controls.autoRotate = autoRotateOn.value
})

onMounted(() => {
  initScene()
  window.addEventListener('resize', onResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', onResize)
  cancelAnimationFrame(animationId)
  if (controls) {
    controls.removeEventListener('change', requestRender)
  }
  if (renderer && canvasWrapRef.value) {
    canvasWrapRef.value.removeChild(renderer.domElement)
  }
  clearScene()
  renderer?.dispose()
})

defineExpose({ resetCamera, buildScene })
</script>

<style scoped>
.three-root {
  position: relative;
  width: 100%;
  display: flex;
  flex-direction: column;
}

/* 工具栏 */
.toolbar {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 12px;
  background: rgba(15, 23, 42, 0.95);
  border-radius: 12px 12px 0 0;
}

.toolbar-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.toolbar-group {
  display: flex;
  align-items: center;
  gap: 4px;
}

.toolbar-divider {
  width: 1px;
  height: 24px;
  background: rgba(255, 255, 255, 0.15);
  margin: 0 4px;
}

.toolbar-btn {
  width: 32px;
  height: 32px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.05);
  color: #fff;
  font-size: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  padding: 0;
}

.toolbar-btn:hover {
  background: rgba(255, 255, 255, 0.15);
  border-color: rgba(255, 255, 255, 0.3);
}

.toolbar-btn.active {
  background: linear-gradient(135deg, rgba(37, 99, 235, 0.5), rgba(67, 56, 202, 0.5));
  border-color: #3b82f6;
  box-shadow: 0 0 8px rgba(59, 130, 246, 0.3);
}

/* 滑块 */
.slider-group {
  flex: 1;
  gap: 8px;
}

.slider-label {
  font-size: 11px;
  color: #ffffff;
  white-space: nowrap;
}

.slider {
  flex: 1;
  height: 4px;
  -webkit-appearance: none;
  appearance: none;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 2px;
  outline: none;
  cursor: pointer;
}

.slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #3b82f6;
  cursor: pointer;
  border: 2px solid #fff;
}

.slider-value {
  font-size: 11px;
  color: #ffffff;
  min-width: 32px;
  text-align: right;
}

:deep(.uni-input-input) {
  font-size: 12px !important;
  padding: 2px 8px !important;
  margin: 0 !important;
  color: #ffffff !important;
  -webkit-text-fill-color: #ffffff !important;
}

/* 3D 画布 */
.canvas-wrap {
  width: 100%;
  height: 560px;
  position: relative;
  background: linear-gradient(180deg, #1e293b, #0f172a);
}

.canvas-wrap :deep(canvas) {
  display: block;
}

/* 底部提示 */
.hint-bar {
  padding: 6px 12px;
  background: rgba(15, 23, 42, 0.95);
  border-radius: 0 0 12px 12px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.45);
  text-align: center;
}
</style>
