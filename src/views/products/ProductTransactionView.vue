<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import client from '../../api/client'
import { useTableSort } from '../../utils/tableSort'
import { dateTimeFormatter } from '../../utils/dateTime'

const rows = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const filters = reactive({ dateRange: [], productName: '', types: [], actorName: '', orderId: '' })
const appliedFilters = reactive({ dateRange: [], productName: '', types: [], actorName: '', orderId: '' })
const { defaultSort, handleSortChange, sortRows } = useTableSort()
const typeMeta = {
  INITIAL_STOCK: { text: '新增库存', type: 'success' },
  ADMIN_ADJUST: { text: '员工修改', type: 'warning' },
  ORDER_DEDUCT: { text: '订单扣减', type: 'danger' },
  ORDER_RETURN: { text: '取消返还', type: 'primary' }
}

function meta(type) { return typeMeta[type] || { text: type, type: 'info' } }
async function load() { const res = await client.get('/admin/product-transactions'); rows.value = res.data }
const filteredRows = computed(() => sortRows(rows.value.filter((row) => {
  const date = (row.createdAt || '').slice(0, 10)
  return (!appliedFilters.dateRange?.length || (date >= appliedFilters.dateRange[0] && date <= appliedFilters.dateRange[1]))
    && (!appliedFilters.productName || (row.productName || '').includes(appliedFilters.productName))
    && (!appliedFilters.types.length || appliedFilters.types.includes(row.type))
    && (!appliedFilters.actorName || (row.actorName || '').includes(appliedFilters.actorName))
    && (!appliedFilters.orderId || String(row.orderId || '').includes(appliedFilters.orderId))
})))
const pagedRows = computed(() => filteredRows.value.slice((currentPage.value - 1) * pageSize.value, currentPage.value * pageSize.value))
watch([filteredRows, pageSize], ([list]) => { const maxPage = Math.max(1, Math.ceil(list.length / pageSize.value)); if (currentPage.value > maxPage) currentPage.value = maxPage })
function searchFilters() { Object.assign(appliedFilters, { ...filters, dateRange: [...(filters.dateRange || [])], types: [...filters.types] }); currentPage.value = 1; load() }
function resetFilters() { Object.assign(filters, { dateRange: [], productName: '', types: [], actorName: '', orderId: '' }); Object.assign(appliedFilters, { ...filters, dateRange: [], types: [] }); currentPage.value = 1; load() }
onMounted(load)
</script>

<template>
  <section class="page-card">
    <div class="section-head"><div><h2>商品流水</h2><p>记录新增商品、员工调整、订单扣减和取消返还导致的库存变化。</p></div><div class="head-actions"><el-button type="primary" @click="searchFilters">查询</el-button><el-button @click="resetFilters">重置</el-button></div></div>
    <div class="filters">
      <label class="filter-field"><span>时间范围</span><el-date-picker v-model="filters.dateRange" type="daterange" value-format="YYYY-MM-DD" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 270px" /></label>
      <label class="filter-field"><span>商品名称</span><el-input v-model="filters.productName" clearable placeholder="输入商品名称" style="width: 180px" /></label>
      <label class="filter-field"><span>类型</span><el-select v-model="filters.types" multiple collapse-tags collapse-tags-tooltip clearable placeholder="可多选" style="width: 220px"><el-option v-for="(value, key) in typeMeta" :key="key" :label="value.text" :value="key" /></el-select></label>
      <label class="filter-field"><span>操作人</span><el-input v-model="filters.actorName" clearable placeholder="输入操作人名称" style="width: 150px" /></label>
      <label class="filter-field"><span>订单 ID</span><el-input v-model="filters.orderId" clearable placeholder="输入订单 ID" style="width: 130px" /></label>
    </div>
    <el-table :data="pagedRows" table-layout="fixed" style="width: 100%" :default-sort="defaultSort" @sort-change="handleSortChange">
      <el-table-column prop="createdAt" label="时间" sortable="custom" :formatter="dateTimeFormatter" /><el-table-column prop="productName" label="商品" sortable="custom" />
      <el-table-column prop="type" label="类型" sortable="custom"><template #default="{ row }"><span class="compact-tag" :class="meta(row.type).type">{{ meta(row.type).text }}</span></template></el-table-column>
      <el-table-column prop="quantityChange" label="变动数量" sortable="custom"><template #default="{ row }"><strong :class="row.quantityChange >= 0 ? 'plus' : 'minus'">{{ row.quantityChange >= 0 ? '+' : '' }}{{ row.quantityChange }}</strong></template></el-table-column>
      <el-table-column prop="stockBefore" label="变动前库存" sortable="custom" /><el-table-column prop="stockAfter" label="变动后库存" sortable="custom" /><el-table-column prop="orderId" label="订单 ID" sortable="custom" /><el-table-column prop="actorName" label="操作人" sortable="custom" /><el-table-column prop="remark" label="备注" />
    </el-table>
    <div class="table-pagination"><el-pagination v-model:current-page="currentPage" v-model:page-size="pageSize" background layout="total, sizes, prev, pager, next" :page-sizes="[10, 20, 50, 100]" :total="filteredRows.length" /></div>
  </section>
</template>

<style scoped>
.section-head { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-bottom: 18px; }.head-actions, .filters { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }.filters { margin-bottom: 18px; }.filter-field { display: flex; align-items: center; gap: 8px; color: #475569; font-size: 14px; white-space: nowrap; }.plus { color: #16a34a; }.minus { color: #dc2626; } h2 { margin: 0; } p { margin: 8px 0 0; color: #64748b; }
</style>
