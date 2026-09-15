<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import client from '../../api/client'
import { useAuthStore } from '../../stores/auth'
import { useTableSort } from '../../utils/tableSort'
import { dateTimeFormatter } from '../../utils/dateTime'

const auth = useAuthStore()
const rows = ref([])
const filters = reactive({ name: '', phone: '', idCardNo: '' })
const appliedFilters = reactive({ name: '', phone: '', idCardNo: '' })
const dialogVisible = ref(false)
const editingId = ref(null)
const currentPage = ref(1)
const pageSize = ref(10)
const form = reactive({ name: '', phone: '', idCardNo: '', status: 'ACTIVE', targetBalance: 0 })
const { defaultSort, handleSortChange, sortRows } = useTableSort()

const canEdit = computed(() => auth.hasEditPermission('USERS'))
const dialogTitle = computed(() => editingId.value ? '修改客户' : '新增客户')
const filteredRows = computed(() =>
  sortRows(rows.value.filter((item) =>
    (!appliedFilters.name || (item.name || '').includes(appliedFilters.name))
    && (!appliedFilters.phone || (item.phone || '').includes(appliedFilters.phone))
    && (!appliedFilters.idCardNo || (item.idCardNo || '').includes(appliedFilters.idCardNo))
  ))
)
const pagedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredRows.value.slice(start, start + pageSize.value)
})

watch([filteredRows, pageSize], ([list]) => {
  const maxPage = Math.max(1, Math.ceil(list.length / pageSize.value))
  if (currentPage.value > maxPage) currentPage.value = maxPage
})

function resetForm() {
  editingId.value = null
  Object.assign(form, { name: '', phone: '', idCardNo: '', status: 'ACTIVE', targetBalance: 0 })
}

function openCreate() {
  resetForm()
  dialogVisible.value = true
}

function searchFilters() {
  Object.assign(appliedFilters, filters)
  currentPage.value = 1
  load()
}

function resetFilters() {
  Object.assign(filters, { name: '', phone: '', idCardNo: '' })
  Object.assign(appliedFilters, filters)
  currentPage.value = 1
  load()
}

function openEdit(row) {
  editingId.value = row.id
  Object.assign(form, {
    name: row.name,
    phone: row.phone,
    idCardNo: row.idCardNo,
    status: row.status,
    targetBalance: row.pointsBalance
  })
  dialogVisible.value = true
}

async function load() {
  const res = await client.get('/admin/users')
  rows.value = res.data
}

async function save() {
  try {
    if (!editingId.value) {
      await ElMessageBox.confirm(
        `确认新增客户“${form.name}”并设置初始积分为 ${Number(form.targetBalance)} 吗？保存后将生成一次性临时密码。`,
        '确认新增客户',
        { confirmButtonText: '确认新增', cancelButtonText: '取消', type: 'warning' }
      )
      const res = await client.post('/admin/users', {
        name: form.name,
        phone: form.phone,
        idCardNo: form.idCardNo,
        initialPoints: form.targetBalance
      })
      await showTemporaryPassword(res.data)
    } else {
      const existing = rows.value.find((item) => item.id === editingId.value)
      if (!existing) {
        ElMessage.warning('客户数据已发生变化，请刷新后重新操作')
        await load()
        return
      }
      const nextProfile = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        idCardNo: form.idCardNo.trim(),
        status: form.status
      }
      const changes = []
      if (nextProfile.name !== existing.name) {
        changes.push(`姓名将由“${existing.name}”修改为“${nextProfile.name}”`)
      }
      if (nextProfile.phone !== existing.phone) {
        changes.push(`手机号将由“${existing.phone}”修改为“${nextProfile.phone}”`)
      }
      if (nextProfile.idCardNo !== existing.idCardNo) {
        changes.push(`身份证号将由“${existing.idCardNo}”修改为“${nextProfile.idCardNo}”`)
      }
      if (nextProfile.status !== existing.status) {
        changes.push(`账号状态将由“${existing.status === 'ACTIVE' ? '启用' : '停用'}”改为“${nextProfile.status === 'ACTIVE' ? '启用' : '停用'}”`)
      }
      const profileChanged = changes.length > 0
      const balanceChanged = Number(form.targetBalance) !== Number(existing.pointsBalance)
      if (balanceChanged) {
        changes.push(`积分余额将由 ${existing.pointsBalance} 调整为 ${Number(form.targetBalance)}`)
      }
      if (!changes.length) {
        ElMessage.info('客户资料和积分没有发生变化，无需保存')
        return
      }
      await ElMessageBox.confirm(
        `${changes.join('；')}。确认保存以上变更吗？`,
        '确认客户变更',
        { confirmButtonText: '确认保存', cancelButtonText: '取消', type: 'warning' }
      )
      if (profileChanged) {
        await client.put(`/admin/users/${editingId.value}`, nextProfile)
      }
      if (balanceChanged) {
        await client.put(`/admin/users/${editingId.value}/points-balance`, {
          targetBalance: Number(form.targetBalance),
          remark: '员工在客户管理中调整积分'
        })
      }
      ElMessage.success(profileChanged && balanceChanged
        ? '客户资料和积分已更新'
        : profileChanged ? '客户资料已更新' : '客户积分已更新')
    }
    dialogVisible.value = false
    load()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message)
  }
}

