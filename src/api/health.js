import request from '../utils/request'

export function getDifyHealth() {
  return request.get('/api/health/dify')
}
