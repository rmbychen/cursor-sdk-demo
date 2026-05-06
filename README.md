# Nuxt + TypeScript + Less 示例项目

这是一个可直接启动的 **Nuxt 3** 项目模板，技术栈为 **Node.js + TypeScript + Nuxt + Less**，并内置了一个 **PC / 移动端自适应** 的首页示例（全局 Less + 组件内 `scoped lang="less"` + `viewport`）。

## 环境要求

- **推荐**：Node.js **22+**（仓库根目录已提供 `.nvmrc`，可用 `nvm use`）
- **Nuxt**：**3.21.x**（与当前工具链/依赖解析更匹配；不再使用旧版 `overrides`）

## 安装依赖

```bash
cd nuxt-less-demo
# 如使用 nvm：先切到 Node 22（读取 .nvmrc）
nvm use
npm install
```

## 本地开发

```bash
npm run dev
```

默认访问：`http://localhost:3000`

## 生产构建

```bash
npm run build
npm run preview
```

## 你可能会改的文件

- **全局 Less**：`assets/css/main.less`（已在 `nuxt.config.ts` 的 `css` 中引入）
- **页面**：`pages/index.vue`（含 `<style scoped lang="less">` 示例）
- **站点头部（含 viewport）**：`nuxt.config.ts` → `app.head`
