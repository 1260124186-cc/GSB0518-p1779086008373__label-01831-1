// ========================
// 基础度量类型（品牌类型，增强语义）
// ========================

/** 厘米单位的长度值 */
export type Centimeters = number & { readonly __brand: 'cm' }
/** 千克单位的重量值 */
export type Kilograms = number & { readonly __brand: 'kg' }
/** 立方米单位的体积值 */
export type CubicMeters = number & { readonly __brand: 'm3' }
/** 0-1 之间的比率值 */
export type Ratio = number & { readonly __brand: 'ratio' }

// ========================
// 货物相关
// ========================

/** 货物项 */
export interface CargoItem {
  id: string
  name: string
  length: number   // 长 (cm)
  width: number    // 宽 (cm)
  height: number   // 高 (cm)
  weight: number   // 重量 (kg)
  quantity: number  // 数量（正整数）
  color?: string   // 3D 展示颜色（hex 格式，如 #3b82f6）
  canRotate?: boolean // 是否可旋转（默认 true）
}

/** 创建货物时的输入（不含自动生成的 id 和 color） */
export type CargoItemInput = Omit<CargoItem, 'id' | 'color'>

/** 货物尺寸三元组 */
export interface Dimensions {
  length: number  // cm
  width: number   // cm
  height: number  // cm
}

// ========================
// 车型相关
// ========================

/** 车型类别 */
export type VehicleCategory = 'standard' | 'double' | 'flatbed'

/** 车型类别中文映射 */
export const VehicleCategoryLabel: Record<VehicleCategory, string> = {
  standard: '标准车型',
  double: '二节子车',
  flatbed: '平板车',
} as const

/** 车型定义 */
export interface VehicleType {
  id: string
  name: string
  category: VehicleCategory
  volume: number        // 容积 (立方米)
  length: number        // 内长 (cm)
  width: number         // 内宽 (cm)
  height: number        // 内高 (cm)
  maxWeight: number     // 最大载重 (kg)
  description: string
  /**
   * 平板车有效装载高度 (cm)
   * 平板车无顶盖，实际可装载高度 = height * 1.5（允许超高 50%）
   * 仅 flatbed 类别使用，其他类别忽略
   */
  effectiveHeight?: number
  /**
   * 二节子车的前后节信息
   * 仅 double 类别使用，描述前后两节车厢的独立尺寸
   * 货物不能跨节放置
   */
  sections?: VehicleSection[]
}

/** 二节子车的单节车厢 */
export interface VehicleSection {
  name: string     // 节名称（如 "前节"、"后节"）
  length: number   // 该节内长 (cm)
  width: number    // 该节内宽 (cm)
  height: number   // 该节内高 (cm)
  offsetX: number  // 该节在整车长度方向的起始偏移 (cm)
}

// ========================
// 装载算法 — 内部类型
// ========================

/** 算法内部的放置位置（轴对齐包围盒） */
export interface Placement {
  x: number  // 长度方向起点 (cm)
  y: number  // 高度方向起点 (cm)
  z: number  // 宽度方向起点 (cm)
  l: number  // 沿 x 轴的实际长度 (cm)
  w: number  // 沿 z 轴的实际宽度 (cm)
  h: number  // 沿 y 轴的实际高度 (cm)
}

/** 极端点（候选放置位置） */
export interface ExtremePoint {
  x: number
  y: number
  z: number
}

/** 货物朝向（旋转后的尺寸） */
export interface Orientation {
  l: number  // 沿车长方向
  w: number  // 沿车宽方向
  h: number  // 沿车高方向
}

// ========================
// 装载结果
// ========================

/** 货物放置位置（算法输出） */
export interface PlacedCargo {
  cargo: CargoItem
  x: number            // 长度方向起点 (cm)
  y: number            // 高度方向起点 (cm)
  z: number            // 宽度方向起点 (cm)
  rotated: boolean     // 是否旋转了（相对原始朝向）
  actualLength: number // 放置后沿 x 轴的实际长度 (cm)
  actualWidth: number  // 放置后沿 z 轴的实际宽度 (cm)
  actualHeight: number // 放置后沿 y 轴的实际高度 (cm)
}

