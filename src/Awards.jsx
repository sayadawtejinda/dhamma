import React, { useEffect, useState } from 'react';
import { useBadgeData, givenOf } from './badgeData';

// Two honours, gold / silver / bronze, for the three students at the top:
//   - TROPHY awards (cup) for the most trophies          -- from the weekly file public/weeklySnapshot.json
//   - HOLY awards (Dhamma wheel) for the most lotus flowers in the Shrine Room -- from the weekly roster file
// Both come from static files written by the weekly job, so showing them costs no Firebase read at all.

export const AWARDS = [
  { tier: 1, metal: 'gold', en: 'Apex Excellence Award', emoji: '🥇' },
  { tier: 2, metal: 'silver', en: 'Triumph Crown Award', emoji: '🥈' },
  { tier: 3, metal: 'bronze', en: 'Luminary Star Award', emoji: '🥉' },
];
export const HOLY_AWARDS = [
  { tier: 1, metal: 'gold', en: 'Supreme Holy Award', emoji: '🥇' },
  { tier: 2, metal: 'silver', en: 'Noble Holy Award', emoji: '🥈' },
  { tier: 3, metal: 'bronze', en: 'Devoted Holy Award', emoji: '🥉' },
];

// For the three students who came to class most often this year: a happy sun (school is a joy, learning is a joy).
export const JOY_AWARDS = [
  { tier: 1, metal: 'gold', en: 'Radiant Joy Award', emoji: '🥇' },
  { tier: 2, metal: 'silver', en: 'Cheerful Heart Award', emoji: '🥈' },
  { tier: 3, metal: 'bronze', en: 'Happy Learner Award', emoji: '🥉' },
];
// For the three students who have finished the most lessons in each of the three study apps (an open book on the Avatar).
export const SS_AWARDS = [
  { tier: 1, metal: 'gold', en: 'Smart Study Grand Scholar Award', emoji: '🥇' },
  { tier: 2, metal: 'silver', en: 'Smart Study Bright Scholar Award', emoji: '🥈' },
  { tier: 3, metal: 'bronze', en: 'Smart Study Rising Scholar Award', emoji: '🥉' },
];
export const ABHI_AWARDS = [
  { tier: 1, metal: 'gold', en: 'Abhidhamma Grand Scholar Award', emoji: '🥇' },
  { tier: 2, metal: 'silver', en: 'Abhidhamma Bright Scholar Award', emoji: '🥈' },
  { tier: 3, metal: 'bronze', en: 'Abhidhamma Rising Scholar Award', emoji: '🥉' },
];
export const DS_AWARDS = [
  { tier: 1, metal: 'gold', en: 'Dhammaschool Grand Scholar Award', emoji: '🥇' },
  { tier: 2, metal: 'silver', en: 'Dhammaschool Bright Scholar Award', emoji: '🥈' },
  { tier: 3, metal: 'bronze', en: 'Dhammaschool Rising Scholar Award', emoji: '🥉' },
];
// For the three students who have sent a gift to the most friends in Nature World (a gift box on the Avatar). Like the study honours it needs no giving.
export const NATURE_AWARDS = [
  { tier: 1, metal: 'gold', en: 'Generous Heart Grand Award', emoji: '🥇' },
  { tier: 2, metal: 'silver', en: 'Generous Heart Bright Award', emoji: '🥈' },
  { tier: 3, metal: 'bronze', en: 'Generous Heart Rising Award', emoji: '🥉' },
];
export const STUDY_KINDS = ['ss', 'abhi', 'ds'];
const STUDY_SYMBOL = { ss: '💡', abhi: '☸️', ds: '🏫' };
const STUDY_WHAT = { ss: 'Smart Study lessons', abhi: 'Abhidhamma lessons', ds: 'Dhammaschool lessons' };
const LISTS = { trophy: AWARDS, holy: HOLY_AWARDS, joy: JOY_AWARDS, ss: SS_AWARDS, abhi: ABHI_AWARDS, ds: DS_AWARDS, nature: NATURE_AWARDS };
export const AWARD_LIST_BY_KIND = LISTS;

