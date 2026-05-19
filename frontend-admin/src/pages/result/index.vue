<template>
  <view class="page-container">
    <!-- 无方案 -->
    <view v-if="!cargoStore.loadingPlans.length" class="empty-state">
      <view class="empty-icon-wrap">
        <view class="i-carbon-chart-bar empty-icon-svg" />
      </view>
      <text class="empty-title">暂无装载方案</text>
      <text class="empty-desc">请先录入货物并进行配载计算</text>
      <view class="btn btn-primary" @click="goToCargo">
        <text class="btn-text-white">前往录入货物</text>
      </view>
    </view>

    <template v-else>
      <!-- 标题 -->
      <view class="page-header">
        <view>
          <text class="page-title">装载方案</text>
          <text class="page-subtitle">共 {{ cargoStore.loadingPlans.length }} 种可行方案，已按综合评分排序</text>
        </view>
      </view>

      <!-- 方案选择卡片 -->
      <scroll-view scroll-x class="plan-scroll">
        <view class="plan-list">
          <view
            v-for="(plan, idx) in cargoStore.loadingPlans"
            :key="idx"
            class="plan-card"
            :class="{ 'plan-card-active': idx === cargoStore.selectedPlanIndex }"
            @click="selectPlan(idx)"
          >
            <view class="plan-card-top">
              <view class="plan-rank" :class="{ 'plan-rank-first': idx === 0 }">
                <text class="plan-rank-text">{{ idx === 0 ? '★' : idx + 1 }}</text>
              </view>
              <view class="plan-card-info">
                <text class="plan-vehicle-name">{{ plan.vehicle.name }}</text>
                <text class="plan-vehicle-desc">{{ plan.vehicle.description }}</text>
              </view>
              <view class="plan-score">
                <text class="plan-score-text">{{ (plan.score * 100).toFixed(0) }}分</text>
              </view>
            </view>

            <!-- 利用率 -->
            <view class="plan-bars">
              <view class="bar-group">
                <view class="bar-header">
                  <text class="bar-label">体积利用率</text>
                  <text class="bar-value">{{ (plan.volumeUtilization * 100).toFixed(1) }}%</text>
                </view>
                <view class="bar-track">
                  <view class="bar-fill bar-fill-blue" :style="{ width: `${plan.volumeUtilization * 100}%` }" />
                </view>
              </view>
              <view class="bar-group">
                <view class="bar-header">
                  <text class="bar-label">载重利用率</text>
                  <text class="bar-value">{{ (plan.weightUtilization * 100).toFixed(1) }}%</text>
                </view>
                <view class="bar-track">
                  <view class="bar-fill bar-fill-green" :style="{ width: `${plan.weightUtilization * 100}%` }" />
                </view>
              </view>
            </view>

            <view class="plan-card-footer">
              <text class="plan-footer-text">{{ plan.placements.length }} 件货物</text>
              <text class="plan-footer-text">{{ plan.totalVolume.toFixed(1) }}m³ / {{ plan.totalWeight.toFixed(0) }}kg</text>
            </view>
          </view>
        </view>
      </scroll-view>

      <!-- 操作按钮 -->
      <view v-if="cargoStore.selectedPlan" class="action-bar">
        <view v-if="cargoStore.lastComputeSource" class="compute-badge">
        <view :class="cargoStore.lastComputeSource === 'cloud' ? 'i-carbon-cloud' : 'i-carbon-laptop'" class="compute-badge-icon" />
        <text>{{ cargoStore.lastComputeSource === 'cloud' ? '云端计算' : '本地计算' }}</text>
        </view>
      </view>

      <!-- 3D 可视化区域 (H5 端) -->
      <!-- #ifdef H5 -->
      <view v-if="cargoStore.selectedPlan" class="section-card">
        <view class="section-header">
          <text class="section-title"><view class="i-carbon-view inline-icon" /> 3D 装载预览</text>
          <text class="section-hint">点击货物可单独查看</text>
        </view>
        <view class="three-container">
          <ThreeScene
            ref="threeSceneRef"
            :plan="cargoStore.selectedPlan"
            :auto-rotate="true"
          />
        </view>
      </view>
      <!-- #endif -->

      <!-- 非 H5 端的等轴测 3D 示意 -->
      <!-- #ifndef H5 -->
      <view v-if="cargoStore.selectedPlan" class="section-card">
        <view class="section-header">
          <text class="section-title"><view class="i-carbon-view inline-icon" /> 装载预览（等轴测）</text>
        </view>
        <view class="canvas-container">
          <CanvasScene
            :plan="cargoStore.selectedPlan"
          />
        </view>
        <!-- 2D 俯视图辅助 -->
        <view class="section-header" style="margin-top: 24rpx;">
          <text class="section-title"><view class="i-carbon-ruler inline-icon" /> 俯视图</text>
        </view>
        <view class="flat-preview">
          <view class="flat-truck" :style="truckStyle">
            <view
              v-for="(p, idx) in cargoStore.selectedPlan.placements"
              :key="idx"
              class="flat-cargo"
              :style="getCargoStyle(p)"
            />
          </view>
          <text class="flat-hint">俯视图（长×宽方向）</text>
        </view>
      </view>
      <!-- #endif -->

      <!-- 货物明细 -->
      <view v-if="cargoStore.selectedPlan" class="section-card">
        <view class="section-header">
          <text class="section-title"><view class="i-carbon-list-checked inline-icon" /> 装载明细</text>
        </view>
        <view class="detail-list">
          <view v-for="(p, idx) in cargoStore.selectedPlan.placements" :key="idx" class="detail-item">
            <view class="detail-color" :style="{ background: p.cargo.color }" />
            <view class="detail-info">
              <text class="detail-name">{{ p.cargo.name }}</text>
              <text class="detail-spec">{{ p.actualLength }}×{{ p.actualWidth }}×{{ p.actualHeight }}cm</text>
            </view>
            <view class="detail-pos">
              <text class="detail-pos-text">位置: ({{ p.x.toFixed(0) }}, {{ p.y.toFixed(0) }}, {{ p.z.toFixed(0) }})</text>
              <text v-if="p.rotated" class="detail-rotated">已旋转</text>
            </view>
          </view>
        </view>
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, watch } from 'vue'
import { useCargoStore } from '@/stores/cargo'
import type { PlacedCargo } from '@/types'
// #ifdef H5
import ThreeScene from '@/components/three/ThreeScene.vue'
// #endif
// #ifndef H5
import CanvasScene from '@/components/canvas/CanvasScene.vue'
// #endif

