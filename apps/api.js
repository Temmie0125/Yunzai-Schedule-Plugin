import { SchedulePlugin } from '../components/GroupAccess.js'
import { ConfigManager } from '../components/ConfigManager.js'
import { DataManager } from '../components/DataManager.js'
import { ApiTokenManager } from '../components/ApiTokenManager.js'
import { API_PATH, resolveApiPublicBaseUrl } from '../components/ScheduleApiServer.js'
import { shortId } from '../components/common.js'

/** 把 ISO 时间格式化为本地「YYYY-MM-DD HH:mm」 */
function formatDateTime(value) {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return String(value || '未知')
    const pad = (n) => String(n).padStart(2, '0')
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/**
 * 课表 API 相关命令：
 * - #申请课表API（私聊） 生成/重置绑定本账号的令牌
 * - #课表API状态         查看令牌是否有效与过期时间（不显示令牌本身）
 * - #销毁课表API         立即销毁令牌，旧令牌失效
 */
export class ScheduleApi extends SchedulePlugin {
    constructor() {
        super({
            name: "[Schedule] 课表 API",
            dsc: "课表 API 令牌申请与销毁",
            event: "message",
            priority: 1000,
            rule: [
                {
                    reg: "^#(?:申请|生成|获取)(?:我的)?(?:课表)?(?:API|api)(?:令牌|token)?$|^#(?:课表)?(?:API|api)(?:申请|令牌|token)$",
                    fnc: "applyApiToken"
                },
                {
                    reg: "^#(?:查看|查询)?(?:我的)?(?:课表)?(?:API|api)(?:状态|信息)?$",
                    fnc: "showApiStatus"
                },
                {
                    reg: "^#(?:销毁|吊销|撤销|删除|解除)(?:我的)?(?:课表)?(?:API|api)(?:令牌|token)?$|^#(?:课表)?(?:API|api)(?:销毁|吊销|撤销|删除)$",
                    fnc: "revokeApiToken"
                }
            ]
        })
    }

    /**
     * 申请课表 API 令牌（仅在私聊中返回令牌明文，群聊只提示去私聊，避免令牌泄露）
     */
    async applyApiToken() {
        const e = this.e
        const config = ConfigManager.getConfig()
        if (config.apiEnabled !== true) {
            await this.reply('⚠️ 课表 API 服务尚未开启，请联系 Bot 主在 Guoba 的「课表 API」设置中开启后再申请哦~')
            return true
        }
        if (e.group_id) {
            await this.reply('🔑 API 令牌属于敏感信息，请私聊我发送 #申请课表API 获取，不要在本群暴露令牌哦~')
            return true
        }
        let result
        try {
            result = ApiTokenManager.issueToken(e.user_id, config.apiTokenTTL)
        } catch (err) {
            logger.error(`[课表API] 签发令牌失败: ${err}`)
            await this.reply('❌ 生成课表 API 令牌失败，请稍后重试')
            return true
        }
        const baseUrl = resolveApiPublicBaseUrl(config)
        const schedule = DataManager.loadSchedule(e.user_id)
        const hasSchedule = !!schedule && Array.isArray(schedule.courses) && schedule.courses.length > 0
        const lines = [
            '✅ 已生成你的课表 API 令牌' + (result.replaced ? '（此前的旧令牌已自动失效）' : ''),
            `🔑 令牌：${result.token}`,
            `⏰ 有效期：${result.expiresAt ? `至 ${formatDateTime(result.expiresAt)}` : '长期有效（可随时发送 #销毁课表API 销毁）'}`,
            '',
            `📡 接口地址：${baseUrl}${API_PATH}`,
            '请求头：Authorization: Bearer <令牌>',
            '💡 请求时把上次响应的 ETag 作为 If-None-Match 带上，课表没更新时会返回 304，不会重复下载',
            '🔒 令牌只在本条消息中显示一次，请妥善保管；发送 #销毁课表API 可立即销毁'
        ]
        if (!hasSchedule) {
            lines.push('⚠️ 你还没有导入课表，接口暂时会返回 404，请先发送 #导入课表 导入课表')
        }
        logger.mark(`[课表API] 用户 ${shortId(e.user_id)} 申请了课表 API 令牌`)
        await this.reply(lines.join('\n'))
        return true
    }

    /**
     * 查看课表 API 令牌状态（群聊/私聊均可，不显示令牌明文）
     */
    async showApiStatus() {
        const e = this.e
        const config = ConfigManager.getConfig()
        if (config.apiEnabled !== true) {
            await this.reply('⚠️ 课表 API 服务当前未开启（Bot 主可在 Guoba 的「课表 API」设置中开启）')
            return true
        }
        const status = ApiTokenManager.getTokenStatus(e.user_id)
        if (!status.hasToken) {
            await this.reply('你还没有申请课表 API 令牌，私聊发送 #申请课表API 即可获取~')
            return true
        }
        const baseUrl = resolveApiPublicBaseUrl(config)
        const lines = [
            '📡 课表 API 状态',
            `令牌：${status.expired ? '已过期，请重新申请' : '有效'}`,
            `创建时间：${status.createdAt ? formatDateTime(status.createdAt) : '未知'}`,
            `有效期：${status.expiresAt ? `至 ${formatDateTime(status.expiresAt)}` : '长期有效'}`,
            `接口地址：${baseUrl}${API_PATH}`,
            '如需停用请发送 #销毁课表API（令牌会立即失效）'
        ]
        await this.reply(lines.join('\n'))
        return true
    }

    /**
     * 销毁课表 API 令牌（群聊/私聊均可，立即生效）
     */
    async revokeApiToken() {
        const revoked = ApiTokenManager.revokeToken(this.e.user_id)
        if (revoked) {
            logger.mark(`[课表API] 用户 ${shortId(this.e.user_id)} 销毁了课表 API 令牌`)
            await this.reply('✅ 课表 API 令牌已销毁，旧令牌立即失效~\n如需再次使用，可重新私聊发送 #申请课表API 申请新令牌')
        } else {
            await this.reply('你当前没有课表 API 令牌，无需销毁~')
        }
        return true
    }
}

export default ScheduleApi
