import data from './weather.json';
export type WeatherRow = [string,number,number,number?,number?,number?,(number|null)?];
export type WeatherRows = Record<string,WeatherRow>;
export const sites = data.sites as unknown as Record<string,[string,number,number]>;
const dayData = data.days as unknown as Record<string,[string,string[]]>;
const snapshot = data.snapshot as unknown as WeatherRows;
const typical = data.typical as unknown as Record<string,[number,number]>;
const normals = data.normals as Record<string,{url:string;depth:Record<string,number>}>;
const snowSites = new Set(['tokamachi','takayama']);
export const jstToday = () => new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const displayDate = (s:string) => s.split('-').reverse().join('.');
const finite = (x:unknown): x is number => typeof x === 'number' && Number.isFinite(x);
export function weatherSymbol(n?:number):[string,string] {
  if (n===0) return ['בהיר','fa-sun'];
  if (n===1||n===2) return ['מעונן חלקית','fa-cloud-sun'];
  if (n===3) return ['מעונן','fa-cloud'];
  if ([45,48].includes(n??-1)) return ['ערפל','fa-cloud'];
  if ([56,57,66,67].includes(n??-1)) return ['משקעים קופאים','fa-icicles'];
  if ([71,73,75,77,85,86].includes(n??-1)) return ['שלג','fa-snowflake'];
  if ([51,53,55,61,63,65,80,81,82].includes(n??-1)) return ['גשם','fa-cloud-rain'];
  if ([95,96,99].includes(n??-1)) return ['סופות רעמים','fa-bolt'];
  return ['','fa-cloud-sun'];
}
export const temp = (x:number) => finite(x) ? String(Math.round(x)).replace('-','−') : '—';
export function readings(day:number, live:WeatherRows, today:string) {
  const entry=dayData[day];
  if (!entry) return undefined;
  const [date,places]=entry;
  return {date, mountain:places.some(p=>snowSites.has(p)), places:places.map(site=>{
    const key=`${site}:${date}`, row=live[key]||snapshot[key];
    const [lo,hi]=row ? [row[1],row[2]] : typical[key];
    const [condition,icon]=weatherSymbol(row?.[3]);
    const normal=!row?normals[site]:undefined;
    return {site,place:sites[site][0],lo,hi,condition,icon,normal:normal?.url,normalDepth:normal?.depth[date],issued:row?.[0],archived:!!row&&row[0]<today,
      details:row?[finite(row[4])?`סיכוי למשקעים עד ${Math.round(row[4])}%`:'',finite(row[5])&&row[5]>=0.1?`שלג חדש ${row[5].toFixed(1)} ס״מ`:'',finite(row[6])?`עומק שלג בעיירה (מודל): ${Math.round(row[6]*100)} ס״מ`:''].filter(Boolean):[]};
  })};
}
interface Forecast { daily?: { time?:string[]; temperature_2m_min?:number[]; temperature_2m_max?:number[]; weather_code?:number[]; precipitation_probability_max?:number[]; snowfall_sum?:number[] }; hourly?: { time?:string[]; snow_depth?:number[] } }
export async function refreshWeather(today:string):Promise<WeatherRows> {
  const cacheKey='japlan-weather-jst-v2';
  if (today>'2027-01-17') return {};
  const locations=Object.entries(sites);
  let results:Forecast[]|undefined;
  try { const cache=JSON.parse(localStorage.getItem(cacheKey)||'null'); if(cache?.day===today&&Array.isArray(cache?.rows)&&cache.rows.length===locations.length) results=cache.rows; } catch {}
  if (!results) {
    const params=new URLSearchParams({latitude:locations.map(([,s])=>s[1]).join(','),longitude:locations.map(([,s])=>s[2]).join(','),daily:'temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max,snowfall_sum',hourly:'snow_depth',forecast_days:'16',timezone:'Asia/Tokyo'});
    try {
      const response=await fetch(`https://api.open-meteo.com/v1/forecast?${params}`,{signal:AbortSignal.timeout(7000),credentials:'omit',referrerPolicy:'no-referrer'});
      if (!response.ok) return {};
      const rows=await response.json();
      if (!Array.isArray(rows)||rows.length!==locations.length||rows.some(r=>!Array.isArray(r.daily?.time))) return {};
      results=rows;
      try { localStorage.setItem(cacheKey,JSON.stringify({day:today,rows})); } catch {}
    } catch { return {}; }
  }
  const out:WeatherRows={};
  for (const [i, [site]] of locations.entries()) {
    const {daily,hourly}=results[i]||{};
    daily?.time?.forEach((date,j)=>{
      const k=`${site}:${date}`,low=daily.temperature_2m_min?.[j],high=daily.temperature_2m_max?.[j];
      if (!typical[k]||!finite(low)||!finite(high)) return;
      const depth=snowSites.has(site)&&hourly?.time?hourly.snow_depth?.[hourly.time.indexOf(`${date}T12:00`)]:null;
      out[k]=[today,low,high,daily.weather_code?.[j],daily.precipitation_probability_max?.[j],daily.snowfall_sum?.[j],depth];
    });
  }
  return out;
}
