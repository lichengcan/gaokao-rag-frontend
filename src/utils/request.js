import axios from 'axios'
import { ElMessage } from 'element-plus'

const request = axios.create({
  baseURL: '',
  timeout: 70000
})

request.interceptors.response.use(
  response => {
    const result = response.data
    if (result && result.code !== 200) {
      ElMessage.error(result.message || '请求失败')
      return Promise.reject(new Error(result.message || '请求失败'))
    }
    return result.data
  },
  error => {
    ElMessage.error(error.response?.data?.message || '服务暂时不可用')
    return Promise.reject(error)
  }
)

export default request
