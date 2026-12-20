import React from 'react';
import {DataComponent,DataTable,MetricCard,Filters,SortableRegion,SortableItem,EvidenceChart,chartConfigEntries,periodComparison,useDataApp} from '../../data-app-public.jsx';
import {model} from './model.js';

const queryId='business_review';
const money=v=>v.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const signed=v=>(v>0?'+':'')+money(v);
const count=v=>v.toLocaleString('en-US');
const pct=v=>(100*v).toFixed(1)+'%';
const tone=v=>v===0?'neutral':v<0?'negative':'positive';
const dollars={style:/** @type {const} */ ('currency'),currency:'USD',maximumFractionDigits:0};
/** @type {Array<[string,string,(n:number)=>string,string]>} */
const defs=[
 ['sales','Net revenue',money,'Sales at list price less discounts, excluding tax and shipping.'],
 ['orders','Orders',count,'Completed orders across the selected markets.'],
 ['profit','Gross profit',money,'Net revenue less modeled product costs.'],
 ['margin','Gross margin',pct,'Total gross profit divided by net revenue. Change is in percentage points.']
];
/** @type {Array<[string,string,(n:number)=>string]>} */
const numbers=[
 ['orders','Orders',count],['netRevenueUsd','Net revenue',money],['targetUsd','Target',money],['gapUsd','Target gap',signed],
 ['discountRate','Discount',pct],['grossMarginRate','Margin',pct],['grossProfitUsd','Gross profit',money],['profitChangeUsd','Profit change',signed]
];
const columns=[{field:'region',label:'Region'},{field:'product',label:'Product'},...numbers.map(([field,label,renderCell])=>({field,label,renderCell,...(renderCell===signed?{deltaTone:tone}:{})}))];
const layout=[
 {id:'ns-summary',kind:/** @type {const} */ ('metrics'),items:defs.map(d=>d[0])},
 {id:'ns-weekly',items:['sales-trend','rate-trend'],spacing:/** @type {const} */ ('content')},
 {id:'ns-drivers',items:['profit-bridge','matrix'],spacing:/** @type {const} */ ('content')},
 {id:'ns-breakdown',items:['breakdown'],spacing:/** @type {const} */ ('content')}
];
const common={type:/** @type {const} */ ('line'),x:'week',
 referenceLines:[{axis:/** @type {const} */ ('x'),value:'2026-08-17',label:'Aug 17'}]};
