import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  ChevronDown,
  EyeOff,
  Fingerprint,
  LockKeyhole,
  MapPin,
  Radio,
  ShieldCheck,
  TrendingUp,
  UsersRound,
  Waves,
} from 'lucide-react';
import type { City, SelfUser, Stats } from '../types';
import { formatNumber, formatPercent, relativeTime } from '../lib/format';
import { useNow } from '../lib/hooks';

interface Props {
  stats: Stats;
  cities: City[];
  self: SelfUser;
  onGoToCity: (cityId: string) => void;
}

interface Pt {
  x: number;
  y: number;
}

function smoothPath(points: Pt[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export default function CensusDashboard({ stats, cities, self, onGoToCity }: Props) {
  const now = useNow(5000);
  const initialZoneCity = cities.some((c) => c.id === self.cityId) ? self.cityId : 'delhi';
  const [zoneCityId, setZoneCityId] = useState(initialZoneCity);
  const zoneCity = cities.find((c) => c.id === zoneCityId) ?? cities[0];

  const maxLive = Math.max(1, ...stats.cities.map((c) => c.live));
  const totalListedLive = Math.max(1, stats.cities.reduce((sum, c) => sum + c.live, 0));

  const zoneRows = useMemo(() => {
    if (!zoneCity) return [];
    const counts = stats.zonesByCity[zoneCity.id] ?? {};
    return zoneCity.zones
      .map((z) => ({ name: z.name, count: counts[z.name] ?? 0 }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [zoneCity, stats.zonesByCity]);
  const maxZone = Math.max(1, ...zoneRows.map((z) => z.count));

  const chart = useMemo(() => {
    const vals = stats.activity.length ? stats.activity : [stats.live];
    const W = 560;
    const H = 220;
    const padL = 14;
    const padR = 16;
    const padT = 20;
    const padB = 26;
    const minV = Math.min(...vals) - 5;
    const maxV = Math.max(...vals) + 6;
    const span = Math.max(1, maxV - minV);
    const pts: Pt[] = vals.map((v, i) => ({
      x: padL + (i * (W - padL - padR)) / Math.max(1, vals.length - 1),
      y: padT + (1 - (v - minV) / span) * (H - padT - padB),
    }));
    const line = smoothPath(pts);
    const area = `${line} L ${pts[pts.length - 1].x.toFixed(2)} ${H - padB} L ${pts[0].x.toFixed(2)} ${H - padB} Z`;
    const peak = Math.max(...vals);
    const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
    return { W, H, padB, pts, line, area, peak, avg, last: vals[vals.length - 1] };
  }, [stats.activity, stats.live]);

  const lastPt = chart.pts[chart.pts.length - 1];

  return (
    <main className="census">
      <div className="census-head">
        <div>
          <span className="census-eyebrow">
            <BarChart3 size={14} /> जनगणना · LIVE CENSUS
          </span>
          <h1>
            Bharat ka live naksha, <em>aankdon mein.</em>
          </h1>
          <p>
            Demo network ke public IDs, movement aur circle activity ka live snapshot — har 1.5 second mein
            update hota hai.
          </p>
        </div>
        <div className="census-head-right">
          <span className="census-live-pill">
            <i /> Live · {relativeTime(stats.updatedAt, now)} update
          </span>
        </div>
      </div>

      <div className="stat-grid">
        <article className="stat-card tone-ink">
          <div className="stat-top">
            <span className="stat-icon">
              <Fingerprint size={19} />
            </span>
            <span className="stat-label">Registered public IDs</span>
          </div>
          <div className="stat-value">{formatNumber(stats.registered)}</div>
          <div className="stat-sub">
            <b>{stats.demoBots}</b> demo + <b>{stats.realUsers}</b> real user{stats.realUsers === 1 ? '' : 's'} is
            session mein
          </div>
        </article>

        <article className="stat-card tone-teal">
          <div className="stat-top">
            <span className="stat-icon">
              <Radio size={19} />
            </span>
            <span className="stat-label">Abhi map par live</span>
          </div>
          <div className="stat-value">
            {formatNumber(stats.live)}
            <span className="stat-live-dot" />
          </div>
          <div className="stat-sub">Sharing on · public map par approx location ke saath</div>
        </article>

        <article className="stat-card tone-indigo">
          <div className="stat-top">
            <span className="stat-icon">
              <UsersRound size={19} />
            </span>
            <span className="stat-label">Active circles</span>
          </div>
          <div className="stat-value">{formatNumber(stats.circles)}</div>
          <div className="stat-sub">Family, friends aur naye invite-only circles</div>
        </article>

        <article className="stat-card tone-saffron">
          <div className="stat-top">
            <span className="stat-icon">
              <Waves size={19} />
            </span>
            <span className="stat-label">Circle pings</span>
          </div>
          <div className="stat-value">{formatNumber(stats.pings)}</div>
          <div className="stat-sub">Is session mein bheje gaye “kaun kahan hai?” pings</div>
        </article>
      </div>

      <div className="census-grid census-grid-main">
        <section className="c-card city-rank-card">
          <div className="c-card-head">
            <div>
              <span className="c-kicker">CITY-WISE LIVE POPULATION</span>
              <h2>Kis shehar mein kitne log live hain</h2>
              <p>Row par click karke us shehar ko map par dekhein.</p>
            </div>
            <span className="c-pill">
              <TrendingUp size={14} /> {formatNumber(stats.live)} live
            </span>
          </div>
          <div className="city-list">
            {stats.cities.map((c, i) => {
              const width = Math.max(4, Math.round((c.live / maxLive) * 100));
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`city-row${i < 3 ? ' is-top' : ''}`}
                  onClick={() => onGoToCity(c.id)}
                  title={`${c.name} ko map par dekhein`}
                >
                  <span className="city-rank">{String(i + 1).padStart(2, '0')}</span>
                  <span className="city-name">
                    <b>{c.name}</b>
                    <small>
                      {c.hi} · {c.state}
                    </small>
                  </span>
                  <span className="city-bar">
                    <i style={{ width: `${width}%` }} />
                  </span>
                  <span className="city-num">
                    <b>{c.live}</b>
                    <small>{formatPercent(c.live, totalListedLive)}</small>
                  </span>
                  <span className="city-go">
                    <ArrowUpRight size={15} />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="c-card trend-card">
          <div className="c-card-head">
            <div>
              <span className="c-kicker">LIVE ACTIVITY</span>
              <h2>Din bhar ki movement</h2>
              <p>Demo pattern — aakhri dot abhi ka live count hai.</p>
            </div>
            <span className="c-pill c-pill-soft">
              <i className="pulse-dot" /> {chart.last} abhi
            </span>
          </div>

          <div className="trend-chart">
            <svg viewBox={`0 0 ${chart.W} ${chart.H}`} role="img" aria-label="Live activity trend chart">
              <defs>
                <linearGradient id="trendArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FF6A2B" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#FF6A2B" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="trendLine" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#FFB020" />
                  <stop offset="55%" stopColor="#FF6A2B" />
                  <stop offset="100%" stopColor="#E4511A" />
                </linearGradient>
              </defs>
              {[0.25, 0.5, 0.75].map((f) => (
                <line
                  key={f}
                  x1={14}
                  x2={chart.W - 16}
                  y1={20 + f * (chart.H - 46)}
                  y2={20 + f * (chart.H - 46)}
                  stroke="#E9E1D4"
                  strokeWidth="1"
                  strokeDasharray="4 6"
                />
              ))}
              <path d={chart.area} fill="url(#trendArea)" />
              <path
                d={chart.line}
                fill="none"
                stroke="url(#trendLine)"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="trend-line"
              />
              <circle cx={lastPt.x} cy={lastPt.y} r="11" fill="#FF6A2B" opacity="0.16" className="trend-halo" />
              <circle cx={lastPt.x} cy={lastPt.y} r="5.5" fill="#FF6A2B" stroke="#FFFDF9" strokeWidth="2.4" />
            </svg>
            <div className="trend-x">
              <span>24 ghante pehle</span>
              <span>12 ghante pehle</span>
              <span>Abhi</span>
            </div>
          </div>

          <div className="trend-stats">
            <div>
              <span>Peak (demo)</span>
              <b>{chart.peak}</b>
            </div>
            <div>
              <span>Average</span>
              <b>{chart.avg}</b>
            </div>
            <div>
              <span>Abhi live</span>
              <b className="is-live">{chart.last}</b>
            </div>
          </div>
        </section>
      </div>

      <div className="census-grid census-grid-second">
        <section className="c-card zone-card">
          <div className="c-card-head">
            <div>
              <span className="c-kicker">ZONE DENSITY</span>
              <h2>Zone-wise bheed</h2>
              <p>Demo bots + live sharing users, area ke hisaab se.</p>
            </div>
            <div className="zone-select-wrap">
              <MapPin size={15} />
              <select
                value={zoneCity?.id ?? ''}
                onChange={(e) => setZoneCityId(e.target.value)}
                aria-label="Zone density ke liye shehar chunein"
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} className="select-chevron" />
            </div>
          </div>

          <div className="zone-list">
            {zoneRows.map((z, i) => {
              const pct = Math.max(5, Math.round((z.count / maxZone) * 100));
              return (
                <div className="zone-row" key={z.name}>
                  <span className={`zone-dot zd-${Math.min(i, 3)}`} />
                  <span className="zone-name">{z.name}</span>
                  <span className="zone-bar">
                    <i style={{ width: `${pct}%` }} />
                  </span>
                  <span className="zone-count">{z.count}</span>
                </div>
              );
            })}
          </div>
          <p className="zone-note">
            <b>{zoneCity?.name}:</b>{' '}
            {formatNumber(stats.cities.find((c) => c.id === zoneCity?.id)?.live ?? 0)} live IDs — sabse zyada bheed{' '}
            <b>{zoneRows[0]?.name ?? '—'}</b> mein.
          </p>
        </section>

        <section className="c-card privacy-card">
          <div className="c-card-head">
            <div>
              <span className="c-kicker">PRIVACY BY DESIGN</span>
              <h2>Data kaise kaam karta hai</h2>
              <p>Har layer par consent aur minimum data.</p>
            </div>
            <span className="privacy-shield">
              <ShieldCheck size={20} />
            </span>
          </div>

          <div className="privacy-steps">
            <div className="privacy-step">
              <span className="ps-num tone-saffron">
                <Fingerprint size={17} />
              </span>
              <div>
                <b>Public ID, phone number nahi</b>
                <p>Map par sirf JG-XXXX dikhta hai. Aapka mobile number kisi public payload mein nahi jaata.</p>
              </div>
            </div>
            <div className="privacy-step">
              <span className="ps-num tone-teal">
                <EyeOff size={17} />
              </span>
              <div>
                <b>Public location ≈ 1 km shifted</b>
                <p>Public map ke liye coordinates jitter ke saath dikhte hain — ghar tak exact trace nahi hota.</p>
              </div>
            </div>
            <div className="privacy-step">
              <span className="ps-num tone-indigo">
                <LockKeyhole size={17} />
              </span>
              <div>
                <b>Exact location sirf circle mein</b>
                <p>GPS/real location sirf joined circle members ko milti hai. Sharing switch se kabhi bhi pause karein.</p>
              </div>
            </div>
          </div>

          <div className="privacy-foot">
            <span>
              <ShieldCheck size={14} /> Consent-first
            </span>
            <span>Pause anytime</span>
            <span>No phone numbers on map</span>
          </div>
        </section>
      </div>

      <p className="census-foot">
        <b>Note:</b> Yeh ek live demo hai — counts mein {stats.demoBots} simulated public IDs aur is session ke{' '}
        {stats.realUsers} real user{stats.realUsers === 1 ? '' : 's'} shamil hain. Yeh kisi sarkari janganana ka data
        nahi hai.
      </p>
    </main>
  );
}
