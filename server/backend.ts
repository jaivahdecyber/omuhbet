import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseAppConfig {
  projectId: string;
  firestoreDatabaseId: string;
}

function loadFirebaseAppConfig(): FirebaseAppConfig {
  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(__dirname, '..', 'firebase-applet-config.json'),
    path.resolve(__dirname, 'firebase-applet-config.json'),
  ];

  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Partial<FirebaseAppConfig>;
      if (parsed.projectId && parsed.firestoreDatabaseId) {
        return {
          projectId: parsed.projectId,
          firestoreDatabaseId: parsed.firestoreDatabaseId,
        };
      }
    }
  }

  return {
    projectId: process.env.FIREBASE_PROJECT_ID || 'peaceful-lightning-0g33w',
    firestoreDatabaseId:
      process.env.FIREBASE_DATABASE_ID ||
      'ai-studio-pigaplaytanzania-cad634ac-8efa-485b-a6ad-f89fdc945082',
  };
}

const firebaseAppConfig = loadFirebaseAppConfig();

const HARAKAPAY_BASE_URL = 'https://harakapay.net';
const BOOTSTRAP_ADMIN_EMAIL = 'sudowhoamiadmin@gmail.com';

export interface BackendRequest {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  query?: Record<string, unknown>;
  params?: Record<string, string | undefined>;
}

export interface BackendResponse {
  status: (code: number) => {
    json: (body: unknown) => unknown;
  };
  json: (body: unknown) => unknown;
}

type FeedSport = 'football' | 'basketball' | 'mma';
type GameLifecycleStatus = 'upcoming' | 'live' | 'completed';

interface FeedSource {
  path: string;
  sport: FeedSport;
  leagueId: string;
  leagueName: string;
  countryId: string;
  countryName: string;
  countryFlag: string;
  priority: number;
}

export interface LiveFeedFixture {
  id: string;
  sport: FeedSport;
  countryId: string;
  countryName: string;
  countryFlag: string;
  leagueId: string;
  leagueName: string;
  homeTeam: string;
  awayTeam: string;
  kickoff: string;
  matchDate: string;
  startTimeIso: string;
  timeBucket: 'today' | 'tomorrow' | 'weekend';
  gameStatus: GameLifecycleStatus;
  isLive: boolean;
  liveMinute: string;
  homeScore: number;
  awayScore: number;
  twoWayOnly: boolean;
  suggestedOdds1: number;
  suggestedOddsX?: number;
  suggestedOdds2: number;
  source: 'espn';
}

const FEED_SOURCES: FeedSource[] = [
  {
    path: 'soccer/eng.1',
    sport: 'football',
    leagueId: 'epl',
    leagueName: 'English Premier League',
    countryId: 'england',
    countryName: 'England',
    countryFlag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    priority: 10,
  },
  {
    path: 'soccer/uefa.champions',
    sport: 'football',
    leagueId: 'ucl',
    leagueName: 'UEFA Champions League',
    countryId: 'europe',
    countryName: 'Europe',
    countryFlag: '🇪🇺',
    priority: 10,
  },
  {
    path: 'soccer/uefa.europa',
    sport: 'football',
    leagueId: 'uel',
    leagueName: 'UEFA Europa League',
    countryId: 'europe',
    countryName: 'Europe',
    countryFlag: '🇪🇺',
    priority: 9,
  },
  {
    path: 'soccer/caf.champions',
    sport: 'football',
    leagueId: 'caf-cl',
    leagueName: 'CAF Champions League',
    countryId: 'africa',
    countryName: 'Africa',
    countryFlag: '🌍',
    priority: 10,
  },
  {
    path: 'soccer/esp.1',
    sport: 'football',
    leagueId: 'laliga',
    leagueName: 'La Liga',
    countryId: 'spain',
    countryName: 'Spain',
    countryFlag: '🇪🇸',
    priority: 9,
  },
  {
    path: 'soccer/ita.1',
    sport: 'football',
    leagueId: 'serie-a',
    leagueName: 'Serie A',
    countryId: 'italy',
    countryName: 'Italy',
    countryFlag: '🇮🇹',
    priority: 9,
  },
  {
    path: 'soccer/ger.1',
    sport: 'football',
    leagueId: 'bundesliga',
    leagueName: 'Bundesliga',
    countryId: 'germany',
    countryName: 'Germany',
    countryFlag: '🇩🇪',
    priority: 9,
  },
  {
    path: 'soccer/fra.1',
    sport: 'football',
    leagueId: 'ligue-1',
    leagueName: 'Ligue 1',
    countryId: 'france',
    countryName: 'France',
    countryFlag: '🇫🇷',
    priority: 8,
  },
  {
    path: 'basketball/nba',
    sport: 'basketball',
    leagueId: 'nba',
    leagueName: 'NBA',
    countryId: 'usa',
    countryName: 'USA',
    countryFlag: '🇺🇸',
    priority: 8,
  },
  {
    path: 'mma/ufc',
    sport: 'mma',
    leagueId: 'ufc',
    leagueName: 'UFC',
    countryId: 'world',
    countryName: 'World',
    countryFlag: '🌍',
    priority: 7,
  },
  {
    path: 'soccer/all',
    sport: 'football',
    leagueId: 'intl-football',
    leagueName: 'World Football',
    countryId: 'world',
    countryName: 'World',
    countryFlag: '🌍',
    priority: 1,
  },
];

