import './styles/index.css'
import { t, setLanguage, getLanguage } from './i18n'
import type { VpnProfile } from './env'

let activeProfiles: VpnProfile[] = []
let currentConnectedId: string | null = null
let editingProfileId: string | null = null
let lockoutInterval: any = null

async function renderApp() {
  const vaultCheck = await window.api.checkVault()
  const isInitialized = vaultCheck.initialized
  const meta = vaultCheck.meta

  const app = document.getElementById('app')
  if (!app) return

  app.innerHTML = `
    <select id="lang-selector" style="position: absolute; top: 16px; right: 16px; background: rgba(0,0,0,0.5); border: 1px solid var(--card-border); color: white; padding: 6px; border-radius: 4px; z-index: 999; outline: none; cursor: pointer;">
      <option value="en" ${getLanguage() === 'en' ? 'selected' : ''}>${t('lang.en')}</option>
      <option value="pt" ${getLanguage() === 'pt' ? 'selected' : ''}>${t('lang.pt')}</option>
      <option value="es" ${getLanguage() === 'es' ? 'selected' : ''}>${t('lang.es')}</option>
    </select>
    
    <div class="screen" id="lock-screen">
      <div class="glass-card">
        <h1>${t('vault.title')}</h1>
        <p id="vault-subtitle">${t('vault.subtitle')}</p>
        <input type="password" id="vault-password" placeholder="${t('vault.placeholder')}" />
        <button id="unlock-btn">${t('vault.button')}</button>
        ${isInitialized ? `<button id="reset-vault-btn" style="margin-top: 16px; background: transparent; border: 1px solid #ff5555; color: #ff5555; font-size: 12px; padding: 8px; cursor: pointer;">${t('button.reset_vault')}</button>` : ''}
      </div>
    </div>
    
    <div class="screen" id="dashboard-screen" style="display: none; align-items: start; padding: 40px; box-sizing: border-box; overflow-y: auto;">
      <div class="glass-card" style="width: 100%; height: auto; max-height: 100%; max-width: 800px; display: flex; flex-direction: column;">
        <h1 style="border-bottom: 1px solid var(--card-border); padding-bottom: 16px; width: 100%; margin-top: 0; display: flex; justify-content: space-between; align-items: center;">
          ${t('dashboard.title')}
          <button id="add-profile-btn" style="width: auto; padding: 8px 16px; font-size: 14px; cursor: pointer;">${t('dashboard.add_profile')}</button>
        </h1>
        <div id="profile-list" style="flex: 1; overflow-y: auto; width: 100%; margin-top: 16px;"></div>
        <div id="logs" style="height: 150px; background: rgba(0,0,0,0.3); border-radius: 8px; margin-top: 16px; padding: 12px; font-family: monospace; font-size: 12px; overflow-y: auto; width: 100%; text-align: left; box-sizing: border-box;">> OpenVPN GUI Started...</div>
      </div>
    </div>

    <!-- Modal for New/Edit Connection -->
    <div id="modal-screen" style="display: none; position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.5); z-index: 100; justify-content: center; align-items: center; backdrop-filter: blur(5px);">
      <div class="glass-card" style="width: 500px; max-width: 90vw; max-height: 90vh; overflow-y: auto;">
        <h2 style="margin-top: 0;" id="form-title">${t('form.title')}</h2>
        
        <input type="text" id="form-name" placeholder="${t('form.name_ph')}" />
        <input type="text" id="form-desc" placeholder="${t('form.desc_ph')}" />
        <input type="text" id="form-user" placeholder="${t('form.user_ph')}" />
        <input type="password" id="form-pass" placeholder="${t('form.pass_ph')}" />
        
        <div style="display: flex; gap: 8px; margin-bottom: 8px; width: 100%;">
          <button id="form-import" style="background: var(--card-border); color: var(--text-main); cursor: pointer;">${t('form.import_btn')}</button>
        </div>
        <textarea id="form-ovpn" placeholder="${t('form.ovpn_ph')}" style="width: 100%; height: 100px; background: rgba(0,0,0,0.2); border: 1px solid var(--card-border); border-radius: 8px; color: white; padding: 12px; box-sizing: border-box; resize: vertical; margin-bottom: 16px; font-family: monospace; outline: none;"></textarea>
        
        <div style="display: flex; gap: 12px; width: 100%;">
          <button id="form-cancel" style="background: transparent; border: 1px solid var(--card-border); cursor: pointer;">${t('form.cancel_btn')}</button>
          <button id="form-save" style="cursor: pointer;">${t('form.save_btn')}</button>
        </div>
      </div>
    </div>
  `

  const unlockBtn = document.getElementById('unlock-btn') as HTMLButtonElement
  const passInput = document.getElementById('vault-password') as HTMLInputElement
  const subtitle = document.getElementById('vault-subtitle')
  const resetBtn = document.getElementById('reset-vault-btn')

  function checkLockout(lockoutUntil: number) {
    if (lockoutInterval) clearInterval(lockoutInterval)
    const update = () => {
      const now = Date.now()
      if (now < lockoutUntil) {
        passInput.disabled = true
        unlockBtn.disabled = true
        unlockBtn.style.opacity = '0.5'
        const leftSecs = Math.ceil((lockoutUntil - now) / 1000)
        subtitle!.innerText = `${t('msg.locked')} (${leftSecs}s)`
        subtitle!.style.color = '#ff5555'
      } else {
        passInput.disabled = false
        unlockBtn.disabled = false
        unlockBtn.style.opacity = '1'
        subtitle!.innerText = t('vault.subtitle')
        subtitle!.style.color = 'var(--text-muted)'
        if (lockoutInterval) clearInterval(lockoutInterval)
      }
    }
    update()
    if (lockoutUntil > Date.now()) {
      lockoutInterval = setInterval(update, 1000)
    }
  }

  // Initial check
  if (meta && meta.lockoutUntil) {
    checkLockout(meta.lockoutUntil)
  }

  resetBtn?.addEventListener('click', async () => {
    if (window.confirm(t('confirm.reset'))) {
      await window.api.resetVault()
      window.location.reload()
    }
  })

  unlockBtn?.addEventListener('click', async () => {
    if (!passInput.value) return;
    try {
      const res = await window.api.unlockVault(passInput.value)
      if (res.success) {
        if (res.profiles) activeProfiles = res.profiles
        document.getElementById('lock-screen')!.style.display = 'none'
        document.getElementById('dashboard-screen')!.style.display = 'flex'
        renderDashboard()
      }
    } catch (err) {
      if (String(err).includes('TOO_MANY_ATTEMPTS')) {
        // Reload checkVault to get updated meta just in case
        const check = await window.api.checkVault()
        checkLockout(check.meta.lockoutUntil)
      } else if (String(err).includes('Invalid master password')) {
        alert(t('error.invalid_pass'))
        const check = await window.api.checkVault()
        if (check.meta && check.meta.lockoutUntil > Date.now()) {
           checkLockout(check.meta.lockoutUntil)
        }
      } else {
        alert(t('error.unlock') + ': ' + err)
      }
    }
  })

  // Language Events
  document.getElementById('lang-selector')?.addEventListener('change', (e) => {
    setLanguage((e.target as HTMLSelectElement).value)
  })

  // Modal Events
  document.getElementById('add-profile-btn')?.addEventListener('click', () => {
    editingProfileId = null
    document.getElementById('form-title')!.innerText = t('form.title')
    resetForm()
    document.getElementById('modal-screen')!.style.display = 'flex'
  })

  document.getElementById('form-cancel')?.addEventListener('click', () => {
    document.getElementById('modal-screen')!.style.display = 'none'
    resetForm()
  })

  document.getElementById('form-import')?.addEventListener('click', async () => {
    const ovpnData = await window.api.importOvpnFile()
    if (ovpnData) {
      ;(document.getElementById('form-ovpn') as HTMLTextAreaElement).value = ovpnData
    }
  })

  document.getElementById('form-save')?.addEventListener('click', async () => {
    const name = (document.getElementById('form-name') as HTMLInputElement).value
    const user = (document.getElementById('form-user') as HTMLInputElement).value
    const pass = (document.getElementById('form-pass') as HTMLInputElement).value
    const ovpn = (document.getElementById('form-ovpn') as HTMLTextAreaElement).value

    if (!name || !ovpn) {
      alert('Name and .ovpn content are required')
      return
    }

    const newProfile: VpnProfile = {
      id: editingProfileId || Math.random().toString(36).substr(2, 9),
      name: name,
      ovpnConfig: ovpn,
      username: user || undefined,
      password: pass || undefined
    }

    try {
      activeProfiles = await window.api.saveProfile(newProfile)
      document.getElementById('modal-screen')!.style.display = 'none'
      resetForm()
      renderDashboard()
    } catch (err) {
      alert('Error saving profile: ' + err)
    }
  })

  // Event Delegation for Profile List Buttons
  document.getElementById('profile-list')?.addEventListener('click', async (e) => {
    const target = (e.target as HTMLElement).closest('.action-btn') as HTMLElement;
    if (!target) return;
    
    const action = target.getAttribute('data-action');
    const id = target.getAttribute('data-id');
    if (!id || !action) return;

    if (action === 'connect') {
      if (currentConnectedId && currentConnectedId !== id) {
        alert('A different VPN is currently active. Please disconnect it first.')
        return
      }
      currentConnectedId = id
      window.api.connectVpn(id).catch(err => alert(err))
      renderDashboard()
    } else if (action === 'disconnect') {
      window.api.disconnectVpn().catch(err => alert(err))
    } else if (action === 'edit') {
      if (currentConnectedId === id) {
        alert('Cannot edit an active connection. Disconnect first.')
        return
      }
      const profile = activeProfiles.find(p => p.id === id)
      if (profile) {
        editingProfileId = profile.id
        document.getElementById('form-title')!.innerText = t('form.edit_title');
        (document.getElementById('form-name') as HTMLInputElement).value = profile.name || '';
        (document.getElementById('form-user') as HTMLInputElement).value = profile.username || '';
        (document.getElementById('form-pass') as HTMLInputElement).value = profile.password || '';
        (document.getElementById('form-ovpn') as HTMLTextAreaElement).value = profile.ovpnConfig || '';
        document.getElementById('modal-screen')!.style.display = 'flex'
      }
    } else if (action === 'delete') {
      if (currentConnectedId === id) {
        alert('Cannot delete an active connection. Disconnect first.')
        return
      }
      if (window.confirm(t('confirm.delete'))) {
        try {
          activeProfiles = await window.api.deleteProfile(id)
          renderDashboard()
        } catch (err) {
          alert('Error deleting profile: ' + err)
        }
      }
    }
  })

  window.api.onVpnLog((log: string) => {
    const logsEl = document.getElementById('logs')
    if (logsEl) {
      logsEl.innerText += '\n' + log
      logsEl.scrollTop = logsEl.scrollHeight
    }
  })

  window.api.onVpnStatusChange((status: string) => {
    const logsEl = document.getElementById('logs')
    if (logsEl) {
      logsEl.innerText += '\n> STATUS: ' + status
      logsEl.scrollTop = logsEl.scrollHeight
    }
    
    if (status.includes('Disconnected') || status.includes('Exited') || status.includes('Failed')) {
      currentConnectedId = null
      renderDashboard()
    }
    if (status.includes('Connected')) {
      renderDashboard()
    }
  })
}

