<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import client from '../../api/client'

const transactions = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const typeMeta = {
  ADMIN_INIT: { text: '客户初始化', type: 'success' },
  ADMIN_ADJUST: { text: '员工调分', type: 'warning' },
  ORDER_DEDUCT: { text: '订单消费', type: 'danger' },
  ORDER_REFUND: { text: '订单返还', type: 'primary' }
}

async function load() {
  const res = await client.get('/admin/points/transactions')
  transactions.value = res.data
}

const pagedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return transactions.value.slice(start, start + pageSize.value)
})

watch([transactions, pageSize], ([list]) => {
  const maxPage = Math.max(1, Math.ceil(list.length / pageSize.value))
  if (currentPage.value > maxPage) currentPage.value = maxPage
})

function meta(type) {
  return typeMeta[type] || { text: type, type: 'info' }
}

onMounted(load)
</script>

<template>
  <section class="page-card">
    <div class="section-head">
      <div>
        <h2>积分流水</h2>
        <p>记录客户建档、员工调整、下单扣减与取消返还的完整审计轨迹。</p>
      </div>
      <el-button @click="load">刷新</el-button>
    </div>
    <el-table :data="pagedRows" table-layout="fixed" style="width: 100%">
      <el-table-column prop="createdAt" label="时间" />
      <el-table-column prop="customerName" label="客户" />
      <el-table-column prop="customerPhone" label="手机号" />
      <el-table-column prop="customerIdCardNo" label="身份证号" />
      <el-table-column label="类型">
        <template #default="{ row }">
          <span class="compact-tag" :class="meta(row.type).type">{{ meta(row.type).text }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="amount" label="变动积分" />
      <el-table-column prop="balanceBefore" label="变动前" />
      <el-table-column prop="balanceAfter" label="变动后" />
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
        :total="transactions.length"
      />
    </div>
  </section>
</template>

<style scoped>
.section-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
h2 { margin: 0; }
p { margin: 8px 0 0; color: #64748b; }
</style>
