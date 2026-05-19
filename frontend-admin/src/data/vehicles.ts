import type { VehicleType } from '@/types'
import { VehicleCategoryLabel } from '@/types'
import { vehicleTypes as sharedVehicleTypes } from '@shared/loadingAlgorithm'

export const vehicleTypes: VehicleType[] = sharedVehicleTypes as VehicleType[]

export function getVehiclesByCategory(category: VehicleType['category']): VehicleType[] {
  return vehicleTypes.filter(v => v.category === category)
}

export function getCategoryLabel(category: VehicleType['category']): string {
  return VehicleCategoryLabel[category]
}

export const CARGO_COLORS = [
  '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6',
  '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1',
  '#14b8a6', '#e11d48', '#a855f7', '#0ea5e9', '#65a30d',
]
