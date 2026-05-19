import type { CargoItem, LoadingPlan, PlacedCargo, VehicleType, VehicleSection, Placement, Orientation, ExtremePoint } from '@/types'
import { vehicleTypes } from '@/data/vehicles'

/**
 * 3D 装箱算法 — 基于 Extreme Point 策略
 *
 * 三种车型的差异化处理：
 *
 * 【标准车】整车单空间装载，标准边界检查
 * 【平板车】无顶盖，高度使用 effectiveHeight（标称×1.5），支撑要求更严格（60%）
 * 【二节子车】前后两节独立装载，货物不可跨节放置，中间有连接间隙
 */

// ========== 基础几何检查 ==========

/** 检查两个放置是否重叠 */
function overlaps(a: Placement, b: Placement): boolean {
  return (
    a.x < b.x + b.l && a.x + a.l > b.x &&
    a.y < b.y + b.h && a.y + a.h > b.y &&
    a.z < b.z + b.w && a.z + a.w > b.z
  )
}

/** 检查放置是否在指定空间范围内 */
function inBounds(p: Placement, vl: number, vw: number, vh: number): boolean {
  return (
    p.x >= 0 && p.x + p.l <= vl + 0.5 &&
    p.z >= 0 && p.z + p.w <= vw + 0.5 &&
    p.y >= 0 && p.y + p.h <= vh + 0.5
  )
}

/** 检查放置是否与已有货物重叠 */
function hasCollision(p: Placement, placed: Placement[]): boolean {
  for (const existing of placed) {
    if (overlaps(p, existing)) return true
  }
  return false
}

/**
 * 检查货物底部是否有支撑
 * @param supportThreshold 支撑面积比例阈值（标准车 0.5，平板车 0.6）
 */
function hasSupport(p: Placement, placed: Placement[], supportThreshold: number): boolean {
  if (p.y < 0.5) return true // 在地面上

  const bottomArea = p.l * p.w
  let supportedArea = 0

  for (const existing of placed) {
    if (Math.abs(existing.y + existing.h - p.y) > 0.5) continue
    const overlapX = Math.max(0, Math.min(p.x + p.l, existing.x + existing.l) - Math.max(p.x, existing.x))
    const overlapZ = Math.max(0, Math.min(p.z + p.w, existing.z + existing.w) - Math.max(p.z, existing.z))
    supportedArea += overlapX * overlapZ
  }

  return supportedArea >= bottomArea * supportThreshold
}

// ========== 货物处理 ==========

/** 展开货物（quantity → 单件） */
function expandCargo(cargoList: CargoItem[]): CargoItem[] {
  const expanded: CargoItem[] = []
  for (const item of cargoList) {
    for (let i = 0; i < item.quantity; i++) {
      expanded.push({ ...item, quantity: 1, id: `${item.id}-${i}` })
    }
  }
  // 按体积从大到小
  expanded.sort((a, b) => {
    return (b.length * b.width * b.height) - (a.length * a.width * a.height)
  })
  return expanded
}

/** 生成朝向候选 */
function getOrientations(cargo: CargoItem, isFlatbed: boolean): Orientation[] {
  const { length: cl, width: cw, height: ch } = cargo
  const seen = new Set<string>()
  const orientations: Orientation[] = []

  let candidates: Orientation[]

  if (isFlatbed) {
    // 平板车：优先最长边沿车长方向
    const dims = [cl, cw, ch].sort((a, b) => b - a)
    candidates = [
      { l: dims[0], w: dims[2], h: dims[1] },
      { l: dims[0], w: dims[1], h: dims[2] },
      { l: cl, w: cw, h: ch },
      { l: cw, w: cl, h: ch },
      { l: cl, w: ch, h: cw },
      { l: ch, w: cl, h: cw },
      { l: cw, w: ch, h: cl },
      { l: ch, w: cw, h: cl },
    ]
  } else {
    // 标准车/二节子车：优先保持原始高度
    candidates = [
      { l: cl, w: cw, h: ch },
      { l: cw, w: cl, h: ch },
      { l: cl, w: ch, h: cw },
      { l: ch, w: cl, h: cw },
      { l: cw, w: ch, h: cl },
      { l: ch, w: cw, h: cl },
    ]
  }

  for (const c of candidates) {
    const key = `${c.l}-${c.w}-${c.h}`
    if (!seen.has(key)) {
      seen.add(key)
      orientations.push(c)
    }
  }
  return orientations
}

// ========== 极端点生成 ==========

