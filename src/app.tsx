import { $, component$, useComputed$, useSignal, useVisibleTask$ } from '@builder.io/qwik';
import { dates, regions, regionDays, totalSpots, trip } from './data';
import { jstToday, refreshWeather, type WeatherRows } from './data/weather';
import { DayCard, SpotCard, TikTokDay, TikTokLeftovers, TipsList, SharedMapLink } from './components/content';
import { DayTile, PlaceTile, bindTileHold } from './components/cards';
import { allDayPlaces, asMealPlace, dayCardInfo, mealOptions, placeMatches } from './data/cards';
import { Icon } from './components/icon';
import { MapPanel, type MapTarget } from './components/map';

type View = 'split'|'cards'|'map';
const views: readonly [View,string,string][] = [['cards','כרטיסיות','fa-list-ul'],['split','משולב','fa-table-columns'],['map','מפה','fa-map-location-dot']];
const originalSpotIds=new Set(trip.flatMap(d=>d.spots.map(s=>s.id)));
const defaultCenter:[number,number]=[36.35,138.63];
const tripDates='27.12.2026–17.1.2027';
const tripRoute='קיוטו ← אוסאקה ← טוקיו ← טוקאמאצ׳י וניאיגטה ← טוקיו';
const TripFacts=component$(({compact=false}:{compact?:boolean})=><ul class={compact?'mobile-trip-facts':'hero-facts'} aria-label="המסלול במספרים"><li><bdi>{dates.length}</bdi> ימים</li><li><bdi>4</bdi> בסיסי לינה</li><li><bdi>{totalSpots}</bdi> תחנות כולל חלופות</li></ul>);

