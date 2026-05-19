/**
 * 3D 装箱算法 — 基于 Extreme Point 策略
 * 共享模块：前端 + 云函数共用
 *
 * 三种车型的差异化处理：
 * 【标准车】整车单空间装载，标准边界检查
 * 【平板车】无顶盖，高度使用 effectiveHeight（标称×1.5），支撑要求更严格（60%）
 * 【二节子车】前后两节独立装载，货物不可跨节放置，中间有连接间隙
 */

// ========== 常量 ==========
const FLATBED_HEIGHT_FACTOR = 1.5
const LARGE_THRESHOLD = 1000000 // 1m³ = 100×100×100 cm³

// ========== 车型数据 ==========

function calcVolume(l, w, h) {
  return Math.round((l * w * h) / 1000000 * 10) / 10
}

const vehicleTypes = [
  { id: 'std-92', name: '92方标准车', category: 'standard', volume: 92, length: 1360, width: 245, height: 270, maxWeight: 30000, description: '92立方米标准厢式货车' },
  { id: 'std-96', name: '96方标准车', category: 'standard', volume: 96, length: 1380, width: 248, height: 280, maxWeight: 31000, description: '96立方米标准厢式货车' },
  { id: 'std-105', name: '105方标准车', category: 'standard', volume: 105, length: 1450, width: 250, height: 290, maxWeight: 33000, description: '105立方米标准厢式货车' },
  { id: 'dbl-120', name: '120方二节子车', category: 'double', volume: 120, length: 1600, width: 250, height: 300, maxWeight: 35000, description: '120立方米二节子车', sections: [{ name: '前节', length: 780, width: 250, height: 300, offsetX: 0 }, { name: '后节', length: 790, width: 250, height: 300, offsetX: 810 }] },
  { id: 'dbl-125', name: '125方二节子车', category: 'double', volume: 125, length: 1650, width: 250, height: 300, maxWeight: 36000, description: '125立方米二节子车', sections: [{ name: '前节', length: 800, width: 250, height: 300, offsetX: 0 }, { name: '后节', length: 820, width: 250, height: 300, offsetX: 830 }] },
  { id: 'dbl-130', name: '130方二节子车', category: 'double', volume: 130, length: 1700, width: 255, height: 300, maxWeight: 37000, description: '130立方米二节子车', sections: [{ name: '前节', length: 820, width: 255, height: 300, offsetX: 0 }, { name: '后节', length: 850, width: 255, height: 300, offsetX: 850 }] },
  { id: 'dbl-135', name: '135方二节子车', category: 'double', volume: 135, length: 1750, width: 255, height: 302, maxWeight: 38000, description: '135立方米二节子车', sections: [{ name: '前节', length: 850, width: 255, height: 302, offsetX: 0 }, { name: '后节', length: 870, width: 255, height: 302, offsetX: 880 }] },
  { id: 'dbl-140', name: '140方二节子车', category: 'double', volume: 140, length: 1800, width: 258, height: 302, maxWeight: 39000, description: '140立方米二节子车', sections: [{ name: '前节', length: 870, width: 258, height: 302, offsetX: 0 }, { name: '后节', length: 900, width: 258, height: 302, offsetX: 900 }] },
  { id: 'dbl-145', name: '145方二节子车', category: 'double', volume: 145, length: 1850, width: 260, height: 302, maxWeight: 40000, description: '145立方米二节子车', sections: [{ name: '前节', length: 900, width: 260, height: 302, offsetX: 0 }, { name: '后节', length: 920, width: 260, height: 302, offsetX: 930 }] },
  { id: 'dbl-150', name: '150方二节子车', category: 'double', volume: 150, length: 1900, width: 260, height: 305, maxWeight: 41000, description: '150立方米二节子车', sections: [{ name: '前节', length: 920, width: 260, height: 305, offsetX: 0 }, { name: '后节', length: 950, width: 260, height: 305, offsetX: 950 }] },
  { id: 'dbl-160', name: '160方二节子车', category: 'double', volume: 160, length: 2000, width: 260, height: 308, maxWeight: 43000, description: '160立方米二节子车', sections: [{ name: '前节', length: 970, width: 260, height: 308, offsetX: 0 }, { name: '后节', length: 1000, width: 260, height: 308, offsetX: 1000 }] },
  { id: 'dbl-165', name: '165方二节子车', category: 'double', volume: 165, length: 2050, width: 262, height: 308, maxWeight: 44000, description: '165立方米二节子车', sections: [{ name: '前节', length: 1000, width: 262, height: 308, offsetX: 0 }, { name: '后节', length: 1020, width: 262, height: 308, offsetX: 1030 }] },
  { id: 'flat-136', name: '13.6米平板车', category: 'flatbed', volume: calcVolume(1360, 245, 260 * FLATBED_HEIGHT_FACTOR), length: 1360, width: 245, height: 260, effectiveHeight: 260 * FLATBED_HEIGHT_FACTOR, maxWeight: 32000, description: '13.6米平板车' },
  { id: 'flat-170', name: '17米平板车', category: 'flatbed', volume: calcVolume(1700, 248, 260 * FLATBED_HEIGHT_FACTOR), length: 1700, width: 248, height: 260, effectiveHeight: 260 * FLATBED_HEIGHT_FACTOR, maxWeight: 35000, description: '17米平板车' },
]

