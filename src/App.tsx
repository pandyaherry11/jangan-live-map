import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Header from './components/Header';
import Onboarding from './components/Onboarding';
import MapSidebar from './components/MapSidebar';
import CircleSidebar from './components/CircleSidebar';
import CensusDashboard from './components/CensusDashboard';
import MapView from './components/MapView';
import { Toasts } from './components/ui';
import { emitAck, socket } from './lib/socket';
import { copyText } from './lib/format';
import { buildLocalDemo, buildStats, stepBots, stepMembers, type DemoBot, type DemoMember } from './lib/localDemo';
import type {
  AckResult,
  CircleDetail,
  CircleMember,
  CircleTick,
  InitState,
  JoinAck,
  JoinInput,
  MapFocus,
  NotificationItem,
  PublicMarker,
  PublicTick,
  ResumeAck,
  SelfTick,
  SelfUser,
  Session,
  Stats,
  StatusInfo,
  TabId,
  ToastInput,
  ToastItem,
} from './types';

const SESSION_KEY = 'jangan.session.v1';
const MAX_NOTIFS = 24;

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    if (parsed && typeof parsed.userId === 'string' && typeof parsed.token === 'string') return parsed;
  } catch {
    /* ignore */
  }
  return null;
}

function writeSession(session: Session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

function getInviteFromUrl(): string {
  try {
    const url = new URL(window.location.href);
    return (url.searchParams.get('join') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  } catch {
    return '';
  }
}

function clearInviteFromUrl() {
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('join')) return;
    url.searchParams.delete('join');
    window.history.replaceState({}, '', url.toString());
  } catch {
    /* ignore */
  }
}

function mergeMemberTick(member: CircleMember, tick: CircleTick['members'][number]): CircleMember {
  return {
    ...member,
    lat: tick.lat,
    lng: tick.lng,
    area: tick.area,
    cityName: tick.cityName,
    status: tick.status,
    lastSeen: tick.lastSeen,
    accuracy: tick.accuracy ?? member.accuracy,
    online: true,
    sharing: true,
  };
}

