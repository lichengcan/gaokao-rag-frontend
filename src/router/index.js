import { createRouter, createWebHistory } from 'vue-router'
import ChatView from '../views/ChatView.vue'
import HistoryView from '../views/HistoryView.vue'
import KnowledgeView from '../views/KnowledgeView.vue'
import AdminView from '../views/AdminView.vue'

const routes = [
  { path: '/', redirect: '/chat' },
  { path: '/chat', component: ChatView },
  { path: '/history', component: HistoryView },
  { path: '/knowledge', component: KnowledgeView },
  { path: '/admin', component: AdminView }
]

export default createRouter({
  history: createWebHistory(),
  routes
})
