# ArchLayers

**Turn technical documents into editable architecture diagrams.** An Agent Skill for Codex and other [Agent Skills](https://agentskills.io) clients. Describe a system in English or Chinese, or point the agent at a Markdown document.

[简体中文](README.zh-CN.md) · [Install](#install) · [All five examples](#gallery) · [Input reference](skills/archlayers/references/input.md) · [Contributing](CONTRIBUTING.md) · [MIT](LICENSE)

> Draw our retail platform in five layers. Group purchasing, inventory and logistics under business services. Put governance on the right and the replenishment process along the bottom.

![Retail supply chain with five colored layers and a governance panel](examples/en/layered/architecture.png)

[Original brief](examples/en/layered/brief.md) · [Editable draw.io](examples/en/layered/architecture.drawio) · [SVG](examples/en/layered/architecture.svg) · [JSON](examples/en/layered/architecture.json) · [Offline HTML](examples/en/layered/architecture.html)

The agent reads the source and writes a small JSON document. ArchLayers lays out bounded groups, measures text, routes service calls, and renders locally. No separate image generation key or hosted diagram service is required. Your agent's normal data handling still applies to the input you give it.

## Install

Use **Node.js 20+** and npm. For PNG, install Chrome or Chromium. To render Chinese, install a Chinese font such as Noto Sans CJK SC on Linux.

```sh
npx skills add wei-yuming/archlayers-skill --skill archlayers -a codex
```

Open a new agent session in that project. The skill runs `npm ci` in its own directory on first use if the dependencies are missing. An internet connection is needed to download dependencies. The renderer works offline afterwards.

Try a prompt like this one.

> Use $archlayers to map the services in docs/design.md. Show HTTP calls with solid arrows and queue events with dashed arrows. Export all five formats to diagrams/review-1.

For manual installation, copy [skills/archlayers](skills/archlayers) into your client's skills directory. Install the dependencies inside that copy with `npm ci --ignore-scripts --no-audit --no-fund`.

## Gallery

Each folder contains a written brief, the input spec and all five deliverables. The image links open the example folders.

| Layout | What it shows |
| --- | --- |
| [Layered](examples/en/layered) | Color-coded layers, nested modules, a shared interface, governance and the order fulfillment sequence |
| [Topology](examples/en/topology) | Service groups, synchronous calls, asynchronous consumers, database replication and CI/CD |
| [Enterprise](examples/en/enterprise) | A compact capability matrix for a manufacturing data platform |
| [Business](examples/en/business) | Project stages and common capabilities from intake to handoff |
| [Cloud](examples/en/cloud) | Access, tenant services, resource pools, operations and security |

### Service topology

Name the bottom row with `flowLabel`. The storefront example uses `"CI/CD"` for its release pipeline. For an order journey, use a label such as `"Fulfillment"`. An English topology without a label defaults to “Flow”.

[![Storefront, gateway, service clusters and event consumers](examples/en/topology/architecture.png)](examples/en/topology)

### Cloud platform

[![Multi-tenant platform with user, operations and security panels](examples/en/cloud/architecture.png)](examples/en/cloud)

<details>
<summary>Enterprise capability matrix and business process</summary>

[![Enterprise data capabilities](examples/en/enterprise/architecture.png)](examples/en/enterprise)

[![Project lifecycle](examples/en/business/architecture.png)](examples/en/business)

</details>

## Render a sample without an agent

Run these commands from the directory where you keep repositories.

```sh
git clone https://github.com/wei-yuming/archlayers-skill.git
cd archlayers-skill
npm ci --prefix skills/archlayers --ignore-scripts --no-audit --no-fund
node skills/archlayers/scripts/render.mjs examples/en/cloud/input.json --out out/cloud
```

Open `out/cloud/architecture.html` locally to pan, zoom, fit the diagram and save the SVG. Download the HTML file before opening it from GitHub. The five output files share a base name.

| File | Use |
| --- | --- |
| `architecture.svg` | Embed a self-contained vector diagram in a README or design doc. |
| `architecture.png` | Paste a 2× raster image into slides, wikis or documents. |
| `architecture.html` | Explore the diagram offline with mouse, touch or keyboard. |
| `architecture.json` | Ask the agent to revise the source, preserving node IDs and links. |
| `architecture.drawio` | Move and rename components in draw.io. Topology edges follow their endpoints. |

### Make a revision

> Use $archlayers to revise out/cloud/architecture.json. Add a second region to the infrastructure layer. Save the revised diagram to out/cloud-v2.

The JSON stays authoritative for agent revisions. Direct edits in draw.io remain in that file. They are not merged back automatically. Outputs are protected from replacement unless you pass `--force`. Keep manual edits in a separate copy.

### Command options

```sh
node skills/archlayers/scripts/render.mjs --version
node skills/archlayers/scripts/render.mjs examples/en/topology/input.json --check
node skills/archlayers/scripts/render.mjs examples/en/enterprise/input.json --out out/matrix --formats svg,drawio,json,html
node skills/archlayers/scripts/render.mjs examples/en/layered/input.json --template enterprise --out out/alternate
```

- The CLI accepts [JSON](skills/archlayers/references/input.md). Prose interpretation is provided by the host agent. Automatic selection uses the model structure, process markers and title keywords. Topology needs explicit groups and links.
- Set `ARCHLAYERS_CHROME` to your browser executable if Chrome is not detected. Alternatively, inside `skills/archlayers` run `npx playwright-core install chromium`. Excluding PNG skips the browser and uses estimated text widths. Very dense graphs may still need splitting or manual adjustment.
- Choose a new output directory for each revision. The example builder below intentionally regenerates checked-in sample files.

## Development

```sh
node --test tests/*.test.mjs
ARCHLAYERS_BROWSER_TEST=1 node --test tests/*.test.mjs
node examples/build.mjs
```

The last command rebuilds the five examples in both languages. See the [contribution guide](CONTRIBUTING.md) for setup and test instructions.

If an export fails or a label overlaps, [report a problem](https://github.com/wei-yuming/archlayers-skill/issues/new?template=bug_report.md) with a minimal example that uses fictional names. Remove confidential details from inputs and screenshots.

[ArchLayers v1.0.1](CHANGELOG.md) is distributed under [MIT](LICENSE). The [Lucide](https://lucide.dev/) icons include work from Feather. See [icon license notices](skills/archlayers/ICON-LICENSE.txt).
