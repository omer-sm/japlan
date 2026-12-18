import { component$, type QRL } from '@builder.io/qwik';
import { bannerFor, type Day } from '../data';
import { dayCardInfo, type MapPlace } from '../data/cards';
import { Icon } from './icon';

type Actions = {done:boolean; onOpen:QRL<()=>void>; onDone:QRL<()=>void>};

export const DayTile=component$((props:{day:Day}&Actions)=>{
  const d=props.day, [region,title]=dayCardInfo(d);
  const description=`${region}: ${title}, ${d.label}`;
  return <li class="board-tile day-tile" data-done={String(props.done)} data-tile={'day:'+d.day}>
    <button type="button" class="tile-main" title={d.title} onClick$={props.onOpen} aria-label={description}>
      <span class="tile-cap">{region}</span>
      <img class="tile-art" src={bannerFor(d)||'/japlan/images/winter.svg'} alt="" loading="lazy" decoding="async" draggable={false}/>
      <span class="tile-copy"><strong>{title}</strong><bdi>{d.label}</bdi></span>
    </button>
    <TileCheck done={props.done} label={description} onToggle={props.onDone}/>
  </li>;
});

export const PlaceTile=component$((props:{place:MapPlace; selected:boolean}&Actions)=>{
  const {spot,number,option}=props.place;
  return <li class="board-tile place-tile" data-done={String(props.done)} data-option={option?'true':undefined} data-tile={'place:'+spot.id}>
    <button type="button" class="tile-main" title={spot.nameHe} onClick$={props.onOpen} aria-label={`${number}. ${spot.nameHe}`} aria-current={props.selected?'location':undefined}>
      <span class="tile-cap"><bdi class="tile-number">{number}</bdi><span>{spot.category}</span></span>
      <span class="tile-art tile-symbol"><Icon name={spot.icon}/></span>
      <span class="tile-copy"><strong>{spot.nameHe}</strong><small>{option?'אפשרות לבחירה':spot.name}</small></span>
    </button>
    <TileCheck done={props.done} label={spot.nameHe} onToggle={props.onDone}/>
  </li>;
});

const TileCheck=component$((props:{done:boolean;label:string;onToggle:QRL<()=>void>})=><button type="button" class="btn tile-check" onClick$={props.onToggle} aria-pressed={props.done}
  aria-label={(props.done?'ביטול סימון סיום: ':'סימון כסיימנו: ')+props.label} title={props.done?'ביטול סימון סיום':'סימון כסיימנו'}><Icon name="fa-check"/></button>);

// Native pointer listeners start immediately and cancel on scrolling, dragging or pointer loss.
// A long press shares the same accessible check button action and swallows only its own tap.
export function bindTileHold(root:HTMLElement){
  let timer:number|undefined, start:{x:number;y:number;id:number;tile:HTMLElement}|undefined, swallowUntil=0;
  const cancel=()=>{if(timer!==undefined) window.clearTimeout(timer);timer=undefined;start=undefined;};
  const down=(e:PointerEvent)=>{
    const target=e.target instanceof Element?e.target.closest('.tile-main'):null;
    if(!e.isPrimary){cancel();return;}
    if(e.button!==0)return;
    cancel();swallowUntil=0;
    const tile=target?.closest<HTMLElement>('.board-tile');if(!tile)return;
    start={x:e.clientX,y:e.clientY,id:e.pointerId,tile};
    timer=window.setTimeout(()=>{
      if(!start||!start.tile.isConnected)return;
      const button=start.tile.querySelector<HTMLButtonElement>('.tile-check');
      if(button){swallowUntil=performance.now()+1200;button.click();}
      cancel();
    },540);
  };
  const move=(e:PointerEvent)=>{if(start?.id===e.pointerId&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>10)cancel();};
  const finish=(e:PointerEvent)=>{if(start?.id===e.pointerId)cancel();};
  const click=(e:MouseEvent)=>{if(e.detail&&performance.now()<swallowUntil&&e.target instanceof Element&&e.target.closest('.tile-main')){e.preventDefault();e.stopImmediatePropagation();swallowUntil=0;}};
  const menu=(e:MouseEvent)=>{if(e.target instanceof Element&&e.target.closest('.tile-main')&&(start||performance.now()<swallowUntil))e.preventDefault();};
  root.addEventListener('pointerdown',down);window.addEventListener('pointermove',move);window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',finish);
  root.addEventListener('scroll',cancel,true);root.addEventListener('click',click,true);root.addEventListener('contextmenu',menu);window.addEventListener('blur',cancel);
  return ()=>{cancel();root.removeEventListener('pointerdown',down);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',finish);window.removeEventListener('pointercancel',finish);root.removeEventListener('scroll',cancel,true);root.removeEventListener('click',click,true);root.removeEventListener('contextmenu',menu);window.removeEventListener('blur',cancel);};
}
