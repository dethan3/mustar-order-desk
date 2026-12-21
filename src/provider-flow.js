import { bracketModel } from './models.js';

export function checkRequirement(order, fields, needsSupplement) {
  if (!['review', 'ready'].includes(order.status)) return null;
  const notes = String(fields.notes || '').trim();
  if (needsSupplement) {
    const supplement = String(fields.supplement || '').trim();
    return supplement ? { status: 'intake', supplement, checked: null, generation: null, proposal: null } : null;
  }
  const use = String(fields.use || '').trim();
  if (!use || !notes || !fields.checked) return null;
  const width = Number(fields.width);
  if (!Number.isFinite(width) || width < 1 || width > 1000) return null;
  return {
    status: 'ready', use, size: `宽 ${width} mm`, supplement: '',
    checked: { use, width, notes, format: 'STL' }, generation: null, proposal: null,
  };
}

export function startGeneration(order, now = Date.now()) {
  if (order.status !== 'ready' || !order.checked) return null;
  return { status: 'generating', generation: { readyAt: now + 1200, width: order.checked.width, model: bracketModel } };
}

export function finishGeneration(order, now = Date.now()) {
  if (order.status !== 'generating' || !order.generation || now < order.generation.readyAt) return null;
  return { status: 'inspection' };
}

export function approveGeneration(order, fields) {
  if (order.status !== 'inspection' || !order.generation || !fields.inspected) return null;
  const summary = String(fields.summary || '').trim();
  const due = String(fields.due || '').trim();
  const price = Number(fields.price);
  if (!String(fields.price ?? '').trim() || !Number.isFinite(price) || price < 0 || !due || !summary) return null;
  return { status: 'approval', proposal: { summary, price: String(price), due, width: order.generation.width, model: order.generation.model } };
}