const COUNTRY_FLAG_MAP: Record<string, string> = {
  England: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  Spain: '🇪🇸',
  Italy: '🇮🇹',
  Germany: '🇩🇪',
  France: '🇫🇷',
  Tanzania: '🇹🇿',
  Brazil: '🇧🇷',
  Portugal: '🇵🇹',
  Netherlands: '🇳🇱',
  Turkey: '🇹🇷',
  USA: '🇺🇸',
  'United States': '🇺🇸',
  Argentina: '🇦🇷',
  Scotland: '🏴󠁧󠁢󠁳󠁣󠁴󠁿',
};

export function getEatDateString(dateObj: Date): string {
  const eatMs = dateObj.getTime() + 3 * 60 * 60 * 1000;
  const d = new Date(eatMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getEatClockLabel(dateObj: Date, todayEat: string, tomorrowEat: string): string {
  const eatMs = dateObj.getTime() + 3 * 60 * 60 * 1000;
  const d = new Date(eatMs);
  const dateStr = getEatDateString(dateObj);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  if (dateStr === todayEat) return `Today ${hh}:${mm} EAT`;
  if (dateStr === tomorrowEat) return `Tomorrow ${hh}:${mm} EAT`;
  return `${dateStr.slice(5)} ${hh}:${mm} EAT`;
}

function slugToTitle(slug?: string): string {
  if (!slug) return '';
  const cleaned = slug.replace(/^\d{4}(-\d{2})?-/, '');
  return cleaned
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
    .slice(0, 70);
}

function deterministicOdds(seedId: string, twoWay: boolean) {
  let hash = 0;
  for (let i = 0; i < seedId.length; i++) {
    hash = (hash * 31 + seedId.charCodeAt(i)) % 10000;
  }
  const base1 = Number((1.45 + (hash % 180) / 100).toFixed(2));
  const base2 = Number((1.75 + ((hash >> 3) % 240) / 100).toFixed(2));
  const baseX = twoWay ? undefined : Number((2.9 + ((hash >> 2) % 90) / 100).toFixed(2));
  return { o1: base1, oX: baseX, o2: base2 };
}

let cachedFixtures: { timestamp: number; data: LiveFeedFixture[]; eatDate: string } | null = null;
const CACHE_TTL_MS = 20_000;

export async function fetchLiveFixtures(): Promise<{
  fixtures: LiveFeedFixture[];
  eatDate: string;
}> {
  const now = new Date();
  const todayEat = getEatDateString(now);
  const tomorrowEat = getEatDateString(new Date(now.getTime() + 24 * 60 * 60 * 1000));

  if (cachedFixtures && Date.now() - cachedFixtures.timestamp < CACHE_TTL_MS) {
    return { fixtures: cachedFixtures.data, eatDate: cachedFixtures.eatDate };
  }

  const results = await Promise.all(
    FEED_SOURCES.map(async (src) => {
      try {
        const res = await fetch(
          `https://site.api.espn.com/apis/site/v2/sports/${src.path}/scoreboard`,
          { signal: AbortSignal.timeout(7000) }
        );
        if (!res.ok) return [];
        const json = (await res.json()) as {
          events?: Array<{
            id?: string;
            date?: string;
            season?: { slug?: string };
            venue?: { address?: { country?: string } };
            status?: {
              displayClock?: string;
              type?: { state?: string; shortDetail?: string };
            };
            competitions?: Array<{
              competitors?: Array<{
                homeAway?: string;
                score?: string;
                team?: { displayName?: string };
                athlete?: { displayName?: string };
              }>;
            }>;
          }>;
        };

        const events = json.events || [];
        return events.map((ev) => ({ src, ev }));
      } catch {
        return [];
      }
    })
  );

  const byId = new Map<string, { fixture: LiveFeedFixture; priority: number }>();

  for (const group of results) {
    for (const { src, ev } of group) {
      const rawId = String(ev.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
      if (!rawId || !ev.date) continue;
      const comps = ev.competitions?.[0]?.competitors || [];
      if (comps.length < 2) continue;

      const homeComp = comps.find((c) => c.homeAway === 'home') || comps[0];
      const awayComp = comps.find((c) => c.homeAway === 'away') || comps[1];
      const homeTeam = (
        homeComp?.team?.displayName ||
        homeComp?.athlete?.displayName ||
        ''
      )
        .trim()
        .slice(0, 80);
      const awayTeam = (
        awayComp?.team?.displayName ||
        awayComp?.athlete?.displayName ||
        ''
      )
        .trim()
        .slice(0, 80);
      if (!homeTeam || !awayTeam) continue;

      const startDate = new Date(ev.date);
      if (Number.isNaN(startDate.getTime())) continue;
      const matchDate = getEatDateString(startDate);

      if (matchDate < todayEat) continue;

      const espnState = ev.status?.type?.state;
      const gameStatus: GameLifecycleStatus =
        espnState === 'in'
          ? 'live'
          : espnState === 'post'
          ? 'completed'
          : 'upcoming';

      const isLive = gameStatus === 'live';
      const detail = String(ev.status?.type?.shortDetail || '').slice(0, 28);
      const clock = String(ev.status?.displayClock || '').slice(0, 20);
      const liveMinute =
        gameStatus === 'live'
          ? clock && clock !== '0:00' && clock !== "0'"
            ? clock
            : detail || 'LIVE'
          : gameStatus === 'completed'
          ? detail || 'FT'
          : '';

      const venueCountry = ev.venue?.address?.country?.trim();
      const countryName =
        src.priority > 1 ? src.countryName : venueCountry || src.countryName;
      const countryId =
        countryName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .slice(0, 36) || 'world';
      const countryFlag =
        src.priority > 1 ? src.countryFlag : COUNTRY_FLAG_MAP[countryName] || '🌍';

      const inferredLeague =
        src.priority > 1 ? src.leagueName : slugToTitle(ev.season?.slug) || src.leagueName;
      const leagueId =
        src.priority > 1
          ? src.leagueId
          : inferredLeague
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .slice(0, 36) || src.leagueId;

      const twoWayOnly = src.sport !== 'football';
      const id = `espn-${rawId}`.slice(0, 80);
      const { o1, oX, o2 } = deterministicOdds(id, twoWayOnly);

      const timeBucket: 'today' | 'tomorrow' | 'weekend' =
        matchDate === todayEat
          ? 'today'
          : matchDate === tomorrowEat
          ? 'tomorrow'
          : 'weekend';

      const fixture: LiveFeedFixture = {
        id,
        sport: src.sport,
        countryId,
        countryName: countryName.slice(0, 60),
        countryFlag,
        leagueId,
        leagueName: inferredLeague.slice(0, 80),
        homeTeam,
        awayTeam,
        kickoff:
          gameStatus === 'live'
            ? liveMinute || 'LIVE'
            : gameStatus === 'completed'
            ? 'FT'
            : getEatClockLabel(startDate, todayEat, tomorrowEat),
        matchDate,
        startTimeIso: startDate.toISOString(),
        timeBucket,
        gameStatus,
        isLive,
        liveMinute,
        homeScore: Math.max(0, Number(homeComp?.score || 0) || 0),
        awayScore: Math.max(0, Number(awayComp?.score || 0) || 0),
        twoWayOnly,
        suggestedOdds1: o1,
        suggestedOddsX: oX,
        suggestedOdds2: o2,
        source: 'espn',
      };

      const existing = byId.get(id);
      if (!existing || src.priority > existing.priority) {
        byId.set(id, { fixture, priority: src.priority });
      }
    }
  }

  const fixtures = Array.from(byId.values())
    .map((x) => x.fixture)
    .sort((a, b) => {
      if (a.isLive !== b.isLive) return a.isLive ? -1 : 1;
      return a.startTimeIso.localeCompare(b.startTimeIso);
    });

  cachedFixtures = { timestamp: Date.now(), data: fixtures, eatDate: todayEat };
  return { fixtures, eatDate: todayEat };
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

interface HarakaOrderEntry {
  orderId: string;
  uid: string;
  amount: number;
  status: string;
  createdAt: number;
}

const harakaOrders = new Map<string, HarakaOrderEntry>();
let cachedGoogleCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getGoogleSecureTokenCerts(): Promise<Record<string, string>> {
  if (cachedGoogleCerts && Date.now() < cachedGoogleCerts.expiresAt) {
    return cachedGoogleCerts.certs;
  }
  const res = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',
    { signal: AbortSignal.timeout(7000) }
  );
  if (!res.ok) {
    throw new Error('Failed to load Firebase public verification certificates');
  }
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 300_000;
  const certs = (await res.json()) as Record<string, string>;
  cachedGoogleCerts = { certs, expiresAt: Date.now() + Math.min(maxAgeMs, 3_600_000) };
  return certs;
}

function decodeBase64Url(input: string): Buffer {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

async function verifyFirebaseBearerToken(
  req: BackendRequest
): Promise<{ user: VerifiedFirebaseUser; idToken: string } | null> {
  const rawAuth = req.headers.authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(decodeBase64Url(parts[0]).toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(decodeBase64Url(parts[1]).toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
    };

    if (header.alg !== 'RS256' || !header.kid) return null;
    const projectId = firebaseAppConfig.projectId;
    const nowSec = Math.floor(Date.now() / 1000);

    if (payload.aud !== projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (!payload.sub || typeof payload.sub !== 'string' || payload.sub.length > 128) return null;
    if (!payload.exp || payload.exp <= nowSec) return null;
    if (payload.iat && payload.iat > nowSec + 300) return null;
    if (!payload.email_verified) return null;

    const certs = await getGoogleSecureTokenCerts();
    const certPem = certs[header.kid];
    if (!certPem) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    const sigBuf = decodeBase64Url(parts[2]);
    const valid = verifier.verify(certPem, sigBuf);
    if (!valid) return null;

    return {
      user: {
        uid: payload.sub,
        email: String(payload.email || ''),
        emailVerified: Boolean(payload.email_verified),
      },
      idToken: token,
    };
  } catch {
    return null;
  }
}

async function isVerifiedAdmin(
  user: VerifiedFirebaseUser,
  idToken: string
): Promise<boolean> {
  if (user.email === BOOTSTRAP_ADMIN_EMAIL && user.emailVerified) return true;
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(user.uid)) return false;

  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseAppConfig.projectId
    )}/databases/${encodeURIComponent(
      firebaseAppConfig.firestoreDatabaseId
    )}/documents/admins/${encodeURIComponent(user.uid)}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken}` },
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function userOwnsPendingOrderInFirestore(
  uid: string,
  orderId: string,
  idToken: string
): Promise<boolean> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(uid) || !/^[a-zA-Z0-9_-]{4,64}$/.test(orderId)) {
    return false;
  }
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseAppConfig.projectId
    )}/databases/${encodeURIComponent(
      firebaseAppConfig.firestoreDatabaseId
    )}/documents/users/${encodeURIComponent(uid)}/pendingDeposits/${encodeURIComponent(orderId)}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken}` },
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function normalizeTzPhoneForHarakaPay(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[\s\-()]/g, '');
  let normalized = cleaned;
  if (normalized.startsWith('+2550')) {
    normalized = `0${normalized.slice(5)}`;
  } else if (normalized.startsWith('+255')) {
    normalized = `0${normalized.slice(4)}`;
  } else if (normalized.startsWith('2550')) {
    normalized = `0${normalized.slice(4)}`;
  } else if (normalized.startsWith('255')) {
    normalized = `0${normalized.slice(3)}`;
  } else if (/^[67]\d{8}$/.test(normalized)) {
    normalized = `0${normalized}`;
  }
  if (!/^0[67]\d{8}$/.test(normalized)) return null;
  return normalized;
}

