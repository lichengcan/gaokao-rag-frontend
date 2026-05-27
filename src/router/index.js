import { createRouter, createWebHistory } from 'vue-router'
import ChatView from '../views/ChatView.vue'
import HistoryView from '../views/HistoryView.vue'
import KnowledgeView from '../views/KnowledgeView.vue'
import AdminView from '../views/AdminView.vue'
import { getCurrentUser } from '../api/user'

const routes = [
  { path: '/', redirect: '/chat' },
  { path: '/chat', component: ChatView },
  { path: '/history', component: HistoryView },
  { path: '/knowledge', component: KnowledgeView },
  { path: '/admin', component: AdminView }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach(to => {
  const user = getCurrentUser()
  if ((to.path === '/admin' || to.path === '/knowledge') && user.role !== 'admin') {
    return '/chat'
  }
})

export default router
