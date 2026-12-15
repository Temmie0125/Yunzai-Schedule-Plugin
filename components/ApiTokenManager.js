// components/ApiTokenManager.js
// 课表 API 令牌管理：令牌与 Bot 用户一一绑定，用于在线获取该用户自己的课程表
//
// 安全设计：
// - 令牌明文只在申请成功的那一次回复里出现，磁盘只保存 SHA-256 哈希，泄露数据文件也无法反推出令牌；
// - 每个用户同一时间只有一个有效令牌，重新申请会覆盖旧令牌（旧令牌立即失效）；
// - 令牌带过期时间（apiTokenTTL，0 表示不过期），过期后校验自动拒绝并清理；
// - 撤销（#销毁课表API）后立即失效，无需重启 Bot。
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const TOKEN_DIR = path.join(process.cwd(), 'plugins/schedule/data')
const TOKEN_FILE = path.join(TOKEN_DIR, 'api-tokens.json')
const TOKEN_PREFIX = 'sc_'
const DEFAULT_TTL_DAYS = 30
const MAX_TTL_DAYS = 3650
const TOKEN_RE = /^sc_[A-Za-z0-9_-]{20,200}$/
const DAY_MS = 24 * 60 * 60 * 1000

/**
 * 归一化令牌有效期（天）：非数字/负数回落默认 30 天，上限 3650 天，0 表示永不过期
 * @param {*} value
 * @returns {number}
 */
export function normalizeTokenTTLDays(value) {
    const n = Number(value)
    if (!Number.isFinite(n) || n < 0) return DEFAULT_TTL_DAYS
    return Math.min(Math.floor(n), MAX_TTL_DAYS)
}

export class ApiTokenManager {
    /** 令牌数据文件路径（测试/排障用） */
    static get tokenFile() {
        return TOKEN_FILE
    }

    /**
     * 计算令牌哈希（存盘与校验都用它，令牌明文不落盘）
     * @param {string} token
     * @returns {string} sha256 hex
     */
    static hashToken(token) {
        return crypto.createHash('sha256').update(String(token)).digest('hex')
    }

    /**
     * 生成随机令牌：sc_ + 32 字节随机数的 base64url（URL/请求头安全）
     * @returns {string}
     */
    static generateToken() {
        return `${TOKEN_PREFIX}${crypto.randomBytes(32).toString('base64url')}`
    }

    /**
     * 读取令牌存储：{ version: 1, tokens: { [userId]: { hash, createdAt, expiresAt } } }
     * 读取失败/文件损坏时返回空存储，不阻塞 API 服务
     * @returns {{version:number, tokens:Object}}
     */
    static loadStore() {
        let raw = null
        try {
            if (fs.existsSync(TOKEN_FILE)) {
                raw = JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf8'))
            }
        } catch (err) {
            logger.error(`[课表API] 读取令牌数据失败: ${err}`)
        }
        const source = raw && raw.tokens && typeof raw.tokens === 'object' && !Array.isArray(raw.tokens)
            ? raw.tokens
            : {}
        const tokens = {}
        for (const [userId, entry] of Object.entries(source)) {
            if (entry && typeof entry === 'object' && typeof entry.hash === 'string') {
                tokens[String(userId)] = {
                    hash: entry.hash,
                    createdAt: typeof entry.createdAt === 'string' ? entry.createdAt : null,
                    expiresAt: typeof entry.expiresAt === 'string' ? entry.expiresAt : null
                }
            }
        }
        return { version: 1, tokens }
    }

    /**
     * 写入令牌存储（仅本人数据目录，权限与其它数据文件一致）
     * @param {{version:number, tokens:Object}} store
     */
    static saveStore(store) {
        if (!fs.existsSync(TOKEN_DIR)) fs.mkdirSync(TOKEN_DIR, { recursive: true })
        fs.writeFileSync(TOKEN_FILE, JSON.stringify(store, null, 2), 'utf8')
    }

    /**
     * 判断令牌记录是否已过期
     * @param {{expiresAt?:string|null}} entry
     * @param {number} [now]
     * @returns {boolean}
     */
    static isExpired(entry, now = Date.now()) {
        if (!entry || !entry.expiresAt) return false
        const t = Date.parse(entry.expiresAt)
        return Number.isFinite(t) && t <= now
    }

