import L from 'leaflet';
import maplibregl from 'maplibre-gl';
import 'leaflet/dist/leaflet.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import type {Day, Spot} from '../data';
import {mapsLink,photoFor} from '../data';

// The plugin expects globals in its ESM build. Keep them scoped to this lazy map entry.
export async function createMap(element:HTMLElement, onTilesState:(state:'loading'|'ready'|'error')=>void) {
  const globals=window as unknown as {L:typeof L; maplibregl:typeof maplibregl};
  globals.L=L; globals.maplibregl=maplibregl;
  await import('@maplibre/maplibre-gl-leaflet');
  type VectorLayer=L.Layer & { getMaplibreMap():maplibregl.Map|undefined; getContainer():HTMLElement|undefined };
  const plugin=L as typeof L & {maplibreGL(options:{style:string;interactive:boolean}):VectorLayer};
  const map=L.map(element,{zoomControl:true,scrollWheelZoom:false, minZoom:3,maxZoom:19,attributionControl:true}).setView([35.6762,139.6503],12);
  const layer=L.layerGroup().addTo(map);
  let vector:VectorLayer|undefined;
  try {
    vector=plugin.maplibreGL({style:'https://tiles.openfreemap.org/styles/liberty',interactive:false});
    // The Leaflet bridge can fail after subscribing to zoom events on devices
    // without WebGL. Its normal onRemove assumes the WebGL map was constructed.
    const originalRemove=vector.onRemove.bind(vector);
    vector.onRemove=function(m:L.Map){
      if (this.getMaplibreMap()) return originalRemove(m);
      this.getContainer()?.remove();
      return this;
    };
    vector.addTo(map);
    const gl=vector.getMaplibreMap();
    if(!gl) throw Error('Map renderer unavailable');
    const failTimer=window.setTimeout(()=>onTilesState('error'),18000);
    gl.once('idle',()=>{ clearTimeout(failTimer); onTilesState('ready'); });
    gl.once('remove',()=>clearTimeout(failTimer));
    gl.on('error',()=>{ if(!navigator.onLine||!gl.isStyleLoaded())onTilesState('error'); });
  } catch {
    if(vector && map.hasLayer(vector)) map.removeLayer(vector);
    onTilesState('error');
  }
  const markers=new Map<string,L.Marker>();
  function popup(spot:Spot,number:number) {
    const node=document.createElement('div'); node.dir='rtl'; node.className='map-popup';
    const src=photoFor(spot);
    if(src){const image=document.createElement('img');image.src=src;image.alt='';node.append(image);}
    const body=document.createElement('div'); body.className='popup-body';
    const title=document.createElement('strong'); title.textContent=`${number}. ${spot.nameHe}`;
    const latin=document.createElement('bdi'); latin.textContent=spot.name;
    const p=document.createElement('p'); p.textContent=spot.desc;
    const a=document.createElement('a'); a.className='btn primary';a.href=mapsLink(spot);a.target='_blank';a.rel='noopener noreferrer';a.textContent='ניווט ב-Google Maps';
    body.append(title,latin,p,a);node.append(body);return node;
  }
  let dayId: number | undefined;
  function setDay(day:Day, reset=false) {
    if(day.day===dayId && !reset) return;
    dayId=day.day;
    map.stop();map.closePopup();layer.clearLayers();markers.clear();
    const coords:L.LatLngTuple[]=day.spots.map((spot,i)=>{
      const pin=document.createElement('span');pin.className='map-pin'; pin.textContent=String(i+1);
      const icon=L.divIcon({className:'map-marker',html:pin,iconSize:[32,32],iconAnchor:[16,16],popupAnchor:[0,-18]});
      const latlng:L.LatLngTuple=[spot.lat,spot.lng];
      const marker=L.marker(latlng,{icon,title:spot.nameHe,alt:spot.nameHe}).bindPopup(()=>popup(spot,i+1));
      marker.addTo(layer); marker.getElement()?.setAttribute('aria-label',`${i+1}. ${spot.nameHe}`);markers.set(spot.id,marker);
      return latlng;
    });
    if(coords.length>1) L.polyline(coords,{color:'#006799',weight:4,opacity:.76,dashArray:'8,8',lineCap:'round'}).addTo(layer);
    if (coords.length) map.fitBounds(coords,{padding:[36,36],maxZoom:15,animate:false});
    else map.setView(day.center||[36.35,138.63],12,{animate:false});
  }
  function focus(id:string) {
    const marker=markers.get(id); if(!marker)return;
    map.setView(marker.getLatLng(),15,{animate:false}); marker.openPopup();
  }
  const observer=new ResizeObserver(()=>map.invalidateSize({pan:false}));observer.observe(element);
  return {setDay,focus,destroy:()=>{observer.disconnect();map.remove();}};
}
