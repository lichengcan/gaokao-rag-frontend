<template>
  <el-container class="app-shell">
    <el-aside width="220px" class="sidebar">
      <div class="brand">
        <div class="brand-mark">高</div>
        <div>
          <strong>高考 RAG</strong>
          <span>本地知识库问答</span>
        </div>
      </div>
      <el-menu :default-active="$route.path" router>
        <el-menu-item index="/chat">问答首页</el-menu-item>
        <el-menu-item index="/history">问答历史</el-menu-item>
        <el-menu-item index="/knowledge" v-if="isAdmin">知识库资料</el-menu-item>
        <el-menu-item index="/admin" v-if="isAdmin">管理后台</el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="topbar">
        <div>{{ pageTitle }}</div>
        <div class="user-area">
          <el-tag type="success" effect="plain">{{ store.role }}: {{ store.userId }}</el-tag>
          <el-button size="small" @click="loginVisible = true">切换用户</el-button>
        </div>
      </el-header>
      <el-main>
        <router-view />
      </el-main>
    </el-container>

    <el-dialog v-model="loginVisible" title="本地用户" width="420px">
      <el-form label-width="80px">
        <el-form-item label="用户ID">
          <el-input v-model="loginForm.userId" placeholder="例如 test-user-001" />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="loginForm.role" style="width: 100%">
            <el-option label="普通用户" value="user" />
            <el-option label="管理员" value="admin" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="loginVisible = false">取消</el-button>
        <el-button type="primary" @click="saveUser">保存</el-button>
      </template>
    </el-dialog>
  </el-container>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useChatStore } from './store/chat'

const route = useRoute()
const router = useRouter()
const store = useChatStore()
const loginVisible = ref(false)
const loginForm = reactive({
  userId: store.userId,
  role: store.role
})
const isAdmin = computed(() => store.role === 'admin')
const titles = {
  '/chat': '智能问答',
  '/history': '问答历史',
  '/knowledge': '知识库资料说明',
  '/admin': '管理后台'
}
const pageTitle = computed(() => titles[route.path] || '本地高考知识库问答工具')

function saveUser() {
  store.setUser(loginForm)
  loginVisible.value = false
  if (store.role !== 'admin' && ['/admin', '/knowledge'].includes(route.path)) {
    router.push('/chat')
  }
}
</script>

<style scoped>
.user-area {
  display: flex;
  align-items: center;
  gap: 10px;
}
</style>
