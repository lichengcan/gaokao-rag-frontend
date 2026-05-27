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
      <div class="chat-toolbar">
        <div class="health-pill" :class="healthStatus.available ? 'up' : 'down'">
          <span class="dot" />
          <span>{{ healthStatus.message }}</span>
          <span v-if="healthStatus.latencyMs">({{ healthStatus.latencyMs }}ms)</span>
        </div>
        <el-button size="small" text @click="profileOpen = !profileOpen">
          {{ profileOpen ? '收起画像' : '考生画像' }}
        </el-button>
      </div>

      <div v-if="profileOpen" class="profile-panel">
        <el-input v-model="profileForm.province" placeholder="省份，如 广东" clearable />
        <el-select v-model="profileForm.subjectType" placeholder="科类" clearable>
          <el-option label="物理类" value="物理类" />
          <el-option label="历史类" value="历史类" />
          <el-option label="理科" value="理科" />
          <el-option label="文科" value="文科" />
          <el-option label="综合改革" value="综合改革" />
        </el-select>
        <el-input-number v-model="profileForm.score" :min="0" :max="750" placeholder="分数" />
        <el-input-number v-model="profileForm.rank" :min="1" :max="9999999" placeholder="位次" />
        <el-input v-model="profileForm.preferences" placeholder="城市/专业/院校偏好" clearable />
        <el-button type="primary" @click="saveProfile">保存</el-button>
      </div>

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
            <div v-if="message.answer" class="markdown-body" v-html="renderMarkdown(message.answer)" />
            <div v-else class="thinking">
              <span>{{ message.statusText || '正在检索知识库' }}</span>
              <span class="typing-dot" />
              <span class="typing-dot" />
              <span class="typing-dot" />
            </div>
            <el-collapse v-if="message.references && message.references.length" class="reference-list">
              <el-collapse-item :title="`引用来源（${message.references.length}）`" name="references">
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
              </el-collapse-item>
            </el-collapse>
            <div v-if="message.id && message.answer" class="feedback-actions">
              <el-button
                size="small"
                :type="message.feedbackStatus === 1 ? 'success' : 'default'"
                @click="sendFeedback(message, 1)"
              >
                有帮助
              </el-button>
              <el-button
                size="small"
                :type="message.feedbackStatus === -1 ? 'danger' : 'default'"
                @click="openFeedbackDialog(message)"
              >
                不准确
              </el-button>
            </div>
          </div>
        </div>
      </el-scrollbar>

      <div v-if="statusText" class="stream-status">{{ statusText }}</div>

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
          <el-button v-if="loading" @click="cancelStream">取消</el-button>
          <el-button type="primary" :loading="loading" @click="send">发送</el-button>
        </div>
      </div>
    </section>

    <el-dialog v-model="feedbackVisible" title="反馈问题" width="480px">
      <el-input
        v-model="feedbackComment"
        type="textarea"
        :rows="4"
        placeholder="可以补充说明：哪里不准确、缺少哪些依据、希望如何改进"
      />
      <template #footer>
        <el-button @click="feedbackVisible = false">取消</el-button>
        <el-button type="danger" @click="confirmNegativeFeedback">提交反馈</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getConversation, getHistory, streamChat, submitFeedback } from '../api/chat'
import { getDifyHealth } from '../api/health'
import { useChatStore } from '../store/chat'
import { renderMarkdown } from '../utils/markdown'

const store = useChatStore()
const question = ref('')
const loading = ref(false)
const statusText = ref('')
const history = ref([])
const scrollbarRef = ref()
const streamController = ref(null)
const profileOpen = ref(false)
const feedbackVisible = ref(false)
const feedbackTarget = ref(null)
const feedbackComment = ref('')
const healthStatus = reactive({
  available: false,
  message: 'Dify 状态检测中',
  latencyMs: null
})
const profileForm = reactive({
  province: store.profile.province || '',
  subjectType: store.profile.subjectType || '',
  score: store.profile.score ?? null,
  rank: store.profile.rank ?? null,
  preferences: store.profile.preferences || ''
})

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

async function checkHealth() {
  try {
    const data = await getDifyHealth()
    healthStatus.available = data.available
    healthStatus.message = data.message || (data.available ? 'Dify 正常' : 'Dify 异常')
    healthStatus.latencyMs = data.latencyMs
  } catch (error) {
    healthStatus.available = false
    healthStatus.message = 'Dify 状态检测失败'
    healthStatus.latencyMs = null
  }
}

