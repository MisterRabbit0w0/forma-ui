# Desktop Application Layer

Read this file for installed desktop apps: native macOS (SwiftUI, AppKit), Windows (WinUI 3, WPF, WinForms), Linux (GTK/libadwaita, Qt), and desktop shells over web tech (Electron, Tauri, Wails). Shells also read [web.md](web.md) for CSS mechanics and `check_visual.mjs`; **this file wins on app conventions** (window chrome, input, settings, density, minimum window size — the narrowest supported size is the declared minimum window, not a phone width). A website opened in a desktop browser is web, not desktop. Sizes are px = pt (macOS) = effective px (Windows) = logical px (Linux).

---

## 1. A desktop app is not a big phone or a website

- **Who and how**: long sessions, keyboard + precise pointer, several windows open beside other apps, windows resized constantly. Experts repeat the same action hundreds of times a day — speed and predictability beat delight.
- **Open on the work**: an app window never carries a marketing hero, a footer, eyebrow copy, or a "Welcome to X" banner. First launch opens either on the workspace with a focused empty state or on a compact welcome/launcher window (recent items, New, Open) — never a scrolling landing page.
- **Density**: UI text 13–14px (macOS body 13pt, Windows body 14px, GNOME 14–15px), dense tables and inspectors 12–13px with ≥ 11px only for tertiary metadata; list rows 24–32px; toolbar and sidebar icons 16px (20px in touch-friendly Windows layouts); controls at the platform's standard size (Fluent standard 32px; macOS regular). The web rule "touch targets ≥ 36px" does not apply to pointer-first desktop chrome — but keep any touch-enabled Windows layout at ≥ 40px.
- **Category baseline first**: line 3 of the 6 lines is the host OS — users already know where the close button, settings, search, and menus live. Spend the product's departure on content, canvas, and data visualization, not on reinventing window chrome.

## 2. Window & shell anatomy

| | macOS | Windows 11 | Linux (GNOME / KDE) |
| --- | --- | --- | --- |
| Window controls | Traffic lights top-left; keep a ~80px clear inset when the toolbar is merged into the title bar | Caption buttons top-right (~46px each); a custom title bar must keep the maximize button's Snap Layouts flyout | GNOME: close (and optional min/max) inside the header bar, right; KDE: server-side title bar |
| Command structure | App menu bar always present: every command lives in a menu, frequent ones carry shortcuts | Command bar / toolbar + context menus; menu bar only for document-heavy apps | GNOME: header bar + primary (☰) menu, no menu bar; KDE/Qt: menu bar + toolbar |
| Navigation | Source-list sidebar (left), content, optional inspector (right); toolbar unified with title bar | NavigationView pane (left, or top for ≤ 5 sections); tabs in title bar for multi-document apps | GNOME: sidebar + content split view (libadwaita); KDE: sidebar or tabs |
| Settings | Separate Settings window (`⌘,`), toolbar tabs or sidebar, changes apply instantly | Settings page inside the app (gear at nav-pane bottom), changes apply instantly | GNOME: preferences dialog from primary menu, instant apply |
| Modals | Sheets attached to the window; alerts rarely | ContentDialog over the window | GNOME: dialogs / bottom sheets (libadwaita) |
| Materials | Vibrancy on sidebar and toolbar only; content opaque | Mica on title bar/nav pane, Acrylic on transient surfaces; content opaque | Flat, system palette |

- **Cross-platform shells**: one brand for content, the host OS for chrome. Per OS, switch caption-button side and safe inset, menu location (macOS global menu bar vs. in-window menu or command bar), the shortcut modifier (`⌘` vs. `Ctrl`; never show `⌘` on Windows), dialog button order, settings location, and system font. Electron: `titleBarStyle: 'hiddenInset'` (macOS) / `titleBarOverlay` (Windows) keep native controls when merging the title bar; Tauri: `decorations` + `data-tauri-drag-region`. A draggable title region must exist on every custom title bar, and interactive controls inside it opt out of dragging (`-webkit-app-region: no-drag`).
- **Don't fake the other OS**: no macOS traffic lights on Windows, no Windows caption buttons on macOS, no hamburger menus on macOS.

## 3. Layout & resizing

- **Three sizes, all designed**: declare a minimum window size the content genuinely needs (typically 720–960 × 480–640) and design it, the default first-launch size (~1280×800), and a large maximized window (1920×1080, ultrawide). Extra width goes to lists, canvases, and tables — reading columns cap at ~70ch, forms at ~640px, and nothing stretches into one endless row.
- **Pane system**: sidebar | content | inspector, built on the platform split view (NavigationSplitView, NSSplitView, NavigationView, AdwNavigationSplitView) or a draggable splitter with per-pane min widths. As the window narrows, panes give way in a fixed priority — inspector becomes an overlay or toggle, then the sidebar collapses behind a toolbar toggle — and the primary content never clips. Pane widths and collapsed states are remembered.
- **State survives relaunch**: window size/position (re-clamped onto a visible display if a monitor was removed), pane widths, selection, scroll position, open tabs/documents, and unsaved drafts. Opening a second window or document gets its own independent state.
- **Toolbars stay one row**: when width runs out, lower-priority toolbar items move into an overflow (`»` / `⋯`) menu rather than wrapping or clipping.

