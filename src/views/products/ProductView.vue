<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import client from '../../api/client'
import { useAuthStore } from '../../stores/auth'
import { useTableSort } from '../../utils/tableSort'
import { dateTimeFormatter } from '../../utils/dateTime'

const auth = useAuthStore()
const rows = ref([])
const categories = ref([])
const dialogVisible = ref(false)
const editingId = ref(null)
const dialogMode = ref('create')
const imageFiles = ref([])
const storedImageUrls = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const filters = reactive({ name: '', categoryId: null, status: '', minPoints: null, maxPoints: null })
const appliedFilters = reactive({ name: '', categoryId: null, status: '', minPoints: null, maxPoints: null })
const form = reactive({
  categoryId: null,
  name: '',
  coverImageUrl: '',
  pointsCost: 0,
  stock: 0,
  perOrderLimit: null,
  customerTotalLimit: null,
  enabled: true,
  sortOrder: 0,
  description: '',
  galleryJson: '[]'
})
const { defaultSort, handleSortChange, sortRows } = useTableSort()

const canEdit = computed(() => auth.hasEditPermission('PRODUCTS'))
const isReadonly = computed(() => dialogMode.value === 'view')
const dialogTitle = computed(() => {
  if (dialogMode.value === 'view') return '查看商品'
  return editingId.value ? '修改商品' : '新增商品'
})
const filteredRows = computed(() => sortRows(rows.value.filter((row) =>
  (!appliedFilters.name || row.name.includes(appliedFilters.name))
  && (!appliedFilters.categoryId || row.categoryId === appliedFilters.categoryId)
  && (appliedFilters.status === '' || String(row.enabled) === appliedFilters.status)
  && (appliedFilters.minPoints === null || row.pointsCost >= appliedFilters.minPoints)
  && (appliedFilters.maxPoints === null || row.pointsCost <= appliedFilters.maxPoints)
)))
const pagedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredRows.value.slice(start, start + pageSize.value)
})

function categoryName(id) {
  return categories.value.find((item) => item.id === id)?.name || '-'
}

function productImages(row) {
  try {
    const images = JSON.parse(row.galleryJson || '[]')
    if (Array.isArray(images) && images.length) {
      return images
    }
  } catch (error) {
    // Older records may only have a cover image.
  }
  return row.coverImageUrl ? [row.coverImageUrl] : []
}

function normalizedText(value) {
  return String(value ?? '').trim()
}

function shortValue(value, maximumLength = 30) {
  const text = normalizedText(value)
  if (!text) return '无'
  return text.length <= maximumLength ? text : `${text.slice(0, maximumLength)}…`
}

function limitText(value) {
  return value === null || value === undefined ? '不限购' : `最多 ${value} 件`
}

function toggleLimit(field, enabled) {
  form[field] = enabled ? (form[field] ?? 1) : null
}

