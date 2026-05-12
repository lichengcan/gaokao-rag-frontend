<template>
  <div class="chat-layout">
    <aside class="history-list">
      <div class="history-head">
        <strong>历史会话</strong>
        <el-button size="small" @click="newChat">新对话</el-button>
      </div>
      <el-scrollbar height="calc(100vh - 185px)">
        <div
          v-for="item in conversations"
          :key="item.conversationId"
          class="conversation-item"
          :class="{ active: item.conversationId === store.conversationId }"
          @click="loadConversation(item.conversationId)"
        >
          <div class="conversation-title">{{ item.question }}</div>
          <span>{{ formatTime(item.createTime) }}</span>
        </div>
        <el-empty v-if="!conversations.length" description="暂无会话" :image-size="80" />
      </el-scrollbar>
    </aside>

    <section class="chat-main">
      <el-scrollbar ref="scrollbarRef" class="message-area">
        <div v-if="!store.messages.length" class="welcome">
          <h2>高考知识库问答助手</h2>
          <p>可以咨询高考政策、志愿填报、院校专业信息等问题。</p>
        </div>
        <div v-for="message in store.messages" :key="message.localId || message.id" class="message-pair">
          <div class="bubble user-bubble">
            <strong>我</strong>
            <div class="pre-line">{{ message.question }}</div>
          </div>
          <div class="bubble ai-bubble">
            <strong>AI 助手</strong>
            <div class="pre-line">{{ message.answer }}</div>
          </div>
        </div>
      </el-scrollbar>

      <div class="input-area">
        <el-input
          v-model="question"
          type="textarea"
          :rows="3"
          resize="none"
          placeholder="请输入你的高考相关问题，按 Enter 发送，Shift + Enter 换行"
          @keydown.enter.exact.prevent="send"
        />
        <div class="input-actions">
          <el-button @click="question = ''">清空</el-button>
          <el-button type="primary" :loading="loading" @click="send">发送</el-button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getConversation, getHistory, sendChat } from '../api/chat'
import { useChatStore } from '../store/chat'

const store = useChatStore()
const question = ref('')
const loading = ref(false)
const history = ref([])
const scrollbarRef = ref()

const conversations = computed(() => {
  const map = new Map()
  history.value.forEach(item => {
    if (item.conversationId && !map.has(item.conversationId)) {
      map.set(item.conversationId, item)
    }
  })
  return [...map.values()]
})

async function refreshHistory() {
  history.value = await getHistory({ userId: store.userId })
}

async function send() {
  const content = question.value.trim()
  if (!content || loading.value) {
    if (!content) ElMessage.warning('请输入需要咨询的问题')
    return
  }
  loading.value = true
  try {
    const data = await sendChat({
      userId: store.userId,
      question: content,
      conversationId: store.conversationId
    })
    store.setConversationId(data.conversationId)
    store.messages.push({
      localId: Date.now(),
      question: content,
      answer: data.answer,
      id: data.messageId,
      conversationId: data.conversationId
    })
    question.value = ''
    await refreshHistory()
    await scrollToBottom()
  } finally {
    loading.value = false
  }
}

async function loadConversation(conversationId) {
  const data = await getConversation(conversationId)
  store.setConversationId(conversationId)
  store.messages = data
  await scrollToBottom()
}

function newChat() {
  store.clearConversation()
}

async function scrollToBottom() {
  await nextTick()
  scrollbarRef.value?.setScrollTop(999999)
}

function formatTime(value) {
  return value ? value.replace('T', ' ').slice(0, 16) : ''
}

onMounted(async () => {
  await refreshHistory()
  if (store.conversationId) {
    await loadConversation(store.conversationId)
  }
})
</script>

<style scoped>
.chat-layout {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 16px;
  height: calc(100vh - 100px);
}

.history-list,
.chat-main {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

.history-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px;
  border-bottom: 1px solid #edf0f5;
}

.conversation-item {
  padding: 12px 14px;
  cursor: pointer;
  border-bottom: 1px solid #f1f5f9;
}

.conversation-item.active,
.conversation-item:hover {
  background: #eff6ff;
}

.conversation-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
  margin-bottom: 6px;
}

.conversation-item span {
  color: #6b7280;
  font-size: 12px;
}

.chat-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.message-area {
  flex: 1;
  padding: 22px;
}

.welcome {
  margin: 10vh auto 0;
  text-align: center;
  color: #6b7280;
}

.welcome h2 {
  color: #1f2937;
}

.message-pair {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 20px;
}

.bubble {
  max-width: 78%;
  padding: 12px 14px;
  border-radius: 8px;
}

.bubble strong {
  display: block;
  margin-bottom: 8px;
  font-size: 13px;
}

.user-bubble {
  align-self: flex-end;
  color: #fff;
  background: #2563eb;
}

.ai-bubble {
  align-self: flex-start;
  background: #f3f6fa;
  border: 1px solid #e5e7eb;
}

.input-area {
  padding: 14px;
  border-top: 1px solid #edf0f5;
}

.input-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 10px;
}
</style>
