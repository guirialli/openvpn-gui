import { app } from 'electron'
import { join } from 'path'
import fs from 'fs'
import { encryptData, decryptData, EncryptedData } from './crypto'

// The format of the unencrypted vault data
export interface VpnProfile {
  id: string
  name: string
  ovpnConfig: string
  username?: string
  password?: string
  lastConnected?: number
}

interface VaultData {
  profiles: VpnProfile[]
  settings: Record<string, any>
}

interface VaultMeta {
  failedAttempts: number
  lockoutUntil: number
}

class Vault {
  private vaultPath: string
  private metaPath: string
  private masterPassword?: string
  private unlockedData?: VaultData

  constructor() {
    this.vaultPath = join(app.getPath('userData'), 'vault.enc')
    this.metaPath = join(app.getPath('userData'), 'vault-meta.json')
  }

  isInitialized(): boolean {
    return fs.existsSync(this.vaultPath)
  }

  private readMeta(): VaultMeta {
    if (fs.existsSync(this.metaPath)) {
      try {
        return JSON.parse(fs.readFileSync(this.metaPath, 'utf8')) as VaultMeta
      } catch (e) {}
    }
    return { failedAttempts: 0, lockoutUntil: 0 }
  }

  private saveMeta(meta: VaultMeta): void {
    fs.writeFileSync(this.metaPath, JSON.stringify(meta), 'utf8')
  }

  getMeta(): VaultMeta {
    return this.readMeta();
  }

  initialize(password: string): void {
    if (this.isInitialized()) throw new Error('Vault already initialized')
    this.masterPassword = password
    this.unlockedData = { profiles: [], settings: {} }
    this.save()
    this.saveMeta({ failedAttempts: 0, lockoutUntil: 0 })
  }

  unlock(password: string): VaultData {
    if (!this.isInitialized()) throw new Error('Vault not initialized')
    
    let meta = this.readMeta()
    if (meta.lockoutUntil > Date.now()) {
      throw new Error('TOO_MANY_ATTEMPTS')
    }

    const raw = fs.readFileSync(this.vaultPath, 'utf8')
    const encryptedData = JSON.parse(raw) as EncryptedData
    
    try {
      const decrypted = decryptData(encryptedData, password)
      this.unlockedData = JSON.parse(decrypted) as VaultData
      this.masterPassword = password
      
      meta.failedAttempts = 0
      meta.lockoutUntil = 0
      this.saveMeta(meta)
      
      return this.unlockedData
    } catch (err) {
      meta.failedAttempts += 1
      if (meta.failedAttempts >= 5) {
        meta.lockoutUntil = Date.now() + 3 * 60 * 1000 // 3 minutes
      }
      this.saveMeta(meta)
      throw new Error('Invalid master password')
    }
  }

  reset(): void {
    this.lock()
    if (fs.existsSync(this.vaultPath)) fs.unlinkSync(this.vaultPath)
    if (fs.existsSync(this.metaPath)) fs.unlinkSync(this.metaPath)
  }

  lock(): void {
    this.unlockedData = undefined
    this.masterPassword = undefined
  }

  isUnlocked(): boolean {
    return this.masterPassword !== undefined && this.unlockedData !== undefined
  }

  getProfiles(): VpnProfile[] {
    if (!this.isUnlocked()) throw new Error('Vault is locked')
    return this.unlockedData!.profiles
  }

  saveProfile(profile: VpnProfile): void {
    if (!this.isUnlocked()) throw new Error('Vault is locked')
    const existingIndex = this.unlockedData!.profiles.findIndex(p => p.id === profile.id)
    if (existingIndex >= 0) {
      this.unlockedData!.profiles[existingIndex] = profile
    } else {
      this.unlockedData!.profiles.push(profile)
    }
    this.save()
  }
  
  deleteProfile(id: string): void {
    if (!this.isUnlocked()) throw new Error('Vault is locked')
    this.unlockedData!.profiles = this.unlockedData!.profiles.filter(p => p.id !== id)
    this.save()
  }

  private save(): void {
    if (!this.isUnlocked()) return
    const textData = JSON.stringify(this.unlockedData)
    const encrypted = encryptData(textData, this.masterPassword!)
    fs.writeFileSync(this.vaultPath, JSON.stringify(encrypted, null, 2), 'utf8')
  }
}

export const vault = new Vault()
