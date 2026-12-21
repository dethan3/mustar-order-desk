import './home.css';
import printSamples from './print-samples.webp' with { type: 'file' };

const services = [
  ['个性化标识', '桌牌、编号牌和文字浮雕，可按你的文字、尺寸和使用场景定制。'],
  ['摆件与展示模型', '可以从草图、参考照片或已有模型开始，先确认造型和成品尺寸。'],
  ['零件复刻与改型', '可提供旧件照片、关键尺寸和安装位置。需要装配的零件会先确认配合要求。'],
];

export function home(brand) {
  return `<div class="landing">
    <header class="landing-nav"><div class="landing-wrap nav-inner">
      <a href="./" aria-label="模境首页">${brand}</a>
      <nav aria-label="首页导航"><a href="#request">提交需求</a><a href="#services">定制范围</a><a href="#details">定制须知</a></nav>
    </div></header>
    <main id="main-content">
      <section class="landing-hero landing-wrap" aria-labelledby="hero-heading">
        <div class="hero-copy">
          <p class="hero-category">3D 打印模型定制</p>
          <h1 id="hero-heading">把你的想法<br>做成 <em>3D 模型</em></h1>
          <p class="hero-description">从一张参考图、一份草图或一个旧零件开始。告诉我们模型用在哪里、希望做多大，你可以先看方案，确认后再获取模型文件。</p>
          <div class="hero-actions">
            <a class="button primary" href="#request">提交定制需求</a>
            <a class="button secondary" href="?order=M-1045">查看交付示例 <span aria-hidden="true">↗</span></a>
          </div>
        </div>
        <figure class="hero-photo">
          <img src="${printSamples}" alt="绿色晶格试件、浅色雕塑件和深绿色安装支架等 3D 打印样品" width="1672" height="941" fetchpriority="high">
        </figure>
      </section>
      <section class="landing-wrap request-section" id="request" aria-labelledby="request-heading">
        <div class="request-layout">
          <div class="request-intro">
            <h2 id="request-heading">提交定制需求</h2>
            <p>告诉我们你想做什么。手边有照片或草图，也可以直接发上来。</p>
          </div>
          <div class="request-card">
          <form id="public-request">
            <label for="request-description">需求描述</label>
            <textarea id="request-description" name="description" rows="3" maxlength="1000" placeholder="例如：想做一个宽 120 mm 的桌牌，文字是「山间工作室」"></textarea>
            <label class="upload-area" for="request-images">
              <span class="upload-icon" aria-hidden="true">↑</span>
              <span><strong>添加参考图片</strong><small>JPG、PNG 或 WebP，最多 3 张，每张 5 MB</small></span>
              <input id="request-images" name="images" type="file" accept="image/jpeg,image/png,image/webp" multiple>
            </label>
            <ul id="request-files" class="request-files" aria-label="已选图片"></ul>
            <p class="form-error" id="request-error" role="alert" hidden></p>
            <button class="button primary" type="submit">提交需求 <span aria-hidden="true">→</span></button>
            <small class="fine">演示需求和图片将保存在当前浏览器。</small>
          </form>
          </div>
        </div>
      </section>
      <section class="landing-wrap feature-section" id="services">
        <div class="section-heading"><h2>可以定制什么</h2></div>
        <div class="feature-grid">${services.map(([title, description], index) => `<article class="feature"><span class="feature-icon feature-icon-${index}" aria-hidden="true"></span><h3>${title}</h3><p>${description}</p></article>`).join('')}</div>
      </section>
      <section class="landing-wrap feature-section" id="details">
        <div class="section-heading"><h2>定制须知</h2></div>
        <div class="customer-info">
          <article><h3>准备哪些资料？</h3><p>有参考图、草图或已有 3D 文件都可以提供。用于安装或替换的零件，请补充安装位置和关键尺寸。</p></article>
          <article><h3>最终拿到什么？</h3><p>你可以在订单页查看预览、价格、交期和约定的交付格式。确认方案后，从同一页面获取模型文件。</p></article>
        </div>
      </section>
    </main>
    <footer class="landing-footer"><div class="landing-wrap footer-inner">${brand}<span>3D 打印模型定制</span></div></footer>
  </div>`;
}