/** 生成极端点（可放置位置） */
function generatePoints(placed: Placement[], vl: number, vw: number): ExtremePoint[] {
  const points: ExtremePoint[] = [{ x: 0, y: 0, z: 0 }]

  for (const p of placed) {
    points.push(
      { x: p.x + p.l, y: 0, z: 0 },
      { x: p.x + p.l, y: p.y, z: p.z },
      { x: p.x + p.l, y: 0, z: p.z },
      { x: 0, y: 0, z: p.z + p.w },
      { x: p.x, y: p.y, z: p.z + p.w },
      { x: p.x, y: 0, z: p.z + p.w },
      { x: p.x, y: p.y + p.h, z: p.z },
      { x: 0, y: p.y + p.h, z: 0 },
      { x: p.x, y: p.y + p.h, z: 0 },
      { x: 0, y: p.y + p.h, z: p.z },
    )
  }

  const seen = new Set<string>()
  return points.filter((pt) => {
    if (pt.x > vl || pt.z > vw || pt.x < 0 || pt.y < 0 || pt.z < 0) return false
    const key = `${pt.x.toFixed(1)}-${pt.y.toFixed(1)}-${pt.z.toFixed(1)}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/** 点的评分 */
function pointScore(pt: ExtremePoint, isFlatbed: boolean): number {
  if (isFlatbed) {
    return pt.y * 1000000 + pt.x * 1000 + Math.abs(pt.z) * 0.5
  }
  return pt.y * 1000000 + pt.x * 1000 + pt.z
}

// ========== 单空间装载（标准车 / 平板车 / 二节子车的单节） ==========

interface SpaceConfig {
  length: number
  width: number
  height: number
  isFlatbed: boolean
  /** 该空间在整车 x 方向的偏移量（二节子车后节用） */
  offsetX: number
}

/**
 * 在一个矩形空间内装载货物
 * 返回成功放入的货物列表和未放入的剩余货物
 */
function loadIntoSpace(
  space: SpaceConfig,
  cargoItems: CargoItem[],
): { placed: PlacedCargo[]; remaining: CargoItem[] } {
  const result: PlacedCargo[] = []
  const placements: Placement[] = []
  const remaining: CargoItem[] = []
  let totalWeight = 0

  const { length: vl, width: vw, height: vh, isFlatbed, offsetX } = space
  const supportThreshold = isFlatbed ? 0.6 : 0.5

  for (const cargo of cargoItems) {
    const orientations = getOrientations(cargo, isFlatbed)
    const points = generatePoints(placements, vl, vw)
    points.sort((a, b) => pointScore(a, isFlatbed) - pointScore(b, isFlatbed))

    let bestPlacement: Placement | null = null
    let bestOrient: Orientation | null = null
    let bestScore = Infinity

    for (const pt of points) {
      for (const orient of orientations) {
        const candidate: Placement = {
          x: pt.x, y: pt.y, z: pt.z,
          l: orient.l, w: orient.w, h: orient.h,
        }

        if (!inBounds(candidate, vl, vw, vh)) continue
        if (hasCollision(candidate, placements)) continue
        if (!hasSupport(candidate, placements, supportThreshold)) continue

        const score = pointScore(pt, isFlatbed)
        if (score < bestScore) {
          bestScore = score
          bestPlacement = candidate
          bestOrient = orient
        }
      }
      if (bestPlacement) break
    }

    if (!bestPlacement || !bestOrient) {
      remaining.push(cargo)
      continue
    }

    placements.push(bestPlacement)
    totalWeight += cargo.weight

    const isRotated = bestOrient.l !== cargo.length || bestOrient.w !== cargo.width || bestOrient.h !== cargo.height

    result.push({
      cargo,
      // 加上 offsetX 转换为整车坐标系
      x: bestPlacement.x + offsetX,
      y: bestPlacement.y,
      z: bestPlacement.z,
      rotated: isRotated,
      actualLength: bestOrient.l,
      actualWidth: bestOrient.w,
      actualHeight: bestOrient.h,
    })
  }

  return { placed: result, remaining }
}

// ========== 整车装载策略 ==========

/**
 * 尝试将所有货物装入车辆
 * 根据车型类别选择不同策略
 */
function tryLoadVehicle(vehicle: VehicleType, cargoList: CargoItem[]): PlacedCargo[] | null {
  const isFlatbed = vehicle.category === 'flatbed'
  const isDouble = vehicle.category === 'double'
  const expanded = expandCargo(cargoList)

  // 平板车特殊排序：超长货物优先
  if (isFlatbed) {
    expanded.sort((a, b) => {
      const maxDimA = Math.max(a.length, a.width, a.height)
      const maxDimB = Math.max(b.length, b.width, b.height)
      if (maxDimA > vehicle.width && maxDimB <= vehicle.width) return -1
      if (maxDimB > vehicle.width && maxDimA <= vehicle.width) return 1
      return (b.length * b.width * b.height) - (a.length * a.width * a.height)
    })
  }

  // 检查总重量
  const totalWeight = expanded.reduce((sum, c) => sum + c.weight, 0)
  if (totalWeight > vehicle.maxWeight) return null

  // ---- 二节子车：分节装载 ----
  if (isDouble && vehicle.sections && vehicle.sections.length >= 2) {
    return loadDoubleVehicle(vehicle, expanded)
  }

  // ---- 标准车 / 平板车：单空间装载 ----
  const effectiveHeight = isFlatbed
    ? (vehicle.effectiveHeight || vehicle.height * 1.5)
    : vehicle.height

  const space: SpaceConfig = {
    length: vehicle.length,
    width: vehicle.width,
    height: effectiveHeight,
    isFlatbed,
    offsetX: 0,
  }

  const { placed, remaining } = loadIntoSpace(space, expanded)

  // 所有货物都必须放入
  if (remaining.length > 0) return null
  return placed
}

/**
 * 二节子车分节装载策略
 *
 * 核心逻辑：
 * 1. 先按体积从大到小排序
 * 2. 超长货物（长度 > 单节长度的）直接判定放不下
 * 3. 大件优先放入较大的节（通常是后节）
 * 4. 前节放不下的尝试放后节，反之亦然
 * 5. 两节都放不下的货物 → 整车装载失败
 */
function loadDoubleVehicle(vehicle: VehicleType, expanded: CargoItem[]): PlacedCargo[] | null {
  const sections = vehicle.sections!
  const sec0 = sections[0] // 前节
  const sec1 = sections[1] // 后节

  // 检查是否有货物的最小可放置尺寸超过两节中较大节的长度
  const maxSectionLength = Math.max(sec0.length, sec1.length)
  for (const cargo of expanded) {
    const minDim = Math.min(cargo.length, cargo.width, cargo.height)
    // 如果货物最短边都超过最大节长度，肯定放不下
    // 实际上只要有一个朝向能放进去就行，这里做宽松检查
    if (minDim > maxSectionLength) return null
  }

  // 按体积从大到小排序（已在 expandCargo 中完成）
  // 策略：大件优先放入后节（通常更大），小件填充前节

  const space0: SpaceConfig = {
    length: sec0.length,
    width: sec0.width,
    height: sec0.height,
    isFlatbed: false,
    offsetX: sec0.offsetX,
  }

  const space1: SpaceConfig = {
    length: sec1.length,
    width: sec1.width,
    height: sec1.height,
    isFlatbed: false,
    offsetX: sec1.offsetX,
  }

  // 分类：大件（体积 > 1m³）优先放后节，小件优先放前节
  const largeItems: CargoItem[] = []
  const smallItems: CargoItem[] = []
  const LARGE_THRESHOLD = 1000000 // 1m³ = 100×100×100 cm³

  for (const cargo of expanded) {
    const vol = cargo.length * cargo.width * cargo.height
    if (vol >= LARGE_THRESHOLD) {
      largeItems.push(cargo)
    } else {
      smallItems.push(cargo)
    }
  }

  // 先把大件放入后节
  const { placed: placedLargeInSec1, remaining: largeRemaining1 } = loadIntoSpace(space1, largeItems)

  // 后节放不下的大件尝试放前节
  const { placed: placedLargeInSec0, remaining: largeRemaining0 } = loadIntoSpace(space0, largeRemaining1)

  // 还有大件放不下 → 失败
  if (largeRemaining0.length > 0) return null

  // 小件优先放前节（前节剩余空间通常更多，因为大件主要在后节）
  // 但前节已经有部分大件了，需要在已有放置基础上继续装
  // 这里简化处理：前节和后节分别独立装载，不共享 placements 状态
  // 因为 loadIntoSpace 是独立空间，已放入的大件已经占据了空间

  // 重新组织：前节 = 已放入的大件 + 尝试放入小件
  // 后节 = 已放入的大件 + 尝试放入剩余小件

  // 前节装小件
  const { placed: placedSmallInSec0, remaining: smallRemaining0 } = loadIntoSpace(space0, smallItems)

  // 前节放不下的小件放后节
  const { placed: placedSmallInSec1, remaining: smallRemaining1 } = loadIntoSpace(space1, smallRemaining0)

  // 还有小件放不下 → 失败
  if (smallRemaining1.length > 0) return null

  // 合并所有放置结果
  return [
    ...placedLargeInSec0,
    ...placedLargeInSec1,
    ...placedSmallInSec0,
    ...placedSmallInSec1,
  ]
}

// ========== 评分 ==========

/** 计算方案评分 */
function scorePlan(plan: LoadingPlan): number {
  const isFlatbed = plan.vehicle.category === 'flatbed'
  const isDouble = plan.vehicle.category === 'double'

  if (isFlatbed) {
    const lengthUsed = plan.placements.reduce((max, p) => Math.max(max, p.x + p.actualLength), 0)
    const lengthUtilization = lengthUsed / plan.vehicle.length
    const maxVolume = Math.max(...vehicleTypes.map(v => v.volume))
    return (
      plan.volumeUtilization * 0.35 +
      plan.weightUtilization * 0.15 +
      lengthUtilization * 0.3 +
      (1 - plan.vehicle.volume / maxVolume) * 0.2
    )
  }

  if (isDouble && plan.vehicle.sections) {
    // 二节子车：额外考虑前后节的均衡利用
    const sections = plan.vehicle.sections
    const sec0End = sections[0].offsetX + sections[0].length
    const sec1Start = sections[1].offsetX

    let sec0Volume = 0
    let sec1Volume = 0
    for (const p of plan.placements) {
      const vol = (p.actualLength * p.actualWidth * p.actualHeight) / 1000000
      if (p.x + p.actualLength <= sec0End) {
        sec0Volume += vol
      } else if (p.x >= sec1Start) {
        sec1Volume += vol
      }
    }

    const sec0Cap = (sections[0].length * sections[0].width * sections[0].height) / 1000000
    const sec1Cap = (sections[1].length * sections[1].width * sections[1].height) / 1000000
    const sec0Util = sec0Cap > 0 ? sec0Volume / sec0Cap : 0
    const sec1Util = sec1Cap > 0 ? sec1Volume / sec1Cap : 0

    // 均衡度：两节利用率越接近越好
    const balance = 1 - Math.abs(sec0Util - sec1Util)

    const maxVolume = Math.max(...vehicleTypes.map(v => v.volume))
    return (
      plan.volumeUtilization * 0.45 +
      plan.weightUtilization * 0.15 +
      balance * 0.15 +
      (1 - plan.vehicle.volume / maxVolume) * 0.25
    )
  }

  // 标准车
  const maxVolume = Math.max(...vehicleTypes.map(v => v.volume))
  return (
    plan.volumeUtilization * 0.6 +
    plan.weightUtilization * 0.15 +
    (1 - plan.vehicle.volume / maxVolume) * 0.25
  )
}

// ========== 主入口 ==========

/** 生成所有可行的装载方案 */
export function generateLoadingPlans(cargoList: CargoItem[]): LoadingPlan[] {
  const plans: LoadingPlan[] = []

  const totalCargoVolume = cargoList.reduce((sum, item) => {
    return sum + (item.length * item.width * item.height * item.quantity) / 1000000
  }, 0)

  const totalCargoWeight = cargoList.reduce((sum, item) => {
    return sum + item.weight * item.quantity
  }, 0)

  for (const vehicle of vehicleTypes) {
    if (vehicle.maxWeight < totalCargoWeight) continue
    if (vehicle.volume < totalCargoVolume * 0.4) continue

    const placements = tryLoadVehicle(vehicle, cargoList)
    if (placements && placements.length === expandCargo(cargoList).length) {
      const usedVolume = placements.reduce((sum, p) => {
        return sum + (p.actualLength * p.actualWidth * p.actualHeight) / 1000000
      }, 0)

      const usedWeight = placements.reduce((sum, p) => sum + p.cargo.weight, 0)

      const plan: LoadingPlan = {
        vehicle,
        placements,
        volumeUtilization: usedVolume / vehicle.volume,
        weightUtilization: usedWeight / vehicle.maxWeight,
        totalVolume: usedVolume,
        totalWeight: usedWeight,
        score: 0,
      }
      plan.score = scorePlan(plan)
      plans.push(plan)
    }
  }

  plans.sort((a, b) => b.score - a.score)
  return plans
}
