// 临时测试：课表 API（绑定用户令牌、在线拉取课表、ETag/304 省流量、令牌销毁与过期）
// 运行方式（从 Yunzai 根目录）：node plugins/schedule/test/test-schedule-api.js
// 隔离措施：把 process.cwd() 指向临时沙箱后再动态导入插件，绝不读写真实 data/config
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';

let fail = 0;
function check(label, cond) {
    if (!cond) fail++;
    console.log(`[${cond ? 'PASS' : 'FAIL'}] ${label}`);
}

// ---------- 宿主替身 ----------
global.logger = Object.assign(Object.create(console), {
    mark: () => { }, info: () => { }, warn: () => { }, error: (...a) => console.error(...a),
    debug: () => { }, green: (s) => s, blue: (s) => s, yellow: (s) => s, red: (s) => s
});
global.plugin = class {
    constructor(cfg = {}) {
        this.name = cfg.name;
        this.dsc = cfg.dsc;
        this.event = cfg.event;
        this.priority = cfg.priority;
        this.rule = cfg.rule || [];
    }
    setContext() { } finish() { } getContext() { return null; }
    async reply() { }
};
global.Bot = {
    uin: 10000,
    version: { toString: () => 'v3' },
    on: () => { }, off: () => { },
    em: { on: () => { }, off: () => { } }
};

// ---------- 沙箱 ----------
const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'schedule-api-'));
fs.mkdirSync(path.join(sandbox, 'plugins/schedule/data'), { recursive: true });
fs.mkdirSync(path.join(sandbox, 'plugins/schedule/config/config'), { recursive: true });
const configFile = path.join(sandbox, 'plugins/schedule/config/config/schedule.yaml');
function writeConfig(overrides = {}) {
    const data = {
        apiEnabled: true,
        apiHost: '127.0.0.1',
        apiPort: 3010,
        apiPublicUrl: '',
        apiTokenTTL: 30,
        ...overrides
    };
    const lines = Object.entries(data).map(([k, v]) => `${k}: ${typeof v === 'string' ? JSON.stringify(v) : v}`);
    fs.writeFileSync(configFile, lines.join('\n') + '\n', 'utf8');
}
writeConfig();

const originCwd = process.cwd();
process.chdir(sandbox);

