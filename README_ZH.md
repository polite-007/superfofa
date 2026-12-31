**简体中文** | [English](README.md)

# super-fofa

> 高效的 FOFA API 桌面客户端 —— 查询、主机画像、聚合统计、批量导出、多 Key 管理于一体。

基于 Wails v2 + React + shadcn-ui 构建的跨平台桌面应用，把 FOFA 的能力包装成一个顺手、快速、可视化的本地工具。

## ✨ 特性

- **资产搜索** — 多标签页查询、字段预设、历史记录、分页、端口/主机联动、一键转导出，长查询自动等比放大
- **卡片视图** — 查询结果可在列表和卡片间切换。左侧面板展示各字段的 Top 10，支持按国家或地区下钻和点击筛选
- **证书详情** — 展开 Certificate 可查看颁发者、持有者、序列号和有效期，并复制接口返回的证书原文。JARM 指纹默认隐藏，可在「卡片设置」中开启
- **查询热搜** — 实现获取查询热搜，显示热搜详情，快速获取
- **主机画像** — IPv4 查询默认进入「详情」模式，显示主机更新时间和全宽端口表，也可切换到「普通」模式查看汇总
- **聚合统计** — 双栏显示字段分布总览和所选字段的详情，支持多字段并行统计和自定义 Top N
- **批量导出** — 多语法 / IP / host / domain 输入、字段选择、断点续传、暂停 / 重试、XLSX 输出，导出文件支持默认程序打开与访达 / 资源管理器定位
- **多 Key 管理** — 多账号管理、顺序轮询 / 单 Key / 多 Key 随机模式、BaseURL / 代理配置、账号联网检测
- **自动更新** — 应用内检查更新，下载 / 校验 / 安装 / 重启全流程可视化
- **跨平台** — macOS（Intel / Apple Silicon）、Windows（x64 / ARM64）、Linux（x64 / ARM64）
- **界面语言** — 点击右上角的语言按钮切换简体中文和英语，应用会记住上次选择
- **皮肤与立绘** — 默认、明日香和绫波丽三款皮肤均支持浅色和深色模式。两位角色各有 4 张立绘，可分别固定或在启动时随机切换
- **离线友好** — 本地 SQLite 持久化任务 / 账号 / 配置 / 查询历史

## 📦 下载安装

前往 [Releases](https://github.com/polite-007/superfofa/releases/latest) 下载对应平台的压缩包。

| 平台 | 文件 |
|---|---|
| macOS（Apple Silicon） | `superfofa-macos-arm64.zip` |
| macOS（Intel） | `superfofa-macos-amd64.zip` |
| Windows（x64） | `superfofa-windows-amd64.zip` |
| Windows（ARM64） | `superfofa-windows-arm64.zip` |
| Linux（x64） | `superfofa-linux-amd64.tar.gz` |
| Linux（ARM64） | `superfofa-linux-arm64.tar.gz` |
| 源代码 | `superfofa-source-2.5.tar.gz` / `superfofa-source-2.5.zip` |

**macOS**：解压后把 `superfofa.app` 拖到「应用程序」文件夹。首次打开若被 Gatekeeper 拦截，右键 → 打开 一次即可。

**Windows**：解压后运行 `superfofa.exe`。若被 SmartScreen 拦截，点击「更多信息」→「仍要运行」。

## 🖼 功能预览

> 截图位于 `screenshots/` 目录，可随版本更新替换。

### 资产搜索

卡片标题保留 HTTPS 前缀，省略 HTTP 前缀。点击标题旁的复制按钮可获得包含协议的完整网站地址。

![资产搜索](./screenshots/query.png)

### 皮肤与立绘

点击右上角的调色盘选择皮肤。选中明日香或绫波丽后，点击缩略图更换侧栏立绘，也可以打开「启动时随机」。应用会分别记住两位角色的设置。

![皮肤选择面板与明日香立绘](./screenshots/skins.png)

### 查询热搜

实现获取查询热搜，显示热搜详情，快速获取

![资产搜索](./screenshots/hot_search.png)

### 主机画像

可按端口、协议或产品搜索，也可按分类筛选。点击端口行，在右侧抽屉查看产品指纹或切换到上一个、下一个端口。

![主机画像](./screenshots/host.png)

### 聚合统计

在左侧选择字段，右侧显示各项的计数和占比。窗口较窄时，总览和详情上下排列。

![聚合统计](./screenshots/stats.png)

### 批量导出

多输入源、字段选择、断点续传、暂停 / 恢复 / 重试，XLSX 输出。

![批量导出-任务列表](./screenshots/export_1.png)

![批量导出-新建任务](./screenshots/export_2.png)

### 多 Key 管理

多账号管理、顺序 / 单 Key / 多 Key 模式、代理配置、联网检测。

![多 Key 管理](./screenshots/config.png)

## 🚀 快速开始

1. 打开应用，进入「配置」页
2. 点击「新增账号」，填入 FOFA Email + API Key，点击「检测」确认可用
3. 回到「查询」页，输入 FOFA 语法开始搜索
4. 在结果中点击 IP 跳转主机画像，或点击「导出」批量拉取数据

> 没有可用账号时，查询会自动跳转到配置页引导你添加。

## 🛠 技术栈

- **前端**：React 18 + TypeScript + shadcn-ui + Tailwind CSS v4
- **后端**：Go 1.25 + Wails v2
- **FOFA SDK**：[github.com/polite-007/toolbox/fofa](https://github.com/polite-007/toolbox)
- **存储**：SQLite（账号 / 配置 / 导出任务）+ localStorage（查询历史）

## 💡 使用提示

- 详情模式（主机画像 `detail=true`）响应缓慢，常超时，请耐心等待
- 多 Key 随机模式从有效账号池中随机选取，分散请求压力，适合大数据量场景
- 查询语法与 FOFA 官方一致，支持 `&&`、`||`、字段过滤等

## 📝 更新日志

可在 [Releases](https://github.com/polite-007/superfofa/releases) 查看各版本的改动，或点击应用标题栏的「版本更新日志」图标查看中英文日志。

## 📄 说明

源码已开源至 [polite-007/superfofa](https://github.com/polite-007/superfofa)；每个 Release 也附带 `superfofa-source-<version>.tar.gz` / `.zip` 源码包。欢迎使用、审阅和反馈，如有建议或问题请通过 [Issues](https://github.com/polite-007/superfofa/issues) 反馈。

## 📄 License

MIT License，详见 [LICENSE](./LICENSE)。

## 🙏 致谢

- [Wails](https://wails.io/) —— Go + Web 的桌面应用框架
- [shadcn-ui](https://ui.shadcn.com/) —— 组件库
- [polite-007/toolbox](https://github.com/polite-007/toolbox) —— FOFA Go SDK
