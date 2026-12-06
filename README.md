# 工作间 worknest

Windows 桌面端专注工作台。产品范围见 [PROJECT.md](PROJECT.md)，决策理由见 [docs/decisions-workspace.md](docs/decisions-workspace.md)，
产品说明见 [docs/product-proposal.md](docs/product-proposal.md)。

**在线预览（网页版）**：https://1105jql-del.github.io/worknest/ —— 预置示例 App，
可体验添加 App、资料库、卡片墙、工作模式计时与多平台搜索（搜索会真实打开结果页）。

## 开发

双击项目根目录的 `dev.bat` 即可启动（推荐，省得配终端）。

或者在项目目录用终端：

```bash
npm install        # 首次
npm run dev        # 启动开发模式（弹窗 + 热更新）
```

## 网页预览版

浏览器里跑同一套界面（没有桌宠、不能启动本地 App，搜索会真实打开结果页）：

```bash
npm run preview:web     # 本地开发预览，http://localhost:5174
npm run build:web       # 生成静态文件到 webpreview/，可直接部署到任何静态托管
```

## 打包 exe

```bash
npm run dist
```

产物在 `release/worknest-0.1.0.exe`（portable，双击即开，无需安装）。

## 目录

```
src/main/        Electron 主进程（窗口、系统 API、以后启动 App / 开浏览器）
src/preload/     给渲染进程的最小桥接 API（window.worknest）
src/renderer/    React + Tailwind 界面
electron.vite.config.mjs
electron-builder.yml   打包配置
```

## 已知坑

- 如果 `npm install` 后 `npx electron --version` 报错、`node_modules/electron` 里没有 `dist/`，
  说明 npm 拦了 electron 的安装脚本，手动补一次：
  `cd node_modules/electron && node install.js`