function getHarakaPayApiKey(): string | null {
  const key = (process.env.HARAKAPAY_API_KEY || '').trim();
  return key.length >= 10 ? key : null;
}

function getWebhookUrlIfPublicHttps(): string | undefined {
  const candidates = [
    process.env.APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '',
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
  ];

  for (const raw of candidates) {
    const appUrl = (raw || '').trim().replace(/\/+$/, '');
    if (
      appUrl.startsWith('https://') &&
      !appUrl.includes('MY_APP_URL') &&
      !appUrl.includes('localhost') &&
      !appUrl.includes('127.0.0.1')
    ) {
      return `${appUrl}/api/payments/harakapay/webhook`;
    }
  }
  return undefined;
}

async function readJsonBody(req: BackendRequest): Promise<Record<string, unknown>> {
  if (
    req.body &&
    typeof req.body === 'object' &&
    !Array.isArray(req.body) &&
    !Buffer.isBuffer(req.body)
  ) {
    return req.body as Record<string, unknown>;
  }
  if (Buffer.isBuffer(req.body)) {
    try {
      const parsed = JSON.parse(req.body.toString('utf8'));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return {};
    }
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      const parsed = JSON.parse(req.body);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return {};
    }
  }
  const streamReq = req as BackendRequest & AsyncIterable<Buffer | string>;
  if (req.body === undefined && typeof streamReq[Symbol.asyncIterator] === 'function') {
    try {
      const chunks: Buffer[] = [];
      let total = 0;
      for await (const chunk of streamReq) {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
        total += buf.length;
        if (total > 65_536) return {};
        chunks.push(buf);
      }
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
        }
      }
    } catch {
      return {};
    }
  }
  return {};
}

