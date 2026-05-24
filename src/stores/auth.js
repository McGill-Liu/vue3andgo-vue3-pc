import { defineStore } from 'pinia'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    profile: JSON.parse(localStorage.getItem('pc_profile') || 'null'),
    notificationCount: 0
  }),
  getters: {
    isLoggedIn: (state) => Boolean(state.profile?.accessToken) && Number(localStorage.getItem('pc_expires_at') || 0) > Date.now(),
    role: (state) => state.profile?.role || '',
    permissions: (state) => state.profile?.permissions || {},
    isSuperAdmin() {
      return this.role === 'SUPER_ADMIN'
    }
  },
  actions: {
    setProfile(payload) {
      this.profile = payload
      localStorage.setItem('pc_profile', JSON.stringify(payload))
      localStorage.setItem('pc_access_token', payload.accessToken)
      localStorage.setItem('pc_refresh_token', payload.refreshToken)
      localStorage.setItem('pc_expires_at', String(Date.now() + 2 * 60 * 60 * 1000))
    },
    logout() {
      this.profile = null
      this.notificationCount = 0
      localStorage.removeItem('pc_profile')
      localStorage.removeItem('pc_access_token')
      localStorage.removeItem('pc_refresh_token')
      localStorage.removeItem('pc_expires_at')
    },
    setNotificationCount(count) {
      this.notificationCount = count
    },
    remainingSessionMs() {
      return Math.max(0, Number(localStorage.getItem('pc_expires_at') || 0) - Date.now())
    },
    hasViewPermission(menuKey) {
      if (this.isSuperAdmin) return true
      const permission = this.permissions[menuKey]
      return permission === 'VIEW' || permission === 'EDIT'
    },
    hasEditPermission(menuKey) {
      if (this.isSuperAdmin) return true
      return this.permissions[menuKey] === 'EDIT'
    }
  }
})
