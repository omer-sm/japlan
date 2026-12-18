import { component$, noSerialize, useSignal, useVisibleTask$, type NoSerialize } from '@builder.io/qwik';
import type { MapPlace } from '../data/cards';
import { Icon } from './icon';
import type { createMap } from './map-client';
export interface MapTarget {id:string;version:number}
export const MapPanel=component$((props:{places:MapPlace[]; context:string; title:string; center:[number,number]; target:MapTarget;enabled:boolean})=>{
  const element=useSignal<HTMLElement>();
  const status=useSignal<'waiting'|'loading'|'ready'|'error'>('waiting');
  const tiles=useSignal<'loading'|'ready'|'error'>('loading');
  const controller=useSignal<NoSerialize<Awaited<ReturnType<typeof createMap>>>>();
  useVisibleTask$(({cleanup})=>{
    cleanup(()=>controller.value?.destroy());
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
  return <section id="map-panel" class="panel map-panel" aria-labelledby="map-heading" tabIndex={-1}>
    <div class="window-cap"><h2 id="map-heading"><Icon name="fa-map-location-dot"/> {overview?'מפת אזורים':'מפת מקומות'}</h2><bdi class="count">{props.places.length} נק׳</bdi>
      <button class="btn map-reset" type="button" disabled={status.value!=='ready'} onClick$={()=>controller.value?.setPlaces(props.places,props.context,props.center,true)}><Icon name="fa-expand"/> מרכז מפה</button></div>
    <div class="map-canvas" dir="ltr" ref={element} aria-label={'מפה: '+props.title}></div>
    {status.value!=='ready' && <div class="map-loading" role="status">{status.value==='error'?'המפה לא נטענה. קישורי ניווט זמינים בפרטי התחנות.':props.enabled?'טוען מפה…':'המפה נטענת כשפותחים את תצוגת המפה.'}</div>}
    {status.value==='ready' && tiles.value==='loading' && <div class="map-loading" role="status">טוען מפת רקע…</div>}
    <p class="map-foot"><span class="map-legend-dot food"/> {tiles.value==='error'?'מפת הרקע לא זמינה. הסמנים וקישורי הניווט עדיין נגישים.':overview?'ירוק: אוכל וקפה לבחירה · בחרו יום לתחנות ממוספרות':'כחול: תחנות · ירוק: אוכל וקפה לבחירה'}</p>
  </section>;
});
