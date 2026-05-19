<template>
  <view class="page-container">
    <!-- 页面标题 -->
    <view class="page-header">
      <view>
        <text class="page-title">货物清单</text>
        <text class="page-subtitle">录入需要装载的货物信息，支持批量添加</text>
      </view>
      <view class="header-actions">
        <view class="btn btn-outline" @click="loadDemo">
          <text class="btn-text">加载演示</text>
        </view>
        <view class="btn btn-primary" @click="showAddDialog = true">
          <text class="btn-text-white">添加货物</text>
        </view>
      </view>
    </view>

    <!-- 统计概览 -->
    <view v-if="cargoStore.cargoList.length > 0" class="stats-grid">
      <view v-for="stat in stats" :key="stat.label" class="stat-card">
        <view class="stat-icon-wrap" :style="{ background: stat.bgColor }">
          <view :class="stat.iconClass" class="stat-icon" />
        </view>
        <view class="stat-info">
          <text class="stat-label">{{ stat.label }}</text>
          <text class="stat-value">{{ stat.value }}</text>
        </view>
      </view>
    </view>

    <!-- 货物列表 -->
    <view v-if="cargoStore.cargoList.length > 0" class="section-card">
      <view class="section-header">
        <text class="section-title"><view class="i-carbon-cube inline-icon" /> 货物列表</text>
        <text class="section-badge">共 {{ cargoStore.cargoList.length }} 种 / {{ cargoStore.totalPieces }} 件</text>
      </view>
      <view class="cargo-list">
        <view v-for="item in cargoStore.cargoList" :key="item.id" class="cargo-item">
          <view class="cargo-color" :style="{ background: item.color }" />
          <view class="cargo-info">
            <text class="cargo-name">{{ item.name }}</text>
            <text class="cargo-spec">{{ item.length }}×{{ item.width }}×{{ item.height }}cm · {{ item.weight }}kg × {{ item.quantity }}件</text>
            <text class="cargo-volume">体积: {{ ((item.length * item.width * item.height * item.quantity) / 1000000).toFixed(2) }} m³</text>
          </view>
          <view class="cargo-delete" @click="handleRemove(item.id, item.name)">
            <text class="delete-text">删除</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 空状态 -->
    <view v-else class="empty-state">
      <view class="empty-icon-wrap">
        <view class="i-carbon-cube empty-icon-svg" />
      </view>
      <text class="empty-title">暂无货物</text>
      <text class="empty-desc">请添加货物信息，或加载演示数据快速体验</text>
      <view class="empty-actions">
        <view class="btn btn-outline" @click="loadDemo">
          <text class="btn-text">加载演示数据</text>
        </view>
        <view class="btn btn-primary" @click="showAddDialog = true">
          <text class="btn-text-white">添加货物</text>
        </view>
      </view>
    </view>

    <!-- 计算按钮 -->
    <view v-if="cargoStore.cargoList.length > 0" class="calc-btn-wrap">
      <view class="btn btn-primary btn-lg" @click="handleCalculate">
        <text class="btn-text-white btn-text-lg"><view class="i-carbon-rocket inline-icon-white" /> 智能配载计算</text>
      </view>
      <view v-if="cargoStore.lastComputeSource" class="compute-source">
        <view :class="cargoStore.lastComputeSource === 'cloud' ? 'i-carbon-cloud' : 'i-carbon-laptop'" class="compute-source-icon" />
        <text>{{ cargoStore.lastComputeSource === 'cloud' ? '上次由云端计算' : '上次由本地计算' }}</text>
      </view>
    </view>

    <!-- 清空按钮 -->
    <view v-if="cargoStore.cargoList.length > 0" class="clear-btn-wrap">
      <view class="btn btn-danger-outline" @click="confirmClear">
        <text class="btn-text-danger">清空所有货物</text>
      </view>
    </view>

    <!-- 添加货物弹窗 -->
    <view v-if="showAddDialog" class="dialog-mask" @click.self="showAddDialog = false">
      <view class="dialog-content">
        <view class="dialog-header">
          <text class="dialog-title">添加货物</text>
          <view class="dialog-close" @click="showAddDialog = false">
            <text class="dialog-close-text">✕</text>
          </view>
        </view>
        <view class="dialog-body">
          <view class="form-group">
            <text class="form-label">货物名称 *</text>
            <input class="form-input" v-model="form.name" placeholder="请输入货物名称"/>
          </view>
          <view class="form-row">
            <view class="form-group form-half">
              <text class="form-label">长 (cm) *</text>
              <input class="form-input" type="number" v-model="form.length" placeholder="长度"/>
            </view>
            <view class="form-group form-half">
              <text class="form-label">宽 (cm) *</text>
              <input class="form-input" type="number" v-model="form.width" placeholder="宽度"/>
            </view>
          </view>
          <view class="form-row">
            <view class="form-group form-half">
              <text class="form-label">高 (cm) *</text>
              <input class="form-input" type="number" v-model="form.height" placeholder="高度"/>
            </view>
            <view class="form-group form-half">
              <text class="form-label">重量 (kg) *</text>
              <input class="form-input" type="number" v-model="form.weight" placeholder="重量"/>
            </view>
          </view>
          <view class="form-group">
            <text class="form-label">数量 *</text>
            <input class="form-input" type="number" v-model="form.quantity" placeholder="数量"/>
          </view>
        </view>
        <view class="dialog-footer">
          <view class="btn btn-outline" @click="showAddDialog = false">
            <text class="btn-text">取消</text>
          </view>
          <view class="btn btn-primary" @click="handleAdd">
            <text class="btn-text-white">确认添加</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useCargoStore } from '@/stores/cargo'

