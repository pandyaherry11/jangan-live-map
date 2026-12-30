import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Copy,
  Hand,
  Loader2,
  LockKeyhole,
  MapPin,
  MessageCircleMore,
  Plus,
  Share2,
  ShieldCheck,
  Sparkles,
  Ticket,
  TriangleAlert,
  UserRoundPlus,
  UsersRound,
  Waves,
  X,
} from 'lucide-react';
import type {
  AckResult,
  CircleDetail,
  CircleEvent,
  CircleMember,
  SelfUser,
  StatusInfo,
  ToastInput,
} from '../types';
import { copyText, formatDistance, haversineKm, hexToRgba, relativeTime, statusOf } from '../lib/format';
import { DEMO_CIRCLES } from '../lib/cities';
import { useNow } from '../lib/hooks';
import { Avatar } from './ui';

interface Props {
  circles: CircleDetail[];
  selectedCircleId: string | null;
  self: SelfUser;
  statuses: StatusInfo[];
  onSelectCircle: (id: string) => void;
  onPing: (circleId: string, targetId?: string) => Promise<AckResult>;
  onCreateCircle: (name: string, emoji: string) => Promise<AckResult>;
  onJoinCircle: (code: string) => Promise<AckResult>;
  onFocusMember: (member: CircleMember) => void;
  onFocusSelf: () => void;
  onShareCircle: (circle: CircleDetail) => void;
  pushToast: (t: ToastInput) => void;
}

const CIRCLE_EMOJIS = ['👥', '👨‍👩‍👧‍👦', '🎉', '🏡', '🎓', '💼', '✈️', '❤️'];

function EventIcon({ type }: { type: CircleEvent['type'] }) {
  const common = { size: 14 };
  if (type === 'ping') return <Waves {...common} />;
  if (type === 'reply') return <MessageCircleMore {...common} />;
  if (type === 'join') return <UserRoundPlus {...common} />;
  if (type === 'create') return <Sparkles {...common} />;
  if (type === 'status') return <MapPin {...common} />;
  return <Bell {...common} />;
}