export async function handleLiveFixtures(req: BackendRequest, res: BackendResponse) {
  if (req.method && req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  try {
    const payload = await fetchLiveFixtures();
    res.json(payload);
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Failed to fetch live fixtures',
      fixtures: [],
      eatDate: getEatDateString(new Date()),
    });
  }
}

export async function handleHarakaPayCollect(req: BackendRequest, res: BackendResponse) {
  if (req.method && req.method !== 'POST') {
    res.status(405).json({ success: false, error: 'Method not allowed' });
    return;
  }

  const verified = await verifyFirebaseBearerToken(req);
  if (!verified) {
    res.status(401).json({ success: false, error: 'Authentication required' });
    return;
  }

  const apiKey = getHarakaPayApiKey();
  if (!apiKey) {
    res.status(503).json({
      success: false,
      error:
        'HARAKAPAY_API_KEY is not configured on the server. Add it in Environment Variables / Secrets.',
    });
    return;
  }

  const body = (await readJsonBody(req)) as {
    phone?: unknown;
    amount?: unknown;
    description?: unknown;
  };
  const normalizedPhone = normalizeTzPhoneForHarakaPay(body.phone);
  if (!normalizedPhone) {
    res.status(400).json({
      success: false,
      error: 'Invalid Tanzania mobile number. Use format 07XXXXXXXX or +2557XXXXXXXX.',
    });
    return;
  }

  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount < 100 || amount > 100_000_000) {
    res.status(400).json({
      success: false,
      error: 'Deposit amount must be between TZS 100 and TZS 100,000,000.',
    });
    return;
  }

  const cleanAmount = Math.round(amount);
  const description =
    typeof body.description === 'string' && body.description.trim()
      ? body.description.trim().slice(0, 120)
      : `OMUHBET Deposit (${verified.user.uid.slice(0, 8)})`;

  const webhookUrl = getWebhookUrlIfPublicHttps();
  const requestPayload: Record<string, unknown> = {
    phone: normalizedPhone,
    amount: cleanAmount,
    description,
  };
  if (webhookUrl) {
    requestPayload.webhook_url = webhookUrl;
  }

  try {
    const hpRes = await fetch(`${HARAKAPAY_BASE_URL}/api/v1/collect`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': apiKey,
      },
      body: JSON.stringify(requestPayload),
      signal: AbortSignal.timeout(15000),
    });

    const rawText = await hpRes.text();
    let data: {
      success?: boolean;
      message?: string;
      order_id?: string;
      amount?: number;
      net_amount?: number;
      fee?: number;
      error?: string;
      detail?: string;
    } = {};
    try {
      data = JSON.parse(rawText);
    } catch {
      data = {};
    }

    if (!hpRes.ok || !data.success || !data.order_id) {
      const gatewayMessage =
        data.error ||
        data.message ||
        data.detail ||
        (rawText
          ? `HarakaPay HTTP ${hpRes.status}: ${rawText.slice(0, 140)}`
          : `HarakaPay rejected USSD push request (HTTP ${hpRes.status})`);
      res.status(hpRes.status >= 400 ? hpRes.status : 502).json({
        success: false,
        error: gatewayMessage,
      });
      return;
    }

    harakaOrders.set(data.order_id, {
      orderId: data.order_id,
      uid: verified.user.uid,
      amount: Number(data.amount ?? cleanAmount),
      status: 'pending',
      createdAt: Date.now(),
    });

    res.json({
      success: true,
      message: data.message || 'USSD push sent to phone',
      order_id: data.order_id,
      amount: Number(data.amount ?? cleanAmount),
      net_amount: data.net_amount,
      fee: data.fee,
    });
  } catch (err) {
    res.status(502).json({
      success: false,
      error:
        err instanceof Error ? err.message : 'Unable to reach HarakaPay gateway',
    });
  }
}

