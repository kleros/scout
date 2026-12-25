import { DepositParams } from './fetchRegistryDeposits'

export interface RegistryMetadata {
  address: string
  tcrTitle: string
  tcrDescription: string
  policyURI: string
  logoURI: string
}
export interface FocusedRegistry {
  numberOfAbsent: number
  numberOfRegistered: number
  numberOfClearingRequested: number
  numberOfChallengedClearing: number
  numberOfRegistrationRequested: number
  numberOfChallengedRegistrations: number
  metadata: RegistryMetadata
  deposits: DepositParams
}

export interface ItemCounts {
  'single-tags': FocusedRegistry
  'tags-queries': FocusedRegistry
  'cdn': FocusedRegistry
  'tokens': FocusedRegistry
}


type Counts = Pick<
  FocusedRegistry,
  | 'numberOfRegistrationRequested'
  | 'numberOfClearingRequested'
  | 'numberOfChallengedRegistrations'
  | 'numberOfChallengedClearing'
>

/** Requests anyone can still challenge. */
export const openCount = (list: Counts): number => list.numberOfRegistrationRequested + list.numberOfClearingRequested

/** Requests the jurors are deciding. */
export const courtCount = (list: Counts): number => list.numberOfChallengedRegistrations + list.numberOfChallengedClearing
