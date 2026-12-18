import { component$, noSerialize, useSignal, useVisibleTask$, type NoSerialize } from '@builder.io/qwik';
import type { MapPlace } from '../data/cards';
import { Icon } from './icon';
import { sharedMap } from '../data/shared-map';
import type { createMap } from './map-client';
export interface MapTarget {id:string;version:number}
export const MapPanel=component$((props:{places:MapPlace[]; context:string; title:string; center:[number,number]; target:MapTarget;enabled:boolean})=>{
  const element=useSignal<HTMLElement>();
  const status=useSignal<'waiting'|'loading'|'ready'|'error'>('waiting');
  const tiles=useSignal<'loading'|'ready'|'error'>('loading');
  const location=useSignal<'idle'|'locating'|'shown'|'denied'|'unavailable'|'timeout'>('idle');
  const controller=useSignal<NoSerialize<Awaited<ReturnType<typeof createMap>>>>();
  useVisibleTask$(({cleanup})=>{
    cleanup(()=>{controller.value?.destroy();controller.value=undefined;});
  },{strategy:'document-ready'});
  useVisibleTask$(async ({track})=>{
    const active=track(()=>props.enabled);
    track(()=>props.context);track(()=>props.places);track(()=>props.target);
    if(!active||!element.value)return;
    if(!controller.value){
      if(status.value==='loading')return;
      status.value='loading';
      try {
        const {createMap}=await import('./map-client');
        controller.value=noSerialize(await createMap(element.value,state=>tiles.value=state));
        status.value='ready';
      } catch {status.value='error';return;}
    }
    controller.value?.setPlaces(props.places,props.context,props.center);
    if(props.target.id) controller.value?.focus(props.target.id);
  },{strategy:'document-ready'});
  const overview=props.context.startsWith('overview:');
  const showLocation=location.value==='shown';
  const locateLabel=showLocation?'הסתרת מיקום':'המיקום שלי';
  const locationMessage=location.value==='locating'?'מאתר את המיקום…':location.value==='shown'?'המיקום מסומן בסגול.':location.value==='denied'?'אין גישה למיקום. אפשר לאפשר גישה בהגדרות הדפדפן ולנסות שוב.':location.value==='timeout'?'איתור המיקום ארך יותר מדי זמן. אפשר לנסות שוב.':location.value==='unavailable'?'המיקום לא זמין כרגע. אפשר לנסות שוב.':'';
  return <section id="map-panel" class="panel map-panel" aria-labelledby="map-heading" tabIndex={-1}>
    <div class="window-cap"><h2 id="map-heading"><Icon name="fa-map-location-dot"/> {overview?'מפת אזורים':'מפת מקומות'}</h2>
      <div class="map-tools">
        <button class="btn map-reset" type="button" aria-label="מרכז מפה" title="מרכז מפה" disabled={status.value!=='ready'} onClick$={()=>controller.value?.setPlaces(props.places,props.context,props.center,true)}><Icon name="fa-expand"/><span>מרכז מפה</span></button>
        <button class="btn map-locate" type="button" aria-label={locateLabel} title={locateLabel} aria-disabled={location.value==='locating'||undefined} disabled={status.value!=='ready'} onClick$={()=>{
          const map=controller.value;if(!map||location.value==='locating')return;
          if(location.value==='shown'){map.hideLocation();location.value='idle';return;}
          if(!navigator.geolocation){location.value='unavailable';return;}
          location.value='locating';
          navigator.geolocation.getCurrentPosition(({coords})=>{
            if(controller.value!==map)return;
            map.showLocation(coords.latitude,coords.longitude);
            location.value='shown';
          },error=>{if(controller.value===map)location.value=error.code===1?'denied':error.code===3?'timeout':'unavailable';},
          {enableHighAccuracy:false,timeout:12000,maximumAge:0});
        }}><Icon name="fa-location-crosshairs"/><span>{showLocation?'הסתרת מיקום':'המיקום שלי'}</span></button>
      </div>
    </div>
    <div class="map-canvas" dir="ltr" ref={element} aria-label={'מפה: '+props.title}></div>
    {status.value!=='ready' && <div class="map-loading" role="status">{status.value==='error'?'המפה לא נטענה. קישורי ניווט זמינים בפרטי התחנות.':props.enabled?'טוען מפה…':'המפה נטענת כשפותחים את תצוגת המפה.'}</div>}
    {status.value==='ready' && tiles.value==='loading' && <div class="map-loading" role="status">טוען מפת רקע…</div>}
    <div class="map-foot">
      <div class="map-legend" aria-label="מקרא מפה">
        {!overview&&<span><i class="map-legend-dot" aria-hidden="true"/> תחנות</span>}
        <span><i class="map-legend-dot food" aria-hidden="true"/> אוכל וקפה לבחירה</span>
        <bdi class="map-count">{props.places.length} נק׳</bdi>
        {sharedMap&&<a href="#shared-map"><bdi>My Maps</bdi></a>}
      </div>
      <p class="map-notice" role="status">{locationMessage}</p>
      {tiles.value==='error'&&<p class="map-notice" role="status">מפת הרקע לא זמינה. הסמנים וקישורי הניווט עדיין נגישים.</p>}
    </div>
  </section>;
});