const cargoStore = useCargoStore()
const showAddDialog = ref(false)

const form = reactive({
  name: '',
  length: '100',
  width: '80',
  height: '60',
  weight: '50',
  quantity: '1',
})

const stats = computed(() => [
  { label: '货物种类', value: cargoStore.cargoList.length, iconClass: 'i-carbon-list-checked', bgColor: '#dbeafe' },
  { label: '总件数', value: cargoStore.totalPieces, iconClass: 'i-carbon-cube', bgColor: '#d1fae5' },
  { label: '总体积(m³)', value: cargoStore.totalVolume.toFixed(2), iconClass: 'i-carbon-ruler', bgColor: '#cffafe' },
  { label: '总重量(kg)', value: cargoStore.totalWeight.toLocaleString(), iconClass: 'i-carbon-scale', bgColor: '#fef3c7' },
])

function handleAdd() {
  if (!form.name.trim()) {
    uni.showToast({ title: '请输入货物名称', icon: 'none' })
    return
  }
  const length = Number(form.length)
  const width = Number(form.width)
  const height = Number(form.height)
  const weight = Number(form.weight)
  const quantity = Number(form.quantity)

  if (length <= 0 || width <= 0 || height <= 0 || weight <= 0 || quantity < 1) {
    uni.showToast({ title: '请填写正确的数值', icon: 'none' })
    return
  }

  cargoStore.addCargo({
    name: form.name.trim(),
    length, width, height, weight, quantity,
  })
  uni.showToast({ title: `已添加: ${form.name}`, icon: 'success' })
  showAddDialog.value = false
  // 重置表单
  form.name = ''
  form.length = '100'
  form.width = '80'
  form.height = '60'
  form.weight = '50'
  form.quantity = '1'
}

function handleRemove(id: string, name: string) {
  uni.showModal({
    title: '删除货物',
    content: `确定要删除「${name}」吗？`,
    success: (res) => {
      if (res.confirm) {
        cargoStore.removeCargo(id)
        uni.showToast({ title: `已删除: ${name}`, icon: 'none' })
      }
    },
  })
}

function confirmClear() {
  uni.showModal({
    title: '清空货物清单',
    content: '确定要清空所有货物吗？此操作不可撤销。',
    success: (res) => {
      if (res.confirm) {
        cargoStore.clearCargo()
        uni.showToast({ title: '已清空货物清单', icon: 'none' })
      }
    },
  })
}

