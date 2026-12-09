# Design Tokens & UI Control Contract

> 返回 [README](../README.md) · Agent 入口见根目录 `AGENTS.md`

本文档是 **Dashboard UI 控件与 Design Token 的唯一权威约定**。  
实现新页面 / 工具栏 / Panel 时 **必须直接复用** `@nocoo/basalt`、`@nocoo/basalt/components/*` 与 `@nocoo/basalt/primitives/*`，**禁止**在 call site 重新堆砌高度、字号、圆角或复制 wrapper。

运行时注释与 CSS 变量定义：`app/globals.css`  
原语实现：Basalt 3.5.1 package exports
契约测试：`tests/unit/ui/control-density.test.tsx`

---

## 1. 表面层级（Surface）

四层表面，由浅到深（light）/ 由暗到亮（dark）可读：

| 层级       | Token                                                                                | 用途                                       |
| ---------- | ------------------------------------------------------------------------------------ | ------------------------------------------ |
| L0 body    | `--basalt-background` / `bg-basalt-background`                                       | 整页底、Sidebar 底                         |
| L1 panel   | `--basalt-card` / `bg-basalt-card`                                                   | AppShell 内容大面板                        |
| L2 card    | `--basalt-secondary` / `bg-basalt-secondary`                                         | 列表区、双栏 section、内嵌卡片             |
| L3 control | `bg-basalt-control` (`--basalt-control-fill`) + `border-basalt-border` + `shadow-xs` | Button outline / Input / Select / Textarea |
- Basalt 的 `--basalt-card` 是 L1 面板，`LayerCard` 是嵌入后的 L2 卡片。
- 普通卡片直接使用 `LayerCard`；它拥有 L2 表面、`ring-basalt-border/80` 和 `shadow-basalt-card`。卡片本身是 Link 时使用 `LayerCard asChild`。
- A secondary `Banner` used as a standalone content panel uses the same ring and shadow as its neighboring cards.
- 控件填充跟当前表面走 `bg-basalt-control`，不要写死 `bg-secondary` / `bg-card`。
- Dialog / AlertDialog 通过 `data-basalt-surface-root` 使用最高层表面 `--basalt-bright`。弹窗面板、嵌套区域和表单控件统一使用该表面，浅色主题为白色，不再嵌入灰色层级；暗色主题沿用对应的 bright token。下拉菜单中的控件跟随 popover 表面。

---

## 2. 圆角阶梯（Radius）

| 层级        | 工具类               | 值       | 用途                                     |
| ----------- | -------------------- | -------- | ---------------------------------------- |
| Island      | `rounded-island`     | 20px     | AppShell 内容大面板                      |
| Card        | `rounded-card`       | 14px     | 列表卡片、双栏 section                   |
| **Control** | **`rounded-widget`** | **10px** | **Button / Input / Select / 图标触发器** |
| Chip        | `rounded-full`       | pill     | **仅** Tag / Due / Badge 类 chip         |

### 硬规则

- 控件 **只用** `rounded-widget`（或 primitive 内置的 sm 默认）。
- **禁止** 在控件上写 `rounded-lg` / `rounded-sm` / 硬编码 `rounded-[Npx]`。
- `rounded-md` 与 `rounded-widget` 数值同为 ~10px，但控件场景 **优先 `rounded-widget`**，便于搜索意图。
- Chip 保持 pill 是唯一例外；**标签输入框** 等「正在输入」控件仍用 control 圆角，不要做成比其它输入更大的胶囊。

---

## 3. 控件密度（Control density）

### 三档（对齐 Basalt Button / Input）

| 档位                | 高度     | 字号     | Button           | Input / Select / Checkbox | 何时用                          |
| ------------------- | -------- | -------- | ---------------- | ------------------------- | ------------------------------- |
| **lg**              | 40px     | 16px     | `size="lg"`      | `size="lg"`               | Primary form actions            |
| **default**         | 34px     | 14px     | `size="default"` | `size="default"`          | Standard form controls          |
| **toolbar compact** | **28px** | **12px** | **`size="sm"`**  | **`size="sm"`**           | Compact toolbar/filter controls |

