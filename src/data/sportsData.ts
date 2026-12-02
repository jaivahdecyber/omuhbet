import {
  CasinoGame,
  CountryNode,
  JackpotFixture,
  Match,
  OutrightEvent,
  PlacedBet,
  PlatformSettings,
  SportKey,
  WalletTransaction,
} from '../types/betting';

export const HERO_STADIUM_IMAGE = '/src/assets/images/hero_stadium_derby_1796140621453.jpg';
export const PROMO_JACKPOT_IMAGE = '/src/assets/images/promo_jackpot_trophy_1796140622230.jpg';
export const CASINO_CRASH_IMAGE = '/src/assets/images/casino_crash_jet_1796140622855.jpg';
export const CASINO_SLOTS_IMAGE = '/src/assets/images/casino_slots_gold_1796140622922.jpg';
export const CASINO_ROULETTE_IMAGE = '/src/assets/images/casino_live_roulette_1796140623411.jpg';

export const SPORTS_STRIP: { key: SportKey; labelEn: string; labelSw: string }[] = [
  { key: 'football', labelEn: 'Football', labelSw: 'Mpira' },
  { key: 'basketball', labelEn: 'Basketball', labelSw: 'Kikapu' },
  { key: 'cricket', labelEn: 'Cricket', labelSw: 'Kriketi' },
  { key: 'tennis', labelEn: 'Tennis', labelSw: 'Tenisi' },
  { key: 'table-tennis', labelEn: 'Table Tennis', labelSw: 'Tenisi Mezani' },
  { key: 'volleyball', labelEn: 'Volleyball', labelSw: 'Voliboli' },
  { key: 'formula1', labelEn: 'Formula 1', labelSw: 'Formula 1' },
  { key: 'mma', labelEn: 'MMA', labelSw: 'MMA' },
  { key: 'baseball', labelEn: 'Baseball', labelSw: 'Besiboli' },
];

export const COUNTRIES_TREE: CountryNode[] = [
  {
    id: 'world',
    name: 'World',
    flag: '🌍',
    leagues: [
      { id: 'f1-gp', name: 'Formula 1 Grand Prix', count: 1 },
      { id: 'ufc-fight', name: 'UFC Fight Night', count: 1 },
      { id: 'icc-odi', name: 'ICC ODI Series', count: 1 },
    ],
  },
  {
    id: 'tanzania',
    name: 'Tanzania',
    flag: '🇹🇿',
    leagues: [
      { id: 'nbc-pl', name: 'NBC Premier League', count: 3 },
      { id: 'bal-tz', name: 'Tanzania NBL', count: 1 },
    ],
  },
  {
    id: 'england',
    name: 'England',
    flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    leagues: [{ id: 'epl', name: 'English Premier League', count: 3 }],
  },
  {
    id: 'europe',
    name: 'Europe',
    flag: '🇪🇺',
    leagues: [
      { id: 'ucl', name: 'UEFA Champions League', count: 2 },
      { id: 'cev-women', name: 'CEV Cup - Women', count: 1 },
    ],
  },
  {
    id: 'czechia',
    name: 'Czechia',
    flag: '🇨🇿',
    leagues: [{ id: 'extraliga', name: 'Extraliga', count: 2 }],
  },
  {
    id: 'brazil',
    name: 'Brazil',
    flag: '🇧🇷',
    leagues: [{ id: 'brasileirao', name: 'Serie A Betano', count: 1 }],
  },
  {
    id: 'spain',
    name: 'Spain',
    flag: '🇪🇸',
    leagues: [{ id: 'laliga', name: 'La Liga', count: 2 }],
  },
  {
    id: 'austria',
    name: 'Austria',
    flag: '🇦🇹',
    leagues: [{ id: 'austria-avl', name: 'Austrian Volley League', count: 1 }],
  },
  {
    id: 'cyprus',
    name: 'Cyprus',
    flag: '🇨🇾',
    leagues: [{ id: 'cyprus-div1', name: 'First Division', count: 1 }],
  },
  {
    id: 'denmark',
    name: 'Denmark',
    flag: '🇩🇰',
    leagues: [{ id: 'denmark-sl', name: 'Superligaen', count: 1 }],
  },
];

