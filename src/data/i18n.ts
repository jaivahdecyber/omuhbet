import { Language } from '../types/betting';

export const TRANSLATIONS: Record<
  Language,
  {
    nav: {
      sports: string;
      slots: string;
      liveCasino: string;
      skillGames: string;
      poker: string;
      jackpot: string;
      myBets: string;
      pigaBonus: string;
      signIn: string;
      register: string;
      deposit: string;
      rememberMe: string;
      resetPassword: string;
    };
    sidebar: {
      leagues: string;
      sports: string;
      searchRegion: string;
      countries: string;
      allSportsTitle: string;
      allRegions: string;
    };
    filters: {
      live: string;
      today: string;
      upcoming: string;
      favorite: string;
      outright: string;
      allUpcoming: string;
      tomorrow: string;
      weekend: string;
      suspended: string;
      noMatches: string;
      resetFilters: string;
    };
    betslip: {
      title: string;
      myBetsHeader: string;
      bookingPlaceholder: string;
      load: string;
      emptyTitle: string;
      single: string;
      multi: string;
      stakeLabel: string;
      totalOdds: string;
      pigaBonus: string;
      potentialWin: string;
      placeBet: string;
      signInToBet: string;
      insufficientBalance: string;
      clearAll: string;
      copyBookingCode: string;
      copied: string;
    };
    jackpot: {
      title: string;
      subtitle: string;
      prizePool: string;
      ticketPrice: string;
      selectedCount: string;
      luckyDip: string;
      clearPicks: string;
      placeTicket: string;
      completeAll: string;
    };
    casino: {
      title: string;
      subtitle: string;
      allGames: string;
      crashSkill: string;
      slots: string;
      liveCasino: string;
      tablePoker: string;
      playNow: string;
      minBet: string;
      rtpLabel: string;
    };
    mybets: {
      title: string;
      openBets: string;
      settledBets: string;
      allBets: string;
      noBetsTitle: string;
      noBetsDesc: string;
      goSports: string;
      cashout: string;
      cashedOutLabel: string;
      stake: string;
      payout: string;
      betCode: string;
    };
    wallet: {
      depositTitle: string;
      withdrawTitle: string;
      depositTab: string;
      withdrawTab: string;
      historyTab: string;
      selectProvider: string;
      phoneLabel: string;
      amountLabel: string;
      confirmDeposit: string;
      confirmWithdraw: string;
      instantNote: string;
      recentTx: string;
    };
    auth: {
      signInTitle: string;
      registerTitle: string;
      phoneLabel: string;
      nameLabel: string;
      pinLabel: string;
      signInBtn: string;
      registerBtn: string;
      demoFillBtn: string;
      switchRegister: string;
      switchSignIn: string;
    };
    footer: {
      licensed: string;
      responsible: string;
      partners: string;
      payments: string;
    };
  }
