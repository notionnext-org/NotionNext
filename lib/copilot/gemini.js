/**
 * Gemini v1beta 纯 fetch 客户端（适配 CF Workers 与 Node）
 * 严格保留 Gemini 4 多轮 functionCall 的 thoughtSignature，正确汇总 usageMetadata。
 */

import { COPILOT_MODELS, EMBEDDING_DIMS } from './constants.js'

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta'

export async function embedText({
  apiKey,
  text,
  model = COPILOT_MODELS.embedding,
  outputDimensionality = EMBEDDING_DIMS,
  taskType = 'RETRIEVAL_QUERY'
}) {
  if (!apiKey) throw new Error('Missing Gemini API key for embedding')
  const url = `${GEMINI_API_BASE}/models/${model}:embedContent?key=${encodeURIComponent(apiKey)}`
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      content: { parts: [{ text: String(text || '').slice(0, 6000) }] },
      taskType,
      outputDimensionality
    })
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !Array.isArray(data?.embedding?.values)) {
    const err = new Error(`Gemini embed failed (${res.status}): ${data?.error?.message || 'unknown'}`)
    err.status = res.status
    throw err
  }
  return normalizeFloatVector(data.embedding.values)
}

export async function batchEmbedTexts({
  apiKey,
  texts,
  model = COPILOT_MODELS.embedding,
  outputDimensionality = EMBEDDING_DIMS,
  taskType = 'RETRIEVAL_DOCUMENT'
}) {
  if (!apiKey) throw new Error('Missing Gemini API key for batch embedding')
  const out = []
  const batchSize = 40
  for (let i = 0; i < texts.length; i += batchSize) {
    const slice = texts.slice(i, i + batchSize)
    const url = `${GEMINI_API_BASE}/models/${model}:batchEmbedContents?key=${encodeURIComponent(apiKey)}`
    const requests = slice.map(text => ({
      model: `models/${model}`,
      content: { parts: [{ text: String(text || '').slice(0, 6000) }] },
      taskType,
      outputDimensionality
    }))

    let lastErr = null
    for (let attempt = 0; attempt < 3; attempt++) {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ requests })
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && Array.isArray(data?.embeddings)) {
        for (const emb of data.embeddings) {
          out.push(normalizeFloatVector(emb.values || []))
        }
        lastErr = null
        break
      }
      lastErr = new Error(`Gemini batchEmbed failed (${res.status}): ${data?.error?.message || 'unknown'}`)
      lastErr.status = res.status
      if (res.status === 429 || res.status >= 500) {
        await new Promise(r => setTimeout(r, 900 * (attempt + 1)))
        continue
      }
      break
    }
    if (lastErr) throw lastErr
  }
  return out
}

export function normalizeFloatVector(values) {
  if (!Array.isArray(values) || values.length === 0) return []
  let sumSq = 0
  for (let i = 0; i < values.length; i++) {
    sumSq += values[i] * values[i]
  }
  const norm = Math.sqrt(sumSq) || 1
  return values.map(v => v / norm)
}

export async function generateContent({
  apiKey,
  model = COPILOT_MODELS.fast,
  systemInstruction,
  contents,
  tools,
  generationConfig = {}
}) {
  if (!apiKey) throw new Error('Missing Gemini API key')
  const url = `${GEMINI_API_BASE}/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`
  const body = {
    ...(systemInstruction ? { systemInstruction: { parts: [{ text: systemInstruction }] } } : {}),
    contents,
    ...(Array.isArray(tools) && tools.length ? { tools } : {}),
    generationConfig: {
      temperature: 0.45,
      maxOutputTokens: 4096,
      ...generationConfig
    }
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(`Gemini generateContent (${res.status}): ${data?.error?.message || 'failed'}`)
    err.status = res.status
    throw err
  }
  return data
}

/**
 * 流式调用 Gemini 4 SSE，逐块回调 onTextDelta，首次进入思考阶段回调 onThinkingStart，
 * 完整收集 rawModelParts（含 thoughtSignature）与 functionCalls。
 */
export async function streamGenerateContent({
  apiKey,
  model = COPILOT_MODELS.fast,
  systemInstruction,
  contents,
  tools,
  generationConfig = {},
  onTextDelta,
  onThinkingStart
}) {
  if (!apiKey) throw new Error('Missing Gemini API key')
  const url = `${GEMINI_API_BASE}/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`
  const body = {
    ...(systemInstruction ? { systemInstruction: { parts: [{ text: systemInstruction }] } } : {}),
    contents,
    ...(Array.isArray(tools) && tools.length ? { tools } : {}),
    generationConfig: {
      temperature: 0.45,
      maxOutputTokens: 4096,
      ...generationConfig
    }
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  })

  if (!res.ok || !res.body) {
    const errBody = await res.text().catch(() => '')
    const err = new Error(`Gemini stream (${res.status}): ${errBody.slice(0, 260)}`)
    err.status = res.status
    throw err
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let fullText = ''
  let thinkingStarted = false
  const rawModelParts = []
  const functionCalls = []
  let usageMetadata = {
    promptTokenCount: 0,
    candidatesTokenCount: 0,
    thoughtsTokenCount: 0,
    cachedContentTokenCount: 0
  }

  const processEventLines = lines => {
    for (const rawLine of lines) {
      const line = rawLine.trim()
      if (!line.startsWith('data:')) continue
      const payloadStr = line.slice(5).trim()
      if (!payloadStr || payloadStr === '[DONE]') continue
      let chunk
      try {
        chunk = JSON.parse(payloadStr)
      } catch {
        continue
      }

      if (chunk.usageMetadata) {
        usageMetadata = {
          promptTokenCount: Number(chunk.usageMetadata.promptTokenCount || usageMetadata.promptTokenCount || 0),
          candidatesTokenCount: Number(chunk.usageMetadata.candidatesTokenCount || usageMetadata.candidatesTokenCount || 0),
          thoughtsTokenCount: Number(chunk.usageMetadata.thoughtsTokenCount || usageMetadata.thoughtsTokenCount || 0),
          cachedContentTokenCount: Number(
            chunk.usageMetadata.cachedContentTokenCount || usageMetadata.cachedContentTokenCount || 0
          )
        }
      }

      const parts = chunk?.candidates?.[0]?.content?.parts || []
      for (const part of parts) {
        // Keep exact parts including thoughtSignature for Gemini 4 tool call turn continuation
        if (part.thought) {
          if (!thinkingStarted) {
            thinkingStarted = true
            if (onThinkingStart) onThinkingStart()
          }
          if (part.thoughtSignature) {
            rawModelParts.push(part)
          }
        } else if (part.functionCall) {
          rawModelParts.push(part)
          functionCalls.push(part.functionCall)
        } else if (typeof part.text === 'string' && part.text.length > 0) {
          fullText += part.text
          if (rawModelParts.length > 0 && typeof rawModelParts[rawModelParts.length - 1]?.text === 'string' && !part.thoughtSignature) {
            rawModelParts[rawModelParts.length - 1].text += part.text
          } else {
            rawModelParts.push({ ...part })
          }
          if (onTextDelta) onTextDelta(part.text)
        } else if (part.thoughtSignature) {
          rawModelParts.push(part)
        }
      }
    }
  }

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const events = buffer.split(/\r?\n\r?\n/)
    buffer = events.pop() || ''
    for (const evt of events) {
      processEventLines(evt.split(/\r?\n/))
    }
  }
  if (buffer.trim()) {
    processEventLines(buffer.split(/\r?\n/))
  }

  return {
    text: fullText,
    rawModelParts,
    functionCalls,
    usageMetadata
  }
}