export async function handleHarakaPayStatus(
  req: BackendRequest,
  res: BackendResponse,
  rawOrderId?: string
) {
  if (req.method && req.method !== 'GET') {
    res.status(405).json({ success: false, error: 'Method not allowed' });
    return;
  }

  const verified = await verifyFirebaseBearerToken(req);
  if (!verified) {
    res.status(401).json({ success: false, error: 'Authentication required' });
    return;
  }

  const queryOrder = req.query?.orderId;
  const fromQuery = Array.isArray(queryOrder)
    ? typeof queryOrder[0] === 'string'
      ? queryOrder[0]
      : ''
    : typeof queryOrder === 'string'
    ? queryOrder
    : '';
  const fromParams = req.params?.orderId;
  const orderId = String(rawOrderId || fromParams || fromQuery || '').trim();

  if (!/^[a-zA-Z0-9_-]{4,64}$/.test(orderId)) {
    res.status(400).json({ success: false, error: 'Invalid order_id format' });
    return;
  }

  const cachedOrder = harakaOrders.get(orderId);
  let authorized = Boolean(cachedOrder && cachedOrder.uid === verified.user.uid);
  if (!authorized) {
    authorized = await userOwnsPendingOrderInFirestore(
      verified.user.uid,
      orderId,
      verified.idToken
    );
  }
  if (!authorized) {
    authorized = await isVerifiedAdmin(verified.user, verified.idToken);
  }
  if (!authorized) {
    res.status(403).json({ success: false, error: 'Access denied for this payment order' });
    return;
  }

  const apiKey = getHarakaPayApiKey();
  if (!apiKey) {
    res.status(503).json({
      success: false,
      error: 'HARAKAPAY_API_KEY is not configured on the server.',
    });
    return;
  }

  try {
    const hpRes = await fetch(
      `${HARAKAPAY_BASE_URL}/api/v1/status/${encodeURIComponent(orderId)}`,
      {
        headers: { 'X-API-Key': apiKey },
        signal: AbortSignal.timeout(12000),
      }
    );

    const rawText = await hpRes.text();
    let data: {
      success?: boolean;
      payment?: {
        order_id?: string;
        status?: string;
        amount?: number;
        net_amount?: number;
        fee_amount?: number;
        created_at?: string;
        completed_at?: string;
      };
      error?: string;
      message?: string;
      detail?: string;
    } = {};
    try {
      data = JSON.parse(rawText);
    } catch {
      data = {};
    }

    if (!hpRes.ok || !data.success || !data.payment) {
      const gatewayMessage =
        data.error ||
        data.message ||
        data.detail ||
        (rawText
          ? `HarakaPay HTTP ${hpRes.status}: ${rawText.slice(0, 140)}`
          : `Failed to check HarakaPay payment status (HTTP ${hpRes.status})`);
      res.status(hpRes.status >= 400 ? hpRes.status : 502).json({
        success: false,
        error: gatewayMessage,
      });
      return;
    }

    if (cachedOrder && data.payment.status) {
      cachedOrder.status = data.payment.status;
    }

    res.json({
      success: true,
      payment: data.payment,
    });
  } catch (err) {
    res.status(502).json({
      success: false,
      error:
        err instanceof Error ? err.message : 'Unable to check HarakaPay status',
    });
  }
}

