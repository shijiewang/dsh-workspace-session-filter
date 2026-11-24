# 工作区会话筛选

[English](README.md) · **简体中文**

`dsh-workspace-session-filter` · MIT License · 仓库：<https://github.com/shijiewang/dsh-workspace-session-filter>

一个 [DeepSeek Harness](https://github.com/deepseek-ai)（DSH）插件，把「会话分诊」放到你本来就在看的地方：
侧边栏底部单独一行筛选条，外加一个可以搜索、导出、清理旧会话的完整面板。

![侧边栏底部的筛选条](docs/images/footer-dark-zh.png)

## 你会得到什么

- **侧边栏底部的筛选条**（设置按钮上方，独占一整行，不和成本计等其他条目挤在一行）：
  `运行中 N` / `待确认 N` / `未读 N` / `今日 N` 四个 chip，各自带命中数，行尾再挂一颗
  **DeepSeek 服务状态灯**。点 chip 会在上方弹出按工作区分组的会话列表，点行直接进会话。
- **今日维度**：`updatedAt` 落在本地零点之后的会话。
- **完整面板**（侧边栏图标可选，默认关闭）：
  `全部 / 运行中 / 等待确认 / 未读 / 今日 / 收藏 / 更多`，`更多` 里是
  `最近一天 / 最近三天 / 最近一周 / 最近一个月`（外加 `不限时间`）。
- **清理旧会话**：多选、按标题或路径搜索、导出 Markdown 摘要、移入回收站、永久删除——后两者都先写摘要。
- **摘要栏**：可拖动宽度、可全屏的右侧栏，列出所有已导出的摘要，并在栏内直接渲染选中文件的 Markdown。
- **DeepSeek 服务状态灯**：绿 / 黄 / 红 / 灰四态，数据来自 `status.deepseek.com`；鼠标悬浮显示当前结论、
  最近三次故障与上次成功刷新时间，点击跳转到状态页。

## 界面截图

下面的图片用插件自身的客户端模块渲染，会话数据为示例数据，不包含任何真实账号内容。

| 筛选条 + 服务状态灯 | 状态卡片 |
| --- | --- |
| ![筛选条](docs/images/footer-dark-zh.png) | ![状态卡片](docs/images/status-dark-zh.png) |
| ![按工作区分组的弹层](docs/images/popover-dark-zh.png) | ![完整面板](docs/images/panel-light-zh.png) |

## 安装

### 用应用里的插件管理器

把 `install_bundle` 指向本目录的**绝对路径**：

```text
plugin_manager({ action: "install_bundle", target: "/绝对路径/dsh-workspace-session-filter" })
```

装完后 profile 会以 `link:` 依赖指向该目录（`~/.dsh_desktop/profiles/desktop/package.json`），
所以之后改本目录的文件，刷新页面（⌘R）就生效；只有改到 `package.json` 的 `dsh.client.inject`、
`cordis.patch.yml` 或 `index.js` 时才需要重新安装。

### 用 `dsh` CLI

`dsh plugin` 会把参数原样转给 profile 目录里的 pnpm，装完再读包里的 `dsh.bundle.patch` 自动登记到
`dsh.profile.bundles`，因此不用手改 profile 的 `package.json`：

```bash
# 从 npm registry 装（1.0.1 起可用，最省事）
dsh plugin --profile desktop add dsh-workspace-session-filter

# 从 GitHub 装（pnpm 会锁定解析到的 commit）
dsh plugin --profile desktop add github:shijiewang/dsh-workspace-session-filter

# 固定到某个标签
dsh plugin --profile desktop add github:shijiewang/dsh-workspace-session-filter#v1.5.1

# 直接用本仓库的绝对路径（装成 link: 依赖，改文件后刷新即生效）
dsh plugin --profile desktop add /绝对路径/dsh-workspace-session-filter

# 卸载
dsh plugin --profile desktop remove dsh-workspace-session-filter
```

几点前提：

- 桌面应用自带这条命令：
  `/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh`
  （`which dsh` 找不到时直接用这个绝对路径）。它自带 pnpm，不依赖 shell 里的版本。
- `desktop` profile 需要先启动过一次桌面应用（命令会检查 `profiles/desktop/package.json`），
  并且建议在应用**完全退出**后再装包，避免和运行中的实例抢 profile 锁。
- `add github:...` 会把依赖锁在解析到的 commit 上；想跟进更新就再 add 一次，想回到本仓库改文件
  即时生效的开发状态，用绝对路径再 add 一次覆盖即可。

### 装好之后

- 侧边栏**底部**（设置按钮上方、单独一行）出现 `运行中 N` / `待确认 N` / `未读 N` / `今日 N` 与服务状态灯；
- 面板列表里**不会**自动多出图标。需要完整视图时，到 `设置 → 会话筛选`
  （同一页面也出现在 `设置 → 插件 → 会话筛选` 标签页，以及底部弹层的页脚）打开
  **在左侧导航显示**；同一页还有 **打开面板** 按钮，不装图标也能直接进完整视图。
  开关状态存本地，刷新后保留。

卸载：`plugin_manager({ action: "remove_bundle", target: "dsh-workspace-session-filter" })`。

## 使用示例

**早上先分诊。** 点侧边栏底部的 `运行中 4`，看还有什么在跑，需要的直接点开；
`待确认 1` 是停下来等你处理的会话（审批、计划审阅或提问），不会因为藏在后台标签里被忘掉。

**不逐条读也能跟上。** `未读 2` 合并了两个来源：你去忙的时候跑完的会话（内置
`completionUnread` 信号，也就是原生列表画完成点用的那个），以及 `updatedAt` 比"你上次看过"更新的会话
（本地记录）。从前两个入口里点开任意一个会话，就算读过了。

**在几百个会话里找一个。** 打开 *在左侧导航显示*，进入完整面板，用状态标签叠加
`更多 → 最近一周`；`清除筛选` 一键复位。

**清理一个月前的试验。** 在面板里按 `选择并删除`，搜索例如 `scratch`，勾选（当前正在看的会话被锁住，
不能删），然后：

- `导出 Markdown` —— 在当前数据目录的 `session-digests/` 下写出
  `dsh-session-digest-<日期>-<时间>.md`，内含索引表（标题、工作区、最后活动、消息数、主要工具）
  与每个会话一节（用户/助手轮次与工具调用）；
- `移入回收站` —— 先写摘要，再把每个会话目录移动到 `sessions/.trash/<时间戳>/<工作区>/`；
- `永久删除` —— 先写摘要，再直接删掉目录（`rm -rf`，没有回收站副本）。

两个破坏性操作都要在确认框里勾选「已了解 / 我明白」后才可按。删除后列表立刻刷新：插件会向本地中继
核对哪些会话目录还在磁盘上，而不是等宿主重新扫描。

**不离开 DSH 就读摘要。** 在面板筛选行按 `摘要文件`，面板分成两栏，右栏列出所有
`dsh-session-digest-*.md`（文件名、大小、时间）。点一条就在栏内渲染它（标题、表格、列表按 Markdown 原样渲染）。
栏头有 `返回列表`、`刷新`、`×`；四角箭头按钮把摘要栏铺满整个面板（`退出全屏` 还原），
拖动两栏之间的竖线可在 240–760px 之间调整宽度，宽度存本地并沿用。

**先看 DeepSeek 再怀疑自己。** 悬浮底部那颗小圆点：绿=正常、黄=部分服务异常或维护中、
红=有进行中的故障、灰=取不到状态（卡片里同时写明*为什么*：中继没跑、HTTP 报错，还是 `fetch` 被挡）。
卡片会列出最近三次故障及其状态与时间，点击打开 <https://status.deepseek.com/>。

## 数据与隐私

- 全部在本地运行。插件**不**保存你的对话副本；面板读的是原生侧边栏用的同一份内存快照。
- 唯一写出的文件是你主动触发的 Markdown 摘要（`<数据目录>/session-digests/`），以及要求删除时的
  回收站目录（`.trash/`）。
- 偏好设置（已读时间戳、收藏、侧边栏图标开关、摘要栏宽度）存在 `localStorage`。
- 服务状态灯需要一次浏览器发不出来的网络请求（feed 没有任何 CORS 头），所以插件的 Host 半边在
  `127.0.0.1:47100`–`47105` 上起一个**只读** HTTP 中继：只绑回环地址，只回答 `GET /status`、
  `/status.js`、`/sessions`、`/digests`、`/digest`、`/health`，拒绝非本地 `Origin`，
  `POST /export`、`/trash`、`/purge` 必须带 `x-dsh-relay: 1`。
- DSH 的服务 API 没有暴露"删除会话"，所以 Host 半边直接在磁盘上移动或删除会话目录（见上文），
  这也是两个破坏性操作都先写摘要的原因。

## 结构

| 文件 | 作用 |
| --- | --- |
| `client.js` | 全部界面逻辑：字典、图标、底部筛选条 / 面板 / 设置页注册 + 按开关动态注册的侧边栏图标、内联样式 |
| `index.js` | Host 半边：状态 feed 的本地中继、会话摘要、回收站与永久删除 |
| `cordis.patch.yml` | 把 `session-filter` 条目插入 profile 组合 |
| `package.json` | 包元信息 + `dsh.client` / `dsh.bundle` 声明 |
| `locale/zh.json`、`locale/en.json` | 插件管理器里显示的名称与描述 |
| `icon.svg` | 插件图标 |
| `docs/images/` | 本文用到的截图 |
| `test/smoke.cjs` | 无头冒烟测试（迷你 React 骨架），覆盖面板、底部筛选条与设置页 |

## 多配置（profile）说明

中继服务会扫描本机**所有** DSH 数据目录下的 `sessions/`——`$DSH_HOME`、`$DSH_PROFILE_DIR`
的上两级、`~/.dsh`、`~/.dsh_desktop`——所以桌面应用和 `dsh web` 的会话都能被同一个中继看见。

界面侧还有一道保护：磁盘上找到的会话 id 只有**与本窗口看到的会话有交集**时才用来过滤列表，
否则视为「中继回答的是另一个 profile」并忽略它——避免在 `dsh web` 里打开时列表被清空。

## 实现要点

- **面板落位**：`sidebar.panellist` 的 `id` 与 `main` 的 `key` 复用同一个字符串
  `session-filter`，侧边栏图标因此直接指向本面板；`order: 30` 排在插件、定时任务、上下文之后。
- **路径可控的图标**：开关变化时**注销/重建** `sidebar.panellist` 注册，关掉时不会留下一个空图标位。
- **筛选条落位**：注册在 `sidebar.footer.action`，并强制独占一行
  （`[data-slot="sidebar.footer.action"]` 需要 `display: flex !important`，因为插槽出口带内联
  `display: contents`）。弹层用 `position: fixed` 贴在 chip 上方，因为侧边栏容器会裁掉绝对定位的浮层。
- **数据来源**：`main` slot 提供的标准 props —— `useSessions`、`useWorkspaces`、`useSessionStatus`，
  全部是 `SnapshotSelectorHook`，必须传 selector。
- **筛选弹层**：宽度上限 360px、按可用空间自适应；chip 上另有一层捕获阶段的几何命中兜底，
  即使有透明覆盖层压在上面也能打开。
- **样式**：只用 `--dsw-alias-*` / `--dsw-*` 设计令牌，数值对齐内置列表页
  （960px 内容宽、`clamp(24px,4vw,48px)` 内边距、28px chip、32px 行高、菜单 4px 内衬 +
  `--dsw-elevation-prominent`），类名前缀 `dwsf-`。
- **服务状态为什么要绕一圈**：`status.deepseek.com` 的响应没有任何 CORS 头，bundle 的 Client 半边
  也拿不到 `host.call`（那是动态包的桥），所以由 Host 半边在回环口提供一份缓存副本。feed 支持条件 GET，
  中继每分钟带 `If-None-Match` 轮询一次，上游回 `304` 时直接复用上次解析结果。系统 DNS 返回备案拦截页时，
  中继改用 DNS-over-HTTPS（`1.1.1.1` / `8.8.8.8` / `223.5.5.5`）拿到真实 IP 再带 SNI 请求。
  同一台机器上可能同时存在多个中继（例如另开着一个旧的 `dsh web`），界面按载荷里有没有
  `pending` / `fails` / `lastSuccess` 区分新旧契约，优先选新契约的那个。
- **未读的判定**：状态 Map 里的 `completionUnread`，或 `updatedAt` 比本地记录的"最后查看时间"更新。
  当前打开的会话每次渲染都刷新时间戳，点任意行也算读过，首次见到的会话只建基线
  （所以新装不会满屏未读）。
- **容错**：面板与底部筛选条各包一层错误边界（`PanelBoundary` / `FooterBoundary`），渲染异常时
  分别退化成空状态 / 什么都不渲染，不会让中间栏变白或拖坏侧边栏。

## 验证

`node --check client.js`、`node --check index.js` 与 `npm test`（无头冒烟测试：用迷你 React 骨架渲染真实组件，
驱动 chip、弹层、面板、管理流程与设置页）均通过。装好后在 DSH 的插槽检查里可以看到
`sidebar.footer.action`、`sidebar.panellist` 与 `main` 三处都有 `session-filter`。

Agent 侧工具没有渲染能力，所以 `docs/images/` 里的图片是把插件自身的客户端模块放进普通浏览器页面、
配上真实设计令牌与示例数据渲染后截取的。窗口里的像素级外观值得你扫一眼——布局照抄内置列表页，
但字体渲染因平台而异。

## 许可

MIT —— 见 [LICENSE](LICENSE)。
