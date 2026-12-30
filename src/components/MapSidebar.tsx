import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Copy,
  Fingerprint,
  Globe2,
  Loader2,
  LocateFixed,
  LockKeyhole,
  Navigation,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  City,
  PublicMarker,
  SelfUser,
  Stats,
  StatusInfo,
  ToastInput,
} from '../types';
import { copyText, formatNumber, hexToRgba, statusOf } from '../lib/format';
import { Avatar } from './ui';

interface Props {
  self: SelfUser;
  statuses: StatusInfo[];
  cities: City[];
  stats: Stats;
  publicBots: PublicMarker[];
  publicUsers: PublicMarker[];
  selectedCityId: string;
  activeMarkerId: string | null;
  gpsBusy: boolean;
  onPickCity: (cityId: string) => void;
  onFocusMarker: (marker: PublicMarker) => void;
  onChangeStatus: (statusId: string) => void;
  onToggleSharing: () => void;
  onEnableGps: () => void;
  pushToast: (t: ToastInput) => void;
}

const MAX_ROWS = 48;

export default function MapSidebar({
  self,
  statuses,
  cities,
  stats,
  publicBots,
  publicUsers,
  selectedCityId,
  activeMarkerId,
  gpsBusy,
  onPickCity,
  onFocusMarker,
  onChangeStatus,
  onToggleSharing,
  onEnableGps,
  pushToast,
}: Props) {
  const [statusOpen, setStatusOpen] = useState(false);
  const [search, setSearch] = useState('');
  const chipsRef = useRef<HTMLDivElement>(null);
  const status = statusOf(statuses, self.status);

  const selectedCity = useMemo(() => cities.find((c) => c.id === selectedCityId), [cities, selectedCityId]);

  const all = useMemo(
    () => [...publicBots, ...publicUsers].filter((m) => m.id !== self.id),
    [publicBots, publicUsers, self.id],
  );

  const query = search.trim().toLowerCase();
  const filtered = useMemo(() => {
    let list: PublicMarker[];
    if (query) {
      list = all.filter((m) => {
        const st = statusOf(statuses, m.status);
        return (
          m.pid.toLowerCase().includes(query) ||
          m.area.toLowerCase().includes(query) ||
          m.cityName.toLowerCase().includes(query) ||
          st.label.toLowerCase().includes(query) ||
          st.emoji.includes(query)
        );
      });
    } else if (selectedCityId === 'bharat') {
      list = all;
    } else {
      list = all.filter((m) => m.cityId === selectedCityId);
    }
    return list.slice().sort((a, b) => a.pid.localeCompare(b.pid));
  }, [all, query, selectedCityId, statuses]);

  const shown = filtered.slice(0, MAX_ROWS);
  const extra = filtered.length - shown.length;

  useEffect(() => {
    const wrap = chipsRef.current;
    if (!wrap) return;
    const el = wrap.querySelector<HTMLElement>(`[data-city="${selectedCityId}"]`);
    if (el) wrap.scrollTo({ left: Math.max(0, el.offsetLeft - 12), behavior: 'smooth' });
  }, [selectedCityId]);

  async function copyPid() {
    const ok = await copyText(self.publicId);
    pushToast(
      ok
        ? { kind: 'success', title: 'Public ID copy ho gaya', body: `${self.publicId} — isse log aapko public map par pehchan sakte hain.` }
        : { kind: 'info', title: 'Copy nahi hua', body: `Aapka public ID: ${self.publicId}` },
    );
  }

  return (
    <aside className="sidebar map-sidebar" aria-label="Map controls and live public IDs">
      <div className={`self-card${statusOpen ? ' menu-open' : ''}`}>
        <div className="self-top">
          <Avatar initials={self.initials} color={self.color} size={46} online={self.sharing} />
          <div className="self-id">
            <span className="self-hi">Namaste,</span>
            <h2>{self.name}</h2>
            <div className="pid-row">
              <button type="button" className="pid-chip" onClick={() => void copyPid()} title="Public ID copy karein">
                <Fingerprint size={13} />
                {self.publicId}
                <Copy size={12} />
              </button>
            </div>
          </div>
        </div>
        <div className="self-phone">
          <LockKeyhole size={12} />
          {self.phoneMasked} · sirf aapko dikhta hai
        </div>

        <div className="self-controls">
          <div className="status-wrap">
            <button
              type="button"
              className={`status-btn${statusOpen ? ' is-open' : ''}`}
              onClick={() => setStatusOpen((v) => !v)}
              aria-expanded={statusOpen}
              aria-haspopup="listbox"
            >
              <span className="status-emoji" style={{ background: hexToRgba(status.color, 0.14) }}>
                {status.emoji}
              </span>
              <span className="status-label">{status.label}</span>
              <ChevronDown size={15} className="status-caret" />
            </button>

            {statusOpen && (
              <>
                <div className="pop-backdrop" onClick={() => setStatusOpen(false)} />
                <div className="status-menu" role="listbox" aria-label="Apna status chunein">
                  <span className="status-menu-title">Aap abhi kya kar rahe hain?</span>
                  <div className="status-grid">
                    {statuses.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        role="option"
                        aria-selected={s.id === self.status}
                        className={`status-opt${s.id === self.status ? ' is-active' : ''}`}
                        onClick={() => {
                          onChangeStatus(s.id);
                          setStatusOpen(false);
                        }}
                      >
                        <span style={{ background: hexToRgba(s.color, 0.14) }}>{s.emoji}</span>
                        {s.label}
                      </button>
                    ))}
                  </div>
                  <p className="status-menu-note">Yeh status aapke circle members ko turant dikh jata hai.</p>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            className={`gps-btn${self.mode === 'gps' ? ' is-live' : ''}`}
            onClick={onEnableGps}
            disabled={gpsBusy || self.mode === 'gps'}
            title={
              self.mode === 'gps'
                ? 'Aapki GPS live location circle members ko dikh rahi hai'
                : 'Browser ki real GPS location use karein'
            }
          >
            {gpsBusy ? (
              <Loader2 size={15} className="spin" />
            ) : self.mode === 'gps' ? (
              <Navigation size={15} />
            ) : (
              <LocateFixed size={15} />
            )}
            <span>
              {gpsBusy
                ? 'GPS dhoondh rahe…'
                : self.mode === 'gps'
                  ? `GPS live${self.accuracy ? ` ±${self.accuracy}m` : ''}`
                  : 'Live GPS on karein'}
            </span>
          </button>
        </div>

        <div className="share-row">
          <div className="share-row-copy">
            <b>Live location sharing</b>
            <span>
              {self.sharing
                ? self.mode === 'gps'
                  ? 'Exact GPS sirf aapke circle members ko dikh raha hai.'
                  : 'Demo location move ho rahi hai — exact sirf circle ko dikhti hai.'
                : 'Paused — ab aap kisi ko nahi dikh rahe.'}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={self.sharing}
            aria-label="Live location sharing"
            className={`switch${self.sharing ? ' is-on' : ''}`}
            onClick={onToggleSharing}
          >
            <span />
          </button>
        </div>
      </div>

      <section className="side-section city-section" aria-label="Sheher chunein">
        <div className="section-head">
          <h3>Sheher chunein</h3>
          <span className="section-hint">har dot live hai</span>
        </div>
        <div className="city-chips" ref={chipsRef}>
          <button
            type="button"
            data-city="bharat"
            className={`city-chip${selectedCityId === 'bharat' ? ' is-active' : ''}`}
            onClick={() => onPickCity('bharat')}
          >
            <Globe2 size={14} />
            <span>Bharat</span>
          </button>
          {cities.map((c) => {
            const live = stats.cities.find((x) => x.id === c.id)?.live ?? 0;
            return (
              <button
                key={c.id}
                type="button"
                data-city={c.id}
                className={`city-chip${selectedCityId === c.id ? ' is-active' : ''}`}
                onClick={() => onPickCity(c.id)}
                title={`${c.name} · ${c.state} — ${live} live public IDs`}
              >
                <i />
                <span>{c.name}</span>
                <b>{live}</b>
              </button>
            );
          })}
        </div>
      </section>

      <section className="side-section live-section" aria-label="Abhi map par">
        <div className="live-head">
          <div>
            <h3>Abhi map par</h3>
            <p>
              {query
                ? 'Search results'
                : selectedCity
                  ? `${selectedCity.name} · ${selectedCity.state}`
                  : 'Bharat bhar se, live'}
            </p>
          </div>
          <span className="live-count">
            <i />
            {filtered.length} IDs
          </span>
        </div>

        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Public ID ya area dhundein…"
            aria-label="Public ID ya area search karein"
          />
          {search && (
            <button type="button" className="search-clear" onClick={() => setSearch('')} aria-label="Search clear karein">
              <X size={14} />
            </button>
          )}
        </div>

        {shown.length === 0 ? (
          <div className="live-empty">
            <span>🔎</span>
            <b>Koi public ID nahi mila</b>
            <p>
              {query
                ? `"${search.trim()}" se koi ID, area ya status match nahi hua.`
                : 'Is shehar mein abhi koi live public ID nahi hai.'}
            </p>
            {query && (
              <button type="button" className="btn btn-soft btn-sm" onClick={() => setSearch('')}>
                Search clear karein
              </button>
            )}
          </div>
        ) : (
          <div className="live-list">
            {shown.map((m) => {
              const st = statusOf(statuses, m.status);
              return (
                <button
                  key={m.id}
                  type="button"
                  className={`live-row${activeMarkerId === m.id ? ' is-active' : ''}`}
                  onClick={() => onFocusMarker(m)}
                  title={`${st.label} · ${m.area}, ${m.cityName}`}
                >
                  <span className="live-emoji" style={{ background: hexToRgba(st.color, 0.14) }}>
                    {st.emoji}
                  </span>
                  <span className="live-copy">
                    <b>{m.pid}</b>
                    <small>
                      {m.area} · {m.cityName}
                    </small>
                  </span>
                  <span className="live-go">
                    <LocateFixed size={15} />
                  </span>
                </button>
              );
            })}
            {extra > 0 && (
              <p className="live-more">
                aur <b>{formatNumber(extra)}</b> IDs — search karke ya sheher chun kar dhoondein
              </p>
            )}
          </div>
        )}
      </section>

      <div className="side-privacy">
        <span className="side-privacy-icon">
          <ShieldCheck size={17} />
        </span>
        <p>
          <b>Privacy pehle.</b> Public map par sirf anonymous public ID aur ~1 km shifted approx location dikhti hai.
          Asli mobile number kabhi public nahi hota.
        </p>
      </div>
    </aside>
  );
}
