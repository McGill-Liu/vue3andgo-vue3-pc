<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import client from '../../api/client'
import { useAuthStore } from '../../stores/auth'

const auth = useAuthStore()
const loading = ref(false)
const rows = ref([])

async function fetchRows() {
  loading.value = true
  try {
    const res = await client.get('/admin/notifications')
    rows.value = res.data
    const count = rows.value.filter((item) => item.status === 'UNPROCESSED').length
    auth.setNotificationCount(count)
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    loading.value = false
  }
}

async function processRow(id) {
  try {
    await client.post(`/admin/notifications/${id}/process`)
    ElMessage.success('已处理')
    fetchRows()
  } catch (error) {
    ElMessage.error(error.message)
  }
}

onMounted(fetchRows)
</script>

<template>
  <section class="page-card">
    <div class="section-head">
      <div>
        <h2>通知中心</h2>
        <p>右上角红色数字与这里同步，未处理通知会一直保留，直到人工确认。</p>
      </div>
      <el-button @click="fetchRows">刷新</el-button>
    </div>
    <el-table :data="rows" v-loading="loading" style="width: 100%">
      <el-table-column prop="title" label="标题" min-width="220" />
      <el-table-column prop="type" label="类型" width="160" />
      <el-table-column prop="status" label="状态" width="160" />
      <el-table-column prop="content" label="内容" min-width="360" />
      <el-table-column label="操作" width="160">
        <template #default="{ row }">
          <el-button v-if="row.status === 'UNPROCESSED'" type="danger" text @click="processRow(row.id)">标记已处理</el-button>
          <span v-else>已处理</span>
        </template>
      </el-table-column>
    </el-table>
  </section>
</template>

<style scoped>
.section-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
h2 { margin: 0; font-size: 24px; }
p { color: #64748b; margin: 8px 0 0; }
</style>
