import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { CargoItem, CargoItemInput, LoadingPlan, ComputeSource } from '@/types'
import { CARGO_COLORS } from '@/data/vehicles'
import { generateLoadingPlans } from '@/utils/loadingAlgorithm'

export const useCargoStore = defineStore('cargo', () => {
  const cargoList = ref<CargoItem[]>([])
  const loadingPlans = ref<LoadingPlan[]>([])
  const selectedPlanIndex = ref(0)
  const isCalculating = ref(false)
  /** 是否使用云端计算（当前为本地模式） */
  const useCloudCompute = ref(false)
  /** 上次计算来源 */
  const lastComputeSource = ref<ComputeSource>('')

  const totalVolume = computed(() => {
    return cargoList.value.reduce((sum, item) => {
      return sum + (item.length * item.width * item.height * item.quantity) / 1000000
    }, 0)
  })

  const totalWeight = computed(() => {
    return cargoList.value.reduce((sum, item) => {
      return sum + item.weight * item.quantity
    }, 0)
  })

  const totalPieces = computed(() => {
    return cargoList.value.reduce((sum, item) => sum + item.quantity, 0)
  })

  const selectedPlan = computed(() => {
    return loadingPlans.value[selectedPlanIndex.value] || null
  })

  let idCounter = 0

  function addCargo(item: CargoItemInput) {
    const id = `cargo-${++idCounter}`
    const color = CARGO_COLORS[cargoList.value.length % CARGO_COLORS.length]
    cargoList.value.push({ ...item, id, color, canRotate: true })
  }

  function removeCargo(id: string) {
    const idx = cargoList.value.findIndex(c => c.id === id)
    if (idx > -1) cargoList.value.splice(idx, 1)
  }

  function updateCargo(id: string, updates: Partial<CargoItem>) {
    const item = cargoList.value.find(c => c.id === id)
    if (item) Object.assign(item, updates)
  }

  function clearCargo() {
    cargoList.value = []
    loadingPlans.value = []
    selectedPlanIndex.value = 0
  }

  /**
   * 计算装载方案
   * 直接使用本地算法计算（无需 uniCloud 环境）
   */
  async function calculatePlans() {
    if (cargoList.value.length === 0) return
    isCalculating.value = true
    try {
      loadingPlans.value = generateLoadingPlans(cargoList.value)
      selectedPlanIndex.value = 0
      lastComputeSource.value = 'local'
      console.log('[配载计算] 本地计算完成')
    } finally {
      isCalculating.value = false
    }
  }

  function selectPlan(index: number) {
    selectedPlanIndex.value = index
  }

  /** 保存方案（本地模式下不可用） */
  async function savePlan(_remark?: string) {
    return { success: false, message: '本地模式下暂不支持云端保存' }
  }

  /** 加载历史方案（本地模式下不可用） */
  async function loadHistory(_page = 1, _pageSize = 20) {
    return { success: false, message: '本地模式下暂不支持历史记录', list: [] as any[], total: 0 }
  }

  /** 删除历史方案（本地模式下不可用） */
  async function deleteHistory(_id: string) {
    return { success: false, message: '本地模式下暂不支持此操作' }
  }

  function loadDemoData() {
    clearCargo()
    const demoItems: CargoItemInput[] = [
      { name: '大型机械设备', length: 200, width: 150, height: 180, weight: 800, quantity: 2 },
      { name: '电子产品箱', length: 80, width: 60, height: 50, weight: 30, quantity: 15 },
      { name: '家具板材', length: 240, width: 120, height: 20, weight: 50, quantity: 20 },
      { name: '化工桶装', length: 60, width: 60, height: 90, weight: 100, quantity: 8 },
      { name: '纺织品包', length: 100, width: 80, height: 70, weight: 25, quantity: 12 },
      { name: '钢管捆', length: 600, width: 30, height: 30, weight: 200, quantity: 5 },
      { name: '食品箱', length: 50, width: 40, height: 35, weight: 20, quantity: 30 },
      { name: '汽车配件', length: 120, width: 90, height: 60, weight: 45, quantity: 6 },
    ]
    demoItems.forEach(item => addCargo(item))
  }

  return {
    cargoList,
    loadingPlans,
    selectedPlanIndex,
    isCalculating,
    useCloudCompute,
    lastComputeSource,
    totalVolume,
    totalWeight,
    totalPieces,
    selectedPlan,
    addCargo,
    removeCargo,
    updateCargo,
    clearCargo,
    calculatePlans,
    selectPlan,
    savePlan,
    loadHistory,
    deleteHistory,
    loadDemoData,
  }
})
