import './style.css';
import { approveGeneration, checkRequirement, finishGeneration, startGeneration } from './provider-flow.js';
import { controlPanel } from './control.js';
import { modelFile, modelLabel, paintModel } from './models.js';
import { home } from './home.js';
import { validateReferences, saveReferences, removeReferences, loadReferences } from './reference-images.js';
import { stages, loadOrders, saveOrders, orderSnapshot, readSnapshot } from './orders.js';

const app = document.querySelector('#app');
const state = { orders: loadOrders(), id: null, filter: 'all', query: '', controlFilter: 'all', controlQuery: '', modal: '', notice: '' };
const categories = ['名牌标识', '外观造型', '零件复刻', '其他'];
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const button = (action, label, style = 'secondary') => `<button class="button ${style}" data-action="${action}">${label}</button>`;
const field = (label, name, value = '', type = 'text', required = true) => `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${required ? 'required' : ''} ${type === 'number' ? 'min="1" max="10000"' : ''}></label>`;
const options = values => values.map(value => `<option>${value}</option>`).join('');
const badge = status => `<span class="badge ${stages[status].tone}">${stages[status].label}</span>`;
let referenceUrls = [];
const referenceGallery = order => order.referenceCount
  ? `<div class="reference-gallery" data-reference-order="${esc(order.id)}">正在读取参考图片…</div>`
  : '';

async function renderReferences(container) {
  if (!container) return;
  try {
    const files = await loadReferences(container.dataset.referenceOrder);
    if (!container.isConnected) return;
    container.replaceChildren();
    for (const file of files) {
      const url = URL.createObjectURL(file);
      referenceUrls.push(url);
      const image = document.createElement('img');
      image.src = url;
      image.alt = file.name;
      container.append(image);
    }
    if (!files.length) container.textContent = '此浏览器没有这笔订单的参考图片。';
  } catch {
    if (container.isConnected) container.textContent = '暂时无法读取本地参考图片。';
  }
}

const current = () => state.orders.find(order => order.id === state.id);
const routeParams = new URLSearchParams(location.search);
const clientId = () => routeParams.get('order');
const internalView = () => ['workbench', 'control'].includes(routeParams.get('view'));
const adminPreview = () => sessionStorage.getItem('mustar-admin-preview') === '1';
const customerUrl = order => {
  const url = new URL(location.href);
  url.search = new URLSearchParams({ order: order.id });
  url.hash = new URLSearchParams({ demo: orderSnapshot(order) });
  return url.href;
};
const brand = '<div class="brand"><span class="brand-mark">M<span>.</span></span><span>模境 <small>MUSTAR</small></span></div>';

function commit(order, patch, event) {
  Object.assign(order, patch, { updatedAt: Date.now() });
  order.history.push(event);
  saveOrders(state.orders);
}

function notify(message) {
  state.notice = message;
  render();
  setTimeout(() => {
    if (state.notice !== message) return;
    state.notice = '';
    document.querySelector('.notice')?.remove();
  }, 2800);
}

function filteredOrders() {
  return state.orders.filter(order => {
    const matchesStage = state.filter === 'all' || order.status === state.filter;
    const matchesSearch = [order.id, order.title, order.customer].some(v => v.toLowerCase().includes(state.query.toLowerCase()));
    return matchesStage && matchesSearch;
  });
}

function queue() {
  const rows = filteredOrders();
  return `<section class="panel queue"><div class="panel-header"><div><h2>订单队列</h2><p>共 <span id="order-count">${rows.length}</span> 笔订单</p></div><input id="search" type="search" aria-label="搜索订单" value="${esc(state.query)}" placeholder="搜索订单或客户"></div>
    <div class="filters" aria-label="订单状态">${[['all','全部'], ...Object.entries(stages).map(([id,stage]) => [id,stage.label])].map(([id,label]) => `<button data-filter="${id}" aria-pressed="${state.filter === id}">${label}</button>`).join('')}</div>
    <div class="order-list" id="order-list">${orderRows(rows)}</div></section>`;
}

