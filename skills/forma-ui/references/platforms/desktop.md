# Desktop apps

Read this file for native macOS (SwiftUI, AppKit), Windows (WinUI 3, WPF, WinForms), Linux (GTK/libadwaita, Qt), and shells over web tech (Electron, Tauri, Wails). Shells also read [web.md](web.md) for CSS and `check_visual.mjs`. Where the two differ on window chrome, input, settings, density, or minimum window size, this file wins. The narrowest supported size is the declared minimum window. Websites in a desktop browser are web. Sizes are px = pt (macOS) = effective px (Windows) = logical px (Linux).

---

## 1. How desktop differs

- **Usage.** Sessions are long, input is keyboard and precise pointer, and windows are resized beside other apps. Experts repeat the same action hundreds of times a day, so speed and predictability come first.
- **Open on the work.** No marketing hero, footer, eyebrow copy, or "Welcome to X" banner in an app window. First launch opens on the workspace with an empty state, or on a compact launcher window (recent items, New, Open).
- **Density.** UI text is 13–14px (macOS body 13pt, Windows body 14px, GNOME 14–15px). Dense tables and inspectors use 12–13px, with ≥ 11px only for tertiary metadata. List rows are 24–32px. Toolbar and sidebar icons are 16px (20px in touch-friendly Windows layouts). Controls use the platform's standard size (Fluent 32px, macOS regular). The web 36px touch minimum does not apply to pointer-first apps. Touch-enabled Windows layouts use ≥ 40px.
- **Baseline.** Line 3 of the 6 lines is the host OS. Put the product's departure in content, canvas, and data visualization, not window chrome.

## 2. Window and shell anatomy

| | macOS | Windows 11 | Linux (GNOME / KDE) |
| --- | --- | --- | --- |
| Window controls | Traffic lights top-left; keep a ~80px clear inset when the toolbar is merged into the title bar | Caption buttons top-right (~46px each); a custom title bar must keep the maximize button's Snap Layouts flyout | GNOME: close (and optional min/max) inside the header bar, right; KDE: server-side title bar |
| Command structure | App menu bar always present: every command lives in a menu, frequent ones carry shortcuts | Command bar / toolbar + context menus; menu bar only for document-heavy apps | GNOME: header bar + primary (☰) menu, no menu bar; KDE/Qt: menu bar + toolbar |
| Navigation | Source-list sidebar (left), content, optional inspector (right); toolbar unified with title bar | NavigationView pane (left, or top for ≤ 5 sections); tabs in title bar for multi-document apps | GNOME: sidebar + content split view (libadwaita); KDE: sidebar or tabs |
| Settings | Separate Settings window (`⌘,`), toolbar tabs or sidebar, changes apply instantly | Settings page inside the app (gear at nav-pane bottom), changes apply instantly | GNOME: preferences dialog from primary menu, instant apply |
| Modals | Sheets attached to the window; alerts rarely | ContentDialog over the window | GNOME: dialogs / bottom sheets (libadwaita) |
| Materials | Vibrancy on sidebar and toolbar only; content opaque | Mica on title bar/nav pane, Acrylic on transient surfaces; content opaque | Flat, system palette |

- **Cross-platform shells.** Content keeps one brand and chrome follows the host OS. Per OS, switch the caption-button side and safe inset, menu location (macOS global menu bar, or in-window menu or command bar), shortcut modifier (`⌘` or `Ctrl`), dialog button order, settings location, and system font. In Electron, `titleBarStyle: 'hiddenInset'` (macOS) and `titleBarOverlay` (Windows) keep native controls. In Tauri, use `decorations` and `data-tauri-drag-region`. Every custom title bar has a draggable region, and controls inside it set `-webkit-app-region: no-drag`.
- **Never mix OS chrome.** No macOS traffic lights on Windows, and no Windows caption buttons or hamburger menus on macOS.

## 3. Layout and resizing

