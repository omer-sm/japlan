import { component$, noSerialize, useSignal, useVisibleTask$, type NoSerialize } from '@builder.io/qwik';
import type { Day } from '../data';
import { Icon } from './icon';
import type { createMap } from './map-client';
export interface MapTarget {id:string;version:number}
export const MapPanel=component$((props:{day:Day;target:MapTarget;enabled:boolean})=>{
  const element=useSignal<HTMLElement>();
  const status=useSignal<'waiting'|'loading'|'ready'|'error'>('waiting');
  const tiles=useSignal<'loading'|'ready'|'error'>('loading');
  const controller=useSignal<NoSerialize<Awaited<ReturnType<typeof createMap>>>>();
  useVisibleTask$(({cleanup})=>{
    cleanup(()=>controller.value?.destroy());
  },{strategy:'document-ready'});
  useVisibleTask$(async ({track})=>{
    const active=track(()=>props.enabled), currentDay=track(()=>props.day), requested=track(()=>props.target);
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
    controller.value?.setDay(props.day||currentDay);
    if((props.target||requested).id) controller.value?.focus((props.target||requested).id);
  },{strategy:'document-ready'});
  const {day,enabled}=props;
  return <section id="map-panel" class="panel map-panel" aria-labelledby="map-heading" tabIndex={-1}>
    <div class="window-cap"><h2 id="map-heading"><Icon name="fa-map-location-dot"/> מפת תחנות</h2><bdi class="count">{day.spots.length ? `${day.spots.length} תחנות` : 'מפת אזור'}</bdi>
      <button class="btn map-reset" type="button" disabled={status.value!=='ready'} onClick$={()=>controller.value?.setDay(day,true)}><Icon name="fa-expand"/> מרכז מפה</button></div>
    <div class="map-canvas" dir="ltr" ref={element} aria-label={'מפה: '+day.title}></div>
    {status.value!=='ready' && <div class="map-loading" role="status">{status.value==='error'?'המפה לא נטענה. אפשר להשתמש בקישורי הניווט בכרטיסים.': enabled?'טוען מפה…':'המפה נטענת כאשר פותחים את תצוגת המפה.'}</div>}
    {status.value==='ready' && tiles.value==='loading' && <div class="map-loading" role="status">טוען מפת רקע…</div>}
    <p class="map-foot"><Icon name="fa-route"/> {tiles.value==='error'?'מפת הרקע לא זמינה. סמני התחנות וקישורי הניווט עדיין נגישים.':day.spots.length?'לחצו על תחנה כדי להתמקד. הקו בין הסמנים אינו מסלול ניווט.':'מפת האזור בלבד, ללא מסלול מסומן'}</p>
  </section>;
});
