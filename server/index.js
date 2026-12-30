import express from 'express';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, randomUUID } from 'node:crypto';
import { Server } from 'socket.io';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const TICK_MS = 1500;
const IS_PROD = process.env.NODE_ENV === 'production';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const STATUS_LIST = [
  { id: 'ghar', label: 'Ghar par', emoji: '🏠', color: '#0E9384' },
  { id: 'kaam', label: 'Kaam par', emoji: '💼', color: '#3B5BDB' },
  { id: 'raste', label: 'Raste mein', emoji: '🚗', color: '#FF6A2B' },
  { id: 'bahar', label: 'Bahar hoon', emoji: '☕', color: '#B7791F' },
  { id: 'padhai', label: 'Padhai kar raha hoon', emoji: '📚', color: '#6741D9' },
  { id: 'aaram', label: 'Aaram kar raha hoon', emoji: '😴', color: '#697586' },
];
const STATUS_MAP = Object.fromEntries(STATUS_LIST.map((s) => [s.id, s]));
const STATUS_IDS = STATUS_LIST.map((s) => s.id);

const AVATAR_COLORS = [
  '#FF6A2B', '#0E9384', '#3B5BDB', '#B7791F', '#C2255C',
  '#6741D9', '#1971C2', '#2F9E44', '#E8590C', '#5F3DC4',
];

