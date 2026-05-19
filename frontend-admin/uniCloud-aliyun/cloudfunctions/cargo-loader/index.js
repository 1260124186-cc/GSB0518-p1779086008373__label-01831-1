'use strict'

/**
 * uniCloud 云函数 - 智能配载计算
 * 完整的服务端装箱算法 + CRUD + 输入校验 + 超时保护
 *
 * 三种车型差异化处理：
 * 【标准车】整车单空间装载
 * 【平板车】无顶盖，高度使用 effectiveHeight，支撑 60%
 * 【二节子车】前后两节独立装载，货物不可跨节
 */

const db = uniCloud.database()

// ========== 常量 ==========
const MAX_CARGO_TYPES = 50
const MAX_EXPANDED_ITEMS = 500
const COMPUTE_TIMEOUT_MS = 8000
const MAX_DIMENSION = 50000
const MAX_WEIGHT = 100000
const FLATBED_HEIGHT_FACTOR = 1.5
const LARGE_THRESHOLD = 1000000 // 1m³ = 100×100×100 cm³

// ========== 车型数据（含分节 + 动态体积） ==========

function calcVolume(l, w, h) {
  return Math.round((l * w * h) / 1000000 * 10) / 10
}

const vehicleTypes = [
  { id: 'std-92', name: '92方标准车', category: 'standard', volume: 92, length: 1360, width: 245, height: 270, maxWeight: 30000, description: '92立方米标准厢式货车' },
  { id: 'std-96', name: '96方标准车', category: 'standard', volume: 96, length: 1380, width: 248, height: 280, maxWeight: 31000, description: '96立方米标准厢式货车' },
  { id: 'std-105', name: '105方标准车', category: 'standard', volume: 105, length: 1450, width: 250, height: 290, maxWeight: 33000, description: '105立方米标准厢式货车' },
  // 二节子车（含 sections）
  { id: 'dbl-120', name: '120方二节子车', category: 'double', volume: 120, length: 1600, width: 250, height: 300, maxWeight: 35000, description: '120立方米二节子车', sections: [{ name: '前节', length: 780, width: 250, height: 300, offsetX: 0 }, { name: '后节', length: 790, width: 250, height: 300, offsetX: 810 }] },
  { id: 'dbl-125', name: '125方二节子车', category: 'double', volume: 125, length: 1650, width: 250, height: 300, maxWeight: 36000, description: '125立方米二节子车', sections: [{ name: '前节', length: 800, width: 250, height: 300, offsetX: 0 }, { name: '后节', length: 820, width: 250, height: 300, offsetX: 830 }] },
  { id: 'dbl-130', name: '130方二节子车', category: 'double', volume: 130, length: 1700, width: 255, height: 300, maxWeight: 37000, description: '130立方米二节子车', sections: [{ name: '前节', length: 820, width: 255, height: 300, offsetX: 0 }, { name: '后节', length: 850, width: 255, height: 300, offsetX: 850 }] },
  { id: 'dbl-135', name: '135方二节子车', category: 'double', volume: 135, length: 1750, width: 255, height: 302, maxWeight: 38000, description: '135立方米二节子车', sections: [{ name: '前节', length: 850, width: 255, height: 302, offsetX: 0 }, { name: '后节', length: 870, width: 255, height: 302, offsetX: 880 }] },
  { id: 'dbl-140', name: '140方二节子车', category: 'double', volume: 140, length: 1800, width: 258, height: 302, maxWeight: 39000, description: '140立方米二节子车', sections: [{ name: '前节', length: 870, width: 258, height: 302, offsetX: 0 }, { name: '后节', length: 900, width: 258, height: 302, offsetX: 900 }] },
  { id: 'dbl-145', name: '145方二节子车', category: 'double', volume: 145, length: 1850, width: 260, height: 302, maxWeight: 40000, description: '145立方米二节子车', sections: [{ name: '前节', length: 900, width: 260, height: 302, offsetX: 0 }, { name: '后节', length: 920, width: 260, height: 302, offsetX: 930 }] },
  { id: 'dbl-150', name: '150方二节子车', category: 'double', volume: 150, length: 1900, width: 260, height: 305, maxWeight: 41000, description: '150立方米二节子车', sections: [{ name: '前节', length: 920, width: 260, height: 305, offsetX: 0 }, { name: '后节', length: 950, width: 260, height: 305, offsetX: 950 }] },
  { id: 'dbl-160', name: '160方二节子车', category: 'double', volume: 160, length: 2000, width: 260, height: 308, maxWeight: 43000, description: '160立方米二节子车', sections: [{ name: '前节', length: 970, width: 260, height: 308, offsetX: 0 }, { name: '后节', length: 1000, width: 260, height: 308, offsetX: 1000 }] },
  { id: 'dbl-165', name: '165方二节子车', category: 'double', volume: 165, length: 2050, width: 262, height: 308, maxWeight: 44000, description: '165立方米二节子车', sections: [{ name: '前节', length: 1000, width: 262, height: 308, offsetX: 0 }, { name: '后节', length: 1020, width: 262, height: 308, offsetX: 1030 }] },
  // 平板车（动态体积）
  { id: 'flat-136', name: '13.6米平板车', category: 'flatbed', volume: calcVolume(1360, 245, 260 * FLATBED_HEIGHT_FACTOR), length: 1360, width: 245, height: 260, effectiveHeight: 260 * FLATBED_HEIGHT_FACTOR, maxWeight: 32000, description: '13.6米平板车' },
  { id: 'flat-170', name: '17米平板车', category: 'flatbed', volume: calcVolume(1700, 248, 260 * FLATBED_HEIGHT_FACTOR), length: 1700, width: 248, height: 260, effectiveHeight: 260 * FLATBED_HEIGHT_FACTOR, maxWeight: 35000, description: '17米平板车' },
]

