<script setup>
import { computed, onMounted, ref } from 'vue'
import client from '../../api/client'

const rows = ref([])
const filters = ref({ keyword: '', status: '' })

const filteredRows = computed(() =>
  rows.value.filter((item) => {
    const keywordHit = !filters.value.keyword || [item.orderNo, item.customerName, item.customerPhone].some((field) => (field || '').includes(filters.value.keyword))
    const statusHit = !filters.value.status || item.status === filters.value.status
    return keywordHit && statusHit
  })
)

async function load() {
  const res = await client.get('/admin/orders')
  rows.value = res.data
}

onMounted(load)
</script>

<template>
  <section class="page-card">
    <div class="section-head">
      <div>
        <h2>订单管理</h2>
        <p>支持按订单号、用户、手机号、商品、月份和状态筛选。当前骨架先落订单列表与状态流转视图。</p>
      </div>
    </div>
    <div class="toolbar">
      <el-input v-model="filters.keyword" placeholder="按订单号/用户/手机号搜索" style="width: 320px" />
      <el-select v-model="filters.status" clearable placeholder="订单状态" style="width: 180px">
        <el-option label="待发货" value="PENDING_SHIPMENT" />
        <el-option label="已发货" value="SHIPPED" />
        <el-option label="已完成" value="COMPLETED" />
        <el-option label="已取消" value="CANCELLED" />
      </el-select>
    </div>
    <el-table :data="filteredRows" style="width: 100%">
      <el-table-column prop="orderNo" label="订单号" min-width="200" />
      <el-table-column prop="customerName" label="用户" width="120" />
      <el-table-column prop="customerPhone" label="手机号" width="140" />
      <el-table-column prop="totalPoints" label="总积分" width="120" />
      <el-table-column prop="status" label="状态" width="160" />
      <el-table-column prop="createdAt" label="创建时间" />
    </el-table>
  </section>
</template>

<style scoped>
.section-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
.toolbar { display: flex; gap: 12px; margin-bottom: 18px; }
h2 { margin: 0; }
p { margin: 8px 0 0; color: #64748b; }
</style>
