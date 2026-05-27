<template>
  <div>
    <el-row :gutter="16" class="stats-row">
      <el-col :span="6">
        <div class="stat-box">
          <span>总提问数</span>
          <strong>{{ stats.totalQuestions || 0 }}</strong>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-box">
          <span>今日提问</span>
          <strong>{{ stats.todayQuestions || 0 }}</strong>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-box">
          <span>反馈率</span>
          <strong>{{ formatPercent(stats.feedbackRate) }}</strong>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-box warning">
          <span>无引用回答</span>
          <strong>{{ stats.noReferenceCount || 0 }}</strong>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="stats-row">
      <el-col :span="8">
        <div class="stat-box compact">
          <span>会话数量</span>
          <strong>{{ stats.conversationCount || 0 }}</strong>
        </div>
      </el-col>
      <el-col :span="8">
        <div class="stat-box compact success">
          <span>有帮助</span>
          <strong>{{ stats.likedCount || 0 }}</strong>
        </div>
      </el-col>
      <el-col :span="8">
        <div class="stat-box compact danger">
          <span>不准确</span>
          <strong>{{ stats.dislikedCount || 0 }}</strong>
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
        <el-table-column label="引用" width="80">
          <template #default="{ row }">{{ row.references?.length || 0 }}</template>
        </el-table-column>
        <el-table-column label="反馈" width="90">
          <template #default="{ row }">
            <el-tag v-if="row.feedbackStatus === 1" type="success">有帮助</el-tag>
            <el-tag v-else-if="row.feedbackStatus === -1" type="danger">不准确</el-tag>
            <span v-else class="muted">暂无</span>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="时间" width="170">
          <template #default="{ row }">{{ formatTime(row.createTime) }}</template>
        </el-table-column>
      </el-table>
    </div>

    <el-row :gutter="16" class="lower-row">
      <el-col :span="12">
        <div class="page-panel">
          <strong>高频问题</strong>
          <el-table :data="stats.hotQuestions || []" border stripe style="margin-top: 12px">
            <el-table-column prop="question" label="问题" show-overflow-tooltip />
            <el-table-column prop="count" label="次数" width="100" />
          </el-table>
        </div>
      </el-col>
      <el-col :span="12">
        <div class="page-panel">
          <strong>待优化反馈</strong>
          <el-table :data="stats.feedbackItems || []" border stripe style="margin-top: 12px">
            <el-table-column prop="question" label="问题" min-width="180" show-overflow-tooltip />
            <el-table-column prop="feedbackComment" label="反馈备注" min-width="180" show-overflow-tooltip />
            <el-table-column prop="createTime" label="时间" width="140" />
          </el-table>
        </div>
      </el-col>
    </el-row>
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

function formatPercent(value) {
  const number = Number(value || 0)
  return `${Math.round(number * 100)}%`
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

.stat-box.compact strong {
  font-size: 24px;
}

.stat-box.success strong {
  color: #16a34a;
}

.stat-box.danger strong,
.stat-box.warning strong {
  color: #dc2626;
}

.lower-row {
  margin-top: 16px;
}

.muted {
  color: #94a3b8;
}
</style>
