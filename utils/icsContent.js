// utils/icsContent.js
// ICS 正文内容解析辅助（教师名提取 / 课程名前缀识别与去除）
// 说明：ICS 没有统一标准，不同学校导出的 DESCRIPTION / SUMMARY 写法差异很大。
// 这里的新增规则仅作为「原有匹配逻辑之外」的补充：调用方在原有逻辑未命中时才使用教师字段提取，
// 课程名前缀也只在导入成功后作为可选项询问用户，不会自动改写课程名。

/**
 * 教师字段标签：如「教师: 佘欢」「老师：张三」「授课教师: 李四」
 * 同行的其他字段（如「教学班级: xxx」）会被截断，避免整行被当作教师名
 */
const TEACHER_LINE_RE = /^(?:授课教师|任课教师|上课教师|指导教师|教师|老师|讲师)\s*[:：]\s*(.+)$/;
const TEACHER_INLINE_RE = /(?:^|[\r\n；;，,。])\s*(?:授课教师|任课教师|上课教师|指导教师|教师|老师|讲师)\s*[:：]\s*([^\r\n；;]+)/;

/**
 * 清洗教师字段的值：截断同行后续字段、去除末尾标点
 * @param {string} raw
 * @returns {string}
 */
function cleanTeacherValue(raw) {
    let value = String(raw || '').trim();
    // 同行多个字段时，截断到下一个「字段名:」之前（如 "教师: 张三 教学班级: 26501" → "张三"）
    // 注意只匹配冒号前的短标签，避免把「张三 李四」这类多教师空格分隔误截断
    value = value.split(/\s+(?=[^\s:：]{2,10}\s*[:：])/)[0].trim();
    // 老格式可能带末尾句号/分号
    value = value.replace(/[。.；;，,]+$/, '').trim();
    return value;
}

/**
 * 从 ICS 事件 DESCRIPTION 中提取带标签的教师名
 * 支持写法示例：
 *   "教师: 佘欢\n教学班级: 2650499\n课程号: ..."
 *   "老师：张三"
 *   "授课教师: 李四 教学班级: 26501"
 * 未找到带标签的教师字段时返回空串，由调用方继续走原有兜底逻辑
 * @param {string} description
 * @returns {string}
 */
export function extractTeacherFromIcsDescription(description) {
    if (!description) return '';
    const text = String(description);
    const lines = text.split(/\r?\n/);
    for (const line of lines) {
        const m = line.trim().match(TEACHER_LINE_RE);
        if (m) {
            const teacher = cleanTeacherValue(m[1]);
            if (teacher) return teacher;
        }
    }
    const inline = text.match(TEACHER_INLINE_RE);
    if (inline) {
        const teacher = cleanTeacherValue(inline[1]);
        if (teacher) return teacher;
    }
    return '';
}

/**
 * 课程名统一前缀：形如「[上课] 机械制造基础」「[(调休)上课] 形势与政策（4）」
 * 只识别方括号内包含「上课」的标签，避免误伤「[选修] 数学」这类正常课程名
 */
const COURSE_NAME_PREFIX_RE = /^\s*\[([^\[\]\r\n]*上课[^\[\]\r\n]*)\]\s*(\S[\s\S]*)$/;

/**
 * 去除单门课程名开头的「[...上课...]」前缀
 * 未匹配（或去掉前缀后没有剩余课程名）时原样返回
 * @param {string} name
 * @returns {string}
 */
export function stripCourseNamePrefix(name) {
    const raw = String(name ?? '');
    const match = raw.match(COURSE_NAME_PREFIX_RE);
    if (!match) return raw;
    const rest = match[2].trim();
    return rest || raw;
}

/**
 * 检测一组课程名是否带有统一的「[...上课...]」前缀
 * 判定条件（兼顾调休等标签变体）：
 *  - 至少 80% 的课程名匹配「[xxx上课xxx] 课程名」形态
 *  - 其中主导标签占比不低于 50%（如全部为「[上课]」，或大部分「[上课]」+ 少量「[(调休)上课]」）
 * @param {string[]} names
 * @returns {{ prefix: string, matched: number, total: number, variantCount: number, tags: string[] }|null}
 */
export function detectUniformCourseNamePrefix(names) {
    const list = (Array.isArray(names) ? names : [])
        .map(n => String(n ?? '').trim())
        .filter(Boolean);
    if (!list.length) return null;

    const tagCounts = new Map();
    let matched = 0;
    for (const name of list) {
        const m = name.match(COURSE_NAME_PREFIX_RE);
        if (!m) continue;
        matched++;
        const tag = `[${m[1]}]`;
        tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }
    if (!matched || matched / list.length < 0.8) return null;

    let dominantTag = '';
    let dominantCount = 0;
    for (const [tag, count] of tagCounts) {
        if (count > dominantCount) {
            dominantTag = tag;
            dominantCount = count;
        }
    }
    if (dominantCount / matched < 0.5) return null;

    return {
        prefix: dominantTag,
        matched,
        total: list.length,
        variantCount: matched - dominantCount,
        tags: Array.from(tagCounts.keys())
    };
}

/**
 * 批量去除课程记录中符合「[...上课...]」形态的前缀
 * @param {Array<object>} courses
 * @returns {{ courses: Array<object>, changed: number }}
 */
export function stripCourseNamePrefixes(courses) {
    if (!Array.isArray(courses)) return { courses: courses, changed: 0 };
    let changed = 0;
    const result = courses.map(course => {
        if (!course || typeof course !== 'object') return course;
        const stripped = stripCourseNamePrefix(course.name);
        if (stripped !== course.name) {
            changed++;
            return { ...course, name: stripped };
        }
        return course;
    });
    return { courses: result, changed };
}