Basalt 3 owns intrinsic sizing through `basalt-action` roles, line height, padding
and borders, not the retired `h-8` / `h-9` defaults. These reference heights assume
normal typography; do not constrain wrapped text actions to fixed heights.
`size="icon"` is a 34px square. Shared `IconAction` keeps the 32px square card
target (`size-8 p-0`) by default and switches to the 28px toolbar target with
`density="toolbar"` (`size-7 p-0`); both expand to 44px on coarse pointers.
Text actions, including copyable dates, retain horizontal padding; use a negative
margin for text alignment rather than a zero-padding hover surface. Do not invent
`xs` / `icon-sm` or override global library sizing tokens.

菜单项直接使用 Basalt `DropdownMenu` / `ContextMenu`。业务图标从 `@nocoo/basalt/icons` 引入，使用包内 item density、16px 图标与 1.5px 描边；说明性图标使用 `aria-hidden`。卡片内的辅助信息图标使用 14×14px、1.5px 描边。

### 硬规则

```tsx
// ✅ 表单 / 设置
<Button size="default">保存</Button>
<Button size="default" variant="outline">取消</Button>

// ✅ 工具栏 / FilterBar / Panel 内联
<Button size="sm">新建待办</Button>
<Input size="sm" />
<SelectTrigger size="sm">…</SelectTrigger>
<Checkbox size="sm" />
<Button size="icon" aria-label="…">…</Button>
```

- 同排工具栏控件必须同高（Button `sm` + Input/Select `sm` use the same 28px native role）。
- 图标按钮进工具栏时用 `IconAction density="toolbar"`（28px），不要用 `Button size="icon"`（34px）或裸 `<button h-8 w-8>`。
- 需要「伪文本」编辑（如 Todo 标题）时：静止可透明边，但 **仍用 `Input size="sm"`**，用 `className` 覆盖表面，不要裸 `<input>`。

---

### Sidebar 几何（对齐 Basalt `Sidebar*`）

侧边栏直接使用 Basalt 原语：`SidebarProvider`、`SidebarBrand`、`SidebarToggle`、`SidebarSearch`、`SidebarNav`、`SidebarFooter` + `SidebarUser`；移动端使用 `SidebarDrawer` 与 `AppHeaderMenuButton`。

- 展开宽度使用 Basalt 默认 240px，折叠宽度 68px。行使用 package defaults（34px / 13px / 22px 行高），图标 16px。
- All expanded navigation, including All Links and editable folders, uses `SidebarItem`. Counts and sibling folder menus must not change row height or typography.
- 选中态用 Basalt 语义属性表达：`aria-current="page"` + `data-hover-selected="true"`（`--basalt-selected` 填充 + 500 字重），**不要**自定义 `bg-primary/10` 之类的着色。
- 分组标题 `text-basalt-sm`、大写、`tracking-wide`、 muted，触发器自带 `aria-expanded`，不再额外造 chevron 按钮。
- 折叠轨道宽 68px（`w-basalt-rail`），图标按钮 34px 见方；移动端抽屉不显示折叠按钮。
- 右侧对齐线只有一条：分组标题的「动作 + 折叠箭头」组成 20px + 4px gap + 20px 的紧贴簇，右边缘与行内容右边界（8px 内缩，即 244/260）对齐；文件夹「⋯」用 24px 方框，右边缘同线，行 hover 时替换计数出现，hover 用 `bg-basalt-hover`。
- **hover 色彩项目级覆盖**：`--basalt-hover` 改为 foreground 8% 混入 elevated surface（见 `app/globals.css`）。Basalt 默认用主色 18% 混色，本项目主色是高饱和紫，主色混 hover 在中性 chrome 上会被读成选中态；hover 保持哑光中性，选中态继续由 `--basalt-selected` 承担。

## 4. 原语对照表

| 组件            | lg   | default                                                   | toolbar compact | 备注                                    |
| --------------- | ---- | --------------------------------------------------------- | --------------- | --------------------------------------- |
| `Button`        | 40px | 34px                                                      | **`sm` → 28px** | `icon` → 34×34                          |
| `Input`         | 40px | 34px                                                      | **`sm` → 28px** | 无 HTML `size` 属性；用 prop `size`     |
| `SelectTrigger` | 40px | 34px                                                      | **`sm` → 28px** |                                         |
| `Checkbox`      | —    | 16px                                                      | **`sm` → 12px** | **禁止** 原生 `<input type="checkbox">` |
| `Textarea`      | —    | Basalt `InputArea`                                        | `size="sm"`     |                                         |
| `PageHeader`    | —    | Basalt 默认（标题 + `description` 副行 + `actions` 右上） | 见下节          |                                         |