## 4. Input: keyboard, pointer, menus, drag

- **Three routes to every command**: a menu (menu bar, primary menu, or command bar overflow), a context menu on the object it acts on, and — for frequent commands — a keyboard shortcut. Apps with many commands add a command palette (`⌘K` / `Ctrl+K` or `Ctrl+Shift+P`) as an accelerator, never as the only route.
- **Standard shortcuts just work**: New / Open / Save / Close window / Undo / Redo (`⌘⇧Z`, Windows also `Ctrl+Y`) / Cut / Copy / Paste / Select All / Find / Settings (`⌘,`) / Quit (`⌘Q`); `Esc` cancels or closes the topmost transient surface; `Enter` triggers the default dialog button; `Delete`/`Backspace` deletes the selection; `F2` renames on Windows; `Space` previews on macOS where the product has previewable items. Never bind a standard shortcut to a different meaning.
- **Shortcuts are shown, not taught**: right-aligned in menus and in tooltips (`Duplicate ⌘D`), never in banners or onboarding lectures.
- **Lists and tables behave like the OS**: click selects; `⌘`/`Ctrl`+click toggles; `Shift`+click selects a range; arrow keys move selection; type-to-select jumps by name; double-click or `Enter` opens; deleting offers **Undo** (toast or Edit menu) instead of an "Are you sure?" dialog for recoverable actions. Multi-selection shows a count and bulk actions.
- **Pointer manners**: the arrow cursor stays on buttons, tabs, and rows — a pointing hand is for hyperlinks only (a web-ism to remove from Electron apps); resize cursors on splitters; tooltips appear after ~0.5s hover and only for icon-only or truncated items. Hover reveals secondary row actions, which are also reachable from the context menu and keyboard. Custom-drawn hover submenus need the Safe Triangle ([web.md](web.md) §4 `safe-triangle.js`); native menus already have it.
- **Selection in chrome vs. content**: labels, buttons, and toolbars are not text-selectable (`user-select: none` in shells); document content, logs, IDs, and error messages are selectable and copyable.
- **Drag and drop**: files drag in (drop-zone highlight on the target, not the whole window, unless the window is the target) and out (exported as real files); items reorder by drag with an insertion line; dragging between windows and panes works where the product has that model.
- **Focus**: a visible focus ring on every interactive element, logical `Tab` order through sidebar → toolbar → content → inspector, and `F6` pane cycling on Windows and Linux.

## 5. Visual system on desktop

