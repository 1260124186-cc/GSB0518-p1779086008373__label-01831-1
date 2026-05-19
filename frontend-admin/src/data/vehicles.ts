import type { VehicleType } from '@/types'
import { VehicleCategoryLabel } from '@/types'

/**
 * 平板车有效装载高度倍率（无顶盖，允许超高 50%）
 * 实际可用高度 = 标称高度 × FLATBED_HEIGHT_FACTOR
 */
const FLATBED_HEIGHT_FACTOR = 1.5

/**
 * 二节子车中间连接间隙 (cm)
 * 前后节之间的铰接/连接区域，不可放置货物
 */
const DOUBLE_GAP = 30

/** 根据尺寸计算体积 (立方米) */
function calcVolume(l: number, w: number, h: number): number {
  return Math.round((l * w * h) / 1000000 * 10) / 10
}

/** 所有车型数据 */
export const vehicleTypes: VehicleType[] = [
  // ===== 标准车型 =====
  {
    id: 'std-92',
    name: '92方标准车',
    category: 'standard',
    volume: 92,
    length: 1360,
    width: 245,
    height: 270,
    maxWeight: 30000,
    description: '92立方米标准厢式货车',
  },
  {
    id: 'std-96',
    name: '96方标准车',
    category: 'standard',
    volume: 96,
    length: 1380,
    width: 248,
    height: 280,
    maxWeight: 31000,
    description: '96立方米标准厢式货车',
  },
  {
    id: 'std-105',
    name: '105方标准车',
    category: 'standard',
    volume: 105,
    length: 1450,
    width: 250,
    height: 290,
    maxWeight: 33000,
    description: '105立方米标准厢式货车',
  },
  // ===== 二节子车（含前后节信息） =====
  {
    id: 'dbl-120',
    name: '120方二节子车',
    category: 'double',
    volume: 120,
    length: 1600,
    width: 250,
    height: 300,
    maxWeight: 35000,
    description: '120立方米二节子车（前节7.8m + 后节7.9m）',
    sections: [
      { name: '前节', length: 780, width: 250, height: 300, offsetX: 0 },
      { name: '后节', length: 790, width: 250, height: 300, offsetX: 810 },
    ],
  },
  {
    id: 'dbl-125',
    name: '125方二节子车',
    category: 'double',
    volume: 125,
    length: 1650,
    width: 250,
    height: 300,
    maxWeight: 36000,
    description: '125立方米二节子车（前节8.0m + 后节8.2m）',
    sections: [
      { name: '前节', length: 800, width: 250, height: 300, offsetX: 0 },
      { name: '后节', length: 820, width: 250, height: 300, offsetX: 830 },
    ],
  },
  {
    id: 'dbl-130',
    name: '130方二节子车',
    category: 'double',
    volume: 130,
    length: 1700,
    width: 255,
    height: 300,
    maxWeight: 37000,
    description: '130立方米二节子车（前节8.2m + 后节8.5m）',
    sections: [
      { name: '前节', length: 820, width: 255, height: 300, offsetX: 0 },
      { name: '后节', length: 850, width: 255, height: 300, offsetX: 850 },
    ],
  },
  {
    id: 'dbl-135',
    name: '135方二节子车',
    category: 'double',
    volume: 135,
    length: 1750,
    width: 255,
    height: 302,
    maxWeight: 38000,
    description: '135立方米二节子车（前节8.5m + 后节8.7m）',
    sections: [
      { name: '前节', length: 850, width: 255, height: 302, offsetX: 0 },
      { name: '后节', length: 870, width: 255, height: 302, offsetX: 880 },
    ],
  },
  {
    id: 'dbl-140',
    name: '140方二节子车',
    category: 'double',
    volume: 140,
    length: 1800,
    width: 258,
    height: 302,
    maxWeight: 39000,
    description: '140立方米二节子车（前节8.7m + 后节9.0m）',
    sections: [
      { name: '前节', length: 870, width: 258, height: 302, offsetX: 0 },
      { name: '后节', length: 900, width: 258, height: 302, offsetX: 900 },
    ],
  },
  {
    id: 'dbl-145',
    name: '145方二节子车',
    category: 'double',
    volume: 145,
    length: 1850,
    width: 260,
    height: 302,
    maxWeight: 40000,
    description: '145立方米二节子车（前节9.0m + 后节9.2m）',
    sections: [
      { name: '前节', length: 900, width: 260, height: 302, offsetX: 0 },
      { name: '后节', length: 920, width: 260, height: 302, offsetX: 930 },
    ],
  },
  {
    id: 'dbl-150',
    name: '150方二节子车',
    category: 'double',
    volume: 150,
    length: 1900,
    width: 260,
    height: 305,
    maxWeight: 41000,
    description: '150立方米二节子车（前节9.2m + 后节9.5m）',
    sections: [
      { name: '前节', length: 920, width: 260, height: 305, offsetX: 0 },
      { name: '后节', length: 950, width: 260, height: 305, offsetX: 950 },
    ],
  },
  {
    id: 'dbl-160',
    name: '160方二节子车',
    category: 'double',
    volume: 160,
    length: 2000,
    width: 260,
    height: 308,
    maxWeight: 43000,
    description: '160立方米二节子车（前节9.7m + 后节10.0m）',
    sections: [
      { name: '前节', length: 970, width: 260, height: 308, offsetX: 0 },
      { name: '后节', length: 1000, width: 260, height: 308, offsetX: 1000 },
    ],
  },
  {
    id: 'dbl-165',
    name: '165方二节子车',
    category: 'double',
    volume: 165,
    length: 2050,
    width: 262,
    height: 308,
    maxWeight: 44000,
    description: '165立方米二节子车（前节10.0m + 后节10.2m）',
    sections: [
      { name: '前节', length: 1000, width: 262, height: 308, offsetX: 0 },
      { name: '后节', length: 1020, width: 262, height: 308, offsetX: 1030 },
    ],
  },
  // ===== 平板车（体积根据尺寸动态计算） =====
  {
    id: 'flat-136',
    name: '13.6米平板车',
    category: 'flatbed',
    // 动态体积 = 长 × 宽 × 有效高度(标称高度×1.5)
    volume: calcVolume(1360, 245, 260 * FLATBED_HEIGHT_FACTOR),
    length: 1360,
    width: 245,
    height: 260,
    effectiveHeight: 260 * FLATBED_HEIGHT_FACTOR,
    maxWeight: 32000,
    description: `13.6米平板车（有效装载高度${260 * FLATBED_HEIGHT_FACTOR / 100}m）`,
  },
  {
    id: 'flat-170',
    name: '17米平板车',
    category: 'flatbed',
    volume: calcVolume(1700, 248, 260 * FLATBED_HEIGHT_FACTOR),
    length: 1700,
    width: 248,
    height: 260,
    effectiveHeight: 260 * FLATBED_HEIGHT_FACTOR,
    maxWeight: 35000,
    description: `17米平板车（有效装载高度${260 * FLATBED_HEIGHT_FACTOR / 100}m）`,
  },
]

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
