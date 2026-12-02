import React, { useEffect, useState } from 'react';
import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  Check,
  Copy,
  RefreshCw,
  Share2,
  Shield,
  ShieldCheck,
  ShieldOff,
  Sliders,
  Ticket,
  Trash2,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react';
import {
  AdminBetTicket,
  AdminBookingCode,
  AdminGrant,
  AdminRole,
  BetSlipSelection,
  HarakaPayBalanceResponse,
  JackpotFixture,
  JackpotRound,
  Match,
  PlatformSettings,
  SportKey,
  UserAccount,
} from '../types/betting';
import {
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { formatTZS, JACKPOT_FIXTURES } from '../data/sportsData';

interface AdminPanelViewProps {
  currentUser: UserAccount;
  isAdmin: boolean;
  isSuperAdmin?: boolean;
  settings: PlatformSettings;
  jackpotRound?: JackpotRound | null;
  matches: Match[];
  currentEatDate: string;
  feedSyncing: boolean;
  lastSyncAt: string;
  onSyncLiveNow: () => Promise<{ imported: number; updated: number; deleted: number }>;
  onPurgeExpired: () => Promise<number>;
  onFetchHarakaBalance?: () => Promise<HarakaPayBalanceResponse>;
}

type AdminSubTab = 'users' | 'codes' | 'jackpot' | 'settings' | 'matches' | 'bets';

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  currentUser,
  isAdmin,
  isSuperAdmin = false,
  settings,
  jackpotRound,
  matches,
  currentEatDate,
  feedSyncing,
  lastSyncAt,
  onSyncLiveNow,
  onPurgeExpired,
  onFetchHarakaBalance,
}) => {
  const [subTab, setSubTab] = useState<AdminSubTab>('users');
  const [allUsers, setAllUsers] = useState<UserAccount[]>([]);
  const [adminGrants, setAdminGrants] = useState<Record<string, AdminGrant>>({});
  const [allBets, setAllBets] = useState<AdminBetTicket[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [roleStatusMsg, setRoleStatusMsg] = useState('');
  const [betFilter, setBetFilter] = useState<'all' | 'open' | 'settled'>('all');

  // Balance Adjust Modal State
  const [adjustTarget, setAdjustTarget] = useState<UserAccount | null>(null);
  const [adjustDelta, setAdjustDelta] = useState<number>(10000);
  const [adjustNote, setAdjustNote] = useState('Admin balance adjustment');
  const [countTowardDeposit, setCountTowardDeposit] = useState(true);

  // Booking Code Generator State
  const [publishedCodes, setPublishedCodes] = useState<AdminBookingCode[]>([]);
  const [codeTargetCount, setCodeTargetCount] = useState<number>(5);
  const [codeSelections, setCodeSelections] = useState<BetSlipSelection[]>([]);
  const [codeMinDeposit, setCodeMinDeposit] = useState<number>(60000);
  const [codeTitle, setCodeTitle] = useState('VIP 60k+ Booking Slip');
  const [customBetCode, setCustomBetCode] = useState(
    () => `PB-${Math.floor(10000 + Math.random() * 89999)}`
  );
  const [codeFeedback, setCodeFeedback] = useState<{
    type: 'ok' | 'err';
    msg: string;
  } | null>(null);
  const [copiedCodeKey, setCopiedCodeKey] = useState<string | null>(null);
  const [codeMatchSearch, setCodeMatchSearch] = useState('');

  // Settings Form State
  const [formSettings, setFormSettings] = useState<PlatformSettings>(settings);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');

  // 13-Match Jackpot Builder State
  const [jpRoundTitle, setJpRoundTitle] = useState(
    () => jackpotRound?.roundTitle || `OMUHBET Weekend 13 (${currentEatDate})`
  );
  const [jpDraftFixtures, setJpDraftFixtures] = useState<JackpotFixture[]>(() =>
    jackpotRound?.fixtures && jackpotRound.fixtures.length === 13
      ? jackpotRound.fixtures
      : JACKPOT_FIXTURES
  );
  const [jpSavedMsg, setJpSavedMsg] = useState('');

  useEffect(() => {
    if (jackpotRound?.fixtures && jackpotRound.fixtures.length === 13) {
      setJpDraftFixtures(jackpotRound.fixtures);
      setJpRoundTitle(jackpotRound.roundTitle);
    }
  }, [jackpotRound]);

  // New Custom Match Form State
  const [newHome, setNewHome] = useState('');
  const [newAway, setNewAway] = useState('');
  const [newLeague, setNewLeague] = useState('NBC Premier League');
  const [newSport, setNewSport] = useState<Exclude<SportKey, 'all'>>('football');
  const [newMatchDate, setNewMatchDate] = useState(currentEatDate);
  const [newKickoff, setNewKickoff] = useState('21:00');
  const [newOdds1, setNewOdds1] = useState(2.1);
  const [newOddsX, setNewOddsX] = useState(3.2);
  const [newOdds2, setNewOdds2] = useState(3.4);
  const [matchStatusMsg, setMatchStatusMsg] = useState('');

  // Matches & Odds Queue State
  const [matchQueueTab, setMatchQueueTab] = useState<'pending' | 'published' | 'rejected'>('pending');
  const [matchSearch, setMatchSearch] = useState('');
  const [matchSportFilter, setMatchSportFilter] = useState<SportKey>('all');
  const [oddsDrafts, setOddsDrafts] = useState<
    Record<string, { odds1: number; oddsX?: number; odds2: number }>
  >({});

  // HarakaPay Merchant Gateway Balance State
  const [harakaBalance, setHarakaBalance] = useState<HarakaPayBalanceResponse | null>(null);
  const [harakaLoading, setHarakaLoading] = useState(false);

  useEffect(() => {
    setFormSettings(settings);
  }, [settings]);

  useEffect(() => {
    setNewMatchDate((prev) => prev || currentEatDate);
  }, [currentEatDate]);

  useEffect(() => {
    if (!isAdmin || subTab !== 'settings' || !onFetchHarakaBalance || harakaBalance !== null) {
      return;
    }
    let active = true;
    setHarakaLoading(true);
    onFetchHarakaBalance()
      .then((res) => {
        if (active) setHarakaBalance(res);
      })
      .finally(() => {
        if (active) setHarakaLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, subTab, onFetchHarakaBalance, harakaBalance]);

  // Listen to users, admins, sharedSlips, and all bets (only when isAdmin)
  useEffect(() => {
    if (!isAdmin) return;

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const list: UserAccount[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: data.uid || d.id,
            email: data.email || '',
            name: data.displayName || 'User',
            phone: data.phone || '',
            balance: Number(data.balance ?? 0),
            bonusBalance: Number(data.bonusBalance ?? 0),
            totalDeposited: Number(data.totalDeposited ?? 0),
            suspended: Boolean(data.suspended),
          };
        });
        list.sort((a, b) => b.balance - a.balance);
        setAllUsers(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    );

    const unsubAdmins = onSnapshot(
      collection(db, 'admins'),
      (snap) => {
        const map: Record<string, AdminGrant> = {};
        snap.docs.forEach((d) => {
          const data = d.data();
          const role: AdminRole =
            data.role === 'superadmin' ? 'superadmin' : 'admin';
          map[d.id] = {
            uid: data.uid || d.id,
            email: data.email || '',
            displayName: data.displayName || '',
            role,
            assignedByUid: data.assignedByUid || '',
            assignedByEmail: data.assignedByEmail || '',
          };
        });
        setAdminGrants(map);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'admins')
    );

    const unsubBets = onSnapshot(
      collectionGroup(db, 'bets'),
      (snap) => {
        const list: (AdminBetTicket & { _ms: number })[] = snap.docs.map((d) => {
          const data = d.data();
          const createdMs =
            typeof data.createdAt?.toMillis === 'function'
              ? data.createdAt.toMillis()
              : 0;
          return {
            id: d.id,
            uid: data.uid,
            betCode: data.betCode,
            type: data.type,
            placedAt: data.placedAt,
            stake: Number(data.stake),
            totalOdds: Number(data.totalOdds),
            bonusPercent: Number(data.bonusPercent),
            potentialPayout: Number(data.potentialPayout),
            cashoutOffer: Number(data.cashoutOffer),
            status: data.status,
            selections: data.selections || [],
            _ms: createdMs,
          };
        });
        list.sort((a, b) => b._ms - a._ms);
        setAllBets(list.map(({ _ms: _, ...rest }) => rest));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'collectionGroup/bets')
    );

    const unsubSlips = onSnapshot(
      collection(db, 'sharedSlips'),
      (snap) => {
        const rows: (AdminBookingCode & { _ms: number })[] = snap.docs.map((d) => {
          const data = d.data();
          const createdMs =
            typeof data.createdAt?.toMillis === 'function'
              ? data.createdAt.toMillis()
              : 0;
          return {
            betCode: data.betCode || d.id,
            title: data.title || '',
            minTotalDeposit: Number(data.minTotalDeposit ?? 0),
            isAdminCode: Boolean(data.isAdminCode),
            selections: (data.selections as BetSlipSelection[]) || [],
            authorUid: data.authorUid || '',
            _ms: createdMs,
          };
        });
        rows.sort((a, b) => b._ms - a._ms);
        setPublishedCodes(rows.map(({ _ms: _, ...rest }) => rest));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'sharedSlips')
    );

    return () => {
      unsubUsers();
      unsubAdmins();
      unsubBets();
      unsubSlips();
    };
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="bg-[#071A3C] border border-[#12336B] rounded-xl p-10 text-center space-y-3">
        <ShieldOff className="w-8 h-8 text-[#EF4444] mx-auto" />
        <h1 className="font-display text-2xl font-bold text-white">
          Admin Access Required
        </h1>
        <p className="text-xs text-[#93B4E8] max-w-md mx-auto">
          Only the platform owner (sudowhoamiadmin@gmail.com) or assigned admins
          can view and manage users, settings, odds, and settlements.
        </p>
      </div>
    );
  }

  const handleAssignAdminRole = async (
    target: UserAccount,
    nextRole: AdminRole | 'revoke'
  ) => {
    if (target.email === 'sudowhoamiadmin@gmail.com') return;
    setRoleStatusMsg('');
    const existingGrant = adminGrants[target.uid];
    const cleanName = (target.name || 'User').trim().slice(0, 100) || 'User';
    const cleanEmail =
      (target.email || 'player@omuhbet.co.tz').trim().slice(0, 160) ||
      'player@omuhbet.co.tz';
    const assignerEmail =
      (currentUser.email || 'admin@omuhbet.co.tz').trim().slice(0, 160) ||
      'admin@omuhbet.co.tz';

    try {
      if (nextRole === 'revoke') {
        if (existingGrant) {
          await deleteDoc(doc(db, 'admins', target.uid));
          setRoleStatusMsg(`Revoked admin privileges for ${cleanName}.`);
        }
      } else if (existingGrant) {
        await updateDoc(doc(db, 'admins', target.uid), {
          role: nextRole,
          displayName: cleanName,
          assignedByUid: currentUser.uid,
          assignedByEmail: assignerEmail,
          updatedAt: serverTimestamp(),
        });
        setRoleStatusMsg(
          nextRole === 'superadmin'
            ? `${cleanName} is now a Super Admin and sees the admin console immediately.`
            : `${cleanName} role updated to Admin.`
        );
      } else {
        await setDoc(doc(db, 'admins', target.uid), {
          uid: target.uid,
          email: cleanEmail,
          displayName: cleanName,
          role: nextRole,
          assignedByUid: currentUser.uid,
          assignedByEmail: assignerEmail,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setRoleStatusMsg(
          nextRole === 'superadmin'
            ? `Assigned ${cleanName} as Super Admin — their header button updates live.`
            : `Assigned ${cleanName} as Admin — their header button updates live.`
        );
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `admins/${target.uid}`);
    }
  };

  const handleToggleSuspendUser = async (target: UserAccount) => {
    if (target.email === 'sudowhoamiadmin@gmail.com') return;
    try {
      await updateDoc(doc(db, 'users', target.uid), {
        suspended: !target.suspended,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
    }
  };

  const handleApplyBalanceAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget || adjustDelta === 0) return;
    const nextBalance = Math.max(0, adjustTarget.balance + adjustDelta);
    const currentTotalDep = adjustTarget.totalDeposited ?? 0;
    const nextTotalDep =
      countTowardDeposit && adjustDelta > 0
        ? currentTotalDep + adjustDelta
        : currentTotalDep;
    const txId = `tx-adm-${Date.now()}`;
    const nowLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const batch = writeBatch(db);
    batch.update(doc(db, 'users', adjustTarget.uid), {
      balance: nextBalance,
      totalDeposited: nextTotalDep,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', adjustTarget.uid, 'transactions', txId), {
      uid: adjustTarget.uid,
      type: adjustDelta >= 0 ? 'deposit' : 'withdraw',
      amount: Math.abs(adjustDelta),
      timestamp: `Today, ${nowLabel}`,
      reference: adjustNote.slice(0, 60) || 'Admin Adjustment',
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      setAdjustTarget(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${adjustTarget.uid}`);
    }
  };

  const handleAutoPickMatches = () => {
    setCodeFeedback(null);
    const eligible = matches.filter(
      (m) =>
        m.approvalStatus === 'published' &&
        !m.primarySuspended &&
        m.gameStatus !== 'completed' &&
        m.markets.main.length > 0
    );
    const count = Math.min(Math.max(1, codeTargetCount), eligible.length, 20);
    const shuffled = [...eligible].sort(() => Math.random() - 0.5).slice(0, count);
    const picked: BetSlipSelection[] = shuffled.map((m) => {
      const favoriteOutcome = [...m.markets.main].sort((a, b) => a.odds - b.odds)[0];
      return {
        matchId: m.id,
        outcomeId: favoriteOutcome.id,
        matchLabel: `${m.homeTeam} vs ${m.awayTeam}`,
        leagueName: m.leagueName,
        marketName: m.twoWayOnly ? 'Winner (1/2)' : '1X2',
        selectionLabel:
          favoriteOutcome.label === '1'
            ? `1 (${m.homeTeam})`
            : favoriteOutcome.label === '2'
            ? `2 (${m.awayTeam})`
            : 'X (Draw)',
        odds: Number(favoriteOutcome.odds),
        isLive: m.isLive,
      };
    });
    setCodeSelections(picked);
  };

  const handleToggleCodeMatchOutcome = (
    m: Match,
    outcome: { id: string; label: string; odds: number }
  ) => {
    setCodeFeedback(null);
    setCodeSelections((prev) => {
      const existsSameOutcome = prev.some((s) => s.outcomeId === outcome.id);
      if (existsSameOutcome) {
        return prev.filter((s) => s.outcomeId !== outcome.id);
      }
      const withoutSameMatch = prev.filter((s) => s.matchId !== m.id);
      if (withoutSameMatch.length >= Math.min(20, Math.max(1, codeTargetCount))) {
        setCodeFeedback({
          type: 'err',
          msg: `Limit reached (${codeTargetCount} matches). Increase the number of matches above or remove one first.`,
        });
        return prev;
      }
      const sel: BetSlipSelection = {
        matchId: m.id,
        outcomeId: outcome.id,
        matchLabel: `${m.homeTeam} vs ${m.awayTeam}`,
        leagueName: m.leagueName,
        marketName: m.twoWayOnly ? 'Winner (1/2)' : '1X2',
        selectionLabel:
          outcome.label === '1'
            ? `1 (${m.homeTeam})`
            : outcome.label === '2'
            ? `2 (${m.awayTeam})`
            : 'X (Draw)',
        odds: Number(outcome.odds),
        isLive: m.isLive,
      };
      return [...withoutSameMatch, sel];
    });
  };

  const handlePublishBookingCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setCodeFeedback(null);

    const cleanCode = customBetCode.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{4,20}$/.test(cleanCode)) {
      setCodeFeedback({
        type: 'err',
        msg: 'Booking code must be 4–20 characters (letters, numbers, - or _).',
      });
      return;
    }
    if (codeSelections.length === 0) {
      setCodeFeedback({
        type: 'err',
        msg: 'Select at least 1 match (or click Auto-Pick Matches).',
      });
      return;
    }

    const sanitizedSelections = codeSelections.slice(0, 20).map((s) => ({
      matchId: String(s.matchId).slice(0, 80),
      outcomeId: String(s.outcomeId).slice(0, 80),
      matchLabel: String(s.matchLabel).slice(0, 140),
      leagueName: String(s.leagueName).slice(0, 100),
      marketName: String(s.marketName).slice(0, 80),
      selectionLabel: String(s.selectionLabel).slice(0, 100),
      odds: Number(s.odds),
      isLive: Boolean(s.isLive),
    }));

    const minDep = Math.min(100000000, Math.max(0, Number(codeMinDeposit)));
    const cleanTitle = codeTitle.trim().slice(0, 80);

    const batch = writeBatch(db);
    batch.set(doc(db, 'sharedSlips', cleanCode), {
      authorUid: currentUser.uid,
      betCode: cleanCode,
      title: cleanTitle,
      minTotalDeposit: minDep,
      isAdminCode: true,
      selections: sanitizedSelections,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'sharedSlipMeta', cleanCode), {
      authorUid: currentUser.uid,
      betCode: cleanCode,
      title: cleanTitle,
      minTotalDeposit: minDep,
      matchCount: sanitizedSelections.length,
      isAdminCode: true,
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      setCodeFeedback({
        type: 'ok',
        msg: `Booking code ${cleanCode} (${sanitizedSelections.length} matches, min deposit ${formatTZS(minDep)}) is live!`,
      });
      setCustomBetCode(`PB-${Math.floor(10000 + Math.random() * 89999)}`);
      setCodeSelections([]);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `sharedSlips/${cleanCode}`);
    }
  };

  const handleDeleteBookingCode = async (betCode: string) => {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'sharedSlips', betCode));
    batch.delete(doc(db, 'sharedSlipMeta', betCode));
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `sharedSlips/${betCode}`);
    }
  };

  const handleCopyShareMessage = (slip: AdminBookingCode) => {
    const totalOdds = slip.selections.reduce((acc, s) => acc * s.odds, 1);
    const reqText =
      slip.minTotalDeposit > 0
        ? `Available for players with ${formatTZS(slip.minTotalDeposit)}+ total deposits.`
        : 'Open to all players.';
    const shareText = `OMUHBET Booking Code: ${slip.betCode}${
      slip.title ? ` (${slip.title})` : ''
    } — ${slip.selections.length} Matches · Total Odds ${totalOdds.toFixed(
      2
    )}. ${reqText} Load it in the Betslip!`;
    navigator.clipboard?.writeText(shareText);
    setCopiedCodeKey(`msg-${slip.betCode}`);
    setTimeout(() => setCopiedCodeKey(null), 1800);
  };

  const persistSettingsPayload = async (
    next: PlatformSettings,
    feedbackMsg: string
  ) => {
    setSettingsSavedMsg('');
    const minDep = Math.min(10000000, Math.max(100, Number(next.minDeposit)));
    const maxDep = Math.min(100000000, Math.max(minDep, Number(next.maxDeposit)));
    try {
      await setDoc(doc(db, 'platform', 'settings'), {
        minDeposit: minDep,
        maxDeposit: maxDep,
        minWithdraw: Math.min(10000000, Math.max(100, Number(next.minWithdraw))),
        minBetStake: Math.min(1000000, Math.max(50, Number(next.minBetStake))),
        jackpotTicketPrice: Math.min(100000, Math.max(100, Number(next.jackpotTicketPrice))),
        jackpotPrizePool: Math.min(2000000000, Math.max(100000, Number(next.jackpotPrizePool))),
        weeklyCashbackPercent: Math.min(
          50,
          Math.max(0, Number(next.weeklyCashbackPercent))
        ),
        pigaBonusMaxPercent: Math.min(
          500,
          Math.max(0, Number(next.pigaBonusMaxPercent))
        ),
        maintenanceMode: Boolean(next.maintenanceMode),
        slotsComingSoon: Boolean(next.slotsComingSoon),
        liveCasinoComingSoon: Boolean(next.liveCasinoComingSoon),
        skillGamesComingSoon: Boolean(next.skillGamesComingSoon),
        pokerComingSoon: Boolean(next.pokerComingSoon),
        updatedByEmail: currentUser.email.slice(0, 160),
        updatedAt: serverTimestamp(),
      });
      setSettingsSavedMsg(feedbackMsg);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'platform/settings');
    }
  };

  const handleToggleSectionComingSoon = async (
    key:
      | 'slotsComingSoon'
      | 'liveCasinoComingSoon'
      | 'skillGamesComingSoon'
      | 'pokerComingSoon',
    label: string
  ) => {
    const nextVal = !Boolean(formSettings[key]);
    const nextSettings: PlatformSettings = {
      ...formSettings,
      [key]: nextVal,
    };
    setFormSettings(nextSettings);
    await persistSettingsPayload(
      nextSettings,
      `${label} switched to ${nextVal ? 'Coming Soon' : 'Live'} across all users.`
    );
  };

  const handleSetAllNonSportsComingSoon = async (comingSoon: boolean) => {
    const nextSettings: PlatformSettings = {
      ...formSettings,
      slotsComingSoon: comingSoon,
      liveCasinoComingSoon: comingSoon,
      skillGamesComingSoon: comingSoon,
      pokerComingSoon: comingSoon,
    };
    setFormSettings(nextSettings);
    await persistSettingsPayload(
      nextSettings,
      comingSoon
        ? 'Slots, Live Casino, Skill Games, and Poker set to Coming Soon (Sportsbook remains Live).'
        : 'All 4 game sections (Slots, Live Casino, Skill Games, Poker) opened Live.'
    );
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistSettingsPayload(
      formSettings,
      'Platform settings saved and live across all users.'
    );
  };

  const handleAutoFillJackpot13 = () => {
    setJpSavedMsg('');
    const candidates = matches.filter(
      (m) =>
        !m.twoWayOnly &&
        m.gameStatus === 'upcoming' &&
        m.approvalStatus === 'published' &&
        m.markets.main.length >= 3
    );
    const fallbackPending = matches.filter(
      (m) => !m.twoWayOnly && m.gameStatus !== 'completed' && m.markets.main.length >= 3
    );
    const pool = [...candidates];
    fallbackPending.forEach((m) => {
      if (!pool.some((x) => x.id === m.id)) pool.push(m);
    });

    const built: JackpotFixture[] = [];
    for (let i = 0; i < 13; i++) {
      const m = pool[i];
      if (m) {
        built.push({
          id: `jp-${i + 1}`,
          matchId: m.id,
          order: i + 1,
          league: m.leagueName.slice(0, 60),
          kickoff: m.kickoff.slice(0, 30),
          homeTeam: m.homeTeam.slice(0, 60),
          awayTeam: m.awayTeam.slice(0, 60),
          odds1: Number((m.markets.main[0]?.odds ?? 2.1).toFixed(2)),
          oddsX: Number((m.markets.main[1]?.odds ?? 3.2).toFixed(2)),
          odds2: Number((m.markets.main[2]?.odds ?? 3.4).toFixed(2)),
        });
      } else {
        const fb = JACKPOT_FIXTURES[i];
        built.push({ ...fb, order: i + 1 });
      }
    }
    setJpDraftFixtures(built);
    setJpSavedMsg(
      `Loaded ${Math.min(13, pool.length)} real sportsbook fixtures into the 13-Match Jackpot draft.`
    );
  };

  const handleSaveJackpotRound = async (e: React.FormEvent) => {
    e.preventDefault();
    setJpSavedMsg('');
    if (jpDraftFixtures.length !== 13) return;
    const cleanFixtures = jpDraftFixtures.map((f, idx) => ({
      id: `jp-${idx + 1}`,
      matchId: String(f.matchId || `jp-${idx + 1}`).slice(0, 80),
      order: idx + 1,
      league: String(f.league || 'League').trim().slice(0, 80) || 'League',
      kickoff: String(f.kickoff || 'Upcoming').trim().slice(0, 40) || 'Upcoming',
      homeTeam: String(f.homeTeam || 'Home').trim().slice(0, 80) || 'Home',
      awayTeam: String(f.awayTeam || 'Away').trim().slice(0, 80) || 'Away',
      odds1: Math.min(1000, Math.max(1.01, Number(f.odds1) || 2.1)),
      oddsX: Math.min(1000, Math.max(1.01, Number(f.oddsX) || 3.2)),
      odds2: Math.min(1000, Math.max(1.01, Number(f.odds2) || 3.4)),
    }));
    try {
      await setDoc(doc(db, 'platform', 'jackpot'), {
        roundTitle:
          jpRoundTitle.trim().slice(0, 80) || `OMUHBET Jackpot (${currentEatDate})`,
        fixtures: cleanFixtures,
        updatedByEmail: currentUser.email.slice(0, 160),
        updatedAt: serverTimestamp(),
      });
      setJpSavedMsg('13-Match Jackpot round published live to all players!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'platform/jackpot');
    }
  };

  const getMatchDraftOdds = (m: Match) => {
    const draft = oddsDrafts[m.id];
    const m1 = m.markets.main[0]?.odds ?? 2.0;
    const mX = m.twoWayOnly ? undefined : m.markets.main[1]?.odds ?? 3.2;
    const m2 = m.twoWayOnly
      ? m.markets.main[1]?.odds ?? 2.5
      : m.markets.main[2]?.odds ?? 2.5;
    return {
      odds1: draft?.odds1 ?? m1,
      oddsX: m.twoWayOnly ? undefined : draft?.oddsX ?? mX,
      odds2: draft?.odds2 ?? m2,
    };
  };

  const updateMatchDraftOdds = (
    m: Match,
    field: 'odds1' | 'oddsX' | 'odds2',
    val: number
  ) => {
    const current = getMatchDraftOdds(m);
    setOddsDrafts((prev) => ({
      ...prev,
      [m.id]: {
        ...current,
        [field]: val,
      },
    }));
  };

  const writeMatchApprovalAndOdds = async (
    m: Match,
    nextApproval: 'pending' | 'published' | 'rejected',
    overrides?: {
      primarySuspended?: boolean;
      gameStatus?: 'upcoming' | 'live' | 'completed';
      isLive?: boolean;
      homeScore?: number;
      awayScore?: number;
    }
  ) => {
    const draft = getMatchDraftOdds(m);
    const nextGameStatus = overrides?.gameStatus ?? m.gameStatus ?? 'upcoming';
    const nextIsLive =
      overrides?.isLive ?? (nextGameStatus === 'live' ? true : nextGameStatus === 'completed' ? false : m.isLive);
    const nextSuspended =
      overrides?.primarySuspended ??
      (nextApproval !== 'published' || nextGameStatus === 'completed');

    const safeOdds1 = Math.min(1000, Math.max(1.01, Number(draft.odds1) || 2.0));
    const safeOdds2 = Math.min(1000, Math.max(1.01, Number(draft.odds2) || 2.5));
    const safeOddsX =
      !m.twoWayOnly && draft.oddsX !== undefined
        ? Math.min(1000, Math.max(1.01, Number(draft.oddsX) || 3.2))
        : undefined;

    const payload: Record<string, unknown> = {
      id: m.id,
      sport: m.sport,
      countryId: m.countryId,
      countryName: m.countryName,
      countryFlag: m.countryFlag,
      leagueId: m.leagueId,
      leagueName: m.leagueName,
      homeTeam: m.homeTeam,
      awayTeam: m.awayTeam,
      kickoff:
        nextGameStatus === 'completed'
          ? 'FT'
          : nextGameStatus === 'live' && m.kickoff === 'Today'
          ? 'LIVE'
          : m.kickoff,
      timeBucket: m.timeBucket,
      isLive: nextIsLive,
      liveMinute:
        nextGameStatus === 'completed'
          ? 'FT'
          : nextIsLive
          ? m.liveMinute || 'LIVE'
          : '',
      homeScore: overrides?.homeScore ?? m.homeScore ?? 0,
      awayScore: overrides?.awayScore ?? m.awayScore ?? 0,
      primarySuspended: nextSuspended,
      odds1: Number(safeOdds1.toFixed(2)),
      odds2: Number(safeOdds2.toFixed(2)),
      twoWayOnly: Boolean(m.twoWayOnly),
      approvalStatus: nextApproval,
      gameStatus: nextGameStatus,
      matchDate: m.matchDate || currentEatDate,
      startTimeIso: m.startTimeIso || new Date().toISOString(),
      source: m.source || 'espn',
      updatedAt: serverTimestamp(),
    };
    if (!m.twoWayOnly && typeof safeOddsX === 'number') {
      payload.oddsX = Number(safeOddsX.toFixed(2));
    }

    try {
      await setDoc(doc(db, 'matches', m.id), payload);
      setMatchStatusMsg(
        nextApproval === 'published'
          ? `Published ${m.homeTeam} vs ${m.awayTeam} (${safeOdds1.toFixed(2)} / ${safeOdds2.toFixed(2)}).`
          : nextApproval === 'rejected'
          ? `Rejected ${m.homeTeam} vs ${m.awayTeam}.`
          : `Updated ${m.homeTeam} vs ${m.awayTeam}.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `matches/${m.id}`);
    }
  };

  const handleDeleteMatchDoc = async (m: Match) => {
    try {
      await deleteDoc(doc(db, 'matches', m.id));
      setMatchStatusMsg(`Removed ${m.homeTeam} vs ${m.awayTeam}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `matches/${m.id}`);
    }
  };

  const handleCreateMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHome.trim() || !newAway.trim()) return;
    const matchId = `m-adm-${Date.now()}`;
    const isTwoWay = newSport !== 'football';
    const matchDateStr = /^\d{4}-\d{2}-\d{2}$/.test(newMatchDate)
      ? newMatchDate
      : currentEatDate;
    const cleanTime = /^\d{2}:\d{2}$/.test(newKickoff.trim())
      ? newKickoff.trim()
      : '21:00';
    const startTimeIso = new Date(`${matchDateStr}T${cleanTime}:00+03:00`).toISOString();
    const kickoffLabel =
      matchDateStr === currentEatDate
        ? `Today ${cleanTime} EAT`
        : `${matchDateStr.slice(5)} ${cleanTime} EAT`;

    const payload: Record<string, unknown> = {
      id: matchId,
      sport: newSport,
      countryId: 'tanzania',
      countryName: 'Tanzania',
      countryFlag: '🇹🇿',
      leagueId: newLeague
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 36) || 'nbc-pl',
      leagueName: newLeague.trim().slice(0, 80) || 'NBC Premier League',
      homeTeam: newHome.trim().slice(0, 80),
      awayTeam: newAway.trim().slice(0, 80),
      kickoff: kickoffLabel.slice(0, 40),
      timeBucket: matchDateStr === currentEatDate ? 'today' : 'tomorrow',
      isLive: false,
      liveMinute: '',
      homeScore: 0,
      awayScore: 0,
      primarySuspended: false,
      odds1: Math.max(1.01, Number(newOdds1)),
      odds2: Math.max(1.01, Number(newOdds2)),
      twoWayOnly: isTwoWay,
      approvalStatus: 'published',
      gameStatus: 'upcoming',
      matchDate: matchDateStr,
      startTimeIso,
      source: 'manual',
      updatedAt: serverTimestamp(),
    };
    if (!isTwoWay) {
      payload.oddsX = Math.max(1.01, Number(newOddsX));
    }

    try {
      await setDoc(doc(db, 'matches', matchId), payload);
      setNewHome('');
      setNewAway('');
      setMatchStatusMsg('Custom match published live to Sportsbook.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `matches/${matchId}`);
    }
  };

  const handleSettleBet = async (
    bet: AdminBetTicket,
    outcome: 'won' | 'lost'
  ) => {
    if (bet.status !== 'open') return;
    const targetUser = allUsers.find((u) => u.uid === bet.uid);
    const batch = writeBatch(db);

    batch.update(doc(db, 'users', bet.uid, 'bets', bet.id), {
      status: outcome,
      cashoutOffer: 0,
      updatedAt: serverTimestamp(),
    });

    if (outcome === 'won' && targetUser) {
      const txId = `tx-win-${Date.now()}`;
      const nowLabel = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      batch.update(doc(db, 'users', bet.uid), {
        balance: targetUser.balance + bet.potentialPayout,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', bet.uid, 'transactions', txId), {
        uid: bet.uid,
        type: 'win',
        amount: bet.potentialPayout,
        timestamp: `Today, ${nowLabel}`,
        reference: bet.betCode,
        createdAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `users/${bet.uid}/bets/${bet.id}`
      );
    }
  };

  const totalLiquidity = allUsers.reduce((sum, u) => sum + u.balance, 0);
  const openBetsCount = allBets.filter((b) => b.status === 'open').length;
  const openVolume = allBets
    .filter((b) => b.status === 'open')
    .reduce((sum, b) => sum + b.stake, 0);

  const filteredUsers = allUsers.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.phone.toLowerCase().includes(q)
    );
  });

  const filteredBets = allBets.filter((b) => {
    if (betFilter === 'open') return b.status === 'open';
    if (betFilter === 'settled') return b.status !== 'open';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-white flex items-center gap-2.5">
            <Shield className="w-6 h-6 text-[#F7C600]" />
            <span>
              {isSuperAdmin ? 'Platform Super Admin Console' : 'Platform Admin Console'}
            </span>
          </h1>
          <p className="text-xs text-[#93B4E8]">
            Manage users, assign Admin or Super Admin roles, configure deposit/bet limits, update odds, and settle tickets.
          </p>
        </div>

        {/* Sub-Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#071A3C] border border-[#12336B]">
          {(
            [
              { id: 'users', label: 'Users & Admins', icon: Users },
              { id: 'codes', label: 'Booking Codes', icon: Ticket },
              { id: 'jackpot', label: 'Jackpot Builder', icon: Trophy },
              { id: 'settings', label: 'Platform Limits', icon: Sliders },
              { id: 'matches', label: 'Matches & Odds', icon: Trophy },
              { id: 'bets', label: 'Bet Settlement', icon: Wallet },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#F7C600] text-[#061838]'
                    : 'text-[#CBD5E1] hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#071A3C] border border-[#12336B] rounded-lg p-4 space-y-1">
          <p className="text-xs text-[#93B4E8]">Registered Users</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-white">
            {allUsers.length}
          </p>
        </div>
        <div className="bg-[#071A3C] border border-[#12336B] rounded-lg p-4 space-y-1">
          <p className="text-xs text-[#93B4E8]">Total User Liquidity</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#F7C600]">
            {formatTZS(totalLiquidity)}
          </p>
        </div>
        <div className="bg-[#071A3C] border border-[#12336B] rounded-lg p-4 space-y-1">
          <p className="text-xs text-[#93B4E8]">Open Tickets / Stake</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-white">
            {openBetsCount} · {formatTZS(openVolume)}
          </p>
        </div>
        <div className="bg-[#071A3C] border border-[#12336B] rounded-lg p-4 space-y-1">
          <p className="text-xs text-[#93B4E8]">Min Deposit / Min Bet</p>
          <p className="font-mono tabular-nums text-lg font-bold text-[#4ADE80]">
            {formatTZS(settings.minDeposit)} / {formatTZS(settings.minBetStake)}
          </p>
        </div>
      </div>

      {/* TAB 1: USERS & ADMINS */}
      {subTab === 'users' && (
        <div className="bg-[#071A3C] border border-[#12336B] rounded-lg overflow-hidden">
          <div className="p-4 border-b border-[#113168] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-white">
                Registered Accounts &amp; Role Assignment
              </h2>
              {roleStatusMsg && (
                <p className="text-[11px] font-semibold text-[#4ADE80] mt-0.5">
                  {roleStatusMsg}
                </p>
              )}
            </div>
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search name, email, or +255 phone..."
              className="w-full sm:w-72 px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] text-xs text-white placeholder:text-[#7FA1D6] focus:outline-none focus:border-[#F7C600]"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0A224E] text-[#93B4E8] border-b border-[#113168]">
                <tr>
                  <th className="py-3 px-4 font-semibold">User</th>
                  <th className="py-3 px-4 font-semibold">Phone (+255)</th>
                  <th className="py-3 px-4 font-semibold text-right">Balance</th>
                  <th className="py-3 px-4 font-semibold text-right">Deposited</th>
                  <th className="py-3 px-4 font-semibold">Role</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#113168]">
                {filteredUsers.map((u) => {
                  const isOwnerUser = u.email === 'sudowhoamiadmin@gmail.com';
                  const grant = adminGrants[u.uid];
                  const isAssignedSuper = grant?.role === 'superadmin';
                  const isSuper = isOwnerUser || isAssignedSuper;
                  const hasAdminGrant = Boolean(grant);
                  const roleLabel = isOwnerUser
                    ? 'Super Admin (Owner)'
                    : isAssignedSuper
                    ? 'Super Admin'
                    : hasAdminGrant
                    ? 'Admin'
                    : 'Player';
                  const deposited = u.totalDeposited ?? 0;
                  return (
                    <tr key={u.uid} className="hover:bg-[#0B234D]">
                      <td className="py-3 px-4">
                        <p className="font-bold text-white">{u.name}</p>
                        <p className="text-[11px] text-[#93B4E8]">{u.email}</p>
                      </td>
                      <td className="py-3 px-4 font-mono text-[#CBD5E1]">
                        {u.phone || 'Not linked'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#F7C600]">
                        {formatTZS(u.balance)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        <span
                          className={
                            deposited >= 60000
                              ? 'text-[#4ADE80] font-bold'
                              : 'text-[#93B4E8]'
                          }
                        >
                          {formatTZS(deposited)}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold">
                        <span
                          className={
                            isSuper
                              ? 'text-[#F7C600] font-extrabold'
                              : hasAdminGrant
                              ? 'text-[#4ADE80] font-bold'
                              : 'text-[#CBD5E1]'
                          }
                        >
                          {roleLabel}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold">
                        <span
                          className={
                            u.suspended ? 'text-[#EF4444]' : 'text-[#22C55E]'
                          }
                        >
                          {u.suspended ? 'Suspended' : 'Active'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setAdjustTarget(u);
                              setAdjustDelta(10000);
                            }}
                            className="px-2.5 py-1.5 rounded bg-[#0E2B5C] border border-[#1B4284] hover:border-[#F7C600] text-white font-semibold whitespace-nowrap"
                          >
                            Adjust TZS
                          </button>

                          {!isOwnerUser && (
                            <>
                              {!isAssignedSuper && (
                                <button
                                  type="button"
                                  onClick={() => handleAssignAdminRole(u, 'superadmin')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] font-extrabold whitespace-nowrap"
                                >
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                  <span>Make Super Admin</span>
                                </button>
                              )}

                              {!hasAdminGrant ? (
                                <button
                                  type="button"
                                  onClick={() => handleAssignAdminRole(u, 'admin')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#15803D] hover:bg-[#16A34A] text-white font-bold whitespace-nowrap"
                                >
                                  <Shield className="w-3.5 h-3.5" />
                                  <span>Make Admin</span>
                                </button>
                              ) : (
                                <>
                                  {isAssignedSuper && (
                                    <button
                                      type="button"
                                      onClick={() => handleAssignAdminRole(u, 'admin')}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#0E2B5C] border border-[#1B4284] hover:border-[#F7C600] text-[#CBD5E1] hover:text-white font-semibold whitespace-nowrap"
                                    >
                                      <span>Set Admin</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleAssignAdminRole(u, 'revoke')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#4B0B24] hover:bg-[#6B1235] text-white font-bold whitespace-nowrap"
                                  >
                                    <ShieldOff className="w-3.5 h-3.5" />
                                    <span>Revoke</span>
                                  </button>
                                </>
                              )}

                              <button
                                type="button"
                                onClick={() => handleToggleSuspendUser(u)}
                                className="px-2.5 py-1.5 rounded bg-[#0A224E] border border-[#1B4284] hover:border-[#EF4444] text-[#CBD5E1] hover:text-[#EF4444] font-semibold whitespace-nowrap"
                              >
                                {u.suspended ? 'Unsuspend' : 'Suspend'}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Adjust Balance Inline Panel */}
          {adjustTarget && (
            <form
              onSubmit={handleApplyBalanceAdjust}
              className="p-4 bg-[#0A224E] border-t border-[#F7C600]/40 flex flex-wrap items-end gap-3"
            >
              <div>
                <p className="text-xs font-bold text-white">
                  Adjust Wallet: {adjustTarget.name}
                </p>
                <p className="text-[11px] text-[#93B4E8] font-mono">
                  Current: {formatTZS(adjustTarget.balance)}
                </p>
              </div>
              <div>
                <label className="block text-[11px] text-[#93B4E8] mb-1">
                  Delta (+/- TZS)
                </label>
                <input
                  type="number"
                  step={500}
                  value={adjustDelta}
                  onChange={(e) => setAdjustDelta(Number(e.target.value))}
                  className="w-36 px-3 py-1.5 rounded bg-[#071A3C] border border-[#1B4284] font-mono text-xs text-white"
                />
              </div>
              <div className="flex-1 min-w-[180px]">
                <label className="block text-[11px] text-[#93B4E8] mb-1">
                  Reference Note
                </label>
                <input
                  type="text"
                  value={adjustNote}
                  onChange={(e) => setAdjustNote(e.target.value)}
                  className="w-full px-3 py-1.5 rounded bg-[#071A3C] border border-[#1B4284] text-xs text-white"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[#CBD5E1] cursor-pointer pb-1.5">
                <input
                  type="checkbox"
                  checked={countTowardDeposit}
                  onChange={(e) => setCountTowardDeposit(e.target.checked)}
                  className="w-4 h-4 accent-[#F7C600]"
                />
                <span>Count toward Total Deposited (60k+ unlock)</span>
              </label>
              <button
                type="submit"
                className="px-4 py-2 rounded bg-[#15803D] hover:bg-[#16A34A] text-white text-xs font-bold"
              >
                Apply
              </button>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="px-3 py-2 rounded bg-[#071A3C] border border-[#1B4284] text-xs text-[#CBD5E1]"
              >
                Cancel
              </button>
            </form>
          )}
        </div>
      )}

      {/* TAB 2: ADMIN BOOKING CODES GENERATOR */}
      {subTab === 'codes' && (
        <div className="space-y-5">
          <form
            onSubmit={handlePublishBookingCode}
            className="bg-[#071A3C] border border-[#12336B] rounded-lg p-5 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#113168] pb-3">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-[#F7C600]" />
                  <span>Generate &amp; Share VIP Booking Code</span>
                </h2>
                <p className="text-xs text-[#93B4E8]">
                  Choose how many matches to include and restrict loading to players who have deposited {formatTZS(codeMinDeposit)} and above.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAutoPickMatches}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#0E2B5C] border border-[#F7C600]/60 hover:bg-[#143975] text-[#F7C600] text-xs font-extrabold whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Auto-Pick {codeTargetCount} Matches</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#93B4E8]">
                  Number of Matches (1–20)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={codeTargetCount}
                    onChange={(e) => {
                      const next = Math.min(20, Math.max(1, Number(e.target.value) || 1));
                      setCodeTargetCount(next);
                      setCodeSelections((prev) => prev.slice(0, next));
                    }}
                    className="w-20 px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-sm font-bold text-white"
                  />
                  <div className="flex gap-1">
                    {[2, 3, 5, 8, 12].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          setCodeTargetCount(n);
                          setCodeSelections((prev) => prev.slice(0, n));
                        }}
                        className={`px-2 py-1.5 rounded text-xs font-mono font-bold border ${
                          codeTargetCount === n
                            ? 'bg-[#F7C600] border-[#F7C600] text-[#061838]'
                            : 'bg-[#0A224E] border-[#1B4284] text-[#CBD5E1]'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#93B4E8]">
                  Minimum Total Deposit (TZS)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={codeMinDeposit}
                  onChange={(e) => setCodeMinDeposit(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-sm font-bold text-[#F7C600]"
                />
                <div className="flex gap-1.5">
                  {[
                    { label: 'All (0)', val: 0 },
                    { label: '60,000+', val: 60000 },
                    { label: '100,000+', val: 100000 },
                  ].map((p) => (
                    <button
                      key={p.val}
                      type="button"
                      onClick={() => setCodeMinDeposit(p.val)}
                      className={`px-2 py-1 rounded text-[11px] font-bold border ${
                        codeMinDeposit === p.val
                          ? 'bg-[#F7C600] border-[#F7C600] text-[#061838]'
                          : 'bg-[#0A224E] border-[#1B4284] text-[#CBD5E1]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#93B4E8]">
                  Booking Code
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={customBetCode}
                    onChange={(e) => setCustomBetCode(e.target.value.toUpperCase())}
                    placeholder="PB-60KVIP"
                    className="flex-1 min-w-0 px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-sm font-bold text-white uppercase"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setCustomBetCode(`PB-${Math.floor(10000 + Math.random() * 89999)}`)
                    }
                    title="Regenerate code"
                    className="px-2.5 rounded bg-[#0E2B5C] border border-[#1B4284] text-[#F7C600]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#93B4E8]">
                  Slip Title (Optional)
                </label>
                <input
                  type="text"
                  value={codeTitle}
                  onChange={(e) => setCodeTitle(e.target.value)}
                  placeholder="VIP 60k+ Weekend Slip"
                  className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] text-xs text-white"
                />
              </div>
            </div>

            {/* Hand-pick Matches Grid */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-white">
                  Selected Matches ({codeSelections.length} / {codeTargetCount}) · Combined Odds:{' '}
                  <span className="font-mono text-[#F7C600]">
                    {codeSelections.length > 0
                      ? codeSelections.reduce((acc, s) => acc * s.odds, 1).toFixed(2)
                      : '0.00'}
                  </span>
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={codeMatchSearch}
                    onChange={(e) => setCodeMatchSearch(e.target.value)}
                    placeholder="Filter matches..."
                    className="px-3 py-1.5 rounded bg-[#0A224E] border border-[#1B4284] text-xs text-white placeholder:text-[#7FA1D6]"
                  />
                  {codeSelections.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCodeSelections([])}
                      className="px-2.5 py-1.5 rounded bg-[#0A224E] border border-[#1B4284] text-xs text-[#CBD5E1] hover:text-white"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto rounded-lg border border-[#113168] divide-y divide-[#113168] bg-[#061838]">
                {matches
                  .filter(
                    (m) =>
                      m.approvalStatus === 'published' &&
                      !m.primarySuspended &&
                      m.gameStatus !== 'completed'
                  )
                  .filter((m) => {
                    if (!codeMatchSearch.trim()) return true;
                    const q = codeMatchSearch.toLowerCase();
                    return (
                      m.homeTeam.toLowerCase().includes(q) ||
                      m.awayTeam.toLowerCase().includes(q) ||
                      m.leagueName.toLowerCase().includes(q)
                    );
                  })
                  .map((m) => {
                    const selectedForMatch = codeSelections.find(
                      (s) => s.matchId === m.id
                    );
                    return (
                      <div
                        key={m.id}
                        className="px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#0A224E]/60"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {m.homeTeam} vs {m.awayTeam}
                          </p>
                          <p className="text-[11px] text-[#93B4E8]">
                            {m.leagueName} · {m.kickoff}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {m.markets.main.map((o) => {
                            const active = selectedForMatch?.outcomeId === o.id;
                            return (
                              <button
                                key={o.id}
                                type="button"
                                onClick={() => handleToggleCodeMatchOutcome(m, o)}
                                className={`px-2.5 py-1.5 rounded border text-[11px] font-mono font-bold transition-colors ${
                                  active
                                    ? 'bg-[#F7C600] border-[#F7C600] text-[#061838]'
                                    : 'bg-[#0A224E] border-[#1B4284] text-white hover:border-[#F7C600]/60'
                                }`}
                              >
                                {o.label} ({o.odds.toFixed(2)})
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {codeFeedback && (
              <p
                className={`text-xs font-semibold ${
                  codeFeedback.type === 'ok' ? 'text-[#4ADE80]' : 'text-[#EF4444]'
                }`}
              >
                {codeFeedback.msg}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 rounded bg-[#15803D] hover:bg-[#16A34A] text-white text-xs font-extrabold"
              >
                Generate &amp; Publish Booking Code
              </button>
            </div>
          </form>

          {/* Published Booking Codes Table */}
          <div className="bg-[#071A3C] border border-[#12336B] rounded-lg overflow-hidden">
            <div className="p-4 border-b border-[#113168]">
              <h3 className="text-sm font-bold text-white">
                Published Booking Codes ({publishedCodes.length})
              </h3>
            </div>

            {publishedCodes.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#93B4E8]">
                No booking codes published yet. Select matches above and publish your first VIP code.
              </p>
            ) : (
              <div className="divide-y divide-[#113168]">
                {publishedCodes.map((slip) => {
                  const combinedOdds = slip.selections.reduce(
                    (acc, s) => acc * s.odds,
                    1
                  );
                  return (
                    <div
                      key={slip.betCode}
                      className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded bg-[#F7C600] text-[#061838] font-mono text-xs font-extrabold">
                            {slip.betCode}
                          </span>
                          {slip.title && (
                            <span className="text-xs font-bold text-white">
                              {slip.title}
                            </span>
                          )}
                          <span className="text-xs font-mono text-[#93B4E8]">
                            {slip.selections.length} matches · {combinedOdds.toFixed(2)}x
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                              slip.minTotalDeposit > 0
                                ? 'bg-[#15803D]/25 text-[#4ADE80] border border-[#22C55E]/40'
                                : 'bg-[#0A224E] text-[#CBD5E1] border border-[#1B4284]'
                            }`}
                          >
                            {slip.minTotalDeposit > 0
                              ? `Min Deposit: ${formatTZS(slip.minTotalDeposit)}`
                              : 'Open to All'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#93B4E8] truncate">
                          {slip.selections
                            .map((s) => `${s.matchLabel} [${s.selectionLabel}]`)
                            .join(' · ')}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(slip.betCode);
                            setCopiedCodeKey(`code-${slip.betCode}`);
                            setTimeout(() => setCopiedCodeKey(null), 1800);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#0E2B5C] border border-[#1B4284] hover:border-[#F7C600] text-xs font-bold text-white"
                        >
                          {copiedCodeKey === `code-${slip.betCode}` ? (
                            <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-[#F7C600]" />
                          )}
                          <span>Copy Code</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopyShareMessage(slip)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#15803D] hover:bg-[#16A34A] text-xs font-bold text-white"
                        >
                          {copiedCodeKey === `msg-${slip.betCode}` ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Share2 className="w-3.5 h-3.5" />
                          )}
                          <span>Copy Share Text</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteBookingCode(slip.betCode)}
                          aria-label={`Delete ${slip.betCode}`}
                          className="p-1.5 rounded bg-[#4B0B24] hover:bg-[#6B1235] text-white"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: 13-MATCH JACKPOT BUILDER */}
      {subTab === 'jackpot' && (
        <form
          onSubmit={handleSaveJackpotRound}
          className="bg-[#071A3C] border border-[#12336B] rounded-lg p-5 space-y-4"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#113168] pb-3">
            <div>
              <h2 className="text-base font-bold text-white">
                13-Match Jackpot Fixture Builder
              </h2>
              <p className="text-xs text-[#93B4E8]">
                Auto-fill upcoming real 3-way fixtures from your Sportsbook feed or customize any fixture. Completed matches auto-grade tickets for 13/13, 12/13 (5%), and 11/13 (1%).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleAutoFillJackpot13}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#0E2B5C] border border-[#F7C600]/60 hover:bg-[#143975] text-[#F7C600] text-xs font-extrabold"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Auto-Fill 13 Real Matches</span>
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded bg-[#15803D] hover:bg-[#16A34A] text-white text-xs font-extrabold"
              >
                Publish 13-Match Jackpot
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#93B4E8] mb-1">
                Jackpot Round Title
              </label>
              <input
                type="text"
                value={jpRoundTitle}
                onChange={(e) => setJpRoundTitle(e.target.value)}
                className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] text-xs font-bold text-white"
              />
            </div>
            <div className="flex items-end">
              {jpSavedMsg && (
                <p className="text-xs font-semibold text-[#4ADE80] pb-2">
                  {jpSavedMsg}
                </p>
              )}
            </div>
          </div>

          <div className="divide-y divide-[#113168] border border-[#12336B] rounded-lg overflow-hidden">
            {jpDraftFixtures.map((fix, idx) => (
              <div
                key={fix.id}
                className="p-3 bg-[#0A224E]/50 grid grid-cols-1 lg:grid-cols-[42px_1fr_1fr_150px_210px] gap-2 items-center text-xs"
              >
                <span className="font-mono font-bold text-[#F7C600]">
                  #{String(idx + 1).padStart(2, '0')}
                </span>
                <input
                  type="text"
                  value={fix.homeTeam}
                  onChange={(e) =>
                    setJpDraftFixtures((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, homeTeam: e.target.value } : item
                      )
                    )
                  }
                  placeholder="Home Team"
                  className="px-2.5 py-1.5 rounded bg-[#071A3C] border border-[#1B4284] text-white font-semibold"
                />
                <input
                  type="text"
                  value={fix.awayTeam}
                  onChange={(e) =>
                    setJpDraftFixtures((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, awayTeam: e.target.value } : item
                      )
                    )
                  }
                  placeholder="Away Team"
                  className="px-2.5 py-1.5 rounded bg-[#071A3C] border border-[#1B4284] text-white font-semibold"
                />
                <input
                  type="text"
                  value={fix.league}
                  onChange={(e) =>
                    setJpDraftFixtures((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, league: e.target.value } : item
                      )
                    )
                  }
                  placeholder="League"
                  className="px-2.5 py-1.5 rounded bg-[#071A3C] border border-[#1B4284] text-[#CBD5E1]"
                />
                <div className="grid grid-cols-3 gap-1">
                  <input
                    type="number"
                    step={0.05}
                    min={1.01}
                    value={fix.odds1}
                    onChange={(e) =>
                      setJpDraftFixtures((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, odds1: Number(e.target.value) } : item
                        )
                      )
                    }
                    aria-label={`Fixture ${idx + 1} Home Odds`}
                    className="px-2 py-1.5 rounded bg-[#071A3C] border border-[#1B4284] font-mono text-white text-center"
                  />
                  <input
                    type="number"
                    step={0.05}
                    min={1.01}
                    value={fix.oddsX}
                    onChange={(e) =>
                      setJpDraftFixtures((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, oddsX: Number(e.target.value) } : item
                        )
                      )
                    }
                    aria-label={`Fixture ${idx + 1} Draw Odds`}
                    className="px-2 py-1.5 rounded bg-[#071A3C] border border-[#1B4284] font-mono text-white text-center"
                  />
                  <input
                    type="number"
                    step={0.05}
                    min={1.01}
                    value={fix.odds2}
                    onChange={(e) =>
                      setJpDraftFixtures((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, odds2: Number(e.target.value) } : item
                        )
                      )
                    }
                    aria-label={`Fixture ${idx + 1} Away Odds`}
                    className="px-2 py-1.5 rounded bg-[#071A3C] border border-[#1B4284] font-mono text-white text-center"
                  />
                </div>
              </div>
            ))}
          </div>
        </form>
      )}

      {/* TAB 2: PLATFORM SETTINGS */}
      {subTab === 'settings' && (
        <div className="space-y-5">
          {/* HarakaPay Merchant Gateway Balance */}
          {onFetchHarakaBalance && (
            <div className="bg-[#071A3C] border border-[#12336B] rounded-lg p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#113168] pb-3">
                <div>
                  <h2 className="text-base font-bold text-white">
                    HarakaPay Payment Gateway Balance
                  </h2>
                  <p className="text-xs text-[#93B4E8]">
                    Live USSD collection wallet &amp; float balance synced from HarakaPay API.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={harakaLoading}
                  onClick={async () => {
                    setHarakaLoading(true);
                    try {
                      const res = await onFetchHarakaBalance();
                      setHarakaBalance(res);
                    } finally {
                      setHarakaLoading(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#0E2B5C] border border-[#F7C600]/60 hover:bg-[#143975] disabled:opacity-60 text-[#F7C600] text-xs font-extrabold whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${harakaLoading ? 'animate-spin' : ''}`} />
                  <span>{harakaLoading ? 'Refreshing...' : 'Refresh HarakaPay Balance'}</span>
                </button>
              </div>

              {harakaBalance?.success ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-lg bg-[#0A224E] border border-[#1B4284] p-4 space-y-1">
                    <p className="text-xs text-[#93B4E8]">HarakaPay Wallet Balance</p>
                    <p className="font-mono tabular-nums text-2xl font-bold text-[#4ADE80]">
                      {formatTZS(harakaBalance.wallet_balance ?? 0)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#0A224E] border border-[#1B4284] p-4 space-y-1">
                    <p className="text-xs text-[#93B4E8]">HarakaPay Float Balance</p>
                    <p className="font-mono tabular-nums text-2xl font-bold text-[#F7C600]">
                      {formatTZS(harakaBalance.float_balance ?? 0)}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded bg-[#0A224E] border border-[#1B4284] p-3 text-xs text-[#CBD5E1]">
                  {harakaLoading
                    ? 'Connecting to HarakaPay gateway...'
                    : harakaBalance?.error ||
                      'Add HARAKAPAY_API_KEY in AI Studio Settings -> Secrets, then click Refresh HarakaPay Balance.'}
                </div>
              )}
            </div>
          )}

          {/* Game Sections Availability Controller (Independent from Sportsbook) */}
          <div className="bg-[#071A3C] border border-[#12336B] rounded-lg p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#113168] pb-3">
              <div>
                <h2 className="text-base font-bold text-white">
                  Game Sections Controller (Coming Soon Mode)
                </h2>
                <p className="text-xs text-[#93B4E8]">
                  Turn Slots, Live Casino, Skill Games, or Poker to Coming Soon for players. Sportsbook stays completely independent and always live.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSetAllNonSportsComingSoon(true)}
                  className="px-3.5 py-2 rounded bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-extrabold whitespace-nowrap transition-colors"
                >
                  Set All 4 Coming Soon
                </button>
                <button
                  type="button"
                  onClick={() => handleSetAllNonSportsComingSoon(false)}
                  className="px-3.5 py-2 rounded bg-[#15803D] hover:bg-[#16A34A] text-white text-xs font-extrabold whitespace-nowrap transition-colors"
                >
                  Open All 4 Live
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {/* Sportsbook always independent */}
              <div className="rounded-lg bg-[#0A224E] border border-[#22C55E]/40 p-3.5 flex flex-col justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-white">Sportsbook</p>
                  <p className="text-[11px] text-[#93B4E8]">
                    Independent core feed
                  </p>
                </div>
                <span className="text-[11px] font-extrabold text-[#4ADE80]">
                  Always Live
                </span>
              </div>

              {(
                [
                  {
                    key: 'slotsComingSoon',
                    label: 'Slots',
                    desc: '4 Slot Reels & Bonus',
                  },
                  {
                    key: 'liveCasinoComingSoon',
                    label: 'Live Casino',
                    desc: 'Roulette & Blackjack',
                  },
                  {
                    key: 'skillGamesComingSoon',
                    label: 'Skill Games',
                    desc: 'Aviator, Mines & Dice',
                  },
                  {
                    key: 'pokerComingSoon',
                    label: 'Poker',
                    desc: "Casino Hold'em Tables",
                  },
                ] as const
              ).map((sec) => {
                const isComingSoon = Boolean(formSettings[sec.key]);
                return (
                  <button
                    key={sec.key}
                    type="button"
                    onClick={() =>
                      handleToggleSectionComingSoon(sec.key, sec.label)
                    }
                    className={`rounded-lg border p-3.5 text-left flex flex-col justify-between gap-2 transition-colors ${
                      isComingSoon
                        ? 'bg-[#3F2107]/60 border-[#F59E0B] hover:border-[#F7C600]'
                        : 'bg-[#0A224E] border-[#1B4284] hover:border-[#F7C600]'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-extrabold text-white">
                        {sec.label}
                      </p>
                      <p className="text-[11px] text-[#93B4E8]">{sec.desc}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-extrabold ${
                          isComingSoon ? 'text-[#FBBF24]' : 'text-[#4ADE80]'
                        }`}
                      >
                        {isComingSoon ? 'Coming Soon' : 'Live Now'}
                      </span>
                      <span className="text-[10px] font-bold text-[#CBD5E1] underline">
                        {isComingSoon ? 'Set Live' : 'Set Coming Soon'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {settingsSavedMsg && (
              <p className="text-xs font-semibold text-[#4ADE80]">
                {settingsSavedMsg}
              </p>
            )}
          </div>

          <form
            onSubmit={handleSaveSettings}
            className="bg-[#071A3C] border border-[#12336B] rounded-lg p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#113168] pb-3">
              <div>
                <h2 className="text-base font-bold text-white">
                  Global Deposit, Stake &amp; Bonus Configuration
                </h2>
                <p className="text-xs text-[#93B4E8]">
                  Changes take effect immediately in Mobile Money Wallet, Betslip, Jackpot, and PigaBonus.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={formSettings.maintenanceMode}
                  onChange={(e) =>
                    setFormSettings((s) => ({
                      ...s,
                      maintenanceMode: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-[#F7C600]"
                />
                <span>Maintenance Mode</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#93B4E8]">
                  Minimum Deposit (TZS)
                </label>
                <input
                  type="number"
                  min={100}
                  step={100}
                  value={formSettings.minDeposit}
                  onChange={(e) =>
                    setFormSettings((s) => ({
                      ...s,
                      minDeposit: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-sm font-bold text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#93B4E8]">
                  Maximum Deposit (TZS)
                </label>
                <input
                  type="number"
                  min={1000}
                  step={50000}
                  value={formSettings.maxDeposit}
                  onChange={(e) =>
                    setFormSettings((s) => ({
                      ...s,
                      maxDeposit: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-sm font-bold text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#93B4E8]">
                  Minimum Withdrawal (TZS)
                </label>
                <input
                  type="number"
                  min={100}
                  step={500}
                  value={formSettings.minWithdraw}
                  onChange={(e) =>
                    setFormSettings((s) => ({
                      ...s,
                      minWithdraw: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-sm font-bold text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#93B4E8]">
                  Minimum Bet Stake (TZS)
                </label>
                <input
                  type="number"
                  min={50}
                  step={50}
                  value={formSettings.minBetStake}
                  onChange={(e) =>
                    setFormSettings((s) => ({
                      ...s,
                      minBetStake: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-sm font-bold text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#93B4E8]">
                  Jackpot Ticket Price (TZS)
                </label>
                <input
                  type="number"
                  min={100}
                  step={100}
                  value={formSettings.jackpotTicketPrice}
                  onChange={(e) =>
                    setFormSettings((s) => ({
                      ...s,
                      jackpotTicketPrice: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-sm font-bold text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#93B4E8]">
                  Jackpot Prize Pool (TZS)
                </label>
                <input
                  type="number"
                  min={100000}
                  step={1000000}
                  value={formSettings.jackpotPrizePool}
                  onChange={(e) =>
                    setFormSettings((s) => ({
                      ...s,
                      jackpotPrizePool: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-sm font-bold text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#93B4E8]">
                  Weekly Cashback (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={formSettings.weeklyCashbackPercent}
                  onChange={(e) =>
                    setFormSettings((s) => ({
                      ...s,
                      weeklyCashbackPercent: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-sm font-bold text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#93B4E8]">
                  Max PigaBonus (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={500}
                  value={formSettings.pigaBonusMaxPercent}
                  onChange={(e) =>
                    setFormSettings((s) => ({
                      ...s,
                      pigaBonusMaxPercent: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-sm font-bold text-white"
                />
              </div>
            </div>

            {settingsSavedMsg && (
              <p className="text-xs font-semibold text-[#4ADE80]">
                {settingsSavedMsg}
              </p>
            )}

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-[#93B4E8]">
                Last updated by {settings.updatedByEmail}
              </span>
              <button
                type="submit"
                className="px-5 py-2.5 rounded bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] text-xs font-extrabold"
              >
                Save Platform Settings
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: MATCHES & ODDS */}
      {subTab === 'matches' && (() => {
        const pendingMatches = matches.filter((m) => m.approvalStatus === 'pending');
        const publishedQueue = matches.filter((m) => m.approvalStatus === 'published');
        const rejectedMatches = matches.filter((m) => m.approvalStatus === 'rejected');
        const liveCount = publishedQueue.filter((m) => m.gameStatus === 'live').length;
        const completedCount = publishedQueue.filter((m) => m.gameStatus === 'completed').length;

        const baseQueue =
          matchQueueTab === 'pending'
            ? pendingMatches
            : matchQueueTab === 'published'
            ? publishedQueue
            : rejectedMatches;

        const visibleQueue = baseQueue.filter((m) => {
          if (matchSportFilter !== 'all' && m.sport !== matchSportFilter) return false;
          if (!matchSearch.trim()) return true;
          const q = matchSearch.toLowerCase();
          return (
            m.homeTeam.toLowerCase().includes(q) ||
            m.awayTeam.toLowerCase().includes(q) ||
            m.leagueName.toLowerCase().includes(q) ||
            m.countryName.toLowerCase().includes(q)
          );
        });

        return (
          <div className="space-y-4">
            {/* Live Feed Sync & Cleanup Control Bar */}
            <div className="bg-[#071A3C] border border-[#12336B] rounded-lg p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-white">
                    Live Match Feed &amp; Approval Pipeline ({currentEatDate} EAT)
                  </h2>
                  <p className="text-xs text-[#93B4E8]">
                    Real exact fixtures are imported automatically as Pending. Set odds and click Approve &amp; Publish so players can bet. Live scores update automatically and ended-day fixtures auto-delete at day end (bet history is preserved).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={feedSyncing}
                    onClick={async () => {
                      const res = await onSyncLiveNow();
                      setMatchStatusMsg(
                        `Synced real feed: ${res.imported} new pending, ${res.updated} live updates, ${res.deleted} expired removed.`
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#F7C600] hover:bg-[#FFD426] disabled:opacity-60 text-[#061838] text-xs font-extrabold"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${feedSyncing ? 'animate-spin' : ''}`} />
                    <span>{feedSyncing ? 'Syncing Feed...' : 'Fetch Exact Live Matches'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const removed = await onPurgeExpired();
                      setMatchStatusMsg(
                        removed > 0
                          ? `Deleted ${removed} ended-day/legacy match record(s). User bet histories remain intact.`
                          : 'No expired past-day matches to purge right now.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#4B0B24] hover:bg-[#6B1235] text-white text-xs font-bold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Purge Ended-Day Matches</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded bg-[#0A224E] border border-[#1B4284] p-3">
                  <p className="text-[#93B4E8]">Pending Approval</p>
                  <p className="font-mono text-lg font-bold text-[#F7C600]">
                    {pendingMatches.length}
                  </p>
                </div>
                <div className="rounded bg-[#0A224E] border border-[#1B4284] p-3">
                  <p className="text-[#93B4E8]">Published on Site</p>
                  <p className="font-mono text-lg font-bold text-[#4ADE80]">
                    {publishedQueue.length}
                  </p>
                </div>
                <div className="rounded bg-[#0A224E] border border-[#1B4284] p-3">
                  <p className="text-[#93B4E8]">Live Now</p>
                  <p className="font-mono text-lg font-bold text-[#22C55E]">
                    {liveCount}
                  </p>
                </div>
                <div className="rounded bg-[#0A224E] border border-[#1B4284] p-3">
                  <p className="text-[#93B4E8]">Completed Today · Sync</p>
                  <p className="font-mono text-sm font-bold text-white">
                    {completedCount} FT {lastSyncAt ? `· ${lastSyncAt}` : ''}
                  </p>
                </div>
              </div>

              {matchStatusMsg && (
                <p className="text-xs font-semibold text-[#4ADE80]">
                  {matchStatusMsg}
                </p>
              )}
            </div>

            {/* Match Approval & Live Management Table */}
            <div className="bg-[#071A3C] border border-[#12336B] rounded-lg overflow-hidden">
              <div className="p-4 border-b border-[#113168] flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1 p-0.5 rounded bg-[#0A224E] border border-[#1B4284]">
                  {(
                    [
                      { id: 'pending', label: `Pending Approval (${pendingMatches.length})` },
                      { id: 'published', label: `Published (${publishedQueue.length})` },
                      { id: 'rejected', label: `Rejected (${rejectedMatches.length})` },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setMatchQueueTab(t.id)}
                      className={`px-3 py-1.5 rounded text-xs font-bold transition-colors ${
                        matchQueueTab === t.id
                          ? 'bg-[#F7C600] text-[#061838]'
                          : 'text-[#CBD5E1] hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={matchSportFilter}
                    onChange={(e) => setMatchSportFilter(e.target.value as SportKey)}
                    className="px-3 py-1.5 rounded bg-[#0A224E] border border-[#1B4284] text-xs text-white"
                  >
                    <option value="all">All Sports</option>
                    <option value="football">Football</option>
                    <option value="basketball">Basketball</option>
                    <option value="mma">MMA</option>
                  </select>
                  <input
                    type="text"
                    value={matchSearch}
                    onChange={(e) => setMatchSearch(e.target.value)}
                    placeholder="Search team or league..."
                    className="w-full sm:w-64 px-3 py-1.5 rounded bg-[#0A224E] border border-[#1B4284] text-xs text-white placeholder:text-[#7FA1D6]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0A224E] text-[#93B4E8] border-b border-[#113168]">
                    <tr>
                      <th className="py-3 px-4">Match &amp; Live Status</th>
                      <th className="py-3 px-4">League / Date</th>
                      <th className="py-3 px-4">Set Odds (1 / X / 2)</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#113168]">
                    {visibleQueue.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 px-4 text-center text-xs text-[#93B4E8]">
                          {matchQueueTab === 'pending'
                            ? 'No pending fixtures in queue. Click "Fetch Exact Live Matches" to check for new games.'
                            : matchQueueTab === 'published'
                            ? 'No published fixtures yet. Enter odds in Pending Approval and click Approve & Publish.'
                            : 'No rejected fixtures.'}
                        </td>
                      </tr>
                    ) : (
                      visibleQueue.map((m) => {
                        const draft = getMatchDraftOdds(m);
                        const statusBadge =
                          m.gameStatus === 'live'
                            ? `LIVE ${m.liveMinute || ''} (${m.homeScore ?? 0}:${m.awayScore ?? 0})`
                            : m.gameStatus === 'completed'
                            ? `COMPLETED FT (${m.homeScore ?? 0}:${m.awayScore ?? 0})`
                            : 'UPCOMING';

                        return (
                          <tr key={m.id} className="hover:bg-[#0B234D]">
                            <td className="py-3 px-4">
                              <p className="font-bold text-white">
                                {m.homeTeam} vs {m.awayTeam}
                              </p>
                              <div className="flex flex-wrap items-center gap-2 mt-1">
                                <span
                                  className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                                    m.gameStatus === 'live'
                                      ? 'bg-[#15803D] text-white'
                                      : m.gameStatus === 'completed'
                                      ? 'bg-[#334155] text-[#CBD5E1]'
                                      : 'bg-[#0E2B5C] text-[#93B4E8]'
                                  }`}
                                >
                                  {statusBadge}
                                </span>
                                <span className="text-[11px] text-[#7FA1D6] uppercase">
                                  {m.source || 'espn'}
                                </span>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-[#CBD5E1]">
                              <p className="font-semibold">
                                {m.countryFlag} {m.leagueName}
                              </p>
                              <p className="text-[11px] text-[#93B4E8] font-mono">
                                {m.matchDate || currentEatDate} · {m.kickoff}
                              </p>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-1.5">
                                <label className="space-y-0.5">
                                  <span className="block text-[10px] text-[#93B4E8] text-center">1</span>
                                  <input
                                    type="number"
                                    step={0.05}
                                    min={1.01}
                                    value={draft.odds1}
                                    onChange={(e) =>
                                      updateMatchDraftOdds(m, 'odds1', Number(e.target.value))
                                    }
                                    className="w-16 px-2 py-1 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-xs text-white text-center"
                                  />
                                </label>
                                {!m.twoWayOnly && (
                                  <label className="space-y-0.5">
                                    <span className="block text-[10px] text-[#93B4E8] text-center">X</span>
                                    <input
                                      type="number"
                                      step={0.05}
                                      min={1.01}
                                      value={draft.oddsX ?? 3.2}
                                      onChange={(e) =>
                                        updateMatchDraftOdds(m, 'oddsX', Number(e.target.value))
                                      }
                                      className="w-16 px-2 py-1 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-xs text-white text-center"
                                    />
                                  </label>
                                )}
                                <label className="space-y-0.5">
                                  <span className="block text-[10px] text-[#93B4E8] text-center">2</span>
                                  <input
                                    type="number"
                                    step={0.05}
                                    min={1.01}
                                    value={draft.odds2}
                                    onChange={(e) =>
                                      updateMatchDraftOdds(m, 'odds2', Number(e.target.value))
                                    }
                                    className="w-16 px-2 py-1 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-xs text-white text-center"
                                  />
                                </label>
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex flex-wrap items-center justify-end gap-2">
                                {m.approvalStatus !== 'published' ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => writeMatchApprovalAndOdds(m, 'published')}
                                      className="px-3 py-1.5 rounded bg-[#15803D] hover:bg-[#16A34A] text-white text-[11px] font-extrabold whitespace-nowrap"
                                    >
                                      Approve &amp; Publish
                                    </button>
                                    {m.approvalStatus === 'pending' && (
                                      <button
                                        type="button"
                                        onClick={() => writeMatchApprovalAndOdds(m, 'rejected')}
                                        className="px-2.5 py-1.5 rounded bg-[#4B0B24] hover:bg-[#6B1235] text-white text-[11px] font-bold"
                                      >
                                        Reject
                                      </button>
                                    )}
                                  </>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        writeMatchApprovalAndOdds(m, 'published', {
                                          primarySuspended: m.primarySuspended,
                                        })
                                      }
                                      className="px-2.5 py-1.5 rounded bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] text-[11px] font-extrabold"
                                    >
                                      Save Odds
                                    </button>
                                    {m.source === 'manual' && m.gameStatus !== 'completed' && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          writeMatchApprovalAndOdds(m, 'published', {
                                            gameStatus:
                                              m.gameStatus === 'upcoming' ? 'live' : 'completed',
                                          })
                                        }
                                        className="px-2.5 py-1.5 rounded bg-[#0E2B5C] border border-[#1B4284] text-[#4ADE80] text-[11px] font-bold"
                                      >
                                        {m.gameStatus === 'upcoming'
                                          ? 'Start Live'
                                          : 'Mark FT'}
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      disabled={m.gameStatus === 'completed'}
                                      onClick={() =>
                                        writeMatchApprovalAndOdds(m, 'published', {
                                          primarySuspended: !m.primarySuspended,
                                        })
                                      }
                                      className={`px-2.5 py-1.5 rounded text-[11px] font-bold disabled:opacity-50 ${
                                        m.primarySuspended
                                          ? 'bg-[#DC2626] text-white'
                                          : 'bg-[#0A224E] border border-[#1B4284] text-[#CBD5E1]'
                                      }`}
                                    >
                                      {m.gameStatus === 'completed'
                                        ? 'Completed'
                                        : m.primarySuspended
                                        ? 'Unsuspend'
                                        : 'Suspend'}
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMatchDoc(m)}
                                  aria-label={`Delete ${m.homeTeam} vs ${m.awayTeam}`}
                                  className="p-1.5 rounded bg-[#0A224E] border border-[#1B4284] hover:border-[#EF4444] text-[#CBD5E1] hover:text-[#EF4444]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Optional Custom Fixture Form */}
            <div className="bg-[#071A3C] border border-[#12336B] rounded-lg p-5 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Add Custom Local Fixture (Optional)
                </h3>
                <p className="text-xs text-[#93B4E8]">
                  Use this for local leagues not on ESPN (e.g., Tanzania NBC Premier League). Automatically tracks Upcoming → Live → Completed and deletes after matchday ends.
                </p>
              </div>

              <form
                onSubmit={handleCreateMatch}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
              >
                <select
                  value={newSport}
                  onChange={(e) =>
                    setNewSport(e.target.value as Exclude<SportKey, 'all'>)
                  }
                  className="px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] text-xs text-white"
                >
                  <option value="football">Football</option>
                  <option value="basketball">Basketball</option>
                  <option value="volleyball">Volleyball</option>
                  <option value="tennis">Tennis</option>
                  <option value="cricket">Cricket</option>
                  <option value="mma">MMA</option>
                </select>
                <input
                  type="text"
                  value={newLeague}
                  onChange={(e) => setNewLeague(e.target.value)}
                  placeholder="League name"
                  className="px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] text-xs text-white"
                />
                <input
                  type="text"
                  required
                  value={newHome}
                  onChange={(e) => setNewHome(e.target.value)}
                  placeholder="Home Team"
                  className="px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] text-xs text-white"
                />
                <input
                  type="text"
                  required
                  value={newAway}
                  onChange={(e) => setNewAway(e.target.value)}
                  placeholder="Away Team"
                  className="px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] text-xs text-white"
                />
                <input
                  type="date"
                  value={newMatchDate}
                  onChange={(e) => setNewMatchDate(e.target.value)}
                  className="px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-xs text-white"
                />
                <input
                  type="time"
                  value={newKickoff}
                  onChange={(e) => setNewKickoff(e.target.value)}
                  className="px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-xs text-white"
                />
                <input
                  type="number"
                  step={0.05}
                  min={1.01}
                  value={newOdds1}
                  onChange={(e) => setNewOdds1(Number(e.target.value))}
                  placeholder="Odds 1"
                  className="px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-xs text-white"
                />
                {newSport === 'football' && (
                  <input
                    type="number"
                    step={0.05}
                    min={1.01}
                    value={newOddsX}
                    onChange={(e) => setNewOddsX(Number(e.target.value))}
                    placeholder="Odds X"
                    className="px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-xs text-white"
                  />
                )}
                <input
                  type="number"
                  step={0.05}
                  min={1.01}
                  value={newOdds2}
                  onChange={(e) => setNewOdds2(Number(e.target.value))}
                  placeholder="Odds 2"
                  className="px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-[#15803D] hover:bg-[#16A34A] text-white text-xs font-bold"
                >
                  Publish Custom Match
                </button>
              </form>
            </div>
          </div>
        );
      })()}

      {/* TAB 4: BET SETTLEMENT */}
      {subTab === 'bets' && (
        <div className="bg-[#071A3C] border border-[#12336B] rounded-lg overflow-hidden">
          <div className="p-4 border-b border-[#113168] flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-white">
              Platform Bet Tickets ({filteredBets.length})
            </h2>
            <div className="flex items-center gap-1 p-0.5 rounded bg-[#0A224E] border border-[#1B4284]">
              {(['all', 'open', 'settled'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setBetFilter(f)}
                  className={`px-3 py-1 rounded text-xs font-bold capitalize ${
                    betFilter === f
                      ? 'bg-[#F7C600] text-[#061838]'
                      : 'text-[#CBD5E1]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#113168]">
            {filteredBets.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#93B4E8]">
                No tickets match the current filter.
              </p>
            ) : (
              filteredBets.map((bet) => {
                const owner = allUsers.find((u) => u.uid === bet.uid);
                return (
                  <div
                    key={`${bet.uid}-${bet.id}`}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-[#F7C600]">
                          {bet.betCode}
                        </span>
                        <span className="text-[#93B4E8]">
                          · {owner?.name || bet.uid} · {bet.type} · {bet.placedAt}
                        </span>
                      </div>
                      <p className="text-xs text-white truncate">
                        {bet.selections
                          .map((s) => `${s.matchLabel} (${s.selectionLabel})`)
                          .join(' | ')}
                      </p>
                      <p className="text-xs font-mono tabular-nums text-[#CBD5E1]">
                        Stake: {formatTZS(bet.stake)} · Payout:{' '}
                        {formatTZS(bet.potentialPayout)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {bet.status === 'open' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSettleBet(bet, 'won')}
                            className="px-3 py-1.5 rounded bg-[#15803D] hover:bg-[#16A34A] text-white text-xs font-bold"
                          >
                            Settle Won
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSettleBet(bet, 'lost')}
                            className="px-3 py-1.5 rounded bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold"
                          >
                            Settle Lost
                          </button>
                        </>
                      ) : (
                        <span
                          className={`text-xs font-bold uppercase ${
                            bet.status === 'won'
                              ? 'text-[#22C55E]'
                              : bet.status === 'lost'
                              ? 'text-[#EF4444]'
                              : 'text-[#38BDF8]'
                          }`}
                        >
                          {bet.status.replace('_', ' ')}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