const CITY_DEFS = [
  {
    id: 'delhi', name: 'Delhi', hi: 'दिल्ली', state: 'Delhi NCR', lat: 28.6139, lng: 77.2090, zoom: 11.5, weight: 20,
    zones: [
      { name: 'Connaught Place', lat: 28.6315, lng: 77.2167 },
      { name: 'Karol Bagh', lat: 28.6519, lng: 77.1909 },
      { name: 'Saket', lat: 28.5245, lng: 77.2066 },
      { name: 'Rohini', lat: 28.7495, lng: 77.0565 },
      { name: 'Dwarka', lat: 28.5921, lng: 77.0460 },
      { name: 'Lajpat Nagar', lat: 28.5677, lng: 77.2433 },
      { name: 'Hauz Khas', lat: 28.5494, lng: 77.2001 },
      { name: 'Chandni Chowk', lat: 28.6506, lng: 77.2303 },
    ],
  },
  {
    id: 'mumbai', name: 'Mumbai', hi: 'मुंबई', state: 'Maharashtra', lat: 19.0760, lng: 72.8777, zoom: 11.5, weight: 18,
    zones: [
      { name: 'Bandra', lat: 19.0596, lng: 72.8295 },
      { name: 'Andheri', lat: 19.1136, lng: 72.8697 },
      { name: 'Colaba', lat: 18.9067, lng: 72.8147 },
      { name: 'Dadar', lat: 19.0178, lng: 72.8478 },
      { name: 'Powai', lat: 19.1197, lng: 72.9051 },
      { name: 'Borivali', lat: 19.2307, lng: 72.8567 },
      { name: 'Lower Parel', lat: 18.9950, lng: 72.8260 },
      { name: 'Chembur', lat: 19.0522, lng: 72.9005 },
    ],
  },
  {
    id: 'bengaluru', name: 'Bengaluru', hi: 'बेंगलुरु', state: 'Karnataka', lat: 12.9716, lng: 77.5946, zoom: 11.5, weight: 16,
    zones: [
      { name: 'MG Road', lat: 12.9757, lng: 77.6068 },
      { name: 'Koramangala', lat: 12.9352, lng: 77.6245 },
      { name: 'Whitefield', lat: 12.9698, lng: 77.7500 },
      { name: 'Indiranagar', lat: 12.9784, lng: 77.6408 },
      { name: 'Jayanagar', lat: 12.9250, lng: 77.5938 },
      { name: 'Hebbal', lat: 13.0358, lng: 77.5970 },
      { name: 'Electronic City', lat: 12.8399, lng: 77.6770 },
      { name: 'Rajajinagar', lat: 12.9915, lng: 77.5525 },
    ],
  },
  {
    id: 'hyderabad', name: 'Hyderabad', hi: 'हैदराबाद', state: 'Telangana', lat: 17.3850, lng: 78.4867, zoom: 11.5, weight: 12,
    zones: [
      { name: 'Banjara Hills', lat: 17.4126, lng: 78.4391 },
      { name: 'Hitech City', lat: 17.4435, lng: 78.3772 },
      { name: 'Charminar', lat: 17.3616, lng: 78.4747 },
      { name: 'Gachibowli', lat: 17.4401, lng: 78.3489 },
      { name: 'Secunderabad', lat: 17.4399, lng: 78.4983 },
      { name: 'Kukatpally', lat: 17.4948, lng: 78.3996 },
      { name: 'Begumpet', lat: 17.4437, lng: 78.4647 },
    ],
  },
  {
    id: 'chennai', name: 'Chennai', hi: 'चेन्नई', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707, zoom: 11.5, weight: 10,
    zones: [
      { name: 'T. Nagar', lat: 13.0418, lng: 80.2341 },
      { name: 'Adyar', lat: 13.0012, lng: 80.2565 },
      { name: 'Anna Nagar', lat: 13.0850, lng: 80.2101 },
      { name: 'Velachery', lat: 12.9750, lng: 80.2210 },
      { name: 'Nungambakkam', lat: 13.0569, lng: 80.2425 },
      { name: 'Mylapore', lat: 13.0339, lng: 80.2695 },
      { name: 'Sholinganallur', lat: 12.9010, lng: 80.2279 },
    ],
  },
  {
    id: 'kolkata', name: 'Kolkata', hi: 'कोलकाता', state: 'West Bengal', lat: 22.5726, lng: 88.3639, zoom: 11.5, weight: 10,
    zones: [
      { name: 'Park Street', lat: 22.5550, lng: 88.3510 },
      { name: 'Salt Lake', lat: 22.5867, lng: 88.4170 },
      { name: 'Howrah', lat: 22.5958, lng: 88.2636 },
      { name: 'Ballygunge', lat: 22.5247, lng: 88.3654 },
      { name: 'New Town', lat: 22.5920, lng: 88.4847 },
      { name: 'Behala', lat: 22.4960, lng: 88.3100 },
      { name: 'Dum Dum', lat: 22.6200, lng: 88.4300 },
    ],
  },
  {
    id: 'pune', name: 'Pune', hi: 'पुणे', state: 'Maharashtra', lat: 18.5204, lng: 73.8567, zoom: 11.5, weight: 9,
    zones: [
      { name: 'Koregaon Park', lat: 18.5362, lng: 73.8939 },
      { name: 'Hinjewadi', lat: 18.5983, lng: 73.7125 },
      { name: 'Kothrud', lat: 18.5074, lng: 73.8077 },
      { name: 'Viman Nagar', lat: 18.5679, lng: 73.9143 },
      { name: 'Baner', lat: 18.5590, lng: 73.7868 },
      { name: 'Hadapsar', lat: 18.5089, lng: 73.9260 },
      { name: 'Camp', lat: 18.5158, lng: 73.8788 },
    ],
  },
  {
    id: 'ahmedabad', name: 'Ahmedabad', hi: 'अहमदाबाद', state: 'Gujarat', lat: 23.0225, lng: 72.5714, zoom: 11.5, weight: 8,
    zones: [
      { name: 'Navrangpura', lat: 23.0365, lng: 72.5610 },
      { name: 'Satellite', lat: 23.0270, lng: 72.5100 },
      { name: 'Maninagar', lat: 22.9960, lng: 72.6020 },
      { name: 'Bopal', lat: 23.0350, lng: 72.4720 },
      { name: 'Chandkheda', lat: 23.1090, lng: 72.5760 },
      { name: 'Old City', lat: 23.0240, lng: 72.5900 },
    ],
  },
  {
    id: 'jaipur', name: 'Jaipur', hi: 'जयपुर', state: 'Rajasthan', lat: 26.9124, lng: 75.7873, zoom: 11.5, weight: 7,
    zones: [
      { name: 'Pink City', lat: 26.9239, lng: 75.8267 },
      { name: 'Malviya Nagar', lat: 26.8535, lng: 75.8120 },
      { name: 'Vaishali Nagar', lat: 26.9120, lng: 75.7400 },
      { name: 'Mansarovar', lat: 26.8500, lng: 75.7600 },
      { name: 'Amer', lat: 26.9855, lng: 75.8513 },
      { name: 'Tonk Road', lat: 26.8300, lng: 75.8300 },
    ],
  },
  {
    id: 'lucknow', name: 'Lucknow', hi: 'लखनऊ', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462, zoom: 11.5, weight: 6,
    zones: [
      { name: 'Hazratganj', lat: 26.8500, lng: 80.9450 },
      { name: 'Gomti Nagar', lat: 26.8520, lng: 81.0000 },
      { name: 'Aliganj', lat: 26.8900, lng: 80.9400 },
      { name: 'Alambagh', lat: 26.8000, lng: 80.9100 },
      { name: 'Indira Nagar', lat: 26.8800, lng: 81.0000 },
      { name: 'Chowk', lat: 26.8700, lng: 80.9100 },
    ],
  },
  {
    id: 'surat', name: 'Surat', hi: 'सूरत', state: 'Gujarat', lat: 21.1702, lng: 72.8311, zoom: 11.5, weight: 6,
    zones: [
      { name: 'Adajan', lat: 21.1950, lng: 72.8000 },
      { name: 'Vesu', lat: 21.1400, lng: 72.7700 },
      { name: 'Varachha', lat: 21.2100, lng: 72.8700 },
      { name: 'Udhna', lat: 21.1700, lng: 72.8500 },
      { name: 'Piplod', lat: 21.1600, lng: 72.7800 },
    ],
  },
  {
    id: 'indore', name: 'Indore', hi: 'इंदौर', state: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577, zoom: 11.5, weight: 5,
    zones: [
      { name: 'Vijay Nagar', lat: 22.7530, lng: 75.8930 },
      { name: 'Rajwada', lat: 22.7170, lng: 75.8550 },
      { name: 'Palasia', lat: 22.7240, lng: 75.8830 },
      { name: 'Rau', lat: 22.6300, lng: 75.8000 },
      { name: 'Bhawarkua', lat: 22.6900, lng: 75.8600 },
    ],
  },
];
const CITY_MAP = Object.fromEntries(CITY_DEFS.map((c) => [c.id, c]));

