; =========================
; SIDE BUTTON MODES SCRIPT
; =========================

#SingleInstance Force
CoordMode, Mouse, Screen

BackBtn    := "XButton1"
ForwardBtn := "XButton2"

gestureActive := false
lastX := 0
threshold := 200

; ==================================
; GLOBAL: TRACKPAD-LIKE WINDOW SWITCHING
; ==================================

~XButton1 & XButton2::
~XButton2 & XButton1::
    if (!gestureActive)
    {
        gestureActive := true
        MouseGetPos, lastX
        Send, {Alt down}{Tab}
        SetTimer, TrackGesture, 10
    }
return

TrackGesture:
    if (!GetKeyState(BackBtn, "P") || !GetKeyState(ForwardBtn, "P"))
        return

    MouseGetPos, curX
    delta := curX - lastX

    if (Abs(delta) > threshold)
    {
        if (delta > 0)
            Send, {Tab}
        else
            Send, +{Tab}
        lastX := curX
    }
return

XButton1 up::
XButton2 up::
    if (gestureActive)
    {
        gestureActive := false
        SetTimer, TrackGesture, Off
        Send, {Alt up}
    }
return

; ==================================
; EDGE PDF: ZOOM (FORWARD BUTTON)
; ==================================

#If WinActive("ahk_exe msedge.exe") && GetKeyState("XButton2","P") && !GetKeyState("XButton1","P")
WheelUp::SendInput, ^{WheelUp}
WheelDown::SendInput, ^{WheelDown}
#If

; ==================================
; EDGE PDF: SIDE SCROLL (BACK BUTTON)
; ==================================

#If WinActive("ahk_exe msedge.exe") && GetKeyState("XButton1","P") && !GetKeyState("XButton2","P")
WheelUp::SendInput, +{WheelUp}
WheelDown::SendInput, +{WheelDown}
#If

; ==================================
; EXCEL: ZOOM (FORWARD BUTTON)
; ==================================

#If WinActive("ahk_exe EXCEL.EXE") && GetKeyState("XButton2","P") && !GetKeyState("XButton1","P")
WheelUp::SendInput, ^{WheelUp}
WheelDown::SendInput, ^{WheelDown}
#If


; ==================================
; EXCEL: HORIZONTAL SCROLL (BACK BUTTON)
; ==================================

#If WinActive("ahk_exe EXCEL.EXE") && GetKeyState("XButton1","P") && !GetKeyState("XButton2","P")
WheelUp::SendInput, {WheelLeft}
WheelDown::SendInput, {WheelRight}
#If


; ==================================
; ONE NOTE: ZOOM (FORWARD BUTTON)
; ==================================

#If WinActive("ahk_exe ONENOTE.EXE") && GetKeyState("XButton2","P") && !GetKeyState("XButton1","P")
WheelUp::SendInput, ^{WheelUp}
WheelDown::SendInput, ^{WheelDown}
#If


; ==================================
; ONE NOTE PDF: SIDE SCROLL (BACK BUTTON)
; ==================================

#If WinActive("ahk_exe ONENOTE.EXE") && GetKeyState("XButton1","P") && !GetKeyState("XButton2","P")
WheelUp::SendInput, +{WheelLeft}
WheelDown::SendInput, +{WheelRight}
#If
