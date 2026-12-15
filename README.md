# 📅 Schedule 课程表插件

<p align="center">
  <img alt="Yunzai Version" src="https://img.shields.io/badge/Yunzai--V3-Plugin-blue?style=flat-square"/>
  <img alt="GitHub issues" src="https://img.shields.io/github/issues/Temmie0125/Yunzai-Schedule-Plugin?style=flat-square"/>
  <img alt="GitHub license" src="https://img.shields.io/github/license/Temmie0125/Yunzai-Schedule-Plugin?style=flat-square"/>
  <img alt="GitHub stars" src="https://img.shields.io/github/stars/Temmie0125/Yunzai-Schedule-Plugin?style=social"/>
</p>

## 简介

**Schedule 课程表插件** 是基于 [Yunzai-Bot V3](https://github.com/TimeRainStarSky/Yunzai) 的课程表管理插件。它支持通过~~WakeUP 课程表的口令~~、星链课表口令、JSON文件（支持本插件原生格式和[拾光课程表](https://github.com/XingHeYuZhuan/shiguangschedule)的导出文件）、ICS文件以及Wakeup备份文件等方式一键导入课表，并提供课表查询、群友上课状态围观、课表推送订阅、课表导出、快速调课等实用功能。

本插件还内置了一个生日模块，支持成员设定生日并自动收到祝福。生日模块支持群单独配置，自由控制哪些群可以进行推送。

> 🚀 **几乎免配置，开箱即用！**

---

> [!CAUTION] 
> **请尽快停用 WakeUp 课程表！**
>
> WakeUp 近期进行了两次逆天操作，直接导致本插件无法再通过口令导入课表：
>
> **4月初**：迁移课表请求接口并加入鉴权，开发者尝试通过反代服务临时解决；
>
> **4月29日**：进一步加强鉴权，请求直接被拦截并返回 **“命中反作弊”**。
>
> 这种刻意阻断第三方访问、甚至用“反作弊”嘲讽开发者的行为，不仅造成了数据垄断，也背离了课表工具应有的开放初心。同时，WakeUp 本身的广告越来越多，逐渐沦为一个令人厌烦的广告展示器。  
>
> **为了你的使用体验和数据自主权，建议尽快迁移至其他课表软件，如 [拾光课程表](https://github.com/XingHeYuZhuan/shiguangschedule) 或 星链课表。**
>
> **迁移方法**：在WakeUp课程表分享，导出为日历文件或者备份文件，之后通过`#导入课表`命令导入课表数据。之后就可以通过`#导出拾光课表`命令导出支持拾光课程表的JSON文件。
>
> 本插件已紧急适配 JSON 导入（支持拾光导出格式）及星链课表口令导入，请放心使用。

---

## ✨ 功能特性

- **一键导入**：`#导入课表` 统一入口，课表文件（ICS/JSON/WakeUp备份）、文件直链、星链课表口令均可自动识别，无需繁琐配置
- **跨群共享**：数据与 QQ 绑定，无需每个群单独设置
- **灵活查询**：按周数、日期查询，支持自然语言输入，今日/明日课表一目了然
- **群组互动**：围观群友上课状态，支持设置“翘课”模式；群课表支持 2~4 列排版与三种排序方式（QQ号 / 上课状态 / 距上、下课时间）
- **智能学期判断**：自动计算当前周数，学期结束友好提醒
- **定时推送**：订阅后每天推送明日课表（需加好友）
- **上课提醒**：开启后每节课开始前按设定提前量私信提醒（需加好友），阈值 5~60 分钟可调
- **个性设置**：自定义昵称、签名，支持自由调课，打造专属课表
- **锅巴适配**：支持通过 Guoba 可视化配置
- **高颜主题**：内置一套课表显示主题

---

## 📦 安装方法

> **注意：**
> 如果您直接在Guoba Plugin内安装本插件，请务必将本插件的文件夹重命名为`schedule`，否则会导致本插件无法正常工作。
> 推荐按照下方方式使用git进行安装。

### 方式一：使用 Git（推荐，便于更新）

在 Yunzai 根目录下执行：

```bash
git clone --depth=1 https://github.com/Temmie0125/Yunzai-Schedule-Plugin.git ./plugins/schedule
```

然后，`cd plugins/schedule`进入插件目录，并执行下列命令安装依赖：

```bash
pnpm install
```

### 方式二：手动下载

1. 下载本仓库的 ZIP 压缩包
2. 解压后将文件夹重命名为 `schedule`，放入 `Yunzai/plugins/` 目录
3. 进入插件目录，执行`pnpm install`安装依赖
4. 重启 Bot 即可

> 💡 安装后请使用 `#课表帮助` 查看所有命令

---

## ⚙️ 配置说明

### 配置文件位置

- 默认配置：`plugins/schedule/config/default_config/` **请勿修改**
- 用户配置：`plugins/schedule/config/config/` （启动后自动生成）

### 推荐配置方式

本插件已适配 [Guoba-Plugin](https://github.com/guoba-yunzai/guoba-plugin)，建议通过 Guoba 的可视化界面进行配置，无需手动编辑文件。

### 推送时间修改

可以修改课表推送的时间，填写小时数即可，代表每天几点推送次日课表。

支持热重载定时任务，无需重启。

### 更新分支选择

`#课表更新` 从哪个分支拉取，有两种指定方式（**命令行参数优先**）：

```
#课表更新              → 用 Guoba 里配置的分支；配置留空则用插件当前分支
#课表更新 CrystalDev   → 本次强制用 CrystalDev 分支（别名：#更新课表 CrystalDev）
#课表强制更新 MoistDev  → 强制更新（丢弃本地改动）并切到 MoistDev
```

也可以用配置项 **`updateBranch`** 固定下来（Guoba →「全局设置」→「插件更新」→「更新分支」）：

| 填写 | 行为 |
|------|------|
| 留空（默认） | 沿用插件当前所在的分支（`git pull` 当前分支） |
| `main` / `EchoDev` / `MoistDev` 等 | 先 `fetch`，再切换（`git checkout`）到该分支并拉取 |

- 优先级：**命令行参数 > `updateBranch` 配置 > 当前分支**；
- 分支名只能包含字母、数字、`-`/`_`/`.`/`/`，其他字符会被拒绝并提示；
- 目标分支必须是**远端已存在**的分支，否则会提示「分支不存在或远端没有该分支」；
- 本地有未提交的改动时切换分支会失败，可改用 `#课表强制更新`（会 `checkout -B` + `reset --hard`，**丢弃本地改动**）；
- 插件会自动识别 git 远端名（优先 `origin`，没有则用第一个，例如只配了 `github` 的仓库也能更新）。

### 群课表图片排版

以下配置项在 Guoba 中均有可视化选项：

| 配置项 | 默认值 | 说明 |
|--------|--------|------|
| `scheduleColumns` | `2` | 群课表/所有人课表图片中**每行展示的成员列数**：可选 `auto`（按**整图宽高比接近 2:3** 自动选列数——本布局下约 14 人以内 2 列、15~30 人 3 列、31 人以上 4 列）或固定 `2`/`3`/`4` 列。列数增加时图片**整体加宽**（2 列 1080px、3 列 1598px、4 列 2116px），每张卡片的宽度与字号保持与 2 列一致——只加宽画布、不压缩内容 |
| `sortMode` | `userId` | 群课表成员排序方式：`userId` 按 QQ 号、`courseStatus` 按上课状态、`timeDistance` 按距上/下课时间 |
| `avatarBorderMode` | `progress` | 群课表头像边框展示方式：`progress` 上课中用「上课进度」进度环（空 → 满、逆时针推进，填充与轨道为同色系深浅双色）、其他状态用淡化的状态色边框；`solid` 所有状态都用淡化的状态色边框；`off` 关闭（恢复白色细边框）。也可用管理员命令 `#课表头像边框 进度\|实色\|关闭` 切换（写入配置，重启生效） |
| `hideEndedDays` | `30` | 学期已结束超过该天数的成员不再出现在群课表图片中，`0` 表示不过滤 |
| `avatarCacheMinutes` | `60` | 群友换了 QQ 头像后，课表卡片上的头像**多久刷新一次**。qlogo 头像接口返回 `cache-control: max-age=2592000`（30 天），而渲染用的 Puppeteer 是常驻浏览器、页面间共享 HTTP 缓存，若头像 URL 一直不变就会长期显示旧图。填 `60` 表示每 60 分钟换一次缓存键（换头像后最迟 1 小时生效）；填 `0` 表示每次都取最新头像（同时会关闭浏览器缓存，渲染稍慢一点） |
| `allSchedulePermission` | `ownerAdmin` | 「所有人课表」（`#所有人在上什么课` / `#全局课表`）的使用权限：`owner` 仅 Bot 主人、`ownerAdmin` Bot 主人 + 群主/群管理员（默认，与旧版一致）、`everyone` 所有人（含私聊） |
| `allSchedulePrivacy` | `nonMaster` | 「所有人课表」的隐藏策略：`everyone` 所有人看到脱敏版、`nonMaster` 非 Bot 主人看到脱敏版（默认）、`off` 都不隐藏。脱敏内容（**只作用于非本群群友**）：头像高斯模糊（套在裁剪遮罩内，不越出头像框、不透出进度环底色）、昵称高斯模糊、**教室（地点）与昵称同样高斯模糊**——教室行照旧输出、只模糊 📍 后面的文字，卡片不会留出一块空白；本群群友的头像、昵称、教室全部照常显示（这些信息在他们自己的群课表里本来就可见）。拿不到本群成员列表时（私聊触发、官方 Bot 群成员缓存为空）按非本群处理。该策略只作用于「所有人课表」，`#clstb` 群课表不受影响 |

`timeDistance`（按距上/下课时间）排序口径：先按状态分组（上课中/分身中/翘课中 → 未开始 → 其他），组内按距最近一次上/下课的时间升序——越接近下课或上课的成员越靠前；「其他」组内更接近下课的「已结束」成员也更靠前，其余按状态顺序与 QQ 号。

### 全局群黑白名单

| 配置项 | 默认值 | 说明 |
|--------|--------|------|
| `groupWhitelist` | `[]` | **只在这些群工作**。留空表示不限制；非空时名单外的群完全静默 |
| `groupBlacklist` | `[]` | **这些群完全静默**。不会收到课表插件的任何回复（含 `#课表帮助`、`#群课表`），也不会向这些群发送生日祝福 |

- 静默 = **不回复任何提示**（不会出现“本群在黑名单内”这类刷屏），也**不会影响其他插件**的消息处理；
- 白名单优先：白名单非空时，只有白名单内的群可用（黑名单仍对白名单外的群生效）；
- 只作用于群聊，**私聊不受限制**；
- 群号按字符串匹配，官方 Bot 的复合群 ID（`botUin:OpenID`）同样支持；
- 支持热更新（Guoba 保存后 3 秒内生效，无需重启 Bot）。

### 课表 API（在线获取课表）

插件可以启动一个 HTTP 接口，让用户通过绑定自己账号的令牌在线获取自己的课表。**默认关闭**，请在 Guoba →「课表模块设置」→「课表 API」中开启：

| 配置项 | 默认值 | 说明 |
|--------|--------|------|
| `apiEnabled` | `false` | 是否启用课表 API 服务 |
| `apiHost` | `0.0.0.0` | 监听地址：`0.0.0.0` 允许外部访问，`127.0.0.1` 仅本机 |
| `apiPort` | `3010` | 监听端口（1~65535） |
| `apiPublicUrl` | 空 | 回复里展示给用户的访问地址（走反向代理/HTTPS 时填写），留空自动生成 |
| `apiTokenTTL` | `30` | 令牌有效期（天），`0` 表示不过期 |

**使用流程**

1. 用户私聊 Bot 发送 `#申请课表API`，获得绑定自己账号的令牌（同一时间只有一个有效令牌，重新申请会让旧令牌失效）；令牌明文只在申请回复中出现一次，磁盘只保存其 SHA-256 哈希。
2. 使用令牌请求接口（`Authorization: Bearer <令牌>`、`X-API-Token` 请求头或 `?token=` 查询参数均可）：

   ```bash
   curl -H "Authorization: Bearer sc_xxxxxxxx" http://<服务器地址>:3010/api/schedule
   ```

3. 返回的课表为插件原生 JSON 格式（与 `#导出课表` 相同），只包含令牌绑定用户自己的课表。

**仅在课表更新后下载（节省流量）**

响应头带 `ETag`（课表内容哈希，不含 `updateTime`）。客户端把上一次的 `ETag` 放进 `If-None-Match`：

```bash
curl -H "Authorization: Bearer sc_xxxxxxxx" \
     -H 'If-None-Match: "<上次的 ETag>"' \
     http://<服务器地址>:3010/api/schedule
```

- 课表内容未变 → `304 Not Modified`，没有响应体；
- 课表内容变化（重新导入、调课、改昵称/签名等）→ `200` 并返回新课表与新的 `ETag`；
- 仅 `updateTime` 变化（保存了相同内容）不会改变 `ETag`。

**令牌状态与销毁**

| 命令 | 说明 |
|------|------|
| `#申请课表API` | 私聊申请/重置令牌（群聊只会提示去私聊，不返回令牌明文） |
| `#课表API状态` | 查看令牌是否有效与到期时间（不显示令牌本身） |
| `#销毁课表API` | 立即销毁令牌，旧令牌立即失效 |

其他约定：

- 健康检查：`GET /api/ping`（无需鉴权，返回 `{ "ok": true, ... }`）；
- 错误响应为 JSON：`401 missing_token` / `401 invalid_token` / `401 token_expired` / `404 no_schedule` / `405 method_not_allowed`；
- 支持 `GET` 与 `HEAD` 请求，并带 CORS 响应头，便于网页端调用；
- 该接口为明文 HTTP，公网使用时请配合反向代理提供 HTTPS 并在防火墙中放行端口；令牌等同于课表查看凭证，请勿泄露给他人。

群课表图片上的三处视觉标记：

- **触发者高亮**：发起本次查询的人，其卡片有一圈淡黄色荧光描边，人多时也能一眼找到自己；
- **头像边框**：由 `avatarBorderMode` 控制，默认上课中用「上课进度」进度环（空 → 满、逆时针推进，同色系深浅双色），其他状态用淡化的状态色边框；
- **今日节数圆点**：每门课一个圆点——偏灰的灰绿=已上完、放大的红=正在上、蓝=即将上、橙=已翘课，课程较多时两端以 `×N` / `+N` 省略已上完/未上课的节数，页脚附有图例。

---

## 命令列表

> 🔒 **课表可见范围**：自己上传的课表会被「所有人课表」**跨群聚合**——其他群的用户在其群内执行 `#全局课表`（`#所有人在上什么课`）时**也可能看到你的课表**。可见范围（`allSchedulePermission`）与头像/教室脱敏（`allSchedulePrivacy`）由 **Bot 主**配置决定。`#课表帮助` 图片**最底部**有一条带醒目底色的独立注意条（不混进命令列表），**导入课表成功的回复**里也追加一行短提示，引导需要调整的用户联系 Bot 主——都不会拦截任何操作。

| 命令 | 说明 |
|------|------|
| `#导入课表` | **统一导入入口**。不带参数时进入等待，随后发送课表文件、文件直链、分享口令或 JSON 文本均可；群聊中会先做一次隐私确认 |
| `#导入课表 <文件直链>` | 通过公网文件直链导入课表（JSON/ICS/WakeUp备份），适用于官方Bot未开启「接收全部消息」导致文件无法发送的群。教程：`#导入课表直链教程` |
| `#导入课表 <分享口令>` | 直接以参数导入 WakeUp 口令或星链课表分享码 |
| `#导出课表(拾光)?` | 导出课表JSON文件，支持导出为拾光格式 |
| `#清除课表` | 清除自己的课表。会**删除课表数据文件本身**，清除后立即从群课表/所有人课表中消失（不再留「今日暂无课程」空卡片）；昵称与个性签名会转入 `data/user-profiles.json` 保留，重新导入课表后自动恢复 |
| `#课表设置昵称 <昵称>` | 修改显示昵称（≤20字） |
| `#课表设置签名 <签名>` | 设置个性签名（≤30字） |
| `#设置学期开始 <日期>` | 手动修正学期开始日期（仅改日期、课程周次不变，适用于周次本就是校历周的课表） |
| `#对齐课表 <日期>` | 课表周次与校历整体偏移时使用（如开学第一个月没有课，10-05 被当成第 1 周而实际是校历第 5 周）。会把课程周次整体平移并对齐到真实校历开学日，上课日期保持不变 |
| `#调课 <原日期> <新日期>` | 将某日课程调至另一天 |
| `#撤销调课 <日期>` | 撤销某日的调课 |
| `#今日课表` / `#明日课表` | 查看今日/明日课程表 |
| `#本周课表` / `#下周课表` | 查看本周/下周/上周课表 |
| `#课表查询 <周数 星期>` | 按周数和星期查询（例：`#课表查询 5 2`） |
| `#课表查询 <月-日>` | 按日期查询（例：`#课表查询 10-1`） |
| `#课表查询 <自然语言日期>` | 按日期查询（支持：本周x、下星期x等星期格式，以及x月x日等自然语言日期） |
| `#课表查询 <本周\|下周\|第x周>` | 按星期查询课表 |
| `#我的课表` | 查看个人信息及课表概览 |
| `#clstb` 或 `#课程表` | 查看本群群友上课状态。也可以使用`群友在上什么课` |
| `@某人 在上什么课` | 视奸指定成员的上课状态 |
| `#所有人在上什么课` / `#全局课表` | 跨群聚合所有已设置课表的成员。使用权限由 `allSchedulePermission` 决定（默认 Bot 主人 + 群管理），隐藏策略由 `allSchedulePrivacy` 决定（默认对非 Bot 主人脱敏：头像模糊、教室隐藏、非本群群友昵称模糊）。当前生效的权限档位会显示在 `#课表帮助` 的「群互动」分组里 |
| `#翘课` / `#取消翘课` | 开启/关闭翘课模式。会自动在当前课程或者下一节课结束时取消。也可使用`#clsskip`、`#clsunskip` |
| `#开启课表订阅` / `#关闭课表订阅` | 开关次日课表推送（需加 Bot 好友） |
| `#课表更新 [分支]` | 从 GitHub 更新插件（需主人权限）。**可直接在命令后指定分支**，例如 `#课表更新 CrystalDev` / `#课表强制更新 MoistDev`（别名 `#更新课表`）；不写分支时由 Guoba 里的 **「更新分支」**（`updateBranch`）决定：配置留空则沿用插件当前所在分支。本地有冲突时用 `#课表强制更新`（会丢弃本地改动）。优先级：**命令行参数 > Guoba 配置 > 当前分支** |
| `#更新节假日数据` | 手动检查并更新节假日数据（需主人权限），加`强制`前缀跳过每日一次的限制（如 `#强制更新节假日数据`）。节假日数据默认每日随课表推送定时任务自动更新，无需手动操作 |
| `#申请课表API` | 私聊申请/重置课表 API 令牌（需 Bot 主开启课表 API 服务），用于外部程序在线获取自己的课表 |
| `#课表API状态` / `#销毁课表API` | 查看令牌有效期 / 立即销毁令牌 |
| `生日模块` | 支持设置生日并推送，适配农历生日。详见`#生日帮助`菜单 |

> 更多命令请使用 `#课表帮助` 查看图文帮助。
>
> ⚠️ 旧命令 `#设置课表`（以及 `#设置星链课表`、`#星链设置课表`）已合并到 `#导入课表`，发送旧命令不会再执行导入，而是回复一条迁移提示。

![帮助图片](./resources/images/help.png "图文帮助")

---

## 项目结构

```text
schedule
├─ apps                # 功能模块（命令处理）
├─ components          # 核心管理组件（数据、配置、渲染）
├─ config              # 配置目录
│  ├─ config           # 用户配置（自动生成）
│  └─ default_config   # 默认配置（勿动）
├─ data                # 用户数据（课表、节假日自动更新数据等，不纳入 git）
├─ guoba               # 锅巴适配目录
│  └─ schemas          # 配置表单
├─ resources           # 静态资源（字体、模板）
├─ services            # 业务服务（导入、解析等）
└─ utils               # 工具函数
```

---

## 📘 课程表 JSON 数据结构说明

本插件支持两种 JSON 格式的课表导入与导出：**原生格式**（插件内部使用）和**拾光格式**（兼容拾光课程表 App）。

### 1. 原生格式（Native Format）

此格式是插件内部存储与导出的默认格式，包含课程列表、学期配置及用户信息。

```json
{
  "tableName": "我的大学课表",
  "semesterStart": "2026-03-02",
  "updateTime": "2026-04-16T10:30:00.000Z",
  "nickname": "小明",
  "signature": "好好学习",
  "courses": [
    {
      "name": "高等数学",
      "teacher": "张教授",
      "location": "教101",
      "day": 1,
      "startTime": "08:00",
      "endTime": "09:35",
      "startNode": 1,
      "step": 2,
      "weeks": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]
    }
  ],
  "timeSlots": [
    {
      "number": 1,
      "startTime": "08:00",
      "endTime": "08:45"
    },
    {
      "number": 2,
      "startTime": "08:55",
      "endTime": "09:35"
    }
  ]
}
```

#### 字段说明

| 字段 | 类型 | 必填 | 描述 |
|------|------|------|------|
| `tableName` | string | 是 | 课表名称，如“2026春季学期” |
| `semesterStart` | string | 是 | 学期开始日期，格式 `YYYY-MM-DD` |
| `updateTime` | string | 否 | 最后更新时间，ISO 8601 格式 |
| `nickname` | string | 否 | 用户昵称（显示用） |
| `signature` | string | 否 | 个性签名 |
| `courses` | array | 是 | 课程数组，每个元素为课程对象 |
| `timeSlots` | array | 否 | 时间表数组，每个元素为时间表对象 |

#### 课程对象 (`courses[]`)

| 字段 | 类型 | 必填 | 描述 |
|------|------|------|------|
| `name` | string | 是 | 课程名称 |
| `teacher` | string | 否 | 教师姓名 |
| `location` | string | 否 | 上课地点 |
| `day` | number | 是 | 星期几，1=周一，2=周二，...，7=周日 |
| `startTime` | string | 是 | 开始时间，格式 `HH:MM`（24小时制） |
| `endTime` | string | 是 | 结束时间，格式 `HH:MM` |
| `weeks` | array | 是 | 上课周数列表，如 `[1,3,5]` 表示第1、3、5周上课 |
| `startNode` | number | 否 | 课程起始节次 |
| `step` | number | 否 | 课程持续节次，例如startNode, step=2表示课程为第1、2节 |

> 💡 **课程门数统计口径**：导入回执中的"课程数量"与 `#我的课表` 的"总课程数/本周课程"按**课程名称去重**统计。同一门课因单双周拆分、中途更换地点等原因存在多条记录的只计 1 门（存储格式不变，仅影响统计），保证不同导入源统计结果一致。

---

### 2. 拾光格式（Shiguang Format）

此格式兼容拾光课程表 App 的导出 JSON，可直接使用 `#导入课表` 命令导入。

```json
{
  "courses": [
    {
      "id": "4e144a22-7cdc-4a4f-b351-77d487fe4ca8",
      "name": "高等数学",
      "teacher": "张教授",
      "position": "教101",
      "day": 1,
      "startSection": 1,
      "endSection": 2,
      "weeks": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      "color": 9,
      "isCustomTime": true,
      "customStartTime": "08:00",
      "customEndTime": "09:35"
    }
  ],
  "timeSlots": [
    { "number": 1, "startTime": "08:00", "endTime": "08:45" },
    { "number": 2, "startTime": "08:50", "endTime": "09:35" }
  ],
  "config": {
    "semesterStartDate": "2026-03-02",
    "semesterTotalWeeks": 20,
    "defaultClassDuration": 45,
    "defaultBreakDuration": 10,
    "firstDayOfWeek": 1
  }
}
```

#### 字段说明

- **`courses`**：课程数组（必填）
  - `id`：课程唯一标识（字符串，可选，导入时会自动忽略）
  - `name`：课程名称（必填）
  - `teacher`：教师姓名（可选）
  - `position`：上课地点（可选）
  - `day`：星期几，1=周一 ... 7=周日（必填）
  - `startSection`: 课程开始节次（选择性必填，当`isCustomTime`为`false`或者未定义时必填）
  - `endSection` : 课程结束节次（同上）
  - `weeks`：上课周数数组（必填）
  - `color`：颜色标记（整数，忽略）
  - `isCustomTime`：是否使用自定义时间（布尔值，建议设为 `true`）
  - `customStartTime`：自定义开始时间，格式 `HH:MM`（当 `isCustomTime=true` 时必填）
  - `customEndTime`：自定义结束时间，格式 `HH:MM`

- **`timeSlots`**：预设节次表（可选，导入时用于参考，插件会优先根据课程自定义时间处理）
  - `number`：节次编号
  - `startTime`：开始时间
  - `endTime`：结束时间

- **`config`**：课表配置（可选）
  - `semesterStartDate`：学期开始日期，格式 `YYYY-MM-DD`（**强烈建议提供**）
  - 其他字段（`semesterTotalWeeks`, `defaultClassDuration`, `defaultBreakDuration`, `firstDayOfWeek`）目前插件仅读取 `semesterStartDate`。

---

### 3. 导入导出命令

| 命令 | 说明 |
|------|------|
| `#导入课表` | 等待用户发送课表文件 / 文件直链 / 分享口令 / JSON 文本，自动识别格式并导入 |
| `#导入课表 <直链\|口令>` | 直接以参数导入：公网直链、WakeUp 口令或星链分享码 |
| `#导出课表` | 导出当前用户的课表为原生格式 JSON 文件 |
| `#导出课表拾光` | 导出当前用户的课表为拾光格式 JSON 文件 |

> **注意**：导入文件大小限制 **2MB**，且必须是 `.json`、`.ics` 或 `.wakeup_schedule` 扩展名。

---

### 4. 数据适配示例

如果您希望手动构造 JSON 文件供导入，可参考以下最小示例：

#### 原生格式最小示例

```json
{
  "tableName": "示例课表",
  "semesterStart": "2026-03-02",
  "courses": [
    {
      "name": "示例课程",
      "teacher": "李老师",
      "location": "教A101",
      "day": 1,
      "startTime": "10:00",
      "endTime": "11:30",
      "weeks": [1,2,3,4,5]
    }
  ]
}
```

#### 拾光格式最小示例

```json
{
  "courses": [
    {
      "name": "示例课程",
      "teacher": "李老师",
      "position": "教A101",
      "day": 1,
      "weeks": [1,2,3,4,5],
      "isCustomTime": true,
      "customStartTime": "10:00",
      "customEndTime": "11:30"
    }
  ],
  "config": {
    "semesterStartDate": "2026-03-02"
  }
}
```

---

如需了解更多字段细节或贡献代码，请查阅项目源码或提交 Issue。

---

## 贡献指南

欢迎任何形式的贡献！无论是 Bug 反馈、功能建议，还是代码贡献，都请按照以下流程：

### 提交 Issue

- 请先搜索 [Issues](https://github.com/Temmie0125/Yunzai-Schedule-Plugin/issues) 确认是否已有类似问题
- 使用清晰的标题，并详细描述问题或建议
- 如果涉及报错，请提供完整日志和复现步骤

### Pull Request

1. Fork 本仓库并 clone 到本地
2. 创建新的分支：`git checkout -b feature/your-feature`
3. 提交更改，遵循现有代码风格，确保使用E-S Module
4. 确保插件在 Yunzai 环境下测试通过
5. 发起 Pull Request，描述改动内容

---

## 反馈与交流

- **GitHub Issues**：[点击反馈](https://github.com/Temmie0125/Yunzai-Schedule-Plugin/issues)
- **作者 QQ**：1179755948（请备注“课程表插件”）
- **官方群**：481221622（也是Hikari-Bot官方群哦~）
- **Yunzai 社区**：欢迎在官方社区交流使用心得

---

## 许可证

本项目采用 **GPL3.0 License**，详情请参见 [LICENSE](LICENSE) 文件。

---

## 贡献者

感谢以下贡献者对本项目做出的贡献

<a href="https://github.com/Temmie0125/Yunzai-Schedule-Plugin/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=Temmie0125/Yunzai-Schedule-Plugin" />
</a>

![Alt](https://repobeats.axiom.co/api/embed/b9827361c1e731ad88b8a3d0c421c89ba5f46a96.svg "Repobeats analytics image")

## Star History

<a href="https://www.star-history.com/?repos=Temmie0125%2FYunzai-Schedule-Plugin&type=date&legend=top-left">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=Temmie0125/Yunzai-Schedule-Plugin&type=date&theme=dark&legend=top-left" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/chart?repos=Temmie0125/Yunzai-Schedule-Plugin&type=date&legend=top-left" />
   <img alt="Star History Chart" src="https://api.star-history.com/chart?repos=Temmie0125/Yunzai-Schedule-Plugin&type=date&legend=top-left" />
 </picture>
</a>

---

## 致谢

感谢以下项目对本插件的启发：

- [拾光课程表](https://github.com/XingHeYuZhuan/shiguangschedule) 提供的数据格式参考
- [BLBot](https://github.com/BobLiu0518/BLBot) 提供的界面设计参考
- [WakeUp2ICS](https://github.com/airline233/WakeUp2ICS) 提供的口令解析服务

## 支持项目

如果这个插件对你有帮助，欢迎给项目点个 Star ⭐，你的支持是我持续更新的动力！
