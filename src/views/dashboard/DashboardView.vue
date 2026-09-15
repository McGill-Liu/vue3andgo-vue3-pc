<script setup>
import { computed } from 'vue'
import { useAuthStore } from '../../stores/auth'

const auth = useAuthStore()
const permissionLabels = {
  NOTIFICATIONS: '待办事项',
  USERS: '客户管理',
  POINTS: '积分流水',
  PRODUCTS: '商品管理',
  PRODUCT_TRANSACTIONS: '商品流水',
  ORDERS: '订单管理',
  ADMINS: '员工管理'
}

const permissionSummary = computed(() => {
  const entries = Object.entries(auth.permissions || {})
    .filter(([, value]) => value === 'VIEW' || value === 'EDIT')
    .map(([key, value]) => `${permissionLabels[key] || key}（${value === 'EDIT' ? '可编辑' : '只读'}）`)
  return entries.length ? entries.join('、') : '无'
})

const stats = computed(() => [
  { label: '当前用户', value: auth.profile?.name || '-' },
  { label: '邮箱', value: auth.profile?.email || '-' },
  { label: '权限', value: permissionSummary.value },
  { label: '未处理通知', value: auth.notificationCount },
  { label: '员工登录有效期', value: '2 小时' }
])
</script>

<template>
  <div class="dashboard-grid">
    <section class="page-card hero">
      <div>
        <div class="hero-eyebrow">MVP 状态</div>
        <h2>积分商城管理主台</h2>
        <p>这套后台围绕员工建档、客户积分流水、商品管理、订单履约和通知处理来组织，适合当前内部客户积分商城业务。</p>
      </div>
    </section>
    <section v-for="item in stats" :key="item.label" class="page-card stat">
      <div class="stat-label">{{ item.label }}</div>
      <div class="stat-value">{{ item.value }}</div>
    </section>
  </div>
</template>

<style scoped>
.dashboard-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px; }
.hero { grid-column: span 4; min-height: 180px; display: flex; align-items: end; background: linear-gradient(135deg, #0f172a, #1d4ed8); color: #fff; }
.hero-eyebrow { letter-spacing: .16em; text-transform: uppercase; font-size: 12px; opacity: .75; }
h2 { font-size: 34px; margin: 10px 0; }
p { max-width: 760px; line-height: 1.8; margin: 0; color: rgba(255,255,255,.84); }
.stat-label { color: #64748b; margin-bottom: 8px; }
.stat-value { font-size: 20px; font-weight: 700; line-height: 1.6; word-break: break-word; }

@media (max-width: 1200px) {
  .dashboard-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .hero { grid-column: span 2; }
}

@media (max-width: 720px) {
  .dashboard-grid { grid-template-columns: 1fr; }
  .hero { grid-column: span 1; }
}
</style>
