'use strict'

var FLATBED_HEIGHT_FACTOR = 1.5
var LARGE_THRESHOLD = 1000000

function calcVolume(l, w, h) {
  return Math.round((l * w * h) / 1000000 * 10) / 10
}

var vehicleTypes = [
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

function overlaps(a, b) {
  return a.x < b.x + b.l && a.x + a.l > b.x && a.y < b.y + b.h && a.y + a.h > b.y && a.z < b.z + b.w && a.z + a.w > b.z
}

function inBounds(p, vl, vw, vh) {
  return p.x >= 0 && p.x + p.l <= vl + 0.5 && p.z >= 0 && p.z + p.w <= vw + 0.5 && p.y >= 0 && p.y + p.h <= vh + 0.5
}

function hasCollision(p, placed) {
  for (var i = 0; i < placed.length; i++) { if (overlaps(p, placed[i])) return true }
  return false
}

function hasSupport(p, placed, threshold) {
  if (p.y < 0.5) return true
  var area = p.l * p.w
  var sup = 0
  for (var i = 0; i < placed.length; i++) {
    var e = placed[i]
    if (Math.abs(e.y + e.h - p.y) > 0.5) continue
    sup += Math.max(0, Math.min(p.x + p.l, e.x + e.l) - Math.max(p.x, e.x)) * Math.max(0, Math.min(p.z + p.w, e.z + e.w) - Math.max(p.z, e.z))
  }
  return sup >= area * threshold
}

function expandCargo(cargoList) {
  var expanded = []
  for (var i = 0; i < cargoList.length; i++) {
    var item = cargoList[i]
    for (var j = 0; j < item.quantity; j++) {
      expanded.push(Object.assign({}, item, { quantity: 1, id: item.id + '-' + j }))
    }
  }
  expanded.sort(function (a, b) { return (b.length * b.width * b.height) - (a.length * a.width * a.height) })
  return expanded
}

function getOrientations(cargo, isFlatbed) {
  var cl = cargo.length, cw = cargo.width, ch = cargo.height
  var seen = new Set()
  var candidates
  if (isFlatbed) {
    var dims = [cl, cw, ch].sort(function (a, b) { return b - a })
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
  return candidates.filter(function (c) { var k = c.l + '-' + c.w + '-' + c.h; if (seen.has(k)) return false; seen.add(k); return true })
}

function generatePoints(placed, vl, vw) {
  var pts = [{ x: 0, y: 0, z: 0 }]
  for (var i = 0; i < placed.length; i++) {
    var p = placed[i]
    pts.push(
      { x: p.x + p.l, y: 0, z: 0 }, { x: p.x + p.l, y: p.y, z: p.z }, { x: p.x + p.l, y: 0, z: p.z },
      { x: 0, y: 0, z: p.z + p.w }, { x: p.x, y: p.y, z: p.z + p.w }, { x: p.x, y: 0, z: p.z + p.w },
      { x: p.x, y: p.y + p.h, z: p.z }, { x: 0, y: p.y + p.h, z: 0 }, { x: p.x, y: p.y + p.h, z: 0 }, { x: 0, y: p.y + p.h, z: p.z },
    )
  }
  var seen = new Set()
  return pts.filter(function (pt) {
    if (pt.x > vl || pt.z > vw || pt.x < 0 || pt.y < 0 || pt.z < 0) return false
    var k = pt.x.toFixed(1) + '-' + pt.y.toFixed(1) + '-' + pt.z.toFixed(1)
    if (seen.has(k)) return false; seen.add(k); return true
  })
}

function pointScore(pt, isFlatbed) {
  if (isFlatbed) return pt.y * 1000000 + pt.x * 1000 + Math.abs(pt.z) * 0.5
  return pt.y * 1000000 + pt.x * 1000 + pt.z
}

var DEFAULT_TIMEOUT_MS = 8000

function loadIntoSpace(space, cargoItems, startTime, timeoutMs) {
  var result = [], placements = [], remaining = []
  var vl = space.length, vw = space.width, vh = space.height
  var isFlatbed = space.isFlatbed, offsetX = space.offsetX
  var threshold = isFlatbed ? 0.6 : 0.5
  var timeout = timeoutMs || DEFAULT_TIMEOUT_MS

  for (var ci = 0; ci < cargoItems.length; ci++) {
    var cargo = cargoItems[ci]
    if (startTime && Date.now() - startTime > timeout) { remaining.push(cargo); continue }
    var orientations = getOrientations(cargo, isFlatbed)
    var points = generatePoints(placements, vl, vw)
    points.sort(function (a, b) { return pointScore(a, isFlatbed) - pointScore(b, isFlatbed) })

    var best = null, bestO = null, bestS = Infinity
    for (var pi = 0; pi < points.length; pi++) {
      var pt = points[pi]
      for (var oi = 0; oi < orientations.length; oi++) {
        var o = orientations[oi]
        var c = { x: pt.x, y: pt.y, z: pt.z, l: o.l, w: o.w, h: o.h }
        if (!inBounds(c, vl, vw, vh) || hasCollision(c, placements) || !hasSupport(c, placements, threshold)) continue
        var s = pointScore(pt, isFlatbed)
        if (s < bestS) { bestS = s; best = c; bestO = o }
      }
      if (best) break
    }

    if (!best || !bestO) { remaining.push(cargo); continue }
    placements.push(best)
    var rotated = bestO.l !== cargo.length || bestO.w !== cargo.width || bestO.h !== cargo.height
    result.push({ cargo: cargo, x: best.x + offsetX, y: best.y, z: best.z, rotated: rotated, actualLength: bestO.l, actualWidth: bestO.w, actualHeight: bestO.h })
  }
  return { placed: result, remaining: remaining }
}

function loadDoubleVehicle(vehicle, expanded, startTime, timeoutMs) {
  var secs = vehicle.sections
  var sec0 = secs[0], sec1 = secs[1]
  var maxSecLen = Math.max(sec0.length, sec1.length)

  for (var i = 0; i < expanded.length; i++) {
    if (Math.min(expanded[i].length, expanded[i].width, expanded[i].height) > maxSecLen) return null
  }

  var sp0 = { length: sec0.length, width: sec0.width, height: sec0.height, isFlatbed: false, offsetX: sec0.offsetX }
  var sp1 = { length: sec1.length, width: sec1.width, height: sec1.height, isFlatbed: false, offsetX: sec1.offsetX }

  var large = [], small = []
  for (var j = 0; j < expanded.length; j++) {
    if (expanded[j].length * expanded[j].width * expanded[j].height >= LARGE_THRESHOLD) large.push(expanded[j]); else small.push(expanded[j])
  }

  var r1 = loadIntoSpace(sp1, large, startTime, timeoutMs)
  var r2 = loadIntoSpace(sp0, r1.remaining, startTime, timeoutMs)
  if (r2.remaining.length > 0) return null

  var r3 = loadIntoSpace(sp0, small, startTime, timeoutMs)
  var r4 = loadIntoSpace(sp1, r3.remaining, startTime, timeoutMs)
  if (r4.remaining.length > 0) return null

  return [].concat(r2.placed, r1.placed, r3.placed, r4.placed)
}

function tryLoadVehicle(vehicle, cargoList, startTime, timeoutMs) {
  var isFlatbed = vehicle.category === 'flatbed'
  var isDouble = vehicle.category === 'double'
  var expanded = expandCargo(cargoList)

  if (isFlatbed) {
    expanded.sort(function (a, b) {
      var mA = Math.max(a.length, a.width, a.height), mB = Math.max(b.length, b.width, b.height)
      if (mA > vehicle.width && mB <= vehicle.width) return -1
      if (mB > vehicle.width && mA <= vehicle.width) return 1
      return (b.length * b.width * b.height) - (a.length * a.width * a.height)
    })
  }

  var totalW = 0
  for (var i = 0; i < expanded.length; i++) totalW += expanded[i].weight
  if (totalW > vehicle.maxWeight) return null

  if (isDouble && vehicle.sections && vehicle.sections.length >= 2) {
    return loadDoubleVehicle(vehicle, expanded, startTime, timeoutMs)
  }

  var eh = isFlatbed ? (vehicle.effectiveHeight || vehicle.height * 1.5) : vehicle.height
  var loadResult = loadIntoSpace({ length: vehicle.length, width: vehicle.width, height: eh, isFlatbed: isFlatbed, offsetX: 0 }, expanded, startTime, timeoutMs)
  return loadResult.remaining.length > 0 ? null : loadResult.placed
}

function scorePlan(plan, vTypes) {
  var types = vTypes || vehicleTypes
  var isFlatbed = plan.vehicle.category === 'flatbed'
  var isDouble = plan.vehicle.category === 'double'
  var maxVol = Math.max.apply(null, types.map(function (v) { return v.volume }))

  if (isFlatbed) {
    var lenUsed = plan.placements.reduce(function (m, p) { return Math.max(m, p.x + p.actualLength) }, 0)
    return plan.volumeUtilization * 0.35 + plan.weightUtilization * 0.15 + (lenUsed / plan.vehicle.length) * 0.3 + (1 - plan.vehicle.volume / maxVol) * 0.2
  }

  if (isDouble && plan.vehicle.sections) {
    var secs = plan.vehicle.sections
    var s0End = secs[0].offsetX + secs[0].length, s1Start = secs[1].offsetX
    var v0 = 0, v1 = 0
    for (var i = 0; i < plan.placements.length; i++) {
      var p = plan.placements[i]
      var vol = (p.actualLength * p.actualWidth * p.actualHeight) / 1000000
      if (p.x + p.actualLength <= s0End) v0 += vol; else if (p.x >= s1Start) v1 += vol
    }
    var c0 = (secs[0].length * secs[0].width * secs[0].height) / 1000000
    var c1 = (secs[1].length * secs[1].width * secs[1].height) / 1000000
    var balance = 1 - Math.abs((c0 > 0 ? v0 / c0 : 0) - (c1 > 0 ? v1 / c1 : 0))
    return plan.volumeUtilization * 0.45 + plan.weightUtilization * 0.15 + balance * 0.15 + (1 - plan.vehicle.volume / maxVol) * 0.25
  }

  return plan.volumeUtilization * 0.6 + plan.weightUtilization * 0.15 + (1 - plan.vehicle.volume / maxVol) * 0.25
}

function generateLoadingPlans(cargoList, options) {
  var opts = options || {}
  var startTime = opts.startTime || Date.now()
  var timeoutMs = opts.timeoutMs || DEFAULT_TIMEOUT_MS
  var maxExpandedItems = opts.maxExpandedItems || 500

  var plans = []
  var totalVol = 0, totalWt = 0
  for (var i = 0; i < cargoList.length; i++) {
    totalVol += (cargoList[i].length * cargoList[i].width * cargoList[i].height * cargoList[i].quantity) / 1000000
    totalWt += cargoList[i].weight * cargoList[i].quantity
  }

  for (var vi = 0; vi < vehicleTypes.length; vi++) {
    var vehicle = vehicleTypes[vi]
    if (Date.now() - startTime > timeoutMs) break
    if (vehicle.maxWeight < totalWt || vehicle.volume < totalVol * 0.4) continue
    var expanded = expandCargo(cargoList)
    if (expanded.length > maxExpandedItems) continue
    var placements = tryLoadVehicle(vehicle, cargoList, startTime, timeoutMs)
    if (placements && placements.length === expanded.length) {
      var usedVol = 0, usedWt = 0
      for (var pi = 0; pi < placements.length; pi++) {
        usedVol += (placements[pi].actualLength * placements[pi].actualWidth * placements[pi].actualHeight) / 1000000
        usedWt += placements[pi].cargo.weight
      }
      var plan = { vehicle: vehicle, placements: placements, volumeUtilization: usedVol / vehicle.volume, weightUtilization: usedWt / vehicle.maxWeight, totalVolume: usedVol, totalWeight: usedWt, score: 0 }
      plan.score = scorePlan(plan)
      plans.push(plan)
    }
  }
  plans.sort(function (a, b) { return b.score - a.score })
  return plans
}

module.exports = {
  vehicleTypes: vehicleTypes,
  FLATBED_HEIGHT_FACTOR: FLATBED_HEIGHT_FACTOR,
  LARGE_THRESHOLD: LARGE_THRESHOLD,
  DEFAULT_TIMEOUT_MS: DEFAULT_TIMEOUT_MS,
  overlaps: overlaps,
  inBounds: inBounds,
  hasCollision: hasCollision,
  hasSupport: hasSupport,
  expandCargo: expandCargo,
  getOrientations: getOrientations,
  generatePoints: generatePoints,
  pointScore: pointScore,
  loadIntoSpace: loadIntoSpace,
  loadDoubleVehicle: loadDoubleVehicle,
  tryLoadVehicle: tryLoadVehicle,
  scorePlan: scorePlan,
  generateLoadingPlans: generateLoadingPlans,
}