export const INITIAL_MATCHES: Match[] = [
  // FOOTBALL - Tanzania & International
  {
    id: 'm-nbc-1',
    sport: 'football',
    countryId: 'tanzania',
    countryName: 'Tanzania',
    countryFlag: '🇹🇿',
    leagueId: 'nbc-pl',
    leagueName: 'NBC Premier League',
    homeTeam: 'Simba SC',
    awayTeam: 'Young Africans',
    kickoff: '57 min',
    timeBucket: 'today',
    isLive: true,
    liveMinute: '57 min',
    homeScore: 1,
    awayScore: 1,
    boosted: true,
    markets: {
      main: [
        { id: 'm-nbc-1-1', label: '1', odds: 2.65 },
        { id: 'm-nbc-1-X', label: 'X', odds: 2.95 },
        { id: 'm-nbc-1-2', label: '2', odds: 2.75 },
      ],
      ou1: {
        line: '2.5',
        over: { id: 'm-nbc-1-o25', label: 'OVER', line: '2.5', odds: 1.72 },
        under: { id: 'm-nbc-1-u25', label: 'UNDER', line: '2.5', odds: 2.08 },
      },
      ou2: {
        line: '3.5',
        over: { id: 'm-nbc-1-o35', label: 'OVER', line: '3.5', odds: 2.85 },
        under: { id: 'm-nbc-1-u35', label: 'UNDER', line: '3.5', odds: 1.38 },
      },
      btts: [
        { id: 'm-nbc-1-gg', label: 'GG (Yes)', odds: 1.15 },
        { id: 'm-nbc-1-ng', label: 'NG (No)', odds: 4.90 },
      ],
      doubleChance: [
        { id: 'm-nbc-1-1x', label: '1X', odds: 1.42 },
        { id: 'm-nbc-1-12', label: '12', odds: 1.38 },
        { id: 'm-nbc-1-x2', label: 'X2', odds: 1.45 },
      ],
    },
  },
  {
    id: 'm-nbc-2',
    sport: 'football',
    countryId: 'tanzania',
    countryName: 'Tanzania',
    countryFlag: '🇹🇿',
    leagueId: 'nbc-pl',
    leagueName: 'NBC Premier League',
    homeTeam: 'Azam FC',
    awayTeam: 'Fountain Gate FC',
    kickoff: 'Today 8:30pm',
    timeBucket: 'today',
    isLive: false,
    boosted: true,
    markets: {
      main: [
        { id: 'm-nbc-2-1', label: '1', odds: 1.58 },
        { id: 'm-nbc-2-X', label: 'X', odds: 3.75 },
        { id: 'm-nbc-2-2', label: '2', odds: 5.60 },
      ],
      ou1: {
        line: '2.5',
        over: { id: 'm-nbc-2-o25', label: 'OVER', line: '2.5', odds: 1.88 },
        under: { id: 'm-nbc-2-u25', label: 'UNDER', line: '2.5', odds: 1.90 },
      },
      ou2: {
        line: '1.5',
        over: { id: 'm-nbc-2-o15', label: 'OVER', line: '1.5', odds: 1.28 },
        under: { id: 'm-nbc-2-u15', label: 'UNDER', line: '1.5', odds: 3.45 },
      },
      doubleChance: [
        { id: 'm-nbc-2-1x', label: '1X', odds: 1.14 },
        { id: 'm-nbc-2-12', label: '12', odds: 1.24 },
        { id: 'm-nbc-2-x2', label: 'X2', odds: 2.25 },
      ],
    },
  },
  {
    id: 'm-nbc-3',
    sport: 'football',
    countryId: 'tanzania',
    countryName: 'Tanzania',
    countryFlag: '🇹🇿',
    leagueId: 'nbc-pl',
    leagueName: 'NBC Premier League',
    homeTeam: 'Coastal Union',
    awayTeam: 'Singida Black Stars',
    kickoff: 'Tomorrow 4:00pm',
    timeBucket: 'tomorrow',
    isLive: false,
    markets: {
      main: [
        { id: 'm-nbc-3-1', label: '1', odds: 2.85 },
        { id: 'm-nbc-3-X', label: 'X', odds: 3.05 },
        { id: 'm-nbc-3-2', label: '2', odds: 2.48 },
      ],
      ou1: {
        line: '2.5',
        over: { id: 'm-nbc-3-o25', label: 'OVER', line: '2.5', odds: 2.15 },
        under: { id: 'm-nbc-3-u25', label: 'UNDER', line: '2.5', odds: 1.66 },
      },
    },
  },
  {
    id: 'm-epl-1',
    sport: 'football',
    countryId: 'england',
    countryName: 'England',
    countryFlag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    leagueId: 'epl',
    leagueName: 'English Premier League',
    homeTeam: 'Arsenal',
    awayTeam: 'Liverpool',
    kickoff: '38 min',
    timeBucket: 'today',
    isLive: true,
    liveMinute: '38 min',
    homeScore: 2,
    awayScore: 1,
    boosted: true,
    markets: {
      main: [
        { id: 'm-epl-1-1', label: '1', odds: 1.94 },
        { id: 'm-epl-1-X', label: 'X', odds: 3.60 },
        { id: 'm-epl-1-2', label: '2', odds: 3.85 },
      ],
      ou1: {
        line: '3.5',
        over: { id: 'm-epl-1-o35', label: 'OVER', line: '3.5', odds: 1.68 },
        under: { id: 'm-epl-1-u35', label: 'UNDER', line: '3.5', odds: 2.12 },
      },
      ou2: {
        line: '4.5',
        over: { id: 'm-epl-1-o45', label: 'OVER', line: '4.5', odds: 2.95 },
        under: { id: 'm-epl-1-u45', label: 'UNDER', line: '4.5', odds: 1.35 },
      },
    },
  },
  {
    id: 'm-epl-2',
    sport: 'football',
    countryId: 'england',
    countryName: 'England',
    countryFlag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    leagueId: 'epl',
    leagueName: 'English Premier League',
    homeTeam: 'Manchester City',
    awayTeam: 'Chelsea',
    kickoff: 'Today 10:00pm',
    timeBucket: 'today',
    isLive: false,
    markets: {
      main: [
        { id: 'm-epl-2-1', label: '1', odds: 1.72 },
        { id: 'm-epl-2-X', label: 'X', odds: 3.95 },
        { id: 'm-epl-2-2', label: '2', odds: 4.50 },
      ],
      ou1: {
        line: '2.5',
        over: { id: 'm-epl-2-o25', label: 'OVER', line: '2.5', odds: 1.62 },
        under: { id: 'm-epl-2-u25', label: 'UNDER', line: '2.5', odds: 2.28 },
      },
      ou2: {
        line: '3.5',
        over: { id: 'm-epl-2-o35', label: 'OVER', line: '3.5', odds: 2.55 },
        under: { id: 'm-epl-2-u35', label: 'UNDER', line: '3.5', odds: 1.48 },
      },
    },
  },
  {
    id: 'm-ucl-1',
    sport: 'football',
    countryId: 'europe',
    countryName: 'Europe',
    countryFlag: '🇪🇺',
    leagueId: 'ucl',
    leagueName: 'UEFA Champions League',
    homeTeam: 'Real Madrid',
    awayTeam: 'Bayern Munich',
    kickoff: 'Today 11:00pm',
    timeBucket: 'today',
    isLive: false,
    boosted: true,
    markets: {
      main: [
        { id: 'm-ucl-1-1', label: '1', odds: 2.15 },
        { id: 'm-ucl-1-X', label: 'X', odds: 3.65 },
        { id: 'm-ucl-1-2', label: '2', odds: 3.25 },
      ],
      ou1: {
        line: '2.5',
        over: { id: 'm-ucl-1-o25', label: 'OVER', line: '2.5', odds: 1.65 },
        under: { id: 'm-ucl-1-u25', label: 'UNDER', line: '2.5', odds: 2.22 },
      },
    },
  },
  {
    id: 'm-bra-1',
    sport: 'football',
    countryId: 'brazil',
    countryName: 'Brazil',
    countryFlag: '🇧🇷',
    leagueId: 'brasileirao',
    leagueName: 'Serie A Betano',
    homeTeam: 'Flamengo',
    awayTeam: 'Palmeiras',
    kickoff: 'Weekend',
    timeBucket: 'weekend',
    isLive: false,
    markets: {
      main: [
        { id: 'm-bra-1-1', label: '1', odds: 2.20 },
        { id: 'm-bra-1-X', label: 'X', odds: 3.25 },
        { id: 'm-bra-1-2', label: '2', odds: 3.30 },
      ],
      ou1: {
        line: '2.5',
        over: { id: 'm-bra-1-o25', label: 'OVER', line: '2.5', odds: 2.02 },
        under: { id: 'm-bra-1-u25', label: 'UNDER', line: '2.5', odds: 1.78 },
      },
    },
  },
  {
    id: 'm-esp-1',
    sport: 'football',
    countryId: 'spain',
    countryName: 'Spain',
    countryFlag: '🇪🇸',
    leagueId: 'laliga',
    leagueName: 'La Liga',
    homeTeam: 'FC Barcelona',
    awayTeam: 'Atletico Madrid',
    kickoff: 'Tomorrow 9:00pm',
    timeBucket: 'tomorrow',
    isLive: false,
    markets: {
      main: [
        { id: 'm-esp-1-1', label: '1', odds: 1.92 },
        { id: 'm-esp-1-X', label: 'X', odds: 3.50 },
        { id: 'm-esp-1-2', label: '2', odds: 4.00 },
      ],
      ou1: {
        line: '2.5',
        over: { id: 'm-esp-1-o25', label: 'OVER', line: '2.5', odds: 1.74 },
        under: { id: 'm-esp-1-u25', label: 'UNDER', line: '2.5', odds: 2.05 },
      },
    },
  },

  // VOLLEYBALL (Matching screenshot fixtures!)
  {
    id: 'm-vol-1',
    sport: 'volleyball',
    countryId: 'czechia',
    countryName: 'Czechia',
    countryFlag: '🇨🇿',
    leagueId: 'extraliga',
    leagueName: 'Extraliga',
    homeTeam: 'VSC Zlin',
    awayTeam: 'VK CEZ Karlovarsko',
    kickoff: '57 min',
    timeBucket: 'today',
    isLive: true,
    liveMinute: '57 min',
    homeScore: 1,
    awayScore: 2,
    twoWayOnly: true,
    markets: {
      main: [
        { id: 'm-vol-1-1', label: '1', odds: 5.85 },
        { id: 'm-vol-1-2', label: '2', odds: 1.10 },
      ],
      ou1: {
        line: '3.5',
        over: { id: 'm-vol-1-o35', label: 'OVER', line: '3.5', odds: 1.85 },
        under: { id: 'm-vol-1-u35', label: 'UNDER', line: '3.5', odds: 1.85 },
      },
      ou2: {
        line: '144.5',
        over: { id: 'm-vol-1-o144', label: 'OVER', line: '144.5', odds: 1.85 },
        under: { id: 'm-vol-1-u144', label: 'UNDER', line: '144.5', odds: 1.85 },
      },
    },
  },
  {
    id: 'm-vol-2',
    sport: 'volleyball',
    countryId: 'europe',
    countryName: 'Europe',
    countryFlag: '🇪🇺',
    leagueId: 'cev-women',
    leagueName: 'CEV Cup - Women',
    homeTeam: 'ZOK UB (Wom)',
    awayTeam: 'FC Porto (Wom)',
    kickoff: 'Today 9:00pm',
    timeBucket: 'today',
    isLive: false,
    twoWayOnly: true,
    primarySuspended: true,
    markets: {
      main: [
        { id: 'm-vol-2-1', label: '1', odds: 2.35, suspended: true },
        { id: 'm-vol-2-2', label: '2', odds: 1.55, suspended: true },
      ],
      ou1: {
        line: '4',
        over: { id: 'm-vol-2-o4', label: 'OVER', line: '4', odds: 2.07 },
        under: { id: 'm-vol-2-u4', label: 'UNDER', line: '4', odds: 1.67 },
      },
      ou2: {
        line: '182.5',
        over: { id: 'm-vol-2-o182', label: 'OVER', line: '182.5', odds: 1.92 },
        under: { id: 'm-vol-2-u182', label: 'UNDER', line: '182.5', odds: 1.78 },
      },
    },
  },
  {
    id: 'm-vol-3',
    sport: 'volleyball',
    countryId: 'austria',
    countryName: 'Austria',
    countryFlag: '🇦🇹',
    leagueId: 'austria-avl',
    leagueName: 'Austrian Volley League',
    homeTeam: 'SK Aich/Dob',
    awayTeam: 'Hypo Tirol',
    kickoff: 'Today 10:15pm',
    timeBucket: 'today',
    isLive: false,
    twoWayOnly: true,
    markets: {
      main: [
        { id: 'm-vol-3-1', label: '1', odds: 2.90 },
        { id: 'm-vol-3-2', label: '2', odds: 1.38 },
      ],
      ou1: {
        line: '3.5',
        over: { id: 'm-vol-3-o35', label: 'OVER', line: '3.5', odds: 1.78 },
        under: { id: 'm-vol-3-u35', label: 'UNDER', line: '3.5', odds: 1.95 },
      },
      ou2: {
        line: '175.5',
        over: { id: 'm-vol-3-o175', label: 'OVER', line: '175.5', odds: 1.88 },
        under: { id: 'm-vol-3-u175', label: 'UNDER', line: '175.5', odds: 1.84 },
      },
    },
  },

  // BASKETBALL
  {
    id: 'm-bal-1',
    sport: 'basketball',
    countryId: 'tanzania',
    countryName: 'Tanzania',
    countryFlag: '🇹🇿',
    leagueId: 'bal-tz',
    leagueName: 'Tanzania NBL',
    homeTeam: 'Dar City',
    awayTeam: 'JKT Basketball',
    kickoff: 'Q3 04:12',
    timeBucket: 'today',
    isLive: true,
    liveMinute: 'Q3 04:12',
    homeScore: 61,
    awayScore: 58,
    twoWayOnly: true,
    markets: {
      main: [
        { id: 'm-bal-1-1', label: '1', odds: 1.64 },
        { id: 'm-bal-1-2', label: '2', odds: 2.24 },
      ],
      ou1: {
        line: '158.5',
        over: { id: 'm-bal-1-o158', label: 'OVER', line: '158.5', odds: 1.86 },
        under: { id: 'm-bal-1-u158', label: 'UNDER', line: '158.5', odds: 1.86 },
      },
    },
  },
  // CRICKET
  {
    id: 'm-crk-1',
    sport: 'cricket',
    countryId: 'world',
    countryName: 'World',
    countryFlag: '🌍',
    leagueId: 'icc-odi',
    leagueName: 'ICC ODI Series',
    homeTeam: 'India',
    awayTeam: 'Australia',
    kickoff: 'Today 7:30pm',
    timeBucket: 'today',
    isLive: false,
    twoWayOnly: true,
    markets: {
      main: [
        { id: 'm-crk-1-1', label: '1', odds: 1.78 },
        { id: 'm-crk-1-2', label: '2', odds: 2.02 },
      ],
      ou1: {
        line: '540.5',
        over: { id: 'm-crk-1-o540', label: 'OVER', line: '540.5', odds: 1.90 },
        under: { id: 'm-crk-1-u540', label: 'UNDER', line: '540.5', odds: 1.84 },
      },
    },
  },
  // TENNIS
  {
    id: 'm-ten-1',
    sport: 'tennis',
    countryId: 'europe',
    countryName: 'Europe',
    countryFlag: '🇪🇺',
    leagueId: 'ucl',
    leagueName: 'ATP Masters',
    homeTeam: 'Jannik Sinner',
    awayTeam: 'Carlos Alcaraz',
    kickoff: 'Today 8:00pm',
    timeBucket: 'today',
    isLive: true,
    liveMinute: 'Set 2',
    homeScore: 1,
    awayScore: 0,
    twoWayOnly: true,
    markets: {
      main: [
        { id: 'm-ten-1-1', label: '1', odds: 1.48 },
        { id: 'm-ten-1-2', label: '2', odds: 2.65 },
      ],
      ou1: {
        line: '22.5',
        over: { id: 'm-ten-1-o22', label: 'OVER', line: '22.5', odds: 1.82 },
        under: { id: 'm-ten-1-u22', label: 'UNDER', line: '22.5', odds: 1.92 },
      },
    },
  },
  // TABLE TENNIS
  {
    id: 'm-tt-1',
    sport: 'table-tennis',
    countryId: 'czechia',
    countryName: 'Czechia',
    countryFlag: '🇨🇿',
    leagueId: 'extraliga',
    leagueName: 'Czech Liga Pro',
    homeTeam: 'Tomas Postelt',
    awayTeam: 'Marek Placek',
    kickoff: 'Today 7:15pm',
    timeBucket: 'today',
    isLive: true,
    liveMinute: 'Set 3',
    homeScore: 2,
    awayScore: 1,
    twoWayOnly: true,
    markets: {
      main: [
        { id: 'm-tt-1-1', label: '1', odds: 1.52 },
        { id: 'm-tt-1-2', label: '2', odds: 2.42 },
      ],
      ou1: {
        line: '74.5',
        over: { id: 'm-tt-1-o74', label: 'OVER', line: '74.5', odds: 1.85 },
        under: { id: 'm-tt-1-u74', label: 'UNDER', line: '74.5', odds: 1.85 },
      },
    },
  },
  // FORMULA 1
  {
    id: 'm-f1-1',
    sport: 'formula1',
    countryId: 'world',
    countryName: 'World',
    countryFlag: '🌍',
    leagueId: 'f1-gp',
    leagueName: 'Formula 1 Grand Prix',
    homeTeam: 'Max Verstappen (H2H)',
    awayTeam: 'Lando Norris (H2H)',
    kickoff: 'Weekend',
    timeBucket: 'weekend',
    isLive: false,
    twoWayOnly: true,
    markets: {
      main: [
        { id: 'm-f1-1-1', label: '1', odds: 1.75 },
        { id: 'm-f1-1-2', label: '2', odds: 2.05 },
      ],
    },
  },
  // MMA
  {
    id: 'm-mma-1',
    sport: 'mma',
    countryId: 'world',
    countryName: 'World',
    countryFlag: '🌍',
    leagueId: 'ufc-fight',
    leagueName: 'UFC Fight Night',
    homeTeam: 'Israel Adesanya',
    awayTeam: 'Dricus Du Plessis',
    kickoff: 'Weekend',
    timeBucket: 'weekend',
    isLive: false,
    twoWayOnly: true,
    markets: {
      main: [
        { id: 'm-mma-1-1', label: '1', odds: 1.82 },
        { id: 'm-mma-1-2', label: '2', odds: 1.98 },
      ],
    },
  },
  // BASEBALL
  {
    id: 'm-bsb-1',
    sport: 'baseball',
    countryId: 'denmark',
    countryName: 'World',
    countryFlag: '🌍',
    leagueId: 'denmark-sl',
    leagueName: 'MLB Spring Series',
    homeTeam: 'LA Dodgers',
    awayTeam: 'NY Yankees',
    kickoff: 'Tomorrow 11:05pm',
    timeBucket: 'tomorrow',
    isLive: false,
    twoWayOnly: true,
    markets: {
      main: [
        { id: 'm-bsb-1-1', label: '1', odds: 1.70 },
        { id: 'm-bsb-1-2', label: '2', odds: 2.15 },
      ],
      ou1: {
        line: '8.5',
        over: { id: 'm-bsb-1-o85', label: 'OVER', line: '8.5', odds: 1.92 },
        under: { id: 'm-bsb-1-u85', label: 'UNDER', line: '8.5', odds: 1.84 },
      },
    },
  },
];

