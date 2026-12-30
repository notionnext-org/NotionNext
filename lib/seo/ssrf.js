/**
 * SSRF 防护与安全公网抓取器（纯 Web Standard APIs，100% 兼容 Cloudflare Pages Functions & Node 22+）
 */

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata',
  '0.0.0.0'
])

const BLOCKED_HOST_SUFFIXES = [
  '.localhost',
  '.local',
  '.internal',
  '.localdomain',
  '.home.arpa',
  '.corp',
  '.lan'
]

function parseIpv4Dotted(raw) {
  const parts = String(raw || '').split('.')
  if (parts.length !== 4) return null
  const octets = []
  for (const part of parts) {
    if (!part || !/^(0x[0-9a-f]+|0[0-7]*|[1-9][0-9]*|0)$/i.test(part)) return null
    const val = part.toLowerCase().startsWith('0x')
      ? parseInt(part, 16)
      : part.startsWith('0') && part.length > 1
        ? parseInt(part, 8)
        : parseInt(part, 10)
    if (!Number.isInteger(val) || val < 0 || val > 255) return null
    octets.push(val)
  }
  return octets
}

function parseIpv4SingleInteger(raw) {
  const s = String(raw || '').trim()
  if (!/^(0x[0-9a-f]+|0[0-7]*|\d+)$/i.test(s)) return null
  const num = s.toLowerCase().startsWith('0x')
    ? parseInt(s, 16)
    : s.startsWith('0') && s.length > 1
      ? parseInt(s, 8)
      : parseInt(s, 10)
  if (!Number.isFinite(num) || num < 0 || num > 0xffffffff) return null
  return [(num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255]
}

export function isBlockedIpv4Octets(o) {
  if (!Array.isArray(o) || o.length !== 4) return true
  const [a, b, c] = o
  if (a === 0) return true // 0.0.0.0/8
  if (a === 10) return true // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true // 100.64.0.0/10 CGNAT
  if (a === 127) return true // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true // 172.16.0.0/12
  if (a === 192 && b === 0 && c === 0) return true // 192.0.0.0/24
  if (a === 192 && b === 0 && c === 2) return true // 192.0.2.0/24 TEST-NET
  if (a === 192 && b === 168) return true // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true // 198.18.0.0/15
  if (a === 198 && b === 51 && c === 100) return true // 198.51.100.0/24
  if (a === 203 && b === 0 && c === 113) return true // 203.0.113.0/24
  if (a >= 224) return true // multicast & reserved 224.0.0.0/4+
  return false
}

function isBlockedIpv6(host) {
  let clean = String(host || '').toLowerCase()
  if (clean.startsWith('[') && clean.endsWith(']')) {
    clean = clean.slice(1, -1)
  }
  const zoneIdx = clean.indexOf('%')
  if (zoneIdx !== -1) clean = clean.slice(0, zoneIdx)
  if (!clean.includes(':')) return false

  if (clean === '::' || clean === '::1' || clean === '0:0:0:0:0:0:0:1' || clean === '0:0:0:0:0:0:0:0') {
    return true
  }
  // IPv4-mapped ::ffff:127.0.0.1 or ::ffff:7f00:1
  if (clean.startsWith('::ffff:')) {
    const rest = clean.slice(7)
    const v4 = parseIpv4Dotted(rest) || parseIpv4SingleInteger(rest)
    if (v4) return isBlockedIpv4Octets(v4)
    const hexParts = rest.split(':')
    if (hexParts.length === 2 && hexParts.every(p => /^[0-9a-f]{1,4}$/.test(p))) {
      const hi = parseInt(hexParts[0], 16)
      const lo = parseInt(hexParts[1], 16)
      return isBlockedIpv4Octets([(hi >> 8) & 255, hi & 255, (lo >> 8) & 255, lo & 255])
    }
    return true
  }
  // Unique local fc00::/7 (fc.. / fd..) or Link-local fe80::/10 (fe8.. / fe9.. / fea.. / feb..) or Multicast ff..
  const firstSeg = clean.split(':')[0] || ''
  if (/^(fc|fd|fe8|fe9|fea|feb|ff)/i.test(firstSeg)) return true
  if (clean.startsWith('2001:db8:') || clean.startsWith('100::')) return true
  return false
}

export function validatePublicAuditUrl(rawUrl) {
  let input = String(rawUrl || '').trim()
  if (!input) {
    return { ok: false, status: 400, code: 'EMPTY_URL', error: '请输入要诊断的网址（例如 https://blog.tangly1024.com）' }
  }
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(input)) {
    input = `https://${input}`
  }

  let parsed
  try {
    parsed = new URL(input)
  } catch {
    return { ok: false, status: 400, code: 'INVALID_URL', error: 'URL 格式无效，请检查域名拼写' }
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, status: 400, code: 'SSRF_BLOCKED', error: `不允许的协议 ${parsed.protocol}，仅支持 http/https` }
  }
  if (parsed.username || parsed.password) {
    return { ok: false, status: 403, code: 'SSRF_BLOCKED', error: '安全拦截：URL 中禁止内嵌认证凭据' }
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, '')
  if (!host) {
    return { ok: false, status: 400, code: 'INVALID_HOST', error: '缺少有效主机名' }
  }

  if (BLOCKED_HOSTNAMES.has(host) || BLOCKED_HOST_SUFFIXES.some(sfx => host.endsWith(sfx))) {
    return { ok: false, status: 403, code: 'SSRF_BLOCKED', error: `SSRF 安全拦截：禁止访问本地或内网保留地址 (${host})` }
  }

  if (isBlockedIpv6(host)) {
    return { ok: false, status: 403, code: 'SSRF_BLOCKED', error: `SSRF 安全拦截：禁止访问内网或本地 IPv6 地址 (${host})` }
  }

  const v4Dotted = parseIpv4Dotted(host)
  if (v4Dotted) {
    if (isBlockedIpv4Octets(v4Dotted)) {
      return { ok: false, status: 403, code: 'SSRF_BLOCKED', error: `SSRF 安全拦截：禁止探测私有/内网 IPv4 网段 (${v4Dotted.join('.')})` }
    }
  } else {
    const v4Int = parseIpv4SingleInteger(host)
    if (v4Int) {
      if (isBlockedIpv4Octets(v4Int)) {
        return { ok: false, status: 403, code: 'SSRF_BLOCKED', error: `SSRF 安全拦截：禁止探测整数编码的内网地址 (${host})` }
      }
    } else if (!host.includes('.')) {
      return { ok: false, status: 403, code: 'SSRF_BLOCKED', error: `SSRF 安全拦截：禁止无顶级域名的单段主机名 (${host})` }
    }
  }

  return { ok: true, url: parsed.toString(), parsed }
}

