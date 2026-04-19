import { app, BrowserWindow, shell, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { is } from '@electron-toolkit/utils'
import fs from 'fs'
import { vault, VpnProfile } from './vault'
import { OpenVPNManager } from './openvpn'

let vpnManager: OpenVPNManager | null = null;

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
  
  vpnManager = new OpenVPNManager(mainWindow)
}

function setupIpcHandlers() {
  ipcMain.handle('vault:unlock', (_event, masterPassword) => {
    if (!vault.isInitialized()) {
      vault.initialize(masterPassword)
      return { success: true, message: 'Vault initialized' }
    } else {
      vault.unlock(masterPassword)
      return { success: true, profiles: vault.getProfiles() }
    }
  })

  ipcMain.handle('vault:check', () => {
    return { 
      initialized: vault.isInitialized(),
      meta: vault.getMeta()
    }
  })

  ipcMain.handle('vault:reset', () => {
    vault.reset()
    return { success: true }
  })

  ipcMain.handle('vpn:connect', async (_event, profileId) => {
    if (vpnManager) await vpnManager.connect(profileId)
  })

  ipcMain.handle('vpn:disconnect', async () => {
    if (vpnManager) await vpnManager.disconnect()
  })

  ipcMain.handle('vpn:importOvpn', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      title: 'Select .ovpn file',
      filters: [{ name: 'OpenVPN Files', extensions: ['ovpn', 'conf'] }],
      properties: ['openFile']
    })
    
    if (canceled || filePaths.length === 0) return null
    return fs.readFileSync(filePaths[0], 'utf-8')
  })

  ipcMain.handle('vpn:saveProfile', (_event, profile: VpnProfile) => {
    vault.saveProfile(profile)
    return vault.getProfiles()
  })

  ipcMain.handle('vpn:deleteProfile', (_event, id: string) => {
    vault.deleteProfile(id)
    return vault.getProfiles()
  })
}

app.whenReady().then(() => {
  setupIpcHandlers()
  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