Paths: `@/components/dashboard/page-header` composes Basalt's native `PageHeader`; `@/components/page-header-skeleton` is the loading placeholder.

### PageHeader（Basalt 默认）

`DashboardPageHeader` adds a decorative leading icon to the native Basalt heading without overriding the header layout.

- 标题 `title`（h1），说明与计数放在 `description`（标题下方一行）。
- Use a 24px icon with a 1.5 stroke and the default 8px gap, following the X Library heading. The icon is hidden from assistive technology and does not shrink with long titles.
- Use Basalt's native 24px title and 14px description at default typography. Counts and inline labels inherit the description size.
- 短筛选与主操作放在 `actions`（标题行右侧）；筛选较多时用 `filters` 独占一行。
- List and grid are one compact, single-selection Basalt `ToggleGroup`, shared by All Links and Ideas. Keep the saved preference and keyboard navigation.
- 主操作永远最后一个。
- 骨架 `PageHeaderSkeleton` 与 Basalt 叠放几何一致（标题块 + 副标题块 + 右侧 actions 占位）。
- The gap from the complete `PageHeader` or its skeleton to the first content block uses `basalt-layout` (16px at default typography), matching All Links. Keep filters and actions inside the header's own layout.
- The top `AppHeader` shows the current sidebar group, navigable parents, and the current page. Overview is an ancestor only within its own group. Groups without a destination remain text; the current item is the only `aria-current="page"` item in the breadcrumb. Narrow layouts keep the immediate parent and current page readable, with earlier crumbs still available to assistive technology. Content headings do not repeat the trail.

---

## 5. Focus / 边框 / 阴影

| 体系                       | 特征                                       | 适用                                   |
| -------------------------- | ------------------------------------------ | -------------------------------------- |
| 表单控件（Input / Select） | `border` + `shadow-xs` + Basalt focus ring | 默认可编辑字段                         |
| Button                     | Basalt `ring-2` + `ring-offset-2`          | 按钮；勿在业务层再发明第三套           |
| 裸 focus                   | 禁止                                       | 不要手写 `focus:ring-2` 的一次性 input |

L3 可编辑控件默认：`bg-basalt-control` + `border-border` + `shadow-xs`。

内容卡片统一使用 Basalt `LayerCard` 的 `ring-1 ring-basalt-border/80 shadow-basalt-card`。卡片外不另写半透明边框；非 `LayerCard` 的业务卡片、图表、表格 wrapper、空态和骨架也必须显式携带同一 ring + shadow。文章预览、引用与媒体框等内部区域只用更细的边框，避免层层叠加。列表卡片间距 12px（`space-y-3`），网格 `gap-3`，卡片内边距 12px（`p-3`）。

---

## 列表加载与入场

`CardGridSkeleton` / `CardListSkeleton` share geometry with the loaded collections.
Bookmark grid, X and GitHub collections use `BOOKMARK_GRID_CLASS`: container-width
auto-fill columns with an 18rem minimum, collapsing to one column on narrow screens.
Ordinary grid and GitHub use 24rem cards. X uses natural-height masonry, preserving
DOM/date order and observing content/media resize to repack without column gaps.
Its skeleton also uses masonry and varied content heights.
Ordinary grids reserve two description lines so image, title, source and footer
positions stay aligned with any description length. GitHub cards reserve a topic
row below the description, even without topics. List screenshots and fixed
preview tiles use cover cropping; favicons stay contained. X photo previews
follow the loaded image ratio, while video posters fill their stored frames.
Xray's two-column attachment grid uses equal cover tiles without constraining
the surrounding cards. Full-image and video viewers keep the entire media visible.
List cards retain a compact horizontal preview and combine classification and actions
into one footer row on desktop. Ideas use a separate 14rem minimum grid with
stretched cards and a three-line excerpt slot. Uploads retain their existing layout.
Loading respects the saved grid/list preference, including uncategorized links.