const cargoStore = useCargoStore()
const threeSceneRef = ref()

function selectPlan(idx: number) {
  if (idx === cargoStore.selectedPlanIndex) return
  cargoStore.selectPlan(idx)
  // watch 会自动检测 plan 变化并触发 buildScene，无需手动调用
}

function goToCargo() {
  uni.switchTab({ url: '/pages/cargo/index' })
}

// 非 H5 端的 2D 俯视图样式
const PREVIEW_WIDTH = 600 // rpx
const truckStyle = computed(() => {
  const plan = cargoStore.selectedPlan
  if (!plan) return {}
  const ratio = plan.vehicle.width / plan.vehicle.length
  return {
    width: PREVIEW_WIDTH + 'rpx',
    height: (PREVIEW_WIDTH * ratio) + 'rpx',
    position: 'relative' as const,
    background: '#e2e8f0',
    borderRadius: '8rpx',
    border: '2rpx solid #94a3b8',
    margin: '0 auto',
  }
})

function getCargoStyle(p: PlacedCargo) {
  const plan = cargoStore.selectedPlan
  if (!plan) return {}
  const scale = PREVIEW_WIDTH / plan.vehicle.length
  return {
    position: 'absolute' as const,
    left: (p.x / plan.vehicle.length * PREVIEW_WIDTH) + 'rpx',
    top: (p.z / plan.vehicle.width * PREVIEW_WIDTH * plan.vehicle.width / plan.vehicle.length) + 'rpx',
    width: (p.actualLength * scale) + 'rpx',
    height: (p.actualWidth * scale) + 'rpx',
    background: p.cargo.color || '#3b82f6',
    opacity: 0.8,
    borderRadius: '4rpx',
    border: '1rpx solid rgba(255,255,255,0.5)',
  }
}
</script>

