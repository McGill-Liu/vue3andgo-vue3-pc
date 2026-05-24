import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import LoginView from '../views/auth/LoginView.vue'
import MainLayout from '../layouts/MainLayout.vue'
import DashboardView from '../views/dashboard/DashboardView.vue'
import NotificationView from '../views/notifications/NotificationView.vue'
import UserView from '../views/users/UserView.vue'
import PointsView from '../views/points/PointsView.vue'
import ProductView from '../views/products/ProductView.vue'
import ProductTransactionView from '../views/products/ProductTransactionView.vue'
import OrderView from '../views/orders/OrderView.vue'
import AdminView from '../views/admins/AdminView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', component: LoginView },
    {
      path: '/',
      component: MainLayout,
      children: [
        { path: '', component: DashboardView },
        { path: 'notifications', component: NotificationView, meta: { menuKey: 'NOTIFICATIONS' } },
        { path: 'users', component: UserView, meta: { menuKey: 'USERS' } },
        { path: 'points', component: PointsView, meta: { menuKey: 'POINTS' } },
        { path: 'products', component: ProductView, meta: { menuKey: 'PRODUCTS' } },
        { path: 'product-transactions', component: ProductTransactionView, meta: { menuKey: 'PRODUCT_TRANSACTIONS' } },
        { path: 'orders', component: OrderView, meta: { menuKey: 'ORDERS' } },
        { path: 'admins', component: AdminView, meta: { menuKey: 'ADMINS' } }
      ]
    }
  ]
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (auth.profile && !auth.isLoggedIn) {
    auth.logout()
  }
  if (to.path !== '/login' && !auth.isLoggedIn) {
    return '/login'
  }
  if (to.path === '/login' && auth.isLoggedIn) {
    return '/'
  }
  const menuKey = to.meta?.menuKey
  if (menuKey && !auth.hasViewPermission(menuKey)) {
    return '/'
  }
  return true
})

export default router
