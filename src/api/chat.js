import request from '../utils/request'

export function sendChat(data) {
  return request.post('/api/chat/send', data)
}

export async function streamChat(data, handlers = {}) {
  const controller = new AbortController()
  const signal = handlers.signal || controller.signal
  const response = await fetch('/api/chat/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream'
    },
    body: JSON.stringify(data),
    signal
  })

  if (!response.ok || !response.body) {
    throw new Error('服务暂时不可用')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''
  let endPayload = null
  let finished = false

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
      throw new Error(payload.message || 'AI 服务暂时不可用，请稍后重试。')
    }
  }

  try {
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
    if (!finished || error.name !== 'AbortError') {
      throw error
    }
  } finally {
    reader.releaseLock()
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
