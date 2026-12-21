export const stages = {
  intake: { label: '待补资料', tone: 'amber' },
  review: { label: '待检查', tone: 'blue' },
  ready: { label: '待生成', tone: 'violet' },
  generating: { label: '生成中', tone: 'violet' },
  inspection: { label: '待质检', tone: 'amber' },
  making: { label: '人工处理中', tone: 'violet' },
  approval: { label: '待客户确认', tone: 'blue' },
  delivery: { label: '可下载', tone: 'green' },
  done: { label: '已交付', tone: 'green' },
};

const examples = [
  { id: 'M-1048', title: '工作室桌面标牌', customer: '林女士', type: '名牌标识', status: 'review', route: '', use: '前台桌面展示', size: '宽 120 mm', notes: '底座需要能独立站立。文字为“山间工作室”。', files: ['桌牌参考.jpg'], history: ['销售创建询单', '客户已补齐需求'] },
  { id: 'M-1047', title: '旧设备卡扣复刻', customer: '陈先生', type: '零件复刻', status: 'making', route: '设计师', use: '设备外壳固定', size: '安装尺寸待测量', notes: '旧件已断裂，需要确认卡扣的配合尺寸。', files: ['卡扣正面.jpg'], history: ['销售创建询单', '已转设计师处理'] },
  { id: 'M-1046', title: '品牌吉祥物摆件', customer: '许女士', type: '外观造型', status: 'intake', route: '', use: '活动展示', size: '', notes: '提供了正面图，待补成品高度。', files: [], history: ['销售创建询单'] },
  { id: 'M-1045', title: '展位编号标牌', customer: '周先生', type: '名牌标识', status: 'approval', route: '模板生成', use: '展位陈列', size: '宽 100 mm', notes: '先确认尺寸和底座。', files: [], proposal: { price: '89', due: '确认后 1 个工作日', summary: '交付一个 100 mm 宽的独立站立标牌模型，文件格式为 STL。', width: 100 }, history: ['销售创建询单', '方案已发给客户'] },
  { id: 'M-1044', title: '桌面展示底座', customer: '方女士', type: '名牌标识', status: 'done', route: '模板生成', use: '展品展示', size: '宽 90 mm', notes: '', files: [], proposal: { price: '69', due: '当天', summary: '交付展示底座 STL。', width: 90 }, history: ['销售创建询单', '客户已下载模型'] },
];

const key = 'mustar-orders-v1';
export function loadOrders() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved)) return saved;
  } catch {}
  return structuredClone(examples);
}

export function saveOrders(orders) {
  localStorage.setItem(key, JSON.stringify(orders));
}

// Demo links carry only the state needed to open an order outside the original browser.
export function orderSnapshot(order) {
  const proposal = order.proposal ? { ...order.proposal } : undefined;
  return JSON.stringify({
    title: order.title,
    type: order.type,
    status: order.status,
    updatedAt: order.updatedAt || 0,
    supplement: order.supplement || undefined,
    proposal,
  });
}

export function readSnapshot(id, value) {
  if (!value || value.length > 12000 || !/^M-[A-Z0-9]+$/.test(id)) return null;
  try {
    const data = JSON.parse(value);
    if (typeof data.title !== 'string' || typeof data.type !== 'string' || !Object.hasOwn(stages, data.status)) return null;
    const status = data.status;
    const proposal = data.proposal;
    if (['approval', 'delivery', 'done'].includes(status) &&
      (!proposal || ![proposal.price, proposal.due, proposal.summary].every(value => typeof value === 'string') ||
        !Number.isFinite(Number(proposal.width)) || Number(proposal.width) <= 0 ||
        Number(proposal.width) > 10000)) return null;
    return {
      id, title: data.title, type: data.type, status, proposal,
      supplement: typeof data.supplement === 'string' ? data.supplement : '',
      updatedAt: Number.isFinite(data.updatedAt) ? data.updatedAt : 0,
      customer: '客户', route: '', files: [], history: ['通过演示链接打开订单'],
    };
  } catch {
    return null;
  }
}
