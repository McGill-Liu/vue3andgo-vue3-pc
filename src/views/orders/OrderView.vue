<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import client from '../../api/client'
import { useAuthStore } from '../../stores/auth'

const auth = useAuthStore()
const rows = ref([])
const filters = ref({ keyword: '', status: '' })
const currentPage = ref(1)
const pageSize = ref(10)
const statusMeta = {
  PENDING_SHIPMENT: { text: '待发货', type: 'warning' },
  SHIPPED: { text: '已发货', type: 'primary' },
  COMPLETED: { text: '已签收', type: 'success' },
  MANUAL_CANCELLED: { text: '手动取消', type: 'danger' },
  AUTO_CANCELLED: { text: '自动取消', type: 'info' }
}
const canEdit = computed(() => auth.hasEditPermission('ORDERS'))

const filteredRows = computed(() =>
  rows.value.filter((item) => {
    const keywordHit = !filters.value.keyword || [item.orderNo, item.customerName, item.customerPhone, item.customerIdCardNo]
      .some((field) => (field || '').includes(filters.value.keyword))
    return keywordHit && (!filters.value.status || item.status === filters.value.status)
  })
)
const pagedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredRows.value.slice(start, start + pageSize.value)
})

watch([filteredRows, pageSize], ([list]) => {
  const maxPage = Math.max(1, Math.ceil(list.length / pageSize.value))
  if (currentPage.value > maxPage) currentPage.value = maxPage
})

async function load() {
  const res = await client.get('/admin/orders')
  rows.value = res.data
}

async function shipRow(row) {
  try {
    await ElMessageBox.confirm(`确认将订单 ${row.orderNo} 标记为已发货吗？`, '订单发货')
    await client.post(`/admin/orders/${row.id}/ship`, {
      shippingCompany: '后台发货',
      shippingNo: `AUTO-${row.orderNo}`
    })
    ElMessage.success('订单已发货，系统将在发货 7 天后自动签收')
    load()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message)
  }
}

function meta(status) {
  return statusMeta[status] || { text: status, type: 'info' }
}

onMounted(load)
</script>

<template>
  <section class="page-card">
    <div class="section-head">
      <div>
        <h2>订单管理</h2>
        <p>待发货订单由客户自行取消或系统超时取消；发货后 7 天自动签收。</p>
      </div>
    </div>
    <div class="toolbar">
      <el-input v-model="filters.keyword" placeholder="按订单号/客户/手机号/身份证搜索" style="width: 360px" />
      <el-select v-model="filters.status" clearable placeholder="订单状态" style="width: 180px">
        <el-option v-for="(value, key) in statusMeta" :key="key" :label="value.text" :value="key" />
      </el-select>
    </div>
    <el-table :data="pagedRows" table-layout="fixed" style="width: 100%">
      <el-table-column prop="orderNo" label="订单号" />
      <el-table-column prop="customerName" label="客户" />
      <el-table-column prop="customerPhone" label="手机号" />
      <el-table-column prop="customerIdCardNo" label="身份证号" />
      <el-table-column prop="totalPoints" label="订单消耗积分" />
      <el-table-column prop="balanceBefore" label="下单前剩余积分" />
      <el-table-column prop="balanceAfter" label="下单后剩余积分" />
      <el-table-column label="状态">
        <template #default="{ row }">
          <span class="compact-tag" :class="meta(row.status).type">{{ meta(row.status).text }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" />
      <el-table-column v-if="canEdit" label="操作" width="120">
        <template #default="{ row }">
          <div class="inline-action-group">
            <el-button type="primary" plain :disabled="row.status !== 'PENDING_SHIPMENT'" @click="shipRow(row)">
              发货
            </el-button>
          </div>
        </template>
      </el-table-column>
    </el-table>
    <div class="table-pagination">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        background
        layout="total, sizes, prev, pager, next"
        :page-sizes="[10, 20, 50, 100]"
        :total="filteredRows.length"
      />
    </div>
  </section>
</template>

<style scoped>
.section-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
.toolbar { display: flex; gap: 12px; margin-bottom: 18px; }
h2 { margin: 0; }
p { margin: 8px 0 0; color: #64748b; }
</style>
