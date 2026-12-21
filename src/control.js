import { stages } from './orders.js';

const phases = [
  ['需求检查', ['intake', 'review']],
  ['模型制作', ['ready', 'generating', 'making']],
  ['质检', ['inspection']],
  ['客户确认', ['approval']],
  ['模型交付', ['delivery', 'done']],
];
const next = {
  intake: ['客户', '补齐需求资料'],
  review: ['服务商', '核对资料与生成规格'],
  ready: ['服务商', '启动生成任务'],
  generating: ['生成服务', '生成样件'],
  making: ['服务团队', '推进人工制作'],
  inspection: ['服务商', '质检并发布方案'],
  approval: ['客户', '确认方案或提出修改'],
  delivery: ['客户', '下载交付文件'],
  done: ['—', '已交付'],
};
const dateFormat = new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });

export function controlPanel({ orders, filter, query, esc, badge }) {
  const counts = Object.fromEntries(Object.keys(stages).map(stage => [stage, 0]));
  orders.forEach(order => { counts[order.status] += 1; });
  const keyword = query.trim().toLowerCase();
  const rows = orders
    .filter(order => filter === 'all' || (filter === 'active' ? order.status !== 'done' : order.status === filter))
    .filter(order => [order.id, order.title, order.customer].some(value => value.toLowerCase().includes(keyword)))
    .sort((a,b) => Number(a.status === 'done') - Number(b.status === 'done') || (b.updatedAt || 0) - (a.updatedAt || 0));
  const metrics = [['全部任务', orders.length], ['进行中', orders.length - counts.done], ['待质检', counts.inspection], ['已交付', counts.done]];
  return `<main class="workspace control">
    <div class="heading"><div><h1>全局任务中控</h1><p>查看每笔订单当前卡在哪一步、接下来由谁处理。</p></div><span class="badge green">管理员演示</span></div>
    <div class="metrics control-metrics">${metrics.map(([name, value]) => `<div class="metric"><span>${name}</span><strong>${value}</strong></div>`).join('')}</div>
    <section class="panel control-overview"><h2>各阶段任务</h2><div class="control-phases">${phases.map(([name, statuses]) => `<div class="control-phase"><strong>${name}</strong><div>${statuses.map(status => `<button data-control-filter="${status}" aria-pressed="${filter === status}">${stages[status].label} <b>${counts[status]}</b></button>`).join('')}</div></div>`).join('')}</div></section>
    <section class="panel control-table"><div class="panel-header"><div><h2>全部订单</h2><p>当前显示 ${rows.length} 笔</p></div><div class="control-tools"><select id="control-filter" aria-label="按状态筛选"><option value="all" ${filter === 'all' ? 'selected' : ''}>全部状态</option><option value="active" ${filter === 'active' ? 'selected' : ''}>进行中</option>${Object.entries(stages).map(([status, stage]) => `<option value="${status}" ${filter === status ? 'selected' : ''}>${stage.label}</option>`).join('')}</select><input id="control-search" type="search" aria-label="搜索任务" value="${esc(query)}" placeholder="搜索订单或客户"></div></div>
      <div class="control-table-scroll"><table>
        <thead><tr><th>订单</th><th>当前状态</th><th>下一步</th><th>负责方</th><th>最后更新</th></tr></thead>
        <tbody>${rows.map(order => `<tr><td><a href="?view=workbench&amp;task=${encodeURIComponent(order.id)}">${esc(order.title)}</a><small>${esc(order.id)} · ${esc(order.customer)}</small></td><td>${badge(order.status)}</td><td>${next[order.status][1]}</td><td>${next[order.status][0]}</td><td>${order.updatedAt ? dateFormat.format(order.updatedAt) : '—'}</td></tr>`).join('') || '<tr><td colspan="5">没有符合条件的订单。</td></tr>'}</tbody>
      </table></div>
    </section>
  </main>`;
}