export const OUTRIGHT_EVENTS: OutrightEvent[] = [
  {
    id: 'out-nbc',
    sport: 'football',
    leagueName: 'NBC Premier League 2026/27',
    countryFlag: '🇹🇿',
    title: 'Tournament Winner (Outright)',
    closesAt: 'May 2027',
    outcomes: [
      { id: 'out-nbc-yanga', label: 'Young Africans', odds: 1.85 },
      { id: 'out-nbc-simba', label: 'Simba SC', odds: 2.25 },
      { id: 'out-nbc-azam', label: 'Azam FC', odds: 6.50 },
      { id: 'out-nbc-singida', label: 'Singida Black Stars', odds: 15.0 },
    ],
  },
  {
    id: 'out-epl',
    sport: 'football',
    leagueName: 'English Premier League 2026/27',
    countryFlag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    title: 'Outright Winner',
    closesAt: 'May 2027',
    outcomes: [
      { id: 'out-epl-ars', label: 'Arsenal', odds: 2.40 },
      { id: 'out-epl-liv', label: 'Liverpool', odds: 2.85 },
      { id: 'out-epl-mci', label: 'Manchester City', odds: 3.10 },
      { id: 'out-epl-che', label: 'Chelsea', odds: 9.00 },
    ],
  },
  {
    id: 'out-f1',
    sport: 'formula1',
    leagueName: 'Formula 1 World Championship',
    countryFlag: '🌍',
    title: 'Drivers Championship Winner',
    closesAt: 'Dec 2026',
    outcomes: [
      { id: 'out-f1-ver', label: 'Max Verstappen', odds: 2.10 },
      { id: 'out-f1-nor', label: 'Lando Norris', odds: 2.75 },
      { id: 'out-f1-lec', label: 'Charles Leclerc', odds: 4.50 },
    ],
  },
];

