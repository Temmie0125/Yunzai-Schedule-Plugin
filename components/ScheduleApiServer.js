// components/ScheduleApiServer.js
// 课表 API 服务：对外暴露 HTTP 接口，让用户用申请到的令牌在线获取自己的课程表
//
// 端点：
//   GET/HEAD /api/schedule  需要鉴权（Authorization: Bearer <token> / X-API-Token / ?token=）
//   GET/HEAD /api/ping      健康检查（无需鉴权，可用于探活）
//
// 「仅在课表更新后触发下载以减少流量」的做法：
//   响应带 ETag（课表内容哈希，不含 updateTime）；客户端把上次的 ETag 放进 If-None-Match，
//   内容没变时直接返回 304 Not Modified 且不带响应体，只有课表真正变化时才返回 200 + 新课表。
import http from 'node:http'
import crypto from 'node:crypto'
import { ConfigManager } from './ConfigManager.js'
import { DataManager } from './DataManager.js'
import { ApiTokenManager } from './ApiTokenManager.js'

export const API_PATH = '/api/schedule'
export const API_PING_PATH = '/api/ping'
const MAX_IF_NONE_MATCH_LENGTH = 2048

/**
 * 解析对外展示的 API 基础地址（供机器人回复里展示）
 * apiPublicUrl 优先（走反向代理/HTTPS 时填它）；留空则按监听地址与端口生成，
 * 监听 0.0.0.0 这类通配地址时展示为 localhost（外部调用需替换为服务器地址）
 * @param {object} [config]
 * @returns {string} 不带末尾斜杠的基础地址
 */
export function resolveApiPublicBaseUrl(config = ConfigManager.getConfig()) {
    const raw = typeof config.apiPublicUrl === 'string' ? config.apiPublicUrl.trim() : ''
    if (raw) return ConfigManager.normalizeApiPublicUrl(raw)
    const port = ConfigManager.normalizeApiPort(config.apiPort)
    let host = ConfigManager.normalizeApiHost(config.apiHost)
    if (host === '0.0.0.0' || host === '::' || host === '*') host = 'localhost'
    if (host.includes(':') && !host.startsWith('[')) host = `[${host}]`
    return `http://${host}:${port}`
}

/**
 * 从请求中提取令牌：优先 Authorization: Bearer，其次 X-API-Token 请求头，最后 ?token= 查询参数
 * @param {import('node:http').IncomingMessage} req
 * @param {URL} url
 * @returns {string}
 */
export function extractToken(req, url) {
    const auth = req.headers?.authorization
    if (typeof auth === 'string' && /^Bearer\s+/i.test(auth)) {
        return auth.replace(/^Bearer\s+/i, '').trim()
    }
    const headerToken = req.headers?.['x-api-token']
    if (typeof headerToken === 'string' && headerToken.trim()) return headerToken.trim()
    const queryToken = url.searchParams.get('token')
    return queryToken ? queryToken.trim() : ''
}

/**
 * 计算课表内容的 ETag（内容哈希，排除 updateTime）：
 * 只有课程/昵称/签名等实际内容变化时 ETag 才会变，避免仅更新时间戳变化也触发下载
 * @param {object} payload 课表响应数据
 * @returns {string} 带引号的 ETag
 */
export function buildScheduleEtag(payload) {
    const content = payload && typeof payload === 'object' ? { ...payload } : {}
    delete content.updateTime
    const hash = crypto.createHash('sha256').update(JSON.stringify(content)).digest('hex').slice(0, 32)
    return `"${hash}"`
}

/**
 * 判断 If-None-Match 是否命中当前 ETag（支持 *、多值逗号分隔、W/ 弱校验前缀）
 * @param {string|string[]|undefined} ifNoneMatch 请求头值
 * @param {string} etag 当前 ETag
 * @returns {boolean}
 */
