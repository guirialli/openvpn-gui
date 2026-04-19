import { contextBridge, ipcRenderer } from "electron"

// Custom APIs for renderer
const api = {
  // Vault and Auth
  checkVault: () => ipcRenderer.invoke('vault:check'),
  unlockVault: (masterPassword: string) => ipcRenderer.invoke('vault:unlock', masterPassword),
  resetVault: () => ipcRenderer.invoke('vault:reset'),
  
  // VPN Management
  connectVpn: (profileId: string) => ipcRenderer.invoke('vpn:connect', profileId),
  disconnectVpn: (profileId: string) => ipcRenderer.invoke('vpn:disconnect', profileId),
  importOvpnFile: () => ipcRenderer.invoke('vpn:importOvpn'),
  saveProfile: (profile: any) => ipcRenderer.invoke('vpn:saveProfile', profile),
  deleteProfile: (id: string) => ipcRenderer.invoke('vpn:deleteProfile', id),
  
  // Events
  onVpnLog: (callback: (log: string) => void) => {
    ipcRenderer.on('vpn:log', (_event, log) => callback(log))
  },
  onVpnStatusChange: (callback: (status: string) => void) => {
    ipcRenderer.on('vpn:status', (_event, status) => callback(status))
  }
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', {
      ipcRenderer: {
        send: (channel: string, data: any) => ipcRenderer.send(channel, data),
        on: (channel: string, func: (...args: any[]) => void) => {
          ipcRenderer.on(channel, (event, ...args) => func(...args))
        }
      }
    })
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = { ipcRenderer }
  // @ts-ignore (define in dts)
  window.api = api
}
