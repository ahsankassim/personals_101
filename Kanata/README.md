# Kanata Keyboard Remap — Setup & Config Guide

This folder sets up [Kanata](https://github.com/jtroo/kanata) on Windows. It remaps your keys at a low level (works across almost all apps, including games).

## Files in this folder

| File | Purpose |
|---|---|
| `install-interception.exe` | One-time installer that registers the Interception driver with Windows (only needed for the `wintercept` executable). |
| `interception.dll` | Library the Interception driver needs at runtime. Must sit next to the `wintercept` executable. |
| `kanata.kbd` | Your keyboard remap configuration (current version: **1.3**). |
| `kanata_windows_gui_wintercept_x64.exe` | Kanata GUI executable, Interception variant (needs the driver). |
| `kanata_windows_gui_winIOv2_x64.exe` | Kanata GUI executable, WinIO variant (uses Windows hooks, no driver install needed). |

Use **one** of the two executables, not both at the same time.

## 1. Install the Interception driver (one-time, wintercept only)

1. Right-click `install-interception.exe` → **Run as administrator**.
2. Let it finish, then **reboot your PC**. The driver won't work until you reboot.

> This step only needs to be done once per machine. If you ever move to a new PC, repeat it there.

Keep a copy of `interception.dll` in the **same folder** as `kanata_windows_gui_wintercept_x64.exe`. The DLL can fail to load if it's only installed in `system32\drivers`.

## 2. Run Kanata
### two options: `with interception driver` - kanata_...._wintercept_...exe, `without interception driver` - kanata_...._winIOv2_...exe
### The config file name matters

When you start Kanata **without** any options (for example by double-clicking), it only looks for a file named exactly **`kanata.kbd`** in its own folder. If the file has any other name (like `kanata-v1_3.kbd`), Kanata won't find it and starts with no remaps.

So you have two options:

- **Name it `kanata.kbd`** (simplest): put the config in the same folder as the `.exe`, then double-click the `.exe`.
- **Use any other name** by pointing to it with `--cfg`:
  ```powershell
  .\kanata_windows_gui_winIOv2_x64.exe --cfg ".\kanata-v1_3.kbd"
  ```

> Tip: keep the config you actually use named `kanata.kbd`, and rename old versions (for example `kanata-v1_2.kbd`) as backups.

### Check a config before using it

```powershell
.\kanata_windows_gui_winIOv2_x64.exe --cfg ".\kanata.kbd" --check
```

If it prints `config file is valid`, it's safe to run. If not, it prints an error with the line number. The warning about `defcfg` is harmless.

### Keep it running

Kanata is not a background service. The program (or its tray icon) needs to stay open for the remaps to work. To start it automatically, put a shortcut in the Startup folder (`Win + R` → `shell:startup`).

If your config isn't named `kanata.kbd`, edit the shortcut: set **Target** to
`"C:\full\path\kanata_windows_gui_winIOv2_x64.exe" --cfg "C:\full\path\your-config.kbd"`
and set **Start in** to the folder containing the files.

### After editing the config

Kanata reads the config only when it starts. Close the running Kanata (tray icon or Task Manager), then start it again. Don't run two copies at once.

## What the config does

### Caps Lock → Caps Lock / Left Ctrl
- **Tap** → Caps Lock.
- **Hold** (175ms+) → Left Ctrl.

### Enter → Enter / Right Ctrl
- **Tap** → Enter.
- **Hold** → Right Ctrl. Use it for shortcuts with your left hand (Ctrl+C, V, X, Z, S, A...) so you don't leave the home row.
- It turns into Ctrl as soon as you press another key while holding it (no 175ms wait). Holding Enter no longer repeats newlines.

### Space → Space / Navigation Layer
- **Tap** → normal space.
- **Hold** (175ms+) → navigation layer:

  | Key | Becomes |
  |---|---|
  | I / J / K / L | Up / Left / Down / Right |
  | U / O | Home / End |
  | M / , | Page Down / Page Up |
  | Backspace | Delete (forward delete) |
  | H | Switch to the mouse layer (see below) |

### Mouse layer (Space + H to enter, tap Space to leave)
Pressing **Space + H** switches to the mouse layer. It stays on after you let go of Space.

| Key | Does |
|---|---|
| I / J / K / L | Move the cursor (a tap moves a few pixels, holding speeds up) |
| U / O | Left click / Right click |
| H / ; | Scroll up / Scroll down |
| Caps | Ctrl (for Ctrl+click, Ctrl+scroll) |
| Shift | Shift (for Shift+click) |
| Space | Back to normal typing |

Every other key does nothing in this layer. If the keyboard seems dead, you're probably still in mouse mode: tap Space.

To tune it, edit the numbers in the `defalias` section:
- `movemouse-accel-*` = interval (ms), acceleration time (ms), minimum speed, maximum speed. Raise the **minimum speed** for bigger taps.
- `mwheel-*` = interval (ms), distance. Controls scroll speed.

### Backtick → Backtick / "Raw Space" Layer
- **Tap** → `` ` ``.
- **Hold** (250ms+) → Space becomes a plain, repeatable space bar (no navigation layer), so you can hold it to type many spaces.

### Minus (`-`) ↔ Underscore (`_`) swap
- `-` alone → `_` (underscore).
- `Shift + -` → `-` (hyphen).

## Troubleshooting

- **Remaps don't work and the config isn't loaded:** check the file is named `kanata.kbd` and is in the same folder as the `.exe`, or start it with `--cfg`.
- **Remaps don't work at all (wintercept):** confirm you rebooted after running `install-interception.exe`, and that you ran it as Administrator.
- **Keyboard stops responding after sleep or plugging/unplugging a USB device (wintercept):** a known Interception driver issue. A reboot fixes it.
- **Config changes have no effect:** Kanata wasn't restarted, or an old copy is still running.
- **PowerShell says `kanata` is not recognized:** run the `.exe` by its full file name with `.\` in front (see above).I HI