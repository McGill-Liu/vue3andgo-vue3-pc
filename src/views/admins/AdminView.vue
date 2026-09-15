<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import client from '../../api/client'

const TEXT = {
  superAdmin: '\u8d85\u7ea7\u7ba1\u7406\u5458',
  pageTitle: '\u5458\u5de5\u7ba1\u7406',
  pageDesc: '\u53ea\u6709\u8d85\u7ea7\u7ba1\u7406\u5458\u53ef\u89c1\u3002\u53ef\u65b0\u589e\u5458\u5de5\uff0c\u5e76\u6309\u5de6\u4fa7\u83dc\u5355\u914d\u7f6e\u67e5\u770b\u6216\u7f16\u8f91\u6743\u9650\u3002\u8d85\u7ea7\u7ba1\u7406\u5458\u5bc6\u7801\u53ea\u80fd\u7531\u672c\u4eba\u767b\u5f55\u540e\u4fee\u6539\u3002',
  create: '\u65b0\u589e\u5458\u5de5',
  edit: '\u7f16\u8f91',
  enabled: '\u542f\u7528',
  disabled: '\u505c\u7528',
  updatePassword: '\u4fee\u6539\u5bc6\u7801',
  name: '\u59d3\u540d',
  email: '\u90ae\u7bb1',
  status: '\u72b6\u6001',
  permissions: '\u83dc\u5355\u6743\u9650',
  actions: '\u64cd\u4f5c',
  initialPassword: '\u521d\u59cb\u5bc6\u7801',
  cancel: '\u53d6\u6d88',
  save: '\u4fdd\u5b58',
  createTitle: '\u65b0\u589e\u5458\u5de5',
  editTitle: '\u7f16\u8f91\u5458\u5de5',
  updated: '\u5458\u5de5\u5df2\u66f4\u65b0',
  created: '\u5458\u5de5\u5df2\u65b0\u589e',
  statusUpdated: '\u72b6\u6001\u5df2\u66f4\u65b0',
  resetSuccess: '\u5bc6\u7801\u5df2\u4fee\u6539',
  resetPromptTitle: '\u4fee\u6539\u5458\u5de5\u5bc6\u7801',
  noPermission: '\u65e0\u6743\u9650',
  editAndView: '\u7f16\u8f91+\u67e5\u770b',
  viewOnly: '\u4ec5\u67e5\u770b'
}

const permissionOptions = [
  { key: 'NOTIFICATIONS', label: '待办事项' },
  { key: 'USERS', label: '\u5ba2\u6237\u7ba1\u7406' },
  { key: 'POINTS', label: '\u79ef\u5206\u6d41\u6c34' },
  { key: 'PRODUCT_CATEGORIES', label: '\u5546\u54c1\u5206\u7c7b' },
  { key: 'PRODUCTS', label: '\u5546\u54c1\u7ba1\u7406' },
  { key: 'PRODUCT_TRANSACTIONS', label: '\u5546\u54c1\u6d41\u6c34' },
  { key: 'ORDERS', label: '\u8ba2\u5355\u7ba1\u7406' },
  { key: 'ADMINS', label: '\u5458\u5de5\u7ba1\u7406' },
  { key: 'OPERATION_RECORDS', label: '\u5546\u54c1\u64cd\u4f5c\u8bb0\u5f55' }
]

const rows = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const editingId = ref(null)
const currentPage = ref(1)
const pageSize = ref(10)
const passwordDialogVisible = ref(false)
const passwordTarget = ref(null)

const form = reactive({
  name: '',
  email: '',
  password: '',
  permissions: {}
})
const passwordForm = reactive({
  password: '',
  confirmPassword: ''
})

const dialogTitle = computed(() => editingId.value ? TEXT.editTitle : TEXT.createTitle)
const pagedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return rows.value.slice(start, start + pageSize.value)
})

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

function openPasswordDialog(row) {
  passwordTarget.value = row
  passwordForm.password = ''
  passwordForm.confirmPassword = ''
  passwordDialogVisible.value = true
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
    await ElMessageBox.confirm(
      editingId.value
        ? `确认保存员工“${form.name}”的账号资料和权限配置吗？权限变化将立即生效。`
        : `确认新增员工“${form.name}”吗？该员工保存后即可按所选权限使用后台。`,
      editingId.value ? '确认修改员工' : '确认新增员工',
      { confirmButtonText: '确认保存', cancelButtonText: '取消', type: 'warning' }
    )
    if (editingId.value) {
      await client.put(`/admin/admin-users/${editingId.value}`, payload)
    } else {
      await client.post('/admin/admin-users', { ...payload, password: form.password })
    }
    ElMessage.success(editingId.value ? TEXT.updated : TEXT.created)
    dialogVisible.value = false
    load()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message)
  }
}

watch([rows, pageSize], ([list]) => {
  const maxPage = Math.max(1, Math.ceil(list.length / pageSize.value))
  if (currentPage.value > maxPage) currentPage.value = maxPage
})

async function toggleStatus(row) {
  try {
    await ElMessageBox.confirm(
      `确认要${row.enabled ? '停用' : '启用'}员工“${row.name}”吗？`,
      row.enabled ? '确认停用' : '确认启用'
    )
    await client.patch(`/admin/admin-users/${row.id}/status`, { enabled: !row.enabled })
    ElMessage.success(TEXT.statusUpdated)
    load()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message)
  }
}

