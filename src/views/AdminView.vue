<template>
  <div>
    <el-row :gutter="16" class="stats-row">
      <el-col :span="8">
        <div class="stat-box">
          <span>总提问数</span>
          <strong>{{ stats.totalQuestions || 0 }}</strong>
        </div>
      </el-col>
      <el-col :span="8">
        <div class="stat-box">
          <span>今日提问数</span>
          <strong>{{ stats.todayQuestions || 0 }}</strong>
        </div>
      </el-col>
      <el-col :span="8">
        <div class="stat-box">
          <span>会话数量</span>
          <strong>{{ stats.conversationCount || 0 }}</strong>
        </div>
      </el-col>
    </el-row>

    <div class="page-panel">
      <div class="toolbar">
        <strong>最近 10 条问答记录</strong>
        <el-button @click="loadData">刷新</el-button>
      </div>
      <el-table :data="stats.recentMessages || []" border stripe>
        <el-table-column prop="userId" label="用户" width="140" />
        <el-table-column prop="question" label="问题" min-width="220" show-overflow-tooltip />
        <el-table-column prop="answer" label="回答" min-width="300" show-overflow-tooltip />
        <el-table-column prop="createTime" label="时间" width="170">
          <template #default="{ row }">{{ formatTime(row.createTime) }}</template>
        </el-table-column>
      </el-table>
    </div>

    <div class="page-panel hot-panel">
      <strong>高频问题</strong>
      <el-table :data="stats.hotQuestions || []" border stripe style="margin-top: 12px">
        <el-table-column prop="question" label="问题" />
        <el-table-column prop="count" label="次数" width="100" />
      </el-table>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { getStatistics } from '../api/admin'

const stats = ref({})

async function loadData() {
  stats.value = await getStatistics()
}

function formatTime(value) {
  return value ? value.replace('T', ' ').slice(0, 19) : ''
}

onMounted(loadData)
</script>

<style scoped>
.stats-row {
  margin-bottom: 16px;
}

.stat-box {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 18px;
}

.stat-box span {
  color: #6b7280;
}

.stat-box strong {
  display: block;
  margin-top: 10px;
  font-size: 30px;
  color: #2563eb;
}

.hot-panel {
  margin-top: 16px;
}
</style>