async function send() {
  const content = question.value.trim()
  if (!content || loading.value) {
    if (!content) ElMessage.warning('请输入需要咨询的问题')
    return
  }
  loading.value = true
  statusText.value = '正在连接知识库'
  streamController.value = new AbortController()
  const messageIndex = store.messages.length
  store.messages.push({
    localId: Date.now(),
    question: content,
    answer: '',
    references: [],
    statusText: '正在连接知识库',
    conversationId: store.conversationId
  })
  question.value = ''
  await scrollToBottom()

  const updateMessage = updater => {
    const message = store.messages[messageIndex]
    if (message) updater(message)
  }

  const currentAnswer = () => store.messages[messageIndex]?.answer || ''

  try {
    let streamEnded = false
    await streamChat({
      userId: store.userId,
      question: content,
      conversationId: store.conversationId,
      ...store.profile
    }, {
      signal: streamController.value.signal,
      firstTokenTimeoutMs: 12000,
      totalTimeoutMs: 70000,
      onStatus: text => {
        statusText.value = text
        updateMessage(message => { message.statusText = text })
      },
      onTimeout: () => {
        statusText.value = '回答超时，已停止本次请求'
      },
      onMessage: chunk => {
        statusText.value = '正在生成回答'
        updateMessage(message => {
          message.answer = `${message.answer || ''}${chunk}`
          message.statusText = ''
        })
        scrollToBottom()
      },
      onEnd: data => {
        streamEnded = true
        loading.value = false
        statusText.value = ''
        store.setConversationId(data.conversationId)
        updateMessage(message => {
          message.id = data.messageId
          message.conversationId = data.conversationId
          message.references = data.references || []
          message.statusText = ''
        })
      },
      onError: data => {
        statusText.value = ''
        ElMessage.error(data.message || 'AI 服务暂时不可用，请稍后重试。')
      }
    })
    if (!streamEnded && !currentAnswer()) {
      updateMessage(message => {
        message.answer = 'AI 服务暂时不可用，请稍后重试。'
        message.statusText = ''
      })
    }
    await refreshHistory()
    await scrollToBottom()
  } catch (error) {
    if (!currentAnswer()) {
      updateMessage(message => {
        message.answer = error.message || 'AI 服务暂时不可用，请稍后重试。'
        message.statusText = ''
      })
    }
  } finally {
    loading.value = false
    statusText.value = ''
    streamController.value = null
  }
}

function cancelStream() {
  streamController.value?.abort()
}

async function loadConversation(conversationId) {
  const data = await getConversation(conversationId)
  store.setConversationId(conversationId)
  store.messages = data
  await scrollToBottom()
}

async function sendFeedback(message, status, comment = '') {
  await submitFeedback(message.id, {
    feedbackStatus: status,
    feedbackComment: comment
  })
  message.feedbackStatus = status
  message.feedbackComment = comment
  ElMessage.success(status === 1 ? '感谢反馈' : '反馈已记录')
}

function openFeedbackDialog(message) {
  feedbackTarget.value = message
  feedbackComment.value = message.feedbackComment || ''
  feedbackVisible.value = true
}

async function confirmNegativeFeedback() {
  if (!feedbackTarget.value) return
  await sendFeedback(feedbackTarget.value, -1, feedbackComment.value)
  feedbackVisible.value = false
}

function newChat() {
  store.clearConversation()
}

function saveProfile() {
  store.setProfile({
    province: profileForm.province,
    subjectType: profileForm.subjectType,
    score: profileForm.score,
    rank: profileForm.rank,
    preferences: profileForm.preferences
  })
  ElMessage.success('考生画像已保存')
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
  await Promise.all([refreshHistory(), checkHealth()])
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

.history-head,
.chat-toolbar {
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

.health-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #475569;
  font-size: 13px;
}

.health-pill .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #94a3b8;
}

.health-pill.up .dot {
  background: #16a34a;
}

.health-pill.down .dot {
  background: #dc2626;
}

.profile-panel {
  display: grid;
  grid-template-columns: 150px 150px 130px 150px minmax(180px, 1fr) auto;
  gap: 10px;
  align-items: center;
  padding: 12px 14px;
  border-bottom: 1px solid #edf0f5;
  background: #f8fafc;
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

.pre-line {
  white-space: pre-wrap;
  line-height: 1.7;
}

.markdown-body :deep(p) {
  margin: 0 0 8px;
  line-height: 1.7;
}

.markdown-body :deep(p:last-child) {
  margin-bottom: 0;
}

.markdown-body :deep(ul) {
  margin: 6px 0 8px;
  padding-left: 20px;
}

.markdown-body :deep(code) {
  padding: 2px 5px;
  border-radius: 4px;
  background: #e2e8f0;
  font-size: 12px;
}

.markdown-body :deep(.md-heading) {
  color: #111827;
  font-weight: 700;
}

.thinking {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #64748b;
}

.typing-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #94a3b8;
  animation: pulse 1.2s infinite ease-in-out;
}

.typing-dot:nth-child(3) {
  animation-delay: 0.15s;
}

.typing-dot:nth-child(4) {
  animation-delay: 0.3s;
}

@keyframes pulse {
  0%,
  80%,
  100% {
    opacity: 0.3;
    transform: translateY(0);
  }
  40% {
    opacity: 1;
    transform: translateY(-2px);
  }
}

.reference-list {
  margin-top: 12px;
  border-top: 1px solid #dbe3ef;
}

.reference-list :deep(.el-collapse-item__header) {
  background: transparent;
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

.feedback-actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid #dbe3ef;
}

.stream-status {
  padding: 8px 14px;
  color: #64748b;
  font-size: 13px;
  border-top: 1px solid #edf0f5;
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

@media (max-width: 900px) {
  .chat-layout {
    grid-template-columns: 1fr;
    height: auto;
  }

  .profile-panel {
    grid-template-columns: 1fr 1fr;
  }

  .bubble {
    max-width: 92%;
  }
}
</style>