export async function handleHarakaPayWebhook(req: BackendRequest, res: BackendResponse) {
  if (req.method && req.method !== 'POST') {
    res.status(405).json({ received: false, error: 'Method not allowed' });
    return;
  }

  const body = (await readJsonBody(req)) as { order_id?: unknown };
  const orderId = typeof body.order_id === 'string' ? body.order_id.trim() : '';
  if (!/^[a-zA-Z0-9_-]{4,64}$/.test(orderId)) {
    res.status(400).json({ received: false, error: 'Invalid order_id' });
    return;
  }

  const apiKey = getHarakaPayApiKey();
  if (!apiKey) {
    res.status(200).json({ received: true });
    return;
  }

  try {
    const hpRes = await fetch(
      `${HARAKAPAY_BASE_URL}/api/v1/status/${encodeURIComponent(orderId)}`,
      {
        headers: { 'X-API-Key': apiKey },
        signal: AbortSignal.timeout(10000),
      }
    );
    if (hpRes.ok) {
      const data = (await hpRes.json()) as {
        success?: boolean;
        payment?: { status?: string };
      };
      const existing = harakaOrders.get(orderId);
      if (existing && data.success && data.payment?.status) {
        existing.status = data.payment.status;
      }
    }
  } catch {
    // Acknowledge receipt; client polling also checks HarakaPay status directly
  }

  res.status(200).json({ received: true });
}

