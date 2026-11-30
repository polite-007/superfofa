**简体中文** | [English](README.md)

# super-fofa

> 高效的 FOFA API 桌面客户端 —— 查询、主机画像、聚合统计、批量导出、多 Key 管理于一体。

基于 Wails v2 + React + shadcn-ui 构建的跨平台桌面应用，把 FOFA 的能力包装成一个顺手、快速、可视化的本地工具。

## ✨ 特性

- **资产搜索**：多标签页查询、字段预设、历史记录、分页、端口/主机联动、一键转导出，长查询自动等比放大
- **卡片视图**：查询结果支持卡片 / 列表切换，单列宽卡展示资产画像；左侧聚合面板支持协议、域名、标题、国家地区、端口 Top10 下钻与点击筛选
- **查询热搜**：实现获取查询热搜，显示热搜详情，快速获取
- **主机画像**：IPv4 主机画像查询，普通 / 详情双模式，仪表盘式布局（Hero 卡 + KPI + 端口卡片）
- **聚合统计**：基于查询结果按字段聚合，多字段并行统计、TopN 可调、占比与计数一目了然，快速洞察资产分布
- **批量导出**：多语法 / IP / host / domain 输入、字段选择、断点续传、暂停 / 重试、XLSX 输出，导出文件支持默认程序打开与访达 / 资源管理器定位
- **多 Key 管理**：多账号管理、顺序轮询 / 单 Key / 多 Key 随机模式、BaseURL / 代理配置、账号联网检测
- **自动更新**：应用内检查更新，下载 / 校验 / 安装 / 重启全流程可视化
- **跨平台**：macOS（Intel / Apple Silicon）、Windows（x64 / ARM64）、Linux（x64 / ARM64）
- **明暗主题**：手动切换，所有界面自适应
- **离线友好**：本地 SQLite 持久化任务 / 账号 / 配置 / 查询历史

## 📦 下载安装

前往 [Releases](https://github.com/polite-007/superfofa/releases/latest) 下载对应平台的压缩包：

| 平台 | 文件 |
|---|---|
| macOS（Apple Silicon） | `superfofa-macos-arm64.zip` |
| macOS（Intel） | `superfofa-macos-amd64.zip` |
| Windows（x64） | `superfofa-windows-amd64.zip` |
| Windows（ARM64） | `superfofa-windows-arm64.zip` |
| Linux（x64） | `superfofa-linux-amd64.tar.gz` |
| Linux（ARM64） | `superfofa-linux-arm64.tar.gz` |
| 源代码 | `superfofa-source-2.1.tar.gz` / `superfofa-source-2.1.zip` |

**macOS**：解压后把 `superfofa.app` 拖到「应用程序」文件夹。首次打开若被 Gatekeeper 拦截，右键 → 打开 一次即可。

**Windows**：解压后运行 `superfofa.exe`。若被 SmartScreen 拦截，点击「更多信息」→「仍要运行」。

## 🖼 功能预览

> 截图位于 `screenshots/` 目录，可随版本更新替换。

### 资产搜索

多标签页查询、字段预设、历史记录、分页、端口 / 主机 / 导出联动。

![资产搜索](./screenshots/query.png)

### 查询热搜

实现获取查询热搜，显示热搜详情，快速获取

![资产搜索](./screenshots/hot_search.png)

### 主机画像

IPv4 主机画像查询，普通 / 详情双模式，仪表盘式布局。

![主机画像](./screenshots/host.png)

### 聚合统计

基于查询结果按字段聚合，多字段并行统计、TopN 可调、占比与计数一目了然。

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

每个版本的功能与改动见 [Releases](https://github.com/polite-007/superfofa/releases)，应用内标题栏点击「日志」图标也可查看。

## 📄 说明

源码已开源至 [polite-007/superfofa](https://github.com/polite-007/superfofa)；每个 Release 也附带 `superfofa-source-<version>.tar.gz` / `.zip` 源码包。欢迎使用、审阅和反馈，如有建议或问题请通过 [Issues](https://github.com/polite-007/superfofa/issues) 反馈。

## 📄 License

MIT License，详见 [LICENSE](./LICENSE)。

## 🙏 致谢

- [Wails](https://wails.io/) —— Go + Web 的桌面应用框架
- [shadcn-ui](https://ui.shadcn.com/) —— 组件库
- [polite-007/toolbox](https://github.com/polite-007/toolbox) —— FOFA Go SDK