function orderRows(rows) {
  return rows.length ? rows.map(order => `<button class="order-row ${state.id === order.id ? 'selected' : ''}" data-order="${order.id}">
    <span class="order-icon">${esc(order.type.slice(0, 1))}</span><span class="order-name"><strong>${esc(order.title)}</strong><small>${order.id} · ${esc(order.customer)} · ${esc(order.type)}</small></span>${badge(order.status)}<span class="arrow" aria-hidden="true">›</span>
    </button>`).join('') : '<p class="empty">没有符合条件的订单。</p>';
}

function detail(order) {
  if (!order) return '<aside class="panel detail empty">选择一个订单查看详情。</aside>';
  const actions = {
    intake: button('copy', '复制补资料链接', 'primary'),
    review: button('supplement', '请客户补充') + button('check', '检查需求', 'primary'),
    ready: button('check', '编辑生成规格') + button('generate', '开始 AI 生成', 'primary'),
    generating: '',
    inspection: button('draft-file', '下载样件') + button('retry', '退回需求检查') + button('proposal', '质检通过并发客户', 'primary'),
    making: button('reopen', '转回需求检查', 'primary'),
    approval: button('copy', '复制确认链接', 'primary'),
    delivery: button('copy', '复制交付链接', 'primary'),
    done: button('copy', '复制订单链接'),
  };
  return `<aside class="panel detail"><div class="detail-head"><div class="detail-id">${order.id} ${badge(order.status)}</div><h2>${esc(order.title)}</h2><p>${esc(order.customer)} · ${esc(order.type)}${order.route ? ' · ' + esc(order.route) : ''}</p></div>
    <div class="detail-body"><h3>需求摘要</h3><dl><div><dt>用途</dt><dd>${esc(order.use || '待补充')}</dd></div><div><dt>尺寸</dt><dd>${esc(order.size || '待补充')}</dd></div></dl><p>${esc(order.notes || '暂无备注')}</p>${order.files.length ? `<p class="attachment">${order.files.map(esc).join(' · ')}</p>` : ''}${referenceGallery(order)}
    ${order.checked && ['ready','generating','inspection'].includes(order.status) ? `<div class="proposal"><h3>已确认的生成规格</h3><p>${esc(order.checked.notes)}</p><strong>宽 ${esc(order.checked.width)} mm · ${order.checked.format}</strong></div>` : ''}
    ${order.status === 'ready' ? '<p class="fine">原型会生成尺寸匹配的演示 STL，正式 AI 服务尚未接入。</p>' : ''}
    ${order.status === 'generating' ? '<p role="status">正在生成演示样件…</p>' : ''}
    ${order.status === 'inspection' && order.generation ? `${modelPreview(order.generation.width, order.generation.model)}<p>${modelLabel(order.generation.model)} · 宽 ${esc(order.generation.width)} mm · STL</p><p>核对样件后再发给客户。</p>` : ''}
    ${order.revision ? `<p class="attachment">客户修改要求：${esc(order.revision)}</p>` : ''}
    ${order.supplement ? `<p class="attachment">待补充：${esc(order.supplement)}</p>` : ''}
    ${order.proposal ? `<div class="proposal"><h3>交付方案</h3><p>${esc(order.proposal.summary)}</p><strong>¥${esc(order.proposal.price)} · ${esc(order.proposal.due)}</strong></div>` : ''}
    <div class="activity"><h3>订单记录</h3><ol>${[...order.history].reverse().map(event => `<li>${esc(event)}</li>`).join('')}</ol></div></div>
    <div class="detail-footer"><a class="button secondary" href="${esc(customerUrl(order))}">打开客户页 ↗</a>${actions[order.status]}</div></aside>`;
}

function modelPreview(width, model) {
  return `<div class="model-preview preview-canvas"><canvas width="720" height="280" data-model="${esc(model || '')}" data-width="${esc(width)}" role="img" aria-label="${modelLabel(model)}预览"></canvas></div>`;
}

function internalHeader(view) {
  return `<header class="top"><div class="top-inner"><a class="brand-home" href="./" aria-label="返回模境首页">${brand}</a><nav class="internal-nav" aria-label="内部导航"><a href="?view=workbench" ${view === 'workbench' ? 'aria-current="page"' : ''}>服务商工作台</a><a href="?view=control" ${view === 'control' ? 'aria-current="page"' : ''}>全局中控</a></nav></div></header>`;
}

