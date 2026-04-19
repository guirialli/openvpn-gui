import os from 'os'
import path from 'path'
import fs from 'fs'
import { spawn, ChildProcess } from 'child_process'
import { BrowserWindow } from 'electron'
import { vault } from './vault'

export class OpenVPNManager {
  private activeProcess: ChildProcess | null = null
  private mainWindow: BrowserWindow

  constructor(mainWindow: BrowserWindow) {
    this.mainWindow = mainWindow
  }

  async connect(profileId: string) {
    if (this.activeProcess) {
      throw new Error('A VPN connection is already active.')
    }

    const profiles = vault.getProfiles()
    const profile = profiles.find(p => p.id === profileId)
    if (!profile) throw new Error('Profile not found.')

    // 1. Write the temp ovpn and auth files
    const tmpDir = os.tmpdir()
    const ovpnPath = path.join(tmpDir, `openvpn_${profileId}.ovpn`)
    const authPath = path.join(tmpDir, `openvpn_${profileId}_auth.txt`)

    let ovpnContent = profile.ovpnConfig

    if (profile.username && profile.password) {
      fs.writeFileSync(authPath, `${profile.username}\n${profile.password}\n`, { mode: 0o600 })
      // Make sure the config uses this auth file
      if (!ovpnContent.includes('auth-user-pass')) {
        ovpnContent += `\nauth-user-pass ${authPath}\n`
      } else {
        ovpnContent = ovpnContent.replace(/auth-user-pass.*/, `auth-user-pass ${authPath}`)
      }
    }

    fs.writeFileSync(ovpnPath, ovpnContent, { mode: 0o600 })

    this.sendStatus('Connecting...')

    // 2. Spawn the process via pkexec
    // We launch openvpn using pkexec so if it needs root, the desktop environment will ask for user password.
    this.activeProcess = spawn('pkexec', ['openvpn', '--config', ovpnPath])

    if (this.activeProcess.stdout) {
      this.activeProcess.stdout.on('data', (data) => {
        const text = data.toString()
        this.sendLog(text)
        this.parseStatus(text)
      })
    }

    if (this.activeProcess.stderr) {
      this.activeProcess.stderr.on('data', (data) => {
        this.sendLog(data.toString())
      })
    }

    this.activeProcess.on('close', (code) => {
      this.sendLog(`OpenVPN process exited with code ${code}`)
      this.sendStatus('Disconnected')
      this.activeProcess = null
      
      // Clean up files
      if (fs.existsSync(ovpnPath)) fs.unlinkSync(ovpnPath)
      if (fs.existsSync(authPath)) fs.unlinkSync(authPath)
    })
  }

  async disconnect() {
    if (this.activeProcess) {
      this.sendStatus('Disconnecting...')
      // pkexec runs openvpn as root, so just killing the spawned pkexec might not kill openvpn directly or reliably.
      // Better way is to execute a pkexec killall openvpn, or send SIGTERM to the process group. 
      // For MVP, sending kill to the child process might work depending on polkit implementation, 
      // but to be safe we can use pkexec kill.
      spawn('pkexec', ['killall', 'openvpn'])
      // as a fallback:
      this.activeProcess.kill('SIGTERM')
    } else {
      this.sendStatus('Disconnected')
    }
  }

  private sendLog(log: string) {
    if (!this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send('vpn:log', log)
    }
  }

  private sendStatus(status: string) {
    if (!this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send('vpn:status', status)
    }
  }

  private parseStatus(text: string) {
    const lower = text.toLowerCase()
    if (lower.includes('initialization sequence completed')) {
      this.sendStatus('Connected')
    } else if (lower.includes('auth-failed')) {
      this.sendStatus('Authentication Failed')
      this.disconnect()
    } else if (lower.includes('resolving')) {
      this.sendStatus('Resolving Host...')
    } else if (lower.includes('peer connection initiated')) {
      this.sendStatus('Authenticating...')
    }
  }
}