function describeProductChanges(existing) {
  const changes = []
  const oldName = normalizedText(existing.name)
  const newName = normalizedText(form.name)
  if (oldName !== newName) {
    changes.push(`商品名称将由“${shortValue(oldName)}”修改为“${shortValue(newName)}”`)
  }
  if (Number(existing.categoryId) !== Number(form.categoryId)) {
    changes.push(`商品分类将由“${categoryName(existing.categoryId)}”调整为“${categoryName(form.categoryId)}”`)
  }
  if (Number(form.pointsCost) !== Number(existing.pointsCost)) {
    changes.push(`积分价将由 ${existing.pointsCost} 调整为 ${Number(form.pointsCost)}`)
  }
  if (Number(form.stock) !== Number(existing.stock)) {
    changes.push(`剩余数量将由 ${existing.stock} 调整为 ${Number(form.stock)}`)
  }
  if ((form.perOrderLimit ?? null) !== (existing.perOrderLimit ?? null)) {
    changes.push(`每笔订单限购将由“${limitText(existing.perOrderLimit)}”调整为“${limitText(form.perOrderLimit)}”`)
  }
  if ((form.customerTotalLimit ?? null) !== (existing.customerTotalLimit ?? null)) {
    changes.push(`每位客户累计限购将由“${limitText(existing.customerTotalLimit)}”调整为“${limitText(form.customerTotalLimit)}”`)
  }
  if (Number(form.sortOrder) !== Number(existing.sortOrder)) {
    changes.push(`排序将由 ${existing.sortOrder} 调整为 ${Number(form.sortOrder)}`)
  }
  if (form.enabled !== existing.enabled) {
    changes.push(`商品状态将由“${existing.enabled ? '上架' : '下架'}”调整为“${form.enabled ? '上架' : '下架'}”`)
  }
  const oldDescription = normalizedText(existing.description)
  const newDescription = normalizedText(form.description)
  if (oldDescription !== newDescription) {
    changes.push(`商品描述将由“${shortValue(oldDescription)}”修改为“${shortValue(newDescription)}”`)
  }
  const oldImages = productImages(existing)
  const newImages = [...storedImageUrls.value]
  if (JSON.stringify(oldImages) !== JSON.stringify(newImages)) {
    changes.push(oldImages.length === newImages.length
      ? `商品图片内容或顺序将发生变化（共 ${newImages.length} 张）`
      : `商品图片将由 ${oldImages.length} 张调整为 ${newImages.length} 张`)
  }
  return changes
}

function setImages(urls) {
  storedImageUrls.value = urls
  imageFiles.value = urls.map((url, index) => ({
    name: `商品图片${index + 1}`,
    status: 'success',
    uid: `saved-${index}-${url}`,
    url
  }))
  form.coverImageUrl = urls[0] || ''
  form.galleryJson = JSON.stringify(urls)
}

function fillForm(row) {
  Object.assign(form, {
    categoryId: row.categoryId,
    name: row.name,
    coverImageUrl: row.coverImageUrl || '',
    pointsCost: row.pointsCost,
    stock: row.stock,
    perOrderLimit: row.perOrderLimit ?? null,
    customerTotalLimit: row.customerTotalLimit ?? null,
    enabled: row.enabled,
    sortOrder: row.sortOrder,
    description: row.description || '',
    galleryJson: row.galleryJson || '[]'
  })
}

function openCreate() {
  dialogMode.value = 'create'
  editingId.value = null
  Object.assign(form, {
    categoryId: categories.value[0]?.id || null,
    name: '',
    coverImageUrl: '',
    pointsCost: 0,
    stock: 0,
    perOrderLimit: null,
    customerTotalLimit: null,
    enabled: true,
    sortOrder: 0,
    description: '',
    galleryJson: '[]'
  })
  setImages([])
  dialogVisible.value = true
}

function openEdit(row) {
  dialogMode.value = 'edit'
  editingId.value = row.id
  fillForm(row)
  setImages(productImages(row))
  dialogVisible.value = true
}

function openView(row) {
  dialogMode.value = 'view'
  editingId.value = row.id
  fillForm(row)
  setImages(productImages(row))
  dialogVisible.value = true
}

function beforeImageUpload(file) {
  if (!['image/jpeg', 'image/png'].includes(file.type)) {
    ElMessage.warning('仅支持 JPG、JPEG、PNG 格式图片')
    return false
  }
  if (file.size > 10 * 1024 * 1024) {
    ElMessage.warning('单张原图不能超过 10MB')
    return false
  }
  return true
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    const objectUrl = URL.createObjectURL(file)
    image.onload = () => {
      const maximumEdge = 1600
      const scale = Math.min(1, maximumEdge / Math.max(image.width, image.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
      const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
      canvas.toBlob((blob) => {
        URL.revokeObjectURL(objectUrl)
        if (!blob) {
          reject(new Error('图片压缩失败'))
          return
        }
        resolve(new File([blob], file.name, { type: mimeType, lastModified: Date.now() }))
      }, mimeType, mimeType === 'image/png' ? undefined : 0.82)
    }
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('图片读取失败'))
    }
    image.src = objectUrl
  })
}

