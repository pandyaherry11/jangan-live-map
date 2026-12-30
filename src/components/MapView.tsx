import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import type { CircleDetail, CircleMember, City, MapFocus, PublicMarker, SelfUser, StatusInfo } from '../types';
import { esc, hexToRgba, statusOf } from '../lib/format';

interface Props {
  cities: City[];
  publicBots: PublicMarker[];
  publicUsers: PublicMarker[];
  circles: CircleDetail[];
  selectedCircleId: string | null;
  self: SelfUser;
  statuses: StatusInfo[];
  selectedCityId: string;
  focus: MapFocus | null;
  activePublicId: string | null;
  activeMemberId: string | null;
  onPublicSelect: (id: string) => void;
  onMemberSelect: (circleId: string, memberId: string) => void;
}

const INDIA_CENTER: L.LatLngExpression = [22.35, 79.1];
const INDIA_ZOOM = 5;
const CITY_ZOOM = 12;

function publicIcon(m: PublicMarker, status: StatusInfo, active: boolean): L.DivIcon {
  const short = m.pid.replace(/^JG-/, '#');
  const sizeW = active ? 72 : 56;
  const sizeH = active ? 30 : 24;
  return L.divIcon({
    className: 'lj-marker',
    html: `<span class="pub-pin${active ? ' is-active' : ''}" style="--c:${status.color};--bg:${hexToRgba(status.color, 0.14)}">
      <span class="pub-dot"></span>
      <span class="pub-id">${esc(short)}</span>
    </span>`,
    iconSize: [sizeW, sizeH],
    iconAnchor: [sizeW / 2, sizeH / 2],
  });
}

function memberIcon(m: CircleMember, status: StatusInfo, active: boolean, self: boolean): L.DivIcon {
  const dim = active ? 52 : 46;
  const label = self ? 'Aap' : esc(m.name.split(' ')[0] || m.name);
  return L.divIcon({
    className: 'lj-marker',
    html: `<span class="mem-pin${active ? ' is-active' : ''}${self ? ' is-self' : ''}${!m.online || !m.sharing ? ' is-dim' : ''}" style="--c:${m.color};--status:${status.color}">
      <span class="mem-avatar" style="background:${m.color}">
        <span class="mem-initials">${esc(m.initials)}</span>
        <span class="mem-badge">${esc(status.emoji)}</span>
      </span>
      <span class="mem-label">${label}</span>
    </span>`,
    iconSize: [dim, dim + 18],
    iconAnchor: [dim / 2, dim / 2],
  });
}

function selfFallbackIcon(self: SelfUser, status: StatusInfo): L.DivIcon {
  return L.divIcon({
    className: 'lj-marker',
    html: `<span class="self-pin" style="--c:${self.color};--status:${status.color}">
      <span class="self-pulse"></span>
      <span class="self-core">${esc(status.emoji)}</span>
      <span class="self-label">Aap</span>
    </span>`,
    iconSize: [54, 72],
    iconAnchor: [27, 36],
  });
}