// ========== 3D 装箱算法 ==========

function overlaps(a, b) {
  return a.x < b.x + b.l && a.x + a.l > b.x && a.y < b.y + b.h && a.y + a.h > b.y && a.z < b.z + b.w && a.z + a.w > b.z
}

function inBounds(p, vl, vw, vh) {
  return p.x >= 0 && p.x + p.l <= vl + 0.5 && p.z >= 0 && p.z + p.w <= vw + 0.5 && p.y >= 0 && p.y + p.h <= vh + 0.5
}

function hasCollision(p, placed) {
  for (const e of placed) { if (overlaps(p, e)) return true }
  return false
}

function hasSupport(p, placed, threshold) {
  if (p.y < 0.5) return true
  const area = p.l * p.w
  let sup = 0
  for (const e of placed) {
    if (Math.abs(e.y + e.h - p.y) > 0.5) continue
    sup += Math.max(0, Math.min(p.x + p.l, e.x + e.l) - Math.max(p.x, e.x)) * Math.max(0, Math.min(p.z + p.w, e.z + e.w) - Math.max(p.z, e.z))
  }
  return sup >= area * threshold
}

function expandCargo(cargoList) {
  const expanded = []
  for (const item of cargoList) {
    for (let i = 0; i < item.quantity; i++) {
      expanded.push({ ...item, quantity: 1, id: `${item.id}-${i}` })
    }
  }
  expanded.sort((a, b) => (b.length * b.width * b.height) - (a.length * a.width * a.height))
  return expanded
}

function getOrientations(cargo, isFlatbed) {
  const { length: cl, width: cw, height: ch } = cargo
  const seen = new Set()
  let candidates
  if (isFlatbed) {
    const dims = [cl, cw, ch].sort((a, b) => b - a)
    candidates = [
      { l: dims[0], w: dims[2], h: dims[1] }, { l: dims[0], w: dims[1], h: dims[2] },
      { l: cl, w: cw, h: ch }, { l: cw, w: cl, h: ch },
      { l: cl, w: ch, h: cw }, { l: ch, w: cl, h: cw },
      { l: cw, w: ch, h: cl }, { l: ch, w: cw, h: cl },
    ]
  } else {
    candidates = [
      { l: cl, w: cw, h: ch }, { l: cw, w: cl, h: ch },
      { l: cl, w: ch, h: cw }, { l: ch, w: cl, h: cw },
      { l: cw, w: ch, h: cl }, { l: ch, w: cw, h: cl },
    ]
  }
  return candidates.filter(c => { const k = `${c.l}-${c.w}-${c.h}`; if (seen.has(k)) return false; seen.add(k); return true })
}

