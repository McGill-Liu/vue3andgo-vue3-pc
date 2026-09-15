<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import client from '../../api/client'
import { formatDateTime } from '../../utils/dateTime'

const rows = ref([])
const total = ref(0)
const loading = ref(false)
const page = ref(1)
const size = ref(20)
const sortBy = ref('createdAt')
const sortOrder = ref('descending')
const filters = reactive({ dateRange: [], operatorName: '', action: '', targetName: '', success: '' })

async function load() {
  loading.value = true
  try {
    const [startDate, endDate] = filters.dateRange || []
    const res = await client.get('/admin/operation-records', {
      params: {
        operatorName: filters.operatorName || undefined,
        action: filters.action || undefined,
        targetName: filters.targetName || undefined,
        success: filters.success === '' ? undefined : filters.success === 'true',
        startAt: startDate ? `${startDate}T00:00:00` : undefined,
        endAt: endDate ? `${endDate}T23:59:59` : undefined,
        page: page.value - 1,
        size: size.value,
        sortBy: sortBy.value,
        direction: sortOrder.value === 'ascending' ? 'asc' : 'desc'
      }
    })
    rows.value = res.data.content
    total.value = res.data.totalElements
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    loading.value = false
  }
}

function search() { page.value = 1; load() }
function handleSortChange({ prop, order }) { sortBy.value = prop || 'createdAt'; sortOrder.value = order || 'descending'; search() }
function resetFilters() { Object.assign(filters, { dateRange: [], operatorName: '', action: '', targetName: '', success: '' }); search() }
function resultType(row) { return row.success ? 'success' : 'danger' }
onMounted(load)
</script>

<template>
  <section class="page-card">
    <div class="section-head"><div><h2>商品操作记录</h2><p>重点记录商品变更，同时保留其他后台重要操作与失败原因；密码、令牌和身份证等敏感内容不会写入记录。</p></div><div class="head-actions"><el-button type="primary" @click="search">查询</el-button><el-button @click="resetFilters">重置</el-button></div></div>
    <div class="filters">
      <label class="filter-field"><span>时间范围</span><el-date-picker v-model="filters.dateRange" type="daterange" value-format="YYYY-MM-DD" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 270px" /></label>
      <label class="filter-field"><span>操作人</span><el-input v-model="filters.operatorName" clearable placeholder="输入操作人名称" style="width: 150px" @keyup.enter="search" /></label>
      <label class="filter-field"><span>操作名称</span><el-input v-model="filters.action" clearable placeholder="输入操作名称" style="width: 160px" @keyup.enter="search" /></label>
      <label class="filter-field"><span>对象</span><el-input v-model="filters.targetName" clearable placeholder="输入管理员名称或客户名称" style="width: 220px" @keyup.enter="search" /></label>
      <label class="filter-field"><span>操作结果</span><el-select v-model="filters.success" clearable placeholder="选择结果" style="width: 130px"><el-option label="成功" value="true" /><el-option label="失败" value="false" /></el-select></label>
    </div>
    <el-table v-loading="loading" :data="rows" table-layout="fixed" style="width: 100%" :default-sort="{ prop: 'createdAt', order: 'descending' }" @sort-change="handleSortChange">
      <el-table-column prop="createdAt" label="时间" width="172" sortable="custom"><template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template></el-table-column>
      <el-table-column prop="operatorName" label="操作人" width="120" sortable="custom" /><el-table-column prop="action" label="操作" width="150" sortable="custom" />
      <el-table-column label="对象" min-width="170"><template #default="{ row }">{{ row.targetType }}{{ row.targetName ? `：${row.targetName}` : row.targetId ? ` #${row.targetId}` : '' }}</template></el-table-column>
      <el-table-column prop="success" label="结果" width="90" sortable="custom"><template #default="{ row }"><el-tag :type="resultType(row)">{{ row.success ? '成功' : '失败' }}</el-tag></template></el-table-column>
      <el-table-column prop="message" label="操作明细 / 失败原因" min-width="280" show-overflow-tooltip /><el-table-column prop="requestIp" label="来源 IP" width="140" />
    </el-table>
    <div class="table-pagination"><el-pagination v-model:current-page="page" v-model:page-size="size" background layout="total, sizes, prev, pager, next" :page-sizes="[20, 50, 100]" :total="total" @current-change="load" @size-change="search" /></div>
  </section>
</template>

<style scoped>
.section-head { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-bottom: 18px; }.head-actions, .filters { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }.filters { margin-bottom: 18px; }.filter-field { display: flex; align-items: center; gap: 8px; color: #475569; font-size: 14px; white-space: nowrap; } h2 { margin: 0; } p { margin: 8px 0 0; color: #64748b; }
</style>