function control() {
  const content = adminPreview() ? controlPanel({orders:state.orders, filter:state.controlFilter, query:state.controlQuery, esc, badge})
    : `<main class="workspace"><section class="panel control-access"><h1>全局任务中控</h1><p>此视图用于演示管理员可以查看的全局任务数据。</p>${button('admin-preview', '进入管理员演示', 'primary')}</section></main>`;
  return internalHeader('control') + content;
}

function workspace() {
  const metrics = [['待检查需求', 'review'], ['待质检模型', 'inspection'], ['待客户确认', 'approval']];
  return internalHeader('workbench') + `<main class="workspace"><div class="heading"><div><h1>服务商工作台</h1><p>检查需求、生成模型并跟进客户确认。</p></div>${button('new', '＋ 新建询单', 'primary')}</div>
    <div class="metrics">${metrics.map(([label, stage]) => `<button class="metric metric-filter" data-filter="${stage}" aria-pressed="${state.filter === stage}"><span>${label}</span><strong>${state.orders.filter(order => order.status === stage).length}</strong></button>`).join('')}</div>
    <div class="layout">${queue()}${detail(current())}</div></main>`;
}

function customer(order) {
  if (!order) return `<header class="top"><div class="top-inner">${brand}</div></header><main class="customer"><div class="panel customer-card"><h1>这个订单链接无法使用</h1><p>可以请销售重新发送链接，或先打开一个示例订单。</p><div class="customer-actions"><a class="button primary" href="?order=M-1045">查看示例订单</a><a class="button secondary" href="./">返回首页</a></div></div></main>`;
  const status = {
    intake: () => `<h2>补充定制需求</h2>${order.supplement ? `<p class="submitted-description">${esc(order.supplement)}</p>` : ''}<form id="intake-form">${field('用在哪里？', 'use', order.use)}${field('期望尺寸（请注明单位）', 'size', order.size)}<label>补充说明<textarea name="notes" rows="3">${esc(order.notes)}</textarea></label><label>参考图片或模型<input name="files" type="file" multiple></label><p class="fine">演示会记录文件名。</p><button class="button primary">提交需求</button></form>`,
    review: () => `<h2>资料已收到</h2><p>${order.revision ? '修改申请已提交，服务团队会重新核对需求。' : '方案准备好后，可回到此页查看。'}</p>${order.notes ? `<p class="submitted-description">${esc(order.notes)}</p>` : ''}${referenceGallery(order)}`,
    making: () => '<h2>正在准备方案</h2><p>如需补充说明，可通过原微信对话联系服务团队。</p>',
    ready: () => '<h2>需求已核对</h2><p>服务团队将按确认的规格准备模型。</p>',
    generating: () => '<h2>正在准备模型</h2><p>方案发出后，可以回到此页确认。</p>',
    inspection: () => '<h2>模型正在检查</h2><p>检查完成后，可以回到此页查看方案。</p>',
    approval: () => `<h2>确认交付方案</h2>${proposal(order)}<div class="customer-actions">${order.proposal ? button('revision', '申请修改') + button('accept', '确认方案', 'primary') : ''}</div>`,
    delivery: () => `<h2>文件已准备好</h2>${proposal(order)}${order.proposal ? button('download', '下载演示 STL', 'primary') : ''}`,
    done: () => `<h2>订单已交付</h2>${proposal(order)}${order.proposal ? button('download', '再次下载演示 STL', 'primary') : ''}`,
  };
  const step = { intake:0, review:1, making:1, ready:1, generating:1, inspection:1, approval:2, delivery:3, done:3 }[order.status];
  return `<header class="top customer-top"><div class="top-inner">${brand}<span class="portal-label">客户订单</span></div></header>
    <main class="customer"><section class="customer-heading"><div class="detail-id">${order.id} ${badge(order.status)}</div><h1>${esc(order.title)}</h1><p>${esc(order.type)} · ${esc(order.customer)}</p>
    <ol class="progress" aria-label="订单进度">${['提交资料','准备方案','确认方案','获取模型'].map((label, index) => `<li class="${index < step ? 'complete' : ''}" ${index === step ? 'aria-current="step"' : ''}><span>${index < step ? '✓' : index + 1}</span>${label}</li>`).join('')}</ol></section>
    <section class="panel customer-card">${status[order.status]()}</section></main>`;
}

