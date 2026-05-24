<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import client from '../../api/client'
import { useAuthStore } from '../../stores/auth'

const TEXT = {
  superAdmin: '\u8d85\u7ea7\u7ba1\u7406\u5458',
  operator: '\u4e1a\u52a1\u5458',
  loginSuccess: '\u767b\u5f55\u6210\u529f',
  title: '\u79ef\u5206\u5546\u57ce\u540e\u53f0\u767b\u5f55',
  desc: '\u767b\u5f55\u540e\u53ef\u5904\u7406\u901a\u77e5\u3001\u5546\u54c1\u3001\u8ba2\u5355\u548c\u5ba2\u6237\u7ba1\u7406\u7b49\u540e\u53f0\u4e1a\u52a1\u3002',
  account: '\u7528\u6237\u540d',
  password: '\u5bc6\u7801',
  submit: '\u767b\u5f55'
}

const router = useRouter()
const auth = useAuthStore()
const loading = ref(false)
const savedLoginKey = 'admin_saved_login'
const savedLogin = JSON.parse(localStorage.getItem(savedLoginKey) || 'null')
const rememberPassword = ref(true)
const form = reactive({
  name: savedLogin?.name || '',
  password: savedLogin?.password || ''
})

async function submit() {
  loading.value = true
  try {
    const res = await client.post('/auth/admin/login', form)
    if (rememberPassword.value) {
      localStorage.setItem(savedLoginKey, JSON.stringify({
        name: form.name,
        password: form.password
      }))
    } else {
      localStorage.removeItem(savedLoginKey)
    }
    auth.setProfile(res.data)
    ElMessage.success(TEXT.loginSuccess)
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
      <h1>{{ TEXT.title }}</h1>
      <p>{{ TEXT.desc }}</p>
      <el-form label-position="top" autocomplete="on" @submit.prevent="submit">
        <el-form-item :label="TEXT.account">
          <el-input
            v-model="form.name"
            name="username"
            autocomplete="username"
            placeholder="请输入用户名"
          />
        </el-form-item>
        <el-form-item :label="TEXT.password">
          <el-input
            v-model="form.password"
            name="password"
            type="password"
            show-password
            autocomplete="current-password"
            placeholder="请输入密码"
          />
        </el-form-item>
        <el-checkbox v-model="rememberPassword">保存账号密码</el-checkbox>
        <el-button class="submit-btn" native-type="submit" type="primary" :loading="loading">
          {{ TEXT.submit }}
        </el-button>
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
