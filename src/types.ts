export type TabId = 'map' | 'circle' | 'census';

export interface StatusInfo {
  id: string;
  label: string;
  emoji: string;
  color: string;
}

export interface Zone {
  name: string;
  lat: number;
  lng: number;
}

export interface City {
  id: string;
  name: string;
  hi: string;
  state: string;
  lat: number;
  lng: number;
  zoom: number;
  zones: Zone[];
}

export interface PublicMarker {
  id: string;
  pid: string;
  lat: number;
  lng: number;
  status: string;
  cityId: string;
  cityName: string;
  area: string;
}

export interface SelfUser {
  id: string;
  publicId: string;
  name: string;
  phoneMasked: string;
  cityId: string;
  cityName: string;
  area: string;
  lat: number;
  lng: number;
  status: string;
  mode: 'demo' | 'gps';
  accuracy: number | null;
  sharing: boolean;
  color: string;
  initials: string;
  createdAt: number;
}

export interface CircleEvent {
  id: string;
  type: 'ping' | 'reply' | 'join' | 'create' | 'status' | 'system' | string;
  text: string;
  at: number;
}

export interface CircleMember {
  id: string;
  publicId: string;
  name: string;
  initials: string;
  color: string;
  status: string;
  area: string;
  cityName: string;
  lat: number | null;
  lng: number | null;
  sharing: boolean;
  online: boolean;
  lastSeen: number | null;
  isSelf: boolean;
  isBot: boolean;
  accuracy: number | null;
}

export interface CircleDetail {
  id: string;
  code: string;
  name: string;
  emoji: string;
  ownerId: string;
  isOwner: boolean;
  isSeed: boolean;
  createdAt: number;
  members: CircleMember[];
  events: CircleEvent[];
}

export interface CityStat {
  id: string;
  name: string;
  hi: string;
  state: string;
  registered: number;
  live: number;
}

export interface Stats {
  registered: number;
  live: number;
  circles: number;
  pings: number;
  cities: CityStat[];
  zonesByCity: Record<string, Record<string, number>>;
  activity: number[];
  demoBots: number;
  realUsers: number;
  updatedAt: number;
}

export interface InitState {
  self: SelfUser;
  cities: City[];
  bots: PublicMarker[];
  publicUsers: PublicMarker[];
  circles: CircleDetail[];
  stats: Stats;
  statuses: StatusInfo[];
  tickMs: number;
  serverNow: number;
}

export interface Session {
  userId: string;
  token: string;
}

export interface JoinInput {
  name: string;
  phone: string;
  cityId: string;
  inviteCode?: string;
  guest?: boolean;
}

export interface JoinAck {
  ok: boolean;
  error?: string;
  session?: Session;
  state?: InitState;
  joinedCircleId?: string | null;
  inviteCodeValid?: boolean | null;
}

export interface ResumeAck {
  ok: boolean;
  error?: string;
  state?: InitState;
}

export interface PublicTick {
  bots: PublicMarker[];
  users: PublicMarker[];
  stats: Stats;
}

export interface CircleTickMember {
  id: string;
  lat: number;
  lng: number;
  area: string;
  cityName: string;
  status: string;
  lastSeen: number;
  accuracy?: number | null;
}

export interface CircleTick {
  circleId: string;
  members: CircleTickMember[];
  serverNow: number;
}

export interface SelfTick {
  lat: number;
  lng: number;
  area: string;
  cityId: string;
  cityName: string;
  mode: 'demo' | 'gps';
  accuracy: number | null;
  lastSeen: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  at: number;
  circleId?: string | null;
  kind?: string;
  read?: boolean;
}

export interface AckResult {
  ok: boolean;
  error?: string;
  circleId?: string;
  code?: string;
  alreadyMember?: boolean;
  sentTo?: number;
}

export type MapFocus =
  | { type: 'city'; cityId: string; nonce: number }
  | { type: 'bharat'; nonce: number }
  | { type: 'member'; kind: 'public' | 'circle'; memberId: string; lat: number | null; lng: number | null; nonce: number }
  | { type: 'self'; nonce: number };

export type ToastKind = 'success' | 'info' | 'error' | 'ping' | 'reply';

export interface ToastItem {
  id: string;
  kind: ToastKind;
  title: string;
  body?: string;
}

export type ToastInput = Omit<ToastItem, 'id'>;
