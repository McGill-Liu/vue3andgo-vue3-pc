<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import client from '../../api/client'
import { useAuthStore } from '../../stores/auth'
import { useTableSort } from '../../utils/tableSort'
import { dateTimeFormatter, formatDateTime } from '../../utils/dateTime'

const auth = useAuthStore()
const rows = ref([])
const filters = ref({ orderNo: '', customerName: '', customerPhone: '', customerIdCardNo: '', status: '', dateRange: [] })
const appliedFilters = ref({ orderNo: '', customerName: '', customerPhone: '', customerIdCardNo: '', status: '', dateRange: [] })
const currentPage = ref(1)
const pageSize = ref(10)
const detailVisible = ref(false)
const detailLoading = ref(false)
const detailOrder = ref(null)
const detailItems = ref([])
const shippingVisible = ref(false)
const shippingSubmitting = ref(false)
const shippingOrder = ref(null)
const shippingForm = reactive({ shippingCompany: '', shippingNo: '' })
const { defaultSort, handleSortChange, sortRows } = useTableSort()
const statusMeta = {
  PENDING_SHIPMENT: { text: '待发货', type: 'warning' },
  SHIPPED: { text: '已发货', type: 'primary' },
  COMPLETED: { text: '已签收', type: 'success' },
  MANUAL_CANCELLED: { text: '客户手动取消', type: 'danger' },
  AUTO_CANCELLED: { text: '自动取消', type: 'info' }
}
const canEdit = computed(() => auth.hasEditPermission('ORDERS'))
const detailTotalQuantity = computed(() => detailItems.value.reduce((sum, item) => sum + Number(item.quantity || 0), 0))

const filteredRows = computed(() =>
  sortRows(rows.value.filter((item) => {
    const date = (item.createdAt || '').slice(0, 10)
    return (!appliedFilters.value.orderNo || (item.orderNo || '').includes(appliedFilters.value.orderNo))
      && (!appliedFilters.value.customerName || (item.customerName || '').includes(appliedFilters.value.customerName))
      && (!appliedFilters.value.customerPhone || (item.customerPhone || '').includes(appliedFilters.value.customerPhone))
      && (!appliedFilters.value.customerIdCardNo || (item.customerIdCardNo || '').includes(appliedFilters.value.customerIdCardNo))
      && (!appliedFilters.value.status || item.status === appliedFilters.value.status)
      && (!appliedFilters.value.dateRange?.length || (date >= appliedFilters.value.dateRange[0] && date <= appliedFilters.value.dateRange[1]))
  }))
)
const pagedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredRows.value.slice(start, start + pageSize.value)
})

watch([filteredRows, pageSize], ([list]) => {
  const maxPage = Math.max(1, Math.ceil(list.length / pageSize.value))
  if (currentPage.value > maxPage) currentPage.value = maxPage
})

async function load() {
  const res = await client.get('/admin/orders')
  rows.value = res.data
}

function openShipping(row) {
  shippingOrder.value = row
  shippingForm.shippingCompany = ''
  shippingForm.shippingNo = ''
  shippingVisible.value = true
}

async function submitShipping() {
  const shippingCompany = shippingForm.shippingCompany.trim()
  const shippingNo = shippingForm.shippingNo.trim()
  if (!shippingCompany || !shippingNo) {
    ElMessage.warning('请填写物流公司和物流单号')
    return
  }

  try {
    await ElMessageBox.confirm(
      `订单：${shippingOrder.value.orderNo}\n物流公司：${shippingCompany}\n物流单号：${shippingNo}\n\n确认信息无误并将订单标记为已发货吗？`,
      '二次确认发货',
      { confirmButtonText: '确认发货', cancelButtonText: '返回修改', type: 'warning' }
    )
    shippingSubmitting.value = true
    await client.post(`/admin/orders/${shippingOrder.value.id}/ship`, {
      shippingCompany,
      shippingNo
    })
    shippingVisible.value = false
    ElMessage.success('订单已发货，系统将在发货 7 天后自动签收')
    await load()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message)
  } finally {
    shippingSubmitting.value = false
  }
}

