# 工作模式 · 可选勿扰开关

> 目标：进入工作模式时，用户自己决定要不要开勿扰；开了能减少干扰，结束能恢复。
> 日期：2026-12-05（距提交 2 天）

## 已在本机验证的技术结论（重要，别再重复试）

系统 `FocusSessionManager` 接口在普通未打包的 Electron 应用里**只能读、不能写**：

| 调用 | 结果 |
|---|---|
| `IsSupported` | ✅ True |
| `GetDefault()` | ✅ 可调用 |
| `IsFocusActive` | ✅ 可读 |
| `TryStartFocusSession()` | ❌ `UnauthorizedAccessException: Feature com.microsoft.windows.focussessionmanager.1 is not available` |
| `DeactivateFocus()` | ❌ 同上 |

**结论：不要尝试用这个 API 程序化开关系统勿扰。** 它需要 MSIX 打包 + 特定 capability，代价远超收益。

另外记住：系统勿扰**管不了微信自己播放的提示音**，它只压系统通知横幅和提示音。

## v1 交互设计

### 入口

工作模式开始前，在房间界面显示一个开关：

```
┌─────────────────────────────┐
│  开启勿扰通知            [●] │
│  系统通知会被静音，微信声音   │
│  需要单独关闭                │
└─────────────────────────────┘
```

- 默认：**开**（上次选择会被记住）
- 位置：开始工作按钮上方或旁边
- 文案里必须写明"微信声音需要单独关闭"，避免承诺做不到的事

### 状态显示

工作模式进行中，界面上显示：

```
🌙 勿扰中        （我们开启的）
🌙 勿扰未开启    （用户关掉了）
```

点击可以快速切回设置。

### 结束工作模式

- 如果勿扰是**我们开启的** → 自动恢复
- 如果是**用户自己开的** → 不动
- 用一个标记记录归属：`dndOpenedByApp: true/false`

## 实现方案

### 方案 A（推荐，约 30 分钟）

开关打开时，打开 Windows 设置页并显示指引，不直接改任何系统状态：

```js
// 主进程
import { shell } from 'electron'
shell.openExternal('ms-settings:notifications')
```

UI 上给出两步提示：

1. 打开顶部的「勿扰」开关
2. 微信提示音：微信 → 设置 → 通用 → 消息通知 → 关闭声音

优点：零风险、不碰系统状态、演示不会翻车。
缺点：需要用户手动点一下。

### 方案 B（可选，时间够再做，约 2 小时）

通过注册表关闭通知横幅，可逆：

```
HKCU\SOFTWARE\Microsoft\Windows\CurrentVersion\Notifications\Settings\
NOC_GLOBAL_SETTING_TOASTS_ENABLED  (DWORD)
  1 = 开启横幅，0 = 关闭
```

实现要点：

1. 开启前读取并保存原值到配置
2. 写入 0
3. 结束工作模式时写回原值
4. 应用启动时检查是否存在「未恢复」标记，自动恢复
5. 应用异常退出时，下次启动必须能恢复

风险：改的是用户系统设置，必须有恢复机制；演示后务必确认已恢复。

**建议：v1 只做 A。B 写进"开发展望"。**

## 数据结构

```json
{
  "workMode": {
    "dndEnabled": true,
    "dndOpenedByApp": false,
    "dndMethod": "settings-page"   // 或 "registry"
  }
}
```

## 不做

- 程序化开关系统专注/勿扰（API 不可用，已验证）
- 按应用静音（Core Audio，复杂）
- 关闭程序（App Guard，见 docs/reference/studynook，留到以后）
- 网站屏蔽

## 验收标准

- [ ] 开关状态重启后仍然记住
- [ ] 打开开关时会打开系统设置页，并显示正确提示
- [ ] 工作模式界面能显示当前勿扰状态
- [ ] 结束工作模式时，只恢复"自己开启的"勿扰
- [ ] 文案明确说明微信声音需要单独关闭
- [ ] 演示流程中不阻塞、不报错
