// src/pages/Insights.jsx
import { useEffect, useMemo, useState, useCallback, useRef, useId } from "react";
import styles from "./Insights.module.css";
import { mlApi } from "../api/mlApi";
import Button from "../components/common/Button";
import Alert from "../components/common/Alert";


const SYMBOL_LIST = [
  "BTCUSDT",
  "ETHUSDT",
  "BNBUSDT",
  "SOLUSDT",
  "XRPUSDT",
  "ADAUSDT",
  "DOGEUSDT",
  "AVAXUSDT",
  "DOTUSDT",
  "LINKUSDT",
  "LTCUSDT",
  "TRXUSDT",
  "ATOMUSDT",
  "UNIUSDT",
];

// Keep your constraint (up to 6 per run)
const MAX_SYMBOLS = 6;

function normalizeSymbols(list) {
  return Array.from(
    new Set(
      (Array.isArray(list) ? list : [])
        .filter(Boolean)
        .map((s) => String(s).toUpperCase().trim())
    )
  );
}

function bullBear(p_up) {
  if (p_up == null) return { label: "—", cls: "neutral" };
  if (p_up >= 0.55) return { label: "BULL", cls: "bull" };
  if (p_up <= 0.45) return { label: "BEAR", cls: "bear" };
  return { label: "NEUTRAL", cls: "neutral" };
}

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function fmtPct(x, digits = 1) {
  if (x == null || !Number.isFinite(Number(x))) return "—";
  return `${(Number(x) * 100).toFixed(digits)}%`;
}

