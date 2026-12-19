import { tiktoks, type Day, type Link, type Spot } from './index';
import meals from './meal-options.json';

// These shorter labels are only for the grid. The original itinerary titles stay intact.
const cards: Record<number,readonly [string,string,string]> = {
  1:['קיוטו','נחיתה והגעה','kyoto'],2:['קיוטו','יער הבמבוק וקופים','kyoto'],3:['קיוטו / אוסאקה','נישיקי ופושימי אינארי','kyoto'],
  4:['אוסאקה','דוטונבורי ונאמבה','osaka'],5:['אוסאקה','יוניברסל סטודיוס','osaka'],6:['נארה / אוסאקה','איילים ומקדש טודאיג׳י','nara'],7:['אוסאקה / טוקיו','טירת אוסאקה והמעבר לטוקיו','osaka'],
  8:['אסאקוסה / אואנו','סנסו־ג׳י ושייט','asakusa'],9:['הרג׳וקו / שיבויה','אופנה ומעבר החצייה','shibuya'],10:['אקיהברה','גיימינג ואנימה','akihabara'],11:['אוריאסו','טוקיו דיסני','disney'],
  12:['נאקנו','אספנות ומוזיאון פתוח','nakano'],13:['שינג׳וקו','גנים ותצפיות','shinjuku'],14:['אודאיבה / מינאטו','אודאיבה ומגדל טוקיו','odaiba'],15:['שיבויה','נינטנדו ופוקימון','shibuya'],
  16:['טוקאמאצ׳י','הגעה ואמנות','tokamachi'],17:['טוקאמאצ׳י','ערוץ קיוטסו','tokamachi'],18:['טוקאמאצ׳י','שלג או מלאכה','tokamachi'],19:['ניאיגטה העיר','שוק דגים ובתי קפה','niigata'],
  20:['טוקיו','חזרה לטוקיו','central'],21:['טוקיו','יום פתוח','central'],22:['טוקיו / נריטה','יום פתוח וטיסה','central'],
  23:['טקאיאמה','שוק הבוקר והעיר העתיקה','takayama'],24:['הירושימה / מיאג׳ימה','פארק השלום והשער הצף','hiroshima'],25:['גינזה / צוקיג׳י','טעימות וקניות','central'],26:['סאיטאמה','מוזיאון הרכבות','saitama'],27:['יויוגי / שינג׳וקו','פארק ומזכרות','shinjuku'],
};
export const dayCardInfo=(day:Day)=>cards[day.day]||[day.part,day.title,day.partId] as const;
export interface MealOption extends Spot { kind:'cafe'|'restaurant'; areas:string[]; days?:number[]; source:string; clip?:readonly [number,string]; navQuery:string; placeId?:string }
export const mealOptions = meals as unknown as MealOption[];
export const mealsFor=(day:Day)=>mealOptions.filter(s=>s.areas.includes(dayCardInfo(day)[2])&&(!s.days||s.days.includes(day.day)));
export interface MapPlace { spot:Spot; number:number; option?:MealOption; videos:Link[] }

// Exact titles in the source clip index, including named components of combined stops.
const spotClips: Record<string,readonly string[]> = {
  n_pon_yuzawa:['Ponshukan · Echigo-Yuzawa Station'],n_kiyotsu:['Kiyotsu Gorge · Tunnel of Light'],n_gala:['GALA Yuzawa'],n_pier:['Niigata City · Pier Bandai'],
  d4_1:['יער הבמבוק: חלק 2'],ky_fushimi:['Fushimi Inari Taisha'],d10_1:['Nara Park / Kasuga Taisha'],d10_2:['Tōdai-ji'],d10_3:['Shinsekai / Tsutenkaku'],
  d1_1:['Sensō-ji'],d1_2:['Nakamise Shopping Street'],d13_1:['Meiji Jingu / כתיבת אמה'],d13_2:['Takeshita Street'],d13_4:['Shibuya Scramble Crossing / Hachikō'],d13_5:['Shibuya 109'],
  d11_1:['AmiAmi Akihabara'],d11_5:['The French Toast Factory'],d11_7:['SandoLab'],d18_2:['+Y / Plus Y Game Boy Mod Workshop','סדנת Game Boy באקיהברה: הצצה'],
  d17_1:['DisneySea: מרצ\'נדייז של Duffy'],d15_2:['Nakano Broadway'],d15_3:['Maguro Mart','Maguro Mart: מה מגיע לשולחן'],
  d12_2:['Tokyo Metropolitan Government Building Observatories'],d12_4:['Omoide Yokocho'],d2_3:['RED° TOKYO TOWER'],
  d14_1:['Shibuya PARCO / Nintendo TOKYO / Pokémon Center'],d14_2:['MEGA Don Quijote / Donki נוסף'],d14_3:['Miyashita Park / The Matcha Tokyo'],
  d6_1:['Miyajima / Itsukushima Shrine / Mount Misen'],d6_2:['Hiroshima Peace Memorial Park'],d19_1:['Dog Heart / Yoyogi Park'],
};
function directVideos(day:number,names:readonly string[]):Link[]{
  const links=(tiktoks[day]||[]).filter(row=>names.includes(row.name)).flatMap(row=>row.tt||[]);
  return [...new Map(links.map(link=>[link[1],link])).values()];
}
export const itineraryPlaces=(day:Day):MapPlace[]=>day.spots.map((spot,i)=>({spot,number:i+1,videos:[...(spot.links||[]).filter(link=>link[1].includes('tiktok.com/')),...directVideos(day.day,spotClips[spot.id]||[])]}));
export const asMealPlace=(option:MealOption,number:number):MapPlace=>({spot:option,number,option,videos:option.clip?directVideos(option.clip[0],[option.clip[1]]):[]});
export const allDayPlaces=(day:Day):MapPlace[]=>[...itineraryPlaces(day),...mealsFor(day).map((meal,i)=>asMealPlace(meal,day.spots.length+i+1))];
export const placeMatches=(place:MapPlace,query:string)=>{
  const term=query.trim().toLocaleLowerCase('he');
  return !term||[place.spot.name,place.spot.nameHe,place.spot.desc,place.spot.category].some(x=>x.toLocaleLowerCase('he').includes(term));
};
export const mealNavigation=(meal:MealOption)=>`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(meal.navQuery)}${meal.placeId?`&destination_place_id=${encodeURIComponent(meal.placeId)}`:''}`;
