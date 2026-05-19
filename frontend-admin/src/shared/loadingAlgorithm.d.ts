import type { CargoItem, LoadingPlan, PlacedCargo, VehicleType, Placement, Orientation, ExtremePoint } from '@/types'

export const vehicleTypes: VehicleType[]
export const FLATBED_HEIGHT_FACTOR: number
export const LARGE_THRESHOLD: number

export function overlaps(a: Placement, b: Placement): boolean
export function inBounds(p: Placement, vl: number, vw: number, vh: number): boolean
export function hasCollision(p: Placement, placed: Placement[]): boolean
export function hasSupport(p: Placement, placed: Placement[], supportThreshold: number): boolean
export function expandCargo(cargoList: CargoItem[]): CargoItem[]
export function getOrientations(cargo: CargoItem, isFlatbed: boolean): Orientation[]
export function generatePoints(placed: Placement[], vl: number, vw: number): ExtremePoint[]
export function pointScore(pt: ExtremePoint, isFlatbed: boolean): number

export function loadIntoSpace(
  space: { length: number; width: number; height: number; isFlatbed: boolean; offsetX: number },
  cargoItems: CargoItem[],
  options?: { shouldStop?: () => boolean; maxItems?: number }
): { placed: PlacedCargo[]; remaining: CargoItem[] }

export function loadDoubleVehicle(
  vehicle: VehicleType,
  expanded: CargoItem[],
  options?: { shouldStop?: () => boolean; maxItems?: number }
): PlacedCargo[] | null

export function tryLoadVehicle(
  vehicle: VehicleType,
  cargoList: CargoItem[],
  options?: { shouldStop?: () => boolean; maxItems?: number }
): PlacedCargo[] | null

export function scorePlan(plan: LoadingPlan): number

export function generateLoadingPlans(
  cargoList: CargoItem[],
  options?: { shouldStop?: () => boolean; maxItems?: number }
): LoadingPlan[]

declare const loadingAlgorithm: {
  vehicleTypes: typeof vehicleTypes
  FLATBED_HEIGHT_FACTOR: typeof FLATBED_HEIGHT_FACTOR
  LARGE_THRESHOLD: typeof LARGE_THRESHOLD
  overlaps: typeof overlaps
  inBounds: typeof inBounds
  hasCollision: typeof hasCollision
  hasSupport: typeof hasSupport
  expandCargo: typeof expandCargo
  getOrientations: typeof getOrientations
  generatePoints: typeof generatePoints
  pointScore: typeof pointScore
  loadIntoSpace: typeof loadIntoSpace
  loadDoubleVehicle: typeof loadDoubleVehicle
  tryLoadVehicle: typeof tryLoadVehicle
  scorePlan: typeof scorePlan
  generateLoadingPlans: typeof generateLoadingPlans
}

export default loadingAlgorithm
