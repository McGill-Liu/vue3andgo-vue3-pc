<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import client from '../../api/client'
import { useTableSort } from '../../utils/tableSort'
import { dateTimeFormatter } from '../../utils/dateTime'

const transactions = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const filters = reactive({ dateRange: [], phone: '', customerName: '', idCardNo: '', types: [], actorName: '' })
const appliedFilters = reactive({ dateRange: [], phone: '', customerName: '', idCardNo: '', types: [], actorName: '' })
const { defaultSort, handleSortChange, sortRows } = useTableSort()
const typeMeta = {
  ADMIN_INIT: { text: '客户初始化', type: 'success' },
  ADMIN_ADJUST: { text: '员工调分', type: 'warning' },
  ORDER_DEDUCT: { text: '订单消费', type: 'danger' },
  ORDER_REFUND: { text: '订单取消返还', type: 'primary' }
}

async function load() {
  const res = await client.get('/admin/points/transactions')
  transactions.value = res.data
}

const filteredRows = computed(() => sortRows(transactions.value.filter((row) => {
  const date = (row.createdAt || '').slice(0, 10)
  return (!appliedFilters.dateRange?.length || (date >= appliedFilters.dateRange[0] && date <= appliedFilters.dateRange[1]))
    && (!appliedFilters.phone || (row.customerPhone || '').includes(appliedFilters.phone))
    && (!appliedFilters.customerName || (row.customerName || '').includes(appliedFilters.customerName))
    && (!appliedFilters.idCardNo || (row.customerIdCardNo || '').includes(appliedFilters.idCardNo))
    && (!appliedFilters.types.length || appliedFilters.types.includes(row.type))
    && (!appliedFilters.actorName || (row.actorName || '').includes(appliedFilters.actorName))
})))
const pagedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredRows.value.slice(start, start + pageSize.value)
})

watch([filteredRows, pageSize], ([list]) => {
  const maxPage = Math.max(1, Math.ceil(list.length / pageSize.value))
  if (currentPage.value > maxPage) currentPage.value = maxPage
})

function meta(type) {
  return typeMeta[type] || { text: type, type: 'info' }
}

function pointsClass(amount) {
  return amount >= 0 ? 'points-plus' : 'points-minus'
}

function pointsText(amount) {
  return `${amount >= 0 ? '+' : ''}${amount}`
}

function searchFilters() {
  Object.assign(appliedFilters, { ...filters, dateRange: [...(filters.dateRange || [])], types: [...filters.types] })
  currentPage.value = 1
  load()
}

function resetFilters() {
  Object.assign(filters, { dateRange: [], phone: '', customerName: '', idCardNo: '', types: [], actorName: '' })
  Object.assign(appliedFilters, { ...filters, dateRange: [], types: [] })
  currentPage.value = 1
  load()
}

onMounted(load)
</script>

<template>
  <section class="page-card">
    <div class="section-head">
      <div><h2>积分流水</h2><p>记录客户建档、员工调整、下单扣减与取消返还的完整审计轨迹。</p></div>
      <div class="head-actions"><el-button type="primary" @click="searchFilters">查询</el-button><el-button @click="resetFilters">重置</el-button></div>
    </div>
    <div class="filters">
      <label class="filter-field"><span>时间范围</span><el-date-picker v-model="filters.dateRange" type="daterange" value-format="YYYY-MM-DD" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 270px" /></label>
      <label class="filter-field"><span>手机号</span><el-input v-model="filters.phone" clearable placeholder="输入手机号" style="width: 160px" /></label>
      <label class="filter-field"><span>客户名称</span><el-input v-model="filters.customerName" clearable placeholder="输入客户名称" style="width: 150px" /></label>
      <label class="filter-field"><span>身份证号</span><el-input v-model="filters.idCardNo" clearable placeholder="输入身份证号" style="width: 190px" /></label>
      <label class="filter-field"><span>类型</span><el-select v-model="filters.types" multiple collapse-tags collapse-tags-tooltip clearable placeholder="可多选" style="width: 220px">
        <el-option v-for="(value, key) in typeMeta" :key="key" :label="value.text" :value="key" />
      </el-select></label>
      <label class="filter-field"><span>操作人</span><el-input v-model="filters.actorName" clearable placeholder="输入操作人名称" style="width: 150px" /></label>
    </div>
    <el-table :data="pagedRows" table-layout="fixed" style="width: 100%" :default-sort="defaultSort" @sort-change="handleSortChange">
      <el-table-column prop="createdAt" label="时间" width="174" sortable="custom" :formatter="dateTimeFormatter" />
      <el-table-column prop="customerName" label="客户名称" sortable="custom" />
      <el-table-column prop="customerPhone" label="手机号" />
      <el-table-column prop="customerIdCardNo" label="身份证号" />
      <el-table-column prop="type" label="类型" sortable="custom"><template #default="{ row }"><span class="compact-tag" :class="meta(row.type).type">{{ meta(row.type).text }}</span></template></el-table-column>
      <el-table-column prop="amount" label="变动积分" sortable="custom"><template #default="{ row }"><strong :class="pointsClass(row.amount)">{{ pointsText(row.amount) }}</strong></template></el-table-column>
      <el-table-column prop="balanceBefore" label="变动前" sortable="custom" />
      <el-table-column prop="balanceAfter" label="变动后" sortable="custom" />
      <el-table-column prop="actorName" label="操作人" sortable="custom" />
      <el-table-column prop="remark" label="备注" />
    </el-table>
    <div class="table-pagination"><el-pagination v-model:current-page="currentPage" v-model:page-size="pageSize" background layout="total, sizes, prev, pager, next" :page-sizes="[10, 20, 50, 100]" :total="filteredRows.length" /></div>
  </section>
</template>

<style scoped>
.section-head { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-bottom: 18px; }
.head-actions, .filters { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
.filters { margin-bottom: 18px; }
.filter-field { display: flex; align-items: center; gap: 8px; color: #475569; font-size: 14px; white-space: nowrap; }
.points-plus { color: #16a34a; }.points-minus { color: #dc2626; } h2 { margin: 0; } p { margin: 8px 0 0; color: #64748b; }
</style>
