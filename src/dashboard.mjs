export const ORDER_LIMIT = 200;
export const ORDER_STATES = ['aguardando', 'em preparo', 'pronto', 'entregue', 'cancelado'];
export function dateOf(value) {
  const date = value instanceof Date ? value : value?.toDate?.();
  return date instanceof Date && Number.isFinite(date.getTime()) ? date : null;
}
export function summarizeOrders(orders, now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start); end.setDate(end.getDate()+1);
  const days = Array.from({length:7}, (_,i) => {
    const date = new Date(start); date.setDate(date.getDate()-6+i);
    const until = new Date(date); until.setDate(until.getDate()+1);
    return {date, until, cents:0};
  });
  const counts = Object.fromEntries(ORDER_STATES.map(s=>[s,0]));
  const products = new Map();
  let today = 0, paidToday = 0, revenueToday = 0;
  for (const order of orders) {
    if (Object.hasOwn(counts,order.status)) counts[order.status]++;
    const created = dateOf(order.createdAt);
    const isToday = created && created >= start && created < end;
    if (isToday) today++;
    if (order.status === 'cancelado' || order.paymentStatus !== 'confirmado_manual' || !Number.isSafeInteger(order.totalCents) || order.totalCents < 0) continue;
    // Use payment date, not order date, for cash received.
    const paid = dateOf(order.paidAt);
    if (!paid) continue;
    if (paid >= start && paid < end) {
      paidToday++; revenueToday += order.totalCents;
      for (const item of order.items || []) {
        if (!Number.isSafeInteger(item.qty) || item.qty < 1) continue;
        const previous = products.get(item.id) || {name:item.name, qty:0};
        products.set(item.id,{name:previous.name,qty:previous.qty+item.qty});
      }
    }
    const day = days.find(d=>paid>=d.date&&paid<d.until);
    if (day) day.cents+=order.totalCents;
  }
  return {today, paidToday, revenueToday, average: paidToday ? Math.round(revenueToday/paidToday) : 0,
    pending:counts.aguardando+counts['em preparo']+counts.pronto, counts, days,
    top:[...products.values()].sort((a,b)=>b.qty-a.qty).slice(0,5)};
}
export function newWaitingOrders(previousIds, orders) {
  return orders.filter(o=>o.status==='aguardando'&&!previousIds.has(o.id));
}