export default function CircleSidebar({
  circles,
  selectedCircleId,
  self,
  statuses,
  onSelectCircle,
  onPing,
  onCreateCircle,
  onJoinCircle,
  onFocusMember,
  onFocusSelf,
  onShareCircle,
  pushToast,
}: Props) {
  const now = useNow(4000);
  const [addOpen, setAddOpen] = useState(circles.length === 0);
  const [addMode, setAddMode] = useState<'create' | 'join'>('join');
  const [newName, setNewName] = useState('');
  const [newEmoji, setNewEmoji] = useState('👥');
  const [joinCode, setJoinCode] = useState('');
  const [addError, setAddError] = useState('');
  const [busyCreate, setBusyCreate] = useState(false);
  const [busyJoin, setBusyJoin] = useState(false);
  const [pingBusy, setPingBusy] = useState<string | null>(null);

  const selected = useMemo(
    () => circles.find((c) => c.id === selectedCircleId) ?? circles[0] ?? null,
    [circles, selectedCircleId],
  );

  useEffect(() => {
    setAddOpen(false);
    setAddError('');
  }, [selectedCircleId]);

  const showAdd = addOpen || circles.length === 0;

  function openAddPanel(mode: 'create' | 'join') {
    setAddMode(mode);
    setAddError('');
    setAddOpen(true);
  }

  async function handleCreate() {
    const name = newName.trim();
    if (name.length < 2) {
      setAddError('Circle ka naam kam se kam 2 akshar ka rakhein.');
      return;
    }
    setBusyCreate(true);
    setAddError('');
    try {
      const res = await onCreateCircle(name, newEmoji);
      if (!res.ok) {
        setAddError(res.error ?? 'Circle nahi ban paya.');
        return;
      }
      setNewName('');
      setNewEmoji('👥');
      setAddOpen(false);
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Circle nahi ban paya.');
    } finally {
      setBusyCreate(false);
    }
  }

  async function handleJoin(codeArg?: string) {
    const code = (codeArg ?? joinCode).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
    if (!code) {
      setAddError('Circle ka invite code daalein.');
      return;
    }
    setJoinCode(code);
    setBusyJoin(true);
    setAddError('');
    try {
      const res = await onJoinCircle(code);
      if (!res.ok) {
        setAddError(res.error ?? 'Code galat lag raha hai.');
        return;
      }
      setJoinCode('');
      setAddOpen(false);
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Join nahi ho paya.');
    } finally {
      setBusyJoin(false);
    }
  }

  async function handlePing(circle: CircleDetail, targetId?: string) {
    const key = targetId ?? 'all';
    if (pingBusy) return;
    setPingBusy(key);
    try {
      const res = await onPing(circle.id, targetId);
      if (!res.ok) {
        pushToast({ kind: 'error', title: 'Ping nahi gaya', body: res.error ?? 'Dobara koshish karein.' });
      }
    } catch (err) {
      pushToast({
        kind: 'error',
        title: 'Ping nahi gaya',
        body: err instanceof Error ? err.message : 'Connection check karein.',
      });
    } finally {
      setPingBusy(null);
    }
  }

  async function copyCode(circle: CircleDetail) {
    const ok = await copyText(circle.code);
    pushToast(
      ok
        ? { kind: 'success', title: 'Circle code copy ho gaya', body: `${circle.code} — invite link share karke logon ko jodein.` }
        : { kind: 'info', title: 'Circle code', body: circle.code },
    );
  }

  function memberSubtitle(m: CircleMember, circle: CircleDetail): string {
    if (!m.online) return `Offline · last seen ${relativeTime(m.lastSeen, now)}`;
    if (!m.sharing) return 'Location paused — sharing band hai';
    let base = `${m.area}, ${m.cityName}`;
    if (m.isSelf) return `${base} · aapki exact location`;
    if (Number.isFinite(self.lat) && m.lat != null && m.lng != null) {
      const km = haversineKm(self.lat, self.lng, m.lat, m.lng);
      base += ` · ${formatDistance(km)} door`;
    }
    if (m.accuracy) base += ` · ±${m.accuracy}m`;
    void circle;
    return base;
  }

  const addPanel = showAdd && (
    <div className="circle-add-card">
      {circles.length > 0 && (
        <button type="button" className="add-close" onClick={() => setAddOpen(false)} aria-label="Band karein">
          <X size={16} />
        </button>
      )}
      <div className="add-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={addMode === 'create'}
          className={addMode === 'create' ? 'is-active' : ''}
          onClick={() => {
            setAddMode('create');
            setAddError('');
          }}
        >
          <Plus size={15} /> Naya circle
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={addMode === 'join'}
          className={addMode === 'join' ? 'is-active' : ''}
          onClick={() => {
            setAddMode('join');
            setAddError('');
          }}
        >
          <Ticket size={15} /> Code se join
        </button>
      </div>

      {addError && (
        <div className="mini-error" role="alert">
          <TriangleAlert size={14} />
          <span>{addError}</span>
        </div>
      )}

      {addMode === 'create' ? (
        <div className="add-form">
          <span className="add-label">Circle ke liye ek emoji</span>
          <div className="emoji-row">
            {CIRCLE_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                className={`emoji-opt${newEmoji === em ? ' is-active' : ''}`}
                onClick={() => setNewEmoji(em)}
                aria-label={`Emoji ${em}`}
                aria-pressed={newEmoji === em}
              >
                {em}
              </button>
            ))}
          </div>
          <label className="field compact">
            <span className="field-label">Circle ka naam</span>
            <div className="input-wrap">
              <UsersRound size={16} />
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleCreate();
                }}
                placeholder="Jaise Ghar Wale, College Friends"
                maxLength={30}
              />
            </div>
          </label>
          <button type="button" className="btn btn-primary btn-sm add-submit" onClick={() => void handleCreate()} disabled={busyCreate || busyJoin}>
            {busyCreate ? <Loader2 size={15} className="spin" /> : <Plus size={15} />}
            Circle banayein
          </button>
        </div>
      ) : (
        <div className="add-form">
          <label className="field compact">
            <span className="field-label">Invite code</span>
            <div className="input-wrap code-input">
              <Ticket size={16} />
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleJoin();
                }}
                placeholder="JAISE PARIVAR"
                autoCapitalize="characters"
                spellCheck={false}
              />
            </div>
          </label>
          <div className="demo-code-row">
            <span>Demo code:</span>
            {DEMO_CIRCLES.map((c) => (
              <button
                key={c.code}
                type="button"
                className={`code-chip${joinCode === c.code ? ' is-on' : ''}`}
                onClick={() => {
                  setJoinCode(c.code);
                  setAddError('');
                }}
              >
                {c.emoji} {c.code}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-primary btn-sm add-submit" onClick={() => void handleJoin()} disabled={busyJoin || busyCreate}>
            {busyJoin ? <Loader2 size={15} className="spin" /> : <UserRoundPlus size={15} />}
            Circle mein join karein
          </button>
        </div>
      )}
    </div>
  );

  if (!selected) {
    return (
      <aside className="sidebar circle-sidebar" aria-label="Mere circle">
        <div className="circle-empty">
          <span className="ce-icon">
            <UsersRound size={26} />
          </span>
          <h2>Apne logon ka circle banayein</h2>
          <p>
            Code ya link share karein. Join karte hi har member ki exact live location, status aur pings sirf aapke
            circle mein dikhenge.
          </p>
          <div className="ce-points">
            <span>
              <i>1</i> Circle banayein ya demo code se join karein
            </span>
            <span>
              <i>2</i> Invite link WhatsApp par share karein
            </span>
            <span>
              <i>3</i> Map par dekhein kaun kahan hai, kya kar raha hai
            </span>
          </div>
        </div>
        {addPanel}
        <div className="side-privacy">
          <span className="side-privacy-icon">
            <ShieldCheck size={17} />
          </span>
          <p>
            <b>Sirf circle wale.</b> Exact location sirf joined members ko dikhti hai. Public map par aapka anonymous
            ID aur approx location rehti hai.
          </p>
        </div>
      </aside>
    );
  }

  const others = selected.members.filter((m) => !m.isSelf);
  const visibleCount = selected.members.filter((m) => m.online && m.sharing).length;
  const sortedMembers = [...selected.members].sort((a, b) => Number(b.isSelf) - Number(a.isSelf));

  return (
    <aside className="sidebar circle-sidebar" aria-label="Mere circle">
      <div className="circle-pills-wrap">
        <div className="circle-pills" role="tablist" aria-label="Aapke circles">
          {circles.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={c.id === selected.id}
              className={`circle-pill${c.id === selected.id ? ' is-active' : ''}`}
              onClick={() => onSelectCircle(c.id)}
            >
              <span className="circle-pill-emoji">{c.emoji}</span>
              <span className="circle-pill-copy">
                <b>{c.name}</b>
                <small>
                  {c.members.length} members{c.isSeed ? ' · demo' : ''}
                </small>
              </span>
            </button>
          ))}
          <button
            type="button"
            className={`circle-pill circle-pill-add${showAdd ? ' is-active' : ''}`}
            onClick={() => {
              if (showAdd && circles.length > 0) setAddOpen(false);
              else openAddPanel('join');
            }}
            title="Naya circle banayein ya code se join karein"
          >
            <span className="circle-pill-add-icon">{showAdd && circles.length > 0 ? <X size={17} /> : <Plus size={17} />}</span>
            <span className="circle-pill-copy">
              <b>{showAdd && circles.length > 0 ? 'Band karein' : 'Naya / Join'}</b>
              <small>circle</small>
            </span>
          </button>
        </div>
      </div>

      {addPanel}

      <div className="circle-head-card">
        <div className="ch-top">
          <span className="ch-emoji">{selected.emoji}</span>
          <div className="ch-title">
            <h2>{selected.name}</h2>
            <div className="ch-meta">
              <button type="button" className="ch-code" onClick={() => void copyCode(selected)} title="Circle code copy karein">
                Code: <b>{selected.code}</b>
                <Copy size={12} />
              </button>
              <span className="ch-dot">·</span>
              <span>{selected.members.length} members</span>
            </div>
          </div>
        </div>

        {selected.isSeed && (
          <div className="seed-note">
            <Sparkles size={13} />
            <span>Demo circle — members simulated hain. Aap bhi ismein jud sakte hain.</span>
          </div>
        )}

        <div className="ch-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onShareCircle(selected)}>
            <Share2 size={15} /> Share invite
          </button>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            disabled={pingBusy === 'all' || others.length === 0}
            onClick={() => void handlePing(selected)}
            title={others.length === 0 ? 'Pehle kisi ko invite karein' : 'Circle ke sabhi members ko ping karein'}
          >
            {pingBusy === 'all' ? <Loader2 size={15} className="spin" /> : <Waves size={15} />}
            Sabko ping
          </button>
        </div>

        <div className="ch-stats">
          <span>
            <i className="dot-live" /> {visibleCount} ki live location on
          </span>
          <span>
            <LockKeyhole size={12} /> exact sirf circle ko
          </span>
        </div>
      </div>

      <section className="side-section members-section" aria-label="Circle members">
        <div className="section-head">
          <h3>Circle ke log</h3>
          <span className="section-hint">{others.length + 1} members · tap to locate</span>
        </div>

        <div className="member-list">
          {sortedMembers.map((m) => {
            const st = statusOf(statuses, m.status);
            const canLocate = m.isSelf || (m.online && m.sharing && m.lat != null && m.lng != null);
            const isOwner = m.id === selected.ownerId;
            return (
              <div key={m.id} className={`member-card${canLocate ? '' : ' is-offline'}`}>
                <button
                  type="button"
                  className="member-main"
                  onClick={() => {
                    if (m.isSelf) onFocusSelf();
                    else if (canLocate) onFocusMember(m);
                  }}
                  disabled={!canLocate}
                  title={canLocate ? 'Map par locate karein' : 'Abhi location available nahi hai'}
                >
                  <span className="member-av-wrap">
                    <Avatar initials={m.initials} color={m.color} size={42} online={m.online && m.sharing} />
                    <span className="member-status" style={{ background: hexToRgba(st.color, 0.18), color: st.color }}>
                      {st.emoji}
                    </span>
                  </span>
                  <span className="member-copy">
                    <span className="member-name-row">
                      <b>{m.name}</b>
                      {m.isSelf && <span className="tag tag-you">Aap</span>}
                      {isOwner && <span className="tag">Owner</span>}
                      {!m.online && <span className="tag tag-off">Offline</span>}
                      {m.online && !m.sharing && <span className="tag tag-paused">Paused</span>}
                    </span>
                    <span className="member-statusline">
                      <span className="member-emoji">{st.emoji}</span> {st.label}
                    </span>
                    <span className="member-sub">{memberSubtitle(m, selected)}</span>
                  </span>
                </button>
                {!m.isSelf && (
                  <button
                    type="button"
                    className="ping-btn"
                    onClick={() => void handlePing(selected, m.id)}
                    disabled={pingBusy !== null}
                    title={`${m.name} ko ping karein`}
                  >
                    {pingBusy === m.id ? <Loader2 size={14} className="spin" /> : <Hand size={14} />}
                    <span>Ping</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="events-card" aria-label="Circle feed">
        <div className="events-head">
          <h3>Circle feed</h3>
          <span className="events-live">
            <i /> live
          </span>
        </div>
        {selected.events.length === 0 ? (
          <p className="events-empty">Abhi koi activity nahi. Sabko ping karke shuru karein 👋</p>
        ) : (
          <div className="events-list">
            {selected.events.slice(0, 8).map((ev) => (
              <div className="event-row" key={ev.id}>
                <span className={`event-ic ev-${ev.type}`}>
                  <EventIcon type={ev.type} />
                </span>
                <div className="event-copy">
                  <p>{ev.text}</p>
                  <small>{relativeTime(ev.at, now)}</small>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="side-privacy">
        <span className="side-privacy-icon">
          <ShieldCheck size={17} />
        </span>
        <p>
          <b>Sirf circle wale.</b> Exact location aur status sirf is circle ke members ko dikhte hain. Public map par
          aapka anonymous ID aur approx location rehti hai.
        </p>
      </div>
    </aside>
  );
}
