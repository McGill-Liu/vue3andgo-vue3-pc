<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import client from '../api/client'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const passwordDialogVisible = ref(false)
const passwordSubmitting = ref(false)
const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const menuDefs = [
  { path: '/', label: '工作台' },
  { path: '/notifications', label: '待办事项', key: 'NOTIFICATIONS' },
  { path: '/users', label: '客户管理', key: 'USERS' },
  { path: '/points', label: '积分流水', key: 'POINTS' },
  { path: '/product-categories', label: '商品分类', key: 'PRODUCT_CATEGORIES' },
  { path: '/products', label: '商品管理', key: 'PRODUCTS' },
  { path: '/product-transactions', label: '商品流水', key: 'PRODUCT_TRANSACTIONS' },
  { path: '/orders', label: '订单管理', key: 'ORDERS' },
  { path: '/admins', label: '员工管理', key: 'ADMINS' },
  { path: '/operation-records', label: '商品操作记录', key: 'OPERATION_RECORDS' }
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

async function logout() {
  try {
    await ElMessageBox.confirm('确认退出当前后台账号吗？', '退出登录', {
      confirmButtonText: '确认退出',
      cancelButtonText: '取消',
      type: 'warning'
    })
  } catch (error) {
    if (error === 'cancel' || error === 'close') return
    ElMessage.error(error.message)
    return
  }
  try {
    await client.post('/auth/logout')
  } catch (_) {
    // The local session must still be cleared when the server is unavailable or already expired.
  } finally {
    auth.logout()
    router.push('/login')
  }
}

function openPasswordDialog() {
  passwordForm.oldPassword = ''
  passwordForm.newPassword = ''
  passwordForm.confirmPassword = ''
  passwordDialogVisible.value = true
}

async function changeOwnPassword() {
  if (!passwordForm.oldPassword) {
    ElMessage.warning('请输入原密码')
    return
  }
  if (!/^[A-Za-z0-9]{6,18}$/.test(passwordForm.newPassword)) {
    ElMessage.warning('新密码为 6-18 位，只能包含数字和英文字母')
    return
  }
  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    ElMessage.warning('两次输入的新密码不一致')
    return
  }
  passwordSubmitting.value = true
  try {
    await client.post('/auth/change-password', {
      oldPassword: passwordForm.oldPassword,
      newPassword: passwordForm.newPassword
    })
    passwordDialogVisible.value = false
    auth.logout()
    ElMessage.success('密码已修改，请使用新密码重新登录')
    router.push('/login')
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    passwordSubmitting.value = false
  }
}

let expiryTimer
onMounted(() => {
  loadNotifications()
  expiryTimer = window.setTimeout(() => {
    auth.logout()
    window.alert('登录已超时，请重新登录')
    router.push('/login')
  }, auth.remainingSessionMs())
})
onUnmounted(() => window.clearTimeout(expiryTimer))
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
          <button class="password-btn" type="button" @click="openPasswordDialog">修改本人密码</button>
          <button class="logout-btn" type="button" @click="logout">退出登录</button>
        </div>
      </header>
      <main class="layout-content">
        <router-view />
      </main>
      <el-dialog
        v-model="passwordDialogVisible"
        title="修改本人密码"
        width="440px"
        :close-on-click-modal="false"
      >
        <el-form label-position="top" autocomplete="off" @submit.prevent="changeOwnPassword">
          <el-form-item label="原密码">
            <el-input v-model="passwordForm.oldPassword" type="password" name="current-password" show-password autocomplete="current-password" />
          </el-form-item>
          <el-form-item label="新密码">
            <el-input v-model="passwordForm.newPassword" type="password" name="new-password" show-password autocomplete="new-password" />
          </el-form-item>
          <el-form-item label="确认新密码">
            <el-input v-model="passwordForm.confirmPassword" type="password" name="confirm-new-password" show-password autocomplete="new-password" />
          </el-form-item>
          <div class="password-help">新密码为 6-18 位，只能包含数字和英文字母。修改成功后需要重新登录。</div>
        </el-form>
        <template #footer>
          <el-button @click="passwordDialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="passwordSubmitting" @click="changeOwnPassword">确认修改</el-button>
        </template>
      </el-dialog>
    </section>
  </div>
</template>

<style scoped>
.layout-shell { display: grid; grid-template-columns: 212px minmax(0, 1fr); width: 100%; height: 100vh; gap: 14px; padding: 14px; overflow: hidden; }
.layout-sidebar { background: linear-gradient(180deg, #0f172a, #1e293b); color: #fff; border-radius: 22px; padding: 20px 14px; display: flex; flex-direction: column; gap: 10px; height: calc(100vh - 28px); overflow-y: auto; }
.brand { font-size: 24px; font-weight: 700; margin-bottom: 16px; }
.nav-link { display: flex; justify-content: space-between; align-items: center; padding: 14px 16px; border-radius: 16px; color: rgba(255,255,255,0.86); }
.nav-link.active, .nav-link:hover { background: rgba(255,255,255,0.12); color: #fff; }
.nav-badge, .notify-badge { min-width: 24px; height: 24px; border-radius: 999px; background: #ef4444; color: #fff; display: inline-flex; justify-content: center; align-items: center; font-size: 12px; padding: 0 8px; }
.layout-main { min-width: 0; min-height: 0; height: calc(100vh - 28px); display: flex; flex-direction: column; gap: 14px; overflow: hidden; }
.layout-header { display: flex; justify-content: space-between; align-items: center; flex: 0 0 auto; padding: 14px 18px; border-radius: 18px; }
.header-title { font-size: 22px; font-weight: 700; }
.header-subtitle { color: #64748b; margin-top: 4px; font-size: 14px; }
.header-actions { display: flex; gap: 12px; }
.notify-btn, .password-btn, .logout-btn { border: none; border-radius: 999px; padding: 10px 16px; cursor: pointer; }
.notify-btn { background: #111827; color: #fff; display: flex; align-items: center; gap: 8px; }
.password-btn { background: #dbeafe; color: #1d4ed8; }
.logout-btn { background: #e2e8f0; }
.password-help { color: #64748b; font-size: 13px; line-height: 1.6; }
.layout-content { min-width: 0; min-height: 0; flex: 1 1 auto; display: block; overflow-y: auto; padding-right: 4px; }
.layout-content > * + * { margin-top: 14px; }

@media (max-width: 1100px) {
  .layout-shell { grid-template-columns: 1fr; height: auto; min-height: 100vh; overflow: visible; }
  .layout-sidebar { flex-direction: row; flex-wrap: wrap; padding: 14px; height: auto; overflow: visible; }
  .brand { width: 100%; }
  .nav-link { padding: 10px 12px; }
  .layout-header { flex-wrap: wrap; gap: 12px; }
  .layout-main { height: auto; overflow: visible; }
  .layout-content { overflow: visible; }
  .layout-content .page-card { padding: 14px; }
}
</style>
