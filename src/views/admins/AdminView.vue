<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import client from '../../api/client'

const rows = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const editingId = ref(null)

const permissionOptions = [
  { key: 'NOTIFICATIONS', label: '通知中心' },
  { key: 'APPROVALS', label: '注册审核' },
  { key: 'USERS', label: '用户管理' },
  { key: 'POINTS', label: '积分管理' },
  { key: 'PRODUCTS', label: '商品管理' },
  { key: 'ORDERS', label: '订单管理' }
]

const form = reactive({
  name: '',
  phone: '',
  email: '',
  password: '',
  permissions: {}
})

const dialogTitle = computed(() => editingId.value ? '编辑管理员' : '新增管理员')

function emptyPermissions() {
  return permissionOptions.reduce((acc, item) => {
    acc[item.key] = 'NONE'
    return acc
  }, {})
}

function resetForm() {
  editingId.value = null
  form.name = ''
  form.phone = ''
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
  form.phone = row.phone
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
    phone: form.phone,
    email: form.email,
    permissions: Object.fromEntries(Object.entries(form.permissions).filter(([, value]) => value && value !== 'NONE'))
  }
  try {
    if (editingId.value) {
      await client.put(`/admin/admin-users/${editingId.value}`, payload)
    } else {
      await client.post('/admin/admin-users', { ...payload, password: form.password })
    }
    ElMessage.success(editingId.value ? '管理员已更新' : '管理员已新增')
    dialogVisible.value = false
    load()
  } catch (error) {
    ElMessage.error(error.message)
  }
}

async function toggleStatus(row) {
  try {
    await client.patch(`/admin/admin-users/${row.id}/status`, { enabled: !row.enabled })
    ElMessage.success('状态已更新')
    load()
  } catch (error) {
    ElMessage.error(error.message)
  }
}

async function resetPassword(row) {
  const { value } = await ElMessageBox.prompt(`请输入 ${row.name} 的新密码`, '重置管理员密码')
  try {
    await client.patch(`/admin/admin-users/${row.id}/reset-password`, { password: value })
    ElMessage.success('密码已重置')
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
        <h2>管理员管理</h2>
        <p>只有超级管理员可见。可新增管理员，并按左侧菜单配置查看或编辑权限。</p>
      </div>
      <el-button type="primary" @click="openCreate">新增管理员</el-button>
    </div>
    <el-table :data="rows" v-loading="loading" style="width: 100%">
      <el-table-column prop="name" label="姓名" width="120" />
      <el-table-column prop="phone" label="手机号" width="150" />
      <el-table-column prop="email" label="邮箱" min-width="220" />
      <el-table-column prop="role" label="角色" width="130" />
      <el-table-column label="状态" width="120">
        <template #default="{ row }">
          <el-tag :type="row.enabled ? 'success' : 'info'">{{ row.enabled ? '启用' : '停用' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="菜单权限" min-width="360">
        <template #default="{ row }">
          <div class="permission-summary">
            <span v-for="item in permissionOptions" :key="item.key">
              <template v-if="row.role === 'SUPER_ADMIN'">全部菜单：编辑</template>
              <template v-else-if="row.permissions[item.key]">
                {{ item.label }}：{{ row.permissions[item.key] === 'EDIT' ? '编辑' : '查看' }}
              </template>
            </span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="260">
        <template #default="{ row }">
          <el-button v-if="row.role !== 'SUPER_ADMIN'" type="primary" text @click="openEdit(row)">编辑</el-button>
          <el-button v-if="row.role !== 'SUPER_ADMIN'" type="warning" text @click="toggleStatus(row)">
            {{ row.enabled ? '停用' : '启用' }}
          </el-button>
          <el-button type="danger" text @click="resetPassword(row)">重置密码</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="720px">
      <el-form label-position="top">
        <el-form-item label="姓名">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="form.phone" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="form.email" />
        </el-form-item>
        <el-form-item v-if="!editingId" label="初始密码">
          <el-input v-model="form.password" type="password" show-password />
        </el-form-item>
        <div class="permission-grid">
          <div v-for="item in permissionOptions" :key="item.key" class="permission-item">
            <div class="permission-title">{{ item.label }}</div>
            <el-select v-model="form.permissions[item.key]" style="width: 100%">
              <el-option label="无权限" value="NONE" />
              <el-option label="仅查看" value="VIEW" />
              <el-option label="查看+编辑" value="EDIT" />
            </el-select>
          </div>
        </div>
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
h2 { margin: 0; }
p { margin: 8px 0 0; color: #64748b; }
.permission-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-top: 12px; }
.permission-item { background: #f8fafc; border-radius: 14px; padding: 14px; }
.permission-title { font-weight: 700; margin-bottom: 10px; }
.permission-summary { display: flex; flex-wrap: wrap; gap: 8px; color: #475569; }
</style>