- **Design three sizes.** A minimum window the content needs (typically 720–960 × 480–640), the first-launch size (~1280×800), and a large window (1920×1080, ultrawide). Extra width goes to lists, canvases, and tables. Reading columns cap at ~70ch and forms at ~640px.
- **Panes.** Sidebar, content, and inspector use the platform split view (NavigationSplitView, NSSplitView, NavigationView, AdwNavigationSplitView) or a draggable splitter with minimum widths. As the window narrows, the inspector becomes an overlay or toggle first, then the sidebar collapses behind a toolbar toggle. The main content never clips.
- **Restore on relaunch.** Window size and position (moved onto a visible display if a monitor was removed), pane widths and collapsed states, selection, scroll position, open tabs, and unsaved drafts. Each window or document has its own state.
- **One-row toolbars.** When width runs out, low-priority items move into an overflow menu (`»` / `⋯`).

## 4. Keyboard, pointer, menus, drag

- **Command access.** Every command is in a menu (menu bar, primary menu, or command bar overflow) and in the context menu of the object it acts on. Frequent commands also have a shortcut. Apps with many commands add a command palette (`⌘K` / `Ctrl+K` or `Ctrl+Shift+P`).
- **Standard shortcuts.** New / Open / Save / Close window / Undo / Redo (`⌘⇧Z`, Windows also `Ctrl+Y`) / Cut / Copy / Paste / Select All / Find / Settings (`⌘,`) / Quit (`⌘Q`). `Esc` cancels or closes the topmost transient layer, `Enter` triggers the default dialog button, `Delete`/`Backspace` deletes the selection, `F2` renames on Windows, and `Space` previews on macOS where items can be previewed. Never rebind these.
- **Show shortcuts** right-aligned in menus and in tooltips (`Duplicate ⌘D`).
- **Lists and tables.** Click selects, `⌘`/`Ctrl`+click toggles, `Shift`+click selects a range, arrow keys move, typing jumps by name, and double-click or `Enter` opens. Recoverable deletes offer **Undo** (toast or Edit menu) instead of a confirmation dialog. Multi-selection shows a count and bulk actions.
- **Pointer.** Use the arrow cursor on buttons, tabs, and rows, the pointing hand only on hyperlinks, and resize cursors on splitters. Tooltips appear after ~0.5s, only on icon-only or truncated items. Actions revealed on hover are also in the context menu and reachable by keyboard. Custom hover submenus need the Safe Triangle ([web.md](web.md) §4 `safe-triangle.js`).
- **Text selection.** Labels, buttons, and toolbars are not selectable (`user-select: none` in shells). Document content, logs, IDs, and error messages are.
- **Drag and drop.** Files drag in with a highlight on the drop target, and out as real files. Items reorder with an insertion line. Support dragging between windows and panes where the product has that model.
- **Focus.** Every interactive element has a visible focus ring. `Tab` moves through sidebar, toolbar, content, and inspector. `F6` cycles panes on Windows and Linux.

## 5. Visual system

