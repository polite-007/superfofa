// 版本更新日志（markdown 内容，按版本倒序）
// markdown = 中文；markdownEn = 英文。VersionDialog 按当前语言选择。

export type VersionEntry = {
  version: string
  date: string
  markdown: string
  markdownEn: string
}

export const CHANGELOG: VersionEntry[] = [
  {
    version: "v2.5",
    date: "2026-12-31",
    markdown: `
### 导出预估下载量

- 新建导出点击**创建任务**时，会按当前语法和时间范围实时查询预计下载数量。从查询页进入且未修改时间范围时，直接使用查询页的结果总数，不重复请求。
- 粘贴文本和读取文件来源同样支持预估，最多统计前 50 条输入。超过 50 条时会提示数据量可能过大，建议分批导出。

### 导出分页调整

- 导出字段不含 \`body\` 时每页拉取 1000 条，含 \`body\` 时每页 300 条，降低单次请求体积和被限流的概率。
`,
    markdownEn: `
### Export size estimation

- When you select **Create task** in a new export, the estimated download count is queried live using the current syntax and time range. If you came from the Query page and did not change the time range, the Query page total is reused without another request.
- Pasted text and file sources are estimated as well, for up to the first 50 entries. Beyond that, the dialog warns that the task may be too large and suggests splitting it into batches.

### Export pagination

- Exports now fetch 1000 rows per page, or 300 rows per page when \`body\` is selected, reducing request size and rate-limit risk.
`,
  },
  {
    version: "v2.4",
    date: "2026-12-28",
    markdown: `
### 自动更新修复

- 修复校验文件下载失败时误报文件缺失的问题。更新器优先使用 GitHub 返回的 SHA-256，必要时读取 \`checksums.txt\`。安装包校验通过后才会解压。
- 更新弹窗新增**重新检查**。遇到网络故障或 GitHub 请求限流时，可以查看原因并重试。点击**立即更新**会直接下载已通过预检的版本。
- 更新日志按界面语言显示，标题、列表和加粗文字会正确排版。
`,
    markdownEn: `
### Automatic update fixes

- Fixed a misleading “missing checksum” message when the checksum file failed to download. The updater uses GitHub’s SHA-256 digest when available and falls back to \`checksums.txt\`. It verifies the installer before extracting it.
- Select **Check again** to refresh the update status. The dialog now identifies connection failures and GitHub rate limits. **Update now** downloads the version you just checked without another release lookup.
- Release notes now follow your interface language and display formatted headings, lists, and bold text.
`,
  },
  {
    version: "v2.3",
    date: "2026-12-28",
    markdown: `
### 皮肤与立绘

- 点击右上角的调色盘，在**默认、明日香、绫波丽**三款皮肤之间切换。每款皮肤都支持浅色和深色模式。
- 明日香和绫波丽各有 **4 张全身立绘**。点击缩略图即可更换侧栏立绘，配色保持不变。应用会分别记住两位角色的选择。
- 打开**启动时随机**，每次启动都会为该角色换一张与上次不同的立绘。手动选图即可关闭该角色的随机模式。
`,
    markdownEn: `
### Skins and portraits

- Click the palette in the upper-right corner to switch between **Default**, **Asuka**, and **Rei**. All three skins support light and dark modes.
- Asuka and Rei each have **four full-length portraits**. Click a thumbnail to change the sidebar portrait while keeping the same colors. The app remembers your choice for each character.
- Turn on **Shuffle on launch** to see a different portrait each time you start the app. Picking a portrait manually turns off shuffle for that character.
`,
  },
  {
    version: "v2.2",
    date: "2026-12-28",
    markdown: `
### 新增

- 点击右上角的语言按钮即可**切换中英文界面**，应用会记住你的选择。
- 展开查询卡片中的 **Certificate**，可查看颁发者、持有者、序列号和有效期。若接口提供证书原文，可滚动查看并一键复制。

### 优化

- **主机页**默认进入详情模式。顶部显示主机更新时间和查询耗时，端口表支持搜索、分类筛选和排序。点击任意行即可在右侧抽屉查看详情，用上下方向键切换端口。
- **统计页**左侧汇总各字段的分布，选中字段后，右侧显示各项的数量和占比。
- **查询卡片**默认隐藏 JARM 指纹，需要时可在「卡片设置」中勾选 JARM。

### 修复

- 修复打开站点时地址可能重复拼接协议或端口的问题。
- 修复点击「查看正文」弹窗内容时意外打开站点的问题。
`,
    markdownEn: `
### Added

- Use the **language switcher** in the title bar to switch between English and Chinese. The app remembers your choice.
- Expand **Certificate** on a result card to see the issuer, subject, serial number and validity dates. When the API returns the certificate text, you can scroll through it and copy it with one click.

### Improved

- **Host profiles** now open in detail mode. The header shows the last host update and query duration. Search, filter or sort the port table, then select a row to open the right-hand drawer. Use the up and down arrow keys to move between ports.
- The **Statistics** page now shows an overview on the left. Select a field to see counts and percentages on the right.
- **Result cards** hide JARM fingerprints by default. Enable JARM in Card settings to show them.

### Fixed

- Fixed duplicate schemes and ports in site links.
- Fixed clicks inside the response body dialog accidentally opening the site.
`,
  },
  // 2.1 导出文件快捷打开 / 文件管理器定位
  {
    version: "v2.1",
    date: "2026-11-30",
    markdown: `
### 新增

- **导出文件快捷打开**：导出记录中的文件路径升级为导出文件卡片，可直接使用系统默认程序打开 XLSX
- **文件管理器定位**：macOS 在访达中选中文件，Windows 在资源管理器中选中文件，Linux 打开所在目录
- **路径一键复制**：复制完整导出路径，成功后图标即时反馈

### 优化

- 文件卡片展示文件名、格式与目录，目录自动缩写为 \`~\`，信息更紧凑
- 卡片适配浅色 / 深色主题，提供悬停反馈和操作中的加载状态
- 未生成文件时展示占位卡片，提示「导出完成后可在此直接打开」

### 说明

- 打开文件前会校验文件确实位于导出目录且仍然存在；文件被移动或删除时会给出提示
`,
    markdownEn: `
### Added

- **Quick open for export files**: file paths in export records are now export file cards; open XLSX directly with the system default app
- **Reveal in file manager**: macOS reveals the file in Finder, Windows in Explorer, Linux opens the containing folder
- **One-click path copy**: copy the full export path with instant icon feedback

### Improved

- File cards show the file name, format and directory; the home directory is abbreviated to \`~\` for a more compact look
- Cards adapt to light/dark themes with hover feedback and loading states
- A placeholder card appears before the file is generated, hinting "open here once the export finishes"

### Notes

- Before opening a file the app verifies it still exists in the export directory; a notice is shown if it was moved or deleted
`,
  },
  // 2.0 卡片视图 / 聚合面板 / 代码开源
  {
    version: "v2.0",
    date: "2026-10-20",
    markdown: `
### 新增

- **查询卡片视图**：查询页新增卡片/列表切换，卡片采用单列宽卡布局；左侧展示标题、域名、位置、ASN/组织、系统服务、产品、更新时间，右侧展示 Header / Banner / Certificate；Header / Banner 默认显示固定高度预览，内容过长时展开查看
- **左侧聚合面板**：卡片模式新增协议、域名、标题、国家/地区、端口 Top 10 聚合；支持国家/地区下钻、点击追加查询条件、独立加载与失败重试
- **卡片字段配置**：按个人版 / 专业版 / 商业版 / 企业版四级会员权限过滤字段，最多 12 项；默认 11 项（含 TLS 版本），配置持久化
- **正文查看**：商业版及以上且勾选正文时，卡片左下角提供「查看正文」按钮，弹窗展示正文纯文本并支持复制
- **卡片跳转**：点击卡片非交互区域或 host 跳转站点 / 主机画像；host 右侧提供复制和跳转按钮
- **代码开源**：Release 新增源代码压缩包（tar.gz / zip），源码随版本公开

### 优化

- 查询每页条数改为 10 / 20 / 30 / 50，默认 10
- 卡片字号、间距、圆角整体放大；右上角类型、协议、status_code 徽章同步放大
- 左侧聚合栏字号与卡片信息区一致，调整面板顶部留白与分组排版
- status_code 只展示 100–599 的合法 HTTP 状态码，0/非法值不再显示
- Header / Banner 内容区底部与主机画像 / 正文操作行对齐

### 修复

- 修复 host 本身已带端口时重复拼接出 \`ip:port:port\` 的问题
- 修复卡片标题缺失/回退错误、卡片边框发虚、正文块重复展示等问题
`,
    markdownEn: `
### Added

- **Query card view**: toggle between card and list views on the Query page; cards use a single-column wide layout with title, domain, location, ASN/org, OS/server, product and update time on the left, and Header / Banner / Certificate on the right; Header / Banner show a fixed-height preview and expand for long content
- **Left aggregation panel**: card mode adds Top 10 aggregations for protocol, domain, title, country/region and port; supports country/region drill-down, click to add a query condition, independent loading and retry
- **Card field settings**: fields are filtered by the Personal / Professional / Business / Enterprise membership tiers, up to 12; 11 by default (including TLS version), persisted
- **Body viewer**: for Business and above with the body field selected, a "View body" button at the bottom-left opens a dialog with the plain-text body and copy support
- **Card jump**: clicking a non-interactive area of the card or the host jumps to the site / host profile; copy and jump buttons sit next to the host
- **Open source**: releases now include source archives (tar.gz / zip), published with each version

### Improved

- Page size options are now 10 / 20 / 30 / 50, default 10
- Larger card typography, spacing and radii; the type, protocol and status_code badges in the top-right scale up too
- Facet panel typography matches the card info area; adjusted panel top padding and group layout
- status_code only shows valid HTTP codes 100–599; 0/invalid values are hidden
- Header / Banner content bottoms align with the host profile / body action row

### Fixed

- Fixed duplicate port concatenation (\`ip:port:port\`) when the host already included a port
- Fixed missing/fallback card titles, blurry card borders, duplicated body blocks and other issues
`,
  },
  // 1.5 自动更新 / FOFA Token 配置 / 热搜与主机链接修复
  {
    version: "v1.5",
    date: "2026-08-23",
    markdown: `
### 新增

- **应用内自动更新**：标题栏「检查更新」支持自动检测新版本，下载、校验、安装、重启全流程可视（进度百分比 / 已下载大小），后台静默检查发现新版本时弹提示；关闭按钮改为安全退出，避免误杀更新任务
- **FOFA Token 配置**：系统配置新增 FOFA Web Token 存储与状态展示（JWT 格式校验、过期时间解析），供后续 Web 接口能力使用
- **Linux 发布**：CI 新增 linux/amd64、linux/arm64 构建产物（含独立 updater）

### 修复

- **热搜跳转语法**：点击热搜改用 \`app="名称"\` 语法搜索，不再使用不可读的 \`fid="xxx"\`，历史记录同步保存可读语法
- **主机链接协议**：查询结果点击主机在默认浏览器打开时默认使用 http，仅当协议字段明确为 https 时才用 https
`,
    markdownEn: `
### Added

- **In-app auto-update**: "Check for updates" in the title bar detects new versions automatically, with a visible download, verify, install and restart flow (progress % / downloaded size); a background silent check shows a notice when a new version is found; the close button now quits safely to avoid killing an update task
- **FOFA Token config**: system settings add FOFA Web Token storage and status (JWT format validation, expiry parsing) for upcoming web API features
- **Linux releases**: CI adds linux/amd64 and linux/arm64 artifacts (including a standalone updater)

### Fixed

- **Trending search syntax**: clicking a trending search now uses \`app="name"\` instead of the unreadable \`fid="xxx"\`; history stores the readable syntax
- **Host link protocol**: clicking a host in the results opens http by default, and only uses https when the protocol field is explicitly https
`,
  },
  // 1.4 字段补全 / 图标渲染 / 聚合下钻 / 导出预检回溯
  {
    version: "v1.4",
    date: "2026-07-04",
    markdown: `
### 新增

- **查询字段补全**：按 FOFA 字段分级补全至 51 个（免费/个人/专业/商业/企业），新增国家代码、经纬度、证书组织/序列号/根域名、证书有效性、响应头/Banner Hash、产品分类、CNAME 域名、图标、结构化信息等列，字段选择弹窗按等级标注 tier
- **图标真实渲染**：查询页 \`icon\` 字段由 base64 文本渲染为真实图标缩略图，自动识别 PNG/JPEG/GIF/BMP/ICO 格式，悬停展示原始内容并可复制
- **聚合 country 下钻**：聚合查询 \`country\` 字段支持 FOFA 返回的区域/城市下钻子聚合（toolbox 对 country→countries 映射），卡片每行可展开查看该国家的区域分布

### 优化

- **导出文件名可配置**：导出任务名即导出文件名主体，输入框实时预览最终文件名（自动追加时间戳防覆盖）
- **导出记录回溯预检**：导出记录展开后展示任务输入（输入文本最多 3 行、来源文件、字段列表），方便翻阅回忆任务输入
- **邮箱改为可选**：新增 FOFA 账号时邮箱非必填，未填邮箱的账号在单 key 选择列表、账号卡片、删除/编辑对话框中以 \`Key·前8位\` 兜底显示

### 调整

- 查询结果默认每页条数由 50 调回 20
`,
    markdownEn: `
### Added

- **Field completion**: FOFA fields expanded to 51 across tiers (Free/Personal/Professional/Business/Enterprise), adding country code, coordinates, cert organization/serial/root domain, cert validity, header/Banner hash, product category, CNAME domain, icon, struct info and more; the field picker labels each tier
- **Real icon rendering**: the \`icon\` field renders base64 text as a real thumbnail, auto-detecting PNG/JPEG/GIF/BMP/ICO; hover shows the raw content with copy support
- **Country drill-down**: the \`country\` aggregation supports FOFA's region/city sub-aggregations (toolbox country→countries mapping); each card row can expand to show that country's region distribution

### Improved

- **Configurable export filename**: the export task name is the file name stem, with a live preview of the final name (timestamp appended to avoid overwrites)
- **Export record precheck lookup**: expanded export records show the task input (up to 3 lines of text, source file, field list) for easy reference
- **Email now optional**: email is no longer required when adding a FOFA account; accounts without an email fall back to \`Key·first 8 chars\` in the single-key list, account cards and delete/edit dialogs

### Changed

- Default results per page changed back from 50 to 20
`,
  },
  // 1.3 新增查询热搜
  {
    version: "v1.3",
    date: "2026-07-03",
    markdown: `
### 新增

- **查询热搜**：查询页新增热搜功能，展示FOFA热搜榜，点击热搜可以自动填充查询框并执行搜索
`,
    markdownEn: `
### Added

- **Trending searches**: the Query page adds a trending panel showing FOFA's hot searches; clicking one fills the query box and runs the search
`,
  },
  {
    version: "v1.2",
    date: "2026-07-03",
    markdown: `
### 新增

- **历史记录 SQLite 持久化**：查询页、统计聚合页历史记录由前端 localStorage 迁移到后端 SQLite（\`fofa_query_history\` 表，kind 区分来源），与主机页历史统一落在 \`~/.superfofa/super-fofa.db\`，彻底取消 localStorage 历史存储
- **导出预计数量**：从查询页跳转导出时，预检确认对话框展示「预计下载数量」（取自查询页结果总数）

### 修复

- **结果工具条溢出**：查询结果工具条在窄窗口下「导出 / 刷新」按钮被挤出可视区，改为两行堆叠布局，自动换行不再溢出
- **空态搜索框布局**：查询/统计空态页面在短窗口或历史记录较多时出现外层滚动条、占位文字被顶出可视区，改为「搜索区固定 + 历史区独立滚动」布局，搜索框始终可见
`,
    markdownEn: `
### Added

- **SQLite-persisted history**: query and stats history moved from frontend localStorage to backend SQLite (\`fofa_query_history\` table, kind separates sources), unified with host history in \`~/.superfofa/super-fofa.db\`; localStorage history storage removed
- **Export estimate**: when jumping to export from the Query page, the precheck dialog shows the "estimated download count" (from the query result total)

### Fixed

- **Toolbar overflow**: in narrow windows the "Export / Refresh" buttons were pushed out of view; the toolbar now stacks in two rows and wraps instead of overflowing
- **Empty-state search layout**: the query/stats empty state showed an outer scrollbar and pushed the placeholder out of view on short windows or with many history items; the search area is now fixed and the history area scrolls independently, keeping the search box visible
`,
  },
  {
    version: "v1.1",
    date: "2026-07-03",
    markdown: `
### 新增

- **检查更新**：标题栏新增检查更新入口，对比 GitHub 最新 release，发现新版本提示下载对应平台安装包
- **多 Key 随机**：多 key 模式由「固定取第一个」改为从有效账号池随机选取，分散请求压力
- **查询框等比放大**：长查询自动换行变高，宽度上限随内容动态放大，Enter 搜索 / Shift+Enter 换行

### 优化

- 聚合统计、多 Key 随机等说明文案同步更新
- README 补充聚合统计能力说明
`,
    markdownEn: `
### Added

- **Check for updates**: a title bar entry compares against the latest GitHub release and prompts to download the platform installer when a new version is found
- **Random multi-key**: multi-key mode now picks randomly from the valid account pool instead of always the first, spreading the load
- **Proportional query box**: long queries wrap and grow taller, with the width cap scaling with content; Enter to search / Shift+Enter for a new line

### Improved

- Updated copy for aggregations, random multi-key, etc.
- README now documents the aggregation feature
`,
  },
  {
    version: "v1.0",
    date: "2026-07-02",
    markdown: `
### 新增

- **查询页**：FOFA 资产搜索，支持多标签页、字段预设、历史记录、端口/主机联动、导出跳转
- **主机页**：IPv4 主机画像查询，普通/详情双模式，画像仪表盘布局（Hero 卡 + KPI 数字卡 + 端口卡列表）
- **聚合页**：字段聚合统计（骨架占位，功能待实现）
- **导出页**：批量导出任务，支持语法/IP/host/domain 输入、字段选择、断点续传、暂停/恢复/重试
- **配置页**：多 FOFA 账号管理、key 使用模式（顺序/单key/多key）、BaseURL/代理配置、账号联网检测
`,
    markdownEn: `
### Added

- **Query page**: FOFA asset search with multiple tabs, field presets, history, port/host linking and export jump
- **Host page**: IPv4 host profile query with standard/detail modes and a dashboard layout (hero card + KPI cards + port cards)
- **Aggregate page**: field aggregation (skeleton placeholder, coming soon)
- **Export page**: bulk export tasks with syntax/IP/host/domain input, field selection, resumable downloads, pause/resume/retry
- **Settings page**: multi-account FOFA management, key usage modes (round-robin/single/multi), BaseURL/proxy config and online account checks
`,
  },
]
