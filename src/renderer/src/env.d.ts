export interface VpnProfile {
  id: string
  name: string
  ovpnConfig: string
  username?: string
  password?: string
  lastConnected?: number
}

export interface VaultMeta {
  failedAttempts: number
  lockoutUntil: number
}

export interface ElectronAPI {
  checkVault: () => Promise<{ initialized: boolean, meta: VaultMeta }>
  unlockVault: (password: string) => Promise<{ success: boolean; message?: string; profiles?: VpnProfile[] }>
  resetVault: () => Promise<{ success: boolean }>
  connectVpn: (profileId: string) => Promise<void>
  disconnectVpn: () => Promise<void>
  importOvpnFile: () => Promise<string | null>
  saveProfile: (profile: VpnProfile) => Promise<VpnProfile[]>
  deleteProfile: (id: string) => Promise<VpnProfile[]>
  onVpnLog: (callback: (log: string) => void) => void
  onVpnStatusChange: (callback: (status: string) => void) => void
}

declare global {
  interface Window {
    api: ElectronAPI
  }
}