- **Type.** Chrome uses the system face (SF Pro / Segoe UI Variable / the desktop's UI font, `system-ui` in shells). The product's own face goes in documents, canvases, empty states, and the welcome window. In shells, name the CJK face (PingFang SC / Microsoft YaHei UI / Noto Sans CJK SC).
- **Color.** Follow the system light/dark setting live. If the product needs a fixed dark canvas (photo, video, code), say so in Settings. Use the brand accent for selection, focus, and primary buttons, or the system accent when the brand has no strong color. Support Windows contrast themes / `forced-colors` and macOS Increase Contrast.
- **Brand color area.** Use the welcome window, empty states, document canvas, and onboarding, not the title bar or sidebar.
- **Icons.** SF Symbols (macOS), Fluent System Icons (Windows), Adwaita symbolic (GNOME), Breeze (KDE). A cross-platform shell uses one sourced set whose stroke matches the system face (`fetch_assets.mjs icons`). App icons follow each OS's shape (macOS rounded square, Windows unplated, Linux freedesktop sizes). Tray and menu-bar icons are monochrome templates.
- **Grouping.** Use hairlines, sidebars, and tonal panes. Translucent materials stay on chrome, and content stays opaque.

## 6. Desktop windows and flows

- **Welcome window.** Recent items with path and modified time, New, Open, and one row of templates if the product has them. Users can turn off "Show at launch".
- **Empty workspace.** One primary action with its shortcut, plus a drop zone if files are the input.
- **Settings apply instantly.** Toggles, selects, and fields take effect on change, with no Save button. Stage changes behind Apply/Review only when they are risky or batched (network, account, sync, permissions). This replaces the web save bar.
- **Dialogs.** Buttons name the outcome (`Delete 3 Files`, `Don't Save`, `Replace`). On macOS, the default button is at the right edge with Cancel to its left and "Don't Save" at the far left. On Windows, primary comes first and Cancel last. On GNOME, Cancel is left and the affirmative right. `Enter` is the default and `Esc` is Cancel. A destructive action is never the default.
- **Unsaved changes.** Show a dot in the close button (macOS) or `•`/`*` in the tab or title. Closing prompts Save / Don't Save / Cancel. Prefer autosave with version history where the product allows it.
- **Long operations.** Work longer than ~1s shows progress in the window (status bar, row, or toolbar) while the user keeps working, and can always be cancelled. Send a system notification only when the window is in the background.
- **Menu bar and tray.** A popover with one status, at most 5 actions, "Open App", and Quit.
- **Permissions and updates.** Ask for OS permissions when the feature needs them, with one sentence on why. Download updates in the background and offer a restart at a natural pause.

## 7. Motion

- Pane toggles, popovers, and row insertions take 100–250ms. The OS handles window transitions. No overshoot on panes, sheets, or windows.
- Use shared-element morphs only when an object persists (thumbnail to viewer). Dense tools use instant changes or ≤ 150ms fades.
- Follow macOS Reduce Motion, Windows "Animation effects" off, and GNOME reduced animations (`prefers-reduced-motion` in shells).

## 8. Verification

**Shells (Electron / Tauri / Wails).** Render in real Chrome at the minimum, default, and large window sizes, with steps for keyboard paths. Append `:desktop` to a size whose short side is ≤ 520px, or it is emulated as a touch phone:

```bash
node <skill>/scripts/check_visual.mjs http://localhost:5173 \
  --size 800x500@1x:desktop,1280x800,1920x1080@1x \
  --steps "open: click #row-1; key Enter; expect #detail-pane" \
  --steps "closed: key Escape; expect !#detail-pane" \
  --out .forma-ui/shots
```

`key` takes one named key or a single character. Check modifier combinations (`⌘K`, `Ctrl+K`, `Shift+Tab`) and function keys in the running app.

If the renderer calls preload or IPC APIs (`window.electron`, `window.__TAURI__`), load it with a small stub that returns realistic data. Chrome does not show the native title bar, caption buttons, menus, or vibrancy, so also capture the running app window once per OS.

**Native windows (macOS).** Find the window ID, then capture that window. The terminal needs Screen Recording permission in System Settings → Privacy & Security:

```bash
cat > /tmp/winid.swift <<'EOF'
import CoreGraphics
let app = CommandLine.arguments[1]
let ws = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []
if let w = ws.first(where: { $0[kCGWindowOwnerName as String] as? String == app && $0[kCGWindowLayer as String] as? Int == 0 }) { print(w[kCGWindowNumber as String]!) }
EOF
screencapture -x -o -l "$(swift /tmp/winid.swift 'MyApp')" .forma-ui/shots/macos-default.png
```

**Windows and Linux.** Take a plain OS screenshot of the window. On any OS, the project's UI test harness also works (XCUITest/`XCUIScreen` on macOS, WinAppDriver or Appium on Windows, dogtail/AT-SPI on GNOME). Report the OS and size combinations you could not capture.

**Checklist** (in addition to SKILL.md §5):
1. At the minimum window size, nothing clips, panes collapse in order, and the toolbar overflows into its menu.
2. Traffic lights or caption buttons are unobstructed, the title region drags, and the Snap Layouts flyout works on Windows.
3. The primary task completes by keyboard alone. Standard shortcuts work and appear in menus, `Esc` closes only the topmost layer, and focus stays visible.
4. Every object has a context menu. Multi-select works, and deletes can be undone.
5. Light, dark, and high-contrast appearances work, with the system font and correct modifier glyphs per OS.
6. Buttons use the arrow cursor. Chrome text is not selectable, content text is.
7. Relaunch restores window size, panes, selection, and scroll.