function loadDemo() {
  cargoStore.loadDemoData()
  uni.showToast({ title: '已加载 8 种演示货物', icon: 'success' })
}

async function handleCalculate() {
  uni.showLoading({ title: '正在计算...' })
  await cargoStore.calculatePlans()
  uni.hideLoading()
  if (cargoStore.loadingPlans.length > 0) {
    uni.showToast({ title: `计算完成，共 ${cargoStore.loadingPlans.length} 种方案`, icon: 'success' })
    setTimeout(() => {
      uni.switchTab({ url: '/pages/result/index' })
    }, 500)
  } else {
    uni.showToast({ title: '未找到合适的装载方案', icon: 'none' })
  }
}
</script>

<style scoped>
.page-container {
  padding: 24rpx;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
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

.header-actions {
  display: flex;
  gap: 12rpx;
}

.btn {
  padding: 14rpx 28rpx;
  border-radius: 14rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
  transition: background 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
  cursor: pointer;
  transform: translateZ(0);
  backface-visibility: hidden;
}

.btn:active {
  transform: scale(0.96);
}

.btn-primary {
  background: linear-gradient(135deg, #2563eb, #4f46e5);
}

.btn-primary:hover {
  background: linear-gradient(135deg, #1d4ed8, #4338ca);
  box-shadow: 0 4rpx 12rpx rgba(37, 99, 235, 0.3);
}

.btn-outline {
  background: #ffffff;
  border: 2rpx solid #cbd5e1;
}

.btn-outline:hover {
  background: #f8fafc;
  border-color: #94a3b8;
}

.btn-danger-outline {
  background: transparent;
  border: 2rpx solid #fca5a5;
}

.btn-danger-outline:hover {
  background: #fef2f2;
  border-color: #f87171;
}

.btn-lg {
  padding: 24rpx 48rpx;
  border-radius: 20rpx;
}

.btn-lg:hover {
  box-shadow: 0 8rpx 24rpx rgba(37, 99, 235, 0.35);
  transform: translateY(-2rpx);
  background: linear-gradient(135deg, #1d4ed8, #4338ca);
}

.btn-text {
  font-size: 26rpx;
  color: #334155;
  font-weight: 500;
  white-space: nowrap;
}

.btn-text-white {
  font-size: 26rpx;
  color: #ffffff;
  font-weight: 500;
  white-space: nowrap;
}

.btn-text-lg {
  font-size: 30rpx;
  white-space: nowrap;
}

.btn-text-danger {
  font-size: 26rpx;
  color: #ef4444;
  font-weight: 500;
  white-space: nowrap;
}

.stats-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-bottom: 24rpx;
}

.stat-card {
  flex: 1;
  min-width: 300rpx;
  background: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;
  display: flex;
  align-items: center;
  gap: 20rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
  border: 2rpx solid #f1f5f9;
  transition: all 0.2s ease;
}

.stat-card:hover {
  transform: translateY(-2rpx);
  box-shadow: 0 6rpx 16rpx rgba(0, 0, 0, 0.08);
}

.stat-icon-wrap {
  width: 72rpx;
  height: 72rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-icon {
  width: 32rpx;
  height: 32rpx;
  color: #2563eb;
}

.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-label {
  font-size: 22rpx;
  color: #94a3b8;
}

.stat-value {
  font-size: 36rpx;
  font-weight: 700;
  color: #1e293b;
}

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

.section-badge {
  font-size: 24rpx;
  color: #94a3b8;
}

.cargo-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.cargo-item {
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding: 20rpx;
  background: #f8fafc;
  border-radius: 14rpx;
  border: 2rpx solid #f1f5f9;
  transition: all 0.2s ease;
}

.cargo-item:hover {
  background: #f1f5f9;
  border-color: #e2e8f0;
}

.cargo-color {
  width: 40rpx;
  height: 40rpx;
  border-radius: 8rpx;
  flex-shrink: 0;
}

.cargo-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}

.cargo-name {
  font-size: 28rpx;
  font-weight: 600;
  color: #1e293b;
}

.cargo-spec {
  font-size: 24rpx;
  color: #64748b;
}

.cargo-volume {
  font-size: 22rpx;
  color: #94a3b8;
}

.cargo-delete {
  padding: 12rpx 20rpx;
  background: #fef2f2;
  border-radius: 10rpx;
  transition: all 0.2s ease;
  cursor: pointer;
}

.cargo-delete:hover {
  background: #fee2e2;
}

.cargo-delete:active {
  transform: scale(0.95);
}

.delete-text {
  font-size: 24rpx;
  color: #ef4444;
  font-weight: 500;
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

.empty-actions {
  display: flex;
  gap: 20rpx;
}

.calc-btn-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 32rpx 0;
}

.clear-btn-wrap {
  display: flex;
  justify-content: center;
  margin-bottom: 48rpx;
}

.compute-source {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  font-size: 22rpx;
  color: #94a3b8;
  margin-top: 12rpx;
}

.compute-source-icon {
  width: 24rpx;
  height: 24rpx;
  color: #94a3b8;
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

.inline-icon-white {
  display: inline-block;
  width: 28rpx;
  height: 28rpx;
  color: #ffffff;
  vertical-align: middle;
  margin-right: 8rpx;
}

/* 弹窗 */
.dialog-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
}

.dialog-content {
  width: 85%;
  max-width: 640rpx;
  background: #ffffff;
  border-radius: 24rpx;
  overflow: hidden;
  box-shadow: 0 20rpx 60rpx rgba(0, 0, 0, 0.15);
  animation: dialogSlideUp 0.3s ease;
}

@keyframes dialogSlideUp {
  from {
    opacity: 0;
    transform: translateY(40rpx) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 36rpx 32rpx 24rpx;
}

.dialog-title {
  font-size: 36rpx;
  font-weight: 700;
  color: #1e293b;
}

.dialog-close {
  width: 56rpx;
  height: 56rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #f1f5f9;
  transition: all 0.2s ease;
  cursor: pointer;
}

.dialog-close:hover {
  background: #e2e8f0;
}

.dialog-close:active {
  transform: scale(0.9);
}

.dialog-close-text {
  font-size: 28rpx;
  color: #64748b;
}

.dialog-body {
  padding: 0 32rpx 32rpx;
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.form-row {
  display: flex;
  gap: 20rpx;
}

.form-half {
  flex: 1;
}

.form-label {
  font-size: 26rpx;
  font-weight: 600;
  color: #334155;
  padding-left: 4rpx;
}

.form-input {
  width: 100%;
  height: 80rpx;
  padding: 0 24rpx;
  border: 2rpx solid #e2e8f0;
  border-radius: 14rpx;
  font-size: 28rpx;
  color: #1e293b !important;
  font-weight: 500;
  background: #f8fafc;
  box-sizing: border-box;
  -webkit-text-fill-color: #1e293b;
  transition: border-color 0.25s ease, background 0.25s ease, box-shadow 0.25s ease;
}

:deep(.uni-input-input) {
  color: #1e293b !important;
  -webkit-text-fill-color: #1e293b !important;
}

.form-input:focus {
  border-color: #2563eb;
  background: #ffffff;
  outline: none;
  box-shadow: 0 0 0 6rpx rgba(37, 99, 235, 0.1);
}

.form-input::-webkit-input-placeholder {
  color: #c0c9d6;
  font-weight: 400;
  -webkit-text-fill-color: #c0c9d6;
}

.form-input::placeholder {
  color: #c0c9d6;
  font-weight: 400;
  -webkit-text-fill-color: #c0c9d6;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 16rpx;
  padding: 24rpx 32rpx;
  border-top: 2rpx solid #f1f5f9;
  background: #fafbfc;
}
</style>