function resetForm() {
  editingProfileId = null;
  (document.getElementById('form-name') as HTMLInputElement).value = '';
  (document.getElementById('form-desc') as HTMLInputElement).value = '';
  (document.getElementById('form-user') as HTMLInputElement).value = '';
  (document.getElementById('form-pass') as HTMLInputElement).value = '';
  (document.getElementById('form-ovpn') as HTMLTextAreaElement).value = '';
}

function renderDashboard() {
  const profileList = document.getElementById('profile-list')
  if (!profileList) return

  if (activeProfiles.length === 0) {
    profileList.innerHTML = `<p style="text-align: center; color: var(--text-muted);">${t('dashboard.no_profiles')}</p>`
    return
  }

  profileList.innerHTML = activeProfiles.map(p => {
    const isActive = p.id === currentConnectedId;
    const borderCol = isActive ? 'rgba(74, 144, 226, 0.5)' : 'var(--card-border)';
    
    return `
      <div style="background: rgba(255,255,255,0.05); border: 1px solid ${borderCol}; padding: 16px; border-radius: 8px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; width: 100%; box-sizing: border-box;">
        <div style="display: flex; flex-direction: column;">
          <h3 style="margin: 0 0 4px 0">${p.name} ${isActive ? '<span style="color:#4a90e2; font-size: 12px;">(Active)</span>' : ''}</h3>
          <small style="color: var(--text-muted)">${p.id}</small>
          <div style="margin-top: 8px; display: flex; gap: 8px;">
             <button class="action-btn" data-action="edit" data-id="${p.id}" style="background: transparent; color: var(--text-main); font-size: 12px; padding: 4px 8px; width: auto; border: 1px solid var(--card-border); cursor: pointer;">${t('action.edit')}</button>
             <button class="action-btn" data-action="delete" data-id="${p.id}" style="background: transparent; color: #ff5555; font-size: 12px; padding: 4px 8px; width: auto; border: 1px solid #ff5555; cursor: pointer;">${t('action.delete')}</button>
          </div>
        </div>
        <div>
          ${!isActive 
            ? `<button class="action-btn" data-action="connect" data-id="${p.id}" style="width: auto; padding: 8px 16px; margin-right: 8px; cursor: pointer;">${t('dashboard.connect')}</button>`
            : `<button class="action-btn" data-action="disconnect" data-id="${p.id}" style="width: auto; padding: 8px 16px; background: rgba(255, 50, 50, 0.4); border: 1px solid #ff5555; cursor: pointer;">${t('dashboard.disconnect')}</button>`
          }
        </div>
      </div>
    `
  }).join('')
}

renderApp()