export function isNotModified(ifNoneMatch, etag) {
    if (typeof ifNoneMatch !== 'string' || !ifNoneMatch) return false
    if (ifNoneMatch.length > MAX_IF_NONE_MATCH_LENGTH) return false
    const strip = (value) => String(value).trim().replace(/^W\//i, '')
    if (strip(ifNoneMatch) === '*') return true
    const target = strip(etag)
    return ifNoneMatch.split(',').some(part => strip(part) === target)
}

/** 为所有响应补充通用响应头（CORS、禁止嗅探类型） */
function applyCommonHeaders(res) {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, X-API-Token, Content-Type, If-None-Match')
    res.setHeader('Access-Control-Expose-Headers', 'ETag, X-Schedule-Updated')
    res.setHeader('X-Content-Type-Options', 'nosniff')
}

/**
 * 发送 JSON 响应（HEAD 请求只发响应头）
 */
function sendJson(req, res, status, payload, extraHeaders = {}) {
    const method = String(req.method || 'GET').toUpperCase()
    const body = JSON.stringify(payload)
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    for (const [name, value] of Object.entries(extraHeaders)) res.setHeader(name, value)
    res.setHeader('Content-Length', Buffer.byteLength(body))
    res.writeHead(status)
    if (method === 'HEAD') {
        res.end()
        return
    }
    res.end(body)
}

/**
 * 处理课表 API 请求
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 */
export async function handleScheduleApiRequest(req, res) {
    applyCommonHeaders(res)
    let url
    try {
        url = new URL(req.url || '/', 'http://127.0.0.1')
    } catch {
        return sendJson(req, res, 400, { error: 'bad_request', message: '请求地址不合法' })
    }
    const method = String(req.method || 'GET').toUpperCase()
    if (method === 'OPTIONS') {
        res.writeHead(204)
        res.end()
        return
    }
    const pathname = url.pathname.replace(/\/+$/, '') || '/'

    // 健康检查：无需鉴权，方便外部探活
    if (pathname === API_PING_PATH) {
        if (method !== 'GET' && method !== 'HEAD') {
            res.setHeader('Allow', 'GET, HEAD, OPTIONS')
            return sendJson(req, res, 405, { error: 'method_not_allowed' })
        }
        return sendJson(req, res, 200, {
            ok: true,
            service: 'schedule-api',
            time: new Date().toISOString()
        })
    }

    if (pathname !== API_PATH) {
        return sendJson(req, res, 404, { error: 'not_found', message: '接口不存在' })
    }
    if (method !== 'GET' && method !== 'HEAD') {
        res.setHeader('Allow', 'GET, HEAD, OPTIONS')
        return sendJson(req, res, 405, { error: 'method_not_allowed' })
    }

    // 鉴权
    const token = extractToken(req, url)
    if (!token) {
        return sendJson(req, res, 401, {
            error: 'missing_token',
            message: '缺少令牌，请在请求头携带 Authorization: Bearer <令牌>'
        }, { 'WWW-Authenticate': 'Bearer' })
    }
    const auth = ApiTokenManager.verifyToken(token)
    if (!auth.valid) {
        const expired = auth.reason === 'expired'
        return sendJson(req, res, 401, {
            error: expired ? 'token_expired' : 'invalid_token',
            message: expired ? '令牌已过期，请重新申请' : '令牌无效或已被销毁'
        }, { 'WWW-Authenticate': 'Bearer' })
    }

    // 读取该令牌绑定用户的课表
    let schedule = null
    try {
        schedule = DataManager.loadSchedule(auth.userId)
    } catch (err) {
        logger.error(`[课表API] 读取用户课表失败: ${err}`)
    }
    if (!schedule || !Array.isArray(schedule.courses) || schedule.courses.length === 0) {
        return sendJson(req, res, 404, { error: 'no_schedule', message: '该用户尚未设置课表' })
    }

    let payload
    try {
        payload = DataManager.convertToNativeFormat(schedule)
    } catch (err) {
        logger.error(`[课表API] 生成课表数据失败: ${err}`)
        return sendJson(req, res, 500, { error: 'internal_error', message: '生成课表数据失败' })
    }

    // 条件请求：课表内容没变时返回 304，不传输响应体
    const etag = buildScheduleEtag(payload)
    res.setHeader('ETag', etag)
    res.setHeader('Cache-Control', 'no-cache')
    if (payload.updateTime) res.setHeader('X-Schedule-Updated', String(payload.updateTime))
    if (isNotModified(req.headers['if-none-match'], etag)) {
        res.writeHead(304)
        res.end()
        return
    }

    const body = JSON.stringify(payload, null, 2)
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Content-Length', Buffer.byteLength(body))
    res.writeHead(200)
    if (method === 'HEAD') {
        res.end()
        return
    }
    res.end(body)
}

/**
 * 创建课表 API HTTP 服务（尚未 listen，便于测试与生命周期管理）
 * @returns {import('node:http').Server}
 */
export function createScheduleApiServer() {
    return http.createServer((req, res) => {
        Promise.resolve()
            .then(() => handleScheduleApiRequest(req, res))
            .catch((err) => {
                logger.error(`[课表API] 请求处理异常: ${err}`)
                if (!res.headersSent) {
                    res.statusCode = 500
                    res.setHeader('Content-Type', 'application/json; charset=utf-8')
                    res.end(JSON.stringify({ error: 'internal_error', message: '服务器内部错误' }))
                } else {
                    try { res.end() } catch { /* ignore */ }
                }
            })
    })
}

/**
 * 按当前配置启动（或重启）课表 API 服务
 * - apiEnabled 不为 true 时关闭已启动的服务
 * - 地址与端口未变时复用已有服务实例；变化时关闭旧实例再在新端口启动
 * @returns {import('node:http').Server|null}
 */
export function startScheduleApiServer() {
    let config
    try {
        config = ConfigManager.getConfig()
    } catch (err) {
        logger.error(`[课表API] 读取配置失败，服务未启动: ${err}`)
        return null
    }
    if (config.apiEnabled !== true) {
        stopScheduleApiServer()
        return null
    }

    const host = ConfigManager.normalizeApiHost(config.apiHost)
    const port = ConfigManager.normalizeApiPort(config.apiPort)
    const key = `${host}:${port}`
    const existing = globalThis.__scheduleApiServer
    if (existing && globalThis.__scheduleApiServerKey === key && existing.__scheduleApiClosed !== true) {
        return existing
    }

    stopScheduleApiServer()

    const server = createScheduleApiServer()
    server.__scheduleApiClosed = false
    server.on('close', () => {
        server.__scheduleApiClosed = true
    })
    server.on('error', (err) => {
        logger.error(`[课表API] 服务异常（${host}:${port}）: ${err?.message || err}`)
        if (err?.code === 'EADDRINUSE') {
            logger.warn(`[课表API] 端口 ${port} 已被占用，请在 Guoba 中修改 apiPort 后重试`)
        }
        // 启动失败时不保留坏实例，便于下次配置变化/重试时重新创建
        if (globalThis.__scheduleApiServer === server) {
            globalThis.__scheduleApiServer = undefined
            globalThis.__scheduleApiServerKey = undefined
        }
    })
    try {
        server.listen(port, host, () => {
            const displayHost = host === '0.0.0.0' || host === '::' || host === '*' ? 'localhost' : host
            const hostPart = displayHost.includes(':') && !displayHost.startsWith('[') ? `[${displayHost}]` : displayHost
            logger.mark(`[课表API] 服务已启动：http://${hostPart}:${port}${API_PATH}`)
            try {
                const removed = ApiTokenManager.cleanupExpiredTokens()
                if (removed > 0) logger.info(`[课表API] 已清理 ${removed} 个过期令牌`)
            } catch (err) {
                logger.warn(`[课表API] 清理过期令牌失败: ${err}`)
            }
        })
    } catch (err) {
        logger.error(`[课表API] 启动失败: ${err}`)
        return null
    }

    globalThis.__scheduleApiServer = server
    globalThis.__scheduleApiServerKey = key
    return server
}

/** 关闭课表 API 服务（幂等） */
export function stopScheduleApiServer() {
    const server = globalThis.__scheduleApiServer
    if (server) {
        try {
            server.close(() => { })
            server.closeAllConnections?.()
        } catch { /* ignore */ }
    }
    globalThis.__scheduleApiServer = undefined
    globalThis.__scheduleApiServerKey = undefined
}

/** 配置变更后重新读取配置并应用（开启/关闭/换端口） */
export function reloadScheduleApiServer() {
    return startScheduleApiServer()
}

// 配置热更新时自动重启/关闭 API 服务（index.js 的配置监听会广播 config-changed）
try {
    globalThis.scheduleEvents?.on?.((event) => {
        if (!event || event.type === 'config-changed') {
            try {
                startScheduleApiServer()
            } catch (err) {
                logger.error(`[课表API] 配置变更后重启失败: ${err}`)
            }
        }
    })
} catch { /* 宿主没有事件总线时忽略 */ }

export default {
    API_PATH,
    API_PING_PATH,
    createScheduleApiServer,
    startScheduleApiServer,
    stopScheduleApiServer,
    reloadScheduleApiServer,
    resolveApiPublicBaseUrl,
    extractToken,
    buildScheduleEtag,
    isNotModified
}