export const JACKPOT_FIXTURES: JackpotFixture[] = [
  { id: 'jp-1', order: 1, league: 'NBC Premier League', kickoff: 'Sat 16:00', homeTeam: 'Simba SC', awayTeam: 'Azam FC', odds1: 2.15, oddsX: 3.20, odds2: 3.30 },
  { id: 'jp-2', order: 2, league: 'NBC Premier League', kickoff: 'Sat 19:00', homeTeam: 'Young Africans', awayTeam: 'Singida Black Stars', odds1: 1.45, oddsX: 4.10, odds2: 6.80 },
  { id: 'jp-3', order: 3, league: 'English Premier League', kickoff: 'Sat 17:30', homeTeam: 'Newcastle United', awayTeam: 'Manchester United', odds1: 2.25, oddsX: 3.55, odds2: 3.05 },
  { id: 'jp-4', order: 4, league: 'English Premier League', kickoff: 'Sat 20:00', homeTeam: 'Brighton', awayTeam: 'West Ham', odds1: 1.85, oddsX: 3.70, odds2: 4.00 },
  { id: 'jp-5', order: 5, league: 'English Premier League', kickoff: 'Sun 16:00', homeTeam: 'Crystal Palace', awayTeam: 'Fulham', odds1: 2.40, oddsX: 3.30, odds2: 2.95 },
  { id: 'jp-6', order: 6, league: 'English Premier League', kickoff: 'Sun 18:30', homeTeam: 'Arsenal', awayTeam: 'Chelsea', odds1: 1.88, oddsX: 3.65, odds2: 4.10 },
  { id: 'jp-7', order: 7, league: 'La Liga', kickoff: 'Sat 21:00', homeTeam: 'Villarreal', awayTeam: 'Real Sociedad', odds1: 2.30, oddsX: 3.25, odds2: 3.15 },
  { id: 'jp-8', order: 8, league: 'La Liga', kickoff: 'Sun 19:15', homeTeam: 'Real Betis', awayTeam: 'Valencia', odds1: 1.95, oddsX: 3.40, odds2: 3.95 },
  { id: 'jp-9', order: 9, league: 'Serie A', kickoff: 'Sat 22:45', homeTeam: 'AC Milan', awayTeam: 'AS Roma', odds1: 2.10, oddsX: 3.35, odds2: 3.50 },
  { id: 'jp-10', order: 10, league: 'Serie A', kickoff: 'Sun 22:45', homeTeam: 'Napoli', awayTeam: 'Juventus', odds1: 2.35, oddsX: 3.20, odds2: 3.15 },
  { id: 'jp-11', order: 11, league: 'Bundesliga', kickoff: 'Sat 17:30', homeTeam: 'Borussia Dortmund', awayTeam: 'RB Leipzig', odds1: 2.20, oddsX: 3.60, odds2: 3.00 },
  { id: 'jp-12', order: 12, league: 'Ligue 1', kickoff: 'Sun 22:45', homeTeam: 'Olympique Lyon', awayTeam: 'Marseille', odds1: 2.45, oddsX: 3.40, odds2: 2.80 },
  { id: 'jp-13', order: 13, league: 'NBC Premier League', kickoff: 'Sun 16:00', homeTeam: 'Namungo FC', awayTeam: 'Dodoma Jiji', odds1: 2.05, oddsX: 3.10, odds2: 3.65 },
];

