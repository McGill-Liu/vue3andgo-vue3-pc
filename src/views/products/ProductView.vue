<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import client from '../../api/client'
import { useAuthStore } from '../../stores/auth'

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
const form = reactive({
  categoryId: null,
  name: '',
  coverImageUrl: '',
  pointsCost: 0,
  stock: 0,
  enabled: true,
  sortOrder: 0,
  description: '',
  galleryJson: '[]'
})

const canEdit = computed(() => auth.hasEditPermission('PRODUCTS'))
const isReadonly = computed(() => dialogMode.value === 'view')
const dialogTitle = computed(() => {
  if (dialogMode.value === 'view') return '查看商品'
  return editingId.value ? '修改商品' : '新增商品'
})
const pagedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return rows.value.slice(start, start + pageSize.value)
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
  try {
    await client.post('/admin/products', {
      ...(editingId.value ? { id: editingId.value } : {}),
      ...form
    })
    ElMessage.success(editingId.value ? '商品已修改' : '商品已新增')
    dialogVisible.value = false
    load()
  } catch (error) {
    ElMessage.error(error.message)
  }
}

watch([rows, pageSize], ([list]) => {
  const maxPage = Math.max(1, Math.ceil(list.length / pageSize.value))
  if (currentPage.value > maxPage) currentPage.value = maxPage
})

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
    <el-table :data="pagedRows" table-layout="fixed" style="width: 100%">
      <el-table-column label="封面" width="78">
        <template #default="{ row }">
          <el-image v-if="row.coverImageUrl" :src="row.coverImageUrl" fit="cover" class="cover-thumb" />
          <span v-else class="image-empty">无图</span>
        </template>
      </el-table-column>
      <el-table-column prop="name" label="商品名称" />
      <el-table-column label="分类">
        <template #default="{ row }">{{ categoryName(row.categoryId) }}</template>
      </el-table-column>
      <el-table-column prop="pointsCost" label="积分价" />
      <el-table-column prop="stock" label="库存" />
      <el-table-column label="状态">
        <template #default="{ row }">
          <span class="compact-tag" :class="row.enabled ? 'success' : 'info'">{{ row.enabled ? '上架中' : '已下架' }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" />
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
        :total="rows.length"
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
              <el-form-item label="排序">
                <el-input-number v-model="form.sortOrder" :min="0" style="width: 100%" :disabled="isReadonly" />
              </el-form-item>
              <el-form-item label="状态">
                <el-switch v-model="form.enabled" active-text="上架" inactive-text="下架" :disabled="isReadonly" />
              </el-form-item>
            </div>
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
.dialog-grid { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(340px, 0.85fr); gap: 18px; align-items: start; }
.form-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0 16px; }
.cover-thumb { width: 48px; height: 48px; border-radius: 10px; background: #f1f5f9; }
.image-empty { display: inline-flex; align-items: center; justify-content: center; width: 48px; height: 48px; border-radius: 10px; background: #f1f5f9; color: #94a3b8; font-size: 12px; }
.upload-area { width: 100%; }
.upload-trigger { color: #475569; font-size: 13px; }
.upload-tip { margin: 8px 0 0; font-size: 12px; color: #64748b; }
h2 { margin: 0; }
p { margin: 8px 0 0; color: #64748b; }

@media (max-width: 980px) {
  .dialog-grid { grid-template-columns: 1fr; }
  .form-grid { grid-template-columns: repeat(2, 1fr); }
}
</style>
