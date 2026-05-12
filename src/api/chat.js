import request from '../utils/request'

export function sendChat(data) {
  return request.post('/api/chat/send', data)
}

export function getHistory(params) {
  return request.get('/api/chat/history', { params })
}

export function getConversation(conversationId) {
  return request.get(`/api/chat/conversation/${conversationId}`)
}

export function deleteMessage(id) {
  return request.delete(`/api/chat/message/${id}`)
}
