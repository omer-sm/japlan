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
  await Promise.all([import('@maplibre/maplibre-gl-leaflet'),import('leaflet.markercluster')]);
  type VectorLayer=L.Layer & { getMaplibreMap():maplibregl.Map|undefined; getContainer():HTMLElement|undefined };
  const plugin=L as typeof L & {maplibreGL(options:{style:string;interactive:boolean;attributionControl:{customAttribution:string}}):VectorLayer};
  const map=L.map(element,{zoomControl:true,scrollWheelZoom:false, minZoom:3,maxZoom:19,attributionControl:true}).setView([35.6762,139.6503],12);
  map.attributionControl.setPrefix(false);
  const foodMarkers=new WeakSet<L.Marker>();
  const layer=L.markerClusterGroup({
    maxClusterRadius:39,showCoverageOnHover:false,animate:false,spiderfyDistanceMultiplier:1.25,
    iconCreateFunction(cluster){
      const count=cluster.getChildCount();
      const allFood=cluster.getAllChildMarkers().every(marker=>foodMarkers.has(marker));
      const icon=document.createElement('span');icon.className=`map-cluster${allFood?' meal-cluster':''}`;
      const number=document.createElement('bdi');number.textContent=String(count);number.setAttribute('aria-hidden','true');
      const label=document.createElement('span');label.className='sr-only';label.lang='he';
      label.textContent=`${count} ${allFood?'אפשרויות אוכל וקפה':'מקומות'}. לחצו להגדלה`;
      icon.append(number,label);
      return L.divIcon({className:'map-cluster-marker',html:icon,iconSize:[34,34],iconAnchor:[17,17]});
    },
  }).addTo(map);
  let vector:VectorLayer|undefined;
  try {
    // OpenFreeMap permits omitting its own name; keep the two licensed sources visible.
    vector=plugin.maplibreGL({style:'https://tiles.openfreemap.org/styles/liberty',interactive:false,attributionControl:{
      customAttribution:'<a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a>',
    }});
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
  let signature='', focusVersion=0;
  function setPlaces(places:MapPlace[], context:string, center:[number,number], reset=false) {
    const next=[context,...places.map(p=>p.spot.id)].join('|');
    if(next===signature && !reset) return;
    signature=next;
    focusVersion++;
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
      if(option)foodMarkers.add(marker);
      marker.on('add',()=>marker.getElement()?.setAttribute('aria-label',`${number?number+'. ':''}${spot.nameHe}`));
      layer.addLayer(marker);markers.set(spot.id,marker);
      return latlng;
    });
    if(coords.length) map.fitBounds(coords,{padding:[28,28],maxZoom:15,animate:false});
    else map.setView(center,12,{animate:false});
  }
  function focus(id:string) {
    const marker=markers.get(id); if(!marker)return;
    map.invalidateSize({pan:false});
    const current=++focusVersion;
    map.setView(marker.getLatLng(),16,{animate:false});
    layer.zoomToShowLayer(marker,()=>{if(focusVersion===current)marker.openPopup();});
  }
  // This one-shot marker lives separately from itinerary pins. Changing the
  // day or filtering food never removes it. Coordinates are not persisted.
  let userMarker:L.Marker|undefined;
  function hideLocation() {
    userMarker?.remove();
    userMarker=undefined;
  }
  function showLocation(latitude:number, longitude:number) {
    hideLocation();
    focusVersion++;
    const point:L.LatLngTuple=[latitude,longitude];
    const pin=document.createElement('span');
    pin.className='user-location-pin';
    const icon=L.divIcon({className:'user-location-marker',html:pin,iconSize:[28,28],iconAnchor:[14,14],popupAnchor:[0,-11]});
    const label=document.createElement('strong');
    label.dir='rtl';label.textContent='המיקום שלי';
    userMarker=L.marker(point,{icon,title:'המיקום שלי',zIndexOffset:1000}).bindPopup(label).addTo(map);
    userMarker.getElement()?.setAttribute('aria-label','המיקום שלי');
    map.stop();map.closePopup();map.invalidateSize({pan:false});
    map.setView(point,Math.max(map.getZoom(),15),{animate:false});
  }
  const observer=new ResizeObserver(()=>map.invalidateSize({pan:false}));observer.observe(element);
  return {setPlaces,focus,showLocation,hideLocation,destroy:()=>{observer.disconnect();map.remove();}};
}
