import plan from './plan.json';
import images from './images.json';
import photoSources from './photo-sources.json';
import tipsData from './tips.json';
import tiktokData from './tiktoks.json';
export type Link = readonly [string,string];
export interface Spot { id:string; name:string; nameHe:string; lat:number; lng:number; desc:string; tip:string; category:string; icon:string; color:string; illustration?:boolean; links?:Link[]; img?:string; imgKey?:string }
export interface Day { day:number; date?:string|null; label:string; part:string; partId:string; title:string; hotel:string; transit:string; summary:string; spots:Spot[]; bannerKey:string; links?:Link[]; swap?:number; regionAlias?:string; center?:[number,number]; note?:string; returnDay?:number }
export interface TikTok { name:string; desc:string; group?:string; tt?:Link[]; url?:string; siteLabel?:string }
export const trip = plan as Day[];
export const tips = tipsData;
export const tiktoks = tiktokData as unknown as Record<string,TikTok[]>;
export const dates = trip.filter(d=>d.date);
export const totalSpots = trip.reduce((sum,d)=>sum+d.spots.length,0);
export const asset = (name:string) => `/japlan/images/${name}`;
const banners = images as Record<string,string>;
const localBySource = Object.fromEntries(Object.entries(photoSources).map(([n,url])=>[url,n]));
export const photoFor = (spot:Spot) => {
  if (spot.illustration) return undefined;
  if (spot.imgKey && banners[spot.imgKey]) return asset(banners[spot.imgKey]);
  if (spot.img) {
    if (localBySource[spot.img]) return asset(localBySource[spot.img]);
    return spot.img.startsWith('https://') ? undefined : asset(spot.img);
  }
  return asset(banners.banner_fuji);
};
export const bannerFor = (day:Day) => day.bannerKey === 'winter' ? undefined : asset(banners[day.bannerKey] || banners.banner_fuji);
export const regions = [['all','כל המסלול',''],['kyoto','קיוטו','27–29.12'],['osaka','אוסאקה','29.12–2.1'],['tokyo1','טוקיו','2–11.1'],['niigata-pref','טוקאמאצ׳י וניאיגטה','11–15.1'],['tokyo2','טוקיו פתוח','15–17.1'],['options','טקאיאמה וחלופות','']] as const;
export const regionDays = (region:string) => region === 'all' ? dates : trip.filter(d=>d.partId===region || d.regionAlias===region);
export const mapsLink = (spot:Spot) => `https://www.google.com/maps/dir/?api=1&destination=${spot.lat},${spot.lng}`;
export const leftoverGroups = () => {
  const groups = new Map<string,TikTok[]>();
  for (const row of tiktoks[0]) {
    const name = row.group || 'עוד רעיונות';
    if (!groups.has(name)) groups.set(name,[]);
    groups.get(name)!.push(row);
  }
  groups.set('טיפים ואפליקציות מהקליפים',tiktoks.tips);
  return [...groups];
};