function proposal(order) {
  const p = order.proposal;
  if (!p) return '<p>交付方案暂不可用，请联系销售确认。</p>';
  return `<div class="proposal">${modelPreview(p.width, p.model)}<p>${esc(p.summary)}</p><dl><div><dt>报价</dt><dd>¥${esc(p.price)}</dd></div><div><dt>交期</dt><dd>${esc(p.due)}</dd></div></dl></div>`;
}

function modal() {
  const order = current();
  const content = {
    new: ['新建询单', `<form id="new-form">${field('订单名称', 'title')}${field('客户称呼', 'customer')}<label>定制品类<select name="type">${options(categories)}</select></label><label>客户描述<textarea name="notes" rows="3"></textarea></label><button class="button primary">创建询单</button></form>`],
    check: ['检查需求', order ? `<form id="check-form">${field('使用场景', 'use', order.checked?.use || order.use)}${field('目标宽度（mm）', 'width', order.checked?.width || order.size?.match(/\d+(?:\.\d+)?/)?.[0], 'number')}<label>生成要求<textarea name="notes" rows="3" required>${esc(order.checked?.notes || order.notes)}</textarea></label><label class="checkbox-line"><input name="checked" type="checkbox" required>已核对用途、尺寸及参考资料，客户要求适合生成 STL</label><p class="form-error" role="alert" hidden></p><button class="button primary">确认规格</button></form>` : ''],
    supplement: ['请客户补充', '<form id="supplement-form"><label>需要客户补充什么？<textarea name="supplement" rows="4" required></textarea></label><p class="form-error" role="alert" hidden></p><button class="button primary">保存补充要求</button></form>'],
    proposal: ['质检并发客户', `<form id="proposal-form">${field('报价（元）', 'price', '', 'number').replace('min="1"', 'min="0"')}${field('预计交期', 'due', '确认后可下载')}<label>交付说明<textarea name="summary" rows="3" required placeholder="说明交付范围和文件格式"></textarea></label><label class="checkbox-line"><input name="inspected" type="checkbox" required>已核对样件尺寸、外观和文件可用性</label><p class="form-error" role="alert" hidden></p><button class="button primary">发布方案并获取微信链接</button></form>`],
    revision: ['申请修改', '<form id="revision-form"><label>希望怎么改？<textarea name="reason" rows="4" required></textarea></label><button class="button primary">提交修改说明</button></form>'],
    copy: ['分享订单', order ? `<label>客户链接<input id="share-link" readonly value="${esc(customerUrl(order))}"></label><p class="fine">此链接可在其他浏览器打开当前演示状态。不同设备上的修改各自保存。</p>${button('copy-link','复制链接','primary')}` : ''],
  }[state.modal];
  return content ? `<dialog aria-labelledby="dialog-title"><div class="dialog-head"><h2 id="dialog-title">${content[0]}</h2><button class="close" data-action="close" aria-label="关闭">×</button></div>${content[1]}</dialog>` : '';
}

function render() {
  const id = clientId();
  if (id) {
    state.id = id;
    const local = current();
    const shared = readSnapshot(id, new URLSearchParams(location.hash.slice(1)).get('demo'));
    if (shared && (!local || shared.updatedAt > (local.updatedAt || 0))) {
      state.orders = state.orders.filter(order => order.id !== id);
      state.orders.push(shared);
    }
  }
  referenceUrls.forEach(url => URL.revokeObjectURL(url));
  referenceUrls = [];
  const view = routeParams.get('view');
  const order = current();
  document.title = id ? `${order?.title || '客户订单'} · 模境客户订单` : view === 'control' ? '全局任务中控 · 模境' : view === 'workbench' ? '3D 服务商工作台 · 模境' : '模境 · 3D 打印模型定制';
  app.innerHTML = (id ? customer(order) : view === 'workbench' ? workspace() : view === 'control' ? control() : home(brand)) + modal() + (state.notice ? `<div class="notice" role="status">${esc(state.notice)}</div>` : '');
  void renderReferences(app.querySelector('[data-reference-order]'));
  app.querySelectorAll('canvas[data-model]').forEach(paintModel);
  const dialog = document.querySelector('dialog');
  if (dialog) {
    dialog.addEventListener('cancel', () => { state.modal = ''; render(); });
    dialog.showModal();
  }
}