const SEED_CIRCLES = [
  {
    id: 'c_parivar', code: 'PARIVAR', name: 'Parivar', emoji: '👨‍👩‍👧‍👦',
    cityId: 'delhi',
    members: [
      { key: 'mummy', name: 'Mummy', zone: 'Rohini', status: 'ghar', radius: 0.0025, step: 0.0006 },
      { key: 'papa', name: 'Papa', zone: 'Connaught Place', status: 'kaam', radius: 0.006, step: 0.0011 },
      { key: 'didi', name: 'Didi', zone: 'Lajpat Nagar', status: 'raste', radius: 0.016, step: 0.0021 },
      { key: 'rohan', name: 'Rohan', zone: 'Hauz Khas', status: 'padhai', radius: 0.007, step: 0.0013 },
    ],
  },
  {
    id: 'c_dost', code: 'DOST11', name: 'Dost Gang', emoji: '🎉',
    cityId: 'mumbai',
    members: [
      { key: 'riya', name: 'Riya', zone: 'Bandra', status: 'bahar', radius: 0.012, step: 0.0016 },
      { key: 'kabir', name: 'Kabir', zone: 'Andheri', status: 'raste', radius: 0.018, step: 0.0023 },
      { key: 'neha', name: 'Neha', zone: 'Powai', status: 'kaam', radius: 0.006, step: 0.0011 },
      { key: 'arjun', name: 'Arjun', zone: 'Lower Parel', status: 'ghar', radius: 0.003, step: 0.0006 },
    ],
  },
];

const BOT_STATUS_WEIGHTS = [
  ['ghar', 22], ['kaam', 22], ['raste', 27], ['bahar', 14], ['padhai', 9], ['aaram', 6],
];
const MOVE_FACTOR = { raste: 1.0, bahar: 0.75, padhai: 0.32, kaam: 0.24, ghar: 0.12, aaram: 0.06 };
const BOT_REPLIES = {
  ghar: 'Ghar par hoon, sab badhiya! 🏠',
  kaam: 'Kaam mein busy hoon, thodi der mein baat karte hain 💼',
  raste: 'Raste mein hoon, bas pahunchne wala hoon 🚗',
  bahar: 'Bahar hoon, thodi der mein ghar aaunga ☕',
  padhai: 'Class chal rahi hai, break mein ping karta hoon 📚',
  aaram: 'Aaram kar raha hoon, baad mein baat karte hain 😴',
};
const ALLOWED_EMOJIS = ['👥', '👨‍👩‍👧‍👦', '🎉', '🏡', '🎓', '💼', '✈️', '🚀', '❤️', '🛡️', '🧑‍🤝‍🧑', '🏏'];

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(20261230);
const rand = (min, max) => min + rng() * (max - min);
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
const round = (n, d = 5) => Number(n.toFixed(d));
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function cleanText(value, max = 28) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function initialsOf(name) {
  const parts = cleanText(name, 28).split(' ').filter(Boolean);
  if (parts.length === 0) return '👤';
  const first = Array.from(parts[0])[0] || '';
  const second = parts.length > 1 ? Array.from(parts[1])[0] || '' : '';
  return (first + second).toUpperCase();
}

function pickBotStatus() {
  const total = BOT_STATUS_WEIGHTS.reduce((sum, [, w]) => sum + w, 0);
  let r = rng() * total;
  for (const [id, w] of BOT_STATUS_WEIGHTS) {
    r -= w;
    if (r <= 0) return id;
  }
  return 'raste';
}

function resolvePlace(lat, lng) {
  let bestCity = null;
  let bestCityKm = Infinity;
  let nearestZone = null;
  let nearestZoneKm = Infinity;
  for (const city of CITY_DEFS) {
    const km = haversineKm(lat, lng, city.lat, city.lng);
    if (km < bestCityKm) {
      bestCityKm = km;
      bestCity = city;
    }
    for (const zone of city.zones) {
      const zkm = haversineKm(lat, lng, zone.lat, zone.lng);
      if (zkm < nearestZoneKm) {
        nearestZoneKm = zkm;
        nearestZone = { cityId: city.id, zone };
      }
    }
  }
  if (bestCity && bestCityKm <= 60) {
    const zoneMatch = nearestZone && nearestZone.cityId === bestCity.id && nearestZoneKm <= 15 ? nearestZone.zone.name : null;
    return {
      cityId: bestCity.id,
      cityName: bestCity.name,
      area: zoneMatch || `${bestCity.name} ke aas-paas`,
      zoneName: zoneMatch,
    };
  }
  const nearby = nearestZone ? CITY_MAP[nearestZone.cityId] : null;
  return {
    cityId: 'other',
    cityName: 'Aapke aas-paas',
    area: nearby ? `${nearby.name} ke paas` : 'Bharat mein kahin',
    zoneName: null,
  };
}

/* ------------------------------------------------------------------ */
/*  Seed data: bots                                                    */
/* ------------------------------------------------------------------ */

const pidPool = shuffle(Array.from({ length: 9000 }, (_, i) => 1000 + i));
let pidCursor = 0;
const nextBotPid = () => `JG-${pidPool[pidCursor++]}`;
const userPidPool = shuffle(Array.from({ length: 3000 }, (_, i) => 7000 + i));
let userPidCursor = 0;
const usedPids = new Set();
function nextUserPid() {
  while (userPidCursor < userPidPool.length) {
    const pid = `JG-${userPidPool[userPidCursor++]}`;
    if (!usedPids.has(pid)) {
      usedPids.add(pid);
      return pid;
    }
  }
  return `JG-${Math.floor(10000 + Math.random() * 89999)}`;
}

const bots = [];
const botById = new Map();

