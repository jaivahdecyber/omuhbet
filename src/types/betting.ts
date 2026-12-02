export type Language = 'en' | 'sw';

export type MainTab =
  | 'sports'
  | 'slots'
  | 'live-casino'
  | 'skill-games'
  | 'poker'
  | 'jackpot'
  | 'mybets'
  | 'admin';

export type SportKey =
  | 'all'
  | 'football'
  | 'basketball'
  | 'cricket'
  | 'tennis'
  | 'table-tennis'
  | 'volleyball'
  | 'formula1'
  | 'mma'
  | 'baseball';

export type TimeFilter = 'live' | 'today' | 'upcoming' | 'favorite' | 'outright';

export type UpcomingWindow = 'all' | 'tomorrow' | 'weekend';

export interface MarketOutcome {
  id: string;
  label: string;
  odds: number;
  line?: string;
  trend?: 'up' | 'down' | null;
  suspended?: boolean;
}

export type MatchApprovalStatus = 'pending' | 'published' | 'rejected';

export type GameLifecycleStatus = 'upcoming' | 'live' | 'completed';

export interface Match {
  id: string;
  sport: Exclude<SportKey, 'all'>;
  countryId: string;
  countryName: string;
  countryFlag: string;
  leagueId: string;
  leagueName: string;
  homeTeam: string;
  awayTeam: string;
  kickoff: string;
  timeBucket: 'today' | 'tomorrow' | 'weekend';
  isLive: boolean;
  liveMinute?: string;
  homeScore?: number;
  awayScore?: number;
  boosted?: boolean;
  twoWayOnly?: boolean;
  primarySuspended?: boolean;
  approvalStatus?: MatchApprovalStatus;
  gameStatus?: GameLifecycleStatus;
  matchDate?: string;
  startTimeIso?: string;
  source?: 'espn' | 'manual';
  markets: {
    main: MarketOutcome[]; // 1, X, 2 or 1, 2
    ou1?: { line: string; over: MarketOutcome; under: MarketOutcome };
    ou2?: { line: string; over: MarketOutcome; under: MarketOutcome };
    btts?: MarketOutcome[];
    doubleChance?: MarketOutcome[];
  };
}

export interface OutrightEvent {
  id: string;
  sport: Exclude<SportKey, 'all'>;
  leagueName: string;
  countryFlag: string;
  title: string;
  closesAt: string;
  outcomes: { id: string; label: string; odds: number }[];
}

export interface CountryNode {
  id: string;
  name: string;
  flag: string;
  leagues: { id: string; name: string; count: number }[];
}

export interface BetSlipSelection {
  matchId: string;
  outcomeId: string;
  matchLabel: string;
  leagueName: string;
  marketName: string;
  selectionLabel: string;
  odds: number;
  isLive: boolean;
}

export type BetStatus = 'open' | 'won' | 'lost' | 'cashed_out';

export interface PlacedBet {
  id: string;
  betCode: string;
  type: 'single' | 'multi' | 'jackpot';
  placedAt: string;
  stake: number;
  totalOdds: number;
  bonusPercent: number;
  potentialPayout: number;
  cashoutOffer: number;
  status: BetStatus;
  selections: BetSlipSelection[];
}

export type JackpotPick = '1' | 'X' | '2' | null;

export interface JackpotFixture {
  id: string;
  matchId?: string;
  order: number;
  league: string;
  kickoff: string;
  homeTeam: string;
  awayTeam: string;
  odds1: number;
  oddsX: number;
  odds2: number;
}

export interface JackpotRound {
  roundTitle: string;
  fixtures: JackpotFixture[];
  updatedByEmail: string;
}

export type CasinoCategory = 'all' | 'crash' | 'slots' | 'live' | 'table';

export type SlotLobbyFilter =
  | 'all'
  | 'slots'
  | 'new'
  | 'table'
  | 'buy-bonus'
  | 'crash'
  | 'lottery'
  | 'jackpots'
  | 'drops-wins'
  | 'live';