export interface CasinoProviderItem {
  id: string;
  name: string;
  accent: string;
}

export const CASINO_PROVIDERS: CasinoProviderItem[] = [
  { id: 'amusnet', name: 'AMUSNET', accent: '#A3E635' },
  { id: 'pragmatic', name: 'PRAGMATIC PLAY', accent: '#F7C600' },
  { id: 'rubyplay', name: 'RUBY PLAY', accent: '#EF4444' },
  { id: 'novomatic', name: 'NOVOMATIC', accent: '#38BDF8' },
  { id: 'evolution', name: 'EVOLUTION', accent: '#34D399' },
  { id: 'spribe', name: 'SPRIBE', accent: '#F43F5E' },
  { id: 'pascal', name: 'PASCAL GAMING', accent: '#FACC15' },
];

export const CASINO_GAMES: CasinoGame[] = [
  // SLOTS (4)
  {
    id: 'cg-safari777',
    title: 'Safari Gold 777',
    provider: 'Amusnet Interactive',
    providerId: 'amusnet',
    category: 'slots',
    tags: ['jackpots', 'new'],
    rtp: '96.6%',
    minStake: 500,
    image: CASINO_SLOTS_IMAGE,
    posterTheme: 'fiery-777',
    badgeText: 'HOT 777',
    interactiveType: 'slots',
  },
  {
    id: 'cg-shining-crown',
    title: '10 Shining Crown Buy Bonus',
    provider: 'Amusnet Interactive',
    providerId: 'amusnet',
    category: 'slots',
    tags: ['buy-bonus', 'jackpots'],
    rtp: '96.3%',
    minStake: 500,
    posterTheme: 'shining-crown',
    badgeText: 'BUY BONUS',
    interactiveType: 'slots',
  },
  {
    id: 'cg-buffalo-10000',
    title: 'Buffalo Hold & Win 10,000',
    provider: 'Ruby Play',
    providerId: 'rubyplay',
    category: 'slots',
    tags: ['drops-wins', 'buy-bonus'],
    rtp: '96.5%',
    minStake: 500,
    posterTheme: 'buffalo',
    badgeText: 'DROPS & WINS',
    interactiveType: 'slots',
  },
  {
    id: 'cg-book-ra',
    title: 'Book of Kilimanjaro',
    provider: 'Novomatic',
    providerId: 'novomatic',
    category: 'slots',
    tags: ['buy-bonus', 'drops-wins'],
    rtp: '96.1%',
    minStake: 500,
    posterTheme: 'book',
    badgeText: 'FREE SPINS',
    interactiveType: 'slots',
  },

  // LIVE CASINO & POKER (3)
  {
    id: 'cg-vip-roulette',
    title: 'Dar VIP Lightning Roulette',
    provider: 'Evolution',
    providerId: 'evolution',
    category: 'live',
    tags: ['live', 'table'],
    rtp: '97.3%',
    minStake: 1000,
    image: CASINO_ROULETTE_IMAGE,
    posterTheme: 'roulette',
    badgeText: 'LIVE 500x',
    interactiveType: 'roulette',
  },
  {
    id: 'cg-blackjack-salon',
    title: 'Le Grande Blackjack',
    provider: 'Evolution',
    providerId: 'evolution',
    category: 'live',
    tags: ['live', 'table'],
    rtp: '99.5%',
    minStake: 1000,
    posterTheme: 'blackjack',
    badgeText: 'VIP 21',
    interactiveType: 'blackjack',
  },
  {
    id: 'cg-holdem',
    title: "Casino Hold'em Poker",
    provider: 'Pragmatic Play',
    providerId: 'pragmatic',
    category: 'table',
    tags: ['live', 'table'],
    rtp: '97.8%',
    minStake: 1000,
    posterTheme: 'holdem',
    badgeText: 'POKER',
    interactiveType: 'poker',
  },

  // SKILL GAMES (3)
  {
    id: 'cg-aviator',
    title: 'Aviator',
    provider: 'Spribe',
    providerId: 'spribe',
    category: 'crash',
    tags: ['crash', 'new'],
    rtp: '97.0%',
    minStake: 200,
    image: CASINO_CRASH_IMAGE,
    posterTheme: 'aviator',
    badgeText: 'LIVE CRASH',
    interactiveType: 'aviator',
  },
  {
    id: 'cg-serengeti-mines',
    title: 'Serengeti Mines',
    provider: 'Pascal Gaming',
    providerId: 'pascal',
    category: 'crash',
    tags: ['crash', 'new'],
    rtp: '97.5%',
    minStake: 200,
    posterTheme: 'mines',
    badgeText: '5x5 GRID',
    interactiveType: 'mines',
  },
  {
    id: 'cg-kilijet-dice',
    title: 'KiliJet Dice Hi-Lo',
    provider: 'Spribe',
    providerId: 'spribe',
    category: 'crash',
    tags: ['crash', 'new'],
    rtp: '98.0%',
    minStake: 200,
    posterTheme: 'dice',
    badgeText: '98% RTP',
    interactiveType: 'dice',
  },
];

