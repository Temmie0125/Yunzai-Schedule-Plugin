// 测试：ICS 教师名适配（「教师: 姓名」字段）与统一课程名前缀（[上课]）询问/去除
// 运行方式（从 Yunzai 根目录）：node plugins/schedule/test/test-ics-teacher-prefix.js
// 使用 data/timetable_ics.ics 作为样例，所有读写均在临时沙箱中进行，不触碰真实数据
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

let fail = 0;
function check(label, cond, extra = '') {
    if (!cond) fail++;
    console.log(`[${cond ? 'PASS' : 'FAIL'}] ${label}${!cond && extra ? `  ${extra}` : ''}`);
}

global.logger = Object.assign(Object.create(console), {
    mark: () => { }, info: () => { }, warn: () => { }, error: () => { },
    debug: () => { }, green: (s) => s, blue: (s) => s, yellow: (s) => s, red: (s) => s
});
global.plugin = class {
    constructor(cfg = {}) { this.name = cfg.name; this.rule = cfg.rule || []; }
    setContext() { } finish() { } getContext() { return null; }
    async reply() { }
};
global.Bot = { uin: 10000, version: { toString: () => 'v3' }, on() { }, off() { }, em: { on() { }, off() { } } };

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const icsText = fs.readFileSync(path.join(__dirname, '../data/timetable_ics.ics'), 'utf8');

// ========== 1. 纯函数：教师字段提取 ==========
const {
    extractTeacherFromIcsDescription,
    detectUniformCourseNamePrefix,
    stripCourseNamePrefix,
    stripCourseNamePrefixes
} = await import('../utils/icsContent.js');

check('提取「教师: 佘欢」', extractTeacherFromIcsDescription('教师: 佘欢\n教学班级: 2650499\n课程号: B2024126\n课程学分: 2.0') === '佘欢');
check('提取全角冒号「老师：张三」', extractTeacherFromIcsDescription('老师：张三') === '张三');
check('提取同行多字段「教师: 李四 教学班级: 26501」', extractTeacherFromIcsDescription('教师: 李四 教学班级: 26501') === '李四');
check('提取多行中的教师字段（非首行）', extractTeacherFromIcsDescription('教学班级: 26501\n授课教师：王五\n课程学分: 2.0') === '王五');
check('无教师字段时返回空串（保留旧兜底）', extractTeacherFromIcsDescription('教室：一教101\n王老师。') === '');

// ========== 2. 纯函数：统一前缀检测与去除 ==========
const sampleNames = [
    '[上课] 机械制造基础',
    '[上课] 液压与气压传动',
    '[(调休)上课] 形势与政策（4）',
    '[上课] 形势与政策（4）'
];
const detected = detectUniformCourseNamePrefix(sampleNames);
check('识别统一前缀 [上课]', detected && detected.prefix === '[上课]');
check('统计变体数量', detected && detected.matched === 4 && detected.variantCount === 1, JSON.stringify(detected));
check('普通课程名不误判', detectUniformCourseNamePrefix(['高等数学', '[选修] 数学实验']) === null);
check('去除「[上课] 」前缀', stripCourseNamePrefix('[上课] 机械制造基础') === '机械制造基础');
check('去除无空格调休变体前缀', stripCourseNamePrefix('[(调休)上课]习近平新时代中国特色社会主义思想概论') === '习近平新时代中国特色社会主义思想概论');
check('只有前缀无课程名时不去除', stripCourseNamePrefix('[上课]') === '[上课]');
check('非上课标签不动', stripCourseNamePrefix('[选修] 数学实验') === '[选修] 数学实验');
const stripped = stripCourseNamePrefixes(sampleNames.map(name => ({ name, teacher: 'T' })));
check('批量去除并保留其他字段', stripped.changed === 4 && stripped.courses.every(c => c.teacher === 'T' && !/上课\]/.test(c.name)));

// ========== 3. 端到端：沙箱导入 data/timetable_ics.ics ==========
const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'schedule-ics-'));
fs.mkdirSync(path.join(sandbox, 'plugins/schedule/data'), { recursive: true });
fs.mkdirSync(path.join(sandbox, 'plugins/schedule/config/config'), { recursive: true });
fs.writeFileSync(path.join(sandbox, 'plugins/schedule/config/config/schedule.yaml'),
    'defaultSemesterStart: "2026-09-07"\nwatchFiles: false\n', 'utf8');

const originCwd = process.cwd();
process.chdir(sandbox);

