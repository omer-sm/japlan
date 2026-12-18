import { component$, useSignal, useVisibleTask$, type QRL } from '@builder.io/qwik';
import { bannerFor, mapsLink, photoFor, tiktoks, leftoverGroups, tips, type Day, type Link, type Spot, type TikTok } from '../data';
import { displayDate, readings, temp, type WeatherRows } from '../data/weather';
import { Icon } from './icon';
import { sharedMap } from '../data/shared-map';

export const Links = component$(({items}:{items?:Link[]})=>items?.length ? <ul class="link-list">{items.map(([label,url])=><li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{label}</a></li>)}</ul>:null);

export const Weather = component$(({day,live,today}:{day:number;live:WeatherRows;today:string})=>{
  const w=readings(day,live,today);
  if (!w) return null;
  return <section class="weather" aria-label="מזג אוויר">
    <h3><Icon name="fa-cloud-sun"/> מזג אוויר <bdi>{displayDate(w.date)}</bdi></h3>
    <div class="weather-grid">{w.places.map(p=><div class="reading" key={p.site}>
      <div class="reading-head"><strong>{p.place}</strong><bdi class="temps">{temp(p.lo)}° / {temp(p.hi)}°C</bdi></div>
      <div class="source-kind">{p.issued ? <>{p.archived?'תחזית שמורה':'תחזית'} · <bdi>{displayDate(p.issued)}</bdi></> : p.normal ? <>ממוצע לתאריך · <a href={p.normal} target="_blank" rel="noopener noreferrer">JMA</a> <bdi>1991–2020</bdi></> : 'טיפוסי לתאריך · 10 חורפים'}</div>
      {p.normalDepth!==undefined && <p class="forecast-detail">עומק שלג מרבי יומי ממוצע: <bdi>{p.normalDepth}</bdi> ס״מ · לא תחזית</p>}
      {p.condition && <span class="forecast-detail"><Icon name={p.icon}/> {p.condition}</span>}
      {p.details.length>0 && <p class="forecast-detail">{p.details.join(' · ')}</p>}
    </div>)}</div>
    {w.mountain && <p class="mountain-note">נתוני העיירה אינם תנאי המסלול, הכביש או כמות שלג בשטח. בדקו עם המדריך או המפעיל לפני היציאה.</p>}
    {w.places.some(p=>!p.normal)&&<p class="source">מקור: <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></p>}
  </section>;
});

export const DayCard = component$(({day,total,onSwap,swapTitle,live,today}:{day:Day;total:number;onSwap?:QRL<()=>void>;swapTitle?:string;live:WeatherRows;today:string})=>{
  const banner=bannerFor(day);
  return <section class="panel day-card" aria-labelledby={'day-heading-'+day.day}>
    <div class="day-cover"><div class="day-cover-copy">
      <div class="day-date"><bdi>{day.label}</bdi> · {day.part}{day.date && <> · <span class="no-wrap">יום <bdi>{day.day}</bdi> מתוך <bdi>{total}</bdi></span></>}</div>
      <h2 id={'day-heading-'+day.day} class="day-heading">{day.title}</h2>
    </div>{banner ? <img src={banner} alt="" class="day-photo" fetchPriority="high"/> : <img src="/japlan/images/winter.svg" alt="" class="day-photo winter-photo"/>}</div>
    <div class="day-body">
      <p class="day-summary">{day.summary}</p>
      {day.note && <p class="note"><Icon name="fa-circle-info"/><span>{day.note}</span></p>}
      {(day.swap || day.returnDay) && <button type="button" class="btn swap" onClick$={onSwap}><Icon name="fa-route"/>{day.swap?'לחלופה: '+swapTitle:'חזרה ליום במסלול'}</button>}
      <div class="logistics">
        <div><Icon name="fa-hotel"/><p><strong>לינה ובסיס</strong><span>{day.hotel}</span></p></div>
        <div><Icon name="fa-train-subway"/><p><strong>תחבורה והתניידות</strong><span>{day.transit}</span></p></div>
      </div>
      <Weather day={day.day} live={live} today={today}/>
      <Links items={day.links}/>
    </div>
  </section>;
});

