<template>
  <view class="canvas-scene">
    <canvas
      type="2d"
      canvas-id="loadingCanvas"
      id="loadingCanvas"
      class="loading-canvas"
      :style="{ width: canvasWidth + 'px', height: canvasHeight + 'px' }"
      @touchstart="onTouchStart"
    />
    <!-- 货物信息悬浮 -->
    <view v-if="hoveredCargo" class="cargo-tooltip">
      <view class="tooltip-header">
        <view class="tooltip-color" :style="{ background: hoveredCargo.cargo.color }" />
        <text class="tooltip-name">{{ hoveredCargo.cargo.name }}</text>
      </view>
      <text class="tooltip-info">尺寸: {{ hoveredCargo.actualLength }}×{{ hoveredCargo.actualWidth }}×{{ hoveredCargo.actualHeight }} cm</text>
      <text class="tooltip-info">位置: ({{ hoveredCargo.x.toFixed(0) }}, {{ hoveredCargo.y.toFixed(0) }}, {{ hoveredCargo.z.toFixed(0) }})</text>
      <text class="tooltip-info">重量: {{ hoveredCargo.cargo.weight }} kg</text>
      <text v-if="hoveredCargo.rotated" class="tooltip-rotated">已旋转放置</text>
    </view>
    <text class="canvas-hint">等轴测视图 · 点击货物查看详情</text>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue'
import type { LoadingPlan, PlacedCargo } from '@/types'

const props = defineProps<{
  plan: LoadingPlan
}>()

const canvasWidth = ref(350)
const canvasHeight = ref(320)
const hoveredCargo = ref<PlacedCargo | null>(null)

// 等轴测投影参数
const ISO_ANGLE = Math.PI / 6 // 30度
const COS_A = Math.cos(ISO_ANGLE)
const SIN_A = Math.sin(ISO_ANGLE)

// 存储已绘制货物的屏幕区域，用于点击检测
let drawnBoxes: Array<{ placement: PlacedCargo; screenPoints: { x: number; y: number }[] }> = []

/** 3D 坐标转等轴测 2D 屏幕坐标 */
function isoProject(x: number, y: number, z: number, scale: number, offsetX: number, offsetY: number) {
  const sx = (x - z) * COS_A * scale + offsetX
  const sy = (x + z) * SIN_A * scale - y * scale + offsetY
  return { sx, sy }
}

/** 绘制等轴测立方体 */
function drawIsoCube(
  ctx: any,
  x: number, y: number, z: number,
  l: number, w: number, h: number,
  color: string,
  scale: number, offsetX: number, offsetY: number,
  isHighlight = false,
) {
  // 8个顶点
  const p0 = isoProject(x, y, z, scale, offsetX, offsetY)
  const p1 = isoProject(x + l, y, z, scale, offsetX, offsetY)
  const p2 = isoProject(x + l, y, z + w, scale, offsetX, offsetY)
  const p3 = isoProject(x, y, z + w, scale, offsetX, offsetY)
  const p4 = isoProject(x, y + h, z, scale, offsetX, offsetY)
  const p5 = isoProject(x + l, y + h, z, scale, offsetX, offsetY)
  const p6 = isoProject(x + l, y + h, z + w, scale, offsetX, offsetY)
  const p7 = isoProject(x, y + h, z + w, scale, offsetX, offsetY)

  const alpha = isHighlight ? 1.0 : 0.8

  // 顶面（最亮）
  ctx.beginPath()
  ctx.moveTo(p4.sx, p4.sy)
  ctx.lineTo(p5.sx, p5.sy)
  ctx.lineTo(p6.sx, p6.sy)
  ctx.lineTo(p7.sx, p7.sy)
  ctx.closePath()
  ctx.fillStyle = adjustBrightness(color, 1.2, alpha)
  ctx.fill()
  ctx.strokeStyle = `rgba(255,255,255,${isHighlight ? 0.8 : 0.4})`
  ctx.lineWidth = isHighlight ? 2 : 1
  ctx.stroke()

  // 左面
  ctx.beginPath()
  ctx.moveTo(p3.sx, p3.sy)
  ctx.lineTo(p7.sx, p7.sy)
  ctx.lineTo(p6.sx, p6.sy)
  ctx.lineTo(p2.sx, p2.sy)
  ctx.closePath()
  ctx.fillStyle = adjustBrightness(color, 0.8, alpha)
  ctx.fill()
  ctx.strokeStyle = `rgba(255,255,255,${isHighlight ? 0.8 : 0.3})`
  ctx.lineWidth = isHighlight ? 2 : 1
  ctx.stroke()

  // 右面
  ctx.beginPath()
  ctx.moveTo(p0.sx, p0.sy)
  ctx.lineTo(p1.sx, p1.sy)
  ctx.lineTo(p5.sx, p5.sy)
  ctx.lineTo(p4.sx, p4.sy)
  ctx.closePath()
  ctx.fillStyle = adjustBrightness(color, 1.0, alpha)
  ctx.fill()
  ctx.strokeStyle = `rgba(255,255,255,${isHighlight ? 0.8 : 0.3})`
  ctx.lineWidth = isHighlight ? 2 : 1
  ctx.stroke()

  // 返回屏幕坐标用于点击检测（使用顶面的4个点作为包围区域）
  return [p0, p1, p2, p3, p4, p5, p6, p7]
}

