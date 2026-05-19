import type { VehicleType } from '@/types'
import { VehicleCategoryLabel } from '@/types'
import { vehicleTypes as sharedVehicleTypes } from '@shared/loadingAlgorithm'

/**
 * 平板车有效装载高度倍率（无顶盖，允许超高 50%）
 * 实际可用高度 = 标称高度 × FLATBED_HEIGHT_FACTOR
 */
export const FLATBED_HEIGHT_FACTOR = 1.5

/**
 * 二节子车中间连接间隙 (cm)
 * 前后节之间的铰接/连接区域，不可放置货物
 */
export const DOUBLE_GAP = 30

/** 所有车型数据（来自 shared 模块，单一数据源） */
export const vehicleTypes: VehicleType[] = sharedVehicleTypes as VehicleType[]

/** 按类别获取车型 */
export function getVehiclesByCategory(category: VehicleType['category']): VehicleType[] {
  return vehicleTypes.filter(v => v.category === category)
}

/** 获取类别中文名 */
export function getCategoryLabel(category: VehicleType['category']): string {
  return VehicleCategoryLabel[category]
}

/** 随机颜色池 */
export const CARGO_COLORS = [
  '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6',
  '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1',
  '#14b8a6', '#e11d48', '#a855f7', '#0ea5e9', '#65a30d',
]
