import type {
  CargoItem,
  LoadingPlan,
  CloudResponse,
  CalculateResponseData,
  SavePlanResponseData,
  GetHistoryResponseData,
  CalculateResult,
  SavePlanResult,
  GetHistoryResult,
  DeletePlanResult,
} from '@/types'

/**
 * uniCloud 云函数调用封装
 * 统一处理云函数调用、错误处理和类型转换
 */

/** 调用云函数的通用方法 */
async function callCloud<T = unknown>(action: string, data?: Record<string, unknown>): Promise<CloudResponse<T>> {
  try {
    const res = await uniCloud.callFunction({
      name: 'cargo-loader',
      data: { action, data },
    })
    return res.result as CloudResponse<T>
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : '云函数调用失败'
    console.error(`[uniCloud] ${action} 调用失败:`, e)
    return {
      code: -1,
      message,
      data: null as unknown as T,
    }
  }
}

/** 云端智能配载计算 */
export async function cloudCalculatePlans(cargoList: CargoItem[]): Promise<CalculateResult> {
  const result = await callCloud<CalculateResponseData>('calculate', { cargoList })
  if (result.code === 0 && result.data?.plans) {
    return {
      success: true,
      message: result.message,
      plans: result.data.plans,
    }
  }
  return {
    success: false,
    message: result.message,
    plans: [],
  }
}

/** 保存装载方案到云数据库 */
export async function cloudSavePlan(
  plan: LoadingPlan,
  cargoList: CargoItem[],
  remark?: string,
): Promise<SavePlanResult> {
  const result = await callCloud<SavePlanResponseData>('savePlan', { plan, cargoList, remark })
  if (result.code === 0) {
    return { success: true, message: result.message, id: result.data?.id }
  }
  return { success: false, message: result.message }
}

/** 获取历史方案列表 */
export async function cloudGetHistory(page = 1, pageSize = 20): Promise<GetHistoryResult> {
  const result = await callCloud<GetHistoryResponseData>('getHistory', { page, pageSize })
  if (result.code === 0 && result.data) {
    return {
      success: true,
      message: result.message,
      list: result.data.list,
      total: result.data.total,
    }
  }
  return { success: false, message: result.message, list: [], total: 0 }
}

/** 删除历史方案 */
export async function cloudDeletePlan(id: string): Promise<DeletePlanResult> {
  const result = await callCloud('deletePlan', { id })
  return {
    success: result.code === 0,
    message: result.message,
  }
}