骨架容器提供 `role="status"`、`aria-busy` 和加载名称，内部装饰对辅助技术隐藏。骨架使用轻微 pulse；数据到达后卡片通过 `animate-fade-up` 和 `staggerStyle` 依次渐入，延迟最多累计 12 张，稳定 key 避免刷新重播。减少动态效果设置下停用 pulse 和卡片入场，保留正常布局；重排继续使用共享 `AnimatedCardList`。

契约由 `tests/unit/ui/card-skeleton.test.tsx` 与 `tests/playwright/card-reflow.spec.ts` 覆盖，包括保存的视图偏好、未分类布局、加载前后列数与卡片高度、渐入和减少动态效果。

## 多选与批量删除

全部链接、文件夹/未分类筛选、X、GitHub、想法和文件上传的页头右侧提供「多选卡片」。进入后保留当前布局和卡片高度，用统一 Checkbox、整卡点击区域与选中描边表达状态；卡片内容暂时 inert，键盘仍可通过 Checkbox 选择。工具栏显示选择数、全选当前列表、删除和退出。筛选后隐藏的内容不保留选择。

多选时，顶部操作栏滚出视口后才显示屏幕底部居中的浮动操作栏；回到顶部或退出多选即隐藏。使用 IntersectionObserver 兼容页面内滚动容器，浮层通过 portal 避免被容器裁切，保留移动设备底部安全间距。两处共用选择状态与删除弹窗，取消弹窗后焦点返回当前浮动操作，保持滚动位置。

删除前展示所选名称并确认。执行时使用模态进度条冻结本次队列，逐项 await 现有删除流程；处理中阻止关闭弹窗与重复提交。全部成功后展示结果 1 秒，自动关闭弹窗并退出多选；有失败时保留结果，继续处理后续内容，重试只处理失败项。链接/文件删除沿用 ScopedDB 的所有权校验、关联附件级联与持久化 R2 清理队列；每项等待清理尝试返回，暂时失败的对象仍由既有队列重试。文件批次识别已被级联删除的附件，不重复报错。

Inbox 独立入口、常驻编辑卡片与专用骨架已移除。未分类链接保留普通筛选和 grid/list 展示，旧 `?folder=uncategorized` 地址使用同一列表；内容整理通过统一 AI 整理与编辑弹窗完成。CLI 的 inbox 查询保持兼容。

验证：`tests/unit/bulk-delete.test.tsx`、`tests/unit/upload-viewmodel.test.ts` 与 `tests/playwright/card-reflow.spec.ts` 覆盖串行、取消、筛选、失败重试、模态进度和关联 R2 文件删除。

## 6. 字号语义（Dashboard）

| 角色                      | 类                                                      | 说明                                               |
| ------------------------- | ------------------------------------------------------- | -------------------------------------------------- |
| 页头标题                  | `text-2xl font-semibold`                                | Basalt `PageHeader`                                |
| 弹窗标题                  | `text-basalt-xl font-semibold leading-basalt-tight`     | Basalt `DialogTitle`，18px                         |
| Panel 主标题 / 行内 title | `text-base font-medium`                                 | 勿用 `text-lg` 与页头抢层级                        |
| 正文 / 备注               | `text-sm`                                               |                                                    |
| 弹窗说明                  | `text-basalt-base leading-[var(--basalt-line-relaxed)]` | Basalt `DialogDescription`，14px                   |
| 工具栏 / meta / 表单标签  | `text-xs`                                               | 与 Button `sm` / 字段 `sm` 一致                    |
| Chip 内文                 | `text-[11px]` 或 `text-xs`                              | 全站 chip 选一种，勿混 `text-[10px]` 除非溢出 `+N` |

新建、编辑和 AI 整理表单的标签使用 `block text-xs font-medium leading-4`，与字段间距 6px；同行标签及控件顶端对齐。弹窗字段默认 34px / 14px，主操作区按钮同排同高。AI 整理、新建与编辑的操作按钮使用 40px。弹窗高度不超过视口的 90%，内容溢出时在弹窗内滚动。

---

## 7. 新功能检查清单

做 Dashboard UI 前自检：