<style scoped>
.page-container {
  padding: 24rpx;
}

.page-header {
  margin-bottom: 24rpx;
}

.page-title {
  font-size: 40rpx;
  font-weight: 700;
  color: #1e293b;
  display: block;
}

.page-subtitle {
  font-size: 24rpx;
  color: #94a3b8;
  display: block;
  margin-top: 4rpx;
}

.empty-state {
  background: #ffffff;
  border-radius: 20rpx;
  padding: 80rpx 32rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
}

.empty-icon-wrap {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #dbeafe, #eff6ff);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 24rpx;
}

.empty-icon-svg {
  width: 56rpx;
  height: 56rpx;
  color: #2563eb;
}

.empty-icon {
  font-size: 96rpx;
  margin-bottom: 24rpx;
}

.empty-title {
  font-size: 34rpx;
  font-weight: 700;
  color: #94a3b8;
  margin-bottom: 12rpx;
}

.empty-desc {
  font-size: 26rpx;
  color: #cbd5e1;
  margin-bottom: 40rpx;
}

.btn {
  padding: 14rpx 28rpx;
  border-radius: 14rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
}

.btn-primary {
  background: linear-gradient(135deg, #2563eb, #4f46e5);
}

.btn-text-white {
  font-size: 26rpx;
  color: #ffffff;
  font-weight: 500;
  white-space: nowrap;
}

/* 方案卡片 */
.plan-scroll {
  margin-bottom: 24rpx;
  white-space: nowrap;
}

.plan-list {
  display: flex;
  gap: 16rpx;
  padding: 4rpx;
}

.plan-card {
  width: 520rpx;
  flex-shrink: 0;
  background: #ffffff;
  border-radius: 20rpx;
  padding: 28rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
  border: 4rpx solid transparent;
  white-space: normal;
  transition: all 0.25s ease;
  cursor: pointer;
}

.plan-card:hover {
  transform: translateY(-4rpx);
  box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.12);
  border-color: #93c5fd;
}

.plan-card:active {
  transform: translateY(0) scale(0.98);
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.08);
}