/** 调整颜色亮度 */
function adjustBrightness(hex: string, factor: number, alpha: number): string {
  const c = hex.replace('#', '')
  const r = Math.min(255, Math.round(parseInt(c.substring(0, 2), 16) * factor))
  const g = Math.min(255, Math.round(parseInt(c.substring(2, 4), 16) * factor))
  const b = Math.min(255, Math.round(parseInt(c.substring(4, 6), 16) * factor))
  return `rgba(${r},${g},${b},${alpha})`
}

/** 绘制等轴测线框（车厢） */
function drawIsoWireframe(
  ctx: any,
  x: number, y: number, z: number,
  l: number, w: number, h: number,
  scale: number, offsetX: number, offsetY: number,
) {
  const pts = [
    isoProject(x, y, z, scale, offsetX, offsetY),
    isoProject(x + l, y, z, scale, offsetX, offsetY),
    isoProject(x + l, y, z + w, scale, offsetX, offsetY),
    isoProject(x, y, z + w, scale, offsetX, offsetY),
    isoProject(x, y + h, z, scale, offsetX, offsetY),
    isoProject(x + l, y + h, z, scale, offsetX, offsetY),
    isoProject(x + l, y + h, z + w, scale, offsetX, offsetY),
    isoProject(x, y + h, z + w, scale, offsetX, offsetY),
  ]

  ctx.strokeStyle = 'rgba(96, 165, 250, 0.5)'
  ctx.lineWidth = 1.5
  ctx.setLineDash([6, 4])

  // 底面
  ctx.beginPath()
  ctx.moveTo(pts[0].sx, pts[0].sy)
  ctx.lineTo(pts[1].sx, pts[1].sy)
  ctx.lineTo(pts[2].sx, pts[2].sy)
  ctx.lineTo(pts[3].sx, pts[3].sy)
  ctx.closePath()
  ctx.stroke()

  // 顶面
  ctx.beginPath()
  ctx.moveTo(pts[4].sx, pts[4].sy)
  ctx.lineTo(pts[5].sx, pts[5].sy)
  ctx.lineTo(pts[6].sx, pts[6].sy)
  ctx.lineTo(pts[7].sx, pts[7].sy)
  ctx.closePath()
  ctx.stroke()

  // 竖边
  for (let i = 0; i < 4; i++) {
    ctx.beginPath()
    ctx.moveTo(pts[i].sx, pts[i].sy)
    ctx.lineTo(pts[i + 4].sx, pts[i + 4].sy)
    ctx.stroke()
  }

  ctx.setLineDash([])

  // 底面半透明填充
  ctx.beginPath()
  ctx.moveTo(pts[0].sx, pts[0].sy)
  ctx.lineTo(pts[1].sx, pts[1].sy)
  ctx.lineTo(pts[2].sx, pts[2].sy)
  ctx.lineTo(pts[3].sx, pts[3].sy)
  ctx.closePath()
  ctx.fillStyle = 'rgba(51, 65, 85, 0.3)'
  ctx.fill()
}