1. [ ] 工具栏 / 筛选条：Button 是否 `size="sm"`（或 `icon`），字段是否 `size="sm"`？
2. [ ] 设置/表单页次要按钮是否仍用 `Button size="default"` (native 34px)，而不是被当成工具栏？
3. [ ] 有无 `rounded-lg` / 手写 `h-7` / 原生 checkbox？
4. [ ] 同行控件高度是否一致、`items-center`？
5. [ ] 是否复用 `PageHeader` 而不是手写一套 header？
6. [ ] Checkbox / 日期 / 搜索是否直接来自 `@nocoo/basalt`？
7. [ ] 若改了 primitive 默认 size，是否更新了 `tests/unit/ui/control-density.test.tsx`？

---

## 8. 参考实现

| 模块           | 路径                                                         | 说明                          |
| -------------- | ------------------------------------------------------------ | ----------------------------- |
| Todo FilterBar | `components/dashboard/todos-page-parts/todos-filter-bar.tsx` | compact 工具栏范例            |
| Todo Detail    | `components/dashboard/todos-page-parts/todo-detail-pane.tsx` | Panel 内联字段 + title 行对齐 |
| Todo Tree      | `components/dashboard/todos-page-parts/todo-tree-row.tsx`    | 行内 Checkbox + rename Input  |
| 契约测试       | `tests/unit/ui/control-density.test.tsx`                     | size 类名锁定                 |

历史诊断（背景，非权威契约）：[20-frontend-design-review.md](20-frontend-design-review.md)

---

## 9. 变更流程

改 token 或原语默认密度时：

1. 改 `app/globals.css` 注释 + 变量（如需要）
2. 升级或配置对应的 Basalt public API；不要复制 primitive
3. 更新 `tests/unit/ui/control-density.test.tsx`
4. 同步本文件与 `AGENTS.md` 中的摘要表
5. 原子 commit：`feat`/`fix` 原语与 `docs` 可分提交

X 收藏与 GitHub 收藏复用 PageHeader.actions：短筛选组在标题/副标题右侧居右排列，窄屏自然换行。页面不设独立内容搜索框，搜索统一从 sidebar 进入；结果数量合并到副标题。X 内容类型使用含数量的下拉筛选。

### X collection actions

Collection actions use compact 32px Lucide icon buttons with Basalt tooltips and accessible names. Filters retain their selected values. X selection controls stay at the bottom of the viewport and offer hide, unhide and delete; visibility updates disable the batch controls and preserve failed selections for retry. Image previews and expanded video/GIF attachments provide downloads with pending and failure feedback. Video badges use the Lucide video icon while retaining screen-reader text and duration.

## Bookmark actions and layout

The four bookmark presentations (list, grid, GitHub, X) share one action contract:
`models/bookmark-actions.ts`. Each descriptor declares a stable ID, label, icon,
execution callback, placement (`toolbar`, `copy`, `menu`, `editor`), and optional
pending, disabled, explanation and destructive state. Business callbacks are
assembled in `useBookmarkCardViewModel`; `BookmarkActions` only renders descriptors.
Do not add per-source menu JSX or width-dependent action placement.

The bottom-right toolbar always contains AI organization, Copy and More, in that
order. Specialized GitHub/X cards prepend their README/full-post reader using the
same action descriptor. It is visible without hover at every width. Copy opens a menu for original
and short URLs. More contains Edit, Data collection, Visit statistics, Visibility,
and Delete, with a separator before Delete. Desktop targets are 32px; coarse-pointer
targets are at least 44px. Disabled AI remains in its slot with an explanation.
Menus return focus before invoking modal actions; pending deletion prevents dismissal
and duplicate confirmation. Deletion preserves the existing destruction/reflow motion.
The shell reserves bottom clearance at both base and desktop breakpoints
(`pb-24 md:pb-24`) so the floating create button cannot block last-row actions
after scrolling to the end.

Screenshot deletion belongs only in the editor, and uses the existing owned-object
cleanup action. Data collection and event history share the enrichment dialog,
including first collection, refresh and retries. Statistics open in a dialog, not
an expanding card section. Edit flight/save behavior remains intact; whole-bookmark
deletion no longer lives inside the editor.

`BookmarkCardFooter` owns classification, saved date and management actions.
X feed cards omit the classification row entirely; folder/tag data remains available
in the editor and page filters, not as empty reserved space.
Folder names truncate on one line. Saved tags sit directly to the right in a
read-only, keyboard-focusable horizontal scrolling list using all remaining space;
full tag names never wrap and are not wrapped in a button/popover. Source topics
remain distinct from saved tags. Dates use relative Chinese time and always mean
saved time. Hover/focus shows the full local timestamp with seconds and UTC offset;
click/Enter copies that same timestamp, with success/failure feedback. Source publication,
commit and capture times remain in their respective detail views.