function addBot(opts) {
  const bot = {
    id: opts.id,
    real: false,
    pid: nextBotPid(),
    name: opts.name || null,
    initials: opts.name ? initialsOf(opts.name) : '',
    color: opts.color || null,
    lat: opts.lat,
    lng: opts.lng,
    anchorLat: opts.anchorLat,
    anchorLng: opts.anchorLng,
    radius: opts.radius,
    step: opts.step,
    heading: rand(0, Math.PI * 2),
    status: opts.status,
    cityId: opts.cityId,
    cityName: CITY_MAP[opts.cityId].name,
    zoneName: opts.zoneName,
    online: true,
    sharing: true,
    lastSeen: Date.now(),
    circleIds: opts.circleIds || [],
    isSeedMember: opts.isSeedMember || false,
  };
  usedPids.add(bot.pid);
  bots.push(bot);
  botById.set(bot.id, bot);
  return bot;
}

// General anonymous public bots across all cities
let botCounter = 0;
for (const city of CITY_DEFS) {
  for (let i = 0; i < city.weight; i++) {
    const zone = pick(city.zones);
    const anchorLat = zone.lat + rand(-0.007, 0.007);
    const anchorLng = zone.lng + rand(-0.007, 0.007);
    const radius = rand(0.009, 0.017);
    const startLat = anchorLat + rand(-radius * 0.5, radius * 0.5);
    const startLng = anchorLng + rand(-radius * 0.5, radius * 0.5);
    addBot({
      id: `b${++botCounter}`,
      lat: startLat,
      lng: startLng,
      anchorLat,
      anchorLng,
      radius,
      step: rand(0.0013, 0.0022),
      status: pickBotStatus(),
      cityId: city.id,
      zoneName: zone.name,
    });
  }
}

// Named, simulated members of the two demo circles
const circles = new Map();
const seedMemberBots = [];

for (const seed of SEED_CIRCLES) {
  const city = CITY_MAP[seed.cityId];
  const circle = {
    id: seed.id,
    code: seed.code,
    name: seed.name,
    emoji: seed.emoji,
    ownerId: null,
    createdAt: Date.now() - 1000 * 60 * 60 * 26,
    memberIds: new Set(),
    events: [],
    isSeed: true,
  };
  seed.members.forEach((def, idx) => {
    const zone = city.zones.find((z) => z.name === def.zone);
    const anchorLat = zone.lat + rand(-0.003, 0.003);
    const anchorLng = zone.lng + rand(-0.003, 0.003);
    const bot = addBot({
      id: `sb_${def.key}`,
      name: def.name,
      initials: initialsOf(def.name),
      color: AVATAR_COLORS[(idx + (seed.id === 'c_dost' ? 3 : 0)) % AVATAR_COLORS.length],
      lat: anchorLat + rand(-def.radius * 0.4, def.radius * 0.4),
      lng: anchorLng + rand(-def.radius * 0.4, def.radius * 0.4),
      anchorLat,
      anchorLng,
      radius: def.radius,
      step: def.step,
      status: def.status,
      cityId: city.id,
      zoneName: zone.name,
      circleIds: [seed.id],
      isSeedMember: true,
    });
    circle.memberIds.add(bot.id);
    seedMemberBots.push(bot);
    if (idx === 0) circle.ownerId = bot.id;
  });
  circles.set(circle.id, circle);
}

// Seed events (fresh relative timestamps)
function addEvent(circle, type, text, at = Date.now()) {
  circle.events.unshift({ id: `e_${randomUUID().slice(0, 8)}`, type, text, at });
  if (circle.events.length > 15) circle.events.length = 15;
  return circle.events[0];
}

{
  const parivar = circles.get('c_parivar');
  const dost = circles.get('c_dost');
  addEvent(parivar, 'status', 'Papa · Kaam par pahunche 💼', Date.now() - 1000 * 60 * 9);
  addEvent(parivar, 'ping', 'Mummy ne sabko ping kiya 👋', Date.now() - 1000 * 60 * 24);
  addEvent(parivar, 'join', 'Rohan ghar se nikle — Hauz Khas 📚', Date.now() - 1000 * 60 * 46);
  addEvent(dost, 'ping', 'Riya ne sabko ping kiya — "Cafe aa rahe ho?" 👋', Date.now() - 1000 * 60 * 13);
  addEvent(dost, 'status', 'Kabir · Andheri se nikal chuke hain 🚗', Date.now() - 1000 * 60 * 31);
}

/* ------------------------------------------------------------------ */
/*  Live state                                                         */
/* ------------------------------------------------------------------ */

const users = new Map();
const userByToken = new Map();
let pingCount = 0;
let activity = [];

function rebuildActivitySeed() {
  const base = bots.length;
  activity = Array.from({ length: 23 }, (_, i) => {
    const curve = 0.62 + 0.27 * Math.sin(((i - 4) / 24) * Math.PI * 2) + 0.06 * Math.sin(i * 1.7);
    return Math.round(base * curve);
  });
  activity.push(base);
}
rebuildActivitySeed();

/* ------------------------------------------------------------------ */
/*  Serialization                                                      */
/* ------------------------------------------------------------------ */

function publicCities() {
  return CITY_DEFS.map((c) => ({
    id: c.id, name: c.name, hi: c.hi, state: c.state,
    lat: c.lat, lng: c.lng, zoom: c.zoom,
    zones: c.zones.map((z) => ({ name: z.name, lat: z.lat, lng: z.lng })),
  }));
}

function publicBotsPayload() {
  return bots.map((b) => ({
    id: b.id, pid: b.pid,
    lat: round(b.lat, 4), lng: round(b.lng, 4),
    status: b.status, cityId: b.cityId, cityName: b.cityName, area: b.zoneName,
  }));
}

