<script setup>
import { onMounted, ref } from 'vue'
import client from '../../api/client'

const rows = ref([])

async function load() {
  const res = await client.get('/admin/products')
  rows.value = res.data
}

onMounted(load)
</script>

<template>
  <section class="page-card">
    <div class="section-head">
      <div>
        <h2>商品管理</h2>
        <p>支持上架、下架、补货、分类管理和 COS 图片上传；这里先接通商品列表骨架。</p>
      </div>
      <el-button type="primary">新增商品</el-button>
    </div>
    <el-table :data="rows" style="width: 100%">
      <el-table-column prop="name" label="商品名称" min-width="200" />
      <el-table-column prop="pointsCost" label="积分价" width="120" />
      <el-table-column prop="stock" label="库存" width="120" />
      <el-table-column prop="enabled" label="状态" width="120">
        <template #default="{ row }">
          <el-tag :type="row.enabled ? 'success' : 'info'">{{ row.enabled ? '上架中' : '已下架' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" />
    </el-table>
  </section>
</template>

<style scoped>
.section-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
h2 { margin: 0; }
p { margin: 8px 0 0; color: #64748b; }
</style>
