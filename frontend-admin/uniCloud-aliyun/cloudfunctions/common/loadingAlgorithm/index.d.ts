declare module '@shared/loadingAlgorithm' {
  interface CargoItem {
    id: string
    name: string
    length: number
    width: number
    height: number
    weight: number
    quantity: number
    color?: string
  }

  interface VehicleSection {
    name: string
    length: number
    width: number
    height: number
    offsetX: number
  }

  interface VehicleType {
    id: string
    name: string
    category: 'standard' | 'double' | 'flatbed'
    volume: number
    length: number
    width: number
    height: number
    maxWeight: number
    description: string
    effectiveHeight?: number
    sections?: VehicleSection[]
  }

  interface Placement {
    x: number
    y: number
    z: number
    l: number
    w: number
    h: number
  }

  interface ExtremePoint {
    x: number
    y: number
    z: number
  }

  interface Orientation {
    l: number
    w: number
    h: number
  }

  interface PlacedCargo {
    cargo: CargoItem
    x: number
    y: number
    z: number
    rotated: boolean
    actualLength: number
    actualWidth: number
    actualHeight: number
  }

  interface SpaceConfig {
    length: number
    width: number
    height: number
    isFlatbed: boolean
    offsetX: number
  }

  interface LoadingPlan {
    vehicle: VehicleType
    placements: PlacedCargo[]
    volumeUtilization: number
    weightUtilization: number
    totalVolume: number
    totalWeight: number
    score: number
  }

  interface GenerateOptions {
    startTime?: number
    timeoutMs?: number
    maxExpandedItems?: number
  }

  export const vehicleTypes: VehicleType[]
  export const FLATBED_HEIGHT_FACTOR: number
  export const LARGE_THRESHOLD: number
  export const DEFAULT_TIMEOUT_MS: number

  export function overlaps(a: Placement, b: Placement): boolean
  export function inBounds(p: Placement, vl: number, vw: number, vh: number): boolean
  export function hasCollision(p: Placement, placed: Placement[]): boolean
  export function hasSupport(p: Placement, placed: Placement[], threshold: number): boolean
  export function expandCargo(cargoList: CargoItem[]): CargoItem[]
  export function getOrientations(cargo: CargoItem, isFlatbed: boolean): Orientation[]
  export function generatePoints(placed: Placement[], vl: number, vw: number): ExtremePoint[]
  export function pointScore(pt: ExtremePoint, isFlatbed: boolean): number
  export function loadIntoSpace(space: SpaceConfig, cargoItems: CargoItem[], startTime?: number, timeoutMs?: number): { placed: PlacedCargo[]; remaining: CargoItem[] }
  export function loadDoubleVehicle(vehicle: VehicleType, expanded: CargoItem[], startTime?: number, timeoutMs?: number): PlacedCargo[] | null
  export function tryLoadVehicle(vehicle: VehicleType, cargoList: CargoItem[], startTime?: number, timeoutMs?: number): PlacedCargo[] | null
  export function scorePlan(plan: LoadingPlan, vTypes?: VehicleType[]): number
  export function generateLoadingPlans(cargoList: CargoItem[], options?: GenerateOptions): LoadingPlan[]
}
