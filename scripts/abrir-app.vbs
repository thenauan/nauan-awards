' Abre o app (o atalho do instalar-app.bat): liga o servidor local escondido, se ainda nao estiver ligado,
' e abre o painel numa janela propria, sem barra de endereco. Funciona sem internet (so a votacao precisa dela).
Option Explicit
Dim sh, fs, root, port, url, http, up
Set sh = CreateObject("WScript.Shell")
Set fs = CreateObject("Scripting.FileSystemObject")
root = fs.GetParentFolderName(fs.GetParentFolderName(WScript.ScriptFullName))
port = "5501"
url = "http://localhost:" & port & "/admin.html"

Function Ligado()
  On Error Resume Next
  Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
  http.setTimeouts 500, 500, 500, 500
  http.Open "GET", "http://127.0.0.1:" & port & "/manifest.webmanifest", False
  http.Send
  Ligado = (Err.Number = 0 And http.Status = 200)
  Err.Clear
End Function

up = Ligado()
If Not up Then
  ' o servidor: Node.js ou, sem ele, Python
  If sh.Run("cmd /c where node", 0, True) = 0 Then
    sh.Run "cmd /c cd /d """ & root & """ && node scripts\serve.mjs " & port & " --app", 0, False
  ElseIf sh.Run("cmd /c where python", 0, True) = 0 Then
    sh.Run "cmd /c python -m http.server " & port & " --bind 127.0.0.1 --directory """ & root & "\web""", 0, False
  ElseIf sh.Run("cmd /c where py", 0, True) = 0 Then
    sh.Run "cmd /c py -m http.server " & port & " --bind 127.0.0.1 --directory """ & root & "\web""", 0, False
  Else
    MsgBox "Para abrir o app, instale o Node.js (nodejs.org) ou o Python (python.org) e abra de novo.", 48, "Nauan Awards"
    WScript.Quit
  End If
  Dim i
  For i = 1 To 20
    WScript.Sleep 250
    If Ligado() Then Exit For
  Next
End If

' janela propria: o Edge vem no Windows; sem ele, o Chrome; sem os dois, o navegador padrao
If sh.Run("cmd /c start """" msedge --app=" & url, 0, True) <> 0 Then
  If sh.Run("cmd /c start """" chrome --app=" & url, 0, True) <> 0 Then sh.Run url
End If
