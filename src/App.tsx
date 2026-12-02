import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ReceiptText, Shield, Wrench, X } from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGooglePopup,
  signOutFirebase,
} from './lib/firebase';
import {
  AdminRole,
  BetSlipSelection,
  CasinoCategory,
  GameLifecycleStatus,
  HarakaPayBalanceResponse,
  HarakaPayCollectResponse,
  HarakaPayStatusResponse,
  JackpotFixture,
  JackpotRound,
  Language,
  LiveFeedFixture,
  LookupSlipResult,
  MainTab,
  Match,
  MatchApprovalStatus,
  MobileMoneyProvider,
  PendingDepositRecord,
  PlacedBet,
  PlatformSettings,
  SportKey,
  UserAccount,
  WalletTransaction,
} from './types/betting';
import {
  calculatePigaBonusPercent,
  DEFAULT_PLATFORM_SETTINGS,
  formatTZS,
  JACKPOT_FIXTURES,
} from './data/sportsData';
import { TRANSLATIONS } from './data/i18n';
import { Header } from './components/Header';
import { SportsbookView } from './components/SportsbookView';
import { BetSlip } from './components/BetSlip';
import { JackpotView } from './components/JackpotView';
import { CasinoView } from './components/CasinoView';
import { MyBetsView } from './components/MyBetsView';
import { WalletModal } from './components/WalletModal';
import { AuthModal } from './components/AuthModal';
import { PigaBonusModal } from './components/PigaBonusModal';
import { ResetPasswordModal } from './components/ResetPasswordModal';
import { AdminPanelView } from './components/AdminPanelView';
import {
  calculateDynamicCashout,
  evaluateBetOutcome,
} from './utils/betSettlement';
import { Footer } from './components/Footer';
import {
  InAppAlert,
  NotificationAlertsBar,
} from './components/NotificationAlertsBar';
import { OfflineIndicator } from './components/PWAInstallButton';
import { playSoundFx } from './utils/soundFx';
import { ComingSoonView } from './components/ComingSoonView';

const BOOTSTRAP_ADMIN_EMAIL = 'sudowhoamiadmin@gmail.com';

