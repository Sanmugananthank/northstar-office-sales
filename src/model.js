export const unique = (rows, field) => [...new Set(rows.map(r=>r[field]))].sort();
const total=(rows, field)=>rows.reduce((s,r)=>s+r[field],0);
function summarize(rows) {
  const [orders,gross,discount,sales,cost,target]=['orders','grossRevenueUsd','discountUsd','revenueUsd','costUsd','targetRevenueUsd'].map(f=>total(rows,f));
  const profit=sales-cost;
  return {orders,gross,discount,sales,cost,target,profit,gap:sales-target,margin:profit/sales,rate:discount/gross};
}
function compare(rows) {
  const now=summarize(rows.filter(r=>r.period==='current'));
  const prior=summarize(rows.filter(r=>r.period==='previous'));
  return {now,prior};
}
export function model(rows) {
  const regions=unique(rows,'region'),products=unique(rows,'product'),weeks=unique(rows,'week');
  if (weeks.length!==8 || rows.length!==8*regions.length*products.length) return null;
  const {now,prior}=compare(rows);
  const weekly=weeks.map(week=>({week,...summarize(rows.filter(r=>r.week===week))}));
  const pairs=[];
  for(const region of regions) for(const product of products) {
    const scoped=rows.filter(r=>r.product===product && r.region===region);
    if(scoped.length!==8 || scoped.filter(r=>r.period==='current').length!==4 || unique(scoped,'week').length!==8) return null;
    const {now:a,prior:b}=compare(scoped);
    pairs.push({region,product,orders:a.orders,netRevenueUsd:a.sales,targetUsd:a.target,gapUsd:a.gap,discountRate:a.rate,grossMarginRate:a.margin,grossProfitUsd:a.profit,profitChangeUsd:a.profit-b.profit});
  }
  pairs.sort((a,b)=>a.profitChangeUsd-b.profitChangeUsd);
  const bridge=[{driver:'Gross sales',amount:now.gross-prior.gross},{driver:'Discounts',amount:prior.discount-now.discount},{driver:'Costs',amount:prior.cost-now.cost}];
  return {now,prior,regions,products,weekly,pairs,bridge};
}