function generatePoints(placed, vl, vw) {
  const pts = [{ x: 0, y: 0, z: 0 }]
  for (const p of placed) {
    pts.push(
      { x: p.x + p.l, y: 0, z: 0 }, { x: p.x + p.l, y: p.y, z: p.z }, { x: p.x + p.l, y: 0, z: p.z },
      { x: 0, y: 0, z: p.z + p.w }, { x: p.x, y: p.y, z: p.z + p.w }, { x: p.x, y: 0, z: p.z + p.w },
      { x: p.x, y: p.y + p.h, z: p.z }, { x: 0, y: p.y + p.h, z: 0 }, { x: p.x, y: p.y + p.h, z: 0 }, { x: 0, y: p.y + p.h, z: p.z },
    )
  }
  const seen = new Set()
  return pts.filter(pt => {
    if (pt.x > vl || pt.z > vw || pt.x < 0 || pt.y < 0 || pt.z < 0) return false
    const k = `${pt.x.toFixed(1)}-${pt.y.toFixed(1)}-${pt.z.toFixed(1)}`
    if (seen.has(k)) return false; seen.add(k); return true
  })
}

function pointScore(pt, isFlatbed) {
  if (isFlatbed) return pt.y * 1000000 + pt.x * 1000 + Math.abs(pt.z) * 0.5
  return pt.y * 1000000 + pt.x * 1000 + pt.z
}

// ========== 单空间装载 ==========

function loadIntoSpace(space, cargoItems, startTime) {
  const result = [], placements = [], remaining = []
  const { length: vl, width: vw, height: vh, isFlatbed, offsetX } = space
  const threshold = isFlatbed ? 0.6 : 0.5

  for (const cargo of cargoItems) {
    if (startTime && Date.now() - startTime > COMPUTE_TIMEOUT_MS) { remaining.push(cargo); continue }
    const orientations = getOrientations(cargo, isFlatbed)
    const points = generatePoints(placements, vl, vw)
    points.sort((a, b) => pointScore(a, isFlatbed) - pointScore(b, isFlatbed))

    let best = null, bestO = null, bestS = Infinity
    for (const pt of points) {
      for (const o of orientations) {
        const c = { x: pt.x, y: pt.y, z: pt.z, l: o.l, w: o.w, h: o.h }
        if (!inBounds(c, vl, vw, vh) || hasCollision(c, placements) || !hasSupport(c, placements, threshold)) continue
        const s = pointScore(pt, isFlatbed)
        if (s < bestS) { bestS = s; best = c; bestO = o }
      }
      if (best) break
    }

    if (!best || !bestO) { remaining.push(cargo); continue }
    placements.push(best)
    const rotated = bestO.l !== cargo.length || bestO.w !== cargo.width || bestO.h !== cargo.height
    result.push({ cargo, x: best.x + offsetX, y: best.y, z: best.z, rotated, actualLength: bestO.l, actualWidth: bestO.w, actualHeight: bestO.h })
  }
  return { placed: result, remaining }
}

// ========== 二节子车分节装载 ==========

function loadDoubleVehicle(vehicle, expanded, startTime) {
  const secs = vehicle.sections
  const sec0 = secs[0], sec1 = secs[1]
  const maxSecLen = Math.max(sec0.length, sec1.length)

  for (const cargo of expanded) {
    if (Math.min(cargo.length, cargo.width, cargo.height) > maxSecLen) return null
  }

  const sp0 = { length: sec0.length, width: sec0.width, height: sec0.height, isFlatbed: false, offsetX: sec0.offsetX }
  const sp1 = { length: sec1.length, width: sec1.width, height: sec1.height, isFlatbed: false, offsetX: sec1.offsetX }

  const large = [], small = []
  for (const c of expanded) {
    if (c.length * c.width * c.height >= LARGE_THRESHOLD) large.push(c); else small.push(c)
  }

  // 大件 → 后节优先
  const { placed: pL1, remaining: rL1 } = loadIntoSpace(sp1, large, startTime)
  const { placed: pL0, remaining: rL0 } = loadIntoSpace(sp0, rL1, startTime)
  if (rL0.length > 0) return null

  // 小件 → 前节优先
  const { placed: pS0, remaining: rS0 } = loadIntoSpace(sp0, small, startTime)
  const { placed: pS1, remaining: rS1 } = loadIntoSpace(sp1, rS0, startTime)
  if (rS1.length > 0) return null

  return [...pL0, ...pL1, ...pS0, ...pS1]
}

// ========== 整车装载 ==========

