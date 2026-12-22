# Diagram input

Use UTF-8 JSON. Keys are case-sensitive. Labels can be in any language.

## Layers

```json
{
  "title": "Retail platform",
  "template": "layered",
  "layers": [
    {
      "name": "Applications",
      "groups": [{"items": ["Customer portal", "Store console"]}],
      "bar": "HTTPS · API gateway",
      "arrow": "down"
    },
    {
      "name": "Services",
      "icon": "boxes",
      "groups": [
        {"name": "Orders", "items": ["Checkout", "Returns"]},
        {"name": "Stock", "items": [{"name": "Inventory", "icon": "warehouse", "note": "Reservations"}]}
      ]
    }
  ],
  "right": [{"name": "Operations", "items": ["Monitoring", "Audit"]}],
  "flowLabel": "Checkout",
  "flow": ["Cart", "Reserve stock", "Payment"]
}
```

- `title` is required. Optional `subtitle`, `template`, `flow`, `flowLabel`. Templates are `layered`, `enterprise`, `cloud`, `business` and `topology`. Use `auto` or omit the template for structural and keyword selection. A specific value overrides the heuristic.
- Use 1–12 layers (top to bottom), 1–6 groups per layer (left to right), 1–24 items per group. A group heading `name` is optional. `columns` (1–10) caps items per row. The layout may use fewer columns for readability.
- Each layer needs a `name` and `groups`. Optional `icon`, shared text `bar`, and `process: true` for a sequence of groups. An `arrow` joins the layer to the next layer below. `down` points toward the lower layer, `up` toward the current one. Omit on the bottom layer.
- Optional `left` is one panel, `right` is an array of 1–4 panels. Each panel has `name` and 1–12 `items`. Use panels for audiences, cross-cutting services or governance. Leave them out if the material doesn't mention these.
- Any item may be a plain string or an object with `name` and optional `icon`, `note` and `id`. Icons use [Lucide names](https://lucide.dev/icons/), such as `database`, `server`, `network` and `shield-check`. Omit to infer from the label. Compact matrix cells use text only.
- `flow` is an optional ordered sequence of 1–10 items at the bottom of any view. Choose a `flowLabel` such as "Data flow", "CI/CD" or "履约流程". Only use it for a real sequence.
- Use short single-line strings. Long names wrap. Keep names under 100 characters, layer and sidebar titles under 48, group names under 64, notes and subtitles under 160. Split large architectures into cohesive views.

## Topology

```json
{
  "title": "订单事件",
  "groups": [
    {"name": "交易", "items": [{"id": "orders", "name": "订单服务"}]},
    {"name": "消息", "items": [{"id": "events", "name": "Kafka", "icon": "messages-square"}]},
    {"name": "消费端", "items": [{"id": "notify", "name": "通知服务", "icon": "mail"}]}
  ],
  "links": [
    {"from": "orders", "to": "events", "label": "发布", "dashed": true},
    {"from": "events", "to": "notify", "label": "投递", "dashed": true}
  ]
}
```

- Replace `layers` and sidebars with 1–18 top-level `groups`. Each group needs a name and 1–16 items with unique IDs. Use short ASCII IDs starting with a letter, then letters, digits, underscores or hyphens (max 64). The `auto-` prefix is reserved.
- Order groups left to right. Optional `column` (0–5) stacks groups in one column. After six groups, unassigned groups cycle back to the first column.
- Each link runs `from` source ID `to` target ID. Optional `label` (up to 80 characters) and `dashed` boolean. Self-links are unsupported. Up to 160 links. Long labels that cannot fit are placed below the diagram. Crossing minimization is best effort.
- Use `--template NAME` to override a compatible source. A topology requires explicit groups and links for all connections.
- In a topology, the bottom row uses “流程” for titles containing Chinese characters and “Flow” otherwise. Set `"flowLabel": "CI/CD"` for a build pipeline or choose a specific label such as “Order fulfillment”.

## Local prerequisites

Set `ARCHLAYERS_CHROME` to a Chrome/Chromium executable outside the default install paths, or install the matching browser from this skill directory with `npx playwright-core install chromium`. PNG exports use measured browser fonts. Without PNG, text metrics are estimated. For Chinese, install PingFang SC, Microsoft YaHei or Noto Sans CJK SC on the rendering and SVG viewing systems. The PNG preserves the rendered text across devices.