    /**
     * 清理所有过期令牌，返回清理数量
     * @param {number} [now]
     * @returns {number}
     */
    static cleanupExpiredTokens(now = Date.now()) {
        const store = this.loadStore()
        let removed = 0
        for (const [userId, entry] of Object.entries(store.tokens)) {
            if (this.isExpired(entry, now)) {
                delete store.tokens[userId]
                removed++
            }
        }
        if (removed > 0) this.saveStore(store)
        return removed
    }

    /**
     * 为用户签发令牌（同一用户旧令牌立即失效）
     * @param {string|number} userId Bot 用户 ID
     * @param {number} [ttlDays] 有效期（天），0 表示永不过期
     * @param {number} [now]
     * @returns {{token:string, userId:string, createdAt:string, expiresAt:string|null, replaced:boolean}}
     */
    static issueToken(userId, ttlDays = DEFAULT_TTL_DAYS, now = Date.now()) {
        const uid = String(userId ?? '').trim()
        if (!uid) throw new Error('userId is required')

        const store = this.loadStore()
        // 顺便清理所有过期令牌，避免数据文件越来越大
        for (const [key, entry] of Object.entries(store.tokens)) {
            if (this.isExpired(entry, now)) delete store.tokens[key]
        }
        const replaced = Object.prototype.hasOwnProperty.call(store.tokens, uid)

        const token = this.generateToken()
        const ttl = normalizeTokenTTLDays(ttlDays)
        const createdAt = new Date(now).toISOString()
        const expiresAt = ttl > 0 ? new Date(now + ttl * DAY_MS).toISOString() : null

        store.tokens[uid] = {
            hash: this.hashToken(token),
            createdAt,
            expiresAt
        }
        this.saveStore(store)
        return { token, userId: uid, createdAt, expiresAt, replaced }
    }

    /**
     * 校验令牌
     * @param {string} token
     * @param {number} [now]
     * @returns {{valid:true, userId:string, expiresAt:string|null} | {valid:false, reason:'missing'|'invalid'|'expired'}}
     */
    static verifyToken(token, now = Date.now()) {
        if (typeof token !== 'string' || !token.trim()) {
            return { valid: false, reason: 'missing' }
        }
        const raw = token.trim()
        if (!TOKEN_RE.test(raw)) {
            return { valid: false, reason: 'invalid' }
        }
        const store = this.loadStore()
        const target = Buffer.from(this.hashToken(raw), 'hex')
        let matchedUser = null
        let matchedEntry = null
        // 遍历全部令牌逐一比较（不命中即停），避免通过响应时间推测匹配位置
        for (const [userId, entry] of Object.entries(store.tokens)) {
            let entryHash = null
            try {
                entryHash = Buffer.from(entry.hash, 'hex')
            } catch {
                entryHash = null
            }
            if (!entryHash || entryHash.length !== target.length) continue
            if (crypto.timingSafeEqual(entryHash, target)) {
                matchedUser = userId
                matchedEntry = entry
            }
        }
        if (!matchedUser) return { valid: false, reason: 'invalid' }
        if (this.isExpired(matchedEntry, now)) {
            delete store.tokens[matchedUser]
            this.saveStore(store)
            return { valid: false, reason: 'expired' }
        }
        return { valid: true, userId: matchedUser, expiresAt: matchedEntry.expiresAt || null }
    }

    /**
     * 查询某用户的令牌状态（不返回令牌与哈希）
     * @param {string|number} userId
     * @param {number} [now]
     * @returns {{hasToken:boolean, expired:boolean, createdAt:string|null, expiresAt:string|null}}
     */
    static getTokenStatus(userId, now = Date.now()) {
        const store = this.loadStore()
        const entry = store.tokens[String(userId ?? '').trim()]
        if (!entry) {
            return { hasToken: false, expired: false, createdAt: null, expiresAt: null }
        }
        return {
            hasToken: true,
            expired: this.isExpired(entry, now),
            createdAt: entry.createdAt || null,
            expiresAt: entry.expiresAt || null
        }
    }

    /**
     * 撤销某用户的令牌（#销毁课表API）
     * @param {string|number} userId
     * @returns {boolean} 是否存在并成功撤销
     */
    static revokeToken(userId) {
        const uid = String(userId ?? '').trim()
        if (!uid) return false
        const store = this.loadStore()
        if (!Object.prototype.hasOwnProperty.call(store.tokens, uid)) return false
        delete store.tokens[uid]
        this.saveStore(store)
        return true
    }
}

export default ApiTokenManager