async function uploadImage({ file, onError, onSuccess }) {
  try {
    const savedUrls = storedImageUrls.value
    if (savedUrls.length >= 6) {
      throw new Error('每个商品最多上传 6 张图片')
    }
    const compressed = await compressImage(file)
    const data = new FormData()
    data.append('file', compressed)
    const response = await client.post('/files/images', data, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    onSuccess(response.data)
    await nextTick()
    setImages([...savedUrls, response.data.url])
    ElMessage.success('图片已上传')
  } catch (error) {
    onError(error)
    ElMessage.error(error.message)
  }
}

function removeImage(file) {
  setImages(storedImageUrls.value.filter((url) => url !== file.url))
}

function handleImageLimit() {
  ElMessage.warning('每个商品最多上传 6 张图片')
}

async function load() {
  const [productsRes, categoriesRes] = await Promise.all([
    client.get('/admin/products'),
    client.get('/categories')
  ])
  rows.value = productsRes.data
  categories.value = categoriesRes.data
}

async function save() {
  if (isReadonly.value) {
    dialogVisible.value = false
    return
  }
  if (form.perOrderLimit != null && form.customerTotalLimit != null
      && Number(form.perOrderLimit) > Number(form.customerTotalLimit)) {
    ElMessage.warning('每笔订单限购数量不能大于每位客户累计限购数量')
    return
  }
  try {
    if (!editingId.value) {
      await ElMessageBox.confirm(
        `确认新增商品“${form.name}”吗？积分价：${Number(form.pointsCost)}，剩余数量：${Number(form.stock)}，每单限购：${limitText(form.perOrderLimit)}，累计限购：${limitText(form.customerTotalLimit)}，保存后状态：${form.enabled ? '上架' : '下架'}。`,
        '确认新增商品',
        { confirmButtonText: '确认新增', cancelButtonText: '取消', type: 'warning' }
      )
    } else {
      const existing = rows.value.find((item) => item.id === editingId.value)
      const changes = describeProductChanges(existing)
      if (!changes.length) {
        ElMessage.info('商品信息没有发生变化，无需保存')
        return
      }
      await ElMessageBox.confirm(
        `${changes.join('；')}。确认保存以上变更吗？`,
        '确认商品变更',
        { confirmButtonText: '确认保存', cancelButtonText: '取消', type: 'warning' }
      )
    }
    await client.post('/admin/products', {
      ...(editingId.value ? { id: editingId.value } : {}),
      ...form
    })
    ElMessage.success(editingId.value ? '商品已修改' : '商品已新增')
    dialogVisible.value = false
    load()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message)
  }
}

watch([filteredRows, pageSize], ([list]) => {
  const maxPage = Math.max(1, Math.ceil(list.length / pageSize.value))
  if (currentPage.value > maxPage) currentPage.value = maxPage
})

function searchFilters() {
  Object.assign(appliedFilters, filters)
  currentPage.value = 1
  load()
}

function resetFilters() {
  Object.assign(filters, { name: '', categoryId: null, status: '', minPoints: null, maxPoints: null })
  Object.assign(appliedFilters, filters)
  currentPage.value = 1
  load()
}

async function toggleStatus(row) {
  try {
    await ElMessageBox.confirm(
      `确认要${row.enabled ? '下架' : '上架'}商品“${row.name}”吗？`,
      row.enabled ? '确认下架' : '确认上架'
    )
    await client.post(`/admin/products/${row.id}/status`, { enabled: !row.enabled })
    ElMessage.success(row.enabled ? '商品已下架' : '商品已上架')
    load()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message)
  }
}

onMounted(load)
</script>

