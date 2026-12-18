import { component$ } from '@builder.io/qwik';
import { DayCard, Links, TikTokDay, TikTokLeftovers, TipsList, SharedMapLink } from './components/content';
import { trip, dates, mapsLink, photoFor, totalSpots } from './data';
import { allDayPlaces, dayCardInfo, mealNavigation } from './data/cards';
import weather from './data/weather.json';
import { Icon } from './components/icon';

export default component$(()=><>
  <head><meta charSet="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
    <title>מסע חורף ביפן · עותק אופליין</title>
  </head>
  <body class="offline-document">
    <header class="masthead" id="top"><div class="hero-inner frame"><div class="hero-copy"><h1>מסע חורף ביפן</h1><p class="route-line"><bdi>27.12.2026–17.1.2027</bdi> · עותק אופליין</p></div></div></header>
    <main class="frame trip-content">
      <p class="offline-caption">המסלול השמור כולל <bdi>{dates.length}</bdi> ימים, <bdi>{totalSpots}</bdi> תחנות ואת החלופות. מזג האוויר הוא תחזית שמורה או טווח טיפוסי לתאריך. קישורים חיצוניים ומפת הרחובות דורשים אינטרנט.</p>
      <nav aria-label="בחירת יום" class="offline-index"><h2>בחירת תאריך או חלופה</h2><ul>{trip.map(d=><li key={d.day}><a class="btn" href={'#day-'+d.day}><bdi>{d.label}</bdi> {dayCardInfo(d)[0]} · {dayCardInfo(d)[1]}</a></li>)}</ul></nav>
      {trip.map(d=><details class="panel disclosure offline-day" id={'day-'+d.day} key={d.day} open={d.day===1}>
        <summary><span><bdi>{d.label}</bdi> · {d.title}</span><Icon name="fa-chevron-down"/></summary>
        <div class="disclosure-body"><DayCard day={{...d,swap:undefined,returnDay:undefined}} total={dates.length} live={{}} today="9999-12-31"/>
          {d.swap && <a class="btn" href={'#day-'+d.swap}>לחלופה: {trip.find(x=>x.day===d.swap)?.title}</a>}
          {d.returnDay && <a class="btn" href={'#day-'+d.returnDay}>חזרה ליום במסלול</a>}
          {d.spots.length>0 && <ol class="offline-spots">{allDayPlaces(d).filter(p=>!p.option).map(({spot:s,videos})=><li key={s.id}>
            <article><h3>{s.nameHe}</h3><bdi class="muted">{s.name}</bdi>{photoFor(s)&&<img class="offline-spot-photo" src={photoFor(s)} alt="" loading="lazy"/>}<p>{s.desc}</p><p class="note"><span><strong>טיפ מומלץ:</strong> {s.tip}</span></p><Links items={s.links}/><Links items={videos.map(([n,url])=>['טיקטוק '+n,url])}/><a href={mapsLink(s)} target="_blank" rel="noopener noreferrer">ניווט כשיש אינטרנט <bdi>({s.lat.toFixed(5)}, {s.lng.toFixed(5)})</bdi></a></article>
          </li>)}</ol>}
          {allDayPlaces(d).some(p=>p.option)&&<section class="offline-food"><h3>אוכל וקפה לבחירה</h3><ol start={d.spots.length+1}>{allDayPlaces(d).filter(p=>p.option).map(p=>p.option&&<li key={p.spot.id}><strong>{p.spot.nameHe}</strong> · {p.spot.desc} <a href={mealNavigation(p.option)} target="_blank" rel="noopener noreferrer">ניווט כשיש אינטרנט</a><Links items={p.videos.map(([n,url])=>['טיקטוק '+n,url])}/></li>)}</ol></section>}
          <TikTokDay key={d.day} day={d.day}/><p class="source"><a href="#top">חזרה לראש המסלול</a></p>
        </div>
      </details>)}
      <SharedMapLink offline/>
      <TikTokLeftovers/>
      <section class="panel extra-section"><h2>טיפים חשובים למסלול</h2><TipsList/></section>
      <p class="source">תחזית שמורה מתאריך <bdi>{weather.snapshotDate}</bdi> · <a href="https://omer-sm.github.io/japlan/">הגרסה המקוונת</a></p>
    </main>
  </body>
</>);