function publicUsersPayload() {
  const out = [];
  for (const u of users.values()) {
    if (!u.online || !u.sharing) continue;
    out.push({
      id: u.id, pid: u.pid,
      lat: round(u.lat + u.jitterLat, 4), lng: round(u.lng + u.jitterLng, 4),
      status: u.status, cityId: u.cityId, cityName: u.cityName, area: u.area,
    });
  }
  return out;
}

function selfPayload(u) {
  return {
    id: u.id, publicId: u.pid, name: u.name, phoneMasked: u.phoneMasked,
    cityId: u.cityId, cityName: u.cityName, area: u.area,
    lat: round(u.lat), lng: round(u.lng), status: u.status,
    mode: u.mode, accuracy: u.accuracy ?? null, sharing: u.sharing,
    color: u.color, initials: u.initials, createdAt: u.createdAt,
  };
}

function toCircleMember(m, viewerId) {
  const visible = m.online && m.sharing && Number.isFinite(m.lat) && Number.isFinite(m.lng);
  return {
    id: m.id,
    publicId: m.pid,
    name: m.real ? m.name : (m.name || `Public ${m.pid}`),
    initials: m.initials || initialsOf(m.name || 'U'),
    color: m.color || AVATAR_COLORS[0],
    status: m.status,
    area: m.real ? m.area : m.zoneName,
    cityName: m.real ? m.cityName : m.cityName,
    lat: visible ? round(m.lat) : null,
    lng: visible ? round(m.lng) : null,
    sharing: !!m.sharing,
    online: !!m.online,
    lastSeen: m.lastSeen || null,
    isSelf: m.id === viewerId,
    isBot: !m.real,
    accuracy: m.real ? (m.accuracy ?? null) : null,
  };
}

function entityById(id) {
  return botById.get(id) || users.get(id) || null;
}

function circleDetailsFor(viewer) {
  const out = [];
  for (const circle of circles.values()) {
    if (!circle.memberIds.has(viewer.id)) continue;
    out.push({
      id: circle.id,
      code: circle.code,
      name: circle.name,
      emoji: circle.emoji,
      ownerId: circle.ownerId,
      isOwner: circle.ownerId === viewer.id,
      isSeed: !!circle.isSeed,
      createdAt: circle.createdAt,
      members: [...circle.memberIds]
        .map((id) => entityById(id))
        .filter(Boolean)
        .map((m) => toCircleMember(m, viewer.id)),
      events: circle.events.slice(0, 12),
    });
  }
  out.sort((a, b) => a.createdAt - b.createdAt);
  return out;
}

function buildStats(now = Date.now()) {
  const cityAgg = new Map(CITY_DEFS.map((c) => [c.id, { id: c.id, name: c.name, hi: c.hi, state: c.state, registered: 0, live: 0 }]));
  const zonesByCity = {};
  for (const c of CITY_DEFS) {
    zonesByCity[c.id] = Object.fromEntries(c.zones.map((z) => [z.name, 0]));
  }
  for (const b of bots) {
    const agg = cityAgg.get(b.cityId);
    if (agg) {
      agg.registered += 1;
      agg.live += 1;
    }
    if (zonesByCity[b.cityId] && zonesByCity[b.cityId][b.zoneName] !== undefined) {
      zonesByCity[b.cityId][b.zoneName] += 1;
    }
  }
  let liveReal = 0;
  for (const u of users.values()) {
    const agg = cityAgg.get(u.cityId);
    if (agg) agg.registered += 1;
    if (u.online && u.sharing) {
      liveReal += 1;
      if (agg) agg.live += 1;
      if (zonesByCity[u.cityId] && u.zoneName && zonesByCity[u.cityId][u.zoneName] !== undefined) {
        zonesByCity[u.cityId][u.zoneName] += 1;
      }
    }
  }
  const live = bots.length + liveReal;
  if (activity.length === 0) rebuildActivitySeed();
  activity[activity.length - 1] = live;
  const cities = [...cityAgg.values()].sort((a, b) => b.live - a.live || b.registered - a.registered);
  return {
    registered: bots.length + users.size,
    live,
    circles: circles.size,
    pings: pingCount,
    cities,
    zonesByCity,
    activity: activity.slice(),
    demoBots: bots.length,
    realUsers: users.size,
    updatedAt: now,
  };
}

function stateFor(u) {
  const stats = buildStats();
  return {
    self: selfPayload(u),
    cities: publicCities(),
    bots: publicBotsPayload(),
    publicUsers: publicUsersPayload(),
    circles: circleDetailsFor(u),
    stats,
    statuses: STATUS_LIST,
    tickMs: TICK_MS,
    serverNow: Date.now(),
  };
}

/* ------------------------------------------------------------------ */
/*  HTTP + Socket.IO                                                   */
/* ------------------------------------------------------------------ */

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, bots: bots.length, users: users.size, circles: circles.size, now: Date.now() });
});

if (IS_PROD) {
  const dist = path.resolve(__dirname, '..', 'dist');
  if (existsSync(dist)) {
    app.use(express.static(dist, { maxAge: '1h', index: false }));
    app.get(/^(?!\/api\/|\/socket\.io\/).*/, (_req, res) => {
      res.sendFile(path.join(dist, 'index.html'));
    });
  }
}

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: true, credentials: true },
  serveClient: false,
});

