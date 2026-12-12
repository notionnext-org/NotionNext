/**
 * 将 Next.js Pages API (req, res) 统一适配到 Web Standard Handler (Request => Response)
 */

import { bootstrapNodeRuntime } from './proxy.js'
import { ensureNodeStorageBridge } from './localBridge.js'

export function createNextApiAdapter(webHandler) {
  return async function nextCopilotRouteHandler(req, res) {
    bootstrapNodeRuntime()
    ensureNodeStorageBridge()

    const protocol =
      (req.headers['x-forwarded-proto'] || 'http').toString().split(',')[0].trim()
    const host = (req.headers.host || 'localhost:3000').toString()
    const fullUrl = `${protocol}://${host}${req.url || '/'}`

    const headers = new Headers()
    for (const [key, val] of Object.entries(req.headers || {})) {
      if (val === undefined) continue
      headers.set(key, Array.isArray(val) ? val.join(', ') : String(val))
    }

    let bodyInit = undefined
    if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS') {
      if (typeof req.body === 'string') {
        bodyInit = req.body
      } else if (Buffer.isBuffer(req.body)) {
        bodyInit = req.body
      } else if (req.body && typeof req.body === 'object') {
        bodyInit = JSON.stringify(req.body)
      }
    }

    const webRequest = new Request(fullUrl, {
      method: req.method || 'GET',
      headers,
      ...(bodyInit !== undefined ? { body: bodyInit } : {})
    })

    const webResponse = await webHandler(webRequest, process.env)
    res.status(webResponse.status || 200)
    webResponse.headers.forEach((value, key) => {
      res.setHeader(key, value)
    })

    if (!webResponse.body) {
      res.end()
      return
    }

    const contentType = webResponse.headers.get('content-type') || ''
    if (contentType.includes('text/event-stream')) {
      res.flushHeaders?.()
      const reader = webResponse.body.getReader()
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        res.write(Buffer.from(value))
        res.flush?.()
      }
      res.end()
      return
    }

    const buf = Buffer.from(await webResponse.arrayBuffer())
    res.send(buf)
  }
}