async function readResponseWithLimit(response, maxBytes = 2 * 1024 * 1024) {
  const lenHeader = Number(response.headers.get('content-length') || 0)
  if (Number.isFinite(lenHeader) && lenHeader > maxBytes) {
    try {
      await response.body?.cancel?.()
    } catch {}
    throw new Error(`响应体积超过 ${(maxBytes / 1024 / 1024).toFixed(1)}MB 上限`)
  }
  if (!response.body?.getReader) {
    const text = await response.text()
    if (text.length > maxBytes) {
      return { text: text.slice(0, maxBytes), truncated: true, bytes: maxBytes }
    }
    return { text, truncated: false, bytes: text.length }
  }
  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: false })
  let received = 0
  let out = ''
  let truncated = false
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (value) {
      received += value.byteLength
      if (received > maxBytes) {
        const allow = Math.max(0, value.byteLength - (received - maxBytes))
        if (allow > 0) {
          out += decoder.decode(value.subarray(0, allow), { stream: false })
        }
        truncated = true
        await reader.cancel().catch(() => {})
        break
      }
      out += decoder.decode(value, { stream: true })
    }
  }
  out += decoder.decode()
  return { text: out, truncated, bytes: Math.min(received, maxBytes) }
}

export async function safeFetchPublicUrl(
  rawUrl,
  { timeoutMs = 8000, maxBytes = 2 * 1024 * 1024, maxRedirects = 4, headers = {} } = {}
) {
  let currentUrl = rawUrl
  const chain = []

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const check = validatePublicAuditUrl(currentUrl)
    if (!check.ok) {
      return { ok: false, blocked: true, status: check.status, code: check.code, error: check.error, chain }
    }
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    let res
    try {
      res = await fetch(check.url, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'user-agent': 'TanglySEOLabBot/2026 (+https://seo.tangly1024.com)',
          accept: 'text/html,application/xhtml+xml,text/plain,application/xml;q=0.9,*/*;q=0.8',
          ...headers
        }
      })
    } catch (err) {
      clearTimeout(timer)
      const isTimeout = err?.name === 'AbortError'
      return {
        ok: false,
        status: isTimeout ? 504 : 502,
        code: isTimeout ? 'FETCH_TIMEOUT' : 'FETCH_ERROR',
        error: isTimeout ? `请求目标站点超时 (${timeoutMs}ms)` : `抓取失败：${err?.message || '网络异常'}`,
        url: check.url,
        chain
      }
    }

    if (res.status >= 300 && res.status < 400) {
      clearTimeout(timer)
      const loc = res.headers.get('location')
      if (!loc) {
        return {
          ok: false,
          status: res.status,
          code: 'REDIRECT_NO_LOCATION',
          error: `目标返回重定向 ${res.status} 但缺少 Location 头`,
          url: check.url,
          chain
        }
      }
      const nextUrl = new URL(loc, check.url).toString()
      chain.push({ from: check.url, status: res.status, to: nextUrl })
      currentUrl = nextUrl
      continue
    }

    try {
      const body = await readResponseWithLimit(res, maxBytes)
      clearTimeout(timer)
      const respHeaders = {}
      res.headers.forEach((v, k) => {
        respHeaders[k.toLowerCase()] = v
      })
      return {
        ok: true,
        status: res.status,
        url: check.url,
        headers: respHeaders,
        text: body.text,
        bytes: body.bytes,
        truncated: body.truncated,
        chain
      }
    } catch (err) {
      clearTimeout(timer)
      return {
        ok: false,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        error: err?.message || '响应体过大',
        url: check.url,
        chain
      }
    }
  }

  return {
    ok: false,
    status: 508,
    code: 'TOO_MANY_REDIRECTS',
    error: `重定向次数超过上限 (${maxRedirects} 跳)`,
    chain
  }
}
