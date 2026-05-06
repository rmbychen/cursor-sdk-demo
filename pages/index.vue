<template>
  <main class="page">
    <section class="hero">
      <div class="hero__content">
        <p class="eyebrow">Node.js + TypeScript + Nuxt + Less</p>
        <h1 class="title">PC / 移动端自适应示例</h1>
        <p class="subtitle">
          已配置全局 Less 与移动端 <code>viewport</code>；下面栅格会在窄屏自动变单列，在宽屏变多列。
        </p>

        <div class="actions">
          <a class="btn btn--primary" href="https://nuxt.com/docs" target="_blank" rel="noreferrer">Nuxt 文档</a>
          <NuxtLink class="btn btn--ghost" to="/">刷新首页</NuxtLink>
        </div>
      </div>

      <aside class="hero__aside" aria-label="项目信息">
        <div class="panel">
          <div class="panel__title">响应式信息面板</div>
          <dl class="facts">
            <div class="facts__row">
              <dt>全局样式</dt>
              <dd><code>assets/css/main.less</code></dd>
            </div>
            <div class="facts__row">
              <dt>组件内 Less</dt>
              <dd><code>&lt;style scoped lang="less"&gt;</code></dd>
            </div>
            <div class="facts__row">
              <dt>启动命令</dt>
              <dd><code>npm run dev</code></dd>
            </div>
          </dl>
        </div>
      </aside>
    </section>

    <section class="grid-section" aria-label="响应式栅格示例">
      <h2 class="section-title">响应式卡片栅格</h2>
      <div class="cards">
        <article v-for="n in 6" :key="n" class="card">
          <h3 class="card__title">卡片 {{ n }}</h3>
          <p class="card__body">拖动浏览器宽度：&lt;720px 单列；720–1023px 两列；≥1024px 三列。</p>
        </article>
      </div>
    </section>
  </main>
</template>

<style scoped lang="less">
@slate-900: #0f172a;
@slate-700: #334155;
@slate-600: #475569;
@slate-500: #64748b;
@slate-200: #e2e8f0;
@slate-100: #f1f5f9;

.page {
  color: @slate-900;
}

.hero {
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: clamp(16px, 2.6vw, 28px);
  align-items: start;
}

@media (max-width: 900px) {
  .hero {
    grid-template-columns: 1fr;
  }
}

.eyebrow {
  margin: 0 0 10px;
  font-size: 12px;
  font-weight: 650;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: @slate-500;
}

.title {
  margin: 0;
  font-size: clamp(28px, 4vw, 44px);
  line-height: 1.05;
}

.subtitle {
  margin: 14px 0 0;
  max-width: 58ch;
  color: @slate-700;
  line-height: 1.65;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 18px;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 14px;
  border-radius: 10px;
  text-decoration: none;
  border: 1px solid transparent;
  font-weight: 650;
}

.btn--primary {
  background: #2563eb;
  color: #fff;
}
.btn--primary:hover {
  background: #1d4ed8;
}

.btn--ghost {
  background: transparent;
  border-color: #cbd5e1;
  color: @slate-900;
}
.btn--ghost:hover {
  border-color: #94a3b8;
}

.panel {
  border: 1px solid @slate-200;
  border-radius: 16px;
  padding: 14px;
  background: rgba(255, 255, 255, 0.72);
  box-shadow: 0 14px 50px rgba(2, 6, 23, 0.08);
}

.panel__title {
  margin: 0 0 12px;
  font-weight: 750;
}

.facts {
  margin: 0;
}

.facts__row {
  display: grid;
  grid-template-columns: 120px 1fr;
  gap: 10px;
  padding: 10px 0;
  border-top: 1px dashed @slate-200;
}

.facts__row:first-of-type {
  border-top: 0;
  padding-top: 0;
}

dt {
  margin: 0;
  color: @slate-500;
  font-size: 13px;
}

dd {
  margin: 0;
  word-break: break-word;
}

code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace;
  font-size: 12.5px;
  color: @slate-900;
  background: @slate-100;
  border: 1px solid @slate-200;
  padding: 2px 6px;
  border-radius: 8px;
}

.grid-section {
  margin-top: 28px;
}

.section-title {
  margin: 0 0 14px;
  font-size: 18px;
}

.cards {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(12, 1fr);
}

.card {
  grid-column: span 12;
  border: 1px solid @slate-200;
  border-radius: 14px;
  padding: 14px;
  background: rgba(255, 255, 255, 0.78);
  backdrop-filter: blur(6px);
}

@media (min-width: 720px) {
  .card {
    grid-column: span 6;
  }
}

@media (min-width: 1024px) {
  .card {
    grid-column: span 4;
  }
}

.card__title {
  margin: 0;
  font-size: 15px;
}

.card__body {
  margin: 8px 0 0;
  color: @slate-600;
  line-height: 1.6;
}
</style>
