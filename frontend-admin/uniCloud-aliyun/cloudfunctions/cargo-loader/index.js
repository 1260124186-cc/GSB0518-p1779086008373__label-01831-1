'use strict'

var algo = require('loadingAlgorithm')
var db = uniCloud.database()

var MAX_CARGO_TYPES = 50
var MAX_EXPANDED_ITEMS = 500
var MAX_DIMENSION = 50000
var MAX_WEIGHT = 100000

function validateAndSanitize(cargoList) {
  if (!Array.isArray(cargoList) || cargoList.length === 0) return { error: '货物列表不能为空' }
  if (cargoList.length > MAX_CARGO_TYPES) return { error: '货物种类不能超过 ' + MAX_CARGO_TYPES + ' 种' }
  var sanitized = []
  var totalPieces = 0
  for (var i = 0; i < cargoList.length; i++) {
    var item = cargoList[i], pre = '第 ' + (i + 1) + ' 项'
    if (!item.name || typeof item.name !== 'string') return { error: pre + ': 名称无效' }
    var name = item.name.trim().slice(0, 50)
    if (!name) return { error: pre + ': 名称不能为空' }
    var length = Number(item.length), width = Number(item.width), height = Number(item.height), weight = Number(item.weight)
    if (!isFinite(length) || length <= 0 || length > MAX_DIMENSION) return { error: pre + ': 长度无效' }
    if (!isFinite(width) || width <= 0 || width > MAX_DIMENSION) return { error: pre + ': 宽度无效' }
    if (!isFinite(height) || height <= 0 || height > MAX_DIMENSION) return { error: pre + ': 高度无效' }
    if (!isFinite(weight) || weight <= 0 || weight > MAX_WEIGHT) return { error: pre + ': 重量无效' }
    var quantity = Math.floor(Number(item.quantity))
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 9999) return { error: pre + ': 数量无效' }
    totalPieces += quantity
    if (totalPieces > MAX_EXPANDED_ITEMS) return { error: '总件数不能超过 ' + MAX_EXPANDED_ITEMS }
    sanitized.push({ id: item.id || 'cargo-' + i, name: name, length: Math.round(length * 100) / 100, width: Math.round(width * 100) / 100, height: Math.round(height * 100) / 100, weight: Math.round(weight * 100) / 100, quantity: quantity, color: item.color || undefined })
  }
  return { sanitized: sanitized }
}

exports.main = async (event, context) => {
  var action = (event || {}).action, data = (event || {}).data
  if (!action || typeof action !== 'string') return { code: -1, message: '缺少 action 参数', data: null }

  switch (action) {
    case 'calculate': {
      var vr = validateAndSanitize(data && data.cargoList)
      if (vr.error) return { code: -1, message: vr.error, data: null }
      try {
        var startTime = Date.now()
        var plans = algo.generateLoadingPlans(vr.sanitized, { startTime: startTime, timeoutMs: algo.DEFAULT_TIMEOUT_MS, maxExpandedItems: MAX_EXPANDED_ITEMS })
        var computeTimeMs = Date.now() - startTime
        var totalVol = vr.sanitized.reduce(function (s, i) { return s + (i.length * i.width * i.height * i.quantity) / 1000000 }, 0)
        var totalWt = vr.sanitized.reduce(function (s, i) { return s + i.weight * i.quantity }, 0)
        return { code: 0, message: plans.length > 0 ? '计算完成，共 ' + plans.length + ' 种方案，耗时 ' + computeTimeMs + 'ms' : '未找到合适的装载方案', data: { plans: plans, computeTimeMs: computeTimeMs, totalCargoVolume: totalVol, totalCargoWeight: totalWt } }
      } catch (e) {
        return { code: -1, message: '计算异常: ' + e.message, data: null }
      }
    }

    case 'savePlan': {
      var plan = (data || {}).plan, cList = (data || {}).cargoList, remark = (data || {}).remark
      if (!plan || !cList) return { code: -1, message: '缺少方案或货物数据', data: null }
      if (!plan.vehicle || !plan.vehicle.id) return { code: -1, message: '方案数据不完整', data: null }
      try {
        var now = Date.now()
        var result = await db.collection('cargo-plans').add({
          cargoList: cList,
          plan: { vehicle: plan.vehicle, placements: plan.placements, volumeUtilization: plan.volumeUtilization || 0, weightUtilization: plan.weightUtilization || 0, totalVolume: plan.totalVolume || 0, totalWeight: plan.totalWeight || 0, score: plan.score || 0 },
          remark: typeof remark === 'string' ? remark.trim().slice(0, 200) : '',
          createdAt: now, updatedAt: now,
        })
        return { code: 0, message: '方案保存成功', data: { id: result.id } }
      } catch (e) {
        return { code: -1, message: '保存失败: ' + e.message, data: null }
      }
    }

    case 'getHistory': {
      var page = Math.max(1, Math.floor(Number(((data || {}).page) || 1)))
      var pageSize = Math.min(100, Math.max(1, Math.floor(Number(((data || {}).pageSize) || 20))))
      try {
        var countResult = await db.collection('cargo-plans').count()
        var result = await db.collection('cargo-plans').orderBy('createdAt', 'desc').skip((page - 1) * pageSize).limit(pageSize).get()
        return { code: 0, message: '获取成功', data: { list: result.data, total: countResult.total, page: page, pageSize: pageSize } }
      } catch (e) {
        return { code: -1, message: '获取失败: ' + e.message, data: { list: [], total: 0, page: page, pageSize: pageSize } }
      }
    }

    case 'deletePlan': {
      var id = data && data.id
      if (!id || typeof id !== 'string') return { code: -1, message: '缺少有效的方案ID', data: null }
      try {
        var result = await db.collection('cargo-plans').doc(id).remove()
        if (result.deleted === 0) return { code: -1, message: '方案不存在或已被删除', data: null }
        return { code: 0, message: '删除成功', data: null }
      } catch (e) {
        return { code: -1, message: '删除失败: ' + e.message, data: null }
      }
    }

    default:
      return { code: -1, message: '未知操作: ' + action, data: null }
  }
}