const METALS = {
  gold: { light: '#fff6b0', mid: '#f5c518', dark: '#a87a06', edge: '#7a5600', plate: ['#fff1a6', '#e8b923', '#c99710'] },
  silver: { light: '#ffffff', mid: '#cdd3da', dark: '#7d8791', edge: '#56606a', plate: ['#ffffff', '#cfd5dc', '#a2abb5'] },
  bronze: { light: '#f7cf9e', mid: '#cd7f32', dark: '#8a4b17', edge: '#5e3210', plate: ['#f3c392', '#cd8a47', '#a5662a'] },
};

// ---- who the winners are (one fetch each, kept for the whole visit) ----
// Places 1-3, with ties: everyone with the same count shares the place, and the next count down is the NEXT place
// (68, 68, 64, 57, 57, 50 -> 1st, 1st, 2nd, 3rd, 3rd, no place). So two tied for 1st both get 1st and the next one is 2nd;
// two tied for 3rd both get 3rd. `rows` must already be sorted from highest to lowest.
const withPlaces = (rows, countOf, make) => {
  const counts = [...new Set(rows.map(countOf))].sort((a, b) => b - a); // the different counts, highest first
  return rows.map(r => ({ r, tier: 1 + counts.indexOf(countOf(r)) })).filter(x => x.tier <= 3).map(x => make(x.r, x.tier));
};
let topPromise = null;
const loadTop = () => {
  if (!topPromise) {
    const base = import.meta.env.BASE_URL;
    topPromise = Promise.all([
      fetch(`${base}weeklySnapshot.json`).then(r => (r.ok ? r.json() : null)).catch(() => null),
      fetch(`${base}rosterSnapshots/artifacts__shrine-room-app__public__data__roster.json`).then(r => (r.ok ? r.json() : null)).catch(() => null),
      fetch(`${base}lessonTop.json`).then(r => (r.ok ? r.json() : null)).catch(() => null), // the weekly job's top three by lessons finished
    ]).then(([snap, shrine, lessons]) => {
      const trophy = withPlaces(((snap && snap.trophyList) || []).filter(s => (s.trophyCount || 0) > 0)
        .sort((a, b) => (b.trophyCount || 0) - (a.trophyCount || 0)), s => s.trophyCount || 0,
        (s, tier) => ({ id: s.id, name: s.name, count: s.trophyCount || 0, tier }));
      const holy = withPlaces(((shrine && shrine.docs) || []).filter(d => (d.studentName || d.id) && (d.lotusCount || 0) > 0)
        .sort((a, b) => (b.lotusCount || 0) - (a.lotusCount || 0)), d => d.lotusCount || 0,
        (d, tier) => ({ name: d.studentName || d.id, count: d.lotusCount || 0, tier }));
      const nature = withPlaces(((shrine && shrine.docs) || []).filter(d => (d.studentName || d.id) && ((d.natureWorld && d.natureWorld.giftedFriends) || []).length > 0)
        .sort((a, b) => ((b.natureWorld.giftedFriends || []).length) - ((a.natureWorld && a.natureWorld.giftedFriends || []).length)), d => ((d.natureWorld && d.natureWorld.giftedFriends) || []).length,
        (d, tier) => ({ name: d.studentName || d.id, count: d.natureWorld.giftedFriends.length, tier }));
      const joy = withPlaces(((snap && snap.attendanceRankedList) || []).filter(s => !s.isOffline && (s.attended || 0) > 0)
        .sort((a, b) => (b.attended || 0) - (a.attended || 0)), s => s.attended || 0,
        (s, tier) => ({ id: s.id, name: s.name, count: s.attended || 0, tier }));
      const study = Object.fromEntries(STUDY_KINDS.map(k => [k, ((lessons && lessons[k]) || []).filter(x => x.tier >= 1 && x.tier <= 3)]));
      return { trophy, holy, joy, nature, ...study, generatedAt: (snap && snap.generatedAt) || (shrine && shrine.generatedAt) || null };
    }).catch(() => { topPromise = null; return { trophy: [], holy: [], joy: [], nature: [], ss: [], abhi: [], ds: [], generatedAt: null }; });
  }
  return topPromise;
};

export function useTopThree() {
  const [data, setData] = useState({ trophy: [], holy: [], joy: [], nature: [], ss: [], abhi: [], ds: [], generatedAt: null });
  useEffect(() => { let off = false; loadTop().then(d => { if (!off) setData(d); }); return () => { off = true; }; }, []);
  return data;
}