Source and short links are real anchors in the left content area. Specialized
GitHub/X readers sit immediately before AI organization in the bottom toolbar,
not on a separate content row. Ordinary list/grid cards retain their content
reading affordances. Ordinary grid/GitHub previews have bounded line/media budgets;
long metadata must not grow those cards. X restores compact post content, native
media proportions and up to four photos in its two-column collage; tall video and
media changes may grow an X card. Full text and all attachments remain accessible
in the reader. Every presentation keeps actions at its own card bottom.
Do not truncate interactive controls or nest buttons/anchors inside each other.

Ideas use a container-driven 14rem minimum grid, shared with their skeleton, so
the native island padding cannot squeeze dates and touch targets into two narrow
mobile columns. Ideas and completed uploads still use the independent
`CardActions` responsive contract: below 480px card width, secondary actions move
into More. This bookmark refactor does not change their behavior or global
Button sizing.

Evidence: `tests/components/bookmark-actions.test.tsx` covers descriptors, callbacks,
copy grouping, menu/focus behavior, pending deletion and dialog boundaries;
`tests/components/bookmark-presentations.test.tsx` covers footer metadata;
`tests/unit/x-bookmark-card.test.tsx` covers X content/media and reader behavior. Browser `card-actions.spec.ts`, `card-reflow.spec.ts` and
`link-card-motion.spec.ts` cover responsive geometry, grid/GitHub equal heights, X masonry, keyboard/touch
navigation and modal/deletion motion on isolated local resources.

### Global creation

`Cmd+J` (macOS) or `Ctrl+J` activates the current creation FAB, paired with `Cmd/Ctrl+K` for search. Its tooltip exposes the shortcut without changing the accessible action name. Creation ignores key repeats, IME composition, consumed events, disabled/expanded actions and open dialogs so existing drafts are not interrupted. Recognized shortcuts suppress the browser default even when creation is blocked by a repeat, disabled/expanded action or open dialog.

The dashboard shell owns one 56px bottom-right creation FAB with a Lucide Plus, accessible action label and tooltip. Page actions register through `CreateActionProvider`: ideas, todos, tags and uploads keep their existing workflows; other routes open the shared short-link dialog. Page toolbars and empty link/idea states no longer duplicate creation buttons. The shell reserves bottom content space. The FAB sits `--basalt-space-layout-lg` (24px at the default scale) from both the right and bottom safe-area edges and rises above floating selection controls. Dialogs use a short scale/fade entrance with reduced-motion support. Opening a short-link dialog focuses its URL field; closing creation dialogs returns focus to the FAB.

Selection overlays focus their checkbox with `preventScroll` when the card body is activated, so tall cards stay stationary even when the checkbox is above the viewport. Escape leaves selection and clears choices; open menus/dialogs retain their own Escape behavior, and active deletion cannot be interrupted. Exiting restores the selection-entry focus without scrolling.

### Basalt 3 adoption

Pinned package: `@nocoo/basalt@^3.5.1`; compatibility and integration guidance
checked against the published 3.5.1 package. The package owns the island
hierarchy, typography, hover, card shadow and dialog tokens.
Control fills contrast with their container: surface roots use
`--basalt-secondary`, while cards and deeper surfaces use `--basalt-bright`.
The tag creation browser contract verifies the bright token in both themes,
not equality with its L2 card. Dialog and popover overrides remain unchanged.
The package owns native control roles and island/card insets. Zhe retains its
32px/44px card icon targets, bright dialog surfaces and 18px/14px modal typography.
Zero-padding reader/editor/search/enrichment panels and navigation/todo sheets
also clear `sm:` padding so Basalt 3 insets do not double their existing inner
spacing, including intermediate tablet widths.
There are no application uses of the breaking Loader SVG API or IconPicker names.
Unit density contracts assert public sizing roles; browser card acceptance checks
actual padding, control geometry, scrolling, focus restoration and equal heights.
Action tooltips have no exit animation: a closed tooltip must not remain above a
new dialog in Radix's dismissal stack and consume its first Escape. Menu size
assertions wait for the package's opening scale animation to finish.