function PredictionComparison({ coins }) {
  const validCoins = (Array.isArray(coins) ? coins : [])
    .filter(
      (coin) =>
        typeof coin.exp_return === "number" &&
        Number.isFinite(coin.exp_return)
    );

  if (!validCoins.length) return null;

  const maxReturn = Math.max(
    0.0001,
    ...validCoins.map((coin) => Math.abs(coin.exp_return))
  );

  return (
    <div className={styles.analyticsGrid}>
      {/* EXPECTED RETURN */}
      <div className={styles.chartCard}>
        <div className={styles.sectionTitle}>
          Expected Return Comparison
        </div>

        <div className={styles.analyticsRows}>
          {validCoins.map((coin) => {
            const value = coin.exp_return;
            const width =
              (Math.abs(value) / maxReturn) * 100;

            return (
              <div
                key={coin.symbol}
                className={styles.analyticsRow}
              >
                <div className={styles.analyticsLabel}>
                  <b>
                    {coin.symbol.replace("USDT", "")}
                  </b>

                  <span
                    className={
                      value < 0
                        ? styles.negative
                        : styles.positive
                    }
                  >
                    {value > 0 ? "+" : ""}
                    {fmtPct(value, 2)}
                  </span>
                </div>

                <div className={styles.divergingTrack}>
                  <div className={styles.leftTrack}>
                    {value < 0 && (
                      <div
                        className={styles.negativeBar}
                        style={{ width: `${width}%` }}
                      />
                    )}
                  </div>

                  <div className={styles.zeroLine} />

                  <div className={styles.rightTrack}>
                    {value > 0 && (
                      <div
                        className={styles.positiveBar}
                        style={{ width: `${width}%` }}
                      />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className={styles.analyticsHint}>
          Estimated returns from the prediction model,
          not actual future market returns.
        </div>
      </div>

      {/* DIRECTIONAL PROBABILITY */}
      <div className={styles.chartCard}>
        <div className={styles.sectionTitle}>
          Directional Probability
        </div>

        <div className={styles.analyticsRows}>
          {coins.map((coin) => {
            const probability = coin.p_up;

            if (
              typeof probability !== "number" ||
              !Number.isFinite(probability) ||
              probability < 0 ||
              probability > 1
            ) {
              return null;
            }

            return (
              <div
                key={coin.symbol}
                className={styles.analyticsRow}
              >
                <div className={styles.analyticsLabel}>
                  <b>
                    {coin.symbol.replace("USDT", "")}
                  </b>

                  <span>
                    {fmtPct(probability, 2)} Up
                    {" / "}
                    {fmtPct(1 - probability, 2)} Not up
                  </span>
                </div>

                <div className={styles.probabilityTrack}>
                  <div
                    className={styles.positiveBar}
                    style={{
                      width: `${probability * 100}%`,
                    }}
                  />

                  <div
                    className={styles.negativeBar}
                    style={{
                      width: `${(1 - probability) * 100}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}


const FEATURE_LABELS = { ret_1: "Recent return", nbr_ret_1: "Neighbour return (model feature)", momentum_5: "Momentum", trend: "Market trend", volatility: "Volatility", volume_ratio: "Relative volume" };
const short = (s) => String(s ?? "—").replace(/USDT$/, "");
const finite = (n) => typeof n === "number" && Number.isFinite(n);
const number = (n, digits = 5) => finite(n) ? n.toFixed(digits) : "—";
const marketTime = (t) => { if (t == null || t === "" || t === 0 || t === "0") return null; const n = typeof t === "string" && /^\d+$/.test(t) ? Number(t) : +new Date(t); return Number.isFinite(n) && n > 0 ? n : null; };
const dateText = (t) => t != null && Number.isFinite(+new Date(t)) ? new Date(t).toLocaleString() : "—";
const errorText = (e) => e?.response?.data?.error || e?.message || "Request failed";
const symbolKey = (symbols) => normalizeSymbols(symbols).sort().join(",");
const modelKey = (model) => `${model?.name ?? ""}@${model?.version ?? ""}`;

function DriverGroup({ title, drivers, kind, target }) {
  if (!drivers.length) return null;
  const ordered = [...drivers].sort((a,b) => Math.abs(b.impact ?? 0) - Math.abs(a.impact ?? 0));
  const max = Math.max(0.000001, ...ordered.map(d => finite(d.impact) ? Math.abs(d.impact) : 0));
  return <div className={styles.driverGroup}>
    <h4>{title}</h4>
    {ordered.map((d,i) => {
      const v = d.impact;
      const label = kind === "neighbor" ? `${short(d.symbol)} → ${short(target)}` : kind === "indirect" ? (Array.isArray(d.path) ? d.path.map(short).join(" → ") : "Indirect path") : FEATURE_LABELS[d.feature] || d.feature || d.type || "Feature";
      return <div className={styles.analyticsRow} key={i}>
        <div className={styles.analyticsLabel}><span>{label}</span><b className={v < 0 ? styles.negative : v > 0 ? styles.positive : ""}>{v > 0 ? "+" : ""}{number(v)}</b></div>
        <div className={styles.divergingTrack}>
          <div className={styles.leftTrack}>{finite(v) && v < 0 && <div className={styles.negativeBar} style={{width: `${Math.abs(v)/max*100}%`}}/>}</div><div className={styles.zeroLine}/>
          <div className={styles.rightTrack}>{finite(v) && v > 0 && <div className={styles.positiveBar} style={{width: `${v/max*100}%`}}/>}</div>
        </div>
        {kind === "neighbor" && <div className={styles.driverType}>Weight used: {number(d.weightUsed ?? d.weight, 4)} · Raw: {number(d.weightRaw, 4)} · Lag: {d.lag ?? "—"}</div>}
        {kind === "indirect" && <div className={styles.driverType}>{d.hop ?? "—"} hops · { [1,2,3].filter(k => d[`w${k}Used`] != null).map(k => `Edge ${k}: ${number(d[`w${k}Used`],4)} (raw ${number(d[`w${k}Raw`],4)}, lag ${d[`lag${k}`] ?? "—"})`).join(" · ") }</div>}
        {kind !== "self" && d.impactRaw != null && <div className={styles.driverType}>Raw impact: {number(d.impactRaw)}</div>}
      </div>;
    })}
  </div>;
}
function FeatureDrivers({ coin, propagation, tab }) {
  const drivers = Array.isArray(coin.drivers) ? coin.drivers.filter(d => d && typeof d === "object") : [];
  const self = drivers.filter(d => d.type === "self");
  const direct = drivers.filter(d => d.type === "neighbor");
  const indirect = drivers.filter(d => d.type === "indirect");
  const other = drivers.filter(d => !["self","neighbor","indirect"].includes(d.type));
  return <div className={styles.drivers}>
    {tab === "features" && <DriverGroup title="Model feature contributions" drivers={self} kind="self"/>}
    {tab === "direct" && <DriverGroup title="Direct graph influence" drivers={direct} kind="neighbor" target={coin.symbol}/>}
    {tab === "paths" && <DriverGroup title="Indirect graph paths" drivers={indirect} kind="indirect"/>}
    {tab === "features" && <DriverGroup title="Other contributions" drivers={other} kind="other"/>}
    {!(tab === "features" ? self.length + other.length : tab === "direct" ? direct.length : indirect.length) && <p className={styles.analyticsHint}>No records returned for this section.</p>}
    {!drivers.length && <p className={styles.analyticsHint}>No contributions returned.</p>}
    {propagation && !direct.length && !indirect.length && <p className={styles.analyticsHint}>Propagation requested, but no graph contribution records were returned.</p>}
    {self.some(d => d.feature !== "volume_ratio") && self.filter(d => d.feature !== "volume_ratio").every(d => d.impact === 0) && <p className={styles.analyticsHint}>Most feature contributions are zero. Market data availability may need verification.</p>}
    <p className={styles.analyticsHint}>Bar scales are local to each group. Graph impacts explain propagated features, not additive predicted returns.</p>
  </div>;
}


// Draw only relationships actually returned by the ML service. Repeated nodes
// in indirect walks remain distinct positions so cyclic paths stay readable.
function InfluenceGraph({ coin, mode }) {
  const marker = `influence-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const drivers = (Array.isArray(coin.drivers) ? coin.drivers : []).filter(Boolean);
  const direct = drivers.filter(d => d.type === "neighbor" && d.symbol);
  const paths = drivers.filter(d => d.type === "indirect" && Array.isArray(d.path) && d.path.length >= 2);
  if (mode === "direct") {
    if (!direct.length) return <p className={styles.analyticsHint}>No direct edges returned.</p>;
    const W=720, H=Math.max(150,direct.length*76+32), cy=H/2;
    return <div className={styles.networkPanel}><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Returned direct influences into ${short(coin.symbol)}`}>
      <defs><marker id={marker} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8Z" fill="#94a3b8"/></marker></defs>
      {direct.map((d,i)=>{const y=54+i*76;return <g key={i}><line x1="150" y1={y} x2="570" y2={cy} stroke={d.impact<0?"#ef4444":d.impact>0?"#0ecb81":"#94a3b8"} strokeWidth="2" markerEnd={`url(#${marker})`}/><rect x="20" y={y-22} width="130" height="44" rx="9" fill="#26364b"/><text x="85" y={y+5} fill="white" fontSize="15" textAnchor="middle">{short(d.symbol)}</text><rect x="168" y={y-19} width="202" height="34" rx="6" fill="#182435"/><text x="178" y={y-4} fill="white" fontSize="12">Impact {number(d.impact)}</text><text x="178" y={y+9} fill="#cbd5e1" fontSize="11">Weight {number(d.weightUsed??d.weight,4)} · Lag {d.lag??"—"}</text></g>;})}
      <rect x="575" y={cy-28} width="125" height="56" rx="12" fill="#155e75"/><text x="637" y={cy+5} fill="white" fontSize="17" textAnchor="middle">{short(coin.symbol)}</text>
    </svg><p className={styles.analyticsHint}>Returned direct contributions only; not a complete market network. Arrow colors indicate signed model impact.</p></div>;
  }
  if (!paths.length) return <p className={styles.analyticsHint}>No indirect paths returned.</p>;
  return <div className={styles.networkPanel}><div className={styles.pathGrid}>{paths.map((d,i)=> <div className={styles.pathCard} key={i}><div className={styles.pathNodes}>{d.path.map((symbol,j)=><span className={styles.pathStep} key={j}>{j>0&&<span className={styles.pathEdge}> <small>{number(d[`w${j}Used`],4)}</small><span aria-hidden="true">→</span></span>}<b className={styles.pathNode}>{short(symbol)}</b></span>)}</div><div className={styles.analyticsLabel}><span>{d.hop??d.path.length-1} hops</span><strong className={d.impact<0?styles.negative:styles.positive}>Impact {number(d.impact)}</strong></div></div>)}</div><p className={styles.analyticsHint}>Each row is a backend-returned walk; repeated nodes are preserved. Edge labels show applied weights, not price changes.</p></div>;
}

function HistoryChart({ points, symbol }) {
  const W=800,H=250, L=58,R=22,T=18,B=48;
  if (!points.length) return <div className={styles.chartEmpty}>No comparable saved market snapshots.</div>;
  const min = Math.min(...points.map(p=>p.y)), max = Math.max(...points.map(p=>p.y));
  const first=points[0].t,last=points[points.length-1].t;
  const x = t => first===last ? (L+W-R)/2 : L+(t-first)/(last-first)*(W-L-R);
  const y = v => T+(1-v)*(H-T-B);
  return <>
    <div className={styles.chartMeta}>Range: {fmtPct(min,2)} – {fmtPct(max,2)} · Latest: {fmtPct(points[points.length-1].y,2)} · {points.length} unique {points.length === 1 ? "snapshot" : "snapshots"}</div>
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`${symbol} historical model probabilities`}>
      {[0,.25,.5,.75,1].map(v=><g key={v}><line x1={L} x2={W-R} y1={y(v)} y2={y(v)} stroke="currentColor" opacity={v===.5?.4:.13} strokeDasharray={v===.5?"5 4":undefined}/><text x={L-8} y={y(v)+4} textAnchor="end" fontSize="12" fill="currentColor">{fmtPct(v,0)}</text></g>)}
      {points.length>1 && <polyline points={points.map(p=>`${x(p.t)},${y(p.y)}`).join(" ")} fill="none" stroke="#54b8d5" strokeWidth="2.5"/>}
      {points.map(p=><circle key={p.t} cx={x(p.t)} cy={y(p.y)} r="4" fill="#54b8d5"><title>{dateText(p.t)}: {fmtPct(p.y,2)}</title></circle>)}
      <text x={L} y={H-12} fontSize="11" fill="currentColor">{dateText(first)}</text>
      {last!==first && <text x={W-R} y={H-12} textAnchor="end" fontSize="11" fill="currentColor">{dateText(last)}</text>}
    </svg>
    {points.length===1 && <p className={styles.analyticsHint}>Only one distinct market snapshot. More comparable market observations are needed for a trend.</p>}
  </>;
}

export default function Insights() {
  const [symbols,setSymbols]=useState(["BTCUSDT","ETHUSDT"]);
  const [interval,setInterval]=useState("1h");
  const [horizon,setHorizon]=useState("24");
  const [includePropagation,setIncludePropagation]=useState(false);
  const [asOf,setAsOf]=useState("");
  const [search,setSearch]=useState("");
  const [loading,setLoading]=useState(false);
  const [result,setResult]=useState(null);
  const [runConfig,setRunConfig]=useState(null);
  const [history,setHistory]=useState([]);
  const [cursor,setCursor]=useState(null);
  const [historyLoading,setHistoryLoading]=useState(false);
  const [historyError,setHistoryError]=useState("");
  const [err,setErr]=useState("");
  const [chartSymbol,setChartSymbol]=useState("");
  const [detailSymbol,setDetailSymbol]=useState("");
  const [detailTab,setDetailTab]=useState("features");
  const runLock=useRef(false), historySeq=useRef(0);
  const selectedSymbols=useMemo(()=>normalizeSymbols(symbols).filter(s=>SYMBOL_LIST.includes(s)).slice(0,MAX_SYMBOLS),[symbols]);
  const filteredOptions=SYMBOL_LIST.filter(s=>!selectedSymbols.includes(s)&&s.includes(search.trim().toUpperCase())).sort();
  const coins=Array.isArray(result?.predictions)?result.predictions:[];
  const loadHistory=useCallback(async (beforeId=null)=>{
    const seq=++historySeq.current;
    setHistoryLoading(true); setHistoryError("");
    try {
      const page=await mlApi.getPredictionHistory({limit:50,beforeId});
      if(seq!==historySeq.current)return;
      setHistory(old=>beforeId?[...new Map([...old,...page.items].map(r=>[r.id,r])).values()]:page.items);
      setCursor(page.nextCursor===beforeId?null:page.nextCursor);
    } catch(e){if(seq===historySeq.current)setHistoryError(errorText(e));}
    finally{if(seq===historySeq.current)setHistoryLoading(false);}
  },[]);
  useEffect(()=>{loadHistory();return ()=>{historySeq.current++;};},[loadHistory]);
  const run=async()=>{
    if(runLock.current)return;
    setErr("");
    const steps=Number(horizon);
    if(!selectedSymbols.length){setErr("Select at least one coin.");return;}
    if(!horizon.trim()||!Number.isInteger(steps)||steps<1||steps>240){setErr("Horizon must be an integer from 1 to 240 steps.");return;}
    const timestamp=asOf?new Date(asOf).getTime():null;
    if(asOf&&(!Number.isFinite(timestamp)||timestamp>Date.now())){setErr("Select a valid historical date, not a future date.");return;}
    const config={symbols:[...selectedSymbols],interval,horizon:steps,includePropagation,asOf:timestamp,debugRequested:false};
    runLock.current=true;setLoading(true);
    try{
      const r=await mlApi.predictPrice(config);
      if(!r.ok)throw new Error(`${r.error}${r.requestId?` (request ${r.requestId})`:""}`);
      setResult(r.result);setRunConfig(config);setChartSymbol(r.result.predictions[0]?.symbol||"");setDetailSymbol(r.result.predictions[0]?.symbol||"");setDetailTab("features");
      await loadHistory();
    }catch(e){setErr(`${errorText(e)}${result ? " Previous successful results remain displayed." : ""}`);}finally{runLock.current=false;setLoading(false);}
  };
  const openHistory=(row)=>{
    if(!Array.isArray(row.output?.predictions))return;
    setResult({...row.output,model:row.output.model??row.model,latencyMs:row.latencyMs,requestId:row.requestId,asOfTime:row.output.asOfTime??row.asOfTime,interval:row.output.interval??row.interval,horizon:row.output.horizon??row.horizon});
    setRunConfig(row.input??null);setChartSymbol(row.output.predictions[0]?.symbol||"");setDetailSymbol(row.output.predictions[0]?.symbol||"");setDetailTab("features");setErr("");
  };
  const detailCoin=coins.find(c=>c.symbol===detailSymbol)??coins[0];
  const activeSymbol=coins.some(c=>c.symbol===chartSymbol)?chartSymbol:coins[0]?.symbol;
  const points=useMemo(()=>{
    if(!runConfig||!result||!activeSymbol||!Array.isArray(runConfig.symbols)||!result.model?.name||!result.model?.version)return [];
    const map=new Map();
    const rows=[...history].sort((a,b)=>+new Date(a.createdAt)-+new Date(b.createdAt));
    for(const row of rows){
      const input=row.input, out=row.output;
      if(!input||!out||input.interval!==runConfig.interval||Number(input.horizon)!==Number(runConfig.horizon)||input.includePropagation!==runConfig.includePropagation||input.debugRequested!==runConfig.debugRequested||symbolKey(input.symbols)!==symbolKey(runConfig.symbols)||modelKey(row.model??out.model)!==modelKey(result.model)||Boolean(out.debugUsed)!==Boolean(result.debugUsed))continue;
      const raw=out.asOfTime??out.asOf??row.asOfTime;
      const t=marketTime(raw)??NaN;
      const p=out.predictions?.find(c=>c.symbol===activeSymbol)?.p_up;
      if(Number.isFinite(t)&&finite(p)&&p>=0&&p<=1)map.set(t,{t,y:p});
    }
    return [...map.values()].sort((a,b)=>a.t-b.t).slice(-60);
  },[history,runConfig,result,activeSymbol]);
  return <div className={styles.page}>
    <div className={styles.header}><h1 className={styles.title}>ML Insights</h1><p className={styles.subtitle}>Graph-based predictions for {SYMBOL_LIST.length} configured coins. Select up to {MAX_SYMBOLS} per run.</p></div>
    {err&&<Alert type="error" message={err}/>}
    <div className={styles.card}>
      <div className={styles.formRow}>
        <div className={styles.field}><label className={styles.label}>Selected coins ({selectedSymbols.length}/{MAX_SYMBOLS})</label>
          <div className={styles.pills}>{selectedSymbols.map(s=><span className={styles.pill} key={s}>{short(s)}<button type="button" className={styles.pillX} disabled={loading} aria-label={`Remove ${s}`} onClick={()=>setSymbols(old=>old.filter(x=>x!==s))}>×</button></span>)}</div>
          <div className={styles.addRow}><input className={styles.input} placeholder="Search coin" aria-label="Search coin" value={search} disabled={loading} onChange={e=>setSearch(e.target.value)}/><select className={styles.select} aria-label="Add coin" value="" disabled={loading||selectedSymbols.length>=MAX_SYMBOLS||!filteredOptions.length} onChange={e=>{const s=e.target.value;if(s)setSymbols(old=>normalizeSymbols([...old,s]).slice(0,MAX_SYMBOLS));}}><option value="">{selectedSymbols.length>=MAX_SYMBOLS?"Maximum selected":"+ Add coin"}</option>{filteredOptions.map(s=><option key={s} value={s}>{short(s)} / USDT</option>)}</select></div>
        </div>
        <label className={styles.field}><span className={styles.label}>Interval</span><select className={styles.select} value={interval} disabled={loading} onChange={e=>setInterval(e.target.value)}>{["1m","5m","15m","1h","4h","1d"].map(v=><option key={v} value={v}>{v}</option>)}</select></label>
        <label className={styles.field}><span className={styles.label}>Requested horizon (steps)</span><input className={styles.input} type="number" min="1" max="240" step="1" value={horizon} disabled={loading} onChange={e=>setHorizon(e.target.value)}/></label>
        <div className={styles.actions}><Button onClick={run} disabled={loading||!selectedSymbols.length}>{loading?"Running…":"Run Prediction"}</Button></div>
      </div>
      <div className={styles.extraControls}><div className={styles.propagationControl}><label><input type="checkbox" checked={includePropagation} disabled={loading} onChange={e=>setIncludePropagation(e.target.checked)}/> Enable Graph Propagation</label><p>Request cross-asset influence from the backend.</p></div><label className={styles.field}><span className={styles.label}>Historical as-of time (optional, local time)</span><input type="datetime-local" className={styles.input} value={asOf} disabled={loading} onChange={e=>setAsOf(e.target.value)}/><span className={styles.analyticsHint}>Leave empty for latest available data.</span></label></div>
      <p className={styles.analyticsHint}>Horizon is a request parameter; horizon-specific forecasting is not verified. Predictions are model estimates, not guaranteed outcomes.</p>
    </div>
    {result&&<>
      {marketTime(result.asOfTime??result.asOf)==null && <div className={styles.dataWarning} role="alert"><strong>Market data timestamp unavailable</strong><p>The backend returned predictions without a valid market snapshot time. Data may be missing or based on fallback features. Treat these estimates as unverified.</p></div>}
      <div className={styles.card}><div className={styles.sectionTitle}>Model Execution Summary</div><div className={styles.modelGrid}>
        {[["Model",result.model?.name],["Version",result.model?.version],["Service request latency",result.latencyMs!=null?`${result.latencyMs} ms`:null],["Interval",result.interval],["Requested horizon",result.horizonSteps??result.horizon],["Assets analysed",coins.length],["Propagation requested",runConfig?.includePropagation===true?"Yes":runConfig?.includePropagation===false?"No":null],["Debug used",result.debugUsed===true?"Yes":result.debugUsed===false?"No":null],["Market data as of",dateText(marketTime(result.asOfTime??result.asOf))],["Prediction generated",dateText(result.createdAtMs)]].map(([label,value])=><div className={styles.metric} key={label}><div className={styles.mLabel}>{label}</div><div className={styles.modelValue}>{value??"—"}</div></div>)}
      </div><p className={styles.analyticsHint}>Displayed results belong to the completed run, not unsaved changes in the controls. Request ID: {result.requestId??"—"}</p></div>
      {coins.length?<><PredictionComparison coins={coins}/><div className={styles.grid}>{coins.map(coin=>{const bb=bullBear(coin.p_up);return <div className={`${styles.predCard} ${detailCoin?.symbol===coin.symbol?styles.selectedCard:""}`} key={coin.symbol}><div className={styles.predTop}><div className={styles.predSym}>{short(coin.symbol)}</div><div className={`${styles.badge} ${styles[bb.cls]}`} title="UI direction threshold: 45% and 55%">{bb.label}</div></div><div className={styles.metrics}>{[["P(up)",coin.p_up],["Expected return",coin.exp_return],["Directional confidence",coin.confidence]].map(([label,v])=><div className={styles.metric} key={label}><div className={styles.mLabel}>{label}</div><div className={styles.mValue}>{fmtPct(v,2)}</div></div>)}</div><button type="button" className={styles.historyButton} aria-pressed={detailCoin?.symbol===coin.symbol} onClick={()=>{setDetailSymbol(coin.symbol);setDetailTab("features");}}> {detailCoin?.symbol===coin.symbol?"Selected analysis":"View analysis"} </button></div>;})}</div>{detailCoin && <section className={styles.card}>
        <div className={styles.chartHead}><h2 className={styles.sectionTitle}>{short(detailCoin.symbol)} — Detailed analysis</h2><select className={styles.select} style={{maxWidth:160}} aria-label="Analysis coin" value={detailCoin.symbol} onChange={e=>setDetailSymbol(e.target.value)}>{coins.map(c=><option key={c.symbol} value={c.symbol}>{short(c.symbol)}</option>)}</select></div>
        <div className={styles.detailTabs} role="group" aria-label="Analysis section">{[["features","Model features"],["direct","Direct influence"],["paths","Indirect paths"]].map(([key,label])=><button type="button" key={key} className={styles.historyButton} aria-pressed={detailTab===key} onClick={()=>setDetailTab(key)}>{label}</button>)}</div>
        {detailTab!=="features" && <InfluenceGraph coin={detailCoin} mode={detailTab}/>}
        <FeatureDrivers coin={detailCoin} propagation={runConfig?.includePropagation} tab={detailTab}/>
      </section>}<p className={styles.analyticsHint}>Directional confidence measures distance from a neutral probability, not measured prediction accuracy.</p></>:<div className={styles.card}>No predictions returned for this run.</div>}
      <div className={styles.chartCard}><div className={styles.chartHead}><div className={styles.sectionTitle}>Comparable P(up) history</div><select className={styles.select} style={{maxWidth:160}} aria-label="History coin" value={activeSymbol||""} onChange={e=>setChartSymbol(e.target.value)}>{coins.map(c=><option key={c.symbol} value={c.symbol}>{short(c.symbol)}</option>)}</select></div><HistoryChart points={points} symbol={activeSymbol}/><p className={styles.analyticsHint}>Saved runs matching the displayed run's coin set, interval, horizon, model and propagation/debug settings. Uses market timestamps; repeated snapshots keep the latest saved run. Based on loaded history only.</p></div>
    </>}
    <div className={styles.card}><div className={styles.chartHead}><div className={styles.sectionTitle}>Prediction History</div><button className={styles.historyButton} disabled={historyLoading||loading} onClick={()=>loadHistory()}>Refresh</button></div>
      {historyError&&<Alert type="error" message={historyError}/>}
      <div className={styles.tableWrap}><table className={styles.table}><thead><tr>{["Run time","Market as of","Symbols","Interval","Horizon","Propagation","Model","Latency","Result"].map(s=><th key={s}>{s}</th>)}</tr></thead><tbody>
      {history.map(row=><tr key={row.id}><td>{dateText(row.createdAt)}</td><td>{marketTime(row.asOfTime??row.output?.asOfTime??row.output?.asOf)==null?<span className={styles.missingData}>Unavailable</span>:dateText(marketTime(row.asOfTime??row.output?.asOfTime??row.output?.asOf))}</td><td>{(row.input?.symbols??[]).map(short).join(", ")||"—"}</td><td>{row.input?.interval??row.interval??"—"}</td><td>{row.input?.horizon??row.horizon??"—"}</td><td>{row.input?.includePropagation===true?"Yes":row.input?.includePropagation===false?"No":"—"}</td><td className={styles.mono}>{modelKey(row.model??row.output?.model)}</td><td>{row.latencyMs!=null?`${row.latencyMs} ms`:"—"}</td><td><button className={styles.historyButton} disabled={loading||!Array.isArray(row.output?.predictions)} onClick={()=>openHistory(row)}>View</button></td></tr>)}
      {!history.length&&<tr><td colSpan={9} className={styles.empty}>{historyLoading?"Loading history…":historyError?"History unavailable.":"No saved predictions yet."}</td></tr>}
      </tbody></table></div>
      {cursor&&<button className={styles.historyButton} disabled={historyLoading||loading} onClick={()=>loadHistory(cursor)}>{historyLoading?"Loading…":"Load older predictions"}</button>}
    </div>
  </div>;
}
