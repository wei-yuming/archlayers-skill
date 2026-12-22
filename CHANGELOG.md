# ArchLayers changes

## 1.0.1

- Fixed a silent CLI exit when Node.js started ArchLayers through a symbolic link. The same command now checks the input, reports missing files and writes exports from either path.
- Topology diagrams with a bottom row and no `flowLabel` now use “流程” for a Chinese title and “Flow” otherwise. To keep the previous heading on a deployment pipeline, set `"flowLabel": "CI/CD"`. Both storefront examples do this explicitly.
- Added `node skills/archlayers/scripts/render.mjs --version`. The CLI reads the installed package version.
- Added [English examples](examples/en) alongside the Chinese originals. The browser tests exercise all five formats across both languages.
- Added a [bilingual contribution guide](CONTRIBUTING.md) and a [bug report template](.github/ISSUE_TEMPLATE/bug_report.md).

## 1.0.0

Initial release with five layouts, local rendering, editable draw.io diagrams, JSON, SVG, PNG and standalone HTML.

[Compare 1.0.0 and 1.0.1](https://github.com/wei-yuming/archlayers-skill/compare/v1.0.0...v1.0.1)
