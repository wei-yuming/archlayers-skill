# ArchLayers

**把技术方案变成可编辑的架构图。** 在 Codex 或其他支持 [Agent Skills](https://agentskills.io) 的工具中，贴入项目说明或提供 Markdown 文档，AI 会选择版式、梳理组件并生成图。

[English](README.md) · [安装](#安装) · [五套示例](#五套示例) · [JSON 格式说明](skills/archlayers/references/input.md) · [贡献指南](CONTRIBUTING.md#中文) · [MIT 许可证](LICENSE)

> 请把连锁零售平台画成五层架构图。采购、库存、运输按业务域分组，右边放治理能力，底部画出从门店申请到配送签收的过程。

![数字供应链平台分层架构](examples/layered/architecture.png)

[完整需求](examples/layered/brief.md) · [Draw.io 源文件](examples/layered/architecture.drawio) · [SVG](examples/layered/architecture.svg) · [JSON](examples/layered/architecture.json) · [离线 HTML](examples/layered/architecture.html)

AI 从原文提取系统结构，写入 JSON。本地脚本负责图标、文字测量、布局、连线和文件导出，无需额外购买绘图 API。输入给 AI 的资料仍遵循所用智能体的数据处理规则。

## 安装

准备 Node.js 20 或更高版本和 npm。需要 PNG 时请安装 Chrome 或 Chromium。Linux 上请安装中文字体，例如 Noto Sans CJK SC。

在目标项目中运行以下命令。

```sh
npx skills add wei-yuming/archlayers-skill --skill archlayers -a codex
```

在该项目开启新会话。首次使用时，智能体会按 Skill 说明在技能目录中运行 `npm ci` 安装缺少的依赖。安装需要联网，之后渲染过程可离线完成。

也可以手动把 [skills/archlayers](skills/archlayers) 目录复制到客户端的技能目录中，在复制后的目录里执行 `npm ci --ignore-scripts --no-audit --no-fund`。

### 试一试

> 使用 $archlayers 阅读 docs/design.md，画一张放在技术方案中的架构图。按原文标明服务调用，异步消息用虚线。将所有格式保存到 diagrams/review-1。

## 五套示例

每个示例目录都包含中文需求、输入 JSON 和五份输出文件。点击预览图进入目录。

| 模板 | 场景 |
| --- | --- |
| [彩色分层架构](examples/layered) | 数字供应链平台。五层模块、统一接入、治理侧栏和履约流程 |
| [微服务拓扑](examples/topology) | 商城。同步调用、异步通知、主从复制与 CI/CD |
| [企业技术架构](examples/enterprise) | 制造业数据平台。业务域、计算存储、采集和运维能力矩阵 |
| [业务平台架构](examples/business) | 工程项目全周期。阶段推进、共享能力和系统对接 |
| [云平台架构](examples/cloud) | 多租户园区。接入、资源池、平台服务、运维和安全 |

### 微服务拓扑

用 `flowLabel` 指定底部流程的标题。商城示例用 `"CI/CD"` 展示构建和部署。如果改画订单从下单到签收的过程，可填 `"订单履约"`。中文拓扑图省略此字段时默认显示“流程”。

[![商城微服务拓扑](examples/topology/architecture.png)](examples/topology)

### 云平台架构

[![多租户云平台架构](examples/cloud/architecture.png)](examples/cloud)

<details>
<summary>展开企业技术架构与业务平台架构</summary>

[![企业数据平台技术架构](examples/enterprise/architecture.png)](examples/enterprise)

[![工程项目全周期业务架构](examples/business/architecture.png)](examples/business)

</details>

## 不用 AI 也能复现示例

```sh
git clone https://github.com/wei-yuming/archlayers-skill.git
cd archlayers-skill
npm ci --prefix skills/archlayers --ignore-scripts --no-audit --no-fund
node skills/archlayers/scripts/render.mjs examples/cloud/input.json --out out/cloud
```

打开 `out/cloud/architecture.html`，可以拖动、缩放、恢复全图和保存 SVG。在 GitHub 查看 HTML 时请先下载，再用浏览器打开。

| 输出 | 适合做什么 |
| --- | --- |
| `architecture.svg` | 在技术文档和 README 中嵌入矢量图，图标随文件保存 |
| `architecture.png` | 两倍分辨率图片，适合 Word、飞书、PPT |
| `architecture.html` | 离线浏览，支持鼠标、触控和键盘 |
| `architecture.json` | 交给 AI 继续增删节点、改名或调整关系 |
| `architecture.drawio` | 在 Draw.io 中拖动组件、修改文字。拓扑连线跟随节点移动 |

### 如何改图

> 用 $archlayers 修改 out/cloud/architecture.json，在基础设施层增加一个异地资源池，把新版保存到 out/cloud-v2。

AI 按 JSON 重新出图。Draw.io 中的手动调整只保存在该文件里，不会自动合并回 JSON。建议另存手改副本，每次生成都指定新目录。默认遇到同名输出时会停止，只有显式指定 `--force` 才覆盖。

### 命令行选项

```sh
node skills/archlayers/scripts/render.mjs --version
node skills/archlayers/scripts/render.mjs examples/topology/input.json --check
node skills/archlayers/scripts/render.mjs examples/enterprise/input.json --out out/matrix --formats svg,drawio,json,html
node skills/archlayers/scripts/render.mjs examples/layered/input.json --template enterprise --out out/alternate
```

- 命令行读取 [JSON](skills/archlayers/references/input.md)。智能体负责理解自然语言。省略模板时，脚本会根据数据结构、流程标记和标题关键词选择模板。微服务拓扑需要明确的服务分组和连接关系。
- 如果找不到 Chrome，可设置 `ARCHLAYERS_CHROME` 指向浏览器可执行文件，也可在 `skills/archlayers` 目录执行 `npx playwright-core install chromium`。排除 PNG 后可跳过浏览器，字宽改用估算值。复杂拓扑可能需要拆图或手动微调。

## 开发与验证

```sh
node --test tests/*.test.mjs
ARCHLAYERS_BROWSER_TEST=1 node --test tests/*.test.mjs
node examples/build.mjs
```

最后一条命令会重新生成五个场景的中英文示例。环境准备和测试步骤见[贡献指南](CONTRIBUTING.md#中文)。

遇到导出失败或标签重叠时，可用虚构名称构造最小示例并[反馈问题](https://github.com/wei-yuming/archlayers-skill/issues/new?template=bug_report.md)。请先移除输入和截图中的敏感信息。

[ArchLayers v1.0.1](CHANGELOG.md) 使用 [MIT 许可证](LICENSE)。[Lucide 图标](https://lucide.dev/) 包括源自 Feather 的作品，详见[图标许可声明](skills/archlayers/ICON-LICENSE.txt)。
