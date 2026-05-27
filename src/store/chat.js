import { defineStore } from 'pinia'
import { getCurrentUser, saveCurrentUser } from '../api/user'

const currentUser = getCurrentUser()

export const useChatStore = defineStore('chat', {
  state: () => ({
    userId: currentUser.userId,
    role: currentUser.role,
    conversationId: localStorage.getItem('conversationId') || '',
    profile: JSON.parse(localStorage.getItem('gaokaoProfile') || '{}'),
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
    },
    setProfile(profile) {
      this.profile = { ...profile }
      localStorage.setItem('gaokaoProfile', JSON.stringify(this.profile))
    },
    setUser(user) {
      this.userId = user.userId || 'test-user-001'
      this.role = user.role || 'user'
      saveCurrentUser({ userId: this.userId, role: this.role })
      this.clearConversation()
    }
  }
})