/** 装载方案 */
export interface LoadingPlan {
  vehicle: VehicleType
  placements: PlacedCargo[]
  volumeUtilization: number   // 体积利用率 (0~1)
  weightUtilization: number   // 载重利用率 (0~1)
  totalVolume: number         // 已用体积 (m³)
  totalWeight: number         // 已用重量 (kg)
  score: number               // 综合评分 (0~1)
}

/** 装载方案摘要（用于列表展示，不含完整 placements） */
export interface LoadingPlanSummary {
  vehicleId: string
  vehicleName: string
  vehicleCategory: VehicleCategory
  placementCount: number
  volumeUtilization: number
  weightUtilization: number
  totalVolume: number
  totalWeight: number
  score: number
}

// ========================
// 云函数 — 请求/响应类型
// ========================

/** 云函数操作类型 */
export type CloudAction = 'calculate' | 'savePlan' | 'getHistory' | 'deletePlan'

/** 云函数统一响应结构 */
export interface CloudResponse<T = unknown> {
  code: number
  message: string
  data: T
}

/** calculate 请求参数 */
export interface CalculateRequest {
  cargoList: CargoItem[]
}

/** calculate 响应数据 */
export interface CalculateResponseData {
  plans: LoadingPlan[]
  computeTimeMs: number
  totalCargoVolume: number
  totalCargoWeight: number
}

/** savePlan 请求参数 */
export interface SavePlanRequest {
  plan: LoadingPlan
  cargoList: CargoItem[]
  remark?: string
}

/** savePlan 响应数据 */
export interface SavePlanResponseData {
  id: string
}

/** getHistory 请求参数 */
export interface GetHistoryRequest {
  page?: number
  pageSize?: number
}

/** 历史方案记录（云数据库存储格式） */
export interface HistoryRecord {
  _id: string
  cargoList: CargoItem[]
  plan: LoadingPlan
  remark: string
  createdAt: number
  updatedAt: number
}

/** getHistory 响应数据 */
export interface GetHistoryResponseData {
  list: HistoryRecord[]
  total: number
  page: number
  pageSize: number
}

/** deletePlan 请求参数 */
export interface DeletePlanRequest {
  id: string
}

// ========================
// 前端 API 封装返回类型
// ========================

/** 通用操作结果 */
export interface OperationResult<T = void> {
  success: boolean
  message: string
  data?: T
}

/** 配载计算结果 */
export interface CalculateResult {
  success: boolean
  message: string
  plans: LoadingPlan[]
}

/** 保存方案结果 */
export interface SavePlanResult {
  success: boolean
  message: string
  id?: string
}

/** 获取历史结果 */
export interface GetHistoryResult {
  success: boolean
  message: string
  list: HistoryRecord[]
  total: number
}

/** 删除方案结果 */
export interface DeletePlanResult {
  success: boolean
  message: string
}

// ========================
// UI 相关
// ========================

/** Toast 类型 */
export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface ToastMessage {
  id: string
  type: ToastType
  message: string
  duration?: number
}

/** 计算来源 */
export type ComputeSource = 'cloud' | 'local' | ''

// ========================
// 输入校验
// ========================

/** 校验错误 */
export interface ValidationError {
  field: string
  message: string
}

/** 货物项校验规则 */
export const CARGO_VALIDATION = {
  name: { maxLength: 50 },
  length: { min: 1, max: 50000 },   // 1cm ~ 500m
  width: { min: 1, max: 10000 },    // 1cm ~ 100m
  height: { min: 1, max: 10000 },   // 1cm ~ 100m
  weight: { min: 0.01, max: 100000 }, // 0.01kg ~ 100t
  quantity: { min: 1, max: 9999 },
} as const