export const SAMPLE_BET_SLIP_CODES: Record<
  string,
  {
    matchId: string;
    outcomeId: string;
    matchLabel: string;
    leagueName: string;
    marketName: string;
    selectionLabel: string;
    odds: number;
    isLive: boolean;
  }[]
> = {
  'PB-84920': [
    {
      matchId: 'm-nbc-1',
      outcomeId: 'm-nbc-1-1',
      matchLabel: 'Simba SC vs Young Africans',
      leagueName: 'NBC Premier League',
      marketName: '1X2',
      selectionLabel: '1 (Simba SC)',
      odds: 2.65,
      isLive: true,
    },
    {
      matchId: 'm-epl-1',
      outcomeId: 'm-epl-1-1',
      matchLabel: 'Arsenal vs Liverpool',
      leagueName: 'English Premier League',
      marketName: '1X2',
      selectionLabel: '1 (Arsenal)',
      odds: 1.94,
      isLive: true,
    },
    {
      matchId: 'm-ucl-1',
      outcomeId: 'm-ucl-1-1',
      matchLabel: 'Real Madrid vs Bayern Munich',
      leagueName: 'UEFA Champions League',
      marketName: '1X2',
      selectionLabel: '1 (Real Madrid)',
      odds: 2.15,
      isLive: false,
    },
  ],
  'VB-2026': [
    {
      matchId: 'm-vol-1',
      outcomeId: 'm-vol-1-2',
      matchLabel: 'VSC Zlin vs VK CEZ Karlovarsko',
      leagueName: 'Extraliga',
      marketName: '1X2',
      selectionLabel: '2 (VK CEZ Karlovarsko)',
      odds: 1.10,
      isLive: true,
    },
    {
      matchId: 'm-vol-2',
      outcomeId: 'm-vol-2-o4',
      matchLabel: 'ZOK UB (Wom) vs FC Porto (Wom)',
      leagueName: 'CEV Cup - Women',
      marketName: 'Over/Under 4',
      selectionLabel: 'OVER 4',
      odds: 2.07,
      isLive: false,
    },
  ],
};

