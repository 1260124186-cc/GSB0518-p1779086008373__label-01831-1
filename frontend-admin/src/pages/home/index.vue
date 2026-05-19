<template>
  <view class="page-container">
    <!-- Hero Section -->
    <view class="hero-card">
      <view class="hero-content">
        <view class="hero-text">
          <text class="hero-title">AI 智能配载器</text>
          <text class="hero-desc">
            基于智能算法，自动为您的货物选择最合适的车型，并生成最优装载方案。
            支持 3D 可视化展示每件货物的精确摆放位置。
          </text>
          <view class="hero-actions">
            <view class="btn-hero" @click="goToCargo">
              <text class="btn-hero-text">开始配载</text>
            </view>
            <view class="btn-hero btn-hero-secondary" @click="quickDemo">
              <text class="btn-hero-text">快速演示</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 功能卡片 -->
    <view class="feature-grid">
      <view
        v-for="feature in features"
        :key="feature.title"
        class="feature-card"
        @click="goToCargo"
      >
        <view class="feature-icon-wrap" :style="{ background: feature.bgColor }">
          <view :class="feature.iconClass" class="feature-icon-svg" :style="{ color: feature.iconColor }" />
        </view>
        <text class="feature-title">{{ feature.title }}</text>
        <text class="feature-desc">{{ feature.desc }}</text>
      </view>
    </view>

    <!-- 车型概览 -->
    <view class="section-card">
      <view class="section-header">
        <text class="section-title"><view class="i-carbon-delivery-truck inline-icon" /> 支持车型一览</text>
      </view>
      <view class="vehicle-grid">
        <view v-for="cat in vehicleCategories" :key="cat.key" class="vehicle-category">
          <view class="vehicle-cat-header">
            <text class="vehicle-cat-label">{{ cat.label }}</text>
          </view>
          <view class="vehicle-list">
            <view v-for="v in cat.vehicles" :key="v.id" class="vehicle-item">
              <text class="vehicle-name">{{ v.name }}</text>
              <text class="vehicle-spec">{{ v.volume }}m³ / {{ (v.maxWeight / 1000).toFixed(0) }}t</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 使用流程 -->
    <view class="section-card">
      <view class="section-header">
        <text class="section-title"><view class="i-carbon-list-numbered inline-icon" /> 使用流程</text>
      </view>
      <view class="steps-grid">
        <view v-for="(step, idx) in steps" :key="idx" class="step-item">
          <view class="step-number">
            <text class="step-number-text">{{ idx + 1 }}</text>
          </view>
          <text class="step-title">{{ step.title }}</text>
          <text class="step-desc">{{ step.desc }}</text>
        </view>
      </view>
    </view>

    <!-- Footer -->
    <view class="footer">
      <text class="footer-text">AI 智能配载器 · uni-app + Three.js + UnoCSS</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { useCargoStore } from '@/stores/cargo'
import { getVehiclesByCategory } from '@/data/vehicles'

const cargoStore = useCargoStore()

const features = [
  {
    title: '智能选车',
    desc: '根据货物总体积和重量，自动推荐最经济合适的车型方案。',
    iconClass: 'i-carbon-machine-learning-model',
    bgColor: '#dbeafe',
    iconColor: '#2563eb',
  },
  {
    title: '最优装载',
    desc: '基于 3D 装箱算法，计算每件货物的最佳摆放位置和朝向。',
    iconClass: 'i-carbon-cube',
    bgColor: '#d1fae5',
    iconColor: '#059669',
  },
  {
    title: '3D 可视化',
    desc: '立体展示装载方案，支持旋转、缩放，直观查看每件货物位置。',
    iconClass: 'i-carbon-view',
    bgColor: '#cffafe',
    iconColor: '#0891b2',
  },
]

const vehicleCategories = [
  {
    key: 'standard',
    label: '标准车型',
    vehicles: getVehiclesByCategory('standard'),
  },
  {
    key: 'double',
    label: '二节子车',
    vehicles: getVehiclesByCategory('double'),
  },
  {
    key: 'flatbed',
    label: '平板车',
    vehicles: getVehiclesByCategory('flatbed'),
  },
]

const steps = [
  { title: '录入货物', desc: '输入货物的长宽高、重量和数量' },
  { title: '智能计算', desc: 'AI 自动匹配车型并计算装载方案' },
  { title: '查看方案', desc: '对比多种方案，选择最优解' },
  { title: '3D 预览', desc: '立体查看货物在车厢中的位置' },
]

