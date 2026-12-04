# 桌宠拖动修复 · 交接说明

日期：2026-12-04
状态：代码已改，**尚未运行验证**
涉及文件：4 个，均未提交

## 两个问题与根因

### 1. 按住桌宠会一直变大

根因：Windows 上透明无边框窗口在拖动时尺寸会偶发漂移；图片用 `h-full w-full`，
窗口一变大图片就跟着放大。

修复：
- 主进程每次移动窗口时用 `setBounds` 同时锁死 `width/height = PET_SIZE`（220）
- `pet.js` 监听 `resize`，尺寸一旦不是 220 立刻 `setSize` 拉回
- 渲染层 `img` 固定 `220px`，不跟随窗口缩放

### 2. 按住时往右下角自动漂移

根因：渲染层用 `event.screenX/screenY` 计算绝对位置。窗口一移动，浏览器会重算
`screenX`，每帧多出一点正偏移，形成「移动 → 坐标变化 → 再移动」的正反馈。

修复：拖动整体搬到主进程，用 `screen.getCursorScreenPoint()` 跟随系统光标，
渲染层不再参与坐标计算。

## 文件改动

### `src/main/pet.js`

```js
export const PET_SIZE = 220   // 原来是 const

// createPetWindow 内，ready-to-show 之后新增：
petWindow.on('resize', () => {
  if (!petWindow) return
  const [w, h] = petWindow.getSize()
  if (w !== PET_SIZE || h !== PET_SIZE) petWindow.setSize(PET_SIZE, PET_SIZE)
})
```

### `src/main/index.js`

- 第 1 行 import 增加 `screen`
- 删除 `pet:move` 和 `pet:position`
- 新增 `pet:drag-start` / `pet:drag-end`：

```js
let petDrag = null
let petDragTimer = null

ipcMain.on('pet:drag-start', () => {
  const pet = getPetWindow()
  if (!pet) return
  const cursor = screen.getCursorScreenPoint()
  const [x, y] = pet.getPosition()
  petDrag = { offsetX: cursor.x - x, offsetY: cursor.y - y }
  if (petDragTimer) clearInterval(petDragTimer)
  petDragTimer = setInterval(() => {
    const win = getPetWindow()
    if (!win || !petDrag) return
    const c = screen.getCursorScreenPoint()
    const nx = c.x - petDrag.offsetX
    const ny = c.y - petDrag.offsetY
    const [cx, cy] = win.getPosition()
    if (nx === cx && ny === cy) return
    win.setBounds({ x: nx, y: ny, width: PET_SIZE, height: PET_SIZE })
  }, 16)
})

ipcMain.on('pet:drag-end', () => {
  petDrag = null
  if (petDragTimer) { clearInterval(petDragTimer); petDragTimer = null }
})
```

### `src/preload/index.js`

```js
pet: {
  dragStart: () => ipcRenderer.send('pet:drag-start'),
  dragEnd: () => ipcRenderer.send('pet:drag-end'),
  savePosition: () => ipcRenderer.send('pet:save-position'),
  onWork: ...
}
```

`pet.move` 和 `pet.position` 已删除。

### `src/renderer/src/PetApp.jsx`

- `img` 的 class：`h-full w-full` → `h-[220px] w-[220px] shrink-0`，外层加 `overflow-hidden`
- 删除 `raf` ref
- `onPointerDown`：记录起点、`setPointerCapture`、发 `dragStart`
- `onPointerMove`：只更新 `moved` 距离（判断点击还是拖动），不再移动窗口
- `endDrag`：发 `dragEnd`；`moved < CLICK_SLOP` 算点击，否则保存位置
- 新增 `window` 的 `blur` 监听：拖动途中失焦时强制结束，防止桌宠黏住鼠标

## 需要验证的行为

1. 按住 3–5 秒不动 —— 大小不变、位置不动
2. 按住拖动 —— 跟随光标，松手停住
3. 快速拖动后松手 —— 保存位置，重启后位置还在
4. 短按不移动 —— 判定为点击，切打招呼动画
5. 拖动中切到别的窗口 —— 跟随立即停止
6. 从 100% 缩放的屏幕拖到 150% 缩放的屏幕（如有双屏）—— 不应跳变

## 注意事项

- `screen` 模块只能在 app ready 后使用；当前只在 IPC 回调里调用，安全
- 主进程用 `setInterval(16)` 轮询，只在拖动期间运行，结束会清除
- **不要**把坐标计算改回渲染层的 `screenX`，那正是漂移的来源
- 如果后续要改拖动行为，改动应集中在主进程 `pet:drag-start/end`

## 尚未完成

- 以上改动未运行验证
- 未提交到 git