function tryLoadVehicle(vehicle, cargoList, startTime) {
  const isFlatbed = vehicle.category === 'flatbed'
  const isDouble = vehicle.category === 'double'
  const expanded = expandCargo(cargoList)
  if (expanded.length > MAX_EXPANDED_ITEMS) return null

  if (isFlatbed) {
    expanded.sort((a, b) => {
      const mA = Math.max(a.length, a.width, a.height), mB = Math.max(b.length, b.width, b.height)
      if (mA > vehicle.width && mB <= vehicle.width) return -1
      if (mB > vehicle.width && mA <= vehicle.width) return 1
      return (b.length * b.width * b.height) - (a.length * a.width * a.height)
    })
  }

  const totalW = expanded.reduce((s, c) => s + c.weight, 0)
  if (totalW > vehicle.maxWeight) return null

  if (isDouble && vehicle.sections && vehicle.sections.length >= 2) {
    return loadDoubleVehicle(vehicle, expanded, startTime)
  }

  const eh = isFlatbed ? (vehicle.effectiveHeight || vehicle.height * 1.5) : vehicle.height
  const { placed, remaining } = loadIntoSpace({ length: vehicle.length, width: vehicle.width, height: eh, isFlatbed, offsetX: 0 }, expanded, startTime)
  return remaining.length > 0 ? null : placed
}

// ========== 评分 ==========

function scorePlan(plan) {
  const isFlatbed = plan.vehicle.category === 'flatbed'
  const isDouble = plan.vehicle.category === 'double'
  const maxVol = Math.max(...vehicleTypes.map(v => v.volume))

  if (isFlatbed) {
    const lenUsed = plan.placements.reduce((m, p) => Math.max(m, p.x + p.actualLength), 0)
    return plan.volumeUtilization * 0.35 + plan.weightUtilization * 0.15 + (lenUsed / plan.vehicle.length) * 0.3 + (1 - plan.vehicle.volume / maxVol) * 0.2
  }

  if (isDouble && plan.vehicle.sections) {
    const secs = plan.vehicle.sections
    const s0End = secs[0].offsetX + secs[0].length, s1Start = secs[1].offsetX
    let v0 = 0, v1 = 0
    for (const p of plan.placements) {
      const vol = (p.actualLength * p.actualWidth * p.actualHeight) / 1000000
      if (p.x + p.actualLength <= s0End) v0 += vol; else if (p.x >= s1Start) v1 += vol
    }
    const c0 = (secs[0].length * secs[0].width * secs[0].height) / 1000000
    const c1 = (secs[1].length * secs[1].width * secs[1].height) / 1000000
    const balance = 1 - Math.abs((c0 > 0 ? v0 / c0 : 0) - (c1 > 0 ? v1 / c1 : 0))
    return plan.volumeUtilization * 0.45 + plan.weightUtilization * 0.15 + balance * 0.15 + (1 - plan.vehicle.volume / maxVol) * 0.25
  }

  return plan.volumeUtilization * 0.6 + plan.weightUtilization * 0.15 + (1 - plan.vehicle.volume / maxVol) * 0.25
}

// ========== 生成方案 ==========

function generateLoadingPlans(cargoList) {
  const startTime = Date.now()
  const plans = []
  const totalVol = cargoList.reduce((s, i) => s + (i.length * i.width * i.height * i.quantity) / 1000000, 0)
  const totalWt = cargoList.reduce((s, i) => s + i.weight * i.quantity, 0)

  for (const vehicle of vehicleTypes) {
    if (Date.now() - startTime > COMPUTE_TIMEOUT_MS) break
    if (vehicle.maxWeight < totalWt || vehicle.volume < totalVol * 0.4) continue
    const placements = tryLoadVehicle(vehicle, cargoList, startTime)
    if (placements && placements.length === expandCargo(cargoList).length) {
      const usedVol = placements.reduce((s, p) => s + (p.actualLength * p.actualWidth * p.actualHeight) / 1000000, 0)
      const usedWt = placements.reduce((s, p) => s + p.cargo.weight, 0)
      const plan = { vehicle, placements, volumeUtilization: usedVol / vehicle.volume, weightUtilization: usedWt / vehicle.maxWeight, totalVolume: usedVol, totalWeight: usedWt, score: 0 }
      plan.score = scorePlan(plan)
      plans.push(plan)
    }
  }
  plans.sort((a, b) => b.score - a.score)
  return { plans, computeTimeMs: Date.now() - startTime, totalCargoVolume: totalVol, totalCargoWeight: totalWt }
}

// ========== 输入校验 ==========

