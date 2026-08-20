; =========================================
; Window Control — MODIFIED 
; =========================================

#SingleInstance Force
SetTitleMatchMode, 2

; ---------- CONFIG ----------
levels := [0.6, 0.8, 1.0]   ; small, medium, large
moveStep := 170               ; pixels per move

portraitRatio := { w: 0.45, h: 0.9 }
landscapeRatio := { w: 0.80, h: 0.81 }

; ---------- STATE ----------
windowSize := {}     ; hwnd -> 1/2/3
windowOrient := {}   ; hwnd -> "portrait"/"landscape"

; ---------- HOTKEYS ----------

; ---- Move Window (Ctrl + Win + Arrows) ----
^#Up::MoveWindow(0, -moveStep)
^#Down::MoveWindow(0, moveStep)
^#Left::MoveWindow(-moveStep, 0)
^#Right::MoveWindow(moveStep, 0)

; ---- Resize (Alt + Win + Up / Down) ----
!#Up::ResizeCycle("up")
!#Down::ResizeCycle("down")

; ---- Orientation (Alt + Win + Left / Right) ----
!#Left::SetPortrait()
!#Right::SetLandscape()

; =========================================
; CORE LOGIC
; =========================================

ApplyWindowState(hwnd) {
    global levels, portraitRatio, landscapeRatio
    global windowSize, windowOrient

    SysGet, sw, 78
    SysGet, sh, 79

    idx := windowSize[hwnd]
    orient := windowOrient[hwnd]
    scale := levels[idx]

    if (orient = "portrait") {
        w := Round(sw * portraitRatio.w * scale)
        h := Round(sh * portraitRatio.h * scale)
    } else {
        w := Round(sw * landscapeRatio.w * scale)
        h := Round(sh * landscapeRatio.h * scale)
    }

    x := Round((sw - w) / 2)
    y := Round((sh - h) / 2)

    WinRestore, ahk_id %hwnd%
    WinMove, ahk_id %hwnd%, , x, y, w, h
}

ResizeCycle(direction) {
    global windowSize, windowOrient

    WinGet, hwnd, ID, A
    if (!hwnd)
        return

    if (!windowSize.HasKey(hwnd))
        windowSize[hwnd] := 2   ; medium

    if (!windowOrient.HasKey(hwnd))
        windowOrient[hwnd] := "landscape"

    idx := windowSize[hwnd]

    if (direction = "up")
        idx := (idx < 3) ? idx + 1 : 3
    else
        idx := (idx > 1) ? idx - 1 : 1

    windowSize[hwnd] := idx
    ApplyWindowState(hwnd)
}

SetPortrait() {
    global windowSize, windowOrient

    WinGet, hwnd, ID, A
    if (!hwnd)
        return

    if (!windowSize.HasKey(hwnd))
        windowSize[hwnd] := 2

    windowOrient[hwnd] := "portrait"
    ApplyWindowState(hwnd)
}

SetLandscape() {
    global windowSize, windowOrient

    WinGet, hwnd, ID, A
    if (!hwnd)
        return

    if (!windowSize.HasKey(hwnd))
        windowSize[hwnd] := 2

    windowOrient[hwnd] := "landscape"
    ApplyWindowState(hwnd)
}

MoveWindow(dx, dy) {
    WinGetPos, x, y, w, h, A
    if (ErrorLevel)
        return

    SysGet, sw, 78
    SysGet, sh, 79

    nx := x + dx
    ny := y + dy

    nx := (nx < 0) ? 0 : (nx + w > sw ? sw - w : nx)
    ny := (ny < 0) ? 0 : (ny + h > sh ? sh - h : ny)

    WinMove, A, , nx, ny
}
