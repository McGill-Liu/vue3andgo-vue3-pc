<script setup>
import { computed } from 'vue'
import { useAuthStore } from '../../stores/auth'

const auth = useAuthStore()

const stats = computed(() => [
  { label: '当前角色', value: auth.role || '-' },
  { label: '未处理通知', value: auth.notificationCount },
  { label: '订单自动取消', value: '7 天' },
  { label: '登录续期策略', value: '30 天滑动续期' }
])
</script>

<template>
  <div class="dashboard-grid">
    <section class="page-card hero">
      <div>
        <div class="hero-eyebrow">MVP 状态</div>
        <h2>积分商城管理主台</h2>
        <p>这套后台围绕注册审核、商品管理、积分管理、订单履约和通知处理来组织，适合当前内部客户积分商城业务。</p>
      </div>
    </section>
    <section v-for="item in stats" :key="item.label" class="page-card stat">
      <div class="stat-label">{{ item.label }}</div>
      <div class="stat-value">{{ item.value }}</div>
    </section>
  </div>
</template>

<style scoped>
.dashboard-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; }
.hero { grid-column: span 4; min-height: 180px; display: flex; align-items: end; background: linear-gradient(135deg, #0f172a, #1d4ed8); color: #fff; }
.hero-eyebrow { letter-spacing: .16em; text-transform: uppercase; font-size: 12px; opacity: .75; }
h2 { font-size: 34px; margin: 10px 0; }
p { max-width: 760px; line-height: 1.8; margin: 0; color: rgba(255,255,255,.84); }
.stat-label { color: #64748b; margin-bottom: 8px; }
.stat-value { font-size: 28px; font-weight: 700; }
</style>