function goToCargo() {
  uni.switchTab({ url: '/pages/cargo/index' })
}

function quickDemo() {
  cargoStore.loadDemoData()
  uni.showToast({ title: '已加载演示数据', icon: 'success' })
  setTimeout(() => {
    uni.switchTab({ url: '/pages/cargo/index' })
  }, 500)
}
</script>

<style scoped>
.page-container {
  padding: 24rpx;
}

.hero-card {
  background: linear-gradient(135deg, #2563eb, #4338ca);
  border-radius: 24rpx;
  padding: 48rpx 36rpx;
  margin-bottom: 32rpx;
}

.hero-content {
  display: flex;
  flex-direction: column;
}

.hero-text {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.hero-title {
  font-size: 48rpx;
  font-weight: 700;
  color: #ffffff;
}

.hero-desc {
  font-size: 28rpx;
  color: rgba(255, 255, 255, 0.8);
  line-height: 1.6;
}

.hero-actions {
  display: flex;
  gap: 20rpx;
  margin-top: 24rpx;
}

.btn-hero {
  padding: 16rpx 36rpx;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 16rpx;
  border: 2rpx solid rgba(255, 255, 255, 0.3);
  white-space: nowrap;
  transition: all 0.2s ease;
  cursor: pointer;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.btn-hero:hover {
  background: rgba(255, 255, 255, 0.3);
  transform: translateY(-2rpx);
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.15);
}

.btn-hero:active {
  transform: scale(0.96);
}

.btn-hero-secondary {
  background: rgba(255, 255, 255, 0.1);
}

.btn-hero-text {
  color: #ffffff;
  font-size: 28rpx;
  font-weight: 500;
  white-space: nowrap;
}

.feature-grid {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
  margin-bottom: 32rpx;
}

.feature-card {
  background: #ffffff;
  border-radius: 20rpx;
  padding: 32rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  border: 2rpx solid #f1f5f9;
  transition: all 0.25s ease;
  cursor: pointer;
}

.feature-card:hover {
  transform: translateY(-4rpx);
  box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.1);
  border-color: #e2e8f0;
}

.feature-icon-wrap {
  width: 80rpx;
  height: 80rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 8rpx;
}

.feature-icon-svg {
  width: 36rpx;
  height: 36rpx;
}

.feature-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #1e293b;
}

.feature-desc {
  font-size: 26rpx;
  color: #64748b;
  line-height: 1.5;
}

.section-card {
  background: #ffffff;
  border-radius: 20rpx;
  padding: 32rpx;
  margin-bottom: 32rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
}

.section-header {
  margin-bottom: 24rpx;
  padding-bottom: 20rpx;
  border-bottom: 2rpx solid #f1f5f9;
}

.section-title {
  font-size: 34rpx;
  font-weight: 700;
  color: #1e293b;
}

.vehicle-grid {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.vehicle-category {
  background: #f8fafc;
  border-radius: 16rpx;
  padding: 24rpx;
  border: 2rpx solid #f1f5f9;
}

.vehicle-cat-header {
  margin-bottom: 16rpx;
}

.vehicle-cat-label {
  font-size: 30rpx;
  font-weight: 700;
  color: #334155;
}

.vehicle-list {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.vehicle-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16rpx 20rpx;
  background: #ffffff;
  border-radius: 12rpx;
  border: 2rpx solid #f1f5f9;
}

.vehicle-name {
  font-size: 28rpx;
  font-weight: 500;
  color: #334155;
}

.vehicle-spec {
  font-size: 24rpx;
  color: #94a3b8;
}

.steps-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.step-item {
  flex: 1;
  min-width: 280rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 24rpx;
  background: #f8fafc;
  border-radius: 16rpx;
  border: 2rpx solid #f1f5f9;
  gap: 8rpx;
}

.step-number {
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #dbeafe, #bfdbfe);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12rpx;
}

.step-number-text {
  font-size: 28rpx;
  font-weight: 700;
  color: #2563eb;
}

.step-title {
  font-size: 28rpx;
  font-weight: 700;
  color: #334155;
}

.step-desc {
  font-size: 22rpx;
  color: #94a3b8;
}

.footer {
  padding: 32rpx 0;
  text-align: center;
}

.footer-text {
  font-size: 22rpx;
  color: #94a3b8;
}

/* 内联图标 */
.inline-icon {
  display: inline-block;
  width: 30rpx;
  height: 30rpx;
  color: #1e293b;
  vertical-align: middle;
  margin-right: 8rpx;
}
</style>