<template>
  <section class="page-card">
    <div class="section-head">
      <div>
        <h2>商品管理</h2>
        <p>维护商品信息、库存和上架状态，客户只能兑换上架中的商品。</p>
      </div>
      <el-button v-if="canEdit" type="primary" @click="openCreate">新增商品</el-button>
    </div>
    <div class="toolbar">
      <label class="filter-field"><span>商品名称</span><el-input v-model="filters.name" clearable placeholder="输入商品名称" style="width: 180px" /></label>
      <label class="filter-field"><span>商品分类</span><el-select v-model="filters.categoryId" clearable placeholder="选择分类" style="width: 160px"><el-option v-for="item in categories" :key="item.id" :label="item.name" :value="item.id" /></el-select></label>
      <label class="filter-field"><span>商品状态</span><el-select v-model="filters.status" clearable placeholder="选择状态" style="width: 140px"><el-option label="上架中" value="true" /><el-option label="已下架" value="false" /></el-select></label>
      <label class="filter-field"><span>最低积分价</span><el-input-number v-model="filters.minPoints" :min="0" controls-position="right" style="width: 150px" /></label>
      <label class="filter-field"><span>最高积分价</span><el-input-number v-model="filters.maxPoints" :min="0" controls-position="right" style="width: 150px" /></label>
      <el-button type="primary" @click="searchFilters">查询</el-button>
      <el-button @click="resetFilters">重置</el-button>
    </div>
    <el-table :data="pagedRows" table-layout="fixed" style="width: 100%" :default-sort="defaultSort" @sort-change="handleSortChange">
      <el-table-column label="封面" width="78">
        <template #default="{ row }">
          <el-image v-if="row.coverImageUrl" :src="row.coverImageUrl" fit="cover" class="cover-thumb" />
          <span v-else class="image-empty">无图</span>
        </template>
      </el-table-column>
      <el-table-column prop="name" label="商品名称" sortable="custom" />
      <el-table-column prop="categoryId" label="分类" sortable="custom">
        <template #default="{ row }">{{ categoryName(row.categoryId) }}</template>
      </el-table-column>
      <el-table-column prop="pointsCost" label="积分价" sortable="custom" />
      <el-table-column prop="stock" label="库存" sortable="custom" />
      <el-table-column prop="perOrderLimit" label="每单限购" sortable="custom">
        <template #default="{ row }">{{ row.perOrderLimit == null ? '不限购' : `${row.perOrderLimit} 件` }}</template>
      </el-table-column>
      <el-table-column prop="customerTotalLimit" label="每客累计限购" sortable="custom">
        <template #default="{ row }">{{ row.customerTotalLimit == null ? '不限购' : `${row.customerTotalLimit} 件` }}</template>
      </el-table-column>
      <el-table-column prop="enabled" label="状态" sortable="custom">
        <template #default="{ row }">
          <span class="compact-tag" :class="row.enabled ? 'success' : 'info'">{{ row.enabled ? '上架中' : '已下架' }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" sortable="custom" :formatter="dateTimeFormatter" />
      <el-table-column label="操作" width="260">
        <template #default="{ row }">
          <div class="inline-action-group">
            <el-button type="info" plain @click="openView(row)">查看</el-button>
            <el-button v-if="canEdit" type="primary" plain @click="openEdit(row)">修改</el-button>
            <el-button v-if="canEdit" :type="row.enabled ? 'warning' : 'success'" plain @click="toggleStatus(row)">
              {{ row.enabled ? '下架' : '上架' }}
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

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="960px" :close-on-click-modal="false">
      <el-form label-position="top">
        <div class="dialog-grid">
          <div>
            <div class="form-grid">
              <el-form-item label="商品名称"><el-input v-model="form.name" :disabled="isReadonly" /></el-form-item>
              <el-form-item label="分类">
                <el-select v-model="form.categoryId" style="width: 100%" :disabled="isReadonly">
                  <el-option v-for="item in categories" :key="item.id" :label="item.name" :value="item.id" />
                </el-select>
              </el-form-item>
              <el-form-item label="积分价">
                <el-input-number v-model="form.pointsCost" :min="0" style="width: 100%" :disabled="isReadonly" />
              </el-form-item>
              <el-form-item label="库存">
                <el-input-number v-model="form.stock" :min="0" style="width: 100%" :disabled="isReadonly" />
              </el-form-item>
              <el-form-item label="每笔订单限购数量">
                <div class="limit-editor">
                  <el-switch
                    :model-value="form.perOrderLimit != null"
                    active-text="限购"
                    inactive-text="不限购"
                    :disabled="isReadonly"
                    @change="toggleLimit('perOrderLimit', $event)"
                  />
                  <el-input-number v-if="form.perOrderLimit != null" v-model="form.perOrderLimit" :min="1" :max="999" style="width: 100%" :disabled="isReadonly" />
                </div>
              </el-form-item>
              <el-form-item label="每位客户累计限购数量">
                <div class="limit-editor">
                  <el-switch
                    :model-value="form.customerTotalLimit != null"
                    active-text="限购"
                    inactive-text="不限购"
                    :disabled="isReadonly"
                    @change="toggleLimit('customerTotalLimit', $event)"
                  />
                  <el-input-number v-if="form.customerTotalLimit != null" v-model="form.customerTotalLimit" :min="1" :max="999" style="width: 100%" :disabled="isReadonly" />
                </div>
              </el-form-item>
              <el-form-item label="排序">
                <el-input-number v-model="form.sortOrder" :min="0" style="width: 100%" :disabled="isReadonly" />
              </el-form-item>
              <el-form-item label="状态">
                <el-switch v-model="form.enabled" active-text="上架" inactive-text="下架" :disabled="isReadonly" />
              </el-form-item>
            </div>
            <p class="limit-tip">累计限购只限制客户后续购买，不会取消或修改已经生成的历史订单；取消订单会释放相应累计额度。</p>
            <el-form-item label="商品描述">
              <el-input v-model="form.description" type="textarea" :rows="2" :disabled="isReadonly" />
            </el-form-item>
          </div>
          <div>
            <el-form-item label="商品图片">
              <div class="upload-area">
                <el-upload
                  v-model:file-list="imageFiles"
                  action="#"
                  accept=".jpg,.jpeg,.png"
                  list-type="picture-card"
                  multiple
                  :limit="6"
                  :disabled="isReadonly"
                  :before-upload="beforeImageUpload"
                  :http-request="uploadImage"
                  :on-remove="removeImage"
                  :on-exceed="handleImageLimit"
                >
                  <span v-if="!isReadonly" class="upload-trigger">上传</span>
                </el-upload>
                <p class="upload-tip">最多 6 张，支持 JPG/JPEG/PNG，原图单张不超过 10MB；上传前自动压缩，第一张作为封面。</p>
              </div>
            </el-form-item>
          </div>
        </div>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button v-if="!isReadonly" type="primary" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.section-head { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-bottom: 16px; }
.toolbar { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 18px; }
.filter-field { display: flex; align-items: center; gap: 8px; color: #475569; font-size: 14px; white-space: nowrap; }
.dialog-grid { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(340px, 0.85fr); gap: 18px; align-items: start; }
.form-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0 16px; }
.cover-thumb { width: 48px; height: 48px; border-radius: 10px; background: #f1f5f9; }
.image-empty { display: inline-flex; align-items: center; justify-content: center; width: 48px; height: 48px; border-radius: 10px; background: #f1f5f9; color: #94a3b8; font-size: 12px; }
.upload-area { width: 100%; }
.upload-trigger { color: #475569; font-size: 13px; }
.upload-tip { margin: 8px 0 0; font-size: 12px; color: #64748b; }
.limit-editor { display: flex; align-items: center; gap: 12px; width: 100%; }
.limit-tip { margin: -2px 0 14px; color: #64748b; font-size: 12px; }
h2 { margin: 0; }
p { margin: 8px 0 0; color: #64748b; }

@media (max-width: 980px) {
  .dialog-grid { grid-template-columns: 1fr; }
  .form-grid { grid-template-columns: repeat(2, 1fr); }
}
</style>
