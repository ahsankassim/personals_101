# AutoHotkey Scripts — Setup & Usage Guide

## Which AutoHotkey version do you need?

**AutoHotkey v1.1 (the "Classic" branch)** — not v2.

Both scripts are written in v1 syntax: comma-separated commands like `WinGet`, `SysGet`, `WinMove`, `WinRestore`, `SetTitleMatchMode`, `MouseGetPos`, and `SetTimer`, plus v1-style objects using `.HasKey()`. In AHK v2 these commands don't exist (they're replaced by functions like `WinGetPos()`), `HasKey()` was renamed to `Has()`, and hotkey/directive syntax changed — so **running these on v2 will throw errors immediately.**

Download AHK v1.1 here: https://www.autohotkey.com/download/ → grab the link labeled **"AutoHotkey v1.1.37... (Legacy)"** or similar on that page (the main big button defaults to v2, so look for the v1 download link specifically).

## Files

| File | What it does |
|---|---|
| `mouse_setting.ahk` | Repurposes your mouse's side buttons (Back/Forward) for gesture-based window switching and app-specific scroll/zoom behavior. |
| `window_control.ahk` | Adds keyboard shortcuts to move, resize, and reorient the active window (a lightweight window-snapping/tiling helper). |

## How to run

1. Install AutoHotkey v1.1 (link above).
2. Double-click either `.ahk` file — it will start running in the background (look for the green "H" icon in your system tray).
3. To have them start automatically on login, place shortcuts to both files in your Windows Startup folder: `Win + R` → type `shell:startup` → Enter → drop the shortcuts there.
4. To stop a script, right-click its tray icon → **Exit**. To reload after editing, right-click → **Reload This Script**.

You can run both scripts at the same time with no conflict — they don't share hotkeys.

---

## `mouse_setting.ahk` — what it does

### Trackpad-style window switching (gesture)
Hold **both** side buttons (Back `XButton1` + Forward `XButton2`) together and move the mouse left/right:
- Moving right → cycles forward through open windows (`Alt+Tab` then `Tab`)
- Moving left → cycles backward (`Alt+Shift+Tab`)
- Releasing either button ends the gesture and releases Alt.

This mimics a trackpad's multi-finger swipe-to-switch-apps gesture using mouse side buttons instead.

### App-specific scroll wheel behavior
While holding a side button, the scroll wheel is repurposed differently depending on which app is focused:

| App | Hold Forward Button + Scroll | Hold Back Button + Scroll |
|---|---|---|
| Microsoft Edge | Zoom in/out (`Ctrl+Scroll`) | Scroll sideways (`Shift+Scroll`) |
| Excel | Zoom in/out (`Ctrl+Scroll`) | Scroll left/right directly |
| OneNote | Zoom in/out (`Ctrl+Scroll`) | Scroll sideways (`Shift+Scroll`) |

This is handy for reading wide spreadsheets or PDFs/pages without reaching for extra keys.

---

## `window_control.ahk` — what it does

Gives you keyboard shortcuts to move, resize, and reshape the currently focused window. Sizes and positions are remembered per-window while the script is running.

| Shortcut | Action |
|---|---|
| `Ctrl + Win + Arrow keys` | Nudge the active window in that direction (170px per press) |
| `Alt + Win + Up` | Cycle window size up (small → medium → large) |
| `Alt + Win + Down` | Cycle window size down (large → medium → small) |
| `Alt + Win + Left` | Switch window to **portrait** proportions (tall, narrow — 45% width × 90% height of screen) |
| `Alt + Win + Right` | Switch window to **landscape** proportions (wide, short — 80% width × 81% height of screen) |

Each window is centered on screen when resized, and the script remembers each window's current size level (1–3) and orientation independently, so cycling size on one window doesn't affect another.

## Troubleshooting

- **Script won't launch / "unsupported version" type errors:** you likely have AHK v2 installed instead of v1.1. Install v1.1 alongside it if needed — both can coexist, and `.ahk` files just need to be associated with (or run explicitly through) the v1 interpreter.
- **Side-button gesture feels laggy or double-triggers:** the gesture threshold is 200px of mouse movement (`threshold := 200` in `mouse_setting.ahk`) — lower this value in the script if you want it to trigger with less movement.
- **Hotkeys not responding in a specific app:** some apps (especially ones running as Administrator) block AHK input unless the script itself is also run as Administrator. Right-click the `.ahk` file → **Run as administrator** if a shortcut isn't registering in a particular window.
