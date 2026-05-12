import { defineStore } from 'pinia'

export const useChatStore = defineStore('chat', {
  state: () => ({
    userId: 'test-user-001',
    conversationId: localStorage.getItem('conversationId') || '',
    messages: []
  }),
  actions: {
    setConversationId(id) {
      this.conversationId = id || ''
      localStorage.setItem('conversationId', this.conversationId)
    },
    clearConversation() {
      this.conversationId = ''
      this.messages = []
      localStorage.removeItem('conversationId')
    }
  }
})