export const INITIAL_PLACED_BETS: PlacedBet[] = [
  {
    id: 'bet-101',
    betCode: 'PB-77310',
    type: 'multi',
    placedAt: 'Today, 17:42',
    stake: 10000,
    totalOdds: 5.14,
    bonusPercent: 5,
    potentialPayout: 53970,
    cashoutOffer: 18400,
    status: 'open',
    selections: [
      {
        matchId: 'm-nbc-1',
        outcomeId: 'm-nbc-1-o25',
        matchLabel: 'Simba SC vs Young Africans',
        leagueName: 'NBC Premier League',
        marketName: 'Over/Under 2.5',
        selectionLabel: 'OVER 2.5',
        odds: 1.72,
        isLive: true,
      },
      {
        matchId: 'm-epl-2',
        outcomeId: 'm-epl-2-1',
        matchLabel: 'Manchester City vs Chelsea',
        leagueName: 'English Premier League',
        marketName: '1X2',
        selectionLabel: '1 (Manchester City)',
        odds: 1.72,
        isLive: false,
      },
      {
        matchId: 'm-ucl-1',
        outcomeId: 'm-ucl-1-o25',
        matchLabel: 'Real Madrid vs Bayern Munich',
        leagueName: 'UEFA Champions League',
        marketName: 'Over/Under 2.5',
        selectionLabel: 'OVER 2.5',
        odds: 1.65,
        isLive: false,
      },
    ],
  },
  {
    id: 'bet-100',
    betCode: 'PB-61904',
    type: 'single',
    placedAt: 'Yesterday, 21:10',
    stake: 25000,
    totalOdds: 2.35,
    bonusPercent: 0,
    potentialPayout: 58750,
    cashoutOffer: 0,
    status: 'won',
    selections: [
      {
        matchId: 'hist-1',
        outcomeId: 'hist-1-1',
        matchLabel: 'Azam FC vs Tabora United',
        leagueName: 'NBC Premier League',
        marketName: '1X2',
        selectionLabel: '1 (Azam FC)',
        odds: 2.35,
        isLive: false,
      },
    ],
  },
];

