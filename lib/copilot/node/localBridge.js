/**
 * Node 本地磁盘存储与同步桥接（供 pages/api/copilot/* 在 Next 服务或本地 E2E 下使用）
 * 绝不被 functions/api/copilot/* (Cloudflare Workers) 引用。
 */

import fs from 'node:fs'
import path from 'node:path'
import { registerNodeBridge } from '../storage.js'

const RUNTIME_KV_PATH = path.resolve(process.cwd(), 'results', 'copilot', 'runtime-kv.json')
const PUBLIC_INDEX_PATH = path.resolve(process.cwd(), 'public', 'copilot-index.json')
const PRIVATE_INDEX_PATH = path.resolve(process.cwd(), 'results', 'copilot', 'private-index.json')

let registered = false
let kvStateCache = null

function loadKvState() {
  if (kvStateCache) return kvStateCache
  if (fs.existsSync(RUNTIME_KV_PATH)) {
    try {
      kvStateCache = JSON.parse(fs.readFileSync(RUNTIME_KV_PATH, 'utf8'))
      return kvStateCache
    } catch {
      kvStateCache = {}
    }
  } else {
    kvStateCache = {}
  }
  return kvStateCache
}

function flushKvState(state) {
  try {
    fs.mkdirSync(path.dirname(RUNTIME_KV_PATH), { recursive: true })
    fs.writeFileSync(RUNTIME_KV_PATH, JSON.stringify(state, null, 2))
  } catch {
    // ignore read-only deploy filesystems like Vercel lambda
  }
}

export function ensureNodeStorageBridge(syncCallback = null) {
  if (registered && !syncCallback) return
  registered = true

  registerNodeBridge({
    kvGetJson(key) {
      const state = loadKvState()
      const entry = state[key]
      if (!entry) return null
      if (entry.expiresAt && entry.expiresAt <= Date.now()) {
        delete state[key]
        flushKvState(state)
        return null
      }
      return entry.value ?? null
    },

    kvPutJson(key, value, ttlSeconds = 0) {
      const state = loadKvState()
      state[key] = {
        value,
        expiresAt: ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : 0
      }
      flushKvState(state)
    },

    loadPublicIndex() {
      if (fs.existsSync(PUBLIC_INDEX_PATH)) {
        try {
          return JSON.parse(fs.readFileSync(PUBLIC_INDEX_PATH, 'utf8'))
        } catch {
          return null
        }
      }
      return null
    },

    loadPrivateIndex() {
      if (fs.existsSync(PRIVATE_INDEX_PATH)) {
        try {
          return JSON.parse(fs.readFileSync(PRIVATE_INDEX_PATH, 'utf8'))
        } catch {
          return null
        }
      }
      return null
    },

    runSync: syncCallback || undefined
  })
}
