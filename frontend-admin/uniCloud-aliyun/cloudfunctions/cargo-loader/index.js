'use strict'

/**
 * uniCloud 云函数 - 智能配载计算
 * 服务端 CRUD + 输入校验 + 超时保护
 * 核心算法来自 shared/loadingAlgorithm.js（与前端共用）
 *
 * 三种车型差异化处理：
 * 【标准车】整车单空间装载
 * 【平板车】无顶盖，高度使用 effectiveHeight，支撑 60%
 * 【二节子车】前后两节独立装载，货物不可跨节
 */

const db = uniCloud.database()
const loadingAlgorithm = require('./shared/loadingAlgorithm')
const { vehicleTypes, generateLoadingPlans: generatePlansFromShared, expandCargo } = loadingAlgorithm

// ========== 常量 ==========
const MAX_CARGO_TYPES = 50
const MAX_EXPANDED_ITEMS = 500
const COMPUTE_TIMEOUT_MS = 8000
const MAX_DIMENSION = 50000
const MAX_WEIGHT = 100000

// ========== 生成方案（带超时保护） ==========

function generateLoadingPlans(cargoList) {
  const startTime = Date.now()
  const totalVol = cargoList.reduce((s, i) => s + (i.length * i.width * i.height * i.quantity) / 1000000, 0)
  const totalWt = cargoList.reduce((s, i) => s + i.weight * i.quantity, 0)

  const shouldStop = () => Date.now() - startTime > COMPUTE_TIMEOUT_MS
  const plans = generatePlansFromShared(cargoList, { shouldStop, maxItems: MAX_EXPANDED_ITEMS })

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
