<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import client from '../../api/client'
import { useAuthStore } from '../../stores/auth'

const router = useRouter()
const auth = useAuthStore()
const loading = ref(false)
const savedPassword = localStorage.getItem('pc_saved_password') || ''
const rememberPassword = ref(Boolean(savedPassword))
const accountOptions = [
  { label: '超级管理员', phone: '13800000000' },
  { label: '业务员', phone: '13900000000' }
]
const form = reactive({
  phone: accountOptions[0].phone,
  password: savedPassword
})

async function submit() {
  loading.value = true
  try {
    const res = await client.post('/auth/admin/login', form)
    auth.setProfile(res.data)
    if (rememberPassword.value) {
      localStorage.setItem('pc_saved_password', form.password)
    } else {
      localStorage.removeItem('pc_saved_password')
    }
    ElMessage.success('登录成功')
    router.push('/')
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-shell">
    <div class="login-card page-card">
      <div class="eyebrow">Points Mall Admin</div>
      <h1>积分商城后台登录</h1>
      <p>登录后可处理通知、商品、订单和用户管理等后台业务。</p>
      <el-form label-position="top">
        <el-form-item label="账号">
          <el-select v-model="form.phone" style="width: 100%">
            <el-option
              v-for="item in accountOptions"
              :key="item.phone"
              :label="item.label"
              :value="item.phone"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="密码">
          <el-input v-model="form.password" type="password" show-password autocomplete="new-password" />
        </el-form-item>
        <el-checkbox v-model="rememberPassword">保存密码</el-checkbox>
        <el-button class="submit-btn" type="primary" :loading="loading" @click="submit">登录</el-button>
      </el-form>
    </div>
  </div>
</template>

<style scoped>
.login-shell { min-height: 100vh; display: grid; place-items: center; padding: 24px; background:
  radial-gradient(circle at top left, rgba(59,130,246,0.16), transparent 28%),
  radial-gradient(circle at bottom right, rgba(16,185,129,0.14), transparent 22%); }
.login-card { width: min(460px, 100%); padding: 32px; }
.eyebrow { text-transform: uppercase; letter-spacing: 0.2em; color: #3b82f6; font-size: 12px; font-weight: 700; }
h1 { margin: 16px 0 8px; font-size: 34px; }
p { color: #64748b; line-height: 1.7; margin-bottom: 24px; }
.submit-btn { width: 100%; margin-top: 16px; min-height: 44px; }
</style>
