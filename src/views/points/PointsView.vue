<script setup>
import { onMounted, ref } from 'vue'
import client from '../../api/client'

const accounts = ref([])
const transactions = ref([])

async function load() {
  const [accountsRes, transactionsRes] = await Promise.all([
    client.get('/admin/points/accounts'),
    client.get('/admin/points/transactions')
  ])
  accounts.value = accountsRes.data
  transactions.value = transactionsRes.data
}

onMounted(load)
</script>

<template>
  <div class="points-grid">
    <section class="page-card">
      <h2>积分账户</h2>
      <el-table :data="accounts" style="width: 100%; margin-top: 16px;">
        <el-table-column prop="customerId" label="用户ID" width="120" />
        <el-table-column prop="balance" label="当前积分" width="140" />
        <el-table-column prop="updatedAt" label="更新时间" />
      </el-table>
    </section>
    <section class="page-card">
      <h2>积分流水</h2>
      <el-table :data="transactions" style="width: 100%; margin-top: 16px;">
        <el-table-column prop="customerId" label="用户ID" width="120" />
        <el-table-column prop="type" label="类型" width="160" />
        <el-table-column prop="amount" label="变动积分" width="140" />
        <el-table-column prop="remark" label="备注" min-width="220" />
      </el-table>
    </section>
  </div>
</template>

<style scoped>
.points-grid { display: grid; gap: 20px; }
h2 { margin: 0; }
</style>
