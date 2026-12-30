import type { CircleDetail, InitState, PublicMarker, SelfUser, Stats, StatusInfo } from '../types';

export const DEMO_STATUSES: StatusInfo[] = [
  { id: 'ghar', label: 'Ghar par', emoji: '🏠', color: '#0E9384' },
  { id: 'kaam', label: 'Kaam par', emoji: '💼', color: '#3B5BDB' },
  { id: 'raste', label: 'Raste mein', emoji: '🚗', color: '#FF6A2B' },
  { id: 'bahar', label: 'Bahar hoon', emoji: '☕', color: '#B7791F' },
  { id: 'padhai', label: 'Padhai kar raha hoon', emoji: '📚', color: '#6741D9' },
  { id: 'aaram', label: 'Aaram kar raha hoon', emoji: '😴', color: '#697586' },
];

const CITIES = [
  { id:'delhi', name:'Delhi', hi:'दिल्ली', state:'Delhi NCR', lat:28.6139, lng:77.2090, zoom:11.5,
    zones:[{name:'Connaught Place',lat:28.6315,lng:77.2167},{name:'Karol Bagh',lat:28.6519,lng:77.1909},{name:'Saket',lat:28.5245,lng:77.2066},{name:'Rohini',lat:28.7495,lng:77.0565},{name:'Dwarka',lat:28.5921,lng:77.0460},{name:'Lajpat Nagar',lat:28.5677,lng:77.2433},{name:'Hauz Khas',lat:28.5494,lng:77.2001}] },
  { id:'mumbai', name:'Mumbai', hi:'मुंबई', state:'Maharashtra', lat:19.076, lng:72.8777, zoom:11.5,
    zones:[{name:'Bandra',lat:19.0596,lng:72.8295},{name:'Andheri',lat:19.1136,lng:72.8697},{name:'Colaba',lat:18.9067,lng:72.8147},{name:'Powai',lat:19.1197,lng:72.9051},{name:'Dadar',lat:19.0178,lng:72.8478},{name:'Borivali',lat:19.2307,lng:72.8567},{name:'Lower Parel',lat:18.995,lng:72.826}] },
  { id:'bengaluru', name:'Bengaluru', hi:'बेंगलुरु', state:'Karnataka', lat:12.9716, lng:77.5946, zoom:11.5,
    zones:[{name:'MG Road',lat:12.9757,lng:77.6068},{name:'Koramangala',lat:12.9352,lng:77.6245},{name:'Whitefield',lat:12.9698,lng:77.75},{name:'Indiranagar',lat:12.9784,lng:77.6408},{name:'Jayanagar',lat:12.925,lng:77.5938},{name:'Hebbal',lat:13.0358,lng:77.597}] },
  { id:'hyderabad', name:'Hyderabad', hi:'हैदराबाद', state:'Telangana', lat:17.385, lng:78.4867, zoom:11.5,
    zones:[{name:'Banjara Hills',lat:17.4126,lng:78.4391},{name:'Hitech City',lat:17.4435,lng:78.3772},{name:'Charminar',lat:17.3616,lng:78.4747},{name:'Gachibowli',lat:17.4401,lng:78.3489},{name:'Secunderabad',lat:17.4399,lng:78.4983}] },
  { id:'chennai', name:'Chennai', hi:'चेन्नई', state:'Tamil Nadu', lat:13.0827, lng:80.2707, zoom:11.5,
    zones:[{name:'T. Nagar',lat:13.0418,lng:80.2341},{name:'Adyar',lat:13.0012,lng:80.2565},{name:'Anna Nagar',lat:13.085,lng:80.2101},{name:'Velachery',lat:12.975,lng:80.221}] },
  { id:'kolkata', name:'Kolkata', hi:'कोलकाता', state:'West Bengal', lat:22.5726, lng:88.3639, zoom:11.5,
    zones:[{name:'Park Street',lat:22.555,lng:88.351},{name:'Salt Lake',lat:22.5867,lng:88.417},{name:'Howrah',lat:22.5958,lng:88.2636},{name:'New Town',lat:22.592,lng:88.4847}] },
  { id:'pune', name:'Pune', hi:'पुणे', state:'Maharashtra', lat:18.5204, lng:73.8567, zoom:11.5,
    zones:[{name:'Koregaon Park',lat:18.5362,lng:73.8939},{name:'Hinjewadi',lat:18.5983,lng:73.7125},{name:'Kothrud',lat:18.5074,lng:73.8077},{name:'Baner',lat:18.559,lng:73.7868}] },
  { id:'ahmedabad', name:'Ahmedabad', hi:'अहमदाबाद', state:'Gujarat', lat:23.0225, lng:72.5714, zoom:11.5,
    zones:[{name:'Navrangpura',lat:23.0365,lng:72.561},{name:'Satellite',lat:23.027,lng:72.51},{name:'Maninagar',lat:22.996,lng:72.602}] },
  { id:'jaipur', name:'Jaipur', hi:'जयपुर', state:'Rajasthan', lat:26.9124, lng:75.7873, zoom:11.5,
    zones:[{name:'Pink City',lat:26.9239,lng:75.8267},{name:'Malviya Nagar',lat:26.8535,lng:75.812},{name:'Vaishali Nagar',lat:26.912,lng:75.74}] },
  { id:'lucknow', name:'Lucknow', hi:'लखनऊ', state:'Uttar Pradesh', lat:26.8467, lng:80.9462, zoom:11.5,
    zones:[{name:'Hazratganj',lat:26.85,lng:80.945},{name:'Gomti Nagar',lat:26.852,lng:81.0},{name:'Aliganj',lat:26.89,lng:80.94}] },
  { id:'surat', name:'Surat', hi:'सूरत', state:'Gujarat', lat:21.1702, lng:72.8311, zoom:11.5,
    zones:[{name:'Adajan',lat:21.195,lng:72.8},{name:'Vesu',lat:21.14,lng:72.77},{name:'Varachha',lat:21.21,lng:72.87}] },
  { id:'indore', name:'Indore', hi:'इंदौर', state:'Madhya Pradesh', lat:22.7196, lng:75.8577, zoom:11.5,
    zones:[{name:'Vijay Nagar',lat:22.753,lng:75.893},{name:'Rajwada',lat:22.717,lng:75.855},{name:'Palasia',lat:22.724,lng:75.883}] },
];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rng = mulberry32(20261230);
const rand = (min:number,max:number)=>min+rng()*(max-min);
const pick = <T,>(arr:T[]) => arr[Math.floor(rng()*arr.length)];
const round = (n:number,d=4)=>Number(n.toFixed(d));

