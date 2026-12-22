# Contributing to ArchLayers

[中文](#中文) · [Report a problem](https://github.com/wei-yuming/archlayers-skill/issues/new?template=bug_report.md)

## Reproduce a problem

Search [existing issues](https://github.com/wei-yuming/archlayers-skill/issues) first. If you find a match, add any new evidence there. Reports in English or Chinese are welcome.

Start with a [sample diagram](examples/en) or a small [JSON input](skills/archlayers/references/input.md). Remove unrelated nodes and replace real names with fictional ones. For text wrapping issues, keep the same language and roughly the same label lengths. Rerun the original command with the same formats and a fresh output directory.

Include the command, expected and actual results, ArchLayers version, OS and Node.js version. For layout issues, include the browser or viewer, fonts and a cropped screenshot if safe. Remove private names, paths, credentials and company data from all files, logs and screenshots before posting.

## Verify a change

Use Node.js 20+ and npm. Run these commands at the repository root.

```sh
npm ci --prefix skills/archlayers --ignore-scripts --no-audit --no-fund
node skills/archlayers/scripts/render.mjs --version
node skills/archlayers/scripts/render.mjs examples/en/topology/input.json --check
node --test tests/*.test.mjs
```

For layout and export changes, also run the browser tests with Chrome or Chromium and a Chinese font such as Noto Sans CJK SC.

```sh
ARCHLAYERS_BROWSER_TEST=1 node --test tests/*.test.mjs
```

## Open a pull request

Keep each PR focused. Link any related issue, explain the change and list the checks you ran. Include a regression test for a bug fix and before-and-after images for visible changes. If updating the gallery, check both languages. `node examples/build.mjs` rewrites all tracked sample outputs, so review the diff and include only intentional changes.

## 中文

### 反馈问题

先搜索[已有问题](https://github.com/wei-yuming/archlayers-skill/issues)。如果遇到相同的问题，可以在原帖补充新线索。也可以用中文或英文[提交新问题](https://github.com/wei-yuming/archlayers-skill/issues/new?template=bug_report.md)。

从[中文示例](examples)或一份精简的 [JSON 输入](skills/archlayers/references/input.md)开始，删去无关节点，用虚构名称替换真实名称。如果是文字换行问题，请保留原来的语言和相近的字数。使用原命令和相同的导出格式，换一个新目录确认问题仍能复现。

请提供命令、预期和实际结果、ArchLayers 版本、操作系统和 Node.js 版本。排版问题请补充浏览器或查看器、字体，方便时附上局部截图。公开前请检查文件、日志和截图，移除真实姓名、私人路径、凭据和公司内部信息。

### 验证改动

使用 Node.js 20 或以上版本和 npm，在仓库根目录执行以下命令。

```sh
npm ci --prefix skills/archlayers --ignore-scripts --no-audit --no-fund
node skills/archlayers/scripts/render.mjs --version
node skills/archlayers/scripts/render.mjs examples/topology/input.json --check
node --test tests/*.test.mjs
```

如果改动涉及排版或导出，请准备 Chrome 或 Chromium 和中文字体（如 Noto Sans CJK SC），再运行浏览器测试。

```sh
ARCHLAYERS_BROWSER_TEST=1 node --test tests/*.test.mjs
```

### 提交 PR

每个 PR 聚焦一件事。请关联已有问题（如有），说明改动和已运行的检查。修复缺陷时请补充回归测试，涉及视觉变化时请附上前后对比图。更新示例时请核对中英文两个版本。`node examples/build.mjs` 会重写全部示例输出，请检查差异，只提交预期的改动。