export default function MapView({
  cities,
  publicBots,
  publicUsers,
  circles,
  selectedCircleId,
  self,
  statuses,
  selectedCityId,
  focus,
  activePublicId,
  activeMemberId,
  onPublicSelect,
  onMemberSelect,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const publicLayerRef = useRef<L.LayerGroup | null>(null);
  const circleLayerRef = useRef<L.LayerGroup | null>(null);
  const selfLayerRef = useRef<L.LayerGroup | null>(null);
  const publicMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const circleMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const selfMarkerRef = useRef<L.Marker | null>(null);
  const lastFocusNonceRef = useRef<number>(0);

  // Keep latest callbacks/props in refs so marker handlers stay fresh without rebuild churn.
  const onPublicSelectRef = useRef(onPublicSelect);
  const onMemberSelectRef = useRef(onMemberSelect);
  const statusesRef = useRef(statuses);
  const selfRef = useRef(self);
  onPublicSelectRef.current = onPublicSelect;
  onMemberSelectRef.current = onMemberSelect;
  statusesRef.current = statuses;
  selfRef.current = self;

  const selectedCity = useMemo(() => cities.find((c) => c.id === selectedCityId) ?? null, [cities, selectedCityId]);
  const selectedCircle = useMemo(
    () => circles.find((c) => c.id === selectedCircleId) ?? null,
    [circles, selectedCircleId],
  );

  // Init map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      zoomControl: false,
      preferCanvas: true,
      attributionControl: true,
    }).setView(INDIA_CENTER, INDIA_ZOOM);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    publicLayerRef.current = L.layerGroup().addTo(map);
    circleLayerRef.current = L.layerGroup().addTo(map);
    selfLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    // Fix initial sizing in flex layouts
    setTimeout(() => map.invalidateSize(), 0);
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      publicLayerRef.current = null;
      circleLayerRef.current = null;
      selfLayerRef.current = null;
      publicMarkersRef.current.clear();
      circleMarkersRef.current.clear();
      selfMarkerRef.current = null;
    };
  }, []);

  // Public markers (bots + real public users)
  useEffect(() => {
    const layer = publicLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;

    const all = [...publicBots, ...publicUsers];
    const seen = new Set<string>();

    for (const m of all) {
      if (m.id === self.id) continue; // self drawn separately
      seen.add(m.id);
      const active = activePublicId === m.id;
      const st = statusOf(statuses, m.status);
      const existing = publicMarkersRef.current.get(m.id);
      const pos = L.latLng(m.lat, m.lng);
      if (existing) {
        existing.setLatLng(pos);
        existing.setIcon(publicIcon(m, st, active));
        existing.setZIndexOffset(active ? 900 : 100);
      } else {
        const marker = L.marker(pos, {
          icon: publicIcon(m, st, active),
          keyboard: true,
          riseOnHover: true,
          zIndexOffset: active ? 900 : 100,
        });
        marker.bindTooltip(
          () =>
            `<div class="map-tip"><b>${esc(m.pid)}</b><span>${esc(statusOf(statusesRef.current, m.status).emoji)} ${esc(statusOf(statusesRef.current, m.status).label)}</span><small>${esc(m.area)}, ${esc(m.cityName)}</small></div>`,
          { direction: 'top', offset: [0, -10], opacity: 1, className: 'leaflet-tip' },
        );
        marker.on('click', () => onPublicSelectRef.current(m.id));
        marker.addTo(layer);
        publicMarkersRef.current.set(m.id, marker);
      }
    }

    for (const [id, marker] of publicMarkersRef.current) {
      if (!seen.has(id)) {
        layer.removeLayer(marker);
        publicMarkersRef.current.delete(id);
      }
    }
  }, [publicBots, publicUsers, statuses, activePublicId, self.id]);

  // Circle member markers (exact locations) — shown for selected circle
  useEffect(() => {
    const layer = circleLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;

    const seen = new Set<string>();
    const circle = selectedCircle;

    if (circle) {
      for (const m of circle.members) {
        if (!m.online || !m.sharing || m.lat == null || m.lng == null) continue;
        // Self is rendered by self marker; skip to avoid duplicate.
        if (m.isSelf) continue;
        seen.add(m.id);
        const active = activeMemberId === m.id;
        const st = statusOf(statuses, m.status);
        const pos = L.latLng(m.lat, m.lng);
        const existing = circleMarkersRef.current.get(m.id);
        if (existing) {
          existing.setLatLng(pos);
          existing.setIcon(memberIcon(m, st, active, false));
          existing.setZIndexOffset(active ? 1000 : 400);
        } else {
          const marker = L.marker(pos, {
            icon: memberIcon(m, st, active, false),
            keyboard: true,
            riseOnHover: true,
            zIndexOffset: active ? 1000 : 400,
          });
          marker.bindTooltip(
            () => {
              const mm = circle.members.find((x) => x.id === m.id) || m;
              const s = statusOf(statusesRef.current, mm.status);
              const area = mm.area ? `${esc(mm.area)}, ${esc(mm.cityName)}` : esc(mm.cityName);
              return `<div class="map-tip"><b>${esc(mm.name)}</b><span>${esc(s.emoji)} ${esc(s.label)}</span><small>${area}</small></div>`;
            },
            { direction: 'top', offset: [0, -16], opacity: 1, className: 'leaflet-tip' },
          );
          marker.on('click', () => onMemberSelectRef.current(circle.id, m.id));
          marker.addTo(layer);
          circleMarkersRef.current.set(m.id, marker);
        }
      }
    }

    for (const [id, marker] of circleMarkersRef.current) {
      if (!seen.has(id)) {
        layer.removeLayer(marker);
        circleMarkersRef.current.delete(id);
      }
    }
  }, [selectedCircle, statuses, activeMemberId]);

  // Self marker
  useEffect(() => {
    const layer = selfLayerRef.current;
    if (!layer) return;
    if (!self.sharing || !Number.isFinite(self.lat) || !Number.isFinite(self.lng)) {
      if (selfMarkerRef.current) {
        layer.removeLayer(selfMarkerRef.current);
        selfMarkerRef.current = null;
      }
      return;
    }
    const pos = L.latLng(self.lat, self.lng);
    const st = statusOf(statuses, self.status);
    const icon = selfFallbackIcon(self, st);
    if (selfMarkerRef.current) {
      selfMarkerRef.current.setLatLng(pos);
      selfMarkerRef.current.setIcon(icon);
    } else {
      const marker = L.marker(pos, { icon, keyboard: false, interactive: true, zIndexOffset: 1100 });
      marker.bindTooltip(
        () => {
          const me = selfRef.current;
          const s = statusOf(statusesRef.current, me.status);
          const mode = me.mode === 'gps' ? 'GPS live' : 'Demo location';
          return `<div class="map-tip"><b>Aap · ${esc(me.name)}</b><span>${esc(s.emoji)} ${esc(s.label)}</span><small>${esc(me.area)}, ${esc(me.cityName)} · ${mode}</small></div>`;
        },
        { direction: 'top', offset: [0, -18], opacity: 1, className: 'leaflet-tip' },
      );
      marker.addTo(layer);
      selfMarkerRef.current = marker;
    }
  }, [self, statuses]);

  // Focus handling
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focus) return;
    if (focus.nonce === lastFocusNonceRef.current) return;
    lastFocusNonceRef.current = focus.nonce;

    if (focus.type === 'bharat') {
      map.flyTo(INDIA_CENTER, INDIA_ZOOM, { duration: 0.9 });
      return;
    }
    if (focus.type === 'city') {
      const city = cities.find((c) => c.id === focus.cityId);
      if (city) map.flyTo([city.lat, city.lng], Math.max(city.zoom, CITY_ZOOM), { duration: 0.9 });
      return;
    }
    if (focus.type === 'self') {
      if (Number.isFinite(self.lat) && Number.isFinite(self.lng)) {
        map.flyTo([self.lat, self.lng], 14, { duration: 0.9 });
      }
      return;
    }
    if (focus.type === 'member') {
      if (focus.lat != null && focus.lng != null) {
        const targetZoom = Math.max(map.getZoom(), 14);
        map.flyTo([focus.lat, focus.lng], targetZoom, { duration: 0.9 });
        // Open tooltip for the focused marker after move
        window.setTimeout(() => {
          if (focus.kind === 'public') {
            const mk = publicMarkersRef.current.get(focus.memberId);
            mk?.openTooltip();
          } else {
            const mk = circleMarkersRef.current.get(focus.memberId);
            mk?.openTooltip();
          }
        }, 350);
      }
    }
  }, [focus, cities, self.lat, self.lng]);

  // When city selection changes (from sidebar click) but no explicit focus event was fired
  // we still keep map in sync via the focus prop from App.

  return (
    <div className="map-shell">
      <div className="map-canvas" ref={containerRef} aria-label="Live map" role="application" />

      <div className="map-overlay top-left">
        <div className="map-city-pill">
          <span className="map-city-dot" />
          <span className="map-city-name">{selectedCity ? selectedCity.name : 'Bharat'}</span>
          <span className="map-city-sub">
            {selectedCity ? `${selectedCity.state} · live public IDs` : 'Sab shehar · live public IDs'}
          </span>
        </div>
      </div>

      <div className="map-overlay top-right">
        <div className="map-legend">
          <span className="legend-title">Legend</span>
          <span className="legend-row">
            <i className="lg-dot" style={{ background: '#FF6A2B' }} /> Public ID (approx)
          </span>
          <span className="legend-row">
            <i className="lg-dot lg-ring" style={{ borderColor: '#0E9384' }} /> Circle member (exact)
          </span>
          <span className="legend-row">
            <i className="lg-dot lg-self" /> Aap
          </span>
        </div>
      </div>

      <div className="map-overlay bottom-left">
        <div className="map-note">
          <span className="map-note-dot" />
          Public dots approx hain · exact location sirf circle members ko dikhti hai
        </div>
      </div>
    </div>
  );
}
