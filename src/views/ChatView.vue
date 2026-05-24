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
            <div v-if="message.references && message.references.length" class="reference-list">
              <div class="reference-title">引用来源</div>
              <div
                v-for="(reference, index) in message.references"
                :key="`${message.localId || message.id || 'message'}-${index}`"
                class="reference-item"
              >
                <div class="reference-head">
                  <span class="reference-index">{{ index + 1 }}</span>
                  <span class="reference-name">{{ reference.title || reference.source || '资料片段' }}</span>
                  <span v-if="reference.score !== null && reference.score !== undefined" class="reference-score">
                    {{ formatScore(reference.score) }}
                  </span>
                </div>
                <div v-if="reference.source && reference.source !== reference.title" class="reference-source">
                  {{ reference.source }}
                </div>
                <div v-if="reference.content" class="reference-content">
                  {{ reference.content }}
                </div>
              </div>
            </div>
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
import { getConversation, getHistory, streamChat } from '../api/chat'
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
  const messageIndex = store.messages.length
  store.messages.push({
    localId: Date.now(),
    question: content,
    answer: '',
    conversationId: store.conversationId
  })
  question.value = ''
  await scrollToBottom()

  const appendAnswer = chunk => {
    const message = store.messages[messageIndex]
    if (message) {
      message.answer = `${message.answer || ''}${chunk}`
    }
  }

  const updateCurrentMessage = data => {
    const message = store.messages[messageIndex]
    if (message) {
      message.id = data.messageId
      message.conversationId = data.conversationId
      message.references = data.references || []
    }
  }

  const currentAnswer = () => store.messages[messageIndex]?.answer || ''

  try {
    let streamEnded = false
    await streamChat({
      userId: store.userId,
      question: content,
      conversationId: store.conversationId
    }, {
      onMessage: chunk => {
        appendAnswer(chunk)
        scrollToBottom()
      },
      onEnd: data => {
        streamEnded = true
        loading.value = false
        store.setConversationId(data.conversationId)
        updateCurrentMessage(data)
      },
      onError: data => {
        ElMessage.error(data.message || 'AI 服务暂时不可用，请稍后重试。')
      }
    })
    if (!streamEnded && !currentAnswer()) {
      appendAnswer('AI 服务暂时不可用，请稍后重试。')
    }
    await refreshHistory()
    await scrollToBottom()
  } catch (error) {
    if (!currentAnswer()) {
      appendAnswer(error.message || 'AI 服务暂时不可用，请稍后重试。')
    }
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

function formatScore(value) {
  const score = Number(value)
  if (Number.isNaN(score)) return ''
  return score <= 1 ? `${Math.round(score * 100)}%` : score.toFixed(2)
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

.reference-list {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid #dbe3ef;
}

.reference-title {
  margin-bottom: 8px;
  color: #475569;
  font-size: 13px;
  font-weight: 700;
}

.reference-item {
  padding: 10px;
  border: 1px solid #dde6f2;
  border-radius: 8px;
  background: #fff;
}

.reference-item + .reference-item {
  margin-top: 8px;
}

.reference-head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.reference-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  color: #2563eb;
  background: #eff6ff;
  font-size: 12px;
  font-weight: 700;
  flex: 0 0 auto;
}

.reference-name {
  color: #1f2937;
  font-size: 13px;
  font-weight: 700;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.reference-score {
  margin-left: auto;
  color: #64748b;
  font-size: 12px;
}

.reference-source {
  margin-top: 6px;
  color: #64748b;
  font-size: 12px;
}

.reference-content {
  margin-top: 6px;
  color: #475569;
  font-size: 13px;
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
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