// Every award a student is entitled to by the numbers: [{ kind, tier, name, count, info }] -- given or not (the teacher's list uses this).
export function awardsFor(top, { name, id } = {}) {
  const { trophy, holy, joy } = top;
  const list = [];
  const t = trophy.find(s => (id && s.id === id) || (name && s.name === name));
  if (t) list.push({ kind: 'trophy', tier: t.tier, name: t.name, count: t.count, info: AWARDS[t.tier - 1] });
  const h = name ? holy.find(s => s.name === name) : null;
  if (h) list.push({ kind: 'holy', tier: h.tier, name: h.name, count: h.count, info: HOLY_AWARDS[h.tier - 1] });
  const j = (joy || []).find(s => (id && s.id === id) || (name && s.name === name));
  if (j) list.push({ kind: 'joy', tier: j.tier, name: j.name, count: j.count, info: JOY_AWARDS[j.tier - 1] });
  const g = name ? (top.nature || []).find(s => s.name === name) : null;
  if (g) list.push({ kind: 'nature', tier: g.tier, name: g.name, count: g.count, info: NATURE_AWARDS[g.tier - 1] });
  STUDY_KINDS.forEach(kind => {
    const w = (top[kind] || []).find(s => (id && s.id === id) || (name && s.name === name));
    if (w) list.push({ kind, tier: w.tier, name: w.name, count: w.count, info: LISTS[kind][w.tier - 1] });
  });
  return list;
}

// The awards a student HAS (the teacher gave them, and they still hold that place; the three lessons honours need no giving: whoever holds the place wears it): `profile` = their own live record when known.
// The student's own Home page keeps a copy of what was given to them on THIS device (a live record it already has: no read), so the
// Avatar, Shrine Room and Bodhi Tree -- which only have the weekly file -- show an award the day it is given, not a week later.
const GIVEN_CACHE = 'badgesGivenCopy:';
export const saveGivenCopy = (name, given) => { try { if (name) localStorage.setItem(GIVEN_CACHE + name, JSON.stringify(given || {})); } catch (e) { /* ignore */ } };
const readGivenCopy = (name) => { try { return name ? JSON.parse(localStorage.getItem(GIVEN_CACHE + name) || 'null') : null; } catch (e) { return null; } };

export function useAwards({ name, id, profile } = {}) {
  const top = useTopThree();
  const data = useBadgeData();
  const copy = !profile ? readGivenCopy(name) : null;
  const given = copy ? { ...givenOf(data, name, profile), ...copy } : givenOf(data, name, profile);
  return awardsFor(top, { name, id }).filter(a => STUDY_KINDS.includes(a.kind) || a.kind === 'nature' || given[`award-${a.kind}`] === a.tier).map(a => ({ ...a, generatedAt: top.generatedAt }));
}