function getEatDateNow(): string {
  const eatMs = Date.now() + 3 * 60 * 60 * 1000;
  const d = new Date(eatMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function sanitizeSelections(sels: BetSlipSelection[]): BetSlipSelection[] {
  return sels.slice(0, 20).map((s) => ({
    matchId: String(s.matchId).slice(0, 80),
    outcomeId: String(s.outcomeId).slice(0, 80),
    matchLabel: String(s.matchLabel).slice(0, 140),
    leagueName: String(s.leagueName).slice(0, 100),
    marketName: String(s.marketName).slice(0, 80),
    selectionLabel: String(s.selectionLabel).slice(0, 100),
    odds: Number(s.odds),
    isLive: Boolean(s.isLive),
  }));
}

function firestoreDocToMatch(data: Record<string, unknown>): Match {
  const twoWayOnly = Boolean(data.twoWayOnly);
  const gameStatus =
    (data.gameStatus as GameLifecycleStatus) ||
    (data.isLive ? 'live' : 'upcoming');
  const primarySuspended =
    Boolean(data.primarySuspended) || gameStatus === 'completed';
  const odds1 = Number(data.odds1 ?? 2.0);
  const odds2 = Number(data.odds2 ?? 2.5);
  const oddsX = data.oddsX !== undefined ? Number(data.oddsX) : undefined;
  const id = String(data.id);

  const main = twoWayOnly
    ? [
        { id: `${id}-1`, label: '1', odds: odds1, suspended: primarySuspended },
        { id: `${id}-2`, label: '2', odds: odds2, suspended: primarySuspended },
      ]
    : [
        { id: `${id}-1`, label: '1', odds: odds1, suspended: primarySuspended },
        { id: `${id}-X`, label: 'X', odds: oddsX ?? 3.2, suspended: primarySuspended },
        { id: `${id}-2`, label: '2', odds: odds2, suspended: primarySuspended },
      ];

  return {
    id,
    sport: (data.sport as Exclude<SportKey, 'all'>) || 'football',
    countryId: String(data.countryId || 'world'),
    countryName: String(data.countryName || 'World'),
    countryFlag: String(data.countryFlag || '🌍'),
    leagueId: String(data.leagueId || 'intl-football'),
    leagueName: String(data.leagueName || 'World Football'),
    homeTeam: String(data.homeTeam || 'Home'),
    awayTeam: String(data.awayTeam || 'Away'),
    kickoff: String(data.kickoff || 'Today'),
    timeBucket:
      (data.timeBucket as 'today' | 'tomorrow' | 'weekend') || 'today',
    isLive: gameStatus === 'live' || Boolean(data.isLive),
    liveMinute: data.liveMinute ? String(data.liveMinute) : undefined,
    homeScore:
      data.homeScore !== undefined ? Number(data.homeScore) : 0,
    awayScore:
      data.awayScore !== undefined ? Number(data.awayScore) : 0,
    twoWayOnly,
    primarySuspended,
    approvalStatus:
      (data.approvalStatus as MatchApprovalStatus) || 'pending',
    gameStatus,
    matchDate: data.matchDate ? String(data.matchDate) : undefined,
    startTimeIso: data.startTimeIso ? String(data.startTimeIso) : undefined,
    source: (data.source as 'espn' | 'manual') || 'espn',
    markets: {
      main,
    },
  };
}

export default function App() {
  const [language, setLanguage] = useState<Language>('en');
  const [activeTab, setActiveTab] = useState<MainTab>('sports');
  const [firestoreMatchDocs, setFirestoreMatchDocs] = useState<
    Record<string, Record<string, unknown>>
  >({});
  const [matchesLoaded, setMatchesLoaded] = useState(false);
  const [liveFeedFixtures, setLiveFeedFixtures] = useState<LiveFeedFixture[]>([]);
  const [currentEatDate, setCurrentEatDate] = useState<string>(() => getEatDateNow());
  const [feedSyncing, setFeedSyncing] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState<string>('');
  const [settings, setSettings] = useState<PlatformSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );
  const [jackpotRound, setJackpotRound] = useState<JackpotRound | null>(null);

  const [selectedSport, setSelectedSport] = useState<SportKey>('all');
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [selectedLeague, setSelectedLeague] = useState<string | null>(null);

  const [selections, setSelections] = useState<BetSlipSelection[]>([]);
  const [stake, setStake] = useState<number>(5000);
  const [mobileSlipOpen, setMobileSlipOpen] = useState(false);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [user, setUser] = useState<UserAccount | null>(null);
  const [isAdminGrant, setIsAdminGrant] = useState(false);
  const [adminGrantRole, setAdminGrantRole] = useState<AdminRole | null>(null);
  const [rolePromotionBanner, setRolePromotionBanner] = useState<AdminRole | null>(
    null
  );
  const [placedBets, setPlacedBets] = useState<PlacedBet[]>([]);
  const [betsSnapshotUid, setBetsSnapshotUid] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [pendingDeposits, setPendingDeposits] = useState<PendingDepositRecord[]>([]);
  const [inAppAlerts, setInAppAlerts] = useState<InAppAlert[]>([]);
  const [pushPermission, setPushPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const [walletOpen, setWalletOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [pigaBonusOpen, setPigaBonusOpen] = useState(false);
  const [resetPwdOpen, setResetPwdOpen] = useState(false);

  const pendingPhoneRef = useRef<string>('');
  const lastAutoSyncSignatureRef = useRef<string>('');
  const syncInFlightRef = useRef<boolean>(false);
  const autoSettleSignatureRef = useRef<string>('');
  const autoSettleInFlightRef = useRef<boolean>(false);
  const processingOrdersRef = useRef<Set<string>>(new Set());
  const betsBaselineUidRef = useRef<string | null>(null);
  const knownWonBetIdsRef = useRef<Set<string>>(new Set());
  const depositsBaselineUidRef = useRef<string | null>(null);
  const knownCompletedDepositIdsRef = useRef<Set<string>>(new Set());
  const prevGrantRef = useRef<{ ready: boolean; granted: boolean; role: AdminRole | null }>({
    ready: false,
    granted: false,
    role: null,
  });

  const isBootstrappedOwner =
    firebaseUser?.email === BOOTSTRAP_ADMIN_EMAIL && firebaseUser?.emailVerified;
  const isAdmin = Boolean(isBootstrappedOwner || isAdminGrant);
  const isSuperAdmin = Boolean(
    isBootstrappedOwner || (isAdminGrant && adminGrantRole === 'superadmin')
  );

  const liveFeedById = useMemo(() => {
    const map: Record<string, LiveFeedFixture> = {};
    liveFeedFixtures.forEach((f) => {
      map[f.id] = f;
    });
    return map;
  }, [liveFeedFixtures]);

  // All Firestore match docs (for Admin Console: pending, published, rejected)
  const allAdminMatches = useMemo(() => {
    return Object.values(firestoreMatchDocs)
      .map((docData) => {
        const base = firestoreDocToMatch(docData);
        const live = liveFeedById[base.id];
        if (!live) return base;
        const completed = live.gameStatus === 'completed';
        return {
          ...base,
          gameStatus: live.gameStatus,
          isLive: live.isLive,
          liveMinute: live.liveMinute || base.liveMinute,
          homeScore: live.homeScore,
          awayScore: live.awayScore,
          kickoff: live.kickoff || base.kickoff,
          primarySuspended: base.primarySuspended || completed,
        };
      })
      .sort((a, b) => {
        if (a.isLive !== b.isLive) return a.isLive ? -1 : 1;
        return (a.startTimeIso || '').localeCompare(b.startTimeIso || '');
      });
  }, [firestoreMatchDocs, liveFeedById]);

  // Published matches for Sportsbook players (admin-approved + active matchday)
  const publishedMatches = useMemo(() => {
    return allAdminMatches
      .filter((m) => m.approvalStatus === 'published')
      .filter((m) => !m.matchDate || m.matchDate >= currentEatDate);
  }, [allAdminMatches, currentEatDate]);

  // Active 13-Match Jackpot fixtures: Admin-published round or real upcoming 3-way matches
  const activeJackpotFixtures: JackpotFixture[] = useMemo(() => {
    if (
      jackpotRound &&
      Array.isArray(jackpotRound.fixtures) &&
      jackpotRound.fixtures.length === 13
    ) {
      return jackpotRound.fixtures;
    }
    const realPool = publishedMatches
      .filter(
        (m) =>
          !m.twoWayOnly &&
          m.gameStatus !== 'completed' &&
          m.markets.main.length >= 3
      )
      .slice(0, 13)
      .map(
        (m, idx): JackpotFixture => ({
          id: m.id,
          matchId: m.id,
          order: idx + 1,
          league: m.leagueName,
          homeTeam: m.homeTeam,
          awayTeam: m.awayTeam,
          kickoff: m.kickoff,
          odds1: m.markets.main[0]?.odds ?? 2.1,
          oddsX: m.markets.main[1]?.odds ?? 3.2,
          odds2: m.markets.main[2]?.odds ?? 3.1,
        })
      );
    if (realPool.length === 13) return realPool;
    const usedIds = new Set(realPool.map((f) => f.id));
    const fallbackNeeded = JACKPOT_FIXTURES.filter((f) => !usedIds.has(f.id))
      .slice(0, 13 - realPool.length)
      .map((f, idx) => ({ ...f, order: realPool.length + idx + 1 }));
    return [...realPool, ...fallbackNeeded];
  }, [jackpotRound, publishedMatches]);

  // Combined matches (Firestore + Live Feed) so Bet History always sees live scores & FT Won/Lost results
  const betHistoryMatches = useMemo(() => {
    const map = new Map<string, Match>();
    allAdminMatches.forEach((m) => map.set(m.id, m));
    liveFeedFixtures.forEach((f) => {
      if (!map.has(f.id)) {
        map.set(f.id, {
          id: f.id,
          sport: f.sport,
          countryId: f.countryId,
          countryName: f.countryName,
          countryFlag: f.countryFlag,
          leagueId: f.leagueId,
          leagueName: f.leagueName,
          homeTeam: f.homeTeam,
          awayTeam: f.awayTeam,
          kickoff: f.kickoff,
          timeBucket: f.timeBucket,
          isLive: f.isLive,
          liveMinute: f.liveMinute,
          homeScore: f.homeScore,
          awayScore: f.awayScore,
          primarySuspended: f.gameStatus === 'completed',
          twoWayOnly: f.twoWayOnly,
          approvalStatus: 'published',
          gameStatus: f.gameStatus,
          matchDate: f.matchDate,
          startTimeIso: f.startTimeIso,
          source: 'espn',
          markets: {
            main: [
              { id: `${f.id}-1`, label: '1', odds: f.suggestedOdds1 },
              ...(!f.twoWayOnly && typeof f.suggestedOddsX === 'number'
                ? [{ id: `${f.id}-X`, label: 'X', odds: f.suggestedOddsX }]
                : []),
              { id: `${f.id}-2`, label: '2', odds: f.suggestedOdds2 },
            ],
          },
        });
      }
    });
    return Array.from(map.values());
  }, [allAdminMatches, liveFeedFixtures]);

  // Public listeners: Platform Settings & 13-Match Jackpot Round
  useEffect(() => {
    const unsubSettings = onSnapshot(
      doc(db, 'platform', 'settings'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setSettings({
            minDeposit: Number(d.minDeposit ?? DEFAULT_PLATFORM_SETTINGS.minDeposit),
            maxDeposit: Number(d.maxDeposit ?? DEFAULT_PLATFORM_SETTINGS.maxDeposit),
            minWithdraw: Number(d.minWithdraw ?? DEFAULT_PLATFORM_SETTINGS.minWithdraw),
            minBetStake: Number(d.minBetStake ?? DEFAULT_PLATFORM_SETTINGS.minBetStake),
            jackpotTicketPrice: Number(
              d.jackpotTicketPrice ?? DEFAULT_PLATFORM_SETTINGS.jackpotTicketPrice
            ),
            jackpotPrizePool: Number(
              d.jackpotPrizePool ?? DEFAULT_PLATFORM_SETTINGS.jackpotPrizePool
            ),
            weeklyCashbackPercent: Number(
              d.weeklyCashbackPercent ?? DEFAULT_PLATFORM_SETTINGS.weeklyCashbackPercent
            ),
            pigaBonusMaxPercent: Number(
              d.pigaBonusMaxPercent ?? DEFAULT_PLATFORM_SETTINGS.pigaBonusMaxPercent
            ),
            maintenanceMode: Boolean(d.maintenanceMode),
            slotsComingSoon: Boolean(d.slotsComingSoon),
            liveCasinoComingSoon: Boolean(d.liveCasinoComingSoon),
            skillGamesComingSoon: Boolean(d.skillGamesComingSoon),
            pokerComingSoon: Boolean(d.pokerComingSoon),
            updatedByEmail: String(
              d.updatedByEmail ?? DEFAULT_PLATFORM_SETTINGS.updatedByEmail
            ),
          });
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'platform/settings')
    );

    const unsubJackpot = onSnapshot(
      doc(db, 'platform', 'jackpot'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setJackpotRound({
            roundTitle: String(
              d.roundTitle || 'OMUHBET Weekly 13-Match Jackpot'
            ),
            fixtures: Array.isArray(d.fixtures)
              ? (d.fixtures as JackpotFixture[])
              : [],
            updatedByEmail: String(d.updatedByEmail || ''),
          });
        } else {
          setJackpotRound(null);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'platform/jackpot')
    );

    return () => {
      unsubSettings();
      unsubJackpot();
    };
  }, []);

  // Matches listener: admins see all (pending/published/rejected); players see only published
  useEffect(() => {
    const matchesRef = isAdmin
      ? collection(db, 'matches')
      : query(collection(db, 'matches'), where('approvalStatus', '==', 'published'));

    const unsubMatches = onSnapshot(
      matchesRef,
      (snap) => {
        const nextMap: Record<string, Record<string, unknown>> = {};
        snap.docs.forEach((docSnap) => {
          nextMap[docSnap.id] = {
            ...docSnap.data(),
            id: docSnap.data().id || docSnap.id,
          } as Record<string, unknown>;
        });
        setFirestoreMatchDocs(nextMap);
        setMatchesLoaded(true);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'matches')
    );

    return () => {
      unsubMatches();
    };
  }, [isAdmin]);

  // Poll /api/live-fixtures every 25s for real exact matches & live scores
  const fetchLiveFeedNow = useCallback(async () => {
    setFeedSyncing(true);
    try {
      const res = await fetch('/api/live-fixtures');
      if (!res.ok) return;
      const json = (await res.json()) as {
        fixtures?: LiveFeedFixture[];
        eatDate?: string;
      };
      if (Array.isArray(json.fixtures)) {
        setLiveFeedFixtures(json.fixtures);
      }
      if (json.eatDate) {
        setCurrentEatDate(json.eatDate);
      } else {
        setCurrentEatDate(getEatDateNow());
      }
      setLastSyncAt(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    } catch {
      // Transient network errors keep existing cached feed
    } finally {
      setFeedSyncing(false);
    }
  }, []);

  useEffect(() => {
    fetchLiveFeedNow();
    const timer = setInterval(fetchLiveFeedNow, 25000);
    return () => clearInterval(timer);
  }, [fetchLiveFeedNow]);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      setAuthReady(true);

      if (!fbUser) {
        setUser(null);
        setIsAdminGrant(false);
        setAdminGrantRole(null);
        setRolePromotionBanner(null);
        prevGrantRef.current = { ready: false, granted: false, role: null };
        betsBaselineUidRef.current = null;
        knownWonBetIdsRef.current.clear();
        depositsBaselineUidRef.current = null;
        knownCompletedDepositIdsRef.current.clear();
        setBetsSnapshotUid(null);
        setPlacedBets([]);
        setTransactions([]);
        setPendingDeposits([]);
        setInAppAlerts([]);
        return;
      }

      const userRef = doc(db, 'users', fbUser.uid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const initialPhone = pendingPhoneRef.current.slice(0, 24);
          await setDoc(userRef, {
            uid: fbUser.uid,
            displayName: (fbUser.displayName || 'Player TZ').slice(0, 100),
            email: (fbUser.email || 'player@omuhbet.co.tz').slice(0, 160),
            phone: initialPhone,
            balance: 0,
            bonusBalance: 0,
            totalDeposited: 0,
            suspended: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          pendingPhoneRef.current = '';
        } else if (pendingPhoneRef.current) {
          const nextPhone = pendingPhoneRef.current.slice(0, 24);
          pendingPhoneRef.current = '';
          await updateDoc(userRef, {
            phone: nextPhone,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${fbUser.uid}`);
      }
    });

    return () => unsubscribe();
  }, []);

  // Authenticated User, Admin Grant, Bets & Transactions Listeners
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;

    const unsubUser = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setUser({
            uid: d.uid,
            email: d.email,
            name: d.displayName,
            phone: d.phone || '',
            balance: Number(d.balance ?? 0),
            bonusBalance: Number(d.bonusBalance ?? 0),
            totalDeposited: Number(d.totalDeposited ?? 0),
            suspended: Boolean(d.suspended),
          });
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    );

    const adminDocRef = doc(db, 'admins', uid);
    const applyAdminSnap = (exists: boolean, roleVal: unknown) => {
      const nextRole: AdminRole | null = exists
        ? roleVal === 'superadmin'
          ? 'superadmin'
          : 'admin'
        : null;
      const prev = prevGrantRef.current;
      if (
        prev.ready &&
        exists &&
        (!prev.granted || (nextRole === 'superadmin' && prev.role !== 'superadmin'))
      ) {
        setRolePromotionBanner(nextRole);
      }
      if (!exists) {
        setRolePromotionBanner(null);
      }
      prevGrantRef.current = { ready: true, granted: exists, role: nextRole };
      setIsAdminGrant(exists);
      setAdminGrantRole(nextRole);
    };

    const unsubAdmin = onSnapshot(
      adminDocRef,
      (snap) => {
        applyAdminSnap(snap.exists(), snap.data()?.role);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `admins/${uid}`)
    );

    const refreshAdminFromServer = () => {
      getDocFromServer(adminDocRef)
        .then((snap) => {
          applyAdminSnap(snap.exists(), snap.data()?.role);
        })
        .catch(() => {
          // Live onSnapshot remains active if offline/transient
        });
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshAdminFromServer();
      }
    };
    window.addEventListener('focus', refreshAdminFromServer);
    document.addEventListener('visibilitychange', handleVisibility);

    const betsQuery = query(
      collection(db, 'users', uid, 'bets'),
      where('uid', '==', uid)
    );
    const unsubBets = onSnapshot(
      betsQuery,
      (snap) => {
        const rows: (PlacedBet & { _ms: number })[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          const createdMs =
            typeof d.createdAt?.toMillis === 'function' ? d.createdAt.toMillis() : 0;
          return {
            id: docSnap.id,
            betCode: d.betCode,
            type: d.type,
            placedAt: d.placedAt,
            stake: Number(d.stake),
            totalOdds: Number(d.totalOdds),
            bonusPercent: Number(d.bonusPercent),
            potentialPayout: Number(d.potentialPayout),
            cashoutOffer: Number(d.cashoutOffer),
            status: d.status,
            selections: d.selections || [],
            _ms: createdMs,
          };
        });
        rows.sort((a, b) => b._ms - a._ms);
        setPlacedBets(rows.map(({ _ms: _, ...rest }) => rest));
        setBetsSnapshotUid(uid);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/bets`)
    );

    const txQuery = query(
      collection(db, 'users', uid, 'transactions'),
      where('uid', '==', uid)
    );
    const unsubTx = onSnapshot(
      txQuery,
      (snap) => {
        const rows: (WalletTransaction & { _ms: number })[] = snap.docs.map(
          (docSnap) => {
            const d = docSnap.data();
            const createdMs =
              typeof d.createdAt?.toMillis === 'function' ? d.createdAt.toMillis() : 0;
            return {
              id: docSnap.id,
              type: d.type,
              provider: d.provider,
              amount: Number(d.amount),
              timestamp: d.timestamp,
              reference: d.reference,
              _ms: createdMs,
            };
          }
        );
        rows.sort((a, b) => b._ms - a._ms);
        setTransactions(rows.map(({ _ms: _, ...rest }) => rest));
      },
      (err) =>
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/transactions`)
    );

    const pendingDepositsQuery = query(
      collection(db, 'users', uid, 'pendingDeposits'),
      where('uid', '==', uid)
    );
    const unsubPendingDeposits = onSnapshot(
      pendingDepositsQuery,
      (snap) => {
        const rows: (PendingDepositRecord & { _ms: number })[] = snap.docs.map(
          (docSnap) => {
            const d = docSnap.data();
            const createdMs =
              typeof d.createdAt?.toMillis === 'function' ? d.createdAt.toMillis() : 0;
            return {
              uid: String(d.uid || uid),
              orderId: String(d.orderId || docSnap.id),
              provider: (d.provider as MobileMoneyProvider) || 'mpesa',
              phone: String(d.phone || ''),
              amount: Number(d.amount ?? 0),
              status:
                (d.status as 'pending' | 'completed' | 'failed') || 'pending',
              _ms: createdMs,
            };
          }
        );
        rows.sort((a, b) => b._ms - a._ms);
        const cleanRows = rows.map(({ _ms: _, ...rest }) => rest);

        if (depositsBaselineUidRef.current !== uid) {
          knownCompletedDepositIdsRef.current = new Set(
            cleanRows
              .filter((r) => r.status === 'completed')
              .map((r) => r.orderId)
          );
          depositsBaselineUidRef.current = uid;
        } else {
          const newlyCompleted = cleanRows.filter(
            (r) =>
              r.status === 'completed' &&
              !knownCompletedDepositIdsRef.current.has(r.orderId)
          );
          if (newlyCompleted.length > 0) {
            newlyCompleted.forEach((r) => {
              knownCompletedDepositIdsRef.current.add(r.orderId);
            });
            playSoundFx('deposit');
            const latest = newlyCompleted[0];
            const title = 'Deposit Confirmed!';
            const message = `${formatTZS(latest.amount)} (${latest.provider.toUpperCase()}) added to your OMUHBET wallet.`;
            setInAppAlerts((prev) =>
              [
                {
                  id: `dep-${latest.orderId}`,
                  kind: 'deposit' as const,
                  title,
                  message,
                  actionLabel: 'Open Wallet',
                  onAction: () => setWalletOpen(true),
                },
                ...prev,
              ].slice(0, 4)
            );
            if (
              typeof Notification !== 'undefined' &&
              Notification.permission === 'granted'
            ) {
              try {
                new Notification(title, {
                  body: message,
                  icon: '/pwa-192x192.png',
                });
              } catch {
                // Ignore browser notification failure
              }
            }
          }
        }

        setPendingDeposits(cleanRows);
      },
      (err) =>
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/pendingDeposits`)
    );

    return () => {
      unsubUser();
      unsubAdmin();
      window.removeEventListener('focus', refreshAdminFromServer);
      document.removeEventListener('visibilitychange', handleVisibility);
      unsubBets();
      unsubTx();
      unsubPendingDeposits();
    };
  }, [authReady, firebaseUser]);

  const handleEnablePushAlerts = useCallback(async () => {
    if (typeof Notification === 'undefined') {
      setPushPermission('unsupported');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setPushPermission(perm);
    } catch {
      // Ignore blocked permission prompts
    }
  }, []);

  // Real-time Bet Won Alerts (fires when a bet settles as Won or all legs win live)
  useEffect(() => {
    if (!firebaseUser || betsSnapshotUid !== firebaseUser.uid) return;
    const uid = firebaseUser.uid;

    const wonBets = placedBets.filter((b) => {
      if (b.status === 'won') return true;
      const ev = evaluateBetOutcome(
        b,
        betHistoryMatches,
        settings.jackpotPrizePool
      );
      return ev.effectiveStatus === 'won';
    });

    if (betsBaselineUidRef.current !== uid) {
      knownWonBetIdsRef.current = new Set(wonBets.map((b) => b.id));
      betsBaselineUidRef.current = uid;
      return;
    }

    const newlyWon = wonBets.filter(
      (b) => !knownWonBetIdsRef.current.has(b.id)
    );
    if (newlyWon.length === 0) return;

    newlyWon.forEach((b) => knownWonBetIdsRef.current.add(b.id));
    playSoundFx('win');

    const firstWin = newlyWon[0];
    const ev = evaluateBetOutcome(
      firstWin,
      betHistoryMatches,
      settings.jackpotPrizePool
    );
    const payoutAmt =
      firstWin.type === 'jackpot' &&
      typeof ev.jackpotProjectedPayout === 'number'
        ? ev.jackpotProjectedPayout
        : Math.round(firstWin.potentialPayout);

    const title = language === 'sw' ? 'Mkeka Umeshinda!' : 'Bet Won!';
    const message =
      language === 'sw'
        ? `Tiketi ${firstWin.betCode} imeshinda ${formatTZS(payoutAmt)}.`
        : `Ticket ${firstWin.betCode} won ${formatTZS(payoutAmt)}!`;

    setInAppAlerts((prev) =>
      [
        {
          id: `win-${firstWin.id}`,
          kind: 'bet_won' as const,
          title,
          message,
          actionLabel: language === 'sw' ? 'Tazama Mikeka' : 'View My Bets',
          onAction: () => setActiveTab('mybets'),
        },
        ...prev,
      ].slice(0, 4)
    );

    if (
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification(title, {
          body: message,
          icon: '/pwa-192x192.png',
        });
      } catch {
        // Ignore browser notification failure
      }
    }
  }, [
    firebaseUser,
    betsSnapshotUid,
    placedBets,
    betHistoryMatches,
    settings.jackpotPrizePool,
    language,
  ]);

  // Admin-driven automatic Firestore reconciliation:
  // 1) Import real exact fixtures as 'pending' for admin odds & approval
  // 2) Update live status (upcoming -> live -> completed) & scores on existing fixtures
  // 3) Auto-delete ended-day matches from /matches (never touching /users/{uid}/bets history)
  const syncLiveAndCleanupFirestore = useCallback(
    async (forceRun = false): Promise<{ imported: number; updated: number; deleted: number }> => {
      if (!isAdmin || !matchesLoaded || syncInFlightRef.current) {
        return { imported: 0, updated: 0, deleted: 0 };
      }

      const nowMs = Date.now();
      const eatToday = currentEatDate || getEatDateNow();
      const sig = `${eatToday}|${liveFeedFixtures
        .map((f) => `${f.id}:${f.gameStatus}:${f.homeScore}-${f.awayScore}:${f.liveMinute}`)
        .join(',')}|docs:${Object.keys(firestoreMatchDocs).length}`;

      if (!forceRun && lastAutoSyncSignatureRef.current === sig) {
        return { imported: 0, updated: 0, deleted: 0 };
      }

      syncInFlightRef.current = true;
      lastAutoSyncSignatureRef.current = sig;

      type BatchOp =
        | { type: 'set'; id: string; data: Record<string, unknown> }
        | { type: 'delete'; id: string };

      const ops: BatchOp[] = [];
      let imported = 0;
      let updated = 0;
      let deleted = 0;

      try {
        // 1) Import new real fixtures into pending queue
        for (const f of liveFeedFixtures) {
          if (firestoreMatchDocs[f.id]) continue;
          if (f.matchDate < eatToday) continue;
          if (f.gameStatus === 'completed') continue;

          const payload: Record<string, unknown> = {
            id: f.id,
            sport: f.sport,
            countryId: f.countryId,
            countryName: f.countryName,
            countryFlag: f.countryFlag,
            leagueId: f.leagueId,
            leagueName: f.leagueName,
            homeTeam: f.homeTeam,
            awayTeam: f.awayTeam,
            kickoff: f.kickoff,
            timeBucket: f.timeBucket,
            isLive: f.isLive,
            liveMinute: f.liveMinute,
            homeScore: f.homeScore,
            awayScore: f.awayScore,
            primarySuspended: true,
            odds1: f.suggestedOdds1,
            odds2: f.suggestedOdds2,
            twoWayOnly: f.twoWayOnly,
            approvalStatus: 'pending',
            gameStatus: f.gameStatus,
            matchDate: f.matchDate,
            startTimeIso: f.startTimeIso,
            source: 'espn',
            updatedAt: serverTimestamp(),
          };
          if (!f.twoWayOnly && typeof f.suggestedOddsX === 'number') {
            payload.oddsX = f.suggestedOddsX;
          }
          ops.push({ type: 'set', id: f.id, data: payload });
          imported += 1;
        }

        // 2) Update live lifecycle & scores, and delete ended-day matches
        for (const [docId, raw] of Object.entries(firestoreMatchDocs)) {
          const docMatchDate = raw.matchDate ? String(raw.matchDate) : '';
          const docStartIso = raw.startTimeIso ? String(raw.startTimeIso) : '';
          const startMs = docStartIso ? Date.parse(docStartIso) : NaN;
          const docStatus = String(raw.gameStatus || 'upcoming') as GameLifecycleStatus;
          const isLegacyDoc = !docMatchDate || !/^\d{4}-\d{2}-\d{2}$/.test(docMatchDate);
          const isPastDay = Boolean(docMatchDate && docMatchDate < eatToday);
          const stillActiveMidnightLive =
            docStatus === 'live' &&
            !Number.isNaN(startMs) &&
            nowMs - startMs < 3.5 * 60 * 60 * 1000;

          if (isLegacyDoc || (isPastDay && !stillActiveMidnightLive)) {
            ops.push({ type: 'delete', id: docId });
            deleted += 1;
            continue;
          }

          const live = liveFeedById[docId];
          if (live) {
            const nextSuspended =
              Boolean(raw.primarySuspended) ||
              live.gameStatus === 'completed' ||
              String(raw.approvalStatus) !== 'published';

            const changed =
              String(raw.gameStatus || '') !== live.gameStatus ||
              Boolean(raw.isLive) !== live.isLive ||
              String(raw.liveMinute || '') !== live.liveMinute ||
              Number(raw.homeScore ?? 0) !== live.homeScore ||
              Number(raw.awayScore ?? 0) !== live.awayScore ||
              String(raw.kickoff || '') !== live.kickoff ||
              Boolean(raw.primarySuspended) !== nextSuspended;

            if (changed) {
              const payload: Record<string, unknown> = {
                id: docId,
                sport: String(raw.sport || live.sport),
                countryId: String(raw.countryId || live.countryId),
                countryName: String(raw.countryName || live.countryName),
                countryFlag: String(raw.countryFlag || live.countryFlag),
                leagueId: String(raw.leagueId || live.leagueId),
                leagueName: String(raw.leagueName || live.leagueName),
                homeTeam: String(raw.homeTeam || live.homeTeam),
                awayTeam: String(raw.awayTeam || live.awayTeam),
                kickoff: live.kickoff,
                timeBucket: live.timeBucket,
                isLive: live.isLive,
                liveMinute: live.liveMinute,
                homeScore: live.homeScore,
                awayScore: live.awayScore,
                primarySuspended: nextSuspended,
                odds1: Math.max(1.01, Number(raw.odds1 ?? live.suggestedOdds1)),
                odds2: Math.max(1.01, Number(raw.odds2 ?? live.suggestedOdds2)),
                twoWayOnly: Boolean(raw.twoWayOnly),
                approvalStatus: String(raw.approvalStatus || 'pending'),
                gameStatus: live.gameStatus,
                matchDate: docMatchDate,
                startTimeIso: docStartIso || live.startTimeIso,
                source: String(raw.source || 'espn'),
                updatedAt: serverTimestamp(),
              };
              if (!Boolean(raw.twoWayOnly) && raw.oddsX !== undefined) {
                payload.oddsX = Math.max(1.01, Number(raw.oddsX));
              }
              ops.push({ type: 'set', id: docId, data: payload });
              updated += 1;
            }
          } else if (String(raw.source) === 'manual' && !Number.isNaN(startMs)) {
            let nextStatus: GameLifecycleStatus = docStatus;
            let nextIsLive = Boolean(raw.isLive);
            let nextMinute = String(raw.liveMinute || '');
            let nextKickoff = String(raw.kickoff || 'Today');
            let nextSuspended = Boolean(raw.primarySuspended);

            if (nowMs >= startMs + 150 * 60 * 1000) {
              nextStatus = 'completed';
              nextIsLive = false;
              nextMinute = 'FT';
              nextKickoff = 'FT';
              nextSuspended = true;
            } else if (nowMs >= startMs && docStatus === 'upcoming') {
              nextStatus = 'live';
              nextIsLive = true;
              const mins = Math.max(1, Math.floor((nowMs - startMs) / 60000));
              nextMinute = `${mins} min`;
              nextKickoff = `${mins} min`;
            }

            if (
              nextStatus !== docStatus ||
              nextIsLive !== Boolean(raw.isLive) ||
              nextSuspended !== Boolean(raw.primarySuspended)
            ) {
              const payload: Record<string, unknown> = {
                id: docId,
                sport: String(raw.sport || 'football'),
                countryId: String(raw.countryId || 'tanzania'),
                countryName: String(raw.countryName || 'Tanzania'),
                countryFlag: String(raw.countryFlag || '🇹🇿'),
                leagueId: String(raw.leagueId || 'nbc-pl'),
                leagueName: String(raw.leagueName || 'NBC Premier League'),
                homeTeam: String(raw.homeTeam || 'Home'),
                awayTeam: String(raw.awayTeam || 'Away'),
                kickoff: nextKickoff,
                timeBucket: String(raw.timeBucket || 'today'),
                isLive: nextIsLive,
                liveMinute: nextMinute,
                homeScore: Number(raw.homeScore ?? 0),
                awayScore: Number(raw.awayScore ?? 0),
                primarySuspended: nextSuspended,
                odds1: Math.max(1.01, Number(raw.odds1 ?? 2.0)),
                odds2: Math.max(1.01, Number(raw.odds2 ?? 2.5)),
                twoWayOnly: Boolean(raw.twoWayOnly),
                approvalStatus: String(raw.approvalStatus || 'published'),
                gameStatus: nextStatus,
                matchDate: docMatchDate,
                startTimeIso: docStartIso,
                source: 'manual',
                updatedAt: serverTimestamp(),
              };
              if (!Boolean(raw.twoWayOnly) && raw.oddsX !== undefined) {
                payload.oddsX = Math.max(1.01, Number(raw.oddsX));
              }
              ops.push({ type: 'set', id: docId, data: payload });
              updated += 1;
            }
          }
        }

        // Commit in chunks of 200 to stay well under Firestore's 500-op batch limit
        for (let i = 0; i < ops.length; i += 200) {
          const chunk = ops.slice(i, i + 200);
          const batch = writeBatch(db);
          for (const op of chunk) {
            const ref = doc(db, 'matches', op.id);
            if (op.type === 'delete') {
              batch.delete(ref);
            } else {
              batch.set(ref, op.data);
            }
          }
          await batch.commit();
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'matches/sync');
      } finally {
        syncInFlightRef.current = false;
      }

      return { imported, updated, deleted };
    },
    [isAdmin, matchesLoaded, currentEatDate, liveFeedFixtures, firestoreMatchDocs, liveFeedById]
  );

  useEffect(() => {
    if (!isAdmin || !matchesLoaded) return;
    if (liveFeedFixtures.length === 0 && Object.keys(firestoreMatchDocs).length === 0) {
      return;
    }
    syncLiveAndCleanupFirestore(false);
  }, [isAdmin, matchesLoaded, liveFeedFixtures, firestoreMatchDocs, syncLiveAndCleanupFirestore]);

  // Admin auto-settlement: settle open tickets whose matches have completed with real scores
  const completedMatchesSig = useMemo(() => {
    return betHistoryMatches
      .filter(
        (m) =>
          m.gameStatus === 'completed' &&
          typeof m.homeScore === 'number' &&
          typeof m.awayScore === 'number'
      )
      .map((m) => `${m.id}:${m.homeScore}-${m.awayScore}`)
      .sort()
      .join('|');
  }, [betHistoryMatches]);

  useEffect(() => {
    if (!isAdmin || !firebaseUser || !completedMatchesSig) return;
    if (autoSettleInFlightRef.current) return;
    if (autoSettleSignatureRef.current === completedMatchesSig) return;

    let cancelled = false;
    autoSettleInFlightRef.current = true;
    autoSettleSignatureRef.current = completedMatchesSig;

    (async () => {
      try {
        const snap = await getDocs(
          query(collectionGroup(db, 'bets'), where('status', '==', 'open'))
        );
        if (cancelled || snap.empty) return;

        for (const betDoc of snap.docs) {
          if (cancelled) break;
          const d = betDoc.data();
          const targetUid = String(d.uid || betDoc.ref.parent.parent?.id || '');
          if (!targetUid) continue;

          const betObj: PlacedBet = {
            id: betDoc.id,
            betCode: String(d.betCode ?? ''),
            type: (d.type as PlacedBet['type']) ?? 'single',
            placedAt: String(d.placedAt ?? ''),
            stake: Number(d.stake ?? 0),
            totalOdds: Number(d.totalOdds ?? 1),
            bonusPercent: Number(d.bonusPercent ?? 0),
            potentialPayout: Number(d.potentialPayout ?? 0),
            cashoutOffer: Number(d.cashoutOffer ?? 0),
            status: 'open',
            selections: Array.isArray(d.selections)
              ? (d.selections as BetSlipSelection[])
              : [],
          };

          const evaluation = evaluateBetOutcome(
            betObj,
            betHistoryMatches,
            settings.jackpotPrizePool
          );
          if (
            evaluation.effectiveStatus !== 'won' &&
            evaluation.effectiveStatus !== 'lost'
          ) {
            continue;
          }

          const finalOutcome = evaluation.effectiveStatus;
          const betRef = betDoc.ref;
          const userRef = doc(db, 'users', targetUid);

          await runTransaction(db, async (tx) => {
            const currentBetSnap = await tx.get(betRef);
            if (!currentBetSnap.exists()) return;
            if (currentBetSnap.data()?.status !== 'open') return;

            if (finalOutcome === 'won') {
              const userSnap = await tx.get(userRef);
              if (!userSnap.exists()) return;
              const currentBalance = Number(userSnap.data()?.balance ?? 0);
              const rawPayout =
                betObj.type === 'jackpot' &&
                typeof evaluation.jackpotProjectedPayout === 'number'
                  ? evaluation.jackpotProjectedPayout
                  : betObj.potentialPayout;
              const payout = Math.max(0, Math.round(rawPayout));
              tx.update(userRef, {
                balance: currentBalance + payout,
                updatedAt: serverTimestamp(),
              });
              const nowLabel = new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });
              const txRef = doc(
                db,
                'users',
                targetUid,
                'transactions',
                `tx-win-${betDoc.id}`
              );
              tx.set(txRef, {
                uid: targetUid,
                type: 'win',
                amount: payout,
                timestamp: `Today, ${nowLabel}`,
                reference: betObj.betCode || betDoc.id,
                createdAt: serverTimestamp(),
              });
            }

            tx.update(betRef, {
              status: finalOutcome,
              cashoutOffer: 0,
              updatedAt: serverTimestamp(),
            });
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'bets/auto-settle');
      } finally {
        autoSettleInFlightRef.current = false;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    isAdmin,
    firebaseUser,
    completedMatchesSig,
    betHistoryMatches,
    settings.jackpotPrizePool,
  ]);

  const handleManualSyncNow = useCallback(async () => {
    await fetchLiveFeedNow();
    return syncLiveAndCleanupFirestore(true);
  }, [fetchLiveFeedNow, syncLiveAndCleanupFirestore]);

  const handlePurgeExpiredNow = useCallback(async (): Promise<number> => {
    if (!isAdmin || !matchesLoaded) return 0;
    const eatToday = currentEatDate || getEatDateNow();
    const nowMs = Date.now();
    const idsToDelete: string[] = [];

    for (const [docId, raw] of Object.entries(firestoreMatchDocs)) {
      const docMatchDate = raw.matchDate ? String(raw.matchDate) : '';
      const docStartIso = raw.startTimeIso ? String(raw.startTimeIso) : '';
      const startMs = docStartIso ? Date.parse(docStartIso) : NaN;
      const docStatus = String(raw.gameStatus || 'upcoming');
      const isLegacy = !docMatchDate || !/^\d{4}-\d{2}-\d{2}$/.test(docMatchDate);
      const isPastDay = Boolean(docMatchDate && docMatchDate < eatToday);
      const stillActiveMidnightLive =
        docStatus === 'live' &&
        !Number.isNaN(startMs) &&
        nowMs - startMs < 3.5 * 60 * 60 * 1000;

      if (isLegacy || (isPastDay && !stillActiveMidnightLive)) {
        idsToDelete.push(docId);
      }
    }

    try {
      for (let i = 0; i < idsToDelete.length; i += 200) {
        const chunk = idsToDelete.slice(i, i + 200);
        const batch = writeBatch(db);
        chunk.forEach((id) => batch.delete(doc(db, 'matches', id)));
        await batch.commit();
      }
      return idsToDelete.length;
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'matches/purge');
    }
  }, [isAdmin, matchesLoaded, currentEatDate, firestoreMatchDocs]);

  const handleGoogleSignIn = async (pendingPhone: string) => {
    pendingPhoneRef.current = pendingPhone;
    await signInWithGooglePopup();
  };

  const handleToggleSelection = (sel: BetSlipSelection) => {
    const matchObj = publishedMatches.find((m) => m.id === sel.matchId);
    if (matchObj && (matchObj.gameStatus === 'completed' || matchObj.primarySuspended)) {
      return;
    }
    setSelections((prev) => {
      const exists = prev.some((item) => item.outcomeId === sel.outcomeId);
      if (exists) {
        return prev.filter((item) => item.outcomeId !== sel.outcomeId);
      }
      const withoutSameMatch = prev.filter((item) => item.matchId !== sel.matchId);
      return [...withoutSameMatch, sel];
    });
  };

  const handlePlaceBet = async (
    mode: 'single' | 'multi'
  ): Promise<string | null> => {
    if (!user || user.suspended || selections.length === 0) return null;
    if (stake < settings.minBetStake) return null;

    const hasBlockedMatch = selections.some((s) => {
      const m = publishedMatches.find((item) => item.id === s.matchId);
      return m ? m.gameStatus === 'completed' || Boolean(m.primarySuspended) : false;
    });
    if (hasBlockedMatch) return null;

    const isMulti = mode === 'multi' && selections.length > 1;
    const totalStakeRequired = isMulti ? stake : stake * selections.length;
    if (user.balance < totalStakeRequired) return null;

    const nowTs = Date.now();
    const nowLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const batch = writeBatch(db);
    batch.update(doc(db, 'users', user.uid), {
      balance: user.balance - totalStakeRequired,
      updatedAt: serverTimestamp(),
    });

    let primaryCode = '';

    if (isMulti) {
      const totalOdds = selections.reduce((acc, s) => acc * s.odds, 1);
      const rawBonus = calculatePigaBonusPercent(selections.length);
      const bonusPercent = Math.min(rawBonus, settings.pigaBonusMaxPercent);
      const baseReturn = stake * totalOdds;
      const potentialPayout = Math.round(
        baseReturn + baseReturn * (bonusPercent / 100)
      );
      const betCode = `PB-${Math.floor(10000 + Math.random() * 89999)}`;
      primaryCode = betCode;
      const betId = `bet-${nowTs}`;
      const txId = `tx-${nowTs}`;

      batch.set(doc(db, 'users', user.uid, 'bets', betId), {
        uid: user.uid,
        betCode,
        type: 'multi',
        placedAt: `Today, ${nowLabel}`,
        stake,
        totalOdds: Number(totalOdds.toFixed(2)),
        bonusPercent,
        potentialPayout,
        cashoutOffer: Math.round(stake * 0.9),
        status: 'open',
        selections: sanitizeSelections(selections),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', user.uid, 'transactions', txId), {
        uid: user.uid,
        type: 'bet',
        amount: stake,
        timestamp: `Today, ${nowLabel}`,
        reference: betCode,
        createdAt: serverTimestamp(),
      });
    } else {
      selections.forEach((sel, idx) => {
        const betCode = `PB-${Math.floor(10000 + Math.random() * 89999)}`;
        if (idx === 0) primaryCode = betCode;
        const betId = `bet-${nowTs}-${idx}`;
        const txId = `tx-${nowTs}-${idx}`;
        const potentialPayout = Math.round(stake * sel.odds);

        batch.set(doc(db, 'users', user.uid, 'bets', betId), {
          uid: user.uid,
          betCode,
          type: 'single',
          placedAt: `Today, ${nowLabel}`,
          stake,
          totalOdds: Number(sel.odds.toFixed(2)),
          bonusPercent: 0,
          potentialPayout,
          cashoutOffer: Math.round(stake * 0.9),
          status: 'open',
          selections: sanitizeSelections([sel]),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'users', user.uid, 'transactions', txId), {
          uid: user.uid,
          type: 'bet',
          amount: stake,
          timestamp: `Today, ${nowLabel}`,
          reference: betCode,
          createdAt: serverTimestamp(),
        });
      });
    }

    try {
      await batch.commit();
      setSelections([]);
      return primaryCode;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/bets`);
    }
  };

  const handleSubmitJackpot = async (picks: Record<string, '1' | 'X' | '2'>) => {
    const jpStake = settings.jackpotTicketPrice;
    if (!user || user.suspended || user.balance < jpStake) return;
    if (!activeJackpotFixtures.every((f) => Boolean(picks[f.id]))) return;
    const betCode = `JP-${Math.floor(10000 + Math.random() * 89999)}`;

    const jpSelections: BetSlipSelection[] = activeJackpotFixtures.map((f) => ({
      matchId: f.matchId || f.id,
      outcomeId: `${f.id}-${picks[f.id]}`,
      matchLabel: `${f.homeTeam} vs ${f.awayTeam}`,
      leagueName: f.league,
      marketName: 'Jackpot 1X2',
      selectionLabel: picks[f.id],
      odds:
        picks[f.id] === '1'
          ? f.odds1
          : picks[f.id] === 'X'
          ? f.oddsX
          : f.odds2,
      isLive: false,
    }));

    const betId = `jp-${Date.now()}`;
    const txId = `tx-${Date.now()}`;
    const nowLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const batch = writeBatch(db);
    batch.update(doc(db, 'users', user.uid), {
      balance: user.balance - jpStake,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', user.uid, 'bets', betId), {
      uid: user.uid,
      betCode,
      type: 'jackpot',
      placedAt: `Today, ${nowLabel}`,
      stake: jpStake,
      totalOdds: Math.max(1, Math.round(settings.jackpotPrizePool / jpStake)),
      bonusPercent: 0,
      potentialPayout: settings.jackpotPrizePool,
      cashoutOffer: 0,
      status: 'open',
      selections: sanitizeSelections(jpSelections),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', user.uid, 'transactions', txId), {
      uid: user.uid,
      type: 'bet',
      amount: jpStake,
      timestamp: `Today, ${nowLabel}`,
      reference: betCode,
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      playSoundFx('deal');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/bets/${betId}`);
    }
  };

  const handleCashoutBet = async (betId: string) => {
    if (!user || user.suspended) return;
    const target = placedBets.find((b) => b.id === betId);
    if (!target || target.status !== 'open') return;
    const liveOffer = calculateDynamicCashout(target, betHistoryMatches);
    if (liveOffer <= 0) return;

    const txId = `tx-${Date.now()}`;
    const nowLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const batch = writeBatch(db);
    batch.update(doc(db, 'users', user.uid, 'bets', betId), {
      status: 'cashed_out',
      cashoutOffer: 0,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', user.uid), {
      balance: user.balance + liveOffer,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', user.uid, 'transactions', txId), {
      uid: user.uid,
      type: 'cashout',
      amount: liveOffer,
      timestamp: `Today, ${nowLabel}`,
      reference: target.betCode,
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      playSoundFx('cashout');
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `users/${user.uid}/bets/${betId}`
      );
    }
  };

  const handleCasinoWager = async (
    stakeAmt: number,
    payoutAmt: number,
    gameName: string
  ) => {
    if (!user || user.suspended) return;
    const nextBalance = Math.max(0, user.balance + (payoutAmt - stakeAmt));
    const txId = `tx-${Date.now()}`;
    const nowLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const batch = writeBatch(db);
    batch.update(doc(db, 'users', user.uid), {
      balance: nextBalance,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', user.uid, 'transactions', txId), {
      uid: user.uid,
      type: payoutAmt > 0 ? 'win' : 'bet',
      amount: payoutAmt > 0 ? payoutAmt : stakeAmt,
      timestamp: `Today, ${nowLabel}`,
      reference: gameName.slice(0, 60),
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleInitiateDeposit = useCallback(
    async (
      amount: number,
      provider: MobileMoneyProvider,
      phone: string
    ): Promise<HarakaPayCollectResponse> => {
      if (!firebaseUser || !user) {
        return { success: false, error: 'Please sign in first.' };
      }
      if (user.suspended) {
        return {
          success: false,
          error: 'Your account is suspended by platform administration.',
        };
      }
      if (amount < settings.minDeposit || amount > settings.maxDeposit) {
        return {
          success: false,
          error: `Deposit must be between ${formatTZS(settings.minDeposit)} and ${formatTZS(settings.maxDeposit)}.`,
        };
      }

      try {
        const idToken = await firebaseUser.getIdToken();
        const res = await fetch('/api/payments/harakapay/collect', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            phone: phone.trim(),
            amount: Math.round(amount),
            description: `OMUHBET ${provider.toUpperCase()} Deposit`,
          }),
        });

        const rawText = await res.text();
        let data: HarakaPayCollectResponse = { success: false };
        try {
          data = JSON.parse(rawText) as HarakaPayCollectResponse;
        } catch {
          data = { success: false };
        }
        if (!res.ok || !data.success || !data.order_id) {
          return {
            success: false,
            error:
              data.error ||
              data.message ||
              (rawText
                ? `Deposit API HTTP ${res.status}: ${rawText.slice(0, 140)}`
                : `HarakaPay could not send the USSD push prompt (HTTP ${res.status}).`),
          };
        }

        const orderId = String(data.order_id).trim();
        const cleanPhone = phone.trim().slice(0, 24);
        const cleanAmount = Math.round(Number(data.amount ?? amount));

        try {
          await setDoc(doc(db, 'users', user.uid, 'pendingDeposits', orderId), {
            uid: user.uid,
            orderId,
            provider,
            phone: cleanPhone,
            amount: cleanAmount,
            status: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          if (cleanPhone && cleanPhone !== user.phone) {
            await updateDoc(doc(db, 'users', user.uid), {
              phone: cleanPhone,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.CREATE,
            `users/${user.uid}/pendingDeposits/${orderId}`
          );
        }

        return {
          success: true,
          message: data.message || 'USSD push sent to your phone.',
          order_id: orderId,
          amount: cleanAmount,
          net_amount: data.net_amount,
          fee: data.fee,
        };
      } catch (err) {
        return {
          success: false,
          error:
            err instanceof Error
              ? err.message
              : 'Network error connecting to HarakaPay.',
        };
      }
    },
    [firebaseUser, user, settings.minDeposit, settings.maxDeposit]
  );

  const handleCheckDepositStatus = useCallback(
    async (
      orderId: string
    ): Promise<{
      status: 'pending' | 'completed' | 'failed' | 'error';
      amount?: number;
      message?: string;
    }> => {
      if (!firebaseUser || !user) {
        return { status: 'error', message: 'Please sign in first.' };
      }
      if (processingOrdersRef.current.has(orderId)) {
        return { status: 'pending' };
      }
      processingOrdersRef.current.add(orderId);

      try {
        const idToken = await firebaseUser.getIdToken();
        const res = await fetch(
          `/api/payments/harakapay/status/${encodeURIComponent(orderId)}`,
          {
            headers: {
              Authorization: `Bearer ${idToken}`,
            },
          }
        );

        const rawText = await res.text();
        let data: HarakaPayStatusResponse = { success: false };
        try {
          data = JSON.parse(rawText) as HarakaPayStatusResponse;
        } catch {
          data = { success: false };
        }
        if (!res.ok || !data.success || !data.payment) {
          return {
            status: 'error',
            message:
              data.error ||
              (rawText
                ? `Status API HTTP ${res.status}: ${rawText.slice(0, 120)}`
                : `Failed to verify HarakaPay payment status (HTTP ${res.status}).`),
          };
        }

        const paymentStatus = String(data.payment.status || 'pending').toLowerCase();
        const pendingRef = doc(db, 'users', user.uid, 'pendingDeposits', orderId);

        if (paymentStatus === 'completed') {
          try {
            const txId = `hp-${orderId}`;
            const txRef = doc(db, 'users', user.uid, 'transactions', txId);
            const userRef = doc(db, 'users', user.uid);

            const [existingTxSnap, pendingSnap, userSnap] = await Promise.all([
              getDoc(txRef),
              getDoc(pendingRef),
              getDoc(userRef),
            ]);

            const pendingData = pendingSnap.exists() ? pendingSnap.data() : null;
            const creditedAmount = Math.round(
              Number(data.payment.amount || pendingData?.amount || 0)
            );
            const provider =
              (pendingData?.provider as MobileMoneyProvider) || 'mpesa';

            if (!existingTxSnap.exists() && userSnap.exists() && creditedAmount > 0) {
              const freshUser = userSnap.data();
              const freshBalance = Number(freshUser.balance ?? 0);
              const freshTotalDep = Number(freshUser.totalDeposited ?? 0);
              const nowLabel = new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });

              const batch = writeBatch(db);
              batch.update(userRef, {
                balance: freshBalance + creditedAmount,
                totalDeposited: freshTotalDep + creditedAmount,
                updatedAt: serverTimestamp(),
              });
              batch.set(txRef, {
                uid: user.uid,
                type: 'deposit',
                provider,
                amount: creditedAmount,
                timestamp: `Today, ${nowLabel}`,
                reference: orderId.slice(0, 60),
                createdAt: serverTimestamp(),
              });
              if (pendingSnap.exists() && pendingData?.status === 'pending') {
                batch.update(pendingRef, {
                  status: 'completed',
                  updatedAt: serverTimestamp(),
                });
              }
              await batch.commit();
            } else if (pendingSnap.exists() && pendingData?.status === 'pending') {
              await updateDoc(pendingRef, {
                status: 'completed',
                updatedAt: serverTimestamp(),
              });
            }

            return { status: 'completed', amount: creditedAmount };
          } catch (err) {
            handleFirestoreError(
              err,
              OperationType.UPDATE,
              `users/${user.uid}/pendingDeposits/${orderId}`
            );
          }
        }

        if (paymentStatus === 'failed') {
          try {
            const pendingSnap = await getDoc(pendingRef);
            if (pendingSnap.exists() && pendingSnap.data().status === 'pending') {
              await updateDoc(pendingRef, {
                status: 'failed',
                updatedAt: serverTimestamp(),
              });
            }
          } catch (err) {
            handleFirestoreError(
              err,
              OperationType.UPDATE,
              `users/${user.uid}/pendingDeposits/${orderId}`
            );
          }
          return {
            status: 'failed',
            message: 'USSD payment was cancelled or failed on mobile money.',
          };
        }

        return { status: 'pending' };
      } catch (err) {
        return {
          status: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'Network error checking payment status.',
        };
      } finally {
        processingOrdersRef.current.delete(orderId);
      }
    },
    [firebaseUser, user]
  );

  const handleDismissPendingDeposit = useCallback(
    async (orderId: string) => {
      if (!user) return;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'pendingDeposits', orderId));
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.DELETE,
          `users/${user.uid}/pendingDeposits/${orderId}`
        );
      }
    },
    [user]
  );

  const handleFetchHarakaBalance = useCallback(async (): Promise<HarakaPayBalanceResponse> => {
    if (!firebaseUser) {
      return { success: false, error: 'Authentication required.' };
    }
    try {
      const idToken = await firebaseUser.getIdToken();
      const res = await fetch('/api/payments/harakapay/balance', {
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });
      const rawText = await res.text();
      let data: HarakaPayBalanceResponse = { success: false };
      try {
        data = JSON.parse(rawText) as HarakaPayBalanceResponse;
      } catch {
        data = { success: false };
      }
      if (!res.ok || !data.success) {
        return {
          success: false,
          error:
            data.error ||
            (rawText
              ? `Balance API HTTP ${res.status}: ${rawText.slice(0, 120)}`
              : `Could not fetch HarakaPay wallet balance (HTTP ${res.status}).`),
        };
      }
      return data;
    } catch (err) {
      return {
        success: false,
        error:
          err instanceof Error
            ? err.message
            : 'Network error fetching HarakaPay balance.',
      };
    }
  }, [firebaseUser]);

  // Background poll for any active pending HarakaPay USSD push deposits
  const activePendingOrderIds = useMemo(
    () =>
      pendingDeposits
        .filter((d) => d.status === 'pending')
        .map((d) => d.orderId),
    [pendingDeposits]
  );

  useEffect(() => {
    if (!firebaseUser || !user || activePendingOrderIds.length === 0) return;

    const pollAll = () => {
      activePendingOrderIds.forEach((orderId) => {
        void handleCheckDepositStatus(orderId);
      });
    };

    const timer = setInterval(pollAll, 4500);
    return () => clearInterval(timer);
  }, [firebaseUser, user, activePendingOrderIds, handleCheckDepositStatus]);

  const handleWithdraw = async (
    amount: number,
    provider: MobileMoneyProvider,
    phone: string
  ): Promise<boolean> => {
    if (
      !user ||
      user.suspended ||
      amount < settings.minWithdraw ||
      user.balance < amount
    ) {
      return false;
    }
    const txId = `tx-${Date.now()}`;
    const nowLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const ref = `${provider.toUpperCase()}-${Math.floor(100000 + Math.random() * 899999)}`;

    const batch = writeBatch(db);
    batch.update(doc(db, 'users', user.uid), {
      balance: user.balance - amount,
      phone: phone.slice(0, 24),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', user.uid, 'transactions', txId), {
      uid: user.uid,
      type: 'withdraw',
      provider,
      amount,
      timestamp: `Today, ${nowLabel}`,
      reference: ref,
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleShareSlip = async (code: string, sels: BetSlipSelection[]) => {
    if (!user) return;
    const cleanSels = sanitizeSelections(sels);
    const batch = writeBatch(db);
    batch.set(doc(db, 'sharedSlips', code), {
      authorUid: user.uid,
      betCode: code,
      title: '',
      minTotalDeposit: 0,
      isAdminCode: false,
      selections: cleanSels,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'sharedSlipMeta', code), {
      authorUid: user.uid,
      betCode: code,
      title: '',
      minTotalDeposit: 0,
      matchCount: cleanSels.length,
      isAdminCode: false,
      createdAt: serverTimestamp(),
    });
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `sharedSlips/${code}`);
    }
  };

  const handleLookupSlip = async (code: string): Promise<LookupSlipResult> => {
    if (!user) {
      return { status: 'requires_auth' };
    }
    try {
      const metaSnap = await getDoc(doc(db, 'sharedSlipMeta', code));
      if (metaSnap.exists()) {
        const meta = metaSnap.data();
        const minDep = Number(meta.minTotalDeposit ?? 0);
        const userDep = user.totalDeposited ?? 0;
        if (!isAdmin && minDep > 0 && userDep < minDep) {
          return {
            status: 'insufficient_deposit',
            minTotalDeposit: minDep,
            userTotalDeposited: userDep,
            matchCount: Number(meta.matchCount ?? 0),
            title: String(meta.title ?? ''),
          };
        }
      }

      const snap = await getDoc(doc(db, 'sharedSlips', code));
      if (!snap.exists()) {
        return { status: 'not_found' };
      }
      const data = snap.data();
      const minDep = Number(data.minTotalDeposit ?? 0);
      const userDep = user.totalDeposited ?? 0;
      const sels = (data.selections as BetSlipSelection[]) || [];
      if (!isAdmin && minDep > 0 && userDep < minDep) {
        return {
          status: 'insufficient_deposit',
          minTotalDeposit: minDep,
          userTotalDeposited: userDep,
          matchCount: sels.length,
          title: String(data.title ?? ''),
        };
      }
      return {
        status: 'found',
        selections: sels,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `sharedSlips/${code}`);
    }
  };

  const casinoCategoryByTab: Partial<Record<MainTab, CasinoCategory>> = {
    slots: 'slots',
    'live-casino': 'live',
    'skill-games': 'crash',
    poker: 'table',
  };

  const activeCasinoCategory = casinoCategoryByTab[activeTab];
  const comingSoonSection:
    | 'slots'
    | 'live-casino'
    | 'skill-games'
    | 'poker'
    | null =
    activeTab === 'slots' && settings.slotsComingSoon
      ? 'slots'
      : activeTab === 'live-casino' && settings.liveCasinoComingSoon
      ? 'live-casino'
      : activeTab === 'skill-games' && settings.skillGamesComingSoon
      ? 'skill-games'
      : activeTab === 'poker' && settings.pokerComingSoon
      ? 'poker'
      : null;
  const isBlockedByMaintenance = settings.maintenanceMode && !isAdmin;

  return (
    <div className="min-h-screen flex flex-col bg-[#061838] text-[#F8FAFC]">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        language={language}
        onToggleLanguage={() => setLanguage((l) => (l === 'en' ? 'sw' : 'en'))}
        user={user}
        isAdmin={isAdmin}
        isSuperAdmin={isSuperAdmin}
        authReady={authReady}
        onQuickGoogleSignIn={handleGoogleSignIn}
        onOpenAuthModal={() => setAuthOpen(true)}
        onOpenWallet={() => setWalletOpen(true)}
        onOpenPigaBonus={() => setPigaBonusOpen(true)}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 lg:px-5 py-4 space-y-5">
        {rolePromotionBanner && isAdmin && activeTab !== 'admin' && (
          <div className="rounded-lg border border-[#F7C600] bg-[#0E2B5C] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[#F7C600] font-bold">
              <Shield className="w-4 h-4 shrink-0" />
              <span>
                {rolePromotionBanner === 'superadmin'
                  ? language === 'sw'
                    ? 'Umepewa nafasi ya Super Admin! Kitufe cha Admin kimewashwa.'
                    : 'You have been assigned Super Admin access! Your Admin Console is ready.'
                  : language === 'sw'
                  ? 'Umepewa nafasi ya Admin! Kitufe cha Admin kimewashwa.'
                  : 'You have been assigned Admin access! Your Admin Console is ready.'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setRolePromotionBanner(null);
                  setActiveTab('admin');
                }}
                className="px-3 py-1 rounded bg-[#F7C600] text-[#061838] font-extrabold whitespace-nowrap"
              >
                {language === 'sw' ? 'Fungua Admin' : 'Open Admin Console'}
              </button>
              <button
                type="button"
                onClick={() => setRolePromotionBanner(null)}
                aria-label="Dismiss notification"
                className="p-1 text-[#93B4E8] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {user?.suspended && (
          <div className="rounded-lg border border-[#EF4444]/60 bg-[#4B0B24] px-4 py-3 flex items-center gap-3 text-xs text-white">
            <AlertTriangle className="w-4 h-4 text-[#F7C600] shrink-0" />
            <span>
              {language === 'sw'
                ? 'Akaunti yako imesimamishwa na msimamizi. Kuweka mikeka na miamala kumesitishwa kwa sasa.'
                : 'Your account has been suspended by platform administration. Betting and wallet transactions are currently disabled.'}
            </span>
          </div>
        )}

        {settings.maintenanceMode && isAdmin && (
          <div className="rounded-lg border border-[#F7C600]/60 bg-[#0A224E] px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[#F7C600] font-bold">
              <Wrench className="w-4 h-4 shrink-0" />
              <span>
                Maintenance Mode is active — non-admin players see the maintenance screen.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className="px-3 py-1 rounded bg-[#F7C600] text-[#061838] font-extrabold whitespace-nowrap"
            >
              Open Admin Console
            </button>
          </div>
        )}

        {isBlockedByMaintenance ? (
          <div className="bg-[#071A3C] border border-[#12336B] rounded-xl p-10 text-center space-y-3 my-8">
            <Wrench className="w-10 h-10 text-[#F7C600] mx-auto" />
            <h1 className="font-display text-3xl font-extrabold text-white">
              {language === 'sw'
                ? 'Matengenezo ya Mfumo Yanaendelea'
                : 'Platform Maintenance in Progress'}
            </h1>
            <p className="text-xs text-[#93B4E8] max-w-md mx-auto">
              {language === 'sw'
                ? 'Tunaboresha huduma zetu za michezo na malipo ya simu. Tutarejea hewani hivi punde.'
                : 'We are performing scheduled upgrades to sportsbook markets and mobile money channels. Please check back shortly.'}
            </p>
          </div>
        ) : (
          <>
            {activeTab === 'sports' && (
              <div className="grid grid-cols-1 xl:grid-cols-[1fr_310px] gap-4 items-start">
                <SportsbookView
                  language={language}
                  settings={settings}
                  matches={publishedMatches}
                  selectedSport={selectedSport}
                  onSelectSport={setSelectedSport}
                  selectedCountry={selectedCountry}
                  onSelectCountry={setSelectedCountry}
                  selectedLeague={selectedLeague}
                  onSelectLeague={setSelectedLeague}
                  selections={selections}
                  onToggleSelection={handleToggleSelection}
                  onNavigateTab={setActiveTab}
                  onOpenPigaBonus={() => setPigaBonusOpen(true)}
                />

                <div className="hidden xl:block sticky top-[116px]">
                  <BetSlip
                    language={language}
                    selections={selections}
                    matches={betHistoryMatches}
                    prizePool={settings.jackpotPrizePool}
                    onRemoveSelection={(id) =>
                      setSelections((prev) => prev.filter((s) => s.outcomeId !== id))
                    }
                    onClearAll={() => setSelections([])}
                    onLoadSelections={setSelections}
                    stake={stake}
                    onStakeChange={setStake}
                    user={user}
                    minBetStake={settings.minBetStake}
                    placedBets={placedBets}
                    onPlaceBet={handlePlaceBet}
                    onCashoutBet={handleCashoutBet}
                    onShareSlip={handleShareSlip}
                    onLookupSlip={handleLookupSlip}
                    onOpenAuth={() => setAuthOpen(true)}
                    onOpenDeposit={() => setWalletOpen(true)}
                  />
                </div>
              </div>
            )}

            {comingSoonSection ? (
              <ComingSoonView
                section={comingSoonSection}
                language={language}
                settings={settings}
                isAdmin={isAdmin}
                onNavigateTab={setActiveTab}
              />
            ) : (
              activeCasinoCategory && (
                <CasinoView
                  language={language}
                  user={user}
                  initialCategory={activeCasinoCategory}
                  comingSoonFlags={{
                    slots: settings.slotsComingSoon,
                    liveCasino: settings.liveCasinoComingSoon,
                    skillGames: settings.skillGamesComingSoon,
                    poker: settings.pokerComingSoon,
                  }}
                  onCasinoWager={handleCasinoWager}
                  onOpenAuth={() => setAuthOpen(true)}
                  onOpenDeposit={() => setWalletOpen(true)}
                />
              )
            )}

            {activeTab === 'jackpot' && (
              <JackpotView
                language={language}
                user={user}
                fixtures={activeJackpotFixtures}
                roundTitle={jackpotRound?.roundTitle}
                ticketPrice={settings.jackpotTicketPrice}
                prizePool={settings.jackpotPrizePool}
                onSubmitJackpot={handleSubmitJackpot}
                onOpenAuth={() => setAuthOpen(true)}
                onOpenDeposit={() => setWalletOpen(true)}
              />
            )}

            {activeTab === 'mybets' && (
              <MyBetsView
                language={language}
                bets={placedBets}
                matches={betHistoryMatches}
                prizePool={settings.jackpotPrizePool}
                onCashoutBet={handleCashoutBet}
                onBrowseSports={() => setActiveTab('sports')}
              />
            )}

            {activeTab === 'admin' && (
              user ? (
                <AdminPanelView
                  currentUser={user}
                  isAdmin={isAdmin}
                  isSuperAdmin={isSuperAdmin}
                  settings={settings}
                  jackpotRound={jackpotRound}
                  matches={allAdminMatches}
                  currentEatDate={currentEatDate}
                  feedSyncing={feedSyncing}
                  lastSyncAt={lastSyncAt}
                  onSyncLiveNow={handleManualSyncNow}
                  onPurgeExpired={handlePurgeExpiredNow}
                  onFetchHarakaBalance={handleFetchHarakaBalance}
                />
              ) : (
                <div className="bg-[#071A3C] border border-[#12336B] rounded-xl p-10 text-center space-y-3">
                  <Shield className="w-8 h-8 text-[#F7C600] mx-auto" />
                  <h1 className="font-display text-2xl font-bold text-white">
                    Sign In for Admin Console
                  </h1>
                  <p className="text-xs text-[#93B4E8]">
                    Please sign in with an authorized administrator Google account.
                  </p>
                  <button
                    type="button"
                    onClick={() => setAuthOpen(true)}
                    className="px-5 py-2.5 rounded bg-[#F7C600] text-[#061838] text-xs font-extrabold"
                  >
                    Sign In
                  </button>
                </div>
              )
            )}
          </>
        )}
      </main>

      {activeTab === 'sports' && !isBlockedByMaintenance && (
        <div className="xl:hidden fixed bottom-4 right-4 z-30">
          <button
            type="button"
            onClick={() => setMobileSlipOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] text-xs font-extrabold shadow-xl tabular-nums"
          >
            <ReceiptText className="w-4 h-4" />
            <span>
              {TRANSLATIONS[language].betslip.title} ({selections.length})
              {selections.length > 0 ? ` · ${formatTZS(stake)}` : ''}
            </span>
          </button>
        </div>
      )}

      {mobileSlipOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Bet Slip"
          className="xl:hidden fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-4"
        >
          <div className="w-full max-w-md space-y-2">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setMobileSlipOpen(false)}
                aria-label="Close bet slip"
                className="p-2 rounded bg-[#071A3C] border border-[#1B4284] text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <BetSlip
              language={language}
              selections={selections}
              matches={betHistoryMatches}
              prizePool={settings.jackpotPrizePool}
              onRemoveSelection={(id) =>
                setSelections((prev) => prev.filter((s) => s.outcomeId !== id))
              }
              onClearAll={() => setSelections([])}
              onLoadSelections={setSelections}
              stake={stake}
              onStakeChange={setStake}
              user={user}
              minBetStake={settings.minBetStake}
              placedBets={placedBets}
              onPlaceBet={handlePlaceBet}
              onCashoutBet={handleCashoutBet}
              onShareSlip={handleShareSlip}
              onLookupSlip={handleLookupSlip}
              onOpenAuth={() => {
                setMobileSlipOpen(false);
                setAuthOpen(true);
              }}
              onOpenDeposit={() => {
                setMobileSlipOpen(false);
                setWalletOpen(true);
              }}
            />
          </div>
        </div>
      )}

      {user && (
        <WalletModal
          isOpen={walletOpen}
          onClose={() => setWalletOpen(false)}
          language={language}
          user={user}
          settings={settings}
          transactions={transactions}
          pendingDeposits={pendingDeposits}
          onInitiateDeposit={handleInitiateDeposit}
          onCheckDepositStatus={handleCheckDepositStatus}
          onDismissPendingDeposit={handleDismissPendingDeposit}
          onWithdraw={handleWithdraw}
          onSignOut={() => {
            signOutFirebase();
          }}
        />
      )}

      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        language={language}
        onGoogleSignIn={handleGoogleSignIn}
      />

      <PigaBonusModal
        isOpen={pigaBonusOpen}
        onClose={() => setPigaBonusOpen(false)}
        language={language}
        weeklyCashbackPercent={settings.weeklyCashbackPercent}
        pigaBonusMaxPercent={settings.pigaBonusMaxPercent}
      />

      <ResetPasswordModal
        isOpen={resetPwdOpen}
        onClose={() => setResetPwdOpen(false)}
        language={language}
      />

      <NotificationAlertsBar
        language={language}
        alerts={inAppAlerts}
        onDismiss={(id) =>
          setInAppAlerts((prev) => prev.filter((item) => item.id !== id))
        }
        pushPermission={pushPermission}
        onEnablePushAlerts={handleEnablePushAlerts}
      />

      <OfflineIndicator language={language} />

      <Footer
        language={language}
        onSelectTab={setActiveTab}
        onOpenWallet={() => (user ? setWalletOpen(true) : setAuthOpen(true))}
      />
    </div>
  );
}