export const SpotCard = component$(({spot,number,visited,onToggle,onLocate}:{spot:Spot;number:number;visited:boolean;onToggle:QRL<()=>void>;onLocate:QRL<()=>void>})=>{
  const image=photoFor(spot);
  return <article id={'card-spot-'+spot.id} class="panel spot" data-visited={visited}>
    <div class="spot-picture">{image?<img src={image} alt="" loading="lazy" decoding="async"/>:<div class="spot-placeholder"><Icon name={spot.icon}/></div>}
      <bdi class="spot-number" aria-label={'תחנה '+number}>{number}</bdi><span class="category"><Icon name={spot.icon}/>{spot.category}</span>
    </div>
    <div class="spot-body">
      <div class="spot-head"><div><h3>{spot.nameHe}</h3><p class="spot-latin"><bdi>{spot.name}</bdi></p></div>
      <button type="button" class="btn visited-icon square" aria-pressed={visited} aria-label={'סימון ביקור: '+spot.nameHe} onClick$={onToggle}><Icon name="fa-check"/></button></div>
      <p>{spot.desc}</p><p class="note tip"><Icon name="fa-lightbulb"/><span><strong>טיפ מומלץ:</strong> {spot.tip}</span></p>
      <Links items={spot.links}/>
      <div class="spot-actions">
        <a href={mapsLink(spot)} class="btn primary" target="_blank" rel="noopener noreferrer"><Icon name="fa-diamond-turn-right"/> ניווט למקום</a>
        <button class="btn" type="button" onClick$={onLocate}><Icon name="fa-location-crosshairs"/> הצגה במפה</button>
      </div>
    </div>
  </article>;
});

export const TikTokList = component$(({rows}:{rows:TikTok[]})=><ul class="tt-list">{rows.map((row,i)=><li key={row.name+i}>
  <p><strong><bdi>{row.name}</bdi></strong> · {row.desc}</p>
  <span class="tt-links">{row.tt?.map(([n,url])=><a key={url} href={url} aria-label={'פוסט טיקטוק '+n+': '+row.name} target="_blank" rel="noopener noreferrer">טיקטוק <bdi>{n}</bdi></a>)}{row.url && <a href={row.url} target="_blank" rel="noopener noreferrer">{row.siteLabel||'מידע נוסף'}</a>}</span>
</li>)}</ul>);

export const TikTokDay = component$(({day}:{day:number})=>{
 const rows=tiktoks[day]; if (!rows?.length) return null;
 return <details class="panel disclosure tiktok-day" open={rows.length<=4}><summary><span>רעיונות מטיקטוק ליום הזה <bdi class="count">{rows.length}</bdi></span><Icon name="fa-chevron-down"/></summary>
   <div class="disclosure-body"><p class="muted">אפשרויות לפי האזור, לא תחנות חובה. הקישורים מובילים לפוסטים המקוריים; המספרים עוזרים לזהות כל סרטון.</p><TikTokList rows={rows}/><a href="#tiktok-leftovers">לכל הרעיונות שלא שובצו ולטיפים</a></div>
 </details>;
});
export const TikTokLeftovers = component$(()=><section id="tiktok-leftovers" class="panel extra-section" aria-labelledby="tiktok-heading">
  <h2 id="tiktok-heading">עוד רעיונות מטיקטוק שלא שובצו</h2>
  <p class="muted">טיולים נפרדים, מקומות שלא נמצאים ליד יום קיים, ודברים שהמיקום המדויק שלהם לא הופיע בקליפים. קישורי טיקטוק מובילים לפוסטים המקוריים.</p>
  {leftoverGroups().map(([name,rows])=><details key={name} class="disclosure"><summary><span>{name} <bdi class="count">{rows.length}</bdi></span><Icon name="fa-chevron-down"/></summary><div class="disclosure-body"><TikTokList rows={rows}/></div></details>)}
</section>);
export const TipsList = component$(()=><div class="tips-list">{tips.map(t=><section key={t.title} class="note"><Icon name={t.icon}/><div><h3>{t.title}</h3>{t.content.length>1?<ul>{t.content.map(p=><li key={p}>{p}</li>)}</ul>:<p>{t.content[0]}</p>}</div></section>)}</div>);

export const SharedMap = component$(()=>{
  const online=useSignal(false);
  useVisibleTask$(({cleanup})=>{
    const update=()=>{online.value=navigator.onLine;};
    update();
    window.addEventListener('online',update);
    window.addEventListener('offline',update);
    cleanup(()=>{
      window.removeEventListener('online',update);
      window.removeEventListener('offline',update);
    });
  });
  return <section class="panel extra-section shared-map" id="shared-map" aria-labelledby="shared-map-heading" tabIndex={-1}>
    <div class="shared-map-intro">
      <div><h2 id="shared-map-heading"><Icon name="fa-map-location-dot"/> המפה ב-<bdi>Google My Maps</bdi></h2>
      <p>אם Google מבקש להתחבר, השתמשו בחשבון שכבר קיבל גישה. אפשר גם לפתוח את המפה בכרטיסייה חדשה.</p></div>
      <a href={sharedMap.viewer} class="btn" target="_blank" rel="noopener noreferrer">פתיחה בכרטיסייה חדשה</a>
    </div>
    {online.value ? <iframe class="shared-map-frame" src={sharedMap.embed} title="מפת הטיול ב-Google My Maps" width={640} height={480} loading="lazy" referrerPolicy="no-referrer"/>
      : <p class="muted shared-map-note">המפה של Google דורשת חיבור לאינטרנט. אפשר להמשיך להשתמש במפת המסלול של האתר למעלה.</p>}
  </section>;
});
