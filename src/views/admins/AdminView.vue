<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import client from '../../api/client'

const TEXT = {
  superAdmin: '\u8d85\u7ea7\u7ba1\u7406\u5458',
  pageTitle: '\u7ba1\u7406\u5458\u7ba1\u7406',
  pageDesc: '\u53ea\u6709\u8d85\u7ea7\u7ba1\u7406\u5458\u53ef\u89c1\u3002\u53ef\u65b0\u589e\u7ba1\u7406\u5458\uff0c\u5e76\u6309\u5de6\u4fa7\u83dc\u5355\u914d\u7f6e\u67e5\u770b\u6216\u7f16\u8f91\u6743\u9650\u3002',
  create: '\u65b0\u589e\u7ba1\u7406\u5458',
  edit: '\u7f16\u8f91',
  enabled: '\u542f\u7528',
  disabled: '\u505c\u7528',
  resetPassword: '\u91cd\u7f6e\u5bc6\u7801',
  name: '\u59d3\u540d',
  email: '\u90ae\u7bb1',
  status: '\u72b6\u6001',
  permissions: '\u83dc\u5355\u6743\u9650',
  actions: '\u64cd\u4f5c',
  initialPassword: '\u521d\u59cb\u5bc6\u7801',
  cancel: '\u53d6\u6d88',
  save: '\u4fdd\u5b58',
  createTitle: '\u65b0\u589e\u7ba1\u7406\u5458',
  editTitle: '\u7f16\u8f91\u7ba1\u7406\u5458',
  updated: '\u7ba1\u7406\u5458\u5df2\u66f4\u65b0',
  created: '\u7ba1\u7406\u5458\u5df2\u65b0\u589e',
  statusUpdated: '\u72b6\u6001\u5df2\u66f4\u65b0',
  resetSuccess: '\u5bc6\u7801\u5df2\u91cd\u7f6e',
  resetPromptTitle: '\u91cd\u7f6e\u7ba1\u7406\u5458\u5bc6\u7801',
  noPermission: '\u65e0\u6743\u9650',
  editAndView: '\u7f16\u8f91+\u67e5\u770b',
  viewOnly: '\u4ec5\u67e5\u770b'
}

const permissionOptions = [
  { key: 'NOTIFICATIONS', label: '\u901a\u77e5\u4e2d\u5fc3' },
  { key: 'APPROVALS', label: '\u6ce8\u518c\u5ba1\u6838' },
  { key: 'USERS', label: '\u7528\u6237\u7ba1\u7406' },
  { key: 'POINTS', label: '\u79ef\u5206\u7ba1\u7406' },
  { key: 'PRODUCTS', label: '\u5546\u54c1\u7ba1\u7406' },
  { key: 'ORDERS', label: '\u8ba2\u5355\u7ba1\u7406' },
  { key: 'ADMINS', label: '\u7ba1\u7406\u5458\u7ba1\u7406' }
]

const rows = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const editingId = ref(null)

const form = reactive({
  name: '',
  email: '',
  password: '',
  permissions: {}
})

const dialogTitle = computed(() => editingId.value ? TEXT.editTitle : TEXT.createTitle)

function emptyPermissions() {
  return permissionOptions.reduce((acc, item) => {
    acc[item.key] = 'NONE'
    return acc
  }, {})
}

function permissionLabel(value) {
  if (value === 'EDIT') return TEXT.editAndView
  if (value === 'VIEW') return TEXT.viewOnly
  return TEXT.noPermission
}

function resetForm() {
  editingId.value = null
  form.name = ''
  form.email = ''
  form.password = ''
  form.permissions = emptyPermissions()
}

function openCreate() {
  resetForm()
  dialogVisible.value = true
}

function openEdit(row) {
  editingId.value = row.id
  form.name = row.name
  form.email = row.email
  form.password = ''
  form.permissions = { ...emptyPermissions(), ...(row.permissions || {}) }
  dialogVisible.value = true
}

async function load() {
  loading.value = true
  try {
    const res = await client.get('/admin/admin-users')
    rows.value = res.data
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    loading.value = false
  }
}

