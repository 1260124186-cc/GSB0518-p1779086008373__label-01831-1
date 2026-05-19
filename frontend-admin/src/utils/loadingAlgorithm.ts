import type { CargoItem, LoadingPlan } from '@/types'
import { generateLoadingPlans as sharedGenerateLoadingPlans } from '@shared/loadingAlgorithm'

/**
 * 3D 装箱算法 — 基于 Extreme Point 策略
 * 核心算法与车型数据在 shared/loadingAlgorithm.js 中维护
 *
 * 三种车型的差异化处理：
 * 【标准车】整车单空间装载，标准边界检查
 * 【平板车】无顶盖，高度使用 effectiveHeight（标称×1.5），支撑要求更严格（60%）
 * 【二节子车】前后两节独立装载，货物不可跨节放置，中间有连接间隙
 */

/** 生成所有可行的装载方案 */
export function generateLoadingPlans(cargoList: CargoItem[]): LoadingPlan[] {
  const result = sharedGenerateLoadingPlans(cargoList)
  return result.plans as LoadingPlan[]
}