let server;
try {
    const { ConfigManager } = await import('../components/ConfigManager.js');
    const { ApiTokenManager, normalizeTokenTTLDays } = await import('../components/ApiTokenManager.js');
    const { DataManager } = await import('../components/DataManager.js');
    const apiServer = await import('../components/ScheduleApiServer.js');
    const { ScheduleApi } = await import('../apps/api.js');

    // ===== 1. 配置归一化 =====
    check('非法端口回落 3010', ConfigManager.normalizeApiPort('abc') === 3010 && ConfigManager.normalizeApiPort(70000) === 3010);
    check('合法端口原样保留', ConfigManager.normalizeApiPort('8080') === 8080);
    check('空监听地址回落 0.0.0.0', ConfigManager.normalizeApiHost('') === '0.0.0.0');
    check('令牌有效期非法回落 30', ConfigManager.normalizeApiTokenTTL(-1) === 30 && ConfigManager.normalizeApiTokenTTL('x') === 30);
    check('令牌有效期 0 表示不过期', ConfigManager.normalizeApiTokenTTL(0) === 0);
    check('对外地址缺协议时补 http:// 并去掉末尾斜杠',
        ConfigManager.normalizeApiPublicUrl('example.com:3010/') === 'http://example.com:3010');
    const cfg = ConfigManager.getConfig();
    check('配置读取包含课表 API 字段', cfg.apiEnabled === true && cfg.apiPort === 3010 && cfg.apiTokenTTL === 30);

    // ===== 2. 令牌管理 =====
    const t0 = Date.parse('2026-01-01T00:00:00Z');
    const issued = ApiTokenManager.issueToken('10001', 30, t0);
    check('令牌以 sc_ 开头且长度足够', issued.token.startsWith('sc_') && issued.token.length > 30);
    const storeRaw = fs.readFileSync(ApiTokenManager.tokenFile, 'utf8');
    check('令牌文件只保存哈希不保存明文',
        !storeRaw.includes(issued.token) && storeRaw.includes(ApiTokenManager.hashToken(issued.token)));
    check('令牌在有效期内校验通过', ApiTokenManager.verifyToken(issued.token, t0 + 1000).valid === true);
    check('verifyToken 返回绑定的 userId', ApiTokenManager.verifyToken(issued.token, t0 + 1000).userId === '10001');
    check('空令牌返回 missing', ApiTokenManager.verifyToken('').reason === 'missing');
    check('乱码令牌返回 invalid', ApiTokenManager.verifyToken('not-a-token').reason === 'invalid');
    check('伪造的 sc_ 令牌返回 invalid', ApiTokenManager.verifyToken('sc_' + 'a'.repeat(43)).reason === 'invalid');

    const issued2 = ApiTokenManager.issueToken('10001', 30, t0 + 2000);
    check('重新申请会标记 replaced', issued2.replaced === true);
    check('旧令牌失效', ApiTokenManager.verifyToken(issued.token, t0 + 3000).valid === false);
    check('新令牌生效', ApiTokenManager.verifyToken(issued2.token, t0 + 3000).valid === true);

    const status = ApiTokenManager.getTokenStatus('10001', t0 + 3000);
    check('状态查询不暴露令牌', !JSON.stringify(status).includes('sc_') && status.hasToken === true && status.expired === false);

    check('过期令牌被拒绝并清理', (() => {
        const expiredCheck = ApiTokenManager.verifyToken(issued2.token, t0 + 31 * 86400000);
        const after = ApiTokenManager.getTokenStatus('10001', t0 + 31 * 86400000);
        return expiredCheck.valid === false && expiredCheck.reason === 'expired' && after.hasToken === false;
    })());
    check('ttl 为 0 时令牌永不过期', (() => {
        const forever = ApiTokenManager.issueToken('10003', 0, t0);
        return forever.expiresAt === null && ApiTokenManager.verifyToken(forever.token, t0 + 100 * 365 * 86400000).valid === true;
    })());
    check('令牌有效期归一化上限 3650 天',
        normalizeTokenTTLDays(100000) === 3650 && normalizeTokenTTLDays(0) === 0 && normalizeTokenTTLDays(-5) === 30);

    const revoked = ApiTokenManager.issueToken('10004', 30, t0);
    check('撤销存在令牌返回 true', ApiTokenManager.revokeToken('10004') === true);
    check('撤销后令牌失效', ApiTokenManager.verifyToken(revoked.token).valid === false);
    check('重复撤销返回 false', ApiTokenManager.revokeToken('10004') === false);

    // ===== 3. 对外访问地址 =====
    check('apiPublicUrl 优先并去掉末尾斜杠',
        apiServer.resolveApiPublicBaseUrl({ apiPublicUrl: 'https://example.com/schedule/', apiHost: '0.0.0.0', apiPort: 3010 }) === 'https://example.com/schedule');
    check('通配监听地址展示为 localhost',
        apiServer.resolveApiPublicBaseUrl({ apiPublicUrl: '', apiHost: '0.0.0.0', apiPort: 3010 }) === 'http://localhost:3010');
    check('具体监听地址按原样拼装',
        apiServer.resolveApiPublicBaseUrl({ apiPublicUrl: '', apiHost: '127.0.0.1', apiPort: 3011 }) === 'http://127.0.0.1:3011');
    check('IPv6 监听地址加方括号',
        apiServer.resolveApiPublicBaseUrl({ apiPublicUrl: '', apiHost: '::1', apiPort: 3011 }) === 'http://[::1]:3011');

    // ===== 4. HTTP 接口 =====
    server = apiServer.createScheduleApiServer();
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;
    const base = `http://127.0.0.1:${port}`;

    let res = await fetch(`${base}/api/ping`);
    check('健康检查返回 200', res.status === 200 && (await res.json()).ok === true);

    res = await fetch(`${base}/api/schedule`);
    check('缺少令牌返回 401', res.status === 401 && (await res.json()).error === 'missing_token');

    res = await fetch(`${base}/api/schedule`, { headers: { Authorization: 'Bearer sc_' + 'b'.repeat(43) } });
    check('无效令牌返回 401', res.status === 401 && (await res.json()).error === 'invalid_token');

    res = await fetch(`${base}/api/nope`);
    check('未知路径返回 404', res.status === 404);

    const token = ApiTokenManager.issueToken('10001', 30).token;
    res = await fetch(`${base}/api/schedule`, { headers: { Authorization: `Bearer ${token}` } });
    check('用户尚无课表返回 404', res.status === 404 && (await res.json()).error === 'no_schedule');

    const makeSchedule = (courseName) => ({
        tableName: '测试课表',
        semesterStart: '2026-03-02',
        courses: [{ name: courseName, teacher: '张教授', location: 'A101', day: 1, startTime: '08:00', endTime: '08:45', weeks: [1, 2] }]
    });
    DataManager.saveSchedule('10005', makeSchedule('别人的课程'));
    DataManager.saveSchedule('10001', makeSchedule('高等数学'));

    res = await fetch(`${base}/api/schedule`, { headers: { Authorization: `Bearer ${token}` } });
    const body = await res.json();
    const etag = res.headers.get('etag');
    check('携带有效令牌返回 200', res.status === 200);
    check('响应为原生课表 JSON 且不包含 userId',
        body.tableName === '测试课表' && body.courses?.[0]?.name === '高等数学' && !('userId' in body));
    check('令牌只能获取绑定用户自己的课表（不会拿到别人的）',
        !JSON.stringify(body).includes('别人的课程'));
    check('响应带 ETag 与 X-Schedule-Updated', !!etag && !!res.headers.get('x-schedule-updated'));

    res = await fetch(`${base}/api/schedule`, { headers: { Authorization: `Bearer ${token}`, 'If-None-Match': etag } });
    check('If-None-Match 命中返回 304 且无正文', res.status === 304 && (await res.text()) === '');
    res = await fetch(`${base}/api/schedule`, { headers: { Authorization: `Bearer ${token}`, 'If-None-Match': `W/${etag}` } });
    check('弱校验 ETag 也能命中 304', res.status === 304);
    res = await fetch(`${base}/api/schedule`, { headers: { Authorization: `Bearer ${token}`, 'If-None-Match': '*' } });
    check('If-None-Match: * 命中 304', res.status === 304);

    // 内容未变（仅 updateTime 变化）时 ETag 应保持不变
    DataManager.saveSchedule('10001', makeSchedule('高等数学'));
    res = await fetch(`${base}/api/schedule`, { headers: { Authorization: `Bearer ${token}` } });
    check('课表内容未变时 ETag 不变', res.status === 200 && res.headers.get('etag') === etag);

    DataManager.saveSchedule('10001', makeSchedule('线性代数'));
    res = await fetch(`${base}/api/schedule`, {
        headers: { Authorization: `Bearer ${token}`, 'If-None-Match': etag }
    });
    check('课表更新后旧 ETag 返回 200 与新课表',
        res.status === 200 && res.headers.get('etag') !== etag && (await res.json()).courses[0].name === '线性代数');

    res = await fetch(`${base}/api/schedule`, { headers: { 'X-API-Token': token } });
    check('X-API-Token 请求头可用', res.status === 200);
    res = await fetch(`${base}/api/schedule?token=${encodeURIComponent(token)}`);
    check('?token= 查询参数可用', res.status === 200);

    res = await fetch(`${base}/api/schedule`, { method: 'HEAD', headers: { Authorization: `Bearer ${token}` } });
    check('HEAD 返回响应头无正文', res.status === 200 && (await res.text()) === '' && !!res.headers.get('etag'));
    res = await fetch(`${base}/api/schedule`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    check('POST 返回 405', res.status === 405);
    res = await fetch(`${base}/api/schedule`, { method: 'OPTIONS' });
    check('OPTIONS 预检返回 204 与 CORS 头',
        res.status === 204 && res.headers.get('access-control-allow-origin') === '*');

    ApiTokenManager.revokeToken('10001');
    res = await fetch(`${base}/api/schedule`, { headers: { Authorization: `Bearer ${token}` } });
    check('令牌销毁后立即返回 401', res.status === 401 && (await res.json()).error === 'invalid_token');

    const expiredToken = ApiTokenManager.issueToken('10005', 30).token;
    const store = ApiTokenManager.loadStore();
    store.tokens['10005'].expiresAt = new Date(Date.now() - 1000).toISOString();
    ApiTokenManager.saveStore(store);
    res = await fetch(`${base}/api/schedule`, { headers: { Authorization: `Bearer ${expiredToken}` } });
    check('过期令牌返回 401 token_expired', res.status === 401 && (await res.json()).error === 'token_expired');

    // ===== 5. 服务生命周期（按配置启动/停止） =====
    const probe = net.createServer();
    await new Promise((resolve) => probe.listen(0, '127.0.0.1', resolve));
    const freePort = probe.address().port;
    await new Promise((resolve) => probe.close(resolve));
    writeConfig({ apiPort: freePort });
    const started = apiServer.startScheduleApiServer();
    check('startScheduleApiServer 按配置启动服务', !!started);
    await new Promise((resolve) => setTimeout(resolve, 120));
    let pingRes = await fetch(`http://127.0.0.1:${freePort}/api/ping`);
    check('启动后的服务可访问', pingRes.status === 200);
    check('地址端口未变时复用已有实例', apiServer.startScheduleApiServer() === started);
    apiServer.stopScheduleApiServer();
    check('stopScheduleApiServer 关闭并清理实例', !globalThis.__scheduleApiServer);
    writeConfig({ apiEnabled: false });
    check('关闭 apiEnabled 后不会启动服务', apiServer.startScheduleApiServer() === null);
    writeConfig();

    // ===== 6. 用户命令 =====
    const app = new ScheduleApi();
    const replies = [];
    app.reply = async (msg) => { replies.push(String(msg)); };
    const ruleHit = (text) => app.rule.some((r) => new RegExp(r.reg).test(text));
    check('命令规则匹配 #申请课表API / #课表API申请 / #生成课表API令牌',
        ruleHit('#申请课表API') && ruleHit('#课表API申请') && ruleHit('#生成课表API令牌'));
    check('命令规则匹配 #课表API / #课表API状态 / #查看课表API',
        ruleHit('#课表API') && ruleHit('#课表API状态') && ruleHit('#查看课表API'));
    check('命令规则匹配 #销毁课表API / #课表API销毁',
        ruleHit('#销毁课表API') && ruleHit('#课表API销毁'));
    check('命令规则不误伤 #课表帮助 / #课表查询',
        !ruleHit('#课表帮助') && !ruleHit('#课表查询 第1周 周一'));

    app.e = { group_id: '123456', user_id: '10010', msg: '#申请课表API' };
    await app.applyApiToken();
    check('群聊申请不泄露令牌并提示私聊', replies.at(-1).includes('私聊') && !replies.at(-1).includes('sc_'));
    check('群聊申请不会签发令牌', ApiTokenManager.getTokenStatus('10010').hasToken === false);

    app.e = { user_id: '10011', msg: '#申请课表API' };
    await app.applyApiToken();
    const applyReply = replies.at(-1);
    const matched = applyReply.match(/sc_[A-Za-z0-9_-]{20,}/);
    const cmdToken = matched ? matched[0] : '';
    check('私聊申请返回令牌与接口地址',
        !!cmdToken && applyReply.includes('/api/schedule') && applyReply.includes('Authorization: Bearer'));
    check('私聊申请的令牌可校验并绑定该用户', !!cmdToken && ApiTokenManager.verifyToken(cmdToken).userId === '10011');
    check('无课表时提示先导入', applyReply.includes('还没有导入课表'));

    app.e = { user_id: '10011', msg: '#课表API状态' };
    await app.showApiStatus();
    check('状态命令显示令牌有效且不含令牌明文',
        replies.at(-1).includes('有效') && !replies.at(-1).includes(cmdToken));

    app.e = { user_id: '10011', msg: '#销毁课表API' };
    await app.revokeApiToken();
    check('销毁命令回复成功', replies.at(-1).includes('已销毁'));
    check('销毁后令牌校验失败', ApiTokenManager.verifyToken(cmdToken).valid === false);
    await app.revokeApiToken();
    check('重复销毁提示没有令牌', replies.at(-1).includes('没有'));

    writeConfig({ apiEnabled: false });
    app.e = { user_id: '10012', msg: '#申请课表API' };
    await app.applyApiToken();
    check('服务未开启时申请给出提示', replies.at(-1).includes('尚未开启'));
    check('服务未开启时不会签发令牌', ApiTokenManager.getTokenStatus('10012').hasToken === false);
    writeConfig();
} finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    try {
        const apiServer = await import('../components/ScheduleApiServer.js');
        apiServer.stopScheduleApiServer();
    } catch { /* ignore */ }
    process.chdir(originCwd);
    try { fs.rmSync(sandbox, { recursive: true, force: true }); } catch { }
}

console.log(fail === 0 ? '\n全部用例通过 ✅' : `\n${fail} 个用例失败 ❌`);
process.exit(fail === 0 ? 0 : 1);