async function resetPassword(row) {
  try {
    await ElMessageBox.confirm(`将为 ${row.name} 生成新的 6 位临时密码，旧密码会立即失效。`, '确认重置密码', {
      confirmButtonText: '生成新密码',
      cancelButtonText: '取消',
      type: 'warning'
    })
    const res = await client.post(`/admin/users/${row.id}/reset-password`)
    await showTemporaryPassword(res.data)
    load()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message)
  }
}

async function showTemporaryPassword(data) {
  await ElMessageBox.alert(
    `${data.customerName} 的临时密码：${data.temporaryPassword}\n\n有效期至：${formatExpiration(data.expiresAt)}\n\n请立即复制并告知客户。关闭后系统不会再次显示该密码；遗忘后只能重新生成新的临时密码。客户首次登录后必须修改密码。`,
    '临时密码仅显示一次',
    { confirmButtonText: '我已记录', type: 'warning' }
  )
}

function formatExpiration(value) {
  const matched = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/)
  if (!matched) return '7 天内'
  const [, year, month, day, hour, minute] = matched
  return `${year}年${Number(month)}月${Number(day)}日 ${hour}:${minute}`
}

function statusType(status) {
  return status === 'ACTIVE' ? 'success' : 'info'
}

onMounted(load)
</script>

<template>
  <section class="page-card">
    <div class="section-head">
      <div>
        <h2>客户管理</h2>
        <p>员工建档后客户可立即登录；积分调整会自动写入积分流水。</p>
      </div>
      <div class="toolbar">
        <label class="filter-field"><span>客户名称</span><el-input v-model="filters.name" clearable placeholder="输入客户名称" style="width: 150px" /></label>
        <label class="filter-field"><span>手机号</span><el-input v-model="filters.phone" clearable placeholder="输入手机号" style="width: 160px" /></label>
        <label class="filter-field"><span>身份证号</span><el-input v-model="filters.idCardNo" clearable placeholder="输入身份证号" style="width: 190px" @keyup.enter="searchFilters" /></label>
        <el-button type="primary" @click="searchFilters">查询</el-button>
        <el-button @click="resetFilters">重置</el-button>
        <el-button v-if="canEdit" type="primary" @click="openCreate">新增客户</el-button>
      </div>
    </div>
    <el-table :data="pagedRows" table-layout="fixed" style="width: 100%" :default-sort="defaultSort" @sort-change="handleSortChange">
      <el-table-column prop="name" label="姓名" sortable="custom" />
      <el-table-column prop="phone" label="手机号" />
      <el-table-column prop="idCardNo" label="身份证号" />
      <el-table-column label="收货地址" min-width="280">
        <template #default="{ row }">
          <div v-if="row.addresses?.length" class="address-list">
            <div v-for="address in row.addresses" :key="`${address.recipientPhone}-${address.detailAddress}`" class="address-line">
              <el-tag v-if="address.defaultAddress" size="small" type="primary">默认</el-tag>
              {{ address.recipientName }} {{ address.recipientPhone }}：{{ address.detailAddress }}
            </div>
          </div>
          <span v-else class="muted">暂无地址</span>
        </template>
      </el-table-column>
      <el-table-column prop="pointsBalance" label="积分" sortable="custom" />
      <el-table-column prop="status" label="状态" sortable="custom">
        <template #default="{ row }">
          <span class="compact-tag" :class="statusType(row.status)">{{ row.status === 'ACTIVE' ? '启用' : '停用' }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" sortable="custom" min-width="170" :formatter="dateTimeFormatter" />
      <el-table-column v-if="canEdit" label="操作" width="210">
        <template #default="{ row }">
          <div class="inline-action-group">
            <el-button type="primary" plain @click="openEdit(row)">修改</el-button>
            <el-button type="warning" plain @click="resetPassword(row)">重置密码</el-button>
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

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="560px" :close-on-click-modal="false">
      <el-form label-position="top">
        <el-form-item label="姓名"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="手机号"><el-input v-model="form.phone" /></el-form-item>
        <el-form-item label="身份证号"><el-input v-model="form.idCardNo" /></el-form-item>
        <el-alert v-if="!editingId" title="保存后将生成 6 位临时密码，仅显示一次，有效期 7 天。" type="warning" :closable="false" show-icon />
        <el-form-item v-if="editingId" label="状态">
          <el-select v-model="form.status" style="width: 100%">
            <el-option label="启用" value="ACTIVE" />
            <el-option label="停用" value="DISABLED" />
          </el-select>
        </el-form-item>
        <el-form-item :label="editingId ? '积分余额' : '初始积分'">
          <el-input-number v-model="form.targetBalance" :min="0" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.section-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.toolbar { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
.filter-field { display: flex; align-items: center; gap: 8px; color: #475569; font-size: 14px; white-space: nowrap; }
h2 { margin: 0; }
p { margin: 8px 0 0; color: #64748b; }
.address-list { display: grid; gap: 6px; color: #475569; line-height: 1.5; }
.address-line { display: flex; align-items: flex-start; gap: 6px; }
.muted { color: #94a3b8; }
</style>
