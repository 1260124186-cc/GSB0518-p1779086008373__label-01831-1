'use strict'

/**
 * uniCloud 云函数 - 智能配载计算
 * 算法与车型数据共用 shared/loadingAlgorithm.js
 */

const db = uniCloud.database()
const {
  vehicleTypes,
  CONSTANTS,
  generateLoadingPlans,
  validateAndSanitize,
} = require('./shared/loadingAlgorithm.js')

const { MAX_CARGO_TYPES, MAX_EXPANDED_ITEMS } = CONSTANTS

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