io.on('connection', (socket) => {
  socket.data.userId = null;

  socket.on('user:join', (payload, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const guest = !!payload?.guest;
      const name = cleanText(payload?.name, 28);
      const cityId = cleanText(payload?.cityId, 20);
      const phone = String(payload?.phone ?? '').replace(/\D/g, '');
      const inviteCode = normalizeCode(payload?.inviteCode);

      if (name.length < 2) return ack({ ok: false, error: 'Naam kam se kam 2 akshar ka hona chahiye.' });
      if (!CITY_MAP[cityId]) return ack({ ok: false, error: 'Sahi shahar chunein.' });
      if (!guest && !/^[6-9]\d{9}$/.test(phone)) {
        return ack({ ok: false, error: '10 digit ka sahi mobile number daalein (6-9 se shuru).' });
      }
      if (socket.data.userId) return ack({ ok: false, error: 'Aap pehle se joined hain.' });

      const city = CITY_MAP[cityId];
      const zone = pick(city.zones);
      const id = `u_${randomUUID().slice(0, 10)}`;
      const token = randomBytes(24).toString('hex');
      const pid = nextUserPid();
      const idx = users.size;
      const lat = zone.lat + rand(-0.004, 0.004);
      const lng = zone.lng + rand(-0.004, 0.004);
      const user = {
        id, real: true, token, pid,
        name, phone: guest ? null : phone,
        phoneMasked: guest ? 'Guest · number share nahi' : `+91 ••••• ${phone.slice(-5)}`,
        color: AVATAR_COLORS[idx % AVATAR_COLORS.length],
        initials: initialsOf(name),
        cityId: city.id,
        cityName: city.name,
        zoneName: zone.name,
        area: zone.name,
        lat, lng,
        mode: 'demo',
        accuracy: null,
        status: 'raste',
        sharing: true,
        online: true,
        socketId: socket.id,
        lastSeen: Date.now(),
        createdAt: Date.now(),
        jitterLat: rand(-0.011, 0.011),
        jitterLng: rand(-0.011, 0.011),
        circleIds: new Set(),
      };
      users.set(id, user);
      userByToken.set(token, id);

      socket.data.userId = id;
      socket.join('public');
      let joinedCircleId = null;
      if (inviteCode) {
        const circle = [...circles.values()].find((c) => c.code === inviteCode);
        if (circle) {
          joinCircle(user, circle, socket);
          joinedCircleId = circle.id;
        }
      }
      const state = stateFor(user);
      ack({ ok: true, session: { userId: id, token }, state, joinedCircleId, inviteCodeValid: inviteCode ? !!joinedCircleId : null });
      pushCircles();
    } catch (err) {
      console.error('user:join error', err);
      ack({ ok: false, error: 'Join nahi ho paya, dobara koshish karein.' });
    }
  });

  socket.on('session:resume', (payload, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const userId = String(payload?.userId ?? '');
      const token = String(payload?.token ?? '');
      const user = users.get(userId);
      if (!user || user.token !== token) return ack({ ok: false, error: 'Session expire ho gaya.' });
      if (socket.data.userId && socket.data.userId !== user.id) detachSocket(socket);

      // Only one live socket per user
      if (user.socketId && user.socketId !== socket.id) {
        const old = io.sockets.sockets.get(user.socketId);
        old?.disconnect(true);
      }
      socket.data.userId = user.id;
      user.socketId = socket.id;
      user.online = true;
      if (user.mode === 'demo') user.lastSeen = Date.now();
      socket.join('public');
      for (const cid of user.circleIds) socket.join(`circle:${cid}`);
      ack({ ok: true, state: stateFor(user) });
      pushCircles();
    } catch (err) {
      console.error('session:resume error', err);
      ack({ ok: false, error: 'Session resume nahi hua.' });
    }
  });

  socket.on('status:update', (payload, ack) => {
    const user = authUser(socket);
    if (!user) return ack?.({ ok: false, error: 'Pehle join karein.' });
    const status = String(payload?.status ?? '');
    if (!STATUS_IDS.includes(status)) return ack?.({ ok: false, error: 'Status sahi nahi hai.' });
    user.status = status;
    pushCircles();
    ack?.({ ok: true, status });
  });

  socket.on('location:share', (payload, ack) => {
    const user = authUser(socket);
    if (!user) return ack?.({ ok: false, error: 'Pehle join karein.' });
    user.sharing = !!payload?.sharing;
    if (user.sharing) user.lastSeen = Date.now();
    pushCircles();
    ack?.({ ok: true, sharing: user.sharing });
  });

  socket.on('location:update', (payload, ack) => {
    const user = authUser(socket);
    if (!user) return ack?.({ ok: false, error: 'Pehle join karein.' });
    const lat = Number(payload?.lat);
    const lng = Number(payload?.lng);
    const accuracy = Number(payload?.accuracy);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return ack?.({ ok: false, error: 'Location sahi nahi hai.' });
    }
    const place = resolvePlace(lat, lng);
    user.mode = 'gps';
    user.lat = lat;
    user.lng = lng;
    user.accuracy = Number.isFinite(accuracy) ? clamp(Math.round(accuracy), 1, 5000) : null;
    user.cityId = place.cityId;
    user.cityName = place.cityName;
    user.area = place.area;
    user.zoneName = place.zoneName;
    user.lastSeen = Date.now();
    pushCircles();
    ack?.({ ok: true });
  });

  socket.on('circle:create', (payload, ack) => {
    const user = authUser(socket);
    if (!user) return ack?.({ ok: false, error: 'Pehle join karein.' });
    const name = cleanText(payload?.name, 30);
    const emoji = ALLOWED_EMOJIS.includes(payload?.emoji) ? payload.emoji : '👥';
    if (name.length < 2) return ack?.({ ok: false, error: 'Circle ka naam kam se kam 2 akshar ka rakhein.' });
    const ownedOrJoined = [...circles.values()].filter((c) => c.memberIds.has(user.id)).length;
    if (ownedOrJoined >= 10) return ack?.({ ok: false, error: 'Ek user max 10 circles mein ho sakta hai.' });
    if (circles.size >= 200) return ack?.({ ok: false, error: 'Abhi naye circles ki limit poori hai.' });

    const code = uniqueCircleCode();
    const circle = {
      id: `c_${randomUUID().slice(0, 8)}`,
      code,
      name,
      emoji,
      ownerId: user.id,
      createdAt: Date.now(),
      memberIds: new Set([user.id]),
      events: [],
      isSeed: false,
    };
    addEvent(circle, 'create', `${user.name} ne "${name}" circle banaya ✨`);
    circles.set(circle.id, circle);
    user.circleIds.add(circle.id);
    socket.join(`circle:${circle.id}`);
    ack?.({ ok: true, circleId: circle.id, code });
    pushCircles();
  });

  socket.on('circle:join', (payload, ack) => {
    const user = authUser(socket);
    if (!user) return ack?.({ ok: false, error: 'Pehle join karein.' });
    const code = normalizeCode(payload?.code);
    if (!code) return ack?.({ ok: false, error: 'Circle code daalein.' });
    const circle = [...circles.values()].find((c) => c.code === code);
    if (!circle) return ack?.({ ok: false, error: 'Yeh code kisi circle se match nahi hua.' });
    if (circle.memberIds.has(user.id)) {
      return ack?.({ ok: true, circleId: circle.id, alreadyMember: true });
    }
    if (circle.memberIds.size >= 60) return ack?.({ ok: false, error: 'Yeh circle ab full hai.' });
    const myCount = [...circles.values()].filter((c) => c.memberIds.has(user.id)).length;
    if (myCount >= 10) return ack?.({ ok: false, error: 'Ek user max 10 circles mein ho sakta hai.' });
    joinCircle(user, circle, socket);
    ack?.({ ok: true, circleId: circle.id, code: circle.code });
    pushCircles();
  });

  socket.on('circle:ping', (payload, ack) => {
    const user = authUser(socket);
    if (!user) return ack?.({ ok: false, error: 'Pehle join karein.' });
    const circle = circles.get(String(payload?.circleId ?? ''));
    if (!circle || !circle.memberIds.has(user.id)) return ack?.({ ok: false, error: 'Circle nahi mila.' });
    const myEntity = entityById(user.id);

    let targets = [];
    let botResponder = null;

    if (payload?.targetId) {
      const target = entityById(String(payload.targetId));
      if (!target || !circle.memberIds.has(target.id) || target.id === user.id) {
        return ack?.({ ok: false, error: 'Member nahi mila.' });
      }
      targets = [target];
    } else {
      targets = [...circle.memberIds]
        .filter((id) => id !== user.id)
        .map((id) => entityById(id))
        .filter(Boolean);
    }

    pingCount += 1;
    if (payload?.targetId) {
      const target = targets[0];
      addEvent(circle, 'ping', `${myEntity.name} ne ${target.name || 'member'} ko ping kiya 👋`);
      if (!target.real) botResponder = target;
      else notifyUser(target.id, {
        title: `${myEntity.name} ne aapko ping kiya 👋`,
        body: `${circle.emoji} ${circle.name} · "Main yahan hoon, sab theek?"`,
        circleId: circle.id,
        kind: 'ping',
      });
    } else {
      addEvent(circle, 'ping', `${myEntity.name} ne sabko ping kiya 👋`);
      const realTargets = targets.filter((t) => t.real);
      for (const t of realTargets) {
        notifyUser(t.id, {
          title: `${myEntity.name} ne circle ko ping kiya 👋`,
          body: `${circle.emoji} ${circle.name} · Sabko apna haal batayein`,
          circleId: circle.id,
          kind: 'ping',
        });
      }
      const botTargets = targets.filter((t) => !t.real);
      if (botTargets.length) botResponder = pick(botTargets);
    }

    ack?.({ ok: true, sentTo: targets.length });
    pushCircles();

    if (botResponder) {
      const responder = botResponder;
      const delay = 1400 + Math.floor(Math.random() * 700);
      setTimeout(() => {
        const liveCircle = circles.get(circle.id);
        if (!liveCircle || !liveCircle.memberIds.has(responder.id)) return;
        const reply = BOT_REPLIES[responder.status] || BOT_REPLIES.ghar;
        addEvent(liveCircle, 'reply', `${responder.name} ne reply kiya — "${reply}"`);
        notifyUser(user.id, {
          title: `${responder.name} ne reply kiya`,
          body: reply,
          circleId: liveCircle.id,
          kind: 'reply',
        });
        pushCircles();
      }, delay);
    }
  });

  socket.on('disconnect', () => {
    const uid = socket.data.userId;
    if (!uid) return;
    const user = users.get(uid);
    if (user && user.socketId === socket.id) {
      user.online = false;
      user.socketId = null;
      pushCircles();
    }
  });
});