export type SlotPosterTheme =
  | 'medusa'
  | 'fruits'
  | 'crown-pot'
  | 'buffalo'
  | 'clover'
  | 'fiery-777'
  | 'super-hot'
  | 'fortune-surge'
  | 'rapid-boost'
  | 'aviator'
  | 'royal'
  | 'shining-crown'
  | 'joker'
  | 'eruption'
  | 'sultan'
  | 'dazzling'
  | 'keno'
  | 'mines'
  | 'blackjack'
  | 'holdem'
  | 'book'
  | 'dice'
  | 'roulette';

export interface CasinoGame {
  id: string;
  title: string;
  provider: string;
  providerId: string;
  category: Exclude<CasinoCategory, 'all'>;
  tags: Exclude<SlotLobbyFilter, 'all'>[];
  rtp: string;
  minStake: number;
  image?: string;
  posterTheme: SlotPosterTheme;
  badgeText?: string;
  interactiveType:
    | 'aviator'
    | 'mines'
    | 'dice'
    | 'slots'
    | 'roulette'
    | 'blackjack'
    | 'poker';
}

export type MobileMoneyProvider = 'mpesa' | 'tigopesa' | 'airtel' | 'halopesa';

export interface WalletTransaction {
  id: string;
  type: 'deposit' | 'withdraw' | 'bet' | 'win' | 'cashout';
  provider?: MobileMoneyProvider;
  amount: number;
  timestamp: string;
  reference: string;
}

export interface UserAccount {
  uid: string;
  email: string;
  phone: string;
  name: string;
  balance: number;
  bonusBalance: number;
  totalDeposited?: number;
  suspended?: boolean;
}

export type AdminRole = 'admin' | 'superadmin';

export interface AdminGrant {
  uid: string;
  email: string;
  displayName: string;
  role: AdminRole;
  assignedByUid: string;
  assignedByEmail: string;
}

export interface PlatformSettings {
  minDeposit: number;
  maxDeposit: number;
  minWithdraw: number;
  minBetStake: number;
  jackpotTicketPrice: number;
  jackpotPrizePool: number;
  weeklyCashbackPercent: number;
  pigaBonusMaxPercent: number;
  maintenanceMode: boolean;
  slotsComingSoon?: boolean;
  liveCasinoComingSoon?: boolean;
  skillGamesComingSoon?: boolean;
  pokerComingSoon?: boolean;
  updatedByEmail: string;
}

export interface AdminBetTicket extends PlacedBet {
  uid: string;
}

export interface AdminBookingCode {
  betCode: string;
  title: string;
  minTotalDeposit: number;
  isAdminCode: boolean;
  selections: BetSlipSelection[];
  authorUid: string;
}

export interface LookupSlipResult {
  status: 'found' | 'not_found' | 'requires_auth' | 'insufficient_deposit';
  selections?: BetSlipSelection[];
  minTotalDeposit?: number;
  userTotalDeposited?: number;
  matchCount?: number;
  title?: string;
}

export interface LiveFeedFixture {
  id: string;
  sport: Exclude<SportKey, 'all'>;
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

export interface PendingDepositRecord {
  uid: string;
  orderId: string;
  provider: MobileMoneyProvider;
  phone: string;
  amount: number;
  status: 'pending' | 'completed' | 'failed';
}

export interface HarakaPayCollectResponse {
  success: boolean;
  message?: string;
  order_id?: string;
  amount?: number;
  net_amount?: number;
  fee?: number;
  error?: string;
}

export interface HarakaPayStatusResponse {
  success: boolean;
  payment?: {
    order_id: string;
    status: 'pending' | 'completed' | 'failed' | string;
    amount: number;
    net_amount?: number;
    fee_amount?: number;
    created_at?: string;
    completed_at?: string;
  };
  error?: string;
}

export interface HarakaPayBalanceResponse {
  success: boolean;
  wallet_balance?: number;
  float_balance?: number;
  error?: string;
}

