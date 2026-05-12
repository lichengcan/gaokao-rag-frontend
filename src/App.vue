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
        <el-menu-item index="/knowledge">知识库资料</el-menu-item>
        <el-menu-item index="/admin">管理后台</el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="topbar">
        <div>{{ pageTitle }}</div>
        <el-tag type="success" effect="plain">userId: {{ userId }}</el-tag>
      </el-header>
      <el-main>
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const userId = 'test-user-001'
const titles = {
  '/chat': '智能问答',
  '/history': '问答历史',
  '/knowledge': '知识库资料说明',
  '/admin': '管理后台'
}
const pageTitle = computed(() => titles[route.path] || '本地高考知识库问答工具')
</script>