export const INITIAL_TRANSACTIONS: WalletTransaction[] = [
  {
    id: 'tx-1',
    type: 'deposit',
    provider: 'mpesa',
    amount: 50000,
    timestamp: 'Today, 16:20',
    reference: 'MPESA-TZ884102',
  },
  {
    id: 'tx-2',
    type: 'bet',
    amount: 10000,
    timestamp: 'Today, 17:42',
    reference: 'PB-77310',
  },
  {
    id: 'tx-3',
    type: 'win',
    amount: 58750,
    timestamp: 'Yesterday, 23:05',
    reference: 'PB-61904',
  },
];

export function formatTZS(amount: number): string {
  return `TZS ${Math.round(amount).toLocaleString('en-US')}`;
}

export function calculatePigaBonusPercent(legCount: number): number {
  if (legCount < 3) return 0;
  if (legCount === 3) return 5;
  if (legCount === 4) return 10;
  if (legCount === 5) return 15;
  if (legCount === 6) return 20;
  if (legCount === 7) return 25;
  if (legCount === 8) return 35;
  if (legCount >= 12) return 100;
  return 50;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  minDeposit: 1000,
  maxDeposit: 5000000,
  minWithdraw: 2000,
  minBetStake: 500,
  jackpotTicketPrice: 1000,
  jackpotPrizePool: 150000000,
  weeklyCashbackPercent: 5,
  pigaBonusMaxPercent: 150,
  maintenanceMode: false,
  slotsComingSoon: false,
  liveCasinoComingSoon: false,
  skillGamesComingSoon: false,
  pokerComingSoon: false,
  updatedByEmail: 'sudowhoamiadmin@gmail.com',
};

