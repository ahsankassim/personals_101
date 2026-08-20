#SingleInstance Force
#Persistent
SetTitleMatchMode, 2

; Wait for desktop to be ready
Process, Wait, explorer.exe
WinWait, ahk_class Shell_TrayWnd
Sleep, 30000

; Load all your scripts
#Include C:\Users\Ahsan\Documents\Tools\AutoHotkey\window_control.ahk
#Include C:\Users\Ahsan\Documents\Tools\AutoHotkey\mouse_setting.ahk
;#Include C:\AHK\Windows.ahk