/* ------------------------------------------------------------------ */
/*  Socket helpers                                                     */
/* ------------------------------------------------------------------ */

function normalizeCode(value) {
  return String(value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
}

function authUser(socket) {
  const uid = socket.data.userId;
  if (!uid) return null;
  return users.get(uid) || null;
}

function detachSocket(socket) {
  const oldUid = socket.data.userId;
  if (!oldUid) return;
  const oldUser = users.get(oldUid);
  if (oldUser && oldUser.socketId === socket.id) {
    oldUser.online = false;
    oldUser.socketId = null;
  }
  socket.leave('public');
  for (const cid of oldUser?.circleIds || []) socket.leave(`circle:${cid}`);
  socket.data.userId = null;
}

function uniqueCircleCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    if (![...circles.values()].some((c) => c.code === code)) return code;
  }
  return `C${Date.now().toString(36).toUpperCase().slice(-5)}`;
}

function joinCircle(user, circle, socket) {
  circle.memberIds.add(user.id);
  user.circleIds.add(circle.id);
  socket.join(`circle:${circle.id}`);
  addEvent(circle, 'join', `${user.name} circle mein jud gaye 🎉`);
}

function pushCircles() {
  for (const user of users.values()) {
    if (!user.online || !user.socketId) continue;
    const sock = io.sockets.sockets.get(user.socketId);
    if (!sock) continue;
    sock.emit('circles:update', { circles: circleDetailsFor(user) });
  }
}