const STATUS_IDS = ['ghar','kaam','raste','bahar','padhai','aaram'] as const;
const WEIGHTS: Record<string, number> = { ghar:22, kaam:22, raste:27, bahar:14, padhai:9, aaram:6 };
function pickStatus() { const total = Object.values(WEIGHTS).reduce((a,b)=>a+b,0); let r=rng()*total; for(const id of STATUS_IDS){ r-=WEIGHTS[id]; if(r<=0) return id; } return 'raste'; }

export interface DemoBot extends PublicMarker { anchorLat:number; anchorLng:number; radius:number; step:number; heading:number; }
export interface DemoMember { id:string; name:string; initials:string; color:string; status:string; area:string; cityName:string; lat:number; lng:number; sharing:boolean; online:boolean; lastSeen:number; isSelf:boolean; isBot:boolean; accuracy:number|null; anchorLat:number; anchorLng:number; radius:number; step:number; heading:number; }

const BOT_COLORS = ['#FF6A2B','#0E9384','#3B5BDB','#B7791F','#C2255C','#6741D9','#1971C2','#2F9E44'];

export function buildLocalDemo(name: string, cityId: string, inviteCode?: string): { state: InitState; bots: DemoBot[]; circleMembers: DemoMember[] } {
  const city = CITIES.find(c=>c.id===cityId) ?? CITIES[0];
  const zone = pick(city.zones);
  const self: SelfUser = {
    id: 'u_self', publicId: 'JG-7001', name, phoneMasked: 'Demo mode · local',
    cityId: city.id, cityName: city.name, area: zone.name,
    lat: zone.lat + rand(-0.004,0.004), lng: zone.lng + rand(-0.004,0.004),
    status: 'raste', mode: 'demo', accuracy: null, sharing: true,
    color: BOT_COLORS[0], initials: name.split(' ').filter(Boolean).slice(0,2).map(p=>Array.from(p)[0]).join('').toUpperCase() || 'ME',
    createdAt: Date.now(),
  };

  const bots: DemoBot[] = [];
  let n=0;
  for (const c of CITIES) {
    const count = c.id==='delhi'?20:c.id==='mumbai'?18:c.id==='bengaluru'?16:c.id==='hyderabad'?12:c.id==='chennai'?10:c.id==='kolkata'?10:c.id==='pune'?9:c.id==='ahmedabad'?8:c.id==='jaipur'?7:c.id==='lucknow'?6:c.id==='surat'?6:5;
    for(let i=0;i<count;i++){
      const z = pick(c.zones);
      const aLat = z.lat + rand(-0.007,0.007);
      const aLng = z.lng + rand(-0.007,0.007);
      const radius = rand(0.009,0.017);
      bots.push({
        id:`b${++n}`, pid:`JG-${1000+n}`,
        lat: round(aLat + rand(-radius*0.5,radius*0.5)),
        lng: round(aLng + rand(-radius*0.5,radius*0.5)),
        status: pickStatus(), cityId: c.id, cityName: c.name, area: z.name,
        anchorLat:aLat, anchorLng:aLng, radius, step: rand(0.0013,0.0022), heading: rand(0,Math.PI*2),
      });
    }
  }

  // demo circle with simulated members in user's city
  const makeMember = (id:string, nm:string, zname:string, status:string, color:string, r:number, step:number): DemoMember => {
    const zz = city.zones.find(z=>z.name===zname) ?? city.zones[0];
    const aLat=zz.lat+rand(-0.003,0.003), aLng=zz.lng+rand(-0.003,0.003);
    return { id, name:nm, initials:nm.split(' ').map(p=>Array.from(p)[0]).slice(0,2).join('').toUpperCase(), color, status,
      area:zname, cityName:city.name, lat:aLat+rand(-r*0.4,r*0.4), lng:aLng+rand(-r*0.4,r*0.4), sharing:true, online:true, lastSeen:Date.now(),
      isSelf:false, isBot:true, accuracy:null, anchorLat:aLat, anchorLng:aLng, radius:r, step, heading:rand(0,Math.PI*2) };
  };
  const circleMembers: DemoMember[] = [
    makeMember('m1','Mummy', city.zones[0]?.name ?? city.name, 'ghar', '#0E9384', 0.0025, 0.0006),
    makeMember('m2','Papa', city.zones[1]?.name ?? city.name, 'kaam', '#3B5BDB', 0.006, 0.0011),
    makeMember('m3','Didi', city.zones[2]?.name ?? city.name, 'raste', '#B7791F', 0.016, 0.0021),
    makeMember('m4','Rohan', city.zones[3]?.name ?? city.name, 'padhai', '#6741D9', 0.007, 0.0013),
  ];

  const selfMember = { id:self.id, publicId:self.publicId, name:self.name, initials:self.initials, color:self.color, status:self.status, area:self.area, cityName:self.cityName, lat:self.lat, lng:self.lng, sharing:true, online:true, lastSeen:Date.now(), isSelf:true, isBot:false, accuracy:null };
  const circle: CircleDetail = {
    id:'c_local', code: inviteCode?.trim().toUpperCase() || 'PARIVAR', name:'Mera Circle', emoji:'👨‍👩‍👧‍👦',
    ownerId:self.id, isOwner:true, isSeed:false, createdAt:Date.now(),
    members: [selfMember, ...circleMembers.map(m=>({ id:m.id, publicId:'JG-DEMO', name:m.name, initials:m.initials, color:m.color, status:m.status, area:m.area, cityName:m.cityName, lat:round(m.lat), lng:round(m.lng), sharing:m.sharing, online:m.online, lastSeen:m.lastSeen, isSelf:false, isBot:true, accuracy:null }))],
    events: [
      { id:'e1', type:'create', text:`${self.name} ne circle banaya ✨`, at: Date.now()-60000 },
      { id:'e2', type:'status', text:'Papa · Kaam par pahunche 💼', at: Date.now()-120000 },
    ],
  };

  const stats = buildStats(bots, 1);
  const state: InitState = {
    self, cities: CITIES as any, bots, publicUsers: [], circles: [circle], stats, statuses: DEMO_STATUSES, tickMs: 1500, serverNow: Date.now(),
  };
  return { state, bots, circleMembers };
}

