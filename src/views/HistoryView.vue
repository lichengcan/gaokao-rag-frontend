<template>
  <div class="page-panel">
    <div class="toolbar">
      <el-input v-model="keyword" clearable placeholder="搜索问题或回答" style="max-width: 360px" @keyup.enter="loadData" />
      <el-button type="primary" @click="loadData">查询</el-button>
    </div>
    <el-table :data="records" border stripe>
      <el-table-column prop="question" label="问题" min-width="220" show-overflow-tooltip />
      <el-table-column prop="answer" label="回答" min-width="320" show-overflow-tooltip />
      <el-table-column prop="conversationId" label="会话ID" width="210" show-overflow-tooltip />
      <el-table-column prop="createTime" label="时间" width="170">
        <template #default="{ row }">{{ formatTime(row.createTime) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="100" fixed="right">
        <template #default="{ row }">
          <el-popconfirm title="确认删除这条记录？" @confirm="remove(row.id)">
            <template #reference>
              <el-button type="danger" link>删除</el-button>
            </template>
          </el-popconfirm>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { deleteMessage, getHistory } from '../api/chat'
import { useChatStore } from '../store/chat'

const store = useChatStore()
const keyword = ref('')
const records = ref([])

async function loadData() {
  records.value = await getHistory({ userId: store.userId, keyword: keyword.value })
}

async function remove(id) {
  await deleteMessage(id)
  ElMessage.success('已删除')
  await loadData()
}

function formatTime(value) {
  return value ? value.replace('T', ' ').slice(0, 19) : ''
}

onMounted(loadData)
</script>