async function save() {
  const payload = {
    name: form.name,
    email: form.email,
    permissions: Object.fromEntries(
      Object.entries(form.permissions).filter(([, value]) => value && value !== 'NONE')
    )
  }

  try {
    if (editingId.value) {
      await client.put(`/admin/admin-users/${editingId.value}`, payload)
    } else {
      await client.post('/admin/admin-users', { ...payload, password: form.password })
    }
    ElMessage.success(editingId.value ? TEXT.updated : TEXT.created)
    dialogVisible.value = false
    load()
  } catch (error) {
    ElMessage.error(error.message)
  }
}

async function toggleStatus(row) {
  try {
    await client.patch(`/admin/admin-users/${row.id}/status`, { enabled: !row.enabled })
    ElMessage.success(TEXT.statusUpdated)
    load()
  } catch (error) {
    ElMessage.error(error.message)
  }
}

async function resetPassword(row) {
  const { value } = await ElMessageBox.prompt(
    `${row.name} ${TEXT.resetPassword}`,
    TEXT.resetPromptTitle
  )

  try {
    await client.patch(`/admin/admin-users/${row.id}/reset-password`, { password: value })
    ElMessage.success(TEXT.resetSuccess)
  } catch (error) {
    ElMessage.error(error.message)
  }
}

onMounted(() => {
  resetForm()
  load()
})
</script>

<template>
  <section class="page-card">
    <div class="section-head">
      <div>
        <h2>{{ TEXT.pageTitle }}</h2>
        <p>{{ TEXT.pageDesc }}</p>
      </div>
      <el-button type="primary" @click="openCreate">{{ TEXT.create }}</el-button>
    </div>

    <el-table :data="rows" v-loading="loading" style="width: 100%">
      <el-table-column prop="name" :label="TEXT.name" width="140" />
      <el-table-column prop="email" :label="TEXT.email" min-width="220" />
      <el-table-column :label="TEXT.status" width="120">
        <template #default="{ row }">
          <el-tag :type="row.enabled ? 'success' : 'info'">
            {{ row.enabled ? TEXT.enabled : TEXT.disabled }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="TEXT.permissions" min-width="520">
        <template #default="{ row }">
          <div class="permission-summary">
            <span v-for="item in permissionOptions" :key="item.key">
              {{ item.label }}：{{ permissionLabel(row.permissions?.[item.key]) }}
            </span>
          </div>
        </template>
      </el-table-column>
      <el-table-column :label="TEXT.actions" width="260">
        <template #default="{ row }">
          <el-button
            v-if="row.name !== TEXT.superAdmin"
            type="primary"
            text
            @click="openEdit(row)"
          >
            {{ TEXT.edit }}
          </el-button>
          <el-button
            v-if="row.name !== TEXT.superAdmin"
            type="warning"
            text
            @click="toggleStatus(row)"
          >
            {{ row.enabled ? TEXT.disabled : TEXT.enabled }}
          </el-button>
          <el-button type="danger" text @click="resetPassword(row)">
            {{ TEXT.resetPassword }}
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="720px">
      <el-form label-position="top">
        <el-form-item :label="TEXT.name">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item :label="TEXT.email">
          <el-input v-model="form.email" />
        </el-form-item>
        <el-form-item v-if="!editingId" :label="TEXT.initialPassword">
          <el-input v-model="form.password" type="password" show-password />
        </el-form-item>

        <div class="permission-grid">
          <div v-for="item in permissionOptions" :key="item.key" class="permission-item">
            <div class="permission-title">{{ item.label }}</div>
            <el-select
              v-model="form.permissions[item.key]"
              style="width: 100%"
              :disabled="item.key === 'ADMINS'"
            >
              <el-option :label="TEXT.noPermission" value="NONE" />
              <el-option :label="TEXT.viewOnly" value="VIEW" />
              <el-option :label="TEXT.editAndView" value="EDIT" />
            </el-select>
          </div>
        </div>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">{{ TEXT.cancel }}</el-button>
        <el-button type="primary" @click="save">{{ TEXT.save }}</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.section-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
h2 { margin: 0; }
p { margin: 8px 0 0; color: #64748b; }
.permission-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-top: 12px; }
.permission-item { background: #f8fafc; border-radius: 14px; padding: 14px; }
.permission-title { font-weight: 700; margin-bottom: 10px; }
.permission-summary { display: flex; flex-wrap: wrap; gap: 8px; color: #475569; }
</style>