function notifyUser(userId, { title, body, circleId = null, kind = 'ping' }) {
  const user = users.get(userId);
  if (!user || !user.online || !user.socketId) return;
  const sock = io.sockets.sockets.get(user.socketId);
  if (!sock) return;
  sock.emit('notify', {
    id: `n_${randomUUID().slice(0, 10)}`,
    title, body, circleId, kind, at: Date.now(),
  });
}

/* ------------------------------------------------------------------ */
/*  Simulation loop                                                    */
/* ------------------------------------------------------------------ */

function stepBot(bot) {
  const factor = MOVE_FACTOR[bot.status] ?? 0.3;
  const step = bot.step * factor;
  bot.heading += (Math.random() - 0.5) * 1.15;
  const dLat = bot.anchorLat - bot.lat;
  const dLng = bot.anchorLng - bot.lng;
  const cosLat = Math.cos((bot.lat * Math.PI) / 180);
  const dist = Math.hypot(dLat, dLng * cosLat);
  if (dist > bot.radius) {
    bot.heading = Math.atan2(-dLng * cosLat, -dLat) + (Math.random() - 0.5) * 0.5;
  }
  bot.lat += Math.cos(bot.heading) * step;
  bot.lng += (Math.sin(bot.heading) * step) / Math.max(cosLat, 0.2);
  bot.lastSeen = Date.now();
}

function stepDemoUser(user) {
  if (user.mode !== 'demo') return;
  if (!user.demoAnchor) {
    const city = CITY_MAP[user.cityId] || CITY_MAP.delhi;
    const zone = city.zones.find((z) => z.name === user.zoneName) || city.zones[0];
    user.demoAnchor = { lat: zone.lat, lng: zone.lng, radius: 0.012 };
    user.demoHeading = Math.random() * Math.PI * 2;
  }
  const a = user.demoAnchor;
  user.demoHeading += (Math.random() - 0.5) * 1.1;
  const dLat = a.lat - user.lat;
  const dLng = a.lng - user.lng;
  const cosLat = Math.cos((user.lat * Math.PI) / 180);
  const dist = Math.hypot(dLat, dLng * cosLat);
  if (dist > a.radius) {
    user.demoHeading = Math.atan2(-dLng * cosLat, -dLat) + (Math.random() - 0.5) * 0.5;
  }
  const step = 0.0016;
  user.lat += Math.cos(user.demoHeading) * step;
  user.lng += (Math.sin(user.demoHeading) * step) / Math.max(cosLat, 0.2);
  user.lastSeen = Date.now();
}

let tickCount = 0;
function tick() {
  const now = Date.now();
  tickCount += 1;
  for (const bot of bots) stepBot(bot);
  for (const user of users.values()) {
    if (user.online) stepDemoUser(user);
  }

  // Public channel: anonymous IDs + approximate coordinates only
  const publicPayload = {
    bots: publicBotsPayload(),
    users: publicUsersPayload(),
    stats: buildStats(now),
  };
  io.to('public').emit('public:tick', publicPayload);

  // Circle channels: exact positions, only for members who are online + sharing
  for (const circle of circles.values()) {
    const members = [...circle.memberIds]
      .map((id) => entityById(id))
      .filter((m) => m && m.online && m.sharing && Number.isFinite(m.lat) && Number.isFinite(m.lng))
      .map((m) => ({
        id: m.id,
        lat: round(m.lat),
        lng: round(m.lng),
        area: m.real ? m.area : m.zoneName,
        cityName: m.real ? m.cityName : m.cityName,
        status: m.status,
        lastSeen: m.lastSeen || now,
        accuracy: m.real ? (m.accuracy ?? null) : null,
      }));
    io.to(`circle:${circle.id}`).emit('circle:tick', { circleId: circle.id, members, serverNow: now });
  }

  // Personal exact position snapshot (for own marker + demo movement)
  for (const user of users.values()) {
    if (!user.online || !user.socketId) continue;
    const sock = io.sockets.sockets.get(user.socketId);
    if (!sock) continue;
    sock.emit('self:tick', {
      lat: round(user.lat),
      lng: round(user.lng),
      area: user.area,
      cityId: user.cityId,
      cityName: user.cityName,
      mode: user.mode,
      accuracy: user.accuracy ?? null,
      lastSeen: user.lastSeen,
    });
  }
}

setInterval(tick, TICK_MS);

/* ------------------------------------------------------------------ */
/*  Boot                                                               */
/* ------------------------------------------------------------------ */

httpServer.listen(PORT, () => {
  console.log(`[JanGan] API + realtime server running on http://localhost:${PORT} (${bots.length} demo public IDs, ${circles.size} circles)`);
});
