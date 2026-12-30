import { useState } from 'react';
import {
  BarChart3,
  Bell,
  BellRing,
  Map as MapIcon,
  MessageCircleMore,
  Share2,
  UserRoundPlus,
  UsersRound,
  Waves,
} from 'lucide-react';
import type { NotificationItem, SelfUser, Stats, TabId } from '../types';
import { relativeTime } from '../lib/format';
import { useNow } from '../lib/hooks';
import { Avatar, Brand } from './ui';

interface Props {
  tab: TabId;
  onTab: (tab: TabId) => void;
  stats: Stats;
  self: SelfUser;
  notifications: NotificationItem[];
  unread: number;
  onMarkRead: () => void;
  onNotificationClick: (n: NotificationItem) => void;
  onShare: () => void;
}

const TABS: { id: TabId; label: string; icon: typeof MapIcon }[] = [
  { id: 'map', label: 'Live Map', icon: MapIcon },
  { id: 'circle', label: 'Mere Circle', icon: UsersRound },
  { id: 'census', label: 'Janganana', icon: BarChart3 },
];

function NotifIcon({ kind }: { kind?: string }) {
  if (kind === 'reply') return <MessageCircleMore size={16} />;
  if (kind === 'join') return <UserRoundPlus size={16} />;
  return kind === 'ping' ? <Waves size={16} /> : <BellRing size={16} />;
}

export default function Header({
  tab,
  onTab,
  stats,
  self,
  notifications,
  unread,
  onMarkRead,
  onNotificationClick,
  onShare,
}: Props) {
  const [open, setOpen] = useState(false);
  const now = useNow(15000);

  function toggleBell() {
    setOpen((v) => {
      if (!v) onMarkRead();
      return !v;
    });
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Brand onClick={() => onTab('map')} />

          <nav className="nav-tabs" aria-label="Main navigation">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={`nav-tab${tab === id ? ' is-active' : ''}`}
                onClick={() => onTab(id)}
                aria-current={tab === id ? 'page' : undefined}
              >
                <Icon size={16} />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="topbar-right">
            <span className="live-pill" title="Abhi live sharing on karne wale public IDs">
              <i />
              {stats.live} live
            </span>

            <div className="bell-wrap">
              <button
                type="button"
                className={`icon-btn bell-btn${open ? ' is-open' : ''}`}
                onClick={toggleBell}
                aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
                aria-expanded={open}
              >
                <Bell size={18} />
                {unread > 0 && <span className="bell-badge">{unread > 9 ? '9+' : unread}</span>}
              </button>

              {open && (
                <>
                  <div className="pop-backdrop" onClick={() => setOpen(false)} />
                  <div className="notif-panel" role="dialog" aria-label="Notifications">
                    <div className="notif-head">
                      <b>Notifications</b>
                      <span>{notifications.length ? 'Circle updates' : 'Sab shaant hai'}</span>
                    </div>
                    {notifications.length === 0 ? (
                      <div className="notif-empty">
                        <span className="notif-empty-icon">
                          <Bell size={18} />
                        </span>
                        <b>Abhi koi notification nahi</b>
                        <p>Circle members ko ping karein — unka reply yahan aayega. 👋</p>
                      </div>
                    ) : (
                      <div className="notif-list">
                        {notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            className={`notif-item${n.read ? '' : ' is-unread'}`}
                            onClick={() => {
                              onNotificationClick(n);
                              setOpen(false);
                            }}
                          >
                            <span className={`notif-icon kind-${n.kind ?? 'ping'}`}>
                              <NotifIcon kind={n.kind} />
                            </span>
                            <span className="notif-copy">
                              <b>{n.title}</b>
                              <span>{n.body}</span>
                              <small>{relativeTime(n.at, now)}</small>
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <button type="button" className="btn btn-dark share-btn" onClick={onShare}>
              <Share2 size={16} />
              <span>Share</span>
            </button>

            <div className="me-chip" title={`${self.name} · ${self.publicId}`}>
              <Avatar initials={self.initials} color={self.color} size={34} online={self.sharing} />
              <span className="me-chip-text">
                <b>{self.name}</b>
                <small>{self.publicId}</small>
              </span>
            </div>
          </div>
        </div>
      </header>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        {TABS.map(({ id, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={`bnav-item${tab === id ? ' is-active' : ''}`}
            onClick={() => onTab(id)}
            aria-current={tab === id ? 'page' : undefined}
          >
            <span className="bnav-icon">
              <Icon size={20} />
            </span>
            <span>{id === 'circle' ? 'Circle' : id === 'census' ? 'Janganana' : 'Map'}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
