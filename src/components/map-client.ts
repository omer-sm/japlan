import L from 'leaflet';
import maplibregl from 'maplibre-gl';
import {faMugHot, faUtensils} from '@fortawesome/free-solid-svg-icons';
import 'leaflet/dist/leaflet.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import {mapsLink} from '../data';
import {mealNavigation, type MapPlace} from '../data/cards';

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
  function popup({spot,number,option,videos}:MapPlace) {
    const node=document.createElement('div'); node.dir='rtl'; node.className='map-popup';
    const body=document.createElement('div'); body.className='popup-body';
    const title=document.createElement('strong'); title.textContent=`${number?number+'. ':''}${spot.nameHe}`;
    const latin=document.createElement('bdi'); latin.textContent=spot.name;
    const desc=document.createElement('p'); desc.className='popup-description';desc.textContent=spot.desc;desc.tabIndex=0;
    const actions=document.createElement('div'); actions.className='popup-actions';
    function link(label:string,href:string,primary=false){
      const a=document.createElement('a'); a.className=primary?'btn primary':'btn'; a.href=href;
      a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;actions.append(a);
    }
    link('ניווט ב־Google Maps',option?mealNavigation(option):mapsLink(spot),true);
    for(const [index,[,url]] of videos.entries())link(videos.length>1?`טיקטוק ${index+1}`:'טיקטוק',url);
    body.append(title,latin,desc,actions);
    if(!videos.length){const note=document.createElement('small');note.textContent='אין קישור טיקטוק משויך למקום הזה.';body.append(note);}
    node.append(body);return node;
  }
  let signature='';
  function setPlaces(places:MapPlace[], context:string, center:[number,number], reset=false) {
    const next=[context,...places.map(p=>p.spot.id)].join('|');
    if(next===signature && !reset) return;
    signature=next;
    map.stop();map.closePopup();layer.clearLayers();markers.clear();
    const coords:L.LatLngTuple[]=places.map(place=>{
      const {spot,number,option}=place;
      const pin=document.createElement('span'); pin.className=`map-pin${option?' meal-pin':''}`;
      if(number)pin.textContent=String(number);
      else {
        const [w,h,,,path]=(option?.kind==='cafe'?faMugHot:faUtensils).icon;
        const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
        svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.setAttribute('width','14');svg.setAttribute('height','14');svg.setAttribute('aria-hidden','true');
        for(const d of Array.isArray(path)?path:[path]){const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',d);p.setAttribute('fill','currentColor');svg.append(p);}
        pin.append(svg);
      }
      const icon=L.divIcon({className:'map-marker',html:pin,iconSize:[32,32],iconAnchor:[16,16],popupAnchor:[0,-13]});
      const latlng:L.LatLngTuple=[spot.lat,spot.lng];
      const marker=L.marker(latlng,{icon,title:spot.nameHe,alt:spot.nameHe}).bindPopup(()=>popup(place),{
        maxWidth:300,minWidth:165,autoPanPadding:[10,8],
      });
      marker.addTo(layer); marker.getElement()?.setAttribute('aria-label',`${number?number+'. ':''}${spot.nameHe}`);markers.set(spot.id,marker);
      return latlng;
    });
    if(coords.length) map.fitBounds(coords,{padding:[28,28],maxZoom:15,animate:false});
    else map.setView(center,12,{animate:false});
  }
  function focus(id:string) {
    const marker=markers.get(id); if(!marker)return;
    map.invalidateSize({pan:false});
    map.setView(marker.getLatLng(),16,{animate:false}); marker.openPopup();
  }
  const observer=new ResizeObserver(()=>map.invalidateSize({pan:false}));observer.observe(element);
  return {setPlaces,focus,destroy:()=>{observer.disconnect();map.remove();}};
}