export async function handleHarakaPayBalance(req: BackendRequest, res: BackendResponse) {
  if (req.method && req.method !== 'GET') {
    res.status(405).json({ success: false, error: 'Method not allowed' });
    return;
  }

  const verified = await verifyFirebaseBearerToken(req);
  if (!verified) {
    res.status(401).json({ success: false, error: 'Authentication required' });
    return;
  }

  const adminOk = await isVerifiedAdmin(verified.user, verified.idToken);
  if (!adminOk) {
    res.status(403).json({ success: false, error: 'Admin access required' });
    return;
  }

  const apiKey = getHarakaPayApiKey();
  if (!apiKey) {
    res.status(503).json({
      success: false,
      error: 'HARAKAPAY_API_KEY is not configured in Environment Variables / Secrets.',
    });
    return;
  }

  try {
    const hpRes = await fetch(`${HARAKAPAY_BASE_URL}/api/v1/balance`, {
      headers: { 'X-API-Key': apiKey },
      signal: AbortSignal.timeout(10000),
    });
    const rawText = await hpRes.text();
    let data: {
      success?: boolean;
      wallet_balance?: number;
      float_balance?: number;
      error?: string;
      message?: string;
      detail?: string;
    } = {};
    try {
      data = JSON.parse(rawText);
    } catch {
      data = {};
    }

    if (!hpRes.ok || !data.success) {
      const gatewayMessage =
        data.error ||
        data.message ||
        data.detail ||
        (rawText
          ? `HarakaPay HTTP ${hpRes.status}: ${rawText.slice(0, 140)}`
          : `Failed to retrieve HarakaPay balance (HTTP ${hpRes.status})`);
      res.status(hpRes.status >= 400 ? hpRes.status : 502).json({
        success: false,
        error: gatewayMessage,
      });
      return;
    }

    res.json({
      success: true,
      wallet_balance: Number(data.wallet_balance ?? 0),
      float_balance: Number(data.float_balance ?? 0),
    });
  } catch (err) {
    res.status(502).json({
      success: false,
      error:
        err instanceof Error ? err.message : 'Unable to reach HarakaPay balance API',
    });
  }
}