function validateAndSanitize(cargoList) {
  if (!Array.isArray(cargoList) || cargoList.length === 0) return { error: '货物列表不能为空' }
  if (cargoList.length > MAX_CARGO_TYPES) return { error: `货物种类不能超过 ${MAX_CARGO_TYPES} 种` }
  const sanitized = []
  let totalPieces = 0
  for (let i = 0; i < cargoList.length; i++) {
    const item = cargoList[i], pre = `第 ${i + 1} 项`
    if (!item.name || typeof item.name !== 'string') return { error: `${pre}: 名称无效` }
    const name = item.name.trim().slice(0, 50)
    if (!name) return { error: `${pre}: 名称不能为空` }
    const length = Number(item.length), width = Number(item.width), height = Number(item.height), weight = Number(item.weight)
    if (!isFinite(length) || length <= 0 || length > MAX_DIMENSION) return { error: `${pre}: 长度无效` }
    if (!isFinite(width) || width <= 0 || width > MAX_DIMENSION) return { error: `${pre}: 宽度无效` }
    if (!isFinite(height) || height <= 0 || height > MAX_DIMENSION) return { error: `${pre}: 高度无效` }
    if (!isFinite(weight) || weight <= 0 || weight > MAX_WEIGHT) return { error: `${pre}: 重量无效` }
    const quantity = Math.floor(Number(item.quantity))
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 9999) return { error: `${pre}: 数量无效` }
    totalPieces += quantity
    if (totalPieces > MAX_EXPANDED_ITEMS) return { error: `总件数不能超过 ${MAX_EXPANDED_ITEMS}` }
    sanitized.push({ id: item.id || `cargo-${i}`, name, length: Math.round(length * 100) / 100, width: Math.round(width * 100) / 100, height: Math.round(height * 100) / 100, weight: Math.round(weight * 100) / 100, quantity, color: item.color || undefined })
  }
  return { sanitized }
}

// ========== 主入口 ==========

exports.main = async (event, context) => {
  const { action, data } = event || {}
  if (!action || typeof action !== 'string') return { code: -1, message: '缺少 action 参数', data: null }

  switch (action) {
    case 'calculate': {
      const { error, sanitized } = validateAndSanitize(data && data.cargoList)
      if (error) return { code: -1, message: error, data: null }
      try {
        const result = generateLoadingPlans(sanitized)
        return { code: 0, message: result.plans.length > 0 ? `计算完成，共 ${result.plans.length} 种方案，耗时 ${result.computeTimeMs}ms` : '未找到合适的装载方案', data: result }
      } catch (e) {
        return { code: -1, message: `计算异常: ${e.message}`, data: null }
      }
    }

    case 'savePlan': {
      const { plan, cargoList: cList, remark } = data || {}
      if (!plan || !cList) return { code: -1, message: '缺少方案或货物数据', data: null }
      if (!plan.vehicle || !plan.vehicle.id) return { code: -1, message: '方案数据不完整', data: null }
      try {
        const now = Date.now()
        const result = await db.collection('cargo-plans').add({
          cargoList: cList,
          plan: { vehicle: plan.vehicle, placements: plan.placements, volumeUtilization: plan.volumeUtilization || 0, weightUtilization: plan.weightUtilization || 0, totalVolume: plan.totalVolume || 0, totalWeight: plan.totalWeight || 0, score: plan.score || 0 },
          remark: typeof remark === 'string' ? remark.trim().slice(0, 200) : '',
          createdAt: now, updatedAt: now,
        })
        return { code: 0, message: '方案保存成功', data: { id: result.id } }
      } catch (e) {
        return { code: -1, message: `保存失败: ${e.message}`, data: null }
      }
    }

    case 'getHistory': {
      const page = Math.max(1, Math.floor(Number((data && data.page) || 1)))
      const pageSize = Math.min(100, Math.max(1, Math.floor(Number((data && data.pageSize) || 20))))
      try {
        const countResult = await db.collection('cargo-plans').count()
        const result = await db.collection('cargo-plans').orderBy('createdAt', 'desc').skip((page - 1) * pageSize).limit(pageSize).get()
        return { code: 0, message: '获取成功', data: { list: result.data, total: countResult.total, page, pageSize } }
      } catch (e) {
        return { code: -1, message: `获取失败: ${e.message}`, data: { list: [], total: 0, page, pageSize } }
      }
    }

    case 'deletePlan': {
      const id = data && data.id
      if (!id || typeof id !== 'string') return { code: -1, message: '缺少有效的方案ID', data: null }
      try {
        const result = await db.collection('cargo-plans').doc(id).remove()
        if (result.deleted === 0) return { code: -1, message: '方案不存在或已被删除', data: null }
        return { code: 0, message: '删除成功', data: null }
      } catch (e) {
        return { code: -1, message: `删除失败: ${e.message}`, data: null }
      }
    }

    default:
      return { code: -1, message: `未知操作: ${action}`, data: null }
  }
}