async function updatePassword() {
  if (!passwordTarget.value) return
  if (!passwordForm.password || !passwordForm.confirmPassword) {
    ElMessage.warning('请完整输入两次密码')
    return
  }
  if (passwordForm.password !== passwordForm.confirmPassword) {
    ElMessage.error('两次输入的密码不一致')
    return
  }
  try {
    await client.patch(`/admin/admin-users/${passwordTarget.value.id}/reset-password`, { password: passwordForm.password })
    ElMessage.success(TEXT.resetSuccess)
    passwordDialogVisible.value = false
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

    <el-table :data="pagedRows" table-layout="fixed" v-loading="loading" style="width: 100%">
      <el-table-column prop="name" :label="TEXT.name" />
      <el-table-column prop="email" :label="TEXT.email" />
      <el-table-column :label="TEXT.status" width="96">
        <template #default="{ row }">
          <span class="compact-tag" :class="row.enabled ? 'success' : 'info'">
            {{ row.enabled ? TEXT.enabled : TEXT.disabled }}
          </span>
        </template>
      </el-table-column>
      <el-table-column :label="TEXT.permissions">
        <template #default="{ row }">
          <div class="permission-summary">
            <span v-for="item in permissionOptions" :key="item.key">
              {{ item.label }}：{{ permissionLabel(row.permissions?.[item.key]) }}
            </span>
          </div>
        </template>
      </el-table-column>
      <el-table-column :label="TEXT.actions" width="280">
        <template #default="{ row }">
          <div class="inline-action-group">
            <el-button
              v-if="row.role !== 'SUPER_ADMIN'"
              type="primary"
              plain
              @click="openEdit(row)"
            >
              {{ TEXT.edit }}
            </el-button>
            <el-button
              v-if="row.role !== 'SUPER_ADMIN'"
              type="warning"
              plain
              @click="toggleStatus(row)"
            >
              {{ row.enabled ? TEXT.disabled : TEXT.enabled }}
            </el-button>
            <el-button v-if="row.role !== 'SUPER_ADMIN'" type="danger" plain @click="openPasswordDialog(row)">
              {{ TEXT.updatePassword }}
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
        :total="rows.length"
      />
    </div>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="920px" :close-on-click-modal="false">
      <el-form label-position="top" autocomplete="off">
        <div class="dialog-grid">
          <div>
            <div class="base-grid">
              <el-form-item :label="TEXT.name">
                <el-input v-model="form.name" />
              </el-form-item>
              <el-form-item :label="TEXT.email">
                <el-input v-model="form.email" />
              </el-form-item>
              <el-form-item v-if="!editingId" :label="TEXT.initialPassword" class="base-span-2">
                <el-input
                  v-model="form.password"
                  type="password"
                  name="employee-initial-password"
                  autocomplete="new-password"
                  show-password
                />
              </el-form-item>
            </div>
          </div>

          <div class="permission-grid">
            <div v-for="item in permissionOptions" :key="item.key" class="permission-item">
              <div class="permission-title">{{ item.label }}</div>
              <el-select
                v-model="form.permissions[item.key]"
                style="width: 100%"
              >
                <el-option :label="TEXT.noPermission" value="NONE" />
                <el-option :label="TEXT.viewOnly" value="VIEW" />
                <el-option :label="TEXT.editAndView" value="EDIT" />
              </el-select>
            </div>
          </div>
        </div>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">{{ TEXT.cancel }}</el-button>
        <el-button type="primary" @click="save">{{ TEXT.save }}</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="passwordDialogVisible"
      :title="TEXT.resetPromptTitle"
      width="460px"
      :close-on-click-modal="false"
    >
      <el-form label-position="top" autocomplete="off">
        <el-form-item label="新密码">
          <el-input
            v-model="passwordForm.password"
            type="password"
            name="employee-reset-new-password"
            autocomplete="new-password"
            show-password
          />
        </el-form-item>
        <el-form-item label="确认新密码">
          <el-input
            v-model="passwordForm.confirmPassword"
            type="password"
            name="employee-reset-confirm-password"
            autocomplete="new-password"
            show-password
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="passwordDialogVisible = false">{{ TEXT.cancel }}</el-button>
        <el-button type="primary" @click="updatePassword">{{ TEXT.save }}</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.section-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
h2 { margin: 0; }
p { margin: 8px 0 0; color: #64748b; }
.dialog-grid { display: grid; grid-template-columns: minmax(280px, 320px) minmax(0, 1fr); gap: 18px; align-items: start; }
.base-grid { display: grid; grid-template-columns: 1fr; gap: 2px 0; }
.base-span-2 { grid-column: 1 / -1; }
.permission-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.permission-item { background: #f8fafc; border-radius: 14px; padding: 14px; }
.permission-title { font-weight: 700; margin-bottom: 10px; }
.permission-summary { display: flex; flex-wrap: wrap; gap: 8px; color: #475569; }

@media (max-width: 980px) {
  .dialog-grid { grid-template-columns: 1fr; }
}
</style>
