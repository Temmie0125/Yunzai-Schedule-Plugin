// guoba/schemas/index.js
export const schemas = [
    // 分组
    {
        component: 'SOFT_GROUP_BEGIN',
        label: '全局设置'
    },
    {
        field: "debugMode",
        label: "调试模式",
        component: "Switch",
        defaultValue: false,
        bottomHelpMessage: "开启后会打印高频扫描等详细日志（如上课提醒/翘课扫描的开始与结束）。关闭时仅打印关键日志（配置重载、实际发送提醒、实际处理翘课状态等），避免刷屏。"
    },
    {
        field: "botName",
        label: "Bot名称",
        component: "Input",
        helpMessage: "本插件中自定义的Bot名称",
        placeholder: "请输入自定义名称",
        bottomHelpMessage: "请输入要在本插件显示的自定义Bot名称。留空默认使用Bot昵称"
    },
    {
        component: 'Divider',
        label: '图片渲染设置'
    },
    {
        field: "renderer",
        label: "图片渲染器",
        component: "RadioGroup",
        componentProps: {
            options: [
                { label: "Puppeteer（独立实例）", value: "puppeteer" },
                { label: "Shotium（宿主共享）", value: "shotium" },
                { label: "自动选择", value: "auto" }
            ]
        },
        bottomHelpMessage: "Puppeteer：插件自建浏览器实例，下方的渲染精度/重试/重启阈值等参数全部生效。Shotium：复用 Yunzai 的共享 Shotium 引擎，插件不再维护独立浏览器，内存占用更低；渲染精度跟随宿主 renderers/shotium 的 scale 配置，仅渲染超时时间生效。自动选择：存在可用的 Shotium 渲染器时使用，不可用或渲染失败时回退 Puppeteer。"
    },
    {
        field: "renderScale",
        label: "图片渲染精度",
        component: "InputNumber",
        helpMessage: "越大的图像越清晰，但会略微影响性能。",
        required: true,
        componentProps: {
            min: 0.8,
            max: 2,
            step: 0.1,
            placeholder: '请输入渲染精度'
        },
        defaultValue: 1.0,
        bottomHelpMessage: "控制生成图片的质量。更高的精度图片更清晰，但渲染时间更长。建议1.0即可。"
    },
    {
        field: "font",
        label: "图片字体风格",
        helpMessage: "选择生成图片时使用的字体。需确保 resources/fonts/ 目录下存在对应的字体文件。",
        component: "RadioGroup",
        componentProps: {
            options: [
                { label: "像素（默认）", value: "像素" },
                { label: "圆体", value: "圆体" }
            ]
        },
        bottomHelpMessage: "选择生成图片时使用的字体。需确保 resources/fonts/ 目录下存在对应的字体文件。"
    },
    {
        field: "maxRenderRetry",
        label: "渲染重试次数",
        component: "InputNumber",
        helpMessage: "图像渲染超时或者失败时，允许的最大重试次数。",
        required: true,
        componentProps: {
            min: 0,
            max: 3,
            step: 1,
            placeholder: '请输入重试次数'
        },
        defaultValue: 1,
        bottomHelpMessage: "图像渲染超时或者失败时，允许的最大重试次数。"
    },
    {
        field: "renderRestartCount",
        label: "渲染重启阈值",
        component: "InputNumber",
        helpMessage: "累计渲染多少张图片之后自动重启Puppeteer, 避免可能出现的渲染越来越慢",
        required: true,
        componentProps: {
            min: 20,
            max: 200,
            step: 1,
            placeholder: '请输入重启阈值'
        },
        defaultValue: 100,
        bottomHelpMessage: "累计渲染多少张图片之后自动重启Puppeteer, 避免可能出现的渲染越来越慢。"
    },
    {
        field: "renderTimeOut",
        label: "渲染超时时间",
        component: "InputNumber",
        helpMessage: "对所有的图片生效，超时后重启puppeteer，单位ms",
        required: true,
        componentProps: {
            min: 5000,
            max: 30000,
            step: 100,
            placeholder: '请输入超时时间',
            addonAfter: 'ms'
        },
        defaultValue: 10000,
        bottomHelpMessage: "对所有的图片生效，超时后重启puppeteer，单位ms。"
    },
    {
        component: 'Divider',
        label: '插件更新'
    },
    {
        field: "updateBranch",
        label: "更新分支",
        component: "Input",
        componentProps: {
            placeholder: "留空 = 跟随当前分支（如 main / EchoDev / MoistDev）"
        },
        defaultValue: "",
        bottomHelpMessage: "「#课表更新」拉取的分支。留空表示沿用插件当前所在分支；填入其他分支时先签出再拉取更新（如 main/  EchoDev ）。本地有未提交改动时无法切换，可用「#课表强制更新」。"
    },
    {
        component: 'SOFT_GROUP_BEGIN',
        label: '课表模块设置'
    },
    {
        component: 'Divider',
        label: 'WakeUp服务设置'
    },
    {
        field: "wakeupServiceUrl",
        label: "WakeUp服务地址",
        component: "Input",
        placeholder: "请输入服务基础URL",
        bottomHelpMessage: "WakeUp课程表解析服务的基础URL。默认使用公共服务，也可以配置自己的服务地址。"
    },
    {
        field: "wakeupApiEndpoint",
        label: "API端点",
        component: "Input",
        placeholder: "请输入API端点路径",
        defaultValue: "/parse",
        bottomHelpMessage: "WakeUp API的端点路径，默认 /parse。可配置为自定义路径以兼容自建服务。"
    },
    {
        field: "wakeupAuthType",
        label: "鉴权方式",
        component: "RadioGroup",
        componentProps: {
            options: [
                { label: "Bearer Token", value: "Bearer" },
                { label: "X-Auth-Token", value: "X-Auth-Token" },
                { label: "无鉴权", value: "None" }
            ]
        },
        defaultValue: "Bearer",
        bottomHelpMessage: "选择WakeUp服务的鉴权方式。Bearer: Authorization请求头；X-Auth-Token: 自定义请求头。如服务无需鉴权请选「无鉴权」。"
    },
    {
        field: "wakeupAuthToken",
        label: "鉴权Token",
        component: "Input",
        componentProps: {
            type: "password",
            placeholder: "请输入Token（可选）"
        },
        bottomHelpMessage: "WakeUp服务的鉴权Token。如果使用自己的服务并配置了鉴权，请填写此项。留空则不进行鉴权。"
    },
    {
        field: "defaultSemesterStart",
        label: "默认学期开始日期",
        component: "Input",
        required: true,
        componentProps: {
            placeholder: "请输入日期，格式 YYYY-MM-DD"
        },
        defaultValue: "2026-03-02",
        rules: [
            { required: true, message: "请填写默认学期开始日期" }
        ],
        bottomHelpMessage: "当未提供学期开始日期时，将使用该日期计算当前周数。请确保日期为周一（插件会自动校正到所在周的周一）。"
    },
    {
        field: "watchFiles",
        label: "监听所有文件",
        helpMessage: "监听所有文件以尝试跳过上下文直接导入课表。只处理支持的文件",
        component: "Switch",
        defaultValue: false,
        bottomHelpMessage: "开启后将监听所有聊天文件，并自动导入支持的课表格式"
    },
    {
        field: "urlImportEnabled",
        label: "URL直链导入",
        component: "Switch",
        defaultValue: true,
        bottomHelpMessage: "允许通过 #导入课表 <直链> 或上下文发送文件直链导入课表，适用于官方Bot未开启「接收全部消息」导致文件监听失效的群。插件内置防护：仅允许公网 http/https 直链（80/443端口），拒绝内网地址与重定向降级，限制2MB、20秒超时、最多3跳重定向"
    },
    {
        component: 'Divider',
        label: '自动任务设置'
    },
    {
        field: "pushHour",
        label: "推送时间",
        helpMessage: "只需要填写一个整数就行，每天对应时间会自动推送",
        component: "InputNumber",
        required: true,
        componentProps: {
            min: 0,
            max: 23,
            step: 1,
            placeholder: '请输入0-23的小时数',
            addonAfter: '点'
        },
        defaultValue: 20,                      // 默认晚上8点
        bottomHelpMessage: "设置每天几点推送明日课表。例如：20 表示晚上8点推送。"
    },
    {
        field: "autoCancelCheckEnabled",
        label: "翘课自动检查",
        component: "Switch",
        defaultValue: false,
        bottomHelpMessage: "开启后，会按照下面的间隔定期清理过期的翘课状态"
    },
    {
        field: "autoCancelCheckInterval",
        label: "翘课检查间隔",
        component: "InputNumber",
        required: true,
        componentProps: {
            min: 5,
            max: 120,
            step: 1,
            placeholder: '请输入间隔（分钟）',
            addonAfter: '分钟'
        },
        defaultValue: 60,
        bottomHelpMessage: "自动检查翘课的时间间隔（分钟）"
    },
    {
        component: 'Divider',
        label: '上课提醒设置'
    },
    {
        field: "classReminderEnabled",
        label: "上课提醒功能",
        component: "Switch",
        defaultValue: false,
        bottomHelpMessage: "上课提醒功能总开关。开启后，用户可通过 #开启上课提醒 使用（需加Bot好友）。关闭则全局禁用该功能。"
    },
    {
        field: "classReminderScanInterval",
        label: "上课提醒扫描间隔",
        component: "InputNumber",
        required: true,
        componentProps: {
            min: 1,
            max: 30,
            step: 1,
            placeholder: '请输入间隔（分钟）',
            addonAfter: '分钟'
        },
        defaultValue: 1,
        bottomHelpMessage: "扫描课程并发送提醒的时间间隔（分钟）。默认1分钟，精度越高提醒越准时。"
    },
    // 其他配置项保持不变
    {
        component: 'Divider',
        label: '群聊相关设置'
    },
    {
        field: "sortMode",
        label: "课表排序模式",
        helpMessage: "默认按QQ号升序，可改为按上课状态或按距上/下课时间排序",
        component: "RadioGroup",
        componentProps: {
            options: [
                { label: "按QQ号(默认)", value: "userId" },
                { label: "按上课状态", value: "courseStatus" },
                { label: "按距上/下课时间", value: "timeDistance" }
            ]
        },
        bottomHelpMessage: "使用#clstb命令时对成员的排序方法。按距上/下课时间：先按状态分组（上课中/分身中/翘课中 → 未开始 → 其他），组内按距离下学期/上课的分钟数升序，越接近上下课越靠前；已结束者按刚下课的时间升序，其余按状态与QQ号。"
    },
    {
        field: "scheduleColumns",
        label: "群课表列数",
        helpMessage: "群课表/所有人课表图片中每行展示的成员数，可选「自动」或固定 2/3/4 列",
        component: "RadioGroup",
        componentProps: {
            options: [
                { label: "自动（按人数）", value: "auto" },
                { label: "固定2列", value: "2" },
                { label: "固定3列", value: "3" },
                { label: "固定4列", value: "4" }
            ]
        },
        defaultValue: "2",
        bottomHelpMessage: "自动：按整图宽高比选列数，尽量让图片接近 2:3（14 人以内 2 列、15~30 人 3 列、31 人以上 4 列）。"
    },
    {
        field: "avatarBorderMode",
        label: "头像边框展示",
        helpMessage: "群课表中头像边框的展示方式：进度环 / 实色边框 / 关闭",
        component: "RadioGroup",
        componentProps: {
            options: [
                { label: "进度环（推荐）", value: "progress" },
                { label: "实色边框", value: "solid" },
                { label: "关闭", value: "off" }
            ]
        },
        defaultValue: "progress",
        bottomHelpMessage: "进度环：上课中的成员用头像边框显示这节课的完成进度，其他状态用淡化的状态色边框。实色边框：所有状态都用淡化的状态色边框，不显示进度。关闭：白色细边框。"
    },
    {
        field: "avatarCacheMinutes",
        label: "头像缓存时长（分钟）",
        helpMessage: "群友换了QQ头像后，课表卡片多久刷新一次",
        component: "InputNumber",
        componentProps: {
            min: 0,
            max: 10080,
            step: 1,
            placeholder: '默认 60，填 0 表示每次都刷新',
            addonAfter: '分钟'
        },
        defaultValue: 60,
        bottomHelpMessage: "填 0 关闭浏览器缓存，渲染稍慢。"
    },
    {
        field: "allSchedulePermission",
        label: "所有人课表权限",
        helpMessage: "谁可以使用「所有人在上什么课」（跨群聚合课表）",
        component: "RadioGroup",
        componentProps: {
            options: [
                { label: "仅Bot主人", value: "owner" },
                { label: "Bot主人+群管理（默认）", value: "ownerAdmin" },
                { label: "所有人", value: "everyone" }
            ]
        },
        defaultValue: "ownerAdmin",
    },
    {
        field: "allSchedulePrivacy",
        label: "所有人课表隐藏策略",
        helpMessage: "对「所有人课表」中的头像、教室、非本群群友昵称做脱敏",
        component: "RadioGroup",
        componentProps: {
            options: [
                { label: "所有人看到脱敏版", value: "everyone" },
                { label: "非Bot主人脱敏（默认）", value: "nonMaster" },
                { label: "都不隐藏", value: "off" }
            ]
        },
        defaultValue: "nonMaster",
        bottomHelpMessage: "无法获取本群成员列表时（私聊触发、或官方Bot群成员缓存为空）按非本群处理。"
    },
    {
        field: "hideEndedDays",
        label: "结束成员隐藏天数",
        helpMessage: "学期已结束超过该天数的成员不再显示在群课表图片中",
        component: "InputNumber",
        required: true,
        componentProps: {
            min: 0,
            max: 365,
            step: 1,
            placeholder: '请输入天数',
            addonAfter: '天'
        },
        defaultValue: 30,
        bottomHelpMessage: "群课表/所有人课表中，学期已结束超过该天数的成员不再显示。设置为 0 表示不过滤。"
    },
    {
        field: "showTableName",
        label: "显示课表名称",
        helpMessage: "针对群内设置课表、查看个人课表等功能，可以隐藏课表名称",
        component: "Switch",
        defaultValue: true,
        bottomHelpMessage: "关闭后，在群内设置课表以及查看个人信息将不显示课表名称，保护隐私"
    },
    {
        field: "autoRecallCode",
        label: "自动撤回口令",
        helpMessage: "仅针对口令类导入生效，对文件导入无效",
        component: "Switch",
        defaultValue: false,
        bottomHelpMessage: "开启后，在群内且Bot有管理员权限时，将自动撤回用户发送的口令消息"
    },
    // ===== 以下归入「课表模块设置」分组（原先错放在生日分组下）=====
    {
        component: 'Divider',
        label: '全局群黑白名单'
    },
    {
        field: "groupWhitelist",
        label: "白名单群",
        helpMessage: "填写后仅这些群可用课表插件",
        component: "GSelectGroup",
        componentProps: {
            placeholder: "选择允许使用课表插件的群（留空则不限群）",
            mode: "multiple"
        },
        defaultValue: [],
        bottomHelpMessage: "白名单为空表示所有群都可用。白名单非空时，名单外的群将完全静默（不回复任何内容，也不影响其他插件）。"
    },
    {
        field: "groupBlacklist",
        label: "黑名单群",
        helpMessage: "这些群内课表插件完全静默",
        component: "GSelectGroup",
        componentProps: {
            placeholder: "选择禁止使用课表插件的群",
            mode: "multiple"
        },
        defaultValue: [],
        bottomHelpMessage: "名单内的群无法触发本插件所有命令（包括课表帮助及生日功能）。白名单优先。"
    },
    {
        component: 'Divider',
        label: '课表 API'
    },
    {
        field: "apiEnabled",
        label: "课表 API 服务",
        component: "Switch",
        defaultValue: false,
        bottomHelpMessage: "开启后监听下方端口，用户可在私聊发送 #申请课表API 获取绑定自己账号的令牌，外部程序用 GET /api/schedule 在线拉取课表。默认关闭；服务为明文 HTTP，对外暴露时建议配合反向代理使用 HTTPS 并设置好防火墙。"
    },
    {
        field: "apiHost",
        label: "监听地址",
        component: "Input",
        componentProps: {
            placeholder: "0.0.0.0（允许外部访问）或 127.0.0.1（仅本机）"
        },
        defaultValue: "0.0.0.0",
        bottomHelpMessage: "API 服务监听的地址。0.0.0.0 允许外部访问，127.0.0.1 仅本机可访问。"
    },
    {
        field: "apiPort",
        label: "监听端口",
        component: "InputNumber",
        componentProps: {
            min: 1,
            max: 65535,
            step: 1,
            placeholder: "默认 3010"
        },
        defaultValue: 3010,
        bottomHelpMessage: "课表 API 监听端口（1~65535）。修改后会热重载服务。"
    },
    {
        field: "apiPublicUrl",
        label: "对外访问地址",
        component: "Input",
        componentProps: {
            placeholder: "留空自动生成；如 https://example.com:3010"
        },
        defaultValue: "",
        bottomHelpMessage: "展示给用户的 API 基础地址（走反向代理/HTTPS 时填写）。留空按 http://<监听地址>:端口 自动生成。"
    },
    {
        field: "apiTokenTTL",
        label: "令牌有效期",
        component: "InputNumber",
        componentProps: {
            min: 0,
            max: 3650,
            step: 1,
            placeholder: "默认 30",
            addonAfter: "天"
        },
        defaultValue: 30,
        bottomHelpMessage: "用户申请到的 API 令牌多少天后过期；填 0 表示不过期（用户随时可用 #销毁课表API 手动销毁）。"
    },
    // 分组
    {
        component: "SOFT_GROUP_BEGIN",
        label: "生日模块设置"
    },
    {
        component: 'Divider',
        label: '基础设置'
    },
    {
        field: "birthdayPushHour",
        label: "推送时间",
        component: "InputNumber",
        helpMessage: "设置每天几点推送生日提醒",
        required: true,
        componentProps: {
            min: 0,
            max: 23,
            step: 1,
            placeholder: '请输入0-23的小时数',
            addonAfter: '点'
        },
        defaultValue: 0,                      // 默认0点
        bottomHelpMessage: "设置每天几点推送生日提醒。例如：0 表示每天0点推送。"
    },
    {
        field: "allowSelfModify",
        label: "允许修改生日",
        helpMessage: "是否允许成员重新设置生日",
        component: "Switch",
        defaultValue: true,
        bottomHelpMessage: "开启后，成员可以自行重新设置或清除生日以进行修改"
    },
    {
        field: "showQQ",
        label: "展示QQ号",
        helpMessage: "是否在生日列表卡片中展示成员QQ号。",
        component: "Switch",
        defaultValue: true,
        bottomHelpMessage: "开启后，会在生日列表卡片的头像下方显示QQ号。"
    },
    {
        field: "birthdayCustomName",
        label: "允许自定义昵称",
        helpMessage: "是否允许成员使用自定义昵称来显示生日信息。",
        component: "Switch",
        defaultValue: true,
        bottomHelpMessage: "开启后，成员可使用 #生日修改昵称 自定义生日提醒的显示名称。关闭后，生日名称将强制同步为QQ昵称，所有已存储的自定义昵称也会被QQ昵称覆盖。"
    },
    {
        component: 'Divider',
        label: '群单独设置'
    },
    {
        field: "birthdayWhitelistGroups",
        label: "白名单群",
        helpMessage: "填写时仅对这些群生效",
        component: "GSelectGroup",
        componentProps: {
            placeholder: "选择需要推送生日提醒的群（留空则推送所有群）",
            mode: "multiple"   // 多选
        },
        defaultValue: [],
        bottomHelpMessage: "仅在这些群中发送生日祝福。留空则所有群都会尝试推送（但会被黑名单排除）。"
    },
    {
        field: "birthdayBlacklistGroups",
        label: "黑名单群",
        helpMessage: "填写时跳过这些群聊。会被白名单覆盖。",
        component: "GSelectGroup",
        componentProps: {
            placeholder: "选择不推送生日提醒的群",
            mode: "multiple"
        },
        defaultValue: [],
        bottomHelpMessage: "这些群将不会收到生日祝福。白名单优先：如果白名单非空，黑名单无效。"
    }
];