async function openDetail(row) {
  detailOrder.value = row
  detailItems.value = []
  detailVisible.value = true
  detailLoading.value = true
  try {
    const res = await client.get(`/admin/orders/${row.id}`)
    detailItems.value = res.data || []
  } catch (error) {
    detailVisible.value = false
    ElMessage.error(error.message)
  } finally {
    detailLoading.value = false
  }
}

function meta(status) {
  return statusMeta[status] || { text: status, type: 'info' }
}

function searchFilters() {
  appliedFilters.value = { ...filters.value, dateRange: [...(filters.value.dateRange || [])] }
  currentPage.value = 1
  load()
}

function resetFilters() {
  filters.value = { orderNo: '', customerName: '', customerPhone: '', customerIdCardNo: '', status: '', dateRange: [] }
  searchFilters()
}

onMounted(load)
</script>

<template>
  <section class="page-card">
    <div class="section-head">
      <div>
        <h2>订单管理</h2>
        <p>待发货订单由客户自行取消或系统超时取消；发货后 7 天自动签收。</p>
      </div>
    </div>
    <div class="toolbar">
      <label class="filter-field"><span>订单号</span><el-input v-model="filters.orderNo" clearable placeholder="输入订单号" style="width: 190px" /></label>
      <label class="filter-field"><span>客户名称</span><el-input v-model="filters.customerName" clearable placeholder="输入客户名称" style="width: 150px" /></label>
      <label class="filter-field"><span>手机号</span><el-input v-model="filters.customerPhone" clearable placeholder="输入手机号" style="width: 160px" /></label>
      <label class="filter-field"><span>身份证号</span><el-input v-model="filters.customerIdCardNo" clearable placeholder="输入身份证号" style="width: 190px" /></label>
      <label class="filter-field"><span>订单状态</span><el-select v-model="filters.status" clearable placeholder="选择状态" style="width: 180px">
        <el-option v-for="(value, key) in statusMeta" :key="key" :label="value.text" :value="key" />
      </el-select></label>
      <label class="filter-field"><span>创建时间</span><el-date-picker v-model="filters.dateRange" type="daterange" value-format="YYYY-MM-DD" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 270px" /></label>
      <el-button type="primary" @click="searchFilters">查询</el-button>
      <el-button @click="resetFilters">重置</el-button>
    </div>
    <el-table :data="pagedRows" table-layout="fixed" style="width: 100%" :default-sort="defaultSort" @sort-change="handleSortChange">
      <el-table-column prop="orderNo" label="订单号" sortable="custom" />
      <el-table-column prop="customerName" label="客户" sortable="custom" />
      <el-table-column prop="customerPhone" label="手机号" />
      <el-table-column prop="customerIdCardNo" label="身份证号" />
      <el-table-column prop="totalPoints" label="订单消耗积分" sortable="custom" />
      <el-table-column prop="balanceBefore" label="下单前剩余积分" sortable="custom" />
      <el-table-column prop="balanceAfter" label="下单后剩余积分" sortable="custom" />
      <el-table-column prop="status" label="状态" sortable="custom">
        <template #default="{ row }">
          <span class="compact-tag" :class="meta(row.status).type">{{ meta(row.status).text }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" sortable="custom" :formatter="dateTimeFormatter" />
      <el-table-column label="操作" width="190">
        <template #default="{ row }">
          <div class="inline-action-group">
            <el-button plain @click="openDetail(row)">查看详情</el-button>
            <el-button v-if="canEdit" type="primary" plain :disabled="row.status !== 'PENDING_SHIPMENT'" @click="openShipping(row)">
              发货
            </el-button>
          </div>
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

    <el-dialog v-model="detailVisible" title="订单详情" width="880px" :close-on-click-modal="false">
      <div v-if="detailOrder" v-loading="detailLoading" class="order-detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="订单号">{{ detailOrder.orderNo }}</el-descriptions-item>
          <el-descriptions-item label="订单状态"><el-tag :type="meta(detailOrder.status).type">{{ meta(detailOrder.status).text }}</el-tag></el-descriptions-item>
          <el-descriptions-item label="下单时间">{{ formatDateTime(detailOrder.createdAt) }}</el-descriptions-item>
          <el-descriptions-item label="订单积分">{{ detailOrder.totalPoints }}</el-descriptions-item>
          <el-descriptions-item label="下单人">{{ detailOrder.customerName }}（{{ detailOrder.customerPhone }}）</el-descriptions-item>
          <el-descriptions-item label="身份证号">{{ detailOrder.customerIdCardNo }}</el-descriptions-item>
          <el-descriptions-item label="收货人">{{ detailOrder.recipientName }}（{{ detailOrder.recipientPhone }}）</el-descriptions-item>
          <el-descriptions-item label="积分余额">下单前 {{ detailOrder.balanceBefore }}，下单后 {{ detailOrder.balanceAfter }}</el-descriptions-item>
          <el-descriptions-item label="收货地址" :span="2">{{ detailOrder.recipientAddress }}</el-descriptions-item>
          <el-descriptions-item v-if="detailOrder.shippingCompany || detailOrder.shippingNo" label="物流信息" :span="2">
            {{ detailOrder.shippingCompany || '-' }} / {{ detailOrder.shippingNo || '-' }}
          </el-descriptions-item>
          <el-descriptions-item v-if="detailOrder.shippedAt" label="发货时间">{{ formatDateTime(detailOrder.shippedAt) }}</el-descriptions-item>
          <el-descriptions-item v-if="detailOrder.completedAt" label="签收时间">{{ formatDateTime(detailOrder.completedAt) }}</el-descriptions-item>
          <el-descriptions-item v-if="detailOrder.cancelledAt" label="取消时间">{{ formatDateTime(detailOrder.cancelledAt) }}</el-descriptions-item>
        </el-descriptions>

        <div class="detail-section-head">
          <h3>商品明细</h3>
          <span>共 {{ detailItems.length }} 种，{{ detailTotalQuantity }} 件</span>
        </div>
        <el-table :data="detailItems" border table-layout="fixed">
          <el-table-column label="图片" width="76">
            <template #default="{ row }"><el-image v-if="row.productCoverImage" :src="row.productCoverImage" fit="cover" class="detail-image" /><span v-else>无图</span></template>
          </el-table-column>
          <el-table-column prop="productName" label="商品名称" min-width="200" />
          <el-table-column prop="pointsCost" label="单价积分" width="110" />
          <el-table-column prop="quantity" label="数量" width="90" />
          <el-table-column label="小计积分" width="120"><template #default="{ row }">{{ Number(row.pointsCost) * Number(row.quantity) }}</template></el-table-column>
        </el-table>
      </div>
      <template #footer><el-button type="primary" @click="detailVisible = false">关闭</el-button></template>
    </el-dialog>

    <el-dialog v-model="shippingVisible" title="填写发货信息" width="520px" :close-on-click-modal="false" :close-on-press-escape="!shippingSubmitting" :show-close="!shippingSubmitting">
      <el-alert title="请核对物流信息，提交后客户可在订单详情中查看。" type="info" :closable="false" show-icon />
      <el-form class="shipping-form" label-width="90px" @submit.prevent>
        <el-form-item label="订单号"><el-input :model-value="shippingOrder?.orderNo" disabled /></el-form-item>
        <el-form-item label="物流公司" required>
          <el-input v-model="shippingForm.shippingCompany" maxlength="100" show-word-limit clearable placeholder="例如：顺丰速运" />
        </el-form-item>
        <el-form-item label="物流单号" required>
          <el-input v-model="shippingForm.shippingNo" maxlength="100" show-word-limit clearable placeholder="请输入物流运单号" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :disabled="shippingSubmitting" @click="shippingVisible = false">取消</el-button>
        <el-button type="primary" :loading="shippingSubmitting" @click="submitShipping">填写完成，确认发货</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.section-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
.toolbar { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 18px; }
.filter-field { display: flex; align-items: center; gap: 8px; color: #475569; font-size: 14px; white-space: nowrap; }
h2 { margin: 0; }
p { margin: 8px 0 0; color: #64748b; }
.order-detail { min-height: 220px; }
.detail-section-head { display: flex; align-items: center; justify-content: space-between; margin: 22px 0 12px; color: #64748b; }
.detail-section-head h3 { margin: 0; color: #0f172a; }
.detail-image { width: 48px; height: 48px; border-radius: 8px; background: #f1f5f9; }
.shipping-form { margin-top: 20px; }
</style>