.plan-card-active {
  border-color: #2563eb;
  box-shadow: 0 4rpx 20rpx rgba(37, 99, 235, 0.15);
  background: linear-gradient(135deg, #ffffff 0%, #eff6ff 100%);
}

.plan-card-active:hover {
  border-color: #2563eb;
  box-shadow: 0 8rpx 28rpx rgba(37, 99, 235, 0.25);
}

.plan-card-top {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-bottom: 20rpx;
}

.plan-rank {
  width: 56rpx;
  height: 56rpx;
  border-radius: 12rpx;
  background: #f1f5f9;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.2s ease, background 0.2s ease;
}

.plan-card:hover .plan-rank {
  transform: scale(1.1);
}

.plan-rank-first {
  background: linear-gradient(135deg, #fef3c7, #fde68a);
}

.plan-card-active .plan-rank-first {
  background: #fde68a;
}

.plan-rank-text {
  font-size: 26rpx;
  font-weight: 700;
  color: #64748b;
}

.plan-rank-first .plan-rank-text {
  color: #d97706;
}

.plan-card-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.plan-vehicle-name {
  font-size: 28rpx;
  font-weight: 700;
  color: #1e293b;
}

.plan-vehicle-desc {
  font-size: 22rpx;
  color: #94a3b8;
}

.plan-score {
  text-align: right;
}

.plan-score-text {
  font-size: 34rpx;
  font-weight: 700;
  color: #2563eb;
  transition: transform 0.2s ease;
}

.plan-card:hover .plan-score-text {
  transform: scale(1.05);
}

.plan-card-active .plan-score-text {
  color: #1d4ed8;
}

.plan-bars {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  margin-bottom: 16rpx;
}

.bar-group {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.bar-header {
  display: flex;
  justify-content: space-between;
}

.bar-label {
  font-size: 22rpx;
  color: #64748b;
}

.bar-value {
  font-size: 22rpx;
  font-weight: 500;
  color: #334155;
}

.bar-track {
  height: 12rpx;
  background: #f1f5f9;
  border-radius: 6rpx;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 6rpx;
  transition: width 0.5s ease;
}

.bar-fill-blue {
  background: linear-gradient(90deg, #60a5fa, #2563eb);
}

.bar-fill-green {
  background: linear-gradient(90deg, #34d399, #059669);
}

.plan-card-footer {
  display: flex;
  justify-content: space-between;
  padding-top: 16rpx;
  border-top: 2rpx solid #f1f5f9;
}

.plan-footer-text {
  font-size: 22rpx;
  color: #94a3b8;
}

/* 3D 区域 */
.section-card {
  background: #ffffff;
  border-radius: 20rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
  padding-bottom: 20rpx;
  border-bottom: 2rpx solid #f1f5f9;
}

.section-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #1e293b;
}

.section-hint {
  font-size: 22rpx;
  color: #94a3b8;
  background: #f1f5f9;
  padding: 4rpx 16rpx;
  border-radius: 20rpx;
}

.three-container {
  border-radius: 16rpx;
  overflow: hidden;
  background: linear-gradient(180deg, #1e293b, #0f172a);
}

.canvas-container {
  border-radius: 16rpx;
  overflow: hidden;
  display: flex;
  justify-content: center;
}

/* 2D 俯视图 */
.flat-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16rpx;
  padding: 24rpx 0;
}

.flat-truck {
  position: relative;
}

.flat-cargo {
  position: absolute;
}

.flat-hint {
  font-size: 22rpx;
  color: #94a3b8;
}

/* 装载明细 */
.detail-list {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 16rpx;
  background: #f8fafc;
  border-radius: 12rpx;
  border: 2rpx solid #f1f5f9;
  transition: all 0.2s ease;
  cursor: pointer;
}

.detail-item:hover {
  background: #eff6ff;
  border-color: #bfdbfe;
  transform: translateX(4rpx);
}

.detail-color {
  width: 36rpx;
  height: 36rpx;
  border-radius: 8rpx;
  flex-shrink: 0;
}

.detail-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.detail-name {
  font-size: 26rpx;
  font-weight: 600;
  color: #1e293b;
}

.detail-spec {
  font-size: 22rpx;
  color: #64748b;
}

.detail-pos {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.detail-pos-text {
  font-size: 22rpx;
  color: #64748b;
}

.detail-rotated {
  font-size: 20rpx;
  color: #d97706;
  background: #fef3c7;
  padding: 2rpx 12rpx;
  border-radius: 20rpx;
  margin-top: 4rpx;
}

/* 操作栏 */
.action-bar {
  display: flex;
  align-items: center;
  gap: 20rpx;
  margin-bottom: 24rpx;
}

.btn {
  padding: 14rpx 28rpx;
  border-radius: 14rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
}

.btn-primary {
  background: linear-gradient(135deg, #2563eb, #4f46e5);
}

.btn-text-white {
  font-size: 26rpx;
  color: #ffffff;
  font-weight: 500;
  white-space: nowrap;
}

.compute-badge {
  font-size: 22rpx;
  color: #64748b;
  background: #f1f5f9;
  padding: 8rpx 20rpx;
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.compute-badge-icon {
  width: 24rpx;
  height: 24rpx;
  color: #64748b;
}

/* 内联图标 */
.inline-icon {
  display: inline-block;
  width: 28rpx;
  height: 28rpx;
  color: #1e293b;
  vertical-align: middle;
  margin-right: 8rpx;
}
</style>