/** 主绘制函数 */
function draw() {
  const query = uni.createSelectorQuery().in(getCurrentInstance()?.proxy)
  query.select('#loadingCanvas')
    .fields({ node: true, size: true })
    .exec((res: any) => {
      if (!res || !res[0] || !res[0].node) return
      const canvas = res[0].node
      const ctx = canvas.getContext('2d')
      const dpr = uni.getSystemInfoSync().pixelRatio || 2

      canvas.width = canvasWidth.value * dpr
      canvas.height = canvasHeight.value * dpr
      ctx.scale(dpr, dpr)

      const plan = props.plan
      if (!plan) return

      const vehicle = plan.vehicle
      const placements = plan.placements

      // 计算缩放
      const vl = vehicle.length
      const vw = vehicle.width
      const vh = vehicle.height
      const maxDim = Math.max((vl + vw) * COS_A, (vl + vw) * SIN_A + vh)
      const scale = Math.min(canvasWidth.value, canvasHeight.value) * 0.35 / maxDim

      const offsetX = canvasWidth.value * 0.5
      const offsetY = canvasHeight.value * 0.65

      // 清空
      ctx.clearRect(0, 0, canvasWidth.value, canvasHeight.value)

      // 背景
      const gradient = ctx.createLinearGradient(0, 0, 0, canvasHeight.value)
      gradient.addColorStop(0, '#1e293b')
      gradient.addColorStop(1, '#0f172a')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, canvasWidth.value, canvasHeight.value)

      // 绘制车厢线框
      const isDouble = vehicle.category === 'double' && vehicle.sections && vehicle.sections.length >= 2
      if (isDouble) {
        // 二节子车：绘制两个独立线框
        for (const sec of vehicle.sections!) {
          drawIsoWireframe(ctx, sec.offsetX, 0, 0, sec.length, sec.width, sec.height, scale, offsetX, offsetY)
        }
        // 中间间隙标记（红色底面）
        const sec0 = vehicle.sections![0]
        const sec1 = vehicle.sections![1]
        const gapStart = sec0.offsetX + sec0.length
        const gapEnd = sec1.offsetX
        if (gapEnd > gapStart) {
          const p0 = isoProject(gapStart, 0, 0, scale, offsetX, offsetY)
          const p1 = isoProject(gapEnd, 0, 0, scale, offsetX, offsetY)
          const p2 = isoProject(gapEnd, 0, vw, scale, offsetX, offsetY)
          const p3 = isoProject(gapStart, 0, vw, scale, offsetX, offsetY)
          ctx.beginPath()
          ctx.moveTo(p0.sx, p0.sy)
          ctx.lineTo(p1.sx, p1.sy)
          ctx.lineTo(p2.sx, p2.sy)
          ctx.lineTo(p3.sx, p3.sy)
          ctx.closePath()
          ctx.fillStyle = 'rgba(239, 68, 68, 0.25)'
          ctx.fill()
        }
      } else {
        drawIsoWireframe(ctx, 0, 0, 0, vl, vw, vh, scale, offsetX, offsetY)
      }

      // 按深度排序（从后到前绘制，实现遮挡）
      const sorted = [...placements].sort((a, b) => {
        const depthA = (a.x + a.z) * SIN_A - a.y
        const depthB = (b.x + b.z) * SIN_A - b.y
        return depthA - depthB
      })

      // 绘制货物
      drawnBoxes = []
      for (const p of sorted) {
        const isHovered = hoveredCargo.value && hoveredCargo.value.cargo.id === p.cargo.id
        const pts = drawIsoCube(
          ctx,
          p.x, p.y, p.z,
          p.actualLength, p.actualWidth, p.actualHeight,
          p.cargo.color || '#3b82f6',
          scale, offsetX, offsetY,
          !!isHovered,
        )
        drawnBoxes.push({ placement: p, screenPoints: pts })
      }
    })
}

/** 点击检测 — 简化版：找最近的货物中心 */
function onTouchStart(e: any) {
  const touch = e.touches?.[0] || e.changedTouches?.[0]
  if (!touch) return

  const plan = props.plan
  if (!plan) return

  const vehicle = plan.vehicle
  const vl = vehicle.length
  const vw = vehicle.width
  const vh = vehicle.height
  const maxDim = Math.max((vl + vw) * COS_A, (vl + vw) * SIN_A + vh)
  const scale = Math.min(canvasWidth.value, canvasHeight.value) * 0.35 / maxDim
  const offsetX = canvasWidth.value * 0.5
  const offsetY = canvasHeight.value * 0.65

  const tx = touch.x || touch.clientX
  const ty = touch.y || touch.clientY

  let closest: PlacedCargo | null = null
  let minDist = 30 // 最大点击距离阈值

  for (const p of plan.placements) {
    const cx = p.x + p.actualLength / 2
    const cy = p.y + p.actualHeight / 2
    const cz = p.z + p.actualWidth / 2
    const center = isoProject(cx, cy, cz, scale, offsetX, offsetY)
    const dist = Math.sqrt((tx - center.sx) ** 2 + (ty - center.sy) ** 2)
    if (dist < minDist) {
      minDist = dist
      closest = p
    }
  }

  if (closest) {
    hoveredCargo.value = hoveredCargo.value?.cargo.id === closest.cargo.id ? null : closest
  } else {
    hoveredCargo.value = null
  }

  nextTick(() => draw())
}

import { getCurrentInstance } from 'vue'

watch(
  () => props.plan.vehicle.id + '|' + props.plan.placements.length,
  () => {
    hoveredCargo.value = null
    nextTick(() => draw())
  },
)

onMounted(() => {
  // 获取屏幕宽度适配
  const sysInfo = uni.getSystemInfoSync()
  canvasWidth.value = Math.min(sysInfo.windowWidth - 64, 350)
  canvasHeight.value = Math.round(canvasWidth.value * 0.9)

  nextTick(() => {
    setTimeout(() => draw(), 100)
  })
})
</script>

<style scoped>
.canvas-scene {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
}

.loading-canvas {
  border-radius: 16rpx;
}

.canvas-hint {
  font-size: 22rpx;
  color: #94a3b8;
  margin-top: 12rpx;
}

.cargo-tooltip {
  position: absolute;
  top: 16rpx;
  right: 16rpx;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 16rpx;
  padding: 20rpx;
  min-width: 280rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.1);
  z-index: 10;
}

.tooltip-header {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-bottom: 12rpx;
}

.tooltip-color {
  width: 28rpx;
  height: 28rpx;
  border-radius: 6rpx;
}

.tooltip-name {
  font-size: 26rpx;
  font-weight: 700;
  color: #1e293b;
}

.tooltip-info {
  font-size: 22rpx;
  color: #64748b;
  display: block;
  line-height: 1.6;
}

.tooltip-rotated {
  font-size: 20rpx;
  color: #d97706;
  display: block;
  margin-top: 8rpx;
}
</style>