> = {
  en: {
    nav: {
      sports: 'SPORTS',
      slots: 'SLOTS',
      liveCasino: 'LIVE CASINO',
      skillGames: 'SKILL GAMES',
      poker: 'POKER',
      jackpot: 'JACKPOT',
      myBets: 'MY BETS',
      pigaBonus: 'PigaBonus',
      signIn: 'SIGN IN',
      register: 'REGISTER',
      deposit: 'DEPOSIT',
      rememberMe: 'Remember Me',
      resetPassword: 'Reset Password',
    },
    sidebar: {
      leagues: 'Leagues',
      sports: 'Sports',
      searchRegion: 'Search Any Region',
      countries: 'COUNTRIES',
      allSportsTitle: 'SPORTS',
      allRegions: 'All Countries',
    },
    filters: {
      live: 'Live',
      today: 'Today',
      upcoming: 'Upcoming',
      favorite: 'Favorite',
      outright: 'Outright',
      allUpcoming: 'All Upcoming',
      tomorrow: 'Tomorrow',
      weekend: 'Weekend',
      suspended: 'Suspended',
      noMatches: 'No events found for the selected filters.',
      resetFilters: 'Reset Filters',
    },
    betslip: {
      title: 'Betslip',
      myBetsHeader: 'MY BETS',
      bookingPlaceholder: 'Booking code...',
      load: 'Load',
      emptyTitle: 'Your Betslip is empty',
      single: 'Single',
      multi: 'Multi',
      stakeLabel: 'Stake (TZS)',
      totalOdds: 'Total Odds',
      pigaBonus: 'PigaBonus',
      potentialWin: 'Potential Win',
      placeBet: 'PLACE BET',
      signInToBet: 'SIGN IN TO BET',
      insufficientBalance: 'INSUFFICIENT BALANCE — DEPOSIT',
      clearAll: 'Clear',
      copyBookingCode: 'Share Booking Code',
      copied: 'Copied',
    },
    jackpot: {
      title: 'OMUHBET 13-Match Jackpot',
      subtitle: 'Select 1, X, or 2 for all 13 matches. Fixed stake TZS 1,000 per ticket.',
      prizePool: 'Grand Jackpot Pool',
      ticketPrice: 'Ticket Stake',
      selectedCount: 'Fixtures Picked',
      luckyDip: 'Lucky Dip',
      clearPicks: 'Clear Picks',
      placeTicket: 'Submit Jackpot Ticket',
      completeAll: 'Pick all 13 matches to submit',
    },
    casino: {
      title: 'Casino, Crash & Live Tables',
      subtitle: 'Play KiliJet Crash, Safari 777 Slots, Poker, and Live Roulette with your TZS wallet.',
      allGames: 'All Games',
      crashSkill: 'Skill Games',
      slots: 'Slots',
      liveCasino: 'Live Casino',
      tablePoker: 'Poker & Table',
      playNow: 'Play Now',
      minBet: 'Min Stake',
      rtpLabel: 'RTP',
    },
    mybets: {
      title: 'My Betting Tickets',
      openBets: 'Open',
      settledBets: 'Settled',
      allBets: 'All Tickets',
      noBetsTitle: 'No tickets found',
      noBetsDesc: 'Place a sports, jackpot, or outright bet to manage tickets and cashouts.',
      goSports: 'Back to Sportsbook',
      cashout: 'Cashout',
      cashedOutLabel: 'Cashed Out',
      stake: 'Stake',
      payout: 'Est. Return',
      betCode: 'Booking Code',
    },
    wallet: {
      depositTitle: 'Mobile Money Wallet',
      withdrawTitle: 'Withdraw to Mobile Money',
      depositTab: 'Deposit',
      withdrawTab: 'Withdraw',
      historyTab: 'Transactions',
      selectProvider: 'Select Network',
      phoneLabel: 'Tanzania Mobile Number',
      amountLabel: 'Amount (TZS)',
      confirmDeposit: 'Send USSD Deposit Prompt',
      confirmWithdraw: 'Withdraw Instantly',
      instantNote: 'Instant settlement via Vodacom M-Pesa, Yas Tigo Pesa, Airtel Money & HaloPesa.',
      recentTx: 'Recent Wallet Activity',
    },
    auth: {
      signInTitle: 'Sign In to OMUHBET',
      registerTitle: 'Create Account (+255)',
      phoneLabel: 'Mobile Number (+255)',
      nameLabel: 'Full Name',
      pinLabel: 'Password / 4-Digit PIN',
      signInBtn: 'SIGN IN',
      registerBtn: 'REGISTER',
      demoFillBtn: 'Use Demo Account (+255 754 202 880)',
      switchRegister: 'New to OMUHBET? Register',
      switchSignIn: 'Already registered? Sign In',
    },
    footer: {
      licensed: 'Licensed & Regulated by the Gaming Board of Tanzania (GBT). Strictly 18+.',
      responsible: 'Play Responsibly. Betting can be addictive — stake only what you can afford.',
      partners: 'Official Partners: Fountain Gate FC · Le Grande Casino · Palm Beach Dar es Salaam',
      payments: 'Supported Payments: M-Pesa · Tigo Pesa · Airtel Money · HaloPesa',
    },
  },
  sw: {
    nav: {
      sports: 'MICHEZO',
      slots: 'SLOTS',
      liveCasino: 'KASINO MUBASHARA',
      skillGames: 'MICHEZO YA UJUZI',
      poker: 'POKER',
      jackpot: 'JACKPOT',
      myBets: 'MIKEKA YANGU',
      pigaBonus: 'PigaBonus',
      signIn: 'INGIA',
      register: 'JISAJILI',
      deposit: 'WEKA PESA',
      rememberMe: 'Nikumbuke',
      resetPassword: 'Badili Nenosiri',
    },
    sidebar: {
      leagues: 'Ligi',
      sports: 'Michezo',
      searchRegion: 'Tafuta Nchi au Eneo',
      countries: 'NCHI',
      allSportsTitle: 'MICHEZO',
      allRegions: 'Nchi Zote',
    },
    filters: {
      live: 'Mubashara',
      today: 'Leo',
      upcoming: 'Zijazo',
      favorite: 'Pendwa',
      outright: 'Mshindi Mkuu',
      allUpcoming: 'Zijazo Zote',
      tomorrow: 'Kesho',
      weekend: 'Wikendi',
      suspended: 'Imesimamishwa',
      noMatches: 'Hakuna mechi zilizopatikana kwa chaguo hili.',
      resetFilters: 'Ondoa Vichujio',
    },
    betslip: {
      title: 'Mkeka',
      myBetsHeader: 'MIKEKA YANGU',
      bookingPlaceholder: 'Booking code...',
      load: 'Pakia',
      emptyTitle: 'Mkeka wako hauna mechi',
      single: 'Moja',
      multi: 'Mechi Nyingi',
      stakeLabel: 'Dau (TZS)',
      totalOdds: 'Jumla ya Odds',
      pigaBonus: 'PigaBonus',
      potentialWin: 'Ushindi Unaotarajiwa',
      placeBet: 'WEKA MKEKA',
      signInToBet: 'INGIA KUWEKA MKEKA',
      insufficientBalance: 'SALIO HALITOSHI — WEKA PESA',
      clearAll: 'Futa',
      copyBookingCode: 'Nakili Booking Code',
      copied: 'Imenakiliwa',
    },
    jackpot: {
      title: 'Jackpot ya OMUHBET Mechi 13',
      subtitle: 'Chagua 1, X, au 2 kwa mechi zote 13. Dau ni TZS 1,000 kwa tiketi.',
      prizePool: 'Zawadi Kuu ya Jackpot',
      ticketPrice: 'Bei ya Tiketi',
      selectedCount: 'Mechi Zilizochaguliwa',
      luckyDip: 'Chagua Otomatiki',
      clearPicks: 'Futa Chaguo',
      placeTicket: 'Wasilisha Tiketi ya Jackpot',
      completeAll: 'Chagua mechi zote 13 kuwasilisha',
    },
    casino: {
      title: 'Kasino, Crash & Meza Mubashara',
      subtitle: 'Cheza KiliJet Crash, Safari 777 Slots, Poker, na Live Roulette kwa salio la TZS.',
      allGames: 'Michezo Yote',
      crashSkill: 'Michezo ya Ujuzi',
      slots: 'Slots',
      liveCasino: 'Kasino Mubashara',
      tablePoker: 'Poker & Meza',
      playNow: 'Cheza Sasa',
      minBet: 'Dau la Chini',
      rtpLabel: 'RTP',
    },
    mybets: {
      title: 'Mikeka Yangu',
      openBets: 'Inayoendelea',
      settledBets: 'Iliyoisha',
      allBets: 'Mikeka Yote',
      noBetsTitle: 'Hakuna mikeka iliyopatikana',
      noBetsDesc: 'Weka mkeka mpya wa michezo au jackpot ili kufuatilia na kutoa Cashout mapema.',
      goSports: 'Rudi Kwenye Michezo',
      cashout: 'Cashout',
      cashedOutLabel: 'Imetolewa Mapema',
      stake: 'Dau',
      payout: 'Malipo',
      betCode: 'Booking Code',
    },
    wallet: {
      depositTitle: 'Pochi ya Malipo ya Simu',
      withdrawTitle: 'Toa Pesa Kwenda Simu',
      depositTab: 'Weka Pesa',
      withdrawTab: 'Toa Pesa',
      historyTab: 'Miamala',
      selectProvider: 'Chagua Mtandao',
      phoneLabel: 'Namba ya Simu Tanzania',
      amountLabel: 'Kiasi (TZS)',
      confirmDeposit: 'Tuma Ombi la USSD',
      confirmWithdraw: 'Toa Pesa Papo Hapo',
      instantNote: 'Malipo ya haraka kupitia Vodacom M-Pesa, Yas Tigo Pesa, Airtel Money & HaloPesa.',
      recentTx: 'Miamala ya Hivi Karibuni',
    },
    auth: {
      signInTitle: 'Ingia OMUHBET',
      registerTitle: 'Sajili Akaunti (+255)',
      phoneLabel: 'Namba ya Simu (+255)',
      nameLabel: 'Jina Kamili',
      pinLabel: 'Nenosiri / PIN ya Tar. 4',
      signInBtn: 'INGIA',
      registerBtn: 'JISAJILI',
      demoFillBtn: 'Tumia Akaunti ya Majaribio (+255 754 202 880)',
      switchRegister: 'Mgeni OMUHBET? Jisajili',
      switchSignIn: 'Una akaunti tayari? Ingia',
    },
    footer: {
      licensed: 'Imesajiliwa na Bodi ya Michezo ya Kubahatisha Tanzania (GBT). 18+ Pekee.',
      responsible: 'Cheza kwa Kuwajibika.',
      partners: 'Washirika Rasmi: Fountain Gate FC · Le Grande Casino · Palm Beach Dar es Salaam',
      payments: 'Malipo Yanayokubalika: M-Pesa · Tigo Pesa · Airtel Money · HaloPesa',
    },
  },
};
