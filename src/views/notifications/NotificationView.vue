<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import client from '../../api/client'
import { useAuthStore } from '../../stores/auth'

const auth = useAuthStore()
const loading = ref(false)
const rows = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const statusMeta = {
  UNPROCESSED: { text: '待处理', type: 'warning' },
  PROCESSED: { text: '已处理', type: 'success' }
}

const pagedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return rows.value.slice(start, start + pageSize.value)
})

watch([rows, pageSize], ([list]) => {
  const maxPage = Math.max(1, Math.ceil(list.length / pageSize.value))
  if (currentPage.value > maxPage) currentPage.value = maxPage
})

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
    <el-table :data="pagedRows" table-layout="fixed" v-loading="loading" style="width: 100%">
      <el-table-column prop="title" label="标题" />
      <el-table-column prop="type" label="类型" />
      <el-table-column label="状态">
        <template #default="{ row }">
          <span class="compact-tag" :class="statusMeta[row.status]?.type || 'info'">{{ statusMeta[row.status]?.text || row.status }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="content" label="内容" />
      <el-table-column label="操作">
        <template #default="{ row }">
          <el-button
            v-if="row.status === 'UNPROCESSED'"
            type="danger"
            plain
            class="status-action pending"
            @click="processRow(row.id)"
          >
            待处理
          </el-button>
          <el-button
            v-else
            type="success"
            plain
            class="status-action done"
            disabled
          >
            已处理
          </el-button>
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
  </section>
</template>

<style scoped>
.section-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
h2 { margin: 0; font-size: 24px; }
p { color: #64748b; margin: 8px 0 0; }
.status-action { min-width: 88px; transition: transform 0.18s ease, box-shadow 0.18s ease; }
.status-action.pending:hover { transform: translateY(-1px); box-shadow: 0 8px 18px rgba(239, 68, 68, 0.18); }
.status-action.done.is-disabled { cursor: not-allowed; opacity: 0.9; }
</style>
