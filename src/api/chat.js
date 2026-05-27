import request from '../utils/request'

export function sendChat(data) {
  return request.post('/api/chat/send', data)
}

export async function streamChat(data, handlers = {}) {
  const controller = new AbortController()
  if (handlers.signal) {
    handlers.signal.addEventListener('abort', () => controller.abort(), { once: true })
  }

  let reader = null
  let hasFirstMessage = false
  let finished = false
  let endPayload = null
  let buffer = ''

  const firstTokenTimer = setTimeout(() => {
    if (!hasFirstMessage) {
      handlers.onStatus?.('检索和生成耗时较长，仍在等待首段回答...')
    }
  }, handlers.firstTokenTimeoutMs || 12000)

  const totalTimer = setTimeout(() => {
    handlers.onTimeout?.()
    controller.abort()
  }, handlers.totalTimeoutMs || 70000)

  const parsePayload = text => {
    try {
      return JSON.parse(text)
    } catch (error) {
      return { content: text, message: text }
    }
  }

  const dispatchEvent = block => {
    const lines = block.split(/\r?\n/)
    let eventName = 'message'
    const dataLines = []

    lines.forEach(line => {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim()
      }
      if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim())
      }
    })

    if (!dataLines.length) return

    const payload = parsePayload(dataLines.join('\n'))
    if (eventName === 'message') {
      hasFirstMessage = true
      handlers.onMessage?.(payload.content || '')
      return
    }
    if (eventName === 'end') {
      endPayload = payload
      finished = true
      handlers.onEnd?.(payload)
      controller.abort()
      return
    }
    if (eventName === 'error') {
      finished = true
      handlers.onError?.(payload)
      const error = new Error(payload.message || 'AI 服务暂时不可用，请稍后重试。')
      error.code = payload.code || 'STREAM_ERROR'
      throw error
    }
  }

  try {
    const response = await fetch('/api/chat/stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream'
      },
      body: JSON.stringify(data),
      signal: controller.signal
    })

    if (!response.ok || !response.body) {
      throw new Error('服务暂时不可用')
    }

    reader = response.body.getReader()
    const decoder = new TextDecoder('utf-8')

    while (!finished) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const blocks = buffer.split(/\r?\n\r?\n/)
      buffer = blocks.pop() || ''
      blocks.forEach(dispatchEvent)
    }

    buffer += decoder.decode()
    if (buffer.trim() && !finished) {
      dispatchEvent(buffer)
    }
  } catch (error) {
    if (error.name === 'AbortError' && !finished) {
      throw new Error('回答超时或已取消，请稍后重试。')
    }
    if (!finished || error.name !== 'AbortError') {
      throw error
    }
  } finally {
    clearTimeout(firstTokenTimer)
    clearTimeout(totalTimer)
    reader?.releaseLock()
  }

  return endPayload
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

export function submitFeedback(id, data) {
  return request.put(`/api/chat/message/${id}/feedback`, data)
}
