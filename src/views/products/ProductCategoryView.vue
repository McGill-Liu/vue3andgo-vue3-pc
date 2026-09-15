<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import client from '../../api/client'
import { useAuthStore } from '../../stores/auth'
import { useTableSort } from '../../utils/tableSort'
import { dateTimeFormatter } from '../../utils/dateTime'

const auth = useAuthStore()
const rows = ref([])
const keyword = ref('')
const status = ref('')
const appliedKeyword = ref('')
const appliedStatus = ref('')
const currentPage = ref(1)
const pageSize = ref(10)
const dialogVisible = ref(false)
const editingId = ref(null)
const form = reactive({ name: '', sortOrder: 0, enabled: true })
const { defaultSort, handleSortChange, sortRows } = useTableSort()

const canEdit = computed(() => auth.hasEditPermission('PRODUCT_CATEGORIES'))
const filteredRows = computed(() => sortRows(rows.value.filter((row) =>
  (!appliedKeyword.value || row.name.includes(appliedKeyword.value))
  && (appliedStatus.value === '' || String(row.enabled) === appliedStatus.value)
)))
const pagedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredRows.value.slice(start, start + pageSize.value)
})

watch([filteredRows, pageSize], ([list]) => {
  const maxPage = Math.max(1, Math.ceil(list.length / pageSize.value))
  if (currentPage.value > maxPage) currentPage.value = maxPage
})

async function load() {
  try {
    const res = await client.get('/admin/product-categories')
    rows.value = res.data
  } catch (error) {
    ElMessage.error(error.message)
  }
}

function searchFilters() {
  appliedKeyword.value = keyword.value
  appliedStatus.value = status.value
  currentPage.value = 1
  load()
}

function resetFilters() {
  keyword.value = ''
  status.value = ''
  searchFilters()
}

function openCreate() {
  editingId.value = null
  Object.assign(form, { name: '', sortOrder: 0, enabled: true })
  dialogVisible.value = true
}

function openEdit(row) {
  editingId.value = row.id
  Object.assign(form, { name: row.name, sortOrder: row.sortOrder, enabled: row.enabled })
  dialogVisible.value = true
}

async function save() {
  try {
    if (editingId.value) {
      const existing = rows.value.find((item) => item.id === editingId.value)
      if (existing && form.enabled !== existing.enabled) {
        await ElMessageBox.confirm(
          `确认要${form.enabled ? '启用' : '停用'}分类“${existing.name}”吗？${form.enabled ? '' : '停用后客户商品筛选中将不再展示此分类。'}`,
          form.enabled ? '确认启用分类' : '确认停用分类',
          { confirmButtonText: '确认', cancelButtonText: '取消', type: 'warning' }
        )
      }
      await client.put(`/admin/product-categories/${editingId.value}`, form)
    } else {
      await client.post('/admin/product-categories', form)
    }
    ElMessage.success(editingId.value ? '商品分类已更新' : '商品分类已新增')
    dialogVisible.value = false
    load()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message)
  }
}

onMounted(load)
</script>

<template>
  <section class="page-card">
    <div class="section-head">
      <div>
        <h2>商品分类</h2>
        <p>管理商品所属类别。停用分类会从客户商品筛选中隐藏，但不会删除已有商品。</p>
      </div>
      <el-button v-if="canEdit" type="primary" @click="openCreate">新增分类</el-button>
    </div>
    <div class="toolbar">
      <label class="filter-field"><span>分类名称</span><el-input v-model="keyword" clearable placeholder="输入分类名称" style="width: 220px" /></label>
      <label class="filter-field"><span>分类状态</span><el-select v-model="status" clearable placeholder="选择状态" style="width: 140px">
        <el-option label="启用" value="true" />
        <el-option label="停用" value="false" />
      </el-select></label>
      <el-button type="primary" @click="searchFilters">查询</el-button>
      <el-button @click="resetFilters">重置</el-button>
    </div>
    <el-table :data="pagedRows" table-layout="fixed" style="width: 100%" :default-sort="defaultSort" @sort-change="handleSortChange">
      <el-table-column prop="name" label="分类名称" sortable="custom" />
      <el-table-column prop="sortOrder" label="排序" width="110" sortable="custom" />
      <el-table-column prop="enabled" label="状态" width="110" sortable="custom">
        <template #default="{ row }"><el-tag :type="row.enabled ? 'success' : 'info'">{{ row.enabled ? '启用' : '停用' }}</el-tag></template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" sortable="custom" :formatter="dateTimeFormatter" />
      <el-table-column prop="updatedAt" label="更新时间" sortable="custom" :formatter="dateTimeFormatter" />
      <el-table-column v-if="canEdit" label="操作" width="120">
        <template #default="{ row }"><el-button type="primary" plain @click="openEdit(row)">编辑</el-button></template>
      </el-table-column>
    </el-table>
    <div class="table-pagination">
      <el-pagination v-model:current-page="currentPage" v-model:page-size="pageSize" background layout="total, sizes, prev, pager, next" :page-sizes="[10, 20, 50, 100]" :total="filteredRows.length" />
    </div>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑商品分类' : '新增商品分类'" width="460px" :close-on-click-modal="false">
      <el-form label-position="top">
        <el-form-item label="分类名称"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="排序"><el-input-number v-model="form.sortOrder" :min="0" style="width: 100%" /></el-form-item>
        <el-form-item label="状态"><el-switch v-model="form.enabled" active-text="启用" inactive-text="停用" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.section-head { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-bottom: 18px; }
.toolbar { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 18px; }
.filter-field { display: flex; align-items: center; gap: 8px; color: #475569; font-size: 14px; white-space: nowrap; }
h2 { margin: 0; }
p { margin: 8px 0 0; color: #64748b; }
</style>
