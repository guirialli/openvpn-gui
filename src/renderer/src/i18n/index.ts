const dict: Record<string, Record<string, string>> = {
  pt: {
    'vault.title': '🔒 Cofre',
    'vault.subtitle': 'Desbloqueie o cofre ou crie um novo',
    'vault.button': 'Continuar',
    'vault.placeholder': 'Senha Mestre',
    'dashboard.title': 'Gerenciador OpenVPN',
    'dashboard.no_profiles': 'Nenhum perfil encontrado.',
    'dashboard.connect': 'Conectar',
    'dashboard.disconnect': 'Desconectar',
    'dashboard.add_profile': '+ Nova Conexão',
    'status.disconnected': 'Desconectado',
    'form.title': 'Nova Conexão VPN',
    'form.edit_title': 'Editar Conexão',
    'form.name_ph': 'Nome da Conexão',
    'form.desc_ph': 'Descrição (Opcional)',
    'form.user_ph': 'Usuário (Opcional)',
    'form.pass_ph': 'Senha (Opcional)',
    'form.ovpn_ph': 'Conteúdo do Arquivo .ovpn',
    'form.import_btn': 'Importar Arquivo .ovpn',
    'form.cancel_btn': 'Cancelar',
    'form.save_btn': 'Salvar Conexão',
    'action.edit': 'Editar',
    'action.delete': 'Remover',
    'confirm.delete': 'Tem certeza que deseja remover esta conexão?',
    'error.invalid_pass': 'Senha mestra incorreta!',
    'error.unlock': 'Erro ao desbloquear o cofre',
    'button.reset_vault': 'Esqueceu a senha? Resetar Cofre',
    'confirm.reset': 'Tem certeza? Isso apagará TODAS as conexões cadastradas de forma irreversível!',
    'msg.locked': 'Por segurança, cofre bloqueado temporariamente.',
    'lang.pt': 'Português',
    'lang.en': 'English',
    'lang.es': 'Español'
  },
  en: {
    'vault.title': '🔒 Vault',
    'vault.subtitle': 'Unlock or create vault',
    'vault.button': 'Continue',
    'vault.placeholder': 'Master Password',
    'dashboard.title': 'OpenVPN Manager',
    'dashboard.no_profiles': 'No profiles found.',
    'dashboard.connect': 'Connect',
    'dashboard.disconnect': 'Disconnect',
    'dashboard.add_profile': '+ New Connection',
    'status.disconnected': 'Disconnected',
    'form.title': 'New VPN Connection',
    'form.edit_title': 'Edit Connection',
    'form.name_ph': 'Connection Name',
    'form.desc_ph': 'Description (Optional)',
    'form.user_ph': 'Username (Optional)',
    'form.pass_ph': 'Password (Optional)',
    'form.ovpn_ph': '.ovpn File Content',
    'form.import_btn': 'Import .ovpn File',
    'form.cancel_btn': 'Cancel',
    'form.save_btn': 'Save Connection',
    'action.edit': 'Edit',
    'action.delete': 'Remove',
    'confirm.delete': 'Are you sure you want to remove this connection?',
    'error.invalid_pass': 'Invalid master password!',
    'error.unlock': 'Error unlocking vault',
    'button.reset_vault': 'Forgot password? Reset Vault',
    'confirm.reset': 'Are you sure? This will irreversibly erase ALL saved connections!',
    'msg.locked': 'For security, vault is temporarily locked.',
    'lang.pt': 'Português',
    'lang.en': 'English',
    'lang.es': 'Español'
  },
  es: {
    'vault.title': '🔒 Bóveda',
    'vault.subtitle': 'Desbloquear o crear bóveda',
    'vault.button': 'Continuar',
    'vault.placeholder': 'Contraseña Maestra',
    'dashboard.title': 'Administrador de OpenVPN',
    'dashboard.no_profiles': 'No se encontraron perfiles.',
    'dashboard.connect': 'Conectar',
    'dashboard.disconnect': 'Desconectar',
    'dashboard.add_profile': '+ Nueva Conexión',
    'status.disconnected': 'Desconectado',
    'form.title': 'Nueva Conexión VPN',
    'form.edit_title': 'Editar Conexión',
    'form.name_ph': 'Nombre de la Conexión',
    'form.desc_ph': 'Descripción (Opcional)',
    'form.user_ph': 'Usuario (Opcional)',
    'form.pass_ph': 'Contraseña (Opcional)',
    'form.ovpn_ph': 'Contenido del Archivo .ovpn',
    'form.import_btn': 'Importar Archivo .ovpn',
    'form.cancel_btn': 'Cancelar',
    'form.save_btn': 'Guardar Conexión',
    'action.edit': 'Editar',
    'action.delete': 'Eliminar',
    'confirm.delete': '¿Estás seguro de que quieres eliminar esta conexión?',
    'error.invalid_pass': '¡Contraseña maestra incorrecta!',
    'error.unlock': 'Error al desbloquear la bóveda',
    'button.reset_vault': '¿Olvidaste tu contraseña? Restablecer bóveda',
    'confirm.reset': '¿Estás seguro? ¡Esto borrará irreversiblemente TODAS las conexiones guardadas!',
    'msg.locked': 'Por seguridad, la bóveda está bloqueada temporalmente.',
    'lang.pt': 'Português',
    'lang.en': 'English',
    'lang.es': 'Español'
  }
}

let currentLang = localStorage.getItem('i18n_lang')
if (!currentLang) {
  let browserLang = navigator.language.split('-')[0]
  currentLang = dict[browserLang] ? browserLang : 'en'
}

export function setLanguage(lang: string) {
  if (dict[lang]) {
    localStorage.setItem('i18n_lang', lang)
    window.location.reload()
  }
}

export function getLanguage() {
  return currentLang
}

export function t(key: string): string {
  return dict[currentLang!][key] || key
}
