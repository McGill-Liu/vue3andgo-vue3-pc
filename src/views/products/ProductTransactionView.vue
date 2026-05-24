<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import client from '../../api/client'

const rows = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const typeMeta = {
  INITIAL_STOCK: { text: '新增库存', type: 'success' },
  ADMIN_ADJUST: { text: '员工修改', type: 'warning' },
  ORDER_DEDUCT: { text: '订单扣减', type: 'danger' },
  ORDER_RETURN: { text: '取消返还', type: 'primary' }
}

function meta(type) {
  return typeMeta[type] || { text: type, type: 'info' }
}

async function load() {
  const res = await client.get('/admin/product-transactions')
  rows.value = res.data
}

const pagedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return rows.value.slice(start, start + pageSize.value)
})

watch([rows, pageSize], ([list]) => {
  const maxPage = Math.max(1, Math.ceil(list.length / pageSize.value))
  if (currentPage.value > maxPage) currentPage.value = maxPage
})

onMounted(load)
</script>

<template>
  <section class="page-card">
    <div class="section-head">
      <div>
        <h2>商品流水</h2>
        <p>记录新增商品、员工调整、订单扣减和取消返还导致的库存变化。</p>
      </div>
      <el-button @click="load">刷新</el-button>
    </div>
    <el-table :data="pagedRows" table-layout="fixed" style="width: 100%">
      <el-table-column prop="createdAt" label="时间" />
      <el-table-column prop="productName" label="商品" />
      <el-table-column label="类型">
        <template #default="{ row }">
          <span class="compact-tag" :class="meta(row.type).type">{{ meta(row.type).text }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="quantityChange" label="变动数量" />
      <el-table-column prop="stockBefore" label="变动前库存" />
      <el-table-column prop="stockAfter" label="变动后库存" />
      <el-table-column prop="actorName" label="操作人" />
      <el-table-column prop="remark" label="备注" />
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
.section-head { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-bottom: 16px; }
h2 { margin: 0; }
p { margin: 8px 0 0; color: #64748b; }
</style>