function Matrix({data,onPick}) {
 const {regions,products,pairs}=data;
 const max=Math.max(...pairs.map(p=>Math.abs(p.profitChangeUsd)),1);
 const down=pairs.filter(p=>p.profitChangeUsd<0);
 const up=pairs.filter(p=>p.profitChangeUsd>0);
 const sum=list=>list.reduce((n,p)=>n+p.profitChangeUsd,0);
 return <div className="ns-matrix" data-reviewed-rows="">
    <div className="ns-scroll"><table aria-label="Gross profit change in dollars by region and product">
    <thead><tr><th scope="col">Region</th>{products.map(p=><th key={p} scope="col">{p}</th>)}</tr></thead>
    <tbody>{regions.map(r=><tr key={r}><th scope="row">{r}</th>{products.map(p=>{
      const v=pairs.find(x=>x.product===p && x.region===r).profitChangeUsd;
      const label=r+', '+p+', '+signed(v);
      return <td key={p}><button aria-label={pairs.length===1?'Show all regions and products':('Filter to '+label)}
       title={pairs.length===1?'Show all':('Filter to '+r+' · '+p)} onClick={()=>onPick(r,p)}
       style={{'--ns-fill':(10+30*Math.abs(v)/max)+'%','--ns-ink':v<0?'#e16a56':'#139887'}}>{signed(v)}</button></td>
    })}</tr>)}</tbody></table></div>
    <div className="ns-note">{down.length&&up.length?
     <>Gross profit fell <strong>{money(-sum(down))}</strong> across {down.length===1?'one segment':down.length+' segments'}. Gains elsewhere offset <strong>{money(sum(up))}</strong> of that decline.</>
     :<>Gross profit changed by <strong>{signed(sum(pairs))}</strong> across the selection.</>}</div>
    <div className="ns-hint">{pairs.length===1?'Select the value to see all segments.':'Select a value to filter the dashboard.'}</div>
 </div>
}
export function DashboardContent(){
 const {snapshot,queries,filters,setFilter,reviewedRows}=useDataApp();
 const rows=reviewedRows(queryId,['region','product','week']);
 const data=model(rows);
 const filterBar=<Filters sticky filters={snapshot.filters} queries={queries} values={filters} onChange={setFilter} ariaLabel="Sales filters" clearLabel="Reset filters"/>;
 if(!data) return <>{filterBar}<p role="status">No complete eight-week comparison for this selection. Reset the filters to view all sales.</p></>;
 const {now,prior,weekly,pairs,bridge}=data;
 const base={queryId,sourceRows:rows};
 const weeklySales=weekly.map(w=>({week:w.week,'Net revenue':w.sales,'Target':w.target}));
 const weeklyRates=weekly.map(w=>({week:w.week,'Gross margin':w.margin,'Discount rate':w.rate}));
 const vals=weekly.flatMap(w=>[w.sales,w.target]),step=Math.pow(10,Math.floor(Math.log10(Math.max(...vals)))-1);
 /** @type {[number,number]} */
 const range=[Math.floor(Math.min(...vals)/step-.3)*step,Math.ceil(Math.max(...vals)/step+.3)*step];
 const [salesChart]=chartConfigEntries({id:'sales-trend',title:'Weekly revenue vs. target',rows:weeklySales,spec:{...common,
  y:['Net revenue','Target'],yDomain:range,valueFormat:dollars,colors:{'Net revenue':'#1974cf',Target:'#9770cf'}}});
 const [ratesChart]=chartConfigEntries({id:'rate-trend',title:'Weekly margin and discount rate',rows:weeklyRates,spec:{...common,
  y:['Gross margin','Discount rate'],valueFormat:{style:'percent',maximumFractionDigits:1},colors:{'Gross margin':'#008d83','Discount rate':'#e27b35'}}});
 salesChart.spec.stackable=false; ratesChart.spec.stackable=false; ratesChart.spec.rightAxisFields=[]; salesChart.spec.rightAxisFields=[];
 const pick=(r,p)=>{
  setFilter('region',pairs.length===1?'all':r);
  setFilter('product',pairs.length===1?'all':p);
 };
 const worst=pairs[0];
 return <>
  {filterBar}
  <div className="ns-context"><div><strong>Aug 17 – Sep 13, 2026</strong> <span>vs. Jul 20 – Aug 16, 2026</span></div>
   <div className="ns-credit">Nantha K · Analyst portfolio <span>Fictional data · USD</span></div></div>
  <SortableRegion id="northstar:canvas" variant="canvas" columns={12} spacing="standard" label="Sales and profitability" rows={layout}>
    {defs.map(([id,title,fmt,help])=><SortableItem key={id} id={id} label={title} kind="metric" span={3}>
      <MetricCard {...base} id={id} title={title} value={fmt(now[id])}
       {...periodComparison(now[id],prior[id],{includePeriod:false,percentagePoints:id==='margin'})}
       deltaTone={tone(now[id]-prior[id])} trendValues={weekly.map(w=>w[id])} trendLabel={title+' by week, Jul 20 – Sep 13'}
       description={help+' Prior four weeks: '+fmt(prior[id])+'. Trend covers all eight weeks.'}
       displayRows={[{period:'Previous four weeks',[title]:prior[id]},{period:'Current four weeks',[title]:now[id]}]}/>
    </SortableItem>)}
    <SortableItem id="sales-trend" label="Weekly revenue vs. target" kind="chart" span={6}>
     <EvidenceChart {...base} {...salesChart} height={245} description="Week starting Monday. The current plan assumes 14% order growth at list prices and a 5% discount. The axis adjusts to the selected range.">
      <div className="ns-note" data-reviewed-rows=""><strong>{pct(now.sales/now.target)}</strong> of the four-week target reached. Net revenue finished <strong>{money(Math.abs(now.gap))} {now.gap<0?'below':'above'}</strong> the {money(now.target)} plan.</div>
     </EvidenceChart>
    </SortableItem>
    <SortableItem id="rate-trend" label="Weekly margin and discount rate" kind="chart" span={6}>
     <EvidenceChart {...base} {...ratesChart} height={245} description="Week starting Monday. Gross margin uses net revenue as its denominator. Discounts use sales before discounts. Both are ratios of sums.">
      <div className="ns-note" data-reviewed-rows="">Discounts rose from <strong>{pct(prior.rate)} to {pct(now.rate)}</strong> of gross sales. Gross margin moved from <strong>{pct(prior.margin)} to {pct(now.margin)}</strong>.</div>
     </EvidenceChart>
    </SortableItem>
    <SortableItem id="profit-bridge" label="Change in gross profit" kind="chart" span={6}>
     <EvidenceChart {...base} id="profit-bridge" title="Change in gross profit" renderPlot={plot=><div className="ns-scroll" role="region" aria-label="Gross profit chart" tabIndex={0}><div style={{minWidth:535}}>{plot}</div></div>} height={248} rows={bridge} dataInputs={{beginning:prior.profit,ending:now.profit}}
      spec={{type:'waterfall',x:'driver',y:'amount',valueFormat:dollars,currency:'USD',showXAxisLabel:false,showYAxisLabel:false}}
      description="Previous gross profit plus additional list-price sales, minus changes in discounts and product costs, equals current gross profit.">
      <div className="ns-note" data-reviewed-rows="">Gross sales rose <strong>{money(now.gross-prior.gross)}</strong>. Discounts and costs rose by a combined <strong>{money(now.discount-prior.discount+now.cost-prior.cost)}</strong>.</div>
     </EvidenceChart>
    </SortableItem>
    <SortableItem id="matrix" label="Gross profit change by segment" kind="table" span={6}>
     <DataComponent {...base} variant="card" id="matrix" title="Gross profit change by segment" kind="table" displayRows={pairs.map(({region,product,profitChangeUsd})=>({region,product,profitChangeUsd}))}
       description="Current less previous four-week gross profit. Darker cells indicate larger absolute changes within this selection.">
      <Matrix data={data} onPick={pick}/>
     </DataComponent>
    </SortableItem>
    <SortableItem id="breakdown" label="Segment performance" kind="table" span={12}>
     <DataComponent {...base} id="breakdown" title="Segment performance" kind="table" displayRows={pairs}
       description="Current four weeks. Target gap equals net revenue less target. Profit change compares gross profit with the previous four weeks.">
      <DataTable label="Sales by region and product" rows={pairs} columns={columns} searchable={false}/>
      <div className="ns-note" data-reviewed-rows="">{worst.profitChangeUsd<0?
        <>Review <strong>{worst.product.toLowerCase()} in {worst.region}</strong> first. The discount rate was {pct(worst.discountRate)} against a 5% plan. Test a smaller discount before changing prices across the category.</>
        :<>All selected segments earned more gross profit than in the prior four weeks. Check whether order growth can hold with discounts closer to the 5% plan.</>} The sample cannot show how discounts affected demand.</div>
     </DataComponent>
    </SortableItem>
  </SortableRegion>
 </>
}