export default function App() {
  const [booting, setBooting] = useState(true);
  const [self, setSelf] = useState<SelfUser | null>(null);
  const [cities, setCities] = useState<InitState['cities']>([]);
  const [statuses, setStatuses] = useState<StatusInfo[]>([]);
  const [publicBots, setPublicBots] = useState<PublicMarker[]>([]);
  const [publicUsers, setPublicUsers] = useState<PublicMarker[]>([]);
  const [circles, setCircles] = useState<CircleDetail[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [tab, setTab] = useState<TabId>('map');
  const [selectedCityId, setSelectedCityId] = useState<string>('bharat');
  const [selectedCircleId, setSelectedCircleId] = useState<string | null>(null);
  const [activePublicId, setActivePublicId] = useState<string | null>(null);
  const [activeMemberId, setActiveMemberId] = useState<string | null>(null);
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [conn, setConn] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');

  const selfRef = useRef<SelfUser | null>(null);
  const circlesRef = useRef<CircleDetail[]>([]);
  const selectedCircleIdRef = useRef<string | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const toastSeq = useRef(0);
  const focusSeq = useRef(0);
  const [initialInvite] = useState(getInviteFromUrl);
  const demoModeRef = useRef(false);
  const demoBotsRef = useRef<DemoBot[]>([]);
  const demoMembersRef = useRef<DemoMember[]>([]);

  useEffect(() => { selfRef.current = self; }, [self]);
  useEffect(() => { circlesRef.current = circles; }, [circles]);
  useEffect(() => { selectedCircleIdRef.current = selectedCircleId; }, [selectedCircleId]);

  const pushToast = useCallback((input: ToastInput) => {
    const id = `t_${Date.now()}_${++toastSeq.current}`;
    const item: ToastItem = { id, ...input };
    setToasts((prev) => [...prev.slice(-3), item]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const applyState = useCallback((state: InitState) => {
    setSelf(state.self);
    setCities(state.cities);
    setStatuses(state.statuses);
    setPublicBots(state.bots);
    setPublicUsers(state.publicUsers);
    setCircles(state.circles);
    setStats(state.stats);
    // Default city focus: user's city on first load
    setSelectedCityId((prev) => (prev === 'bharat' || !prev ? state.self.cityId : prev));
    setSelectedCircleId((prev) => {
      if (prev && state.circles.some((c) => c.id === prev)) return prev;
      return state.circles[0]?.id ?? null;
    });
    // initial focus
    const userCity = state.cities.find((c) => c.id === state.self.cityId);
    if (userCity) {
      focusSeq.current += 1;
      setFocus({ type: 'city', cityId: userCity.id, nonce: focusSeq.current });
    }
  }, []);

  // Boot: try to resume session
  useEffect(() => {
    let cancelled = false;
    const session = readSession();
    if (!session) {
      setBooting(false);
      return;
    }

    socket.connect();
    const onConnect = async () => {
      try {
        const res = await emitAck<ResumeAck>('session:resume', session, 10000);
        if (cancelled) return;
        if (res.ok && res.state) {
          applyState(res.state);
          setBooting(false);
          setConn('connected');
          // if invite in URL, try to join it after resume
          const code = getInviteFromUrl();
          if (code) {
            const joinRes = await emitAck<AckResult>('circle:join', { code }, 8000).catch(() => null);
            if (joinRes?.ok && joinRes.circleId) {
              setSelectedCircleId(joinRes.circleId);
              setTab('circle');
              pushToast({ kind: 'success', title: 'Circle join ho gaya', body: `Code ${code} se aap circle mein jud gaye.` });
              clearInviteFromUrl();
            }
          }
        } else {
          clearSession();
          setBooting(false);
          setConn('connected');
        }
      } catch {
        if (!cancelled) {
          // keep session, allow retry on next connect
          setBooting(false);
          setConn(socket.connected ? 'connected' : 'disconnected');
        }
      }
    };

    if (socket.connected) void onConnect();
    else socket.once('connect', () => { void onConnect(); });

    return () => {
      cancelled = true;
      socket.off('connect', onConnect as never);
    };
  }, [applyState, pushToast]);

  // Socket event wiring (after boot)
  useEffect(() => {
    const onConnect = () => { if (!demoModeRef.current) setConn('connected'); };
    const onDisconnect = () => { if (!demoModeRef.current) setConn('disconnected'); };
    const onConnectError = () => { if (!demoModeRef.current) setConn('disconnected'); };

    const onPublicTick = (payload: PublicTick) => {
      setPublicBots(payload.bots || []);
      setPublicUsers(payload.users || []);
      if (payload.stats) setStats(payload.stats);
    };

    const onCirclesUpdate = (payload: { circles: CircleDetail[] }) => {
      const next = payload.circles || [];
      setCircles(next);
      setSelectedCircleId((prev) => {
        if (prev && next.some((c) => c.id === prev)) return prev;
        return next[0]?.id ?? null;
      });
    };

    const onCircleTick = (payload: CircleTick) => {
      if (!payload || !payload.circleId) return;
      setCircles((prev) =>
        prev.map((c) => {
          if (c.id !== payload.circleId) return c;
          const byId = new Map(payload.members.map((m) => [m.id, m]));
          let changed = false;
          const members = c.members.map((m) => {
            const t = byId.get(m.id);
            if (!t) return m;
            changed = true;
            return mergeMemberTick(m, t);
          });
          return changed ? { ...c, members } : c;
        }),
      );
    };

    const onSelfTick = (payload: SelfTick) => {
      setSelf((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          lat: payload.lat,
          lng: payload.lng,
          area: payload.area,
          cityId: payload.cityId,
          cityName: payload.cityName,
          mode: payload.mode,
          accuracy: payload.accuracy ?? prev.accuracy,
          lastSeen: payload.lastSeen,
        };
      });
    };

    const onNotify = (n: NotificationItem) => {
      const item: NotificationItem = { ...n, read: false };
      setNotifications((prev) => [item, ...prev].slice(0, MAX_NOTIFS));
      setUnread((u) => u + 1);
      pushToast({
        kind: n.kind === 'reply' ? 'reply' : 'ping',
        title: n.title,
        body: n.body,
      });
      // also append to local circle events view by refetching is overkill; server pushes circles:update for feed
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('public:tick', onPublicTick);
    socket.on('circles:update', onCirclesUpdate);
    socket.on('circle:tick', onCircleTick);
    socket.on('self:tick', onSelfTick);
    socket.on('notify', onNotify);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('public:tick', onPublicTick);
      socket.off('circles:update', onCirclesUpdate);
      socket.off('circle:tick', onCircleTick);
      socket.off('self:tick', onSelfTick);
      socket.off('notify', onNotify);
    };
  }, [pushToast]);

  // Join handler
  const handleJoin = useCallback(async (input: JoinInput): Promise<JoinAck> => {
    // Try realtime server first. If unavailable (static hosting / no backend), fall back to local demo mode.
    try {
      if (!socket.connected) socket.connect();
      const res = await emitAck<JoinAck>('user:join', input, 8000);
      if (!res.ok || !res.state || !res.session) {
        throw new Error(res.error || 'Join nahi ho paya.');
      }
      writeSession(res.session);
      applyState(res.state);
      if (res.joinedCircleId) {
        setSelectedCircleId(res.joinedCircleId);
        setTab('circle');
        pushToast({ kind: 'success', title: 'Circle join ho gaya', body: `Aap invite code se circle mein jud gaye.` });
        clearInviteFromUrl();
      } else if (input.inviteCode && res.inviteCodeValid === false) {
        pushToast({ kind: 'info', title: 'Invite code match nahi hua', body: 'Aap map par join ho gaye hain. Sahi code se circle join kar sakte hain.' });
      } else {
        pushToast({ kind: 'success', title: 'JanGan par swagat hai!', body: 'Aapka anonymous public ID live map par dikh raha hai.' });
      }
      return res;
    } catch {
      // Local demo fallback (works on static Netlify deploy without backend)
      const name = (input.name || 'Guest').trim() || 'Guest';
      const { state, bots, circleMembers } = buildLocalDemo(name, input.cityId || 'delhi', input.inviteCode);
      demoModeRef.current = true;
      demoBotsRef.current = bots;
      demoMembersRef.current = circleMembers;
      socket.disconnect();
      applyState(state);
      setConn('connected');
      pushToast({ kind: 'info', title: 'Demo mode', body: 'Backend connect nahi hua, isliye local demo mode chal raha hai. Live multi-user ke liye backend URL chahiye.' });
      clearInviteFromUrl();
      return { ok: true, session: { userId: state.self.id, token: 'local' }, state, joinedCircleId: state.circles[0]?.id ?? null, inviteCodeValid: true };
    }
  }, [applyState, pushToast]);

  // Actions
  const handlePickCity = useCallback((cityId: string) => {
    setSelectedCityId(cityId);
    focusSeq.current += 1;
    if (cityId === 'bharat') setFocus({ type: 'bharat', nonce: focusSeq.current });
    else setFocus({ type: 'city', cityId, nonce: focusSeq.current });
    setActivePublicId(null);
  }, []);

  const handleFocusPublicMarker = useCallback((marker: PublicMarker) => {
    setActivePublicId(marker.id);
    setActiveMemberId(null);
    focusSeq.current += 1;
    setFocus({ type: 'member', kind: 'public', memberId: marker.id, lat: marker.lat, lng: marker.lng, nonce: focusSeq.current });
  }, []);

  const handleFocusMember = useCallback((member: CircleMember) => {
    if (member.lat == null || member.lng == null) return;
    setActiveMemberId(member.id);
    setActivePublicId(null);
    focusSeq.current += 1;
    setFocus({ type: 'member', kind: 'circle', memberId: member.id, lat: member.lat, lng: member.lng, nonce: focusSeq.current });
    setTab('circle');
  }, []);

  const handleFocusSelf = useCallback(() => {
    const me = selfRef.current;
    if (!me) return;
    setActiveMemberId(me.id);
    setActivePublicId(null);
    focusSeq.current += 1;
    setFocus({ type: 'self', nonce: focusSeq.current });
  }, []);

  const handleChangeStatus = useCallback(async (statusId: string) => {
    const prev = selfRef.current?.status;
    setSelf((s) => (s ? { ...s, status: statusId } : s));
    if (demoModeRef.current) {
      const st = statuses.find((x) => x.id === statusId);
      setCircles((cs) => cs.map(c => ({ ...c, members: c.members.map(m => m.isSelf ? { ...m, status: statusId } : m) })));
      pushToast({ kind: 'success', title: 'Status update ho gaya', body: st ? `${st.emoji} ${st.label}` : undefined });
      return;
    }
    try {
      const res = await emitAck<AckResult>('status:update', { status: statusId }, 8000);
      if (!res.ok) throw new Error(res.error || 'Status update nahi hua.');
      const st = statuses.find((x) => x.id === statusId);
      pushToast({ kind: 'success', title: 'Status update ho gaya', body: st ? `${st.emoji} ${st.label}` : undefined });
    } catch (err) {
      setSelf((s) => (s ? { ...s, status: prev ?? s.status } : s));
      pushToast({ kind: 'error', title: 'Status update nahi hua', body: err instanceof Error ? err.message : 'Dobara try karein.' });
    }
  }, [pushToast, statuses]);

  const handleToggleSharing = useCallback(async () => {
    const current = selfRef.current;
    if (!current) return;
    const next = !current.sharing;
    setSelf((s) => (s ? { ...s, sharing: next } : s));
    if (demoModeRef.current) {
      pushToast({ kind: next ? 'success' : 'info', title: next ? 'Location sharing on ho gayi' : 'Location sharing pause ho gayi', body: next ? 'Demo mode: aapki location circle mein dikh rahi hai.' : 'Demo mode: sharing pause.' });
      return;
    }
    try {
      const res = await emitAck<AckResult>('location:share', { sharing: next }, 8000);
      if (!res.ok) throw new Error(res.error || 'Sharing update nahi hui.');
      pushToast({
        kind: next ? 'success' : 'info',
        title: next ? 'Location sharing on ho gayi' : 'Location sharing pause ho gayi',
        body: next ? 'Aapke circle members ab aapko live dekh sakte hain.' : 'Ab aap public ya circle map par live nahi dikhenge.',
      });
      if (!next && watchIdRef.current != null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    } catch (err) {
      setSelf((s) => (s ? { ...s, sharing: current.sharing } : s));
      pushToast({ kind: 'error', title: 'Sharing update nahi hui', body: err instanceof Error ? err.message : 'Dobara try karein.' });
    }
  }, [pushToast]);

  const handleEnableGps = useCallback(() => {
    const me = selfRef.current;
    if (!me) return;
    if (!('geolocation' in navigator)) {
      pushToast({ kind: 'error', title: 'GPS available nahi hai', body: 'Aapke browser mein location support nahi mila.' });
      return;
    }
    if (me.mode === 'gps') {
      pushToast({ kind: 'info', title: 'GPS pehle se live hai', body: 'Aapki real location circle members ko dikh rahi hai.' });
      return;
    }
    setGpsBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsBusy(false);
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const accuracy = Math.round(pos.coords.accuracy);
        socket.emit('location:update', { lat, lng, accuracy });
        setSelf((s) => (s ? { ...s, lat, lng, accuracy, mode: 'gps' } : s));
        focusSeq.current += 1;
        setFocus({ type: 'member', kind: 'circle', memberId: me.id, lat, lng, nonce: focusSeq.current });
        pushToast({ kind: 'success', title: 'GPS live ho gaya', body: `Aapki real location ab circle members ko dikhegi (±${accuracy}m).` });

        if (watchIdRef.current != null) navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = navigator.geolocation.watchPosition(
          (p) => {
            const la = p.coords.latitude;
            const ln = p.coords.longitude;
            const ac = Math.round(p.coords.accuracy);
            socket.emit('location:update', { lat: la, lng: ln, accuracy: ac });
            setSelf((s) => (s ? { ...s, lat: la, lng: ln, accuracy: ac, mode: 'gps' } : s));
          },
          () => {
            /* silent watch errors; user already got initial success */
          },
          { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 },
        );
      },
      (err) => {
        setGpsBusy(false);
        const msg =
          err.code === err.PERMISSION_DENIED
            ? 'Location permission deny ho gayi. Browser settings se allow karein.'
            : err.code === err.TIMEOUT
              ? 'GPS signal nahi mila. Thodi der baad try karein.'
              : 'Location nahi mil payi. Dobara try karein.';
        pushToast({ kind: 'error', title: 'GPS on nahi ho paya', body: msg });
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 },
    );
  }, [pushToast]);

  const handlePing = useCallback(async (circleId: string, targetId?: string): Promise<AckResult> => {
    if (demoModeRef.current) {
      pushToast({ kind: 'ping', title: targetId ? 'Ping bhej diya gaya' : 'Sabko ping bhej diya gaya', body: 'Demo mode: ping simulate hua.' });
      setCircles((cs) => cs.map(c => c.id===circleId ? { ...c, events: [{ id:`e_${Date.now()}`, type:'ping', text:`${selfRef.current?.name ?? 'Aap'} ne ping kiya 👋`, at:Date.now() }, ...c.events].slice(0,12) } : c));
      return { ok: true, sentTo: 1 };
    }
    const res = await emitAck<AckResult>('circle:ping', { circleId, targetId }, 9000);
    if (res.ok) {
      if (targetId) pushToast({ kind: 'ping', title: 'Ping bhej diya gaya', body: 'Member ko notification mil jayega.' });
      else pushToast({ kind: 'ping', title: 'Sabko ping bhej diya gaya', body: `${res.sentTo ?? ''} members ko notification gaya.`.trim() });
    }
    return res;
  }, [pushToast]);

  const handleCreateCircle = useCallback(async (name: string, emoji: string): Promise<AckResult> => {
    if (demoModeRef.current) {
      const id = `c_${Date.now()}`;
      const code = Math.random().toString(36).slice(2,8).toUpperCase();
      const me = selfRef.current;
      const circle: CircleDetail = { id, code, name, emoji, ownerId: me?.id ?? 'u_self', isOwner:true, isSeed:false, createdAt:Date.now(), members: me ? [{ id:me.id, publicId:me.publicId, name:me.name, initials:me.initials, color:me.color, status:me.status, area:me.area, cityName:me.cityName, lat:me.lat, lng:me.lng, sharing:me.sharing, online:true, lastSeen:Date.now(), isSelf:true, isBot:false, accuracy:me.accuracy }] : [], events:[{id:`e_${Date.now()}`, type:'create', text:`${me?.name ?? 'Aap'} ne "${name}" circle banaya ✨`, at:Date.now()}] };
      setCircles((cs)=>[...cs, circle]); setSelectedCircleId(id); setTab('circle');
      pushToast({ kind: 'success', title: 'Circle ban gaya', body: `Code: ${code} (demo mode)` });
      return { ok:true, circleId:id, code };
    }
    const res = await emitAck<AckResult>('circle:create', { name, emoji }, 10000);
    if (res.ok && res.circleId) {
      setSelectedCircleId(res.circleId);
      setTab('circle');
      pushToast({ kind: 'success', title: 'Circle ban gaya', body: `Code: ${res.code} — share karke logon ko jodein.` });
    }
    return res;
  }, [pushToast]);

  const handleJoinCircle = useCallback(async (code: string): Promise<AckResult> => {
    if (demoModeRef.current) {
      pushToast({ kind: 'info', title: 'Demo mode', body: 'Live circle join ke liye backend chahiye. Is demo mein local circle uplabdh hai.' });
      return { ok: false, error: 'Demo mode mein live join uplabdh nahi hai. Local circle use karein.' };
    }
    const res = await emitAck<AckResult>('circle:join', { code }, 10000);
    if (res.ok && res.circleId) {
      setSelectedCircleId(res.circleId);
      setTab('circle');
      pushToast({
        kind: 'success',
        title: res.alreadyMember ? 'Aap pehle se is circle mein hain' : 'Circle join ho gaya',
        body: res.alreadyMember ? undefined : `Code ${code} se join ho gaye.`,
      });
    }
    return res;
  }, [pushToast]);

  const shareTextForCircle = useCallback((circle: CircleDetail) => {
    const url = new URL(window.location.href);
    url.searchParams.set('join', circle.code);
    const link = url.toString();
    return {
      title: `JanGan circle: ${circle.name}`,
      text: `JanGan par mere circle "${circle.name}" mein join karo. Code: ${circle.code}. Is link se seedha join ho jaoge:`,
      url: link,
      link,
    };
  }, []);

  const handleShareCircle = useCallback(async (circle: CircleDetail) => {
    const { title, text, url, link } = shareTextForCircle(circle);
    if (navigator.share) {
      try {
        await navigator.share({ title, text: `${text}\n${url}` });
        pushToast({ kind: 'success', title: 'Invite share ho gaya', body: `${circle.code} code share kiya gaya.` });
        return;
      } catch (err) {
        // User cancelled share - ignore; otherwise fall back to copy
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    const ok = await copyText(link);
    pushToast(
      ok
        ? { kind: 'success', title: 'Invite link copy ho gaya', body: `${circle.name} · code ${circle.code}` }
        : { kind: 'info', title: 'Invite code', body: `${circle.code} — is code ko share karein.` },
    );
  }, [pushToast, shareTextForCircle]);

  const handleShareApp = useCallback(async () => {
    const selected = circles.find((c) => c.id === selectedCircleId) ?? circles[0] ?? null;
    if (tab === 'circle' && selected) {
      await handleShareCircle(selected);
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete('join');
    const link = url.toString();
    const text = 'JanGan — live population map aur apne circle ke saath location sharing. Dekho kaun kahan hai:';
    if (navigator.share) {
      try {
        await navigator.share({ title: 'JanGan — Live Map', text: `${text}\n${link}` });
        pushToast({ kind: 'success', title: 'Link share ho gaya' });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    const ok = await copyText(link);
    pushToast(ok ? { kind: 'success', title: 'App link copy ho gaya' } : { kind: 'info', title: 'Link', body: link });
  }, [circles, handleShareCircle, pushToast, selectedCircleId, tab]);

  const handleNotificationClick = useCallback((n: NotificationItem) => {
    setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    if (n.circleId) {
      setSelectedCircleId(n.circleId);
      setTab('circle');
    }
  }, []);

  const handleMarkRead = useCallback(() => {
    setUnread(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const handleGoToCityFromCensus = useCallback((cityId: string) => {
    setTab('map');
    setSelectedCityId(cityId);
    focusSeq.current += 1;
    setFocus({ type: 'city', cityId, nonce: focusSeq.current });
  }, []);

  // Keep selected city valid
  useEffect(() => {
    if (selectedCityId === 'bharat') return;
    if (cities.length && !cities.some((c) => c.id === selectedCityId)) {
      setSelectedCityId(cities[0].id);
    }
  }, [cities, selectedCityId]);

  // Clean up GPS watch on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current != null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // Local demo simulation (for static hosting without backend)
  useEffect(() => {
    if (!demoModeRef.current || !self) return;
    const id = window.setInterval(() => {
      if (!demoModeRef.current) return;
      stepBots(demoBotsRef.current);
      stepMembers(demoMembersRef.current);
      setPublicBots(demoBotsRef.current.map(b => ({ id:b.id, pid:b.pid, lat:b.lat, lng:b.lng, status:b.status, cityId:b.cityId, cityName:b.cityName, area:b.area })));
      const me = selfRef.current;
      setCircles((cs) => cs.map(c => ({
        ...c,
        members: c.members.map(m => {
          if (m.isSelf && me) return { ...m, lat: me.lat, lng: me.lng, status: me.status, area: me.area, cityName: me.cityName, sharing: me.sharing, online: true, lastSeen: Date.now() };
          const dm = demoMembersRef.current.find(x => x.id === m.id);
          if (dm) return { ...m, lat: dm.lat, lng: dm.lng, status: dm.status, lastSeen: dm.lastSeen, area: dm.area, cityName: dm.cityName, sharing: true, online: true };
          return m;
        }),
      })));
      setStats(buildStats(demoBotsRef.current, 1));
    }, 1500);
    return () => window.clearInterval(id);
  }, [self]);

  const selectedCircle = useMemo(
    () => circles.find((c) => c.id === selectedCircleId) ?? circles[0] ?? null,
    [circles, selectedCircleId],
  );

  // Boot screen
  if (booting) {
    return (
      <div className="boot">
        <div className="boot-card">
          <div className="boot-mark">
            <span />
          </div>
          <h1>जनगण</h1>
          <p>Live map load ho raha hai…</p>
        </div>
      </div>
    );
  }

  // Onboarding
  if (!self || !stats) {
    return (
      <>
        <Onboarding initialInvite={initialInvite} onJoin={handleJoin} />
        <Toasts toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="app">
      <Header
        tab={tab}
        onTab={setTab}
        stats={stats}
        self={self}
        notifications={notifications}
        unread={unread}
        onMarkRead={handleMarkRead}
        onNotificationClick={handleNotificationClick}
        onShare={() => void handleShareApp()}
      />

      {conn !== 'connected' && (
        <div className={`conn-bar conn-${conn}`}>
          <span className="conn-dot" />
          {conn === 'connecting' ? 'Server se jud rahe hain…' : 'Connection toot gaya — dobara judne ki koshish ho rahi hai…'}
        </div>
      )}

      <main className={`workspace tab-${tab}`}>
        <div className={`map-panel${tab === 'census' ? ' is-hidden' : ''}`}>
          <MapView
            cities={cities}
            publicBots={publicBots}
            publicUsers={publicUsers}
            circles={circles}
            selectedCircleId={selectedCircle?.id ?? null}
            self={self}
            statuses={statuses}
            selectedCityId={selectedCityId}
            focus={focus}
            activePublicId={activePublicId}
            activeMemberId={activeMemberId}
            onPublicSelect={(id) => {
              const m = [...publicBots, ...publicUsers].find((x) => x.id === id);
              if (m) handleFocusPublicMarker(m);
            }}
            onMemberSelect={(_circleId, memberId) => {
              const circle = circles.find((c) => c.id === _circleId) ?? selectedCircle;
              const member = circle?.members.find((m) => m.id === memberId);
              if (member) handleFocusMember(member);
            }}
          />
        </div>

        <div className={`side-panel${tab === 'census' ? ' is-hidden' : ''}`}>
          {tab === 'map' ? (
            <MapSidebar
              self={self}
              statuses={statuses}
              cities={cities}
              stats={stats}
              publicBots={publicBots}
              publicUsers={publicUsers}
              selectedCityId={selectedCityId}
              activeMarkerId={activePublicId}
              gpsBusy={gpsBusy}
              onPickCity={handlePickCity}
              onFocusMarker={handleFocusPublicMarker}
              onChangeStatus={(s) => void handleChangeStatus(s)}
              onToggleSharing={() => void handleToggleSharing()}
              onEnableGps={handleEnableGps}
              pushToast={pushToast}
            />
          ) : (
            <CircleSidebar
              circles={circles}
              selectedCircleId={selectedCircle?.id ?? null}
              self={self}
              statuses={statuses}
              onSelectCircle={(id) => {
                setSelectedCircleId(id);
                setActiveMemberId(null);
              }}
              onPing={handlePing}
              onCreateCircle={handleCreateCircle}
              onJoinCircle={handleJoinCircle}
              onFocusMember={handleFocusMember}
              onFocusSelf={handleFocusSelf}
              onShareCircle={(c) => void handleShareCircle(c)}
              pushToast={pushToast}
            />
          )}
        </div>

        {tab === 'census' && stats && (
          <div className="census-panel">
            <CensusDashboard
              stats={stats}
              cities={cities}
              self={self}
              onGoToCity={handleGoToCityFromCensus}
            />
          </div>
        )}
      </main>

      <Toasts toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
