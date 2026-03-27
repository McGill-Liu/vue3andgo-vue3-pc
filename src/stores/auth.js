import { defineStore } from 'pinia'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    profile: JSON.parse(localStorage.getItem('pc_profile') || 'null'),
    notificationCount: 0
  }),
  getters: {
    isLoggedIn: (state) => Boolean(state.profile?.accessToken),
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
    },
    logout() {
      this.profile = null
      this.notificationCount = 0
      localStorage.removeItem('pc_profile')
      localStorage.removeItem('pc_access_token')
      localStorage.removeItem('pc_refresh_token')
    },
    setNotificationCount(count) {
      this.notificationCount = count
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