try {
    const { importScheduleFromIcsData } = await import('../services/scheduleImporter.js');
    const { DataManager } = await import('../components/DataManager.js');

    const UID = '900001';
    const result = await importScheduleFromIcsData(UID, icsText, { user_id: UID, sender: { nickname: '测试用户' } });
    check('ICS 导入成功', result.success === true, result.message);
    check('识别到统一前缀建议', result.prefixSuggestion && result.prefixSuggestion.prefix === '[上课]', JSON.stringify(result.prefixSuggestion));
    check('导入回复包含去除前缀询问', /是否为你删去/.test(result.message) && /回复「删除」/.test(result.message));

    const schedule = DataManager.loadSchedule(UID);
    check('课表已保存且学期开始正确', schedule && schedule.semesterStart === '2027-02-22', schedule?.semesterStart);
    check('课程条数大于 0', schedule.courses.length > 0, String(schedule?.courses?.length));

    const teachers = new Set(schedule.courses.map(c => c.teacher));
    const expectedTeachers = new Set(['佘欢', '焦豪杰', '张世玮', '倪修华', '王兴华', '鲍其雯', '葛晓燕', '贾慧']);
    check('所有课程教师均成功读取且属于样例教师集合',
        [...teachers].every(t => expectedTeachers.has(t)),
        `teachers=${[...teachers].join(',')}`);
    check('教师名未误取到「课程学分/教学班级」等字段',
        schedule.courses.every(c => !/课程学分|教学班级|课程号|^\s*$/.test(c.teacher)));
    check('地点读取正确', schedule.courses.some(c => c.location === '二教H209'));
    check('导入阶段不改动课程原名（保留前缀）',
        schedule.courses.every(c => /^\[[^\]]*上课[^\]]*\]\s*\S/.test(c.name)));

    // 模拟用户回复「保留」/「删除」时走 manage.js 的上下文回调
    const { ScheduleManage } = await import('../apps/manage.js');
    const makeInstance = (msg) => {
        const inst = new ScheduleManage();
        inst.e = { user_id: UID, msg, sender: { nickname: '测试用户' } };
        inst.reply = async () => true;
        inst.finish = () => { };
        return inst;
    };
    const continueRet = await makeInstance('#今日课表').confirmStripIcsPrefix();
    check('非确认回复返回 continue（不吞后续命令）', continueRet === 'continue');
    check('非确认回复不改动课表前缀', DataManager.loadSchedule(UID).courses.every(c => /上课\]/.test(c.name)));

    await makeInstance('保留').confirmStripIcsPrefix();
    check('回复「保留」保持前缀不变', DataManager.loadSchedule(UID).courses.every(c => /上课\]/.test(c.name)));

    await makeInstance('删除').confirmStripIcsPrefix();
    const after = DataManager.loadSchedule(UID);
    const strippedAfter = after.courses.filter(c => !/上课\]/.test(c.name)).length;
    check('回复「删除」后课程名干净', strippedAfter > 0 && after.courses.every(c => !/上课\]/.test(c.name) && c.name.length > 0));
    check('去除前缀后课程名示例正确', after.courses.some(c => c.name === '机械制造基础'));
    check('去除前缀后调休变体课程名正确', after.courses.some(c => c.name === '习近平新时代中国特色社会主义思想概论'));
    check('去除前缀后教师与时间信息保留',
        after.courses.every(c => c.teacher && c.startTime && c.endTime && Array.isArray(c.weeks) && c.weeks.length > 0));
    check('去除前缀后时间表配置未被清空', Array.isArray(after.timeSlots) === Array.isArray(schedule.timeSlots));

    // ========== 4. 回归：原有 ICS 匹配逻辑不变 ==========
    const legacyIcs = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Test//CN',
        'BEGIN:VEVENT',
        'UID:legacy-1@test',
        'DTSTART:20260914T000000Z',
        'DTEND:20260914T013500Z',
        'SUMMARY:高等数学',
        'LOCATION:一教101 王老师',
        'DESCRIPTION:课程备注\\n李老师。',
        'END:VEVENT',
        'END:VCALENDAR'
    ].join('\r\n');
    const UID2 = '900002';
    const legacyResult = await importScheduleFromIcsData(UID2, legacyIcs, { user_id: UID2, sender: { nickname: '测试用户' } });
    const legacySchedule = DataManager.loadSchedule(UID2);
    check('旧格式 ICS 仍可导入', legacyResult.success === true);
    check('旧格式 location 中教师仍按原逻辑提取',
        legacySchedule.courses.length === 1
        && legacySchedule.courses[0].teacher === '王老师'
        && legacySchedule.courses[0].location === '一教101',
        JSON.stringify(legacySchedule.courses[0]));
    check('无统一前缀时不出现询问', !legacyResult.prefixSuggestion && !/是否为你删去/.test(legacyResult.message));

    // 只有 DESCRIPTION 最后一行教师的旧格式（新 ICS 格式原逻辑）
    const legacyDescIcs = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Test//CN',
        'BEGIN:VEVENT',
        'UID:legacy-2@test',
        'DTSTART:20260914T020000Z',
        'DTEND:20260914T033500Z',
        'SUMMARY:线性代数',
        'LOCATION:二教B203',
        'DESCRIPTION:课程备注\\n赵老师',
        'END:VEVENT',
        'END:VCALENDAR'
    ].join('\r\n');
    const UID3 = '900003';
    await importScheduleFromIcsData(UID3, legacyDescIcs, { user_id: UID3, sender: { nickname: '测试用户' } });
    const legacyDescSchedule = DataManager.loadSchedule(UID3);
    check('旧格式 description 最后一行教师仍按原逻辑提取',
        legacyDescSchedule.courses.length === 1 && legacyDescSchedule.courses[0].teacher === '赵老师',
        JSON.stringify(legacyDescSchedule.courses[0]));
} finally {
    process.chdir(originCwd);
}

console.log(fail === 0 ? '\n全部通过 ✓' : `\n${fail} 项失败 ✗`);
process.exit(fail === 0 ? 0 : 1);
