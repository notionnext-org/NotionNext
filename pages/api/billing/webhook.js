import { handleWebhookRequest } from '@/lib/lemonsqueezy/webhook'
import { bootstrapNodeRuntime } from '@/lib/copilot/node/proxy'
import { ensureNodeStorageBridge } from '@/lib/copilot/node/localBridge'

export const config = {
  api: {
    bodyParser: false
  }
}

async function readRawBody(req) {
  if (typeof req.body === 'string') return req.body
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8')
  const chunks = []
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

export default async function webhookHandler(req, res) {
  bootstrapNodeRuntime()
  ensureNodeStorageBridge()

  const rawBody = await readRawBody(req)
  const protocol = (req.headers['x-forwarded-proto'] || 'http').toString().split(',')[0].trim()
  const host = (req.headers.host || 'localhost:3000').toString()
  const fullUrl = `${protocol}://${host}${req.url || '/'}`
  const headers = new Headers()
  for (const [k, v] of Object.entries(req.headers || {})) {
    if (v === undefined) continue
    headers.set(k, Array.isArray(v) ? v.join(', ') : String(v))
  }
  const webReq = new Request(fullUrl, {
    method: req.method || 'POST',
    headers,
    ...(req.method !== 'GET' && req.method !== 'HEAD' ? { body: rawBody } : {})
  })
  const webRes = await handleWebhookRequest(webReq, process.env, rawBody)
  res.status(webRes.status || 200)
  webRes.headers.forEach((v, k) => res.setHeader(k, v))
  const buf = Buffer.from(await webRes.arrayBuffer())
  res.send(buf)
}
