# Kanata Keyboard Remap — Setup & Config Guide

This folder sets up [Kanata](https://github.com/jtroo/kanata) on Windows using the **Interception driver**, which remaps your keys at a low level (works across almost all apps, including games).

## Files in this folder

| File | Purpose |
|---|---|
| `install-interception.exe` | One-time installer that registers the Interception driver with Windows. |
| `interception.dll` | Library the Interception driver needs at runtime. Must sit next to the kanata executable. |
| `kanata.kbd` | Your keyboard remap configuration (the file you shared). |
| `kanata_windows_gui_wintercept_x64.exe` | The Kanata GUI executable (Interception variant, 64-bit) — this is what actually runs your remaps. |

## 1. Install the Interception driver (one-time)

1. Right-click `install-interception.exe` → **Run as administrator**.
2. Let it finish, then **reboot your PC**. The driver won't work until you reboot.

> This step only needs to be done once per machine. If you ever move to a new PC, repeat it there.

## 2. Keep the DLL next to the executable

Interception's driver has a known quirk: the `.dll` it needs can fail to load if it's only installed in `system32\drivers`. To avoid this, keep a copy of `interception.dll` in the **same folder** as `kanata_windows_gui_wintercept_x64.exe`. From your description, it sounds like you already have this — just confirm both files live side by side.

## 3. Run Kanata

With `kanata_windows_gui_wintercept_x64.exe`, `interception.dll`, and `kanata.kbd` all in the same folder:

- **Simplest way:** double-click `kanata_windows_gui_wintercept_x64.exe`. It will look for `kanata.kbd` in the same directory and load it automatically.
- **Keep it running:** Kanata does not run as a background service — the window (or its tray icon, if the GUI variant supports one) needs to stay open/active for remaps to keep working. If you want it to launch automatically, add a shortcut to it in your Windows Startup folder (`Win + R` → `shell:startup`).
- **To use a different config file**, run it from PowerShell or cmd instead of double-clicking:
  ```powershell
  .\kanata_windows_gui_wintercept_x64.exe --cfg path\to\other_config.kbd
  ```

## What `kanata.kbd` actually does

Your config remaps two "home row" keys into dual-purpose keys, plus a secondary layer for symbol typing.

### Caps Lock → Ctrl / Caps Lock (dual role)
- **Tap** Caps Lock → acts as normal Caps Lock.
- **Hold** Caps Lock (175ms+) → acts as Left Ctrl.

This is the classic "Caps2Ctrl" trick — Ctrl becomes much easier to reach for shortcuts like Ctrl+C/V/Z, without losing Caps Lock entirely.

### Space → Space / Navigation Layer (dual role)
- **Tap** Space → normal spacebar.
- **Hold** Space (175ms+) → activates a **navigation layer** while held, remapping the right hand into arrow keys and navigation:

  | Key | Becomes |
  |---|---|
  | I / J / K / L | Up / Left / Down / Right |
  | U / O | Home / End |
  | M / , | Page Down / Page Up |
  | Backspace | Delete (forward delete) |

  This means you can navigate text (arrows, home/end, page up/down, forward-delete) without moving your hand off the home row — you just hold Space and use IJKL like arrow keys.

### Backtick (`` ` ``) → Backtick / "Raw Space" Layer (dual role)
- **Tap** grave/backtick → normal `` ` `` character.
- **Hold** backtick (250ms+) → switches Space back to behaving like a *plain, repeatable spacebar* instead of triggering the navigation layer.

This exists because holding Space normally to repeat spaces (e.g. for indentation) would otherwise be swallowed by the nav-layer hold. Holding backtick first gives you an "escape hatch" to type literal repeated spaces.

### Minus (`-`) ↔ Underscore (`_`) swap
Your config also swaps the shifted/unshifted behavior of the `-` key:
- Pressing `-` alone → types `_` (underscore)
- Pressing `Shift + -` → types `-` (hyphen)

This is the reverse of the standard US layout, useful if you type underscores (e.g. in code, `snake_case`) more often than hyphens.

## Troubleshooting

- **Remaps don't work at all:** confirm you rebooted after running `install-interception.exe`, and that you ran it as Administrator.
- **Keyboard/mouse stop responding after sleep, or after plugging/unplugging a USB device:** this is a known Interception driver issue — a reboot restores things. If it happens often, it's a driver limitation rather than something in your `kanata.kbd`.
- **Nothing loads on double-click:** make sure `kanata.kbd` is in the *same folder* as the `.exe`, or launch from the command line with `--cfg` pointing at it explicitly.
