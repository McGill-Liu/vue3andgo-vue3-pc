<script setup>
import { computed, onMounted, ref } from 'vue'
import client from '../../api/client'
import { useAuthStore } from '../../stores/auth'

const auth = useAuthStore()
const rows = ref([])
const keyword = ref('')

const filteredRows = computed(() =>
  rows.value.filter((item) => [item.name, item.phone, item.idCardNo].some((field) => (field || '').includes(keyword.value)))
)

async function load() {
  const res = await client.get('/admin/users')
  rows.value = res.data
}

onMounted(load)
</script>

<template>
  <section class="page-card">
    <div class="section-head">
      <div>
        <h2>用户管理</h2>
        <p>业务员只读查看；超级管理员可进一步修改手机号、身份证号、密码和状态。</p>
      </div>
      <el-input v-model="keyword" placeholder="按姓名/手机号/身份证搜索" style="width: 320px" />
    </div>
    <el-table :data="filteredRows" style="width: 100%">
      <el-table-column prop="id" label="用户ID" width="100" />
      <el-table-column prop="name" label="姓名" />
      <el-table-column prop="phone" label="手机号" />
      <el-table-column prop="idCardNo" label="身份证号" min-width="220" />
      <el-table-column prop="status" label="状态" width="160" />
      <el-table-column label="权限说明" min-width="220">
        <template #default>
          <span>{{ auth.role === 'SUPER_ADMIN' ? '可修改关键字段' : '只读查看' }}</span>
        </template>
      </el-table-column>
    </el-table>
  </section>
</template>

<style scoped>
.section-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
h2 { margin: 0; }
p { margin: 8px 0 0; color: #64748b; }
</style>