export function buildStats(bots: PublicMarker[], realUsers: number): Stats {
  const cityAgg = CITIES.map(c=>({ id:c.id, name:c.name, hi:c.hi, state:c.state, registered:0, live:0 }));
  const map = new Map(cityAgg.map(c=>[c.id,c]));
  for(const b of bots){ const c=map.get(b.cityId); if(c){ c.registered++; c.live++; } }
  const zonesByCity: Record<string, Record<string, number>> = {};
  for(const c of CITIES){ zonesByCity[c.id]={}; for(const z of c.zones) zonesByCity[c.id][z.name]=Math.floor(2 + (c.id==='delhi'?3:1)*Math.random()*2); }
  const total = bots.length + realUsers;
  const activity = Array.from({length:24},(_,i)=> Math.round(total*(0.62+0.27*Math.sin(((i-4)/24)*Math.PI*2))));
  activity[23]=total;
  return { registered: total, live: total, circles: 1, pings: 0, cities: cityAgg.sort((a,b)=>b.live-a.live), zonesByCity, activity, demoBots: bots.length, realUsers, updatedAt: Date.now() };
}

export function stepBots(bots: DemoBot[]) {
  for (const b of bots) {
    const factor = b.status==='raste'?1:b.status==='bahar'?0.75:b.status==='padhai'?0.32:b.status==='kaam'?0.24:0.12;
    const step = b.step*factor;
    b.heading += (Math.random()-0.5)*1.1;
    const dLat=b.anchorLat-b.lat, dLng=b.anchorLng-b.lng;
    const cos=Math.cos((b.lat*Math.PI)/180);
    const dist=Math.hypot(dLat,dLng*cos);
    if(dist>b.radius) b.heading = Math.atan2(-dLng*cos,-dLat) + (Math.random()-0.5)*0.5;
    b.lat = round(b.lat + Math.cos(b.heading)*step);
    b.lng = round(b.lng + (Math.sin(b.heading)*step)/Math.max(cos,0.2));
    if(Math.random()<0.02) b.status = pickStatus();
  }
}

export function stepMembers(members: DemoMember[]) {
  for (const m of members) {
    const factor = m.status==='raste'?1:m.status==='bahar'?0.75:m.status==='padhai'?0.32:m.status==='kaam'?0.24:0.12;
    const step = m.step*factor;
    m.heading += (Math.random()-0.5)*1.1;
    const dLat=m.anchorLat-m.lat, dLng=m.anchorLng-m.lng;
    const cos=Math.cos((m.lat*Math.PI)/180);
    const dist=Math.hypot(dLat,dLng*cos);
    if(dist>m.radius) m.heading = Math.atan2(-dLng*cos,-dLat) + (Math.random()-0.5)*0.5;
    m.lat = round(m.lat + Math.cos(m.heading)*step);
    m.lng = round(m.lng + (Math.sin(m.heading)*step)/Math.max(cos,0.2));
    m.lastSeen = Date.now();
  }
}