app.addEventListener('click', async event => {
  const target = event.target.closest('[data-action],[data-order],[data-filter],[data-control-filter]');
  if (!target) return;
  if (target.dataset.order) { state.id = target.dataset.order; render(); return; }
  if (target.dataset.filter) { state.filter = target.dataset.filter; render(); return; }
  if (target.dataset.controlFilter) { state.controlFilter = target.dataset.controlFilter; render(); return; }
  const action = target.dataset.action;
  if (action === 'admin-preview') sessionStorage.setItem('mustar-admin-preview', '1');
  const order = current();
  if (['new','check','supplement','proposal','revision','copy'].includes(action)) state.modal = action;
  if (action === 'close') state.modal = '';
  if (action === 'copy-link') {
    const input = document.querySelector('#share-link');
    try {
      await navigator.clipboard.writeText(input.value);
      state.modal = '';
      notify('订单链接已复制');
    } catch {
      input.select();
      return;
    }
  }
  if (action === 'generate') {
    const patch = startGeneration(order);
    if (patch) {
      commit(order, patch, '服务商启动演示生成');
      scheduleGeneration(order);
    }
  }
  if (action === 'draft-file' && order.status === 'inspection') downloadModel(order, order.generation);
  if (action === 'retry' || action === 'reopen') {
    commit(order, { status:'review', checked:null, generation:null, proposal:null }, '服务商退回需求检查');
  }
  if (action === 'accept') commit(order, { status:'delivery' }, '客户已确认方案，演示文件可以下载');
  if (action === 'download') {
    downloadModel(order, order.proposal);
    if (order.status !== 'done') commit(order, { status:'done' }, '客户已请求下载模型');
  }
  if (action !== 'copy-link') render();
});