// ---- the drawings ----
export function TrophyCup({ tier = 1, size = 96, className = '' }) {
  const m = METALS[AWARDS[tier - 1].metal];
  const gid = `cup-${tier}`;
  return (
    <svg viewBox="0 0 100 124" width={size} height={size * 1.24} className={className} role="img" aria-label={AWARDS[tier - 1].en}>
      <defs>
        <linearGradient id={`${gid}-b`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={m.dark} /><stop offset="0.28" stopColor={m.light} /><stop offset="0.6" stopColor={m.mid} /><stop offset="1" stopColor={m.dark} />
        </linearGradient>
        <linearGradient id={`${gid}-p`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6b3d17" /><stop offset="1" stopColor="#3f220b" />
        </linearGradient>
        <radialGradient id={`${gid}-g`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff8c8" stopOpacity="0.9" /><stop offset="1" stopColor="#fff8c8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="50" cy="48" rx="46" ry="44" fill={`url(#${gid}-g)`} />
      <path d="M26 20 C4 18 4 56 30 58" fill="none" stroke={m.edge} strokeWidth="7" strokeLinecap="round" />
      <path d="M26 20 C4 18 4 56 30 58" fill="none" stroke={m.mid} strokeWidth="4" strokeLinecap="round" />
      <path d="M74 20 C96 18 96 56 70 58" fill="none" stroke={m.edge} strokeWidth="7" strokeLinecap="round" />
      <path d="M74 20 C96 18 96 56 70 58" fill="none" stroke={m.mid} strokeWidth="4" strokeLinecap="round" />
      <path d="M24 10 H76 V44 C76 70 63 84 50 86 C37 84 24 70 24 44 Z" fill={`url(#${gid}-b)`} stroke={m.edge} strokeWidth="2" />
      <ellipse cx="50" cy="10" rx="26" ry="4.5" fill={m.light} stroke={m.edge} strokeWidth="1.5" />
      <path d="M33 20 C32 40 38 60 46 74" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="4" strokeLinecap="round" />
      {tier === 1 && <polygon points="50,24 55,37 69,37 58,45 62,58 50,50 38,58 42,45 31,37 45,37" fill="#fff6b0" stroke={m.edge} strokeWidth="1.5" />}
      {tier === 2 && <path d="M33 56 L36 33 L44 44 L50 29 L56 44 L64 33 L67 56 Z" fill="#ffffff" stroke={m.edge} strokeWidth="1.6" strokeLinejoin="round" />}
      {tier === 3 && (
        <g fill="none" stroke={m.edge} strokeWidth="2" strokeLinecap="round">
          <path d="M35 58 C28 50 28 38 36 30" /><path d="M65 58 C72 50 72 38 64 30" />
          <polygon points="50,32 54,42 65,42 56,48 60,58 50,52 40,58 44,48 35,42 46,42" fill="#fff0d4" stroke={m.edge} strokeWidth="1.4" />
        </g>
      )}
      <rect x="44" y="85" width="12" height="14" fill={`url(#${gid}-b)`} stroke={m.edge} strokeWidth="1.5" />
      <ellipse cx="50" cy="99" rx="14" ry="3.5" fill={m.mid} stroke={m.edge} strokeWidth="1.2" />
      <rect x="28" y="100" width="44" height="9" rx="2" fill={`url(#${gid}-b)`} stroke={m.edge} strokeWidth="1.5" />
      <rect x="22" y="109" width="56" height="12" rx="3" fill={`url(#${gid}-p)`} stroke="#2e1707" strokeWidth="1.5" />
      <rect x="30" y="112" width="40" height="6" rx="1.5" fill={m.plate[1]} stroke={m.edge} strokeWidth="0.8" />
    </svg>
  );
}

// The Dhamma wheel (Dhammacakka): rim with studs, eight spokes, a hub with a gem, on a small stand.
export function DhammaWheel({ tier = 1, size = 96, className = '' }) {
  const m = METALS[HOLY_AWARDS[tier - 1].metal];
  const gid = `wheel-${tier}`;
  const spokes = Array.from({ length: 8 }, (_, i) => i * 45);
  const studs = Array.from({ length: 16 }, (_, i) => i * 22.5);
  return (
    <svg viewBox="0 0 100 112" width={size} height={size * 1.12} className={className} role="img" aria-label={HOLY_AWARDS[tier - 1].en}>
      <defs>
        <radialGradient id={`${gid}-r`} cx="0.35" cy="0.3" r="0.9">
          <stop offset="0" stopColor={m.light} /><stop offset="0.5" stopColor={m.mid} /><stop offset="1" stopColor={m.dark} />
        </radialGradient>
        <linearGradient id={`${gid}-s`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={m.dark} /><stop offset="0.4" stopColor={m.light} /><stop offset="1" stopColor={m.dark} />
        </linearGradient>
        <radialGradient id={`${gid}-g`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff8c8" stopOpacity="0.85" /><stop offset="1" stopColor="#fff8c8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="48" r="47" fill={`url(#${gid}-g)`} />
      <g transform="translate(50 48)">
        <circle r="42" fill="none" stroke={m.edge} strokeWidth="9" />
        <circle r="42" fill="none" stroke={`url(#${gid}-r)`} strokeWidth="6.5" />
        <circle r="34" fill="none" stroke={m.edge} strokeWidth="1.8" />
        {studs.map(a => (
          <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 38} cy={Math.sin((a * Math.PI) / 180) * 38} r="1.7" fill={m.light} stroke={m.edge} strokeWidth="0.5" />
        ))}
        {spokes.map(a => (
          <g key={a} transform={`rotate(${a})`}>
            <path d="M-3.2 -11 L-1.6 -33 L1.6 -33 L3.2 -11 Z" fill={`url(#${gid}-s)`} stroke={m.edge} strokeWidth="1" strokeLinejoin="round" />
            <circle cy="-36" r="3.4" fill={`url(#${gid}-r)`} stroke={m.edge} strokeWidth="1" />
          </g>
        ))}
        <circle r="12" fill={`url(#${gid}-r)`} stroke={m.edge} strokeWidth="2" />
        <circle r="7.2" fill="none" stroke={m.edge} strokeWidth="1" />
        <circle r="4.2" fill="#fff6d6" stroke={m.edge} strokeWidth="1.2" />
      </g>
      <path d="M34 98 L66 98 L72 110 L28 110 Z" fill={`url(#${gid}-s)`} stroke={m.edge} strokeWidth="1.6" strokeLinejoin="round" />
      <rect x="44" y="90" width="12" height="9" fill={m.mid} stroke={m.edge} strokeWidth="1.2" />
    </svg>
  );
}

// A smiling sun: rays all around, a round face with eyes, rosy cheeks and a smile, on a small stand.
export function JoySun({ tier = 1, size = 96, className = '' }) {
  const m = METALS[JOY_AWARDS[tier - 1].metal];
  const gid = `sun-${tier}`;
  const rays = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg viewBox="0 0 100 112" width={size} height={size * 1.12} className={className} role="img" aria-label={JOY_AWARDS[tier - 1].en}>
      <defs>
        <radialGradient id={`${gid}-f`} cx="0.35" cy="0.3" r="0.85">
          <stop offset="0" stopColor={m.light} /><stop offset="0.55" stopColor={m.mid} /><stop offset="1" stopColor={m.dark} />
        </radialGradient>
        <linearGradient id={`${gid}-s`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={m.dark} /><stop offset="0.4" stopColor={m.light} /><stop offset="1" stopColor={m.dark} />
        </linearGradient>
        <radialGradient id={`${gid}-g`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff8c8" stopOpacity="0.85" /><stop offset="1" stopColor="#fff8c8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="48" r="47" fill={`url(#${gid}-g)`} />
      <g transform="translate(50 48)">
        {rays.map(a => (
          <path key={a} transform={`rotate(${a})`} d="M-6 -30 L0 -46 L6 -30 Z" fill={`url(#${gid}-f)`} stroke={m.edge} strokeWidth="1.2" strokeLinejoin="round" />
        ))}
        <circle r="31" fill={`url(#${gid}-f)`} stroke={m.edge} strokeWidth="2.4" />
        <circle r="26" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.5" />
        <ellipse cx="-10" cy="-7" rx="3.6" ry="4.8" fill="#3b2a0c" />
        <ellipse cx="10" cy="-7" rx="3.6" ry="4.8" fill="#3b2a0c" />
        <circle cx="-9" cy="-9" r="1.3" fill="#fff" /><circle cx="11" cy="-9" r="1.3" fill="#fff" />
        <ellipse cx="-17" cy="6" rx="5" ry="3.2" fill="#ff8a80" fillOpacity="0.7" />
        <ellipse cx="17" cy="6" rx="5" ry="3.2" fill="#ff8a80" fillOpacity="0.7" />
        <path d="M-13 6 Q0 24 13 6" fill="#7a1f1f" stroke="#3b2a0c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-8 11 Q0 17 8 11" fill="#ff7b7b" />
      </g>
      <path d="M34 98 L66 98 L72 110 L28 110 Z" fill={`url(#${gid}-s)`} stroke={m.edge} strokeWidth="1.6" strokeLinejoin="round" />
      <rect x="44" y="92" width="12" height="7" fill={m.mid} stroke={m.edge} strokeWidth="1.2" />
    </svg>
  );
}

// An open book on a small stand, with the symbol of the study app above it.
export function StudyBook({ kind = 'ss', tier = 1, size = 96, className = '' }) {
  const list = LISTS[kind];
  const m = METALS[list[tier - 1].metal];
  const gid = `book-${kind}-${tier}`;
  return (
    <svg viewBox="0 0 100 112" width={size} height={size * 1.12} className={className} role="img" aria-label={list[tier - 1].en}>
      <defs>
        <linearGradient id={`${gid}-s`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={m.dark} /><stop offset="0.4" stopColor={m.light} /><stop offset="1" stopColor={m.dark} />
        </linearGradient>
        <radialGradient id={`${gid}-g`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff8c8" stopOpacity="0.85" /><stop offset="1" stopColor="#fff8c8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="48" r="47" fill={`url(#${gid}-g)`} />
      <text x="50" y="26" textAnchor="middle" fontSize="24">{STUDY_SYMBOL[kind]}</text>
      <path d="M8 40 Q29 34 50 44 L50 82 Q29 72 8 78 Z" fill="#fffdf2" stroke={m.edge} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M92 40 Q71 34 50 44 L50 82 Q71 72 92 78 Z" fill="#fff8de" stroke={m.edge} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M4 44 L8 40 L8 78 L4 82 Z" fill={`url(#${gid}-s)`} stroke={m.edge} strokeWidth="1.4" /><path d="M96 44 L92 40 L92 78 L96 82 Z" fill={`url(#${gid}-s)`} stroke={m.edge} strokeWidth="1.4" />
      <g stroke={m.mid} strokeWidth="2" strokeLinecap="round" opacity="0.8">
        <path d="M15 50 Q30 47 44 54" /><path d="M15 58 Q30 55 44 62" /><path d="M15 66 Q30 63 44 70" />
        <path d="M85 50 Q70 47 56 54" /><path d="M85 58 Q70 55 56 62" /><path d="M85 66 Q70 63 56 70" />
      </g>
      <path d="M34 98 L66 98 L72 110 L28 110 Z" fill={`url(#${gid}-s)`} stroke={m.edge} strokeWidth="1.6" strokeLinejoin="round" />
      <rect x="44" y="84" width="12" height="15" fill={m.mid} stroke={m.edge} strokeWidth="1.2" />
    </svg>
  );
}

// A wrapped gift box with a ribbon and bow, on a small stand.
export function NatureGift({ tier = 1, size = 96, className = '' }) {
  const m = METALS[NATURE_AWARDS[tier - 1].metal];
  const gid = `gift-${tier}`;
  return (
    <svg viewBox="0 0 100 112" width={size} height={size * 1.12} className={className} role="img" aria-label={NATURE_AWARDS[tier - 1].en}>
      <defs>
        <linearGradient id={`${gid}-s`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={m.dark} /><stop offset="0.4" stopColor={m.light} /><stop offset="1" stopColor={m.dark} />
        </linearGradient>
        <radialGradient id={`${gid}-g`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff8c8" stopOpacity="0.85" /><stop offset="1" stopColor="#fff8c8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="48" r="47" fill={`url(#${gid}-g)`} />
      <rect x="20" y="44" width="60" height="42" rx="3" fill={`url(#${gid}-s)`} stroke={m.edge} strokeWidth="2" />
      <rect x="16" y="34" width="68" height="14" rx="3" fill={m.mid} stroke={m.edge} strokeWidth="2" />
      <rect x="44" y="34" width="12" height="52" fill="#2e9e5b" stroke="#1b6b3a" strokeWidth="1.4" />
      <path d="M50 34 C36 14 22 24 40 34 Z" fill="#43c179" stroke="#1b6b3a" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M50 34 C64 14 78 24 60 34 Z" fill="#43c179" stroke="#1b6b3a" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="50" cy="34" r="4.5" fill="#2e9e5b" stroke="#1b6b3a" strokeWidth="1.4" />
      <path d="M34 98 L66 98 L72 110 L28 110 Z" fill={`url(#${gid}-s)`} stroke={m.edge} strokeWidth="1.6" strokeLinejoin="round" />
      <rect x="44" y="86" width="12" height="13" fill={m.mid} stroke={m.edge} strokeWidth="1.2" />
    </svg>
  );
}

export function AwardEmblem({ kind, tier, size }) {
  if (kind === 'nature') return <NatureGift tier={tier} size={size} />;
  if (STUDY_KINDS.includes(kind)) return <StudyBook kind={kind} tier={tier} size={size} />;
  if (kind === 'holy') return <DhammaWheel tier={tier} size={size} />;
  if (kind === 'joy') return <JoySun tier={tier} size={size} />;
  return <TrophyCup tier={tier} size={size} />;
}

// a small medal (with ribbon) for the corner of an Avatar picture; the holy one carries a tiny wheel
export function AwardMedal({ kind = 'trophy', tier = 1, size = 26 }) {
  const list = LISTS[kind] || AWARDS;
  const m = METALS[list[tier - 1].metal];
  const gid = `medal-${kind}-${tier}`;
  return (
    <svg viewBox="0 0 40 52" width={size} height={size * 1.3} aria-label={list[tier - 1].en} style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.45))' }}>
      <defs>
        <radialGradient id={gid} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor={m.light} /><stop offset="0.55" stopColor={m.mid} /><stop offset="1" stopColor={m.dark} />
        </radialGradient>
      </defs>
      <path d="M9 0 L20 22 L14 24 L2 2 Z" fill={kind === 'nature' ? '#1e7a46' : kind === 'holy' ? '#b9770e' : kind === 'joy' ? '#e67e22' : STUDY_KINDS.includes(kind) ? '#1f6f8b' : '#c0392b'} /><path d="M31 0 L20 22 L26 24 L38 2 Z" fill={kind === 'nature' ? '#2e9e5b' : kind === 'holy' ? '#e08e0b' : kind === 'joy' ? '#f5a623' : STUDY_KINDS.includes(kind) ? '#2a9bc0' : '#e74c3c'} />
      <circle cx="20" cy="33" r="15" fill={`url(#${gid})`} stroke={m.edge} strokeWidth="2" />
      <circle cx="20" cy="33" r="10.5" fill="none" stroke={m.edge} strokeOpacity="0.55" strokeWidth="1.2" />
      {kind === 'nature' ? (
        <g transform="translate(20 33)" fill="#fffbe0" stroke={m.edge} strokeWidth="0.9" strokeLinejoin="round">
          <rect x="-8" y="-3" width="16" height="11" rx="1" /><rect x="-9" y="-6" width="18" height="4" rx="1" /><rect x="-1.5" y="-6" width="3" height="14" fill="#2e9e5b" stroke="none" />
        </g>
      ) : STUDY_KINDS.includes(kind) ? (
        <g transform="translate(20 33)" fill="#fffbe0" stroke={m.edge} strokeWidth="0.9" strokeLinejoin="round">
          <path d="M-9 -5 Q-4.5 -7 0 -4 L0 7 Q-4.5 4 -9 6 Z" /><path d="M9 -5 Q4.5 -7 0 -4 L0 7 Q4.5 4 9 6 Z" />
        </g>
      ) : kind === 'joy' ? (
        <g transform="translate(20 33)" fill="none" stroke="#fffbe0" strokeLinecap="round">
          {Array.from({ length: 8 }, (_, i) => <line key={i} x1="0" y1="-8" x2="0" y2="-11" strokeWidth="1.6" transform={`rotate(${i * 45})`} />)}
          <circle cx="-2.8" cy="-1.5" r="1.1" fill="#fffbe0" stroke="none" /><circle cx="2.8" cy="-1.5" r="1.1" fill="#fffbe0" stroke="none" />
          <path d="M-4 2 Q0 6.5 4 2" strokeWidth="1.5" />
        </g>
      ) : kind === 'holy' ? (
        <g transform="translate(20 33)" stroke="#fffbe0" strokeWidth="1.6" strokeLinecap="round" fill="none">
          {Array.from({ length: 8 }, (_, i) => <line key={i} x1="0" y1="-3" x2="0" y2="-8.5" transform={`rotate(${i * 45})`} />)}
          <circle r="2.2" fill="#fffbe0" stroke="none" />
        </g>
      ) : (
        <polygon points="20,24 22.6,30 29,30 23.8,34 25.8,40.5 20,36.6 14.2,40.5 16.2,34 11,30 17.4,30" fill="#fffbe0" stroke={m.edge} strokeWidth="0.9" />
      )}
    </svg>
  );
}

const fmtDate = (iso) => { try { return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return ''; } };

// the engraved plaque: wooden frame, metal plate, the award, the student's name and what was achieved
export function AwardPlaque({ award, compact = false }) {
  const { kind, tier, name, count, info, generatedAt } = award;
  const m = METALS[info.metal];
  const engraved = { color: '#3b2a0c', textShadow: '0 1px 0 rgba(255,255,255,.65), 0 -1px 0 rgba(0,0,0,.25)' };
  const what = kind === 'nature' ? `🎁 ${count} friends given a gift` : STUDY_KINDS.includes(kind) ? `📖 ${count} ${STUDY_WHAT[kind]}` : kind === 'holy' ? `🪷 ${count} lotus flowers` : kind === 'joy' ? `☀️ ${count} classes` : `🏆 ${count} trophies`;
  return (
    <div
      className="rounded-2xl p-1.5 shadow-xl w-full"
      style={{ background: 'linear-gradient(135deg,#7b4a21,#b27535 45%,#6b3d17)', border: '2px solid #4a2a0e' }}
    >
      <div
        className="rounded-xl px-3 py-2"
        style={{ background: `linear-gradient(160deg, ${m.plate[0]}, ${m.plate[1]} 55%, ${m.plate[2]})`, border: `2px solid ${m.edge}`, boxShadow: 'inset 0 0 10px rgba(0,0,0,.25)' }}
      >
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0"><AwardEmblem kind={kind} tier={tier} size={compact ? 46 : 64} /></div>
          <div className="text-left min-w-0 flex-1">
            <p className={`${compact ? 'text-[10px]' : 'text-xs'} tracking-wider font-extrabold uppercase leading-tight`} style={engraved}>{info.en}</p>
            <div className="my-1 h-px" style={{ background: `linear-gradient(90deg, ${m.edge}, transparent)` }} />
            <p className={`${compact ? 'text-sm' : 'text-lg'} font-black break-words leading-tight`} style={engraved}>{name}</p>
            <p className={`${compact ? 'text-[11px]' : 'text-sm'} font-bold mt-0.5`} style={engraved}>{what}</p>
            {!compact && generatedAt && <p className="text-[11px] mt-0.5 font-semibold opacity-80" style={engraved}>{fmtDate(generatedAt)}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

// the three winners together, gold in the middle
export function HallOfExcellence({ renderName }) {
  const { trophy } = useTopThree();
  if (trophy.length === 0) return null;
  // one column for each place (silver on the left, gold in the middle, bronze on the right); students tied on a place stand together
  const columns = [2, 1, 3].map(t => ({ tier: t, students: trophy.filter(s => s.tier === t) })).filter(c => c.students.length > 0);
  const heights = { 1: 'h-20', 2: 'h-14', 3: 'h-10' };
  return (
    <div className="mb-6 rounded-2xl p-4" style={{ background: 'linear-gradient(180deg,#fff8e1,#ffe9b0)', border: '2px solid #e0b43a' }}>
      <p className="text-center font-extrabold text-amber-800 mb-3">🏛️ Hall of Excellence</p>
      <div className="flex items-end justify-center gap-2 sm:gap-5">
        {columns.map(c => (
          <div key={c.tier} className="flex flex-col items-center w-24 sm:w-32">
            <TrophyCup tier={c.tier} size={c.tier === 1 ? 84 : 64} />
            {c.students.map(s => (
              <p key={s.id || s.name} className="text-xs font-bold text-gray-800 text-center break-words mt-1">{renderName ? renderName(s.name) : s.name}</p>
            ))}
            <p className="text-xs font-black text-amber-700">🏆 {c.students[0].count}</p>
            <div className={`w-full ${heights[c.tier]} mt-1 rounded-t-lg flex items-start justify-center pt-1 text-white font-black text-lg`} style={{ background: `linear-gradient(180deg, ${METALS[AWARDS[c.tier - 1].metal].mid}, ${METALS[AWARDS[c.tier - 1].metal].dark})` }}>{c.tier}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// the rank of a student in the Shrine Room list (1-3 wear a wheel)
export function HolyRankBadge({ rank }) {
  if (rank > 3) return <span className="w-8 text-center text-sm font-bold text-gray-400">{rank}</span>;
  return <span className="w-8 flex justify-center"><DhammaWheel tier={rank} size={26} /></span>;
}
