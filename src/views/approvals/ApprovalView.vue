<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import client from '../../api/client'
import { useAuthStore } from '../../stores/auth'

const auth = useAuthStore()
const rows = ref([])

async function load() {
  const res = await client.get('/admin/user-approvals')
  rows.value = res.data
}

async function approve(row) {
  const { value } = await ElMessageBox.prompt('请输入初始积分', '审核通过', {
    inputPattern: /^\d+$/,
    inputErrorMessage: '请输入非负整数'
  })
  await client.post(`/admin/user-approvals/${row.id}/approve`, { initialPoints: Number(value) })
  ElMessage.success('审核完成')
  load()
}

async function reject(row) {
  await client.post(`/admin/user-approvals/${row.id}/reject`)
  ElMessage.success('已驳回')
  load()
}

onMounted(() => {
  if (auth.role === 'SUPER_ADMIN') load()
})
</script>

<template>
  <section class="page-card">
    <h2>注册审核</h2>
    <p v-if="auth.role !== 'SUPER_ADMIN'">当前角色没有审核权限。</p>
    <el-table v-else :data="rows" style="width: 100%; margin-top: 20px;">
      <el-table-column prop="name" label="姓名" />
      <el-table-column prop="phone" label="手机号" />
      <el-table-column prop="idCardNo" label="身份证号" />
      <el-table-column label="操作" width="220">
        <template #default="{ row }">
          <el-button type="primary" text @click="approve(row)">通过</el-button>
          <el-button type="danger" text @click="reject(row)">驳回</el-button>
        </template>
      </el-table-column>
    </el-table>
  </section>
</template>
