<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import client from '../../api/client'
import { useAuthStore } from '../../stores/auth'

const auth = useAuthStore()
const rows = ref([])
const keyword = ref('')
const dialogVisible = ref(false)
const editingId = ref(null)
const currentPage = ref(1)
const pageSize = ref(10)
const form = reactive({ name: '', phone: '', idCardNo: '', status: 'ACTIVE', targetBalance: 0 })

const canEdit = computed(() => auth.hasEditPermission('USERS'))
const dialogTitle = computed(() => editingId.value ? '修改客户' : '新增客户')
const filteredRows = computed(() =>
  rows.value.filter((item) => [item.name, item.phone, item.idCardNo].some((field) => (field || '').includes(keyword.value)))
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
      await client.post('/admin/users', {
        name: form.name,
        phone: form.phone,
        idCardNo: form.idCardNo,
        initialPoints: form.targetBalance
      })
      ElMessage.success('客户已新增，默认密码为身份证号后 6 位')
    } else {
      const existing = rows.value.find((item) => item.id === editingId.value)
      await client.put(`/admin/users/${editingId.value}`, {
        name: form.name,
        phone: form.phone,
        idCardNo: form.idCardNo,
        status: form.status
      })
      if (Number(form.targetBalance) !== Number(existing.pointsBalance)) {
        await client.put(`/admin/users/${editingId.value}/points-balance`, {
          targetBalance: Number(form.targetBalance),
          remark: '员工在客户管理中调整积分'
        })
      }
      ElMessage.success('客户资料已更新')
    }
    dialogVisible.value = false
    load()
  } catch (error) {
    ElMessage.error(error.message)
  }
}

async function resetPassword(row) {
  try {
    await ElMessageBox.confirm(`确认将 ${row.name} 的密码重置为当前身份证号后 6 位吗？`, '重置密码')
    await client.post(`/admin/users/${row.id}/reset-password`)
    ElMessage.success('密码已重置')
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message)
  }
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
        <el-input v-model="keyword" placeholder="按姓名/手机号/身份证搜索" style="width: 300px" />
        <el-button v-if="canEdit" type="primary" @click="openCreate">新增客户</el-button>
      </div>
    </div>
    <el-table :data="pagedRows" table-layout="fixed" style="width: 100%">
      <el-table-column prop="name" label="姓名" />
      <el-table-column prop="phone" label="手机号" />
      <el-table-column prop="idCardNo" label="身份证号" />
      <el-table-column prop="pointsBalance" label="积分" />
      <el-table-column label="状态">
        <template #default="{ row }">
          <span class="compact-tag" :class="statusType(row.status)">{{ row.status === 'ACTIVE' ? '启用' : '停用' }}</span>
        </template>
      </el-table-column>
      <el-table-column v-if="canEdit" label="操作">
        <template #default="{ row }">
          <el-button type="primary" text @click="openEdit(row)">修改</el-button>
          <el-button type="warning" text @click="resetPassword(row)">重置密码</el-button>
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
        <el-form-item v-if="!editingId" label="初始密码">
          <el-input model-value="默认密码为身份证号后 6 位" disabled />
        </el-form-item>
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
.toolbar { display: flex; gap: 12px; align-items: center; }
h2 { margin: 0; }
p { margin: 8px 0 0; color: #64748b; }
</style>
