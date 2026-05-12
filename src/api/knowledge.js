import request from '../utils/request'

export function listKnowledge() {
  return request.get('/api/knowledge/list')
}

export function createKnowledge(data) {
  return request.post('/api/knowledge', data)
}

export function updateKnowledge(id, data) {
  return request.put(`/api/knowledge/${id}`, data)
}

export function deleteKnowledge(id) {
  return request.delete(`/api/knowledge/${id}`)
}