function downloadModel(order, model) {
  const url = URL.createObjectURL(modelFile(Number(model.width), model.model));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${order.id}-${model.model || 'sample-base'}.stl`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const generationTimers = new Map();
function scheduleGeneration(order) {
  if (order.status !== 'generating' || !order.generation || generationTimers.has(order.id)) return;
  const delay = Math.max(0, order.generation.readyAt - Date.now());
  generationTimers.set(order.id, setTimeout(() => {
    generationTimers.delete(order.id);
    state.orders = loadOrders();
    const pending = state.orders.find(item => item.id === order.id);
    if (!pending) return;
    const patch = finishGeneration(pending);
    if (!patch) { scheduleGeneration(pending); return; }
    commit(pending, patch, '演示 STL 已生成，等待服务商质检');
    render();
  }, delay));
}

function requestError(form, message) {
  const error = form.querySelector('#request-error');
  error.textContent = message;
  error.hidden = !message;
}

async function submitPublicRequest(form, data) {
  const description = String(data.get('description') || '').trim();
  const images = data.getAll('images').filter(file => file.name);
  const issue = validateReferences(images) ||
    (description.length > 1000 ? '需求描述请控制在 1000 字以内。' : '') ||
    (!description && !images.length ? '请填写需求描述，或添加至少一张参考图片。' : '');
  requestError(form, issue);
  if (issue) return;
  const submit = form.querySelector('[type="submit"]');
  if (submit.disabled) return;
  submit.disabled = true;
  submit.textContent = '正在提交…';
  const id = 'M-' + crypto.randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase();
  const order = {
    id,
    title: description.replace(/\s+/g, ' ').slice(0, 28) || '图片定制需求',
    notes: description, customer: '网站客户', type: '其他', status: 'review',
    route: '', files: images.map(file => file.name), referenceCount: images.length,
    updatedAt: Date.now(), history: ['客户从首页提交需求'],
  };
  let imagesSaved = false;
  try {
    if (images.length) {
      await saveReferences(id, images);
      imagesSaved = true;
    }
    saveOrders([order, ...loadOrders()]);
  } catch {
    if (imagesSaved) await removeReferences(id).catch(() => {});
    requestError(form, '无法保存需求，请检查浏览器存储权限后重试。');
    submit.disabled = false;
    submit.textContent = '提交需求';
    return;
  }
  const next = new URL(location.href);
  next.search = new URLSearchParams({ order: id });
  next.hash = '';
  location.assign(next.href);
}

app.addEventListener('submit', async event => {
  event.preventDefault();
  const data = new FormData(event.target);
  if (event.target.id === 'public-request') {
    await submitPublicRequest(event.target, data);
    return;
  }
  const order = current();
  const values = Object.fromEntries(data);
  switch (event.target.id) {
    case 'new-form': {
      const id = 'M-' + Date.now().toString(36).toUpperCase();
      state.orders.unshift({ ...values, id, files:[], status:'intake', route:'', updatedAt:Date.now(), history:['销售创建询单'] });
      state.id = id;
      state.filter = 'all';
      state.query = '';
      saveOrders(state.orders);
      state.modal = 'copy';
      render();
      return;
    }
    case 'intake-form':
      commit(order, { use:values.use, size:values.size, notes:values.notes, files:data.getAll('files').filter(file => file.name).map(file => file.name), status:'review', supplement:'', checked:null, generation:null }, '客户已提交需求');
      break;
    case 'check-form':
    case 'supplement-form':
    case 'proposal-form': {
      const formId = event.target.id;
      const isProposal = formId === 'proposal-form';
      const needsSupplement = formId === 'supplement-form';
      const patch = isProposal ? approveGeneration(order, values) : checkRequirement(order, values, needsSupplement);
      if (!patch) {
        const error = event.target.querySelector('.form-error');
        error.textContent = isProposal ? '请完整填写交付方案并确认质检。' : '请填完整检查信息，目标宽度应在 1–1000 mm。';
        error.hidden = false;
        return;
      }
      commit(order, patch, isProposal ? '质检通过，方案已发布到客户页' : needsSupplement ? '已登记需补充的资料' : '服务商确认生成规格');
      state.modal = isProposal || needsSupplement ? 'copy' : '';
      render();
      return;
    }
    case 'revision-form':
      commit(order, { status:'review', checked:null, generation:null, proposal:null, revision:values.reason }, '客户申请修改：' + values.reason);
      break;
    default: return;
  }
  state.modal = '';
  render();
});

app.addEventListener('input', event => {
  if (event.target.id === 'control-search') {
    const caret = event.target.selectionStart;
    state.controlQuery = event.target.value;
    render();
    const search = document.querySelector('#control-search');
    search.focus();
    search.setSelectionRange(caret, caret);
    return;
  }
  if (event.target.id !== 'search') return;
  state.query = event.target.value;
  const rows = filteredOrders();
  document.querySelector('#order-list').innerHTML = orderRows(rows);
  document.querySelector('#order-count').textContent = rows.length;
});

app.addEventListener('change', event => {
  if (event.target.id === 'control-filter') {
    state.controlFilter = event.target.value;
    render();
    document.querySelector('#control-filter').focus();
    return;
  }
  if (event.target.id === 'request-images') {
    const images = Array.from(event.target.files);
    const form = event.target.form;
    requestError(form, validateReferences(images));
    form.querySelector('#request-files').replaceChildren(...images.map(file => {
      const item = document.createElement('li');
      item.textContent = file.name;
      return item;
    }));
    return;
  }
});

window.addEventListener('storage', () => {
  state.orders = loadOrders();
  if (clientId() || internalView()) render();
  if (internalView()) state.orders.forEach(scheduleGeneration);
});
state.id = state.orders.find(order => order.id === routeParams.get('task'))?.id || state.orders.find(order => order.status === 'review')?.id || state.orders[0]?.id;
render();
if (internalView()) state.orders.forEach(scheduleGeneration);
