<script setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import client from '../api/client'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

const menuDefs = [
  { path: '/', label: '工作台' },
  { path: '/notifications', label: '通知中心', key: 'NOTIFICATIONS' },
  { path: '/approvals', label: '注册审核', key: 'APPROVALS' },
  { path: '/users', label: '用户管理', key: 'USERS' },
  { path: '/points', label: '积分管理', key: 'POINTS' },
  { path: '/products', label: '商品管理', key: 'PRODUCTS' },
  { path: '/orders', label: '订单管理', key: 'ORDERS' },
  { path: '/admins', label: '管理员管理', key: 'ADMINS' }
]

const menus = computed(() =>
  menuDefs.filter((item) => !item.key || auth.hasViewPermission(item.key))
)

async function loadNotifications() {
  if (!auth.hasViewPermission('NOTIFICATIONS')) {
    auth.setNotificationCount(0)
    return
  }
  try {
    const res = await client.get('/admin/notifications/unprocessed-count')
    auth.setNotificationCount(res.data)
  } catch (_) {
  }
}

function logout() {
  auth.logout()
  router.push('/login')
}

onMounted(loadNotifications)
</script>

<template>
  <div class="layout-shell">
    <aside class="layout-sidebar">
      <div class="brand">积分商城后台</div>
      <router-link
        v-for="item in menus"
        :key="item.path"
        :to="item.path"
        class="nav-link"
        :class="{ active: route.path === item.path }"
      >
        <span>{{ item.label }}</span>
        <strong v-if="item.path === '/notifications' && auth.notificationCount" class="nav-badge">
          {{ auth.notificationCount }}
        </strong>
      </router-link>
    </aside>
    <section class="layout-main">
      <header class="layout-header page-card">
        <div>
          <div class="header-title">积分商城管理系统</div>
          <div class="header-subtitle">欢迎回来，{{ auth.profile?.name }}</div>
        </div>
        <div class="header-actions">
          <button v-if="auth.hasViewPermission('NOTIFICATIONS')" class="notify-btn" type="button" @click="router.push('/notifications')">
            通知
            <span v-if="auth.notificationCount" class="notify-badge">{{ auth.notificationCount }}</span>
          </button>
          <button class="logout-btn" type="button" @click="logout">退出登录</button>
        </div>
      </header>
      <main class="layout-content">
        <router-view />
      </main>
    </section>
  </div>
</template>

<style scoped>
.layout-shell { display: grid; grid-template-columns: 240px 1fr; min-height: 100vh; gap: 20px; padding: 20px; }
.layout-sidebar { background: linear-gradient(180deg, #0f172a, #1e293b); color: #fff; border-radius: 24px; padding: 24px 18px; display: flex; flex-direction: column; gap: 12px; }
.brand { font-size: 24px; font-weight: 700; margin-bottom: 16px; }
.nav-link { display: flex; justify-content: space-between; align-items: center; padding: 14px 16px; border-radius: 16px; color: rgba(255,255,255,0.86); }
.nav-link.active, .nav-link:hover { background: rgba(255,255,255,0.12); color: #fff; }
.nav-badge, .notify-badge { min-width: 24px; height: 24px; border-radius: 999px; background: #ef4444; color: #fff; display: inline-flex; justify-content: center; align-items: center; font-size: 12px; padding: 0 8px; }
.layout-main { display: flex; flex-direction: column; gap: 20px; }
.layout-header { display: flex; justify-content: space-between; align-items: center; }
.header-title { font-size: 24px; font-weight: 700; }
.header-subtitle { color: #64748b; margin-top: 6px; }
.header-actions { display: flex; gap: 12px; }
.notify-btn, .logout-btn { border: none; border-radius: 999px; padding: 12px 18px; cursor: pointer; }
.notify-btn { background: #111827; color: #fff; display: flex; align-items: center; gap: 8px; }
.logout-btn { background: #e2e8f0; }
.layout-content { display: grid; gap: 20px; }
</style>
