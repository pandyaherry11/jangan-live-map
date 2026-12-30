import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Loader2,
  LockKeyhole,
  MapPinned,
  Phone,
  ShieldCheck,
  Sparkles,
  Ticket,
  TriangleAlert,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { DEMO_CIRCLES, JOIN_CITIES } from '../lib/cities';
import type { JoinAck, JoinInput } from '../types';
import { Brand } from './ui';

interface Props {
  initialInvite: string;
  onJoin: (input: JoinInput) => Promise<JoinAck>;
}

const DEMO_TICKER = [
  { emoji: '🚗', pid: 'JG-4821', area: 'Lajpat Nagar, Delhi', tone: 'saffron' },
  { emoji: '☕', pid: 'JG-2091', area: 'Bandra, Mumbai', tone: 'teal' },
  { emoji: '💼', pid: 'JG-3177', area: 'Koramangala, Bengaluru', tone: 'indigo' },
  { emoji: '🏠', pid: 'JG-1544', area: 'Rohini, Delhi', tone: 'amber' },
  { emoji: '📚', pid: 'JG-3712', area: 'Hauz Khas, Delhi', tone: 'violet' },
];

export default function Onboarding({ initialInvite, onJoin }: Props) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [cityId, setCityId] = useState('delhi');
  const [inviteCode, setInviteCode] = useState(initialInvite);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; phone?: string; consent?: string }>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState<'form' | 'guest' | null>(null);

  const busy = submitting !== null;
  const selectedCity = useMemo(() => JOIN_CITIES.find((c) => c.id === cityId) ?? JOIN_CITIES[0], [cityId]);

  function validate(): boolean {
    const next: { name?: string; phone?: string; consent?: string } = {};
    if (name.trim().length < 2) next.name = 'Apna naam likhein (kam se kam 2 akshar).';
    if (!/^[6-9]\d{9}$/.test(phone)) next.phone = '10 digit ka sahi mobile number daalein.';
    if (!consent) next.consent = 'Aage badhne ke liye location sharing ki consent dein.';
    setErrors(next);
    if (Object.keys(next).length === 0) return true;
    setFormError('');
    return false;
  }

  async function submit(mode: 'form' | 'guest') {
    setFormError('');
    if (!validate()) return;
    setSubmitting(mode);
    try {
      const payload: JoinInput =
        mode === 'guest'
          ? {
              name: 'Guest',
              phone: '',
              cityId,
              guest: true,
              inviteCode: inviteCode.trim() || undefined,
            }
          : {
              name: name.trim(),
              phone,
              cityId,
              inviteCode: inviteCode.trim() || undefined,
            };
      await onJoin(payload);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Join nahi ho paya. Dobara koshish karein.');
    } finally {
      setSubmitting(null);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void submit('form');
  }

  return (
    <div className="onboard">
      <section className="onboard-hero">
        <div className="hero-glow hero-glow-a" />
        <div className="hero-glow hero-glow-b" />
        <div className="hero-grid" aria-hidden="true" />

        <header className="hero-top">
          <Brand />
          <span className="hero-live-pill">
            <i />
            LIVE DEMO
          </span>
        </header>

        <div className="hero-main">
          <span className="hero-eyebrow">
            <Sparkles size={14} />
            LIVE POPULATION &amp; CIRCLE MAP
          </span>
          <h1>
            जहाँ आपके लोग हैं,
            <br />
            <em>वहीं आपका नक्शा।</em>
          </h1>
          <p className="hero-sub">
            Shehar bhar ke anonymous public IDs ko map par moving dekhein, apna circle banayein aur sirf apne
            logon ke saath exact live location share karein — janganana-style live insights ke saath.
          </p>

          <div className="hero-features">
            <div className="hero-feature">
              <span className="hf-icon tone-saffron">
                <MapPinned size={18} />
              </span>
              <div>
                <b>Public map, anonymous IDs</b>
                <span>Har moving number ek public ID hai — asli mobile number kabhi public nahi.</span>
              </div>
            </div>
            <div className="hero-feature">
              <span className="hf-icon tone-teal">
                <UsersRound size={18} />
              </span>
              <div>
                <b>Circle mein exact location</b>
                <span>Code ya link se join karein — kaun kahan hai aur kya kar raha hai, sirf circle wale dekhein.</span>
              </div>
            </div>
            <div className="hero-feature">
              <span className="hf-icon tone-indigo">
                <LockKeyhole size={18} />
              </span>
              <div>
                <b>Consent aapke haath mein</b>
                <span>Location sharing ek switch se pause karein. Public location approx ~1 km shifted rehti hai.</span>
              </div>
            </div>
          </div>

          <div className="hero-board" aria-hidden="true">
            <div className="hb-head">
              <span>
                <i className="hb-dot" /> LIVE · PUBLIC MAP
              </span>
              <span className="hb-count">135+ IDs moving</span>
            </div>
            <div className="hb-rows">
              {DEMO_TICKER.map((row, idx) => (
                <div className={`hb-row hb-${row.tone}`} key={row.pid} style={{ animationDelay: `${idx * 0.35}s` }}>
                  <span className="hb-emoji">{row.emoji}</span>
                  <span className="hb-pid">{row.pid}</span>
                  <span className="hb-area">{row.area}</span>
                  <span className="hb-tag">live</span>
                </div>
              ))}
            </div>
            <div className="hb-fade" />
          </div>
        </div>

        <footer className="hero-foot">
          <div>
            <b>135+</b>
            <span>demo public IDs</span>
          </div>
          <div>
            <b>12</b>
            <span>shehar, ek naksha</span>
          </div>
          <div>
            <b>1.5s</b>
            <span>live movement tick</span>
          </div>
        </footer>
      </section>

      <section className="onboard-panel">
        <div className="join-card">
          <div className="join-heading">
            <span className="join-kicker">NAYA SESSION</span>
            <h2>Map par judiye</h2>
            <p>Ek minute mein live map par — bina kisi app download ke.</p>
          </div>

          {formError && (
            <div className="form-error" role="alert">
              <TriangleAlert size={16} />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <label className="field">
              <span className="field-label">Naam</span>
              <div className={`input-wrap${errors.name ? ' has-error' : ''}`}>
                <UserRound size={17} />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                  }}
                  placeholder="Jaise Aarav Sharma"
                  maxLength={28}
                  autoComplete="name"
                  aria-invalid={!!errors.name}
                />
              </div>
              {errors.name && <span className="field-error">{errors.name}</span>}
            </label>

            <div className="field-row">
              <label className="field">
                <span className="field-label">Mobile number</span>
                <div className={`input-wrap phone-wrap${errors.phone ? ' has-error' : ''}`}>
                  <span className="phone-prefix">+91</span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                      if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                    }}
                    placeholder="98765 43210"
                    maxLength={10}
                    autoComplete="tel-national"
                    aria-invalid={!!errors.phone}
                  />
                </div>
                {errors.phone && <span className="field-error">{errors.phone}</span>}
              </label>

              <label className="field">
                <span className="field-label">Aapka shehar</span>
                <div className="input-wrap select-wrap">
                  <MapPinned size={17} />
                  <select value={cityId} onChange={(e) => setCityId(e.target.value)} aria-label="Shehar chunein">
                    {JOIN_CITIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} · {c.hi}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="select-chevron" />
                </div>
              </label>
            </div>

            <label className="field">
              <span className="field-label">
                Circle invite code <em>optional</em>
              </span>
              <div className="input-wrap">
                <Ticket size={17} />
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12))}
                  placeholder="Jaise PARIVAR"
                  autoCapitalize="characters"
                  spellCheck={false}
                />
              </div>
              <div className="demo-code-row">
                <span>Demo code try karein:</span>
                {DEMO_CIRCLES.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    className={`code-chip${inviteCode === c.code ? ' is-on' : ''}`}
                    onClick={() => setInviteCode(inviteCode === c.code ? '' : c.code)}
                    title={`${c.name} · ${c.city}`}
                  >
                    {c.emoji} {c.code}
                  </button>
                ))}
              </div>
            </label>

            <label className={`consent${errors.consent ? ' has-error' : ''}`}>
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => {
                  setConsent(e.target.checked);
                  if (errors.consent) setErrors((p) => ({ ...p, consent: undefined }));
                }}
              />
              <span className="consent-box" aria-hidden="true" />
              <span className="consent-text">
                Main apni location <b>consent</b> se share karunga/karungi. Exact location sirf mere circle members
                dekhenge; public map par anonymous ID aur approx location rahegi. <b>Kabhi bhi pause</b> kar sakta/hoon.
              </span>
            </label>
            {errors.consent && <span className="field-error consent-error">{errors.consent}</span>}

            <button type="submit" className="btn btn-primary join-submit" disabled={busy}>
              {submitting === 'form' ? (
                <>
                  <Loader2 size={18} className="spin" /> Map live ho raha hai…
                </>
              ) : (
                <>
                  Map par join karein <ArrowRight size={18} />
                </>
              )}
            </button>

            <div className="join-divider">
              <span>ya bina number ke</span>
            </div>

            <button
              type="button"
              className="btn btn-ghost guest-btn"
              onClick={() => void submit('guest')}
              disabled={busy}
            >
              {submitting === 'guest' ? (
                <>
                  <Loader2 size={17} className="spin" /> Guest session ban raha hai…
                </>
              ) : (
                <>
                  <Phone size={16} /> Guest ke roop mein dekhein
                </>
              )}
            </button>
          </form>

          <p className="join-foot">
            <ShieldCheck size={15} />
            <span>
              <b>{selectedCity.name}</b> ke saath shuru karein. Mobile number public map par kabhi nahi dikhta — sirf
              aapka anonymous public ID (<b>JG-XXXX</b>).
            </span>
          </p>
        </div>

        <p className="onboard-note">
          Yeh ek live demo hai — counts mein simulated public IDs aur is session ke real users shamil hain. Yeh kisi
          sarkari janganana ka data nahi hai.
        </p>
      </section>
    </div>
  );
}
