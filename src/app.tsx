import { $, component$, useComputed$, useSignal, useVisibleTask$ } from '@builder.io/qwik';
import { dates, regions, regionDays, totalSpots, trip } from './data';
import { jstToday, refreshWeather, type WeatherRows } from './data/weather';
import { DayCard, SpotCard, TikTokDay, TikTokLeftovers, TipsList } from './components/content';
import { Icon } from './components/icon';
import { MapPanel, type MapTarget } from './components/map';

type View = 'split'|'cards'|'map';
const views: readonly [View,string,string][] = [['cards','כרטיסיות','fa-list-ul'],['split','משולב','fa-table-columns'],['map','מפה','fa-map-location-dot']];
const pxDesk='(min-width: 64rem)';

export default component$(()=>{
  const dayNumber=useSignal(1), region=useSignal('all'), query=useSignal(''), view=useSignal<View>('cards');
  const theme=useSignal('light'), visited=useSignal<string[]>([]), notice=useSignal(''), wide=useSignal(false);
  const tilesTarget=useSignal<MapTarget>({id:'',version:0}), live=useSignal<WeatherRows>({}), today=useSignal('');
  const offline=useSignal<'preparing'|'ready'|'unavailable'>('preparing');
  const daysDialog=useSignal<HTMLDialogElement>(), tipsDialog=useSignal<HTMLDialogElement>(), offlineDialog=useSignal<HTMLDialogElement>();
  const dayRail=useSignal<HTMLElement>();
  const active=useComputed$(()=>trip.find(d=>d.day===dayNumber.value)||trip[0]);
  const inRegion=useComputed$(()=>regionDays(region.value));
  const spots=useComputed$(()=>{
    const term=query.value.trim().toLocaleLowerCase('he');
    return active.value.spots.map((spot,i)=>({spot,number:i+1})).filter(({spot})=>!term||[spot.name,spot.nameHe,spot.desc,spot.category].some(x=>x.toLocaleLowerCase('he').includes(term)));
  });
  const percent=useComputed$(()=>Math.round(visited.value.length/totalSpots*100));
  useVisibleTask$(({cleanup})=>{
    const media=matchMedia(pxDesk);
    const setWide=()=>wide.value=media.matches; setWide(); media.addEventListener('change',setWide);
    theme.value=document.documentElement.dataset.theme||'light';
    try {const saved=JSON.parse(localStorage.getItem('japan_visited_spots')||'[]');if(Array.isArray(saved))visited.value=[...new Set<string>(saved.filter(x=>typeof x==='string'))];} catch {}
    let current=true;
    today.value=jstToday();
    void refreshWeather(today.value).then(w=>{if(current)live.value=w;});
    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      void navigator.serviceWorker.register('/japlan/sw.js',{scope:'/japlan/'})
      .then(async registration=>{
        const ready=await Promise.race([navigator.serviceWorker.ready,new Promise<never>((_,reject)=>setTimeout(reject,45000))]);
        if(current && ready.scope===registration.scope) offline.value='ready';
      }).catch(()=>{if(current)offline.value='unavailable';});
    } else offline.value='unavailable';
    cleanup(()=>{current=false;media.removeEventListener('change',setWide);});
  },{strategy:'document-ready'});
  const jumpToSchedule=$(()=>{document.getElementById('schedule')?.scrollIntoView({block:'start',behavior:'instant'});});
  const selectDay=$((next:number, jump:boolean)=>{
    const d=trip.find(x=>x.day===next); if(!d)return;
    if(!regionDays(region.value).some(x=>x.day===next)) region.value=d.date?'all':'options';
    dayNumber.value=next;
    tilesTarget.value={id:'',version:tilesTarget.value.version+1};
    requestAnimationFrame(()=>{
      const rail=dayRail.value, item=rail?.querySelector<HTMLElement>(`[data-day="${next}"]`);
      if(rail&&item){const a=rail.getBoundingClientRect(), b=item.getBoundingClientRect();if(wide.value){if(b.top<a.top)rail.scrollTop+=b.top-a.top-3;else if(b.bottom>a.bottom)rail.scrollTop+=b.bottom-a.bottom+3;}else if(b.left<a.left)rail.scrollLeft+=b.left-a.left-8;else if(b.right>a.right)rail.scrollLeft+=b.right-a.right+8;}
    });
    if(jump)void jumpToSchedule();
  });
  const goRelative=$((step:number)=>{
    const list=regionDays(region.value), i=list.findIndex(x=>x.day===dayNumber.value), d=list[i+step];
    if(d)void selectDay(d.day,true);
  });
  const setView=$((next:View)=>{view.value=next;});
  const marked=$((id:string)=>{
    const prev=visited.value;
    visited.value=prev.includes(id)?prev.filter(x=>x!==id):[...prev,id];
    try {localStorage.setItem('japan_visited_spots',JSON.stringify(visited.value));} catch {}
    notice.value=prev.includes(id)?'סימון הביקור בוטל':'התחנה סומנה כביקור';
  });
  const locate=$((id:string)=>{
    if(!wide.value&&view.value==='cards')view.value='split';
    tilesTarget.value={id,version:tilesTarget.value.version+1};
    requestAnimationFrame(()=>requestAnimationFrame(()=>{const map=document.getElementById('map-panel');map?.focus({preventScroll:true});map?.scrollIntoView({block:'start',behavior:'instant'});}));
  });
  const currentIndex=inRegion.value.findIndex(d=>d.day===dayNumber.value);
  return <>
    <a class="skip btn primary" href="#trip-content">דילוג לתוכן המסלול</a>
    <header class="launcher"><div class="frame launcher-inner">
      <a class="brand" href="#top" ><span class="brand-orb"><Icon name="fa-torii-gate"/></span><span class="brand-name">מסע ביפן <bdi>2026–27</bdi></span></a>
      <div class="launcher-actions">
        <button class="btn square tips-trigger" type="button" aria-label="טיפים חשובים" onClick$={()=>tipsDialog.value?.showModal()}><Icon name="fa-lightbulb"/><span>טיפים</span></button>
        <button class="btn square offline-trigger" type="button" aria-label="אופליין: שימוש ללא אינטרנט" onClick$={()=>offlineDialog.value?.showModal()}><Icon name="fa-download"/><span>אופליין</span></button>
        <button class="btn square theme-btn" type="button" aria-label="תצוגת לילה" aria-pressed={theme.value==='dark'} onClick$={()=>{
          theme.value=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=theme.value;
          try {localStorage.setItem('japan_dark_mode',String(theme.value==='dark'));} catch {}
        }}><Icon name={theme.value==='dark'?'fa-sun':'fa-moon'}/></button>
      </div>
    </div></header>
    <section class="masthead" id="top" aria-labelledby="trip-title"><div class="hero-inner frame">
      <div class="hero-copy"><h1 id="trip-title">מסע חורף ביפן<span lang="ja" dir="ltr" class="hero-kanji">冬の日本旅</span></h1>
        <p class="route-line"><bdi>27.12.2026–17.1.2027</bdi><span class="route-divide"/><span>קיוטו ← אוסאקה ← טוקיו ← קארואיזאווה ← טוקיו</span></p>
        <p class="intro">המסלול לפי תאריכים, עם מפה ורעיונות מטיקטוק. טקאיאמה בחלופות; הימים האחרונים בטוקיו נשארים פתוחים.</p>
      </div>
      <ul class="hero-facts" aria-label="המסלול במספרים"><li><bdi>{dates.length}</bdi> ימים</li><li><bdi>4</bdi> בסיסי לינה</li><li><bdi>{totalSpots}</bdi> תחנות כולל חלופות</li></ul>
    </div></section>
    <div class="portal-grid frame">
    <div class="ribbon" id="schedule">
      <div class="frame ribbon-inner">
        <div class="portal-label"><span lang="ja" dir="ltr">旅行ガイド</span> · ניווט במסלול</div>
        <div class="operations">
          <div class="regions" role="group" aria-label="סינון לפי אזור">{regions.map(([id,label,period])=><button class="btn region" key={id} type="button" aria-pressed={region.value===id} data-region={id} onClick$={()=>{region.value=id;const d=regionDays(id)[0];if(d)void selectDay(d.day,false);}}>{label}{period&& <bdi>{period}</bdi>}</button>)}</div>
          <label class="search"><Icon name="fa-magnifying-glass"/><input type="search" aria-label="חיפוש תחנות ביום שנבחר" placeholder="חיפוש תחנה ביום שנבחר" value={query.value} onInput$={(_,i)=>query.value=i.value}/></label>
        </div>
        <div class="day-bar"><span class="portal-dates-label">לוח תאריכים</span><div class="day-rail" ref={dayRail} role="group" aria-label="בחירת יום במסלול">{inRegion.value.map(d=><button class="btn date-btn" type="button" key={d.day} data-day={d.day} title={d.title} aria-current={d.day===dayNumber.value?'date':undefined}  onClick$={()=>selectDay(d.day,false)}><bdi>{d.label}</bdi><span>{d.title}</span></button>)}</div>
          <button class="btn date-trigger" type="button" aria-label="כל התאריכים והחלופות" aria-haspopup="dialog" onClick$={()=>daysDialog.value?.showModal()}><Icon name="fa-calendar-days"/><span>כל התאריכים</span></button>
        </div>
        <div class="view-tools"><div class="view-modes" role="group" aria-label="תצוגה בנייד">{views.map(([id,label,icon])=><button type="button" class="btn" key={id} data-view={id} aria-pressed={view.value===id} onClick$={()=>setView(id)}><Icon name={icon}/>{label}</button>)}</div>
          <span class="schedule-status"><Icon name="fa-circle-check"/><bdi>{visited.value.length}/{totalSpots}</bdi> בוקרו <bdi>· {percent.value}%</bdi></span>
        </div>
      </div>
    </div>
    <main id="trip-content" class="frame trip-content" data-view={view.value} tabIndex={-1}>
      <div class="trip-grid">
        <div class="day-area">
          <DayCard day={active.value} total={dates.length} live={live.value} today={today.value} onSwap={$(()=>selectDay(active.value.swap||active.value.returnDay||1,true))} swapTitle={trip.find(d=>d.day===active.value.swap)?.title}/>
        </div>
        <aside class="map-area"><MapPanel day={active.value} target={tilesTarget.value} enabled={wide.value||view.value!=='cards'}/></aside>
        <div class="stops-area" aria-label="תחנות המסלול">
          {active.value.spots.length>0 && <section class="stops" aria-labelledby="stops-heading"><div class="section-heading"><h2 id="stops-heading">תחנות היום</h2><bdi class="count">{spots.value.length}</bdi></div>
            {spots.value.length===0 && <p class="panel empty" role="status"><Icon name="fa-magnifying-glass"/> לא נמצאו תחנות מתאימות לחיפוש ביום זה. <button class="btn" type="button" onClick$={()=>query.value=''}>ניקוי חיפוש</button></p>}
            {spots.value.map(({spot,number})=><SpotCard key={spot.id} spot={spot} number={number} visited={visited.value.includes(spot.id)} onLocate={$(()=>locate(spot.id))} onToggle={$(()=>marked(spot.id))}/>)}
          </section>}
          <TikTokDay key={active.value.day} day={active.value.day}/>
        </div>
      </div>
      <TikTokLeftovers/>
    </main>
    </div>
    <footer class="footer"><div class="frame"><span>מסע ביפן · <bdi>2026–27</bdi></span><a href="/japlan/offline.html" download="japlan-offline.html"><Icon name="fa-download"/> הורדת המסלול</a></div></footer>
    <nav class="mobile-nav" aria-label="ניווט בין ימים">
      <button class="btn" type="button" disabled={currentIndex<1} onClick$={()=>goRelative(-1)}><Icon name="fa-chevron-right"/> יום קודם</button>
      <button class="btn primary" type="button" aria-label={'בחירת תאריך, נוכחי: '+active.value.label} aria-haspopup="dialog" onClick$={()=>daysDialog.value?.showModal()}><Icon name="fa-calendar-days"/><bdi>{active.value.label}</bdi></button>
      <button class="btn" type="button" disabled={currentIndex===inRegion.value.length-1} onClick$={()=>goRelative(1)}>יום הבא <Icon name="fa-chevron-left"/></button>
    </nav>
    <div class="sr-only" aria-live="polite">{active.value.label} {active.value.title}. {notice.value}</div>
    <dialog class="panel modal" ref={daysDialog} aria-labelledby="dates-title"><div class="window-cap"><h2 id="dates-title"><Icon name="fa-calendar-days"/> בחירת תאריך או חלופה</h2><button class="btn square" type="button" aria-label="סגירה" onClick$={()=>daysDialog.value?.close()}><Icon name="fa-xmark"/></button></div>
      <div class="modal-scroll">{regions.slice(1).map(([id,label])=> <section key={id} class="date-group"><h3>{label}</h3><div class="date-grid">{trip.filter(d=>d.partId===id).map(d=><button class="btn" key={d.day} type="button" aria-current={d.day===dayNumber.value?'date':undefined} onClick$={()=>{daysDialog.value?.close();void selectDay(d.day,true);}}><bdi>{d.label}</bdi><span>{d.title}</span></button>)}</div></section>)}</div>
    </dialog>
    <dialog class="panel modal" ref={tipsDialog} aria-labelledby="tips-title"><div class="window-cap"><h2 id="tips-title"><Icon name="fa-lightbulb"/> טיפים חשובים למסלול</h2><button class="btn square" type="button" aria-label="סגירה" onClick$={()=>tipsDialog.value?.close()}><Icon name="fa-xmark"/></button></div><div class="modal-scroll"><p>הנחיות מעשיות להתנהלות חלקה וחיסכון בזמן ביפן</p><TipsList/><button class="btn primary" type="button" onClick$={()=>tipsDialog.value?.close()}>הבנתי, תודה!</button></div></dialog>
    <dialog class="panel modal" ref={offlineDialog} aria-labelledby="offline-title"><div class="window-cap"><h2 id="offline-title"><Icon name="fa-download"/> המסלול בלי אינטרנט</h2><button class="btn square" type="button" aria-label="סגירה" onClick$={()=>offlineDialog.value?.close()}><Icon name="fa-xmark"/></button></div><div class="modal-scroll offline-info"><p role="status"><strong>{offline.value==='ready'?'המסלול נשמר בדפדפן לשימוש לא מקוון.':offline.value==='preparing'?'שומר את המסלול לשימוש לא מקוון…':'שמירה אוטומטית אינה זמינה בדפדפן הזה. אפשר להוריד קובץ במקום.'}</strong></p>
      <p>אפשר גם להוסיף למסך הבית מתפריט הדפדפן. קובץ ה-HTML עובד ללא התקנה וכולל תאריכים, תחנות, מזג אוויר שמור ורעיונות מטיקטוק.</p><p>עדכון תחזית, מפת הרקע וקישורים חיצוניים דורשים אינטרנט. בדקו שהעמוד נפתח במצב טיסה לפני הטיול.</p>
      <a class="btn primary" href="/japlan/offline.html" download="japlan-offline.html"><Icon name="fa-download"/> הורדת עותק HTML</a></div></dialog>
  </>;
});