export default component$(()=>{
  const dayNumber=useSignal(0), region=useSignal('all'), query=useSignal(''), view=useSignal<View>('split');
  const theme=useSignal('light'), visited=useSignal<string[]>([]), doneDays=useSignal<number[]>([]), notice=useSignal('');
  const showFood=useSignal(true), scrollArea=useSignal<HTMLElement>(), board=useSignal<HTMLElement>();
  const tilesTarget=useSignal<MapTarget>({id:'',version:0}), live=useSignal<WeatherRows>({}), today=useSignal('');
  const offline=useSignal<'preparing'|'ready'|'unavailable'>('preparing');
  const daysDialog=useSignal<HTMLDialogElement>(), tipsDialog=useSignal<HTMLDialogElement>(), offlineDialog=useSignal<HTMLDialogElement>();
  const mobileMenu=useSignal<HTMLDetailsElement>(), mobileMenuTrigger=useSignal<HTMLElement>();
  const closeMobileMenu=$(()=>{
    if(mobileMenu.value?.open){mobileMenu.value.open=false;mobileMenuTrigger.value?.focus({preventScroll:true});}
  });
  const toggleTheme=$(()=>{
    theme.value=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=theme.value;
    try {localStorage.setItem('japan_dark_mode',String(theme.value==='dark'));} catch {}
  });
  const active=useComputed$(()=>trip.find(d=>d.day===dayNumber.value));
  const inRegion=useComputed$(()=>region.value==='all'?trip:regionDays(region.value));
  const overviewAreas=useComputed$(()=>new Set(inRegion.value.map(d=>dayCardInfo(d)[2])));
  const boardDays=useComputed$(()=>{
    const term=query.value.trim().toLocaleLowerCase('he');
    return inRegion.value.filter(d=>!term||[d.title,d.part,d.label,...dayCardInfo(d).slice(0,2)].some(text=>text.toLocaleLowerCase('he').includes(term))||allDayPlaces(d).some(p=>placeMatches(p,term)))
      .sort((a,b)=>doneDays.value.indexOf(a.day)-doneDays.value.indexOf(b.day));
  });
  const mapPlaces=useComputed$(()=>active.value
   ? allDayPlaces(active.value).filter(p=>(showFood.value||!p.option)&&placeMatches(p,query.value))
   : showFood.value?mealOptions.filter(s=>s.areas.some(a=>overviewAreas.value.has(a))).map(s=>asMealPlace(s,0)).filter(p=>placeMatches(p,query.value)):[]);
  const sortedPlaces=useComputed$(()=>[...mapPlaces.value].sort((a,b)=>visited.value.indexOf(a.spot.id)-visited.value.indexOf(b.spot.id)));
  const stopCount=useComputed$(()=>visited.value.filter(id=>originalSpotIds.has(id)).length);
  const percent=useComputed$(()=>Math.round(stopCount.value/totalSpots*100));
  useVisibleTask$(({cleanup})=>{
    const unbind=board.value&&bindTileHold(board.value);
    theme.value=document.documentElement.dataset.theme||'light';
    try {const saved=JSON.parse(localStorage.getItem('japan_visited_spots')||'[]');if(Array.isArray(saved))visited.value=[...new Set<string>(saved.filter(x=>typeof x==='string'))];} catch {}
    try {const saved=JSON.parse(localStorage.getItem('japan_done_days')||'[]');if(Array.isArray(saved))doneDays.value=[...new Set<number>(saved.filter(x=>Number.isInteger(x)))];} catch {}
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
    // A native disclosure keeps the controls keyboard-accessible with normal Tab order.
    const dismissMenu=(e:MouseEvent)=>{const menu=mobileMenu.value;if(menu?.open&&e.target instanceof Node&&!menu.contains(e.target))menu.open=false;};
    const menu=mobileMenu.value;
    const closeOnBlur=(e:FocusEvent)=>{if(menu?.open&&e.relatedTarget instanceof Node&&!menu.contains(e.relatedTarget))menu.open=false;};
    document.addEventListener('click',dismissMenu);
    menu?.addEventListener('focusout',closeOnBlur);
    cleanup(()=>{
      current=false;unbind?.();document.removeEventListener('click',dismissMenu);
      menu?.removeEventListener('focusout',closeOnBlur);
    });
  },{strategy:'document-ready'});
  const resetBoard=$(()=>{if(scrollArea.value)scrollArea.value.scrollTop=0;});
  const jumpToBoard=$(()=>{document.getElementById('trip-content')?.scrollIntoView({block:'start',behavior:'instant'});});
  const selectDay=$((next:number, jump:boolean)=>{
    const d=trip.find(x=>x.day===next); if(!d)return;
    if(region.value!=='all'&&!regionDays(region.value).some(x=>x.day===next))region.value=d.date?'all':'options';
    query.value='';
    dayNumber.value=next;
    tilesTarget.value={id:'',version:tilesTarget.value.version+1};
    void resetBoard();
    if(jump)void jumpToBoard();
  });
  const showDays=$(()=>{
    dayNumber.value=0;
    query.value='';
    tilesTarget.value={id:'',version:tilesTarget.value.version+1};
    void resetBoard();
  });
  const goRelative=$((step:number,jump=true)=>{
    const list=inRegion.value, i=list.findIndex(x=>x.day===dayNumber.value), d=list[i+step];
    if(d)void selectDay(d.day,jump);
  });
  const marked=$((id:string)=>{
    const prev=visited.value;
    visited.value=prev.includes(id)?prev.filter(x=>x!==id):[...prev,id];
    try {localStorage.setItem('japan_visited_spots',JSON.stringify(visited.value));} catch {}
    notice.value=prev.includes(id)?'סימון הביקור בוטל':'המקום סומן כביקור ועבר לסוף הרשימה';
  });
  const markDay=$((day:number)=>{
    const prev=doneDays.value;
    doneDays.value=prev.includes(day)?prev.filter(n=>n!==day):[...prev,day];
    try {localStorage.setItem('japan_done_days',JSON.stringify(doneDays.value));} catch {}
    notice.value=prev.includes(day)?'סימון היום בוטל':'היום סומן כהושלם ועבר לסוף הרשימה';
  });
  const locate=$((id:string,jump=false)=>{
    if(view.value==='cards')view.value='split';
    tilesTarget.value={id,version:tilesTarget.value.version+1};
    if(jump)void jumpToBoard();
    else requestAnimationFrame(()=>{const panel=document.getElementById('map-panel');const rect=panel?.getBoundingClientRect();if(rect&&rect.bottom<100)panel?.scrollIntoView({block:'start',behavior:'instant'});});
  });
  const currentIndex=inRegion.value.findIndex(d=>d.day===dayNumber.value);
  return <>
    <a class="skip btn primary" href="#trip-content">דילוג לתוכן המסלול</a>
    <h1 class="sr-only mobile-trip-title">מסע חורף ביפן</h1>
    <header class="launcher"><div class="frame launcher-inner">
      <a class="brand" href="#top" ><span class="brand-orb"><Icon name="fa-torii-gate"/></span><span class="brand-name">מסע ביפן <bdi>2026–27</bdi></span></a>
      <div class="launcher-actions">
        <button class="btn square tips-trigger" type="button" aria-label="טיפים חשובים" onClick$={()=>tipsDialog.value?.showModal()}><Icon name="fa-lightbulb"/><span>טיפים</span></button>
        <button class="btn square offline-trigger" type="button" aria-label="אופליין: שימוש ללא אינטרנט" onClick$={()=>offlineDialog.value?.showModal()}><Icon name="fa-download"/><span>אופליין</span></button>
        <button class="btn square theme-btn" type="button" aria-label="תצוגת לילה" aria-pressed={theme.value==='dark'} onClick$={toggleTheme}><Icon name={theme.value==='dark'?'fa-sun':'fa-moon'}/></button>
      </div>
    </div></header>
    <section class="masthead" id="top" aria-labelledby="trip-title"><div class="hero-inner frame">
      <div class="hero-copy"><h1 id="trip-title">מסע חורף ביפן<span lang="ja" dir="ltr" class="hero-kanji">冬の日本旅</span></h1>
        <p class="route-line"><bdi>{tripDates}</bdi><span class="route-divide"/><span>{tripRoute}</span></p>
        <p class="intro">המסלול לפי תאריכים, עם מפה ורעיונות מטיקטוק. טקאיאמה בחלופות; הימים האחרונים בטוקיו נשארים פתוחים.</p>
      </div>
      <TripFacts/>
    </div></section>
    <div class="explorer frame">
      <section class="panel board-toolbar" id="schedule" aria-label="ניווט במסלול">
        <div class="window-cap toolbar-cap"><h2><span lang="ja" dir="ltr">旅行ガイド</span> · ניווט במסלול</h2><span class="schedule-status"><Icon name="fa-circle-check"/> <bdi>{stopCount.value}/{totalSpots}</bdi> בוקרו <bdi>· {percent.value}%</bdi></span></div>
        <div class="toolbar-fields">
          <label class="region-pick"><span>אזור</span><select aria-label="סינון לפי אזור" value={region.value} onChange$={(_,i)=>{region.value=i.value;void showDays();}}>{regions.map(([id,label,period])=><option value={id} key={id}>{label+(period?' · '+period:'')}</option>)}</select></label>
          <label class="search"><Icon name="fa-magnifying-glass"/><input type="search" aria-label={active.value?'חיפוש מקומות ביום':'חיפוש ימים ומקומות'} placeholder={active.value?'חיפוש מקומות ביום':'חיפוש ימים ומקומות'} value={query.value} onInput$={(_,i)=>{query.value=i.value;void resetBoard();}}/></label>
          <button class="btn date-trigger" type="button" aria-label="כל התאריכים והחלופות" aria-haspopup="dialog" onClick$={()=>daysDialog.value?.showModal()}><Icon name="fa-calendar-days"/><span>כל התאריכים</span></button>
          <div class="view-modes" role="group" aria-label="תצוגת מסלול">{views.map(([id,label,icon])=><button type="button" class="btn" key={id} data-view={id} aria-pressed={view.value===id} onClick$={()=>view.value=id}><Icon name={icon}/>{label}</button>)}</div>
          <details class="mobile-menu" ref={mobileMenu} onKeyDown$={(e)=>{if(e.key==='Escape'&&mobileMenu.value?.open){e.stopPropagation();void closeMobileMenu();}}}>
            <summary class="btn mobile-menu-trigger" ref={mobileMenuTrigger}><Icon name="fa-bars"/> תפריט</summary>
            <div class="panel mobile-menu-panel">
              <h2 class="mobile-menu-cap">מסע ביפן <bdi>2026–27</bdi></h2>
              <div class="mobile-menu-group">
                <button class="btn mobile-dates" type="button" aria-haspopup="dialog" onClick$={async()=>{await closeMobileMenu();daysDialog.value?.showModal();}}><Icon name="fa-calendar-days"/> כל התאריכים <bdi>{active.value?.label}</bdi></button>
                {active.value&&view.value==='map'&&<div class="mobile-menu-row" role="group" aria-label="ניווט בין ימים">
                  <button class="btn" type="button" disabled={currentIndex<1} onClick$={()=>goRelative(-1,false)}><Icon name="fa-chevron-right"/> יום קודם</button>
                  <button class="btn" type="button" disabled={currentIndex===inRegion.value.length-1} onClick$={()=>goRelative(1,false)}>יום הבא <Icon name="fa-chevron-left"/></button>
                </div>}
                <label class="mobile-region"><span>אזור</span><select aria-label="סינון לפי אזור" value={region.value} onChange$={(_,i)=>{region.value=i.value;void showDays();}}>{regions.map(([id,label,period])=><option value={id} key={id}>{label+(period?' · '+period:'')}</option>)}</select></label>
                <div class="mobile-view"><p id="mobile-view-label">תצוגת מסלול</p><div class="mobile-menu-row" role="group" aria-labelledby="mobile-view-label">{views.map(([id,label,icon])=><button class="btn" type="button" key={id} aria-pressed={view.value===id} onClick$={()=>{view.value=id;void closeMobileMenu();}}><Icon name={icon}/>{label}</button>)}</div></div>
              </div>
              <div class="mobile-menu-group mobile-menu-row mobile-utilities">
                <button class="btn tips-trigger" type="button" aria-label="טיפים חשובים" aria-haspopup="dialog" onClick$={async()=>{await closeMobileMenu();tipsDialog.value?.showModal();}}><Icon name="fa-lightbulb"/>טיפים</button>
                <button class="btn offline-trigger" type="button" aria-label="אופליין: שימוש ללא אינטרנט" aria-haspopup="dialog" onClick$={async()=>{await closeMobileMenu();offlineDialog.value?.showModal();}}><Icon name="fa-download"/>אופליין</button>
                <button class="btn" type="button" aria-pressed={theme.value==='dark'} onClick$={toggleTheme}><Icon name={theme.value==='dark'?'fa-sun':'fa-moon'}/>תצוגת לילה</button>
              </div>
              <details class="mobile-trip">
                <summary class="btn"><span>מידע על המסלול</span><Icon name="fa-chevron-down"/></summary>
                <div class="mobile-trip-copy"><img src="/japlan/images/aero-fuji.svg" alt="" width="80" height="80"/><div><strong>מסע חורף ביפן <span lang="ja" dir="ltr">冬の日本旅</span></strong><p><bdi>{tripDates}</bdi></p><p>{tripRoute}</p><TripFacts compact/><p class="schedule-status"><Icon name="fa-circle-check"/> <bdi>{stopCount.value}/{totalSpots}</bdi> בוקרו <bdi>· {percent.value}%</bdi></p></div></div>
              </details>
            </div>
          </details>
        </div>
      </section>
      <main id="trip-content" class="trip-content" data-view={view.value} tabIndex={-1}>
        <div class="itinerary-workspace">
          <section class="panel tile-board" data-board={active.value?'places':'days'} aria-labelledby="board-heading" ref={board}>
            <div class="window-cap board-heading"><h2 id="board-heading" tabIndex={-1}><Icon name={active.value?'fa-map-pin':'fa-calendar-days'}/>{active.value?dayCardInfo(active.value)[1]:'ימי המסלול'}</h2>
              {active.value?<>
                <div class="mobile-day-steps" role="group" aria-label="ניווט בין ימים">
                  <button class="btn square" type="button" aria-label="יום קודם" title="יום קודם" disabled={currentIndex<1} onClick$={()=>goRelative(-1,false)}><Icon name="fa-chevron-right"/></button>
                  <button class="btn square" type="button" aria-label="יום הבא" title="יום הבא" disabled={currentIndex===inRegion.value.length-1} onClick$={()=>goRelative(1,false)}><Icon name="fa-chevron-left"/></button>
                </div>
                <button class="btn board-back" type="button" onClick$={()=>showDays()}><Icon name="fa-chevron-right"/> כל הימים</button>
              </>:<bdi class="count">{boardDays.value.length} כרטיסיות</bdi>}</div>
            <div class="board-help"><span>{active.value?'בחרו מקום להצגה במפה':'בחרו יום כדי לראות את המקומות שלו'}</span><span>לחיצה ארוכה או <Icon name="fa-check"/> לסימון סיום</span></div>
            <div class="board-scroller" ref={scrollArea} tabIndex={0} aria-label={active.value?'גלילת מקומות ביום':'גלילת ימי המסלול'}>
              {active.value ? <>
                {!active.value.spots.length&&!query.value.trim()&&<p class="board-empty">אין תחנות קבועות ליום הזה. אפשר לבחור ממקומות האוכל והקפה או לקרוא את פרטי היום למטה.</p>}
                {query.value.trim()&&!sortedPlaces.value.length&&<p class="board-empty" role="status">לא נמצאו מקומות מתאימים. <button class="btn" onClick$={()=>query.value=''} type="button">ניקוי חיפוש</button></p>}
                <ul key={'places-'+active.value.day} class="card-grid">
                  {sortedPlaces.value.map(place=><PlaceTile key={place.spot.id} place={place} selected={tilesTarget.value.id===place.spot.id} done={visited.value.includes(place.spot.id)} onOpen={$(()=>locate(place.spot.id))} onDone={$(()=>marked(place.spot.id))}/>)}
                </ul>
              </>:<>
                {!boardDays.value.length&&<p class="board-empty" role="status">לא נמצאו ימים מתאימים. <button class="btn" onClick$={()=>query.value=''} type="button">ניקוי חיפוש</button></p>}
                <ul key="days" class="card-grid">{boardDays.value.map(d=><DayTile key={d.day} day={d} done={doneDays.value.includes(d.day)} onOpen={$(()=>selectDay(d.day,false))} onDone={$(()=>markDay(d.day))}/>)}</ul>
              </>}
            </div>
            <div class="board-foot"><label class="food-toggle"><input type="checkbox" checked={showFood.value} onChange$={(_,i)=>{showFood.value=i.checked;tilesTarget.value={id:'',version:tilesTarget.value.version+1};}}/> אוכל וקפה לבחירה</label>{active.value&&<a href="#day-details">פרטי היום ומזג האוויר</a>}</div>
          </section>
          <aside class="map-area"><MapPanel places={mapPlaces.value} title={active.value?.title||'אזורי המסלול'} context={active.value?'day:'+active.value.day:'overview:'+region.value} center={active.value?.center||defaultCenter} target={tilesTarget.value} enabled={view.value!=='cards'}/></aside>
        </div>
        {active.value&&<div class="detail-content" id="day-details">
          <DayCard day={active.value} total={dates.length} live={live.value} today={today.value} onSwap={$(()=>{const d=active.value;if(d)void selectDay(d.swap||d.returnDay||1,true);})} swapTitle={trip.find(d=>d.day===active.value?.swap)?.title}/>
          {active.value.spots.length>0&&<details class="panel disclosure" key={active.value.day}><summary><span>תיאורים, טיפים וקישורים לתחנות <bdi class="count">{active.value.spots.length}</bdi></span><Icon name="fa-chevron-down"/></summary><div class="disclosure-body stop-details">
            {sortedPlaces.value.filter(p=>!p.option).map(({spot,number})=><SpotCard key={spot.id} spot={spot} number={number} visited={visited.value.includes(spot.id)} onLocate={$(()=>locate(spot.id,true))} onToggle={$(()=>marked(spot.id))}/>)}
          </div></details>}
          <TikTokDay key={active.value.day} day={active.value.day}/>
        </div>}
        <SharedMapLink/>
        <TikTokLeftovers/>
      </main>
    </div>
    <footer class="footer"><div class="frame"><span>מסע ביפן · <bdi>2026–27</bdi></span><a href="/japlan/offline.html" download="japlan-offline.html"><Icon name="fa-download"/> הורדת המסלול</a></div></footer>
    <nav class="mobile-nav" aria-label="ניווט בין ימים">
      <button class="btn" type="button" disabled={currentIndex<1} onClick$={()=>goRelative(-1)}><Icon name="fa-chevron-right"/> יום קודם</button>
      <button class="btn primary" type="button" aria-label={'בחירת תאריך, נוכחי: '+(active.value?.label||'כל הימים')} aria-haspopup="dialog" onClick$={()=>daysDialog.value?.showModal()}><Icon name="fa-calendar-days"/><bdi>{active.value?.label||'כל הימים'}</bdi></button>
      <button class="btn" type="button" disabled={currentIndex===inRegion.value.length-1} onClick$={()=>goRelative(1)}>יום הבא <Icon name="fa-chevron-left"/></button>
    </nav>
    <div class="sr-only" aria-live="polite">{active.value?.label} {active.value?.title}. {notice.value}</div>
    <dialog class="panel modal" ref={daysDialog} aria-labelledby="dates-title"><div class="window-cap"><h2 id="dates-title"><Icon name="fa-calendar-days"/> בחירת תאריך או חלופה</h2><button class="btn square" type="button" aria-label="סגירה" onClick$={()=>daysDialog.value?.close()}><Icon name="fa-xmark"/></button></div>
      <div class="modal-scroll">{regions.slice(1).map(([id,label])=> <section key={id} class="date-group"><h3>{label}</h3><div class="date-grid">{trip.filter(d=>d.partId===id).map(d=><button class="btn" key={d.day} type="button" aria-current={d.day===dayNumber.value?'date':undefined} onClick$={()=>{daysDialog.value?.close();void selectDay(d.day,true);}}><bdi>{d.label}</bdi><span>{d.title}</span></button>)}</div></section>)}</div>
    </dialog>
    <dialog class="panel modal" ref={tipsDialog} aria-labelledby="tips-title"><div class="window-cap"><h2 id="tips-title"><Icon name="fa-lightbulb"/> טיפים חשובים למסלול</h2><button class="btn square" type="button" aria-label="סגירה" onClick$={()=>tipsDialog.value?.close()}><Icon name="fa-xmark"/></button></div><div class="modal-scroll"><p>הנחיות מעשיות להתנהלות חלקה וחיסכון בזמן ביפן</p><TipsList/><button class="btn primary" type="button" onClick$={()=>tipsDialog.value?.close()}>הבנתי, תודה!</button></div></dialog>
    <dialog class="panel modal" ref={offlineDialog} aria-labelledby="offline-title"><div class="window-cap"><h2 id="offline-title"><Icon name="fa-download"/> המסלול בלי אינטרנט</h2><button class="btn square" type="button" aria-label="סגירה" onClick$={()=>offlineDialog.value?.close()}><Icon name="fa-xmark"/></button></div><div class="modal-scroll offline-info"><p role="status"><strong>{offline.value==='ready'?'המסלול נשמר בדפדפן לשימוש לא מקוון.':offline.value==='preparing'?'שומר את המסלול לשימוש לא מקוון…':'שמירה אוטומטית אינה זמינה בדפדפן הזה. אפשר להוריד קובץ במקום.'}</strong></p>
      <p>אפשר גם להוסיף למסך הבית מתפריט הדפדפן. קובץ ה-HTML עובד ללא התקנה וכולל תאריכים, תחנות, מזג אוויר שמור ורעיונות מטיקטוק.</p><p>עדכון תחזית, מפת הרקע וקישורים חיצוניים דורשים אינטרנט. בדקו שהעמוד נפתח במצב טיסה לפני הטיול.</p>
      <a class="btn primary" href="/japlan/offline.html" download="japlan-offline.html"><Icon name="fa-download"/> הורדת עותק HTML</a></div></dialog>
  </>;
});
