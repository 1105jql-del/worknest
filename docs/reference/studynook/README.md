# StudyNook 参考实现

来源：https://github.com/Amorgabab/StudyNook （MIT 许可，许可证见同目录 LICENSE）
用途：仅作「安静模式 / App Guard」的实现参考，**不要直接运行这些文件**。

## 文件

| 文件 | 作用 |
|---|---|
| `processes.js` | 列出进程、判断是否有可见窗口、关闭进程 |
| `planner.js` | 纯逻辑：根据黑名单/白名单决定关哪些进程 |
| `guardian.js` | 守护循环：定时扫描、警告、关闭、放行 |
| `catalog.js` | 干扰程序目录、NEVER_KILL 系统进程保护名单 |
| `LICENSE` | 原项目 MIT 许可证 |

## 核心做法

**列进程**

```
tasklist /fo csv /nh
powershell (Get-Process | Where-Object { $_.MainWindowHandle -ne 0 }).Id
```

第二行给出「有可见窗口」的 PID；白名单模式下只关这类进程，不碰后台和托盘程序。

**关进程**

```
taskkill /pid <PID> /f /t
```

`/t` 会连同子进程一起结束。

**安全护栏**（顺序）

1. `NEVER_KILL` 系统进程名单（explorer、dwm、svchost、输入法、显卡驱动、gamebar 等）
2. 自己的 PID
3. `allowOnce` 临时放行（默认 5 分钟）
4. 白名单模式下的白名单进程
5. 白名单为空时，不做任何关闭（防止误关一切）

**两种模式**

- `block`：只关黑名单里的进程
- `allow`：关掉除白名单之外、且有可见窗口的进程

**强度**

- `gentle`：弹警告 + 倒计时，超时再关
- `instant`：直接关
- `remind`：只提醒，不关

## 手动选择是怎么做的

`catalog.js` 里的 `DISTRACTION_CATALOG` 是一个预置清单，每条形如：

```js
{ id: 'discord', label: 'Discord', emoji: '💬',
  procs: { win: ['discord', 'discordptb'], mac: ['discord'], linux: ['discord'] } }
```

用户从这份目录里**勾选**要屏蔽的项，勾选结果以 `{ label, procs, enabled }` 存进设置。
也就是说：**手动选择是主交互，自动匹配只是提供候选**。

预置白名单 `SAFE_ALLOW_SEED_APPS`：

```
chrome, msedge, firefox, code, notepad, winword, excel, powerpnt,
onenote, anki, obsidian, notion, zoom, explorer
```

## 接入时的注意

- `taskkill /f` 是强制结束，未保存内容会丢；演示或正式使用都应先给警告倒计时
- 不要把 AI 工具、编辑器、终端放进默认黑名单
- 如果复制了这里的代码片段，保留 MIT 声明