// ========== 基础几何检查 ==========

function overlaps(a, b) {
  return (
    a.x < b.x + b.l && a.x + a.l > b.x &&
    a.y < b.y + b.h && a.y + a.h > b.y &&
    a.z < b.z + b.w && a.z + a.w > b.z
  )
}

function inBounds(p, vl, vw, vh) {
  return (
    p.x >= 0 && p.x + p.l <= vl + 0.5 &&
    p.z >= 0 && p.z + p.w <= vw + 0.5 &&
    p.y >= 0 && p.y + p.h <= vh + 0.5
  )
}

function hasCollision(p, placed) {
  for (const existing of placed) {
    if (overlaps(p, existing)) return true
  }
  return false
}

function hasSupport(p, placed, supportThreshold) {
  if (p.y < 0.5) return true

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

function expandCargo(cargoList) {
  const expanded = []
  for (const item of cargoList) {
    for (let i = 0; i < item.quantity; i++) {
      expanded.push({ ...item, quantity: 1, id: `${item.id}-${i}` })
    }
  }
  expanded.sort((a, b) => {
    return (b.length * b.width * b.height) - (a.length * a.width * a.height)
  })
  return expanded
}

function getOrientations(cargo, isFlatbed) {
  const { length: cl, width: cw, height: ch } = cargo
  const seen = new Set()
  const orientations = []

  let candidates

  if (isFlatbed) {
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

function generatePoints(placed, vl, vw) {
  const points = [{ x: 0, y: 0, z: 0 }]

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

  const seen = new Set()
  return points.filter((pt) => {
    if (pt.x > vl || pt.z > vw || pt.x < 0 || pt.y < 0 || pt.z < 0) return false
    const key = `${pt.x.toFixed(1)}-${pt.y.toFixed(1)}-${pt.z.toFixed(1)}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function pointScore(pt, isFlatbed) {
  if (isFlatbed) {
    return pt.y * 1000000 + pt.x * 1000 + Math.abs(pt.z) * 0.5
  }
  return pt.y * 1000000 + pt.x * 1000 + pt.z
}

// ========== 单空间装载 ==========

function loadIntoSpace(space, cargoItems, options = {}) {
  const { shouldStop, maxItems } = options
  const result = []
  const placements = []
  const remaining = []
  let totalWeight = 0

  const { length: vl, width: vw, height: vh, isFlatbed, offsetX } = space
  const supportThreshold = isFlatbed ? 0.6 : 0.5

  for (const cargo of cargoItems) {
    if (shouldStop && shouldStop()) {
      remaining.push(cargo)
      continue
    }
    if (maxItems && result.length >= maxItems) {
      remaining.push(cargo)
      continue
    }

    const orientations = getOrientations(cargo, isFlatbed)
    const points = generatePoints(placements, vl, vw)
    points.sort((a, b) => pointScore(a, isFlatbed) - pointScore(b, isFlatbed))

    let bestPlacement = null
    let bestOrient = null
    let bestScore = Infinity

    for (const pt of points) {
      for (const orient of orientations) {
        const candidate = {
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

// ========== 二节子车分节装载 ==========

function loadDoubleVehicle(vehicle, expanded, options = {}) {
  const sections = vehicle.sections
  const sec0 = sections[0]
  const sec1 = sections[1]

  const maxSectionLength = Math.max(sec0.length, sec1.length)
  for (const cargo of expanded) {
    const minDim = Math.min(cargo.length, cargo.width, cargo.height)
    if (minDim > maxSectionLength) return null
  }

  const space0 = {
    length: sec0.length,
    width: sec0.width,
    height: sec0.height,
    isFlatbed: false,
    offsetX: sec0.offsetX,
  }

  const space1 = {
    length: sec1.length,
    width: sec1.width,
    height: sec1.height,
    isFlatbed: false,
    offsetX: sec1.offsetX,
  }

  const largeItems = []
  const smallItems = []

  for (const cargo of expanded) {
    const vol = cargo.length * cargo.width * cargo.height
    if (vol >= LARGE_THRESHOLD) {
      largeItems.push(cargo)
    } else {
      smallItems.push(cargo)
    }
  }

  const { placed: placedLargeInSec1, remaining: largeRemaining1 } = loadIntoSpace(space1, largeItems, options)
  const { placed: placedLargeInSec0, remaining: largeRemaining0 } = loadIntoSpace(space0, largeRemaining1, options)

  if (largeRemaining0.length > 0) return null

  const { placed: placedSmallInSec0, remaining: smallRemaining0 } = loadIntoSpace(space0, smallItems, options)
  const { placed: placedSmallInSec1, remaining: smallRemaining1 } = loadIntoSpace(space1, smallRemaining0, options)

  if (smallRemaining1.length > 0) return null

  return [
    ...placedLargeInSec0,
    ...placedLargeInSec1,
    ...placedSmallInSec0,
    ...placedSmallInSec1,
  ]
}

// ========== 整车装载 ==========

function tryLoadVehicle(vehicle, cargoList, options = {}) {
  const isFlatbed = vehicle.category === 'flatbed'
  const isDouble = vehicle.category === 'double'
  const expanded = expandCargo(cargoList)

  if (options.maxItems && expanded.length > options.maxItems) return null

  if (isFlatbed) {
    expanded.sort((a, b) => {
      const maxDimA = Math.max(a.length, a.width, a.height)
      const maxDimB = Math.max(b.length, b.width, b.height)
      if (maxDimA > vehicle.width && maxDimB <= vehicle.width) return -1
      if (maxDimB > vehicle.width && maxDimA <= vehicle.width) return 1
      return (b.length * b.width * b.height) - (a.length * a.width * a.height)
    })
  }

  const totalWeight = expanded.reduce((sum, c) => sum + c.weight, 0)
  if (totalWeight > vehicle.maxWeight) return null

  if (isDouble && vehicle.sections && vehicle.sections.length >= 2) {
    return loadDoubleVehicle(vehicle, expanded, options)
  }

  const effectiveHeight = isFlatbed
    ? (vehicle.effectiveHeight || vehicle.height * 1.5)
    : vehicle.height

  const space = {
    length: vehicle.length,
    width: vehicle.width,
    height: effectiveHeight,
    isFlatbed,
    offsetX: 0,
  }

  const { placed, remaining } = loadIntoSpace(space, expanded, options)

  if (remaining.length > 0) return null
  return placed
}

// ========== 评分 ==========

function scorePlan(plan) {
  const isFlatbed = plan.vehicle.category === 'flatbed'
  const isDouble = plan.vehicle.category === 'double'
  const maxVolume = Math.max(...vehicleTypes.map(v => v.volume))

  if (isFlatbed) {
    const lengthUsed = plan.placements.reduce((max, p) => Math.max(max, p.x + p.actualLength), 0)
    const lengthUtilization = lengthUsed / plan.vehicle.length
    return (
      plan.volumeUtilization * 0.35 +
      plan.weightUtilization * 0.15 +
      lengthUtilization * 0.3 +
      (1 - plan.vehicle.volume / maxVolume) * 0.2
    )
  }

  if (isDouble && plan.vehicle.sections) {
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

    const balance = 1 - Math.abs(sec0Util - sec1Util)

    return (
      plan.volumeUtilization * 0.45 +
      plan.weightUtilization * 0.15 +
      balance * 0.15 +
      (1 - plan.vehicle.volume / maxVolume) * 0.25
    )
  }

  return (
    plan.volumeUtilization * 0.6 +
    plan.weightUtilization * 0.15 +
    (1 - plan.vehicle.volume / maxVolume) * 0.25
  )
}

// ========== 主入口 ==========

function generateLoadingPlans(cargoList, options = {}) {
  const plans = []

  const totalCargoVolume = cargoList.reduce((sum, item) => {
    return sum + (item.length * item.width * item.height * item.quantity) / 1000000
  }, 0)

  const totalCargoWeight = cargoList.reduce((sum, item) => {
    return sum + item.weight * item.quantity
  }, 0)

  for (const vehicle of vehicleTypes) {
    if (options.shouldStop && options.shouldStop()) break
    if (vehicle.maxWeight < totalCargoWeight) continue
    if (vehicle.volume < totalCargoVolume * 0.4) continue

    const placements = tryLoadVehicle(vehicle, cargoList, options)
    if (placements && placements.length === expandCargo(cargoList).length) {
      const usedVolume = placements.reduce((sum, p) => {
        return sum + (p.actualLength * p.actualWidth * p.actualHeight) / 1000000
      }, 0)

      const usedWeight = placements.reduce((sum, p) => sum + p.cargo.weight, 0)

      const plan = {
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

// ========== 导出 ==========

const loadingAlgorithm = {
  vehicleTypes,
  FLATBED_HEIGHT_FACTOR,
  LARGE_THRESHOLD,
  overlaps,
  inBounds,
  hasCollision,
  hasSupport,
  expandCargo,
  getOrientations,
  generatePoints,
  pointScore,
  loadIntoSpace,
  loadDoubleVehicle,
  tryLoadVehicle,
  scorePlan,
  generateLoadingPlans,
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = loadingAlgorithm
}

if (typeof window !== 'undefined') {
  window.loadingAlgorithm = loadingAlgorithm
}

export default loadingAlgorithm
export {
  vehicleTypes,
  FLATBED_HEIGHT_FACTOR,
  LARGE_THRESHOLD,
  overlaps,
  inBounds,
  hasCollision,
  hasSupport,
  expandCargo,
  getOrientations,
  generatePoints,
  pointScore,
  loadIntoSpace,
  loadDoubleVehicle,
  tryLoadVehicle,
  scorePlan,
  generateLoadingPlans,
}