- **Type**: chrome uses the system face (SF Pro / Segoe UI Variable / the desktop's UI font; `system-ui` in shells) so the app sits among its neighbors; the product's own display or reading face belongs in documents, canvases, empty states, and the welcome window. CJK UI falls back to the OS CJK face (PingFang SC / Microsoft YaHei UI / Noto Sans CJK SC) — name it explicitly in shells.
- **Color**: follow the system light/dark appearance live (no app-only toggle unless the product genuinely needs a fixed dark canvas, as in photo/video/code tools — and then say so in Settings). Use the brand accent consistently for selection, focus, and primary buttons, or honor the system accent when the product has no strong brand color. Respect Windows contrast themes / `forced-colors` and macOS Increase Contrast.
- **Where the brand gets its large surface**: the welcome window, empty states, the document canvas, and onboarding — not a colored title bar or a tinted sidebar on a productivity tool.
- **Icons**: SF Symbols (macOS), Fluent System Icons (Windows), Adwaita symbolic icons (GNOME), Breeze (KDE); a cross-platform shell picks one sourced set whose stroke matches the system face (`fetch_assets.mjs icons`). App icon follows each OS's shape grammar (macOS rounded-square artwork, Windows unplated, Linux freedesktop sizes); tray/menu-bar icons are monochrome template images.
- **Surfaces**: group with hairlines, sidebars, and tonal panes — the card-in-card ban and decision-fact-leads rules from SKILL.md §3 apply unchanged. Translucent materials stay on chrome; content stays opaque and readable.

## 6. Desktop surfaces & flows

- **Welcome / launcher window**: recent items with path and modified time, New, Open, and one template row if the product has templates; dismissible with "Show at launch" off.
- **Empty workspace**: one primary action with its shortcut shown beside it, plus a drop zone if files are the input.
- **Settings apply instantly** on all three desktops — toggles, selects, and fields take effect on change with no Save button. Stage changes behind Apply/Review only when they are risky or batch (network, account, sync, permissions) — this overrides the web sticky-save-bar shell. Label-is-the-description rules apply unchanged.
- **Dialogs**: buttons name the outcome (`Delete 3 Files`, `Don't Save`, `Replace`), never bare OK/Yes. Order follows the OS — macOS: Cancel left of the default button at the right edge, "Don't Save" at the far left; Windows: primary first (left), Cancel last; GNOME: Cancel left, affirmative right. `Enter` = default, `Esc` = Cancel; destructive actions are never the default button.
- **Unsaved changes**: a dot in the close button (macOS) or `•`/`*` in the tab/title; closing prompts Save / Don't Save / Cancel; autosave plus version history is preferred over prompts where the product allows it.
- **Long operations**: progress inside the window (status bar, inline row progress, toolbar indicator) while the user keeps working; a system notification only when the window is in the background; cancel is always available. Never a blocking modal spinner for work that runs longer than ~1s.
- **Menu bar / tray extras**: a compact popover with one glanceable status and ≤ 5 actions, plus "Open App" and Quit; no full app crammed into a popover.
- **Permissions & updates**: ask for OS permissions (files, camera, notifications, accessibility) at the moment the feature needs them, with one sentence on why; updates download quietly and offer restart at a natural pause.

## 7. Motion

- Short and functional: 100–250ms for pane toggles, popovers, and row insertions; window-level transitions come from the OS. No overshoot on panes, sheets, or windows; small indicators may use a crisp spring.
- Shared-element morphs only for real object continuity (thumbnail → viewer); on dense tools, prefer instant or ≤ 150ms fades because the action repeats all day.
- Honor macOS Reduce Motion, Windows "Animation effects" off, and GNOME reduced animations (`prefers-reduced-motion` in shells).

## 8. Verification

**Shells (Electron / Tauri / Wails)** — render the renderer in real Chrome at the minimum, default, and large window sizes, with interaction steps for keyboard paths. Append `:desktop` to a size whose short side is ≤ 520px, or it is emulated as a touch phone:

```bash
node <skill>/scripts/check_visual.mjs http://localhost:5173 \
  --size 800x500@1x:desktop,1280x800,1920x1080@1x \
  --steps "open: click #row-1; key Enter; expect #detail-pane" \
  --steps "closed: key Escape; expect !#detail-pane" \
  --out .forma-ui/shots
```

Every size runs every chain in its own fresh browser context, and `expect` / `expect !` assert each keyboard path's outcome. `key` takes one named key (`Enter`, `Escape`, `Tab`, `Space`, arrows, `Backspace`, `Delete`, `Home`, `End`) or a single character; modifier combinations (`⌘K`, `Ctrl+K`, `Shift+Tab`) and function keys such as `F2` are not supported yet — check those shortcuts in the running app.

If the renderer calls preload/IPC APIs (`window.electron`, `window.__TAURI__`), load it with a small stub so it renders realistic data in Chrome. Chrome cannot show the native title bar, caption buttons, menus, or vibrancy — capture the running app window once per OS as well.

**Native windows (macOS)** — find the window ID, then capture just that window (the terminal needs Screen Recording permission in System Settings → Privacy & Security):

```bash
cat > /tmp/winid.swift <<'EOF'
import CoreGraphics
let app = CommandLine.arguments[1]
let ws = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []
if let w = ws.first(where: { $0[kCGWindowOwnerName as String] as? String == app && $0[kCGWindowLayer as String] as? Int == 0 }) { print(w[kCGWindowNumber as String]!) }
EOF
screencapture -x -o -l "$(swift /tmp/winid.swift 'MyApp')" .forma-ui/shots/macos-default.png
```

Windows and Linux: capture with the UI test harness the project already uses (XCUITest/`XCUIScreen` on macOS, WinAppDriver or Appium on Windows, dogtail/AT-SPI on GNOME) or a plain OS screenshot of the window; report the OS/size combinations that could not be captured.

**Desktop checklist** (in addition to SKILL.md §5):
1. Minimum window size: nothing clipped, panes gave way in the declared order, toolbar overflowed cleanly.
2. Window controls: traffic lights / caption buttons unobstructed, title region draggable, Snap Layouts flyout intact on Windows.
3. Keyboard-only pass: primary task completes without the pointer; standard shortcuts work and appear in menus; `Esc` closes only the topmost surface; focus is always visible.
4. Context menu on every object; multi-select and Undo on delete.
5. Light, dark, and high-contrast appearances; system font and correct modifier glyphs per OS.
6. Arrow cursor on buttons, chrome text not selectable, content text selectable.
7. Relaunch restores window size, panes, selection, and scroll.
