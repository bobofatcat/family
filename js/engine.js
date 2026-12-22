// Core simulation, economy, relationships, pregnancy (15% on internal ejaculation),
// 4 casual + 3 official-robe heterochromatic protagonist portraits, 5 heterochromatic child growth portraits,
// 7 non-heterochromatic NPC child portraits, 91 multi-age/multi-hairstyle/temperament NPC portraits,
// 20 CG banners, 16 interactive occupations, post-marriage monthly household intimacy duty,
// Five Dynasties political-era economic modifiers, and multi-generation clan succession engine.

const GameEngine = (() => {
  const SAVE_PREFIX = "shijia_legacy_slot_";
  const META_KEY = "shijia_legacy_meta";

  let state = null;
  let listeners = [];
  let timerId = null;

  function subscribe(fn) { listeners.push(fn); }

  function emit(eventType, payload) {
    for (const fn of listeners) {
      try { fn(eventType, payload, state); } catch (e) { console.error(e); }
    }
  }

  function getState() { return state; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function randInt(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function pickUnique(arr, count) {
    const copy = arr.slice();
    const out = [];
    while (out.length < count && copy.length > 0) {
      const idx = Math.floor(Math.random() * copy.length);
      out.push(copy.splice(idx, 1)[0]);
    }
    return out;
  }

  function getSeason(month) {
    if (month >= 3 && month <= 5) return "春";
    if (month >= 6 && month <= 8) return "夏";
    if (month >= 9 && month <= 11) return "秋";
    return "冬";
  }

  function getAttributeTier(statKey, val) {
    const tiers = ATTRIBUTE_TIERS[statKey] || ATTRIBUTE_TIERS.lit;
    if (val >= 85) return tiers[3];
    if (val >= 62) return tiers[2];
    if (val >= 35) return tiers[1];
    return tiers[0];
  }

  function getClanTier(rep) {
    let cur = CLAN_TIERS[0];
    for (const t of CLAN_TIERS) {
      if (rep >= t.repReq) cur = t;
    }
    return cur;
  }

  // Return age-appropriate heterochromatic portrait for a clan child (toddler -> young -> teen)
  function getChildPortrait(child) {
    const v = child.childVariant || 0;
    if (child.age <= 5) return CHILD_PORTRAITS.toddler[v % CHILD_PORTRAITS.toddler.length].src;
    if (child.age <= 11) return CHILD_PORTRAITS.young[v % CHILD_PORTRAITS.young.length].src;
    return CHILD_PORTRAITS.teen[0].src;
  }

  // Return age-appropriate non-heterochromatic portrait for an external NPC/town child
  function getNpcChildPortrait(nc) {
    const v = nc.childVariant || 0;
    if (nc.age <= 5) return NPC_CHILD_PORTRAITS.toddler[v % NPC_CHILD_PORTRAITS.toddler.length].src;
    if (nc.age <= 11) return NPC_CHILD_PORTRAITS.young[v % NPC_CHILD_PORTRAITS.young.length].src;
    return NPC_CHILD_PORTRAITS.teen[v % NPC_CHILD_PORTRAITS.teen.length].src;
  }

  function getChildStageLabel(age) {
    if (age <= 5) return "幼兒";
    if (age <= 11) return "小童";
    return "少年";
  }

  // Create standardized Yuanyang & Chuzi virginity record
  function createVirginity(yuanyang = true, chuzi = true) {
    return { yuanyang, chuzi, firstTopWith: null, firstBottomWith: null, firstNightDate: null };
  }

  // Realistic initial virginity distribution for world NPCs based on age, occupation, and temperament
  function initNpcVirginity(age, role, occId, personality, temperament) {
    // Pure scholars, aloof nobles, young courtesan Qingguan, and young characters retain full Yuanyang & Chuzi
    if (age <= 23) return createVirginity(true, true);
    if (occId === "occ_courtesan") return createVirginity(true, age <= 24);
    if (["清冷克制", "端方克制", "溫柔忠犬", "清雅病弱"].includes(personality)) {
      return createVirginity(true, true);
    }
    const experiencedType = ["風流算計", "驕矜風流", "霸道梟雄"].includes(personality)
      || occId === "occ_gambler"
      || occId === "occ_bandit"
      || (temperament && temperament.includes("風流倜儻"));
    if (age >= 26 && experiencedType) {
      if (role === "攻") return createVirginity(false, true);
      if (role === "受") return createVirginity(true, false);
      return createVirginity(false, age < 29);
    }
    return createVirginity(true, true);
  }

  // Human-readable Yuanyang / Chuzi status label and badge tier
  function getVirginitySummary(charObj) {
    const v = charObj?.virginity || createVirginity(true, true);
    if (v.yuanyang && v.chuzi) {
      return {
        label: "元陽未泄 · 處子之身",
        shortLabel: "元陽處子雙全",
        intactBoth: true,
        pillClass: "pill-jade"
      };
    }
    if (v.yuanyang && !v.chuzi) {
      return {
        label: `元陽尚存 · 已破處子${v.firstBottomWith ? `（初夜予 ${v.firstBottomWith}）` : ""}`,
        shortLabel: "元陽尚存",
        intactBoth: false,
        pillClass: "pill-plum"
      };
    }
    if (!v.yuanyang && v.chuzi) {
      return {
        label: `處子尚存 · 元陽已泄${v.firstTopWith ? `（初授 ${v.firstTopWith}）` : ""}`,
        shortLabel: "處子尚存",
        intactBoth: false,
        pillClass: "pill-gold"
      };
    }
    const firstInfo = v.firstBottomWith || v.firstTopWith;
    return {
      label: `紅塵歷練${firstInfo ? `（初夜與 ${firstInfo}）` : ""}`,
      shortLabel: "非處子元陽",
      intactBoth: false,
      pillClass: ""
    };
  }

  // Ensure older saved games safely receive all new fields without crashing
  function normalizeState(s) {
    if (!s) return s;
    if (s.servants === undefined) s.servants = 0;
    if (s.guards === undefined) s.guards = 0;
    if (s.fengshui === undefined) s.fengshui = 0;
    if (s.matchmakerDiscount === undefined) s.matchmakerDiscount = false;
    if (s.gambleAddiction === undefined) s.gambleAddiction = 0;
    if (s.treasureFragments === undefined) s.treasureFragments = 0;
    if (!s.worldTrendId) s.worldTrendId = WORLD_TRENDS[0].id;
    if (s.festivalDoneMonth === undefined) s.festivalDoneMonth = 0;
    if (s.dynastyIndex === undefined) s.dynastyIndex = 0;
    if (!Array.isArray(s.recentEvents)) s.recentEvents = [];
    if (s.workCountTotal === undefined) s.workCountTotal = 0;
    if (s.banquetDoneThisMonth === undefined) s.banquetDoneThisMonth = false;
    if (s.debateDoneThisMonth === undefined) s.debateDoneThisMonth = false;
    if (s.examDoneMonth === undefined) s.examDoneMonth = 0;
    if (s.decreeEnactedMonth === undefined) s.decreeEnactedMonth = 0;
    if (s.pawnUsedMonth === undefined) s.pawnUsedMonth = 0;
    if (s.treasureDigMonth === undefined) s.treasureDigMonth = 0;
    if (s.gambleMonthStamp === undefined) s.gambleMonthStamp = 0;
    if (s.gambleCountMonth === undefined) s.gambleCountMonth = 0;
    if (s.drilledMonth === undefined) s.drilledMonth = 0;
    if (!Array.isArray(s.clanClassics)) s.clanClassics = [];
    if (!Array.isArray(s.clanHeirlooms)) s.clanHeirlooms = [];
    if (s.caravanDoneMonth === undefined) s.caravanDoneMonth = 0;
    if (s.caravansCompleted === undefined) s.caravansCompleted = 0;
    if (!s.courtFaction) s.courtFaction = "fac_none";
    if (s.factionChangedYear === undefined) s.factionChangedYear = 0;
    if (s.factionActionMonth === undefined) s.factionActionMonth = 0;
    if (!Array.isArray(s.clanDisciples)) s.clanDisciples = [];
    if (s.graduatedLitDisciples === undefined) s.graduatedLitDisciples = 0;
    if (s.graduatedMarDisciples === undefined) s.graduatedMarDisciples = 0;
    if (s.discipleLectureMonth === undefined) s.discipleLectureMonth = 0;
    if (s.courtTributeYear === undefined) s.courtTributeYear = 0;
    if (s.tributesDone === undefined) s.tributesDone = 0;
    if (!Array.isArray(s.clanBranches)) s.clanBranches = [];
    if (!Array.isArray(s.clanAntiques)) s.clanAntiques = [];
    if (s.antiqueBidMonth === undefined) s.antiqueBidMonth = 0;
    if (s.clanAssemblyYear === undefined) s.clanAssemblyYear = 0;
    if (s.tonicBrewMonth === undefined) s.tonicBrewMonth = 0;
    if (s.tonicsBrewed === undefined) s.tonicsBrewed = 0;
    if (s.tournamentDoneYear === undefined) s.tournamentDoneYear = 0;
    if (s.tournamentsWon === undefined) s.tournamentsWon = 0;
    if (s.craftDoneMonth === undefined) s.craftDoneMonth = 0;
    if (s.craftsProduced === undefined) s.craftsProduced = 0;
    if (s.childToursTotal === undefined) s.childToursTotal = 0;
    if (!Array.isArray(s.clanPlaques)) s.clanPlaques = [];
    if (s.fief && !s.fief.buildings) s.fief.buildings = { fief_granary: 0, fief_market: 0, fief_armory: 0, fief_academy: 0 };
    if (s.player && s.player.longevityDoses === undefined) s.player.longevityDoses = 0;
    if (s.player && s.player.longevityPills === undefined) s.player.longevityPills = 0;
    if (!Array.isArray(s.enactedDecreesEver)) s.enactedDecreesEver = [];
    if (s.clanTrialDoneYear === undefined) s.clanTrialDoneYear = 0;
    if (s.sacrificeDoneYear === undefined) s.sacrificeDoneYear = 0;
    if (s.spyMissionMonth === undefined) s.spyMissionMonth = 0;
    if (s.farmIrrigationLv === undefined) s.farmIrrigationLv = 0;
    if (s.farmReliefMonth === undefined) s.farmReliefMonth = 0;
    if (s.adoptDoneYear === undefined) s.adoptDoneYear = 0;
    if (s.studyCompanionMonth === undefined) s.studyCompanionMonth = 0;
    if (s.escortLevel === undefined) s.escortLevel = 0;
    if (!s.clanStance) s.clanStance = "stance_open";
    if (s.stanceChangedMonth === undefined) s.stanceChangedMonth = 0;
    if (s.monthlyRoomDoneMonth === undefined) s.monthlyRoomDoneMonth = 0;
    if (!s.clanStipendPolicy) s.clanStipendPolicy = "stipend_frugal";
    if (!Array.isArray(s.npcChildren)) s.npcChildren = buildInitialNpcChildren(s.npcs || [], s.unusedNames || []);
    if (!Array.isArray(s.pastHeads)) s.pastHeads = [];
    if (s.reignStartYear === undefined) s.reignStartYear = 1;
    if (s.player && s.player.epitaph === undefined) s.player.epitaph = null;
    if (s.householdKeeperId === undefined) s.householdKeeperId = null;
    if (s.clanTreasury === undefined) s.clanTreasury = 0;
    if (s.fortuneMeter === undefined) s.fortuneMeter = 0;
    if (!s.eventStreak) s.eventStreak = { tone: null, count: 0 };
    if (s.fief && s.fief.taxRate === undefined) s.fief.taxRate = 10;
    if (!Array.isArray(s.unlockedEndings)) s.unlockedEndings = [];
    if (s.stewardAuto && s.stewardAuto.autoBuyGrain === undefined) s.stewardAuto.autoBuyGrain = false;
    if (Array.isArray(s.clans)) {
      s.clans.forEach(cl => {
        if (cl.diploUsedThisMonth === undefined) cl.diploUsedThisMonth = false;
        if (cl.allied === undefined) cl.allied = false;
        if (cl.bloodPact === undefined) cl.bloodPact = false;
      });
    }
    if (s.player && !s.player.virginity) {
      const hadInt = (s.statsTracker?.intimacyTotal || 0) > 0;
      s.player.virginity = createVirginity(!hadInt, !hadInt);
    }
    if (Array.isArray(s.npcs)) {
      s.npcs.forEach(n => {
        if (!n.virginity) {
          n.virginity = n.intimacyCount > 0 ? createVirginity(false, false) : initNpcVirginity(n.age || 22, n.role, n.occId, n.personality, n.temperament);
        }
        if (n.retainerDuty === undefined) n.retainerDuty = "none";
        if (n.sparredThisMonth === undefined) n.sparredThisMonth = false;
        if (n.datedThisMonth === undefined) n.datedThisMonth = false;
        if (n.marriedActThisMonth === undefined) n.marriedActThisMonth = false;
        if (n.trystThisMonth === undefined) n.trystThisMonth = false;
        if (n.loveToken === undefined) n.loveToken = null;
        if (n.recommendedOffice === undefined) n.recommendedOffice = false;
        if (n.isPriorGenElder === undefined) n.isPriorGenElder = (n.relation === "先代長輩");
        if (n.isSwornBrother === undefined) n.isSwornBrother = false;
        if (!Array.isArray(n.betrothalRites)) n.betrothalRites = [];
      });
    }
    if (Array.isArray(s.children)) {
      s.children.forEach(c => {
        if (!c.virginity) c.virginity = createVirginity(true, true);
        if (c.zhuazhouDone === undefined) c.zhuazhouDone = false;
        if (c.zhuazhouItem === undefined) c.zhuazhouItem = null;
        if (c.educatedThisMonth === undefined) c.educatedThisMonth = false;
        if (c.examDoneYear === undefined) c.examDoneYear = 0;
        if (c.divinedThisYear === undefined) c.divinedThisYear = false;
        if (c.spouseName === undefined) c.spouseName = null;
        if (c.spouseWidowed === undefined) c.spouseWidowed = false;
        if (c.marriedClanId === undefined) c.marriedClanId = null;
        if (c.branchBirths === undefined) c.branchBirths = 0;
        if (c.recommendedOffice === undefined) c.recommendedOffice = false;
        if (c.tourDoneYear === undefined) c.tourDoneYear = 0;
        if (c.martialExamRank === undefined) c.martialExamRank = 0;
        if (c.martialExamTitle === undefined) c.martialExamTitle = "";
        if (c.martialExamDoneYear === undefined) c.martialExamDoneYear = 0;
        if (c.campaignDoneYear === undefined) c.campaignDoneYear = 0;
        if (c.campaignMerits === undefined) c.campaignMerits = 0;
        if (c.disciplinedYear === undefined) c.disciplinedYear = 0;
        if (c.birthStatus === undefined) c.birthStatus = (c.carrierName === "過繼承祧" ? "過繼嫡嗣" : "嫡子");
      });
    }
    if (!Array.isArray(s.clanTombs)) s.clanTombs = [];
    if (!Array.isArray(s.clanMines)) s.clanMines = [];
    if (s.heirChangedYear === undefined) s.heirChangedYear = 0;
    if (s.player && s.player.martialExamRank === undefined) s.player.martialExamRank = 0;
    if (s.player && s.player.martialExamTitle === undefined) s.player.martialExamTitle = "";
    if (s.martialExamDoneMonth === undefined) s.martialExamDoneMonth = 0;
    if (s.rebelOpMonth === undefined) s.rebelOpMonth = 0;
    if (s.rebelOpsDone === undefined) s.rebelOpsDone = 0;
    if (s.rebelSurrenders === undefined) s.rebelSurrenders = 0;
    if (s.bankLoan === undefined) s.bankLoan = null;
    if (s.childCampaignsDone === undefined) s.childCampaignsDone = 0;
    if (s.clanDisciplinesDone === undefined) s.clanDisciplinesDone = 0;
    if (s.flawsReformed === undefined) s.flawsReformed = 0;
    if (!s.imperialEdictId) s.imperialEdictId = IMPERIAL_EDICTS[0].id;
    if (s.clanOfficialAidYear === undefined) s.clanOfficialAidYear = 0;
    if (!s.branchLords || typeof s.branchLords !== "object") s.branchLords = {};
    if (s.branchAidYear === undefined) s.branchAidYear = 0;
    if (s.ministryActionYear === undefined) s.ministryActionYear = 0;
    if (s.ministryDecreesDone === undefined) s.ministryDecreesDone = 0;
    if (s.isRoyalKin === undefined) s.isRoyalKin = false;
    if (s.royalActionYear === undefined) s.royalActionYear = 0;
    if (s.royalActionsDone === undefined) s.royalActionsDone = 0;
    if (s.royalHeirBacking === undefined) s.royalHeirBacking = null;
    if (!Array.isArray(s.tradeContracts)) s.tradeContracts = [];
    if (s.contractsCompleted === undefined) s.contractsCompleted = 0;
    if (s.dragonMeritsDone === undefined) s.dragonMeritsDone = 0;
    if (s.branchOrderYear === undefined) s.branchOrderYear = 0;
    if (s.branchOrdersDone === undefined) s.branchOrdersDone = 0;
    if (s.batchExpansionsDone === undefined) s.batchExpansionsDone = 0;
    if (s.childLettersReplied === undefined) s.childLettersReplied = 0;
    if (s.stewardBatchOpsDone === undefined) s.stewardBatchOpsDone = 0;
    if (s.selfMatchApproved === undefined) s.selfMatchApproved = 0;
    if (s.clanGenerationPoem === undefined) s.clanGenerationPoem = "";
    if (s.disastersRelieved === undefined) s.disastersRelieved = 0;
    if (s.memberRewardsDone === undefined) s.memberRewardsDone = 0;
    if (Array.isArray(s.prefectures)) {
      s.prefectures.forEach(pr => { if (pr.disaster === undefined) pr.disaster = null; });
    }
    if (Array.isArray(s.shops) && Array.isArray(s.npcs)) {
      s.shops.forEach(sh => {
        if (sh.managerNpcId && !s.npcs.some(n => n.id === sh.managerNpcId && n.alive && n.isRetainer)) {
          sh.managerNpcId = null;
        }
      });
    }
    if (Array.isArray(s.genealogy)) {
      s.genealogy.forEach(g => {
        if (g.birthStatus === undefined) {
          const matchC = Array.isArray(s.children) ? s.children.find(c => c.id === g.id) : null;
          if (matchC && matchC.birthStatus) g.birthStatus = matchC.birthStatus;
          else if ((g.status || "").includes("私生") || (g.status || "").includes("外室")) g.birthStatus = "外室子";
          else if ((g.status || "").includes("過繼")) g.birthStatus = "過繼嫡嗣";
          else if ((g.status || "").includes("記名嫡")) g.birthStatus = "記名嫡子";
          else if ((g.status || "").includes("庶子")) g.birthStatus = "庶子";
          else if (g.generation > 0) g.birthStatus = "嫡子";
        }
      });
    }
    return s;
  }

  function hasHeirloom(id) {
    return !!(state && Array.isArray(state.clanHeirlooms) && state.clanHeirlooms.includes(id));
  }

  function hasAntique(id) {
    return !!(state && Array.isArray(state.clanAntiques) && state.clanAntiques.includes(id));
  }

  function hasPlaque(id) {
    return !!(state && Array.isArray(state.clanPlaques) && state.clanPlaques.includes(id));
  }

  function hasTomb(id) {
    return !!(state && Array.isArray(state.clanTombs) && state.clanTombs.includes(id));
  }

  function hasMine(id) {
    return !!(state && Array.isArray(state.clanMines) && state.clanMines.includes(id));
  }

  // Synchronize a living clan child's genealogy record with current age, birthStatus, heir status & spouse
  function syncGenealogyNode(c) {
    if (!state || !c) return;
    const gNode = state.genealogy.find(g => g.id === c.id);
    if (!gNode) return;
    gNode.birthStatus = c.birthStatus || "嫡子";
    if (!c.alive) return;
    const stage = getChildStageLabel(c.age);
    const heirTag = state.heirId === c.id ? " · 世子" : "";
    const spouseTag = c.spouseName ? (c.spouseWidowed ? " · 喪偶" : ` · 配 ${c.spouseName}`) : "";
    const lordEntry = Object.entries(state.branchLords || {}).find(([pid, cid]) => cid === c.id && (state.clanBranches || []).includes(pid));
    const lordPrefName = lordEntry ? (state.prefectures.find(pr => pr.id === lordEntry[0])?.name || "") : "";
    const lordTag = lordPrefName ? ` · ${lordPrefName}別房主` : "";
    gNode.status = `第 ${c.generation} 代${gNode.birthStatus}${heirTag}${lordTag}（${stage} · ${c.age}歲${spouseTag}）`;
    const titleParts = [];
    if (c.recommendedOffice && (c.officialRank || 0) >= 1 && OFFICIAL_RANKS[c.officialRank]) {
      titleParts.push(OFFICIAL_RANKS[c.officialRank].title);
    }
    if (c.examTitle) titleParts.push(c.examTitle);
    if (c.martialExamTitle) titleParts.push(c.martialExamTitle);
    if (titleParts.length) gNode.officialTitle = titleParts.join(" · ");
  }

  // Synchronize the active or retiring clan head's combined rank, nobility, and exam titles into genealogy
  function syncPlayerGenealogyTitle(headObj = null) {
    if (!state) return;
    const pObj = headObj || state.player;
    if (!pObj) return;
    const gNode = state.genealogy.find(g => g.id === pObj.id);
    if (!gNode) return;
    const parts = [];
    const offObj = OFFICIAL_RANKS[pObj.officialRank || 0];
    if ((pObj.officialRank || 0) >= 1 && offObj) parts.push(`${offObj.pin} ${offObj.title}`);
    const nobObj = NOBILITY_TITLES[pObj.nobilityRank || 0];
    if ((pObj.nobilityRank || 0) >= 1 && nobObj) parts.push(nobObj.title);
    if (pObj.examTitle) parts.push(pObj.examTitle);
    if (pObj.martialExamTitle) parts.push(pObj.martialExamTitle);
    if (parts.length) gNode.officialTitle = parts.join(" · ");
  }

  // Return the designated generation-ranking character for a given generation (1-based) from clanGenerationPoem
  function getGenerationChar(gen, stOverride = null) {
    const st = stOverride || state;
    const poem = (st && st.clanGenerationPoem) ? String(st.clanGenerationPoem).trim() : "";
    if (!poem || !gen || gen < 1) return "";
    const arr = Array.from(poem);
    return arr[(gen - 1) % arr.length] || "";
  }

  function getDynastyEra() {
    return DYNASTY_ERAS[(state?.dynastyIndex || 0) % DYNASTY_ERAS.length] || DYNASTY_ERAS[0];
  }

  function getImperialEdict(stOverride = null) {
    const st = stOverride || state;
    const id = st?.imperialEdictId || IMPERIAL_EDICTS[0].id;
    return IMPERIAL_EDICTS.find(e => e.id === id) || IMPERIAL_EDICTS[0];
  }

  // Summarize all living clan officials (children + retainers) with rank-scaled dividends
  function getClanOfficialsSummary(stOverride = null) {
    const st = stOverride || state;
    if (!st) return { list: [], count: 0, totalSilver: 0, totalRep: 0, maxRank: 0, wantedRelief: 0 };
    const list = [];
    (st.children || []).filter(c => c.alive && c.recommendedOffice).forEach(c => {
      const rank = clamp(c.officialRank || 2, 1, 10);
      const silver = 35 + rank * 12;
      const rep = 5 + rank * 2;
      list.push({ type: "child", id: c.id, name: c.name, rank, title: OFFICIAL_RANKS[rank]?.title || "縣丞", pin: OFFICIAL_RANKS[rank]?.pin || "正八品", silver, rep });
    });
    (st.npcs || []).filter(n => n.alive && n.recommendedOffice).forEach(n => {
      const rank = clamp(n.rank || 2, 1, 10);
      const silver = 35 + rank * 12;
      const rep = 5 + rank * 2;
      list.push({ type: "retainer", id: n.id, name: n.name, rank, title: OFFICIAL_RANKS[rank]?.title || "縣丞", pin: OFFICIAL_RANKS[rank]?.pin || "正八品", silver, rep });
    });
    const totalSilver = list.reduce((s, x) => s + x.silver, 0);
    const totalRep = list.reduce((s, x) => s + x.rep, 0);
    const maxRank = list.length ? Math.max(...list.map(x => x.rank)) : 0;
    const wantedRelief = Math.min(3, list.filter(x => x.rank >= 6).length);
    return { list, count: list.length, totalSilver, totalRep, maxRank, wantedRelief };
  }

  function getWorkWageMultiplier() {
    const meta = getMeta();
    return 1 + (meta.talents?.silver || 0) * 0.20;
  }

  // Dynamic 4-stage visual & prestige progression of the ancestral clan estate
  function getMansionStage(stOverride) {
    const s = stOverride || state;
    const m = s?.mansion || {};
    const mainLv = m.main_hall || 0;
    const wallLv = m.gate_wall || 0;
    const totalLv = Object.values(m).reduce((acc, v) => acc + (v || 0), 0);
    if (mainLv >= 6 || totalLv >= 32) {
      return {
        stage: 3, title: "鐘鳴鼎食 · 柱國華府",
        subtitle: "琉璃重簷 · 玉橋蓮池 · 百年閥閱極致氣象",
        cg: CG_BANNERS.mansion_palace,
        nextHint: "祖宅氣象已臻九五華府絕頂（月增聲望 +35、和睦 +5、心情 +4）",
        repBonus: 35, harmBonus: 5, moodBonus: 4
      };
    }
    if (mainLv >= 3 || wallLv >= 3 || totalLv >= 14) {
      return {
        stage: 2, title: "亂世塢堡 · 朱門高壘",
        subtitle: "城垛箭樓 · 石獅紅門 · 固若金湯庇護族人",
        cg: CG_BANNERS.mansion_fortress,
        nextHint: "將「正房主宅」升至 Lv.6（或全宅總階達 32）可蛻變為「柱國華府」！（月增聲望 +15、和睦 +3）",
        repBonus: 15, harmBonus: 3, moodBonus: 2
      };
    }
    if (mainLv >= 1 || totalLv >= 3) {
      return {
        stage: 1, title: "修葺小院 · 門庭初興",
        subtitle: "青瓦白梅 · 暖燈映階 · 孤脈重立安身之所",
        cg: CG_BANNERS.mansion_courtyard,
        nextHint: "將「正房主宅」或「塢堡圍牆」升至 Lv.3（或總階達 14）可蛻變為「亂世塢堡」！（月增心情 +2）",
        repBonus: 5, harmBonus: 1, moodBonus: 2
      };
    }
    return {
      stage: 0, title: "破敗殘垣 · 劫後孤宅",
      subtitle: "斷樑漏雨 · 荒草蒙塵 · 百廢待興",
      cg: CG_BANNERS.mansion,
      nextHint: "修復「正房主宅」至 Lv.1（或累積 3 階修繕）即可煥新蛻變為「修葺小院」！",
      repBonus: 0, harmBonus: 0, moodBonus: 0
    };
  }

  // Dynamic 4-stage officialdom career hall visual & court prestige progression
  function getOfficialStage(stOverride) {
    const s = stOverride || state;
    const rank = s?.player?.officialRank || 0;
    if (rank >= 7) {
      return {
        stage: 3, title: "政事登相 · 紫宸金殿相府",
        subtitle: "玉階紫宸 · 票擬朝綱 · 位極人臣輔弼天下",
        cg: CG_BANNERS.official_chancellor,
        nextHint: "仕途氣象已臻中樞卿相絕頂（朝堂策論 +12 · 月增聲望 +25）",
        debateBonus: 12, repBonus: 25
      };
    }
    if (rank >= 4) {
      return {
        stage: 2, title: "郡守開府 · 節度議事大廳",
        subtitle: "輿圖虎符 · 總理軍政 · 坐鎮一郡威懾諸藩",
        cg: CG_BANNERS.official_prefect,
        nextHint: "晉升「監察御史（從四品）」以上即可入主中樞「紫宸金殿相府」！（策論 +8 · 月增聲望 +15）",
        debateBonus: 8, repBonus: 15
      };
    }
    if (rank >= 1) {
      return {
        stage: 1, title: "縣衙初仕 · 明鏡簽押公堂",
        subtitle: "明鏡高懸 · 親民理訟 · 州縣初展治世才幹",
        cg: CG_BANNERS.official_county,
        nextHint: "晉升「郡尉（正六品）」以上即可開府「郡守節度議事大廳」！（策論 +4 · 月增聲望 +6）",
        debateBonus: 4, repBonus: 6
      };
    }
    return {
      stage: 0, title: "布衣寒窗 · 藏書待舉",
      subtitle: "青衫白身 · 挑燈研策 · 蓄勢待登龍門",
      cg: CG_BANNERS.study,
      nextHint: "考中舉人或立軍功 100 授官「縣尉」後即可開啟「縣衙明鏡公堂」！",
      debateBonus: 0, repBonus: 0
    };
  }

  // Switch chaotic-era clan household stance (once per month)
  function setClanStance(stanceId) {
    if (!state) return false;
    const def = CLAN_STANCES.find(x => x.id === stanceId);
    if (!def) return false;
    if (state.clanStance === stanceId) return false;
    const stamp = state.date.year * 100 + state.date.month;
    if (state.stanceChangedMonth === stamp) {
      emit("toast", { kind: "gold", title: "本月已調整門庭方略", body: "每月限更動一次亂世門庭戒備方略，請待下月再行調整。" });
      return false;
    }
    state.clanStance = stanceId;
    state.stanceChangedMonth = stamp;
    addLog("player", `【門庭方略更迭】全族轉入「${def.name}」— ${def.desc}`);
    emit("toast", { kind: "gold", title: `門庭方略 · ${def.name}`, body: def.desc });
    emit("update", state);
    return true;
  }

  function getMansionCaps() {
    const m = state?.mansion || {};
    return {
      maxServants: 3 + (m.main_hall || 0) * 2,
      maxGuards: 3 + (m.gate_wall || 0) * 2,
      maxFengshui: 10
    };
  }

  function getFengshuiCost() {
    return 220 + (state?.fengshui || 0) * 120;
  }

  // Unified retainer capacity: 2 per purchased house + 2 free manor wing slots once clan reaches Rank 4+
  function getMaxRetainers() {
    if (!state) return 0;
    const tier = getClanTier(state.resources.reputation);
    return (state.houses || 0) * 2 + (tier.rank >= 4 ? 2 : 0);
  }

  // Return readable equilibrium fortune state for UI & event pacing transparency
  function getFortuneStatus() {
    const m = typeof state?.fortuneMeter === "number" ? state.fortuneMeter : 0;
    if (m >= 25) return { meter: m, label: "盛極生憂 · 居安思危", pillClass: "pill-crimson", desc: "連番順遂易引樹大招風，近期風波考驗與權衡事件將增多。" };
    if (m <= -25) return { meter: m, label: "否極泰來 · 轉機將至", pillClass: "pill-jade", desc: "歷經挫折後天道回護，近期貴人相助與吉運轉機大幅提高。" };
    return { meter: m, label: "禍福相倚 · 陰陽平和", pillClass: "pill-gold", desc: "族運處於動態平衡，吉運、權衡與考驗交替而至。" };
  }

  // Stat-driven Clan Cohesion evaluator: clans do not inevitably suffer infighting when harmony & governance stay high
  function getClanCohesionStatus(stOverride = null) {
    const st = stOverride || state;
    if (!st) return { score: 80, tier: "solid", label: "和睦齊心", pillClass: "pill-jade", infightBlocked: true, desc: "", factors: [] };
    const p = st.player;
    const harmony = p.gauges.harmony || 0;
    const composure = p.gauges.composure || 0;
    const cleanRep = p.gauges.cleanRep || 0;
    const spouses = (st.npcs || []).filter(n => n.alive && (n.isSpouse || n.isSideConsort));
    const minSpouseAff = spouses.length ? Math.min(...spouses.map(n => n.affinity || 0)) : 100;
    const avgSpouseAff = spouses.length ? Math.round(spouses.reduce((s, n) => s + (n.affinity || 0), 0) / spouses.length) : 85;
    const aliveKids = (st.children || []).filter(c => c.alive);
    const hasNonLegit = aliveKids.some(c => c.birthStatus && c.birthStatus !== "嫡子");
    const heirObj = aliveKids.find(c => c.id === st.heirId);
    const heirUnsettled = aliveKids.length >= 2 && hasNonLegit && (!heirObj || (heirObj.birthStatus && heirObj.birthStatus !== "嫡子" && aliveKids.some(c => !c.birthStatus || c.birthStatus === "嫡子")));

    let score = Math.round(harmony * 0.48 + composure * 0.18 + cleanRep * 0.12 + avgSpouseAff * 0.22);
    const factors = [];
    if (st.modeId === "pure_love") { score += 10; factors.push("一生一雙人 +10"); }
    if (st.clanStance === "stance_strict") { score += 8; factors.push("嚴明家法 +8"); }
    if (st.doctrineId === "doc_romance") { score += 8; factors.push("深情家訓 +8"); }
    if (st.householdKeeperId) { score += 6; factors.push("內宅總管 +6"); }
    if ((st.clanTombs || []).includes("tomb_cypress")) { score += 4; factors.push("松柏祖陵 +4"); }
    if (st.clanGenerationPoem && st.clanGenerationPoem.length >= 4) { score += 4; factors.push("玉牒字輩森嚴 +4"); }
    if (spouses.length >= 2 && minSpouseAff < 65) { score -= 14; factors.push(`冷落伴侶(${minSpouseAff}) -14`); }
    if (heirUnsettled) { score -= 8; factors.push("嫡庶儲位未定 -8"); }
    if ((st.gambleAddiction || 0) >= 35) { score -= 10; factors.push("家主賭癮 -10"); }
    if (spouses.length >= 2 && (hasTrait(p, "痴心偏執") || hasTrait(p, "命犯桃花"))) { score -= 6; factors.push("多情引醋 -6"); }
    score = clamp(score, 0, 100);

    const infightBlocked = harmony >= 76 && minSpouseAff >= 76 && composure >= 68;
    if (score >= 72 && harmony >= 70 && minSpouseAff >= 68) {
      return {
        score, tier: "solid", label: "和睦齊心", pillClass: "pill-jade", infightBlocked,
        desc: infightBlocked
          ? "家風清穆、正側和順、家主定力深厚！府內無內鬥裂隙，後宅暗算、爭權、請離與議儲風波均不會發生，更易觸發「兄友弟恭」「後宅相得」「家風清穆」等共榮佳話！"
          : "族內大致和睦，後宅暗算、請離與爭權等嚴重內鬥已鎖閉；若將和睦提至 76 以上且定力 ≥ 68，更可徹底杜絕一切內耗！",
        factors
      };
    }
    if (score >= 48) {
      return {
        score, tier: "watch", label: "微瀾可平", pillClass: "pill-gold", infightBlocked: false,
        desc: "族中略見細小齟齬或帳目試探，可透過家主月房溫存、委任內宅總管、立「嚴明家法」或設宴提升和睦，將內鬥苗頭徹底消弭於無形。",
        factors
      };
    }
    return {
      score, tier: "strained", label: "暗流湧動", pillClass: "pill-crimson", infightBlocked: false,
      desc: "後宅和睦偏低、冷落枕邊人或家法鬆弛，府內易滋生爭寵、請離、議儲與莊頭私吞等內耗危機，宜速行月房安撫與整頓家風！",
      factors
    };
  }

  function getBankLoanCap(stOverride = null) {
    const st = stOverride || state;
    if (!st) return 300;
    const rank = clamp(getClanTier(st.resources.reputation).rank, 1, 9);
    const base = BANK_LOAN_CAPS[rank] || 300;
    const hasBank = (st.shops || []).some(s => s.typeId === "shop_bank");
    return hasBank ? Math.round(base * 1.3) : base;
  }

  function getFiefTaxMultiplier(rate) {
    if (rate === 5) return 0.80;
    if (rate === 18) return 1.45;
    return 1.0;
  }

  // Adjust noble fief taxation policy (5% benevolent / 10% standard / 18% heavy)
  function setFiefTaxRate(rate) {
    if (!state) return false;
    if (![5, 10, 18].includes(rate)) return false;
    if ((state.player.nobilityRank || 0) < 1) {
      emit("toast", { kind: "crimson", title: "尚未受封爵位", body: "須憑軍功請封「開國男」以上爵位擁有封地後，方可調整封地稅率！" });
      return false;
    }
    state.fief.taxRate = rate;
    const labels = { 5: "輕賦仁政 (5% · 租入×0.8 · 月增聲望+18/清譽+3/士氣+4)", 10: "中庸常賦 (10% · 租入×1.0 · 民心平穩)", 18: "重斂急徵 (18% · 租入×1.45 · 清譽-3/士氣-3/易惹彈劾)" };
    addLog("player", `【封地稅政】將名下封地賦稅改為「${labels[rate]}」。`);
    emit("toast", { kind: "gold", title: "封地稅率已調整", body: labels[rate] });
    emit("update", state);
    return true;
  }

  function getMeta() {
    try {
      const raw = localStorage.getItem(META_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { runs: 0, legacyPoints: 2, unlockedEndings: [], unlockedAchievements: [], talents: { silver: 0, stats: 0, charm: 0, luck: 0 } };
  }

  function saveMeta(meta) {
    try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) {}
  }

  function rollCharacterBundle() {
    const skillKeys = Object.keys(TALENT_SKILLS);
    const giftKeys = Object.keys(INNATE_GIFTS);
    const flawKeys = Object.keys(INNATE_FLAWS);

    const skills = pickUnique(skillKeys, randInt(1, 2));
    const gifts = pickUnique(giftKeys, randInt(1, 2));
    const flaws = pickUnique(flawKeys, 1);

    const stats = {
      lit: randInt(28, 62),
      mar: randInt(24, 60),
      com: randInt(26, 60),
      art: randInt(26, 60),
      sch: randInt(28, 62),
      cha: randInt(72, 95), // Protagonist is a peerless beauty
      luc: randInt(34, 76)
    };

    skills.forEach(sk => {
      const st = TALENT_SKILLS[sk]?.stats;
      if (st) Object.keys(st).forEach(k => { stats[k] = clamp(stats[k] + st[k], 10, 100); });
    });
    gifts.forEach(gf => {
      const ef = INNATE_GIFTS[gf]?.effect;
      if (ef?.chaBonus) stats.cha = clamp(stats.cha + ef.chaBonus, 10, 100);
      if (ef?.lucBonus) stats.luc = clamp(stats.luc + ef.lucBonus, 10, 100);
    });
    flaws.forEach(fl => {
      const flObj = INNATE_FLAWS[fl];
      if (flObj?.schBonus) stats.sch = clamp(stats.sch + flObj.schBonus, 10, 100);
    });

    return { skills, gifts, flaws, stats };
  }

  function hasTrait(charObj, name) {
    if (!charObj) return false;
    return (charObj.skills && charObj.skills.includes(name))
      || (charObj.gifts && charObj.gifts.includes(name))
      || (charObj.flaws && charObj.flaws.includes(name))
      || (charObj.traits && charObj.traits.includes(name));
  }

  // Build world male NPCs strictly from ALLOWED_CHARACTER_NAMES across all 85 portraits & 16 occupations
  function buildInitialWorldNpcs() {
    const used = new Set();
    const npcs = [];
    const personalities = [
      "溫潤腹黑", "沉穩儒雅", "清冷克制", "霸道梟雄", "外冷內熱",
      "溫柔忠犬", "驕矜風流", "偏執深情", "風流算計", "清雅病弱",
      "桀驁剛烈", "朗潤赤誠", "務實忠誠", "冷峻權貴", "端方克制"
    ];
    const roles = ["攻", "受", "互攻"];
    const skillKeys = Object.keys(TALENT_SKILLS);
    const giftKeys = Object.keys(INNATE_GIFTS);
    const flawKeys = Object.keys(INNATE_FLAWS);
    const allOccIds = Object.keys(OCCUPATION_CATALOG);

    // Helper: pick occupation-coherent NPC origin while keeping the 20 survivor-orphan origins prominent
    const pickCoherentOrigin = (occId, idx, forceOrphan = false) => {
      const orphans = NPC_ORIGINS.slice(0, 20);
      if (forceOrphan) return orphans[idx % orphans.length];
      if (occId === "occ_bandit" || occId === "occ_thug") {
        return pick([...orphans, NPC_ORIGINS[25]]);
      }
      if (occId === "occ_official" || occId === "occ_noble" || occId === "occ_general") {
        return pick([...orphans, NPC_ORIGINS[20], NPC_ORIGINS[21], NPC_ORIGINS[22], NPC_ORIGINS[23]]);
      }
      return pick([...orphans, NPC_ORIGINS[23], NPC_ORIGINS[24]]);
    };

    // 1. Add all curated signature NPCs mapped 1-to-1 to npc_01..npc_91
    FEATURED_NPC_PROFILES.forEach((fp, idx) => {
      used.add(fp.name);
      const occId = fp.occId || "occ_noble";
      const origin = pickCoherentOrigin(occId, idx, idx < 20);
      const rolledSkills = pickUnique(skillKeys, randInt(1, 2));
      const baseGifts = (fp.traits || []).filter(t => INNATE_GIFTS[t]);
      const gifts = baseGifts.length ? baseGifts : pickUnique(giftKeys, 1);
      const baseFlaws = (fp.traits || []).filter(t => INNATE_FLAWS[t]);
      const flaws = baseFlaws.length ? baseFlaws : pickUnique(flawKeys, 1);
      const pMeta = NPC_PORTRAIT_CATALOG.find(x => x.id === fp.portraitKey) || NPC_PORTRAIT_CATALOG[idx % NPC_PORTRAIT_CATALOG.length];

      npcs.push({
        id: "npc_" + (idx + 1),
        name: fp.name,
        role: fp.role,
        personality: fp.personality,
        occId,
        clanId: fp.clanId,
        rank: (occId === "occ_official" || occId === "occ_general" || occId === "occ_noble") ? fp.rank : 0,
        prefId: fp.prefId,
        portraitKey: pMeta.id,
        hairstyle: pMeta.hairstyle,
        temperamentGroup: pMeta.group,
        temperament: pMeta.temperament,
        beautyType: pMeta.beauty,
        customPortrait: null,
        age: fp.age,
        birthMonth: randInt(1, 12),
        birthDay: randInt(1, 28),
        lifespan: 68 + randInt(0, 22) + (gifts.includes("龜年鶴壽") ? 15 : 0),
        alive: true,
        stats: { ...fp.stats },
        skills: rolledSkills,
        gifts,
        flaws,
        traits: [...rolledSkills, ...gifts, ...flaws],
        origin,
        bio: `${fp.bio}【出身：${origin.name}】${origin.desc}`,
        affinity: fp.clanId === "clan_bandit" ? -30 : randInt(0, 8),
        desire: randInt(0, 8),
        possessiveness: randInt(15, 68),
        synergy: 0,
        met: false,
        followed: false,
        relation: fp.clanId === "clan_bandit" ? "匪類" : "陌生",
        isSpouse: false,
        isSideConsort: false,
        isRetainer: false,
        retainerDuty: "none",
        isClanMember: false,
        visitedThisMonth: false,
        occUsedThisMonth: false,
        sparredThisMonth: false,
        datedThisMonth: false,
        marriedActThisMonth: false,
        trystThisMonth: false,
        loveToken: null,
        intimacyCount: 0,
        virginity: initNpcVirginity(fp.age, fp.role, occId, fp.personality, pMeta.temperament),
        pregnancy: null,
        spouseNpcId: null,
        childrenIds: [],
        featured: true
      });
    });

    // 2. Add 70 additional world male NPCs covering all 16 occupations & all 91 portraits
    const remaining = ALLOWED_CHARACTER_NAMES.filter(n => !used.has(n));
    const spawnCount = Math.min(70, remaining.length - 120);
    const nobleClanIds = RIVAL_CLANS.filter(c => !["clan_bandit", "clan_blackmarket", "clan_market"].includes(c.id)).map(c => c.id);
    const nonNobleOccs = allOccIds.filter(o => !["occ_noble", "occ_official", "occ_general"].includes(o));

    for (let i = 0; i < spawnCount; i++) {
      const name = remaining[i];
      used.add(name);
      const occId = i < 52 ? nonNobleOccs[i % nonNobleOccs.length] : allOccIds[i % allOccIds.length];
      const isBandit = occId === "occ_bandit";
      const isUnderworld = occId === "occ_thug" || occId === "occ_gambler";
      const clanId = isBandit ? "clan_bandit" : (isUnderworld ? "clan_blackmarket" : (nonNobleOccs.includes(occId) ? "clan_market" : nobleClanIds[i % nobleClanIds.length]));
      const prefId = PREFECTURES[(i + 1) % PREFECTURES.length].id;
      const role = roles[i % 3];
      const personality = personalities[(i * 7 + 3) % personalities.length];
      const bundle = rollCharacterBundle();
      bundle.stats.cha = randInt(52, 92);
      const origin = pickCoherentOrigin(occId, i, false);
      const pMeta = NPC_PORTRAIT_CATALOG[(i * 7) % NPC_PORTRAIT_CATALOG.length];
      const occObj = OCCUPATION_CATALOG[occId];
      const npcAge = randInt(18, 38);

      npcs.push({
        id: "npc_" + (FEATURED_NPC_PROFILES.length + i + 1),
        name,
        role,
        personality,
        occId,
        clanId,
        rank: occId === "occ_official" ? randInt(1, 7) : (occId === "occ_general" ? randInt(2, 6) : 0),
        prefId,
        portraitKey: pMeta.id,
        hairstyle: pMeta.hairstyle,
        temperamentGroup: pMeta.group,
        temperament: pMeta.temperament,
        beautyType: pMeta.beauty,
        customPortrait: null,
        age: npcAge,
        birthMonth: randInt(1, 12),
        birthDay: randInt(1, 28),
        lifespan: 64 + randInt(0, 24) + (bundle.gifts.includes("龜年鶴壽") ? 15 : 0),
        alive: true,
        stats: bundle.stats,
        skills: bundle.skills,
        gifts: bundle.gifts,
        flaws: bundle.flaws,
        traits: [...bundle.skills, ...bundle.gifts, ...bundle.flaws],
        origin,
        bio: `身懷「${pMeta.temperament}」氣度的${occObj.name}，常走動於${PREFECTURES.find(p => p.id === prefId)?.name || "九州"}。【出身：${origin.name}】${origin.desc}`,
        affinity: isBandit ? -25 : randInt(0, 6),
        desire: randInt(0, 6),
        possessiveness: randInt(10, 58),
        synergy: 0,
        met: false,
        followed: false,
        relation: isBandit ? "匪類" : "陌生",
        isSpouse: false,
        isSideConsort: false,
        isRetainer: false,
        retainerDuty: "none",
        isClanMember: false,
        visitedThisMonth: false,
        occUsedThisMonth: false,
        sparredThisMonth: false,
        datedThisMonth: false,
        marriedActThisMonth: false,
        trystThisMonth: false,
        loveToken: null,
        intimacyCount: 0,
        virginity: initNpcVirginity(npcAge, role, occId, personality, pMeta.temperament),
        pregnancy: null,
        spouseNpcId: null,
        childrenIds: [],
        featured: false
      });
    }

    const unusedNames = ALLOWED_CHARACTER_NAMES.filter(n => !used.has(n));
    return { npcs, unusedNames };
  }

  // Seed 7 non-heterochromatic external clan & town children covering all 7 NPC child portraits.
  // Uses realistic clan-elder / branch parent titles so young unmarried virgin NPCs are never listed as parents.
  function buildInitialNpcChildren(npcs, unusedNames) {
    const blueprints = [
      { age: 4, variant: 0, clanId: "clan_danyang", prefId: "pref_danyang", occHint: "名門幼子", role: "受", statBias: "lit", fatherName: "丹陽鍾氏二房宗叔", carrierName: "鍾氏側支親長" },
      { age: 5, variant: 1, clanId: "clan_kuaiji", prefId: "pref_kuaiji", occHint: "杏林藥童", role: "受", statBias: "sch", fatherName: "會稽濟世老藥師", carrierName: "杏林內宅親長" },
      { age: 8, variant: 0, clanId: "clan_taiyuan", prefId: "pref_taiyuan", occHint: "將門小郎", role: "攻", statBias: "mar", fatherName: "太原鎮北老偏將", carrierName: "河東將門親長" },
      { age: 9, variant: 1, clanId: "clan_chenliu", prefId: "pref_chenliu", occHint: "書院小公子", role: "互攻", statBias: "lit", fatherName: "陳留袁氏族叔", carrierName: "陳留書院親長" },
      { age: 14, variant: 0, clanId: "clan_crown", prefId: "pref_capital", occHint: "閥閱少年", role: "攻", statBias: "sch", fatherName: "洛京宗室旁支郡公", carrierName: "宗室側支親長" },
      { age: 15, variant: 1, clanId: "clan_sanchuan", prefId: "pref_sanchuan", occHint: "鏢局少年", role: "互攻", statBias: "mar", fatherName: "三川龍門老鏢頭", carrierName: "汴梁武行親長" },
      { age: 13, variant: 2, clanId: "clan_market", prefId: "pref_guangling", occHint: "茶館竹笛學徒", role: "受", statBias: "art", fatherName: "廣陵清風老說書人", carrierName: "坊市絲竹親長" }
    ];
    const out = [];
    blueprints.forEach((bp, idx) => {
      const name = unusedNames && unusedNames.length ? unusedNames.shift() : ALLOWED_CHARACTER_NAMES[ALLOWED_CHARACTER_NAMES.length - 1 - idx];
      const bnd = rollCharacterBundle();
      bnd.stats[bp.statBias] = clamp((bnd.stats[bp.statBias] || 50) + 12, 25, 92);
      out.push({
        id: "npc_child_init_" + (idx + 1),
        name,
        age: bp.age,
        role: bp.role,
        childVariant: bp.variant,
        birthMonth: ((idx * 2 + 1) % 12) + 1,
        birthDay: 8 + idx * 2,
        clanId: bp.clanId,
        prefId: bp.prefId,
        background: bp.occHint,
        fatherName: bp.fatherName,
        carrierName: bp.carrierName,
        stats: bnd.stats,
        skills: bnd.skills,
        gifts: bnd.gifts,
        flaws: bnd.flaws,
        traits: [...bnd.skills, ...bnd.gifts, ...bnd.flaws],
        studiedCount: 0,
        graduated: false,
        alive: true
      });
    });
    return out;
  }

  function createNewGame(config) {
    stopTimer();
    const meta = getMeta();

    const eligiblePrefs = PREFECTURES.filter(p => p.id !== "pref_capital");
    const chosenPref = pick(eligiblePrefs);
    const homePrefId = chosenPref.id;

    const { npcs, unusedNames } = buildInitialWorldNpcs();
    const npcChildren = buildInitialNpcChildren(npcs, unusedNames);

    const bundle = (config.skills && config.gifts && config.flaws && config.stats)
      ? { skills: [...config.skills], gifts: [...config.gifts], flaws: [...config.flaws], stats: { ...config.stats } }
      : rollCharacterBundle();

    const stats = {
      lit: clamp(bundle.stats.lit + meta.talents.stats * 4, 10, 100),
      mar: clamp(bundle.stats.mar + meta.talents.stats * 4, 10, 100),
      com: clamp(bundle.stats.com + meta.talents.stats * 4, 10, 100),
      art: clamp(bundle.stats.art + meta.talents.stats * 4, 10, 100),
      sch: clamp(bundle.stats.sch + meta.talents.stats * 4, 10, 100),
      cha: clamp(Math.max(78, bundle.stats.cha) + meta.talents.charm * 5, 10, 100),
      luc: clamp(bundle.stats.luc + meta.talents.luck * 5, 10, 100)
    };

    const allTraits = [...bundle.skills, ...bundle.gifts, ...bundle.flaws];
    const playerName = (config.playerName || "徐寶寶").trim() || "徐寶寶";
    const clanName = (config.clanName || "徐氏世家").trim() || "徐氏世家";
    const age = clamp(parseInt(config.age, 10) || 18, 16, 30);
    const lifespan = 75 + randInt(0, 15) + (bundle.gifts.includes("龜年鶴壽") ? 15 : 0);

    const mansion = {};
    MANSION_BUILDINGS.forEach(b => { mansion[b.id] = b.startLv; });

    const prefectures = PREFECTURES.map(p => ({
      ...p,
      subtitle: p.id === homePrefId ? `${p.subtitle} · ${clanName.slice(0, 2)}故里` : p.subtitle,
      activeDecree: null,
      pacified: p.status === "朝廷治下"
    }));
    const clans = RIVAL_CLANS.map(c => ({ ...c, diploUsedThisMonth: false, allied: false }));

    const marketPrices = {};
    TRADE_GOODS.forEach(g => {
      marketPrices[g.id] = { price: g.basePrice, prevPrice: g.basePrice, trend: "平穩" };
    });

    const startHealth = 92
      - (bundle.flaws.includes("體弱多病") ? 14 : 0)
      - (bundle.flaws.includes("匪傷舊疾") ? 12 : 0);
    const startInjury = bundle.flaws.includes("匪傷舊疾") ? 18 : 0;
    const startWanted = bundle.flaws.includes("天生反骨") ? 10 : 0;

    const playerObj = {
      id: "player_gen1",
      name: playerName,
      generation: 1,
      role: config.role || "互攻",
      portraitSrc: config.portraitSrc || FOUNDER_PORTRAITS[0].src,
      customPortrait: config.customPortrait || null,
      age,
      birthMonth: clamp(parseInt(config.birthMonth, 10) || 3, 1, 12),
      birthDay: clamp(parseInt(config.birthDay, 10) || 15, 1, 30),
      lifespan,
      health: clamp(startHealth, 55, 100),
      mood: 76,
      stamina: 100,
      stats,
      skills: bundle.skills,
      gifts: bundle.gifts,
      flaws: bundle.flaws,
      traits: allTraits,
      examRank: 0,
      examTitle: "",
      martialExamRank: 0,
      martialExamTitle: "",
      officialRank: 0,
      officialMerit: 0,
      nobilityRank: 0,
      militaryMerit: 0,
      gauges: {
        cleanRep: 20,
        influence: 5,
        allure: Math.round(stats.cha * 0.45),
        composure: 75,
        injury: startInjury,
        wanted: startWanted,
        lust: 10,
        harmony: 80
      },
      pregnancy: null,
      virginity: createVirginity(true, true),
      equippedWeapon: null,
      equippedHorse: null
    };

    // Protagonist begins completely penniless (0 silver) in a chaotic Five Dynasties / Sixteen Kingdoms world
    // Shura mode begins with tighter grain reserves (15) for extra survival tension
    const startSilver = 0;
    const startGrain = config.modeId === "shura" ? 15 : 25;

    state = {
      version: "1.6",
      startedAt: Date.now(),
      clanName,
      modeId: config.modeId || "standard",
      homePrefId,
      currentPrefId: homePrefId,
      generation: 1,
      dynastyIndex: 0,
      date: { year: 1, month: 1, day: 1, season: "冬", totalDays: 1 },
      paused: true,
      speed: 2,
      resources: {
        silver: startSilver,
        grain: startGrain,
        reputation: 20,
        affectionPts: 15
      },
      clanTreasury: 0,
      fortuneMeter: 0,
      eventStreak: { tone: null, count: 0 },
      unlockedEndings: [],
      player: playerObj,
      currentAction: { type: "work_casual", targetNpcId: null, progress: 0 },
      mansion,
      stewardAuto: { autoBuyGrain: false, greetFollowed: false, carePregnant: false },
      servants: 0,
      guards: 0,
      fengshui: 0,
      matchmakerDiscount: false,
      gambleAddiction: 0,
      treasureFragments: 0,
      worldTrendId: pick(WORLD_TRENDS).id,
      festivalDoneMonth: 0,
      banquetDoneThisMonth: false,
      debateDoneThisMonth: false,
      examDoneMonth: 0,
      decreeEnactedMonth: 0,
      pawnUsedMonth: 0,
      treasureDigMonth: 0,
      gambleMonthStamp: 0,
      gambleCountMonth: 0,
      drilledMonth: 0,
      clanClassics: [],
      clanHeirlooms: [],
      caravanDoneMonth: 0,
      caravansCompleted: 0,
      courtFaction: "fac_none",
      factionChangedYear: 0,
      factionActionMonth: 0,
      clanDisciples: [],
      graduatedLitDisciples: 0,
      graduatedMarDisciples: 0,
      discipleLectureMonth: 0,
      courtTributeYear: 0,
      tributesDone: 0,
      clanBranches: [],
      clanAntiques: [],
      antiqueBidMonth: 0,
      clanAssemblyYear: 0,
      tonicBrewMonth: 0,
      tonicsBrewed: 0,
      tournamentDoneYear: 0,
      tournamentsWon: 0,
      craftDoneMonth: 0,
      craftsProduced: 0,
      childToursTotal: 0,
      clanPlaques: [],
      clanTombs: [],
      clanMines: [],
      heirChangedYear: 0,
      martialExamDoneMonth: 0,
      rebelOpMonth: 0,
      rebelOpsDone: 0,
      rebelSurrenders: 0,
      bankLoan: null,
      childCampaignsDone: 0,
      clanDisciplinesDone: 0,
      flawsReformed: 0,
      imperialEdictId: IMPERIAL_EDICTS[0].id,
      clanOfficialAidYear: 0,
      branchLords: {},
      branchAidYear: 0,
      ministryActionYear: 0,
      ministryDecreesDone: 0,
      isRoyalKin: false,
      royalActionYear: 0,
      royalActionsDone: 0,
      royalHeirBacking: null,
      tradeContracts: [],
      contractsCompleted: 0,
      dragonMeritsDone: 0,
      branchOrderYear: 0,
      branchOrdersDone: 0,
      batchExpansionsDone: 0,
      childLettersReplied: 0,
      stewardBatchOpsDone: 0,
      selfMatchApproved: 0,
      clanGenerationPoem: "",
      disastersRelieved: 0,
      memberRewardsDone: 0,
      enactedDecreesEver: [],
      clanTrialDoneYear: 0,
      sacrificeDoneYear: 0,
      spyMissionMonth: 0,
      farmIrrigationLv: 0,
      farmReliefMonth: 0,
      adoptDoneYear: 0,
      studyCompanionMonth: 0,
      escortLevel: 0,
      clanStance: "stance_open",
      stanceChangedMonth: 0,
      monthlyRoomDoneMonth: 0,
      clanStipendPolicy: "stipend_frugal",
      pastHeads: [],
      reignStartYear: 1,
      householdKeeperId: null,
      workCountTotal: 0,
      recentEvents: [],
      farms: [],
      shops: [],
      houses: 0,
      fief: { troops: 0, morale: 65, taxRate: 10, buildings: { fief_granary: 0, fief_market: 0, fief_armory: 0, fief_academy: 0 } },
      inventory: {
        items: { med_heal: 1 },
        goods: {},
        relics: []
      },
      marketPrices,
      prefectures,
      clans,
      npcs,
      unusedNames,
      children: [],
      npcChildren,
      genealogy: [
        {
          id: "anc_parents",
          name: `${clanName.replace(/世家$/, "")}先考與先父`,
          generation: 0,
          role: "先祖",
          status: "戰禍遇匪罹難 · 供奉宗祠",
          fatherName: "",
          carrierName: "",
          alive: false,
          officialTitle: "前代家主"
        },
        {
          id: playerObj.id,
          name: playerObj.name,
          generation: 1,
          role: playerObj.role,
          status: "現任家主（絕色異瞳孤子）",
          fatherName: `${clanName.replace(/世家$/, "")}先考`,
          carrierName: `${clanName.replace(/世家$/, "")}先父`,
          alive: true,
          officialTitle: "布衣白身"
        }
      ],
      heirId: null,
      doctrineId: null,
      revenge: {
        clues: 0,
        act: 0,
        banditsDefeated: false,
        resolved: false
      },
      monthlyTasks: [],
      letters: [],
      gazette: null,
      logs: [],
      memories: [],
      achievements: [],
      pendingEvent: null,
      activeDuel: null,
      statsTracker: {
        intimacyTotal: 0,
        pregnanciesTotal: 0,
        birthsTotal: 0,
        banquetsTotal: 0,
        examsPassed: 0,
        battlesWon: 0
      },
      settings: {
        pregnancyRate: 0.15,
        dramaFreq: config.modeId === "harem" ? 1.5 : 1.0,
        lifespanMult: 1.0,
        bgTheme: "theme_ink",
        particles: true,
        sound: false,
        fontSize: 16,
        followCap: 35,
        autoSaveYears: 1
      }
    };

    refreshMonthlyTasks();
    refreshGazette();

    addLog("player", `【亂世孤子 · 身無分文】${DYNASTY_ERAS[0].name}元年冬，戰禍與黑風寨滅門之後，身無分文的 ${playerName} 踏回「${chosenPref.name}」殘破祖宅，囊中僅餘粗糧 ${startGrain} 擔與一罐傷藥。此刻不識天下任何人，快往「市井打工」掙下第一桶金重立門戶！`);
    addLog("player", `【天資命格】才能：${bundle.skills.join("、")} ｜ 天賦：${bundle.gifts.join("、")} ｜ 缺陷：${bundle.flaws.join("、")}。`);

    state.pendingPrologue = NarrativeEngine.buildPrologue(state);

    meta.runs += 1;
    saveMeta(meta);
    emit("newGame", state);
    return state;
  }

  function addLog(category, text, npcNames = []) {
    if (!state) return;
    state.logs.unshift({
      id: "log_" + Date.now() + "_" + Math.floor(Math.random() * 10000),
      dateStr: `第${state.date.year}年${state.date.month}月${state.date.day}日`,
      category,
      text,
      npcNames
    });
    if (state.logs.length > 260) state.logs.length = 260;
  }

  function unlockAchievement(achId) {
    if (!state || state.achievements.includes(achId)) return;
    const ach = ACHIEVEMENTS.find(a => a.id === achId);
    if (!ach) return;
    state.achievements.push(achId);
    state.resources.reputation += 30;
    const meta = getMeta();
    if (!meta.unlockedAchievements.includes(achId)) {
      meta.unlockedAchievements.push(achId);
      meta.legacyPoints += 1;
      saveMeta(meta);
    }
    addLog("player", `【世家成就達成】「${ach.name}」— ${ach.desc}（聲望 +30）`);
    emit("toast", { kind: "gold", title: `成就解鎖 · ${ach.name}`, body: ach.desc });
  }

  function checkAchievements() {
    if (!state) return;
    const p = state.player;
    if (state.mansion.main_hall >= 1 && state.mansion.ancestral_hall >= 1) unlockAchievement("ach_repair1");
    if ((state.workCountTotal || 0) >= 1) unlockAchievement("ach_first_work");
    if ((state.mansion.gate_wall || 0) >= 3 && (state.guards || 0) >= 3) unlockAchievement("ach_fortress");
    if (state.shops.length >= 1) unlockAchievement("ach_first_shop");
    if (getShopSynergies().active.length >= 1) unlockAchievement("ach_shop_guild");
    if (state.farms.some(f => f.hasSteward)) unlockAchievement("ach_first_farm");
    if (p.examRank >= 1) unlockAchievement("ach_xiucai");
    if (p.examRank >= 4) unlockAchievement("ach_jinshi");
    if (p.officialRank >= 6 && ((state.enactedDecreesEver || []).length >= 1 || state.prefectures.some(pr => !!pr.activeDecree))) unlockAchievement("ach_governor");
    if (p.officialRank >= 12) unlockAchievement("ach_chancellor");
    if (p.nobilityRank >= 1) unlockAchievement("ach_duke");
    if (state.resources.silver >= 10000) unlockAchievement("ach_wealth10k");
    if ((state.clanTreasury || 0) >= 1000) unlockAchievement("ach_treasury");
    if ((state.clanTreasury || 0) >= 500 && state.clanStipendPolicy && state.clanStipendPolicy !== "stipend_frugal") unlockAchievement("ach_clan_endowment");
    if (state.children.some(c => c.spouseName)) unlockAchievement("ach_branch_out");
    if (state.children.some(c => c.recommendedOffice) || state.npcs.some(n => n.recommendedOffice)) unlockAchievement("ach_many_officials");
    if (state.clans.some(c => c.allied || c.bloodPact)) unlockAchievement("ach_clan_ally");
    if (state.clans.some(c => c.bloodPact)) unlockAchievement("ach_blood_pact");
    if (state.inventory.relics.length >= 6) unlockAchievement("ach_relics6");
    if ((state.clanHeirlooms || []).length >= 1) unlockAchievement("ach_clan_heirloom");
    if ((state.caravansCompleted || 0) >= 3) unlockAchievement("ach_silk_caravan");
    if (((state.graduatedLitDisciples || 0) + (state.graduatedMarDisciples || 0)) >= 1) unlockAchievement("ach_clan_disciples");
    if ((state.tributesDone || 0) >= 2) unlockAchievement("ach_imperial_pillar");
    if ((state.clanBranches || []).length >= 2) unlockAchievement("ach_clan_branches");
    if (state.npcs.some(n => n.alive && n.isSwornBrother)) unlockAchievement("ach_sworn_brothers");
    if ((state.clanAntiques || []).length >= 3) unlockAchievement("ach_antique_patron");
    if ((state.tonicsBrewed || 0) >= 2) unlockAchievement("ach_longevity_tonic");
    if (Object.values(state.fief?.buildings || {}).reduce((a, v) => a + (v || 0), 0) >= 4) unlockAchievement("ach_fief_estate");
    if ((state.tournamentsWon || 0) >= 1) unlockAchievement("ach_grand_tournament");
    if ((state.craftsProduced || 0) >= 3) unlockAchievement("ach_clan_brand");
    if ((state.childToursTotal || 0) >= 2) unlockAchievement("ach_child_grand_tour");
    if ((state.clanPlaques || []).length >= 2) unlockAchievement("ach_imperial_plaques");
    if ((state.clanTombs || []).length >= 2) unlockAchievement("ach_ancestral_tomb");
    if ((state.clanMines || []).length >= 2) unlockAchievement("ach_clan_mines");
    if ((p.martialExamRank || 0) >= 4) unlockAchievement("ach_martial_jinshi");
    if ((state.rebelOpsDone || 0) >= 2 || (state.rebelSurrenders || 0) >= 1) unlockAchievement("ach_rebel_intrigue");
    if (state.children.some(c => c.alive && (c.martialExamRank || 0) >= 4) || (state.childCampaignsDone || 0) >= 2) unlockAchievement("ach_child_general");
    if (((state.clanDisciplinesDone || 0) >= 2 || (state.flawsReformed || 0) >= 1) && (p.gauges.harmony || 0) >= 70) unlockAchievement("ach_clan_discipline");
    const offSum = getClanOfficialsSummary();
    if (offSum.count >= 2 || offSum.maxRank >= 7) unlockAchievement("ach_clan_ministers");
    const activeLords = Object.entries(state.branchLords || {}).filter(([pid, cid]) => (state.clanBranches || []).includes(pid) && state.children.some(c => c.id === cid && c.alive)).length;
    if (activeLords >= 1) unlockAchievement("ach_branch_lords");
    if ((state.ministryDecreesDone || 0) >= 2) unlockAchievement("ach_six_ministries");
    if (state.isRoyalKin || (state.royalActionsDone || 0) >= 2) unlockAchievement("ach_royal_kin");
    if ((state.contractsCompleted || 0) >= 1 || (state.tradeContracts || []).length >= 2) unlockAchievement("ach_trade_contract");
    if ((state.dragonMeritsDone || 0) >= 1) unlockAchievement("ach_kingmaker");
    if ((state.branchOrdersDone || 0) >= 2 || (state.batchExpansionsDone || 0) >= 1) unlockAchievement("ach_provincial_network");
    if ((state.childLettersReplied || 0) >= 2) unlockAchievement("ach_family_correspondence");
    if ((state.stewardBatchOpsDone || 0) >= 2) unlockAchievement("ach_steward_master");
    if ((state.selfMatchApproved || 0) >= 1 || (state.childLettersReplied || 0) >= 3) unlockAchievement("ach_self_match");
    if (state.clanGenerationPoem && state.clanGenerationPoem.length >= 4) unlockAchievement("ach_generation_poem");
    if ((state.disastersRelieved || 0) >= 2) unlockAchievement("ach_disaster_relief");
    if (state.revenge.resolved) unlockAchievement("ach_revenge");
    if (state.generation >= 2) unlockAchievement("ach_gen2");
    if (state.generation >= 3) unlockAchievement("ach_gen3");
    if (state.npcs.filter(n => n.isRetainer && n.alive && n.retainerDuty && n.retainerDuty !== "none").length >= 3) unlockAchievement("ach_retainer_team");
    if (state.npcs.some(n => n.alive && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩" && n.affinity >= 85 && (n.synergy || 0) >= 50)) unlockAchievement("ach_soulmate");
    if (state.npcs.some(n => n.alive && (n.isSpouse || n.isSideConsort) && n.marriedYear && state.date.year > n.marriedYear && n.affinity >= 85) && state.player.gauges.harmony >= 75) unlockAchievement("ach_golden_marriage");
    if (state.children.some(c => c.alive && (c.examRank || 0) >= 4)) unlockAchievement("ach_child_jinshi");
    if (getMansionStage().stage >= 3) unlockAchievement("ach_grand_estate");
    if (getClanTier(state.resources.reputation).rank >= 9) unlockAchievement("ach_emperor");
    evaluateEndings();
  }

  // Evaluate all 8 dynasty endings live and award permanent legacy points for first-time unlocks
  function getEndingProgress() {
    if (!state) return [];
    const p = state.player;
    const tier = getClanTier(state.resources.reputation);
    const aliveKids = state.children.filter(c => c.alive).length;
    const spouses = state.npcs.filter(n => n.alive && n.isSpouse);
    const sides = state.npcs.filter(n => n.alive && n.isSideConsort);
    const confidants = state.npcs.filter(n => n.alive && !n.isSpouse && !n.isSideConsort && (!n.isSwornBrother || !!n.loveToken || (n.intimacyCount || 0) > 0) && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩" && n.affinity >= 85);
    const totalWealth = Math.floor(state.resources.silver + (state.clanTreasury || 0));
    const unlocked = Array.isArray(state.unlockedEndings) ? state.unlockedEndings : [];
    const metaUnlocked = getMeta().unlockedEndings || [];

    const checks = {
      end_dynasty: { met: tier.rank >= 9 && state.revenge.resolved, prog: `族階 ${tier.rank}/9 · 血仇${state.revenge.resolved ? "已雪" : "未雪"}` },
      end_chancellor: { met: p.officialRank >= 12 && aliveKids >= 3, prog: `官階 ${p.officialRank}/12 · 子嗣 ${aliveKids}/3` },
      end_prince: { met: p.nobilityRank >= 6 && state.fief.troops >= 1000, prog: `爵位 ${p.nobilityRank}/6 · 私兵 ${state.fief.troops}/1000` },
      end_pure_love: { met: spouses.length === 1 && sides.length === 0 && spouses[0].affinity >= 95 && aliveKids >= 1, prog: `正室 ${spouses.length}（好感 ${spouses[0]?.affinity || 0}/95） · 側君 ${sides.length} · 子嗣 ${aliveKids}/1` },
      end_harem: { met: (spouses.length + sides.length + confidants.length) >= 5 && p.gauges.harmony >= 70, prog: `正側室與知己 ${spouses.length + sides.length + confidants.length}/5 · 和睦 ${Math.round(p.gauges.harmony)}/70` },
      end_merchant: { met: state.shops.length >= 6 && totalWealth >= 12000, prog: `商鋪 ${state.shops.length}/6 · 總銀 ${totalWealth}/12000` },
      end_revenge_lone: { met: state.revenge.resolved && spouses.length === 0 && sides.length === 0, prog: `血仇${state.revenge.resolved ? "已雪" : "未雪"} · 孤身未娶` },
      end_extinct: { met: !!state.gameOver, prog: state.gameOver ? "香火已斷" : "宗族延續中" }
    };
    return ENDINGS.map(e => ({
      ...e,
      met: !!(checks[e.id]?.met),
      prog: checks[e.id]?.prog || "",
      unlockedRun: unlocked.includes(e.id),
      unlockedMeta: metaUnlocked.includes(e.id)
    }));
  }

  function evaluateEndings() {
    if (!state) return;
    if (!Array.isArray(state.unlockedEndings)) state.unlockedEndings = [];
    const list = getEndingProgress();
    const meta = getMeta();
    let metaChanged = false;
    for (const item of list) {
      if (item.met && !state.unlockedEndings.includes(item.id)) {
        state.unlockedEndings.push(item.id);
        let bonusNote = "";
        if (!meta.unlockedEndings.includes(item.id)) {
          meta.unlockedEndings.push(item.id);
          meta.legacyPoints += 2;
          metaChanged = true;
          bonusNote = "（首度解鎖！永久獲得輪迴世家底蘊 +2 點）";
        }
        addLog("player", `【世家結局達成 · ${item.name}】達成條件「${item.cond}」${bonusNote}！你仍可繼續經營百年傳承或匯出傳記電子書！`);
        emit("toast", { kind: "gold", title: `達成世家結局 · ${item.name}`, body: `${item.cond}${bonusNote}` });
      }
    }
    if (metaChanged) saveMeta(meta);
  }

  // Compute same-prefecture 10% discount or remote courier fee (+10 silver)
  function calcOccCost(baseCost, npc) {
    if (baseCost <= 0) return 0;
    const samePref = npc.prefId === state.currentPrefId;
    return samePref ? Math.max(10, Math.round(baseCost * 0.9)) : baseCost + 10;
  }

  function getWorldTrend() {
    return WORLD_TRENDS.find(t => t.id === state?.worldTrendId) || WORLD_TRENDS[0];
  }

  // ==================== 12 NEW NPC OCCUPATION INTERACTIVE SERVICES ====================

  function performOccupationAction(npcId, actionKey) {
    if (!state) return;
    const npc = state.npcs.find(n => n.id === npcId && n.alive);
    if (!npc) return;
    const p = state.player;
    npc.met = true;
    if (npc.relation === "陌生") npc.relation = "初識";

    if (actionKey === "peddler_buy_gift") {
      if (state.resources.silver < 28) return emit("toast", { kind: "crimson", title: "銀兩不足", body: "平價購置艾草香囊需 28 兩。" });
      state.resources.silver -= 28;
      state.inventory.items.gift_sachet = (state.inventory.items.gift_sachet || 0) + 1;
      const monthStamp = state.date.year * 100 + state.date.month;
      const affNote = npc.occAffMonth !== monthStamp ? (npc.occAffMonth = monthStamp, npc.affinity = clamp(npc.affinity + 4, -100, 100), "，好感 +4") : "";
      addLog("player", `【貨郎採買】向 ${npc.name} 以 28 兩低價買得「艾草香囊」一枚${affNote}。`, [npc.name]);
      emit("toast", { kind: "jade", title: "平價購入香囊", body: "已收入行囊，可贈禮提升他人好感！" });
    } else if (actionKey === "peddler_buy_med") {
      if (state.resources.silver < 50) return emit("toast", { kind: "crimson", title: "銀兩不足", body: "平價購置傷藥需 50 兩。" });
      state.resources.silver -= 50;
      state.inventory.items.med_heal = (state.inventory.items.med_heal || 0) + 1;
      const monthStamp = state.date.year * 100 + state.date.month;
      if (npc.occAffMonth !== monthStamp) { npc.occAffMonth = monthStamp; npc.affinity = clamp(npc.affinity + 4, -100, 100); }
      addLog("player", `【貨郎採買】向 ${npc.name} 以 50 兩平價購得「金瘡玉露膏」。`, [npc.name]);
      emit("toast", { kind: "jade", title: "購入金瘡玉露膏", body: "省下 25 兩，已存入行囊。" });
    } else if (actionKey === "pawn_emergency") {
      const monthStamp = state.date.year * 100 + state.date.month;
      if (state.pawnUsedMonth === monthStamp || npc.occUsedThisMonth) {
        return emit("toast", { kind: "gold", title: "本月已典當周轉", body: "每月全府限典當救急一次，請下月再行周轉或另謀營生。" });
      }
      const hasRealAssets = (state.mansion.main_hall || 0) >= 1 || state.shops.length > 0 || state.farms.length > 0;
      const pawnYield = hasRealAssets ? 240 : 90;
      state.pawnUsedMonth = monthStamp;
      npc.occUsedThisMonth = true;
      state.resources.silver += pawnYield;
      state.resources.reputation = Math.max(0, state.resources.reputation - 8);
      p.gauges.cleanRep = clamp(p.gauges.cleanRep - 4, 0, 100);
      npc.affinity = clamp(npc.affinity + 4, -100, 100);
      addLog("player", `【當鋪救急】於 ${npc.name} 處典當${hasRealAssets ? "府中器皿家當" : "隨身舊物"}換得現銀 ${pawnYield} 兩應急（聲望 -8、清譽 -4）。`, [npc.name]);
      emit("toast", { kind: "gold", title: `典當換現 +${pawnYield} 兩`, body: hasRealAssets ? "暫解燃眉之急，聲望 -8！" : "祖宅尚空僅得薄銀 90 兩，聲望 -8！" });
    } else if (actionKey === "pawn_treasure") {
      const monthStamp = state.date.year * 100 + state.date.month;
      if (npc.pawnTreasureMonth === monthStamp) return emit("toast", { kind: "gold", title: "本月流當珍品已售罄", body: `${npc.name} 當鋪本月的流當孤品已被你淘走，請下月再來撿漏。` });
      if (state.resources.silver < 160) return emit("toast", { kind: "crimson", title: "銀兩不足", body: "淘購落魄世家流當珍品需 160 兩。" });
      state.resources.silver -= 160;
      npc.pawnTreasureMonth = monthStamp;
      const pool = ["book_intrigue", "book_analects", "book_artofwar", "gift_jade", "gift_sword"];
      const gotId = pick(pool);
      const it = ITEM_CATALOG.find(x => x.id === gotId);
      state.inventory.items[gotId] = (state.inventory.items[gotId] || 0) + 1;
      npc.affinity = clamp(npc.affinity + 6, -100, 100);
      addLog("player", `【當鋪淘寶】在 ${npc.name} 櫃上慧眼識珠，僅花 160 兩淘得流當珍品「${it.name}」！`, [npc.name]);
      emit("toast", { kind: "jade", title: `淘得珍品 · ${it.name}`, body: "已收入行囊，大賺一筆！" });
    } else if (actionKey === "broker_hire_servant") {
      const caps = getMansionCaps();
      if ((state.servants || 0) >= caps.maxServants) return emit("toast", { kind: "gold", title: "僕役已達上限", body: `目前正房等級最多容納 ${caps.maxServants} 名男僕，請先修繕擴建正房主宅。` });
      if (state.resources.silver < 120) return emit("toast", { kind: "crimson", title: "銀兩不足", body: "透過牙人僱傭男侍僕役需 120 兩。" });
      state.resources.silver -= 120;
      state.servants = (state.servants || 0) + 1;
      npc.affinity = clamp(npc.affinity + 5, -100, 100);
      addLog("player", `【牙行置僕】經 ${npc.name} 牽線僱得精幹男僕一名（現有僕役 ${state.servants}/${caps.maxServants} 名，每月助益健康與心情）。`, [npc.name]);
      emit("toast", { kind: "jade", title: "添置府邸僕役", body: `現有僕役 ${state.servants}/${caps.maxServants} 名！` });
    } else if (actionKey === "broker_hire_guard") {
      const caps = getMansionCaps();
      if ((state.guards || 0) >= caps.maxGuards) return emit("toast", { kind: "gold", title: "護院已達上限", body: `目前塢堡圍牆等級最多容納 ${caps.maxGuards} 名護院，請先升級塢堡圍牆。` });
      if (state.resources.silver < 160) return emit("toast", { kind: "crimson", title: "銀兩不足", body: "僱傭府邸護院需 160 兩。" });
      state.resources.silver -= 160;
      state.guards = (state.guards || 0) + 1;
      npc.affinity = clamp(npc.affinity + 5, -100, 100);
      addLog("player", `【牙行僱衛】透過 ${npc.name} 聘得身手矯健之護院一名（現有護院 ${state.guards}/${caps.maxGuards} 名，決鬥戰力永久 +5）。`, [npc.name]);
      emit("toast", { kind: "jade", title: "添置府邸護院", body: `現有護院 ${state.guards}/${caps.maxGuards} 名，安全與戰力大增！` });
    } else if (actionKey === "grain_wholesale") {
      const era = getDynastyEra();
      const grainCost = Math.round(70 * (era.grainPriceMult || 1.0));
      if (state.resources.silver < grainCost) return emit("toast", { kind: "crimson", title: "銀兩不足", body: `受「${era.name}」政局米價影響，批發採購 55 擔米糧需 ${grainCost} 兩。` });
      state.resources.silver -= grainCost;
      state.resources.grain += 55;
      const monthStamp = state.date.year * 100 + state.date.month;
      if (npc.occAffMonth !== monthStamp) { npc.occAffMonth = monthStamp; npc.affinity = clamp(npc.affinity + 5, -100, 100); }
      addLog("player", `【糧行批發】向 ${npc.name} 按「${era.name}」時價 ${grainCost} 兩囤得米糧 55 擔，亂世無憂！`, [npc.name]);
      emit("toast", { kind: "jade", title: "糧草 +55", body: `批發價 ${grainCost} 兩囤糧成功！` });
    } else if (actionKey === "grain_tip") {
      if (p.stamina < 10) return emit("toast", { kind: "crimson", title: "體力不足", body: "赴茶館請掌櫃吃茶打聽行市需 10 點體力。" });
      if (state.resources.silver < 40) return emit("toast", { kind: "crimson", title: "銀兩不足", body: "請掌櫃吃茶打聽行市內幕需 40 兩。" });
      p.stamina = clamp(p.stamina - 10, 0, 100);
      state.resources.silver -= 40;
      p.stats.com = clamp(p.stats.com + 2, 1, 100);
      npc.affinity = clamp(npc.affinity + 6, -100, 100);
      const cheap = TRADE_GOODS.find(g => state.marketPrices[g.id]?.trend === "暴跌") || TRADE_GOODS[0];
      const hot = TRADE_GOODS.find(g => state.marketPrices[g.id]?.trend === "暴漲") || TRADE_GOODS[1];
      addLog("player", `【商道內幕】${npc.name} 悄悄透露：眼下「${cheap.name}」價低最宜吃進，「${hot.name}」正值高點宜速拋售（商才 +2）。`, [npc.name]);
      emit("toast", { kind: "gold", title: "獲得行市內幕", body: `低買「${cheap.name}」、高賣「${hot.name}」，商才 +2！` });
    } else if (actionKey === "story_gossip") {
      if (p.stamina < 10) return emit("toast", { kind: "crimson", title: "體力不足", body: "久坐茶肆聽書打探需 10 點體力。" });
      if (state.resources.silver < 35) return emit("toast", { kind: "crimson", title: "銀兩不足", body: "打賞茶水錢打探八卦需 35 兩。" });
      p.stamina = clamp(p.stamina - 10, 0, 100);
      state.resources.silver -= 35;
      npc.affinity = clamp(npc.affinity + 6, -100, 100);
      if (!state.revenge.resolved && Math.random() < 0.55) {
        gainRevengeClue(1, `在茶館打賞 ${npc.name} 後，從其評書閒談裡聽出黑風寨藏匿線索`);
      } else {
        const unmet = state.npcs.filter(n => n.alive && !n.met && n.featured && !(n.clanId === "clan_bandit" && !state.revenge.resolved) && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩");
        if (unmet.length) {
          const intro = pick(unmet);
          intro.met = true;
          if (intro.relation === "陌生") intro.relation = "初識";
          addLog("romance", `【茶館風聞】${npc.name} 引薦之下得知「${intro.name}（${OCCUPATION_CATALOG[intro.occId]?.name || "名士"}）」的行蹤並順道結識！`, [npc.name, intro.name]);
          emit("toast", { kind: "plum", title: `打聽到名士 · ${intro.name}`, body: "已記錄結識，可前往關注！" });
        } else {
          p.stats.sch = clamp(p.stats.sch + 2, 1, 100);
          addLog("player", `【市井情報】聽 ${npc.name} 暢談朝野秘辛，計謀 +2。`, [npc.name]);
        }
      }
    } else if (actionKey === "match_list") {
      if (state.modeId === "pure_love" && state.npcs.some(n => n.alive && n.isSpouse)) {
        return emit("toast", { kind: "plum", title: "純愛專情無須索冊", body: "「一生一世一雙人」模式下既已迎立正室，無須再向媒官索取適婚名流名冊！" });
      }
      const eligiblePool = state.npcs.filter(n =>
        n.alive && !n.met && !n.isSpouse && !n.isSideConsort && !n.marriedToChildId
        && !n.isPriorGenElder && n.relation !== "先代長輩"
        && n.clanId !== "clan_bandit" && n.stats.cha >= 75
      );
      if (!eligiblePool.length) return emit("toast", { kind: "gold", title: "適婚俊彥皆已相識", body: "城中符合條件的高魅力適婚名流皆已結識，無須再破費索冊。" });
      if (state.resources.silver < 45) return emit("toast", { kind: "crimson", title: "銀兩不足", body: "向媒官索取適婚名流名冊需 45 兩。" });
      state.resources.silver -= 45;
      npc.affinity = clamp(npc.affinity + 6, -100, 100);
      const cands = pickUnique(eligiblePool, 2);
      cands.forEach(c => {
        c.met = true;
        if (c.relation === "陌生") c.relation = "媒薦";
        const fc = state.npcs.filter(x => x.followed && x.alive).length;
        if (fc < state.settings.followCap) c.followed = true;
      });
      const names = cands.map(c => c.name);
      addLog("romance", `【紅線名冊】媒官 ${npc.name} 替你引薦了兩位佳公子：${names.join("、")}，皆已納入關注清單！`, [npc.name, ...names]);
      emit("toast", { kind: "plum", title: "媒官牽線成功", body: `已結識並關注：${names.join("、") || "無更多陌生高門"}` });
    } else if (actionKey === "match_discount") {
      if (state.modeId === "pure_love" && state.npcs.some(n => n.alive && n.isSpouse)) {
        return emit("toast", { kind: "plum", title: "純愛專情無須託媒", body: "「一生一世一雙人」模式下既已迎立正室，無須再破費購置紅線七折契書！" });
      }
      if (state.matchmakerDiscount) return emit("toast", { kind: "gold", title: "紅線優惠已在身", body: "你已握有媒官紅線七折契書，待下次提親或納側使用後再託媒即可。" });
      if (state.resources.silver < 80) return emit("toast", { kind: "crimson", title: "銀兩不足", body: "託媒說合潤筆銀需 80 兩。" });
      state.resources.silver -= 80;
      state.matchmakerDiscount = true;
      npc.affinity = clamp(npc.affinity + 8, -100, 100);
      addLog("romance", `【媒官說合】${npc.name} 收下紅封欣然作保：下次提親或納側好感門檻立減 15、聘禮享七折優惠！`, [npc.name]);
      emit("toast", { kind: "plum", title: "紅線優惠已啟用", body: "下次提親門檻 -15、聘禮七折！" });
    } else if (actionKey === "beggar_alms") {
      if (npc.occUsedThisMonth) return emit("toast", { kind: "gold", title: "本月已施捨濟貧", body: `本月已接濟過 ${npc.name}，待下月再行善結緣吧。` });
      if (p.stamina < 5) return emit("toast", { kind: "crimson", title: "體力不足", body: "街頭訪貧施捨需消耗 5 點體力。" });
      if (state.resources.silver < 25) return emit("toast", { kind: "crimson", title: "銀兩不足", body: "施捨碎銀需 25 兩。" });
      state.resources.silver -= 25;
      p.stamina = clamp(p.stamina - 5, 0, 100);
      npc.occUsedThisMonth = true;
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 4, 0, 100);
      npc.affinity = clamp(npc.affinity + 10, -100, 100);
      const r = Math.random();
      if (r < 0.22) {
        p.stats.lit = clamp(p.stats.lit + 3, 1, 100);
        p.stats.mar = clamp(p.stats.mar + 4, 1, 100);
        p.stats.sch = clamp(p.stats.sch + 3, 1, 100);
        addLog("player", `【隱世高人奇遇】施捨 ${npc.name} 竟觸動隱世高人真傳！對方指點心法武略，文才 +3、武藝 +4、計謀 +3！`, [npc.name]);
        emit("toast", { kind: "gold", title: "觸發隱世高人傳功！", body: "文才 +3 · 武藝 +4 · 計謀 +3！" });
      } else if (r < 0.65) {
        state.treasureFragments = (state.treasureFragments || 0) + 1;
        addLog("player", `【意外藏寶】${npc.name} 感激涕零，塞給你一張古舊「藏寶圖殘片」（累計 ${state.treasureFragments}/3 片）！`, [npc.name]);
        emit("toast", { kind: "gold", title: `獲藏寶圖殘片 (${state.treasureFragments}/3)`, body: "集滿 3 片即可尋寶得厚銀與秘器！" });
      } else if (!state.revenge.resolved) {
        gainRevengeClue(1, `施捨街頭丐客 ${npc.name} 後，對方暗中告知曾目擊黑風寨運贓路線`);
      } else {
        state.resources.reputation += 25;
        addLog("player", `【樂善好施】施捨濟貧贏得滿街稱頌（聲望 +25）。`, [npc.name]);
      }
    } else if (actionKey === "beggar_dig") {
      const monthStamp = state.date.year * 100 + state.date.month;
      if (state.treasureDigMonth === monthStamp) return emit("toast", { kind: "gold", title: "本月已出山掘寶", body: "荒山尋幽極耗人力，每月限掘寶一次，請待下月再行出發。" });
      if ((state.treasureFragments || 0) < 3) return emit("toast", { kind: "crimson", title: "殘片不足", body: "需集滿 3 片藏寶圖殘片方可尋幽掘寶。" });
      if (p.stamina < 15) return emit("toast", { kind: "crimson", title: "體力不足", body: "依圖尋山掘寶需消耗 15 點體力。" });
      p.stamina = clamp(p.stamina - 15, 0, 100);
      state.treasureDigMonth = monthStamp;
      state.treasureFragments -= 3;
      const missingRelics = ITEM_CATALOG.filter(i => i.type === "relic" && !state.inventory.relics.includes(i.id));
      const silverYield = missingRelics.length ? 720 : 920;
      state.resources.silver += silverYield;
      state.resources.reputation += 80;
      let relicMsg = "";
      if (missingRelics.length) {
        const rr = pick(missingRelics);
        state.inventory.relics.push(rr.id);
        relicMsg = `與秘寶「${rr.name}」`;
      }
      addLog("player", `【古墓掘寶】依三張藏寶圖殘片於荒山古洞掘出前朝遺銀 ${silverYield} 兩${relicMsg}，聲望 +80！`);
      emit("toast", { kind: "gold", title: `掘寶成功！+${silverYield} 兩`, body: `另獲聲望 +80 ${relicMsg}` });
    } else if (actionKey === "healer_cure") {
      if (p.health >= 98 && (p.gauges.injury || 0) <= 0 && (!p.pregnancy || p.pregnancy.fetalHealth >= 95)) {
        return emit("toast", { kind: "jade", title: "氣血康泰", body: "你目前身體康健且無傷病，無須破費求診施針。" });
      }
      if (state.resources.silver < 60) return emit("toast", { kind: "crimson", title: "診金不足", body: "請郎中／道士診治調理需 60 兩。" });
      state.resources.silver -= 60;
      p.health = 100;
      p.gauges.injury = 0;
      p.mood = clamp(p.mood + 12, 0, 100);
      if (p.pregnancy) p.pregnancy.fetalHealth = clamp(p.pregnancy.fetalHealth + 35, 0, 100);
      npc.affinity = clamp(npc.affinity + 6, -100, 100);
      addLog("player", `【岐黃妙手】得 ${npc.name} 施針開方，渾身舊傷痊癒、健康回滿${p.pregnancy ? "且腹中胎象大安" : ""}！`, [npc.name]);
      emit("toast", { kind: "jade", title: "妙手回春", body: "健康全滿、傷病盡除！" });
    } else if (actionKey === "healer_fertility") {
      if (state.resources.silver < 190) return emit("toast", { kind: "crimson", title: "銀兩不足", body: "特價求購秘製麒麟送子湯需 190 兩。" });
      state.resources.silver -= 190;
      state.inventory.items.med_fertility = (state.inventory.items.med_fertility || 0) + 1;
      const monthStamp = state.date.year * 100 + state.date.month;
      if (npc.occAffMonth !== monthStamp) { npc.occAffMonth = monthStamp; npc.affinity = clamp(npc.affinity + 6, -100, 100); }
      addLog("romance", `【秘方求藥】向 ${npc.name} 求得秘製「麒麟送子湯」，歡好前服用可令受孕機率 +25%！`, [npc.name]);
      emit("toast", { kind: "plum", title: "購得麒麟送子湯", body: "已存入行囊，暖閣歡好時可勾選服用！" });
    } else if (actionKey === "healer_contraceptive") {
      if (state.resources.silver < 65) return emit("toast", { kind: "crimson", title: "銀兩不足", body: "特價求購秘製玉露避子湯需 65 兩。" });
      state.resources.silver -= 65;
      state.inventory.items.med_contraceptive = (state.inventory.items.med_contraceptive || 0) + 1;
      const monthStamp = state.date.year * 100 + state.date.month;
      if (npc.occAffMonth !== monthStamp) { npc.occAffMonth = monthStamp; npc.affinity = clamp(npc.affinity + 5, -100, 100); }
      addLog("player", `【秘方求藥】向 ${npc.name} 以特價 65 兩購得「玉露避子湯」，暖閣歡好時可勾選服用令當次受孕率降至 0%！`, [npc.name]);
      emit("toast", { kind: "jade", title: "購得玉露避子湯", body: "已存入行囊，可防婚前／外室意外受孕！" });
    } else if (actionKey === "healer_longevity") {
      if (state.resources.silver < 520) return emit("toast", { kind: "crimson", title: "銀兩不足", body: "求購道門龜齡延壽丹需 520 兩。" });
      state.resources.silver -= 520;
      state.inventory.items.med_longevity = (state.inventory.items.med_longevity || 0) + 1;
      const monthStamp = state.date.year * 100 + state.date.month;
      if (npc.occAffMonth !== monthStamp) { npc.occAffMonth = monthStamp; npc.affinity = clamp(npc.affinity + 8, -100, 100); }
      addLog("player", `【丹道延年】向 ${npc.name} 求得珍稀「龜齡延壽丹」（市價 680 兩）。`, [npc.name]);
      emit("toast", { kind: "jade", title: "購得龜齡延壽丹", body: "服用可延壽 12 年！" });
    } else if (actionKey === "healer_detox_gamble") {
      if ((state.gambleAddiction || 0) <= 0) return emit("toast", { kind: "jade", title: "心神清明", body: "你目前並無賭癮纏身，無須施針戒癮。" });
      const cost = calcOccCost(40, npc);
      if (state.resources.silver < cost) return emit("toast", { kind: "crimson", title: "診金不足", body: `清心針灸戒賭需 ${cost} 兩。` });
      state.resources.silver -= cost;
      state.gambleAddiction = 0;
      p.gauges.composure = clamp(p.gauges.composure + 15, 0, 100);
      npc.affinity = clamp(npc.affinity + 6, -100, 100);
      addLog("player", `【清心戒癮】得 ${npc.name} 施展清心安神針法，徹底祛除賭坊心魔（賭癮歸零、定力 +15）！`, [npc.name]);
      emit("toast", { kind: "jade", title: "徹底戒除賭癮", body: "心神清明，再不受賭坊心魔所困！" });
    } else if (actionKey === "diviner_child") {
      const youngKids = state.children.filter(c => c.alive && c.age < 15 && !c.divinedThisYear);
      if (!youngKids.length) return emit("toast", { kind: "gold", title: "今年已批命或無幼子", body: "族中幼子每年限批命開竅一次，請待來年或添丁後再延請名師。" });
      if (state.resources.silver < 100) return emit("toast", { kind: "crimson", title: "卦金不足", body: "為新生兒批命開竅需 100 兩。" });
      state.resources.silver -= 100;
      youngKids.forEach(c => {
        c.divinedThisYear = true;
        ["lit", "mar", "com", "art", "sch", "cha", "luc"].forEach(k => { c.stats[k] = clamp(c.stats[k] + 4, 1, 100); });
      });
      npc.affinity = clamp(npc.affinity + 8, -100, 100);
      addLog("player", `【新生批命】延請風水名師 ${npc.name} 為族中 ${youngKids.length} 位幼子年度批命祈福，七維天資各 +4！`, [npc.name]);
      emit("toast", { kind: "gold", title: "批命開竅成功", body: `${youngKids.length} 位子嗣七維天資全面提升 +4！` });
    } else if (actionKey === "diviner_fengshui") {
      const caps = getMansionCaps();
      if ((state.fengshui || 0) >= caps.maxFengshui) return emit("toast", { kind: "gold", title: "龍脈已臻絕頂", body: `祖宅與祖墳風水已達最高 Lv.${caps.maxFengshui}，祥瑞覆蓋九州！` });
      const fsCost = getFengshuiCost();
      if (state.resources.silver < fsCost) return emit("toast", { kind: "crimson", title: "謝銀不足", body: `勘察升級至風水 Lv.${(state.fengshui || 0) + 1} 需 ${fsCost} 兩。` });
      state.resources.silver -= fsCost;
      state.fengshui = (state.fengshui || 0) + 1;
      p.stats.luc = clamp(p.stats.luc + 2, 1, 100);
      state.resources.reputation += 40;
      npc.affinity = clamp(npc.affinity + 8, -100, 100);
      addLog("player", `【堪輿龍脈】${npc.name} 親赴祖宅與祖墳點穴改運，家族風水氣運升至 Lv.${state.fengshui}/${caps.maxFengshui}（每月額外增聲望 +12、幸運 +2）！`, [npc.name]);
      emit("toast", { kind: "gold", title: `風水氣運 Lv.${state.fengshui}`, body: "祖宅福澤綿延，幸運 +2、聲望 +40！" });
    } else if (actionKey === "gamble_small" || actionKey === "gamble_big") {
      const monthStamp = state.date.year * 100 + state.date.month;
      if (state.gambleMonthStamp !== monthStamp) { state.gambleMonthStamp = monthStamp; state.gambleCountMonth = 0; }
      if ((state.gambleCountMonth || 0) >= 3) return emit("toast", { kind: "gold", title: "本月賭局已歇", body: "賭坊每月限押注三局，久賭必輸，請待下月或專心正業。" });
      const bet = actionKey === "gamble_big" ? 300 : 100;
      if (p.stamina < 5) return emit("toast", { kind: "crimson", title: "體力不足", body: "上桌博弈需消耗 5 點體力。" });
      if (state.resources.silver < bet) return emit("toast", { kind: "crimson", title: "賭本不足", body: `此局押注需 ${bet} 兩白銀。` });
      p.stamina = clamp(p.stamina - 5, 0, 100);
      state.resources.silver -= bet;
      state.gambleCountMonth += 1;
      const addictGain = (p.gauges.composure || 50) >= 80 ? 8 : 12;
      state.gambleAddiction = clamp((state.gambleAddiction || 0) + addictGain, 0, 100);
      if (npc.occAffMonth !== monthStamp) { npc.occAffMonth = monthStamp; npc.affinity = clamp(npc.affinity + 5, -100, 100); }
      const winProb = clamp(32 + p.stats.luc * 0.14 + p.stats.sch * 0.05 - (state.gambleAddiction >= 35 ? 12 : 0), 18, 48);
      if (Math.random() * 100 < winProb) {
        const prize = bet * 2;
        state.resources.silver += prize;
        p.mood = clamp(p.mood + 10, 0, 100);
        addLog("player", `【賭坊大捷】在 ${npc.name} 坐莊的賭桌押中豹子，贏得 ${prize} 兩（淨賺 ${prize - bet} 兩；本月第 ${state.gambleCountMonth}/3 局，當前賭癮 ${state.gambleAddiction}%）！`, [npc.name]);
        emit("toast", { kind: "gold", title: `手氣絕佳！贏得 ${prize} 兩`, body: state.gambleAddiction >= 40 ? "警示：賭癮已深，切莫流連敗家！" : "見好就收最為上策！" });
      } else {
        p.mood = clamp(p.mood - 12, 0, 100);
        if (state.gambleAddiction >= 40) {
          p.gauges.cleanRep = clamp(p.gauges.cleanRep - 8, 0, 100);
          state.resources.reputation = Math.max(0, state.resources.reputation - 15);
        }
        addLog("alert", `【賭坊失利】於 ${npc.name} 處押注 ${bet} 兩輸個精光（本月第 ${state.gambleCountMonth}/3 局，當前賭癮 ${state.gambleAddiction}%，心情 -12）！`, [npc.name]);
        emit("toast", { kind: "crimson", title: `輸去 ${bet} 兩`, body: state.gambleAddiction >= 40 ? "染上賭癮遭市井非議，清譽與聲望受損！" : "十賭九輸，慎之戒之。" });
      }
    } else if (actionKey === "courtesan_music") {
      if (npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩") {
        return emit("toast", { kind: "crimson", title: "尊禮守序", body: `${npc.name} 乃家族長輩或姻親，不可於風月場包場戲樂！` });
      }
      if (npc.isSpouse || npc.isSideConsort) {
        return emit("toast", { kind: "plum", title: "佳人已在府中", body: `${npc.name} 已脫籍入府為自家正側室，無須再去松竹館花銀包場點曲！` });
      }
      if (state.modeId === "pure_love") {
        const mainSp = state.npcs.find(n => n.alive && n.isSpouse);
        if (mainSp && mainSp.id !== npc.id) {
          return emit("toast", { kind: "plum", title: "純愛專情誓約", body: `「一生一世一雙人」模式下既已迎立正室「${mainSp.name}」，當專情相守不赴松竹館包場點曲！` });
        }
      }
      if (p.stamina < 10) return emit("toast", { kind: "crimson", title: "體力不足", body: "赴松竹館聽曲飲宴需 10 點體力。" });
      if (state.resources.silver < 90) return emit("toast", { kind: "crimson", title: "纏頭銀不足", body: "於松竹館包場點曲需 90 兩。" });
      p.stamina = clamp(p.stamina - 10, 0, 100);
      state.resources.silver -= 90;
      npc.affinity = clamp(npc.affinity + 14, -100, 100);
      npc.desire = clamp(npc.desire + 12, 0, 100);
      p.gauges.lust = clamp((p.gauges.lust || 10) + 10, 0, 100);
      p.stats.art = clamp(p.stats.art + 2, 1, 100);
      p.mood = clamp(p.mood + 18 + (hasTrait(p, "貪戀美色") ? 8 : 0), 0, 100);
      const noble = pick(state.npcs.filter(n => n.alive && !n.met && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩" && (n.occId === "occ_noble" || n.occId === "occ_official")));
      let extra = "";
      if (noble) {
        noble.met = true;
        if (noble.relation === "陌生") noble.relation = "初識";
        extra = `，席間順道結識了同來聽曲的權貴「${noble.name}」`;
      }
      addLog("romance", `【松竹雅宴】擲銀九十兩包場聽 ${npc.name} 撫琴清唱，絲竹醉人（好感 +14、藝才 +2、心情 +18）${extra}！`, noble ? [npc.name, noble.name] : [npc.name]);
      emit("toast", { kind: "plum", title: `與 ${npc.name} 聽曲飲宴`, body: `好感 +14 · 心情 +18${extra}` });
    } else if (actionKey === "courtesan_redeem") {
      if (npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩") return emit("toast", { kind: "crimson", title: "家倫禮法禁忌", body: `${npc.name} 乃家族長輩或姻親，不可逾禮贖身納室！` });
      if (npc.isSpouse || npc.isSideConsort) return emit("toast", { kind: "gold", title: "已在府中", body: `${npc.name} 已是府中之人。` });
      if (npc.affinity < 55) return emit("toast", { kind: "crimson", title: "情分未足", body: `為花魁贖身需好感達 55 以上（當前 ${npc.affinity}）。` });
      if (state.resources.silver < 380) return emit("toast", { kind: "crimson", title: "贖身銀不足", body: "替花魁脫籍贖身需 380 兩白銀。" });
      const hasMain = state.npcs.some(n => n.isSpouse && n.alive);
      if (state.modeId === "pure_love" && hasMain) return emit("toast", { kind: "crimson", title: "純愛模式限制", body: "純愛模式下已有正室，無法納側。" });
      state.resources.silver -= 380;
      const wasSwornRedeem = !!npc.isSwornBrother;
      if (wasSwornRedeem) npc.isSwornBrother = false;
      const chRedeem = evaluateMarriageChastity(npc, !hasMain);
      npc.marriedWithPureBottom = (chRedeem.status === "pure");
      if (!hasMain) { npc.isSpouse = true; npc.relation = "正室"; }
      else { npc.isSideConsort = true; npc.relation = "側君"; }
      npc.marriedYear = state.date.year;
      npc.marriedMonth = state.date.month;
      npc.marriedDay = state.date.day;
      npc.followed = true;
      npc.prefId = state.homePrefId;
      npc.betrothalRites = [];
      npc.affinity = clamp(npc.affinity + 25 + (chRedeem.status === "premarital_same" ? 6 : 0), -100, 100);
      let redeemNote = "";
      const sharedOutKids = state.children.filter(c => c.alive && c.birthStatus === "外室子" && ((c.fatherName === npc.name && c.carrierName === p.name) || (c.carrierName === npc.name && c.fatherName === p.name)));
      if (sharedOutKids.length) {
        const newSt = !hasMain ? "嫡子" : "庶子";
        sharedOutKids.forEach(c => {
          c.birthStatus = newSt;
          syncGenealogyNode(c);
        });
        if (newSt === "嫡子") unlockAchievement("ach_legitimate_heir");
        redeemNote += `【名分歸正】所育子嗣「${sharedOutKids.map(x => x.name).join("、")}」亦隨即改錄玉牒為${newSt}！`;
      }
      if (wasSwornRedeem) {
        p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100);
        npc.synergy = clamp((npc.synergy || 0) + 12, 0, 100);
        state.resources.reputation += 25;
        unlockAchievement("ach_sworn_marriage");
        redeemNote += "昔日金蘭結義終成琴瑟連理（和睦 +10、默契 +12、聲望 +25）！";
      }
      if (chRedeem.status === "pure") {
        state.resources.reputation += 30;
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 6, 0, 100);
        redeemNote += `受方「${chRedeem.receiverName}」難得尚守松竹清倌完璧處子，滿城交口稱讚（聲望 +30、清譽 +6、和睦 +6）！`;
      } else if (chRedeem.status === "broken_other") {
        p.gauges.cleanRep = clamp(p.gauges.cleanRep - 4, 0, 100);
        redeemNote += "坊間雖有幾句風月非議（清譽 -4），你仍力排眾議護其周全。";
      }
      addLog("romance", `【千金贖身】豪擲三百八十兩替絕色花魁 ${npc.name} 贖身脫籍，八抬軟轎迎入府中成為${npc.relation}！佳人含淚傾心，好感 +25！${redeemNote}`, [npc.name]);
      unlockAchievement("ach_first_love");
      checkAchievements();
      emit("toast", { kind: "plum", title: `為 ${npc.name} 贖身成功`, body: `已迎入府中成為${npc.relation}！` });
    } else if (actionKey === "thug_intimidate") {
      if (npc.occUsedThisMonth) return emit("toast", { kind: "gold", title: "本月已震懾", body: `${npc.name} 本月已被你教訓得老實收斂，待下月再巡查。` });
      if (p.stamina < 12) return emit("toast", { kind: "crimson", title: "體力不足", body: "街頭動武震懾地痞需 12 點體力。" });
      p.stamina = clamp(p.stamina - 12, 0, 100);
      npc.occUsedThisMonth = true;
      const prob = clamp(Math.round(40 + p.stats.mar * 0.55 + (state.guards || 0) * 6), 30, 95);
      if (Math.random() * 100 < prob) {
        state.resources.silver += 90;
        state.resources.reputation += 25;
        if (!state.revenge.resolved && Math.random() < 0.45) gainRevengeClue(1, `震懾地痞眼線 ${npc.name} 逼出黑風寨暗樁線索`);
        addLog("player", `【威懾宵小】當街出手制伏挑釁的 ${npc.name}（勝算 ${prob}%），奪回勒索銀 90 兩、聲望 +25！`, [npc.name]);
        emit("toast", { kind: "jade", title: "震懾成功", body: "聲望 +25 · 奪銀 +90 兩！" });
      } else {
        p.health = clamp(p.health - 10, 10, 100);
        state.resources.reputation = Math.max(0, state.resources.reputation - 10);
        addLog("alert", `【街頭失利】與地痞 ${npc.name} 纏鬥時反遭暗算（健康 -10、聲望 -10）。`, [npc.name]);
        emit("toast", { kind: "crimson", title: "交手受挫", body: "健康 -10 · 聲望 -10" });
      }
    } else if (actionKey === "thug_bribe") {
      if (npc.occUsedThisMonth) return emit("toast", { kind: "gold", title: "本月已收買此眼線", body: `本月已向 ${npc.name} 買通暗報，待下月其再探得新風聲吧。` });
      if (p.stamina < 10) return emit("toast", { kind: "crimson", title: "體力不足", body: "暗巷接頭收買眼線需 10 點體力。" });
      if (state.resources.silver < 70) return emit("toast", { kind: "crimson", title: "銀兩不足", body: "暗中收買山賊眼線需 70 兩。" });
      p.stamina = clamp(p.stamina - 10, 0, 100);
      state.resources.silver -= 70;
      npc.occUsedThisMonth = true;
      npc.affinity = clamp(npc.affinity + 12, -100, 100);
      p.stats.sch = clamp(p.stats.sch + 2, 1, 100);
      if (!state.revenge.resolved) gainRevengeClue(1, `重金收買眼線 ${npc.name}，買通黑風寨內部暗報`);
      else addLog("player", `【收買眼線】以 70 兩收買 ${npc.name} 為己所用（好感 +12、計謀 +2）。`, [npc.name]);
      emit("toast", { kind: "gold", title: "收買眼線成功", body: "計謀 +2，並獲得暗線情報！" });
    } else if (actionKey === "official_discuss") {
      if (npc.occUsedThisMonth) return emit("toast", { kind: "gold", title: "本月已請益朝政", body: `本月已向 ${npc.name} 請益過朝堂政務，待下月再登門拜會。` });
      if (p.stamina < 10) return emit("toast", { kind: "crimson", title: "體力不足", body: "登門請益朝政需消耗 10 點體力。" });
      if (state.resources.silver < 30) return emit("toast", { kind: "crimson", title: "茶禮銀不足", body: "備茶點登門請益朝政需 30 兩。" });
      state.resources.silver -= 30;
      p.stamina = clamp(p.stamina - 10, 0, 100);
      npc.occUsedThisMonth = true;
      const seniorBonus = (npc.rank || 0) > (p.officialRank || 0) ? 12 : 0;
      const meritGain = 25 + seniorBonus;
      p.officialMerit += meritGain;
      p.stats.lit = clamp(p.stats.lit + 1, 1, 100);
      p.stats.sch = clamp(p.stats.sch + 1, 1, 100);
      npc.affinity = clamp(npc.affinity + 8, -100, 100);
      addLog("player", `【朝堂請益】備茶禮 30 兩登門向朝官「${npc.name}」討教律令政務，獲益匪淺（政績 +${meritGain}${seniorBonus ? "含高階提點+12" : ""}、文才 +1、計謀 +1、好感 +8）！`, [npc.name]);
      emit("toast", { kind: "jade", title: `請益朝政 · ${npc.name}`, body: `政績 +${meritGain} · 文才 +1 · 計謀 +1 · 好感 +8` });
    } else if (actionKey === "official_clear_name") {
      if (npc.occUsedThisMonth) return emit("toast", { kind: "gold", title: "本月已託請周旋", body: `本月已勞煩 ${npc.name} 辦過朝務，待下月再相託。` });
      if (npc.affinity < 40) return emit("toast", { kind: "crimson", title: "交情未深", body: `託請 ${npc.name} 在朝堂替家族美言消忌須好感達 40 以上（當前 ${npc.affinity}）。` });
      if (p.stamina < 10) return emit("toast", { kind: "crimson", title: "體力不足", body: "登門疏通朝堂人脈需 10 點體力。" });
      if (state.resources.silver < 75) return emit("toast", { kind: "crimson", title: "禮銀不足", body: "託請同僚美言疏通需備禮銀 75 兩。" });
      state.resources.silver -= 75;
      p.stamina = clamp(p.stamina - 10, 0, 100);
      npc.occUsedThisMonth = true;
      p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 12);
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100);
      state.resources.reputation += 25;
      npc.affinity = clamp(npc.affinity + 6, -100, 100);
      addLog("player", `【朝堂美言疏通】託請朝官「${npc.name}」於金殿內外替${state.clanName}澄清流言並美言舉譽（朝廷忌憚 -12、清譽 +6、聲望 +25、好感 +6）！`, [npc.name]);
      emit("toast", { kind: "gold", title: "朝堂忌憚大減", body: "忌憚 -12 · 清譽 +6 · 聲望 +25！" });
    } else if (actionKey === "general_drill") {
      if (npc.occUsedThisMonth) return emit("toast", { kind: "gold", title: "本月已請教兵略", body: `本月已向將軍 ${npc.name} 請教過行軍兵法，待下月再約校場。` });
      if (p.stamina < 10) return emit("toast", { kind: "crimson", title: "體力不足", body: "赴軍營請教兵略需 10 點體力。" });
      if (state.resources.silver < 35) return emit("toast", { kind: "crimson", title: "犒酒銀不足", body: "攜好酒赴軍營討教兵法需 35 兩。" });
      state.resources.silver -= 35;
      p.stamina = clamp(p.stamina - 10, 0, 100);
      npc.occUsedThisMonth = true;
      if (p.pregnancy) {
        p.stats.sch = clamp(p.stats.sch + 2, 1, 100);
      } else {
        p.stats.mar = clamp(p.stats.mar + 2, 1, 100);
      }
      p.militaryMerit += 22;
      state.fief.morale = clamp((state.fief.morale || 65) + 5, 10, 100);
      npc.affinity = clamp(npc.affinity + 8, -100, 100);
      addLog("player", `【軍營論兵】攜佳釀向將帥「${npc.name}」${p.pregnancy ? "於帳內沙盤推演兵法（孕期安穩、計謀 +2" : "於校場討教騎射陣略（武藝 +2"}、軍功 +22、私兵士氣 +5、好感 +8）！`, [npc.name]);
      emit("toast", { kind: "jade", title: `論兵受益 · ${npc.name}`, body: `${p.pregnancy ? "計謀 +2（沙盤保胎）" : "武藝 +2"} · 軍功 +22 · 士氣 +5` });
    } else if (actionKey === "general_escort") {
      if (npc.occUsedThisMonth) return emit("toast", { kind: "gold", title: "本月已商借軍牒", body: `本月已請 ${npc.name} 簽發過邊軍過所文牒，待下月再商借。` });
      if (npc.affinity < 35) return emit("toast", { kind: "crimson", title: "交情未足", body: `向將軍 ${npc.name} 商借邊軍過所護商須好感達 35 以上（當前 ${npc.affinity}）。` });
      if (p.stamina < 10) return emit("toast", { kind: "crimson", title: "體力不足", body: "安排邊軍路引護商需 10 點體力。" });
      if (state.resources.silver < 60) return emit("toast", { kind: "crimson", title: "勞軍銀不足", body: "打點軍牒與勞軍茶資需 60 兩。" });
      state.resources.silver -= 60;
      p.stamina = clamp(p.stamina - 10, 0, 100);
      npc.occUsedThisMonth = true;
      state.resources.silver += 105;
      state.resources.grain += 12;
      state.resources.reputation += 15;
      npc.affinity = clamp(npc.affinity + 6, -100, 100);
      addLog("player", `【邊軍過所護商】得將帥「${npc.name}」親簽路引護送商隊通行戰區，淨賺差價 +45 兩（實收 105 兩）、糧草 +12 擔、聲望 +15！`, [npc.name]);
      emit("toast", { kind: "gold", title: "邊軍護商大捷", body: "淨賺 +45 兩 · 糧草 +12 擔 · 聲望 +15！" });
    } else if (actionKey === "noble_salon") {
      if (npc.occUsedThisMonth) return emit("toast", { kind: "gold", title: "本月已赴雅集", body: `本月已與 ${npc.name} 共赴清流雅集，待下月再聚。` });
      if (p.stamina < 10) return emit("toast", { kind: "crimson", title: "體力不足", body: "赴名門詩畫雅集需 10 點體力。" });
      if (state.resources.silver < 30) return emit("toast", { kind: "crimson", title: "雅集分攤銀不足", body: "赴世家詩畫茶會需備筆墨茶資 30 兩。" });
      state.resources.silver -= 30;
      p.stamina = clamp(p.stamina - 10, 0, 100);
      npc.occUsedThisMonth = true;
      p.stats.art = clamp(p.stats.art + 2, 1, 100);
      p.mood = clamp(p.mood + 10, 0, 100);
      state.resources.reputation += 22;
      npc.affinity = clamp(npc.affinity + 8, -100, 100);
      const cl = state.clans.find(c => c.id === npc.clanId && c.id !== "clan_bandit");
      if (cl) cl.relation = clamp(cl.relation + 6, -100, 100);
      addLog("romance", `【世家清流雅集】應名門公子「${npc.name}」之邀品茗聯詩、揮毫賞畫（藝才 +2、聲望 +22、心情 +10、好感 +8${cl ? `、${cl.name}關係 +6` : ""}）！`, [npc.name]);
      emit("toast", { kind: "plum", title: `清流雅集 · ${npc.name}`, body: `藝才 +2 · 聲望 +22 · 好感 +8${cl ? ` · ${cl.name}+6` : ""}` });
    } else if (actionKey === "noble_co_invest") {
      if (npc.occUsedThisMonth) return emit("toast", { kind: "gold", title: "本月已合股聯營", body: `本月已與 ${npc.name} 運作過跨郡商單，待下月再聯營。` });
      if (npc.affinity < 45) return emit("toast", { kind: "crimson", title: "交情未深", body: `與名門公子 ${npc.name} 合股聯營商單須好感達 45 以上（當前 ${npc.affinity}）。` });
      if (p.stamina < 10) return emit("toast", { kind: "crimson", title: "體力不足", body: "洽談世家合股商單需 10 點體力。" });
      p.stamina = clamp(p.stamina - 10, 0, 100);
      npc.occUsedThisMonth = true;
      const profit = Math.round(75 + p.stats.com * 0.55 + (npc.stats.com || 50) * 0.2);
      state.resources.silver += profit;
      p.stats.com = clamp(p.stats.com + 1, 1, 100);
      npc.affinity = clamp(npc.affinity + 6, -100, 100);
      const cl = state.clans.find(c => c.id === npc.clanId && c.id !== "clan_bandit");
      if (cl) cl.relation = clamp(cl.relation + 5, -100, 100);
      addLog("player", `【世家合股聯營】與「${npc.name}」攜手調度跨郡特產，分得商單紅利 +${profit} 兩、商才 +1、好感 +6${cl ? `（${cl.name}關係 +5）` : ""}！`, [npc.name]);
      emit("toast", { kind: "gold", title: `合股紅利 +${profit} 兩`, body: `商才 +1 · 好感 +6${cl ? ` · ${cl.name}+5` : ""}` });
    } else if (actionKey === "bandit_clash") {
      startDuel({ mode: "combat", enemyName: `${npc.name}（山賊悍匪）`, enemyPower: Math.round(npc.stats.mar * 0.95 + 18) });
      return;
    }

    checkAchievements();
    emit("update", state);
  }

  function refreshMonthlyTasks() {
    if (!state) return;
    const p = state.player;
    const rank = p.officialRank;
    const baseReward = 70 + rank * 35;
    state.monthlyTasks = [
      { id: "task_tax", title: rank >= 1 ? "核查坊市稅冊" : "代書坊市契據", stat: "com", desc: "清理商鋪賬冊與牙行契文，檢驗商才與細心。", safeSilver: Math.round(baseReward * 0.75), safeMerit: 18 + rank * 4, riskSilver: Math.round(baseReward * 1.45), riskMerit: 36 + rank * 8, done: false },
      { id: "task_bandit", title: rank >= 4 ? "巡哨剿滅散匪" : "協防商隊護鏢", stat: "mar", desc: "沿官道清剿落單匪眾，有概率挖出黑風寨蹤跡。", safeSilver: Math.round(baseReward * 0.7), safeMerit: 20 + rank * 4, riskSilver: Math.round(baseReward * 1.5), riskMerit: 42 + rank * 9, clueChance: 0.35, done: false },
      { id: "task_law", title: rank >= 1 ? "審理田土爭訟" : "為鄉里撰寫訴狀", stat: "lit", desc: "援引律例平息豪強與農戶田契糾紛，贏得地方清譽。", safeSilver: Math.round(baseReward * 0.65), safeMerit: 22 + rank * 5, riskSilver: Math.round(baseReward * 1.3), riskMerit: 44 + rank * 9, done: false },
      { id: "task_banquet", title: "籌辦名士詩會", stat: "art", desc: "於茶肆戲台張羅絲竹詩會，結交郡中名門子弟。", safeSilver: Math.round(baseReward * 0.6), safeMerit: 16 + rank * 4, riskSilver: Math.round(baseReward * 1.35), riskMerit: 34 + rank * 8, done: false },
      { id: "task_intel", title: "暗查茶肆風聞", stat: "sch", desc: "混跡瓦肆茶樓蒐集朝堂派系與黑風寨情報。", safeSilver: Math.round(baseReward * 0.65), safeMerit: 20 + rank * 4, riskSilver: Math.round(baseReward * 1.4), riskMerit: 40 + rank * 8, clueChance: 0.5, done: false }
    ];
  }

  function doMonthlyTask(taskId, risky) {
    if (!state) return;
    const t = state.monthlyTasks.find(x => x.id === taskId);
    if (!t || t.done) return;
    const p = state.player;
    if (p.stamina < 15) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "請先歇息或服用佳釀恢復體力（需 15 體力）。" });
      return;
    }
    p.stamina = clamp(p.stamina - 15, 0, 100);
    t.done = true;

    const trend = getWorldTrend();
    const era = getDynastyEra();
    const shuraMult = (state.modeId === "shura" ? 1.4 : 1.0) * (trend.meritMult || 1.0);
    const statVal = p.stats[t.stat] || 40;
    const skillBonus = hasTrait(p, "權謀機變") ? 8 : 0;
    const prob = risky ? clamp(Math.round(45 + statVal * 0.45 + p.stats.luc * 0.12 + skillBonus - (state.modeId === "shura" ? 8 : 0)), 30, 95) : 100;
    const success = !risky || (Math.random() * 100 < prob);

    if (success) {
      const silverGain = Math.round((risky ? t.riskSilver : t.safeSilver) * shuraMult);
      const edictMeritMult = getImperialEdict().meritMult || 1.0;
      const meritMult = (hasTrait(p, "奇骨貫頂") ? 1.2 : 1.0) * (hasTrait(p, "權謀機變") ? 1.15 : 1.0) * (era.meritMult || 1.0) * edictMeritMult;
      const meritGain = Math.round((risky ? t.riskMerit : t.safeMerit) * shuraMult * meritMult);
      state.resources.silver += silverGain;
      state.resources.reputation += Math.round(meritGain * 0.65);
      p.officialMerit += meritGain;
      p.stats[t.stat] = clamp(p.stats[t.stat] + (risky ? 2 : 1), 1, 100);
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + (hasTrait(p, "愛財如命") ? 1 : 2), 0, 100);
      let extra = "";
      let metTaskNpc = null;
      if (risky && t.clueChance && Math.random() < t.clueChance && !state.revenge.resolved) {
        gainRevengeClue(1, `辦理「${t.title}」時順藤摸瓜查獲關鍵證據`);
        extra += "，並順手挖出一條滅門血仇線索！";
      }
      if (t.id === "task_banquet" && Math.random() < (risky ? 0.65 : 0.35)) {
        const guests = state.npcs.filter(n => n.alive && !n.met && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩" && (n.occId === "occ_noble" || n.occId === "occ_official"));
        if (guests.length) {
          metTaskNpc = pick(guests);
          metTaskNpc.met = true;
          if (metTaskNpc.relation === "陌生") metTaskNpc.relation = "初識";
          metTaskNpc.affinity = clamp(metTaskNpc.affinity + 10, -100, 100);
          if (state.npcs.filter(x => x.followed && x.alive).length < state.settings.followCap) metTaskNpc.followed = true;
          extra += `，席間並結識了名流「${metTaskNpc.name}」（好感 +10）！`;
        }
      }
      addLog("player", `【庶務圓滿】${risky ? "冒險立功" : "穩妥"}完成「${t.title}」，獲銀 ${silverGain} 兩、政績 +${meritGain}${extra}`, metTaskNpc ? [metTaskNpc.name] : []);
      emit("toast", { kind: "jade", title: `${t.title} · 圓滿完成`, body: `銀兩 +${silverGain} · 政績 +${meritGain}${extra}` });
    } else {
      p.health = clamp(p.health - 10, 5, 100);
      p.mood = clamp(p.mood - 8, 0, 100);
      let pregNote = "";
      if (t.id === "task_bandit" && p.pregnancy) {
        p.pregnancy.fetalHealth = clamp(p.pregnancy.fetalHealth - 6, 20, 100);
        pregNote = "（孕期涉險動武致胎象微動 -6）";
      }
      addLog("alert", `【差事受挫】冒險辦理「${t.title}」不慎失手，招來些許非議且耗損氣血（健康 -10、心情 -8）${pregNote}。`);
      emit("toast", { kind: "crimson", title: `${t.title} · 險中受挫`, body: `未能立功，健康 -10、心情 -8${pregNote}` });
    }
    checkAchievements();
    emit("update", state);
  }

  function gainRevengeClue(amount, reason) {
    if (!state || state.revenge.resolved) return;
    state.revenge.clues = Math.min(15, state.revenge.clues + amount);
    addLog("alert", `【血仇線索 +${amount}】${reason}（累計線索 ${state.revenge.clues}/15）。`);
    const shuraMult = state.modeId === "shura" ? 1.4 : 1.0;
    for (const act of REVENGE_ACTS) {
      // Act 5 (Final Vengeance) only unlocks upon defeating Blackwind Stronghold in finishDuel, never from clues alone
      if (act.act >= 5) continue;
      if (state.revenge.clues >= act.clueReq && state.revenge.act < act.act) {
        state.revenge.act = act.act;
        const rRep = Math.round(act.rewardRep * shuraMult);
        const rSil = Math.round(act.rewardSilver * shuraMult);
        state.resources.reputation += rRep;
        state.resources.silver += rSil;
        addLog("alert", `【宿命血仇進展 · ${act.title}】${act.summary}（聲望 +${rRep}、銀兩 +${rSil}）`);
        emit("toast", { kind: "gold", title: `血仇線索突破 · ${act.title}`, body: act.summary.slice(0, 48) + "……" });
      }
    }
    checkAchievements();
  }

  function refreshGazette() {
    if (!state) return;
    const hotGood = pick(TRADE_GOODS);
    const cheapGood = pick(TRADE_GOODS.filter(g => g.id !== hotGood.id));
    const trend = getWorldTrend();
    TRADE_GOODS.forEach(g => {
      const mp = state.marketPrices[g.id];
      mp.prevPrice = mp.price;
      let factor = 1 + (Math.random() * 2 - 1) * g.volatility * 0.65;
      if (g.id === hotGood.id) factor = 1.32 + Math.random() * 0.22;
      if (g.id === cheapGood.id) factor = 0.62 + Math.random() * 0.14;
      if (trend.priceBias && trend.priceBias[g.id]) factor *= trend.priceBias[g.id];
      mp.price = Math.max(15, Math.round(g.basePrice * factor));
      mp.trend = mp.price > mp.prevPrice * 1.08 ? "暴漲" : (mp.price < mp.prevPrice * 0.92 ? "暴跌" : "平穩");
    });

    const safeFeatured = state.npcs.filter(n => n.alive && n.featured && n.clanId !== "clan_bandit" && !n.isPriorGenElder && !n.marriedToChildId && n.relation !== "先代長輩");
    const featuredNpc = safeFeatured.length ? pick(safeFeatured) : pick(state.npcs.filter(n => n.alive && n.clanId !== "clan_bandit" && !n.isPriorGenElder && !n.marriedToChildId));
    const rebelPref = state.prefectures.find(p => !p.pacified) || state.prefectures[1];
    const era = getDynastyEra();
    state.gazette = {
      issue: `${era.name}第 ${state.date.year} 年 ${state.date.month} 月刊`,
      eraNotice: `${era.name}（${era.subtitle}）— ${era.effectText}`,
      headline: state.revenge.resolved
        ? `${state.clanName}冤案昭雪震動朝野，九州望族紛遣使致賀`
        : `${rebelPref.name}匪患與叛軍異動，朝廷懸賞有志世家募兵平叛`,
      marketTip: `本月行市風向：「${cheapGood.name}」因貨源積壓價格跌至 ${state.marketPrices[cheapGood.id].price} 兩，正是低價囤入良機；「${hotGood.name}」則飆升至 ${state.marketPrices[hotGood.id].price} 兩！`,
      socialLead: featuredNpc ? `名流軼聞：${OCCUPATION_CATALOG[featuredNpc.occId]?.name || "名士"}「${featuredNpc.name}」近來現身${PREFECTURES.find(p => p.id === featuredNpc.prefId)?.name || "京城"}，若遣人投帖拜會，頗易結緣。` : "",
      socialNpcId: featuredNpc ? featuredNpc.id : null,
      claimedIntro: false,
      claimedAd: false
    };
  }

  function meetNewStranger() {
    const p = state.player;
    const pref = state.prefectures.find(x => x.id === state.currentPrefId);
    const isSafeEncounter = n => n.alive && !n.met && !(n.clanId === "clan_bandit" && !state.revenge.resolved) && !n.isPriorGenElder && !n.marriedToChildId && n.relation !== "先代長輩";
    const localUnmet = state.npcs.filter(n => isSafeEncounter(n) && n.prefId === state.currentPrefId);
    const anyUnmet = state.npcs.filter(isSafeEncounter);
    const pool = localUnmet.length ? localUnmet : anyUnmet;
    if (!pool.length) {
      addLog("player", `【外出走訪】於${pref ? pref.name : "郡城"}茶肆小憩，感嘆九州名士多已相識。`);
      return;
    }
    const featPool = pool.filter(n => n.featured);
    const target = (featPool.length && Math.random() < 0.65) ? pick(featPool) : pick(pool);
    target.met = true;
    if (target.relation === "陌生") target.relation = "初識";
    const baseAff = hasTrait(p, "丹青妙筆") || hasTrait(p, "體有異香") ? 12 : (hasTrait(p, "不善言辭") ? 5 : 8);
    target.affinity = clamp(target.affinity + baseAff, -100, 100);

    const curFollowCount = state.npcs.filter(n => n.followed && n.alive).length;
    if (curFollowCount < state.settings.followCap) target.followed = true;

    const spots = ["清風茶肆", "翰墨書肆", "長街當鋪外", "城郊梅林", "松竹館廊下", pref ? pref.landmark : "郡城長街"];
    const spot = pick(spots);
    const occName = OCCUPATION_CATALOG[target.occId]?.name || "名士";
    addLog("romance", `【萍水相逢】外出走訪${spot}時，偶遇「${occName}」${target.name}（${target.role} · ${target.temperament} · ${target.hairstyle}），對方驚艷於你的異瞳絕色，相談甚歡並互留名帖（好感 +${baseAff}）！`, [target.name]);
    emit("toast", { kind: "plum", title: `結識 ${target.name}（${occName}）`, body: `${target.temperament}（已加入關注清單）` });
  }

  function processPersonalActionDaily() {
    const act = state.currentAction;
    const p = state.player;
    const b = state.mansion;
    const doc = state.doctrineId;

    if (act.type === "work_casual") {
      const wageMult = getWorkWageMultiplier();
      act.progress += 12 + (p.stats.com + p.stats.lit) * 0.04;
      if (act.progress >= 100) {
        act.progress = 0;
        const earned = Math.round((randInt(28, 52) + Math.max(p.stats.lit, p.stats.mar, p.stats.com, p.stats.art) * 0.35) * wageMult);
        const grainGain = randInt(2, 5);
        state.resources.silver += earned;
        state.resources.grain += grainGain;
        state.workCountTotal = (state.workCountTotal || 0) + 1;
        addLog("player", `【市井零工】奔走長街代書搬貨打零工，領回血汗銀 ${earned} 兩與粗糧 ${grainGain} 擔。`);
      }
    } else if (act.type === "socialize") {
      const bonus = 1 + (hasTrait(p, "察言觀色") ? 0.25 : 0) + (hasTrait(p, "丹青妙筆") ? 0.15 : 0) + (hasTrait(p, "玉樹臨風") ? 0.18 : 0) + ((p.gauges.allure || 0) >= 60 ? 0.15 : 0) + (p.stats.cha * 0.004);
      act.progress += 11 * bonus;
      if (act.progress >= 100) {
        act.progress = 0;
        meetNewStranger();
      }
    } else if (act.type === "repair") {
      act.progress += 9 + (p.stats.com * 0.08);
      if (act.progress >= 100) {
        act.progress = 0;
        const silverFound = randInt(55, 130);
        state.resources.silver += silverFound;
        state.resources.reputation += 12;
        if (!state.revenge.resolved && Math.random() < 0.35) {
          gainRevengeClue(1, "清理祖宅瓦礫時翻出先人藏下的染血帳頁");
        } else {
          addLog("player", `【修繕廢墟】清理殘破祖宅，拾得先祖遺留碎銀 ${silverFound} 兩並修補了部分廊柱（聲望 +12）。`);
        }
      }
    } else if (act.type === "study") {
      const tutorBonus = state.npcs.filter(n => n.isRetainer && n.alive && n.retainerDuty === "tutor").length * 0.12;
      const bonus = 1 + (b.library * 0.1) + (b.wen_temple * 0.12) + tutorBonus + (hasHeirloom("hl_inkstone") ? 0.15 : 0) + (hasAntique("ant_lanting") ? 0.10 : 0) + (doc === "doc_scholar" ? 0.2 : 0) + (hasTrait(p, "文魁轉世") ? 0.25 : 0) + (hasTrait(p, "文章錦繡") ? 0.22 : 0);
      act.progress += 7.5 * bonus;
      if (act.progress >= 100) {
        act.progress = 0;
        p.stats.lit = clamp(p.stats.lit + 2, 1, 100);
        p.stats.sch = clamp(p.stats.sch + 1, 1, 100);
        addLog("player", `【寒窗苦讀】伏案研讀經史策論大有所悟，文才 +2、計謀 +1。`);
      }
    } else if (act.type === "martial") {
      const bonus = 1 + (b.martial_yard * 0.1) + (b.wu_temple * 0.12) + (doc === "doc_martial" ? 0.2 : 0) + (hasTrait(p, "武聖轉世") ? 0.25 : 0) + (hasTrait(p, "劍術通玄") ? 0.22 : 0) + (hasTrait(p, "剛烈易怒") ? 0.1 : 0);
      act.progress += 7.5 * bonus;
      if (act.progress >= 100) {
        act.progress = 0;
        p.stats.mar = clamp(p.stats.mar + 2, 1, 100);
        p.health = clamp(p.health + 3, 1, 100);
        addLog("player", `【聞雞起舞】演武習劍筋骨漸強，武藝 +2、健康 +3。`);
      }
    } else if (act.type === "commerce") {
      const bonus = 1 + (b.wealth_temple * 0.12) + (doc === "doc_commerce" ? 0.18 : 0) + (hasTrait(p, "商聖轉世") ? 0.25 : 0) + (hasTrait(p, "算無遺策") ? 0.22 : 0);
      act.progress += 8 * bonus;
      if (act.progress >= 100) {
        act.progress = 0;
        const earn = Math.round((65 + p.stats.com * 1.4) * bonus);
        p.stats.com = clamp(p.stats.com + 2, 1, 100);
        state.resources.silver += earn;
        addLog("player", `【市井貨殖】走訪牙行商賈學得生財門道，商才 +2、賺得銀兩 ${earn} 兩。`);
      }
    } else if (act.type === "arts") {
      const bonus = 1 + (b.stage_hall * 0.1) + (hasAntique("ant_qin") ? 0.12 : 0) + (hasTrait(p, "琴仙轉世") ? 0.25 : 0) + (hasTrait(p, "絲竹雅音") ? 0.22 : 0);
      act.progress += 8 * bonus;
      if (act.progress >= 100) {
        act.progress = 0;
        p.stats.art = clamp(p.stats.art + 2, 1, 100);
        p.stats.cha = clamp(p.stats.cha + 1, 1, 100);
        p.mood = clamp(p.mood + 6, 0, 100);
        addLog("player", `【琴棋書畫】撫琴臨帖心神舒暢，藝才 +2、魅力 +1、心情 +6。`);
      }
    } else if (act.type === "investigate") {
      const bonus = 1 + (doc === "doc_vengeance" ? 0.3 : 0) + (hasTrait(p, "神機妙算") ? 0.2 : 0) + (hasTrait(p, "察言觀色") ? 0.25 : 0) + (hasTrait(p, "縱橫捭闔") ? 0.18 : 0);
      act.progress += 6.5 * bonus;
      if (act.progress >= 100) {
        act.progress = 0;
        p.stats.sch = clamp(p.stats.sch + 1, 1, 100);
        if (!state.revenge.resolved) gainRevengeClue(1, "明察暗訪茶肆與舊案卷宗，拼湊出滅門血仇新線索");
        else {
          state.resources.reputation += 25;
          addLog("player", `【追查朝局】雖血仇已報，你仍留意各方權貴動向，計謀 +1、聲望 +25。`);
        }
      }
    } else if (act.type === "bond") {
      const npc = state.npcs.find(n => n.id === act.targetNpcId && n.alive);
      if (!npc) { act.type = "rest"; act.targetNpcId = null; act.progress = 0; return; }
      if (state.modeId === "pure_love") {
        const mainSp = state.npcs.find(n => n.alive && n.isSpouse);
        if (mainSp && mainSp.id !== npc.id) { act.type = "rest"; act.targetNpcId = null; act.progress = 0; return; }
      }
      const tokenMult = npc.loveToken ? 1.15 : 1.0;
      const classicArtMult = (state.clanClassics || []).some(cl => cl.id === "cls_art") ? 1.08 : 1.0;
      const stanceBondMult = (state.clanStance || "stance_open") === "stance_open" ? 1.10 : 1.0;
      const allureMult = (p.gauges.allure || 0) >= 60 ? 1.10 : 1.0;
      const mult = (state.modeId === "pure_love" ? 1.5 : (state.modeId === "harem" ? 1.2 : 1.0)) * (doc === "doc_romance" ? 1.2 : 1.0) * tokenMult * classicArtMult * stanceBondMult * allureMult * (hasTrait(p, "察言觀色") ? 1.15 : 1.0) * (hasTrait(p, "聲如鶯啼") ? 1.25 : 1.0) * (hasTrait(p, "體有異香") ? 1.15 : 1.0) * (hasTrait(p, "生性多疑") && npc.affinity < 30 ? 0.85 : 1.0);
      act.progress += 9.5 * mult;
      if (act.progress >= 100) {
        act.progress = 0;
        const affGain = Math.round(randInt(5, 9) * mult);
        npc.affinity = clamp(npc.affinity + affGain, -100, 100);
        npc.synergy = clamp(npc.synergy + 4, 0, 100);
        const isFamilyTaboo = !!(npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩");
        if (!isFamilyTaboo) npc.desire = clamp(npc.desire + 5, 0, 100);
        npc.met = true;
        if (npc.relation === "陌生" || npc.relation === "初識") npc.relation = "相識";
        if (!isFamilyTaboo && npc.affinity >= 65 && !npc.isSpouse && !npc.isSideConsort) npc.relation = "傾心";
        const voice = NarrativeEngine.getVoice(npc.personality);
        if (npc.isSpouse || npc.isSideConsort) {
          p.gauges.harmony = clamp(p.gauges.harmony + 3, 0, 100);
          addLog("romance", `【舉案齊眉 · 婚後相守】與${npc.isSpouse ? "正室" : "側君"} ${npc.name} 對坐品茗共理家事，${pick(voice.tender)}（好感 +${affGain}、後宅和睦 +3，現 ${npc.affinity}）`, [npc.name]);
        } else {
          addLog("romance", `【朝夕相處】與 ${npc.name} 品茗敘話情意漸深，${pick(voice.visit)}（好感 +${affGain}，現 ${npc.affinity}）`, [npc.name]);
        }
      }
    } else {
      act.progress += 10;
      const healMult = hasTrait(p, "杏林妙手") ? 1.35 : 1.0;
      p.stamina = clamp(p.stamina + 4, 0, 100);
      p.health = clamp(p.health + 1.5 * healMult, 0, 100);
      p.mood = clamp(p.mood + 1.2, 0, 100);
      if (state.gambleAddiction > 0) state.gambleAddiction = Math.max(0, state.gambleAddiction - 2);
      if (p.gauges.injury > 0) p.gauges.injury = clamp(p.gauges.injury - 2 * healMult, 0, 100);
      if (p.pregnancy) p.pregnancy.fetalHealth = clamp(p.pregnancy.fetalHealth + 2 * healMult, 0, 100);
      if (act.progress >= 100) {
        act.progress = 0;
        addLog("player", p.pregnancy
          ? `【靜心安胎】閉門調養氣血，腹中胎兒安穩茁壯（健康 ${Math.round(p.health)}、胎象 ${Math.round(p.pregnancy.fetalHealth)}）。`
          : `【養精蓄銳】休養生息多日，精神飽滿、氣血充盈。`
        );
      }
    }
  }

  function tickPregnancies() {
    const p = state.player;
    const homePrefPreg = state.prefectures.find(pr => pr.id === state.homePrefId);
    const taiyangDaily = (homePrefPreg && homePrefPreg.activeDecree === "dec_taiyang") ? 0.25 : 0;
    const warmBonus = (state.mansion.warm_spring || 0) * 0.15 + taiyangDaily + (hasTomb("tomb_cypress") ? 0.15 : 0) + (hasTrait(p, "杏林妙手") ? 0.2 : 0) + (hasTrait(p, "多子福澤") ? 0.2 : 0);

    if (p.pregnancy) {
      p.pregnancy.days += 1;
      const coldDrag = hasTrait(p, "氣血偏寒") ? 0.25 : 0;
      if (state.currentAction.type === "martial") p.pregnancy.fetalHealth = clamp(p.pregnancy.fetalHealth - 0.5 - coldDrag, 20, 100);
      else p.pregnancy.fetalHealth = clamp(p.pregnancy.fetalHealth + 0.15 + warmBonus - coldDrag, 20, 100);
      if (p.pregnancy.days === 60) {
        addLog("romance", `【喜脈確診】醫官診脈報喜：${p.name}已懷有 ${p.pregnancy.fatherName} 的骨肉滿兩月，囑咐切記靜養安胎！`, [p.pregnancy.fatherName]);
      }
      if (p.pregnancy.days >= 280) {
        deliverBaby(p.pregnancy, true, null);
        p.pregnancy = null;
      }
    }

    for (const npc of state.npcs) {
      if (!npc.alive || !npc.pregnancy) continue;
      npc.pregnancy.days += 1;
      if (npc.pregnancy.isPlayerChild) {
        const npcCare = (state.stewardAuto.carePregnant ? 0.4 : 0) + taiyangDaily;
        if (npcCare > 0) npc.pregnancy.fetalHealth = clamp(npc.pregnancy.fetalHealth + npcCare, 0, 100);
      }
      if (npc.pregnancy.days >= 280) {
        deliverBaby(npc.pregnancy, false, npc);
        npc.pregnancy = null;
      }
    }
  }

  function popAllowedChildName() {
    if (state.unusedNames && state.unusedNames.length > 0) {
      const idx = Math.floor(Math.random() * state.unusedNames.length);
      return state.unusedNames.splice(idx, 1)[0];
    }
    return pick(ALLOWED_CHARACTER_NAMES);
  }

  function deliverBaby(preg, carrierIsPlayer, carrierNpc) {
    const p = state.player;
    const childName = popAllowedChildName();
    const otherParent = carrierIsPlayer
      ? state.npcs.find(n => n.id === preg.fatherId)
      : (preg.isPlayerChild ? p : state.npcs.find(n => n.id === preg.fatherId));

    const parentAStats = carrierIsPlayer ? p.stats : carrierNpc.stats;
    const parentBStats = preg.fatherStats || (otherParent ? otherParent.stats : parentAStats);
    const docBonus = state.doctrineId === "doc_bloodline" ? 6 : 0;
    const fetalBonus = Math.round((preg.fetalHealth - 60) * 0.12);
    const classics = state.clanClassics || [];

    const childStats = {};
    ["lit", "mar", "com", "art", "sch", "cha", "luc"].forEach(k => {
      const avg = ((parentAStats[k] || 50) + (parentBStats[k] || 50)) * 0.36;
      const classicBonus = classics.some(cl => cl.stat === k) ? 5 : 0;
      childStats[k] = clamp(Math.round(avg + randInt(6, 22) + docBonus + fetalBonus + classicBonus), 15, 98);
    });
    childStats.cha = clamp(Math.max(76, childStats.cha), 15, 100); // Inherits heterochromatic beauty

    const roles = ["攻", "受", "互攻"];
    const childRole = pick(roles);
    const childBundle = rollCharacterBundle();
    const isClanChild = carrierIsPlayer || preg.isPlayerChild;
    const childGen = isClanChild ? ((preg.fatherGeneration || state.generation) + 1) : 1;

    if (isClanChild) {
      const otherNpcParent = carrierIsPlayer ? state.npcs.find(n => n.id === preg.fatherId) : carrierNpc;
      const isMainSpouseParent = !!(otherNpcParent && otherNpcParent.isSpouse);
      const isSideParent = !!(otherNpcParent && otherNpcParent.isSideConsort);
      const birthStatus = isMainSpouseParent ? "嫡子" : (isSideParent ? "庶子" : "外室子");
      const hasOtherMainSpouse = !isMainSpouseParent && state.npcs.some(n => n.alive && n.isSpouse);
      const childObj = {
        id: "child_" + Date.now() + "_" + randInt(100, 999),
        name: childName,
        generation: childGen,
        role: childRole,
        birthStatus,
        age: 0,
        childVariant: randInt(0, 1),
        birthMonth: state.date.month,
        birthDay: state.date.day,
        lifespan: 76 + randInt(0, 18) + (state.doctrineId === "doc_bloodline" ? 8 : 0) + (childBundle.gifts.includes("龜年鶴壽") ? 15 : 0),
        alive: true,
        fatherName: preg.fatherName,
        carrierName: preg.carrierName,
        stats: childStats,
        skills: childBundle.skills,
        gifts: childBundle.gifts,
        flaws: childBundle.flaws,
        traits: [...childBundle.skills, ...childBundle.gifts, ...childBundle.flaws],
        examRank: 0,
        examTitle: "",
        martialExamRank: 0,
        martialExamTitle: "",
        martialExamDoneYear: 0,
        officialRank: 0,
        examDoneYear: 0,
        campaignDoneYear: 0,
        campaignMerits: 0,
        disciplinedYear: 0,
        schoolExp: 0,
        virginity: createVirginity(true, true),
        zhuazhouDone: false,
        zhuazhouItem: null,
        educatedThisMonth: false,
        divinedThisYear: false,
        spouseName: null,
        spouseWidowed: false,
        marriedClanId: null,
        branchBirths: 0,
        recommendedOffice: false,
        tourDoneYear: 0,
        affinity: 85
      };
      state.children.push(childObj);
      state.genealogy.push({
        id: childObj.id,
        name: childObj.name,
        generation: childGen,
        role: childRole,
        birthStatus,
        status: `第 ${childGen} 代${birthStatus}（幼兒 · ${childObj.age}歲）`,
        fatherName: preg.fatherName,
        carrierName: preg.carrierName,
        alive: true,
        officialTitle: "幼子"
      });
      if (!state.heirId) state.heirId = childObj.id;
      state.statsTracker.birthsTotal += 1;
      const repAward = birthStatus === "嫡子" ? 65 : (birthStatus === "庶子" ? 45 : 15);
      state.resources.reputation += repAward;
      if (birthStatus === "嫡子") {
        p.gauges.cleanRep = clamp((p.gauges.cleanRep || 60) + 5, 0, 100);
        p.gauges.harmony = clamp((p.gauges.harmony || 80) + 6, 0, 100);
        unlockAchievement("ach_legitimate_heir");
      } else if (birthStatus === "外室子") {
        p.gauges.cleanRep = clamp((p.gauges.cleanRep || 60) - 8, 0, 100);
        if (hasOtherMainSpouse) p.gauges.harmony = clamp((p.gauges.harmony || 80) - 10, 0, 100);
      }
      p.mood = clamp(p.mood + 20, 0, 100);
      const birthHeader = birthStatus === "嫡子"
        ? "【嫡脈麟兒降世 · 宗族正統】"
        : (birthStatus === "庶子" ? "【側院添丁 · 異瞳庶子】" : "【外室麟兒降世 · 未婚生子】");
      const birthExtra = birthStatus === "嫡子"
        ? "乃正室所出嫡脈正統，全族大賀（聲望 +65、清譽 +5、和睦 +6）！"
        : (birthStatus === "庶子"
          ? "聲望 +45。"
          : `因雙方尚未完婚記作「外室子」，略惹清流非議（聲望 +15、清譽 -8${hasOtherMainSpouse ? "、正室芥蒂和睦 -10" : ""}；日後迎娶對方或於宗祠行「記嫡歸宗」即可歸正玉牒）。`);
      addLog("romance", `${birthHeader}十月懷胎一朝分娩！${preg.carrierName}順利為${state.clanName}誕下承襲雙色異瞳的粉雕玉琢男嬰「${childName}」（${birthStatus} · 攻受天賦：${childRole}，才能：${childBundle.skills.join("、")}，天賦：${childBundle.gifts.join("、")}，缺陷：${childBundle.flaws.join("、")}），生父為 ${preg.fatherName}！${birthExtra}`, [preg.fatherName, preg.carrierName]);
      emit("toast", { kind: "gold", title: `喜得${birthStatus} · ${childName}`, body: `${preg.carrierName}順利產子！可請算命先生為新生兒批命開竅！` });
      unlockAchievement("ach_first_child");
    } else if (carrierNpc) {
      if (!Array.isArray(state.npcChildren)) state.npcChildren = [];
      const activeCount = state.npcChildren.filter(nc => nc.alive && !nc.graduated).length;
      if (activeCount < 30) {
        const clanLabel = RIVAL_CLANS.find(c => c.id === carrierNpc.clanId)?.name || "市井良家";
        const npcChildObj = {
          id: "npc_child_" + Date.now() + "_" + randInt(100, 999),
          name: childName,
          age: 0,
          role: childRole,
          childVariant: randInt(0, 2),
          birthMonth: state.date.month,
          birthDay: state.date.day,
          clanId: carrierNpc.clanId || "clan_market",
          prefId: carrierNpc.prefId || state.homePrefId,
          background: `${clanLabel.slice(0, 4)}幼裔`,
          fatherName: preg.fatherName,
          carrierName: carrierNpc.name,
          stats: childStats,
          skills: childBundle.skills,
          gifts: childBundle.gifts,
          flaws: childBundle.flaws,
          traits: [...childBundle.skills, ...childBundle.gifts, ...childBundle.flaws],
          studiedCount: 0,
          graduated: false,
          alive: true
        };
        state.npcChildren.push(npcChildObj);
        if (Array.isArray(carrierNpc.childrenIds)) carrierNpc.childrenIds.push(npcChildObj.id);
      }
      addLog("world", `【九州喜訊 · 他族添丁】${carrierNpc.name}懷胎十月順利產下一名非異瞳男嬰「${childName}」（生父 ${preg.fatherName}），已載入九州名門幼裔名冊，日後可邀作世家伴讀！`, [carrierNpc.name, preg.fatherName]);
    }
  }

  function advanceDays(days) {
    if (!state || state.pendingEvent || state.activeDuel || state.gameOver) return 0;
    let elapsed = 0;
    for (let i = 0; i < days; i++) {
      stepOneDay();
      elapsed += 1;
      if (state.pendingEvent || state.gameOver) break;
    }
    checkAchievements();
    emit("update", state);
    return elapsed;
  }

  // Enforce rival-clan alliance/blood-pact dissolution whenever relation drops below 10
  function enforceClanAllianceConsistency(cl) {
    if (!cl) return false;
    if ((cl.relation || 0) < 10 && (cl.allied || cl.bloodPact)) {
      cl.allied = false;
      cl.bloodPact = false;
      return true;
    }
    return false;
  }

  // Resolve backed royal heir payoff when Five Dynasties regime shifts (inspired by House of Legacy succession politics)
  function resolveDynastyTransition(newEra) {
    if (!state || !state.royalHeirBacking) return false;
    const p = state.player;
    const backing = state.royalHeirBacking;
    const crown = state.clans.find(c => c.id === "clan_crown");
    const civilEras = ["era_nantang", "era_liang"];
    const eraMatched = (backing === "heir_eldest" && civilEras.includes(newEra.id))
      || (backing === "heir_martial" && !civilEras.includes(newEra.id));
    const smoothWin = eraMatched || !!state.isRoyalKin || (p.gauges.cleanRep || 0) >= 75;
    state.royalHeirBacking = null;
    if (smoothWin) {
      state.resources.silver += 260;
      state.resources.reputation += 110;
      p.officialMerit += 65;
      p.militaryMerit += 55;
      p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 12);
      if (crown) crown.relation = clamp((crown.relation || 0) + 15, -100, 100);
      state.dragonMeritsDone = (state.dragonMeritsDone || 0) + 1;
      const heirTitle = backing === "heir_eldest" ? "仁德嫡長皇子" : "英武藩鎮皇子";
      addLog("player", `【從龍定策之功 · 新朝加恩】改元「${newEra.name}」之際，你昔年力挺「${heirTitle}」立下從龍首功！新君頒旨重賞白銀 +260 兩、聲望 +110、政績 +65、軍功 +55、消忌 -12、洛京宗室關係 +15！`);
      emit("toast", { kind: "gold", title: "從龍定策之功 · 新朝重賞！", body: "白銀 +260 · 聲望 +110 · 政績 +65 · 軍功 +55！" });
      return true;
    } else {
      p.gauges.composure = clamp((p.gauges.composure || 65) + 8, 0, 100);
      state.resources.reputation += 30;
      if ((p.gauges.wanted || 0) >= 25) p.gauges.wanted = clamp(p.gauges.wanted + 6, 0, 100);
      addLog("alert", `【易鼎保境 · 儲爭斡旋】「${newEra.name}」新君登極與昔年所押儲系相左，幸賴世家威望從容斡旋保境安民（定力 +8、聲望 +30），儲局重開。`);
      return false;
    }
  }

  function stepOneDay() {
    state.date.day += 1;
    state.date.totalDays += 1;
    let newMonth = false;
    let newYear = false;
    if (state.date.day > 30) {
      state.date.day = 1;
      state.date.month += 1;
      newMonth = true;
      if (state.date.month > 12) {
        state.date.month = 1;
        state.date.year += 1;
        newYear = true;
      }
      state.date.season = getSeason(state.date.month);
    }

    processPersonalActionDaily();
    tickPregnancies();
    checkBirthdays();

    if (newYear) {
      const newTrend = pick(WORLD_TRENDS);
      state.worldTrendId = newTrend.id;
      state.children.forEach(c => { c.divinedThisYear = false; });
      if (state.date.year > 1 && state.date.year % 4 === 0) {
        state.dynastyIndex = ((state.dynastyIndex || 0) + 1) % DYNASTY_ERAS.length;
        const newEra = getDynastyEra();
        addLog("world", `【五季易鼎 · 改元換代】中原風雲突變，天下步入「${newEra.name}（${newEra.subtitle}）」— ${newEra.desc}`);
        resolveDynastyTransition(newEra);
      }
      if (state.date.year > 1 && state.date.year % 2 === 0) {
        const otherEdicts = IMPERIAL_EDICTS.filter(e => e.id !== state.imperialEdictId);
        const nextEdict = pick(otherEdicts.length ? otherEdicts : IMPERIAL_EDICTS);
        state.imperialEdictId = nextEdict.id;
        addLog("world", `【天子頒詔 · ${nextEdict.name}】朝廷特頒新詔：${nextEdict.desc}`);
        emit("toast", { kind: "gold", title: `天子頒詔 · ${nextEdict.name}`, body: nextEdict.shortEffect });
      }
      // Annual court merit evaluation & autonomous promotion for appointed clan children and retainers
      const cleanRepForOff = state.player.gauges.cleanRep || 50;
      state.children.filter(c => c.alive && c.recommendedOffice && (c.officialRank || 1) < 10).forEach(c => {
        const curR = c.officialRank || 2;
        const topStat = Math.max(c.stats.lit || 40, c.stats.mar || 40, c.stats.sch || 40);
        const promoProb = clamp(Math.round(22 + topStat * 0.35 + cleanRepForOff * 0.14 - curR * 3.5), 14, 75);
        if (Math.random() * 100 < promoProb) {
          c.officialRank = curR + 1;
          const nt = OFFICIAL_RANKS[c.officialRank];
          const gN = state.genealogy.find(g => g.id === c.id);
          if (gN && nt) gN.officialTitle = `${nt.title}${c.examTitle ? ` · ${c.examTitle}` : ""}${c.martialExamTitle ? ` · ${c.martialExamTitle}` : ""}`;
          state.resources.reputation += 45;
          addLog("player", `【一門簪纓 · 族官升遷】族中子弟「${c.name}」政績卓著獲吏部拔擢，升任「${nt.pin} ${nt.title}」（月增官脈分紅至 ${35 + c.officialRank * 12} 兩、聲望 +45）！`);
        }
      });
      state.npcs.filter(n => n.alive && n.recommendedOffice && (n.rank || 1) < 10).forEach(n => {
        const curR = n.rank || 2;
        const topStat = Math.max(n.stats.lit || 40, n.stats.mar || 40, n.stats.sch || 40);
        const promoProb = clamp(Math.round(20 + topStat * 0.32 + cleanRepForOff * 0.12 - curR * 3.5), 12, 70);
        if (Math.random() * 100 < promoProb) {
          n.rank = curR + 1;
          const nt = OFFICIAL_RANKS[n.rank];
          state.resources.reputation += 40;
          addLog("player", `【門客升遷 · 朝堂助力】門客在官「${n.name}」考課優等升任「${nt.pin} ${nt.title}」（月增官脈分紅至 ${35 + n.rank * 12} 兩、聲望 +40）！`, [n.name]);
        }
      });
      // Annual provincial governance growth for adult children appointed as Outer-Prefecture Branch Lords
      const lordMapYr = state.branchLords || {};
      const grownLords = [];
      Object.entries(lordMapYr).forEach(([pid, cid]) => {
        if (!(state.clanBranches || []).includes(pid)) return;
        const lordChild = state.children.find(c => c.id === cid && c.alive);
        if (!lordChild) return;
        lordChild.stats.com = clamp((lordChild.stats.com || 40) + 2, 1, 100);
        lordChild.stats.sch = clamp((lordChild.stats.sch || 40) + 2, 1, 100);
        lordChild.stats.cha = clamp((lordChild.stats.cha || 60) + 1, 1, 100);
        const pName = state.prefectures.find(pr => pr.id === pid)?.name || pid;
        grownLords.push(`${lordChild.name}(${pName})`);
      });
      if (grownLords.length) {
        addLog("player", `【分房鎮州 · 外郡歷練報捷】坐鎮九州別院之別房房主（${grownLords.join("、")}）獨當一面歷練一載，商才各 +2、計謀各 +2、魅力各 +1！`);
      }
      addLog("world", `【天下大勢 · 第 ${state.date.year} 年】今年九州氣運為「${newTrend.name}」— ${newTrend.desc}`);
      emit("toast", { kind: "gold", title: `第 ${state.date.year} 年 · ${newTrend.name}`, body: newTrend.desc });
      // Heirloom inkstone annual blessing for all living clan children
      if (hasHeirloom("hl_inkstone")) {
        const livingKids = state.children.filter(c => c.alive);
        if (livingKids.length) {
          livingKids.forEach(c => { c.stats.lit = clamp((c.stats.lit || 20) + 1, 1, 100); });
          addLog("player", `【傳家寶庇蔭 · 端溪龍尾硯】新年開筆，族中 ${livingKids.length} 位在世子嗣承蒙文脈墨韻熏陶，文才各 +1！`);
        }
      }
      // Triennial Imperial Court Assessment (every 3 full years: Year 4, 7, 10...) for appointed officials
      if (state.date.year > 1 && (state.date.year - 1) % 3 === 0 && (state.player.officialRank || 0) >= 1) {
        const op = state.player;
        const cr = op.gauges.cleanRep || 0;
        const wt = op.gauges.wanted || 0;
        const offTitle = OFFICIAL_RANKS[op.officialRank]?.title || "官員";
        if (cr >= 65 && wt < 25) {
          state.resources.silver += 220;
          op.officialMerit += 85;
          state.resources.reputation += 90;
          op.gauges.influence = clamp(op.gauges.influence + 8, 0, 100);
          op.mood = clamp(op.mood + 14, 0, 100);
          addLog("player", `【三年朝廷京察 · 上上考卓異】吏部大計考評「${offTitle}」${op.name}清廉幹練（清譽 ${Math.round(cr)}、忌憚 ${Math.round(wt)}），特予卓異嘉獎：賜銀 +220 兩、政績 +85、聲望 +90、權勢 +8！`);
          emit("toast", { kind: "gold", title: "三年京察 · 上上考卓異！", body: "賜銀 +220 · 政績 +85 · 聲望 +90 · 權勢 +8！" });
          unlockAchievement("ach_imperial_merit");
        } else if (wt < 50 && cr >= 25) {
          state.resources.silver += 80;
          op.officialMerit += 35;
          state.resources.reputation += 30;
          addLog("player", `【三年朝廷京察 · 中平考稱職】吏部考評「${offTitle}」${op.name}政務平穩稱職留任，例賜考成賞銀 +80 兩、政績 +35、聲望 +30。`);
          emit("toast", { kind: "jade", title: "三年京察 · 稱職留任", body: "賞銀 +80 · 政績 +35 · 聲望 +30" });
        } else {
          const fine = Math.min(120, Math.floor(state.resources.silver));
          state.resources.silver -= fine;
          op.officialMerit = Math.max(0, op.officialMerit - 35);
          state.resources.reputation = Math.max(0, state.resources.reputation - 35);
          op.mood = clamp(op.mood - 12, 0, 100);
          addLog("alert", `【三年朝廷京察 · 下考申飭】因朝廷忌憚過重（${Math.round(wt)}）或清譽有虧（${Math.round(cr)}），吏部大計予以罰俸申飭：罰銀 -${fine} 兩、政績 -35、聲望 -35、心情 -12！`);
          emit("toast", { kind: "crimson", title: "三年京察 · 下考罰俸申飭！", body: `罰銀 -${fine} · 政績 -35 · 請維持清譽並化解忌憚！` });
        }
      }
    }
    if (newMonth) processMonthlySettlement();
    if (newYear && state.date.year % state.settings.autoSaveYears === 0) saveToSlot(0, true);
  }

  function checkBirthdays() {
    const { month, day } = state.date;
    const p = state.player;
    if (p.birthMonth === month && p.birthDay === day) {
      p.age += 1;
      addLog("player", `【生辰誌喜】歲月流轉，${p.name}迎來 ${p.age} 歲生辰（壽元上限 ${Math.round(p.lifespan * state.settings.lifespanMult)} 歲）。`);
      if (p.age >= Math.round(p.lifespan * state.settings.lifespanMult)) {
        handlePlayerDeath("壽終正寢");
        return;
      }
    }

    for (const c of state.children) {
      if (!c.alive) continue;
      if (c.birthMonth === month && c.birthDay === day) {
        c.age += 1;
        const schoolLv = state.mansion.school || 0;
        const heirMult = state.heirId === c.id ? 1.25 : 1.0;
        if (c.age >= 5 && c.age <= 18) {
          const grow = Math.round((2 + schoolLv * 0.7) * heirMult);
          c.stats.lit = clamp(c.stats.lit + grow, 1, 100);
          c.stats.mar = clamp(c.stats.mar + Math.round(grow * 0.8), 1, 100);
          c.stats.com = clamp(c.stats.com + Math.round(grow * 0.8), 1, 100);
          c.stats.sch = clamp(c.stats.sch + Math.round(grow * 0.8), 1, 100);
        }
        const gNode = state.genealogy.find(g => g.id === c.id);
        syncGenealogyNode(c);
        if (c.age === 1 && !c.zhuazhouDone) {
          addLog("player", `【周歲抓周】族中幼子「${c.name}」已滿周歲！可前往「宗族 → 異瞳子嗣與傳位」為其舉辦抓周大禮！`);
          emit("toast", { kind: "gold", title: `周歲抓周 · ${c.name}`, body: "可於宗族殿堂舉辦抓周大禮定向啟迪天資！" });
        }
        if (c.age === 6) addLog("player", `【總角開蒙】族中幼子「${c.name}」年滿六歲步入小童之齡，可入家族私塾定向培養！`);
        if (c.age === 12) addLog("player", `【翩翩少年】族中子弟「${c.name}」年滿十二歲長成玉樹臨風的異瞳美少年！`);
        if (c.age === 15) {
          addLog("player", `【弱冠成才】族中子弟「${c.name}」年滿十五歲，已具接掌家主重任之資格！`);
          emit("toast", { kind: "gold", title: `子嗣成年 · ${c.name}`, body: `${c.name} 已滿 15 歲，可於宗族殿堂立為世子或主動傳位！` });
        }
        // Married adult clan children can branch out and birth next-generation grandchildren while spouse is alive
        const childSpouseNpc = state.npcs.find(n => n.marriedToChildId === c.id);
        const childSpouseAlive = !c.spouseWidowed && (!childSpouseNpc || childSpouseNpc.alive);
        if (c.spouseName && childSpouseAlive && c.age >= 17 && c.age <= 48 && (c.branchBirths || 0) < 3 && Math.random() < 0.30) {
          c.branchBirths = (c.branchBirths || 0) + 1;
          const grandName = popAllowedChildName();
          const grandBundle = rollCharacterBundle();
          const docBonusG = state.doctrineId === "doc_bloodline" ? 6 : 0;
          const classicsG = state.clanClassics || [];
          const grandStats = {};
          ["lit", "mar", "com", "art", "sch", "cha", "luc"].forEach(k => {
            const classicBonus = classicsG.some(cl => cl.stat === k) ? 5 : 0;
            grandStats[k] = clamp(Math.round((c.stats[k] || 48) * 0.65 + randInt(12, 26) + docBonusG + classicBonus), 18, 98);
          });
          grandStats.cha = clamp(Math.max(76, grandStats.cha), 18, 100);
          const grandGen = c.generation + 1;
          const grandRole = pick(["攻", "受", "互攻"]);
          const childIsTopG = c.role === "攻" || (c.role === "互攻" && (!childSpouseNpc || childSpouseNpc.role !== "攻"));
          const gFather = childIsTopG ? c.name : c.spouseName;
          const gCarrier = childIsTopG ? c.spouseName : c.name;
          const grandObj = {
            id: "child_" + Date.now() + "_" + randInt(100, 999),
            name: grandName, generation: grandGen, role: grandRole, birthStatus: "嫡子",
            age: 0, childVariant: randInt(0, 1), birthMonth: month, birthDay: day,
            lifespan: 76 + randInt(0, 18) + (state.doctrineId === "doc_bloodline" ? 8 : 0) + (grandBundle.gifts.includes("龜年鶴壽") ? 15 : 0), alive: true,
            fatherName: gFather, carrierName: gCarrier,
            stats: grandStats, skills: grandBundle.skills, gifts: grandBundle.gifts, flaws: grandBundle.flaws,
            traits: [...grandBundle.skills, ...grandBundle.gifts, ...grandBundle.flaws],
            examRank: 0, examTitle: "", martialExamRank: 0, martialExamTitle: "", martialExamDoneYear: 0,
            officialRank: 0, examDoneYear: 0, campaignDoneYear: 0, campaignMerits: 0, disciplinedYear: 0, schoolExp: 0,
            virginity: createVirginity(true, true),
            zhuazhouDone: false, zhuazhouItem: null, educatedThisMonth: false, divinedThisYear: false,
            spouseName: null, spouseWidowed: false, marriedClanId: null, branchBirths: 0, recommendedOffice: false, tourDoneYear: 0, affinity: 85
          };
          state.children.push(grandObj);
          state.genealogy.push({
            id: grandObj.id, name: grandName, generation: grandGen, role: grandRole, birthStatus: "嫡子",
            status: `第 ${grandGen} 代嫡子 · 支脈麟兒（幼兒 · 0歲）`,
            fatherName: gFather, carrierName: gCarrier, alive: true, officialTitle: "幼孫"
          });
          state.statsTracker.birthsTotal += 1;
          state.resources.reputation += 40;
          addLog("romance", `【開枝散葉 · 添孫誌喜】族中成家子弟「${c.name}」與正室「${c.spouseName}」喜得第 ${grandGen} 代異瞳麟兒「${grandName}」！宗族人丁更盛（聲望 +40）！`);
          emit("toast", { kind: "gold", title: `開枝散葉 · 喜添幼孫 ${grandName}`, body: `${c.name} 與 ${c.spouseName} 誕下第 ${grandGen} 代血脈！` });
        }
        if (c.age >= Math.round((c.lifespan || 80) * state.settings.lifespanMult)) {
          c.alive = false;
          if (gNode) { gNode.alive = false; gNode.status = `享年 ${c.age} 歲（壽終正寢 · 入宗祠）`; }
          const widSpouse = state.npcs.find(n => n.marriedToChildId === c.id);
          if (widSpouse) {
            widSpouse.marriedToChildId = null;
            widSpouse.isPriorGenElder = true;
            widSpouse.relation = "族姻故親";
          }
          if (state.heirId === c.id) {
            const nextHeir = state.children.find(x => x.alive && x.id !== c.id);
            state.heirId = nextHeir ? nextHeir.id : null;
          }
          if (state.branchLords) {
            Object.keys(state.branchLords).forEach(k => { if (state.branchLords[k] === c.id) delete state.branchLords[k]; });
          }
          addLog("alert", `【族人長逝】族中子弟「${c.name}」壽元已盡，享年 ${c.age} 歲安然辭世。`);
        }
      }
    }

    for (const npc of state.npcs) {
      if (!npc.alive) continue;
      if (npc.birthMonth === month && npc.birthDay === day) {
        npc.age += 1;
        if (npc.age >= Math.round(npc.lifespan * state.settings.lifespanMult)) {
          npc.alive = false;
          npc.pregnancy = null;
          const wasRetainer = npc.isRetainer;
          const wasSworn = !!npc.isSwornBrother;
          npc.isRetainer = false;
          npc.isSwornBrother = false;
          npc.retainerDuty = "none";
          npc.betrothalRites = [];
          if (state.currentAction && state.currentAction.type === "bond" && state.currentAction.targetNpcId === npc.id) {
            state.currentAction = { type: "rest", targetNpcId: null, progress: 0 };
          }
          let managedShop = null;
          state.shops.forEach(s => { if (s.managerNpcId === npc.id) { s.managerNpcId = null; managedShop = s.name; } });
          if (npc.marriedToChildId) {
            const widKid = state.children.find(x => x.id === npc.marriedToChildId && x.alive);
            if (widKid) {
              widKid.spouseWidowed = true;
              syncGenealogyNode(widKid);
              addLog("alert", `【姻親辭世】族中子弟「${widKid.name}」之配偶「${npc.name}」壽元已盡辭世，闔府同悲。`, [npc.name]);
            }
          }
          if (npc.followed || npc.isSpouse || npc.isSideConsort || wasRetainer || wasSworn) {
            if (state.householdKeeperId === npc.id) state.householdKeeperId = null;
            addLog("alert", `【故人長逝】${wasSworn ? "金蘭義兄弟 " : ""}${npc.name}壽元已盡，於享年 ${npc.age} 歲時安然辭世${managedShop ? `（「${managedShop}」暫歸家主親理）` : ""}。`, [npc.name]);
            if (npc.isSpouse || npc.isSideConsort) p.mood = clamp(p.mood - 25, 0, 100);
            else if (wasSworn) p.mood = clamp(p.mood - 15, 0, 100);
          }
        } else if (npc.isSpouse || npc.isSideConsort || npc.isSwornBrother || (npc.followed && npc.affinity >= 65 && !npc.marriedToChildId && !npc.isPriorGenElder && npc.relation !== "先代長輩")) {
          // Celebrate living spouse, consort, sworn brother, or cherished friend birthday with appropriate tone
          npc.affinity = clamp(npc.affinity + 4, -100, 100);
          p.mood = clamp(p.mood + 6, 0, 100);
          if (npc.isSpouse || npc.isSideConsort) {
            p.gauges.harmony = clamp(p.gauges.harmony + 4, 0, 100);
            addLog("romance", `【佳人生辰 · 執手同慶】今日乃${npc.isSpouse ? "正室" : "側君"}「${npc.name}」${npc.age} 歲生辰，備下長壽麵與暖酒溫馨慶賀（好感 +4、心情 +6、和睦 +4）！`, [npc.name]);
            emit("toast", { kind: "plum", title: `${npc.name} ${npc.age} 歲生辰`, body: "與之執手慶生，好感 +4 · 心情 +6 · 和睦 +4！" });
          } else if (npc.isSwornBrother) {
            addLog("player", `【金蘭生辰 · 把酒賀壽】今日乃金蘭義兄弟「${npc.name}」${npc.age} 歲生辰，提壺好酒登門賀壽暢飲（好感 +4、心情 +6）！`, [npc.name]);
            emit("toast", { kind: "gold", title: `金蘭賀壽 · ${npc.name}`, body: "與義兄弟把酒慶生，好感 +4 · 心情 +6！" });
          } else if (state.modeId === "pure_love" && state.npcs.some(x => x.alive && x.isSpouse)) {
            addLog("player", `【摯友生辰 · 備禮致賀】今日乃摯友「${npc.name}」${npc.age} 歲生辰，遣人備禮登門致意賀壽（好感 +4、心情 +6）！`, [npc.name]);
            emit("toast", { kind: "gold", title: `摯友生辰 · ${npc.name}`, body: "備禮致賀，好感 +4 · 心情 +6！" });
          } else {
            addLog("romance", `【佳人生辰 · 執手同慶】今日乃紅塵知己「${npc.name}」${npc.age} 歲生辰，備下長壽麵與暖酒溫馨慶賀（好感 +4、心情 +6）！`, [npc.name]);
            emit("toast", { kind: "plum", title: `${npc.name} ${npc.age} 歲生辰`, body: "與之執手慶生，好感 +4 · 心情 +6！" });
          }
        }
      }
      // Celebrate real annual wedding anniversary for living spouses & side consorts
      if (npc.alive && (npc.isSpouse || npc.isSideConsort) && npc.marriedMonth === month && npc.marriedDay === day && state.date.year > (npc.marriedYear || 9999)) {
        const yearsMarried = state.date.year - npc.marriedYear;
        npc.affinity = clamp(npc.affinity + 6, -100, 100);
        npc.synergy = clamp((npc.synergy || 0) + 5, 0, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100);
        p.mood = clamp(p.mood + 10, 0, 100);
        state.resources.affectionPts += 10;
        addLog("romance", `【結髮週年 · 第 ${yearsMarried} 載】今日乃你與${npc.isSpouse ? "正室" : "側君"}「${npc.name}」成親第 ${yearsMarried} 載週年紀念，重燃龍鳳紅燭對飲合巹酒，願歲歲常相守（好感 +6、默契 +5、和睦 +8、情意 +10）！`, [npc.name]);
        emit("toast", { kind: "plum", title: `結髮第 ${yearsMarried} 載 · ${npc.name}`, body: "紅燭對飲慶週年，好感 +6 · 和睦 +8 · 情意 +10！" });
      }
    }

    // Age external non-heterochromatic NPC children after adult birthdays so newly promoted age-16 youths do not age twice on the same day
    if (Array.isArray(state.npcChildren)) {
      for (const nc of state.npcChildren) {
        if (!nc.alive || nc.graduated) continue;
        if (nc.birthMonth === month && nc.birthDay === day) {
          nc.age += 1;
          if (nc.age >= 5 && nc.age <= 15) {
            nc.stats.lit = clamp((nc.stats.lit || 45) + 2, 1, 98);
            nc.stats.mar = clamp((nc.stats.mar || 45) + 1, 1, 98);
            nc.stats.art = clamp((nc.stats.art || 45) + 1, 1, 98);
          }
          if (nc.age >= 16) {
            nc.graduated = true;
            const clanObj = state.clans.find(cl => cl.id === nc.clanId);
            const clanLabel = clanObj ? clanObj.name : "九州世家";
            if (state.npcs.length < 185 && !state.npcs.some(x => x.name === nc.name)) {
              const pMeta = pick(NPC_PORTRAIT_CATALOG);
              const occId = nc.clanId === "clan_market" ? pick(["occ_storyteller", "occ_peddler", "occ_healer", "occ_graincloth"]) : (nc.clanId === "clan_taiyuan" || nc.clanId === "clan_sanchuan" ? "occ_general" : "occ_noble");
              state.npcs.push({
                id: "npc_grad_" + Date.now() + "_" + randInt(100, 999),
                name: nc.name,
                role: nc.role || "互攻",
                personality: pick(["沉穩儒雅", "朗潤赤誠", "清冷克制", "溫柔忠犬", "驕矜風流"]),
                occId,
                clanId: nc.clanId || "clan_market",
                rank: occId === "occ_noble" ? 2 : 0,
                prefId: nc.prefId || state.homePrefId,
                portraitKey: pMeta.id,
                hairstyle: pMeta.hairstyle,
                temperamentGroup: pMeta.group,
                temperament: pMeta.temperament,
                beautyType: pMeta.beauty,
                customPortrait: null,
                age: 16,
                birthMonth: nc.birthMonth,
                birthDay: nc.birthDay,
                lifespan: 72 + randInt(0, 18),
                alive: true,
                stats: { ...nc.stats },
                skills: [...(nc.skills || [])],
                gifts: [...(nc.gifts || [])],
                flaws: [...(nc.flaws || [])],
                traits: [...(nc.traits || [])],
                origin: NPC_ORIGINS[20] || NPC_ORIGINS[0],
                bio: `${clanLabel}新生代俊彥（生父 ${nc.fatherName} · 孕育 ${nc.carrierName}），自幼與世家交遊，弱冠初登九州舞台。`,
                affinity: nc.studiedCount > 0 ? Math.min(45, 18 + nc.studiedCount * 8) : 6,
                desire: 0,
                possessiveness: randInt(15, 50),
                synergy: 0,
                met: nc.studiedCount > 0,
                followed: false,
                relation: nc.studiedCount > 0 ? "伴讀舊識" : "陌生",
                isSpouse: false,
                isSideConsort: false,
                isRetainer: false,
                isSwornBrother: false,
                isPriorGenElder: false,
                recommendedOffice: false,
                betrothalRites: [],
                retainerDuty: "none",
                isClanMember: false,
                visitedThisMonth: false,
                occUsedThisMonth: false,
                sparredThisMonth: false,
                datedThisMonth: false,
                marriedActThisMonth: false,
                trystThisMonth: false,
                loveToken: null,
                intimacyCount: 0,
                virginity: createVirginity(true, true),
                pregnancy: null,
                spouseNpcId: null,
                childrenIds: [],
                featured: false
              });
            }
            addLog("world", `【他族幼裔加冠】${clanLabel}少年「${nc.name}」年滿十六加冠成年，正式步入九州名流名冊${nc.studiedCount > 0 ? "（念及舊日伴讀之誼，已成世家舊識）" : ""}！`, [nc.name]);
          }
        }
      }
    }
  }

  function processMonthlySettlement() {
    const p = state.player;
    const b = state.mansion;
    const doc = state.doctrineId;
    const clanTier = getClanTier(state.resources.reputation);

    const stamRegen = 45 + b.main_hall * 4 - (hasTrait(p, "匪傷舊疾") ? 8 : 0);
    const winterDrag = (state.date.season === "冬" && hasTrait(p, "畏寒心悸") && b.warm_spring < 1) ? 4 : 0;
    const servantBonus = Math.min(12, (state.servants || 0) * 2);
    const healthDelta = (b.main_hall >= 1 ? 4 : -1) + Math.floor(b.garden * 0.5) + servantBonus
      + (hasTrait(p, "杏林妙手") ? 3 : 0) - (hasTrait(p, "體弱多病") ? 2 : 0)
      - winterDrag - Math.floor(p.gauges.injury * 0.15);

    p.stamina = clamp(p.stamina + stamRegen, 0, 100);
    p.health = clamp(p.health + healthDelta, 5, 100);
    const mStage = getMansionStage();
    const oStage = getOfficialStage();
    const curStance = state.clanStance || "stance_open";
    const stanceMoodDelta = curStance === "stance_martial" ? -2 : 0;
    const composureMoodBonus = (p.gauges.composure || 50) >= 85 ? 3 : 0;
    p.mood = clamp(p.mood + b.garden * 1.2 + servantBonus + (b.main_hall === 0 ? -2 : 2) + (mStage.moodBonus || 0) + stanceMoodDelta + composureMoodBonus - winterDrag, 0, 100);
    if (mStage.repBonus > 0) state.resources.reputation += mStage.repBonus;
    if (oStage.repBonus > 0) state.resources.reputation += oStage.repBonus;
    if (mStage.harmBonus > 0) p.gauges.harmony = clamp(p.gauges.harmony + mStage.harmBonus, 0, 100);
    if (hasHeirloom("hl_jade_seal")) {
      state.resources.reputation += 15;
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 2, 0, 100);
    }
    if (hasHeirloom("hl_blade")) {
      state.fief.morale = clamp((state.fief.morale || 65) + 3, 10, 100);
    }
    if (state.courtFaction === "fac_qingliu") {
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 3, 0, 100);
    } else if (state.courtFaction === "fac_junzhen") {
      state.fief.morale = clamp((state.fief.morale || 65) + 4, 10, 100);
    }
    // Monthly Clan Antiques gallery passive bonuses (+full-set cultural resonance)
    if (hasAntique("ant_lanting")) state.resources.reputation += 6;
    if (hasAntique("ant_bronze")) { state.resources.reputation += 8; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 1, 0, 100); }
    if (hasAntique("ant_qin")) state.resources.affectionPts += 3;
    if (hasAntique("ant_scroll")) { p.mood = clamp(p.mood + 2, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 2, 0, 100); state.resources.reputation += 6; }
    if (hasAntique("ant_sword")) state.fief.morale = clamp((state.fief.morale || 65) + 2, 10, 100);
    if (hasAntique("ant_jade")) state.resources.reputation += 6;
    if ((state.clanAntiques || []).length >= CLAN_ANTIQUES.length) state.resources.reputation += 12;
    // Monthly Imperial Commemorative Plaques permanent multi-generation passives
    if (hasPlaque("plaque_virtue")) {
      state.resources.reputation += 12;
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 2, 0, 100);
      p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 1);
    }
    if (hasPlaque("plaque_scholar")) p.officialMerit += 10;
    if (hasPlaque("plaque_martial")) {
      state.fief.morale = clamp((state.fief.morale || 65) + 3, 10, 100);
      p.militaryMerit += 10;
    }
    if (hasPlaque("plaque_commerce")) state.resources.reputation += 10;
    if (hasPlaque("plaque_harmony")) {
      p.gauges.harmony = clamp(p.gauges.harmony + 4, 0, 100);
      p.mood = clamp(p.mood + 3, 0, 100);
      state.resources.affectionPts += 4;
    }
    if (hasPlaque("plaque_legacy")) {
      state.resources.reputation += 22;
      p.gauges.influence = clamp(p.gauges.influence + 2, 0, 100);
    }
    // Monthly Ancestral Cemetery & Memorial Monuments permanent passives
    if (hasTomb("tomb_stele")) {
      const deadTablets = state.genealogy.filter(g => !g.alive).length;
      state.resources.reputation += 10 + Math.min(16, deadTablets * 2);
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 2, 0, 100);
    }
    if (hasTomb("tomb_cypress")) {
      p.gauges.harmony = clamp(p.gauges.harmony + 3, 0, 100);
      p.mood = clamp(p.mood + 3, 0, 100);
    }
    if (hasTomb("tomb_tablet_hall")) p.officialMerit += 10;
    if (hasTomb("tomb_guardian")) state.fief.morale = clamp((state.fief.morale || 65) + 3, 10, 100);
    if ((p.gauges.cleanRep || 0) >= 75) {
      state.resources.reputation += 14;
    } else if ((p.gauges.cleanRep || 0) <= 15) {
      p.gauges.wanted = clamp((p.gauges.wanted || 0) + 2, 0, 100);
    }
    const bloodPactCount = state.clans.filter(c => c.bloodPact && c.id !== "clan_bandit").length;
    if (bloodPactCount > 0) state.resources.reputation += Math.min(24, bloodPactCount * 8);
    if (curStance === "stance_martial") {
      state.fief.morale = clamp((state.fief.morale || 65) + 4, 10, 100);
    } else if (curStance === "stance_strict") {
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 3, 0, 100);
      p.gauges.harmony = clamp(p.gauges.harmony + 4, 0, 100);
    }
    // Natural monthly sensual desire / spring-heart buildup feeding into intimacy resonance
    const lustRise = 6 + (hasTrait(p, "貪戀美色") ? 4 : 0) + (hasTrait(p, "命犯桃花") ? 3 : 0) + (doc === "doc_romance" ? 2 : 0) + (b.warm_spring >= 2 ? 2 : 0);
    p.gauges.lust = clamp((p.gauges.lust || 10) + lustRise, 0, 100);
    state.resources.reputation += b.ancestral_hall * 4 + (state.fengshui || 0) * 12 + (hasTrait(p, "貴人之相") ? 4 : 0);
    state.resources.affectionPts += 4 + Math.floor(b.warm_spring * 0.8);

    const era = getDynastyEra();
    const edict = getImperialEdict();
    const offSalary = Math.round((OFFICIAL_RANKS[p.officialRank]?.salary || 0) * (era.salaryMult || 1.0));
    const taxRate = state.fief.taxRate || 10;
    const fb = state.fief.buildings || {};
    const fiefIncome = Math.round(((NOBILITY_TITLES[p.nobilityRank]?.fiefIncome || 0) + (fb.fief_market || 0) * 75) * getFiefTaxMultiplier(taxRate) * (edict.fiefMult || 1.0));
    if (edict.censorBonus && (p.gauges.cleanRep || 0) >= 65) {
      state.resources.reputation += 20;
      p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 2);
    }
    if ((fb.fief_granary || 0) > 0) state.resources.reputation += fb.fief_granary * 8;
    if ((fb.fief_armory || 0) > 0) state.fief.morale = clamp((state.fief.morale || 65) + fb.fief_armory * 2, 10, 100);
    if ((fb.fief_academy || 0) > 0) {
      p.officialMerit += fb.fief_academy * 12;
      state.resources.reputation += fb.fief_academy * 10;
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + fb.fief_academy, 0, 100);
    }
    if (p.nobilityRank >= 1) {
      if (taxRate === 5) {
        state.resources.reputation += 18;
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 3, 0, 100);
        state.fief.morale = clamp(state.fief.morale + 4, 10, 100);
      } else if (taxRate === 18) {
        p.gauges.cleanRep = clamp(p.gauges.cleanRep - 3, 0, 100);
        state.fief.morale = clamp(state.fief.morale - 3, 10, 100);
        p.gauges.wanted = clamp((p.gauges.wanted || 0) + 1, 0, 100);
        state.fortuneMeter = clamp((state.fortuneMeter || 0) + 4, -100, 100);
      }
    }
    const trend = getWorldTrend();
    if (trend.id === "trend_snow") {
      state.resources.reputation += 15;
      p.gauges.harmony = clamp(p.gauges.harmony + 4, 0, 100);
    }
    const homePrefObj = state.prefectures.find(pr => pr.id === state.homePrefId);
    const shiyiMult = (homePrefObj && homePrefObj.activeDecree === "dec_shiyi") ? 1.20 : 1.0;
    const magistrateTaxRelief = p.officialRank >= 3 ? 1.10 : 1.0;
    const shopStewards = state.npcs.filter(n => n.isRetainer && n.alive && n.retainerDuty === "steward_shop");
    const stewardBonus = shopStewards.reduce((sum, r) => sum + 0.08 + (r.stats.com || 50) * 0.001, 0);
    const classicComBonus = (state.clanClassics || []).some(cl => cl.id === "cls_com") ? 0.06 : 0;
    const heirloomComBonus = hasHeirloom("hl_abacus") ? 0.08 : 0;
    const antiqueComBonus = hasAntique("ant_jade") ? 0.04 : 0;
    const plaqueComBonus = hasPlaque("plaque_commerce") ? 0.05 : 0;
    const factionComBonus = state.courtFaction === "fac_shangfa" ? 0.08 : 0;
    const shopSyn = getShopSynergies();
    const commBonus = (1 + (b.wealth_temple * 0.08) + stewardBonus + classicComBonus + heirloomComBonus + antiqueComBonus + plaqueComBonus + factionComBonus + shopSyn.profitBonus + (doc === "doc_commerce" ? 0.18 : 0)
      + (hasTrait(p, "商聖轉世") ? 0.15 : 0) + (hasTrait(p, "算無遺策") ? 0.15 : 0)
      + (hasTrait(p, "愛財如命") ? 0.10 : 0)
      + (clanTier.rank >= 4 ? 0.10 : (clanTier.rank >= 2 ? 0.05 : 0))) * magistrateTaxRelief;
    if (shopSyn.repBonus > 0) state.resources.reputation += shopSyn.repBonus;
    if (shopSyn.affBonus > 0) state.resources.affectionPts += shopSyn.affBonus;

    let shopProfit = 0;
    let shopGrain = shopSyn.grainBonus || 0;
    for (const s of state.shops) {
      const def = SHOP_TYPES.find(x => x.id === s.typeId);
      if (!def) continue;
      const mgr = s.managerNpcId ? state.npcs.find(n => n.id === s.managerNpcId && n.alive && n.isRetainer) : null;
      if (s.managerNpcId && !mgr) s.managerNpcId = null;
      const statVal = mgr ? mgr.stats[def.stat] : p.stats[def.stat];
      const mgrExtra = mgr ? 1.18 : 1.0;
      const specialtyMult = (s.typeId === "shop_smith" && trend.id === "trend_war") ? 1.35
        : ((s.typeId === "shop_book" && trend.id === "trend_exam") || (s.typeId === "shop_grain" && trend.id === "trend_drought")
          || (s.typeId === "shop_cloth" && (trend.id === "trend_trade" || ["pref_danyang", "pref_kuaiji", "pref_guangling"].includes(s.prefId)))) ? 1.25 : 1.0;
      const mult = (1 + (s.level - 1) * 0.35 + statVal * 0.008) * commBonus * shiyiMult * trend.shopMult * (era.shopMult || 1.0) * (edict.shopMult || 1.0) * mgrExtra * specialtyMult;
      shopProfit += Math.round(def.baseProfit * mult);
      if (s.typeId === "shop_tea" && !state.revenge.resolved && Math.random() < 0.25) {
        gainRevengeClue(1, `自家「${s.name}」夥計在茶客閒談中聽到黑風寨密訊`);
      }
      if (s.typeId === "shop_grocery") shopGrain += 4 * s.level;
      if (s.typeId === "shop_grain") shopGrain += 14 * s.level;
      if (s.typeId === "shop_book") state.resources.reputation += 5 * s.level;
      if (s.typeId === "shop_perfume") state.resources.affectionPts += 2 * s.level;
      if (s.typeId === "shop_jewelry") {
        state.resources.reputation += 4 * s.level;
        state.resources.affectionPts += 2 * s.level;
      }
      if (s.typeId === "shop_bamboo") {
        state.resources.affectionPts += 3 * s.level;
        if (Math.random() < 0.25) {
          const unmet = state.npcs.filter(n => n.alive && !n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩");
          if (unmet.length) {
            const guest = pick(unmet);
            guest.met = true;
            if (guest.relation === "陌生") guest.relation = "初識";
            guest.affinity = clamp(guest.affinity + 8, -100, 100);
            addLog("romance", `【松竹館風月人脈】名士「${guest.name}」光臨自家「${s.name}」聽曲飲宴，特留名帖結交（好感 +8）！`, [guest.name]);
          }
        }
      }
    }

    let farmRent = 0;
    let farmGrain = 0;
    const farmSkillMult = (hasTrait(p, "治田能手") ? 1.22 : 1.0) * (1 + (state.farmIrrigationLv || 0) * 0.10);
    for (const f of state.farms) {
      const cap = f.area * 10;
      if (f.farmers < cap) f.farmers = Math.min(cap, f.farmers + randInt(1, 3) + (clanTier.rank >= 3 ? 1 : 0) + (hasTrait(p, "治田能手") ? 1 : 0));
      if (f.farmers >= 20 && !f.hasSteward) {
        f.hasSteward = true;
        addLog("player", `【農莊立莊頭】「${f.name}」農戶已滿二十人，自動設立莊頭按月繳納佃租與糧食！`);
      }
      const prefObj = state.prefectures.find(pr => pr.id === f.prefId);
      const decMult = (prefObj && prefObj.activeDecree === "dec_kencao") ? 1.25 : 1.0;
      const disFarmMult = (prefObj && prefObj.disaster) ? 0.85 : 1.0;
      farmRent += Math.round(f.farmers * 4.5 * commBonus * decMult * disFarmMult * farmSkillMult * trend.farmMult * (edict.farmMult || 1.0));
      farmGrain += Math.round(f.farmers * 2.2 * decMult * disFarmMult * farmSkillMult * trend.farmMult * (edict.farmMult || 1.0));
    }

    const troopUpkeep = Math.round((Math.round(state.fief.troops * 0.35) + (state.guards || 0) * 6) * shopSyn.troopCostMult * (edict.troopCostMult || 1.0)) + (state.servants || 0) * 4;
    const retainerCount = state.npcs.filter(n => n.isRetainer && n.alive).length;
    const retainerPay = retainerCount * 22;
    const spendMult = hasTrait(p, "揮金如土") ? 1.15 : 1.0;
    const keeper = state.householdKeeperId ? state.npcs.find(n => n.id === state.householdKeeperId && n.alive && (n.isSpouse || n.isSideConsort)) : null;
    if (state.householdKeeperId && !keeper) state.householdKeeperId = null;
    const keeperDiscount = keeper ? 0.80 : 1.0;
    const keeperSavings = keeper ? Math.round(((keeper.stats.com || 50) + (keeper.stats.sch || 50)) * 0.25) : 0;
    if (keeper) p.gauges.harmony = clamp(p.gauges.harmony + 3, 0, 100);
    const mansionUpkeep = Math.round((Object.values(b).reduce((a, v) => a + v, 0) * 3 + 6) * spendMult * keeperDiscount * (era.upkeepMult || 1.0) * (edict.upkeepMult || 1.0));
    // Clan officials in court (recommended children + retainers) bring rank-scaled monthly prestige & stipend dividend
    const offSummary = getClanOfficialsSummary();
    const clanOfficialBonus = offSummary.totalSilver;
    if (offSummary.totalRep > 0) state.resources.reputation += offSummary.totalRep;
    if (offSummary.wantedRelief > 0) p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - offSummary.wantedRelief);
    // Prune any dead/missing branch lords and compute Branch Estate income (+54% when staffed by an adult clan child)
    const branchLords = state.branchLords || {};
    let branchIncome = 0;
    let branchRep = 0;
    (state.clanBranches || []).forEach(pid => {
      const lordId = branchLords[pid];
      const lord = lordId ? state.children.find(c => c.id === lordId && c.alive) : null;
      if (lordId && !lord) delete branchLords[pid];
      const prObj = state.prefectures.find(pr => pr.id === pid);
      const disBrMult = (prObj && prObj.disaster) ? 0.60 : 1.0;
      branchIncome += Math.round((lord ? 100 : 65) * disBrMult * (era.shopMult || 1.0));
      branchRep += lord ? 16 : 10;
    });
    if (branchRep > 0) state.resources.reputation += branchRep;
    const swornList = state.npcs.filter(n => n.alive && n.isSwornBrother);
    let swornSilver = 0;
    swornList.forEach(sb => {
      state.resources.reputation += 6;
      const topKey = [["lit", sb.stats.lit], ["mar", sb.stats.mar], ["com", sb.stats.com], ["art", sb.stats.art], ["sch", sb.stats.sch]].sort((a, b) => b[1] - a[1])[0][0];
      if (topKey === "lit" || topKey === "sch") p.officialMerit += 6;
      else if (topKey === "mar") p.militaryMerit += 6;
      else if (topKey === "com") swornSilver += 35;
      else { p.mood = clamp(p.mood + 2, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 1, 0, 100); }
    });

    let mineProfit = 0;
    CLAN_MINES.forEach(m => {
      if (!hasMine(m.id)) return;
      mineProfit += Math.round(m.baseProfit * commBonus * (era.shopMult || 1.0) * (edict.shopMult || 1.0));
      if (m.repMonthly) state.resources.reputation += m.repMonthly;
      if (m.meritMonthly) p.militaryMerit += m.meritMonthly;
      if (m.affMonthly) state.resources.affectionPts += m.affMonthly;
    });

    // Royal Kin passive prestige and monthly court-suspicion relief
    if (state.isRoyalKin) {
      state.resources.reputation += 15;
      p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 1);
    }

    // Cross-year Specialty Trade Supply Contracts monthly dividend & maturity settlement
    let contractProfit = 0;
    if (Array.isArray(state.tradeContracts) && state.tradeContracts.length) {
      const activeContracts = [];
      for (const ct of state.tradeContracts) {
        const partnerClan = state.clans.find(c => c.id === ct.clanId);
        const goodDef = TRADE_GOODS.find(g => g.id === ct.goodId);
        if (!partnerClan || !goodDef) continue;
        if ((partnerClan.relation || 0) < -20) {
          addLog("alert", `【商約破裂 · ${partnerClan.name}】與「${partnerClan.name}」交惡決裂，「${goodDef.name}」跨年供貨合約提前終止！`);
          continue;
        }
        const monthlyCut = Math.round((28 + goodDef.basePrice * 0.22 + (partnerClan.allied ? 10 : 0)) * (1 + (p.stats.com || 40) * 0.004) * (edict.shopMult || 1.0));
        contractProfit += monthlyCut;
        ct.monthsLeft = (ct.monthsLeft || 1) - 1;
        if (ct.monthsLeft <= 0) {
          const bonus = TRADE_CONTRACT_CONFIG.maturityBonus;
          state.resources.silver += bonus;
          state.resources.reputation += TRADE_CONTRACT_CONFIG.maturityRep;
          partnerClan.relation = clamp((partnerClan.relation || 0) + TRADE_CONTRACT_CONFIG.maturityRel, -100, 100);
          state.contractsCompleted = (state.contractsCompleted || 0) + 1;
          addLog("player", `【跨年商約圓滿盤點 · ${partnerClan.name}】與「${partnerClan.name}」的「${goodDef.name}」十二個月供貨長約圓滿履約！領取歲末大盤點紅利 +${bonus} 兩、聲望 +${TRADE_CONTRACT_CONFIG.maturityRep}、兩族關係 +${TRADE_CONTRACT_CONFIG.maturityRel}！`);
          emit("toast", { kind: "gold", title: `商約圓滿盤點 +${bonus} 兩！`, body: `${partnerClan.name} · ${goodDef.name}長約履約完成！` });
        } else {
          activeContracts.push(ct);
        }
      }
      state.tradeContracts = activeContracts;
    }

    const netSilver = offSalary + fiefIncome + shopProfit + farmRent + mineProfit + contractProfit + clanOfficialBonus + branchIncome + swornSilver + keeperSavings - troopUpkeep - retainerPay - mansionUpkeep;
    state.resources.silver = Math.max(0, state.resources.silver + netSilver);

    // Moneyhouse loan monthly interest accrual and overdue enforcement
    let loanMonthlyInterest = 0;
    if (state.bankLoan && state.bankLoan.principal > 0) {
      const ln = state.bankLoan;
      loanMonthlyInterest = Math.max(5, Math.round(ln.principal * (ln.rate || 0.05)));
      ln.interestAccrued = (ln.interestAccrued || 0) + loanMonthlyInterest;
      const curAbsMonth = state.date.year * 12 + state.date.month;
      const dueAbsMonth = (ln.dueYear || state.date.year) * 12 + (ln.dueMonth || state.date.month);
      if (curAbsMonth > dueAbsMonth) {
        const totalOwed = ln.principal + ln.interestAccrued;
        if (state.resources.silver >= totalOwed) {
          state.resources.silver -= totalOwed;
          state.bankLoan = null;
          addLog("alert", `【錢莊到期扣還】通匯錢莊借款已屆還款期限，帳房已自動劃撥本息共 ${totalOwed} 兩結清債務。`);
          emit("toast", { kind: "gold", title: "錢莊借款已到期結清", body: `自動劃扣本息共 ${totalOwed} 兩。` });
        } else {
          const seized = Math.min(Math.floor(state.resources.silver), ln.interestAccrued);
          state.resources.silver -= seized;
          ln.interestAccrued = Math.max(0, ln.interestAccrued - seized);
          state.resources.reputation = Math.max(0, state.resources.reputation - 20);
          p.gauges.cleanRep = clamp((p.gauges.cleanRep || 50) - 4, 0, 100);
          p.mood = clamp(p.mood - 6, 0, 100);
          addLog("alert", `【錢莊逾期催債】通匯錢莊借款已過期未清（尚欠本息 ${ln.principal + ln.interestAccrued} 兩），掌櫃登門催討令門庭受損（聲望 -20、清譽 -4、心情 -6${seized > 0 ? `，先扣抵利息 ${seized} 兩` : ""}）！請速往「產業 → 商號與錢莊」還款。`);
          emit("toast", { kind: "crimson", title: "錢莊借款逾期催債！", body: `尚欠 ${ln.principal + ln.interestAccrued} 兩 · 聲望 -20 · 清譽 -4！` });
        }
      }
    }

    // Clan Treasury / Endowment monthly 3% compound interest & active Yizhuang charter dividends
    let treasuryInterest = 0;
    const hasBank = state.shops.some(s => s.typeId === "shop_bank");
    const stipendDef = CLAN_STIPEND_POLICIES.find(x => x.id === (state.clanStipendPolicy || "stipend_frugal")) || CLAN_STIPEND_POLICIES[0];
    const stipendActive = stipendDef.id !== "stipend_frugal" && (state.clanTreasury || 0) >= (stipendDef.reqTreasury || 300);
    if ((state.clanTreasury || 0) > 0 && (clanTier.rank >= 2 || hasBank)) {
      const cap = hasBank ? 1000 : 600;
      const grossInt = Math.min(cap, Math.floor(state.clanTreasury * 0.03));
      treasuryInterest = stipendActive ? Math.floor(grossInt * (stipendDef.keepInterest || 1.0)) : grossInt;
      state.clanTreasury += treasuryInterest;
    }
    if (stipendActive) {
      if (stipendDef.id === "stipend_scholars") {
        const aliveKids = state.children.filter(c => c.alive);
        aliveKids.forEach(c => {
          c.stats.lit = clamp((c.stats.lit || 20) + 1, 1, 100);
          c.stats.sch = clamp((c.stats.sch || 20) + 1, 1, 100);
        });
        state.resources.reputation += 8;
      } else if (stipendDef.id === "stipend_relief") {
        state.resources.reputation += 22;
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 3, 0, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 4, 0, 100);
      } else if (stipendDef.id === "stipend_war") {
        state.fief.morale = clamp((state.fief.morale || 65) + 5, 10, 100);
        p.militaryMerit += 15;
      }
    }

    const hasClanPregnant = !!(p.pregnancy || state.npcs.some(n => n.alive && n.pregnancy && n.pregnancy.isPlayerChild));
    const taiyangGrain = (homePrefObj && homePrefObj.activeDecree === "dec_taiyang" && hasClanPregnant) ? 6 : 0;
    if (taiyangGrain > 0) {
      addLog("player", `【胎養令賜穀】本郡施行胎養令，官倉按月賜下胎養精穀 +${taiyangGrain} 擔以供族中孕夫安胎滋補！`);
    }
    const fiefGranaryGrain = (fb.fief_granary || 0) * 14;
    const totalGrainIn = farmGrain + shopGrain + taiyangGrain + fiefGranaryGrain;
    const grainUse = Math.max(5, state.children.filter(c => c.alive).length * 2 + Math.round(state.fief.troops * 0.08));
    state.resources.grain = Math.max(0, state.resources.grain + totalGrainIn - grainUse);

    // Steward auto-buy grain protection when main_hall >= 2 and grain runs low (tracks era grain market price)
    const autoGrainCost = Math.round(70 * (era.grainPriceMult || 1.0));
    if (state.stewardAuto.autoBuyGrain && (b.main_hall || 0) >= 2 && state.resources.grain < 20 && state.resources.silver >= autoGrainCost) {
      state.resources.silver -= autoGrainCost;
      state.resources.grain += 55;
      addLog("player", `【總管自動補糧】府邸總管見存糧將盡，依「${era.name}」時價自動撥銀 ${autoGrainCost} 兩採購米糧 55 擔，化解斷糧之憂！`);
    }

    // Natural decay of court suspicion (wanted) when protagonist maintains upright clean reputation
    if ((p.gauges.wanted || 0) > 0 && p.gauges.cleanRep >= 50) {
      const wantedDecay = (!state.courtFaction || state.courtFaction === "fac_none") ? 3 : 2;
      p.gauges.wanted = Math.max(0, p.gauges.wanted - wantedDecay);
    }
    // High court suspicion triggers monthly Censorate scrutiny and financial/reputation pressure
    if ((p.gauges.wanted || 0) >= 60) {
      const scrutinyFine = Math.min(45, Math.floor(state.resources.silver));
      state.resources.silver -= scrutinyFine;
      state.resources.reputation = Math.max(0, state.resources.reputation - 18);
      p.mood = clamp(p.mood - 8, 0, 100);
      addLog("alert", `【朝廷忌憚 · 御史彈劾】因朝中猜忌過深（忌憚 ${Math.round(p.gauges.wanted)}），言官接連上疏核查府邸帳目，打點消災失銀 -${scrutinyFine} 兩、聲望 -18、心情 -8！請速透過朝官「託請同僚消忌」、門客「暗探闢謠」或維持清譽 ≥ 50 逐月化解。`);
      emit("toast", { kind: "crimson", title: "御史彈劾 · 朝廷忌憚過高", body: `失銀 -${scrutinyFine} · 聲望 -18 · 忌憚≥50更將暫緩升官！` });
    }

    // Monthly mood & inner-court harmony real consequences and synergy
    if (p.mood <= 20) {
      p.health = clamp(p.health - 4, 5, 100);
      p.stamina = clamp(p.stamina - 15, 0, 100);
      addLog("alert", `【憂鬱損神】家主心緒積鬱過重（心情 ${Math.round(p.mood)}），氣血受損（健康 -4、體力 -15），宜暫歇飲酒、賞戲或逛市井散心！`);
      emit("toast", { kind: "crimson", title: "心緒低迷損神", body: "心情過低導致健康 -4，請修繕園林、辦宴或閒逛解憂！" });
    }
    const partnerList = state.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort));
    // Post-marriage monthly household intimacy duty check for the previous month
    const prevMonth = state.date.month === 1 ? 12 : state.date.month - 1;
    const prevYear = state.date.month === 1 ? state.date.year - 1 : state.date.year;
    const prevStamp = prevYear * 100 + prevMonth;
    const prevMarriedPartners = partnerList.filter(n => !n.marriedYear || (n.marriedYear * 100 + (n.marriedMonth || 1)) <= prevStamp);
    const allLatePreg = prevMarriedPartners.length > 0 && prevMarriedPartners.every(n => n.pregnancy && n.pregnancy.days >= 240);
    const playerTooIll = p.health <= 25 || (p.pregnancy && p.pregnancy.days >= 240);
    if (prevMarriedPartners.length > 0 && state.monthlyRoomDoneMonth !== prevStamp && !allLatePreg && !playerTooIll) {
      p.gauges.harmony = clamp(p.gauges.harmony - 8, 0, 100);
      prevMarriedPartners.forEach(n => {
        n.affinity = clamp(n.affinity - 4, -100, 100);
        n.desire = clamp((n.desire || 0) + 10, 0, 100);
      });
      const pNames = prevMarriedPartners.map(n => n.name);
      addLog("romance", `【冷落內宅 · 月房未行】上月未曾赴暖閣與正側室（${pNames.join("、")}）行房溫存，枕邊人獨守紅燭頗生幽怨（後宅和睦 -8、好感各 -4、情動 +10；本月請於左側「家主月房」擇正室、側君或正側全行）。`, pNames);
      emit("toast", { kind: "plum", title: "上月未行月房 · 內宅幽怨", body: "正側室好感 -4 · 和睦 -8，本月請於左側「家主月房」溫存！" });
    }
    if (partnerList.length > 0 && p.gauges.harmony <= 35) {
      state.resources.reputation = Math.max(0, state.resources.reputation - 12);
      partnerList.forEach(n => { n.affinity = clamp(n.affinity - 4, -100, 100); });
      addLog("alert", `【後宅失和】內宅醋海波瀾未平（和睦 ${Math.round(p.gauges.harmony)}），正側室皆覺委屈（好感各 -4、聲望 -12），宜修繕暖閣湯池或過節設宴安撫！`);
      emit("toast", { kind: "crimson", title: "後宅失和警示", body: "正側室好感下降，請修暖閣湯池或辦雅宴安撫！" });
    } else if (p.mood >= 85 && p.gauges.harmony >= 85) {
      state.resources.reputation += 10;
      p.stamina = clamp(p.stamina + 10, 0, 100);
    }

    // Gentle natural mean-reversion on fortuneMeter toward equilibrium (0)
    if ((state.fortuneMeter || 0) > 0) state.fortuneMeter = Math.max(0, state.fortuneMeter - 4);
    else if ((state.fortuneMeter || 0) < 0) state.fortuneMeter = Math.min(0, state.fortuneMeter + 4);

    // Grain shortage famine check in chaotic times
    if (state.resources.grain <= 0) {
      p.health = clamp(p.health - 6, 5, 100);
      p.mood = clamp(p.mood - 8, 0, 100);
      state.fief.morale = clamp(state.fief.morale - 10, 10, 100);
      addLog("alert", `【斷糧危機】亂世糧竭！府中存糧告罄，氣血與士氣受損（健康 -6、心情 -8），請速往「碼頭扛包」領粗糧或向米糧行批發購糧！`);
      emit("toast", { kind: "crimson", title: "府中斷糧危機！", body: "請速往「市井打工 → 碼頭扛包」領粗糧或赴糧行採購！" });
    }

    // Monthly gambling addiction relapse check if left uncured
    if ((state.gambleAddiction || 0) >= 35) {
      p.mood = clamp(p.mood - 6, 0, 100);
      p.gauges.cleanRep = clamp(p.gauges.cleanRep - 3, 0, 100);
      if (state.resources.silver > 30 && Math.random() < 0.35) {
        const lostBet = Math.min(45, state.resources.silver);
        state.resources.silver -= lostBet;
        addLog("alert", `【賭癮未戒】心魔難抑又往賭坊擲去 ${lostBet} 兩（清譽 -3、心情 -6），請速往宗祠跪香或尋郎中施針戒癮！`);
      } else {
        addLog("alert", "【賭癮纏身】未戒之賭念擾神失眠（清譽 -3、心情 -6），可赴宗祠跪香或尋郎中施針戒癮。");
      }
    } else if ((state.gambleAddiction || 0) > 0) {
      state.gambleAddiction = Math.max(0, state.gambleAddiction - 2);
    }

    // Unfortified mansion bandit raid risk if storing substantial wealth without walls, guards, or Moyi decree
    const hasMoyi = homePrefObj && homePrefObj.activeDecree === "dec_moyi";
    if (hasMoyi) state.resources.reputation += 15;
    const pactRaidFactor = bloodPactCount > 0 ? 0.65 : 1.0;
    const reliefRaidFactor = (stipendActive && stipendDef.id === "stipend_relief") ? 0.75 : 1.0;
    const bladeRaidFactor = (hasHeirloom("hl_blade") ? 0.75 : 1.0) * (hasTomb("tomb_guardian") ? 0.85 : 1.0);
    const raidChance = ((state.clanStance === "stance_martial") ? 0.11 : 0.22) * pactRaidFactor * reliefRaidFactor * bladeRaidFactor * (era.raidMult || 1.0);
    if (!hasMoyi && state.resources.silver > 240 && homePrefObj && !homePrefObj.pacified && (b.gate_wall || 0) < 1 && (state.guards || 0) < 1 && Math.random() < raidChance) {
      const stolen = Math.min(120, Math.round(state.resources.silver * 0.1));
      state.resources.silver = Math.max(0, state.resources.silver - stolen);
      addLog("alert", `【亂匪夜劫】因祖宅「塢堡圍牆」尚未修築且無護院守門，流寇趁夜翻牆掠去現銀 ${stolen} 兩！速築塢堡或僱護院自保！`);
      emit("toast", { kind: "crimson", title: `遭流寇夜劫 -${stolen} 兩`, body: "亂世須盡快修復「塢堡圍牆」並僱傭護院！" });
    }

    const homePref = state.prefectures.find(pr => pr.id === state.homePrefId);
    if (homePref && homePref.activeDecree === "dec_qingmiao") p.officialMerit += 18;

    state.banquetDoneThisMonth = false;
    state.debateDoneThisMonth = false;
    state.clans.forEach(cl => { cl.diploUsedThisMonth = false; enforceClanAllianceConsistency(cl); });
    state.npcs.forEach(n => { n.visitedThisMonth = false; n.occUsedThisMonth = false; n.sparredThisMonth = false; n.datedThisMonth = false; n.marriedActThisMonth = false; n.trystThisMonth = false; });
    state.children.forEach(c => { c.educatedThisMonth = false; });

    // Retainer monthly active duties: tutors educate young children, spies gather clues/silver
    const activeTutors = state.npcs.filter(n => n.isRetainer && n.alive && n.retainerDuty === "tutor");
    if (activeTutors.length && state.children.some(c => c.alive && c.age >= 5 && c.age <= 17)) {
      state.children.filter(c => c.alive && c.age >= 5 && c.age <= 17).forEach(c => {
        c.stats.lit = clamp(c.stats.lit + activeTutors.length, 1, 100);
        c.stats.sch = clamp(c.stats.sch + Math.ceil(activeTutors.length * 0.6), 1, 100);
      });
      addLog("player", `【族學授課】西席門客（${activeTutors.map(x => x.name).join("、")}）本月悉心講學，族中幼童少年文才與計謀穩步增長！`, activeTutors.map(x => x.name));
    }
    // Monthly Clan Academy disciples progression, graduation, and permanent graduated alumni dividends
    if (Array.isArray(state.clanDisciples) && state.clanDisciples.length) {
      const studyStep = 1 + ((activeTutors.length > 0 || hasHeirloom("hl_inkstone")) ? 1 : 0);
      const remaining = [];
      for (const disc of state.clanDisciples) {
        disc.studyMonths = (disc.studyMonths || 0) + studyStep;
        if (disc.studyMonths >= 12) {
          if (disc.track === "lit") {
            state.graduatedLitDisciples = (state.graduatedLitDisciples || 0) + 1;
            state.resources.reputation += 65;
            p.officialMerit += 40;
            p.gauges.cleanRep = clamp(p.gauges.cleanRep + 4, 0, 100);
            addLog("player", `【桃李出師 · 文脈門生】宗族書院文生「${disc.name}」學滿出師登科入仕！感念師恩報效門庭（聲望 +65、政績 +40、清譽 +4，今後每月持續貢獻聲望與政績）！`);
            emit("toast", { kind: "gold", title: `門生出師 · ${disc.name}`, body: "文生登科立業！聲望 +65 · 政績 +40 · 清譽 +4！" });
          } else {
            state.graduatedMarDisciples = (state.graduatedMarDisciples || 0) + 1;
            state.resources.reputation += 65;
            p.militaryMerit += 40;
            state.fief.morale = clamp((state.fief.morale || 65) + 5, 10, 100);
            addLog("player", `【桃李出師 · 武門高徒】演武場武徒「${disc.name}」藝成出師投效邊軍！永為家族外援（聲望 +65、軍功 +40、士氣 +5，今後每月貢獻軍功並永久提升沙場戰力）！`);
            emit("toast", { kind: "gold", title: `武徒出師 · ${disc.name}`, body: "藝成從戎報恩！聲望 +65 · 軍功 +40 · 戰力永久提升！" });
          }
          unlockAchievement("ach_clan_disciples");
        } else {
          remaining.push(disc);
        }
      }
      state.clanDisciples = remaining;
    }
    if ((state.graduatedLitDisciples || 0) > 0) {
      state.resources.reputation += Math.min(24, state.graduatedLitDisciples * 4);
      p.officialMerit += Math.min(18, state.graduatedLitDisciples * 3);
    }
    if ((state.graduatedMarDisciples || 0) > 0) {
      p.militaryMerit += Math.min(18, state.graduatedMarDisciples * 3);
    }
    const activeSpies = state.npcs.filter(n => n.isRetainer && n.alive && n.retainerDuty === "spy");
    activeSpies.forEach(sp => {
      if (!state.revenge.resolved && Math.random() < 0.32) {
        gainRevengeClue(1, `暗探門客 ${sp.name} 深入茶肆暗市探得黑風寨密線`);
      } else if (Math.random() < 0.45) {
        const intelSilver = randInt(45, 95);
        state.resources.silver += intelSilver;
        addLog("player", `【暗探回報】門客 ${sp.name} 送回商路內幕，替家族賺回差價 ${intelSilver} 兩。`, [sp.name]);
      }
    });

    if (p.health <= 25) {
      emit("toast", { kind: "crimson", title: "氣血垂危警示", body: `家主健康僅餘 ${Math.round(p.health)}，請速往「靜心歇息」或尋坐堂郎中診治！` });
    }
    if (SEASONAL_FESTIVALS[state.date.month]) {
      const f = SEASONAL_FESTIVALS[state.date.month];
      emit("toast", { kind: "gold", title: `歲時佳節 · ${f.name}`, body: "本月適逢傳統節慶，可於「宗族殿堂」設宴同慶！" });
    }
    refreshMonthlyTasks();
    refreshGazette();

    if (state.stewardAuto.greetFollowed) {
      state.npcs.filter(n => n.followed && n.alive).forEach(n => { n.affinity = clamp(n.affinity + 1, -100, 100); });
    }

    addLog("player", `【月度結算 · ${era.name}】俸祿/封地 +${offSalary + fiefIncome}、商鋪 +${shopProfit}、農莊 +${farmRent}${mineProfit > 0 ? `、山場礦脈 +${mineProfit}` : ""}${contractProfit > 0 ? `、特產商約 +${contractProfit}` : ""}${clanOfficialBonus > 0 ? `、官脈 +${clanOfficialBonus}` : ""}${branchIncome > 0 ? `、外郡別院 +${branchIncome}` : ""}${swornSilver > 0 ? `、金蘭相助 +${swornSilver}` : ""}${keeperSavings > 0 ? `、${keeper.name}理家節流 +${keeperSavings}` : ""}、開銷 -${troopUpkeep + retainerPay + mansionUpkeep}（淨收支 ${netSilver >= 0 ? "+" : ""}${netSilver} 兩，糧草 +${totalGrainIn}${treasuryInterest > 0 ? `，族庫義莊孳息 +${treasuryInterest} 兩` : ""}${loanMonthlyInterest > 0 ? `，錢莊月息記帳 +${loanMonthlyInterest} 兩` : ""}）。`);

    runAutonomousWorldMonth();

    const metPool = state.npcs.filter(n => n.alive && n.met && n.clanId !== "clan_bandit");
    const letterChance = hasTrait(p, "命犯桃花") ? 0.85 : 0.65;
    if (metPool.length && Math.random() < letterChance) {
      const sender = pick(metPool);
      const ltr = NarrativeEngine.generateLetter(state, sender);
      state.letters.unshift(ltr);
      if (state.letters.length > 35) state.letters.length = 35;
      emit("toast", { kind: "plum", title: `飛鴿傳書 · ${sender.name}`, body: ltr.subject, letterId: ltr.id });
    }
    // Provincial Branch Lords, appointed official clan children, or unmarried adult children (18+) may send monthly correspondence
    const stationedChildren = state.children.filter(c => {
      if (!c.alive) return false;
      const isLord = Object.entries(state.branchLords || {}).some(([pid, cid]) => cid === c.id && (state.clanBranches || []).includes(pid));
      const isUnmarriedAdult = c.age >= 18 && (!c.spouseName || c.spouseWidowed);
      return isLord || !!c.recommendedOffice || isUnmarriedAdult;
    });
    if (stationedChildren.length && Math.random() < 0.38) {
      const chSender = pick(stationedChildren);
      const lordEntry = Object.entries(state.branchLords || {}).find(([pid, cid]) => cid === chSender.id && (state.clanBranches || []).includes(pid));
      const prefName = lordEntry ? (state.prefectures.find(pr => pr.id === lordEntry[0])?.name || "") : "";
      const officialTitle = chSender.recommendedOffice ? (OFFICIAL_RANKS[chSender.officialRank || 1]?.title || "在官族嗣") : "";
      const cLtr = NarrativeEngine.generateChildLetter(state, chSender, { prefName, officialTitle });
      state.letters.unshift(cLtr);
      if (state.letters.length > 35) state.letters.length = 35;
      emit("toast", { kind: "gold", title: `外放族嗣家書 · ${chSender.name}`, body: cLtr.subject, letterId: cLtr.id });
    }

    // Tick active prefecture disasters and occasionally trigger new calamities in Year 2+ (House of Legacy relief loop)
    state.prefectures.forEach(pr => {
      if (pr.disaster) {
        pr.disaster.monthsLeft = (pr.disaster.monthsLeft || 1) - 1;
        if (pr.disaster.monthsLeft <= 0) {
          const dDef = PREFECTURE_DISASTERS.find(x => x.id === pr.disaster.id);
          pr.disaster = null;
          addLog("world", `【郡邑災情漸退】「${pr.name}」之${dDef ? dDef.name : "天災"}歷經數月已逐漸平息，商旅農事重回常軌。`);
        }
      }
    });
    const activeDisCount = state.prefectures.filter(pr => !!pr.disaster).length;
    if (state.date.year >= 2 && activeDisCount < 2 && Math.random() < 0.22) {
      const pacClear = state.prefectures.filter(pr => pr.pacified && !pr.disaster);
      const ownClear = pacClear.filter(pr => pr.id === state.homePrefId || (state.clanBranches || []).includes(pr.id));
      const targetPool = (ownClear.length && Math.random() < 0.62) ? ownClear : pacClear;
      if (targetPool.length) {
        const hitPref = pick(targetPool);
        const disDef = pick(PREFECTURE_DISASTERS);
        hitPref.disaster = { id: disDef.id, monthsLeft: 4 };
        const isOwn = hitPref.id === state.homePrefId || (state.clanBranches || []).includes(hitPref.id);
        addLog("alert", `【九州郡邑天災 · ${hitPref.name}】「${hitPref.name}」突發${disDef.name}！${isOwn ? "此郡關涉我族祖宅或外郡別院收成，請速赴「九州輿圖」撥銀或開倉賑災！" : "可前往「九州輿圖」出資賑災博取清望、政績與消忌！"}`);
        emit("toast", { kind: "crimson", title: `${hitPref.name}突發${disDef.name}！`, body: "請至「九州輿圖」撥銀或開倉放糧賑災！" });
      }
    }

    if (state.date.month === 3 && p.examRank === 0) {
      emit("toast", { kind: "gold", title: "春季童試開考", body: "本郡童試現已開啟，可前往「科舉仕途」應試考取秀才！" });
    } else if (state.date.month === 8 && state.date.year % 3 === 0 && p.examRank === 1) {
      emit("toast", { kind: "gold", title: "三年鄉試開榜", body: "秋闈鄉試已開，秀才可赴試爭奪舉人解元！" });
    }

    const r = Math.random();
    if (r < 0.28 && !state.pendingEvent) {
      state.pendingEvent = NarrativeEngine.generateRandomEvent(state);
      pauseTimer();
      emit("event", state.pendingEvent);
    } else if (r < 0.44 && state.mansion.ancestral_hall >= 1) {
      const dream = pick(NarrativeEngine.ANCESTOR_DREAMS);
      state.resources.reputation += 15;
      p.mood = clamp(p.mood + 6, 0, 100);
      addLog("player", `【宗祠先靈託夢】${dream}（聲望 +15、心情 +6）`);
    }
  }

  function runAutonomousWorldMonth() {
    const aliveNpcs = state.npcs.filter(n => n.alive);
    if (aliveNpcs.length < 4) return;

    const a = pick(aliveNpcs);
    const b = pick(aliveNpcs.filter(n => n.id !== a.id));
    const roll = Math.random();
    if (roll < 0.30) {
      a.stats.lit = clamp(a.stats.lit + 1, 1, 100);
      const prefName = PREFECTURES.find(pr => pr.id === a.prefId)?.name || "京城";
      addLog("world", `【九州文壇】${a.name}於${prefName}書院賦詩論策驚艷四座，為各大名門交口稱讚。`, [a.name]);
    } else if (roll < 0.55) {
      const nonBanditClans = state.clans.filter(c => c.id !== "clan_bandit");
      if (nonBanditClans.length >= 2) {
        const clA = pick(nonBanditClans);
        const clB = pick(nonBanditClans.filter(x => x.id !== clA.id));
        if (Math.random() < 0.52) {
          clA.power = clamp(clA.power + 3, 15, 100);
          clB.power = clamp(clB.power - 3, 15, 100);
          addLog("world", `【亂世門閥角力】「${clA.name}」於漕運鹽路壓倒「${clB.name}」，雙方威勢此消彼長（${clA.name} ${clA.power} / ${clB.name} ${clB.power}）。`);
        } else {
          clA.power = clamp(clA.power + 2, 15, 100);
          clB.power = clamp(clB.power + 2, 15, 100);
          addLog("world", `【九州望族合盟】「${clA.name}」與「${clB.name}」於亂世中互換庚帖聯姻互保，兩族聲威俱漲。`);
        }
      }
    } else if (roll < 0.80) {
      // Exclude player spouses/consorts, committed lovers (loveToken / deep followed), prior-gen elders, child in-laws, and unbroken Qingguan courtesans from off-screen encounters
      const isOffscreenProtected = n => n.isSpouse || n.isSideConsort || !!n.loveToken || (Array.isArray(n.betrothalRites) && n.betrothalRites.length > 0) || (n.followed && n.affinity >= 55) || n.marriedToChildId || n.isPriorGenElder || n.relation === "先代長輩";
      const topCands = aliveNpcs.filter(n => (n.role === "攻" || n.role === "互攻") && !isOffscreenProtected(n));
      const botCands = aliveNpcs.filter(n => (n.role === "受" || n.role === "互攻") && !isOffscreenProtected(n) && !n.pregnancy && !(n.followed && n.occId === "occ_courtesan" && n.virginity?.chuzi));
      if (topCands.length && botCands.length) {
        const topN = pick(topCands);
        const compatibleBots = botCands.filter(x => x.id !== topN.id && ((topN.clanId === "clan_bandit") === (x.clanId === "clan_bandit")));
        const botN = compatibleBots.length ? pick(compatibleBots) : null;
        if (botN) {
          const dStr = `第${state.date.year}年${state.date.month}月${state.date.day}日`;
          if (!topN.virginity) topN.virginity = createVirginity(true, true);
          if (!botN.virginity) botN.virginity = createVirginity(true, true);
          if (topN.virginity.yuanyang) { topN.virginity.yuanyang = false; topN.virginity.firstTopWith = botN.name; if (!topN.virginity.firstNightDate) topN.virginity.firstNightDate = dStr; }
          if (botN.virginity.chuzi) { botN.virginity.chuzi = false; botN.virginity.firstBottomWith = topN.name; if (!botN.virginity.firstNightDate) botN.virginity.firstNightDate = dStr; }
          const conceived = botN.age <= 55 && Math.random() < state.settings.pregnancyRate;
          if (conceived) {
            botN.pregnancy = { fatherId: topN.id, fatherName: topN.name, carrierName: botN.name, days: 1, fetalHealth: 82, isPlayerChild: false };
          }
          const vignette = NarrativeEngine.buildNpcIntimacyLog(topN, botN, conceived);
          addLog("romance", `【紅塵軼聞】${vignette}`, [topN.name, botN.name]);
        }
      }
    } else {
      const rebelPref = state.prefectures.find(pr => !pr.pacified);
      if (rebelPref) addLog("alert", `【邊關軍情】${rebelPref.name}叛軍與黑風匪眾再度劫掠商道，朝廷催促各郡世家協同平叛。`);
    }

    // Chaotic-era inter-clan active aid from allies/blood-pact clans or sabotage from bitter rival clans
    const allyPool = state.clans.filter(c => (c.allied || c.bloodPact) && c.id !== "clan_bandit");
    if (allyPool.length && Math.random() < 0.25) {
      const ac = pick(allyPool);
      if (ac.bloodPact && Math.random() < 0.55) {
        state.resources.grain += 16;
        state.resources.reputation += 15;
        addLog("player", `【盟族馳援】歃血盟友「${ac.name}」遣使送來亂世備荒軍糧 +16 擔，並聯名上書美言我族（聲望 +15）！`);
      } else {
        const div = 75 + Math.round(ac.power * 0.4);
        state.resources.silver += div;
        addLog("player", `【商盟紅利】盟族「${ac.name}」轉交跨郡聯營貨運結餘紅利 +${div} 兩白銀。`);
      }
    }
    const enemyPool = state.clans.filter(c => c.id !== "clan_bandit" && c.relation <= -40 && c.power >= 30);
    if (enemyPool.length && Math.random() < 0.22) {
      const ec = pick(enemyPool);
      const hasCounter = state.clanStance === "stance_martial" || state.npcs.some(n => n.alive && n.isRetainer && n.retainerDuty === "spy");
      if (hasCounter) {
        state.resources.reputation += 15;
        addLog("player", `【識破敵族暗算】仇敵「${ec.name}」欲暗中截貨造謠，被我族戒備與暗探早早截獲反將一軍（聲望 +15）！`);
      } else {
        const hurt = Math.min(55, Math.floor(state.resources.silver));
        state.resources.silver -= hurt;
        state.resources.reputation = Math.max(0, state.resources.reputation - 14);
        addLog("alert", `【敵族暗中掣肘】交惡世家「${ec.name}」趁亂散佈謠言並卡壓貨路（銀兩 -${hurt}、聲望 -14；委任暗探門客或轉入塢堡戒嚴可防範）！`);
      }
    }
  }

  // ==================== PLAYER ACTIONS ====================

  function setPersonalAction(type, targetNpcId = null) {
    if (!state) return;
    if (type === "bond" && targetNpcId) {
      const target = state.npcs.find(n => n.id === targetNpcId && n.alive);
      if (target && (target.marriedToChildId || target.isPriorGenElder || target.relation === "先代長輩")) {
        return emit("toast", { kind: "crimson", title: "尊禮守序", body: `${target.name} 乃家族長輩或姻親，請以登門拜訪與贈禮敬重相待。` });
      }
      if (target && state.modeId === "pure_love") {
        const mainSp = state.npcs.find(n => n.alive && n.isSpouse);
        if (mainSp && mainSp.id !== target.id) {
          return emit("toast", { kind: "plum", title: "純愛專情誓約", body: `「一生一世一雙人」模式下既已迎立正室「${mainSp.name}」，當專情相守不與外人日日曖昧相處！` });
        }
      }
    }
    state.currentAction = { type, targetNpcId, progress: 0 };
    emit("update", state);
  }

  function upgradeBuilding(buildingId) {
    if (!state) return false;
    const def = MANSION_BUILDINGS.find(b => b.id === buildingId);
    if (!def) return false;
    const cur = state.mansion[buildingId] || 0;
    if (cur >= def.maxLv) return false;
    const cost = Math.round(def.baseCost * Math.pow(1.48, cur));
    if (state.resources.silver < cost) { emit("toast", { kind: "crimson", title: "銀兩不足", body: `修繕升級「${def.name}」需 ${cost} 兩白銀。` }); return false; }
    state.resources.silver -= cost;
    state.mansion[buildingId] = cur + 1;
    state.resources.reputation += 20 + cur * 10;
    addLog("player", `【府邸營造】耗銀 ${cost} 兩，將「${def.name}」${cur === 0 ? "從廢墟修復落成" : `擴建至 Lv.${cur + 1}`}（家族聲望 +${20 + cur * 10}）！`);
    emit("toast", { kind: "jade", title: `${def.name} Lv.${cur + 1}`, body: cur === 0 ? "殘垣煥然一新，族運漸興！" : "府邸氣象更添華貴！" });
    checkAchievements();
    emit("update", state);
    return true;
  }

  function buyShop(typeId) {
    if (!state) return false;
    const def = SHOP_TYPES.find(s => s.id === typeId);
    const tier = getClanTier(state.resources.reputation);
    if (!def) return false;
    if (typeId === "shop_bank" && tier.rank < 3) { emit("toast", { kind: "crimson", title: "聲望未足", body: "開設「通匯錢莊」需家族達「縣中大戶」（3 階）以上。" }); return false; }
    if (state.shops.length >= tier.maxShops) { emit("toast", { kind: "crimson", title: "商鋪已達上限", body: `當前家族等級最多經營 ${tier.maxShops} 間商鋪，請先提升家族聲望。` }); return false; }
    if (state.resources.silver < def.cost) { emit("toast", { kind: "crimson", title: "銀兩不足", body: `購置「${def.name}」需 ${def.cost} 兩。` }); return false; }
    state.resources.silver -= def.cost;
    const prefName = PREFECTURES.find(p => p.id === state.currentPrefId)?.name || "郡城";
    state.shops.push({ id: "shop_" + Date.now() + "_" + randInt(10, 99), typeId, name: `${prefName}${state.clanName.slice(0, 1)}記${def.name}`, prefId: state.currentPrefId, level: 1, managerNpcId: null });
    state.resources.reputation += 25;
    addLog("player", `【購置產業】耗銀 ${def.cost} 兩於${prefName}開張「${def.name}」，每月源源生財！`);
    checkAchievements();
    emit("update", state);
    return true;
  }

  function upgradeShop(shopId) {
    if (!state) return false;
    const s = state.shops.find(x => x.id === shopId);
    const def = s && SHOP_TYPES.find(t => t.id === s.typeId);
    if (!s || !def || s.level >= 5) return false;
    const cost = Math.round(def.cost * 0.85 * s.level);
    if (state.resources.silver < cost) { emit("toast", { kind: "crimson", title: "銀兩不足", body: `擴建此商鋪需 ${cost} 兩。` }); return false; }
    state.resources.silver -= cost;
    s.level += 1;
    addLog("player", `【商鋪擴建】「${s.name}」擴充門面至 Lv.${s.level}，月盈利大幅提升。`);
    checkAchievements();
    emit("update", state);
    return true;
  }

  function buyFarm() {
    if (!state) return false;
    const tier = getClanTier(state.resources.reputation);
    if (state.farms.length >= tier.maxFarms) { emit("toast", { kind: "crimson", title: "農莊上限", body: `當前家族等級最多購置 ${tier.maxFarms} 座農莊。` }); return false; }
    const cost = 360 + state.farms.length * 220;
    if (state.resources.silver < cost) { emit("toast", { kind: "crimson", title: "銀兩不足", body: `置辦新農莊需 ${cost} 兩。` }); return false; }
    state.resources.silver -= cost;
    const prefName = PREFECTURES.find(p => p.id === state.currentPrefId)?.name || "郡城";
    state.farms.push({ id: "farm_" + Date.now() + "_" + randInt(100, 999), name: `${prefName}${state.clanName.slice(0, 1)}氏莊園 ${state.farms.length + 1}`, prefId: state.currentPrefId, area: 3, farmers: 6, hasSteward: false });
    state.resources.reputation += 30;
    addLog("player", `【置辦田產】耗銀 ${cost} 兩買下「${prefName}農莊」，已招來 6 戶流民開墾水田茶園。`);
    checkAchievements();
    emit("update", state);
    return true;
  }

  function expandFarm(farmId) {
    if (!state) return false;
    const f = state.farms.find(x => x.id === farmId);
    if (!f || f.area >= 10) return false;
    const cost = 220 * f.area;
    if (state.resources.silver < cost) { emit("toast", { kind: "crimson", title: "銀兩不足", body: `擴墾田畝與魚塘需 ${cost} 兩。` }); return false; }
    state.resources.silver -= cost;
    f.area += 1;
    f.farmers = Math.min(f.area * 10, f.farmers + 4);
    let stewardNote = "";
    if (f.farmers >= 20 && !f.hasSteward) {
      f.hasSteward = true;
      stewardNote = "，農戶已滿二十人即時設立莊頭！";
    }
    addLog("player", `【擴建農莊】「${f.name}」添築水田、茶樹與農房，規模擴至 ${f.area} 頃${stewardNote}`);
    checkAchievements();
    emit("update", state);
    return true;
  }

  function buyHouse() {
    if (!state) return false;
    const cost = 260 + state.houses * 120;
    if (state.resources.silver < cost) { emit("toast", { kind: "crimson", title: "銀兩不足", body: `購置民居安置門客需 ${cost} 兩。` }); return false; }
    state.resources.silver -= cost;
    state.houses += 1;
    addLog("player", `【購置民居】花費 ${cost} 兩購得城中民居一處，可多安置 2 名門客。`);
    emit("update", state);
    return true;
  }

  // Regional specialty arbitrage pricing across all 13 prefectures (origin discount -22%, non-origin scarcity +12%..+24%)
  function getLocalCommodityPrice(goodId, prefId = null) {
    if (!state) return null;
    const mp = state.marketPrices[goodId];
    const good = TRADE_GOODS.find(g => g.id === goodId);
    if (!mp || !good) return null;
    const pid = prefId || state.currentPrefId || state.homePrefId;
    const pref = state.prefectures.find(pr => pr.id === pid) || PREFECTURES.find(pr => pr.id === pid);
    const isOrigin = !!(pref && good.specialtyKey && pref.specialty === good.specialtyKey);
    const commShift = pref ? ((pref.comm || 75) - 70) * 0.0025 : 0;
    const mult = isOrigin ? 0.78 : clamp(1.16 + commShift, 1.12, 1.24);
    const localPrice = Math.max(8, Math.round(mp.price * mult));
    const hasBranch = (state.clanBranches || []).includes(pid);
    const buyMult = (hasHeirloom("hl_abacus") ? 0.95 : 1.0) * (hasBranch ? 0.96 : 1.0);
    const buyPrice = buyMult < 1.0 ? Math.max(6, Math.round(localPrice * buyMult)) : localPrice;
    const hasFeeWaiver = state.doctrineId === "doc_commerce" || state.shops.some(s => s.typeId === "shop_bank");
    const feeRate = hasFeeWaiver ? 0 : (state.courtFaction === "fac_shangfa" ? 0.025 : 0.05);
    const tag = isOrigin ? "產地低價 -22%" : (mult >= 1.18 ? "異地緊俏" : "異地行價");
    return { price: localPrice, buyPrice, hasBranch, baseMarket: mp.price, trend: mp.trend, isOrigin, tag, feeRate, prefName: pref ? pref.name : "本郡" };
  }

  function tradeCommodity(goodId, qty, isBuy) {
    if (!state || qty <= 0) return;
    const good = TRADE_GOODS.find(g => g.id === goodId);
    const loc = getLocalCommodityPrice(goodId);
    if (!loc || !good) return;
    const owned = state.inventory.goods[goodId] || 0;
    if (isBuy) {
      const unitPrice = loc.buyPrice || loc.price;
      const cost = unitPrice * qty;
      if (state.resources.silver < cost) return emit("toast", { kind: "crimson", title: "銀兩不足", body: `於${loc.prefName}購入 ${qty} ${good.unit}${good.name} 需 ${cost} 兩。` });
      state.resources.silver -= cost;
      state.inventory.goods[goodId] = owned + qty;
      const discNote = unitPrice < loc.price ? "（紫檀如意算盤 -5% 進價）" : "";
      addLog("player", `【行市進貨】於${loc.prefName}（${loc.tag}）以單價 ${unitPrice} 兩買入 ${qty} ${good.unit}「${good.name}」${discNote}。`);
    } else {
      const sellQty = Math.min(owned, qty);
      if (sellQty <= 0) return;
      const gross = loc.price * sellQty;
      const fee = Math.round(gross * loc.feeRate);
      const gain = Math.max(1, gross - fee);
      state.inventory.goods[goodId] = owned - sellQty;
      state.resources.silver += gain;
      const feeNote = fee > 0 ? `（扣牙行市稅 ${fee} 兩）` : "（貨殖興邦／錢莊免市稅）";
      addLog("player", `【行市出貨】於${loc.prefName}（${loc.tag}）以單價 ${loc.price} 兩售出 ${sellQty} ${good.unit}「${good.name}」，淨套現 ${gain} 兩${feeNote}！`);
    }
    checkAchievements();
    emit("update", state);
  }

  function buyItem(itemId) {
    if (!state) return;
    const item = ITEM_CATALOG.find(i => i.id === itemId);
    if (!item) return;
    if (item.type === "relic" && state.inventory.relics.includes(itemId)) return emit("toast", { kind: "gold", title: "已收藏此秘器", body: `「${item.name}」已收入紅塵秘閣。` });
    if (item.type === "horse" && (state.inventory.items[itemId] || 0) >= 1) return emit("toast", { kind: "gold", title: "已擁有此良駒", body: `馬廄中已有「${item.name}」，請前往行囊庫房配鞍裝備即可，無須重複購置。` });
    if (state.resources.silver < item.price) return emit("toast", { kind: "crimson", title: "銀兩不足", body: `購買「${item.name}」需 ${item.price} 兩。` });
    state.resources.silver -= item.price;
    if (item.type === "relic") {
      state.inventory.relics.push(itemId);
      addLog("romance", `【珍藏秘器】購入紅塵秘器「${item.name}」，日後暖閣歡好可盡情助興。`);
    } else {
      state.inventory.items[itemId] = (state.inventory.items[itemId] || 0) + 1;
      addLog("player", `【坊市採買】耗銀 ${item.price} 兩購得「${item.name}」。`);
    }
    checkAchievements();
    emit("update", state);
  }

  function useItem(itemId, targetNpcId = null) {
    if (!state) return;
    const count = state.inventory.items[itemId] || 0;
    const item = ITEM_CATALOG.find(i => i.id === itemId);
    if (!item || count <= 0) return;

    const p = state.player;
    if (item.type === "book") {
      if ((p.stats[item.stat] || 0) >= 100) {
        return emit("toast", { kind: "gold", title: "此道已臻化境", body: `對應才學已達 100 滿境，無須再消耗「${item.name}」研讀。` });
      }
      state.inventory.items[itemId] -= 1;
      p.stats[item.stat] = clamp(p.stats[item.stat] + item.value, 1, 100);
      addLog("player", `【研讀典籍】細讀「${item.name}」豁然貫通，對應才學 +${item.value}！`);
    } else if (item.type === "medicine") {
      // Guard intimacy-only medicines from accidental inventory waste
      if (item.fertilityBoost || item.aphrodisiac || item.contraceptive) {
        return emit("toast", { kind: "plum", title: "請於暖閣歡好時使用", body: `「${item.name}」須在紅燭暖閣與心儀之人歡好纏綿時勾選服用，不可單獨空服。` });
      }
      // Guard pure healing salve when protagonist is already at full health with zero injury
      if (item.health && !item.mood && !item.stamina && !item.lifespan && !item.fetalCare && p.health >= 100 && (p.gauges.injury || 0) <= 0) {
        return emit("toast", { kind: "jade", title: "氣血康泰無傷", body: `家主目前健康滿盈且無傷病，無須浪費「${item.name}」。` });
      }
      // Guard fetal care medicine so it is never wasted when nobody is pregnant
      if (item.fetalCare) {
        const targetNpc = targetNpcId ? state.npcs.find(n => n.id === targetNpcId && n.alive) : null;
        const carrier = targetNpcId ? targetNpc : p;
        if (!carrier || !carrier.pregnancy) {
          return emit("toast", { kind: "gold", title: "暫無孕象", body: `${carrier ? carrier.name : "目標"}目前並未懷孕，無須服用「${item.name}」。` });
        }
      }
      // Guard longevity pills to prevent unbounded immortality exploit (max 2 pills per generation)
      if (item.lifespan && (p.longevityPills || 0) >= 2) {
        return emit("toast", { kind: "gold", title: "丹藥已達上限", body: "每代家主至多服用兩枚「龜齡延壽丹」（累計延壽 +24 歲），再服藥力已難吸收！" });
      }
      state.inventory.items[itemId] -= 1;
      const docMult = hasTrait(p, "杏林妙手") ? 1.25 : 1.0;
      if (item.health) { p.health = clamp(p.health + Math.round(item.health * docMult), 1, 100); p.gauges.injury = clamp(p.gauges.injury - 25, 0, 100); }
      if (item.mood) p.mood = clamp(p.mood + item.mood, 0, 100);
      if (item.stamina) p.stamina = clamp(p.stamina + item.stamina, 0, 100);
      if (item.lifespan) { p.lifespan += item.lifespan; p.longevityPills = (p.longevityPills || 0) + 1; p.health = 100; }
      if (item.fetalCare) {
        if (targetNpcId) {
          const npc = state.npcs.find(n => n.id === targetNpcId);
          if (npc && npc.pregnancy) {
            npc.pregnancy.fetalHealth = clamp(npc.pregnancy.fetalHealth + Math.round(item.fetalCare * docMult), 0, 100);
            npc.affinity = clamp(npc.affinity + 8, -100, 100);
            addLog("romance", `【細心安胎】親手煎好「${item.name}」送給有孕的 ${npc.name}，胎象大穩（好感 +8）。`, [npc.name]);
          }
        } else if (p.pregnancy) {
          p.pregnancy.fetalHealth = clamp(p.pregnancy.fetalHealth + Math.round(item.fetalCare * docMult), 0, 100);
          p.health = clamp(p.health + 15, 0, 100);
          p.mood = clamp(p.mood + 10, 0, 100);
          addLog("player", `【服藥安胎】服下「${item.name}」，腹中胎動平順，氣血漸暖。`);
        }
      } else {
        addLog("player", `【服用良藥】使用了「${item.name}」，身心大為舒泰。`);
      }
    } else if (item.type === "horse") {
      if (targetNpcId) {
        const npc = state.npcs.find(n => n.id === targetNpcId && n.alive);
        if (!npc) return;
        state.inventory.items[itemId] -= 1;
        if (p.equippedHorse === itemId && (state.inventory.items[itemId] || 0) <= 0) {
          p.equippedHorse = null;
        }
        const classicArtMult = (state.clanClassics || []).some(x => x.id === "cls_art") ? 1.08 : 1.0;
        const tokenMult = npc.loveToken ? 1.15 : 1.0;
        const gain = Math.round((item.affinity || 30) * (state.doctrineId === "doc_romance" ? 1.2 : 1.0) * classicArtMult * tokenMult);
        npc.affinity = clamp(npc.affinity + gain, -100, 100);
        if (npc.isSpouse || npc.isSideConsort) p.gauges.harmony = clamp(p.gauges.harmony + 5, 0, 100);
        npc.met = true;
        if (npc.relation === "陌生") npc.relation = "初識";
        addLog("romance", `【贈駒定情】將千里寶駒「${item.name}」慷慨贈予 ${npc.name}，對方驚喜萬分（好感 +${gain}${npc.isSpouse || npc.isSideConsort ? "、後宅和睦 +5" : ""}，現 ${npc.affinity}）！`, [npc.name]);
        emit("toast", { kind: "plum", title: `贈良駒予 ${npc.name}`, body: `好感 +${gain}（當前 ${npc.affinity}）` });
      } else {
        p.equippedHorse = itemId;
        addLog("player", `【良駒配鞍】將「${item.name}」納為專屬坐騎，跨郡行旅更快捷，戰力亦升！`);
      }
    } else if (item.type === "gift") {
      if (targetNpcId) {
        const npc = state.npcs.find(n => n.id === targetNpcId && n.alive);
        if (!npc) return;
        state.inventory.items[itemId] -= 1;
        if (p.equippedWeapon === itemId && (state.inventory.items[itemId] || 0) <= 0) {
          p.equippedWeapon = null;
        }
        const classicArtMult = (state.clanClassics || []).some(cl => cl.id === "cls_art") ? 1.08 : 1.0;
        const tokenMult = npc.loveToken ? 1.15 : 1.0;
        const gain = Math.round(item.affinity * (state.doctrineId === "doc_romance" ? 1.2 : 1.0) * classicArtMult * tokenMult);
        npc.affinity = clamp(npc.affinity + gain, -100, 100);
        if (npc.isSpouse || npc.isSideConsort) p.gauges.harmony = clamp(p.gauges.harmony + 4, 0, 100);
        npc.met = true;
        if (npc.relation === "陌生") npc.relation = "初識";
        addLog("romance", `【贈禮結緣】將「${item.name}」贈予 ${npc.name}，對方眉眼含笑收下（好感 +${gain}${npc.isSpouse || npc.isSideConsort ? "、後宅和睦 +4" : ""}，現 ${npc.affinity}）。`, [npc.name]);
        emit("toast", { kind: "plum", title: `贈禮予 ${npc.name}`, body: `好感 +${gain}（當前 ${npc.affinity}）` });
      } else if (item.combat) {
        p.equippedWeapon = itemId;
        addLog("player", `【佩戴寶兵】將「${item.name}」佩於腰間，武道戰力提升 +${item.combat}！`);
      }
    }
    checkAchievements();
    emit("update", state);
  }

  function toggleFollowNpc(npcId) {
    if (!state) return;
    const npc = state.npcs.find(n => n.id === npcId);
    if (!npc) return;
    if (!npc.followed) {
      const curCount = state.npcs.filter(n => n.followed && n.alive).length;
      if (curCount >= state.settings.followCap) return emit("toast", { kind: "crimson", title: "關注已達上限", body: `目前最多同時關注 ${state.settings.followCap} 人，可在設定中調高上限。` });
      if (!npc.met) {
        npc.met = true;
        if (npc.relation === "陌生") npc.relation = "初識";
        addLog("romance", `【主動投帖】遣人遞送名帖結識了 ${npc.name}（${OCCUPATION_CATALOG[npc.occId]?.name || "名士"} · ${npc.temperament}），正式納入關注清單。`, [npc.name]);
      }
      npc.followed = true;
    } else {
      npc.followed = false;
    }
    emit("update", state);
  }

  function greetAllFollowed() {
    if (!state) return;
    const targets = state.npcs.filter(n => n.followed && n.alive && !n.visitedThisMonth);
    if (!targets.length) return emit("toast", { kind: "gold", title: "暫無可問候對象", body: "目前沒有尚未問候的關注人物。" });
    targets.forEach(n => {
      n.visitedThisMonth = true;
      n.affinity = clamp(n.affinity + (state.modeId === "pure_love" ? 5 : 3), -100, 100);
    });
    addLog("romance", `【一鍵問候】遣家僕分送帖箋問候了 ${targets.length} 位關注人物，彼此情誼更添溫熱。`);
    emit("toast", { kind: "jade", title: "問候完畢", body: `已向 ${targets.length} 位人物送去問候帖箋。` });
    emit("update", state);
  }

  function visitNpc(npcId) {
    if (!state) return;
    const npc = state.npcs.find(n => n.id === npcId && n.alive);
    if (!npc) return;
    if (npc.visitedThisMonth) return emit("toast", { kind: "gold", title: "本月已拜訪", body: `本月已拜訪過 ${npc.name}，下月再來或直接增進感情／歡好吧。` });
    const samePref = npc.prefId === state.currentPrefId || npc.isSpouse || npc.isSideConsort || npc.isRetainer;
    npc.visitedThisMonth = true;
    npc.met = true;
    const p = state.player;
    const flawDrag = hasTrait(p, "不善言辭") ? 2 : 0;
    const traitBoost = (hasTrait(p, "聲如鶯啼") ? 3 : 0) + (hasTrait(p, "玉樹臨風") ? 2 : 0) + (hasTrait(p, "丹青妙筆") ? 2 : 0) + (hasTrait(p, "體有異香") ? 2 : 0);
    const locMult = samePref ? 1.25 : 1.0;
    const modeAffMult = state.modeId === "pure_love" ? 1.5 : (state.modeId === "harem" ? 1.2 : 1.0);
    const isTaboo = !!(npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩");
    const tokenMult = npc.loveToken ? 1.15 : 1.0;
    const classicArtMult = (state.clanClassics || []).some(cl => cl.id === "cls_art") ? 1.08 : 1.0;
    const stanceVisitMult = (state.clanStance || "stance_open") === "stance_open" ? 1.10 : 1.0;
    const allureMult = (p.gauges.allure || 0) >= 60 ? 1.10 : 1.0;
    const gain = Math.max(2, Math.round((6 + p.stats.cha * 0.06 + traitBoost - flawDrag) * locMult * modeAffMult * tokenMult * classicArtMult * stanceVisitMult * allureMult));
    npc.affinity = clamp(npc.affinity + gain, -100, 100);
    if (!isTaboo) npc.desire = clamp(npc.desire + 6, 0, 100);
    if (npc.relation === "陌生" || npc.relation === "初識") npc.relation = "相識";
    const voice = NarrativeEngine.getVoice(npc.personality);
    const quote = (!isTaboo && npc.affinity >= 60) ? pick(voice.tender) : pick(voice.visit);
    const locTag = isTaboo
      ? (npc.marriedToChildId ? "【親家拜會】" : "【登門請安】")
      : (samePref ? "【同郡登門】" : "【遣使致意】");
    addLog("romance", `${locTag}拜會 ${npc.name}，對方說道：${quote}（好感 +${gain}，現 ${npc.affinity}）`, [npc.name]);
    emit("toast", { kind: "plum", title: `${samePref ? "同郡面會" : "跨郡傳帖"} · ${npc.name}`, body: `${quote.slice(0, 34)}……（好感 +${gain}）` });
    emit("update", state);
  }

  // Evaluate world-rule marriage chastity for the receiving (bottom) partner before wedding
  function evaluateMarriageChastity(npc, asMainSpouse = true) {
    if (!state || !npc) {
      return { status: "pure", receiverName: "", partnerName: "", firstBottomWith: null, strictPartner: false, reqAffDelta: 0, repDelta: 0, cleanRepDelta: 0, harmonyDelta: 0, clanRelDelta: 0, pillClass: "pill-jade", shortTag: "受方處子完璧", detail: "" };
    }
    const p = state.player;
    if (!p.virginity) p.virginity = createVirginity(true, true);
    if (!npc.virginity) npc.virginity = createVirginity(true, true);
    const strictPartner = ["清冷克制", "驕矜風流", "陰鷙偏執"].includes(npc.personality) || ["occ_noble", "occ_official"].includes(npc.occId);

    const recIsPlayer = (p.role === "受" && npc.role !== "受") || (npc.role === "攻" && p.role === "互攻");
    const recIsNpc = (npc.role === "受" && p.role !== "受") || (p.role === "攻" && npc.role === "互攻");

    let status = "pure";
    let receiverName = "";
    let partnerName = "";
    let firstBottomWith = null;

    if (recIsPlayer) {
      receiverName = p.name;
      partnerName = npc.name;
      if (!p.virginity.chuzi) {
        firstBottomWith = p.virginity.firstBottomWith || "";
        status = (firstBottomWith === npc.name) ? "premarital_same" : "broken_other";
      }
    } else if (recIsNpc) {
      receiverName = npc.name;
      partnerName = p.name;
      if (!npc.virginity.chuzi) {
        firstBottomWith = npc.virginity.firstBottomWith || "";
        status = (firstBottomWith === p.name) ? "premarital_same" : "broken_other";
      }
    } else {
      // Mutual versatile or same-role pairing: inspect both sides' Chuzi status
      receiverName = `${p.name}／${npc.name}`;
      partnerName = npc.name;
      const pBrokenOther = !p.virginity.chuzi && p.virginity.firstBottomWith !== npc.name;
      const nBrokenOther = !npc.virginity.chuzi && npc.virginity.firstBottomWith !== p.name;
      const anyPreSame = (!p.virginity.chuzi && p.virginity.firstBottomWith === npc.name) || (!npc.virginity.chuzi && npc.virginity.firstBottomWith === p.name);
      if (pBrokenOther || nBrokenOther) {
        status = "broken_other";
        receiverName = pBrokenOther ? p.name : npc.name;
        firstBottomWith = (pBrokenOther ? p.virginity.firstBottomWith : npc.virginity.firstBottomWith) || "他人";
      } else if (anyPreSame) {
        status = "premarital_same";
      }
    }

    if (status === "pure") {
      return {
        status, receiverName, partnerName, firstBottomWith: null, strictPartner,
        reqAffDelta: -4,
        repDelta: asMainSpouse ? 45 : 20,
        cleanRepDelta: asMainSpouse ? 10 : 5,
        harmonyDelta: asMainSpouse ? 10 : 5,
        clanRelDelta: asMainSpouse ? 12 : 6,
        pillClass: "pill-jade",
        shortTag: "受方冰清處子 · 門閥敬重（提親門檻 -4）",
        detail: `受方「${receiverName}」尚守完整處子之身，最合世家大婚古禮，成親額外增聲望、清譽與和睦，洞房落紅更可解鎖「完璧良緣」。`
      };
    }
    if (status === "premarital_same") {
      return {
        status, receiverName, partnerName, firstBottomWith, strictPartner,
        reqAffDelta: -6,
        repDelta: 10,
        cleanRepDelta: -4,
        harmonyDelta: 6,
        clanRelDelta: 0,
        pillClass: "pill-plum",
        shortTag: "婚前已予此人破身 · 情深補禮（提親門檻 -6）",
        detail: `受方「${receiverName}」婚前已將處子初夜交付眼前此人，彼此早已深情難分，提親門檻更低（-6），唯宗族長老略議未婚先合（清譽 -4）。`
      };
    }
    const reqDelta = asMainSpouse ? (strictPartner ? 14 : 8) : 5;
    return {
      status, receiverName, partnerName, firstBottomWith: firstBottomWith || "他人", strictPartner,
      reqAffDelta: reqDelta,
      repDelta: asMainSpouse ? -25 : -10,
      cleanRepDelta: asMainSpouse ? -12 : -6,
      harmonyDelta: strictPartner ? -10 : -2,
      clanRelDelta: asMainSpouse ? -14 : -6,
      pillClass: "pill-crimson",
      shortTag: `受方婚前已失處子予他人 · 門閥嚴議（提親門檻 +${reqDelta}）`,
      detail: `世家大婚極重受方處子之身，「${receiverName}」已於婚前失身予「${firstBottomWith || "他人"}」${strictPartner ? `，且 ${npc.name} 身處高門或心性驕矜清冷，成婚門檻大增 +${reqDelta}` : `，成婚門檻提高 +${reqDelta}`}，完婚後亦須承受清譽與門閥閒話。`
    };
  }

  // Perform one sequential step of the Three Letters & Six Rites (Betrothal Etiquette) before formal wedding
  function prepareBetrothalRite(npcId, riteId) {
    if (!state) return false;
    const npc = state.npcs.find(n => n.id === npcId && n.alive);
    const rite = BETROTHAL_RITES.find(r => r.id === riteId);
    if (!npc || !rite) return false;
    if (npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩") {
      emit("toast", { kind: "crimson", title: "家倫禮法禁忌", body: `${npc.name} 乃家族長輩或姻親，不可逾禮行籌婚六禮！` });
      return false;
    }
    if (npc.isSpouse || npc.isSideConsort) {
      emit("toast", { kind: "gold", title: "已入府成親", body: `${npc.name} 已是府中正側室，無須再行婚前六禮。` });
      return false;
    }
    const hasMain = state.npcs.some(n => n.alive && n.isSpouse);
    if (state.modeId === "pure_love" && hasMain) {
      emit("toast", { kind: "plum", title: "純愛專情誓約", body: "「一生一世一雙人」模式下既已迎立正室，不可再替他人籌辦六禮。" });
      return false;
    }
    if (!Array.isArray(npc.betrothalRites)) npc.betrothalRites = [];
    if (npc.betrothalRites.includes(rite.id)) {
      emit("toast", { kind: "gold", title: "此禮已畢", body: `與 ${npc.name} 之「${rite.name}」早已禮成。` });
      return false;
    }
    if (rite.reqRite && !npc.betrothalRites.includes(rite.reqRite)) {
      const prev = BETROTHAL_RITES.find(r => r.id === rite.reqRite);
      emit("toast", { kind: "crimson", title: "須循古禮次序", body: `籌婚六禮須循序而行，請先完成「${prev ? prev.name : "前一禮"}」。` });
      return false;
    }
    if (npc.affinity < rite.reqAff) {
      emit("toast", { kind: "crimson", title: "情分未足", body: `展開世家六禮籌婚須與 ${npc.name} 好感達 ${rite.reqAff} 以上（當前 ${npc.affinity}）。` });
      return false;
    }
    const p = state.player;
    if (state.resources.silver < rite.cost) {
      emit("toast", { kind: "crimson", title: "儀銀不足", body: `備辦「${rite.name}」需白銀 ${rite.cost} 兩。` });
      return false;
    }
    if (p.stamina < rite.stamina) {
      emit("toast", { kind: "crimson", title: "體力不足", body: `親持六禮儀制需消耗 ${rite.stamina} 點體力。` });
      return false;
    }

    state.resources.silver -= rite.cost;
    p.stamina = clamp(p.stamina - rite.stamina, 0, 100);
    npc.betrothalRites.push(rite.id);
    npc.met = true;
    npc.followed = true;
    const clan = state.clans.find(c => c.id === npc.clanId && c.id !== "clan_bandit");

    if (rite.id === "rite_nacai") {
      npc.affinity = clamp(npc.affinity + 10, -100, 100);
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 4, 0, 100);
      if (clan) clan.relation = clamp(clan.relation + 10, -100, 100);
      addLog("romance", `【三書六禮 · 納采問名】遣媒備雁禮向「${npc.name}」交換生辰八字庚帖，古禮莊重（好感 +10、清譽 +4${clan ? `、${clan.name}關係 +10` : ""}，此人提親門檻 -4）！`, [npc.name]);
      emit("toast", { kind: "gold", title: `納采問名禮成 · ${npc.name}`, body: "好感 +10 · 清譽 +4 · 提親門檻 -4！" });
    } else if (rite.id === "rite_naji") {
      npc.affinity = clamp(npc.affinity + 14, -100, 100);
      npc.synergy = clamp((npc.synergy || 0) + 8, 0, 100);
      state.resources.reputation += 30;
      if (clan) clan.relation = clamp(clan.relation + 15, -100, 100);
      addLog("romance", `【三書六禮 · 納吉納徵】卜得天作之合並送去羊脂玉璧與蜀錦下定「${npc.name}」（好感 +14、默契 +8、聲望 +30${clan ? `、${clan.name}關係 +15` : ""}，累計提親門檻 -10 且折抵大婚聘禮 80 兩）！`, [npc.name]);
      emit("toast", { kind: "gold", title: `納吉納徵下定 · ${npc.name}`, body: "累計提親門檻 -10 · 聘禮折抵 80 兩！" });
    } else if (rite.id === "rite_qingqi") {
      npc.affinity = clamp(npc.affinity + 12, -100, 100);
      p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100);
      state.resources.reputation += 35;
      addLog("romance", `【三書六禮 · 請期親迎】擇定黃道吉日並發放合巹大婚請柬，滿城靜候「${npc.name}」十里紅妝盛典（好感 +12、和睦 +10、聲望 +35，完婚即享十里紅妝加成並解鎖「三書六禮」）！`, [npc.name]);
      emit("toast", { kind: "plum", title: `請期吉日已定 · ${npc.name}`, body: "六禮俱備！即刻提親享十里紅妝盛典！" });
    }
    checkAchievements();
    emit("update", state);
    return true;
  }

  function proposeMarriage(npcId, asMainSpouse) {
    if (!state) return;
    const npc = state.npcs.find(n => n.id === npcId && n.alive);
    if (!npc) return;
    if (npc.marriedToChildId) return emit("toast", { kind: "crimson", title: "族姻倫常禁忌", body: `${npc.name} 已與你族中子嗣成親，乃自家姻親，不可逾禮提親！` });
    if (npc.isPriorGenElder || npc.relation === "先代長輩") return emit("toast", { kind: "crimson", title: "長幼禮法禁忌", body: `${npc.name} 乃先代家主正側長輩，禮法森嚴不可逾矩！` });
    if (npc.isSpouse) return emit("toast", { kind: "gold", title: "已是正室", body: `${npc.name} 已是${state.clanName}正室，無須重複提親。` });
    if (!asMainSpouse && npc.isSideConsort) return emit("toast", { kind: "gold", title: "已是側君", body: `${npc.name} 已入府為側君。` });
    if (!asMainSpouse && state.modeId === "pure_love") { emit("toast", { kind: "crimson", title: "純愛模式限制", body: "「一生一世一雙人」模式下僅可立一位正室，不可納側。" }); return false; }
    if (npc.clanId === "clan_bandit" && !state.revenge.resolved && npc.affinity < 85) {
      emit("toast", { kind: "crimson", title: "血仇未解", body: `${npc.name} 身為黑風匪眾，血海深仇未雪前須好感達 85 以上方可化敵為侶。` });
      return false;
    }
    const existingMain = state.npcs.find(n => n.isSpouse && n.alive);
    if (asMainSpouse && existingMain) { emit("toast", { kind: "crimson", title: "已有正室", body: `當前正室為 ${existingMain.name}，不可重複立正室。` }); return false; }
    const isPromotingSide = asMainSpouse && npc.isSideConsort;
    const chEval = isPromotingSide ? null : evaluateMarriageChastity(npc, asMainSpouse);
    const rites = Array.isArray(npc.betrothalRites) ? npc.betrothalRites : [];
    const riteAffDisc = isPromotingSide ? 0 : ((rites.includes("rite_nacai") ? 4 : 0) + (rites.includes("rite_naji") ? 6 : 0));
    const riteSilverCredit = isPromotingSide ? 0 : (rites.includes("rite_naji") ? 80 : 0);
    const hasFullSixRites = !isPromotingSide && rites.includes("rite_nacai") && rites.includes("rite_naji") && rites.includes("rite_qingqi");
    const disc = state.matchmakerDiscount ? 1 : 0;
    const clanTier = getClanTier(state.resources.reputation);
    const tierDiscountAff = clanTier.rank >= 5 ? 8 : 0;
    const cleanRepDisc = (state.player.gauges.cleanRep || 0) >= 75 ? 5 : 0;
    const swornDisc = npc.isSwornBrother ? 5 : 0;
    const baseReq = isPromotingSide ? 65 : (asMainSpouse ? 75 : 60);
    const reqAff = Math.max(25, baseReq - (disc ? 15 : 0) - tierDiscountAff - cleanRepDisc - swornDisc - riteAffDisc + (chEval ? chEval.reqAffDelta : 0));
    const baseCost = isPromotingSide ? 120 : (asMainSpouse ? 320 : 180);
    const cost = Math.max(40, Math.round(baseCost * (disc ? 0.7 : 1.0)) - riteSilverCredit);
    if (npc.affinity < reqAff) {
      const chHint = (chEval && chEval.status === "broken_other") ? `（受方婚前已失處子予他人，門檻提高 +${chEval.reqAffDelta}）` : "";
      emit("toast", { kind: "crimson", title: "情分未足", body: `${isPromotingSide ? "扶正為正室" : (asMainSpouse ? "迎娶正室" : "納為側君")}需好感達 ${reqAff}${chHint}（當前 ${npc.affinity}）。` });
      return false;
    }
    if (state.resources.silver < cost) { emit("toast", { kind: "crimson", title: "聘禮不足", body: `${isPromotingSide ? "舉辦扶正大禮" : "備辦聘禮與婚宴"}需 ${cost} 兩白銀。` }); return false; }
    state.resources.silver -= cost;
    if (disc) state.matchmakerDiscount = false;
    const wasSwornToSpouse = !!npc.isSwornBrother;
    if (wasSwornToSpouse) npc.isSwornBrother = false;
    npc.betrothalRites = [];
    if (!isPromotingSide) npc.marriedWithPureBottom = !!(chEval && chEval.status === "pure");
    if (asMainSpouse) { npc.isSpouse = true; npc.isSideConsort = false; npc.relation = "正室"; }
    else { npc.isSideConsort = true; npc.relation = "側君"; }
    if (!npc.marriedYear) {
      npc.marriedYear = state.date.year;
      npc.marriedMonth = state.date.month;
      npc.marriedDay = state.date.day;
    }
    npc.followed = true;
    npc.prefId = state.homePrefId;
    npc.affinity = clamp(npc.affinity + (isPromotingSide ? 20 : 15) + (chEval && chEval.status === "premarital_same" ? 8 : 0), -100, 100);
    if (isPromotingSide) state.player.gauges.harmony = clamp(state.player.gauges.harmony + 15, 0, 100);
    if (wasSwornToSpouse) {
      state.player.gauges.harmony = clamp(state.player.gauges.harmony + 12, 0, 100);
      npc.synergy = clamp((npc.synergy || 0) + 15, 0, 100);
      state.resources.reputation += 30;
      unlockAchievement("ach_sworn_marriage");
    }
    const clan = state.clans.find(c => c.id === npc.clanId);
    if (clan && !(clan.id === "clan_bandit" && !state.revenge.resolved)) {
      clan.relation = clamp(clan.relation + 25 + (chEval ? chEval.clanRelDelta : 0) + (hasFullSixRites ? 15 : 0), -100, 100);
    }
    let sixRitesNote = "";
    if (hasFullSixRites) {
      state.resources.reputation += 60;
      state.player.gauges.cleanRep = clamp(state.player.gauges.cleanRep + 10, 0, 100);
      state.player.gauges.harmony = clamp(state.player.gauges.harmony + 10, 0, 100);
      unlockAchievement("ach_six_rites_wedding");
      sixRitesNote = "【三書六禮 · 十里紅妝盛典】納采、納吉、請期六禮俱全，儀仗驚動九州（額外聲望 +60、清譽 +10、和睦 +10、親家關係 +15）！";
    }
    // Automatically legitimize shared pre-marital or side-consort children upon marriage or promotion
    let legitNote = "";
    const sharedKids = state.children.filter(c => c.alive && ((c.fatherName === npc.name && c.carrierName === state.player.name) || (c.carrierName === npc.name && c.fatherName === state.player.name)));
    const upgradedNames = [];
    sharedKids.forEach(c => {
      if (asMainSpouse && c.birthStatus !== "嫡子") {
        c.birthStatus = "嫡子";
        upgradedNames.push(c.name);
        syncGenealogyNode(c);
      } else if (!asMainSpouse && c.birthStatus === "外室子") {
        c.birthStatus = "庶子";
        upgradedNames.push(c.name);
        syncGenealogyNode(c);
      }
    });
    if (upgradedNames.length) {
      if (asMainSpouse) unlockAchievement("ach_legitimate_heir");
      legitNote = `【名分歸正 · 玉牒改錄】所育子嗣「${upgradedNames.join("、")}」隨大禮正式改錄玉牒為${asMainSpouse ? "嫡子" : "庶子"}！`;
    }
    const pureBonus = (state.player.virginity?.yuanyang && state.player.virginity?.chuzi && npc.virginity?.yuanyang && npc.virginity?.chuzi) ? 25 : 0;
    let chastityLogNote = "";
    if (!isPromotingSide && chEval) {
      state.resources.reputation = Math.max(0, state.resources.reputation + chEval.repDelta);
      if (chEval.cleanRepDelta) state.player.gauges.cleanRep = clamp(state.player.gauges.cleanRep + chEval.cleanRepDelta, 0, 100);
      if (chEval.harmonyDelta) state.player.gauges.harmony = clamp(state.player.gauges.harmony + chEval.harmonyDelta, 0, 100);
      if (chEval.status === "pure") {
        chastityLogNote = `【完璧處子大禮】受方「${chEval.receiverName}」大婚之日尚守冰清處子之身，滿座世家交口讚譽（額外聲望 +${chEval.repDelta}、清譽 +${chEval.cleanRepDelta}、和睦 +${chEval.harmonyDelta}）！`;
      } else if (chEval.status === "premarital_same") {
        chastityLogNote = `【情深補禮】受方「${chEval.receiverName}」婚前早已將初夜交付彼此，今朝補辦盛儀情意愈篤（好感額外 +8、和睦 +6，唯族老略議未婚先合清譽 -4）。`;
      } else {
        const reactQuote = npc.personality === "陰鷙偏執"
          ? `${npc.name}洞房前輕扣你下頜、眸色幽深低笑：「既曾將初夜交付他人，往後便唯有日夜鎖在我身側慢慢償還。」`
          : (npc.personality === "清冷克制"
            ? `${npc.name}垂眸斂去眼底微瀾，只淡聲道既已入我門牆，往事便不再深究。`
            : (npc.personality === "驕矜風流"
              ? `${npc.name}輕挑眉梢嘖笑一聲，言既失了完璧之身，日後可得加倍溫順哄他方肯翻篇。`
              : `${npc.name}溫熱掌心緊緊覆住你手背，低聲安撫亂世真情難得，外間閒言自有他一同擋下。`));
        chastityLogNote = `【婚前非處風波】受方「${chEval.receiverName}」婚前已失處子予「${chEval.firstBottomWith}」，遭清流世家暗中非議（清譽 ${chEval.cleanRepDelta}、聲望 ${chEval.repDelta}${chEval.harmonyDelta ? `、和睦 ${chEval.harmonyDelta}` : ""}）。${reactQuote}`;
      }
    }
    let dowryLogNote = "";
    if (!isPromotingSide && clan && clan.id !== "clan_bandit") {
      const dowrySilver = Math.round((asMainSpouse ? 55 : 25) + (clan.power || 40) * (asMainSpouse ? 0.9 : 0.45) + ((clan.relation || 0) >= 40 ? 30 : 0));
      const dowryGrain = (asMainSpouse && (clan.power || 0) >= 65) ? 12 : 0;
      state.resources.silver += dowrySilver;
      if (dowryGrain > 0) state.resources.grain += dowryGrain;
      dowryLogNote = `【門當戶對 · 奩儀回禮】${clan.name}親家回贈豐厚奩禮白銀 +${dowrySilver} 兩${dowryGrain > 0 ? `、隨行賀糧 +${dowryGrain} 擔` : ""}！`;
    }
    state.resources.reputation = Math.max(0, state.resources.reputation + (isPromotingSide ? 60 : (asMainSpouse ? 80 : 35)) + pureBonus);
    addLog("romance", isPromotingSide
      ? `【深情扶正 · 主掌中饋】耗銀 ${cost} 兩正式將側君「${npc.name}」冊立扶正為${state.clanName}正室！滿府張燈結綵，${npc.name}熱淚盈眶（好感 +20、後宅和睦 +15、聲望 +60）！${legitNote}`
      : `【錦禮十里 · 秦晉之好】耗銀 ${cost} 兩備下厚聘${disc ? "（已享媒官說合優惠）" : ""}${riteSilverCredit ? "（已折抵納徵定金 80 兩）" : ""}${wasSwornToSpouse ? "（昔日金蘭之誼終化琴瑟連理，和睦 +12、默契 +15、聲望 +30）" : ""}，正式${asMainSpouse ? "迎立" : "納"} ${npc.name} 為${state.clanName}${asMainSpouse ? "正室" : "側君"}！${pureBonus ? "雙方皆守元陽處子清白之身，清流世家譽為天作之合（聲望額外 +25）！" : ""}${dowryLogNote}${sixRitesNote}${chastityLogNote}${legitNote}紅燭高燒，舉族同賀。`, [npc.name]);
    unlockAchievement("ach_first_love");
    checkAchievements();
    emit("toast", { kind: "plum", title: `${isPromotingSide ? "扶正大喜" : (hasFullSixRites ? "三書六禮大婚" : (wasSwornToSpouse ? "金蘭連理" : "締結良緣"))} · ${npc.name}`, body: `已成為${state.clanName}${asMainSpouse ? "正室" : "側君"}！` });
    emit("update", state);
    return true;
  }

  // Amiable divorce / return of marriage parchment for a living spouse or side consort
  function divorcePartner(npcId) {
    if (!state) return false;
    const npc = state.npcs.find(n => n.id === npcId && n.alive);
    if (!npc) return false;
    if (!npc.isSpouse && !npc.isSideConsort) {
      emit("toast", { kind: "gold", title: "非府中正側室", body: `${npc.name} 目前並非你的正室或側君。` });
      return false;
    }
    if (npc.isPriorGenElder || npc.marriedToChildId || npc.relation === "先代長輩") {
      emit("toast", { kind: "crimson", title: "禮法不可", body: `${npc.name} 乃家族長輩或姻親，不可辦理和離。` });
      return false;
    }
    if (npc.pregnancy || (state.player.pregnancy && state.player.pregnancy.fatherId === npc.id)) {
      emit("toast", { kind: "plum", title: "身懷六甲不宜和離", body: `${npc.pregnancy ? npc.name : state.player.name} 正懷有雙方血脈，禮法與仁義皆忌孕期和離，請待分娩後再作商議。` });
      return false;
    }
    const cost = 60;
    if (state.resources.silver < cost) {
      emit("toast", { kind: "crimson", title: "遣散禮銀不足", body: `和平和離須備 ${cost} 兩歸裝遣散銀以全世家體面。` });
      return false;
    }
    const p = state.player;
    const oldRoleTitle = npc.isSpouse ? "正室" : "側君";
    state.resources.silver -= cost;
    npc.isSpouse = false;
    npc.isSideConsort = false;
    npc.marriedWithPureBottom = false;
    npc.betrothalRites = [];
    npc.relation = "舊緣故人";
    npc.loveToken = null;
    npc.marriedYear = null;
    npc.marriedMonth = null;
    npc.marriedDay = null;
    if (state.householdKeeperId === npc.id) state.householdKeeperId = null;
    if (state.currentAction && state.currentAction.type === "bond" && state.currentAction.targetNpcId === npc.id) {
      state.currentAction = { type: "rest", targetNpcId: null, progress: 0 };
    }
    npc.affinity = clamp(npc.affinity - 25, -100, 100);
    const nativeClan = state.clans.find(c => c.id === npc.clanId && c.id !== "clan_bandit" && c.id !== "clan_market");
    let clanDipNote = "";
    if (nativeClan) {
      nativeClan.relation = clamp(nativeClan.relation - 12, -100, 100);
      const broke = enforceClanAllianceConsistency(nativeClan, "因兩族和離交惡");
      clanDipNote = broke ? `，原姻親「${nativeClan.name}」關係大降並解除盟約` : `，「${nativeClan.name}」對我族關係 -12`;
    }
    const repPen = (p.gauges.harmony > 40) ? 4 : 0;
    if (repPen > 0) p.gauges.cleanRep = clamp(p.gauges.cleanRep - repPen, 0, 100);
    p.gauges.harmony = clamp(p.gauges.harmony + 6, 0, 100);
    p.mood = clamp(p.mood - 8, 0, 100);
    addLog("romance", `【和平和離 · 賜還庚帖】與原${oldRoleTitle}「${npc.name}」好聚好散、賜還庚帖與舊信物並贈歸裝遣散銀 ${cost} 兩，祝彼此各生歡喜（好感 -25、後宅和睦 +6${repPen ? `、清譽 -${repPen}` : ""}${clanDipNote}；已誕子嗣仍留歸${state.clanName}撫養）。`, [npc.name]);
    emit("toast", { kind: "gold", title: `和平和離 · ${npc.name}`, body: `已賜還庚帖並贈歸裝銀 ${cost} 兩，各奔前程。` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  function recruitRetainer(npcId) {
    if (!state) return;
    const npc = state.npcs.find(n => n.id === npcId && n.alive);
    if (!npc || npc.isRetainer) return;
    if (npc.isPriorGenElder || npc.relation === "先代長輩") return emit("toast", { kind: "crimson", title: "長幼尊卑有別", body: `${npc.name} 乃家族先代長輩，當以禮奉養而非招作受薪門客。` });
    if (npc.clanId === "clan_bandit" && !state.revenge.resolved && npc.affinity < 80) return emit("toast", { kind: "crimson", title: "匪類難信", body: `${npc.name} 身屬黑風寨，血仇未雪前須好感達 80 以上方可招降為門客。` });
    const maxRetainers = getMaxRetainers();
    const curRetainers = state.npcs.filter(n => n.isRetainer && n.alive).length;
    if (curRetainers >= maxRetainers) return emit("toast", { kind: "crimson", title: "門客席位已滿", body: `請先在「產業」購置民居（每處 +2 席，族階 4 階額外 +2 席，當前 ${curRetainers}/${maxRetainers}）。` });
    if (npc.affinity < 40) return emit("toast", { kind: "crimson", title: "好感不足", body: "招攬為家族門客需好感達 40 以上。" });
    if (state.resources.silver < 150) return emit("toast", { kind: "crimson", title: "安家銀不足", body: "招攬門客需 150 兩安家銀。" });
    state.resources.silver -= 150;
    npc.isRetainer = true;
    npc.followed = true;
    npc.prefId = state.homePrefId;
    if (!npc.isSpouse && !npc.isSideConsort && !npc.isSwornBrother && !npc.isPriorGenElder && !npc.marriedToChildId) npc.relation = "門客";
    addLog("player", `【延攬賢才】以厚禮延請 ${npc.name} 入住民居成為門客，日後可委派協理商鋪或教導族人。`, [npc.name]);
    checkAchievements();
    emit("update", state);
  }

  function performIntimacy({ npcId, playerActsAs, sceneKey, relicId, useAphrodisiac, useFertility, useContraceptive }) {
    if (!state) return null;
    const npc = state.npcs.find(n => n.id === npcId && n.alive);
    if (!npc) return null;
    if (npc.marriedToChildId) { emit("toast", { kind: "crimson", title: "族姻倫常禁忌", body: `${npc.name} 已與族中子嗣成親，乃自家姻親，不可逾越倫常！` }); return null; }
    if (npc.isPriorGenElder || npc.relation === "先代長輩") { emit("toast", { kind: "crimson", title: "長幼禮法禁忌", body: `${npc.name} 乃先代長輩，不可逾越世家禮法！` }); return null; }
    if (state.modeId === "pure_love") {
      const mainSp = state.npcs.find(n => n.alive && n.isSpouse);
      if (mainSp && mainSp.id !== npc.id) {
        emit("toast", { kind: "plum", title: "純愛專情誓約", body: `「一生一世一雙人」模式下既已迎立正室「${mainSp.name}」，當專情相守、不可移情外室！` });
        return null;
      }
    }
    const p = state.player;
    if (!p.virginity) p.virginity = createVirginity(true, true);
    if (!npc.virginity) npc.virginity = createVirginity(true, true);

    if (p.stamina < 20) { emit("toast", { kind: "crimson", title: "體力不足", body: "歡好纏綿至少需 20 點體力，請先歇息或飲用佳釀。" }); return null; }
    const hasAph = useAphrodisiac && (state.inventory.items.med_aphrodisiac || 0) > 0;
    if (npc.affinity < 35 && !hasAph) { emit("toast", { kind: "crimson", title: "情愫未熟", body: `與 ${npc.name} 歡好需好感達 35 以上（當前 ${npc.affinity}），請先拜訪贈禮或增進感情。` }); return null; }

    let effectivePlayerRole = playerActsAs;
    if (p.role === "攻") effectivePlayerRole = "攻";
    else if (p.role === "受") effectivePlayerRole = "受";
    else if (!effectivePlayerRole) effectivePlayerRole = (npc.role === "攻" ? "受" : "攻");

    // Role compatibility check: strict Top + strict Top or strict Bottom + strict Bottom requires deep love (85+) or aphrodisiac
    const roleClash = (effectivePlayerRole === "攻" && npc.role === "攻") || (effectivePlayerRole === "受" && npc.role === "受");
    if (roleClash && npc.affinity < 85 && !hasAph) {
      emit("toast", {
        kind: "crimson",
        title: "攻受本位不合",
        body: `你本回為「${effectivePlayerRole}」，而 ${npc.name} 亦為固定「${npc.role}」。須好感達 85 以上（情深甘願破例）或燃點合歡醉春散方可破例共度！`
      });
      return null;
    }

    // Qingguan unbroken courtesan rule: untouched courtesan guards Chuzi until affinity 65+ or redeemed
    const receiverIsPlayer = (effectivePlayerRole === "受");
    const receiverObj = receiverIsPlayer ? p : npc;
    const topObj = receiverIsPlayer ? npc : p;
    const isUnbrokenQingguan = npc.occId === "occ_courtesan" && !npc.isSpouse && !npc.isSideConsort
      && ((!receiverIsPlayer && npc.virginity.chuzi) || (receiverIsPlayer && npc.virginity.yuanyang));
    if (isUnbrokenQingguan && npc.affinity < 65 && !hasAph) {
      emit("toast", {
        kind: "plum",
        title: "清倌尚守處子元陽",
        body: `${npc.name} 為松竹館清倌，賣藝不賣身、尚守清白初夜！請先包場聽曲令好感達 65 以上，或千金贖身入府方可梳攏初夜。`
      });
      return null;
    }

    const canConceive = !receiverObj.pregnancy && receiverObj.age <= 55;
    const receiverPregnant = !!receiverObj.pregnancy;
    const receiverOverAge = receiverObj.age > 55;
    if (receiverPregnant && hasAph) {
      emit("toast", { kind: "crimson", title: "孕期忌燃催情香", body: `被內射方「${receiverObj.name}」正懷有身孕，忌用烈性「合歡醉春散」以免動了胎氣！請取消勾選後溫柔相伴。` });
      return null;
    }

    if (sceneKey === "wedding" && !npc.isSpouse && !npc.isSideConsort) {
      sceneKey = "chamber";
    }
    const lustSurge = (p.gauges.lust || 0) >= 65;

    let usedAph = false;
    if (hasAph) {
      state.inventory.items.med_aphrodisiac -= 1;
      usedAph = true;
      sceneKey = "aphrodisiac";
      if (npc.affinity < 50) p.gauges.cleanRep = clamp(p.gauges.cleanRep - 6, 0, 100);
    }
    let usedFert = false;
    let usedContra = false;
    if (useContraceptive && canConceive && (state.inventory.items.med_contraceptive || 0) > 0) {
      state.inventory.items.med_contraceptive -= 1;
      usedContra = true;
    } else if (useFertility && canConceive && (state.inventory.items.med_fertility || 0) > 0) {
      state.inventory.items.med_fertility -= 1;
      usedFert = true;
    }
    const relic = relicId && state.inventory.relics.includes(relicId) ? ITEM_CATALOG.find(i => i.id === relicId) : null;

    // Evaluate Yuanyang (top first time) & Chuzi (bottom first time) milestones
    const dateStr = `第${state.date.year}年${state.date.month}月${state.date.day}日`;
    const topLosesYuanyang = !!topObj.virginity.yuanyang;
    const bottomLosesChuzi = !!receiverObj.virginity.chuzi;
    const anyFirstNight = topLosesYuanyang || bottomLosesChuzi;
    const firstTimeInfo = { topLosesYuanyang, bottomLosesChuzi };

    if (topLosesYuanyang) {
      topObj.virginity.yuanyang = false;
      topObj.virginity.firstTopWith = receiverObj.name;
      if (!topObj.virginity.firstNightDate) topObj.virginity.firstNightDate = dateStr;
    }
    if (bottomLosesChuzi) {
      receiverObj.virginity.chuzi = false;
      receiverObj.virginity.firstBottomWith = topObj.name;
      if (!receiverObj.virginity.firstNightDate) receiverObj.virginity.firstNightDate = dateStr;
    }

    let pregChance = usedContra ? 0 : state.settings.pregnancyRate;
    if (!usedContra) {
      if (hasTrait(receiverObj, "多子福澤")) pregChance += 0.05;
      const homePref = state.prefectures.find(pr => pr.id === state.homePrefId);
      if (homePref && homePref.activeDecree === "dec_taiyang") pregChance += 0.03;
      if (usedFert) pregChance += 0.25;
      pregChance = clamp(pregChance, 0, 0.85);
    }

    const conceived = canConceive && !usedContra && (Math.random() < pregChance);

    if (receiverPregnant && receiverObj.pregnancy) {
      const fetalDelta = sceneKey === "drunk" ? -4 : 2;
      receiverObj.pregnancy.fetalHealth = clamp((receiverObj.pregnancy.fetalHealth || 80) + fetalDelta, 20, 100);
    }

    if (conceived) {
      const firstNightVitality = anyFirstNight ? 10 : 0;
      receiverObj.pregnancy = {
        fatherId: topObj.id,
        fatherName: topObj.name,
        fatherGeneration: state.generation,
        fatherStats: { ...topObj.stats },
        carrierName: receiverObj.name,
        days: 1,
        fetalHealth: clamp(85 + Math.min(12, (state.mansion.warm_spring || 0) * 2) + firstNightVitality, 50, 100),
        isPlayerChild: true
      };
      state.statsTracker.pregnanciesTotal += 1;
      unlockAchievement("ach_first_preg");
    }

    p.stamina = clamp(p.stamina - 20, 0, 100);
    p.mood = clamp(p.mood + 14 + (relic ? Math.round(relic.charmBonus * 0.5) : 0) + (usedAph ? 8 : 0) + (anyFirstNight ? 10 : 0) + (hasTrait(p, "貪戀美色") ? 6 : 0) + (lustSurge ? 5 : 0), 0, 100);
    p.gauges.allure = clamp(p.gauges.allure + 2, 0, 100);
    // Satisfied release soothes pent-up desire (less reduction when aphrodisiac stokes lingering heat)
    p.gauges.lust = clamp((p.gauges.lust || 20) - (usedAph ? 15 : 25), 0, 100);

    const classicArtMult = (state.clanClassics || []).some(cl => cl.id === "cls_art") ? 1.08 : 1.0;
    const tokenMult = npc.loveToken ? 1.15 : 1.0;
    const lustMult = lustSurge ? 1.15 : 1.0;
    const stanceAffMult = (state.clanStance || "stance_open") === "stance_open" ? 1.10 : 1.0;
    const allureMult = (p.gauges.allure || 0) >= 60 ? 1.10 : 1.0;
    const affMult = (state.modeId === "pure_love" ? 1.6 : (state.modeId === "harem" ? 1.2 : 1.0)) * (state.doctrineId === "doc_romance" ? 1.2 : 1.0) * classicArtMult * tokenMult * lustMult * stanceAffMult * allureMult * (hasTrait(p, "溫香調理") ? 1.2 : 1.0) * (hasTrait(p, "聲如鶯啼") ? 1.25 : 1.0) * (hasTrait(p, "體有異香") ? 1.15 : 1.0);
    const affGain = Math.round((10 + (relic ? 4 : 0) + (usedAph ? 6 : 0)) * affMult) + (anyFirstNight ? 15 : 0);
    npc.affinity = clamp(npc.affinity + affGain, -100, 100);
    const baseSyn = hasTrait(p, "溫香調理") ? 10 : 8;
    npc.synergy = clamp(npc.synergy + (lustSurge ? Math.round(baseSyn * 1.2) : baseSyn) + (anyFirstNight ? 12 : 0), 0, 100);
    npc.desire = clamp(npc.desire + (lustSurge ? 14 : 10), 0, 100);
    npc.intimacyCount = (npc.intimacyCount || 0) + 1;
    state.statsTracker.intimacyTotal += 1;
    state.resources.affectionPts += (anyFirstNight ? 12 : 6) + (lustSurge ? 4 : 0);
    if (anyFirstNight) unlockAchievement("ach_first_night");
    let virginWeddingUnlocked = false;
    if (bottomLosesChuzi) {
      if (npc.isSpouse || npc.isSideConsort) {
        state.resources.reputation += 30;
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100);
        unlockAchievement("ach_virgin_wedding");
        virginWeddingUnlocked = true;
      }
    }

    const enemyTension = npc.clanId === "clan_bandit" && !state.revenge.resolved;
    const story = NarrativeEngine.buildIntimacyStory({
      state, npc, playerActsAs: effectivePlayerRole, sceneKey: sceneKey || "chamber",
      relic, usedAphrodisiac: usedAph, usedFertility: usedFert, usedContraceptive: usedContra,
      pregChance: canConceive ? pregChance : 0, conceived, receiverIsPlayer,
      receiverPregnant, receiverOverAge,
      firstTimeInfo, enemyTension, roleOverride: roleClash, lustSurge
    });

    state.memories.unshift({
      id: "mem_" + Date.now(),
      dateStr,
      npcName: npc.name,
      title: story.title,
      conceived,
      firstNight: anyFirstNight,
      paragraphs: story.paragraphs
    });
    if (state.memories.length > 80) state.memories.length = 80;

    const firstTag = anyFirstNight
      ? `【初夜落紅】${topLosesYuanyang && bottomLosesChuzi ? "雙雙破開元陽與處子之身" : (bottomLosesChuzi ? `${receiverObj.name}初破處子之身` : `${topObj.name}初泄純粹元陽`)}，`
      : "";
    const chastityMilestoneNote = virginWeddingUnlocked
      ? "【花燭落紅 · 完璧歸趙】大婚後方初破受方處子之身，最合名門古禮（聲望 +30、清譽 +8、和睦 +12）！"
      : (bottomLosesChuzi && !npc.isSpouse && !npc.isSideConsort
        ? `【婚前破身】受方「${receiverObj.name}」於未婚時將處子初夜交付「${topObj.name}」（日後與此人成婚享情深補禮，另嫁他人恐引門閥清議）。`
        : "");
    const pregStatusNote = conceived
      ? `喜結珠胎：${receiverObj.name}因內射成功受孕！`
      : (receiverPregnant ? `（孕期輕憐溫存，胎象 ${sceneKey === "drunk" ? "-4" : "+2"}）` : "");
    addLog("romance", `${anyFirstNight ? "【初夜締結 · 紅帳落紅】" : (receiverPregnant ? "【孕期溫存 · 紅帳輕憐】" : "【紅帳纏綿】")}與 ${npc.name} 共度良宵（${effectivePlayerRole === "攻" ? `${p.name}攻 / ${npc.name}受` : `${npc.name}攻 / ${p.name}受`}），${firstTag}${lustSurge ? "春心正盛銷魂倍增，" : ""}好感 +${affGain}。${chastityMilestoneNote}${pregStatusNote}`, [npc.name]);

    const dramaBoost = (hasTrait(p, "命犯桃花") ? 0.35 : 0) + (hasTrait(p, "痴心偏執") ? 0.25 : 0) + (hasTrait(p, "貪戀美色") ? 0.18 : 0);
    const skipJealousy = (state.modeId === "pure_love" && npc.isSpouse);
    const jealousPeers = skipJealousy ? [] : state.npcs.filter(x => x.alive && x.id !== npc.id && (!x.isSwornBrother || !!x.loveToken || (x.intimacyCount || 0) > 0) && !x.marriedToChildId && !x.isPriorGenElder && x.relation !== "先代長輩" && (x.isSpouse || x.isSideConsort || x.affinity >= 75) && x.possessiveness >= 55);
    let jealousyTriggered = false;
    if (jealousPeers.length && Math.random() < (0.22 + dramaBoost) * state.settings.dramaFreq) {
      const jp = pick(jealousPeers);
      jealousyTriggered = true;
      p.gauges.harmony = clamp(p.gauges.harmony - 6, 0, 100);
      addLog("romance", `【後宅醋海】${jp.name}聽聞暖閣紅燭燃至天明，雖未明言，隔日送來的茶湯卻平添了三分幽怨醋意（後宅和睦 -6）。`, [jp.name]);
    }
    if (!jealousyTriggered && (npc.isSpouse || npc.isSideConsort)) {
      p.gauges.harmony = clamp(p.gauges.harmony + 5, 0, 100);
    }
    if (npc.isSpouse || npc.isSideConsort) {
      state.monthlyRoomDoneMonth = state.date.year * 100 + state.date.month;
      unlockAchievement("ach_rain_dew");
    }

    checkAchievements();
    emit("update", state);
    return { story, conceived, receiverPregnant, receiverOverAge, firstNight: anyFirstNight, firstTimeInfo, virginWeddingUnlocked, receiverName: receiverObj.name, pregChance: canConceive ? pregChance : 0 };
  }

  // Trigger full 3,000+ character sensory intimacy scene directly from random events (drunk, aphrodisiac, premarital, sworn love)
  function triggerEventIntimacy(npc, sceneKey, opts = {}) {
    if (!state || !npc) return null;
    const p = state.player;
    if (!p.virginity) p.virginity = createVirginity(true, true);
    if (!npc.virginity) npc.virginity = createVirginity(true, true);

    let effectivePlayerRole = p.role === "攻" ? "攻" : (p.role === "受" ? "受" : (npc.role === "攻" ? "受" : "攻"));
    const roleClash = (effectivePlayerRole === "攻" && npc.role === "攻") || (effectivePlayerRole === "受" && npc.role === "受");
    const receiverIsPlayer = (effectivePlayerRole === "受");
    const receiverObj = receiverIsPlayer ? p : npc;
    const topObj = receiverIsPlayer ? npc : p;

    const dateStr = `第${state.date.year}年${state.date.month}月${state.date.day}日`;
    const topLosesYuanyang = !!topObj.virginity.yuanyang;
    const bottomLosesChuzi = !!receiverObj.virginity.chuzi;
    const anyFirstNight = topLosesYuanyang || bottomLosesChuzi;
    const firstTimeInfo = { topLosesYuanyang, bottomLosesChuzi };
    if (topLosesYuanyang) {
      topObj.virginity.yuanyang = false;
      topObj.virginity.firstTopWith = receiverObj.name;
      if (!topObj.virginity.firstNightDate) topObj.virginity.firstNightDate = dateStr;
    }
    if (bottomLosesChuzi) {
      receiverObj.virginity.chuzi = false;
      receiverObj.virginity.firstBottomWith = topObj.name;
      if (!receiverObj.virginity.firstNightDate) receiverObj.virginity.firstNightDate = dateStr;
    }

    const receiverPregnant = !!receiverObj.pregnancy;
    const receiverOverAge = receiverObj.age > 55;
    const canConceive = !receiverPregnant && !receiverOverAge;
    let pregChance = state.settings.pregnancyRate;
    if (hasTrait(receiverObj, "多子福澤")) pregChance += 0.05;
    const homePref = state.prefectures.find(pr => pr.id === state.homePrefId);
    if (homePref && homePref.activeDecree === "dec_taiyang") pregChance += 0.03;
    pregChance = clamp(pregChance, 0, 0.85);
    const conceived = canConceive && (Math.random() < pregChance);

    if (receiverPregnant && receiverObj.pregnancy) {
      const fetalDelta = (sceneKey === "drunk" || opts.usedAphrodisiac) ? -3 : 2;
      receiverObj.pregnancy.fetalHealth = clamp((receiverObj.pregnancy.fetalHealth || 80) + fetalDelta, 20, 100);
    }
    if (conceived) {
      receiverObj.pregnancy = {
        fatherId: topObj.id,
        fatherName: topObj.name,
        fatherGeneration: state.generation,
        fatherStats: { ...topObj.stats },
        carrierName: receiverObj.name,
        days: 1,
        fetalHealth: clamp(84 + Math.min(12, (state.mansion.warm_spring || 0) * 2) + (anyFirstNight ? 10 : 0), 50, 100),
        isPlayerChild: true
      };
      state.statsTracker.pregnanciesTotal += 1;
      unlockAchievement("ach_first_preg");
    }

    const affGain = 12 + (opts.extraAff || 0) + (anyFirstNight ? 10 : 0);
    const synGain = 8 + (opts.extraSyn || 0) + (anyFirstNight ? 8 : 0);
    const desGain = 12 + (opts.extraDesire || 0);
    npc.affinity = clamp(npc.affinity + affGain, -100, 100);
    npc.synergy = clamp((npc.synergy || 0) + synGain, 0, 100);
    npc.desire = clamp((npc.desire || 0) + desGain, 0, 100);
    npc.intimacyCount = (npc.intimacyCount || 0) + 1;
    state.statsTracker.intimacyTotal += 1;
    p.mood = clamp(p.mood + 14 + (anyFirstNight ? 6 : 0), 0, 100);
    p.gauges.allure = clamp(p.gauges.allure + 2, 0, 100);
    p.gauges.lust = clamp((p.gauges.lust || 20) + (opts.extraLust || 10) - 18, 0, 100);
    state.resources.affectionPts += 8 + (opts.extraAffPts || 0) + (anyFirstNight ? 8 : 0);

    if (anyFirstNight) unlockAchievement("ach_first_night");
    let virginWeddingUnlocked = false;
    if (bottomLosesChuzi && (npc.isSpouse || npc.isSideConsort)) {
      state.resources.reputation += 30;
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100);
      p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100);
      unlockAchievement("ach_virgin_wedding");
      virginWeddingUnlocked = true;
    }
    if (npc.isSpouse || npc.isSideConsort) {
      state.monthlyRoomDoneMonth = state.date.year * 100 + state.date.month;
      unlockAchievement("ach_rain_dew");
    }

    const story = NarrativeEngine.buildIntimacyStory({
      state,
      npc,
      playerActsAs: effectivePlayerRole,
      sceneKey: sceneKey || "chamber",
      relic: null,
      usedAphrodisiac: !receiverPregnant && !!opts.usedAphrodisiac,
      usedFertility: false,
      pregChance: canConceive ? pregChance : 0,
      conceived,
      receiverIsPlayer,
      receiverPregnant,
      receiverOverAge,
      firstTimeInfo,
      enemyTension: npc.clanId === "clan_bandit" && !state.revenge.resolved,
      roleOverride: roleClash,
      lustSurge: true
    });
    if (opts.titlePrefix) story.title = `${opts.titlePrefix}${story.title}`;

    state.memories.unshift({
      id: "mem_evt_" + Date.now(),
      dateStr,
      npcName: npc.name,
      title: story.title,
      conceived,
      firstNight: anyFirstNight,
      paragraphs: story.paragraphs
    });
    if (state.memories.length > 80) state.memories.length = 80;

    const firstTag = anyFirstNight
      ? `【初夜落紅】${topLosesYuanyang && bottomLosesChuzi ? "雙雙破開元陽與處子之身" : (bottomLosesChuzi ? `${receiverObj.name}初破處子之身` : `${topObj.name}初泄元陽`)}，`
      : "";
    const chastityNote = virginWeddingUnlocked
      ? "【花燭落紅 · 完璧歸趙】大婚後方破受方處子（聲望 +30、清譽 +8、和睦 +12）！"
      : (bottomLosesChuzi && !npc.isSpouse && !npc.isSideConsort
        ? `【婚前破身】受方「${receiverObj.name}」於婚前將處子之身交付「${topObj.name}」！`
        : "");
    const pregNote = conceived
      ? `喜結珠胎：${receiverObj.name}於本次纏綿中成功受孕！`
      : (receiverPregnant ? "（顧及身懷六甲刻意放緩力道溫存）" : "");
    addLog("romance", `${opts.titlePrefix || "【奇遇纏綿】"}與「${npc.name}」共赴巫山（${effectivePlayerRole === "攻" ? `${p.name}攻 / ${npc.name}受` : `${npc.name}攻 / ${p.name}受`}），${firstTag}好感 +${affGain}、默契 +${synGain}。${chastityNote}${pregNote}`, [npc.name]);

    const result = {
      story,
      conceived,
      receiverPregnant,
      receiverOverAge,
      firstNight: anyFirstNight,
      firstTimeInfo,
      virginWeddingUnlocked,
      receiverName: receiverObj.name,
      pregChance: canConceive ? pregChance : 0
    };
    emit("eventIntimacy", { npcId: npc.id, playerActsAs: effectivePlayerRole, sceneKey: sceneKey || "chamber", result });
    return result;
  }

  // Query post-marriage monthly inner-court intimacy duty status
  function getMonthlyRoomStatus(stOverride) {
    const s = stOverride || state;
    if (!s) return { married: false, done: false, mainSpouse: null, sideConsorts: [], allPartners: [], count: 0 };
    const mainSpouse = s.npcs.find(n => n.alive && n.isSpouse) || null;
    const sideConsorts = s.npcs.filter(n => n.alive && n.isSideConsort);
    const allPartners = [...(mainSpouse ? [mainSpouse] : []), ...sideConsorts];
    const monthStamp = s.date.year * 100 + s.date.month;
    return {
      married: allPartners.length > 0,
      done: s.monthlyRoomDoneMonth === monthStamp,
      mainSpouse,
      sideConsorts,
      allPartners,
      count: allPartners.length
    };
  }

  // Monthly post-marriage inner-court intimacy duty: choose main spouse ("main"), side consorts ("sides"), or all ("all")
  // Optional rolePref ("auto" | top | bottom) lets versatile heads choose top or bottom freely
  function performMonthlyHouseholdIntimacy(scope = "all", rolePref = "auto") {
    if (!state) return null;
    const p = state.player;
    const status = getMonthlyRoomStatus();
    if (!status.married) {
      emit("toast", { kind: "crimson", title: "尚未成婚", body: "迎娶正室或納立側君後，每月方可主持「家主月房」內宅行房！" });
      return null;
    }
    const monthStamp = state.date.year * 100 + state.date.month;
    if (status.done) {
      emit("toast", { kind: "gold", title: "本月月房已行", body: "本月已完成家主月房溫存，如需再續纏綿可至人物卡片隨時點選「歡好纏綿」。" });
      return null;
    }
    let targets = [];
    if (scope === "main") {
      if (!status.mainSpouse) {
        emit("toast", { kind: "crimson", title: "府中尚無正室", body: "目前尚未迎立正室，請改擇「宿側君院」或「全部行房」。" });
        return null;
      }
      targets = [status.mainSpouse];
    } else if (scope === "sides") {
      if (state.modeId === "pure_love") {
        emit("toast", { kind: "plum", title: "純愛專情誓約", body: "「一生一世一雙人」模式下不設側室，請獨寵正室暖閣溫存！" });
        return null;
      }
      if (!status.sideConsorts.length) {
        emit("toast", { kind: "crimson", title: "府中尚無側君", body: "目前尚未納立側君，請改擇「宿正室院」。" });
        return null;
      }
      targets = status.sideConsorts.slice();
    } else {
      targets = (state.modeId === "pure_love" && status.mainSpouse) ? [status.mainSpouse] : status.allPartners.slice();
    }
    if (!targets.length) return null;

    const stamCost = targets.length > 1 ? 25 : 18;
    if (p.stamina < stamCost) {
      emit("toast", { kind: "crimson", title: "體力不足", body: `主持「${targets.length > 1 ? "正側全行" : "家主月房"}」需消耗 ${stamCost} 點體力，請先歇息或飲用佳釀。` });
      return null;
    }
    if (!p.virginity) p.virginity = createVirginity(true, true);

    const dateStr = `第${state.date.year}年${state.date.month}月${state.date.day}日`;
    const homePref = state.prefectures.find(pr => pr.id === state.homePrefId);
    const lustSurge = (p.gauges.lust || 0) >= 65;
    const classicArtMult = (state.clanClassics || []).some(cl => cl.id === "cls_art") ? 1.08 : 1.0;
    const stanceAffMult = (state.clanStance || "stance_open") === "stance_open" ? 1.10 : 1.0;
    const allureMult = (p.gauges.allure || 0) >= 60 ? 1.10 : 1.0;
    const baseAffMult = (state.modeId === "pure_love" ? 1.6 : (state.modeId === "harem" ? 1.2 : 1.0))
      * (state.doctrineId === "doc_romance" ? 1.2 : 1.0)
      * classicArtMult * stanceAffMult * allureMult
      * (hasTrait(p, "溫香調理") ? 1.2 : 1.0)
      * (hasTrait(p, "聲如鶯啼") ? 1.25 : 1.0)
      * (hasTrait(p, "體有異香") ? 1.15 : 1.0);

    const resolveRole = (npc) => {
      if (p.role === "攻") return "攻";
      if (p.role === "受") return "受";
      if (rolePref === "攻" || rolePref === "受") return rolePref;
      return npc.role === "攻" ? "受" : "攻";
    };
    const primary = targets[0];
    if (!primary.virginity) primary.virginity = createVirginity(true, true);
    const primaryRole = resolveRole(primary);
    const primaryClash = (primaryRole === "攻" && primary.role === "攻") || (primaryRole === "受" && primary.role === "受");
    const receiverIsPlayer = (primaryRole === "受");
    const receiverObj = receiverIsPlayer ? p : primary;
    const topObj = receiverIsPlayer ? primary : p;

    const topLosesYuanyang = !!topObj.virginity.yuanyang;
    const bottomLosesChuzi = !!receiverObj.virginity.chuzi;
    let anyFirstNight = topLosesYuanyang || bottomLosesChuzi;
    let virginWeddingUnlocked = bottomLosesChuzi;
    const firstTimeInfo = { topLosesYuanyang, bottomLosesChuzi };
    if (topLosesYuanyang) {
      topObj.virginity.yuanyang = false;
      topObj.virginity.firstTopWith = receiverObj.name;
      if (!topObj.virginity.firstNightDate) topObj.virginity.firstNightDate = dateStr;
    }
    if (bottomLosesChuzi) {
      receiverObj.virginity.chuzi = false;
      receiverObj.virginity.firstBottomWith = topObj.name;
      if (!receiverObj.virginity.firstNightDate) receiverObj.virginity.firstNightDate = dateStr;
    }

    const canConceivePri = !receiverObj.pregnancy && receiverObj.age <= 55;
    const receiverPregnant = !!receiverObj.pregnancy;
    const receiverOverAge = receiverObj.age > 55;
    let pregChance = state.settings.pregnancyRate;
    if (hasTrait(receiverObj, "多子福澤")) pregChance += 0.05;
    if (homePref && homePref.activeDecree === "dec_taiyang") pregChance += 0.03;
    pregChance = clamp(pregChance, 0, 0.85);

    const priConceived = canConceivePri && (Math.random() < pregChance);
    const conceivedNames = [];
    if (receiverPregnant && receiverObj.pregnancy) {
      receiverObj.pregnancy.fetalHealth = clamp((receiverObj.pregnancy.fetalHealth || 80) + 2, 20, 100);
    }
    if (priConceived) {
      receiverObj.pregnancy = {
        fatherId: topObj.id,
        fatherName: topObj.name,
        fatherGeneration: state.generation,
        fatherStats: { ...topObj.stats },
        carrierName: receiverObj.name,
        days: 1,
        fetalHealth: clamp(86 + Math.min(12, (state.mansion.warm_spring || 0) * 2) + (anyFirstNight ? 10 : 0), 50, 100),
        isPlayerChild: true
      };
      conceivedNames.push(receiverObj.name);
      state.statsTracker.pregnanciesTotal += 1;
      unlockAchievement("ach_first_preg");
    }

    const priTokenMult = primary.loveToken ? 1.15 : 1.0;
    const priAffGain = Math.round(13 * baseAffMult * priTokenMult) + (anyFirstNight ? 15 : 0);
    primary.affinity = clamp(primary.affinity + priAffGain, -100, 100);
    primary.synergy = clamp((primary.synergy || 0) + 10 + (anyFirstNight ? 12 : 0), 0, 100);
    primary.desire = clamp((primary.desire || 0) + 12, 0, 100);
    primary.intimacyCount = (primary.intimacyCount || 0) + 1;
    state.statsTracker.intimacyTotal += 1;

    const relic = state.inventory.relics.length ? ITEM_CATALOG.find(i => i.id === state.inventory.relics[0]) : null;
    const sceneKey = targets.length > 1 ? "wedding" : ((state.mansion.warm_spring || 0) >= 1 ? "spring" : "wedding");
    const story = NarrativeEngine.buildIntimacyStory({
      state,
      npc: primary,
      playerActsAs: primaryRole,
      sceneKey,
      relic,
      usedAphrodisiac: false,
      usedFertility: false,
      pregChance: canConceivePri ? pregChance : 0,
      conceived: priConceived,
      receiverIsPlayer,
      receiverPregnant,
      receiverOverAge,
      firstTimeInfo,
      enemyTension: false,
      roleOverride: primaryClash,
      lustSurge
    });

    // Resolve each additional consort cleanly when player chooses "sides" (2+ consorts) or "all" (rain-and-dew)
    const extraTargets = targets.slice(1);
    for (const extraNpc of extraTargets) {
      if (!extraNpc.virginity) extraNpc.virginity = createVirginity(true, true);
      const eRole = resolveRole(extraNpc);
      const eRecIsPlayer = (eRole === "受");
      const eRec = eRecIsPlayer ? p : extraNpc;
      const eTop = eRecIsPlayer ? extraNpc : p;
      const eTopFirst = !!eTop.virginity.yuanyang;
      const eBotFirst = !!eRec.virginity.chuzi;
      if (eTopFirst) {
        eTop.virginity.yuanyang = false;
        eTop.virginity.firstTopWith = eRec.name;
        if (!eTop.virginity.firstNightDate) eTop.virginity.firstNightDate = dateStr;
        anyFirstNight = true;
      }
      if (eBotFirst) {
        eRec.virginity.chuzi = false;
        eRec.virginity.firstBottomWith = eTop.name;
        if (!eRec.virginity.firstNightDate) eRec.virginity.firstNightDate = dateStr;
        anyFirstNight = true;
        virginWeddingUnlocked = true;
      }
      const eWasPregnant = !!eRec.pregnancy;
      const eCanConceive = !eWasPregnant && eRec.age <= 55;
      let eChance = state.settings.pregnancyRate;
      if (hasTrait(eRec, "多子福澤")) eChance += 0.05;
      if (homePref && homePref.activeDecree === "dec_taiyang") eChance += 0.03;
      eChance = clamp(eChance, 0, 0.85);
      const eConceived = eCanConceive && (Math.random() < eChance);
      if (eConceived) {
        eRec.pregnancy = {
          fatherId: eTop.id,
          fatherName: eTop.name,
          fatherGeneration: state.generation,
          fatherStats: { ...eTop.stats },
          carrierName: eRec.name,
          days: 1,
          fetalHealth: clamp(85 + Math.min(12, (state.mansion.warm_spring || 0) * 2), 50, 100),
          isPlayerChild: true
        };
        conceivedNames.push(eRec.name);
        state.statsTracker.pregnanciesTotal += 1;
        unlockAchievement("ach_first_preg");
      } else if (eWasPregnant && eRec.pregnancy) {
        eRec.pregnancy.fetalHealth = clamp((eRec.pregnancy.fetalHealth || 80) + 2, 20, 100);
      }
      const eAffGain = Math.round(12 * baseAffMult * (extraNpc.loveToken ? 1.15 : 1.0)) + ((eTopFirst || eBotFirst) ? 15 : 0);
      extraNpc.affinity = clamp(extraNpc.affinity + eAffGain, -100, 100);
      extraNpc.synergy = clamp((extraNpc.synergy || 0) + 10, 0, 100);
      extraNpc.desire = clamp((extraNpc.desire || 0) + 12, 0, 100);
      extraNpc.intimacyCount = (extraNpc.intimacyCount || 0) + 1;
      state.statsTracker.intimacyTotal += 1;

      const roleLabel = extraNpc.isSpouse ? "正室" : "側君";
      const eFirstClause = (eTopFirst || eBotFirst) ? "此番更是珍重破開初夜落紅，兩人十指緊扣顫抖難抑，" : "";
      const eMotionClause = eWasPregnant
        ? `顧及${eRec.name}身懷六甲，${eTop.name}刻意放緩力道溫柔淺送、掌心始終輕托著微隆小腹護住胎兒，每一次輕磨緩頂皆撩撥得${eRec.name}眉眼含春、喉間溢出細碎甜軟的輕喘。`
        : `隨著${eTop.name}溫柔而篤定地挺腰深埋入緊致炙熱的深處，${eFirstClause}每一次沉穩有力的抽送皆精準撞擊在最敏感的軟肉上，令${eRec.name}雙腿發軟勾緊對方窄腰、眼尾泛紅哭喘連連。`;
      const ePregClause = eConceived
        ? `誰料此夜濃烈情潮暗結珠胎，滾燙精液深埋暖處，已悄然令${eRec.name}懷上新一代異瞳麟兒！`
        : (eWasPregnant
          ? "此夜溫存輕憐極合胎意，兩人依偎平息呼吸，腹中麟兒亦安穩恬靜（胎象 +2）。"
          : "帳底溫熱白濁緩緩自緊緻處溢出，染濕蜀錦褥單，兩人相擁平息急促喘息。");
      story.paragraphs.push(
        `【續赴${roleLabel}${extraNpc.name}暖閣 · 雨露均霑】夜漏更深，你披起外袍信步推開${extraNpc.name}院中雕花木門。檐下紅燈仍替你亮著，${extraNpc.name}早已備好溫湯與沉水燻香，見你眉眼猶帶未散的霞色，立刻含笑迎入懷中低喚一聲「家主來了」。錦帳重落，兩人肌膚相貼瞬時燃起滾燙熱意，${eTop.name}俯身細細吻遍${eRec.name}泛紅的耳垂與修長頸側，掌心撫過微汗的腰線揉捏摩挲，激得${eRec.name}仰起白皙脖頸發出綿軟黏膩的輕喘與細碎低吟。「慢些……唔、好暖……啊……」${eMotionClause}滿室檀香混著曖昧水聲與粗重呼吸節節攀升，終在緊緊交纏的低吼與失神嗚咽裡同登極樂，滾燙釋放盡數澆灌深處。${ePregClause}雲雨歇後，你親手替${extraNpc.name}拭去額角細汗並溫言安撫，一室春意融融，盡顯世家內宅雨露均霑之深情。`
      );
    }

    const scopeLabel = scope === "main" ? "宿正室院" : (scope === "sides" ? "宿側君院" : "正側全行 · 雨露均霑");
    story.title = `【家主月房 · ${scopeLabel}】${story.title}`;

    p.stamina = clamp(p.stamina - stamCost, 0, 100);
    p.mood = clamp(p.mood + 15 + (targets.length > 1 ? 5 : 0), 0, 100);
    p.gauges.allure = clamp(p.gauges.allure + 2, 0, 100);
    p.gauges.lust = clamp((p.gauges.lust || 20) - 24, 0, 100);
    const harmGain = targets.length > 1 ? 14 : 9;
    p.gauges.harmony = clamp(p.gauges.harmony + harmGain, 0, 100);
    state.resources.affectionPts += 10 + targets.length * 4;
    state.monthlyRoomDoneMonth = monthStamp;

    if (anyFirstNight) unlockAchievement("ach_first_night");
    if (virginWeddingUnlocked) {
      state.resources.reputation += 30;
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100);
      p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100);
      unlockAchievement("ach_virgin_wedding");
    }
    unlockAchievement("ach_rain_dew");

    const partnerNames = targets.map(t => t.name);
    state.memories.unshift({
      id: "mem_" + Date.now(),
      dateStr,
      npcName: partnerNames.join("、"),
      title: story.title,
      conceived: conceivedNames.length > 0,
      firstNight: anyFirstNight,
      paragraphs: story.paragraphs
    });
    if (state.memories.length > 80) state.memories.length = 80;

    addLog("romance", `【家主月房 · ${scopeLabel}】本月克盡內宅之儀，於暖閣與 ${partnerNames.join("、")} 紅燭纏綿溫存（後宅和睦 +${harmGain}、心情 +15、情意 +${10 + targets.length * 4}）${virginWeddingUnlocked ? "【花燭落紅 · 完璧歸趙】大婚後方初破受方處子之身，額外獲聲望 +30、清譽 +8、和睦 +12！" : ""}${conceivedNames.length ? `，喜結珠胎：${conceivedNames.join("、")} 成功受孕！` : "。"}`, partnerNames);
    emit("toast", { kind: "plum", title: `家主月房 · ${scopeLabel}`, body: `與 ${partnerNames.join("、")} 溫存圓滿 · 和睦 +${harmGain}${conceivedNames.length ? ` · 喜脈：${conceivedNames.join("、")}` : ""}` });
    checkAchievements();
    emit("update", state);
    return {
      primaryNpcId: primary.id,
      playerActsAs: primaryRole,
      story,
      conceived: conceivedNames.length > 0,
      receiverPregnant,
      receiverOverAge,
      firstNight: anyFirstNight,
      firstTimeInfo,
      virginWeddingUnlocked,
      receiverName: conceivedNames.join("、") || receiverObj.name,
      pregChance: canConceivePri ? pregChance : 0,
      scope,
      scopeLabel,
      partnerNames
    };
  }

  function takeImperialExam() {
    if (!state) return null;
    const p = state.player;
    if (p.examRank >= 4) { emit("toast", { kind: "gold", title: "已登進士甲第", body: "你早已金榜題名，可於官場專心升遷！" }); return null; }
    const monthStamp = state.date.year * 100 + state.date.month;
    if (state.examDoneMonth === monthStamp) { emit("toast", { kind: "gold", title: "本月已赴科場", body: "每月限赴考一次，請潛心溫書待下月開考！" }); return null; }
    const nextExam = EXAM_RANKS[p.examRank + 1];
    const fee = 40 + p.examRank * 55;
    if (state.resources.silver < fee) { emit("toast", { kind: "crimson", title: "盤纏不足", body: `赴考「${nextExam.title}」需備筆墨盤纏 ${fee} 兩。` }); return null; }
    if (p.stamina < 25) { emit("toast", { kind: "crimson", title: "精力不足", body: "科場應試極耗心神，至少需 25 點體力。" }); return null; }
    state.resources.silver -= fee;
    p.stamina = clamp(p.stamina - 25, 0, 100);
    state.examDoneMonth = monthStamp;

    const trend = getWorldTrend();
    const era = getDynastyEra();
    const classicLitBonus = (state.clanClassics || []).some(cl => cl.id === "cls_lit") ? 5 : 0;
    const stanceExamBonus = state.clanStance === "stance_strict" ? 6 : 0;
    const stipendExamBonus = (state.clanStipendPolicy === "stipend_scholars" && (state.clanTreasury || 0) >= 300) ? 5 : 0;
    const cleanRepExamMod = (p.gauges.cleanRep || 0) >= 75 ? 4 : ((p.gauges.cleanRep || 0) <= 15 ? -4 : 0);
    const heirloomExamBonus = hasHeirloom("hl_inkstone") ? 5 : 0;
    const factionExamBonus = state.courtFaction === "fac_qingliu" ? 4 : 0;
    const fiefAcademyBonus = state.fief.buildings?.fief_academy || 0;
    const plaqueExamBonus = hasPlaque("plaque_scholar") ? 3 : 0;
    const tombExamBonus = hasTomb("tomb_tablet_hall") ? 3 : 0;
    const edictExamBonus = getImperialEdict().examBonus || 0;
    const wenBonus = (state.mansion.wen_temple || 0) * 4 + (state.fengshui || 0) * 2 + (trend.examBonus || 0) + (era.examBonus || 0) + classicLitBonus + stanceExamBonus + stipendExamBonus + cleanRepExamMod + heirloomExamBonus + factionExamBonus + fiefAcademyBonus + plaqueExamBonus + tombExamBonus + edictExamBonus + (state.doctrineId === "doc_scholar" ? 8 : 0) + (hasTrait(p, "文魁轉世") ? 8 : 0) + (hasTrait(p, "文章錦繡") ? 6 : 0);
    const chance = clamp(Math.round(32 + (p.stats.lit - nextExam.litReq) * 1.45 + p.stats.luc * 0.25 + wenBonus), 12, 96);
    const passed = Math.random() * 100 < chance;

    if (passed) {
      const prevOffRank = p.officialRank || 0;
      p.examRank += 1;
      state.statsTracker.examsPassed += 1;
      let honor = nextExam.title;
      if (p.examRank === 2 && p.stats.lit + p.stats.luc > 145) honor = "解元（鄉試第一）";
      if (p.examRank === 3 && p.stats.lit + p.stats.luc > 155) honor = "會元（會試第一）";
      if (p.examRank === 4) {
        const score = p.stats.lit + p.stats.luc * 0.5 + randInt(0, 20);
        if (score >= 132) honor = "狀元及第";
        else if (score >= 118) honor = "榜眼及第";
        else if (score >= 106) honor = "探花及第";
        else honor = "二甲進士";
        if (p.officialRank < 3) p.officialRank = score >= 118 ? 5 : 3;
      } else if (p.examRank === 2 && p.officialRank < 1) {
        p.officialRank = 1;
      }
      const newRobes = PROTAGONIST_OFFICIAL_PORTRAITS.filter(op => op.minRank > prevOffRank && op.minRank <= p.officialRank);
      const examRobeNote = newRobes.length ? `，並解鎖官服立繪「${newRobes.map(r => r.name).join("、")}」` : "";
      p.examTitle = honor;
      const repGain = 60 * p.examRank * (state.modeId === "shura" ? 1.4 : 1.0);
      state.resources.reputation += Math.round(repGain);
      p.mood = clamp(p.mood + 22, 0, 100);
      syncPlayerGenealogyTitle(p);
      // Connect with an imperial exam cohort peer or chief examiner mentor (excluding elders/in-laws)
      const isExamSafe = n => n.alive && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩" && (n.occId === "occ_official" || n.occId === "occ_noble");
      const scholarPool = state.npcs.filter(n => !n.met && isExamSafe(n));
      const fallbackScholar = state.npcs.filter(isExamSafe);
      const cohort = scholarPool.length ? pick(scholarPool) : (fallbackScholar.length ? pick(fallbackScholar) : null);
      let cohortNote = "";
      if (cohort) {
        cohort.met = true;
        const cohortTitle = p.examRank >= 3 ? "座師恩公" : "科場同年";
        if (cohort.relation === "陌生" || cohort.relation === "初識") cohort.relation = cohortTitle;
        cohort.affinity = clamp(cohort.affinity + 18, -100, 100);
        if (state.npcs.filter(x => x.followed && x.alive).length < state.settings.followCap) cohort.followed = true;
        cohortNote = `，更與「${cohort.name}」結下${cohortTitle}之誼（好感 +18）`;
      }
      addLog("player", `【金榜題名】赴考得中「${honor}」（勝算 ${chance}%）！捷報傳回祖宅，聲望 +${Math.round(repGain)}${cohortNote}${examRobeNote}！`, cohort ? [cohort.name] : []);
      emit("toast", { kind: "gold", title: `科舉高中 · ${honor}`, body: `家族聲望 +${Math.round(repGain)}${cohortNote}${examRobeNote}！` });
      checkAchievements();
      emit("update", state);
      return { passed: true, honor, chance };
    } else {
      p.mood = clamp(p.mood - 12, 0, 100);
      p.stats.lit = clamp(p.stats.lit + 2, 1, 100);
      addLog("player", `【名落孫山】本次赴考「${nextExam.title}」遺憾落榜（勝算 ${chance}%），文才 +2，再接再厲。`);
      emit("toast", { kind: "crimson", title: "科舉落榜", body: `勝算 ${chance}% 未中，文才 +2，重整旗鼓待來年！` });
      emit("update", state);
      return { passed: false, honor: nextExam.title, chance };
    }
  }

  function promoteOfficial() {
    if (!state) return false;
    const p = state.player;
    if (p.officialRank >= 12) return false;
    if (p.officialRank === 0 && p.examRank < 2 && p.militaryMerit < 100) { emit("toast", { kind: "crimson", title: "資格未符", body: "須考取舉人以上功名，或立軍功 100 以上方可授官入仕。" }); return false; }
    if ((p.gauges.wanted || 0) >= 50) { emit("toast", { kind: "crimson", title: "朝廷忌憚 · 吏部暫緩升遷", body: `當前朝廷忌憚達 ${Math.round(p.gauges.wanted)}（須降至 50 以下方可晉升），請先託請朝官消忌、派暗探闢謠或維持清譽 ≥ 50 逐月化解！` }); return false; }
    const next = OFFICIAL_RANKS[p.officialRank + 1];
    if (p.officialMerit < next.meritReq) { emit("toast", { kind: "crimson", title: "政績不足", body: `晉升「${next.title}（${next.pin}）」需累計政績 ${next.meritReq}（當前 ${p.officialMerit}）。` }); return false; }
    p.officialRank += 1;
    state.resources.reputation += 90 + p.officialRank * 35;
    p.gauges.influence = clamp(p.gauges.influence + 10, 0, 100);
    syncPlayerGenealogyTitle(p);
    const unlockedRobe = PROTAGONIST_OFFICIAL_PORTRAITS.find(op => op.minRank === p.officialRank);
    const robeNote = unlockedRobe ? `（同時解鎖主角專屬異瞳官服立繪「${unlockedRobe.name}」，可於家主詳情一鍵換裝！）` : "";
    addLog("player", `【加官進爵】朝廷降旨擢升 ${p.name} 為「${next.pin} · ${next.title}」，基準月俸增至 ${next.salary} 兩！${robeNote}`);
    emit("toast", { kind: "gold", title: `榮升 ${next.title}`, body: `${next.pin} · 月俸 ${next.salary} 兩${unlockedRobe ? ` · 解鎖「${unlockedRobe.name}」` : ""}` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  function enactDecree(decreeId) {
    if (!state) return false;
    if (state.player.officialRank < 6) { emit("toast", { kind: "crimson", title: "官職不足", body: "須官至「郡守（正五品）」以上方可頒行本郡政令。" }); return false; }
    const pref = state.prefectures.find(p => p.id === state.homePrefId);
    const dec = PREFECTURE_DECREES.find(d => d.id === decreeId);
    if (!pref || !dec) return false;
    if (pref.activeDecree === decreeId) { emit("toast", { kind: "gold", title: "政令已施行", body: `本郡當前已正施行「${dec.name}」，無須重複頒布。` }); return false; }
    const monthStamp = state.date.year * 100 + state.date.month;
    if (state.decreeEnactedMonth === monthStamp) { emit("toast", { kind: "gold", title: "本月已更易政令", body: "朝令不可夕改，每月限調整一次本郡政令！" }); return false; }
    if (state.player.stamina < 10) { emit("toast", { kind: "crimson", title: "體力不足", body: "擬旨頒行郡政令需消耗 10 點體力。" }); return false; }
    state.player.stamina = clamp(state.player.stamina - 10, 0, 100);
    state.decreeEnactedMonth = monthStamp;
    pref.activeDecree = decreeId;
    if (!Array.isArray(state.enactedDecreesEver)) state.enactedDecreesEver = [];
    const firstTime = !state.enactedDecreesEver.includes(decreeId);
    if (firstTime) {
      state.enactedDecreesEver.push(decreeId);
      state.resources.reputation += 35;
    }
    addLog("player", `【頒行郡政令】於${pref.name}頒行「${dec.name}」— ${dec.desc}${firstTime ? "（首度施政，聲望 +35）" : ""}`);
    emit("toast", { kind: "jade", title: `已頒行 ${dec.name}`, body: dec.desc });
    checkAchievements();
    emit("update", state);
    return true;
  }

  function recruitTroops(amount) {
    if (!state) return false;
    const baseCap = NOBILITY_TITLES[state.player.nobilityRank]?.troopsCap || (getClanTier(state.resources.reputation).rank >= 4 ? 120 : 0);
    const cap = baseCap + (state.fief.buildings?.fief_armory || 0) * 80;
    if (cap <= 0) { emit("toast", { kind: "crimson", title: "未獲練兵資格", body: "須家族晉升「一郡望族」或受封爵位後，方可招募家族私兵。" }); return false; }
    const add = Math.min(amount, cap - state.fief.troops);
    if (add <= 0) { emit("toast", { kind: "gold", title: "私兵已滿編", body: `當前編制上限 ${cap} 人。` }); return false; }
    const cost = add * 6;
    if (state.resources.silver < cost) { emit("toast", { kind: "crimson", title: "軍費不足", body: `招募 ${add} 名私兵需銀 ${cost} 兩。` }); return false; }
    state.resources.silver -= cost;
    state.fief.troops += add;
    addLog("player", `【擴編私兵】耗銀 ${cost} 兩招募精壯私兵 ${add} 人（現有私兵 ${state.fief.troops}/${cap}）。`);
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Monthly private army drill & morale boost (inspired by House of Legacy military training)
  function drillClanTroops() {
    if (!state) return false;
    if ((state.fief.troops || 0) <= 0) {
      emit("toast", { kind: "crimson", title: "尚無私兵", body: "軍營中尚無家族私兵，請先募兵再行校場演武。" });
      return false;
    }
    const monthStamp = state.date.year * 100 + state.date.month;
    if (state.drilledMonth === monthStamp) {
      emit("toast", { kind: "gold", title: "本月已演武操兵", body: "私兵本月已完成校場演武與犒賞，待下月再行操練。" });
      return false;
    }
    const cost = 50;
    if (state.resources.silver < cost) {
      emit("toast", { kind: "crimson", title: "犒軍銀不足", body: `校場演武備酒肉犒軍需 ${cost} 兩白銀。` });
      return false;
    }
    const p = state.player;
    if (p.stamina < 15) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "校場督軍演武需消耗 15 點體力。" });
      return false;
    }
    state.resources.silver -= cost;
    p.stamina = clamp(p.stamina - 15, 0, 100);
    state.drilledMonth = monthStamp;
    const captains = state.npcs.filter(n => n.isRetainer && n.alive && n.retainerDuty === "guard_captain");
    const capMorale = captains.length > 0 ? 6 : 0;
    const moraleGain = 14 + capMorale;
    const marGain = p.pregnancy ? 0 : (1 + (captains.length > 0 ? 1 : 0));
    state.fief.morale = clamp((state.fief.morale || 65) + moraleGain, 10, 100);
    if (marGain > 0) p.stats.mar = clamp(p.stats.mar + marGain, 1, 100);
    p.militaryMerit += 18;
    state.resources.reputation += 15;
    const capNote = captains.length ? `（護院教頭「${captains[0].name}」協同操陣，士氣額外 +6）` : "";
    const pregNote = p.pregnancy ? "（家主身懷六甲於點將台溫和督陣，保胎不傷身）" : `、武藝 +${marGain}`;
    addLog("player", `【校場演武操兵】耗銀 ${cost} 兩犒賞操練 ${state.fief.troops} 名家族私兵，軍威赫赫（士氣 +${moraleGain} 至 ${state.fief.morale}${pregNote}、軍功 +18、聲望 +15）${capNote}！`, captains.length ? [captains[0].name] : []);
    emit("toast", { kind: "jade", title: "校場演武大振軍心", body: `私兵士氣 +${moraleGain}（現 ${state.fief.morale}）· 軍功 +18` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  function promoteNobility() {
    if (!state) return false;
    const p = state.player;
    if (p.nobilityRank >= 6) return false;
    const next = NOBILITY_TITLES[p.nobilityRank + 1];
    if (p.militaryMerit < next.meritReq) { emit("toast", { kind: "crimson", title: "軍功未足", body: `請封「${next.title}」需軍功 ${next.meritReq}（當前 ${p.militaryMerit}）。` }); return false; }
    p.nobilityRank += 1;
    state.resources.reputation += 150 * p.nobilityRank;
    syncPlayerGenealogyTitle(p);
    addLog("player", `【裂土封爵】天子嘉獎平叛軍功，冊封 ${p.name} 為「${next.title}」，歲入封地租銀 ${next.fiefIncome} 兩/月、私兵編制增至 ${next.troopsCap} 人！`);
    emit("toast", { kind: "gold", title: `受封 ${next.title}`, body: `封地月入 ${next.fiefIncome} 兩 · 私兵上限 ${next.troopsCap}` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  function startDuel({ mode, enemyName, enemyPower, prefId, isRevengeFinal, npcId }) {
    if (!state) return null;
    const p = state.player;
    const duelMode = mode || "combat";

    // Gate each duel mode with fair stamina & cooldown rules to prevent infinite farming exploits
    if (duelMode === "debate") {
      if (p.officialRank < 1 && p.examRank < 1) {
        emit("toast", { kind: "crimson", title: "尚無仕宦功名", body: "須先考取秀才以上功名或入仕授官，方可於朝堂策論交鋒！" });
        return null;
      }
      if (state.debateDoneThisMonth) {
        emit("toast", { kind: "gold", title: "本月已赴策論", body: "每月限進行一次朝堂策論交鋒，請待下月朝會再議。" });
        return null;
      }
      if (p.stamina < 15) {
        emit("toast", { kind: "crimson", title: "體力不足", body: "朝堂策論辯難需消耗 15 點體力。" });
        return null;
      }
      p.stamina = clamp(p.stamina - 15, 0, 100);
      state.debateDoneThisMonth = true;
    } else if (duelMode === "spar") {
      if (p.pregnancy) {
        emit("toast", { kind: "plum", title: "身懷六甲忌動武切磋", body: "你目前正懷有身孕，為保胎象安穩不宜校場比武切磋！" });
        return null;
      }
      const targetNpc = npcId ? state.npcs.find(n => n.id === npcId && n.alive) : null;
      if (targetNpc && targetNpc.sparredThisMonth) {
        emit("toast", { kind: "gold", title: "本月已切磋過", body: `本月已與 ${targetNpc.name} 切磋過武藝，下月再約校場吧。` });
        return null;
      }
      if (p.stamina < 15) {
        emit("toast", { kind: "crimson", title: "體力不足", body: "以武切磋需消耗 15 點體力。" });
        return null;
      }
      p.stamina = clamp(p.stamina - 15, 0, 100);
      if (targetNpc) targetNpc.sparredThisMonth = true;
    } else {
      if (p.stamina < 20) {
        emit("toast", { kind: "crimson", title: "體力不足", body: "領兵出征與沙場決戰至少需 20 點體力，請先歇息調養。" });
        return null;
      }
      p.stamina = clamp(p.stamina - 20, 0, 100);
      if (p.pregnancy) {
        p.pregnancy.fetalHealth = clamp(p.pregnancy.fetalHealth - 6, 20, 100);
        addLog("alert", "【懷胎督戰】家主身懷六甲仍親自披甲臨陣，氣血勞頓令胎象微動（胎象 -6），戰後務必靜養安胎！");
      }
    }

    const weaponBonus = p.equippedWeapon ? (ITEM_CATALOG.find(i => i.id === p.equippedWeapon)?.combat || 0) : 0;
    const horseBonus = p.equippedHorse ? (ITEM_CATALOG.find(i => i.id === p.equippedHorse)?.combat || 0) : 0;
    const guardBonus = duelMode === "spar" ? 0 : (state.guards || 0) * 5 + (state.escortLevel || 0) * 6 + (state.clanStance === "stance_martial" ? 8 : 0);
    const captainBonus = duelMode === "spar" ? 0 : state.npcs.filter(n => n.isRetainer && n.alive && n.retainerDuty === "guard_captain").length * 12;
    const troopsBonus = duelMode === "spar" ? 0 : state.fief.troops * 0.08;
    const moraleBonus = (duelMode === "combat" && state.fief.troops > 0) ? Math.round(((state.fief.morale || 65) - 50) * 0.25) : 0;
    const smithBonus = duelMode === "combat" ? state.shops.filter(s => s.typeId === "shop_smith").reduce((sum, s) => sum + s.level * 3, 0) : 0;
    const clanTier = getClanTier(state.resources.reputation);
    const debateTierMult = (clanTier.rank >= 6 ? 1.12 : 1.0) * (state.doctrineId === "doc_vengeance" ? 1.10 : 1.0);
    const martialDocMult = state.doctrineId === "doc_martial" ? 1.15 : 1.0;
    const wuTempleBonus = duelMode === "spar" ? 0 : (state.mansion.wu_temple || 0) * 4;
    const influenceBonus = Math.floor((p.gauges.influence || 0) / 12);
    const effEnemyPower = (duelMode !== "spar" && state.modeId === "shura") ? Math.round(enemyPower * 1.15) : enemyPower;
    const classicMarBonus = (duelMode === "combat" && (state.clanClassics || []).some(cl => cl.id === "cls_mar")) ? 8 : 0;
    const classicSchBonus = (duelMode === "debate" && (state.clanClassics || []).some(cl => cl.id === "cls_sch")) ? 8 : 0;
    const officialDebateBonus = duelMode === "debate" ? (getOfficialStage().debateBonus || 0) : 0;
    const pactDuelBonus = duelMode === "spar" ? 0 : Math.min(18, state.clans.filter(c => c.bloodPact && c.id !== "clan_bandit").length * 6);
    const stipendWarBonus = (duelMode === "combat" && state.clanStipendPolicy === "stipend_war" && (state.clanTreasury || 0) >= 300) ? 8 : 0;
    const composureBonus = duelMode === "debate" ? Math.floor((p.gauges.composure || 50) / 15) : 0;
    const heirloomBladeBonus = (duelMode !== "debate" && hasHeirloom("hl_blade")) ? 12 : 0;
    const factionDebateBonus = (duelMode === "debate" && state.courtFaction === "fac_qingliu") ? 8 : 0;
    const factionCombatBonus = (duelMode === "combat" && state.courtFaction === "fac_junzhen") ? 10 : 0;
    const discipleCombatBonus = duelMode === "combat" ? Math.min(12, (state.graduatedMarDisciples || 0) * 2) : 0;
    const antiqueSwordBonus = (duelMode === "combat" && hasAntique("ant_sword")) ? 6 : 0;
    const fiefArmoryCombat = duelMode === "combat" ? (state.fief.buildings?.fief_armory || 0) * 4 : 0;
    const plaqueMartialCombat = (duelMode === "combat" && hasPlaque("plaque_martial")) ? 8 : 0;
    const tombGuardianCombat = (duelMode === "combat" && hasTomb("tomb_guardian")) ? 5 : 0;
    const mineIronCombat = (duelMode === "combat" && hasMine("mine_iron")) ? 6 : 0;
    const martialExamCombat = (duelMode !== "debate") ? ([0, 2, 4, 6, 10][p.martialExamRank || 0] || 0) : 0;
    const playerPower = duelMode === "debate"
      ? Math.round((p.stats.lit * 0.7 + p.stats.sch * 0.8 + p.stats.cha * 0.2 + influenceBonus + composureBonus + classicSchBonus + officialDebateBonus + pactDuelBonus + factionDebateBonus + (hasTrait(p, "巧舌如簧") ? 12 : 0) + (hasTrait(p, "縱橫捭闔") ? 12 : 0) + (hasTrait(p, "神機妙算") ? 12 : 0)) * debateTierMult)
      : Math.round((p.stats.mar * 0.9 + p.stats.sch * 0.4 + weaponBonus + horseBonus + guardBonus + captainBonus + troopsBonus + moraleBonus + smithBonus + wuTempleBonus + classicMarBonus + pactDuelBonus + stipendWarBonus + heirloomBladeBonus + factionCombatBonus + discipleCombatBonus + antiqueSwordBonus + fiefArmoryCombat + plaqueMartialCombat + tombGuardianCombat + mineIronCombat + martialExamCombat + (state.mansion.martial_yard || 0) * 3 + (hasTrait(p, "武聖轉世") ? 12 : 0) + (hasTrait(p, "劍術通玄") ? 10 : 0) + (hasTrait(p, "天生反骨") ? 8 : 0)) * martialDocMult);

    const moves = ["attack", "scheme", "defend"];
    state.activeDuel = {
      mode: duelMode, enemyName, prefId: prefId || null, npcId: npcId || null, isRevengeFinal: !!isRevengeFinal,
      round: 1, maxRounds: 3, playerPower, enemyPower: effEnemyPower, playerScore: 0, enemyScore: 0,
      enemyIntent: pick(moves), assistNpcId: null, usedUltimates: { secret: false, partner: false, army: duelMode === "spar" },
      log: [`【開局對陣】${p.name}（戰力 ${playerPower}）迎戰 ${enemyName}（戰力 ${effEnemyPower}）！共三回合決勝負。`]
    };
    pauseTimer();
    emit("duel", state.activeDuel);
    return state.activeDuel;
  }

  function playDuelRound(playerMove, useUltimateKey = null) {
    if (!state || !state.activeDuel) return null;
    const d = state.activeDuel;
    const eMove = d.enemyIntent;
    const labels = d.mode === "debate"
      ? { attack: "銳辭直諫", scheme: "縱橫設局", defend: "援禮固守" }
      : { attack: "凌厲攻勢", scheme: "奇謀誘敵", defend: "穩守固陣" };

    let mult = 1.0, counterText = "勢均力敵";
    if ((playerMove === "attack" && eMove === "scheme") || (playerMove === "scheme" && eMove === "defend") || (playerMove === "defend" && eMove === "attack")) {
      mult = 1.28; counterText = "精準剋制！";
    } else if (playerMove !== eMove) {
      mult = 0.78; counterText = "遭敵反制";
    }

    let bonus = 0, ultText = "";
    if (useUltimateKey && !d.usedUltimates[useUltimateKey]) {
      d.usedUltimates[useUltimateKey] = true;
      if (useUltimateKey === "secret") { bonus += 24; ultText = "【動用家傳絕學 +24】"; }
      if (useUltimateKey === "partner") {
        const helper = (d.assistNpcId && d.assistNpcId !== d.npcId) ? state.npcs.find(n => n.id === d.assistNpcId && n.alive) : null;
        if (helper) {
          const isSoulmate = !helper.marriedToChildId && !helper.isPriorGenElder && helper.relation !== "先代長輩" && helper.affinity >= 85 && (helper.synergy || 0) >= 50;
          const isSworn = !!helper.isSwornBrother;
          const bondMult = (isSoulmate || isSworn) ? 1.2 : 1.0;
          const hVal = Math.round(((d.mode === "debate" ? helper.stats.lit : helper.stats.mar) * 0.35) * (state.modeId === "pure_love" ? 1.5 : 1.0) * bondMult);
          bonus += hVal; ultText = isSworn ? `【金蘭同袍 · ${helper.name}生死共戰合擊 +${hVal}】` : (isSoulmate ? `【靈魂知己 · ${helper.name}生死相許合擊 +${hVal}】` : `【${helper.name}合擊助陣 +${hVal}】`);
        } else {
          d.usedUltimates.partner = false;
        }
      }
      if (useUltimateKey === "army") {
        if (d.mode === "combat" && (state.fief.troops || 0) > 0) {
          const moraleMult = 0.7 + ((state.fief.morale || 65) / 100) * 0.5;
          bonus += Math.round((16 + Math.min(30, Math.round(state.fief.troops * 0.05)) + (hasTrait(state.player, "御馬善射") ? 10 : 0)) * moraleMult);
          ultText = `【家族私兵齊出 +${bonus}】`;
        } else {
          d.usedUltimates.army = false;
        }
      }
    }

    const pRoll = Math.round(d.playerPower * mult + bonus + randInt(-8, 12));
    const eRoll = Math.round(d.enemyPower + randInt(-8, 10));
    const wonRound = pRoll >= eRoll;
    if (wonRound) d.playerScore += 1; else d.enemyScore += 1;

    d.log.push(`第 ${d.round} 回合：你出「${labels[playerMove]}」對敵「${labels[eMove]}」（${counterText}）${ultText} → ${pRoll} vs ${eRoll}，${wonRound ? "勝出此局！" : "暫落下風"}`);
    d.round += 1;
    d.enemyIntent = pick(["attack", "scheme", "defend"]);

    if (d.round > d.maxRounds || d.playerScore >= 2 || d.enemyScore >= 2) {
      const victory = d.playerScore >= d.enemyScore;
      finishDuel(victory);
      return { finished: true, victory };
    }
    emit("duel", d);
    return { finished: false };
  }

  function finishDuel(victory) {
    const d = state.activeDuel;
    const p = state.player;
    const trend = getWorldTrend();
    const shuraMult = (state.modeId === "shura" ? 1.4 : 1.0) * (trend.meritMult || 1.0);

    // Friendly spar awards martial growth & NPC affinity, never war booty or military merit
    if (d.mode === "spar") {
      const partner = d.npcId ? state.npcs.find(n => n.id === d.npcId && n.alive) : null;
      if (victory) {
        p.stats.mar = clamp(p.stats.mar + 2, 1, 100);
        state.resources.reputation += 10;
        if (partner) { partner.affinity = clamp(partner.affinity + 6, -100, 100); partner.met = true; if (partner.relation === "陌生") partner.relation = "初識"; }
        addLog("romance", `【點到為止 · 切磋勝出】與 ${d.enemyName} 過招三合佔得上風，相視一笑收劍（武藝 +2、聲望 +10${partner ? `、${partner.name}好感 +6` : ""}）。`, partner ? [partner.name] : []);
        emit("toast", { kind: "jade", title: "切磋勝出", body: `武藝 +2 · 聲望 +10${partner ? ` · ${partner.name}好感 +6` : ""}` });
      } else {
        p.stats.mar = clamp(p.stats.mar + 1, 1, 100);
        p.health = clamp(p.health - 6, 10, 100);
        p.mood = clamp(p.mood - 4, 0, 100);
        if (partner) { partner.affinity = clamp(partner.affinity + 3, -100, 100); }
        addLog("player", `【切磋悟招】與 ${d.enemyName} 過招略遜半招（健康 -6），然觀其招式頗有進益（武藝 +1${partner ? `、好感 +3` : ""}）。`, partner ? [partner.name] : []);
        emit("toast", { kind: "gold", title: "切磋惜敗", body: "點到為止略受輕擦，武藝 +1！" });
      }
      state.activeDuel = null;
      checkAchievements();
      emit("update", state);
      return;
    }

    // Court policy debate awards official merit & reputation, never battlefield war booty
    if (d.mode === "debate") {
      if (victory) {
        const edictMeritMult = getImperialEdict().meritMult || 1.0;
        const offGain = Math.round(55 * shuraMult * edictMeritMult);
        const repGain = Math.round(45 * shuraMult);
        p.officialMerit += offGain;
        state.resources.reputation += repGain;
        p.stats.lit = clamp(p.stats.lit + 1, 1, 100);
        p.gauges.influence = clamp(p.gauges.influence + 5, 0, 100);
        addLog("player", `【朝堂策論大勝】力辯 ${d.enemyName} 令滿朝動容！政績 +${offGain}、聲望 +${repGain}、文才 +1！`);
        emit("toast", { kind: "jade", title: "策論勝出", body: `政績 +${offGain} · 聲望 +${repGain} · 文才 +1` });
      } else {
        p.mood = clamp(p.mood - 8, 0, 100);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep - 3, 0, 100);
        addLog("alert", `【策論受挫】朝堂交鋒遭 ${d.enemyName} 佔得上風（心情 -8、清譽 -3），下月再整策論捲土重來。`);
        emit("toast", { kind: "crimson", title: "策論惜敗", body: "心情 -8 · 清譽 -3，強化文才計謀下月再辯！" });
      }
      state.activeDuel = null;
      checkAchievements();
      emit("update", state);
      return;
    }

    if (victory) {
      state.statsTracker.battlesWon += 1;
      const factionMeritMult = state.courtFaction === "fac_junzhen" ? 1.15 : 1.0;
      const milEdictMult = getImperialEdict().milMeritMult || 1.0;
      const merit = Math.round(85 * shuraMult * factionMeritMult * milEdictMult);
      const silver = Math.round(240 * shuraMult);
      p.militaryMerit += merit;
      p.officialMerit += Math.round(merit * 0.6);
      state.resources.silver += silver;
      state.resources.reputation += Math.round(70 * shuraMult);

      if (d.prefId) {
        const pref = state.prefectures.find(x => x.id === d.prefId);
        if (pref && !pref.pacified) {
          pref.rebelPower = Math.max(0, pref.rebelPower - 38);
          if (pref.rebelPower <= 0) {
            pref.pacified = true; pref.status = "朝廷治下";
            p.militaryMerit += 140; state.resources.reputation += 180;
            addLog("player", `【收復失地】大破 ${d.enemyName}，成功平定「${pref.name}」匪亂！軍功 +140、聲望 +180！`);
          } else {
            addLog("player", `【戰陣奏捷】擊敗 ${d.enemyName}，削弱${pref.name}亂軍勢力（剩餘賊勢 ${pref.rebelPower}），軍功 +${merit}、繳獲銀兩 ${silver}。`);
          }
        }
      }

      if (d.isRevengeFinal) {
        state.revenge.banditsDefeated = true; state.revenge.resolved = true; state.revenge.act = 5;
        state.resources.reputation += 800; state.resources.silver += 2000; p.mood = 100;
        const banditClan = state.clans.find(c => c.id === "clan_bandit");
        if (banditClan) banditClan.power = 5;
        // Resolve ringleaders logically: fallen/executed unless spared as player's spouse, consort, or sworn retainer
        const sparedNames = [];
        ["茶朔洵", "鬼童丸"].forEach(bn => {
          const boss = state.npcs.find(n => n.name === bn && n.alive);
          if (!boss) return;
          if (boss.isSpouse || boss.isSideConsort || boss.isRetainer) {
            sparedNames.push(boss.name);
            boss.clanId = "clan_market";
          } else {
            boss.alive = false;
            boss.pregnancy = null;
            boss.isRetainer = false;
            boss.retainerDuty = "none";
            if (state.householdKeeperId === boss.id) state.householdKeeperId = null;
            state.shops.forEach(s => { if (s.managerNpcId === boss.id) s.managerNpcId = null; });
            if (state.currentAction && state.currentAction.targetNpcId === boss.id) {
              state.currentAction = { type: "rest", targetNpcId: null, progress: 0 };
            }
          }
        });
        const bossOutcome = sparedNames.length
          ? `黑風總寨徹底瓦解（其中 ${sparedNames.join("、")} 已入府悔過，蒙恩戴罪立功）`
          : `將匪首「茶朔洵」與「鬼童丸」當場伏法正典`;
        addLog("alert", `【血債血償 · 滿門昭雪】親率義師踏平黑風總寨，${bossOutcome}，金殿呈證昭雪！賜銀兩千兩、聲望 +800！`, ["茶朔洵", "鬼童丸"]);
        emit("toast", { kind: "gold", title: "終雪血仇 · 滿門昭雪！", body: `${state.clanName}沉冤得雪，威震九州！` });
      } else {
        emit("toast", { kind: "jade", title: "凱旋勝出", body: `擊敗 ${d.enemyName}！銀兩 +${silver} · 軍功 +${merit}` });
      }
    } else {
      const dmg = Math.max(6, 16 - (state.mansion.wu_temple || 0));
      p.health = clamp(p.health - dmg, 10, 100);
      p.mood = clamp(p.mood - 10, 0, 100);
      addLog("alert", `【對決失利】不敵 ${d.enemyName}，暫時撤退整頓（健康 -${dmg}、心情 -10）。`);
      emit("toast", { kind: "crimson", title: "對決惜敗", body: "暫避鋒芒，強化武藝／私兵或邀強援合擊再戰！" });
    }
    state.activeDuel = null;
    checkAchievements();
    emit("update", state);
  }

  function hostClanBanquet(themeName) {
    if (!state) return;
    if (state.banquetDoneThisMonth) return emit("toast", { kind: "gold", title: "本月已設宴", body: "每月限舉辦一次世家雅宴，請待下月再邀群英。" });
    if ((state.mansion.stage_hall || 0) < 1) return emit("toast", { kind: "crimson", title: "未建戲台花廳", body: "請先在「府邸」修復「戲台花廳」後方可設宴邀客。" });
    if (state.resources.silver < 180) return emit("toast", { kind: "crimson", title: "宴席銀兩不足", body: "舉辦世家雅宴需備酒饌戲班銀 180 兩。" });
    state.banquetDoneThisMonth = true;
    state.resources.silver -= 180;
    state.statsTracker.banquetsTotal += 1;
    state.resources.reputation += 55;
    state.player.mood = clamp(state.player.mood + 15, 0, 100);
    state.player.gauges.harmony = clamp(state.player.gauges.harmony + 12, 0, 100);

    const pool = state.npcs.filter(n => n.alive && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩");
    const guests = pickUnique(pool, 3);
    const stanceBanquetBonus = (state.clanStance || "stance_open") === "stance_open" ? 2 : 0;
    guests.forEach(g => {
      g.met = true;
      if (g.relation === "陌生") g.relation = "初識";
      g.affinity = clamp(g.affinity + 10 + stanceBanquetBonus + (hasTrait(state.player, "絲竹雅音") ? 2 : 0) + (hasTrait(state.player, "琴仙轉世") ? 2 : 0), -100, 100);
    });
    const gNames = guests.map(g => g.name);
    addLog("romance", `【高朋滿座 · ${themeName}】於府中戲台花廳設宴款待群英，${gNames.join("、")}等名士公子欣然赴約（好感 +${10 + stanceBanquetBonus}、聲望 +55）！`, gNames);
    unlockAchievement("ach_banquet");
    checkAchievements();
    emit("toast", { kind: "gold", title: `${themeName} 圓滿舉行`, body: `結交了 ${gNames.join("、")} 等人，聲望 +55！` });
    emit("update", state);
  }

  function setClanDoctrine(docId) {
    if (!state) return;
    if (state.doctrineId) return emit("toast", { kind: "gold", title: "祖訓已立", body: "開山家訓一經刻碑便世代傳承。" });
    state.doctrineId = docId;
    const doc = CLAN_DOCTRINES.find(d => d.id === docId);
    addLog("player", `【宗祠立訓】於宗祠石碑親題「${doc.name}」為${state.clanName}開山家訓：${doc.desc}`);
    emit("update", state);
  }

  function designateHeir(childId) {
    if (!state) return;
    const c = state.children.find(x => x.id === childId && x.alive);
    if (!c) return;
    const prevHeir = state.children.find(x => x.id === state.heirId && x.alive);
    if (prevHeir && prevHeir.id === c.id) return;
    state.heirId = c.id;
    let recalledBranchNote = "";
    if (state.branchLords) {
      Object.keys(state.branchLords).forEach(k => {
        if (state.branchLords[k] === c.id) {
          delete state.branchLords[k];
          const pName = state.prefectures.find(pr => pr.id === k)?.name || k;
          recalledBranchNote = `，並召回其「${pName}別房」之職返祖宅承祧`;
        }
      });
    }
    if (prevHeir) syncGenealogyNode(prevHeir);
    syncGenealogyNode(c);
    const isLegit = (c.birthStatus || "嫡子") === "嫡子" || c.birthStatus === "記名嫡子" || c.birthStatus === "過繼嫡嗣";
    const otherLegits = state.children.filter(x => x.alive && x.id !== c.id && ((x.birthStatus || "嫡子") === "嫡子" || x.birthStatus === "記名嫡子"));
    const hasOtherLegit = otherLegits.length > 0;
    const sumStats = ch => (ch.stats.lit || 0) + (ch.stats.mar || 0) + (ch.stats.com || 0) + (ch.stats.art || 0) + (ch.stats.sch || 0);
    const chosenSum = sumStats(c);
    const bestLegitSum = hasOtherLegit ? Math.max(...otherLegits.map(sumStats)) : 0;
    const harmonyNow = state.player.gauges.harmony || 0;
    const composureNow = state.player.gauges.composure || 0;
    let reactNote = "";
    if (state.heirChangedYear !== state.date.year) {
      state.heirChangedYear = state.date.year;
      if (!isLegit && hasOtherLegit) {
        if ((harmonyNow >= 78 && composureNow >= 65) || chosenSum >= bestLegitSum + 25) {
          state.player.gauges.harmony = clamp(harmonyNow + 2, 0, 100);
          reactNote = "（族風清穆、嫡庶和睦，諸子與宗老皆服其賢才出眾，並無內訌且和睦 +2）";
        } else {
          state.player.gauges.cleanRep = clamp((state.player.gauges.cleanRep || 60) - 3, 0, 100);
          state.player.gauges.harmony = clamp(harmonyNow - 4, 0, 100);
          reactNote = "（府中尚有嫡子且和睦未固，另立庶賢引宗老略議：清譽 -3、和睦 -4）";
        }
      } else if (isLegit && prevHeir) {
        state.player.gauges.cleanRep = clamp((state.player.gauges.cleanRep || 60) + 2, 0, 100);
        state.player.gauges.harmony = clamp(harmonyNow + 3, 0, 100);
        reactNote = "（恪守立嫡古制，宗族清譽 +2、和睦 +3）";
      }
    }
    addLog("player", `【冊立世子】立第 ${c.generation} 代${c.birthStatus || "嫡子"}「${c.name}」為${state.clanName}世子${recalledBranchNote}，日後成長與學業進境 +25%！${reactNote}`);
    emit("update", state);
  }

  function abdicateToHeir(childId, forceOnDeath = false) {
    if (!state) return false;
    const oldPlayer = state.player;
    if (oldPlayer.pregnancy && !forceOnDeath) {
      emit("toast", { kind: "crimson", title: "身懷六甲不宜傳位", body: "你目前正懷有身孕，請待十月分娩產下麟兒後再行傳位！" });
      return false;
    }
    if (forceOnDeath) oldPlayer.pregnancy = null;
    const c = state.children.find(x => x.id === childId && x.alive);
    if (!c || c.age < 15) { emit("toast", { kind: "crimson", title: "尚未成年", body: "繼承人須年滿 15 歲方可接掌家主大印！" }); return false; }
    const oldGene = state.genealogy.find(g => g.id === oldPlayer.id);
    syncPlayerGenealogyTitle(oldPlayer);
    if (oldGene && !forceOnDeath) oldGene.status = `第 ${oldPlayer.generation} 代退位老家主（${oldPlayer.age}歲）`;
    if (!Array.isArray(state.pastHeads)) state.pastHeads = [];
    state.pastHeads.unshift({
      generation: oldPlayer.generation,
      name: oldPlayer.name,
      reignStart: state.reignStartYear || 1,
      reignEnd: state.date.year,
      ageAtEnd: oldPlayer.age,
      epitaph: oldPlayer.epitaph || "承先啟後",
      officialTitle: OFFICIAL_RANKS[oldPlayer.officialRank || 0]?.title || "布衣白身",
      martialExamTitle: oldPlayer.martialExamTitle || "",
      nobilityTitle: NOBILITY_TITLES[oldPlayer.nobilityRank || 0]?.title || "無爵",
      clanTierTitle: getClanTier(state.resources.reputation).title,
      spouseNames: state.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort)).map(n => `${n.relation}·${n.name}`),
      revengeDone: !!state.revenge.resolved,
      birthsTotal: state.statsTracker?.birthsTotal || 0,
      battlesWon: state.statsTracker?.battlesWon || 0
    });
    state.reignStartYear = state.date.year;

    state.generation = c.generation;
    state.player = {
      id: c.id, name: c.name, generation: c.generation, role: c.role,
      portraitSrc: c.age >= 18 ? FOUNDER_PORTRAITS[(c.childVariant || 0) % FOUNDER_PORTRAITS.length].src : getChildPortrait(c), customPortrait: null,
      age: c.age, birthMonth: c.birthMonth, birthDay: c.birthDay, lifespan: c.lifespan,
      health: 98, mood: 85, stamina: 100, stats: { ...c.stats },
      skills: [...(c.skills || [])], gifts: [...(c.gifts || [])], flaws: [...(c.flaws || [])], traits: [...(c.traits || [])],
      examRank: c.examRank || 0, examTitle: c.examTitle || "",
      martialExamRank: c.martialExamRank || 0, martialExamTitle: c.martialExamTitle || "",
      officialRank: Math.max(c.officialRank || 0, Math.floor(oldPlayer.officialRank * 0.3)), officialMerit: 0,
      nobilityRank: getImperialEdict().hereditaryFief ? oldPlayer.nobilityRank : Math.max(0, oldPlayer.nobilityRank - 1), militaryMerit: 0,
      gauges: { cleanRep: 40, influence: 25, allure: Math.round(c.stats.cha * 0.45), composure: 80, injury: 0, wanted: 0, lust: 10, harmony: 85 },
      pregnancy: null,
      epitaph: null,
      longevityDoses: 0,
      longevityPills: 0,
      virginity: c.virginity ? { ...c.virginity } : createVirginity(true, true),
      equippedWeapon: oldPlayer.equippedWeapon, equippedHorse: oldPlayer.equippedHorse
    };
    state.currentAction = { type: "study", targetNpcId: null, progress: 0 };
    state.children = state.children.filter(x => x.id !== c.id);
    // Clamp over-cap troops cleanly with severance refund if nobility rank decreased on succession
    const newTroopsBaseCap = NOBILITY_TITLES[state.player.nobilityRank]?.troopsCap || (getClanTier(state.resources.reputation).rank >= 4 ? 120 : 0);
    const newTroopsCap = newTroopsBaseCap + (state.fief.buildings?.fief_armory || 0) * 80;
    let troopTrimNote = "";
    if ((state.fief.troops || 0) > newTroopsCap) {
      const excess = state.fief.troops - newTroopsCap;
      state.fief.troops = newTroopsCap;
      const refund = excess * 3;
      state.resources.silver += refund;
      troopTrimNote = `（依新爵編制裁撤超編部曲 ${excess} 人，餘銀 +${refund} 兩歸入公庫）`;
    }
    if (state.branchLords) Object.keys(state.branchLords).forEach(k => { if (state.branchLords[k] === c.id) delete state.branchLords[k]; });
    const nextDirect = state.children.find(x => x.alive && x.generation > state.generation) || state.children.find(x => x.alive);
    state.heirId = nextDirect ? nextDirect.id : null;
    if (nextDirect) syncGenealogyNode(nextDirect);
    state.householdKeeperId = null;
    state.monthlyRoomDoneMonth = 0;
    state.gambleAddiction = 0;
    state.examDoneMonth = 0;
    state.martialExamDoneMonth = 0;
    state.activeDuel = null;
    state.pendingEvent = null;
    // Archive any unread previous-generation letters so the new generation head starts with a clean inbox
    if (Array.isArray(state.letters)) {
      state.letters.forEach(l => {
        if (!l.replied) {
          l.read = true;
          l.replied = true;
          if (!(l.subject || "").includes("先代歸檔")) l.subject = `${l.subject}（先代歸檔）`;
        }
      });
    }
    state.npcs.forEach(n => {
      const isHeirParent = (n.name === c.fatherName || n.name === c.carrierName);
      if (n.isSpouse || n.isSideConsort || n.relation === "正室" || n.relation === "側君" || isHeirParent) {
        n.isSpouse = false; n.isSideConsort = false; n.isPriorGenElder = true; n.relation = "先代長輩";
      }
      if (n.isSwornBrother) {
        n.isSwornBrother = false;
        if (n.relation === "金蘭義兄弟") n.relation = "先代故交";
      }
      n.betrothalRites = [];
      if (n.marriedToChildId !== c.id) {
        if (n.loveToken) n.loveToken = null;
        if (n.relation === "傾心") n.relation = "先代故交";
        n.desire = 0;
        n.intimacyCount = 0;
      }
    });
    // Promote the heir's own married NPC spouse (if living) into the new head's official main spouse
    let promotedSpouse = null;
    state.npcs.forEach(n => {
      if (n.marriedToChildId === c.id) {
        n.marriedToChildId = null;
        if (n.alive) {
          n.isSpouse = true;
          n.isSideConsort = false;
          n.isPriorGenElder = false;
          if (n.isRetainer) {
            n.isRetainer = false;
            n.retainerDuty = "none";
            state.shops.forEach(sh => { if (sh.managerNpcId === n.id) sh.managerNpcId = null; });
          }
          n.relation = "正室";
          n.marriedYear = n.marriedYear || state.date.year;
          n.marriedMonth = n.marriedMonth || state.date.month;
          n.marriedDay = n.marriedDay || state.date.day;
          n.met = true;
          n.followed = true;
          n.prefId = state.homePrefId;
          n.affinity = Math.max(n.affinity || 60, 75);
          promotedSpouse = n;
        }
      }
    });
    if (state.modeId === "pure_love" && promotedSpouse) state.matchmakerDiscount = false;

    const newGene = state.genealogy.find(g => g.id === c.id);
    if (newGene) newGene.status = `現任第 ${c.generation} 代家主`;
    syncPlayerGenealogyTitle(state.player);

    const heirDesc = promotedSpouse
      ? `（正室「${promotedSpouse.name}」隨即入主中饋）`
      : (c.spouseName
        ? `（已與 ${c.spouseName} 成家立室）`
        : (c.virginity?.yuanyang && c.virginity?.chuzi ? "（仍守元陽處子之身）" : ""));
    addLog("player", `【薪火相傳 · 世代交替】第 ${oldPlayer.generation} 代家主 ${oldPlayer.name} 功成身退，正式將家主玄玉印傳予第 ${c.generation} 代異瞳新家主「${c.name}」${heirDesc}${troopTrimNote}！`);
    emit("toast", { kind: "gold", title: `世代傳承 · 第 ${c.generation} 代家主`, body: `${c.name} 正式接掌${state.clanName}！` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // ==================== NEW CLAN PROGRESSION SYSTEMS ====================

  // Cure gambling addiction via ancestral kneeling (free, costs stamina) or healer needle
  function cureGambleAddiction() {
    if (!state) return;
    if ((state.gambleAddiction || 0) <= 0) return emit("toast", { kind: "jade", title: "心無賭念", body: "目前並無賭癮，無須跪香懺悔。" });
    if ((state.mansion.ancestral_hall || 0) < 1) return emit("toast", { kind: "crimson", title: "宗祠尚未修復", body: "請先修復「世家宗祠」或尋訪「坐堂郎中」針灸戒賭。" });
    if (state.player.stamina < 20) return emit("toast", { kind: "crimson", title: "體力不足", body: "宗祠跪香靜心需消耗 20 點體力。" });
    state.player.stamina = clamp(state.player.stamina - 20, 0, 100);
    state.gambleAddiction = Math.max(0, state.gambleAddiction - 35);
    state.player.gauges.composure = clamp(state.player.gauges.composure + 12, 0, 100);
    state.player.gauges.cleanRep = clamp(state.player.gauges.cleanRep + 5, 0, 100);
    addLog("player", `【宗祠戒賭】於先祖牌位前焚香長跪自省，賭癮大減 35%（剩餘 ${state.gambleAddiction}%），心境復歸澄明。`);
    emit("toast", { kind: "jade", title: "宗祠靜心戒賭", body: `賭癮降至 ${state.gambleAddiction}%，清譽 +5！` });
    emit("update", state);
  }

  // Annual Clan Trial / Family Scholarship & Martial Tournament (once per year)
  function holdClanTrial(track) {
    if (!state) return false;
    if (state.clanTrialDoneYear === state.date.year) {
      emit("toast", { kind: "gold", title: "本年族比已畢", body: `第 ${state.date.year} 年宗族大比已舉辦完畢，請待來年再試家學。` });
      return false;
    }
    const isMartial = track === "martial";
    const reqBld = isMartial ? "martial_yard" : "school";
    const reqName = isMartial ? "演武場" : "家族私塾";
    if ((state.mansion[reqBld] || 0) < 1) {
      emit("toast", { kind: "crimson", title: `尚未修築${reqName}`, body: `舉辦「${isMartial ? "演武校場大比" : "文會詩策大比"}」須先修築${reqName} Lv.1！` });
      return false;
    }
    const cost = 60;
    if (state.resources.silver < cost) {
      emit("toast", { kind: "crimson", title: "彩銀不足", body: `舉辦年度宗族大比需 ${cost} 兩作為魁首彩頭賞銀。` });
      return false;
    }
    const p = state.player;
    if (p.stamina < 15) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "親自主持宗族大比需消耗 15 點體力。" });
      return false;
    }
    state.resources.silver -= cost;
    p.stamina = clamp(p.stamina - 15, 0, 100);
    state.clanTrialDoneYear = state.date.year;

    const priKey = isMartial ? "mar" : "lit";
    const secKey = isMartial ? "luc" : "sch";
    const priLabel = isMartial ? "武藝" : "文才";
    const secLabel = isMartial ? "氣運" : "計謀";
    const trialTitle = isMartial ? "演武校場大比" : "文會詩策大比";

    const kids = state.children.filter(c => c.alive && c.age >= 6);
    const retainers = state.npcs.filter(n => n.alive && n.isRetainer);
    const entrants = [
      ...kids.map(c => ({ kind: "child", obj: c, score: (c.stats[priKey] || 40) + (c.stats[secKey] || 40) * 0.5 + randInt(0, 14) })),
      ...retainers.map(n => ({ kind: "retainer", obj: n, score: (n.stats[priKey] || 40) + (n.stats[secKey] || 40) * 0.5 + randInt(0, 14) }))
    ].sort((a, b) => b.score - a.score);

    if (entrants.length > 0) {
      const winner = entrants[0];
      winner.obj.stats[priKey] = clamp((winner.obj.stats[priKey] || 40) + 6, 1, 100);
      winner.obj.stats[secKey] = clamp((winner.obj.stats[secKey] || 40) + 4, 1, 100);
      if (winner.kind === "child") {
        winner.obj.schoolExp = (winner.obj.schoolExp || 0) + 15;
        winner.obj.affinity = clamp((winner.obj.affinity || 80) + 10, 0, 100);
      } else {
        winner.obj.affinity = clamp((winner.obj.affinity || 50) + 12, -100, 100);
      }
      kids.filter(c => c.id !== winner.obj.id).forEach(c => {
        c.stats[priKey] = clamp((c.stats[priKey] || 40) + 3, 1, 100);
        c.stats[secKey] = clamp((c.stats[secKey] || 40) + 2, 1, 100);
      });
      p.stats[priKey] = clamp(p.stats[priKey] + 2, 1, 100);
      state.resources.reputation += 40;
      p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100);
      p.mood = clamp(p.mood + 10, 0, 100);
      if (isMartial) state.fief.morale = clamp((state.fief.morale || 65) + 8, 10, 100);
      addLog("player", `【宗族大比 · ${trialTitle}】第 ${state.date.year} 年家族家學大考圓滿落幕！${winner.kind === "child" ? "族中俊彥" : "門客"}「${winner.obj.name}」技壓群芳勇奪族比魁首（${priLabel} +6、${secLabel} +4），其餘參試子弟皆大有進益，家族聲望 +40、和睦 +8${isMartial ? "、私兵士氣 +8" : ""}！`, winner.kind === "retainer" ? [winner.obj.name] : []);
      emit("toast", { kind: "gold", title: `${trialTitle} · ${winner.obj.name}奪魁！`, body: `魁首${priLabel}+6 · 家族聲望+40 · 後宅和睦+8` });
    } else {
      p.stats[priKey] = clamp(p.stats[priKey] + 4, 1, 100);
      p.stats[secKey] = clamp(p.stats[secKey] + 2, 1, 100);
      state.resources.reputation += 25;
      p.mood = clamp(p.mood + 8, 0, 100);
      if (isMartial) state.fief.morale = clamp((state.fief.morale || 65) + 5, 10, 100);
      addLog("player", `【家主獨試家學】族中尚無適齡後輩與門客，家主親於${reqName}溫故自試（${priLabel} +4、${secLabel} +2、聲望 +25）。`);
      emit("toast", { kind: "jade", title: `家學自試精進`, body: `${priLabel}+4 · ${secLabel}+2 · 聲望+25` });
    }
    unlockAchievement("ach_clan_trial");
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Author a permanent multi-generation Clan Ancestral Classic once a head reaches 80+ in a core pillar
  function composeClanClassic(classicId) {
    if (!state) return false;
    const def = CLAN_CLASSICS.find(c => c.id === classicId);
    if (!def) return false;
    if (!Array.isArray(state.clanClassics)) state.clanClassics = [];
    if (state.clanClassics.some(x => x.id === classicId)) {
      emit("toast", { kind: "gold", title: "典籍已入閣", body: `「${def.name}」早已撰成並永鎮世家藏書閣。` });
      return false;
    }
    if ((state.mansion.ancestral_hall || 0) < 1 && (state.mansion.school || 0) < 1 && (state.mansion.library || 0) < 1) {
      emit("toast", { kind: "crimson", title: "尚未修復藏卷樓閣", body: "著書立說須先修復「世家宗祠」、「家族私塾」或「藏書樓」以供藏卷。" });
      return false;
    }
    const p = state.player;
    if ((p.stats[def.stat] || 0) < 80) {
      emit("toast", { kind: "crimson", title: `${def.statLabel}造詣未臻化境`, body: `編纂「${def.name}」須家主${def.statLabel}達 80 以上（當前 ${p.stats[def.stat] || 0}）。` });
      return false;
    }
    if (state.resources.silver < def.cost) {
      emit("toast", { kind: "crimson", title: "刻版銀兩不足", body: `雕版刊印「${def.name}」需 ${def.cost} 兩白銀。` });
      return false;
    }
    if (p.stamina < 30) {
      emit("toast", { kind: "crimson", title: "精力不足", body: "閉門著書立說極耗心血，至少需 30 點體力。" });
      return false;
    }
    state.resources.silver -= def.cost;
    p.stamina = clamp(p.stamina - 30, 0, 100);
    state.clanClassics.push({
      id: def.id, name: def.name, stat: def.stat,
      authorName: p.name, authorGen: state.generation, year: state.date.year
    });
    state.resources.reputation += 120;
    p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100);
    p.mood = clamp(p.mood + 15, 0, 100);
    addLog("player", `【著書立說 · 鎮族家學】第 ${state.generation} 代家主「${p.name}」嘔心瀝血撰成傳世典籍「${def.name}」永鎮世家藏書閣！聲望 +120、清譽 +10，福澤萬代後輩！`);
    emit("toast", { kind: "gold", title: `著成鎮族典籍 · ${def.name}`, body: def.desc });
    unlockAchievement("ach_clan_classic");
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Annual Ancestral Hall Sacrifice ceremony (once per year; requires ancestral_hall >= 1)
  function holdAncestralSacrifice(tierKey) {
    if (!state) return false;
    if ((state.mansion.ancestral_hall || 0) < 1) {
      emit("toast", { kind: "crimson", title: "尚未修復世家宗祠", body: "舉辦宗祠祭祖大禮須先修復「世家宗祠」Lv.1！" });
      return false;
    }
    if (state.sacrificeDoneYear === state.date.year) {
      emit("toast", { kind: "gold", title: "本年祭禮已畢", body: `第 ${state.date.year} 年宗祠祭祖大禮已圓滿舉行，請待來年再行告祖。` });
      return false;
    }
    const isGrand = tierKey === "grand";
    const cost = isGrand ? 120 : 35;
    const stamCost = isGrand ? 15 : 10;
    if (state.resources.silver < cost) {
      emit("toast", { kind: "crimson", title: "祭品銀兩不足", body: `籌辦「${isGrand ? "三牲花雕宗祠大祭" : "簡樸香燭祭祖"}」需銀 ${cost} 兩。` });
      return false;
    }
    const p = state.player;
    if (p.stamina < stamCost) {
      emit("toast", { kind: "crimson", title: "體力不足", body: `親自主持宗祠祭禮需消耗 ${stamCost} 點體力。` });
      return false;
    }
    state.resources.silver -= cost;
    p.stamina = clamp(p.stamina - stamCost, 0, 100);
    state.sacrificeDoneYear = state.date.year;

    const dreamLine = (typeof NarrativeEngine !== "undefined" && Array.isArray(NarrativeEngine.ANCESTOR_DREAMS) && NarrativeEngine.ANCESTOR_DREAMS.length)
      ? pick(NarrativeEngine.ANCESTOR_DREAMS)
      : "先祖在天之靈垂佑宗族，薪火綿延不絕。";

    if (!isGrand) {
      state.resources.reputation += 30;
      p.mood = clamp(p.mood + 10, 0, 100);
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 4, 0, 100);
      p.gauges.harmony = clamp(p.gauges.harmony + 6, 0, 100);
      addLog("player", `【宗祠祭祖 · 簡樸香燭】家主率闔府於宗祠焚香告慰先靈，耳畔似聞遺訓：「${dreamLine}」（聲望 +30、清譽 +4、和睦 +6、心情 +10）。`);
      emit("toast", { kind: "jade", title: "香燭祭祖禮成", body: "聲望 +30 · 清譽 +4 · 和睦 +6" });
    } else {
      state.resources.reputation += 75;
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100);
      p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100);
      p.mood = clamp(p.mood + 15, 0, 100);
      p.stats.luc = clamp(p.stats.luc + 2, 1, 100);
      // Grand ancestral blessing gently shifts equilibrium fortune toward comeback relief
      state.fortuneMeter = clamp((state.fortuneMeter || 0) - 10, -100, 100);
      const kids = state.children.filter(c => c.alive);
      const statPool = ["lit", "mar", "com", "art", "sch"];
      kids.forEach(c => {
        const sk = pick(statPool);
        c.stats[sk] = clamp((c.stats[sk] || 20) + 2, 1, 100);
      });
      addLog("player", `【宗祠大祭 · 三牲花雕】第 ${state.date.year} 年${state.clanName}備齊三牲六禮與陳年花雕大祭宗祠！香煙繚繞間先靈庇蔭：「${dreamLine}」（聲望 +75、清譽 +8、和睦 +12、幸運 +2${kids.length ? `，全體 ${kids.length} 位子嗣隨機才學各 +2` : ""}）！`);
      emit("toast", { kind: "gold", title: "宗祠大祭 · 先靈庇蔭！", body: `聲望 +75 · 幸運 +2 · 和睦 +12${kids.length ? ` · 子嗣進益` : ""}` });
      unlockAchievement("ach_grand_sacrifice");
    }
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Dispatch active spy retainers on monthly clan intelligence missions (once per month)
  function dispatchClanSpy(missionKey) {
    if (!state) return false;
    const spies = state.npcs.filter(n => n.isRetainer && n.alive && n.retainerDuty === "spy");
    if (!spies.length) {
      emit("toast", { kind: "crimson", title: "尚無暗探密諜門客", body: "請先在「家族門客職司委任」中至少指派一名門客擔任「暗探密諜」。" });
      return false;
    }
    const monthStamp = state.date.year * 100 + state.date.month;
    if (state.spyMissionMonth === monthStamp) {
      emit("toast", { kind: "gold", title: "本月密諜已出動", body: "門閥情報網每月限派一次密令，請待下月再行調度。" });
      return false;
    }
    const missions = {
      intel_revenge: { name: "暗查血仇與朝政", cost: 35 },
      intel_market: { name: "密探市肆行市套利", cost: 35 },
      intel_clean: { name: "暗中散財平息風波", cost: 45 }
    };
    const mDef = missions[missionKey];
    if (!mDef) return false;
    if (state.resources.silver < mDef.cost) {
      emit("toast", { kind: "crimson", title: "活動經費不足", body: `執行「${mDef.name}」需撥付活動銀 ${mDef.cost} 兩。` });
      return false;
    }
    const p = state.player;
    if (p.stamina < 10) {
      emit("toast", { kind: "crimson", title: "精力不足", body: "親批密令調度暗探需消耗 10 點體力。" });
      return false;
    }
    state.resources.silver -= mDef.cost;
    p.stamina = clamp(p.stamina - 10, 0, 100);
    state.spyMissionMonth = monthStamp;

    const leadSpy = spies.slice().sort((a, b) => (b.stats.sch || 0) - (a.stats.sch || 0))[0];
    if (missionKey === "intel_revenge") {
      if (!state.revenge.resolved) {
        const hitChance = Math.min(0.92, 0.72 + (leadSpy.stats.sch || 40) * 0.002);
        if (Math.random() < hitChance) {
          gainRevengeClue(1, `暗探門客「${leadSpy.name}」潛入黑風寨外圍酒肆探得密信`);
          p.stats.sch = clamp(p.stats.sch + 1, 1, 100);
          emit("toast", { kind: "gold", title: `暗探截獲密情 · ${leadSpy.name}`, body: "血仇線索 +1 · 計謀 +1！" });
        } else {
          p.stats.sch = clamp(p.stats.sch + 2, 1, 100);
          state.resources.reputation += 20;
          addLog("player", `【暗探密查】門客「${leadSpy.name}」雖未直擊匪巢密信，卻摸清敵對豪強底細（計謀 +2、聲望 +20）。`, [leadSpy.name]);
          emit("toast", { kind: "jade", title: "暗探平安回報", body: "摸清各方虛實 · 計謀 +2 · 聲望 +20" });
        }
      } else {
        p.officialMerit += 35;
        p.stats.sch = clamp(p.stats.sch + 2, 1, 100);
        state.resources.reputation += 25;
        addLog("player", `【門閥密諜 · 朝政暗查】血仇既雪，門客「${leadSpy.name}」轉查諸藩與朝堂動向立功（政績 +35、計謀 +2、聲望 +25）！`, [leadSpy.name]);
        emit("toast", { kind: "gold", title: "朝政密情到手", body: "政績 +35 · 計謀 +2 · 聲望 +25" });
      }
    } else if (missionKey === "intel_market") {
      const gross = randInt(90, 135) + Math.floor((leadSpy.stats.com || 40) * 0.2);
      state.resources.silver += gross;
      p.stats.com = clamp(p.stats.com + 2, 1, 100);
      addLog("player", `【門閥密諜 · 商情套利】暗探「${leadSpy.name}」搶先探知鄰郡漕運缺口，助家族低買高賣收銀 ${gross} 兩（淨賺 ${gross - mDef.cost} 兩、商才 +2）！`, [leadSpy.name]);
      emit("toast", { kind: "gold", title: `商情套利入帳 ${gross} 兩`, body: `淨利 +${gross - mDef.cost} 兩 · 商才 +2` });
    } else if (missionKey === "intel_clean") {
      p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 10);
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100);
      state.resources.reputation += 25;
      addLog("player", `【門閥密諜 · 平息風波】暗探「${leadSpy.name}」遍走茶肆官衙暗中平息謠言與上峰猜忌（朝廷忌憚 -10、清譽 +8、聲望 +25）！`, [leadSpy.name]);
      emit("toast", { kind: "jade", title: "流言疑忌皆消", body: "忌憚 -10 · 清譽 +8 · 聲望 +25" });
    }
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Farm waterworks infrastructure (permanent +10%/Lv rent & grain) and monthly public granary price-relief
  function manageFarmProject(actionKey) {
    if (!state) return false;
    const p = state.player;
    if (actionKey === "irrigate") {
      if (!state.farms.length) {
        emit("toast", { kind: "crimson", title: "尚無郊外農莊", body: "興修水利渠堰前請先置辦至少一座郊外農莊。" });
        return false;
      }
      const curLv = state.farmIrrigationLv || 0;
      if (curLv >= 3) {
        emit("toast", { kind: "gold", title: "水利已臻完備", body: "莊園水利渠堰已達最高 Lv.3（全莊佃租與糧產永久 +30%）！" });
        return false;
      }
      const cost = 180 + curLv * 140;
      if (state.resources.silver < cost) {
        emit("toast", { kind: "crimson", title: "工程銀兩不足", body: `興修水利渠堰至 Lv.${curLv + 1} 需銀 ${cost} 兩。` });
        return false;
      }
      if (p.stamina < 15) {
        emit("toast", { kind: "crimson", title: "體力不足", body: "親赴莊園督建水渠堤堰需消耗 15 點體力。" });
        return false;
      }
      state.resources.silver -= cost;
      p.stamina = clamp(p.stamina - 15, 0, 100);
      state.farmIrrigationLv = curLv + 1;
      state.resources.reputation += 45;
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100);
      p.officialMerit += 20;
      p.stats.com = clamp(p.stats.com + 1, 1, 100);
      addLog("player", `【莊園農政 · 興修水利】耗銀 ${cost} 兩於郊外農莊開鑿溝渠築堰，水利升至 Lv.${state.farmIrrigationLv}/3（全莊佃租與糧產永久 +${state.farmIrrigationLv * 10}%、聲望 +45、清譽 +6、政績 +20）！`);
      emit("toast", { kind: "jade", title: `興修水利 Lv.${state.farmIrrigationLv}`, body: `全莊佃租與產糧永久 +${state.farmIrrigationLv * 10}% · 聲望 +45！` });
      unlockAchievement("ach_farm_waterworks");
      checkAchievements();
      emit("update", state);
      return true;
    }
    if (actionKey === "relief") {
      const monthStamp = state.date.year * 100 + state.date.month;
      if (state.farmReliefMonth === monthStamp) {
        emit("toast", { kind: "gold", title: "本月已開倉平糶", body: "義倉平糶每月限行一次，請待下月收成後再行惠民。" });
        return false;
      }
      if (state.resources.grain < 25) {
        emit("toast", { kind: "crimson", title: "存糧不足", body: "開倉平糶賑濟鄉里至少須撥糧 25 擔。" });
        return false;
      }
      if (p.stamina < 10) {
        emit("toast", { kind: "crimson", title: "體力不足", body: "主持義倉平糶需消耗 10 點體力。" });
        return false;
      }
      state.resources.grain -= 25;
      p.stamina = clamp(p.stamina - 10, 0, 100);
      state.farmReliefMonth = monthStamp;
      const isDrought = getWorldTrend().id === "trend_drought";
      const sellSilver = isDrought ? 75 : 55;
      state.resources.silver += sellSilver;
      state.resources.reputation += 35;
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100);
      p.officialMerit += 15;
      p.mood = clamp(p.mood + 8, 0, 100);
      addLog("player", `【義倉平糶賑鄉】撥出存糧 25 擔按平價售予鄉鄰${isDrought ? "（大旱荒年加倍活人）" : ""}，收回銀 ${sellSilver} 兩、聲望 +35、清譽 +8、政績 +15！`);
      emit("toast", { kind: "gold", title: "義倉平糶美名遠播", body: `收銀 +${sellSilver} 兩 · 聲望 +35 · 清譽 +8 · 政績 +15` });
      checkAchievements();
      emit("update", state);
      return true;
    }
    return false;
  }

  // Adopt a gifted collateral branch kinsman in the Ancestral Hall to preserve dynasty succession (once every 3 years)
  function adoptBranchChild() {
    if (!state) return null;
    if ((state.mansion.ancestral_hall || 0) < 1) {
      emit("toast", { kind: "crimson", title: "尚未修復世家宗祠", body: "宗祠過繼旁系子弟須先修復「世家宗祠」Lv.1！" });
      return null;
    }
    const tier = getClanTier(state.resources.reputation);
    if (tier.rank < 2 && state.date.year < 3) {
      emit("toast", { kind: "crimson", title: "族望未足", body: "須家族晉升「寒門立戶」（2 階）或開局滿三年後方可召集旁支過繼承祧。" });
      return null;
    }
    if (state.adoptDoneYear && (state.date.year - state.adoptDoneYear) < 3) {
      const waitYears = 3 - (state.date.year - state.adoptDoneYear);
      emit("toast", { kind: "gold", title: "過繼禮制間隔未滿", body: `依世家宗法，過繼旁支子弟每三年限行一次（尚須靜候 ${waitYears} 年）。` });
      return null;
    }
    const aliveKids = state.children.filter(c => c.alive);
    if (aliveKids.length >= 8) {
      emit("toast", { kind: "gold", title: "府中人丁已盛", body: "本支已有 8 位在世子嗣承歡膝下，無須再自旁支過繼。" });
      return null;
    }
    const cost = 180;
    if (state.resources.silver < cost) {
      emit("toast", { kind: "crimson", title: "過繼禮銀不足", body: `於宗祠設祭安撫旁支並過繼俊彥子弟需備禮銀 ${cost} 兩。` });
      return null;
    }
    const p = state.player;
    if (p.stamina < 15) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "主持宗祠過繼大禮需消耗 15 點體力。" });
      return null;
    }
    state.resources.silver -= cost;
    p.stamina = clamp(p.stamina - 15, 0, 100);
    state.adoptDoneYear = state.date.year;

    const childName = popAllowedChildName();
    const childBundle = rollCharacterBundle();
    const childAge = randInt(6, 10);
    const childGen = state.generation + 1;
    const childRole = pick(["攻", "受", "互攻"]);
    const docBonus = state.doctrineId === "doc_bloodline" ? 6 : 0;
    const classics = state.clanClassics || [];
    const childStats = {};
    ["lit", "mar", "com", "art", "sch", "cha", "luc"].forEach(k => {
      const classicBonus = classics.some(cl => cl.stat === k) ? 5 : 0;
      childStats[k] = clamp(randInt(38, 66) + docBonus + classicBonus, 24, 96);
    });
    childStats.cha = clamp(Math.max(78, childStats.cha), 24, 100);

    const childObj = {
      id: "child_" + Date.now() + "_" + randInt(100, 999),
      name: childName,
      generation: childGen,
      role: childRole,
      birthStatus: "過繼嫡嗣",
      age: childAge,
      childVariant: randInt(0, 1),
      birthMonth: randInt(1, 12),
      birthDay: randInt(1, 28),
      lifespan: 76 + randInt(0, 18) + (state.doctrineId === "doc_bloodline" ? 8 : 0) + (childBundle.gifts.includes("龜年鶴壽") ? 15 : 0),
      alive: true,
      fatherName: "旁支宗親",
      carrierName: "過繼承祧",
      stats: childStats,
      skills: childBundle.skills,
      gifts: childBundle.gifts,
      flaws: childBundle.flaws,
      traits: [...childBundle.skills, ...childBundle.gifts, ...childBundle.flaws],
      examRank: 0,
      examTitle: "",
      martialExamRank: 0,
      martialExamTitle: "",
      officialRank: 0,
      examDoneYear: 0,
      schoolExp: 4,
      virginity: createVirginity(true, true),
      zhuazhouDone: true,
      zhuazhouItem: "宗祠過繼玉牌",
      educatedThisMonth: false,
      divinedThisYear: false,
      spouseName: null,
      spouseWidowed: false,
      marriedClanId: null,
      branchBirths: 0,
      recommendedOffice: false,
      affinity: 75
    };
    state.children.push(childObj);
    state.genealogy.push({
      id: childObj.id,
      name: childObj.name,
      generation: childGen,
      role: childRole,
      status: `第 ${childGen} 代過繼異瞳子弟（${getChildStageLabel(childAge)} · ${childAge}歲）`,
      fatherName: "旁支宗親",
      carrierName: "過繼承祧",
      alive: true,
      officialTitle: "過繼嗣子"
    });
    if (!state.heirId) state.heirId = childObj.id;
    state.resources.reputation += 35;
    p.gauges.harmony = clamp(p.gauges.harmony + 6, 0, 100);
    p.mood = clamp(p.mood + 10, 0, 100);

    addLog("player", `【宗祠過繼 · 承祧續嗣】備銀 180 兩召集族老於宗祠行過繼大禮，正式過繼旁系支脈 ${childAge} 歲異瞳俊彥「${childName}」入嗣本支（攻受：${childRole}，才能：${childBundle.skills.join("、")}，天賦：${childBundle.gifts.join("、")}），家族聲望 +35、和睦 +6！`);
    emit("toast", { kind: "gold", title: `過繼承祧 · ${childName}入嗣`, body: `${childAge} 歲異瞳少年正式載入族譜，可立即入私塾培養！` });
    unlockAchievement("ach_branch_adopt");
    checkAchievements();
    emit("update", state);
    return childObj;
  }

  // Formally enter an out-of-wedlock or side-consort child into the legitimate ancestral register (Ji-Di)
  function legitimizeChild(childId) {
    if (!state) return false;
    const c = state.children.find(x => x.id === childId && x.alive);
    if (!c) return false;
    if (c.birthStatus === "嫡子" || c.birthStatus === "記名嫡子" || c.birthStatus === "過繼嫡嗣") {
      emit("toast", { kind: "gold", title: "已屬正統嫡脈", body: `${c.name} 已載入正統嫡脈玉牒，無須重複行記嫡大禮。` });
      return false;
    }
    if ((state.mansion.ancestral_hall || 0) < 1) {
      emit("toast", { kind: "crimson", title: "宗祠尚未修復", body: "行「宗祠記嫡 · 歸正玉牒」大禮須先修復世家宗祠 Lv.1 以上。" });
      return false;
    }
    const cost = 120;
    if (state.resources.silver < cost) {
      emit("toast", { kind: "crimson", title: "祭禮儀銀不足", body: `舉辦宗祠記嫡歸宗儀式需白銀 ${cost} 兩。` });
      return false;
    }
    if (state.player.stamina < 10) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "主持宗祠記嫡大典需消耗 10 點體力。" });
      return false;
    }
    state.resources.silver -= cost;
    state.player.stamina = clamp(state.player.stamina - 10, 0, 100);
    const oldStatus = c.birthStatus || "庶子";
    c.birthStatus = "記名嫡子";
    c.affinity = clamp((c.affinity || 80) + 12, 0, 100);
    state.resources.reputation += 30;
    state.player.gauges.harmony = clamp((state.player.gauges.harmony || 80) + 6, 0, 100);
    state.player.gauges.cleanRep = clamp((state.player.gauges.cleanRep || 60) + 4, 0, 100);
    syncGenealogyNode(c);
    unlockAchievement("ach_legitimate_heir");
    addLog("player", `【宗祠記嫡 · 歸正玉牒】耗銀 ${cost} 兩於世家宗祠告祭先祖，將原屬${oldStatus}之「${c.name}」正式過記正室名下為「記名嫡子」！從此名正言順（聲望 +30、和睦 +6、清譽 +4、子嗣親厚 +12）！`);
    emit("toast", { kind: "gold", title: `宗祠記嫡禮成 · ${c.name}`, body: "已正式改錄正統玉牒（聲望 +30 · 和睦 +6）！" });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Evaluate active cross-shop merchant guild synergies for monthly settlement & ledger UI
  function getShopSynergies() {
    if (!state || !Array.isArray(state.shops)) {
      return { active: [], profitBonus: 0, repBonus: 0, grainBonus: 0, affBonus: 0, troopCostMult: 1.0 };
    }
    const ownedTypes = new Set(state.shops.map(s => s.typeId));
    const active = SHOP_SYNERGIES.filter(syn => {
      const allOk = (syn.reqAll || []).every(id => ownedTypes.has(id));
      const anyOk = !syn.reqAny || syn.reqAny.some(id => ownedTypes.has(id));
      return allOk && anyOk;
    });
    const profitBonus = active.reduce((sum, s) => sum + (s.profitBonus || 0), 0);
    const repBonus = active.reduce((sum, s) => sum + (s.repBonus || 0), 0);
    const grainBonus = active.reduce((sum, s) => sum + (s.grainBonus || 0), 0);
    const affBonus = active.reduce((sum, s) => sum + (s.affBonus || 0), 0);
    const troopDiscount = active.reduce((sum, s) => sum + (s.troopDiscount || 0), 0);
    return { active, profitBonus, repBonus, grainBonus, affBonus, troopCostMult: Math.max(0.5, 1 - troopDiscount) };
  }

  // Inscribe a ceremonial generational epithet for the current Clan Head in the Hall of Ancestors (once per head)
  function inscribeHeadEpitaph(epithetId) {
    if (!state) return false;
    const p = state.player;
    const def = HEAD_EPITHETS.find(e => e.id === epithetId);
    if (!def) return false;
    if ((state.mansion.ancestral_hall || 0) < 1) {
      emit("toast", { kind: "crimson", title: "尚未修復世家宗祠", body: "為現任家主立碑銘誌須先修復「世家宗祠」Lv.1！" });
      return false;
    }
    if (p.epitaph) {
      emit("toast", { kind: "gold", title: "本代堂號銘誌已立", body: `第 ${state.generation} 代家主已鐫刻銘誌「${p.epitaph}」，一代家主限立一銘。` });
      return false;
    }
    const cost = 30;
    if (state.resources.silver < cost) {
      emit("toast", { kind: "crimson", title: "刻石銀兩不足", body: `鐫刻宗祠功績碑銘需備石料工銀 ${cost} 兩。` });
      return false;
    }
    if (p.stamina < 5) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "親筆題寫功績碑銘需消耗 5 點體力。" });
      return false;
    }
    state.resources.silver -= cost;
    p.stamina = clamp(p.stamina - 5, 0, 100);
    p.epitaph = def.name;
    state.resources.reputation += 35;
    p.gauges.cleanRep = clamp(p.gauges.cleanRep + 5, 0, 100);
    p.gauges.harmony = clamp(p.gauges.harmony + 5, 0, 100);
    addLog("player", `【宗祠功績碑銘】第 ${state.generation} 代家主「${p.name}」於宗祠親題本世功績銘誌「${def.name}」— ${def.desc}（聲望 +35、清譽 +5、和睦 +5）！`);
    emit("toast", { kind: "gold", title: `銘誌立碑 · ${def.name}`, body: "永載歷代家主功績碑，聲望 +35！" });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Hold First-Birthday Zhuazhou ceremony for children age 1-5
  function holdZhuazhou(childId, itemId) {
    if (!state) return;
    const c = state.children.find(x => x.id === childId && x.alive);
    const it = ZHUAZHOU_ITEMS.find(z => z.id === itemId);
    if (!c || !it) return;
    if (c.zhuazhouDone) return emit("toast", { kind: "gold", title: "已行抓周", body: `${c.name} 已完成周歲抓周大禮。` });
    if (c.age < 1 || c.age > 5) return emit("toast", { kind: "crimson", title: "歲數未合", body: "抓周禮須於幼子 1 至 5 歲時舉辦。" });
    if (state.resources.silver < 50) return emit("toast", { kind: "crimson", title: "銀兩不足", body: "籌辦抓周宴禮需銀 50 兩。" });
    state.resources.silver -= 50;
    c.zhuazhouDone = true;
    c.zhuazhouItem = it.name;
    c.stats[it.stat] = clamp((c.stats[it.stat] || 20) + it.bonus, 1, 100);
    if (it.lucBonus) c.stats.luc = clamp((c.stats.luc || 40) + it.lucBonus, 1, 100);
    state.resources.reputation += 25;
    state.player.mood = clamp(state.player.mood + 10, 0, 100);
    addLog("player", `【周歲抓周大禮】為異瞳幼子「${c.name}」設席抓周，孩兒一眼抓起「${it.name}」！${it.desc}（家族聲望 +25）`);
    unlockAchievement("ach_zhuazhou");
    checkAchievements();
    emit("toast", { kind: "gold", title: `${c.name} 抓中「${it.name}」`, body: it.desc });
    emit("update", state);
  }

  // Directed Clan School tutoring for children age 5-17 (once per month per child)
  function educateChild(childId, trackId) {
    if (!state) return false;
    const c = state.children.find(x => x.id === childId && x.alive);
    const trk = CHILD_EDUCATE_TRACKS.find(t => t.id === trackId);
    if (!c || !trk) return false;
    if (c.age < 5 || c.age > 17) { emit("toast", { kind: "crimson", title: "年齡不符", body: "族學定向授課僅適用於 5 至 17 歲之小童與少年。" }); return false; }
    if (c.educatedThisMonth) { emit("toast", { kind: "gold", title: "本月已授課", body: `${c.name} 本月已完成族學修習，下月再教。` }); return false; }
    if (state.resources.silver < trk.cost) { emit("toast", { kind: "crimson", title: "束脩不足", body: `延請名師講授「${trk.name}」需束脩 ${trk.cost} 兩。` }); return false; }
    if (state.player.stamina < 10) { emit("toast", { kind: "crimson", title: "體力不足", body: "督學課業需消耗 10 點體力。" }); return false; }
    state.resources.silver -= trk.cost;
    state.player.stamina = clamp(state.player.stamina - 10, 0, 100);
    c.educatedThisMonth = true;
    const schoolBonus = (state.mansion.school || 0);
    const tutorCount = state.npcs.filter(n => n.isRetainer && n.alive && n.retainerDuty === "tutor").length;
    const mainGain = 4 + Math.floor(schoolBonus * 0.6) + tutorCount;
    const secGain = 2 + Math.floor(schoolBonus * 0.3);
    c.stats[trk.stat] = clamp((c.stats[trk.stat] || 20) + mainGain, 1, 100);
    c.stats[trk.secStat] = clamp((c.stats[trk.secStat] || 20) + secGain, 1, 100);
    c.schoolExp = (c.schoolExp || 0) + 1;
    // Talented teenager can earn Xiucai scholar title before inheriting without overwriting martial or official titles
    let examNote = "";
    if (c.age >= 12 && (c.examRank || 0) === 0 && c.stats.lit >= 65 && Math.random() < 0.35) {
      c.examRank = 1;
      c.examTitle = "少年秀才";
      state.resources.reputation += 50;
      syncGenealogyNode(c);
      examNote = ` 更在郡試中脫穎而出高中「少年秀才」（聲望 +50）！`;
    }
    addLog("player", `【族學課業】延師以「${trk.name}」悉心教導「${c.name}」，主修屬性 +${mainGain}、輔修 +${secGain}！${examNote}`);
    emit("toast", { kind: "jade", title: `${c.name} · ${trk.name}精進`, body: `主屬性 +${mainGain} · 輔屬性 +${secGain}${examNote}` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Send an eligible clan child (age >= 12) to sit the Imperial Examinations (once per year per child)
  function sendChildToExam(childId) {
    if (!state) return null;
    const c = state.children.find(x => x.id === childId && x.alive);
    if (!c) return null;
    if (c.age < 12) {
      emit("toast", { kind: "crimson", title: "年歲尚幼", body: "族中子嗣須年滿 12 歲方可報名赴科舉試場。" });
      return null;
    }
    const curRank = c.examRank || 0;
    if (curRank >= 4) {
      emit("toast", { kind: "gold", title: "已登進士甲第", body: `${c.name} 已高中「${c.examTitle || "進士"}」，無須再赴科場！` });
      return null;
    }
    if (c.examDoneYear === state.date.year) {
      emit("toast", { kind: "gold", title: "本年已赴科場", body: `${c.name} 今年已應試完畢，請待來年再赴考場。` });
      return null;
    }
    const nextExam = EXAM_RANKS[curRank + 1];
    const fee = 45 + curRank * 45;
    if (state.resources.silver < fee) {
      emit("toast", { kind: "crimson", title: "盤纏銀不足", body: `送「${c.name}」赴考「${nextExam.title}」需備盤纏筆墨 ${fee} 兩。` });
      return null;
    }
    const p = state.player;
    if (p.stamina < 10) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "替子嗣打點科場考務需消耗 10 點體力。" });
      return null;
    }
    state.resources.silver -= fee;
    p.stamina = clamp(p.stamina - 10, 0, 100);
    c.examDoneYear = state.date.year;

    const trend = getWorldTrend();
    const era = getDynastyEra();
    const classicLitBonus = (state.clanClassics || []).some(cl => cl.id === "cls_lit") ? 6 : 0;
    const stipendExamBonus = (state.clanStipendPolicy === "stipend_scholars" && (state.clanTreasury || 0) >= 300) ? 5 : 0;
    const cleanRepExamMod = (p.gauges.cleanRep || 0) >= 75 ? 4 : ((p.gauges.cleanRep || 0) <= 15 ? -4 : 0);
    const heirloomExamBonus = hasHeirloom("hl_inkstone") ? 5 : 0;
    const factionExamBonus = state.courtFaction === "fac_qingliu" ? 4 : 0;
    const fiefAcademyBonus = state.fief.buildings?.fief_academy || 0;
    const plaqueExamBonus = hasPlaque("plaque_scholar") ? 3 : 0;
    const tombExamBonus = hasTomb("tomb_tablet_hall") ? 3 : 0;
    const edictExamBonus = getImperialEdict().examBonus || 0;
    const schoolBonus = (state.mansion.school || 0) * 3 + (state.mansion.wen_temple || 0) * 4 + (state.fengshui || 0) * 2 + edictExamBonus;
    const traitBonus = ((c.gifts || []).includes("文魁轉世") ? 10 : 0) + ((c.skills || []).includes("文章錦繡") ? 7 : 0);
    const chance = clamp(Math.round(34 + ((c.stats.lit || 40) - nextExam.litReq) * 1.45 + (c.stats.luc || 50) * 0.22 + schoolBonus + classicLitBonus + stipendExamBonus + cleanRepExamMod + heirloomExamBonus + factionExamBonus + fiefAcademyBonus + plaqueExamBonus + tombExamBonus + (trend.examBonus || 0) + (era.examBonus || 0) + (state.doctrineId === "doc_scholar" ? 8 : 0) + traitBonus), 12, 96);
    const passed = Math.random() * 100 < chance;

    if (passed) {
      c.examRank = curRank + 1;
      let honor = nextExam.title;
      if (c.examRank === 1 && c.age <= 15) honor = "少年秀才";
      else if (c.examRank === 2 && (c.stats.lit + c.stats.luc) > 142) honor = "解元（鄉試第一）";
      else if (c.examRank === 3 && (c.stats.lit + c.stats.luc) > 152) honor = "會元（會試第一）";
      else if (c.examRank === 4) {
        const score = c.stats.lit + c.stats.luc * 0.5 + randInt(0, 20);
        if (score >= 132) honor = "新科狀元";
        else if (score >= 118) honor = "新科榜眼";
        else if (score >= 106) honor = "新科探花";
        else honor = "二甲進士";
        c.officialRank = Math.max(c.officialRank || 0, score >= 118 ? 4 : 3);
        c.recommendedOffice = true;
      } else if (c.examRank === 2 && (c.officialRank || 0) < 1) {
        c.officialRank = 1;
      }
      c.examTitle = honor;
      c.affinity = clamp((c.affinity || 80) + 10, 0, 100);
      const repGain = 55 * c.examRank;
      state.resources.reputation += repGain;
      p.mood = clamp(p.mood + 14, 0, 100);
      syncGenealogyNode(c);
      const jinshiNote = c.examRank >= 4 ? "（金榜題名直授朝官，今後每月為家族帶來官脈分紅 +45 兩！）" : "";
      addLog("player", `【一門折桂 · 子嗣高中】第 ${c.generation} 代異瞳子弟「${c.name}」赴試高中「${honor}」（勝算 ${chance}%）！報喜銅鑼震響街巷，家族聲望 +${repGain}${jinshiNote}！`);
      emit("toast", { kind: "gold", title: `${c.name} 高中 ${honor}！`, body: `家族聲望 +${repGain}${c.examRank >= 4 ? " · 自動入仕月增官脈 +45 兩！" : ""}` });
      if (c.examRank >= 4) unlockAchievement("ach_child_jinshi");
      checkAchievements();
      emit("update", state);
      return { passed: true, honor, chance };
    } else {
      c.stats.lit = clamp((c.stats.lit || 40) + 3, 1, 100);
      c.stats.sch = clamp((c.stats.sch || 40) + 1, 1, 100);
      addLog("player", `【試場歷練】族中子弟「${c.name}」應考「${nextExam.title}」惜未中榜（勝算 ${chance}%），經此歷練文才 +3、計謀 +1，來年必能再戰！`);
      emit("toast", { kind: "gold", title: `${c.name} 試場歷練`, body: `勝算 ${chance}% 惜敗，文才 +3、計謀 +1！` });
      emit("update", state);
      return { passed: false, honor: nextExam.title, chance };
    }
  }

  // Send an eligible clan child (age >= 12) to sit the Martial Imperial Exam (Wu Ke, once per year per child)
  function sendChildToMartialExam(childId) {
    if (!state) return null;
    const c = state.children.find(x => x.id === childId && x.alive);
    if (!c) return null;
    if (c.age < 12) {
      emit("toast", { kind: "crimson", title: "年歲尚幼", body: "族中子嗣須年滿 12 歲方可登台參加武科校場試煉。" });
      return null;
    }
    const curRank = c.martialExamRank || 0;
    if (curRank >= 4) {
      emit("toast", { kind: "gold", title: "已登武進士甲第", body: `${c.name} 已高中「${c.martialExamTitle || "武進士"}」，威震軍鎮！` });
      return null;
    }
    if (c.martialExamDoneYear === state.date.year) {
      emit("toast", { kind: "gold", title: "本年已赴武場", body: `${c.name} 今年已赴武科應試，請待來年再開校場。` });
      return null;
    }
    const nextExam = MARTIAL_EXAM_RANKS[curRank + 1];
    const fee = 50 + curRank * 45;
    if (state.resources.silver < fee) {
      emit("toast", { kind: "crimson", title: "弓馬盤纏不足", body: `送「${c.name}」赴武試「${nextExam.title}」需備弓馬盤纏 ${fee} 兩。` });
      return null;
    }
    const p = state.player;
    if (p.stamina < 10) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "替子嗣籌辦武科弓馬考務需消耗 10 點體力。" });
      return null;
    }
    state.resources.silver -= fee;
    p.stamina = clamp(p.stamina - 10, 0, 100);
    c.martialExamDoneYear = state.date.year;

    const wuBonus = (state.mansion.martial_yard || 0) * 3 + (state.mansion.wu_temple || 0) * 4
      + ((state.clanClassics || []).some(cl => cl.id === "cls_mar") ? 6 : 0)
      + (hasHeirloom("hl_blade") ? 6 : 0) + (hasTomb("tomb_guardian") ? 4 : 0) + (hasPlaque("plaque_martial") ? 4 : 0)
      + (getImperialEdict().martialExamBonus || 0)
      + ((state.clanStipendPolicy === "stipend_war" && (state.clanTreasury || 0) >= 300) ? 5 : 0)
      + (state.doctrineId === "doc_martial" ? 8 : 0) + (state.clanStance === "stance_martial" ? 5 : 0)
      + (((c.gifts || []).includes("武聖轉世") ? 10 : 0) + ((c.skills || []).includes("劍術通玄") ? 7 : 0));
    const chance = clamp(Math.round(34 + ((c.stats.mar || 40) - nextExam.marReq) * 1.45 + (c.stats.luc || 50) * 0.22 + wuBonus), 12, 96);
    const passed = Math.random() * 100 < chance;

    if (passed) {
      c.martialExamRank = curRank + 1;
      let honor = nextExam.title;
      let meritGain = 25;
      if (c.martialExamRank === 1 && c.age <= 15) honor = "少年武秀才";
      else if (c.martialExamRank === 2) {
        if ((c.stats.mar || 0) + (c.stats.luc || 0) > 142) honor = "武解元";
        meritGain = 45;
        if ((c.officialRank || 0) < 1) c.officialRank = 1;
      } else if (c.martialExamRank === 3) {
        if ((c.stats.mar || 0) + (c.stats.luc || 0) > 152) honor = "武會元";
        meritGain = 65;
      } else if (c.martialExamRank === 4) {
        const score = (c.stats.mar || 0) + (c.stats.luc || 0) * 0.5 + randInt(0, 20);
        if (score >= 132) honor = "新科武狀元";
        else if (score >= 118) honor = "新科武榜眼";
        else if (score >= 106) honor = "新科武探花";
        else honor = "二甲武進士";
        meritGain = 100;
        c.officialRank = Math.max(c.officialRank || 0, 4);
        c.recommendedOffice = true;
      }
      c.martialExamTitle = honor;
      c.affinity = clamp((c.affinity || 80) + 10, 0, 100);
      p.militaryMerit = (p.militaryMerit || 0) + meritGain;
      const repGain = 55 * c.martialExamRank;
      state.resources.reputation += repGain;
      p.mood = clamp(p.mood + 14, 0, 100);
      syncGenealogyNode(c);
      const marNote = c.martialExamRank >= 4 ? "（金榜武魁直授正六品郡尉，每月增官脈分紅 +45 兩！）" : "";
      addLog("player", `【將門虎子 · 子嗣武試高中】第 ${c.generation} 代異瞳子弟「${c.name}」於武科校場力挫群雄高中「${honor}」（勝算 ${chance}%）！家族軍功 +${meritGain}、聲望 +${repGain}${marNote}`);
      emit("toast", { kind: "gold", title: `${c.name} 高中 ${honor}！`, body: `軍功 +${meritGain} · 聲望 +${repGain}${c.martialExamRank >= 4 ? " · 直授郡尉！" : ""}` });
      checkAchievements();
      emit("update", state);
      return { passed: true, honor, chance };
    } else {
      c.stats.mar = clamp((c.stats.mar || 40) + 3, 1, 100);
      c.stats.sch = clamp((c.stats.sch || 40) + 1, 1, 100);
      addLog("player", `【武場磨礪】族中子弟「${c.name}」應考「${nextExam.title}」惜未奪榜（勝算 ${chance}%），實戰演練令武藝 +3、計謀 +1！`);
      emit("toast", { kind: "gold", title: `${c.name} 武場磨礪`, body: `勝算 ${chance}% 惜敗，武藝 +3、計謀 +1！` });
      emit("update", state);
      return { passed: false, honor: nextExam.title, chance };
    }
  }

  // Dispatch an adult clan child (age >= 15) on a frontier military campaign (once per year, inspired by House of Legacy)
  function sendChildToCampaign(childId) {
    if (!state) return false;
    const c = state.children.find(x => x.id === childId && x.alive);
    if (!c) return false;
    if (c.age < 15) {
      emit("toast", { kind: "crimson", title: "尚未成年", body: "子嗣須年滿 15 歲方可披甲隨軍出征歷練。" });
      return false;
    }
    if (c.campaignDoneYear === state.date.year) {
      emit("toast", { kind: "gold", title: "本年已赴軍陣", body: `${c.name} 今年已自邊鎮凱旋休整，請待來年再行派遣。` });
      return false;
    }
    const p = state.player;
    if (state.resources.silver < 65) {
      emit("toast", { kind: "crimson", title: "軍資不足", body: "替子嗣置辦甲冑乾糧赴邊從軍需白銀 65 兩。" });
      return false;
    }
    if (p.stamina < 10) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "行前點兵授甲需消耗 10 點體力。" });
      return false;
    }
    state.resources.silver -= 65;
    p.stamina = clamp(p.stamina - 10, 0, 100);
    c.campaignDoneYear = state.date.year;

    const prob = clamp(Math.round(45 + (c.stats.mar || 45) * 0.42 + (c.stats.sch || 40) * 0.18 + (c.martialExamRank || 0) * 4 + (state.mansion.martial_yard || 0) * 2 + (hasHeirloom("hl_blade") ? 6 : 0) + (state.doctrineId === "doc_martial" ? 6 : 0)), 38, 95);
    const milEdictMult = getImperialEdict().milMeritMult || 1.0;
    if (Math.random() * 100 < prob) {
      c.stats.mar = clamp((c.stats.mar || 40) + 3, 1, 100);
      c.stats.sch = clamp((c.stats.sch || 40) + 2, 1, 100);
      c.affinity = clamp((c.affinity || 80) + 8, 0, 100);
      c.campaignMerits = (c.campaignMerits || 0) + 1;
      state.childCampaignsDone = (state.childCampaignsDone || 0) + 1;
      const winMerit = Math.round(55 * milEdictMult);
      p.militaryMerit = (p.militaryMerit || 0) + winMerit;
      state.resources.reputation += 45;
      state.resources.silver += 110;
      state.fief.morale = clamp((state.fief.morale || 65) + 6, 10, 100);
      const rebelPref = state.prefectures.find(pr => !pr.pacified && (pr.rebelPower || 0) > 0);
      let prefNote = "";
      if (rebelPref) {
        rebelPref.rebelPower = Math.max(0, (rebelPref.rebelPower || 0) - 6);
        if (rebelPref.rebelPower === 0) { rebelPref.pacified = true; rebelPref.status = "朝廷治下"; prefNote = `，順勢徹底肅清「${rebelPref.name}」殘匪！`; }
        else prefNote = `，削弱「${rebelPref.name}」叛力 -6（餘 ${rebelPref.rebelPower}）！`;
      }
      addLog("player", `【子弟從軍凱旋 · ${c.name}】「${c.name}」領義勇赴邊征戰大捷（勝算 ${prob}%），武藝 +3、計謀 +2、家族軍功 +${winMerit}、聲望 +45、軍府賞銀 +110 兩、私兵士氣 +6${prefNote}`);
      emit("toast", { kind: "gold", title: `${c.name} 從軍建功凱旋！`, body: `軍功 +${winMerit} · 賞銀 +110 · 聲望 +45${prefNote}` });
    } else {
      c.stats.mar = clamp((c.stats.mar || 40) + 2, 1, 100);
      const lossMerit = Math.round(15 * milEdictMult);
      p.militaryMerit = (p.militaryMerit || 0) + lossMerit;
      p.mood = clamp(p.mood - 5, 0, 100);
      addLog("alert", `【邊鎮小挫 · 平安撤回】「${c.name}」隨軍遇伏激戰後全身而退（勝算 ${prob}%），雖未奪首功仍歷練武藝 +2、微獲軍功 +${lossMerit}。`);
      emit("toast", { kind: "crimson", title: `${c.name} 邊鎮苦戰歸來`, body: `平安撤回並歷練武藝 +2、軍功 +${lossMerit}。` });
    }
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Ancestral Hall counseling, strict family discipline, or clan expulsion (inspired by House of Legacy clan discipline)
  function disciplineClanChild(childId, mode = "counsel") {
    if (!state) return false;
    const c = state.children.find(x => x.id === childId && x.alive);
    if (!c) return false;
    const p = state.player;
    if (mode === "expel") {
      if (c.age < 16) {
        emit("toast", { kind: "crimson", title: "年幼不可除名", body: "族規須年滿 16 歲成年方可行逐出宗族處分。" });
        return false;
      }
      if (state.heirId === c.id) {
        emit("toast", { kind: "crimson", title: "不可逐出現任世子", body: "「" + c.name + "」現為宗族世子，請先改立其他世子再議家法除名。" });
        return false;
      }
      c.alive = false;
      c.expelled = true;
      if (state.branchLords) {
        Object.keys(state.branchLords).forEach(k => { if (state.branchLords[k] === c.id) delete state.branchLords[k]; });
      }
      const gNode = state.genealogy.find(g => g.id === c.id);
      if (gNode) { gNode.alive = false; gNode.status = `逐出宗族 · 除名玉牒（${c.age}歲）`; }
      const spNpc = state.npcs.find(n => n.marriedToChildId === c.id);
      if (spNpc) {
        spNpc.marriedToChildId = null;
        if (spNpc.relation === "族姻親家") spNpc.relation = "先代故交";
      }
      const hadBadFlaw = (c.flaws || []).some(f => REFORMABLE_FLAWS.includes(f));
      p.gauges.cleanRep = clamp((p.gauges.cleanRep || 50) + 5, 0, 100);
      if (!hadBadFlaw) p.gauges.harmony = clamp((p.gauges.harmony || 70) - 6, 0, 100);
      addLog("alert", `【宗祠家法 · 逐出宗族】家主於先祖牌位前宣讀家法，正式將「${c.name}」自${state.clanName}玉牒除名逐出家門（清譽 +5${hadBadFlaw ? "，眾人皆服其大義滅親未損和睦" : "，族中感懷骨肉和睦 -6"}）。`);
      emit("toast", { kind: "crimson", title: `已將 ${c.name} 逐出宗族`, body: `清譽 +5${hadBadFlaw ? "" : " · 和睦 -6"}` });
      emit("update", state);
      return true;
    }

    if (c.age < 10) {
      emit("toast", { kind: "crimson", title: "尚在總角幼齡", body: "子嗣須年滿 10 歲方可於宗祠行家訓教誨或戒尺管束。" });
      return false;
    }
    if (c.disciplinedYear === state.date.year) {
      emit("toast", { kind: "gold", title: "本年已行家訓", body: `${c.name} 今年已於宗祠受教一次，過猶不及請待來年。` });
      return false;
    }
    if (p.stamina < 10) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "於宗祠親授家訓需消耗 10 點體力。" });
      return false;
    }
    p.stamina = clamp(p.stamina - 10, 0, 100);
    c.disciplinedYear = state.date.year;
    state.clanDisciplinesDone = (state.clanDisciplinesDone || 0) + 1;
    const reformable = (c.flaws || []).filter(f => REFORMABLE_FLAWS.includes(f));
    let reformMsg = "";

    if (mode === "strict") {
      p.gauges.cleanRep = clamp((p.gauges.cleanRep || 50) + 6, 0, 100);
      p.gauges.composure = clamp((p.gauges.composure || 65) + 5, 0, 100);
      c.stats.sch = clamp((c.stats.sch || 30) + 2, 1, 100);
      const affDrop = state.clanStance === "stance_strict" ? 0 : 6;
      if (affDrop > 0) c.affinity = clamp((c.affinity || 80) - affDrop, 0, 100);
      if (reformable.length) {
        const removed = reformable[0];
        c.flaws = (c.flaws || []).filter(f => f !== removed);
        c.traits = (c.traits || []).filter(t => t !== removed);
        state.flawsReformed = (state.flawsReformed || 0) + 1;
        reformMsg = `，更徹底革除其「${removed}」惡習！`;
      }
      addLog("player", `【宗祠家法戒尺 · ${c.name}】於先祖牌位前嚴申家規管束「${c.name}」，清譽 +6、定力 +5、該子計謀 +2${affDrop > 0 ? `（好感 -${affDrop}）` : "（嚴明家法下心悅誠服免降好感）"}${reformMsg}`);
      emit("toast", { kind: "gold", title: `家法管束 · ${c.name}`, body: `清譽 +6 · 定力 +5 · 計謀 +2${reformMsg}` });
    } else {
      c.affinity = clamp((c.affinity || 80) + 10, 0, 100);
      p.gauges.harmony = clamp((p.gauges.harmony || 70) + 4, 0, 100);
      c.stats.lit = clamp((c.stats.lit || 30) + 1, 1, 100);
      c.stats.sch = clamp((c.stats.sch || 30) + 1, 1, 100);
      if (reformable.length && Math.random() < 0.65) {
        const removed = reformable[0];
        c.flaws = (c.flaws || []).filter(f => f !== removed);
        c.traits = (c.traits || []).filter(t => t !== removed);
        state.flawsReformed = (state.flawsReformed || 0) + 1;
        reformMsg = `，更在循循善誘下主動戒除了「${removed}」舊習！`;
      }
      addLog("player", `【宗祠溫言訓誡 · ${c.name}】於宗祠燈下細心勸勉「${c.name}」，父子交心（好感 +10、後宅和睦 +4、文才 +1、計謀 +1${reformMsg}）！`);
      emit("toast", { kind: "jade", title: `溫言訓誡 · ${c.name}`, body: `好感 +10 · 和睦 +4${reformMsg}` });
    }
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Assign a recruited retainer to an active clan duty
  function assignRetainerDuty(npcId, dutyId) {
    if (!state || !RETAINER_DUTIES[dutyId]) return;
    const npc = state.npcs.find(n => n.id === npcId && n.alive && n.isRetainer);
    if (!npc) return;
    npc.retainerDuty = dutyId;
    addLog("player", `【門客委任】委派家族門客 ${npc.name} 出任「${RETAINER_DUTIES[dutyId].name}」— ${RETAINER_DUTIES[dutyId].desc}`, [npc.name]);
    emit("toast", { kind: "jade", title: `委任 ${npc.name}`, body: `現任：${RETAINER_DUTIES[dutyId].name}` });
    checkAchievements();
    emit("update", state);
  }

  // Assign a recruited retainer as dedicated manager of a specific shop
  function assignShopManager(shopId, npcId) {
    if (!state) return false;
    const shop = state.shops.find(s => s.id === shopId);
    if (!shop) return false;
    if (!npcId) {
      shop.managerNpcId = null;
      emit("update", state);
      return true;
    }
    const npc = state.npcs.find(n => n.id === npcId && n.alive && n.isRetainer);
    if (!npc) return false;
    // Remove from any other shop first so one retainer does not clone across ten shops
    state.shops.forEach(s => { if (s.managerNpcId === npcId) s.managerNpcId = null; });
    shop.managerNpcId = npcId;
    addLog("player", `【商號掌印】委派門客 ${npc.name} 親自坐鎮打理「${shop.name}」（月利額外 +18% 且依其專長核算）！`, [npc.name]);
    emit("toast", { kind: "jade", title: `${shop.name} 掌櫃就位`, body: `由 ${npc.name} 坐鎮經營！` });
    emit("update", state);
    return true;
  }

  // Celebrate current month's traditional seasonal festival
  function celebrateFestival() {
    if (!state) return;
    const fest = SEASONAL_FESTIVALS[state.date.month];
    if (!fest) return emit("toast", { kind: "gold", title: "非節慶月份", body: "歲時節慶於正月上元、三月清明、五月端午、八月中秋與十二月除夕舉行。" });
    const stamp = state.date.year * 100 + state.date.month;
    if (state.festivalDoneMonth === stamp) return emit("toast", { kind: "gold", title: "本月已慶賀", body: `今年「${fest.name}」已圓滿舉行。` });
    if (state.resources.silver < fest.cost) return emit("toast", { kind: "crimson", title: "節儀銀兩不足", body: `舉辦「${fest.name}」需花費 ${fest.cost} 兩。` });
    state.resources.silver -= fest.cost;
    state.festivalDoneMonth = stamp;
    const p = state.player;
    state.resources.reputation += fest.rep;
    p.mood = clamp(p.mood + fest.mood, 0, 100);
    p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100);
    if (fest.id === "fest_dragonboat") { p.health = clamp(p.health + 12, 0, 100); p.gauges.injury = Math.max(0, p.gauges.injury - 15); }
    if (fest.id === "fest_qingming") { state.resources.reputation += (state.fengshui || 0) * 10; }
    const closeList = state.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort || n.followed));
    closeList.forEach(n => { n.affinity = clamp(n.affinity + fest.aff, -100, 100); });
    addLog("romance", `【歲時佳節 · ${fest.name}】耗銀 ${fest.cost} 兩合府同慶，聲望 +${fest.rep}、心情 +${fest.mood}、後宅和睦 +10${closeList.length ? `，共 ${closeList.length} 位親近人物好感 +${fest.aff}` : ""}！`);
    emit("toast", { kind: "gold", title: `${fest.name} 圓滿舉行`, body: `聲望 +${fest.rep} · 全體關注人物好感 +${fest.aff}！` });
    checkAchievements();
    emit("update", state);
  }

  // Allow any generation head (founder or adult 18+ heir) to switch between casual robes and unlocked official-robe portraits
  function switchPlayerPortrait(portraitSrc) {
    if (!state || !portraitSrc) return false;
    const p = state.player;
    if (state.generation >= 2 && p.age < 18) {
      emit("toast", { kind: "gold", title: "尚未行冠禮", body: "繼任新家主須年滿 18 歲後方可更換成年常服或官服異瞳立繪。" });
      return false;
    }
    const offDef = PROTAGONIST_OFFICIAL_PORTRAITS.find(op => op.src === portraitSrc);
    if (offDef && (p.officialRank || 0) < offDef.minRank) {
      const reqRank = OFFICIAL_RANKS[offDef.minRank];
      emit("toast", { kind: "crimson", title: "官階未達朝服門檻", body: `換穿「${offDef.name}」須官至「${reqRank ? `${reqRank.pin} ${reqRank.title}` : `官階 ${offDef.minRank}`}」以上！` });
      return false;
    }
    const casualDef = FOUNDER_PORTRAITS.find(fp => fp.src === portraitSrc);
    const chosenName = offDef ? offDef.name : (casualDef ? casualDef.name : "異瞳新妝");
    p.portraitSrc = portraitSrc;
    p.customPortrait = null;
    addLog("player", `【更衣換裝 · ${chosenName}】第 ${state.generation} 代家主 ${p.name} 整飭衣冠，換上「${chosenName}」異瞳風姿！`);
    emit("toast", { kind: "plum", title: `已換裝 · ${chosenName}`, body: "風華絕代，儀態萬千！" });
    emit("update", state);
    return true;
  }

  // Backward-compatible wrapper for heir adult portrait switching
  function switchHeirAdultPortrait(portraitSrc) {
    return switchPlayerPortrait(portraitSrc);
  }

  // ==================== PENNILESS WORKPLACES (8 CHAOTIC-ERA GIGS) ====================

  function doWorkGig(gigId) {
    if (!state) return null;
    const gig = WORK_GIGS.find(g => g.id === gigId);
    if (!gig) return null;
    const p = state.player;
    if (gig.reqLit && p.stats.lit < gig.reqLit && p.examRank < 1) {
      emit("toast", { kind: "crimson", title: "才學未達門檻", body: `應聘「${gig.name}」須文才達 ${gig.reqLit} 或具備秀才以上功名。` });
      return null;
    }
    if (p.stamina < gig.stamina) {
      emit("toast", { kind: "crimson", title: "體力不足", body: `從事「${gig.name}」需消耗 ${gig.stamina} 點體力，請先歇息或推進時日恢復體力。` });
      return null;
    }

    p.stamina = clamp(p.stamina - gig.stamina, 0, 100);
    state.workCountTotal = (state.workCountTotal || 0) + 1;

    // Warn & gently penalize fetal health if doing heavy physical labor while pregnant
    let pregWarn = "";
    if (p.pregnancy && gig.heavyForPregnant) {
      p.pregnancy.fetalHealth = clamp(p.pregnancy.fetalHealth - 8, 20, 100);
      pregWarn = "（身懷六甲仍作重體力活，胎象微動 -8，建議改擇抄經、碾藥或撫琴等輕活！）";
    }

    const wageMult = getWorkWageMultiplier() * (hasTrait(p, "愛財如命") ? 1.12 : 1.0);
    const statVal = p.stats[gig.stat] || 35;
    const secVal = p.stats[gig.secStat] || 35;

    // Risky escort gig combat/wit check (boosted by both guards and trained shadow escort)
    if (gig.risk > 0) {
      const guardBoost = (state.guards || 0) * 3 + (state.escortLevel || 0) * 5;
      const winProb = clamp(Math.round(52 + statVal * 0.35 + secVal * 0.2 + guardBoost), 35, 94);
      if (Math.random() * 100 >= winProb) {
        p.health = clamp(p.health - 12, 8, 100);
        p.gauges.injury = clamp(p.gauges.injury + 8, 0, 100);
        const partial = Math.round(gig.basePay * 0.35 * wageMult);
        state.resources.silver += partial;
        addLog("alert", `【押鏢遇伏】於「${gig.place}」護商途經亂世荒道時遭流寇伏擊，奮力殺出重圍卻受輕傷（健康 -12、傷病 +8），領得撫卹銀 ${partial} 兩。${pregWarn}`);
        emit("toast", { kind: "crimson", title: "走鏢遇伏擦傷", body: `健康 -12 · 仍領得撫卹銀 ${partial} 兩` });
        checkAchievements();
        emit("update", state);
        return { ok: false, earned: partial };
      }
    }

    const rawPay = gig.basePay + Math.round(statVal * 0.42 + secVal * 0.22) + randInt(-4, 10);
    const earned = Math.max(15, Math.round(rawPay * wageMult));
    state.resources.silver += earned;
    if (gig.grainReward > 0) state.resources.grain += gig.grainReward;
    if (gig.allureGain) p.gauges.allure = clamp(p.gauges.allure + gig.allureGain, 0, 100);
    if (gig.cleanRepDelta) p.gauges.cleanRep = clamp(p.gauges.cleanRep + gig.cleanRepDelta, 0, 100);

    // Gig-specific growth & bonus drops
    const extras = [];
    if (gig.id === "gig_scribe") { p.stats.lit = clamp(p.stats.lit + 1, 1, 100); extras.push("文才 +1"); }
    else if (gig.id === "gig_dock") { p.stats.mar = clamp(p.stats.mar + 1, 1, 100); extras.push(`粗糧 +${gig.grainReward} 擔 · 武藝 +1`); }
    else if (gig.id === "gig_tavern") { p.stats.art = clamp(p.stats.art + 1, 1, 100); extras.push(`餐飯餘糧 +${gig.grainReward} 擔 · 藝才 +1`); }
    else if (gig.id === "gig_apothecary") {
      p.health = clamp(p.health + 4, 1, 100);
      extras.push("健康 +4");
      if (Math.random() < 0.20) {
        const dropId = Math.random() < 0.65 ? "med_heal" : "med_fetus";
        state.inventory.items[dropId] = (state.inventory.items[dropId] || 0) + 1;
        extras.push(`獲贈「${ITEM_CATALOG.find(i => i.id === dropId)?.name}」`);
      }
    } else if (gig.id === "gig_pawn_clerk") {
      p.stats.com = clamp(p.stats.com + 2, 1, 100);
      extras.push("商才 +2");
      if (Math.random() < 0.14) {
        state.treasureFragments = (state.treasureFragments || 0) + 1;
        extras.push(`撿漏藏寶圖殘片 (${state.treasureFragments}/3)`);
      }
    } else if (gig.id === "gig_escort") {
      p.stats.mar = clamp(p.stats.mar + 2, 1, 100);
      state.resources.reputation += 12;
      extras.push(`武藝 +2 · 聲望 +12 · 乾糧 +${gig.grainReward} 擔`);
    } else if (gig.id === "gig_music_hall") {
      p.stats.art = clamp(p.stats.art + 1, 1, 100);
      p.stats.cha = clamp(p.stats.cha + 1, 1, 100);
      extras.push("賣藝守身 · 藝才 +1 · 魅力 +1 · 艷名 +4");
    } else if (gig.id === "gig_yamen_clerk") {
      p.officialMerit += 12;
      p.stats.sch = clamp(p.stats.sch + 1, 1, 100);
      extras.push("政績 +12 · 計謀 +1 · 清譽 +3");
    }

    // Chance to uncover blood-feud clue while working in chaotic times
    if (!state.revenge.resolved && Math.random() < gig.clueChance) {
      gainRevengeClue(1, `在「${gig.place}」做工營生時偶聞黑風寨與幕後買家暗語`);
      extras.push("血仇線索 +1");
    }

    // 36% chance to meet an NPC from a matching occupation during work
    let metName = null;
    if (Math.random() < 0.36) {
      const isSafeMeet = n => n.alive && !n.met && !(n.clanId === "clan_bandit" && !state.revenge.resolved) && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩";
      const cands = state.npcs.filter(n => isSafeMeet(n) && gig.occMatch.includes(n.occId));
      const pool = cands.length ? cands : state.npcs.filter(n => isSafeMeet(n) && n.clanId !== "clan_bandit");
      if (pool.length) {
        const m = pick(pool);
        m.met = true;
        if (m.relation === "陌生") m.relation = "初識";
        m.affinity = clamp(m.affinity + (gig.id === "gig_music_hall" ? 14 : 9), -100, 100);
        if (state.npcs.filter(x => x.followed && x.alive).length < state.settings.followCap) m.followed = true;
        metName = m.name;
        extras.push(`結識「${m.name}」`);
      }
    }

    const extraStr = extras.length ? `（${extras.join(" · ")}）` : "";
    addLog("player", `【市井打工 · ${gig.name}】於${gig.place}辛勤做工掙得銀兩 +${earned} 兩${extraStr}。${pregWarn}`, metName ? [metName] : []);
    emit("toast", { kind: "jade", title: `${gig.name} · +${earned} 兩`, body: extras.join(" · ") || "腳踏實地積攢興家第一桶金！" });
    checkAchievements();
    emit("update", state);
    return { ok: true, earned, extras, metName };
  }

  // Active Street-Life Stroll: spend 10 stamina (0 silver) to trigger lively street-life events or vignettes
  function strollMarket() {
    if (!state) return null;
    if (state.pendingEvent) return emit("toast", { kind: "gold", title: "尚有待辦事件", body: "請先處置當前事件再上街閒逛。" });
    const p = state.player;
    if (p.stamina < 10) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "上街逛瓦肆坊市需消耗 10 點體力，請先歇息。" });
      return null;
    }
    p.stamina = clamp(p.stamina - 10, 0, 100);

    // 75% chance to trigger a rich interactive street-life event immediately
    if (Math.random() < 0.75) {
      state.pendingEvent = NarrativeEngine.generateRandomEvent(state, "market");
      pauseTimer();
      emit("event", state.pendingEvent);
      emit("update", state);
      return { type: "event", eventId: state.pendingEvent.id };
    }

    // 25% chance for a quick bustling street-life vignette
    const pref = state.prefectures.find(x => x.id === state.currentPrefId) || state.prefectures[1];
    const roll = Math.random();
    if (roll < 0.35) {
      const found = randInt(18, 42);
      state.resources.silver += found;
      p.mood = clamp(p.mood + 8, 0, 100);
      addLog("player", `【市井閒逛 · 街巷趣聞】漫步${pref.name}早市瓦肆，順手幫攤販看顧攤位片刻獲謝銀 ${found} 兩，滿目人間煙火令心情大好（心情 +8）。`);
      emit("toast", { kind: "jade", title: "市井小確幸", body: `獲謝銀 +${found} 兩 · 心情 +8` });
    } else if (roll < 0.70) {
      const localUnmet = state.npcs.filter(n => n.alive && !n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩");
      if (localUnmet.length) {
        const m = pick(localUnmet);
        m.met = true;
        if (m.relation === "陌生") m.relation = "初識";
        m.affinity = clamp(m.affinity + 10, -100, 100);
        if (state.npcs.filter(x => x.followed && x.alive).length < state.settings.followCap) m.followed = true;
        p.mood = clamp(p.mood + 8, 0, 100);
        addLog("romance", `【市井閒逛 · 街角偶遇】逛${pref.name}長街糖畫攤時，恰與「${OCCUPATION_CATALOG[m.occId]?.name || "名士"}」${m.name} 撞個滿懷，相視而笑互留名帖（好感 +10）！`, [m.name]);
        emit("toast", { kind: "plum", title: `街頭偶遇 · ${m.name}`, body: "已結識並加入關注（好感 +10）！" });
      } else {
        p.mood = clamp(p.mood + 12, 0, 100);
        state.resources.grain += 5;
        addLog("player", `【市井閒逛】逛遍${pref.name}東市西街，獲熟識糧販贈送新米 5 擔，心情 +12。`);
        emit("toast", { kind: "jade", title: "逛街舒心", body: "心情 +12 · 熟人贈新米 +5 擔" });
      }
    } else {
      p.mood = clamp(p.mood + 10, 0, 100);
      p.stats.art = clamp(p.stats.art + 1, 1, 100);
      addLog("player", `【市井閒逛 · 瓦肆百戲】在${pref.name}十字街頭駐足觀賞雜耍百戲與皮影戲，頗得靈感（藝才 +1、心情 +10）。`);
      emit("toast", { kind: "gold", title: "觀百戲解悶", body: "藝才 +1 · 心情 +10" });
    }
    emit("update", state);
    return { type: "vignette" };
  }

  // Clan Treasury / Ancestral Endowment safe vault (immune to bandit raids, earns 3%/month interest)
  function depositTreasury(amount) {
    if (!state) return;
    const amt = Math.min(Math.floor(state.resources.silver), Math.max(0, Math.floor(amount)));
    if (amt <= 0) return emit("toast", { kind: "crimson", title: "現銀不足", body: "囊中現銀不足，無法存入宗族族庫。" });
    state.resources.silver -= amt;
    state.clanTreasury = (state.clanTreasury || 0) + amt;
    addLog("player", `【義莊存銀】將 ${amt} 兩白銀存入宗族族庫義莊（族庫總額 ${state.clanTreasury} 兩），防匪防劫並積厚家底。`);
    emit("toast", { kind: "gold", title: `族庫存入 +${amt} 兩`, body: `當前義莊族庫：${state.clanTreasury} 兩` });
    checkAchievements();
    emit("update", state);
  }

  // Set Clan Endowment (Yizhuang) monthly charter policy funded by clanTreasury
  function setClanStipendPolicy(policyId) {
    if (!state) return false;
    const def = CLAN_STIPEND_POLICIES.find(x => x.id === policyId);
    if (!def) return false;
    if ((state.clanStipendPolicy || "stipend_frugal") === policyId) return false;
    if (def.reqTreasury > 0 && (state.clanTreasury || 0) < def.reqTreasury) {
      emit("toast", { kind: "crimson", title: "義莊族庫本銀未足", body: `啟用「${def.name}」須宗族義莊族庫存銀達 ${def.reqTreasury} 兩以上（當前 ${Math.floor(state.clanTreasury || 0)} 兩）。` });
      return false;
    }
    state.clanStipendPolicy = policyId;
    addLog("player", `【義莊章程立約】${state.clanName}義莊族庫正式施行「${def.name}」— ${def.desc}`);
    emit("toast", { kind: "gold", title: `義莊章程 · ${def.name}`, body: def.desc });
    checkAchievements();
    emit("update", state);
    return true;
  }

  function withdrawTreasury(amount) {
    if (!state) return;
    const avail = Math.floor(state.clanTreasury || 0);
    const amt = Math.min(avail, Math.max(0, Math.floor(amount)));
    if (amt <= 0) return emit("toast", { kind: "crimson", title: "族庫無餘銀", body: "宗族族庫目前沒有可支取的白銀。" });
    state.clanTreasury -= amt;
    state.resources.silver += amt;
    addLog("player", `【支取族庫】自宗族族庫支取 ${amt} 兩用於家業周轉（族庫剩餘 ${state.clanTreasury} 兩）。`);
    emit("toast", { kind: "jade", title: `支取族庫 +${amt} 兩`, body: `族庫餘額：${state.clanTreasury} 兩` });
    emit("update", state);
  }

  // Arrange aristocratic marriage (or widowed remarriage) for an adult clan child (age >= 16) with optional target clan & dowry return
  function arrangeChildMarriage(childId, preferredClanId = null) {
    if (!state) return false;
    const c = state.children.find(x => x.id === childId && x.alive);
    if (!c) return false;
    const isRemarry = !!(c.spouseName && c.spouseWidowed);
    if (c.spouseName && !c.spouseWidowed) { emit("toast", { kind: "gold", title: "已成家立室", body: `${c.name} 已與 ${c.spouseName} 結為良緣。` }); return false; }
    if (c.age < 16) { emit("toast", { kind: "crimson", title: "尚未及冠", body: "子嗣須年滿 16 歲方可操辦外娶聯姻。" }); return false; }
    const prefClan = (preferredClanId && preferredClanId !== "clan_bandit") ? state.clans.find(cl => cl.id === preferredClanId) : null;
    if (prefClan && prefClan.relation < -15) {
      emit("toast", { kind: "crimson", title: "兩族交惡拒婚", body: `「${prefClan.name}」與我族關係交惡（${prefClan.relation}），請先於「門閥外交」修好至 -15 以上再議聯姻！` });
      return false;
    }
    if (state.resources.silver < 150) { emit("toast", { kind: "crimson", title: "聘禮不足", body: "為族中子弟備辦世家聯姻聘禮需 150 兩白銀。" }); return false; }
    state.resources.silver -= 150;

    // Pick an eligible unmarried non-bandit, non-elder, non-parent, non-pregnant, non-betrothed, non-player-lover NPC (prioritizing preferredClanId & role compatibility)
    const basePool = state.npcs.filter(n =>
      n.alive && !n.isSpouse && !n.isSideConsort && !n.isSwornBrother && !n.isRetainer && !n.marriedToChildId
      && !n.isPriorGenElder && n.relation !== "先代長輩"
      && !n.pregnancy && !n.loveToken && !(Array.isArray(n.betrothalRites) && n.betrothalRites.length > 0) && !(n.followed && n.affinity >= 60)
      && n.name !== c.fatherName && n.name !== c.carrierName
      && n.clanId !== "clan_bandit" && n.age >= 16 && n.age <= 34
    );
    const clanPool = prefClan ? basePool.filter(n => n.clanId === prefClan.id) : basePool;
    const matchRole = arr => arr.find(n => (c.role === "攻" ? n.role !== "攻" : (c.role === "受" ? n.role !== "受" : true))) || arr[0] || null;
    const eligibleNpc = prefClan ? matchRole(clanPool) : matchRole(basePool);
    let spouseName = "";
    let clanObj = prefClan || null;
    const dateStr = `第${state.date.year}年${state.date.month}月${state.date.day}日`;
    if (eligibleNpc) {
      spouseName = eligibleNpc.name;
      eligibleNpc.marriedToChildId = c.id;
      eligibleNpc.relation = "族姻親家";
      if (!eligibleNpc.virginity) eligibleNpc.virginity = createVirginity(true, true);
      if (state.currentAction && state.currentAction.targetNpcId === eligibleNpc.id) {
        state.currentAction = { type: "rest", targetNpcId: null, progress: 0 };
      }
      clanObj = state.clans.find(cl => cl.id === eligibleNpc.clanId) || clanObj;
    } else {
      spouseName = popAllowedChildName();
      if (!clanObj) clanObj = pick(state.clans.filter(cl => cl.id !== "clan_bandit"));
    }

    c.spouseName = spouseName;
    c.spouseWidowed = false;
    c.marriedClanId = clanObj ? clanObj.id : null;
    // Update dual Yuanyang/Chuzi virginity records consistently with Top/Bottom roles and evaluate receiving-side chastity
    if (!c.virginity) c.virginity = createVirginity(true, true);
    const childIsTop = c.role === "攻" || (c.role === "互攻" && (!eligibleNpc || eligibleNpc.role !== "攻"));
    const bottomWasPure = childIsTop ? (!eligibleNpc || !!eligibleNpc.virginity.chuzi) : !!c.virginity.chuzi;
    if (childIsTop) {
      if (c.virginity.yuanyang) { c.virginity.yuanyang = false; c.virginity.firstTopWith = spouseName; if (!c.virginity.firstNightDate) c.virginity.firstNightDate = dateStr; }
      if (eligibleNpc && eligibleNpc.virginity.chuzi) { eligibleNpc.virginity.chuzi = false; eligibleNpc.virginity.firstBottomWith = c.name; if (!eligibleNpc.virginity.firstNightDate) eligibleNpc.virginity.firstNightDate = dateStr; }
    } else {
      if (c.virginity.chuzi) { c.virginity.chuzi = false; c.virginity.firstBottomWith = spouseName; if (!c.virginity.firstNightDate) c.virginity.firstNightDate = dateStr; }
      if (eligibleNpc && eligibleNpc.virginity.yuanyang) { eligibleNpc.virginity.yuanyang = false; eligibleNpc.virginity.firstTopWith = c.name; if (!eligibleNpc.virginity.firstNightDate) eligibleNpc.virginity.firstNightDate = dateStr; }
    }
    let dowryReturn = 0;
    if (clanObj) {
      clanObj.relation = clamp(clanObj.relation + (bottomWasPure ? 25 : 16), -100, 100);
      if (clanObj.relation >= 10) {
        dowryReturn = Math.round(45 + (clanObj.power || 40) * 0.7 + (bottomWasPure ? 30 : 0));
        state.resources.silver += dowryReturn;
      }
    }
    const prestigeRep = (clanObj && (clanObj.power || 0) >= 65) ? 15 : 0;
    const totalRep = (bottomWasPure ? 70 : 45) + prestigeRep;
    state.resources.reputation += totalRep;
    state.player.gauges.cleanRep = clamp((state.player.gauges.cleanRep || 60) + (bottomWasPure ? 5 : -4), 0, 100);
    state.player.mood = clamp(state.player.mood + 12, 0, 100);
    syncGenealogyNode(c);

    const childChastityNote = bottomWasPure
      ? "大婚之日受方冰清處子完璧，親家門閥交口稱譽（額外聲望 +25、清譽 +5）！"
      : "受方婚前已破身，略招門閥微議（清譽 -4），幸兩情相悅無礙良緣。";
    const dowryNote = dowryReturn > 0 ? `親家「${clanObj.name}」依門第回贈奩儀禮銀 +${dowryReturn} 兩！` : "";
    addLog("romance", `【開枝散葉 · ${isRemarry ? "喪偶續弦聯姻" : "擇族世家聯姻"}】耗銀 150 兩為第 ${c.generation} 代子弟「${c.name}」迎娶「${spouseName}」${clanObj ? `（與${clanObj.name}締結姻親，關係 +${bottomWasPure ? 25 : 16}）` : ""}！${dowryNote}${childChastityNote}日後每年皆有機會為宗族誕下孫輩（總計聲望 +${totalRep}）！`, eligibleNpc ? [spouseName] : []);
    emit("toast", { kind: "plum", title: `${c.name} ${isRemarry ? "續弦成家" : "聯姻成家"}`, body: `與 ${spouseName} 喜結連理${dowryReturn > 0 ? ` · 親家回禮 +${dowryReturn}兩` : ""} · 聲望 +${totalRep}！` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Slow-burn romantic outing with an eligible met NPC (once per month per NPC)
  function romanticDate(npcId, spotId) {
    if (!state) return false;
    const npc = state.npcs.find(n => n.id === npcId && n.alive);
    const spot = ROMANTIC_DATE_SPOTS.find(s => s.id === spotId);
    if (!npc || !spot) return false;
    if (npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩") {
      emit("toast", { kind: "crimson", title: "尊禮守序", body: `${npc.name} 乃家族長輩或姻親，請以日常請安與贈禮敬重相待。` });
      return false;
    }
    if (state.modeId === "pure_love") {
      const mainSp = state.npcs.find(n => n.alive && n.isSpouse);
      if (mainSp && mainSp.id !== npc.id) {
        emit("toast", { kind: "plum", title: "純愛專情誓約", body: `「一生一世一雙人」模式下既已迎立正室「${mainSp.name}」，當專情相守不赴外約！` });
        return false;
      }
    }
    if (npc.datedThisMonth) {
      emit("toast", { kind: "gold", title: "本月已同遊雅約", body: `本月已與 ${npc.name} 共度良辰雅約，細水長流待下月再約吧。` });
      return false;
    }
    const p = state.player;
    if (state.resources.silver < spot.cost) {
      emit("toast", { kind: "crimson", title: "雅約銀兩不足", body: `共赴「${spot.name}」需銀 ${spot.cost} 兩。` });
      return false;
    }
    if (p.stamina < spot.stamina) {
      emit("toast", { kind: "crimson", title: "體力不足", body: `外出雅約需消耗 ${spot.stamina} 點體力。` });
      return false;
    }
    state.resources.silver -= spot.cost;
    p.stamina = clamp(p.stamina - spot.stamina, 0, 100);
    npc.datedThisMonth = true;
    npc.met = true;
    if (npc.relation === "陌生" || npc.relation === "初識") npc.relation = "相識";

    const classicArtMult = (state.clanClassics || []).some(cl => cl.id === "cls_art") ? 1.08 : 1.0;
    const tokenMult = npc.loveToken ? 1.15 : 1.0;
    const modeMult = state.modeId === "pure_love" ? 1.45 : (state.modeId === "harem" ? 1.18 : 1.0);
    const stanceDateMult = (state.clanStance || "stance_open") === "stance_open" ? 1.10 : 1.0;
    const allureMult = (p.gauges.allure || 0) >= 60 ? 1.10 : 1.0;
    const affMult = modeMult * stanceDateMult * allureMult * (state.doctrineId === "doc_romance" ? 1.2 : 1.0) * classicArtMult * tokenMult * (hasTrait(p, "聲如鶯啼") ? 1.18 : 1.0) * (hasTrait(p, "體有異香") ? 1.12 : 1.0);
    const affGain = Math.round(spot.aff * affMult);
    npc.affinity = clamp(npc.affinity + affGain, -100, 100);
    npc.synergy = clamp((npc.synergy || 0) + spot.syn, 0, 100);
    if (spot.desire) { npc.desire = clamp((npc.desire || 0) + spot.desire, 0, 100); p.gauges.lust = clamp((p.gauges.lust || 10) + 8, 0, 100); }
    if (npc.affinity >= 65 && !npc.isSpouse && !npc.isSideConsort && !npc.isSwornBrother) npc.relation = "傾心";
    p.mood = clamp(p.mood + spot.mood, 0, 100);
    if (spot.health) p.health = clamp(p.health + spot.health, 1, 100);
    if (spot.affPts) state.resources.affectionPts += spot.affPts;
    if (spot.stat) p.stats[spot.stat] = clamp(p.stats[spot.stat] + (spot.statGain || 1), 1, 100);
    if (spot.harmony && (npc.isSpouse || npc.isSideConsort)) p.gauges.harmony = clamp(p.gauges.harmony + spot.harmony, 0, 100);

    const voice = NarrativeEngine.getVoice(npc.personality);
    const line = npc.affinity >= 55 ? pick(voice.tender) : pick(voice.visit);
    addLog("romance", `【紅塵雅約 · ${spot.name}】與 ${npc.name} 攜手同遊共度良辰，對方眉目含情道：${line}（好感 +${affGain}、默契 +${spot.syn}、心情 +${spot.mood}${spot.harmony && (npc.isSpouse || npc.isSideConsort) ? `、後宅和睦 +${spot.harmony}` : ""}）。`, [npc.name]);
    emit("toast", { kind: "plum", title: `${spot.name} · ${npc.name}`, body: `好感 +${affGain} · 默契 +${spot.syn} · 心情 +${spot.mood}` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Exchange a personalized love keepsake once affinity reaches 60+ (permanent +15% romantic affinity boost)
  function exchangeLoveToken(npcId) {
    if (!state) return false;
    const npc = state.npcs.find(n => n.id === npcId && n.alive);
    if (!npc) return false;
    if (npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩") {
      emit("toast", { kind: "crimson", title: "尊禮守序", body: `${npc.name} 乃家族長輩或姻親，不可互換定情信物！` });
      return false;
    }
    if (state.modeId === "pure_love") {
      const mainSp = state.npcs.find(n => n.alive && n.isSpouse);
      if (mainSp && mainSp.id !== npc.id) {
        emit("toast", { kind: "plum", title: "純愛專情誓約", body: `「一生一世一雙人」模式下既已迎立正室「${mainSp.name}」，不可再與他人互換定情信物！` });
        return false;
      }
    }
    if (npc.loveToken) {
      emit("toast", { kind: "gold", title: "早結定情之盟", body: `你與 ${npc.name} 已互換定情信物「${npc.loveToken}」。` });
      return false;
    }
    if (npc.affinity < 60) {
      emit("toast", { kind: "crimson", title: "情愫未熟", body: `互換定情信物須好感達 60 以上（當前 ${npc.affinity}）。` });
      return false;
    }
    if ((state.resources.affectionPts || 0) < 30) {
      emit("toast", { kind: "crimson", title: "情意不足", body: "互換定情信物需消耗 30 點情意。" });
      return false;
    }
    state.resources.affectionPts -= 30;
    const tokenName = LOVE_TOKENS_BY_GROUP[npc.temperamentGroup] || "羊脂並蒂玉珮";
    npc.loveToken = tokenName;
    npc.followed = true;
    npc.affinity = clamp(npc.affinity + 12, -100, 100);
    npc.synergy = clamp((npc.synergy || 0) + 15, 0, 100);
    if (!npc.isSpouse && !npc.isSideConsort) npc.relation = "傾心";
    state.player.mood = clamp(state.player.mood + 14, 0, 100);
    if (npc.isSpouse || npc.isSideConsort) state.player.gauges.harmony = clamp(state.player.gauges.harmony + 8, 0, 100);
    addLog("romance", `【定情信物 · 兩情相悅】與「${npc.name}」於紅燭花影下互換定情信物「${tokenName}」，誓言相知相守！今後與其情感互動永久增幅 +15%（好感 +12、默契 +15、心情 +14）！`, [npc.name]);
    emit("toast", { kind: "plum", title: `定情信物 · ${tokenName}`, body: `與 ${npc.name} 兩情相悅，日後情誼增幅 +15%！` });
    unlockAchievement("ach_love_token");
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Monthly post-marriage domestic rituals exclusive to living spouses & side consorts
  function marriedLifeAction(npcId, actId) {
    if (!state) return false;
    const npc = state.npcs.find(n => n.id === npcId && n.alive);
    const act = MARRIED_LIFE_ACTIONS.find(a => a.id === actId);
    if (!npc || !act) return false;
    if (!npc.isSpouse && !npc.isSideConsort) {
      emit("toast", { kind: "crimson", title: "尚未成親", body: "「婚後雅居」專屬互動僅適用於已迎入府中的正室與側君。" });
      return false;
    }
    if (npc.isPriorGenElder || npc.marriedToChildId || npc.relation === "先代長輩") return false;
    if (npc.marriedActThisMonth) {
      emit("toast", { kind: "gold", title: "本月已共度雅居時光", body: `本月已與 ${npc.name} 共度婚後日常，細水長流待下月再續。` });
      return false;
    }
    const p = state.player;
    if (act.cost > 0 && state.resources.silver < act.cost) {
      emit("toast", { kind: "crimson", title: "銀兩不足", body: `安排「${act.name}」需花費 ${act.cost} 兩白銀。` });
      return false;
    }
    if (p.stamina < act.stamina) {
      emit("toast", { kind: "crimson", title: "體力不足", body: `共度「${act.name}」需消耗 ${act.stamina} 點體力。` });
      return false;
    }
    if (act.cost > 0) state.resources.silver -= act.cost;
    p.stamina = clamp(p.stamina - act.stamina, 0, 100);
    npc.marriedActThisMonth = true;

    const classicArtMult = (state.clanClassics || []).some(cl => cl.id === "cls_art") ? 1.08 : 1.0;
    const tokenMult = npc.loveToken ? 1.15 : 1.0;
    const modeMult = state.modeId === "pure_love" ? 1.4 : (state.modeId === "harem" ? 1.15 : 1.0);
    const affMult = modeMult * (state.doctrineId === "doc_romance" ? 1.2 : 1.0) * classicArtMult * tokenMult * (hasTrait(p, "溫香調理") ? 1.15 : 1.0);
    const affGain = Math.round(act.aff * affMult);
    npc.affinity = clamp(npc.affinity + affGain, -100, 100);
    npc.synergy = clamp((npc.synergy || 0) + act.syn, 0, 100);
    if (act.desire) { npc.desire = clamp((npc.desire || 0) + act.desire, 0, 100); p.gauges.lust = clamp((p.gauges.lust || 10) + 10, 0, 100); }
    if (act.harmony) p.gauges.harmony = clamp(p.gauges.harmony + act.harmony, 0, 100);
    if (act.mood) p.mood = clamp(p.mood + act.mood, 0, 100);
    if (act.health) p.health = clamp(p.health + act.health, 1, 100);
    if (act.affPts) state.resources.affectionPts += act.affPts;
    if (act.stat) p.stats[act.stat] = clamp(p.stats[act.stat] + (act.statGain || 1), 1, 100);

    let extraNote = "";
    if (act.silverGain) {
      const smartBonus = (npc.stats.com || 0) >= 75 ? 35 : 0;
      const totalSave = act.silverGain + smartBonus;
      state.resources.silver += totalSave;
      extraNote = `，理順內外帳目省銀 +${totalSave} 兩${smartBonus ? "（伴侶商才出眾額外節流 +35 兩）" : ""}`;
    }
    if (act.familyKids) {
      const aliveKids = state.children.filter(c => c.alive);
      if (aliveKids.length) {
        aliveKids.forEach(c => {
          c.affinity = clamp((c.affinity || 80) + 6, 0, 100);
          c.stats.lit = clamp(c.stats.lit + 1, 1, 100);
          c.stats.art = clamp(c.stats.art + 1, 1, 100);
        });
        extraNote = `，府中 ${aliveKids.length} 位異瞳子嗣同席承歡（好感 +6、文藝各 +1）`;
      }
    }

    const voice = NarrativeEngine.getVoice(npc.personality);
    addLog("romance", `【婚後雅居 · ${act.name}】與${npc.isSpouse ? "正室" : "側君"}「${npc.name}」溫情相伴，對方柔聲道：${pick(voice.tender)}（好感 +${affGain}、默契 +${act.syn}、和睦 +${act.harmony}${extraNote}）。`, [npc.name]);
    emit("toast", { kind: "plum", title: `${act.name} · ${npc.name}`, body: `好感 +${affGain} · 默契 +${act.syn} · 後宅和睦 +${act.harmony}` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Entrust a living spouse or side consort with the household keys (-20% mansion upkeep, +3 monthly harmony, monthly savings)
  function assignHouseholdKeeper(npcId) {
    if (!state) return false;
    if (!npcId) {
      state.householdKeeperId = null;
      addLog("player", "【收回中饋】暫由家主親自督理府邸中饋與內宅用度。");
      emit("toast", { kind: "gold", title: "中饋歸家主親理", body: "日後可隨時再委任正側室掌理內宅。" });
      emit("update", state);
      return true;
    }
    const npc = state.npcs.find(n => n.id === npcId && n.alive && (n.isSpouse || n.isSideConsort));
    if (!npc) {
      emit("toast", { kind: "crimson", title: "不可委任", body: "唯有在世之正室或側君方可執掌府中中饋玄鑰。" });
      return false;
    }
    if (state.householdKeeperId === npc.id) {
      emit("toast", { kind: "gold", title: "已執掌中饋", body: `${npc.name} 現正總理內宅中饋，無須重複授鑰。` });
      return false;
    }
    state.householdKeeperId = npc.id;
    const estSave = Math.round(((npc.stats.com || 50) + (npc.stats.sch || 50)) * 0.25);
    let bonusNote = "";
    if (npc.keeperEntrustedYear !== state.date.year) {
      npc.keeperEntrustedYear = state.date.year;
      npc.affinity = clamp(npc.affinity + 8, -100, 100);
      state.player.gauges.harmony = clamp(state.player.gauges.harmony + 6, 0, 100);
      bonusNote = "（好感 +8、和睦 +6）";
    }
    addLog("romance", `【授鑰掌中饋】正式將內宅中饋玄鑰交付${npc.isSpouse ? "正室" : "側君"}「${npc.name}」總理！府邸月用度永久 -20%，每月額外節流約 +${estSave} 兩並穩增後宅和睦 +3${bonusNote}！`, [npc.name]);
    emit("toast", { kind: "jade", title: `${npc.name} 掌理中饋`, body: `府邸月費 -20% · 月省約 +${estSave} 兩 · 月增和睦 +3！` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Spend Affection Points to send a heartfelt poem/token to a met NPC (0 silver, 0 stamina)
  function sendAffection(npcId) {
    if (!state) return false;
    const npc = state.npcs.find(n => n.id === npcId && n.alive);
    if (!npc) return false;
    if (npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩") {
      emit("toast", { kind: "crimson", title: "尊禮守序", body: `${npc.name} 乃家族長輩或姻親，不可逾禮傳情！` });
      return false;
    }
    if (state.modeId === "pure_love") {
      const mainSp = state.npcs.find(n => n.alive && n.isSpouse);
      if (mainSp && mainSp.id !== npc.id) {
        emit("toast", { kind: "plum", title: "純愛專情誓約", body: `「一生一世一雙人」模式下既已迎立正室「${mainSp.name}」，當專情相守不對他人傳情！` });
        return false;
      }
    }
    if ((state.resources.affectionPts || 0) < 20) {
      emit("toast", { kind: "crimson", title: "情意不足", body: "傾心傳情需消耗 20 點情意（每月自然增長或透過暖閣歡好獲取）。" });
      return false;
    }
    state.resources.affectionPts -= 20;
    npc.met = true;
    if (npc.relation === "陌生") npc.relation = "初識";
    npc.affinity = clamp(npc.affinity + 8, -100, 100);
    npc.desire = clamp(npc.desire + 10, 0, 100);
    npc.synergy = clamp(npc.synergy + 4, 0, 100);
    state.player.gauges.lust = clamp((state.player.gauges.lust || 10) + 6, 0, 100);
    state.player.mood = clamp(state.player.mood + 4, 0, 100);
    addLog("romance", `【傾心傳情】消耗 20 點情意親撰情箋與香囊贈予 ${npc.name}，對方倍感欣悅（好感 +8、情動 +10、默契 +4）！`, [npc.name]);
    emit("toast", { kind: "plum", title: `傳情予 ${npc.name}`, body: "好感 +8 · 情動 +10 · 默契 +4" });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Spend 80 Affection Points to redeem an unowned boudoir relic without spending silver
  function redeemRelicWithAffection(itemId) {
    if (!state) return false;
    const item = ITEM_CATALOG.find(i => i.id === itemId && i.type === "relic");
    if (!item) return false;
    if (state.inventory.relics.includes(itemId)) return emit("toast", { kind: "gold", title: "已珍藏此秘器", body: `「${item.name}」已收入紅塵秘閣。` });
    if ((state.resources.affectionPts || 0) < 80) {
      emit("toast", { kind: "crimson", title: "情意不足", body: `以情意兌換秘器「${item.name}」需 80 點情意（當前 ${Math.floor(state.resources.affectionPts || 0)}）。` });
      return false;
    }
    state.resources.affectionPts -= 80;
    state.inventory.relics.push(itemId);
    addLog("romance", `【以情鑄器】耗費 80 點情意訂製珍貴紅塵秘器「${item.name}」，收入紅塵秘閣！`);
    emit("toast", { kind: "plum", title: `情意兌換 · ${item.name}`, body: "已收入紅塵秘閣，暖閣歡好時可選用！" });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Inter-clan diplomacy on the Nine Provinces Clan Ranking (5 chaotic-era actions; once per month per rival clan)
  function clanDiplomacy(clanId, actionType) {
    if (!state) return false;
    const cl = state.clans.find(c => c.id === clanId);
    if (!cl) return false;
    if (cl.diploUsedThisMonth) {
      emit("toast", { kind: "gold", title: "本月已往來", body: `本月已與「${cl.name}」交涉過，請待下月再遣使。` });
      return false;
    }
    const p = state.player;
    if (cl.id === "clan_bandit" && !state.revenge.resolved && actionType !== "smear") {
      emit("toast", { kind: "crimson", title: "血仇大敵不可修好", body: "黑風總寨乃滅門血仇大敵，未雪血債豈可修好、通商、會盟或遣使往來！" });
      return false;
    }
    if (actionType === "gift") {
      if (state.resources.silver < 80) { emit("toast", { kind: "crimson", title: "銀兩不足", body: "遣使厚禮修好需備禮銀 80 兩。" }); return false; }
      state.resources.silver -= 80;
      cl.diploUsedThisMonth = true;
      const relGain = hasHeirloom("hl_jade_seal") ? 22 : 18;
      cl.relation = clamp(cl.relation + relGain, -100, 100);
      state.resources.reputation += 20;
      state.npcs.filter(n => n.alive && n.clanId === cl.id).forEach(n => { n.affinity = clamp(n.affinity + 5, -100, 100); });
      addLog("player", `【門閥修好】遣使備銀 80 兩致意「${cl.name}」${hasHeirloom("hl_jade_seal") ? "（加蓋傳世玄玉家主印，倍增敬意）" : ""}，兩族交誼 +${relGain} 升至 ${cl.relation}，該族名士好感普升 +5、聲望 +20！`);
      emit("toast", { kind: "jade", title: `與 ${cl.name} 修好`, body: `世家關係 +${relGain}（現 ${cl.relation}）· 聲望 +20` });
    } else if (actionType === "trade") {
      if (cl.relation < 30) { emit("toast", { kind: "crimson", title: "關係未足", body: `與「${cl.name}」締結互市商盟須兩族關係達 30 以上（當前 ${cl.relation}）。` }); return false; }
      if (p.stamina < 10) { emit("toast", { kind: "crimson", title: "體力不足", body: "親赴商會洽談世家互市商盟需消耗 10 點體力。" }); return false; }
      p.stamina = clamp(p.stamina - 10, 0, 100);
      cl.diploUsedThisMonth = true;
      const wasAllied = !!cl.allied;
      cl.allied = true;
      const gain = Math.round(90 + p.stats.com * 1.1 + cl.power * 0.8);
      state.resources.silver += gain;
      state.resources.reputation += 25;
      p.stats.com = clamp(p.stats.com + 1, 1, 100);
      addLog("player", `【${wasAllied ? "商盟合營續紅" : "合縱商盟"}】與「${cl.name}」通商互市共享渠路，獲商盟分紅 +${gain} 兩、聲望 +25、商才 +1！`);
      emit("toast", { kind: "gold", title: `商盟互市 · +${gain} 兩`, body: `與 ${cl.name} 互利共贏，聲望 +25！` });
    } else if (actionType === "pact") {
      if (cl.bloodPact) { emit("toast", { kind: "gold", title: "早已歃血會盟", body: `我族已與「${cl.name}」締結亂世歃血守望盟約。` }); return false; }
      if (cl.relation < 50) { emit("toast", { kind: "crimson", title: "交誼未深", body: `與「${cl.name}」歃血會盟須兩族關係達 50 以上（當前 ${cl.relation}）。` }); return false; }
      if (state.resources.silver < 150) { emit("toast", { kind: "crimson", title: "會盟儀銀不足", body: "設壇歃血、互換軍糧盟書需備禮銀 150 兩。" }); return false; }
      if (p.stamina < 15) { emit("toast", { kind: "crimson", title: "體力不足", body: "親赴高台主盟歃血需消耗 15 點體力。" }); return false; }
      state.resources.silver -= 150;
      p.stamina = clamp(p.stamina - 15, 0, 100);
      cl.diploUsedThisMonth = true;
      cl.allied = true;
      cl.bloodPact = true;
      const pactRelGain = hasHeirloom("hl_jade_seal") ? 18 : 15;
      cl.relation = clamp(cl.relation + pactRelGain, -100, 100);
      state.resources.reputation += 55;
      state.fief.morale = clamp((state.fief.morale || 65) + 6, 10, 100);
      addLog("player", `【亂世歃血會盟】於高台設壇與「${cl.name}」正式締結「歃血守望盟約」！今後戰陣與朝堂策論皆得盟族聲援（戰力 +6，最高 +18）、月增聲望 +8 且降低亂匪夜劫風險！`);
      emit("toast", { kind: "gold", title: `歃血會盟 · ${cl.name}`, body: "戰陣策論 +6 · 月增聲望 +8 · 亂世互保！" });
    } else if (actionType === "envoy") {
      if (cl.relation < 35) { emit("toast", { kind: "crimson", title: "關係未足", body: `遣使聯訪「${cl.name}」借糧結交須兩族關係達 35 以上（當前 ${cl.relation}）。` }); return false; }
      if (p.stamina < 10) { emit("toast", { kind: "crimson", title: "體力不足", body: "遣使聯訪世家往來需消耗 10 點體力。" }); return false; }
      p.stamina = clamp(p.stamina - 10, 0, 100);
      cl.diploUsedThisMonth = true;
      const clanScions = state.npcs.filter(n => n.alive && !n.met && n.clanId === cl.id && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩");
      if (clanScions.length) {
        const sc = pick(clanScions);
        sc.met = true;
        if (sc.relation === "陌生") sc.relation = "世交初識";
        sc.affinity = clamp(sc.affinity + 14, -100, 100);
        if (state.npcs.filter(x => x.followed && x.alive).length < state.settings.followCap) sc.followed = true;
        state.resources.grain += 18;
        addLog("romance", `【世家聯訪 · 借糧結交】遣使拜會友族「${cl.name}」，除獲贈亂世互助糧草 +18 擔外，更由族長引薦結識了該族俊彥「${sc.name}」（好感 +14）！`, [sc.name]);
        emit("toast", { kind: "plum", title: `聯訪結識 · ${sc.name}`, body: `獲贈糧草 +18 擔 · ${sc.name}好感 +14！` });
      } else {
        state.resources.grain += 24;
        state.resources.reputation += 25;
        const envRelGain = hasHeirloom("hl_jade_seal") ? 7 : 6;
        cl.relation = clamp(cl.relation + envRelGain, -100, 100);
        addLog("player", `【世家聯訪 · 互通有無】遣使與世交「${cl.name}」互換商情並獲贈助軍糧草 +24 擔、聲望 +25（關係 +${envRelGain}）！`);
        emit("toast", { kind: "jade", title: `世交贈糧 · ${cl.name}`, body: `糧草 +24 擔 · 聲望 +25 · 關係 +${envRelGain}` });
      }
    } else if (actionType === "smear") {
      if (p.stats.sch < 45) { emit("toast", { kind: "crimson", title: "計謀不足", body: "發動門閥輿論打壓須家主計謀達 45 以上。" }); return false; }
      if (p.stamina < 15) { emit("toast", { kind: "crimson", title: "體力不足", body: "暗中布局打壓敵族需消耗 15 點體力。" }); return false; }
      p.stamina = clamp(p.stamina - 15, 0, 100);
      cl.diploUsedThisMonth = true;
      cl.relation = clamp(cl.relation - 18, -100, 100);
      p.gauges.cleanRep = clamp(p.gauges.cleanRep - 3, 0, 100);
      let breakNote = "";
      if (cl.relation < 10 && (cl.allied || cl.bloodPact)) {
        cl.allied = false;
        cl.bloodPact = false;
        breakNote = "，兩族原有商盟與會盟就此徹底決裂！";
      }
      const prob = clamp(Math.round(48 + (p.stats.sch - cl.power * 0.65) * 0.8 + (p.stats.luc || 50) * 0.12), 35, 92);
      if (Math.random() * 100 < prob) {
        cl.power = Math.max(5, cl.power - 7);
        p.gauges.influence = clamp(p.gauges.influence + 5, 0, 100);
        state.resources.reputation += 22;
        addLog("alert", `【門閥傾軋得手】暗中散佈朝野策論精準打壓「${cl.name}」（勝算 ${prob}%），削弱對方威勢 -7（現 ${cl.power}），我族權勢 +5、聲望 +22、清譽 -3${breakNote}`);
        emit("toast", { kind: "gold", title: `打壓 ${cl.name} 得手`, body: `敵族威勢 -7 · 我族權勢 +5${breakNote}` });
      } else {
        cl.relation = clamp(cl.relation - 10, -100, 100);
        if (cl.relation < 10 && (cl.allied || cl.bloodPact)) {
          cl.allied = false;
          cl.bloodPact = false;
          breakNote = "，兩族原有商盟與會盟就此徹底決裂！";
        }
        state.resources.reputation = Math.max(0, state.resources.reputation - 15);
        p.gauges.wanted = clamp((p.gauges.wanted || 0) + 4, 0, 100);
        addLog("alert", `【門閥傾軋反噬】暗算「${cl.name}」風聲走漏反遭對方御史聯名回擊（聲望 -15、忌憚 +4、關係重挫${breakNote}）！`);
        emit("toast", { kind: "crimson", title: `${cl.name} 強硬反擊！`, body: `風聲走漏聲望 -15 · 朝廷忌憚 +4${breakNote}` });
      }
    }
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Recommend an adult clan child or loyal retainer for imperial officialdom (One Clan, Many Officials)
  function recommendForOffice(targetType, targetId) {
    if (!state) return false;
    const p = state.player;
    if (p.officialRank < 6) {
      emit("toast", { kind: "crimson", title: "官階未足", body: "須官居正五品「郡守」以上方可舉孝廉保舉族人／門客出仕（正三品侍郎可直薦五品郡丞）！" });
      return false;
    }
    if (state.resources.silver < 100) {
      emit("toast", { kind: "crimson", title: "打點銀不足", body: "保舉入仕疏通吏部需備銀 100 兩。" });
      return false;
    }
    if (p.stamina < 15) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "撰寫保舉奏摺需消耗 15 點體力。" });
      return false;
    }
    const grantRank = p.officialRank >= 9 ? 5 : 2;
    const grantTitle = OFFICIAL_RANKS[grantRank]?.title || "縣丞";

    if (targetType === "child") {
      const c = state.children.find(x => x.id === targetId && x.alive);
      if (!c) return false;
      if (c.age < 15) { emit("toast", { kind: "crimson", title: "尚未成年", body: "子嗣須年滿 15 歲方可保舉出仕。" }); return false; }
      if (c.recommendedOffice) { emit("toast", { kind: "gold", title: "已入仕途", body: `${c.name} 已蒙保舉出仕為官。` }); return false; }
      state.resources.silver -= 100;
      p.stamina = clamp(p.stamina - 15, 0, 100);
      c.recommendedOffice = true;
      c.officialRank = Math.max(c.officialRank || 0, grantRank);
      const effTitle = OFFICIAL_RANKS[c.officialRank]?.title || grantTitle;
      const gNode = state.genealogy.find(g => g.id === c.id);
      if (gNode) gNode.officialTitle = `${effTitle}${c.examTitle ? ` · ${c.examTitle}` : ""}${c.martialExamTitle ? ` · ${c.martialExamTitle}` : ""}`;
      state.resources.reputation += 65;
      p.gauges.influence = clamp(p.gauges.influence + 6, 0, 100);
      addLog("player", `【一門簪纓 · 保舉子弟】親上奏摺保舉第 ${c.generation} 代子嗣「${c.name}」授官「${effTitle}」！今後隨官階按月為家族貢獻官脈分紅（現 +${35 + c.officialRank * 12} 兩/月，每年並可自動考評升遷）！`);
      emit("toast", { kind: "gold", title: `保舉 ${c.name} 出仕成功`, body: `授「${effTitle}」· 月官脈 +${35 + c.officialRank * 12} 兩！` });
    } else {
      const n = state.npcs.find(x => x.id === targetId && x.alive && x.isRetainer);
      if (!n) return false;
      if (n.clanId === "clan_bandit") { emit("toast", { kind: "crimson", title: "出身不符", body: "黑風匪眾身分敏感，暫不可直接向吏部舉薦。" }); return false; }
      if (n.recommendedOffice) { emit("toast", { kind: "gold", title: "已入仕途", body: `門客 ${n.name} 已蒙保舉任職官府。` }); return false; }
      state.resources.silver -= 100;
      p.stamina = clamp(p.stamina - 15, 0, 100);
      n.recommendedOffice = true;
      n.rank = Math.max(n.rank || 0, grantRank);
      const effTitleN = OFFICIAL_RANKS[n.rank]?.title || grantTitle;
      n.affinity = clamp(n.affinity + 18, -100, 100);
      state.resources.reputation += 65;
      p.gauges.influence = clamp(p.gauges.influence + 6, 0, 100);
      addLog("romance", `【舉賢任能 · 門客出仕】向吏部舉薦忠心門客「${n.name}」授官「${effTitleN}」（好感 +18）！今後隨官階按月貢獻官脈分紅（現 +${35 + n.rank * 12} 兩/月，每年可升遷）！`, [n.name]);
      emit("toast", { kind: "gold", title: `保舉門客 ${n.name} 出仕`, body: `授「${effTitleN}」· 好感 +18 · 月官脈 +${35 + n.rank * 12} 兩！` });
    }
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Monthly financial ledger projection for Clan Industry UI
  function getMonthlyFinanceProjection() {
    if (!state) return null;
    const p = state.player;
    const b = state.mansion;
    const doc = state.doctrineId;
    const clanTier = getClanTier(state.resources.reputation);
    const trend = getWorldTrend();
    const era = getDynastyEra();
    const homePrefObj = state.prefectures.find(pr => pr.id === state.homePrefId);
    const shiyiMult = (homePrefObj && homePrefObj.activeDecree === "dec_shiyi") ? 1.20 : 1.0;
    const magistrateTaxRelief = p.officialRank >= 3 ? 1.10 : 1.0;
    const shopStewards = state.npcs.filter(n => n.isRetainer && n.alive && n.retainerDuty === "steward_shop");
    const stewardBonus = shopStewards.reduce((sum, r) => sum + 0.08 + (r.stats.com || 50) * 0.001, 0);
    const classicComBonus = (state.clanClassics || []).some(cl => cl.id === "cls_com") ? 0.06 : 0;
    const heirloomComBonus = hasHeirloom("hl_abacus") ? 0.08 : 0;
    const antiqueComBonus = hasAntique("ant_jade") ? 0.04 : 0;
    const plaqueComBonus = hasPlaque("plaque_commerce") ? 0.05 : 0;
    const factionComBonus = state.courtFaction === "fac_shangfa" ? 0.08 : 0;
    const shopSyn = getShopSynergies();
    const commBonus = (1 + (b.wealth_temple * 0.08) + stewardBonus + classicComBonus + heirloomComBonus + antiqueComBonus + plaqueComBonus + factionComBonus + shopSyn.profitBonus + (doc === "doc_commerce" ? 0.18 : 0)
      + (hasTrait(p, "商聖轉世") ? 0.15 : 0) + (hasTrait(p, "算無遺策") ? 0.15 : 0)
      + (hasTrait(p, "愛財如命") ? 0.10 : 0)
      + (clanTier.rank >= 4 ? 0.10 : (clanTier.rank >= 2 ? 0.05 : 0))) * magistrateTaxRelief;

    const edictProj = getImperialEdict();
    const offSalary = Math.round((OFFICIAL_RANKS[p.officialRank]?.salary || 0) * (era.salaryMult || 1.0));
    const fbProj = state.fief.buildings || {};
    const fiefIncome = Math.round(((NOBILITY_TITLES[p.nobilityRank]?.fiefIncome || 0) + (fbProj.fief_market || 0) * 75) * getFiefTaxMultiplier(state.fief.taxRate || 10) * (edictProj.fiefMult || 1.0));
    let shopProfit = 0;
    for (const s of state.shops) {
      const def = SHOP_TYPES.find(x => x.id === s.typeId);
      if (!def) continue;
      const mgr = s.managerNpcId ? state.npcs.find(n => n.id === s.managerNpcId && n.alive && n.isRetainer) : null;
      const statVal = mgr ? mgr.stats[def.stat] : p.stats[def.stat];
      const mgrExtra = mgr ? 1.18 : 1.0;
      const specialtyMult = (s.typeId === "shop_smith" && trend.id === "trend_war") ? 1.35
        : ((s.typeId === "shop_book" && trend.id === "trend_exam") || (s.typeId === "shop_grain" && trend.id === "trend_drought")
          || (s.typeId === "shop_cloth" && (trend.id === "trend_trade" || ["pref_danyang", "pref_kuaiji", "pref_guangling"].includes(s.prefId)))) ? 1.25 : 1.0;
      shopProfit += Math.round(def.baseProfit * (1 + (s.level - 1) * 0.35 + statVal * 0.008) * commBonus * shiyiMult * trend.shopMult * (era.shopMult || 1.0) * (edictProj.shopMult || 1.0) * mgrExtra * specialtyMult);
    }
    let farmRent = 0;
    let farmGrain = 0;
    const farmDetails = {};
    const farmSkillMult = (hasTrait(p, "治田能手") ? 1.22 : 1.0) * (1 + (state.farmIrrigationLv || 0) * 0.10);
    for (const f of state.farms) {
      const prefObj = state.prefectures.find(pr => pr.id === f.prefId);
      const decMult = (prefObj && prefObj.activeDecree === "dec_kencao") ? 1.25 : 1.0;
      const disFarmMult = (prefObj && prefObj.disaster) ? 0.85 : 1.0;
      const r = Math.round(f.farmers * 4.5 * commBonus * decMult * disFarmMult * farmSkillMult * trend.farmMult * (edictProj.farmMult || 1.0));
      const g = Math.round(f.farmers * 2.2 * decMult * disFarmMult * farmSkillMult * trend.farmMult * (edictProj.farmMult || 1.0));
      farmDetails[f.id] = { rent: r, grain: g };
      farmRent += r;
      farmGrain += g;
    }
    for (const s of state.shops) {
      if (s.typeId === "shop_grocery") farmGrain += 4 * s.level;
      if (s.typeId === "shop_grain") farmGrain += 14 * s.level;
    }
    farmGrain += shopSyn.grainBonus || 0;
    const hasClanPregProj = !!(p.pregnancy || state.npcs.some(n => n.alive && n.pregnancy && n.pregnancy.isPlayerChild));
    if (homePrefObj && homePrefObj.activeDecree === "dec_taiyang" && hasClanPregProj) farmGrain += 6;
    farmGrain += (fbProj.fief_granary || 0) * 14;

    const hasBank = state.shops.some(s => s.typeId === "shop_bank");
    const stipendDef = CLAN_STIPEND_POLICIES.find(x => x.id === (state.clanStipendPolicy || "stipend_frugal")) || CLAN_STIPEND_POLICIES[0];
    const stipendActive = stipendDef.id !== "stipend_frugal" && (state.clanTreasury || 0) >= (stipendDef.reqTreasury || 300);
    const grossInterest = ((state.clanTreasury || 0) > 0 && (clanTier.rank >= 2 || hasBank))
      ? Math.min(hasBank ? 1000 : 600, Math.floor(state.clanTreasury * 0.03))
      : 0;
    const treasuryInterest = stipendActive ? Math.floor(grossInterest * (stipendDef.keepInterest || 1.0)) : grossInterest;

    const offSummaryProj = getClanOfficialsSummary();
    const clanOfficialBonus = offSummaryProj.totalSilver;
    const brLordsProj = state.branchLords || {};
    const branchIncome = (state.clanBranches || []).reduce((sum, pid) => {
      const lordId = brLordsProj[pid];
      const hasLord = lordId && state.children.some(c => c.id === lordId && c.alive);
      const prObj = state.prefectures.find(pr => pr.id === pid);
      const disBrMult = (prObj && prObj.disaster) ? 0.60 : 1.0;
      return sum + Math.round((hasLord ? 100 : 65) * disBrMult * (era.shopMult || 1.0));
    }, 0);
    const swornSilver = state.npcs.filter(n => n.alive && n.isSwornBrother).reduce((sum, sb) => {
      const topKey = [["lit", sb.stats.lit], ["mar", sb.stats.mar], ["com", sb.stats.com], ["art", sb.stats.art], ["sch", sb.stats.sch]].sort((a, b) => b[1] - a[1])[0][0];
      return sum + (topKey === "com" ? 35 : 0);
    }, 0);
    const troopUpkeep = Math.round((Math.round(state.fief.troops * 0.35) + (state.guards || 0) * 6) * shopSyn.troopCostMult * (edictProj.troopCostMult || 1.0)) + (state.servants || 0) * 4;
    const retainerPay = state.npcs.filter(n => n.isRetainer && n.alive).length * 22;
    const spendMult = hasTrait(p, "揮金如土") ? 1.15 : 1.0;
    const keeper = state.householdKeeperId ? state.npcs.find(n => n.id === state.householdKeeperId && n.alive && (n.isSpouse || n.isSideConsort)) : null;
    const keeperDiscount = keeper ? 0.80 : 1.0;
    const keeperSavings = keeper ? Math.round(((keeper.stats.com || 50) + (keeper.stats.sch || 50)) * 0.25) : 0;
    const mansionUpkeep = Math.round((Object.values(b).reduce((a, v) => a + v, 0) * 3 + 6) * spendMult * keeperDiscount * (era.upkeepMult || 1.0) * (edictProj.upkeepMult || 1.0));
    const mineProfit = CLAN_MINES.reduce((sum, m) => sum + (hasMine(m.id) ? Math.round(m.baseProfit * commBonus * (era.shopMult || 1.0) * (edictProj.shopMult || 1.0)) : 0), 0);
    const contractProfit = (state.tradeContracts || []).reduce((sum, ct) => {
      const pc = state.clans.find(c => c.id === ct.clanId);
      const gd = TRADE_GOODS.find(g => g.id === ct.goodId);
      if (!pc || !gd || (pc.relation || 0) < -20) return sum;
      return sum + Math.round((28 + gd.basePrice * 0.22 + (pc.allied ? 10 : 0)) * (1 + (p.stats.com || 40) * 0.004) * (edictProj.shopMult || 1.0));
    }, 0);
    const totalIncome = offSalary + fiefIncome + shopProfit + farmRent + mineProfit + contractProfit + clanOfficialBonus + branchIncome + swornSilver + keeperSavings;
    const totalExpense = troopUpkeep + retainerPay + mansionUpkeep;
    const grainUse = Math.max(5, state.children.filter(c => c.alive).length * 2 + Math.round(state.fief.troops * 0.08));
    const loanMonthlyInterest = (state.bankLoan && state.bankLoan.principal > 0) ? Math.max(5, Math.round(state.bankLoan.principal * (state.bankLoan.rate || 0.05))) : 0;
    return { offSalary, fiefIncome, shopProfit, farmRent, mineProfit, contractProfit, clanOfficialBonus, branchIncome, swornSilver, keeperSavings, keeperName: keeper ? keeper.name : null, treasuryInterest, loanMonthlyInterest, farmDetails, totalIncome, troopUpkeep, retainerPay, mansionUpkeep, totalExpense, netSilver: totalIncome - totalExpense, farmGrain, grainUse, netGrain: farmGrain - grainUse, eraName: era.name, eraEffect: era.effectText };
  }

  function handlePlayerDeath(cause) {
    pauseTimer();
    const adultHeir = state.children.find(c => c.id === state.heirId && c.alive && c.age >= 15) || state.children.find(c => c.alive && c.age >= 15);
    const oldGene = state.genealogy.find(g => g.id === state.player.id);
    if (oldGene) { oldGene.alive = false; oldGene.status = `享年 ${state.player.age} 歲（${cause} · 牌位入宗祠）`; }
    if (adultHeir) {
      addLog("alert", `【一代星殞】家主 ${state.player.name} 享年 ${state.player.age} 歲${cause}，世子「${adultHeir.name}」扶柩即位！`);
      abdicateToHeir(adultHeir.id, true);
    } else {
      state.gameOver = true;
      evaluateEndings();
      addLog("alert", `【香火斷絕】家主 ${state.player.name} 離世時宗族尚無成年子嗣繼承，${state.clanName}傳承終止。`);
      emit("gameOver", { reason: "您的世家暫無成年子嗣接續香火，此段傳奇至此落幕。" });
    }
  }

  function replyLetter(letterId, choiceIndex) {
    if (!state) return false;
    const ltr = state.letters.find(l => l.id === letterId);
    if (!ltr || ltr.replied) return false;
    const ch = Array.isArray(ltr.choices) ? ltr.choices[choiceIndex] : null;
    if (!ch) { ltr.read = true; ltr.replied = true; emit("update", state); return false; }
    const p = state.player;

    // Interactive correspondence from stationed Branch Lords or appointed official clan children
    if (ltr.isChildLetter) {
      const c = state.children.find(x => x.id === ltr.childId);
      if (!c || !c.alive) {
        ltr.read = true; ltr.replied = true;
        addLog("alert", `【舊箋歸檔】拆閱「${ltr.npcName}」昔年外放家書，伊人已不在族中，唯有珍存留念。`);
        emit("update", state);
        return true;
      }
      if (ch.type === "child_expand" && state.resources.silver < 60) {
        emit("toast", { kind: "crimson", title: "銀兩不足", body: "回函附寄 60 兩支援外放族嗣辦事，現銀不足。" });
        return false;
      }
      if (ch.type === "child_match_approve") {
        if (c.spouseName && !c.spouseWidowed) {
          ltr.read = true; ltr.replied = true;
          emit("toast", { kind: "gold", title: "該子已成婚", body: `${c.name} 已與 ${c.spouseName} 成家立室，此封議親家書已歸檔。` });
          emit("update", state);
          return true;
        }
        if (state.resources.silver < 150) {
          emit("toast", { kind: "crimson", title: "聘禮不足", body: "核准子嗣自薦良緣備辦聘禮需白銀 150 兩。" });
          return false;
        }
        const okMatch = arrangeChildMarriage(c.id, ltr.proposedClanId || null);
        if (!okMatch) return false;
        ltr.read = true; ltr.replied = true;
        state.childLettersReplied = (state.childLettersReplied || 0) + 1;
        state.selfMatchApproved = (state.selfMatchApproved || 0) + 1;
        c.affinity = clamp((c.affinity || 80) + 10, 0, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 6, 0, 100);
        addLog("romance", `【核准族嗣自薦良緣 · ${c.name}】家主成全「${c.name}」於外郡傾心之良緣，父子歡顏、闔府同慶（親情 +10、後宅和睦 +6）！`);
        checkAchievements();
        emit("update", state);
        return true;
      }
      ltr.read = true; ltr.replied = true;
      state.childLettersReplied = (state.childLettersReplied || 0) + 1;
      if (ch.type === "child_match_visit") {
        const mClan = state.clans.find(cl => cl.id === ltr.proposedClanId);
        if (mClan) mClan.relation = clamp((mClan.relation || 0) + 10, -100, 100);
        c.stats.cha = clamp((c.stats.cha || 60) + 2, 1, 100);
        c.affinity = clamp((c.affinity || 80) + 8, 0, 100);
        state.resources.reputation += 20;
        addLog("player", `【遣媒查訪家風 · ${c.name}】先遣媒官向「${mClan ? mClan.name : "望族"}」通好（關係 +10、該子魅力 +2、親情 +8、聲望 +20）。`);
        emit("toast", { kind: "jade", title: "已遣媒查訪通好", body: "對族關係 +10 · 魅力 +2 · 聲望 +20！" });
      } else if (ch.type === "child_match_delay") {
        c.stats.lit = clamp((c.stats.lit || 40) + 2, 1, 100);
        c.stats.sch = clamp((c.stats.sch || 40) + 2, 1, 100);
        c.affinity = clamp((c.affinity || 80) + 4, 0, 100);
        p.stamina = clamp(p.stamina + 8, 0, 100);
        addLog("player", `【勉子先立功業 · ${c.name}】溫言勸勉「${c.name}」先專心歷練功名，婚事再作良謀（該子文才/計謀各 +2、體力 +8）。`);
        emit("toast", { kind: "gold", title: "已覆信勉勵專心功業", body: "該子文才/計謀各 +2 · 體力 +8" });
      } else if (ch.type === "child_praise") {
        c.affinity = clamp((c.affinity || 80) + 12, 0, 100);
        c.stats.com = clamp((c.stats.com || 40) + 2, 1, 100);
        state.resources.silver += 95;
        p.gauges.harmony = clamp(p.gauges.harmony + 6, 0, 100);
        addLog("player", `【批覆別房家書 · ${c.name}】批紅嘉勉外郡別房主事「${c.name}」並收下回寄盈餘 +95 兩（親情 +12、商才 +2、和睦 +6）！`);
        emit("toast", { kind: "gold", title: `已覆 ${c.name} 別房家書`, body: "白銀 +95 · 親情 +12 · 商才 +2 · 和睦 +6！" });
      } else if (ch.type === "child_court") {
        c.stats.lit = clamp((c.stats.lit || 40) + 2, 1, 100);
        c.stats.sch = clamp((c.stats.sch || 40) + 2, 1, 100);
        p.officialMerit += 35;
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100);
        p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 5);
        addLog("player", `【面授官場之道 · ${c.name}】親筆覆函指點外放族嗣「${c.name}」清正執政（文才/計謀各 +2、家主政績 +35、清譽 +6、忌憚 -5）！`);
        emit("toast", { kind: "jade", title: `已覆 ${c.name} 官書`, body: "政績 +35 · 清譽 +6 · 忌憚 -5！" });
      } else if (ch.type === "child_expand") {
        state.resources.silver -= 60;
        c.affinity = clamp((c.affinity || 80) + 12, 0, 100);
        const isBranchLtr = (ltr.senderTag || "").includes("別房");
        if (isBranchLtr) {
          c.stats.sch = clamp((c.stats.sch || 40) + 3, 1, 100);
          c.stats.com = clamp((c.stats.com || 40) + 2, 1, 100);
          state.resources.reputation += 40;
          state.resources.grain += 20;
          addLog("player", `【撥銀擴倉 · ${c.name}】回書撥銀 60 兩支援「${c.name}」於外郡擴倉囤糧（粗糧 +20 擔、聲望 +40、該子計謀 +3/商才 +2）！`);
          emit("toast", { kind: "jade", title: `支持 ${c.name} 外郡擴倉`, body: "粗糧 +20 擔 · 聲望 +40 · 計謀+3/商才+2！" });
        } else {
          state.resources.reputation += 50;
          p.officialMerit += 45;
          p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100);
          addLog("player", `【佐助任上善政 · ${c.name}】附銀 60 兩助在官族嗣「${c.name}」施粥修渠（聲望 +50、政績 +45、清譽 +8、親情 +12）！`);
          emit("toast", { kind: "gold", title: `佐助 ${c.name} 任上施政`, body: "聲望 +50 · 政績 +45 · 清譽 +8！" });
        }
      } else {
        c.affinity = clamp((c.affinity || 80) + 10, 0, 100);
        p.mood = clamp(p.mood + 10, 0, 100);
        p.stamina = clamp(p.stamina + 8, 0, 100);
        addLog("player", `【溫言家書慰問 · ${c.name}】親筆回箋叮囑外放族嗣「${c.name}」保重身體（親情 +10、心情 +10、體力 +8）。`);
        emit("toast", { kind: "jade", title: `已溫言回信 ${c.name}`, body: "親情 +10 · 心情 +10 · 體力 +8！" });
      }
      checkAchievements();
      emit("update", state);
      return true;
    }

    const npc = state.npcs.find(n => n.id === ltr.npcId);
    if (!npc) { ltr.read = true; ltr.replied = true; emit("update", state); return false; }
    if (!npc.alive) {
      ltr.read = true; ltr.replied = true;
      state.player.mood = clamp(state.player.mood - 4, 0, 100);
      addLog("alert", `【遺箋追思】拆閱 ${npc.name} 舊信時方覺故人已長逝，唯有捧箋默然追思（心情 -4）。`, [npc.name]);
      emit("toast", { kind: "gold", title: "故人已逝", body: `${npc.name} 已辭世，此箋已歸檔珍藏。` });
      emit("update", state);
      return true;
    }

    const isPartner = !!(npc.isSpouse || npc.isSideConsort);
    const mainSpPure = state.modeId === "pure_love" ? state.npcs.find(n => n.alive && n.isSpouse) : null;
    const violatesPureLove = !!(mainSpPure && mainSpPure.id !== npc.id);

    // Pre-validate guards BEFORE marking letter read/replied
    if (ch.type === "investigate" && state.resources.silver < 30) {
      emit("toast", { kind: "crimson", title: "銀兩不足", body: "回信詳詢消息與附禮需 30 兩白銀。" });
      return false;
    }
    if (ch.type === "date") {
      if (npc.isPriorGenElder || npc.marriedToChildId || npc.relation === "先代長輩") {
        emit("toast", { kind: "crimson", title: "尊禮守序", body: `${npc.name} 乃家族長輩或姻親，請改以尋常回函致意。` });
        return false;
      }
      if (violatesPureLove) {
        emit("toast", { kind: "plum", title: "純愛專情誓約", body: `「一生一世一雙人」模式下既已迎立正室「${mainSpPure.name}」，當專情相守不赴外約！` });
        return false;
      }
      if (state.resources.silver < 40) {
        emit("toast", { kind: "crimson", title: "銀兩不足", body: "赴約聽曲小酌需 40 兩白銀。" });
        return false;
      }
    }
    if (ch.type === "intimate_invite" && !(npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩") && violatesPureLove) {
      emit("toast", { kind: "plum", title: "純愛專情誓約", body: `「一生一世一雙人」模式下既已迎立正室「${mainSpPure.name}」，不可反邀外人夜訪暖閣！` });
      return false;
    }
    if (ch.type === "help_money" && state.resources.silver < 120) {
      emit("toast", { kind: "crimson", title: "銀兩不足", body: "資助對方需 120 兩。" });
      return false;
    }

    ltr.read = true; ltr.replied = true;
    if (ch.type === "warm") {
      npc.affinity = clamp(npc.affinity + 10, -100, 100); state.resources.silver += 60; p.mood = clamp(p.mood + 8, 0, 100);
      if (isPartner) p.gauges.harmony = clamp(p.gauges.harmony + 5, 0, 100);
      if (npc.isSwornBrother) {
        addLog("player", `【金蘭回函 · 義薄雲天】修書慰問金蘭義兄弟「${npc.name}」互報平安，並收下對方轉贈的盤纏 60 兩（好感 +10、心情 +8）。`, [npc.name]);
      } else {
        addLog("romance", `【鴻雁傳情】溫言回覆 ${npc.name} 書信並收下贈禮 60 兩（好感 +10${isPartner ? "、後宅和睦 +5" : ""}）。`, [npc.name]);
      }
    }
    else if (ch.type === "investigate") {
      state.resources.silver -= 30; npc.affinity = clamp(npc.affinity + 10, -100, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100);
      if (!state.revenge.resolved) {
        gainRevengeClue(1, `從 ${npc.name} 來信回函中獲得黑風寨動向情報`);
      } else {
        state.resources.silver += 80;
        addLog("player", `【互通商情】回函詳詢後獲 ${npc.name} 密報商機，反賺 80 兩、計謀 +2、好感 +10！`, [npc.name]);
        emit("toast", { kind: "jade", title: `互通商情 · ${npc.name}`, body: "反賺 80 兩 · 計謀 +2 · 好感 +10！" });
      }
    }
    else if (ch.type === "date") {
      state.resources.silver -= 40; npc.affinity = clamp(npc.affinity + 12, -100, 100); p.stats.art = clamp(p.stats.art + 2, 1, 100); p.mood = clamp(p.mood + 12, 0, 100);
      if (isPartner) p.gauges.harmony = clamp(p.gauges.harmony + 5, 0, 100);
      addLog("romance", `【松竹雅約】應 ${npc.name} 之邀共赴松竹館聽曲小酌（好感 +12、藝才 +2${isPartner ? "、後宅和睦 +5" : ""}）。`, [npc.name]);
    }
    else if (ch.type === "intimate_invite") {
      if (npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩") {
        npc.affinity = clamp(npc.affinity + 4, -100, 100);
        addLog("player", `【守禮回函】以晚輩／親家之禮恭謹回信 ${npc.name}，不涉逾矩之邀（好感 +4）。`, [npc.name]);
      } else {
        npc.affinity = clamp(npc.affinity + 10, -100, 100); npc.desire = clamp(npc.desire + 18, 0, 100);
        if (!npc.followed && state.npcs.filter(x => x.followed && x.alive).length < state.settings.followCap) npc.followed = true;
        p.gauges.lust = clamp((p.gauges.lust || 10) + 12, 0, 100);
        if (isPartner) p.gauges.harmony = clamp(p.gauges.harmony + 6, 0, 100);
        addLog("romance", `【夜訪暖閣】回箋反邀 ${npc.name} 夜訪暖閣小酌，情動大增（好感 +10${isPartner ? "、後宅和睦 +6" : ""}）。`, [npc.name]);
      }
    }
    else if (ch.type === "help_money") {
      state.resources.silver -= 120; npc.affinity = clamp(npc.affinity + 18, -100, 100); state.resources.reputation += 25;
      const cl = state.clans.find(c => c.id === npc.clanId); if (cl) cl.relation = clamp(cl.relation + 12, -100, 100);
      addLog("romance", `【雪中送炭】慷慨解囊 120 兩相助 ${npc.name}（好感 +18、聲望 +25）。`, [npc.name]);
    } else if (ch.type === "help_wit") {
      const ok = Math.random() * 100 < clamp(45 + p.stats.lit * 0.4 + p.stats.sch * 0.3, 35, 95);
      if (ok) { npc.affinity = clamp(npc.affinity + 16, -100, 100); state.resources.reputation += 18; addLog("romance", `【妙筆解圍】親擬策論替 ${npc.name} 澄清流言，大獲成功（好感 +16、聲望 +18）。`, [npc.name]); }
      else { npc.affinity = clamp(npc.affinity + 5, -100, 100); addLog("player", `【解圍未竟】雖盡力撰文為 ${npc.name} 辯護，對方仍感念情義（好感 +5）。`, [npc.name]); }
    } else {
      npc.affinity = clamp(npc.affinity + (ch.type === "polite" ? 3 : -2), -100, 100);
      p.stamina = clamp(p.stamina + 8, 0, 100);
    }
    checkAchievements();
    emit("update", state);
    return true;
  }

  function resolvePendingEvent(choiceIdx) {
    if (!state || !state.pendingEvent) return;
    const ev = state.pendingEvent;
    const ch = ev.choices[choiceIdx];
    if (!ch) return;
    if (ch.costSilver && state.resources.silver < ch.costSilver) return emit("toast", { kind: "crimson", title: "銀兩不足", body: `此選項需花費 ${ch.costSilver} 兩白銀。` });
    if (ch.action === "evt_refugee_accept" && state.resources.grain < 15) return emit("toast", { kind: "crimson", title: "存糧不足", body: "開倉施粥收留流民至少須備粗糧 15 擔。" });
    if (ch.action === "evt_hol_levy_grain" && state.resources.grain < 25) return emit("toast", { kind: "crimson", title: "存糧不足", body: "輸糧助軍至少須備存糧 25 擔。" });
    if (ch.action === "evt_hol_sos_grain" && state.resources.grain < 20) return emit("toast", { kind: "crimson", title: "存糧不足", body: "調糧馳援友族至少須備存糧 20 擔。" });
    if (ch.action === "evt_hol_chr_grain" && state.resources.grain < 20) return emit("toast", { kind: "crimson", title: "存糧不足", body: "開倉設義莊粥棚至少須備存糧 20 擔。" });
    if (ch.action === "evt_hol_dike_honest" && state.player.stamina < 20) return emit("toast", { kind: "crimson", title: "體力不足", body: "親赴堤壩賑災築堤需消耗 20 點體力。" });
    if (ch.action === "evt_hol_lvy_troops" && state.resources.grain < 18) return emit("toast", { kind: "crimson", title: "存糧不足", body: "撥出私糧折抵軍稅至少須備存糧 18 擔。" });
    if (ch.action === "evt_dip_grn_lend" && state.resources.grain < 15) return emit("toast", { kind: "crimson", title: "存糧不足", body: "開倉無息借糧予友族至少須備存糧 15 擔。" });
    if (ch.action === "evt_dip_grn_sell" && state.resources.grain < 10) return emit("toast", { kind: "crimson", title: "存糧不足", body: "平價讓售存糧予鄰族至少須備存糧 10 擔。" });
    if (ch.action === "evt_pol_ref_watch" && state.resources.grain < 10) return emit("toast", { kind: "crimson", title: "存糧不足", body: "趁高拋售餘糧至少須備存糧 10 擔。" });
    if (ch.action === "evt_hol_dr_porridge" && state.resources.grain < 20) return emit("toast", { kind: "crimson", title: "存糧不足", body: "開倉搭棚施粥賑災至少須備存糧 20 擔。" });
    if (ch.costSilver) state.resources.silver -= ch.costSilver;
    const p = state.player;
    const beforeSilver = state.resources.silver;
    const beforeRep = state.resources.reputation;
    const beforeHealth = p.health;
    const success = ch.prob >= 100 || (Math.random() * 100 < ch.prob);
    const meetByFilter = (fn, affBoost) => {
      const notTaboo = n => !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩";
      const pool = state.npcs.filter(n => n.alive && !n.met && notTaboo(n) && fn(n));
      const fallback = state.npcs.filter(n => n.alive && notTaboo(n) && fn(n));
      const t = pool.length ? pick(pool) : (fallback.length ? pick(fallback) : null);
      if (t) {
        t.met = true;
        if (t.relation === "陌生") t.relation = "初識";
        t.affinity = clamp(t.affinity + affBoost, -100, 100);
        if (state.npcs.filter(x => x.followed && x.alive).length < state.settings.followCap) t.followed = true;
      }
      return t;
    };

    const a = ch.action;
    if (a === "evt_bandit_fight") { if (success) { state.resources.silver += 140; state.resources.reputation += 35; gainRevengeClue(1, "夜擒黑風寨探子，搜出暗號腰牌"); } else { p.health = clamp(p.health - 14, 10, 100); addLog("alert", "【夜戰受創】與黑風探子交手擦傷（健康 -14）。"); } }
    else if (a === "evt_bandit_track") { if (success) { p.stats.sch = clamp(p.stats.sch + 3, 1, 100); gainRevengeClue(1, "順著探子足跡查出黑風寨接頭點"); } else addLog("player", "【跟蹤失蹤】探子極為警覺，在暗巷中甩脫了追蹤。"); }
    else if (a === "evt_bandit_bribe") { state.resources.reputation += 15; addLog("player", "【官府清剿】打點捕快連夜巡查祖宅周圍，宵小聞風而逃（聲望 +15）。"); }
    else if (a === "evt_ruins_open") { if (success) { state.resources.silver += 240; state.inventory.items.book_intrigue = (state.inventory.items.book_intrigue || 0) + 1; gainRevengeClue(1, "安全開啟先祖紫檀暗匣，尋獲 240 兩遺銀、古籍與密函"); } else { p.health = clamp(p.health - 10, 10, 100); state.resources.silver += 100; addLog("alert", "【暗扣誤觸】開匣吸入陳年毒粉（健康 -10），仍保住 100 兩碎銀。"); } }
    else if (a === "evt_ruins_safe") { state.resources.silver += 190; state.resources.reputation += 20; addLog("player", "【巧匠啟封】穩妥開啟暗匣，得先祖遺銀 190 兩與族中舊印（聲望 +20）。"); }
    else if (a === "evt_ruins_shrine") { state.resources.reputation += 25; p.mood = clamp(p.mood + 10, 0, 100); addLog("player", "【敬稟先祖】於宗祠上香供奉暗匣，心境平和（聲望 +25、心情 +10）。"); }
    else if (a === "evt_banquet_wit") { if (success) { state.resources.reputation += 55; p.stats.lit = clamp(p.stats.lit + 3, 1, 100); addLog("player", "【名動畫舫】夜宴之上妙語連珠，令在座世家折服（聲望 +55、文才 +3）！"); } else { p.mood = clamp(p.mood - 6, 0, 100); addLog("player", "【宴席試探】座中權貴言辭刁鑽，你穩住陣腳全身而退。"); } }
    else if (a === "evt_banquet_social") { p.stats.cha = clamp(p.stats.cha + 2, 1, 100); const pool = state.npcs.filter(n => n.alive && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩"); const pickedNpcs = pickUnique(pool, 2); pickedNpcs.forEach(n => { n.met = true; if (n.relation === "陌生") n.relation = "初識"; n.affinity = clamp(n.affinity + 10, -100, 100); }); const nmList = pickedNpcs.map(x => x.name); addLog("romance", `【畫舫結交】席間敬酒結識了 ${nmList.join(" 與 ")}（好感各 +10、魅力 +2）。`, nmList); }
    else if (a === "evt_banquet_watch") { p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.mood = clamp(p.mood + 5, 0, 100); addLog("player", "【冷眼觀政】暗記席間各派門閥眉眼往來，計謀 +2。"); }
    // New Five Dynasties & Sixteen Kingdoms chaotic-era events (15 additional events)
    else if (a === "evt_refugee_accept") {
      state.resources.grain -= 15;
      state.resources.reputation += 45;
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100);
      const caps = getMansionCaps();
      let gainMsg = "";
      if ((state.servants || 0) < caps.maxServants) { state.servants += 1; gainMsg = "、忠誠男僕 +1"; }
      if (state.farms.length) { state.farms[0].farmers = Math.min(state.farms[0].area * 10, state.farms[0].farmers + 4); gainMsg += "、農莊添佃 4 戶"; }
      addLog("player", `【塢堡納流民】撥出 15 擔糧草施粥收容亂世流民，贏得萬民稱頌（聲望 +45、清譽 +6${gainMsg}）！`);
    }
    else if (a === "evt_refugee_guide") { state.resources.reputation += 20; p.stats.com = clamp(p.stats.com + 2, 1, 100); if (!state.revenge.resolved && Math.random() < 0.45) gainRevengeClue(1, "獲流民感恩回報黑風寨流寇動向"); else addLog("player", "【指點生路】替流民指點城中生計，聲望 +20、商才 +2。"); }
    else if (a === "evt_refugee_close") { p.gauges.composure = clamp(p.gauges.composure + 4, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 2, 0, 100); addLog("player", "【閉堡自保】亂世糧貴，婉拒流民保住庫糧。"); }
    else if (a === "evt_deserter_fight") { if (success) { p.militaryMerit += 35; state.resources.silver += 130; state.resources.reputation += 40; addLog("player", "【擊退潰兵】率眾殺退索糧潰兵！軍功 +35、繳獲銀兩 +130、聲望 +40！"); } else { p.health = clamp(p.health - 15, 8, 100); addLog("alert", "【潰兵交鋒受創】寡不敵眾略受刀傷（健康 -15），所幸保住宅院。"); } }
    else if (a === "evt_deserter_bluff") { if (success) { p.stats.sch = clamp(p.stats.sch + 3, 1, 100); state.resources.reputation += 25; addLog("player", "【智退亂兵】巧借藩鎮旗號唬退潰兵（計謀 +3、聲望 +25）！"); } else { const lost = Math.min(state.resources.silver, 40); state.resources.silver -= lost; addLog("alert", `【虛勢識破】遭潰兵強行搜走 ${lost} 兩銀錢方才揚長而去。`); } }
    else if (a === "evt_deserter_pay") { if (state.resources.silver >= 60) { state.resources.silver -= 60; addLog("player", "【破財消災】打發 60 兩買路銀送走潰兵，闔府平安。"); } else if (state.resources.grain >= 10) { state.resources.grain -= 10; addLog("player", "【贈糧避禍】囊中無銀，遂贈 10 擔粗糧送走潰兵保住性命。"); } else { state.resources.grain = 0; p.health = clamp(p.health - 6, 5, 100); p.mood = clamp(p.mood - 8, 0, 100); addLog("alert", "【囊空遭辱】銀糧皆罄無物打發，遭潰兵推搡羞辱後方才揚長而去（健康 -6、心情 -8）。"); } }
    else if (a === "evt_draft_scribe") { if (success) { state.resources.silver += 120; p.militaryMerit += 30; p.officialMerit += 25; const gen = meetByFilter(n => n.occId === "occ_general", 12); addLog("romance", `【入幕掌書記】替軍府條理軍報大獲賞識！獲犒銀 +120、軍功 +30、政績 +25${gen ? `，並結識武將「${gen.name}」` : ""}！`, gen ? [gen.name] : []); } else { p.stamina = clamp(p.stamina - 15, 0, 100); addLog("player", "【軍府辛勞】連夜抄錄軍冊耗盡精力，勉強折抵兵役（體力 -15）。"); } }
    else if (a === "evt_draft_martial") { if (success) { p.stats.mar = clamp(p.stats.mar + 3, 1, 100); p.militaryMerit += 40; state.resources.reputation += 35; addLog("player", "【校場立威】一劍折服都虞候免去攤派，武藝 +3、軍功 +40、聲望 +35！"); } else { p.health = clamp(p.health - 10, 10, 100); addLog("alert", "【校場惜敗】比試失利擦傷（健康 -10），仍博得些許敬重。"); } }
    else if (a === "evt_draft_pay") { p.mood = clamp(p.mood + 4, 0, 100); addLog("player", "【出資免役】繳納 80 兩免役銀安穩留守祖宅。"); }
    else if (a === "evt_beauty_fight") { if (success) { state.resources.reputation += 35; p.stats.mar = clamp(p.stats.mar + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 5, 0, 100); addLog("player", "【長街懲惡】當街折斷惡奴手腕立威，滿街拍手稱快（聲望 +35、武藝 +2）！"); } else { p.health = clamp(p.health - 10, 10, 100); addLog("alert", "【寡不敵眾】與豪奴拉扯擦傷脫身（健康 -10）。"); } }
    else if (a === "evt_beauty_rescue") { const hero = meetByFilter(n => n.clanId !== "clan_bandit", 18); if (success && hero) { state.resources.silver += 50; addLog("romance", `【英雄救美 · 驚鴻結緣】危急之際，「${hero.name}」挺身喝退惡奴，凝望你雙色異瞳心動不已，贈壓驚銀 50 兩並互留名帖（好感 +18）！`, [hero.name]); } else { p.stats.cha = clamp(p.stats.cha + 1, 1, 100); addLog("player", "【借勢脫困】高聲喊來巡街坊正驚走惡奴，虛驚一場。"); } }
    else if (a === "evt_beauty_escape") { p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.gauges.allure = clamp(p.gauges.allure + 2, 0, 100); addLog("player", "【急智脫身】穿過暗巷甩脫豪奴平安歸宅，計謀 +2。"); }
    else if (a === "evt_caravan_clerk") { if (success) { state.resources.silver += 145; p.stats.com = clamp(p.stats.com + 3, 1, 100); state.inventory.items.med_heal = (state.inventory.items.med_heal || 0) + 1; addLog("player", "【胡漢核帳】替朔漠商隊核清關單，獲重佣 145 兩、商才 +3 與金瘡玉露膏 1 份！"); } else { state.resources.silver += 45; addLog("player", "【言語微誤】核帳小有波折，仍領回茶資 45 兩。"); } }
    else if (a === "evt_caravan_buy") { const missingRelics = ITEM_CATALOG.filter(i => i.type === "relic" && !state.inventory.relics.includes(i.id)); if (missingRelics.length) { const rr = pick(missingRelics); state.inventory.relics.push(rr.id); addLog("romance", `【西域奇珍】僅花 120 兩從胡商手中撿漏珍貴紅塵秘器「${rr.name}」！`); } else { state.inventory.items.med_fertility = (state.inventory.items.med_fertility || 0) + 1; addLog("player", "【西域秘藥】購得奇珍「麒麟送子湯」1 份！"); } }
    else if (a === "evt_caravan_intel") { p.stats.com = clamp(p.stats.com + 2, 1, 100); if (!state.revenge.resolved) gainRevengeClue(1, "向胡商打聽北疆匪幫銷贓路線"); else addLog("player", "【北疆風聞】從胡商口中獲悉商道秘聞，商才 +2。"); }
    else if (a === "evt_oldscholar_accept") { const bks = ["book_analects", "book_artofwar", "book_merchant", "book_music", "book_intrigue"]; const bk = pick(bks); state.inventory.items[bk] = (state.inventory.items[bk] || 0) + 1; state.resources.silver += 95; state.resources.reputation += 30; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); addLog("player", `【安葬遺老】謹守承諾安葬南渡老儒，承接遺銀 95 兩與孤本「${ITEM_CATALOG.find(i => i.id === bk)?.name}」（聲望 +30）！`); }
    else if (a === "evt_oldscholar_study") { p.stats.lit = clamp(p.stats.lit + 3, 1, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100); if (success && !state.revenge.resolved) gainRevengeClue(1, "自南渡老儒孤本夾頁中發現黑風寨舊檔秘辛"); else addLog("player", "【研讀孤本】徹夜細品前朝孤本，文才 +3、計謀 +2！"); }
    else if (a === "evt_oldscholar_charity") { state.resources.silver += 60; state.resources.reputation += 40; p.stats.luc = clamp(p.stats.luc + 2, 1, 100); addLog("player", "【變賣賑民】折現殘契兼濟難民，得銀 60 兩、聲望 +40、幸運 +2！"); }
    else if (a === "evt_coup_petition" || a === "evt_coup_profit" || a === "evt_coup_wait") {
      state.dynastyIndex = ((state.dynastyIndex || 0) + 1) % DYNASTY_ERAS.length;
      const newEra = getDynastyEra();
      if (a === "evt_coup_petition") { if (success) { p.officialMerit += 30; if (!state.revenge.resolved) gainRevengeClue(2, `趁「${newEra.name}」新朝清查舊黨遞狀追出滅門關鍵鐵證`); else state.resources.reputation += 70; } else addLog("player", `【中原易主 · ${newEra.name}】上書未果，靜待新朝站穩再圖後計。`); }
      else if (a === "evt_coup_profit") { if (success) { state.resources.silver += 180; p.stats.com = clamp(p.stats.com + 3, 1, 100); addLog("player", `【亂世發財 · ${newEra.name}】趁改元物價劇震果斷倒手，淨賺 180 兩、商才 +3！`); } else addLog("player", `【改元觀望 · ${newEra.name}】市道混亂未能成單，全身而退。`); }
      else { p.gauges.composure = clamp(p.gauges.composure + 8, 0, 100); state.resources.reputation += 25; addLog("player", `【塢堡觀變 · ${newEra.name}】任憑中原走馬燈換天子，我族高築塢堡穩如磐石（聲望 +25）！`); }
      resolveDynastyTransition(newEra);
    }
    else if (a === "evt_coin_arb") { if (success) { state.resources.silver += 160; p.stats.com = clamp(p.stats.com + 3, 1, 100); addLog("player", "【辨偽套利】於鉛鐵劣錢風波中穩賺足色官銀 +160 兩、商才 +3！"); } else { const loss = Math.min(state.resources.silver, 35); state.resources.silver -= loss; addLog("alert", `【誤收劣錢】一時失察折損 ${loss} 兩銀錢。`); } }
    else if (a === "evt_coin_grain") { state.resources.grain += 28; p.stats.com = clamp(p.stats.com + 1, 1, 100); addLog("player", "【以工換糧】趁錢荒替糧行核帳換得實物糧草 +28 擔！"); }
    else if (a === "evt_coin_civic") { state.resources.reputation += 35; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 5, 0, 100); p.stats.cha = clamp(p.stats.cha + 1, 1, 100); addLog("player", "【倡義穩市】聯名抵制劣錢贏得商界敬重（聲望 +35、清譽 +5）！"); }
    else if (a === "evt_plague_aid") { if (success) { state.resources.reputation += 50; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); const doc = meetByFilter(n => n.occId === "occ_healer", 16); addLog("romance", `【煮艾抗疫】助鄰里遏止時疫（聲望 +50）${doc ? `，並與醫道名家「${doc.name}」結為至交` : ""}！`, doc ? [doc.name] : []); } else { p.health = clamp(p.health - 10, 10, 100); addLog("alert", "【染疫虛弱】救人時微感風寒（健康 -10），幸得及時服藥無礙。"); } }
    else if (a === "evt_plague_donate") { state.resources.reputation += 70; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.stats.luc = clamp(p.stats.luc + 2, 1, 100); addLog("player", "【捐藥賑疫】善舉傳遍全郡，聲望 +70、清譽 +10、幸運 +2！"); }
    else if (a === "evt_plague_seal") { p.health = clamp(p.health + 6, 1, 100); addLog("player", "【燻艾防疫】深居閉戶嚴防時疫，健康 +6、闔府安康。"); }
    else if (a === "evt_temple_meet") { const sage = meetByFilter(n => n.temperamentGroup === "清冷與出塵系" || n.temperamentGroup === "邪魅、陰柔與複雜氣質", 16); p.stats.art = clamp(p.stats.art + 2, 1, 100); addLog("romance", `【古剎梅影】煮雪論道結識了「${sage ? sage.name : "世外高人"}」（好感 +16、藝才 +2）！`, sage ? [sage.name] : []); }
    else if (a === "evt_temple_pray") { p.stats.luc = clamp(p.stats.luc + 3, 1, 100); p.mood = clamp(p.mood + 12, 0, 100); state.resources.reputation += 15; addLog("player", "【古剎上上籤】求得上上大吉籤，幸運 +3、心情 +12、聲望 +15！"); }
    else if (a === "evt_temple_bless") { state.inventory.items.med_fetus = (state.inventory.items.med_fetus || 0) + 1; p.stats.luc = clamp(p.stats.luc + 2, 1, 100); p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100); addLog("player", "【香火祈福】得贈道門「紫蘇安胎飲」1 份、幸運 +2、後宅和睦 +8！"); }
    else if (a === "evt_auction_buy") { const missingRelics = ITEM_CATALOG.filter(i => i.type === "relic" && !state.inventory.relics.includes(i.id)); if (missingRelics.length) { const rr = pick(missingRelics); state.inventory.relics.push(rr.id); addLog("romance", `【鬼市拍寶】以 110 兩拍下前朝宮廷秘器「${rr.name}」！`); } else { state.resources.silver += 220; addLog("player", "【鬼市轉售】拍下古玉轉手淨賺 110 兩！"); } if (!state.revenge.resolved) gainRevengeClue(1, "在鬼市拍得的宮廷秘匣夾層中尋得滅門線索"); }
    else if (a === "evt_auction_spy") { if (success) { p.stats.sch = clamp(p.stats.sch + 3, 1, 100); if (!state.revenge.resolved) gainRevengeClue(1, "暗記鬼市神祕買家身分，查明血仇資金脈絡"); else state.resources.reputation += 35; } else addLog("player", "【鬼市暗影】暗市戒備森嚴，僅記下些許皮毛便抽身離去。"); }
    else if (a === "evt_auction_appraise") { if (success) { state.resources.silver += 110; p.stats.com = clamp(p.stats.com + 2, 1, 100); addLog("player", "【鬼市掌眼】精準鑑玉賺得酬銀 +110 兩、商才 +2！"); } else addLog("player", "【掌眼失準】玉色難辨，未能賺得佣金。"); }
    else if (a === "evt_sabotage_essay") { if (success) { state.resources.reputation += 55; p.stats.lit = clamp(p.stats.lit + 3, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); addLog("player", "【檄文反殺】一紙佳文令對手顏面掃地（聲望 +55、文才 +3、清譽 +8）！"); } else { p.gauges.cleanRep = clamp(p.gauges.cleanRep - 5, 0, 100); addLog("alert", "【流言難平】對手花錢壓下聲浪，清譽微損 -5。"); } }
    else if (a === "evt_sabotage_strike") { if (success) { state.resources.silver += 120; p.stats.sch = clamp(p.stats.sch + 2, 1, 100); state.resources.reputation += 35; addLog("player", "【反制宵小】揪出幕後潑皮逼回賠銀 120 兩、聲望 +35！"); } else addLog("player", "【暗查撲空】潑皮見勢不妙早早溜出郡城。"); }
    else if (a === "evt_sabotage_ignore") { p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.mood = clamp(p.mood + 4, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 5); addLog("player", "【清者自清】不理會宵小流言，定力 +6。"); }
    else if (a === "evt_courtesan_save") { if (success) { const cc = meetByFilter(n => n.occId === "occ_courtesan", 22); state.resources.silver += 90; state.resources.reputation += 30; addLog("romance", `【松竹護花】喝退醉漢護住清白清倌${cc ? `「${cc.name}」（好感 +22）` : ""}，獲謝銀 90 兩、聲望 +30！`, cc ? [cc.name] : []); } else { p.health = clamp(p.health - 10, 10, 100); addLog("alert", "【解圍擦傷】與醉酒軍官推擠擦傷（健康 -10），總算掩護清倌逃走。"); } }
    else if (a === "evt_courtesan_wit") { if (success) { const cc = meetByFilter(n => n.occId === "occ_courtesan", 18); p.stats.sch = clamp(p.stats.sch + 2, 1, 100); addLog("romance", `【智解雅閣危】假稱御史巡街嚇退醉漢，贏得清倌${cc ? `「${cc.name}」傾心感激（好感 +18）` : ""}！`, cc ? [cc.name] : []); } else addLog("player", "【計未奏效】醉漢不為所動，只得喊來館中護院解圍。"); }
    else if (a === "evt_courtesan_note") { p.stats.sch = clamp(p.stats.sch + 2, 1, 100); if (!state.revenge.resolved) gainRevengeClue(1, "從醉酒藩鎮軍官佩飾追查出與黑風寨往來線索"); else state.resources.reputation += 25; }
    else if (a === "evt_envoy_policy") { if (success) { p.officialMerit += 45; state.resources.reputation += 50; const off = meetByFilter(n => n.occId === "occ_official", 14); addLog("romance", `【茶肆陳策】安民良策令微服密使拍案叫絕！政績 +45、聲望 +50${off ? `，結識朝官「${off.name}」` : ""}！`, off ? [off.name] : []); } else { p.stats.lit = clamp(p.stats.lit + 2, 1, 100); addLog("player", "【論政切磋】與密使對談甚歡，文才 +2。"); } }
    else if (a === "evt_envoy_appeal") { p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); if (!state.revenge.resolved) gainRevengeClue(2, "向微服巡察密使呈遞血案密狀，獲大理寺舊卷副本"); else state.resources.reputation += 50; }
    else if (a === "evt_envoy_humble") { p.stats.art = clamp(p.stats.art + 2, 1, 100); p.gauges.composure = clamp(p.gauges.composure + 5, 0, 100); state.resources.silver += 60; addLog("player", "【韜光養晦】以詩書應對密使不涉是非，得贈茶禮銀 60 兩、藝才 +2。"); }
    else if (a === "evt_prodigy_teach") { const aliveKids = state.children.filter(c => c.alive); if (aliveKids.length) { aliveKids.forEach(c => { ["lit", "mar", "com", "art", "sch", "cha"].forEach(k => { c.stats[k] = clamp(c.stats[k] + 4, 1, 100); }); }); addLog("player", `【宗祠殘卷傳承】將前朝兵書文脈傳授全體 ${aliveKids.length} 位子嗣，六維全面提升 +4！`); } else { p.stats.lit = clamp(p.stats.lit + 3, 1, 100); p.stats.sch = clamp(p.stats.sch + 3, 1, 100); addLog("player", "【先賢殘卷悟道】族中尚無子嗣，遂由家主親悟殘卷，文才 +3、計謀 +3！"); } }
    else if (a === "evt_prodigy_self") { p.stats.mar = clamp(p.stats.mar + 3, 1, 100); p.stats.sch = clamp(p.stats.sch + 3, 1, 100); state.fief.morale = clamp(state.fief.morale + 12, 0, 100); addLog("player", "【親研兵略】徹夜精研前朝守堡兵法，武藝 +3、計謀 +3、私兵士氣 +12！"); }
    else if (a === "evt_prodigy_share") { state.resources.reputation += 60; p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); addLog("player", "【贈書揚名】抄錄孤本贈予郡城書院，聲望 +60、文才 +2、清譽 +6！"); }
    // 14 ancient street-life & marketplace event handlers
    else if (a === "evt_food_help") { if (success) { state.resources.grain += 12; state.resources.reputation += 25; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 5, 0, 100); p.stamina = clamp(p.stamina + 15, 0, 100); addLog("player", "【早市拆穿賴帳】替羊湯老漢揭穿潑皮詭計，飽餐一頓獲贈粗糧 +12 擔、聲望 +25、體力 +15！"); } else { p.mood = clamp(p.mood - 4, 0, 100); addLog("player", "【早市口角】潑皮見眾人圍觀趁亂溜走，攤主仍連聲道謝。"); } }
    else if (a === "evt_food_eat") { p.stamina = clamp(p.stamina + 25, 0, 100); p.mood = clamp(p.mood + 14, 0, 100); p.health = clamp(p.health + 6, 1, 100); p.stats.com = clamp(p.stats.com + 1, 1, 100); addLog("player", "【晨市熱湯】一碗滾燙羊湯配胡麻炊餅暖徹脾胃（體力 +25、心情 +14、健康 +6），順道聽了幾樁坊市新行情。"); }
    else if (a === "evt_food_ledger") { state.resources.silver += 35; state.resources.grain += 5; p.stats.com = clamp(p.stats.com + 2, 1, 100); addLog("player", "【早市理帳】教會老漢記流水帳，獲謝銀 +35、粗糧 +5 擔、商才 +2！"); }
    else if (a === "evt_tea_poem") { if (success) { state.resources.silver += 65; state.resources.reputation += 35; p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.stats.art = clamp(p.stats.art + 2, 1, 100); addLog("player", "【茶肆題詞】一首即席評書讚詞贏得滿堂喝彩，獲打賞銀 +65、文才 +2、藝才 +2、聲望 +35！"); } else { p.stats.art = clamp(p.stats.art + 1, 1, 100); addLog("player", "【茶肆切磋】對句稍欠平仄，仍博得幾聲掌聲（藝才 +1）。"); } }
    else if (a === "evt_tea_listen") { if (!state.revenge.resolved) gainRevengeClue(1, "在十字茶肆聽評書與茶客暗話，拼出黑風寨一處運糧暗道"); else { p.stats.sch = clamp(p.stats.sch + 3, 1, 100); p.mood = clamp(p.mood + 8, 0, 100); addLog("player", "【品茶聽書】細品亂世掌故，計謀 +3、心情 +8。"); } }
    else if (a === "evt_tea_tip") { const stNpc = meetByFilter(n => n.occId === "occ_storyteller", 16); p.stats.sch = clamp(p.stats.sch + 2, 1, 100); addLog("romance", `【茶肆深交】散場後與說書先生${stNpc ? `「${stNpc.name}」（好感 +16）` : ""}煮茶詳談朝野八卦，計謀 +2！`, stNpc ? [stNpc.name] : []); }
    else if (a === "evt_pawn_fair") { if (success) { state.resources.reputation += 30; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.stats.com = clamp(p.stats.com + 2, 1, 100); const sc = meetByFilter(n => n.occId === "occ_noble" || n.occId === "occ_pawnbroker", 14); addLog("romance", `【當鋪主持公道】精準點評羊脂玉成色替寒士爭回實價，聲望 +30、商才 +2${sc ? `，結識「${sc.name}」` : ""}！`, sc ? [sc.name] : []); } else { p.stats.com = clamp(p.stats.com + 1, 1, 100); addLog("player", "【當鋪斡旋】雖未能壓過掌櫃油嘴，仍幫書生多爭回幾兩。"); } }
    else if (a === "evt_pawn_aid") { const bks = ["book_analects", "book_merchant", "book_music", "book_intrigue"]; const bk = pick(bks); state.inventory.items[bk] = (state.inventory.items[bk] || 0) + 1; state.resources.reputation += 50; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); addLog("player", `【雪中送炭】無息解囊助寒士保住祖玉，對方感激贈「${ITEM_CATALOG.find(i => i.id === bk)?.name}」1 冊（聲望 +50、清譽 +10）！`); }
    else if (a === "evt_pawn_peek") { p.stats.sch = clamp(p.stats.sch + 2, 1, 100); if (!state.revenge.resolved && Math.random() < 0.65) gainRevengeClue(1, "在長街當鋪流當架上認出一枚疑似自家被劫舊器，循典當紀錄追出線索"); else addLog("player", "【留神流當】記下數筆神祕流當明細，計謀 +2。"); }
    else if (a === "evt_cloth_work") { if (success) { state.resources.silver += 85; p.stats.com = clamp(p.stats.com + 2, 1, 100); const gc = meetByFilter(n => n.occId === "occ_graincloth", 14); addLog("romance", `【布莊核單】替南市布莊核清江南秋錦帳目，賺工銀 +85、商才 +2${gc ? `並結識「${gc.name}」` : ""}！`, gc ? [gc.name] : []); } else { state.resources.silver += 35; addLog("player", "【布莊幫忙】手忙腳亂核完半船布匹，領回茶錢 35 兩。"); } }
    else if (a === "evt_cloth_sew") { p.stats.cha = clamp(p.stats.cha + 2, 1, 100); p.stats.art = clamp(p.stats.art + 2, 1, 100); p.gauges.allure = clamp(p.gauges.allure + 4, 0, 100); p.mood = clamp(p.mood + 10, 0, 100); addLog("player", "【新裁雲錦】一襲月白雲錦長衫襯得雙色異瞳流光溢彩，魅力 +2、藝才 +2、艷名 +4！"); }
    else if (a === "evt_cloth_style") { if (success) { state.inventory.items.gift_silk = (state.inventory.items.gift_silk || 0) + 1; state.resources.reputation += 20; addLog("player", "【品評衣錦】指點布莊紋樣大受好評，獲贈「蘇繡絲帕」1 件、聲望 +20！"); } else { p.stats.art = clamp(p.stats.art + 1, 1, 100); addLog("player", "【賞布閒談】與布商品評江南織法，藝才 +1。"); } }
    else if (a === "evt_chess_solve") { if (success) { state.resources.silver += 105; p.stats.sch = clamp(p.stats.sch + 3, 1, 100); state.resources.reputation += 25; addLog("player", "【柳蔭破殘局】雙車棄子絕殺「七星聚會」，贏走彩頭銀 +105、計謀 +3、聲望 +25！"); } else { p.stats.sch = clamp(p.stats.sch + 1, 1, 100); addLog("player", "【殘局差一著】惜敗老棋客半步，仍悟出數手奇著（計謀 +1）。"); } }
    else if (a === "evt_chess_watch") { p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.stats.lit = clamp(p.stats.lit + 1, 1, 100); p.gauges.composure = clamp(p.gauges.composure + 5, 0, 100); addLog("player", "【觀棋悟陣】於柳蔭下靜觀對弈，計謀 +2、文才 +1、定力 +5。"); }
    else if (a === "evt_chess_social") { p.stats.art = clamp(p.stats.art + 3, 1, 100); p.mood = clamp(p.mood + 12, 0, 100); const peer = meetByFilter(n => n.temperamentGroup === "溫潤與書卷氣" || n.occId === "occ_noble", 14); addLog("romance", `【以棋會友】茶攤手談三局暢快淋漓（藝才 +3、心情 +12）${peer ? `，結交「${peer.name}」（好感 +14）` : ""}！`, peer ? [peer.name] : []); }
    else if (a === "evt_night_child") { state.resources.silver += 80; state.resources.reputation += 35; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.stats.luc = clamp(p.stats.luc + 1, 1, 100); addLog("player", "【夜市護童】助走失幼童重回生父懷抱，獲重謝銀 +80、聲望 +35、清譽 +6、幸運 +1！"); }
    else if (a === "evt_night_shop") { state.inventory.items.gift_sachet = (state.inventory.items.gift_sachet || 0) + 1; p.mood = clamp(p.mood + 15, 0, 100); p.stamina = clamp(p.stamina + 10, 0, 100); addLog("player", "【夜市淘物】在貨郎花燈擔淘得「艾草香囊」1 枚，吃著糖葫蘆心情大好（心情 +15、體力 +10）！"); }
    else if (a === "evt_night_stroll") { p.mood = clamp(p.mood + 12, 0, 100); p.stats.cha = clamp(p.stats.cha + 1, 1, 100); if (success) { const nm = meetByFilter(n => n.clanId !== "clan_bandit", 14); addLog("romance", `【花燈橋影】燈火闌珊處與「${nm ? nm.name : "白衣公子"}」並肩賞燈（好感 +14、心情 +12）！`, nm ? [nm.name] : []); } else addLog("player", "【提燈漫步】獨賞長街燈河，心中塵念一清（心情 +12）。"); }
    else if (a === "evt_butcher_fight") { if (success) { p.stats.mar = clamp(p.stats.mar + 2, 1, 100); state.resources.reputation += 40; state.resources.grain += 15; addLog("player", "【西市懲惡霸】當街制住霸市家丁，屠夫硬塞謝禮肉乾與粗糧 +15 擔，武藝 +2、聲望 +40！"); } else { p.health = clamp(p.health - 8, 10, 100); addLog("alert", "【西市拉扯】與豪奴扭打微擦傷（健康 -8），幸得街鄰合圍逼退惡霸。"); } }
    else if (a === "evt_butcher_law") { if (success) { p.gauges.cleanRep = clamp(p.gauges.cleanRep + 7, 0, 100); state.resources.reputation += 35; p.stats.lit = clamp(p.stats.lit + 1, 1, 100); addLog("player", "【引律服人】號召行會公議迫使惡奴當眾付帳賠禮，清譽 +7、聲望 +35！"); } else { state.resources.reputation += 12; addLog("player", "【街頭評理】雖引來一陣爭吵，仍為屠夫爭回公道（聲望 +12）。"); } }
    else if (a === "evt_butcher_tail") { p.stats.sch = clamp(p.stats.sch + 2, 1, 100); if (!state.revenge.resolved && Math.random() < 0.55) gainRevengeClue(1, "尾隨西市惡奴查出某豪門暗中替黑風寨採買軍肉之倉庫"); else { state.resources.silver += 55; addLog("player", "【暗查把柄】記下惡霸主家把柄，轉手令其賠付安撫銀 +55、計謀 +2。"); } }
    else if (a === "evt_bath_listen") { if (success) { p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.stats.com = clamp(p.stats.com + 2, 1, 100); if (!state.revenge.resolved && Math.random() < 0.5) gainRevengeClue(1, "在南城湯池霧氣裡偷聽官吏私語，獲知黑風寨勾結內線"); else { state.resources.silver += 75; addLog("player", "【湯池秘聞】藉偷聽來的官鹽走勢順手賺進差價 +75 兩、計謀 +2、商才 +2！"); } } else { p.mood = clamp(p.mood + 6, 0, 100); addLog("player", "【湯池霧重】隔簾水聲太響未聽真切，倒也泡得一身暖意（心情 +6）。"); } }
    else if (a === "evt_bath_soak") { p.stamina = clamp(p.stamina + 35, 0, 100); p.health = clamp(p.health + 12, 1, 100); p.gauges.injury = clamp(p.gauges.injury - 10, 0, 100); p.mood = clamp(p.mood + 12, 0, 100); addLog("player", "【暖泉靜浴】泡盡山泉溫湯洗去一身疲憊與舊傷（體力 +35、健康 +12、心情 +12）！"); }
    else if (a === "evt_bath_meet") { const bm = meetByFilter(n => n.clanId !== "clan_bandit", 14); p.gauges.allure = clamp(p.gauges.allure + 2, 0, 100); addLog("romance", `【霧裡隔簾談】與隔壁湯池的「${bm ? bm.name : "風流公子"}」談古論今相見恨晚（好感 +14、艷名 +2）！`, bm ? [bm.name] : []); }
    else if (a === "evt_herb_truth") { if (success) { state.inventory.items.med_heal = (state.inventory.items.med_heal || 0) + 1; state.resources.reputation += 30; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); addLog("player", "【藥市識珍】戳破奸商騙局助山農保住紫芝，獲贈「金瘡玉露膏」1 份、聲望 +30、清譽 +6！"); } else { state.resources.reputation += 12; addLog("player", "【藥市提醒】善意提醒山農提防奸商，贏得鄰里稱許（聲望 +12）。"); } }
    else if (a === "evt_herb_buy") { state.inventory.items.med_fetus = (state.inventory.items.med_fetus || 0) + 1; state.inventory.items.med_heal = (state.inventory.items.med_heal || 0) + 1; p.health = clamp(p.health + 8, 1, 100); addLog("player", "【公道收紫芝】請老郎中配成「紫蘇安胎飲」與「金瘡玉露膏」各 1 份，並調理氣血（健康 +8）！"); }
    else if (a === "evt_herb_sort") { state.resources.silver += 45; p.health = clamp(p.health + 5, 1, 100); p.stats.lit = clamp(p.stats.lit + 1, 1, 100); addLog("player", "【藥市揀草】幫山農分揀藥草賺銀 +45、健康 +5、文才 +1！"); }
    else if (a === "evt_riddle_win") { if (success) { const bks = ["book_analects", "book_artofwar", "book_merchant", "book_music"]; const bk = pick(bks); state.inventory.items[bk] = (state.inventory.items[bk] || 0) + 1; state.resources.silver += 90; p.stats.lit = clamp(p.stats.lit + 2, 1, 100); state.resources.reputation += 35; addLog("player", `【書肆燈謎奪魁】連破三燈驚艷滿街，贏得彩銀 +90、「${ITEM_CATALOG.find(i => i.id === bk)?.name}」1 冊、文才 +2、聲望 +35！`); } else { p.stats.lit = clamp(p.stats.lit + 1, 1, 100); addLog("player", "【差一謎未破】前兩燈皆中，壓軸謎略差一籌，文才 +1。"); } }
    else if (a === "evt_riddle_art") { p.stats.art = clamp(p.stats.art + 3, 1, 100); p.stats.cha = clamp(p.stats.cha + 2, 1, 100); const sc2 = meetByFilter(n => n.temperamentGroup === "溫潤與書卷氣", 14); addLog("romance", `【燈籠畫墨竹】揮筆繪竹贏得書生滿堂讚譽（藝才 +3、魅力 +2）${sc2 ? `，結識「${sc2.name}」` : ""}！`, sc2 ? [sc2.name] : []); }
    else if (a === "evt_riddle_copy") { p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.mood = clamp(p.mood + 6, 0, 100); addLog("player", "【抄謎精學】歸宅反覆品味書肆燈謎典故，文才 +2、心情 +6。"); }
    else if (a === "evt_match_chat") { const gm = meetByFilter(n => n.clanId !== "clan_bandit" && !n.isSpouse && !n.isSideConsort, 14); state.matchmakerDiscount = true; addLog("romance", `【茶寮官媒牽線】官媒熱情引薦了佳公子${gm ? `「${gm.name}」（好感 +14）` : ""}，並許諾下次提親聘禮享七折優惠！`, gm ? [gm.name] : []); }
    else if (a === "evt_match_dignity") { state.resources.reputation += 25; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 5, 0, 100); p.stats.cha = clamp(p.stats.cha + 2, 1, 100); addLog("player", "【清貴門風】舉止從容盡顯舊族氣度，聲望 +25、清譽 +5、魅力 +2。"); }
    else if (a === "evt_match_decline") { p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.stats.com = clamp(p.stats.com + 1, 1, 100); addLog("player", "【專志興家】婉謝官媒美意，定力 +6、商才 +1。"); }
    else if (a === "evt_courier_return") { state.resources.silver += 85; state.resources.reputation += 30; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); addLog("player", "【拾金不昧】原封交還加急商函，商號東家重謝 +85 兩、聲望 +30、清譽 +6！"); }
    else if (a === "evt_courier_help") { if (success) { state.resources.silver += 75; p.stats.com = clamp(p.stats.com + 2, 1, 100); p.stats.lit = clamp(p.stats.lit + 1, 1, 100); addLog("player", "【重謄貨單】字跡工整分毫不差，領回潤筆銀 +75、商才 +2、文才 +1！"); } else { state.resources.silver += 30; addLog("player", "【勉力補單】替腳夫重寫清單領茶銀 30 兩。"); } }
    else if (a === "evt_courier_trace") { p.stats.sch = clamp(p.stats.sch + 2, 1, 100); if (!state.revenge.resolved && Math.random() < 0.55) gainRevengeClue(1, "循火漆商號印紋順藤摸瓜查出黑風寨幕後銀票去向"); else addLog("player", "【記下商號】熟記各郡大商號火漆徽印，計謀 +2。"); }
    else if (a === "evt_wine_name") { if (success) { state.resources.silver += 95; p.stats.art = clamp(p.stats.art + 2, 1, 100); state.resources.reputation += 30; addLog("player", "【題匾碧雪春】酒肆掌櫃見墨寶大喜，奉潤筆銀 +95、藝才 +2、聲望 +30！"); } else { p.stats.art = clamp(p.stats.art + 1, 1, 100); state.resources.silver += 35; addLog("player", "【題酒小酌】掌櫃仍贈薄禮 35 兩以謝墨緣（藝才 +1）。"); } }
    else if (a === "evt_wine_drink") { p.mood = clamp(p.mood + 18, 0, 100); p.stamina = clamp(p.stamina + 15, 0, 100); if (Math.random() < 0.65) { const wm = meetByFilter(n => n.clanId !== "clan_bandit", 12); addLog("romance", `【杏花對酌】與鄰桌「${wm ? wm.name : "豪爽俠客"}」共飲新酒相談甚歡（好感 +12、心情 +18、體力 +15）！`, wm ? [wm.name] : []); } else addLog("player", "【淺酌解憂】兩盞竹葉青下肚舒懷暢快（心情 +18、體力 +15）。"); }
    else if (a === "evt_wine_plan") { if (success) { state.resources.silver += 85; p.stats.com = clamp(p.stats.com + 3, 1, 100); addLog("player", "【酒肆妙策】小壇分裝銷路大開，獲策劃佣銀 +85、商才 +3！"); } else { p.stats.com = clamp(p.stats.com + 1, 1, 100); addLog("player", "【酒坊談商】與掌櫃商議行市，商才 +1。"); } }
    else if (a === "evt_orphan_eyes") { p.gauges.cleanRep = clamp(p.gauges.cleanRep + 5, 0, 100); if (!state.revenge.resolved) gainRevengeClue(1, "機靈報童日後穿街走巷替你打探出黑風寨眼線暗號"); else { state.treasureFragments = (state.treasureFragments || 0) + 1; state.resources.silver += 60; addLog("player", `【街頭耳目】小報童日後送來坊市商機銀 +60 兩與「藏寶圖殘片」(${state.treasureFragments}/3)！`); } }
    else if (a === "evt_orphan_teach") { state.resources.reputation += 40; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.stats.luc = clamp(p.stats.luc + 2, 1, 100); p.mood = clamp(p.mood + 12, 0, 100); addLog("player", "【青巷啟蒙】賞銀教小報童識字，美談傳開（聲望 +40、清譽 +8、幸運 +2、心情 +12）！"); }
    else if (a === "evt_orphan_hire") { const caps = getMansionCaps(); if ((state.servants || 0) < caps.maxServants) { state.servants += 1; addLog("player", `【收留小廝】引機靈報童入府為僕（現有男僕 ${state.servants}/${caps.maxServants} 名），忠心耿耿！`); } else { state.resources.silver += 50; state.resources.reputation += 25; addLog("player", "【舉薦良職】府中僕役已滿，遂將報童薦往正派商號做學徒，獲謝銀 +50、聲望 +25！"); } }
    // 14 authentic House of Legacy (Wu Jin You Shi Jia) balanced event handlers
    else if (a === "evt_hol_fire_fight") {
      if (success) { state.resources.reputation += 30; p.stats.mar = clamp(p.stats.mar + 1, 1, 100); addLog("player", "【奮勇滅火】率眾即時撲滅商街祝融保住貨倉，街鄰交口稱譽（聲望 +30、武藝 +1）！"); }
      else { const lost = Math.min(state.resources.silver, 95); state.resources.silver -= lost; p.health = clamp(p.health - 12, 8, 100); p.mood = clamp(p.mood - 8, 0, 100); addLog("alert", `【救火嗆傷】火勢兇猛吸入濃煙（健康 -12、心情 -8），庫房仍燒毀折損 ${lost} 兩！`); }
    }
    else if (a === "evt_hol_fire_pay") { state.resources.reputation += 20; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 4, 0, 100); addLog("player", "【及時救災】急撥銀兩請水龍隊撲救並妥善撫卹夥計，商譽無損（聲望 +20、清譽 +4）。"); }
    else if (a === "evt_hol_fire_cut") { const lost = Math.min(140, Math.round(state.resources.silver * 0.12)); state.resources.silver = Math.max(0, state.resources.silver - lost); p.mood = clamp(p.mood - 8, 0, 100); addLog("alert", `【棄貨保人】平安撤離全員，然鋪面貨棧焚毀折損 ${lost} 兩（心情 -8）。`); }
    else if (a === "evt_hol_steward_audit") {
      if (success) { state.resources.silver += 135; state.resources.grain += 18; p.stats.com = clamp(p.stats.com + 2, 1, 100); addLog("player", "【查實莊頭貪墨】人贓俱獲追回私藏銀 +135 兩、新糧 +18 擔，整肅莊規（商才 +2）！"); }
      else { state.resources.reputation = Math.max(0, state.resources.reputation - 15); p.mood = clamp(p.mood - 8, 0, 100); addLog("alert", "【查無實據】未查出莊頭私藏收成，反令莊中佃戶生疑心寒（聲望 -15、心情 -8）。"); }
    }
    else if (a === "evt_hol_steward_warn") { state.resources.grain += 10; p.stats.sch = clamp(p.stats.sch + 1, 1, 100); p.mood = clamp(p.mood - 4, 0, 100); addLog("player", "【敲山震虎】令莊頭補交短缺粗糧 +10 擔並降職察看（計謀 +1）。"); }
    else if (a === "evt_hol_steward_clean") { state.resources.grain += 22; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); state.resources.reputation += 20; addLog("player", "【嚴整莊務】延聘清廉帳房徹底清查田冊，追回新糧 +22 擔（清譽 +6、聲望 +20）！"); }
    else if (a === "evt_hol_impeach_defend") {
      if (success) { p.officialMerit += 50; state.resources.reputation += 45; p.gauges.influence = clamp(p.gauges.influence + 5, 0, 100); addLog("player", "【金殿反駁大勝】逐條舉證戳穿政敵誣告，天子斥退御史並嘉勉於你（政績 +50、聲望 +45）！"); }
      else { p.officialMerit = Math.max(0, p.officialMerit - 35); state.resources.reputation = Math.max(0, state.resources.reputation - 30); p.gauges.wanted = clamp((p.gauges.wanted || 0) + 6, 0, 100); p.mood = clamp(p.mood - 12, 0, 100); addLog("alert", "【彈劾受挫】政敵勢大未能完全雪冤，遭朝廷申飭（政績 -35、聲望 -30、朝堂忌憚 +6）！"); }
    }
    else if (a === "evt_hol_impeach_lobby") { p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 4); addLog("player", "【疏通撤案】耗銀 120 兩請清流名臣出面說項撤銷彈劾，化險為夷。"); }
    else if (a === "evt_hol_impeach_bow") { state.resources.reputation = Math.max(0, state.resources.reputation - 22); p.officialMerit = Math.max(0, p.officialMerit - 20); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 4, 0, 100); addLog("player", "【引咎避鋒】主動自請罰俸避過政敵殺招（聲望 -22、政績 -20），保留實力以圖後舉。"); }
    else if (a === "evt_hol_tax_argue") {
      if (success) { state.resources.reputation += 40; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); addLog("player", "【力爭免苛捐】援引舊例迫使藩府稅吏撤回荒唐「夜明稅」，滿街商戶拍手稱快（聲望 +40、清譽 +6）！"); }
      else { const fine = Math.min(state.resources.silver, 75); state.resources.silver -= fine; p.gauges.wanted = clamp((p.gauges.wanted || 0) + 6, 0, 100); p.mood = clamp(p.mood - 10, 0, 100); addLog("alert", `【稅吏報復】據理力爭惹怒藩府書吏，強徵罰銀 ${fine} 兩並記恨在冊（忌憚 +6）！`); }
    }
    else if (a === "evt_hol_tax_pay") {
      const due = Math.min(180, Math.max(45, Math.round(state.resources.silver * 0.14)));
      if (state.resources.silver >= due) { state.resources.silver -= due; p.mood = clamp(p.mood - 6, 0, 100); addLog("alert", `【忍痛納苛捐】繳納藩鎮「夜明稅」${due} 兩打發稅吏（心情 -6）。`); }
      else { state.resources.grain = Math.max(0, state.resources.grain - 12); p.mood = clamp(p.mood - 6, 0, 100); addLog("alert", "【以糧抵苛捐】囊中銀少，只得交出 12 擔粗糧打發橫徵稅吏（心情 -6）。"); }
    }
    else if (a === "evt_hol_tax_stall") {
      if (success) { p.stats.com = clamp(p.stats.com + 2, 1, 100); state.resources.reputation += 20; addLog("player", "【合商拖稅】聯手坊市商賈巧借改元風聲拖黃了苛捐（商才 +2、聲望 +20）！"); }
      else { const fine = Math.min(state.resources.silver, 55); state.resources.silver -= fine; state.resources.reputation = Math.max(0, state.resources.reputation - 15); addLog("alert", `【拖延敗露】遭藩兵突擊催繳罰銀 ${fine} 兩、聲望 -15。`); }
    }
    else if (a === "evt_hol_law_argue") {
      if (success) { state.resources.silver += 115; state.resources.reputation += 45; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); addLog("player", "【公堂大勝】當堂指出偽契墨跡漏洞，縣令判豪強誣告反賠銀 +115 兩、聲望 +45、清譽 +8！"); }
      else { const fine = Math.min(state.resources.silver, 65); state.resources.silver -= fine; state.resources.reputation = Math.max(0, state.resources.reputation - 25); p.mood = clamp(p.mood - 10, 0, 100); addLog("alert", `【公堂敗訴】豪強買通胥吏顛倒黑白，判賠銀 ${fine} 兩、聲望 -25！`); }
    }
    else if (a === "evt_hol_law_settle") { addLog("player", "【庭外息訟】耗銀 85 兩請鄉紳說合撤訴，保住祖宅地界免受訟累。"); }
    else if (a === "evt_hol_law_yield") { state.resources.reputation = Math.max(0, state.resources.reputation - 22); p.mood = clamp(p.mood - 10, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 5, 0, 100); addLog("alert", "【隱忍讓地】忍氣吞聲割捨邊角地息事寧人（聲望 -22、心情 -10、定力 +5）。"); }
    else if (a === "evt_hol_levy_grain") { state.resources.grain -= 25; p.militaryMerit += 65; state.resources.reputation += 70; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.influence = clamp(p.gauges.influence + 6, 0, 100); addLog("player", "【輸糧勤王】慷慨捐出 25 擔軍糧馳援前線，獲天子明旨嘉獎（軍功 +65、聲望 +70、權勢 +6）！"); }
    else if (a === "evt_hol_levy_silver") { p.militaryMerit += 55; p.officialMerit += 35; state.resources.reputation += 55; addLog("player", "【捐銀助餉】獻銀 120 兩助朝廷討叛，獲軍功 +55、政績 +35、聲望 +55！"); }
    else if (a === "evt_hol_levy_plead") { state.resources.reputation = Math.max(0, state.resources.reputation - 18); p.gauges.wanted = clamp((p.gauges.wanted || 0) + 4, 0, 100); addLog("alert", "【上表哭窮】詳陳族難求免捐輸，保住銀糧卻遭朝使冷眼（聲望 -18、忌憚 +4）。"); }
    else if (a === "evt_hol_dike_honest") {
      p.stamina = clamp(p.stamina - 20, 0, 100);
      if (state.resources.grain >= 10) state.resources.grain -= 10; else p.stamina = clamp(p.stamina - 10, 0, 100);
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); state.resources.reputation += 70; p.officialMerit += 50;
      addLog("player", "【清廉築堤賑災】親冒風雨賑濟災民不貪分文，百姓立生祠傳頌（清譽 +12、聲望 +70、政績 +50）！");
    }
    else if (a === "evt_hol_dike_skim") { state.resources.silver += 220; p.gauges.cleanRep = clamp(p.gauges.cleanRep - 15, 0, 100); p.gauges.wanted = clamp((p.gauges.wanted || 0) + 10, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 25); addLog("alert", "【暗扣賑銀】截留二成賑款暴得 220 兩，然流言暗湧（清譽 -15、忌憚 +10、聲望 -25）！"); }
    else if (a === "evt_hol_dike_plan") { if (success) { state.resources.silver += 75; state.resources.reputation += 40; p.stats.com = clamp(p.stats.com + 2, 1, 100); addLog("player", "【以工代賑】巧用商策動員災民修堤換糧，公私兩全（酬銀 +75、聲望 +40、商才 +2）！"); } else addLog("player", "【賑災平穩】堤防勉強搶修完畢，功過相抵。"); }
    else if (a === "evt_hol_sos_grain") {
      state.resources.grain -= 20;
      const allyCl = pick(state.clans.filter(c => c.id !== "clan_bandit"));
      if (allyCl) allyCl.relation = clamp(allyCl.relation + 35, -100, 100);
      state.resources.reputation += 55; state.resources.silver += 110; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100);
      addLog("player", `【千里馳糧救友族】撥糧 20 擔助「${allyCl ? allyCl.name : "友族"}」殺出匪圍，對方重謝 110 兩並誓結生死盟（關係 +35、聲望 +55）！`);
    }
    else if (a === "evt_hol_sos_wit") {
      const allyCl = pick(state.clans.filter(c => c.id !== "clan_bandit"));
      if (success) { if (allyCl) allyCl.relation = clamp(allyCl.relation + 24, -100, 100); p.stats.sch = clamp(p.stats.sch + 3, 1, 100); state.resources.reputation += 35; addLog("player", `【奇策解圍】飛書獻策助「${allyCl ? allyCl.name : "友族"}」反敗為勝（關係 +24、計謀 +3、聲望 +35）！`); }
      else addLog("player", "【戰局瞬變】匪軍提早退走，奇策未能派上用場。");
    }
    else if (a === "evt_hol_sos_refuse") { const allyCl = pick(state.clans.filter(c => c.id !== "clan_bandit")); if (allyCl) allyCl.relation = clamp(allyCl.relation - 18, -100, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 10); addLog("alert", `【婉拒求援】亂世自保婉拒「${allyCl ? allyCl.name : "鄰族"}」借糧，兩族生隙（關係 -18、聲望 -10）。`); }
    else if (a === "evt_hol_usurp_report") { p.officialMerit += 60; state.resources.reputation += 50; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); const warCl = state.clans.find(c => c.id === "clan_taiyuan") || state.clans[0]; if (warCl) warCl.relation = clamp(warCl.relation - 25, -100, 100); addLog("player", "【忠義告發逆謀】密奏揭發藩王不臣之心，獲朝廷重賞政績 +60、聲望 +50、清譽 +8！"); }
    else if (a === "evt_hol_usurp_bribe") { state.resources.silver += 260; p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.gauges.wanted = clamp((p.gauges.wanted || 0) + 12, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 10, 0, 100); addLog("alert", "【暗受藩王金帛】不動聲色笑納密銀 +260 兩，卻已被御史細作盯上（忌憚 +12、清譽 -10）！"); }
    else if (a === "evt_hol_usurp_burn") { p.gauges.composure = clamp(p.gauges.composure + 10, 0, 100); p.mood = clamp(p.mood + 6, 0, 100); addLog("player", "【焚函避禍】當場焚毀藩王密信絕不涉九五血爭（定力 +10、心情 +6）。"); }
    else if (a === "evt_hol_joint_join") {
      if (success) { p.officialMerit += 65; state.resources.reputation += 65; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); addLog("player", "【扳倒貪墨權臣】聯名彈劾大獲全勝，貪官落馬抄家，滿朝稱快（政績 +65、聲望 +65、清譽 +10）！"); }
      else { state.resources.reputation = Math.max(0, state.resources.reputation - 30); p.gauges.wanted = clamp((p.gauges.wanted || 0) + 8, 0, 100); p.mood = clamp(p.mood - 12, 0, 100); addLog("alert", "【彈劾反噬】權臣深得寵信反咬誣告，我族遭連坐斥責（聲望 -30、忌憚 +8）！"); }
    }
    else if (a === "evt_hol_joint_leak") { state.resources.silver += 180; p.gauges.cleanRep = clamp(p.gauges.cleanRep - 12, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 20); addLog("alert", "【通風報信賣情】權臣奉上封口銀 +180 兩，然清流恥與為伍（清譽 -12、聲望 -20）。"); }
    else if (a === "evt_hol_joint_stay") { p.gauges.composure = clamp(p.gauges.composure + 5, 0, 100); addLog("player", "【明哲保身】婉謝聯署彈劾，不沾黨爭漩渦（定力 +5）。"); }
    else if (a === "evt_hol_bastard_open" || a === "evt_hol_bastard_quiet" || a === "evt_hol_bastard_refuse") {
      const pastLover = state.npcs.find(n => n.alive && n.intimacyCount > 0 && !n.isSpouse && !n.isSideConsort && !n.isPriorGenElder && !n.marriedToChildId && n.relation !== "先代長輩")
        || state.npcs.find(n => n.intimacyCount > 0 && !n.isSpouse && !n.isSideConsort && !n.isPriorGenElder && !n.marriedToChildId && n.relation !== "先代長輩");
      const isPlayerOwn = !p.virginity?.yuanyang && !!pastLover;
      const adultSon = !isPlayerOwn
        ? (state.children.find(c => c.alive && c.age >= 16 && c.generation > state.generation) || state.children.find(c => c.alive && c.age >= 16))
        : null;
      if (a === "evt_hol_bastard_refuse") {
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 5, 0, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 6, 0, 100);
        let relNote = "";
        if (isPlayerOwn && pastLover && pastLover.alive) {
          pastLover.affinity = clamp(pastLover.affinity - 15, -100, 100);
          relNote = `、${pastLover.name}好感 -15`;
        } else if (!isPlayerOwn && adultSon) {
          adultSon.affinity = clamp((adultSon.affinity || 80) - 12, 0, 100);
          relNote = `、${adultSon.name}好感 -12`;
        }
        addLog("player", `【恪守門風】為護清譽與後宅安寧，贈予薄銀婉拒私生子入譜（清譽 +5、和睦 +6${relNote}）。`, isPlayerOwn && pastLover ? [pastLover.name] : []);
      } else {
        const kidName = popAllowedChildName();
        const kidBundle = rollCharacterBundle();
        const kidRole = pick(["攻", "受", "互攻"]);
        const kidStats = { ...kidBundle.stats, cha: clamp(Math.max(78, kidBundle.stats.cha), 20, 100) };
        const kidGen = isPlayerOwn ? state.generation + 1 : ((adultSon ? adultSon.generation : state.generation) + 1);
        const fName = isPlayerOwn ? p.name : (adultSon ? adultSon.name : p.name);
        const cName = isPlayerOwn && pastLover ? pastLover.name : "外室故人";
        const kidObj = {
          id: "child_bs_" + Date.now() + "_" + randInt(100, 999),
          name: kidName, generation: kidGen, role: kidRole, birthStatus: "外室子",
          age: 1, childVariant: randInt(0, 1), birthMonth: state.date.month, birthDay: state.date.day,
          lifespan: 76 + randInt(0, 18), alive: true,
          fatherName: fName, carrierName: cName,
          stats: kidStats, skills: kidBundle.skills, gifts: kidBundle.gifts, flaws: kidBundle.flaws,
          traits: [...kidBundle.skills, ...kidBundle.gifts, ...kidBundle.flaws],
          examRank: 0, examTitle: "", officialRank: 0, examDoneYear: 0, schoolExp: 0,
          virginity: createVirginity(true, true),
          zhuazhouDone: false, zhuazhouItem: null, educatedThisMonth: false, divinedThisYear: false,
          spouseName: null, spouseWidowed: false, marriedClanId: null, branchBirths: 0, recommendedOffice: false, tourDoneYear: 0, affinity: 88
        };
        state.children.push(kidObj);
        state.genealogy.push({
          id: kidObj.id, name: kidName, generation: kidGen, role: kidRole, birthStatus: "外室子",
          status: `第 ${kidGen} 代外室子 · ${a === "evt_hol_bastard_open" ? "歸宗私生子" : "外院私生子"}（幼兒 · 1歲）`,
          fatherName: fName, carrierName: cName, alive: true, officialTitle: "歸宗幼子"
        });
        if (!state.heirId) state.heirId = kidObj.id;
        state.statsTracker.birthsTotal += 1;
        if (a === "evt_hol_bastard_open") {
          state.resources.reputation += 25; p.mood = clamp(p.mood + 16, 0, 100);
          p.gauges.cleanRep = clamp(p.gauges.cleanRep - 4, 0, 100);
          const hasSp = state.npcs.some(n => n.alive && (n.isSpouse || n.isSideConsort));
          if (hasSp) p.gauges.harmony = clamp(p.gauges.harmony - 6, 0, 100);
          addLog("romance", `【私生子歸宗】將第 ${kidGen} 代異瞳幼子「${kidName}」（生父 ${fName} · 孕育 ${cName}）明媒寫入宗譜培育！聲望 +25、心情 +16，清譽微議 -4${hasSp ? "、後宅微生醋意 -6" : ""}。`, isPlayerOwn && pastLover ? [pastLover.name] : []);
        } else {
          let quietNote = "";
          if (isPlayerOwn && pastLover && pastLover.alive) {
            pastLover.affinity = clamp(pastLover.affinity + 14, -100, 100);
            quietNote = `（${pastLover.name}好感 +14）`;
          } else if (!isPlayerOwn && adultSon) {
            adultSon.affinity = clamp((adultSon.affinity || 80) + 12, 0, 100);
            quietNote = `（${adultSon.name}好感 +12）`;
          }
          p.mood = clamp(p.mood + 12, 0, 100);
          addLog("romance", `【外院妥善撫育】耗銀 60 兩妥善接回第 ${kidGen} 代異瞳私生子「${kidName}」悉心養育，免去流言與後宅風波${quietNote}！`, isPlayerOwn && pastLover ? [pastLover.name] : []);
        }
      }
    }
    else if (a === "evt_hol_locust_lead") {
      if (success) { state.resources.grain += 20; state.resources.reputation += 40; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); addLog("player", "【合力滅蝗保田】率佃農挖溝焚蝗大捷，保住良田兼得新糧 +20 擔、聲望 +40、清譽 +6！"); }
      else { p.health = clamp(p.health - 10, 8, 100); state.resources.grain = Math.max(0, state.resources.grain - 18); p.mood = clamp(p.mood - 8, 0, 100); addLog("alert", "【蝗患難遏】飛蝗鋪天蓋地，勞累傷身（健康 -10）仍折損糧草 18 擔！"); }
    }
    else if (a === "evt_hol_locust_hire") { state.resources.reputation += 30; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 5, 0, 100); addLog("player", "【雇夫捕蝗】花銀 85 兩發動流民捕蝗救苗，保住全季糧倉（聲望 +30、清譽 +5）！"); }
    else if (a === "evt_hol_locust_cut") { state.resources.grain = Math.max(0, state.resources.grain - 16); p.mood = clamp(p.mood - 8, 0, 100); addLog("alert", "【搶收青禾】保全族人安康，然蝗災仍令存糧折損 16 擔（心情 -8）。"); }
    else if (a === "evt_hol_tomb_fight") {
      if (success) { state.resources.silver += 125; state.resources.reputation += 45; p.stats.mar = clamp(p.stats.mar + 2, 1, 100); addLog("player", "【生擒盜墓賊】火速護住祖墳並生擒摸金校尉，繳獲贓銀 +125 兩、聲望 +45、武藝 +2！"); }
      else { p.health = clamp(p.health - 12, 8, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 15); addLog("alert", "【夜追受創】盜墓賊趁霧逃竄並反傷護主（健康 -12、聲望 -15）。"); }
    }
    else if (a === "evt_hol_tomb_pay") { state.resources.reputation += 25; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 5, 0, 100); addLog("player", "【修墳設哨】撥銀 80 兩請官府嚴緝並加固祖墳墓碑，先靈得安（聲望 +25、清譽 +5）。"); }
    else if (a === "evt_hol_tomb_quiet") { p.mood = clamp(p.mood - 12, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 18); addLog("alert", "【低調修墓】悄悄掩平翻動墓土免生風波，心頭沉重（心情 -12、聲望 -18）。"); }
    else if (a === "evt_hol_exam_truth") {
      if (success) { p.officialMerit += 55; state.resources.reputation += 50; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); addLog("player", "【鐵面揭舞弊】當堂呈證扳倒徇私副主考，天下士林交口讚頌（政績 +55、聲望 +50、清譽 +10）！"); }
      else { p.gauges.wanted = clamp((p.gauges.wanted || 0) + 8, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 18); p.mood = clamp(p.mood - 10, 0, 100); addLog("alert", "【考官同黨反撲】舞弊案遭權貴強壓，我族反遭中傷（忌憚 +8、聲望 -18）！"); }
    }
    else if (a === "evt_hol_exam_bribe") { state.resources.silver += 210; p.gauges.cleanRep = clamp(p.gauges.cleanRep - 14, 0, 100); p.gauges.wanted = clamp((p.gauges.wanted || 0) + 10, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 22); addLog("alert", "【收銀緘口】笑納封口重金 +210 兩，然清譽蒙塵（清譽 -14、忌憚 +10、聲望 -22）。"); }
    else if (a === "evt_hol_exam_silent") { p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); addLog("player", "【明哲避嫌】託病不涉科場舞弊是非（定力 +6）。"); }
    else if (a === "evt_hol_inner_judge") {
      if (success) { p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); state.resources.reputation += 20; addLog("player", "【嚴明家法】抽絲剝繭查清下藥始末並公正處置，後宅重歸安寧（和睦 +14、定力 +6、聲望 +20）！"); }
      else { p.gauges.harmony = clamp(p.gauges.harmony - 12, 0, 100); p.mood = clamp(p.mood - 8, 0, 100); addLog("alert", "【後宅難斷】各執一詞未能平息怨氣，內宅芥蒂更深（和睦 -12、心情 -8）。"); }
    }
    else if (a === "evt_hol_inner_soothe") { p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100); state.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort)).forEach(n => { n.affinity = clamp(n.affinity + 4, -100, 100); }); addLog("romance", "【溫言安撫後宅】花銀 55 兩請郎中並分贈錦緞平息風波（後宅和睦 +12、正側室好感各 +4）。"); }
    else if (a === "evt_hol_inner_ignore") { p.gauges.harmony = clamp(p.gauges.harmony - 14, 0, 100); p.mood = clamp(p.mood - 8, 0, 100); state.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort)).forEach(n => { n.affinity = clamp(n.affinity - 4, -100, 100); }); addLog("alert", "【冷落後宅】甩袖宿於書房，正側室愈發委屈（和睦 -14、好感各 -4、心情 -8）。"); }
    else if (a === "evt_hol_acad_self") { p.stats.lit = clamp(p.stats.lit + 4, 1, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100); const sc3 = meetByFilter(n => n.temperamentGroup === "溫潤與書卷氣" || n.occId === "occ_noble", 16); addLog("romance", `【名儒書院游學】聽講三日醍醐灌頂（文才 +4、計謀 +2）${sc3 ? `，並結識同窗「${sc3.name}」（好感 +16）` : ""}！`, sc3 ? [sc3.name] : []); }
    else if (a === "evt_hol_acad_kids") { const kids = state.children.filter(c => c.alive); if (kids.length) { kids.forEach(c => { c.stats.lit = clamp(c.stats.lit + 5, 1, 100); c.stats.art = clamp(c.stats.art + 5, 1, 100); }); addLog("player", `【子嗣游學名院】全體 ${kids.length} 位子嗣赴大儒講壇旁聽，文才與藝才各進境 +5！`); } else { p.stats.lit = clamp(p.stats.lit + 3, 1, 100); p.stats.art = clamp(p.stats.art + 3, 1, 100); addLog("player", "【獨遊名院】族中暫無子嗣，遂由家主親聽經史音律（文才 +3、藝才 +3）！"); } }
    else if (a === "evt_hol_acad_poem") { state.resources.reputation += 45; state.resources.silver += 75; p.stats.art = clamp(p.stats.art + 2, 1, 100); addLog("player", "【書院文會奪彩】吟詩作賦驚艷講堂，獲山長賞銀 +75 兩、聲望 +45、藝才 +2！"); }
    else if (a === "evt_hol_foal_keep") { if ((state.inventory.items.gift_horse || 0) < 1) { state.inventory.items.gift_horse = 1; p.equippedHorse = "gift_horse"; addLog("player", "【喜得千里駒】馴服雪白寶駒「照夜玉獅子」直接配鞍入廄，跨郡行旅減半、戰力 +18！"); } else { state.resources.silver += 210; state.resources.reputation += 25; addLog("player", "【售駒得金】廄中已有良駒，將神駿小千里駒高價售予愛馬權貴淨賺 +210 兩、聲望 +25！"); } }
    else if (a === "evt_hol_foal_gift") { const fc = pick(state.clans.filter(c => c.id !== "clan_bandit")); if (fc) fc.relation = clamp(fc.relation + 30, -100, 100); state.resources.reputation += 50; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); addLog("player", `【寶駒贈友族】將千里馬駒贈予「${fc ? fc.name : "望族"}」，對方欣喜若狂（關係 +30、聲望 +50、清譽 +6）！`); }
    else if (a === "evt_hol_foal_army") { state.fief.morale = clamp((state.fief.morale || 65) + 15, 0, 100); p.stats.mar = clamp(p.stats.mar + 2, 1, 100); p.militaryMerit += 25; addLog("player", "【良駒入營】神駒編入軍營帶動戰馬氣勢，私兵士氣 +15、武藝 +2、軍功 +25！"); }
    else if (a === "evt_hol_ret_accept") {
      const cand = state.npcs.find(n => n.alive && !n.isRetainer && n.clanId !== "clan_bandit" && !n.isPriorGenElder && !n.marriedToChildId && n.relation !== "先代長輩");
      if (cand) {
        const curRet = state.npcs.filter(n => n.isRetainer && n.alive).length;
        if (curRet >= getMaxRetainers()) state.houses += 1;
        cand.met = true; cand.isRetainer = true; cand.followed = true; cand.prefId = state.homePrefId;
        if (!cand.isSpouse && !cand.isSideConsort && !cand.isSwornBrother && !cand.isPriorGenElder && !cand.marriedToChildId) cand.relation = "門客";
        cand.affinity = clamp(cand.affinity + 20, -100, 100);
        addLog("romance", `【茶樓奇士拜門】名士「${cand.name}」慕名分文不取拜入府中成為忠誠門客（好感 +20）！`, [cand.name]);
      } else {
        state.resources.silver += 120; state.inventory.items.book_intrigue = (state.inventory.items.book_intrigue || 0) + 1;
        addLog("player", "【奇士贈禮】贈銀 +120 兩與孤本典籍 1 冊！");
      }
    }
    else if (a === "evt_hol_ret_friend") { const fr = meetByFilter(n => n.clanId !== "clan_bandit", 24); state.resources.reputation += 35; p.stats.lit = clamp(p.stats.lit + 2, 1, 100); addLog("romance", `【布衣至交】與奇士「${fr ? fr.name : "名流"}」引為知己（好感 +24、聲望 +35、文才 +2）！`, fr ? [fr.name] : []); }
    else if (a === "evt_hol_ret_learn") { p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.stats.com = clamp(p.stats.com + 2, 1, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.mood = clamp(p.mood + 12, 0, 100); addLog("player", "【一夜聽君書】與奇士促膝論道，文才 +2、商才 +2、計謀 +2、心情 +12！"); }
    else if (a === "evt_hol_res_accept") { const bro = meetByFilter(n => n.clanId !== "clan_bandit", 20); state.resources.silver += 160; state.resources.grain += 30; addLog("romance", `【俠義結金蘭】接受「${bro ? bro.name : "義士"}」雪中送炭之銀 +160 兩、新米 +30 擔並結為金蘭（好感 +20）！`, bro ? [bro.name] : []); }
    else if (a === "evt_hol_res_half") { state.resources.silver += 85; state.resources.grain += 20; state.resources.reputation += 50; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); addLog("player", "【清高風骨】僅收半數銀糧（+85 兩、+20 擔），俠名與清譽倍增（聲望 +50、清譽 +8）！"); }
    else if (a === "evt_hol_res_wine") { const bro2 = meetByFilter(n => n.clanId !== "clan_bandit", 22); state.resources.affectionPts += 15; p.mood = clamp(p.mood + 18, 0, 100); p.stats.art = clamp(p.stats.art + 2, 1, 100); addLog("romance", `【對飲訴衷腸】與「${bro2 ? bro2.name : "知己"}」把酒言歡（好感 +22、情意 +15、心情 +18、藝才 +2）！`, bro2 ? [bro2.name] : []); }
    else if (a === "evt_hol_siege_fight") {
      if (success) { state.resources.silver += 125; p.militaryMerit += 45; state.resources.reputation += 55; addLog("player", "【塢堡血戰大捷】親率護院私兵登牆擊潰夜撲潰兵，繳獲贓銀 +125 兩、軍功 +45、聲望 +55！"); }
      else { const lost = Math.min(85, state.resources.silver); state.resources.silver -= lost; state.resources.grain = Math.max(0, state.resources.grain - 15); p.health = clamp(p.health - 14, 8, 100); addLog("alert", `【苦戰負傷】流寇勢大衝破外門，負傷健康 -14、失銀 ${lost} 兩與糧 15 擔！`); }
    }
    else if (a === "evt_hol_siege_ransom") { p.gauges.composure = clamp(p.gauges.composure + 5, 0, 100); p.mood = clamp(p.mood - 6, 0, 100); addLog("player", "【破財退敵】擲出 95 兩買路銀遣退流民潰兵，保住祖宅與全員安康（定力 +5）。"); }
    else if (a === "evt_hol_siege_evac") { state.resources.grain = Math.max(0, state.resources.grain - 22); state.resources.reputation = Math.max(0, state.resources.reputation - 20); p.mood = clamp(p.mood - 10, 0, 100); addLog("alert", "【密室避亂】保全闔府性命無傷，然外倉存糧被掠 22 擔（聲望 -20、心情 -10）。"); }
    else if (a === "evt_hol_plague_herb") {
      if (success) { state.resources.reputation += 60; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); p.stats.lit = clamp(p.stats.lit + 2, 1, 100); addLog("player", "【懸壺辟瘟】配製辟瘟良方遏止時疫蔓延，全郡交口稱善（聲望 +60、清譽 +12、文才 +2）！"); }
      else { p.health = clamp(p.health - 14, 8, 100); p.mood = clamp(p.mood - 10, 0, 100); addLog("alert", "【施藥染疫】藥力不濟反為疫氣所侵，臥床靜養多日（健康 -14、心情 -10）！"); }
    }
    else if (a === "evt_hol_plague_buy") { state.resources.reputation += 45; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.health = clamp(p.health + 6, 1, 100); addLog("player", "【重金施藥】花銀 90 兩廣發辟瘟靈藥護住坊鄰與府宅（聲望 +45、清譽 +10、健康 +6）！"); }
    else if (a === "evt_hol_plague_seal") { p.mood = clamp(p.mood - 8, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 15); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 5, 0, 100); addLog("alert", "【封府避疫】閉門薰艾十日平安度過時疫，然聲望微跌（聲望 -15、清譽 -5）。"); }
    else if (a === "evt_hol_conscript_send") {
      if (success) { p.militaryMerit += 65; state.resources.reputation += 50; state.resources.silver += 110; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 6); addLog("player", "【點兵平叛奏凱】親率族兵助王師大勝，獲賞銀 +110 兩、軍功 +65、聲望 +50、忌憚 -6！"); }
      else { p.health = clamp(p.health - 10, 8, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 15); if (state.fief.troops > 20) state.fief.troops = Math.max(10, Math.round(state.fief.troops * 0.85)); addLog("alert", "【前線失利】討叛遭遇伏兵負傷撤回（健康 -10、聲望 -15）。"); }
    }
    else if (a === "evt_hol_conscript_hire") { p.militaryMerit += 45; p.officialMerit += 40; state.resources.reputation += 35; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 8); addLog("player", "【募勇應徵】撥銀 110 兩招募精壯代族應徵，獲軍功 +45、政績 +40、聲望 +35、忌憚 -8！"); }
    else if (a === "evt_hol_conscript_exempt") {
      if (success) { state.resources.reputation += 15; p.stats.sch = clamp(p.stats.sch + 2, 1, 100); addLog("player", "【上表免役】援引舊例陳情獲准豁免丁役（聲望 +15、計謀 +2）！"); }
      else { const fine = Math.min(60, state.resources.silver); state.resources.silver -= fine; p.gauges.wanted = clamp((p.gauges.wanted || 0) + 12, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 28); addLog("alert", `【乞免遭參】兵部斥我族推諉兵役，罰沒銀 ${fine} 兩並遭忌憚 +12、聲望 -28！`); }
    }
    else if (a === "evt_hol_slander_expose") {
      const allyC = pick(state.clans.filter(c => c.id !== "clan_bandit"));
      if (success) { if (allyC) allyC.relation = clamp(allyC.relation + 35, -100, 100); state.resources.reputation += 55; p.stats.sch = clamp(p.stats.sch + 3, 1, 100); addLog("player", `【當堂揭破挑撥】出示偽函筆跡鐵證洗雪冤屈，「${allyC ? allyC.name : "友族"}」更生敬重（關係 +35、聲望 +55、計謀 +3）！`); }
      else { if (allyC) allyC.relation = clamp(allyC.relation - 20, -100, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 18); addLog("alert", `【流言難清】一時查無實據，與「${allyC ? allyC.name : "鄰族"}」生出芥蒂（關係 -20、聲望 -18）。`); }
    }
    else if (a === "evt_hol_slander_gift") {
      const allyC = pick(state.clans.filter(c => c.id !== "clan_bandit"));
      if (allyC) allyC.relation = clamp(allyC.relation + 28, -100, 100);
      state.resources.reputation += 30; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100);
      addLog("player", `【把酒釋疑】親攜厚禮 85 兩登門開誠布公，與「${allyC ? allyC.name : "友族"}」盡釋前嫌（關係 +28、聲望 +30、清譽 +6）！`);
    }
    else if (a === "evt_hol_slander_counter") {
      const allyC = pick(state.clans.filter(c => c.id !== "clan_bandit"));
      if (success) { state.resources.silver += 140; p.stats.sch = clamp(p.stats.sch + 3, 1, 100); state.resources.reputation += 25; p.gauges.cleanRep = clamp(p.gauges.cleanRep - 6, 0, 100); addLog("player", "【反間奇謀得手】巧設反間計令敵族內訌自亂，迫其密奉賠罪銀 +140 兩、計謀 +3（清譽微降 -6）！"); }
      else { p.gauges.wanted = clamp((p.gauges.wanted || 0) + 10, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 25); if (allyC) allyC.relation = clamp(allyC.relation - 15, -100, 100); addLog("alert", "【反間敗露】計謀走漏反招各家猜忌（忌憚 +10、聲望 -25、友族關係 -15）！"); }
    }
    else if (a === "evt_hol_match_fight") {
      if (success) {
        const prizeNpc = meetByFilter(n => n.clanId !== "clan_bandit" && !n.isSpouse && !n.isSideConsort && !n.marriedToChildId && !n.isPriorGenElder, 28);
        state.resources.silver += 110; state.resources.reputation += 45; p.stats.mar = clamp(p.stats.mar + 2, 1, 100);
        addLog("romance", `【擂台奪魁】紅綢擂台力壓群雄！贏得彩銀 +110 兩、聲望 +45、武藝 +2${prizeNpc ? `，更獲「${prizeNpc.name}」青眼相看（好感 +28）` : ""}！`, prizeNpc ? [prizeNpc.name] : []);
      } else {
        p.health = clamp(p.health - 10, 8, 100); p.mood = clamp(p.mood - 8, 0, 100); p.stats.mar = clamp(p.stats.mar + 1, 1, 100);
        addLog("alert", "【擂台惜敗】數十回合後不敵勁敵敗下陣來（健康 -10、心情 -8），然實戰磨鍊武藝 +1。");
      }
    }
    else if (a === "evt_hol_match_watch") {
      const watchNpc = meetByFilter(n => n.clanId !== "clan_bandit", 14);
      p.stats.art = clamp(p.stats.art + 1, 1, 100); p.mood = clamp(p.mood + 6, 0, 100);
      addLog("romance", `【台下觀戰結交】品茗賞武並與看台名流${watchNpc ? `「${watchNpc.name}」` : "諸公子"}相談甚歡（好感 +14、藝才 +1、心情 +6）。`, watchNpc ? [watchNpc.name] : []);
    }
    else if (a === "evt_hol_match_bet") {
      if (success) { state.resources.silver += 135; p.stats.sch = clamp(p.stats.sch + 2, 1, 100); addLog("player", "【慧眼贏彩】精準看破拳腳虛實押中黑馬，淨贏彩銀 +135 兩、計謀 +2！"); }
      else { const lost = Math.min(50, state.resources.silver); state.resources.silver -= lost; p.gauges.cleanRep = clamp(p.gauges.cleanRep - 4, 0, 100); addLog("alert", `【押彩失手】擂台冷門頻出輸去彩銀 ${lost} 兩（清譽 -4）。`); }
    }
    else if (a === "evt_hol_spy_entertain") {
      if (success) { p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 10); p.officialMerit += 35; state.resources.reputation += 30; addLog("player", "【坦蕩釋疑】開門呈驗民團防匪名冊令朝廷暗探心折回稟（忌憚 -10、政績 +35、聲望 +30）！"); }
      else { p.gauges.wanted = clamp((p.gauges.wanted || 0) + 10, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 20); addLog("alert", "【暗探挑刺】密使吹毛求疵稱我族私甲逾制，朝堂忌憚 +10、聲望 -20！"); }
    }
    else if (a === "evt_hol_spy_bribe") { p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 6); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 6, 0, 100); addLog("player", "【茶敬平疑】密塞 100 兩打點探子寫下美言回奏（忌憚 -6、清譽 -6）。"); }
    else if (a === "evt_hol_spy_expel") {
      if (success) {
        p.stats.sch = clamp(p.stats.sch + 3, 1, 100); p.gauges.wanted = clamp((p.gauges.wanted || 0) + 4, 0, 100);
        if (!state.revenge.resolved) gainRevengeClue(1, "自驅逐的神秘暗探腰牌中追出幕後權貴密印");
        else state.resources.silver += 100;
        addLog("player", "【扣押細作】奪下神秘暗探腰牌並將其逐出郡界（計謀 +3、忌憚微增 +4）！");
      } else {
        p.gauges.wanted = clamp((p.gauges.wanted || 0) + 15, 0, 100); p.health = clamp(p.health - 8, 8, 100);
        addLog("alert", "【細作脫逃反噬】圍捕失手令對方脫逃密報朝廷（忌憚 +15、健康 -8）！");
      }
    }
    else if (a === "evt_hol_poetry_shine") {
      state.resources.reputation += 50; p.stats.lit = clamp(p.stats.lit + 3, 1, 100); p.stats.art = clamp(p.stats.art + 2, 1, 100);
      const poet = meetByFilter(n => n.temperamentGroup === "溫潤與書卷氣" || n.occId === "occ_noble", 20);
      addLog("romance", `【曲水流觴奪魁】蘭亭詩會七步成詩驚艷清流（聲望 +50、文才 +3、藝才 +2）${poet ? `，與「${poet.name}」相見恨晚（好感 +20）` : ""}！`, poet ? [poet.name] : []);
    }
    else if (a === "evt_hol_poetry_kids") {
      const kids = state.children.filter(c => c.alive);
      if (kids.length) {
        kids.forEach(c => { c.stats.lit = clamp(c.stats.lit + 4, 1, 100); c.stats.art = clamp(c.stats.art + 4, 1, 100); c.stats.cha = clamp(c.stats.cha + 3, 1, 100); });
        addLog("player", `【後輩赴會見世面】族中 ${kids.length} 位子嗣隨席參與曲水流觴雅集，文才 +4、藝才 +4、魅力 +3！`);
      } else {
        p.stats.cha = clamp(p.stats.cha + 3, 1, 100); p.mood = clamp(p.mood + 15, 0, 100);
        addLog("player", "【蘭亭獨酌】暫無子嗣隨行，家主獨賞曲水絲竹風姿更勝（魅力 +3、心情 +15）！");
      }
    }
    else if (a === "evt_hol_poetry_network") {
      const fc = pick(state.clans.filter(c => c.id !== "clan_bandit"));
      if (fc) fc.relation = clamp(fc.relation + 22, -100, 100);
      state.resources.silver += 85; state.resources.affectionPts += 12;
      addLog("player", `【雅集通商誼】藉文會與「${fc ? fc.name : "名門"}」相談甚歡（關係 +22、潤筆禮銀 +85 兩、情意 +12）！`);
    }
    else if (a === "evt_hol_grescue_pay") {
      const saved = meetByFilter(n => n.clanId !== "clan_bandit", 30);
      state.resources.reputation += 55; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100);
      const cl = saved ? state.clans.find(c => c.id === saved.clanId) : pick(state.clans.filter(c => c.id !== "clan_bandit"));
      if (cl) cl.relation = clamp(cl.relation + 20, -100, 100);
      addLog("romance", `【義釋賭債名士】慨代償銀 75 兩救下${saved ? `「${saved.name}」（好感 +30）` : "落魄才俊"}，聲望 +55、清譽 +10${cl ? `、${cl.name}關係 +20` : ""}！`, saved ? [saved.name] : []);
    }
    else if (a === "evt_hol_grescue_wit") {
      if (success) {
        const saved = meetByFilter(n => n.clanId !== "clan_bandit", 26);
        state.resources.silver += 70; state.resources.reputation += 50; p.stats.sch = clamp(p.stats.sch + 3, 1, 100);
        addLog("romance", `【智破老千賭局】當街拆穿灌鉛骰子令賭坊賠罪奉銀 +70 兩，救下${saved ? `「${saved.name}」（好感 +26）` : "名士"}，聲望 +50、計謀 +3！`, saved ? [saved.name] : []);
      } else {
        const saved = meetByFilter(n => n.clanId !== "clan_bandit", 12);
        p.health = clamp(p.health - 6, 8, 100); p.mood = clamp(p.mood - 6, 0, 100);
        addLog("alert", `【拔刀解圍微傷】與賭坊打手推擠微傷（健康 -6），仍護送${saved ? `「${saved.name}」` : "對方"}安然脫身（好感 +12）。`, saved ? [saved.name] : []);
      }
    }
    else if (a === "evt_hol_grescue_advice") { p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); state.resources.reputation += 25; p.mood = clamp(p.mood + 10, 0, 100); p.stats.luc = clamp(p.stats.luc + 2, 1, 100); addLog("player", "【良言勸善】說和賭債並勸公子痛改前非（清譽 +8、聲望 +25、心情 +10、幸運 +2）。"); }
    else if (a === "evt_hol_bid_win") {
      if (state.shops.length > 0) {
        const tgtShop = state.shops.find(s => s.level < 5) || state.shops[0];
        tgtShop.level = Math.min(5, tgtShop.level + 1);
        state.resources.reputation += 55; p.stats.com = clamp(p.stats.com + 2, 1, 100);
        addLog("player", `【競標奪魁】砸銀 130 兩力壓群族奪下鬧市旺鋪，順勢將「${tgtShop.name}」擴建升至 Lv.${tgtShop.level}（聲望 +55、商才 +2）！`);
      } else {
        state.resources.silver += 190; state.resources.reputation += 55; p.stats.com = clamp(p.stats.com + 2, 1, 100);
        addLog("player", "【旺鋪轉租獲利】奪標後高價轉租旺鋪經營權，反賺租金 +190 兩、聲望 +55、商才 +2！");
      }
    }
    else if (a === "evt_hol_bid_bluff") {
      if (success) { state.resources.silver += 125; p.stats.sch = clamp(p.stats.sch + 3, 1, 100); state.resources.reputation += 25; addLog("player", "【巧計抬價】誘使敵族高位接盤並賺得私下退讓費 +125 兩、計謀 +3、聲望 +25！"); }
      else { state.resources.reputation = Math.max(0, state.resources.reputation - 15); p.mood = clamp(p.mood - 8, 0, 100); addLog("alert", "【競標失算】抬價過火反遭行會譏笑（聲望 -15、心情 -8）。"); }
    }
    else if (a === "evt_hol_bid_ally") {
      const allyC = pick(state.clans.filter(c => c.id !== "clan_bandit"));
      if (allyC) allyC.relation = clamp(allyC.relation + 28, -100, 100);
      state.resources.reputation += 30; state.resources.silver += 55;
      addLog("player", `【謙讓旺鋪結好】將鬧市標位讓予「${allyC ? allyC.name : "友族"}」，對方感念厚誼贈謝禮 +55 兩（關係 +28、聲望 +30）！`);
    }
    else if (a === "evt_hol_villain_report") {
      if (success) { state.resources.reputation += 55; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); p.officialMerit += 45; state.resources.silver += 85; addLog("player", "【為民除害】當堂揭發豪門惡少作奸犯科罪行，官府嘉獎銀 +85 兩、聲望 +55、清譽 +12、政績 +45！"); }
      else { state.resources.reputation = Math.max(0, state.resources.reputation - 20); p.gauges.wanted = clamp((p.gauges.wanted || 0) + 6, 0, 100); addLog("alert", "【豪門反撲】惡少族長重金疏通反誣我族生事（聲望 -20、忌憚 +6）。"); }
    }
    else if (a === "evt_hol_villain_blackmail") {
      if (success) { state.resources.silver += 190; p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 10, 0, 100); addLog("alert", "【密索封口銀】持罪證迫使豪門私了奉上 +190 兩，計謀 +2，然清譽有損 -10。"); }
      else { p.gauges.cleanRep = clamp(p.gauges.cleanRep - 14, 0, 100); p.gauges.wanted = clamp((p.gauges.wanted || 0) + 10, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 22); addLog("alert", "【反遭倒打一耙】私索封口銀走漏風聲，反招官府猜忌（清譽 -14、忌憚 +10、聲望 -22）！"); }
    }
    else if (a === "evt_hol_villain_skip") { p.gauges.composure = clamp(p.gauges.composure + 5, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 3, 0, 100); addLog("player", "【明哲避禍】低調離去不捲長街紛爭（定力 +5、清譽 -3）。"); }
    else if (a === "evt_hol_purge_shelter") {
      if (success) {
        const loyal = meetByFilter(n => n.clanId !== "clan_bandit", 30);
        state.resources.reputation += 65; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); state.resources.silver += 135;
        addLog("romance", `【俠肝義膽請赦成功】聯合清流替故舊無辜支脈求得恩赦！獲重謝銀 +135 兩、聲望 +65、清譽 +12${loyal ? `，更結下生死之交「${loyal.name}」（好感 +30）` : ""}！`, loyal ? [loyal.name] : []);
      } else {
        const fine = Math.min(70, state.resources.silver);
        state.resources.silver -= fine; p.gauges.wanted = clamp((p.gauges.wanted || 0) + 14, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 25);
        addLog("alert", `【庇護遭參】藏匿罪臣家眷事洩，遭罰銀 ${fine} 兩、朝堂忌憚 +14、聲望 -25！`);
      }
    }
    else if (a === "evt_hol_purge_fund") { state.resources.reputation += 45; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.stats.luc = clamp(p.stats.luc + 2, 1, 100); addLog("player", "【暗助南渡】匿名贈銀 95 兩助故舊遠走避禍，仁義無雙且不留痕跡（聲望 +45、清譽 +10、幸運 +2）！"); }
    else if (a === "evt_hol_purge_cut") { p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 8); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 8, 0, 100); p.mood = clamp(p.mood - 10, 0, 100); addLog("alert", "【斷腕自保】焚毀舊信劃清界線以保滿門無虞（忌憚 -8、定力 +6，然清譽 -8、心情 -10）。"); }
    else if (a === "evt_hol_rmatch_accept") {
      const crown = state.clans.find(c => c.id === "clan_crown") || state.clans[0];
      if (crown) crown.relation = clamp(crown.relation + 35, -100, 100);
      state.resources.reputation += 65; p.officialMerit += 40; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 10);
      addLog("player", "【恭接懿旨結宗室】備厚禮 100 兩與洛京宗室締盟（宗室關係 +35、聲望 +65、政績 +40、忌憚 -10）！");
    }
    else if (a === "evt_hol_rmatch_tact") {
      if (success) { state.resources.reputation += 35; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.stats.cha = clamp(p.stats.cha + 2, 1, 100); addLog("player", "【得體辭謝】辭令溫婉不卑不亢，反令宮廷讚許孝義氣節（聲望 +35、清譽 +8、魅力 +2）！"); }
      else { const crown = state.clans.find(c => c.id === "clan_crown"); if (crown) crown.relation = clamp(crown.relation - 20, -100, 100); p.gauges.wanted = clamp((p.gauges.wanted || 0) + 8, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 15); addLog("alert", "【辭謝惹怨】宗室覺顏面受損（關係 -20、忌憚 +8、聲望 -15）。"); }
    }
    else if (a === "evt_hol_rmatch_gift") {
      const crown = state.clans.find(c => c.id === "clan_crown"); if (crown) crown.relation = clamp(crown.relation + 10, -100, 100);
      state.resources.reputation += 20; p.stats.art = clamp(p.stats.art + 2, 1, 100); p.mood = clamp(p.mood + 6, 0, 100);
      addLog("player", "【雅禮轉文交】以書畫名帖改結雅交，四平八穩（宗室關係 +10、聲望 +20、藝才 +2）。");
    }
    else if (a === "evt_hol_audit_open") {
      if (success) { state.resources.reputation += 50; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.officialMerit += 45; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 8); addLog("player", "【清白過關】帳目分毫不差獲欽差上書嘉勉（聲望 +50、清譽 +10、政績 +45、忌憚 -8）！"); }
      else { const fine = Math.min(80, state.resources.silver); state.resources.silver -= fine; p.gauges.wanted = clamp((p.gauges.wanted || 0) + 8, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 20); addLog("alert", `【帳冊疏漏補罰】查出舊帳筆誤補繳罰銀 ${fine} 兩（忌憚 +8、聲望 -20）！`); }
    }
    else if (a === "evt_hol_audit_feast") { state.resources.reputation += 20; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 5); addLog("player", "【平冊過檢】耗銀 90 兩請資深帳房理平帳冊並妥善接待欽差，平安無虞（聲望 +20、忌憚 -5）。"); }
    else if (a === "evt_hol_audit_delay") {
      if (success) { p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 4, 0, 100); addLog("player", "【暗換舊冊脫身】神不知鬼不覺抽換瑕疵舊帳避過盤查（計謀 +2、清譽 -4）。"); }
      else { const fine = Math.min(100, state.resources.silver); state.resources.silver -= fine; p.gauges.wanted = clamp((p.gauges.wanted || 0) + 15, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 12, 0, 100); addLog("alert", `【毀帳敗露】暗中銷毀稅冊被欽差逮個正著！重罰銀 ${fine} 兩、朝堂忌憚 +15、清譽 -12！`); }
    }
    else if (a === "evt_hol_caravan_charge") {
      if (success) {
        state.resources.silver += 135; state.resources.reputation += 45; p.stats.mar = clamp(p.stats.mar + 2, 1, 100);
        if (!state.revenge.resolved) gainRevengeClue(1, "在劫商匪徒身上搜出黑風寨專用火漆暗記");
        addLog("player", "【山道馳援奪貨】率護院殺散劫匪保住商隊並繳獲贓銀 +135 兩、聲望 +45、武藝 +2！");
      } else {
        const lost = Math.min(80, state.resources.silver); state.resources.silver -= lost; p.health = clamp(p.health - 12, 8, 100); p.mood = clamp(p.mood - 8, 0, 100);
        addLog("alert", `【山谷遇伏受創】匪徒早有埋伏，負傷退回（健康 -12、貨損折銀 ${lost} 兩）！`);
      }
    }
    else if (a === "evt_hol_caravan_ransom") { state.resources.reputation += 15; p.stats.com = clamp(p.stats.com + 1, 1, 100); addLog("player", "【買路保貨】付銀 85 兩保住商隊夥計與全車貨物信譽（聲望 +15、商才 +1）。"); }
    else if (a === "evt_hol_caravan_abandon") { const lost = Math.min(75, state.resources.silver); state.resources.silver -= lost; state.resources.grain = Math.max(0, state.resources.grain - 12); p.mood = clamp(p.mood - 8, 0, 100); addLog("alert", `【棄車保人】夥計全數脫險，然折損貨銀 ${lost} 兩與糧草 12 擔（心情 -8）。`); }
    else if (a === "evt_hol_west_broker") {
      if (success) { state.resources.silver += 160; p.stats.com = clamp(p.stats.com + 3, 1, 100); state.resources.reputation += 40; addLog("player", "【胡商巨單撮合】憑三寸不爛之舌促成西域奇貨大單，獲重佣 +160 兩、商才 +3、聲望 +40！"); }
      else { state.resources.silver += 45; p.stats.com = clamp(p.stats.com + 1, 1, 100); addLog("player", "【微佣茶敬】雖未成大單，胡商仍敬贈酬銀 +45 兩、商才 +1。"); }
    }
    else if (a === "evt_hol_west_buy") {
      const unownedRelic = ITEM_CATALOG.find(i => i.type === "relic" && !state.inventory.relics.includes(i.id));
      state.resources.reputation += 35; p.mood = clamp(p.mood + 10, 0, 100);
      if (unownedRelic) {
        state.inventory.relics.push(unownedRelic.id);
        addLog("romance", `【西域淘寶大賺】僅花 70 兩便自胡商處購得稀世紅塵秘器「${unownedRelic.name}」（聲望 +35、心情 +10）！`);
      } else {
        state.inventory.items.med_fertility = (state.inventory.items.med_fertility || 0) + 1;
        state.inventory.items.med_heal = (state.inventory.items.med_heal || 0) + 1;
        addLog("player", "【西域購藥】秘閣已滿，遂花 70 兩收購西域「麒麟送子湯」與「金瘡玉露膏」各 1 份（聲望 +35）！");
      }
    }
    else if (a === "evt_hol_west_guide") { state.resources.reputation += 35; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.stats.luc = clamp(p.stats.luc + 2, 1, 100); state.resources.affectionPts += 12; addLog("player", "【輿圖結善緣】贈九州行旅輿圖予西域駝隊，聲望 +35、清譽 +8、幸運 +2、情意 +12！"); }
    else if (a === "evt_hol_revolt_join") { p.militaryMerit += 55; state.resources.reputation += 50; state.resources.silver += 95; state.fief.morale = clamp((state.fief.morale || 65) + 10, 10, 100); addLog("player", "【助義民清殘匪】與義軍合擊敗退亂匪，獲軍功 +55、聲望 +50、繳獲賞銀 +95 兩、私兵士氣 +10！"); }
    else if (a === "evt_hol_revolt_comfort") { state.resources.reputation += 60; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); p.officialMerit += 25; p.mood = clamp(p.mood + 12, 0, 100); addLog("player", "【安民復市】搭棚施茶安撫光復州縣百姓，聲望 +60、清譽 +12、政績 +25、心情 +12！"); }
    else if (a === "evt_hol_revolt_recruit") {
      const hero = meetByFilter(n => n.clanId !== "clan_bandit", 24);
      state.resources.reputation += 25; p.stats.cha = clamp(p.stats.cha + 2, 1, 100);
      addLog("romance", `【結納光復豪傑】設席款待義民俊彥，與「${hero ? hero.name : "豪傑"}」相交甚歡（好感 +24、聲望 +25、魅力 +2）！`, hero ? [hero.name] : []);
    }
    else if (a === "evt_hol_books_burn") {
      if (success) { p.stats.sch = clamp(p.stats.sch + 3, 1, 100); p.gauges.composure = clamp(p.gauges.composure + 5, 0, 100); addLog("player", "【密焚禁書消禍】連夜無聲銷毀夾藏禁書並嚴飭家僕，不留半點把柄（計謀 +3、定力 +5）。"); }
      else { p.gauges.wanted = clamp((p.gauges.wanted || 0) + 8, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 6, 0, 100); addLog("alert", "【焚書起煙遭疑】鄰坊嗅得焦紙異味私下議論，招致官府猜忌（忌憚 +8、清譽 -6）。"); }
    }
    else if (a === "evt_hol_books_turnin") { p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 10); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); state.resources.reputation += 30; p.mood = clamp(p.mood - 6, 0, 100); addLog("player", "【主動上繳表忠】將舊箱禁書原封繳送郡衙，獲讚明哲忠謹（忌憚 -10、清譽 +10、聲望 +30）。"); }
    else if (a === "evt_hol_books_hide") {
      if (success) { p.stats.lit = clamp(p.stats.lit + 3, 1, 100); p.stats.sch = clamp(p.stats.sch + 4, 1, 100); p.gauges.wanted = clamp((p.gauges.wanted || 0) + 5, 0, 100); addLog("player", "【秘讀奇策大進】暗中抄錄禁冊精義後銷毀原稿，才智大漲（文才 +3、計謀 +4、忌憚 +5）！"); }
      else { const fine = Math.min(90, state.resources.silver); state.resources.silver -= fine; p.gauges.wanted = clamp((p.gauges.wanted || 0) + 15, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 25); addLog("alert", `【藏禁遭搜】官差突襲查獲禁冊殘頁，罰銀 ${fine} 兩、忌憚 +15、聲望 -25！`); }
    }
    else if (a === "evt_hol_drought_dig") {
      if (success) { state.resources.grain += 20; state.resources.reputation += 45; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); addLog("player", "【鑿井引泉抗旱】深掘數丈湧出清泉保住田禾，獲新糧 +20 擔、聲望 +45、清譽 +8！"); }
      else { p.health = clamp(p.health - 10, 8, 100); state.resources.grain = Math.max(0, state.resources.grain - 18); p.mood = clamp(p.mood - 8, 0, 100); addLog("alert", "【烈日中暑折糧】連日勞作中暑傷神（健康 -10），旱田仍減產折糧 18 擔！"); }
    }
    else if (a === "evt_hol_drought_fund") { state.resources.reputation += 40; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.officialMerit += 15; addLog("player", "【購具賑旱】撥銀 95 兩購置翻車水具救活田苗，聲望 +40、清譽 +10、政績 +15！"); }
    else if (a === "evt_hol_drought_ration") { state.resources.grain = Math.max(0, state.resources.grain - 15); p.mood = clamp(p.mood - 10, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 12); addLog("alert", "【節衣縮食度旱】保全體膚安康，然旱荒仍耗存糧 15 擔（心情 -10、聲望 -12）。"); }
    else if (a === "evt_hol_bank_stabilize") {
      if (success) { state.resources.reputation += 55; state.resources.silver += 115; p.stats.com = clamp(p.stats.com + 3, 1, 100); addLog("player", "【亮銀穩市大賺】當街現兌樹立金字招牌，順勢折價收購優質商票淨賺 +115 兩、聲望 +55、商才 +3！"); }
      else { const lost = Math.min(95, state.resources.silver); state.resources.silver -= lost; state.resources.reputation = Math.max(0, state.resources.reputation - 18); addLog("alert", `【擠兌吃虧】市面恐慌過劇周轉折損現銀 ${lost} 兩（聲望 -18）。`); }
    }
    else if (a === "evt_hol_bank_inject") {
      const allyC = pick(state.clans.filter(c => c.id !== "clan_bandit"));
      if (allyC) allyC.relation = clamp(allyC.relation + 20, -100, 100);
      state.resources.reputation += 45; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100);
      addLog("player", `【聯商平抑擠兌】撥銀 100 兩與「${allyC ? allyC.name : "各大商會"}」合資墊兌穩住全城錢行（關係 +20、聲望 +45、清譽 +8）！`);
    }
    else if (a === "evt_hol_bank_freeze") { const lost = Math.min(50, state.resources.silver); state.resources.silver -= lost; state.resources.reputation = Math.max(0, state.resources.reputation - 22); addLog("alert", `【閉門避險】暫停票據免受大劫，僅認賠壞帳 ${lost} 兩（聲望 -22）。`); }
    else if (a === "evt_hol_guqin_inspect") {
      if (success) { state.resources.silver += 120; p.stats.art = clamp(p.stats.art + 3, 1, 100); state.resources.reputation += 35; p.mood = clamp(p.mood + 10, 0, 100); addLog("player", "【古琴藏秘大喜】原是夜風穿孔共鳴，更於琴腹暗格尋出前朝藏銀 +120 兩、藝才 +3、聲望 +35！"); }
      else { p.health = clamp(p.health - 8, 8, 100); p.mood = clamp(p.mood - 10, 0, 100); addLog("alert", "【夜守受寒】三更蹲守未查出端倪反染風寒（健康 -8、心情 -10）。"); }
    }
    else if (a === "evt_hol_guqin_daoist") { p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100); state.resources.reputation += 25; p.stats.luc = clamp(p.stats.luc + 2, 1, 100); addLog("player", "【安宅修弦】請道士誦經兼重新定音，古琴再無異響，闔府心安（和睦 +10、聲望 +25、幸運 +2）。"); }
    else if (a === "evt_hol_guqin_sell") { state.resources.silver += 95; p.mood = clamp(p.mood + 4, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 12); addLog("player", "【轉賣古琴】將古琴售予骨董商得銀 +95 兩，然雅士微議輕棄舊物（聲望 -12）。"); }
    else if (a === "evt_hol_salt_report") {
      if (success) { state.resources.silver += 110; p.officialMerit += 45; state.resources.reputation += 55; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); addLog("player", "【舉報私鹽立功】官軍一舉端掉鹽梟窩點，獲賞銀 +110 兩、政績 +45、聲望 +55、清譽 +10！"); }
      else { p.health = clamp(p.health - 10, 8, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 15); addLog("alert", "【鹽梟暗算】線報走漏遭私鹽黨羽暗巷襲擊擦傷（健康 -10、聲望 -15）！"); }
    }
    else if (a === "evt_hol_salt_deal") {
      if (success) { state.resources.silver += 230; p.stats.com = clamp(p.stats.com + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 12, 0, 100); p.gauges.wanted = clamp((p.gauges.wanted || 0) + 8, 0, 100); addLog("alert", "【暗販私鹽暴賺】私鹽暗單淨賺 +230 兩、商才 +2，然行跡險惡（清譽 -12、忌憚 +8）！"); }
      else { const fine = Math.min(90, state.resources.silver); state.resources.silver -= fine; p.gauges.wanted = clamp((p.gauges.wanted || 0) + 14, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 14, 0, 100); addLog("alert", `【私鹽遭查獲】鹽務巡檢人贓俱獲！重罰銀 ${fine} 兩、忌憚 +14、清譽 -14！`); }
    }
    else if (a === "evt_hol_salt_refuse") { p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); state.resources.reputation += 15; addLog("player", "【恪守官鹽商規】嚴詞逐出私鹽說客，清流交口稱譽（清譽 +6、定力 +6、聲望 +15）。"); }
    else if (a === "evt_hol_betroth_vow") { p.gauges.composure = clamp(p.gauges.composure + 12, 0, 100); state.resources.reputation += 40; p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.stats.mar = clamp(p.stats.mar + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.mood = clamp(p.mood - 4, 0, 100); addLog("player", "【莫欺少年窮】冷笑接過勢利退婚書立志中興門庭，骨氣震動街巷（定力 +12、聲望 +40、文武各 +2、清譽 +6）！"); }
    else if (a === "evt_hol_betroth_sue") {
      if (success) { state.resources.silver += 145; state.resources.reputation += 35; p.stats.sch = clamp(p.stats.sch + 2, 1, 100); addLog("player", "【據禮索賠】引經據典逼得勢利舊親理虧奉上毀約賠禮 +145 兩（聲望 +35、計謀 +2）！"); }
      else { state.resources.reputation = Math.max(0, state.resources.reputation - 20); p.mood = clamp(p.mood - 12, 0, 100); addLog("alert", "【勢微受辱】對方反咬口舌是非，一時受氣（聲望 -20、心情 -12）。"); }
    }
    else if (a === "evt_hol_betroth_grace") {
      if (success) {
        const adm = meetByFilter(n => n.clanId !== "clan_bandit", 22);
        state.resources.reputation += 55; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100);
        addLog("romance", `【清雅大度折服四座】從容退還信物氣度如玉（聲望 +55、清譽 +10）${adm ? `，圍觀名士「${adm.name}」大為傾倒主動結交（好感 +22）` : ""}！`, adm ? [adm.name] : []);
      } else {
        state.resources.reputation += 20; p.mood = clamp(p.mood - 6, 0, 100);
        addLog("player", "【息事寧人】大度退還舊庚帖（聲望 +20、心情 -6）。");
      }
    }
    else if (a === "evt_hol_exile_gift") {
      const minNpc = meetByFilter(n => n.occId === "occ_official" || n.temperamentGroup === "溫潤與書卷氣", 30);
      state.resources.reputation += 60; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); p.officialMerit += 35;
      addLog("romance", `【長亭雪中送炭】贈銀 65 兩與厚裘送別貶謫名臣${minNpc ? `「${minNpc.name}」（好感 +30）` : ""}，仁義傳遍士林（聲望 +60、清譽 +12、政績 +35）！`, minNpc ? [minNpc.name] : []);
    }
    else if (a === "evt_hol_exile_talk") { p.stats.lit = clamp(p.stats.lit + 3, 1, 100); p.stats.sch = clamp(p.stats.sch + 3, 1, 100); state.resources.reputation += 35; p.mood = clamp(p.mood + 10, 0, 100); addLog("player", "【長亭夜話】得貶謫名臣傾囊相授治世心法（文才 +3、計謀 +3、聲望 +35、心情 +10）！"); }
    else if (a === "evt_hol_exile_guide") { state.resources.reputation += 40; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.stats.luc = clamp(p.stats.luc + 2, 1, 100); state.resources.affectionPts += 12; addLog("player", "【暗託護行】請相熟商行沿途照拂名臣家眷（聲望 +40、清譽 +10、幸運 +2、情意 +12）！"); }
    else if (a === "evt_hol_hermit_study") { p.stats.lit = clamp(p.stats.lit + 4, 1, 100); p.stats.art = clamp(p.stats.art + 2, 1, 100); state.resources.reputation += 45; p.mood = clamp(p.mood + 12, 0, 100); addLog("player", "【鴻儒指點舉業】大儒留宿三日傳授經史秘要（文才 +4、藝才 +2、聲望 +45、心情 +12）！"); }
    else if (a === "evt_hol_hermit_martial") { p.stats.mar = clamp(p.stats.mar + 4, 1, 100); p.militaryMerit += 35; state.resources.reputation += 35; state.fief.morale = clamp((state.fief.morale || 65) + 8, 10, 100); addLog("player", "【大儒論兵】演繹前朝陣圖啟發軍略（武藝 +4、軍功 +35、聲望 +35、私兵士氣 +8）！"); }
    else if (a === "evt_hol_hermit_blessing") {
      state.resources.reputation += 55; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100);
      const kids = state.children.filter(c => c.alive);
      if (kids.length) {
        kids.forEach(c => { c.stats.lit = clamp(c.stats.lit + 4, 1, 100); c.stats.sch = clamp(c.stats.sch + 3, 1, 100); });
        addLog("player", `【耕讀傳家墨寶】高懸大儒墨寶於宗祠，全體 ${kids.length} 位子嗣文才 +4、計謀 +3，聲望 +55、清譽 +10！`);
      } else {
        p.stats.luc = clamp(p.stats.luc + 2, 1, 100); state.resources.affectionPts += 15;
        addLog("player", "【耕讀傳家墨寶】高懸大儒墨寶於宗祠福澤門庭（聲望 +55、清譽 +10、幸運 +2、情意 +15）！");
      }
    }
    else if (a === "evt_rom_tryst_admit" || a === "evt_rom_tryst_cover" || a === "evt_rom_tryst_deny") {
      const romCand = (state.modeId === "pure_love" && state.npcs.find(n => n.alive && n.isSpouse)) || state.npcs.filter(n => n.alive && n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩").sort((x, y) => y.affinity - x.affinity)[0];
      if (a === "evt_rom_tryst_admit") {
        if (success) {
          if (romCand) { romCand.affinity = clamp(romCand.affinity + 24, -100, 100); const cl = state.clans.find(c => c.id === romCand.clanId); if (cl) cl.relation = clamp(cl.relation + 10, -100, 100); }
          state.resources.reputation += 35; p.mood = clamp(p.mood + 12, 0, 100);
          addLog("romance", `【坦然護愛】大方牽起${romCand ? `「${romCand.name}」` : "心上人"}之手承認兩情相悅，氣度反贏讚賞（好感 +24、聲望 +35、心情 +12）！`, romCand ? [romCand.name] : []);
        } else {
          if (romCand) romCand.affinity = clamp(romCand.affinity + 10, -100, 100);
          p.gauges.cleanRep = clamp(p.gauges.cleanRep - 8, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 20);
          addLog("alert", `【清流微詞】雖招來清流非議（清譽 -8、聲望 -20），${romCand ? `「${romCand.name}」` : "對方"}卻因你的維護深受觸動（好感 +10）。`, romCand ? [romCand.name] : []);
        }
      } else if (a === "evt_rom_tryst_cover") {
        if (romCand) romCand.affinity = clamp(romCand.affinity + 12, -100, 100);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 4, 0, 100);
        addLog("romance", `【巧平風月流言】花銀 75 兩將私會傳聞轉作「月下論詩佳話」，既護清譽亦護佳人（好感 +12、清譽 +4）。`, romCand ? [romCand.name] : []);
      } else {
        if (romCand) romCand.affinity = clamp(romCand.affinity - 20, -100, 100);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); state.resources.reputation += 10; p.mood = clamp(p.mood - 10, 0, 100);
        addLog("alert", `【撇清傷心】為保世家清名否認私會（清譽 +6、聲望 +10），${romCand ? `「${romCand.name}」` : "對方"}黯然神傷（好感 -20、心情 -10）。`, romCand ? [romCand.name] : []);
      }
    }
    else if (a === "evt_rom_divorce_coax" || a === "evt_rom_divorce_gift" || a === "evt_rom_divorce_cold") {
      const spListDiv = state.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort)).sort((x, y) => (x.affinity || 0) - (y.affinity || 0));
      const sp = spListDiv[0] || null;
      if (a === "evt_rom_divorce_coax") {
        if (success) {
          if (sp) sp.affinity = clamp(sp.affinity + 22, -100, 100);
          p.gauges.harmony = clamp(p.gauges.harmony + 16, 0, 100); p.mood = clamp(p.mood + 12, 0, 100);
          addLog("romance", `【溫言挽心】徹夜相擁向${sp ? `「${sp.name}」` : "伴侶"}剖白深情，對方含淚撕毀和離箋（好感 +22、後宅和睦 +16、心情 +12）！`, sp ? [sp.name] : []);
        } else {
          if (sp) sp.affinity = clamp(sp.affinity - 6, -100, 100);
          p.gauges.harmony = clamp(p.gauges.harmony - 10, 0, 100); p.mood = clamp(p.mood - 6, 0, 100);
          addLog("alert", `【心結未盡】雖柔聲寬慰，${sp ? `「${sp.name}」` : "伴侶"}仍難掩委屈（好感 -6、和睦 -10）。`, sp ? [sp.name] : []);
        }
      } else if (a === "evt_rom_divorce_gift") {
        if (sp) sp.affinity = clamp(sp.affinity + 18, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 15, 0, 100); state.resources.affectionPts += 10;
        addLog("romance", `【修院描眉】耗銀 85 兩翻新${sp ? `「${sp.name}」` : "伴侶"}花窗小院並親題畫卷，對方破涕為笑（好感 +18、和睦 +15、情意 +10）！`, sp ? [sp.name] : []);
      } else {
        if (sp) sp.affinity = clamp(sp.affinity - 18, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony - 16, 0, 100); p.mood = clamp(p.mood - 10, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 4, 0, 100);
        addLog("alert", `【冷落傷情】拂袖離去令${sp ? `「${sp.name}」` : "伴侶"}徹夜垂淚（好感 -18、和睦 -16、心情 -10）。`, sp ? [sp.name] : []);
      }
    }
    else if (a === "evt_rom_rival_duel" || a === "evt_rom_rival_outbid" || a === "evt_rom_rival_yield") {
      const romCand = (state.modeId === "pure_love" && state.npcs.find(n => n.alive && n.isSpouse)) || state.npcs.filter(n => n.alive && n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩").sort((x, y) => y.affinity - x.affinity)[0];
      if (a === "evt_rom_rival_duel") {
        if (success) {
          if (romCand) romCand.affinity = clamp(romCand.affinity + 26, -100, 100);
          state.resources.reputation += 50; state.resources.affectionPts += 15;
          addLog("romance", `【力壓情敵】當街折辱狂傲藩鎮情敵護住${romCand ? `「${romCand.name}」` : "心上人"}，對方滿眼愛慕（好感 +26、聲望 +50、情意 +15）！`, romCand ? [romCand.name] : []);
        } else {
          if (romCand) romCand.affinity = clamp(romCand.affinity + 12, -100, 100);
          p.health = clamp(p.health - 10, 8, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 15);
          addLog("alert", `【護愛負傷】寡不敵眾受了輕傷（健康 -10、聲望 -15），${romCand ? `「${romCand.name}」` : "對方"}心疼落淚為你上藥（好感 +12）。`, romCand ? [romCand.name] : []);
        }
      } else if (a === "evt_rom_rival_outbid") {
        if (romCand) romCand.affinity = clamp(romCand.affinity + 22, -100, 100);
        state.resources.reputation += 35; p.mood = clamp(p.mood + 12, 0, 100);
        addLog("romance", `【千金護愛】擲銀 95 兩包場宣示主權逼退情敵，${romCand ? `「${romCand.name}」` : "心上人"}眉眼彎彎（好感 +22、聲望 +35、心情 +12）！`, romCand ? [romCand.name] : []);
      } else {
        if (romCand) romCand.affinity = clamp(romCand.affinity - 10, -100, 100);
        state.resources.reputation = Math.max(0, state.resources.reputation - 15); p.mood = clamp(p.mood - 8, 0, 100);
        addLog("alert", `【暫避情敵】拉人繞道離場免生衝突（聲望 -15、好感 -10、心情 -8）。`, romCand ? [romCand.name] : []);
      }
    }
    else if (a === "evt_rom_elope_bless") {
      p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); state.resources.reputation += 45; p.mood = clamp(p.mood + 14, 0, 100);
      const kid = state.children.find(c => c.alive && c.age >= 15 && !c.spouseName); if (kid) kid.affinity = clamp((kid.affinity || 80) + 10, 0, 100);
      addLog("romance", "【破格成全佳話】撥銀 70 兩成全族中有情人，闔府歡呼讚頌家主仁厚（和睦 +14、清譽 +8、聲望 +45、心情 +14）！");
    }
    else if (a === "evt_rom_elope_test") {
      if (success) { state.resources.reputation += 50; p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); addLog("romance", "【考德擇婿】對方才德兼備通過考校，族人喜結良緣（聲望 +50、和睦 +10、定力 +6）！"); }
      else { p.gauges.harmony = clamp(p.gauges.harmony - 8, 0, 100); p.mood = clamp(p.mood - 6, 0, 100); addLog("alert", "【考校未過】對方才學尚淺暫緩婚約，後輩略感失落（和睦 -8、心情 -6）。"); }
    }
    else if (a === "evt_rom_elope_forbid") { state.resources.reputation += 20; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 4, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony - 14, 0, 100); p.mood = clamp(p.mood - 10, 0, 100); addLog("alert", "【門第拆鴛鴦】嚴令恪守門當戶對之規拆散二人（聲望 +20、清譽 +4，然和睦 -14、心情 -10）。"); }
    else if (a === "evt_rom_poem_embrace") {
      if (success) {
        const fan = meetByFilter(n => n.clanId !== "clan_bandit" && n.stats.cha >= 72, 24);
        state.resources.reputation += 50; state.resources.affectionPts += 18; p.stats.art = clamp(p.stats.art + 2, 1, 100);
        addLog("romance", `【異瞳詩仙雅集】蘭亭設茶回應滿城情詩仰慕（聲望 +50、情意 +18、藝才 +2）${fan ? `，結識傾心才俊「${fan.name}」（好感 +24）` : ""}！`, fan ? [fan.name] : []);
      } else {
        state.resources.reputation += 15; p.mood = clamp(p.mood - 6, 0, 100);
        addLog("player", "【雅客盈門微倦】赴會賓客太過熱情略感應接不暇（聲望 +15、心情 -6）。");
      }
    }
    else if (a === "evt_rom_poem_sell") {
      if (success) { state.resources.silver += 145; p.stats.art = clamp(p.stats.art + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 4, 0, 100); addLog("player", "【詩集大賣】《異瞳風月集》洛陽紙貴大賺潤筆銀 +145 兩、藝才 +2（清譽微議 -4）！"); }
      else { state.resources.silver += 40; p.gauges.cleanRep = clamp(p.gauges.cleanRep - 6, 0, 100); addLog("player", "【盜版橫行】書肆分紅微薄僅得 +40 兩（清譽 -6）。"); }
    }
    else if (a === "evt_rom_poem_lowkey") { p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.stats.lit = clamp(p.stats.lit + 2, 1, 100); addLog("player", "【閉門守清名】婉拒風月追捧潛心家學（清譽 +8、定力 +6、文才 +2）。"); }
    else if (a === "evt_rom_feast_balance" || a === "evt_rom_feast_gift" || a === "evt_rom_feast_favor") {
      const topTwo = state.npcs.filter(n => n.alive && n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩" && n.affinity >= 50).sort((x, y) => y.affinity - x.affinity);
      const r1 = topTwo[0], r2 = topTwo[1];
      if (a === "evt_rom_feast_balance") {
        if (success) {
          if (r1) r1.affinity = clamp(r1.affinity + 14, -100, 100);
          if (r2) r2.affinity = clamp(r2.affinity + 14, -100, 100);
          p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); state.resources.affectionPts += 14; p.mood = clamp(p.mood + 12, 0, 100);
          addLog("romance", `【巧解修羅場】妙語周旋令${r1 ? r1.name : "佳人甲"}與${r2 ? r2.name : "佳人乙"}相視一笑化干戈為玉帛（好感各 +14、和睦 +14、情意 +14）！`, [r1?.name, r2?.name].filter(Boolean));
        } else {
          if (r1) r1.affinity = clamp(r1.affinity - 8, -100, 100);
          if (r2) r2.affinity = clamp(r2.affinity - 8, -100, 100);
          p.gauges.harmony = clamp(p.gauges.harmony - 14, 0, 100); p.mood = clamp(p.mood - 8, 0, 100);
          addLog("alert", `【醋海翻波】兩邊討好反被雙雙看穿，二人冷哼離席（好感各 -8、和睦 -14）！`, [r1?.name, r2?.name].filter(Boolean));
        }
      } else if (a === "evt_rom_feast_gift") {
        if (r1) r1.affinity = clamp(r1.affinity + 12, -100, 100);
        if (r2) r2.affinity = clamp(r2.affinity + 12, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100); p.mood = clamp(p.mood + 10, 0, 100);
        addLog("romance", `【雙簪安君心】耗銀 80 兩各贈一對羊脂玉簪，席間頓時春風和煦（好感各 +12、和睦 +12）！`, [r1?.name, r2?.name].filter(Boolean));
      } else {
        if (r1) { r1.affinity = clamp(r1.affinity + 22, -100, 100); r1.desire = clamp((r1.desire || 0) + 15, 0, 100); }
        if (r2) r2.affinity = clamp(r2.affinity - 18, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony - 12, 0, 100);
        addLog("romance", `【偏心獨寵】滿席只牽${r1 ? `「${r1.name}」` : "最愛"}之手（好感 +22、情動 +15），${r2 ? `「${r2.name}」` : "另一人"}醋意大作拂袖而去（好感 -18、和睦 -12）。`, [r1?.name, r2?.name].filter(Boolean));
      }
    }
    else if (a === "evt_rom_pin_rescue" || a === "evt_rom_pin_dowry" || a === "evt_rom_pin_letter") {
      const romCand = (state.modeId === "pure_love" && state.npcs.find(n => n.alive && n.isSpouse)) || state.npcs.filter(n => n.alive && n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩").sort((x, y) => y.affinity - x.affinity)[0];
      if (a === "evt_rom_pin_rescue") {
        if (success) {
          if (romCand) romCand.affinity = clamp(romCand.affinity + 30, -100, 100);
          state.resources.reputation += 55; state.resources.affectionPts += 20; p.mood = clamp(p.mood + 16, 0, 100);
          addLog("romance", `【紫釵搶親成佳話】手持定情紫釵闖府力挽狂瀾，${romCand ? `「${romCand.name}」` : "心上人"}飛奔撲入懷中泣不成聲（好感 +30、聲望 +55、情意 +20）！`, romCand ? [romCand.name] : []);
        } else {
          if (romCand) romCand.affinity = clamp(romCand.affinity + 12, -100, 100);
          p.health = clamp(p.health - 8, 8, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 18);
          addLog("alert", `【闖府受阻】遭家丁阻攔略受推擠（健康 -8、聲望 -18），然${romCand ? `「${romCand.name}」` : "對方"}明你一片痴心（好感 +12）。`, romCand ? [romCand.name] : []);
        }
      } else if (a === "evt_rom_pin_dowry") {
        if (romCand) { romCand.affinity = clamp(romCand.affinity + 24, -100, 100); const cl = state.clans.find(c => c.id === romCand.clanId); if (cl) cl.relation = clamp(cl.relation + 25, -100, 100); }
        state.resources.reputation += 40;
        addLog("romance", `【正禮壓服逼婚】親攜厚禮 110 兩說服對家長輩取消逼婚，${romCand ? `「${romCand.name}」` : "心上人"}喜極而泣（好感 +24、世家關係 +25、聲望 +40）！`, romCand ? [romCand.name] : []);
      } else {
        if (romCand) romCand.affinity = clamp(romCand.affinity + 10, -100, 100);
        p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.mood = clamp(p.mood - 4, 0, 100);
        addLog("romance", `【長信立約】密遞深情長箋寬慰${romCand ? `「${romCand.name}」` : "對方"}（好感 +10、定力 +6、文才 +2）。`, romCand ? [romCand.name] : []);
      }
    }
    else if (a === "evt_rom_moon_drink" || a === "evt_rom_moon_qin" || a === "evt_rom_moon_walk") {
      const romCand = (state.modeId === "pure_love" && state.npcs.find(n => n.alive && n.isSpouse)) || state.npcs.filter(n => n.alive && n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩").sort((x, y) => y.affinity - x.affinity)[0];
      if (a === "evt_rom_moon_drink") {
        if (romCand) { romCand.affinity = clamp(romCand.affinity + 20, -100, 100); romCand.synergy = clamp((romCand.synergy || 0) + 10, 0, 100); }
        p.mood = clamp(p.mood + 16, 0, 100); state.resources.affectionPts += 14;
        addLog("romance", `【雪夜煮酒談心】與${romCand ? `「${romCand.name}」` : "知己"}對雪圍爐暢談至天明（好感 +20、默契 +10、心情 +16、情意 +14）！`, romCand ? [romCand.name] : []);
      } else if (a === "evt_rom_moon_qin") {
        if (romCand) romCand.affinity = clamp(romCand.affinity + 18, -100, 100);
        p.stats.art = clamp(p.stats.art + 3, 1, 100); p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100); p.mood = clamp(p.mood + 14, 0, 100);
        addLog("romance", `【鳳求凰合奏】與${romCand ? `「${romCand.name}」` : "知己"}琴簫和鳴餘音繞樑（好感 +18、藝才 +3、和睦 +8、心情 +14）！`, romCand ? [romCand.name] : []);
      } else {
        if (romCand) romCand.affinity = clamp(romCand.affinity + 16, -100, 100);
        state.resources.affectionPts += 16; p.health = clamp(p.health + 6, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 5, 0, 100);
        addLog("romance", `【雪廊共傘賞梅】遞上手爐與${romCand ? `「${romCand.name}」` : "知己"}並肩踏雪（好感 +16、情意 +16、健康 +6、清譽 +5）！`, romCand ? [romCand.name] : []);
      }
    }
    else if (a === "evt_rom_sick_stay" || a === "evt_rom_sick_herb" || a === "evt_rom_sick_pledge") {
      const romCand = (state.modeId === "pure_love" && state.npcs.find(n => n.alive && n.isSpouse)) || state.npcs.filter(n => n.alive && n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩").sort((x, y) => y.affinity - x.affinity)[0];
      if (a === "evt_rom_sick_stay") {
        if (romCand) { romCand.affinity = clamp(romCand.affinity + 24, -100, 100); romCand.synergy = clamp((romCand.synergy || 0) + 12, 0, 100); }
        p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100); p.health = clamp(p.health + 10, 1, 100); p.mood = clamp(p.mood + 14, 0, 100);
        addLog("romance", `【病榻溫存相依】留${romCand ? `「${romCand.name}」` : "心上人"}守於榻畔相依入眠，情意愈濃（好感 +24、默契 +12、和睦 +10、健康 +10）！`, romCand ? [romCand.name] : []);
      } else if (a === "evt_rom_sick_herb") {
        if (romCand) romCand.affinity = clamp(romCand.affinity + 20, -100, 100);
        state.resources.affectionPts += 18; p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.mood = clamp(p.mood + 12, 0, 100);
        addLog("romance", `【玉簪挽青絲】飲下熱藥膳並親手替${romCand ? `「${romCand.name}」` : "心上人"}挽起長髮（好感 +20、情意 +18、心情 +12）！`, romCand ? [romCand.name] : []);
      } else {
        if (romCand) { romCand.affinity = clamp(romCand.affinity + 22, -100, 100); romCand.desire = clamp((romCand.desire || 0) + 14, 0, 100); }
        p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); state.resources.reputation += 25;
        addLog("romance", `【病榻立誓白首】低聲許下白首不離之約，${romCand ? `「${romCand.name}」` : "對方"}眼眶泛紅緊緊相擁（好感 +22、情動 +14、聲望 +25）！`, romCand ? [romCand.name] : []);
      }
    }
    else if (a === "evt_rom_home_escort" || a === "evt_rom_home_feast" || a === "evt_rom_home_quiet") {
      const sp = state.npcs.find(n => n.alive && (n.isSpouse || n.isSideConsort));
      if (a === "evt_rom_home_escort") {
        if (sp) { sp.affinity = clamp(sp.affinity + 20, -100, 100); const cl = state.clans.find(c => c.id === sp.clanId); if (cl) cl.relation = clamp(cl.relation + 28, -100, 100); }
        else { const fc = pick(state.clans.filter(c => c.id !== "clan_bandit")); if (fc) fc.relation = clamp(fc.relation + 28, -100, 100); }
        p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100); state.resources.reputation += 50; p.mood = clamp(p.mood + 16, 0, 100);
        addLog("romance", `【盛儀陪行省親】親自護送${sp ? `「${sp.name}」` : "姻親"}回門省親，兩姓歡慶（好感 +20、世家關係 +28、和睦 +12、聲望 +50）！`, sp ? [sp.name] : []);
      } else if (a === "evt_rom_home_feast") {
        state.resources.reputation += 45; state.resources.silver += 90; p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100); state.resources.affectionPts += 14;
        addLog("romance", "【反宴親家收賀禮】花廳設席盛待親家並獲回贈賀銀 +90 兩（聲望 +45、和睦 +10、情意 +14）！");
      } else {
        if (sp) { sp.affinity = clamp(sp.affinity + 18, -100, 100); sp.desire = clamp((sp.desire || 0) + 15, 0, 100); }
        p.mood = clamp(p.mood + 18, 0, 100); p.stamina = clamp(p.stamina + 25, 0, 100);
        addLog("romance", `【暖閣二人清閒】謝絕應酬與${sp ? `「${sp.name}」` : "伴侶"}共度靜謐甜蜜時光（好感 +18、情動 +15、心情 +18、體力 +25）！`, sp ? [sp.name] : []);
      }
    }
    else if (a === "evt_rom_cold_explain" || a === "evt_rom_cold_gift" || a === "evt_rom_cold_pride") {
      const sp = state.npcs.find(n => n.alive && (n.isSpouse || n.isSideConsort))
        || state.npcs.filter(n => n.alive && n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩").sort((x, y) => y.affinity - x.affinity)[0];
      if (a === "evt_rom_cold_explain") {
        if (success) {
          if (sp) { sp.affinity = clamp(sp.affinity + 20, -100, 100); sp.synergy = clamp((sp.synergy || 0) + 8, 0, 100); }
          p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100); p.mood = clamp(p.mood + 10, 0, 100);
          addLog("romance", `【舊箋冰釋】出示舊信溫言剖白，${sp ? `「${sp.name}」` : "心上人"}釋懷相擁（好感 +20、默契 +8、和睦 +12）！`, sp ? [sp.name] : []);
        } else {
          if (sp) sp.affinity = clamp(sp.affinity - 8, -100, 100);
          p.gauges.harmony = clamp(p.gauges.harmony - 8, 0, 100); p.mood = clamp(p.mood - 6, 0, 100);
          addLog("alert", `【醋意猶存】雖細說原委，${sp ? `「${sp.name}」` : "對方"}心頭仍留微芥（好感 -8、和睦 -8）。`, sp ? [sp.name] : []);
        }
      } else if (a === "evt_rom_cold_gift") {
        if (sp) sp.affinity = clamp(sp.affinity + 18, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); p.mood = clamp(p.mood + 10, 0, 100);
        addLog("romance", `【賠罪哄慰】花銀 75 兩親奉點心與玉飾，${sp ? `「${sp.name}」` : "心上人"}轉嗔為喜（好感 +18、和睦 +14、心情 +10）！`, sp ? [sp.name] : []);
      } else {
        if (sp) sp.affinity = clamp(sp.affinity - 14, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony - 12, 0, 100); p.mood = clamp(p.mood - 8, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 5, 0, 100);
        addLog("alert", `【冷戰傷情】各回院落僵持數日，與${sp ? `「${sp.name}」` : "對方"}情分微寒（好感 -14、和睦 -12、心情 -8）。`, sp ? [sp.name] : []);
      }
    }
    else if (a === "evt_rom_obj_prove" || a === "evt_rom_obj_dowry" || a === "evt_rom_obj_stepback") {
      const romCand = (state.modeId === "pure_love" && state.npcs.find(n => n.alive && n.isSpouse))
        || state.npcs.filter(n => n.alive && n.met && !n.isSpouse && !n.isSideConsort && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩").sort((x, y) => y.affinity - x.affinity)[0]
        || state.npcs.filter(n => n.alive && n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩").sort((x, y) => y.affinity - x.affinity)[0];
      const cl = romCand ? state.clans.find(c => c.id === romCand.clanId) : null;
      if (a === "evt_rom_obj_prove") {
        if (success) {
          if (romCand) romCand.affinity = clamp(romCand.affinity + 24, -100, 100);
          if (cl) cl.relation = clamp(cl.relation + 24, -100, 100);
          state.resources.reputation += 45;
          addLog("romance", `【才略折服族老】不卑不亢陳述興家宏圖令對家族老刮目相看，${romCand ? `「${romCand.name}」` : "心上人"}欣喜落淚（好感 +24、世家關係 +24、聲望 +45）！`, romCand ? [romCand.name] : []);
        } else {
          if (romCand) romCand.affinity = clamp(romCand.affinity + 8, -100, 100);
          state.resources.reputation = Math.max(0, state.resources.reputation - 18); p.mood = clamp(p.mood - 8, 0, 100);
          addLog("alert", `【族老固執阻攔】雖遭對方族老奚落（聲望 -18、心情 -8），${romCand ? `「${romCand.name}」` : "對方"}暗中遞箋寬慰（好感 +8）。`, romCand ? [romCand.name] : []);
        }
      } else if (a === "evt_rom_obj_dowry") {
        if (romCand) romCand.affinity = clamp(romCand.affinity + 20, -100, 100);
        if (cl) cl.relation = clamp(cl.relation + 28, -100, 100);
        state.resources.reputation += 35;
        addLog("romance", `【厚禮誠意過關】備銀 100 兩與商盟契書奉予對家族老，長輩頷首應允往來（好感 +20、世家關係 +28、聲望 +35）！`, romCand ? [romCand.name] : []);
      } else {
        if (romCand) romCand.affinity = clamp(romCand.affinity - 10, -100, 100);
        p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 4, 0, 100); p.mood = clamp(p.mood - 8, 0, 100);
        addLog("alert", `【暫退避鋒】為顧大局暫緩與${romCand ? `「${romCand.name}」` : "對方"}明面往來（定力 +6、清譽 +4，然好感 -10、心情 -8）。`, romCand ? [romCand.name] : []);
      }
    }
    else if (a === "evt_rom_ass_shield" || a === "evt_rom_ass_guard" || a === "evt_rom_ass_flee") {
      const romCand = (state.modeId === "pure_love" && state.npcs.find(n => n.alive && n.isSpouse)) || state.npcs.filter(n => n.alive && n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩").sort((x, y) => y.affinity - x.affinity)[0];
      if (a === "evt_rom_ass_shield") {
        if (success) {
          if (romCand) { romCand.affinity = clamp(romCand.affinity + 30, -100, 100); romCand.synergy = clamp((romCand.synergy || 0) + 15, 0, 100); }
          state.resources.affectionPts += 20; state.resources.reputation += 45;
          addLog("romance", `【暗巷生死相護】反身將${romCand ? `「${romCand.name}」` : "心上人"}護入懷中擊退蒙面死士，兩人相擁而泣（好感 +30、默契 +15、情意 +20、聲望 +45）！`, romCand ? [romCand.name] : []);
        } else {
          if (romCand) romCand.affinity = clamp(romCand.affinity + 18, -100, 100);
          p.health = clamp(p.health - 12, 8, 100);
          addLog("alert", `【為愛擋刃負傷】替${romCand ? `「${romCand.name}」` : "心上人"}格開寒鋒肩頭擦傷（健康 -12），對方心痛落淚寸步不離照料（好感 +18）！`, romCand ? [romCand.name] : []);
        }
      } else if (a === "evt_rom_ass_guard") {
        if (romCand) romCand.affinity = clamp(romCand.affinity + 20, -100, 100);
        state.resources.reputation += 25; p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100);
        addLog("romance", `【鳴鏑合圍脫險】賞銀 85 兩調集護院與巡街武卒嚇退死士，護得${romCand ? `「${romCand.name}」` : "心上人"}安然無恙（好感 +20、聲望 +25、和睦 +8）！`, romCand ? [romCand.name] : []);
      } else {
        if (romCand) romCand.affinity = clamp(romCand.affinity + 10, -100, 100);
        p.mood = clamp(p.mood - 6, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 10);
        addLog("romance", `【暗巷攜手突圍】拉緊${romCand ? `「${romCand.name}」` : "心上人"}抄小巷避過刀鋒（好感 +10、聲望 -10、心情 -6）。`, romCand ? [romCand.name] : []);
      }
    }
    else if (a === "evt_rom_rain_cloak" || a === "evt_rom_rain_talk" || a === "evt_rom_rain_distant") {
      if (a === "evt_rom_rain_cloak") {
        if (success) {
          const rainNpc = meetByFilter(n => n.clanId !== "clan_bandit", 22);
          if (rainNpc) rainNpc.synergy = clamp((rainNpc.synergy || 0) + 10, 0, 100);
          state.resources.affectionPts += 14; p.mood = clamp(p.mood + 12, 0, 100);
          addLog("romance", `【破廟共裘心動】解氅相披與${rainNpc ? `「${rainNpc.name}」` : "俊美公子"}圍火夜話至雨歇（好感 +22、默契 +10、情意 +14）！`, rainNpc ? [rainNpc.name] : []);
        } else {
          p.mood = clamp(p.mood + 6, 0, 100);
          addLog("player", "【雨夜圍爐】與避雨旅人客氣寒暄待雨勢漸小各自啟程（心情 +6）。");
        }
      } else if (a === "evt_rom_rain_talk") {
        const rainNpc = meetByFilter(n => n.clanId !== "clan_bandit", 12);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.stats.lit = clamp(p.stats.lit + 2, 1, 100);
        addLog("romance", `【古廟分茶論道】與${rainNpc ? `「${rainNpc.name}」` : "雅士"}隔火清談禮數周全（好感 +12、清譽 +6、文才 +2）。`, rainNpc ? [rainNpc.name] : []);
      } else {
        p.stamina = clamp(p.stamina + 18, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100);
        addLog("player", "【雨夜靜休】獨守佛龕養精蓄銳待天明啟程（體力 +18、定力 +6）。");
      }
    }
    else if (a === "evt_rom_paint_self" || a === "evt_rom_paint_master" || a === "evt_rom_paint_keep") {
      const romCand = (state.modeId === "pure_love" && state.npcs.find(n => n.alive && n.isSpouse)) || state.npcs.filter(n => n.alive && n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩").sort((x, y) => y.affinity - x.affinity)[0];
      if (a === "evt_rom_paint_self") {
        if (success) {
          if (romCand) romCand.affinity = clamp(romCand.affinity + 22, -100, 100);
          p.stats.art = clamp(p.stats.art + 3, 1, 100); state.resources.affectionPts += 16; p.mood = clamp(p.mood + 12, 0, 100);
          addLog("romance", `【丹青描絕色】親執狼毫替${romCand ? `「${romCand.name}」` : "心上人"}繪就傳神小像，對方愛不釋手（好感 +22、藝才 +3、情意 +16）！`, romCand ? [romCand.name] : []);
        } else {
          if (romCand) romCand.affinity = clamp(romCand.affinity + 8, -100, 100);
          p.mood = clamp(p.mood + 8, 0, 100);
          addLog("romance", `【畫舫趣筆】雖將眉峰畫得略俏皮，反逗得${romCand ? `「${romCand.name}」` : "對方"}展顏大笑（好感 +8、心情 +8）。`, romCand ? [romCand.name] : []);
        }
      } else if (a === "evt_rom_paint_master") {
        if (romCand) romCand.affinity = clamp(romCand.affinity + 20, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100); state.resources.reputation += 30;
        addLog("romance", `【並蒂行樂圖】延請丹青聖手合繪與${romCand ? `「${romCand.name}」` : "心上人"}之畫卷懸於暖閣（好感 +20、和睦 +10、聲望 +30）！`, romCand ? [romCand.name] : []);
      } else {
        if (romCand) { romCand.affinity = clamp(romCand.affinity + 10, -100, 100); romCand.desire = clamp((romCand.desire || 0) + 10, 0, 100); }
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100);
        addLog("romance", `【垂簾護佳人】婉謝旁人喧鬧只與${romCand ? `「${romCand.name}」` : "心上人"}靜坐畫舫（好感 +10、情動 +10、清譽 +6）。`, romCand ? [romCand.name] : []);
      }
    }
    else if (a === "evt_rom_adm_trace" || a === "evt_rom_adm_keep" || a === "evt_rom_adm_return") {
      if (a === "evt_rom_adm_trace") {
        if (success) {
          const adm = meetByFilter(n => n.clanId !== "clan_bandit", 24);
          state.resources.affectionPts += 16; p.stats.sch = clamp(p.stats.sch + 2, 1, 100);
          addLog("romance", `【循香覓知音】憑花箋落墨查出匿名仰慕者正是「${adm ? adm.name : "名流才俊"}」，登門相會情意頓生（好感 +24、情意 +16、計謀 +2）！`, adm ? [adm.name] : []);
        } else {
          state.resources.silver += 60;
          addLog("player", "【玉匣難尋故主】暗訪未果，暫將墨玉折算入庫（銀兩 +60）。");
        }
      } else if (a === "evt_rom_adm_keep") {
        state.resources.silver += 105; p.mood = clamp(p.mood + 8, 0, 100); p.gauges.allure = clamp(p.gauges.allure + 3, 0, 100);
        addLog("player", "【收存匿名玉匣】笑納無名仰慕者所贈墨玉折銀 +105 兩（心情 +8、艷名 +3）。");
      } else {
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100); state.resources.reputation += 25;
        addLog("player", "【原匣退還守清名】謝絕無名饋贈彰顯世家專情門風（清譽 +10、和睦 +8、聲望 +25）。");
      }
    }
    else if (a === "evt_rom_rid_solve" || a === "evt_rom_rid_bid" || a === "evt_rom_rid_watch") {
      if (a === "evt_rom_rid_solve") {
        if (success) {
          const qg = meetByFilter(n => n.occId === "occ_courtesan" || n.temperamentGroup === "清冷與出塵系", 26);
          state.resources.reputation += 45; p.stats.art = clamp(p.stats.art + 2, 1, 100); state.resources.affectionPts += 15;
          addLog("romance", `【連破松竹三謎】揮毫題解驚艷全樓！清倌「${qg ? qg.name : "絕色才俊"}」邀入雅閣獨奏新曲（好感 +26、聲望 +45、藝才 +2、情意 +15）！`, qg ? [qg.name] : []);
        } else {
          p.stats.lit = clamp(p.stats.lit + 1, 1, 100);
          addLog("player", "【燈謎惜止二題】末道典故極偏未能奪魁，然文思頗有啟發（文才 +1）。");
        }
      } else if (a === "evt_rom_rid_bid") {
        const qg = meetByFilter(n => n.occId === "occ_courtesan" || n.occId === "occ_noble", 18);
        state.resources.reputation += 35; p.mood = clamp(p.mood + 12, 0, 100);
        addLog("romance", `【松竹茶酒同樂】耗銀 70 兩請全樓雅士品茗聽曲，結識「${qg ? qg.name : "名士"}」（好感 +18、聲望 +35、心情 +12）！`, qg ? [qg.name] : []);
      } else {
        p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.mood = clamp(p.mood + 8, 0, 100);
        if (!state.revenge.resolved && Math.random() < 0.4) gainRevengeClue(1, "在松竹館猜燈謎人潮中聽聞黑風寨幕後動向");
        addLog("player", "【靜坐觀燈聽風】於燈火喧囂處細聽坊間八卦（計謀 +2、心情 +8）。");
      }
    }
    else if (a === "evt_rom_blos_ride" || a === "evt_rom_blos_hairpin" || a === "evt_rom_blos_picnic") {
      const romCand = (state.modeId === "pure_love" && state.npcs.find(n => n.alive && n.isSpouse)) || state.npcs.filter(n => n.alive && n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩").sort((x, y) => y.affinity - x.affinity)[0];
      if (a === "evt_rom_blos_ride") {
        if (romCand) { romCand.affinity = clamp(romCand.affinity + 22, -100, 100); romCand.synergy = clamp((romCand.synergy || 0) + 12, 0, 100); romCand.desire = clamp((romCand.desire || 0) + 12, 0, 100); }
        p.mood = clamp(p.mood + 16, 0, 100);
        addLog("romance", `【杏林同騎踏青】與${romCand ? `「${romCand.name}」` : "心上人"}共乘一騎穿過十里杏雨，衣香相依（好感 +22、默契 +12、情動 +12、心情 +16）！`, romCand ? [romCand.name] : []);
      } else if (a === "evt_rom_blos_hairpin") {
        if (romCand) romCand.affinity = clamp(romCand.affinity + 20, -100, 100);
        state.resources.affectionPts += 18; p.stats.cha = clamp(p.stats.cha + 2, 1, 100); p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100);
        addLog("romance", `【折杏親簪】採一枝帶露杏花斜插${romCand ? `「${romCand.name}」` : "心上人"}冠髮，笑語盈盈（好感 +20、情意 +18、魅力 +2、和睦 +8）！`, romCand ? [romCand.name] : []);
      } else {
        if (romCand) romCand.affinity = clamp(romCand.affinity + 18, -100, 100);
        p.stats.art = clamp(p.stats.art + 2, 1, 100); p.health = clamp(p.health + 8, 1, 100); p.stamina = clamp(p.stamina + 20, 0, 100);
        addLog("romance", `【花下溪畔對酌】與${romCand ? `「${romCand.name}」` : "心上人"}臨溪小酌吟詩，身心舒暢（好感 +18、藝才 +2、健康 +8、體力 +20）！`, romCand ? [romCand.name] : []);
      }
    }
    else if (a === "evt_rom_wish_love" || a === "evt_rom_wish_clan" || a === "evt_rom_wish_secret") {
      const romCand = (state.modeId === "pure_love" && state.npcs.find(n => n.alive && n.isSpouse)) || state.npcs.filter(n => n.alive && n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩").sort((x, y) => y.affinity - x.affinity)[0];
      if (a === "evt_rom_wish_love") {
        if (romCand) { romCand.affinity = clamp(romCand.affinity + 24, -100, 100); romCand.synergy = clamp((romCand.synergy || 0) + 10, 0, 100); }
        state.resources.affectionPts += 16; p.mood = clamp(p.mood + 16, 0, 100);
        addLog("romance", `【並蒂河燈祈白首】與${romCand ? `「${romCand.name}」` : "心上人"}執手放燈入清波，許下白首之約（好感 +24、默契 +10、情意 +16、心情 +16）！`, romCand ? [romCand.name] : []);
      } else if (a === "evt_rom_wish_clan") {
        if (romCand) romCand.affinity = clamp(romCand.affinity + 18, -100, 100);
        state.resources.reputation += 40; p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100); p.stats.luc = clamp(p.stats.luc + 2, 1, 100);
        addLog("romance", `【共祈門庭綿延】與${romCand ? `「${romCand.name}」` : "心上人"}河畔同祈族運昌隆（好感 +18、聲望 +40、和睦 +10、幸運 +2）！`, romCand ? [romCand.name] : []);
      } else {
        if (romCand) { romCand.affinity = clamp(romCand.affinity + 22, -100, 100); romCand.desire = clamp((romCand.desire || 0) + 18, 0, 100); }
        p.mood = clamp(p.mood + 18, 0, 100);
        addLog("romance", `【河畔密願留吻】燈影微醺間輕吻${romCand ? `「${romCand.name}」` : "心上人"}眉心，對方耳根緋紅（好感 +22、情動 +18、心情 +18）！`, romCand ? [romCand.name] : []);
      }
    }
    else if (a === "evt_rom_anniv_banquet" || a === "evt_rom_anniv_chamber" || a === "evt_rom_anniv_gift") {
      const sp = state.npcs.find(n => n.alive && (n.isSpouse || n.isSideConsort))
        || state.npcs.find(n => n.alive && n.loveToken && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩")
        || state.npcs.filter(n => n.alive && n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩").sort((x, y) => y.affinity - x.affinity)[0];
      if (a === "evt_rom_anniv_banquet") {
        if (sp) sp.affinity = clamp(sp.affinity + 20, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 16, 0, 100); state.resources.reputation += 45; p.mood = clamp(p.mood + 16, 0, 100);
        addLog("romance", `【結髮周年家宴】花廳設席與親近族人同賀與${sp ? `「${sp.name}」` : "摯愛"}結緣周年（好感 +20、和睦 +16、聲望 +45、心情 +16）！`, sp ? [sp.name] : []);
      } else if (a === "evt_rom_anniv_chamber") {
        if (sp) { sp.affinity = clamp(sp.affinity + 26, -100, 100); sp.synergy = clamp((sp.synergy || 0) + 14, 0, 100); sp.desire = clamp((sp.desire || 0) + 18, 0, 100); }
        state.resources.affectionPts += 16; p.mood = clamp(p.mood + 16, 0, 100);
        addLog("romance", `【紅燭重溫定情夜】暖閣對飲合巹酒，與${sp ? `「${sp.name}」` : "摯愛"}抵足溫存情意倍濃（好感 +26、默契 +14、情動 +18、情意 +16）！`, sp ? [sp.name] : []);
      } else {
        if (sp) sp.affinity = clamp(sp.affinity + 22, -100, 100);
        p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.stats.art = clamp(p.stats.art + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100);
        addLog("romance", `【信物新穗贈長箋】與${sp ? `「${sp.name}」` : "摯愛"}互贈周年情箋並重飾信物（好感 +22、文才 +2、藝才 +2、清譽 +8、和睦 +12）！`, sp ? [sp.name] : []);
      }
    }
    else if (a === "evt_mar_inlaw_defend" || a === "evt_mar_inlaw_feast" || a === "evt_mar_inlaw_cold") {
      const sp = state.npcs.find(n => n.alive && (n.isSpouse || n.isSideConsort));
      const cl = sp ? state.clans.find(c => c.id === sp.clanId) : null;
      if (a === "evt_mar_inlaw_defend") {
        if (success) {
          if (sp) sp.affinity = clamp(sp.affinity + 24, -100, 100);
          if (cl) cl.relation = clamp(cl.relation + 25, -100, 100);
          p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); state.resources.reputation += 35;
          addLog("romance", `【執手折服親家】當堂護著${sp ? `「${sp.name}」` : "伴侶"}溫言細數婚後相互扶持，親家轉怒為喜（好感 +24、親家關係 +25、和睦 +14、聲望 +35）！`, sp ? [sp.name] : []);
        } else {
          state.resources.reputation = Math.max(0, state.resources.reputation - 15); p.gauges.harmony = clamp(p.gauges.harmony - 8, 0, 100);
          addLog("alert", `【親家仍覺挑剔】長輩頗多微詞而歸，${sp ? `「${sp.name}」` : "伴侶"}心頭忐忑（聲望 -15、和睦 -8）。`, sp ? [sp.name] : []);
        }
      } else if (a === "evt_mar_inlaw_feast") {
        if (sp) sp.affinity = clamp(sp.affinity + 20, -100, 100);
        if (cl) cl.relation = clamp(cl.relation + 28, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100);
        addLog("romance", `【盛席掙足顏面】耗銀 85 兩盛情款待親家並奉孝敬禮箱，${sp ? `「${sp.name}」` : "伴侶"}感激相擁（好感 +20、親家關係 +28、和睦 +14）！`, sp ? [sp.name] : []);
      } else {
        if (sp) sp.affinity = clamp(sp.affinity - 10, -100, 100);
        if (cl) cl.relation = clamp(cl.relation - 15, -100, 100);
        p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony - 12, 0, 100);
        addLog("alert", `【冷送挑剔親家】只守常禮不肯逢迎，親家拂袖離去，${sp ? `「${sp.name}」` : "伴侶"}暗自為難（好感 -10、和睦 -12）。`, sp ? [sp.name] : []);
      }
    }
    else if (a === "evt_mar_rank_fair" || a === "evt_mar_rank_gifts" || a === "evt_mar_rank_strict") {
      const sps = state.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort));
      const sp1 = sps[0], sp2 = sps[1];
      if (a === "evt_mar_rank_fair") {
        if (success) {
          if (sp1) sp1.affinity = clamp(sp1.affinity + 14, -100, 100);
          if (sp2) sp2.affinity = clamp(sp2.affinity + 14, -100, 100);
          p.gauges.harmony = clamp(p.gauges.harmony + 18, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100);
          addLog("romance", `【內宅分司定章】公允劃分中饋與花廳職掌，${sp1 ? sp1.name : "正室"}與${sp2 ? sp2.name : "側君"}盡釋前嫌（好感各 +14、和睦 +18）！`, [sp1?.name, sp2?.name].filter(Boolean));
        } else {
          if (sp1) sp1.affinity = clamp(sp1.affinity - 6, -100, 100);
          if (sp2) sp2.affinity = clamp(sp2.affinity - 6, -100, 100);
          p.gauges.harmony = clamp(p.gauges.harmony - 14, 0, 100);
          addLog("alert", "【內宅怨氣未平】分派章程未能盡如兩院之意（和睦 -14、好感各 -6）。");
        }
      } else if (a === "evt_mar_rank_gifts") {
        if (sp1) sp1.affinity = clamp(sp1.affinity + 14, -100, 100);
        if (sp2) sp2.affinity = clamp(sp2.affinity + 14, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 16, 0, 100); p.mood = clamp(p.mood + 10, 0, 100);
        addLog("romance", `【蜀錦安兩院】耗銀 90 兩各贈同等錦緞玉飾並親赴哄慰，後宅復歸融融（好感各 +14、和睦 +16）！`, [sp1?.name, sp2?.name].filter(Boolean));
      } else {
        if (sp1) sp1.affinity = clamp(sp1.affinity + 10, -100, 100);
        if (sp2) sp2.affinity = clamp(sp2.affinity - 20, -100, 100);
        state.resources.reputation += 20; p.gauges.harmony = clamp(p.gauges.harmony - 14, 0, 100);
        addLog("alert", `【正名尊卑】當眾申飭側君維護正室威儀（聲望 +20、正室好感 +10，然側君委屈好感 -20、和睦 -14）。`, [sp1?.name, sp2?.name].filter(Boolean));
      }
    }
    else if (a === "evt_mar_rumor_vow" || a === "evt_mar_rumor_trace" || a === "evt_mar_rumor_dismiss") {
      const sp = state.npcs.find(n => n.alive && (n.isSpouse || n.isSideConsort));
      if (a === "evt_mar_rumor_vow") {
        if (success) {
          if (sp) { sp.affinity = clamp(sp.affinity + 26, -100, 100); sp.synergy = clamp((sp.synergy || 0) + 12, 0, 100); }
          p.gauges.harmony = clamp(p.gauges.harmony + 18, 0, 100); state.resources.reputation += 35;
          addLog("romance", `【攜手巡街破薄情謠】徹夜擁慰${sp ? `「${sp.name}」` : "伴侶"}並牽手共遊長街，恩愛佳話傳遍坊間（好感 +26、默契 +12、和睦 +18、聲望 +35）！`, sp ? [sp.name] : []);
        } else {
          if (sp) sp.affinity = clamp(sp.affinity + 10, -100, 100);
          state.resources.reputation = Math.max(0, state.resources.reputation - 12);
          addLog("alert", `【流言猶有餘波】外頭風言未盡消（聲望 -12），然${sp ? `「${sp.name}」` : "伴侶"}已明你赤誠深情（好感 +10）。`, sp ? [sp.name] : []);
        }
      } else if (a === "evt_mar_rumor_trace") {
        if (sp) sp.affinity = clamp(sp.affinity + 22, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 16, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100);
        addLog("romance", `【嚴懲長舌護愛侶】花銀 80 兩揪出造謠宵小令其登門磕頭謝罪，${sp ? `「${sp.name}」` : "伴侶"}破涕為笑（好感 +22、和睦 +16、清譽 +8）！`, sp ? [sp.name] : []);
      } else {
        if (sp) sp.affinity = clamp(sp.affinity - 18, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony - 16, 0, 100); p.mood = clamp(p.mood - 10, 0, 100); p.stamina = clamp(p.stamina + 10, 0, 100);
        addLog("alert", `【疏於哄慰寒心】一句清者自清敷衍帶過，${sp ? `「${sp.name}」` : "伴侶"}孤枕難眠（好感 -18、和睦 -16、心情 -10）。`, sp ? [sp.name] : []);
      }
    }
    else if (a === "evt_mar_edu_blend" || a === "evt_mar_edu_spoil" || a === "evt_mar_edu_strict") {
      const sp = state.npcs.find(n => n.alive && (n.isSpouse || n.isSideConsort));
      const kids = state.children.filter(c => c.alive);
      if (a === "evt_mar_edu_blend") {
        if (success) {
          if (sp) sp.affinity = clamp(sp.affinity + 18, -100, 100);
          p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100);
          kids.forEach(c => { c.stats.lit = clamp(c.stats.lit + 3, 1, 100); c.stats.mar = clamp(c.stats.mar + 3, 1, 100); c.stats.art = clamp(c.stats.art + 3, 1, 100); });
          addLog("romance", `【勞逸結合教子】與${sp ? `「${sp.name}」` : "伴侶"}共訂家學新章，全體子嗣文武藝各 +3（好感 +18、和睦 +14）！`, sp ? [sp.name] : []);
        } else {
          p.gauges.harmony = clamp(p.gauges.harmony + 4, 0, 100);
          addLog("player", "【夜議教子】兩人各讓一步暫緩加課（和睦 +4）。");
        }
      } else if (a === "evt_mar_edu_spoil") {
        if (sp) sp.affinity = clamp(sp.affinity + 20, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 16, 0, 100); p.mood = clamp(p.mood + 14, 0, 100);
        kids.forEach(c => { c.affinity = clamp((c.affinity || 80) + 8, 0, 100); });
        addLog("romance", `【合家停課同遊】順從${sp ? `「${sp.name}」` : "伴侶"}心意放假三日出郊遊玩，滿府歡聲笑語（好感 +20、和睦 +16、子嗣好感 +8）！`, sp ? [sp.name] : []);
      } else {
        if (sp) sp.affinity = clamp(sp.affinity - 8, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony - 10, 0, 100); state.resources.reputation += 20;
        kids.forEach(c => { c.stats.lit = clamp(c.stats.lit + 4, 1, 100); c.stats.sch = clamp(c.stats.sch + 3, 1, 100); });
        addLog("player", `【嚴師督學】堅持嚴課家學令子嗣文才 +4、計謀 +3、聲望 +20，然${sp ? `「${sp.name}」` : "伴侶"}微生悶氣（好感 -8、和睦 -10）。`, sp ? [sp.name] : []);
      }
    }
    else if (a === "evt_mar_inv_partner" || a === "evt_mar_inv_refuse" || a === "evt_mar_inv_accept") {
      const sp = state.npcs.find(n => n.alive && (n.isSpouse || n.isSideConsort));
      if (a === "evt_mar_inv_partner") {
        if (success) {
          state.resources.silver += 165; p.stats.com = clamp(p.stats.com + 2, 1, 100);
          if (sp) { sp.affinity = clamp(sp.affinity + 22, -100, 100); sp.synergy = clamp((sp.synergy || 0) + 12, 0, 100); }
          addLog("romance", `【夫妻同心商路大賺】與${sp ? `「${sp.name}」` : "伴侶"}合股投市大獲豐利 +165 兩（好感 +22、默契 +12、商才 +2）！`, sp ? [sp.name] : []);
        } else {
          state.resources.silver += 55;
          if (sp) sp.affinity = clamp(sp.affinity + 10, -100, 100);
          addLog("romance", `【穩健聯營薄利】市況平平仍守本賺回 +55 兩，${sp ? `「${sp.name}」` : "伴侶"}笑稱重在同心（好感 +10）。`, sp ? [sp.name] : []);
        }
      } else if (a === "evt_mar_inv_refuse") {
        if (sp) sp.affinity = clamp(sp.affinity + 24, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); state.resources.affectionPts += 14;
        addLog("romance", `【珍護伴侶私房】笑著推回私房玉匣，${sp ? `「${sp.name}」` : "伴侶"}滿目星光直撲懷中（好感 +24、和睦 +14、清譽 +6、情意 +14）！`, sp ? [sp.name] : []);
      } else {
        state.resources.silver += 140;
        if (sp) sp.affinity = clamp(sp.affinity + 12, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 6, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 4, 0, 100);
        addLog("romance", `【立據承情周轉】收下${sp ? `「${sp.name}」` : "伴侶"}體己銀 +140 兩並立字據日後雙倍奉還（好感 +12、和睦 +6）。`, sp ? [sp.name] : []);
      }
    }
    else if (a === "evt_mar_fav_tact" || a === "evt_mar_fav_grant" || a === "evt_mar_fav_reject") {
      const sp = state.npcs.find(n => n.alive && (n.isSpouse || n.isSideConsort));
      const cl = sp ? state.clans.find(c => c.id === sp.clanId) : null;
      if (a === "evt_mar_fav_tact") {
        if (success) {
          state.resources.reputation += 45; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100);
          if (sp) sp.affinity = clamp(sp.affinity + 16, -100, 100);
          if (cl) cl.relation = clamp(cl.relation + 18, -100, 100);
          addLog("romance", `【公私兩全考校】設公開考校既保家規清譽又給親家機會（聲望 +45、清譽 +10、伴侶好感 +16、親家關係 +18）！`, sp ? [sp.name] : []);
        } else {
          if (cl) cl.relation = clamp(cl.relation - 8, -100, 100);
          p.gauges.cleanRep = clamp(p.gauges.cleanRep + 4, 0, 100);
          addLog("player", "【親家子弟落榜】公考未過雖令親家微詞（關係 -8），然我族守正不阿（清譽 +4）。");
        }
      } else if (a === "evt_mar_fav_grant") {
        if (sp) sp.affinity = clamp(sp.affinity + 16, -100, 100);
        if (cl) cl.relation = clamp(cl.relation + 28, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 10, 0, 100); p.gauges.wanted = clamp((p.gauges.wanted || 0) + 4, 0, 100);
        addLog("romance", `【顧念親家破例】看在${sp ? `「${sp.name}」` : "伴侶"}顏面行方便，姻親感恩（好感 +16、親家關係 +28、和睦 +10，清譽 -10）。`, sp ? [sp.name] : []);
      } else {
        if (sp) sp.affinity = clamp(sp.affinity - 4, -100, 100);
        if (cl) cl.relation = clamp(cl.relation - 10, -100, 100);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); state.resources.reputation += 30; p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100);
        addLog("player", `【清正家規不徇私】婉拒親家託請並細心哄慰${sp ? `「${sp.name}」` : "伴侶"}（清譽 +12、聲望 +30、定力 +6，親家關係 -10）。`, sp ? [sp.name] : []);
      }
    }
    else if (a === "evt_mar_jeal_tease" || a === "evt_mar_jeal_leave" || a === "evt_mar_jeal_chat") {
      const sp = state.npcs.find(n => n.alive && (n.isSpouse || n.isSideConsort));
      if (a === "evt_mar_jeal_tease") {
        if (success) {
          if (sp) { sp.affinity = clamp(sp.affinity + 26, -100, 100); sp.desire = clamp((sp.desire || 0) + 16, 0, 100); }
          p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); state.resources.affectionPts += 14;
          addLog("romance", `【高調哄醋撒糖】當眾反扣${sp ? `「${sp.name}」` : "伴侶"}十指笑哄，對方耳根緋紅滿眼甜意（好感 +26、情動 +16、和睦 +14、情意 +14）！`, sp ? [sp.name] : []);
        } else {
          if (sp) sp.affinity = clamp(sp.affinity + 8, -100, 100);
          p.gauges.harmony = clamp(p.gauges.harmony + 6, 0, 100);
          addLog("romance", `【小鬧怡情】被${sp ? `「${sp.name}」` : "伴侶"}嗔瞪一眼卻嘴角藏笑（好感 +8、和睦 +6）。`, sp ? [sp.name] : []);
        }
      } else if (a === "evt_mar_jeal_leave") {
        if (sp) sp.affinity = clamp(sp.affinity + 20, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 16, 0, 100); p.mood = clamp(p.mood + 14, 0, 100);
        addLog("romance", `【攜伴長街買糖栗】果斷離席陪${sp ? `「${sp.name}」` : "伴侶"}逛街吃甜，醋意頓消（好感 +20、和睦 +16、心情 +14）！`, sp ? [sp.name] : []);
      } else {
        state.resources.silver += 95; p.stats.com = clamp(p.stats.com + 2, 1, 100); state.resources.reputation += 20;
        if (sp) sp.affinity = clamp(sp.affinity - 10, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony - 10, 0, 100);
        addLog("alert", `【商誼惹醋】從舊識處得門路賞銀 +95 兩、商才 +2，然${sp ? `「${sp.name}」` : "伴侶"}回府氣鼓鼓不理人（好感 -10、和睦 -10）。`, sp ? [sp.name] : []);
      }
    }
    else if (a === "evt_mar_soup_embrace" || a === "evt_mar_soup_sleep" || a === "evt_mar_soup_poem") {
      const sp = state.npcs.find(n => n.alive && (n.isSpouse || n.isSideConsort));
      if (a === "evt_mar_soup_embrace") {
        if (sp) { sp.affinity = clamp(sp.affinity + 22, -100, 100); sp.synergy = clamp((sp.synergy || 0) + 12, 0, 100); }
        p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); p.health = clamp(p.health + 8, 1, 100); p.mood = clamp(p.mood + 16, 0, 100);
        addLog("romance", `【墨燈暖羹入懷】將${sp ? `「${sp.name}」` : "伴侶"}擁入懷中共飲雪梨蓮子羹，徹骨溫暖（好感 +22、默契 +12、和睦 +14、健康 +8）！`, sp ? [sp.name] : []);
      } else if (a === "evt_mar_soup_sleep") {
        if (sp) sp.affinity = clamp(sp.affinity + 18, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100); p.stamina = clamp(p.stamina + 28, 0, 100); p.health = clamp(p.health + 6, 1, 100);
        addLog("romance", `【吹燈早歇同眠】攜${sp ? `「${sp.name}」` : "伴侶"}回暖閣安睡，精神大振（好感 +18、和睦 +12、體力 +28、健康 +6）！`, sp ? [sp.name] : []);
      } else {
        if (sp) sp.affinity = clamp(sp.affinity + 20, -100, 100);
        state.resources.affectionPts += 18; p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.stats.art = clamp(p.stats.art + 2, 1, 100);
        addLog("romance", `【燈下題贈情詩】寫下深情小詩壓於玉鎮贈予${sp ? `「${sp.name}」` : "伴侶"}（好感 +20、情意 +18、文才 +2、藝才 +2）！`, sp ? [sp.name] : []);
      }
    }
    else if (a === "evt_mar_cook_taste" || a === "evt_mar_cook_kids" || a === "evt_mar_cook_wine") {
      const sp = state.npcs.find(n => n.alive && (n.isSpouse || n.isSideConsort));
      if (a === "evt_mar_cook_taste") {
        if (sp) { sp.affinity = clamp(sp.affinity + 24, -100, 100); sp.desire = clamp((sp.desire || 0) + 14, 0, 100); }
        p.gauges.harmony = clamp(p.gauges.harmony + 16, 0, 100); p.mood = clamp(p.mood + 18, 0, 100);
        addLog("romance", `【小廚煙火餵食】與${sp ? `「${sp.name}」` : "伴侶"}灶畔烹筍嬉笑互餵，滿院春色（好感 +24、情動 +14、和睦 +16、心情 +18）！`, sp ? [sp.name] : []);
      } else if (a === "evt_mar_cook_kids") {
        if (sp) sp.affinity = clamp(sp.affinity + 18, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 18, 0, 100); state.resources.reputation += 25;
        const kids = state.children.filter(c => c.alive);
        if (kids.length) kids.forEach(c => { c.affinity = clamp((c.affinity || 80) + 8, 0, 100); });
        else p.stamina = clamp(p.stamina + 20, 0, 100);
        addLog("romance", `【雙親家常小宴】與${sp ? `「${sp.name}」` : "伴侶"}親烹家饌款待府中晚輩，闔府歡慶（好感 +18、和睦 +18、聲望 +25）！`, sp ? [sp.name] : []);
      } else {
        if (sp) { sp.affinity = clamp(sp.affinity + 20, -100, 100); sp.synergy = clamp((sp.synergy || 0) + 12, 0, 100); }
        state.resources.affectionPts += 16; p.health = clamp(p.health + 6, 1, 100);
        addLog("romance", `【小院桂花對酌】與${sp ? `「${sp.name}」` : "伴侶"}石桌開壇微醺談笑（好感 +20、默契 +12、情意 +16、健康 +6）！`, sp ? [sp.name] : []);
      }
    }
    else if (a === "evt_mar_ret_spring" || a === "evt_mar_ret_maple" || a === "evt_mar_ret_letter") {
      const sp = state.npcs.find(n => n.alive && (n.isSpouse || n.isSideConsort));
      if (a === "evt_mar_ret_spring") {
        if (sp) { sp.affinity = clamp(sp.affinity + 26, -100, 100); sp.synergy = clamp((sp.synergy || 0) + 14, 0, 100); sp.desire = clamp((sp.desire || 0) + 18, 0, 100); }
        p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); p.health = clamp(p.health + 8, 1, 100);
        addLog("romance", `【紅葉湯池蜜月】與${sp ? `「${sp.name}」` : "伴侶"}於秋山溫泉別院纏綿三日，情意勝似新婚（好感 +26、默契 +14、情動 +18、和睦 +14）！`, sp ? [sp.name] : []);
      } else if (a === "evt_mar_ret_maple") {
        if (sp) sp.affinity = clamp(sp.affinity + 22, -100, 100);
        state.resources.reputation += 35; state.resources.affectionPts += 18; p.mood = clamp(p.mood + 18, 0, 100);
        addLog("romance", `【登高採楓入譜】與${sp ? `「${sp.name}」` : "伴侶"}攜手賞楓互許十年白首約（好感 +22、聲望 +35、情意 +18、心情 +18）！`, sp ? [sp.name] : []);
      } else {
        if (sp) sp.affinity = clamp(sp.affinity + 24, -100, 100);
        p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 16, 0, 100);
        addLog("romance", `【古楓封埋十年情書】與${sp ? `「${sp.name}」` : "伴侶"}於山亭寫下十年之約封埋楓下（好感 +24、文才 +2、定力 +6、和睦 +16）！`, sp ? [sp.name] : []);
      }
    }
    else if (a === "evt_hol_edict_take") { state.resources.silver += 150; state.resources.grain += 25; state.resources.reputation += 35; addLog("player", "【瑞兆減賦】領受官府嘉獎銀 +150 兩、官倉新米 +25 擔、聲望 +35！"); }
    else if (a === "evt_hol_edict_plaque") { state.resources.reputation += 75; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.mood = clamp(p.mood + 14, 0, 100); addLog("player", "【義門金匾】高懸官府親題「義門遺風」匾額於宗祠，聲望 +75、清譽 +10、心情 +14！"); }
    else if (a === "evt_hol_edict_share") { state.resources.reputation += 55; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); p.stats.luc = clamp(p.stats.luc + 3, 1, 100); addLog("player", "【散米積福】將所賜官米分贈城中孤寡，獲萬民祝禱（聲望 +55、清譽 +12、幸運 +3）！"); }
    else if (a === "evt_hol_br_law") {
      if (success) { state.resources.reputation += 55; p.gauges.composure = clamp(p.gauges.composure + 8, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); addLog("player", "【宗法折服旁支】當堂出示契據與族訓駁退爭產遠親，闔府威望大振（聲望 +55、定力 +8、清譽 +8）！"); }
      else { state.resources.reputation = Math.max(0, state.resources.reputation - 20); p.mood = clamp(p.mood - 10, 0, 100); addLog("alert", "【旁支鬧門生非】遠親撒潑胡攪損及家聲（聲望 -20、心情 -10）。"); }
    }
    else if (a === "evt_hol_br_settle") { state.resources.reputation += 30; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100); addLog("player", "【立約永絕分家患】撥銀 90 兩安頓遠親並立下族約劃清界線（聲望 +30、清譽 +6、和睦 +8）。"); }
    else if (a === "evt_hol_br_yield") { const pay = Math.min(55, state.resources.silver); state.resources.silver -= pay; state.resources.reputation = Math.max(0, state.resources.reputation - 18); p.mood = clamp(p.mood - 10, 0, 100); addLog("alert", `【姑息留患】默許旁支暫居外院支領月例銀 ${pay} 兩，心頭憋悶（聲望 -18、心情 -10）。`); }
    else if (a === "evt_hol_gld_break") {
      if (success) { state.resources.silver += 145; p.stats.com = clamp(p.stats.com + 3, 1, 100); state.resources.reputation += 50; addLog("player", "【直採大破商幫封殺】繞過行會直連產地商隊反賺一筆（銀兩 +145、商才 +3、聲望 +50）！"); }
      else { const loss = Math.min(75, state.resources.silver); state.resources.silver -= loss; p.mood = clamp(p.mood - 8, 0, 100); addLog("alert", `【商路受阻折銀】跨郡直採遭舊幫阻撓折損現銀 ${loss} 兩（心情 -8）。`); }
    }
    else if (a === "evt_hol_gld_bribe") {
      const fc = pick(state.clans.filter(c => c.id !== "clan_bandit")); if (fc) fc.relation = clamp(fc.relation + 15, -100, 100);
      p.stats.com = clamp(p.stats.com + 2, 1, 100); state.resources.reputation += 25;
      addLog("player", "【宴請行會破冰】耗銀 95 兩設席入會重開貨源（商才 +2、聲望 +25、友族關係 +15）。");
    }
    else if (a === "evt_hol_gld_cut") { const loss = Math.min(60, state.resources.silver); state.resources.silver -= loss; state.resources.reputation = Math.max(0, state.resources.reputation - 15); p.gauges.composure = clamp(p.gauges.composure + 5, 0, 100); addLog("alert", `【縮減出貨避鋒】保本度日折損周轉銀 ${loss} 兩（聲望 -15、定力 +5）。`); }
    else if (a === "evt_hol_srv_trap") {
      if (success) { state.resources.silver += 135; p.stats.sch = clamp(p.stats.sch + 3, 1, 100); state.resources.reputation += 45; addLog("player", "【假帳反釣敵族】巧計令暗探與敵族雙雙上鉤，淨賺差價 +135 兩、計謀 +3、聲望 +45！"); }
      else { const loss = Math.min(80, state.resources.silver); state.resources.silver -= loss; state.resources.reputation = Math.max(0, state.resources.reputation - 18); addLog("alert", `【計破洩帳失銀】內鬼察覺異樣倉皇外逃，商路折損 ${loss} 兩、聲望 -18！`); }
    }
    else if (a === "evt_hol_srv_purge") { state.resources.reputation += 35; p.gauges.composure = clamp(p.gauges.composure + 8, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 6, 0, 100); addLog("player", "【嚴法肅清內鬼】撥銀 65 兩送官收押叛僕並清查內宅，闔府肅然（聲望 +35、定力 +8、和睦 +6）。"); }
    else if (a === "evt_hol_srv_hush") { state.resources.reputation = Math.max(0, state.resources.reputation - 15); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 5, 0, 100); p.mood = clamp(p.mood - 8, 0, 100); addLog("alert", "【暗逐家賊】低調奪回帳冊驅離叛僕，然風聲微漏（聲望 -15、清譽 -5、心情 -8）。"); }
    else if (a === "evt_hol_cnl_petition") {
      if (success) { state.resources.silver += 95; p.officialMerit += 30; state.resources.reputation += 40; addLog("player", "【法度懾貪吏】亮出律條與門第令貪婪稅吏賠罪放船，獲賠銀 +95 兩、政績 +30、聲望 +40！"); }
      else { const loss = Math.min(60, state.resources.silver); state.resources.silver -= loss; addLog("alert", `【關津滯留受損】稅吏故意壓船三日折損貨銀 ${loss} 兩。`); }
    }
    else if (a === "evt_hol_cnl_pay") { state.resources.silver += 110; p.stats.com = clamp(p.stats.com + 1, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 3, 0, 100); addLog("player", "【搶市速通關津】塞銀 75 兩搶先抵港高價拋售收銀 +110 兩（淨賺 +35 兩、商才 +1、清譽 -3）。"); }
    else if (a === "evt_hol_cnl_reroute") { state.resources.grain = Math.max(0, state.resources.grain - 10); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.stats.mar = clamp(p.stats.mar + 1, 1, 100); addLog("player", "【改道陸運不屈貪吏】守住氣節清譽 +6、武藝 +1（沿途耗糧 10 擔）。"); }
    else if (a === "evt_hol_mnt_join") {
      if (success) {
        const peer = meetByFilter(n => n.occId === "occ_official" || n.occId === "occ_noble", 20);
        p.officialMerit += 60; p.gauges.influence = clamp(p.gauges.influence + 12, 0, 100); p.gauges.wanted = clamp((p.gauges.wanted || 0) + 6, 0, 100);
        addLog("romance", `【入盟座師同年】結交朝臣${peer ? `「${peer.name}」（好感 +20）` : ""}共謀朝政（政績 +60、權勢 +12、忌憚微增 +6）！`, peer ? [peer.name] : []);
      } else {
        p.gauges.cleanRep = clamp(p.gauges.cleanRep - 10, 0, 100); p.mood = clamp(p.mood - 6, 0, 100);
        addLog("alert", "【黨議風聲外洩】密會入盟傳聞遭清流譏刺（清譽 -10、心情 -6）。");
      }
    }
    else if (a === "evt_hol_mnt_neutral") { p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); state.resources.reputation += 35; p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.stats.lit = clamp(p.stats.lit + 2, 1, 100); addLog("player", "【群而不黨守清節】婉謝入黨僅維詩書雅交，朝野交讚（清譽 +10、聲望 +35、定力 +6、文才 +2）！"); }
    else if (a === "evt_hol_mnt_expose") {
      if (success) { p.officialMerit += 85; state.resources.reputation += 55; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 10); addLog("player", "【密奏朋黨簡在帝心】天子嘉許忠直不阿，政績 +85、聲望 +55、忌憚 -10！"); }
      else { state.resources.reputation = Math.max(0, state.resources.reputation - 25); p.gauges.wanted = clamp((p.gauges.wanted || 0) + 10, 0, 100); addLog("alert", "【彈劾反遭黨羽報復】密疏走漏遭同黨聯手攻訐（聲望 -25、忌憚 +10）！"); }
    }
    else if (a === "evt_hol_chr_grain") { state.resources.grain = Math.max(0, state.resources.grain - 20); state.resources.reputation += 70; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 14, 0, 100); p.officialMerit += 30; p.stats.luc = clamp(p.stats.luc + 2, 1, 100); addLog("player", "【義莊開倉施粥】捐糧 20 擔活人無數，全郡交口頌德（聲望 +70、清譽 +14、政績 +30、幸運 +2）！"); }
    else if (a === "evt_hol_chr_silver") {
      const adm = meetByFilter(n => n.occId === "occ_official" || n.temperamentGroup === "溫潤與書卷氣", 18);
      state.resources.reputation += 60; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.mood = clamp(p.mood + 12, 0, 100);
      addLog("romance", `【冬荒贈棉衣】出銀 80 兩廣施冬衣碳火贏得善名（聲望 +60、清譽 +10）${adm ? `，並獲清流名士「${adm.name}」青眼相交（好感 +18）` : ""}！`, adm ? [adm.name] : []);
    }
    else if (a === "evt_hol_chr_modest") { state.resources.reputation += 20; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 4, 0, 100); addLog("player", "【量力行善】低調賑濟街巷孤寡（聲望 +20、清譽 +6、定力 +4）。"); }
    else if (a === "evt_hol_art_shop") { state.resources.silver += 165; p.stats.com = clamp(p.stats.com + 3, 1, 100); p.stats.art = clamp(p.stats.art + 2, 1, 100); state.resources.reputation += 35; addLog("player", "【巧匠秘藝助商】江南工匠改良織錦器物熱銷四方（銀兩 +165、商才 +3、藝才 +2、聲望 +35）！"); }
    else if (a === "evt_hol_art_mansion") {
      const caps = getMansionCaps();
      let fsNote = "";
      if ((state.fengshui || 0) < caps.maxFengshui) { state.fengshui = (state.fengshui || 0) + 1; fsNote = `、風水氣運免費升至 Lv.${state.fengshui}`; }
      state.resources.reputation += 55; p.mood = clamp(p.mood + 14, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100);
      addLog("player", `【巧匠修宅興風水】江南工匠巧手翻新雕樑畫棟（聲望 +55、心情 +14、和睦 +10${fsNote}）！`);
    }
    else if (a === "evt_hol_art_recruit") {
      p.stats.art = clamp(p.stats.art + 3, 1, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100); state.resources.affectionPts += 14;
      const kids = state.children.filter(c => c.alive);
      kids.forEach(c => { c.stats.art = clamp(c.stats.art + 4, 1, 100); c.stats.com = clamp(c.stats.com + 4, 1, 100); });
      addLog("player", `【百工小院授藝】巧匠傳藝族中（藝才 +3、計謀 +2、情意 +14${kids.length ? `，全體 ${kids.length} 位子嗣藝才商才各 +4` : ""}）！`);
    }
    else if (a === "evt_hol_prs_merit") { p.officialMerit += 65; p.militaryMerit += 35; state.resources.reputation += 60; p.gauges.influence = clamp(p.gauges.influence + 8, 0, 100); p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 8); addLog("player", "【御史美言達天聽】金殿嘉獎政績 +65、軍功 +35、聲望 +60、權勢 +8、忌憚 -8！"); }
    else if (a === "evt_hol_prs_silver") { state.resources.silver += 180; state.resources.grain += 25; state.resources.reputation += 45; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); addLog("player", "【御賜絹帛庫銀】領受朝廷嘉獎銀 +180 兩、官糧 +25 擔、聲望 +45、清譽 +8！"); }
    else if (a === "evt_hol_prs_school") {
      state.resources.reputation += 70; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100);
      const kids = state.children.filter(c => c.alive);
      if (kids.length) {
        kids.forEach(c => { c.stats.lit = clamp(c.stats.lit + 5, 1, 100); c.stats.luc = clamp(c.stats.luc + 3, 1, 100); });
        addLog("player", `【御賜族學藏書】天子恩蔭族中 ${kids.length} 位子嗣文才 +5、幸運 +3，聲望 +70、清譽 +12！`);
      } else {
        p.stats.lit = clamp(p.stats.lit + 3, 1, 100); p.stats.luc = clamp(p.stats.luc + 3, 1, 100);
        addLog("player", "【御賜典籍恩蔭】家主親領御書研讀，文才 +3、幸運 +3、聲望 +70、清譽 +12！");
      }
    }
    // Phase 17: 8 balanced House-of-Legacy clan events (24 handlers)
    else if (a === "evt_hol_kid_rescue") {
      const kid = state.children.find(c => c.alive);
      if (success) {
        p.militaryMerit += 40; state.resources.reputation += 50; p.stats.mar = clamp(p.stats.mar + 2, 1, 100);
        if (kid) kid.affinity = clamp((kid.affinity || 80) + 12, 0, 100);
        if (!state.revenge.resolved && Math.random() < 0.5) gainRevengeClue(1, "生擒擄人匪首口中逼出黑風寨暗號");
        addLog("player", `【星夜救子大捷】親率護院生擒匪徒護回${kid ? `「${kid.name}」` : "幼子"}，全城讚嘆（軍功 +40、聲望 +50、武藝 +2）！`);
      } else {
        const loss = Math.min(85, state.resources.silver); state.resources.silver -= loss;
        p.health = clamp(p.health - 12, 10, 100); p.mood = clamp(p.mood - 10, 0, 100);
        addLog("alert", `【血戰救回幼子】雖拼死奪回${kid ? `「${kid.name}」` : "孩兒"}，混戰中負傷並破費醫藥盤纏（健康 -12、失銀 ${loss} 兩、心情 -10）。`);
      }
    }
    else if (a === "evt_hol_kid_ransom") {
      const kid = state.children.find(c => c.alive);
      if (kid) kid.affinity = clamp((kid.affinity || 80) + 8, 0, 100);
      p.gauges.harmony = clamp(p.gauges.harmony + 6, 0, 100); p.mood = clamp(p.mood - 6, 0, 100);
      addLog("player", `【破財保血脈】出銀 110 兩穩妥贖回${kid ? `「${kid.name}」` : "幼子"}毫髮無傷，闔府鬆一口氣（和睦 +6、心情 -6）。`);
    }
    else if (a === "evt_hol_kid_ambush") {
      if (success) {
        state.resources.silver += 90; state.resources.reputation += 45; p.stats.sch = clamp(p.stats.sch + 3, 1, 100); p.officialMerit += 25;
        addLog("player", "【官民合圍擒匪】以假贖金誘賊入網一舉破獲，奪回贓銀 +90 兩、聲望 +45、計謀 +3、政績 +25！");
      } else {
        const loss = Math.min(75, state.resources.silver); state.resources.silver -= loss;
        state.resources.reputation = Math.max(0, state.resources.reputation - 15); p.mood = clamp(p.mood - 8, 0, 100);
        addLog("alert", `【合圍微挫救回】賊眾察覺伏兵倉皇棄人逃逸，雖保孩兒無恙仍折銀 ${loss} 兩、聲望 -15。`);
      }
    }
    else if (a === "evt_hol_fld_drain") {
      if (success) {
        state.resources.grain += 15; state.resources.reputation += 45; p.stats.mar = clamp(p.stats.mar + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100);
        addLog("player", "【疏渠抗洪保倉】親率家丁連夜挖溝排澇，既保糧倉又護鄰田獲謝糧 +15 擔（聲望 +45、武藝 +2、清譽 +6）！");
      } else {
        const gLoss = Math.min(24, state.resources.grain); state.resources.grain -= gLoss; p.health = clamp(p.health - 8, 10, 100);
        addLog("alert", `【積水浸倉受潮】冒雨搶修仍遭水淹外倉，折損存糧 ${gLoss} 擔、染寒健康 -8。`);
      }
    }
    else if (a === "evt_hol_fld_hire") { state.resources.grain += 8; state.resources.reputation += 25; p.stats.com = clamp(p.stats.com + 1, 1, 100); addLog("player", "【重金雇工搶糧】耗銀 70 兩搶運墊高糧垛毫無霉損，順收低價濕稻晾曬得糧 +8 擔（聲望 +25、商才 +1）。"); }
    else if (a === "evt_hol_fld_abandon") { const gLoss = Math.min(28, state.resources.grain); state.resources.grain -= gLoss; p.gauges.composure = clamp(p.gauges.composure + 5, 0, 100); p.mood = clamp(p.mood - 6, 0, 100); addLog("alert", `【棄外倉保正宅】忍痛捨棄地勢低窪外倉，折損存糧 ${gLoss} 擔（定力 +5、心情 -6）。`); }
    else if (a === "evt_hol_seal_sue") {
      if (success) {
        state.resources.silver += 100; state.resources.reputation += 55; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.officialMerit += 30;
        addLog("player", "【公堂驗印昭雪】當堂比對印泥筆跡擒獲假印騙徒，追回罰銀 +100 兩、聲望 +55、清譽 +10、政績 +30！");
      } else {
        const loss = Math.min(70, state.resources.silver); state.resources.silver -= loss;
        state.resources.reputation = Math.max(0, state.resources.reputation - 22); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 6, 0, 100);
        addLog("alert", `【偽印案拖延損譽】真兇遠遁他郡，被迫墊付和解銀 ${loss} 兩（聲望 -22、清譽 -6）。`);
      }
    }
    else if (a === "evt_hol_seal_repay") { state.resources.reputation += 45; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); p.stats.com = clamp(p.stats.com + 2, 1, 100); addLog("player", "【代賠假帳立商信】慨然墊銀 85 兩安撫受騙商戶，滿城盛讚仁義信實（聲望 +45、清譽 +12、商才 +2）！"); }
    else if (a === "evt_hol_seal_ignore") { state.resources.reputation = Math.max(0, state.resources.reputation - 20); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 8, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 5, 0, 100); addLog("alert", "【張貼告示自清】雖未掏銀賠償，坊間商賈頗有微詞（聲望 -20、清譽 -8、定力 +5）。"); }
    else if (a === "evt_hol_ant_judge") {
      if (success) {
        state.resources.silver += 145; p.stats.art = clamp(p.stats.art + 3, 1, 100); p.stats.lit = clamp(p.stats.lit + 2, 1, 100); state.resources.reputation += 35;
        addLog("player", "【火眼鑑古揚名】一眼看破補筆落款指點真偽，獲鑑寶重酬 +145 兩、藝才 +3、文才 +2、聲望 +35！");
      } else {
        state.resources.reputation = Math.max(0, state.resources.reputation - 15); p.mood = clamp(p.mood - 6, 0, 100);
        addLog("alert", "【鑑畫走眼遭譏】一時看漏高仿舊紙，遭古玩行家私下笑話（聲望 -15、心情 -6）。");
      }
    }
    else if (a === "evt_hol_ant_buy") {
      state.resources.reputation += 50; p.stats.art = clamp(p.stats.art + 3, 1, 100); p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.mood = clamp(p.mood + 12, 0, 100);
      const unowned = EROTIC_RELICS.filter(r => !state.inventory.relics.includes(r.id));
      let extraNote = "";
      if (unowned.length && Math.random() < 0.45) {
        const rel = pick(unowned);
        state.inventory.relics.push(rel.id);
        extraNote = `，更於畫軸夾層意外發現奇珍「${rel.name}」`;
      } else {
        state.resources.silver += 60;
        extraNote = "，畫卷鑲軸內竟夾藏前朝散碎金葉折銀 +60 兩";
      }
      addLog("player", `【秘市收畫入藏】耗銀 100 兩購得名卷裝裱懸堂（聲望 +50、藝才 +3、文才 +2、心情 +12${extraNote}）！`);
    }
    else if (a === "evt_hol_ant_pass") { p.stats.art = clamp(p.stats.art + 2, 1, 100); p.gauges.composure = clamp(p.gauges.composure + 5, 0, 100); p.mood = clamp(p.mood + 5, 0, 100); addLog("player", "【袖手品茗觀局】冷眼旁觀秘市角力並細賞筆墨（藝才 +2、定力 +5、心情 +5）。"); }
    else if (a === "evt_hol_mil_lead") {
      if (success) {
        const fc = pick(state.clans.filter(c => c.id !== "clan_bandit")); if (fc) fc.relation = clamp(fc.relation + 16, -100, 100);
        state.resources.reputation += 60; p.militaryMerit += 45; p.gauges.influence = clamp(p.gauges.influence + 10, 0, 100);
        addLog("player", `【執掌世家聯防盟】群雄推舉共築塢堡烽燧，威鎮鄉里（聲望 +60、軍功 +45、權勢 +10${fc ? `、${fc.name}關係 +16` : ""}）！`);
      } else {
        const loss = Math.min(75, state.resources.silver); state.resources.silver -= loss;
        state.resources.reputation = Math.max(0, state.resources.reputation - 15); p.mood = clamp(p.mood - 8, 0, 100);
        addLog("alert", `【聯防操演受挫】鄰族互有推諉導致演練失利，白耗籌備銀 ${loss} 兩（聲望 -15、心情 -8）。`);
      }
    }
    else if (a === "evt_hol_mil_fund") {
      const fc = pick(state.clans.filter(c => c.id !== "clan_bandit")); if (fc) fc.relation = clamp(fc.relation + 12, -100, 100);
      state.resources.reputation += 40; p.militaryMerit += 25; state.fief.morale = clamp((state.fief.morale || 65) + 8, 10, 100);
      addLog("player", `【認捐軍械入聯防】出銀 80 兩助建鄰郡烽燧結好鄰族（聲望 +40、軍功 +25、士氣 +8${fc ? `、${fc.name}關係 +12` : ""}）。`);
    }
    else if (a === "evt_hol_mil_solo") { p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100); state.resources.reputation += 10; addLog("player", "【獨守塢堡不結黨】謹慎婉謝外盟專心固守祖宅（定力 +6、計謀 +2、聲望 +10）。"); }
    else if (a === "evt_hol_deb_speak") {
      if (success) {
        const schPeer = meetByFilter(n => n.occId === "occ_official" || n.temperamentGroup === "溫潤與書卷氣", 16);
        p.stats.lit = clamp(p.stats.lit + 3, 1, 100); state.resources.reputation += 55; p.officialMerit += 35; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100);
        addLog("romance", `【白鹿書院登壇折中】一席宏論令新舊兩派心服口服（文才 +3、聲望 +55、政績 +35、清譽 +8${schPeer ? `，結識名士「${schPeer.name}」好感 +16` : ""}）！`, schPeer ? [schPeer.name] : []);
      } else {
        state.resources.reputation = Math.max(0, state.resources.reputation - 15); p.mood = clamp(p.mood - 8, 0, 100);
        addLog("alert", "【書院論戰受詰】言辭偶有疏漏反遭老儒挑刺（聲望 -15、心情 -8）。");
      }
    }
    else if (a === "evt_hol_deb_sponsor") { state.resources.reputation += 50; p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); state.resources.affectionPts += 10; addLog("player", "【刊刻書院論集】捐銀 70 兩廣傳新舊經世佳作，士林讚不絕口（聲望 +50、文才 +2、清譽 +10、情意 +10）！"); }
    else if (a === "evt_hol_deb_listen") { p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.gauges.composure = clamp(p.gauges.composure + 5, 0, 100); addLog("player", "【靜聽大辯博採眾長】於台下細記兩派得失，收穫頗豐（文才 +2、計謀 +2、定力 +5）。"); }
    else if (a === "evt_hol_min_kiln") { state.resources.silver += 175; p.stats.com = clamp(p.stats.com + 3, 1, 100); p.stats.art = clamp(p.stats.art + 2, 1, 100); state.resources.reputation += 40; addLog("player", "【自建秘色青瓷窯】燒成溫潤青瓷名器熱銷九州，獲利 +175 兩、商才 +3、藝才 +2、聲望 +40！"); }
    else if (a === "evt_hol_min_lease") { state.resources.silver += 135; p.officialMerit += 35; state.resources.reputation += 45; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); addLog("player", "【高嶺礦脈租予官窯】穩收礦租 +135 兩並結好工部官窯（政績 +35、聲望 +45、清譽 +6）！"); }
    else if (a === "evt_hol_min_gift") {
      const fc = pick(state.clans.filter(c => c.id !== "clan_bandit")); if (fc) fc.relation = clamp(fc.relation + 14, -100, 100);
      state.resources.reputation += 65; p.stats.cha = clamp(p.stats.cha + 2, 1, 100); state.resources.affectionPts += 16;
      addLog("player", `【青瓷名盞贈九州】將頭窯秘色茶盞遍贈名流友族，風雅名震一時（聲望 +65、魅力 +2、情意 +16${fc ? `、${fc.name}關係 +14` : ""}）！`);
    }
    else if (a === "evt_hol_omn_feast") { state.resources.reputation += 75; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100); p.mood = clamp(p.mood + 14, 0, 100); addLog("player", "【枯柏抽芽設齋同樂】宗祠祥瑞傳頌四方，廣施素齋結緣鄉里（聲望 +75、清譽 +10、和睦 +10、心情 +14）！"); }
    else if (a === "evt_hol_omn_blessing") {
      p.stats.luc = clamp(p.stats.luc + 3, 1, 100); p.health = clamp(p.health + 8, 1, 100); p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100);
      const kids = state.children.filter(c => c.alive);
      if (kids.length) {
        kids.forEach(c => { c.stats.luc = clamp((c.stats.luc || 40) + 4, 1, 100); c.stats.lit = clamp((c.stats.lit || 20) + 3, 1, 100); });
        addLog("player", `【焚香告祖佑血脈】先靈顯佑枯柏重生，全體 ${kids.length} 位子嗣氣運 +4、文才 +3，家主幸運 +3、健康 +8、和睦 +12！`);
      } else {
        p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.gauges.composure = clamp(p.gauges.composure + 8, 0, 100);
        addLog("player", "【焚香告祖得庇蔭】枯柏抽芽氣象一新，家主幸運 +3、文才 +2、健康 +8、定力 +8、和睦 +12！");
      }
    }
    else if (a === "evt_hol_omn_humble") { state.resources.reputation += 50; p.gauges.composure = clamp(p.gauges.composure + 10, 0, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 8); addLog("player", "【刻石記瑞戒驕躁】以古柏重生自勉修身齊家，深得朝野敬重（聲望 +50、定力 +10、計謀 +2、忌憚 -8）！"); }
    // Phase 18: 8 balanced House-of-Legacy clan events (24 handlers)
    else if (a === "evt_hol_loc_burn") {
      const irrBonus = (state.farmIrrigationLv || 0) >= 1;
      if (success || irrBonus && Math.random() < 0.35) {
        state.resources.grain += 14; state.resources.reputation += 50; p.stats.mar = clamp(p.stats.mar + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100);
        addLog("player", `【舉火滅蝗保豐】親率佃戶點燃艾草火溝驅散蝗群${irrBonus ? "（水利渠堰阻斷蝗蝻大立奇功）" : ""}，保住秋糧更獲鄰村謝糧 +14 擔（聲望 +50、武藝 +2、清譽 +6）！`);
      } else {
        const gLoss = Math.min(26, state.resources.grain); state.resources.grain -= gLoss; p.health = clamp(p.health - 8, 10, 100);
        addLog("alert", `【蝗群過境受損】徹夜撲打仍遭啃食外田，折損存糧 ${gLoss} 擔、勞頓健康 -8。`);
      }
    }
    else if (a === "evt_hol_loc_buy") { state.resources.grain += 12; state.resources.reputation += 30; p.stats.com = clamp(p.stats.com + 2, 1, 100); addLog("player", "【先手購糧雇人滅蝗】耗銀 75 兩雇工挖溝並趁早補進平價陳糧 +12 擔（聲望 +30、商才 +2）。"); }
    else if (a === "evt_hol_loc_pray") { const gLoss = Math.min(30, state.resources.grain); state.resources.grain -= gLoss; p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.mood = clamp(p.mood - 6, 0, 100); addLog("alert", `【閉門祈禳避蝗】無力大規模驅蝗，田租折損糧草 ${gLoss} 擔（定力 +6、心情 -6）。`); }
    else if (a === "evt_hol_aud_open") {
      if (success) {
        state.resources.reputation += 55; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); p.officialMerit += 35; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 8);
        addLog("player", "【坦然核冊獲欽讚】帳目分明、田契合律令清丈使大加讚許（聲望 +55、清譽 +12、政績 +35、忌憚 -8）！");
      } else {
        const fine = Math.min(95, state.resources.silver); state.resources.silver -= fine;
        p.gauges.cleanRep = clamp(p.gauges.cleanRep - 6, 0, 100); p.mood = clamp(p.mood - 8, 0, 100);
        addLog("alert", `【核冊挑刺補稅】戶部書吏吹毛求疵罰補陳年田稅 ${fine} 兩（清譽 -6、心情 -8）。`);
      }
    }
    else if (a === "evt_hol_aud_bribe") { state.resources.reputation += 15; p.stats.sch = clamp(p.stats.sch + 1, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 5, 0, 100); addLog("player", "【打點查稅安然過關】塞銀 80 兩備酒席茶禮免遭細查（聲望 +15、計謀 +1、清譽 -5）。"); }
    else if (a === "evt_hol_aud_delay") { const fine = Math.min(60, state.resources.silver); state.resources.silver -= fine; state.resources.reputation = Math.max(0, state.resources.reputation - 18); p.gauges.wanted = clamp((p.gauges.wanted || 0) + 6, 0, 100); addLog("alert", `【拖延報冊遭斥】推託帳冊未齊被課滯納罰銀 ${fine} 兩（聲望 -18、朝廷忌憚 +6）。`); }
    else if (a === "evt_hol_imp_test") {
      if (success) {
        state.resources.reputation += 50; p.stats.sch = clamp(p.stats.sch + 3, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); state.resources.silver += 80;
        addLog("player", "【當堂考譜揭冒充】連問三代諱字與祖墳方位當眾拆穿假宗親騙局，追繳詐銀 +80 兩、聲望 +50、計謀 +3、清譽 +8！");
      } else {
        const loss = Math.min(70, state.resources.silver); state.resources.silver -= loss;
        state.resources.reputation = Math.max(0, state.resources.reputation - 16); p.mood = clamp(p.mood - 8, 0, 100);
        addLog("alert", `【假親撒潑鬧門】騙徒在坊口哭鬧博取同情，被迫破財 ${loss} 兩打發（聲望 -16、心情 -8）。`);
      }
    }
    else if (a === "evt_hol_imp_settle") { state.resources.reputation += 30; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 5, 0, 100); addLog("player", "【厚道賜路費息紛】贈銀 65 兩盤纏好言勸離攀親流民，贏得仁厚美名（聲望 +30、清譽 +6、和睦 +5）。"); }
    else if (a === "evt_hol_imp_expel") { state.resources.reputation = Math.max(0, state.resources.reputation - 18); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 6, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); addLog("alert", "【命護院強驅出門】雖分文未損卻遭街坊議其薄情（聲望 -18、清譽 -6、定力 +6）。"); }
    else if (a === "evt_hol_slt_bid") {
      if (success) {
        state.resources.silver += 175; p.stats.com = clamp(p.stats.com + 3, 1, 100); state.resources.reputation += 45;
        addLog("player", "【奪得官鹽引票】憑絕佳商才與官脈標得淮鹽運銷配額，淨利 +175 兩、商才 +3、聲望 +45！");
      } else {
        const loss = Math.min(80, state.resources.silver); state.resources.silver -= loss; p.mood = clamp(p.mood - 8, 0, 100);
        addLog("alert", `【鹽引競標惜敗】大賈聯手抬價致押標折銀 ${loss} 兩（心情 -8）。`);
      }
    }
    else if (a === "evt_hol_slt_partner") {
      const fc = pick(state.clans.filter(c => c.id !== "clan_bandit")); if (fc) fc.relation = clamp(fc.relation + 12, -100, 100);
      state.resources.silver += 145; p.stats.com = clamp(p.stats.com + 2, 1, 100); state.resources.reputation += 30;
      addLog("player", `【合股分銷淮鹽】出資 90 兩與友族合營鹽引穩收分紅 +145 兩（淨賺 +55 兩、商才 +2、聲望 +30${fc ? `、${fc.name}關係 +12` : ""}）！`);
    }
    else if (a === "evt_hol_slt_decline") { p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.stats.sch = clamp(p.stats.sch + 1, 1, 100); addLog("player", "【辭謝鹽利避是非】深知鹽政水深婉拒密約，獨保清名（清譽 +6、定力 +6、計謀 +1）。"); }
    else if (a === "evt_hol_acd_fund") {
      const peer = meetByFilter(n => n.occId === "occ_official" || n.temperamentGroup === "溫潤與書卷氣", 18);
      state.resources.reputation += 65; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); p.officialMerit += 25;
      addLog("romance", `【捐資興辦義學】慷慨捐銀 85 兩資助寒門學子筆墨燈油（聲望 +65、清譽 +12、政績 +25${peer ? `，結交清流名士「${peer.name}」好感 +18` : ""}）！`, peer ? [peer.name] : []);
    }
    else if (a === "evt_hol_acd_teach") {
      if (success) {
        p.stats.lit = clamp(p.stats.lit + 3, 1, 100); state.resources.reputation += 50; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.mood = clamp(p.mood + 10, 0, 100);
        addLog("player", "【登壇義講化春風】親往義學義務講授策論詩賦，寒門舉子無不敬仰（文才 +3、聲望 +50、清譽 +8、心情 +10）！");
      } else {
        p.mood = clamp(p.mood - 6, 0, 100); p.stats.lit = clamp(p.stats.lit + 1, 1, 100);
        addLog("player", "【講席略感力拙】連日授課耗神不少，唯教學相長仍得文才 +1（心情 -6）。");
      }
    }
    else if (a === "evt_hol_acd_pass") { p.gauges.composure = clamp(p.gauges.composure + 5, 0, 100); p.stats.lit = clamp(p.stats.lit + 1, 1, 100); addLog("player", "【量力婉謝捐募】僅贈舊書數卷略表心意（文才 +1、定力 +5）。"); }
    else if (a === "evt_hol_brg_lead") {
      state.resources.reputation += 70; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); p.officialMerit += 35; p.stats.luc = clamp(p.stats.luc + 2, 1, 100);
      addLog("player", "【領銜修橋澤鄉里】獨力捐銀 95 兩重修青石長橋，碑刻族號萬民頌德（聲望 +70、清譽 +12、政績 +35、幸運 +2）！");
    }
    else if (a === "evt_hol_brg_toll") {
      if (success) {
        state.resources.silver += 135; p.stats.com = clamp(p.stats.com + 2, 1, 100); state.resources.reputation += 25; p.gauges.cleanRep = clamp(p.gauges.cleanRep - 3, 0, 100);
        addLog("player", "【義建商橋收輕稅】修橋兼設商旅茶棚分紅入帳 +135 兩（商才 +2、聲望 +25、清譽 -3）。");
      } else {
        state.resources.reputation = Math.max(0, state.resources.reputation - 15); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 6, 0, 100);
        addLog("alert", "【橋稅招議作罷】商旅不滿過橋收費引發怨言（聲望 -15、清譽 -6）。");
      }
    }
    else if (a === "evt_hol_brg_modest") { state.resources.reputation += 25; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 5, 0, 100); addLog("player", "【隨眾義捐鋪路】低調出人出力助修官道（聲望 +25、清譽 +5）。"); }
    else if (a === "evt_hol_phy_tonic") {
      p.health = 100; p.gauges.injury = 0; p.mood = clamp(p.mood + 14, 0, 100); p.lifespan += 2;
      if (p.pregnancy) p.pregnancy.fetalHealth = 100;
      state.npcs.filter(n => n.alive && n.pregnancy && n.pregnancy.isPlayerChild).forEach(n => { n.pregnancy.fetalHealth = 100; });
      addLog("player", "【國手駐足調理闔府】名醫施針開方令家主氣血全滿、延壽 +2 載，府中孕象盡皆大安（心情 +14）！");
    }
    else if (a === "evt_hol_phy_elixir") {
      state.inventory.items.med_heal = (state.inventory.items.med_heal || 0) + 2;
      state.inventory.items.med_fetus = (state.inventory.items.med_fetus || 0) + 1;
      state.resources.reputation += 35;
      addLog("player", "【名醫贈藥入庫】獲杏林國手贈送「九花玉露丸」2 瓶與「紫蘇安胎飲」1 份（聲望 +35）！");
    }
    else if (a === "evt_hol_phy_teach") {
      const docNpc = meetByFilter(n => n.occId === "occ_healer" || n.occId === "occ_diviner", 20);
      p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.health = clamp(p.health + 12, 1, 100);
      addLog("romance", `【虛心問道岐黃】隨國手研習醫理本草（文才 +2、計謀 +2、健康 +12${docNpc ? `，結識名醫「${docNpc.name}」好感 +20` : ""}）！`, docNpc ? [docNpc.name] : []);
    }
    else if (a === "evt_hol_slk_profit") { state.resources.silver += 185; p.stats.com = clamp(p.stats.com + 3, 1, 100); state.resources.reputation += 45; addLog("player", "【欽選貢緞名揚京華】宮中內務府重金採辦家族商號貢緞，實收銀 +185 兩、商才 +3、聲望 +45！"); }
    else if (a === "evt_hol_slk_honor") { state.resources.reputation += 80; p.officialMerit += 40; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.gauges.influence = clamp(p.gauges.influence + 8, 0, 100); addLog("player", "【御賜皇商金匾】謙辭重利換取天子親題金匾，聲望 +80、政績 +40、清譽 +10、權勢 +8！"); }
    else if (a === "evt_hol_slk_ally") {
      const fc = pick(state.clans.filter(c => c.id !== "clan_bandit")); if (fc) fc.relation = clamp(fc.relation + 16, -100, 100);
      state.resources.silver += 110; state.resources.reputation += 55; p.stats.art = clamp(p.stats.art + 2, 1, 100);
      addLog("player", `【聯名貢緞結世交】邀友族共承皇商訂單同享榮光，入銀 +110 兩、聲望 +55、藝才 +2${fc ? `、${fc.name}關係 +16` : ""}！`);
    }
    // Phase 19: 8 balanced House-of-Legacy clan events (24 handlers)
    else if (a === "evt_hol_fir_fight") {
      if (success) {
        state.resources.reputation += 50; p.stats.mar = clamp(p.stats.mar + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); state.resources.silver += 85;
        addLog("player", "【夜撲祝融護街坊】親率夥計護院截斷火勢保住貨棧並救鄰鋪，獲坊鄰酬謝 +85 兩、聲望 +50、武藝 +2、清譽 +8！");
      } else {
        const loss = Math.min(95, state.resources.silver); state.resources.silver -= loss; p.health = clamp(p.health - 10, 10, 100);
        addLog("alert", `【濃煙嗆傷損貨】雖搶出帳冊仍燒損部分貨物折銀 ${loss} 兩、健康 -10。`);
      }
    }
    else if (a === "evt_hol_fir_insure") { state.resources.reputation += 30; p.stats.com = clamp(p.stats.com + 2, 1, 100); addLog("player", "【急雇水龍隊保棧】耗銀 75 兩速調民間水會撲滅火頭，貨棧絲毫未損（聲望 +30、商才 +2）。"); }
    else if (a === "evt_hol_fir_save") { const loss = Math.min(85, state.resources.silver); state.resources.silver -= loss; p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); addLog("alert", `【棄貨保人安然脫身】急令夥計棄貨撤離，人人平安唯折貨銀 ${loss} 兩（定力 +6）。`); }
    else if (a === "evt_hol_lvy_negotiate") {
      if (success) {
        state.resources.reputation += 55; p.officialMerit += 35; p.stats.sch = clamp(p.stats.sch + 3, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100);
        addLog("player", "【援律折衝免重徵】以歷年納糧實績說服藩鎮減免苛派，朝野交譽（聲望 +55、政績 +35、計謀 +3、清譽 +8）！");
      } else {
        const fine = Math.min(100, state.resources.silver); state.resources.silver -= fine; p.mood = clamp(p.mood - 8, 0, 100);
        addLog("alert", `【藩鎮強徵苛銀】交涉未果被迫補繳軍馬銀 ${fine} 兩（心情 -8）。`);
      }
    }
    else if (a === "evt_hol_lvy_pay") { p.militaryMerit += 30; state.resources.reputation += 35; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 6); addLog("player", "【慨納軍餉保太平】出銀 95 兩助軍購馬獲藩鎮嘉勉（軍功 +30、聲望 +35、忌憚 -6）。"); }
    else if (a === "evt_hol_lvy_troops") { state.resources.grain = Math.max(0, state.resources.grain - 18); p.militaryMerit += 35; state.resources.reputation += 25; addLog("player", "【撥糧充軍抵銀稅】以 18 擔存糧折抵軍馬攤派（軍功 +35、聲望 +25）。"); }
    else if (a === "evt_hol_poi_expose") {
      if (success) {
        state.resources.reputation += 60; p.stats.sch = clamp(p.stats.sch + 3, 1, 100); p.gauges.influence = clamp(p.gauges.influence + 10, 0, 100); state.resources.silver += 100;
        addLog("player", "【銀針驗毒當席反殺】當眾試出毒茶揪出幕後主使，震懾群敵兼獲賠銀 +100 兩、聲望 +60、計謀 +3、權勢 +10！");
      } else {
        p.health = clamp(p.health - 12, 10, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 15);
        addLog("alert", "【毒計漏網微中殘毒】下毒廚役趁亂逃逸且誤沾餘毒（健康 -12、聲望 -15）。");
      }
    }
    else if (a === "evt_hol_poi_antidote") { p.gauges.composure = clamp(p.gauges.composure + 8, 0, 100); state.resources.reputation += 30; addLog("player", "【密請名醫解毒肅內】耗銀 70 兩秘密請醫清毒並整肅灶房，不驚動賓客安穩化解（聲望 +30、定力 +8）。"); }
    else if (a === "evt_hol_poi_endure") { p.health = clamp(p.health - 10, 10, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); addLog("alert", "【隱忍裝病暗記黑手】佯作微恙退席免生大亂，雖小傷氣血（健康 -10）卻暗記敵跡（計謀 +2、定力 +6）。"); }
    else if (a === "evt_hol_shp_invest") {
      if (success) {
        state.resources.silver += 210; p.stats.com = clamp(p.stats.com + 3, 1, 100); state.resources.reputation += 45;
        addLog("player", "【南海海舶滿載歸帆】出資 100 兩入股遠洋商船順風凱旋，分紅實收 +210 兩（淨賺 +110 兩、商才 +3、聲望 +45）！");
      } else {
        state.resources.silver += 35; p.mood = clamp(p.mood - 8, 0, 100);
        addLog("alert", "【海舶遇颶微折本金】商船遭風暴損貨僅收回殘銀 35 兩（淨虧 65 兩、心情 -8）。");
      }
    }
    else if (a === "evt_hol_shp_escort") {
      if (success) {
        state.resources.silver += 135; p.militaryMerit += 35; p.stats.mar = clamp(p.stats.mar + 2, 1, 100);
        addLog("player", "【護航商舶大破海盜】派護院隨船退賊獲船東重酬 +135 兩、軍功 +35、武藝 +2！");
      } else {
        p.health = clamp(p.health - 8, 10, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 10);
        addLog("alert", "【海路受阻護航無功】風浪劇烈折返無獲（健康 -8、聲望 -10）。");
      }
    }
    else if (a === "evt_hol_shp_watch") { p.stats.com = clamp(p.stats.com + 2, 1, 100); p.gauges.composure = clamp(p.gauges.composure + 5, 0, 100); addLog("player", "【靜觀海市記商情】不冒風濤之險，細察南海香料行價走勢（商才 +2、定力 +5）。"); }
    else if (a === "evt_hol_tut_test") {
      if (success) {
        p.stats.lit = clamp(p.stats.lit + 3, 1, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100); state.resources.reputation += 60;
        const kids = state.children.filter(c => c.alive);
        kids.forEach(c => { c.stats.lit = clamp(c.stats.lit + 5, 1, 100); c.stats.sch = clamp(c.stats.sch + 4, 1, 100); });
        addLog("player", `【太傅考校大為驚艷】對答治國策論獲前朝太傅傾囊授學（文才 +3、計謀 +2、聲望 +60${kids.length ? `，全體 ${kids.length} 位子嗣文計暴漲` : ""}）！`);
      } else {
        p.stats.lit = clamp(p.stats.lit + 1, 1, 100); p.mood = clamp(p.mood - 6, 0, 100);
        addLog("player", "【太傅點撥仍須精進】考校略遜火候未納為入室弟子，猶得指點文才 +1（心情 -6）。");
      }
    }
    else if (a === "evt_hol_tut_gift") {
      state.resources.reputation += 50; p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100);
      const kids = state.children.filter(c => c.alive);
      kids.forEach(c => { c.stats.lit = clamp(c.stats.lit + 4, 1, 100); });
      addLog("player", `【重修草廬禮聘太傅】耗銀 90 兩奉上束脩獲太傅定期過府講學（聲望 +50、文才 +2、清譽 +8${kids.length ? `，子嗣文才 +4` : ""}）！`);
    }
    else if (a === "evt_hol_tut_humble") { p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.stats.lit = clamp(p.stats.lit + 2, 1, 100); addLog("player", "【清茶請益不強求】備素茶拜見大儒得贈家訓墨寶（文才 +2、清譽 +6）。"); }
    else if (a === "evt_hol_grv_law") {
      if (success) {
        const caps = getMansionCaps();
        let fsNote = "";
        if ((state.fengshui || 0) < caps.maxFengshui) { state.fengshui = (state.fengshui || 0) + 1; fsNote = `、風水氣運免費升至 Lv.${state.fengshui}`; }
        state.resources.reputation += 55; p.officialMerit += 25;
        addLog("player", `【官契定界奪龍脈】呈出古契勝訴保住風水山坡（聲望 +55、政績 +25${fsNote}）！`);
      } else {
        const loss = Math.min(70, state.resources.silver); state.resources.silver -= loss; state.resources.reputation = Math.max(0, state.resources.reputation - 15);
        addLog("alert", `【山林訟案落敗】地界舊碑殘缺判歸鄰族，耗訟費 ${loss} 兩（聲望 -15）。`);
      }
    }
    else if (a === "evt_hol_grv_buy") {
      const caps = getMansionCaps();
      let fsNote = "";
      if ((state.fengshui || 0) < caps.maxFengshui) { state.fengshui = (state.fengshui || 0) + 1; fsNote = `、祖墳風水升至 Lv.${state.fengshui}`; }
      const fc = pick(state.clans.filter(c => c.id !== "clan_bandit")); if (fc) fc.relation = clamp(fc.relation + 10, -100, 100);
      state.resources.reputation += 40;
      addLog("player", `【重銀和平買斷山林】出銀 100 兩與鄰族和平讓渡龍脈坡地（聲望 +40${fsNote}${fc ? `、${fc.name}關係 +10` : ""}）！`);
    }
    else if (a === "evt_hol_grv_yield") {
      const fc = pick(state.clans.filter(c => c.id !== "clan_bandit")); if (fc) fc.relation = clamp(fc.relation + 15, -100, 100);
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100);
      addLog("player", `【謙讓睦鄰贏美名】主動相讓山坡化解兩族干戈（清譽 +8、定力 +6${fc ? `、${fc.name}關係 +15` : ""}）。`);
    }
    else if (a === "evt_hol_tea_sell") { state.resources.silver += 170; p.stats.com = clamp(p.stats.com + 3, 1, 100); state.resources.reputation += 40; addLog("player", "【明前茶王高價售罄】頭採極品貢茶遭京師豪商搶購一空，入銀 +170 兩、商才 +3、聲望 +40！"); }
    else if (a === "evt_hol_tea_gift") {
      const topFriends = state.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort || n.followed)).slice(0, 5);
      topFriends.forEach(n => { n.affinity = clamp(n.affinity + 8, -100, 100); });
      state.resources.reputation += 55; state.resources.affectionPts += 16; p.stats.art = clamp(p.stats.art + 2, 1, 100);
      addLog("romance", `【分贈頭採明前茶】將極品雨露新茶分贈知己與名流（聲望 +55、情意 +16、藝才 +2${topFriends.length ? `，${topFriends.length} 位親近人物好感各 +8` : ""}）！`);
    }
    else if (a === "evt_hol_tea_store") { p.health = clamp(p.health + 12, 1, 100); p.mood = clamp(p.mood + 16, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100); p.stats.lit = clamp(p.stats.lit + 2, 1, 100); addLog("player", "【府中品茗養神】珍藏明前茶王供闔府煮茶論詩（健康 +12、心情 +16、和睦 +10、文才 +2）！"); }
    else if (a === "evt_hol_ryb_poem") { p.stats.lit = clamp(p.stats.lit + 3, 1, 100); p.stats.art = clamp(p.stats.art + 3, 1, 100); state.resources.reputation += 75; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); addLog("player", "【御前中秋賦詩奪魁】一首佳作令天子拍案叫絕，名滿長安（文才 +3、藝才 +3、聲望 +75、清譽 +10）！"); }
    else if (a === "evt_hol_ryb_merit") { p.officialMerit += 60; p.militaryMerit += 35; state.resources.reputation += 60; p.gauges.influence = clamp(p.gauges.influence + 10, 0, 100); addLog("player", "【金殿論策獲聖眷】御前條陳安民興農良策深合帝心，政績 +60、軍功 +35、聲望 +60、權勢 +10！"); }
    else if (a === "evt_hol_ryb_blessing") { state.resources.silver += 160; p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100); p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 10); state.resources.reputation += 50; addLog("player", "【謙奏家風獲御賜】盛讚先祖遺訓與闔府和睦，獲賞宮錦庫銀 +160 兩、和睦 +12、忌憚 -10、聲望 +50！"); }
    else if (a === "evt_hol_hd_virtue") {
      if (success) {
        state.resources.reputation += 55; p.gauges.influence = clamp(p.gauges.influence + 8, 0, 100);
        const heirKid = state.children.find(c => c.id === state.heirId && c.alive) || state.children.find(c => c.alive);
        if (heirKid) ["lit", "mar", "com", "art", "sch"].forEach(k => { heirKid.stats[k] = clamp((heirKid.stats[k] || 30) + 2, 1, 100); });
        addLog("player", `【立賢服眾 · 宗祠公考】公考文武才略令諸位族老心悅誠服（聲望 +55、權勢 +8${heirKid ? `、世子「${heirKid.name}」諸才 +2` : ""}）！`);
      } else {
        p.gauges.harmony = clamp(p.gauges.harmony - 8, 0, 100); p.mood = clamp(p.mood - 6, 0, 100);
        addLog("alert", "【宗老猶存微詞】部分守舊族老仍執立嫡陳見，內宅微生波瀾（和睦 -8、心情 -6）。");
      }
    }
    else if (a === "evt_hol_hd_ritual") {
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); state.resources.reputation += 35;
      addLog("player", "【立序而不偏心】恪守宗法立嫡古禮並厚賞各房諸子，滿門和順（清譽 +10、和睦 +14、聲望 +35）！");
    }
    else if (a === "evt_hol_hd_brother") {
      const kids = state.children.filter(c => c.alive);
      kids.forEach(c => { c.stats.lit = clamp((c.stats.lit || 30) + 2, 1, 100); c.stats.sch = clamp((c.stats.sch || 30) + 1, 1, 100); });
      p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100);
      addLog("player", `【牌位前共誓兄友弟恭】召諸子於宗祠立誓同心興家（全體 ${kids.length} 名子嗣文才 +2、計謀 +1，和睦 +12、定力 +6）！`);
    }
    else if (a === "evt_hol_sa_audit") {
      if (success) {
        state.resources.silver += 150; state.resources.grain += 18; p.stats.com = clamp(p.stats.com + 2, 1, 100); state.resources.reputation += 40;
        addLog("player", "【突襲查倉破莊頭貪墨】親率護院封倉清查揪出私吞公產的貪奴，追回贓銀 +150 兩、糧草 +18 擔、商才 +2、聲望 +40！");
      } else {
        p.gauges.harmony = clamp(p.gauges.harmony - 6, 0, 100); p.mood = clamp(p.mood - 6, 0, 100);
        addLog("alert", "【莊頭早作手腳】刁滑莊頭提前轉移部分帳目未能全數起贓，府內人心微動（和睦 -6、心情 -6）。");
      }
    }
    else if (a === "evt_hol_sa_settle") {
      state.resources.silver += 105; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100);
      addLog("player", "【密室敲打追回虧空】不事張揚限期逼貪吏悄悄補繳虧空銀 +105 兩，保全世家體面（清譽 +6、計謀 +2）！");
    }
    else if (a === "evt_hol_sa_forgive") {
      const loss = Math.min(40, Math.floor(state.resources.silver)); state.resources.silver -= loss;
      p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100);
      addLog("player", `【寬仁示恩另設複帳】斥責留用舊僕並委親信複核月帳（和睦 +10、定力 +6，暫損公銀 -${loss} 兩）。`);
    }
    else if (a === "evt_hol_mv_extract") {
      state.resources.silver += 185; p.stats.com = clamp(p.stats.com + 2, 1, 100); state.resources.reputation += 35;
      addLog("player", "【富礦新脈搶售高價】加派巧匠搶採上等礦料分銷各郡，淨賺白銀 +185 兩、商才 +2、聲望 +35！");
    }
    else if (a === "evt_hol_mv_tribute") {
      p.officialMerit += 55; p.militaryMerit += 35; state.resources.reputation += 65; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 8);
      addLog("player", "【獻礦御覽大得聖心】精選頭等精鐵美玉進呈軍器監與內府，龍顏大悅（政績 +55、軍功 +35、聲望 +65、朝廷忌憚 -8）！");
    }
    else if (a === "evt_hol_mv_reward") {
      state.resources.silver += 85; state.resources.grain += 16; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); state.fief.morale = clamp((state.fief.morale || 65) + 8, 10, 100); state.resources.reputation += 45;
      addLog("player", "【厚賞礦工聚匠心】設酒肉犒賞山場礦工並加固坑道，四方巧匠慕名投奔（銀兩 +85、糧草 +16、清譽 +10、士氣 +8、聲望 +45）！");
    }
    else if (a === "evt_hol_bu_study") {
      const kids = state.children.filter(c => c.alive);
      kids.forEach(c => { c.stats.lit = clamp((c.stats.lit || 30) + 3, 1, 100); c.stats.sch = clamp((c.stats.sch || 30) + 2, 1, 100); });
      state.resources.reputation += 45; p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100);
      addLog("player", `【夜雨燈下點評諸子策論】親授政商心得激勵後輩同窗共勉（全體 ${kids.length} 名子嗣文才 +3、計謀 +2，聲望 +45、和睦 +14）！`);
    }
    else if (a === "evt_hol_bu_trade") {
      const kids = state.children.filter(c => c.alive);
      kids.forEach(c => { c.stats.com = clamp((c.stats.com || 30) + 3, 1, 100); });
      state.resources.silver += 125; p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100);
      addLog("player", `【諸子協理商單獲利】放手讓族中子弟試理商隊實務反賺 +125 兩（全體 ${kids.length} 名子嗣商才 +3、和睦 +10）！`);
    }
    else if (a === "evt_hol_bu_feast") {
      const kids = state.children.filter(c => c.alive);
      kids.forEach(c => { c.stats.cha = clamp((c.stats.cha || 60) + 2, 1, 100); c.stats.art = clamp((c.stats.art || 30) + 2, 1, 100); });
      p.mood = clamp(p.mood + 18, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 16, 0, 100); p.stamina = clamp(p.stamina + 20, 0, 100);
      addLog("player", `【書齋熱羹享天倫】攜熱湯點心慰勞勤學諸子笑語至夜深（全體 ${kids.length} 名子嗣魅力 +2、藝才 +2，家主心情 +18、和睦 +16、體力 +20）！`);
    }
    else if (a === "evt_hol_cs_feast") {
      state.resources.reputation += 60; p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.mood = clamp(p.mood + 16, 0, 100); state.fief.morale = clamp((state.fief.morale || 65) + 8, 10, 100);
      addLog("player", "【家風清穆 · 闔府同慶】設闔府家宴犒賞親族、門客與忠僕，上下齊心絕無內耗（聲望 +60、和睦 +12、清譽 +10、心情 +16、士氣 +8）！");
    }
    else if (a === "evt_hol_cs_record") {
      state.resources.reputation += 75; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); p.officialMerit += 30; p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100);
      addLog("player", "【義門清風傳九州】將府內齊心興業賢行載入宗族實錄，清流名門交口稱譽（聲望 +75、清譽 +12、政績 +30、定力 +6）！");
    }
    else if (a === "evt_hol_cs_expand") {
      state.resources.silver += 165; state.resources.grain += 22; p.stats.com = clamp(p.stats.com + 2, 1, 100); p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100);
      addLog("player", "【眾志成城興商莊】採納族人與管事聯手獻上的節流增產良策，淨增白銀 +165 兩、糧草 +22 擔、商才 +2、和睦 +8！");
    }
    else if (a === "evt_hol_ma_shoot") {
      if (success) {
        p.stats.mar = clamp(p.stats.mar + 3, 1, 100); p.militaryMerit += 55; state.resources.reputation += 50; state.fief.morale = clamp((state.fief.morale || 65) + 10, 10, 100);
        addLog("player", "【校場三箭連穿靶心】於九州武舉預賽挽雕弓連中紅心，滿場喝彩震天（武藝 +3、軍功 +55、聲望 +50、私兵士氣 +10）！");
      } else {
        state.resources.reputation = Math.max(0, state.resources.reputation - 10); p.mood = clamp(p.mood - 5, 0, 100);
        addLog("alert", "【勁風偏矢】校場側風驟起末箭稍偏，略折幾分顏面（聲望 -10、心情 -5）。");
      }
    }
    else if (a === "evt_hol_ma_duel") {
      if (success) {
        p.stats.mar = clamp(p.stats.mar + 2, 1, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.militaryMerit += 40;
        const mPool = state.npcs.filter(n => n.alive && !n.met && !n.marriedToChildId && !n.isPriorGenElder && n.clanId !== "clan_bandit" && (n.stats.mar >= 65 || n.occId === "occ_official"));
        const mNpc = mPool.length ? pick(mPool) : null;
        if (mNpc) { mNpc.met = true; if (mNpc.relation === "陌生") mNpc.relation = "武科同袍"; mNpc.affinity = clamp(mNpc.affinity + 18, -100, 100); }
        addLog("player", `【校場以武會友】切磋兵法槍術大勝對手（武藝 +2、計謀 +2、軍功 +40${mNpc ? `，結識武門英才「${mNpc.name}」好感 +18` : ""}）！`, mNpc ? [mNpc.name] : []);
      } else {
        p.health = clamp(p.health - 8, 8, 100); p.stats.mar = clamp(p.stats.mar + 1, 1, 100);
        addLog("alert", "【切磋微傷】與校場猛士硬拚數合略受皮外擦傷（健康 -8、武藝 +1）。");
      }
    }
    else if (a === "evt_hol_ma_sponsor") {
      state.resources.reputation += 55; p.militaryMerit += 45; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); state.fief.morale = clamp((state.fief.morale || 65) + 10, 10, 100);
      addLog("player", "【捐設武舉演武彩頭】耗銀 70 兩犒賞寒門武士，軍鎮上下同聲稱謝（聲望 +55、軍功 +45、清譽 +6、士氣 +10）！");
    }
    else if (a === "evt_hol_re_persuade" || a === "evt_hol_re_ambush" || a === "evt_hol_re_report") {
      const rebelPref = state.prefectures.find(pr => !pr.pacified && (pr.rebelPower || 0) > 0);
      if (a === "evt_hol_re_persuade") {
        if (success) {
          let pacMsg = "";
          if (rebelPref) {
            rebelPref.rebelPower = Math.max(0, (rebelPref.rebelPower || 0) - 14);
            if (rebelPref.rebelPower === 0) { rebelPref.pacified = true; rebelPref.status = "朝廷治下"; state.rebelSurrenders = (state.rebelSurrenders || 0) + 1; pacMsg = `，「${rebelPref.name}」更就此歸順朝廷！`; }
            else pacMsg = `，「${rebelPref.name}」叛力降至 ${rebelPref.rebelPower}`;
          }
          p.militaryMerit += 50; p.officialMerit += 35; p.stats.sch = clamp(p.stats.sch + 2, 1, 100); state.rebelOpsDone = (state.rebelOpsDone || 0) + 1;
          addLog("player", `【離間叛營建功】遣辯士分化亂軍軍心（軍功 +50、政績 +35、計謀 +2${pacMsg}）！`);
        } else {
          state.resources.reputation = Math.max(0, state.resources.reputation - 12); p.mood = clamp(p.mood - 6, 0, 100);
          addLog("alert", "【密使生疑談崩】亂軍頭目出爾反爾洩露接洽消息，略損聲望 -12。");
        }
      } else if (a === "evt_hol_re_ambush") {
        if (success) {
          let pacMsg = "";
          if (rebelPref) {
            rebelPref.rebelPower = Math.max(0, (rebelPref.rebelPower || 0) - 18);
            if (rebelPref.rebelPower === 0) { rebelPref.pacified = true; rebelPref.status = "朝廷治下"; pacMsg = `，「${rebelPref.name}」群龍無首就此平定！`; }
            else pacMsg = `，「${rebelPref.name}」叛力重挫至 ${rebelPref.rebelPower}`;
          }
          p.militaryMerit += 65; state.resources.silver += 145;
          addLog("player", `【夜襲叛營斬首立威】將計就計破匪大獲全勝（軍功 +65、繳獲銀 +145 兩${pacMsg}）！`);
        } else {
          p.health = clamp(p.health - 12, 8, 100);
          addLog("alert", "【夜襲中伏負傷】匪眾早有戒備突圍時受了輕創（健康 -12）。");
        }
      } else {
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.officialMerit += 40; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 8); state.resources.reputation += 35;
        addLog("player", "【密呈叛信明孤忠】將密函原封呈報朝廷防範叛情，清望大增（清譽 +10、政績 +40、忌憚 -8、聲望 +35）！");
      }
    }
    else if (a === "evt_mar_ch_tea" || a === "evt_mar_ch_ledger" || a === "evt_mar_ch_gift") {
      const spListH = state.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort));
      const s1 = spListH[0] || null;
      const s2 = spListH[1] || null;
      const sNames = [s1, s2].filter(Boolean).map(x => x.name);
      if (a === "evt_mar_ch_tea") {
        if (s1) s1.affinity = clamp(s1.affinity + 16, -100, 100);
        if (s2) s2.affinity = clamp(s2.affinity + 16, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); state.resources.affectionPts += 16; p.mood = clamp(p.mood + 18, 0, 100);
        addLog("romance", `【後宅相得 · 花廳品茗】與${sNames.join("、") || "正側室"}同品明前新茶笑語清歡，滿院無半分醋隙（二人好感各 +16、和睦 +14、情意 +16、心情 +18）！`, sNames);
      } else if (a === "evt_mar_ch_ledger") {
        if (s1) s1.affinity = clamp(s1.affinity + 12, -100, 100);
        if (s2) s2.affinity = clamp(s2.affinity + 12, -100, 100);
        state.resources.silver += 135; p.stats.com = clamp(p.stats.com + 2, 1, 100); state.resources.reputation += 35; p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100);
        addLog("romance", `【正側室聯手理中饋】${sNames.join("、") || "正側室"}同心核帳節流省回白銀 +135 兩（商才 +2、二人好感各 +12、聲望 +35、和睦 +10）！`, sNames);
      } else {
        if (s1) s1.affinity = clamp(s1.affinity + 18, -100, 100);
        if (s2) s2.affinity = clamp(s2.affinity + 18, -100, 100);
        p.stats.art = clamp(p.stats.art + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100);
        addLog("romance", `【題贈琴瑟同心雙扇】親書雙扇回贈${sNames.join("、") || "正側室"}珍藏，傳為九州和睦美談（二人好感各 +18、藝才 +2、清譽 +8、和睦 +12）！`, sNames);
      }
    }
    else if (a === "evt_hol_cc_send" || a === "evt_hol_cc_guard" || a === "evt_hol_cc_study") {
      const aKid = state.children.find(c => c.alive && c.age >= 15) || state.children.find(c => c.alive);
      if (a === "evt_hol_cc_send") {
        if (success) {
          if (aKid) { aKid.stats.mar = clamp((aKid.stats.mar || 40) + 4, 1, 100); aKid.stats.sch = clamp((aKid.stats.sch || 40) + 2, 1, 100); aKid.campaignMerits = (aKid.campaignMerits || 0) + 1; }
          state.childCampaignsDone = (state.childCampaignsDone || 0) + 1;
          p.militaryMerit += 60; state.resources.reputation += 55; state.resources.silver += 125;
          addLog("player", `【子弟請纓建功】${aKid ? `「${aKid.name}」` : "族中俊彥"}赴邊鎮助剿流寇大捷歸來（武藝 +4、計謀 +2、軍功 +60、聲望 +55、賞銀 +125 兩）！`);
        } else {
          if (aKid) aKid.stats.mar = clamp((aKid.stats.mar || 40) + 2, 1, 100);
          p.gauges.harmony = clamp(p.gauges.harmony - 4, 0, 100); p.mood = clamp(p.mood - 5, 0, 100);
          addLog("alert", `【邊鎮小挫歸營】${aKid ? `「${aKid.name}」` : "子嗣"}前線遇伏略受皮外輕傷平安撤回（武藝 +2、和睦 -4）。`);
        }
      } else if (a === "evt_hol_cc_guard") {
        if (aKid) aKid.stats.mar = clamp((aKid.stats.mar || 40) + 2, 1, 100);
        state.fief.morale = clamp((state.fief.morale || 65) + 10, 10, 100); p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100); state.resources.reputation += 30;
        addLog("player", `【塢堡固守練兵】命${aKid ? `「${aKid.name}」` : "族中子弟"}統領家將巡防鄉里，塢堡固若金湯（武藝 +2、士氣 +10、和睦 +10、聲望 +30）！`);
      } else {
        if (aKid) { aKid.stats.lit = clamp((aKid.stats.lit || 40) + 3, 1, 100); aKid.stats.sch = clamp((aKid.stats.sch || 40) + 3, 1, 100); }
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100);
        addLog("player", `【先修韜略後圖大業】勸勉${aKid ? `「${aKid.name}」` : "子嗣"}先精研文武科舉與策論（文才 +3、計謀 +3、清譽 +6、定力 +6）！`);
      }
    }
    else if (a === "evt_hol_id_trade" || a === "evt_hol_id_gift" || a === "evt_hol_id_feast") {
      const inlawClan = state.clans.find(cl => cl.id !== "clan_bandit" && (state.children.some(c => c.alive && c.marriedClanId === cl.id) || state.npcs.some(n => n.alive && (n.isSpouse || n.isSideConsort) && n.clanId === cl.id)))
        || state.clans.find(cl => cl.id !== "clan_bandit");
      if (a === "evt_hol_id_trade") {
        state.resources.silver += 175; p.stats.com = clamp(p.stats.com + 2, 1, 100); state.resources.reputation += 45;
        if (inlawClan) inlawClan.relation = clamp(inlawClan.relation + 18, -100, 100);
        addLog("player", `【姻親聯運商道】與親家${inlawClan ? `「${inlawClan.name}」` : ""}合資分銷大賺白銀 +175 兩（商才 +2、聲望 +45${inlawClan ? "、親家關係 +18" : ""}）！`);
      } else if (a === "evt_hol_id_gift") {
        state.resources.silver += 115; state.resources.grain += 20; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100);
        if (inlawClan) inlawClan.relation = clamp(inlawClan.relation + 22, -100, 100);
        addLog("player", `【姻親回門厚禮】收受親家${inlawClan ? `「${inlawClan.name}」` : ""}回禮並回贈雅玩，百年世交更篤（白銀 +115、糧草 +20、清譽 +8${inlawClan ? "、親家關係 +22" : ""}）！`);
      } else {
        state.resources.reputation += 60; p.gauges.harmony = clamp(p.gauges.harmony + 16, 0, 100); p.mood = clamp(p.mood + 16, 0, 100); state.resources.affectionPts += 14;
        addLog("romance", "【兩姓同慶花廳雅宴】設宴款待姻親並與正側室子嗣同樂，滿堂喜氣洋洋（聲望 +60、和睦 +16、心情 +16、情意 +14）！");
      }
    }
    else if (a === "evt_hol_cn_virtue" || a === "evt_hol_cn_drill" || a === "evt_hol_cn_reward") {
      const kids = state.children.filter(c => c.alive);
      if (a === "evt_hol_cn_virtue") {
        kids.forEach(c => { c.stats.lit = clamp((c.stats.lit || 30) + 3, 1, 100); c.stats.sch = clamp((c.stats.sch || 30) + 2, 1, 100); });
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100);
        addLog("player", `【宗祠夜訓 · 文心明志】細述先祖創業不易啟迪諸子（全體 ${kids.length} 名子嗣文才 +3、計謀 +2，清譽 +10、和睦 +12）！`);
      } else if (a === "evt_hol_cn_drill") {
        kids.forEach(c => { c.stats.mar = clamp((c.stats.mar || 30) + 3, 1, 100); c.stats.com = clamp((c.stats.com || 30) + 2, 1, 100); });
        state.fief.morale = clamp((state.fief.morale || 65) + 8, 10, 100); p.gauges.composure = clamp(p.gauges.composure + 8, 0, 100);
        addLog("player", `【宗祠夜訓 · 塢堡巡防】攜諸子夜巡校場磨礪亂世膽略（全體 ${kids.length} 名子嗣武藝 +3、商才 +2，士氣 +8、定力 +8）！`);
      } else {
        kids.forEach(c => { c.affinity = clamp((c.affinity || 80) + 10, 0, 100); c.stats.cha = clamp((c.stats.cha || 60) + 2, 1, 100); });
        p.gauges.harmony = clamp(p.gauges.harmony + 16, 0, 100); p.mood = clamp(p.mood + 14, 0, 100);
        addLog("player", `【宗祠賜玉勉友愛】分賜先祖平安玉佩勉諸子同氣連枝（全體 ${kids.length} 名子嗣好感 +10、魅力 +2，和睦 +16、心情 +14）！`);
      }
    }
    else if (a === "evt_hol_eo_petition") {
      if (success) {
        p.officialMerit += 55; state.resources.reputation += 55; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 6);
        addLog("player", `【上表附議聖詔大得嘉許】撰疏盛讚「${getImperialEdict().name}」深合聖心（政績 +55、聲望 +55、朝廷忌憚 -6）！`);
      } else {
        p.stats.lit = clamp(p.stats.lit + 1, 1, 100);
        addLog("player", "【附議奏疏留中】疏文平穩未惹風波，執筆斟酌仍微增文才 +1。");
      }
    }
    else if (a === "evt_hol_eo_invest") {
      state.resources.silver += 185; p.stats.com = clamp(p.stats.com + 2, 1, 100); state.resources.reputation += 25;
      addLog("player", `【搶佔新詔行市先機】順應「${getImperialEdict().name}」低買高賣回籠白銀 +185 兩（淨賺 +105 兩、商才 +2、聲望 +25）！`);
    }
    else if (a === "evt_hol_eo_comply") {
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100);
      addLog("player", "【謹遵聖詔內修家業】不逐虛利踏實治家，清譽 +8、定力 +6、和睦 +10！");
    }
    else if (a === "evt_hol_ok_court") {
      p.officialMerit += 50; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 10); p.gauges.influence = clamp(p.gauges.influence + 8, 0, 100); state.resources.reputation += 45;
      addLog("player", "【族官述職密議朝局】與外放族親聯手疏通部司情報，政績 +50、朝廷忌憚 -10、權勢 +8、聲望 +45！");
    }
    else if (a === "evt_hol_ok_gift") {
      state.resources.silver += 165; state.resources.grain += 18; p.stats.com = clamp(p.stats.com + 2, 1, 100);
      addLog("player", "【收受外放族官厚禮土儀】合禮笑納俸餘土儀與商路批文（白銀 +165 兩、糧草 +18 擔、商才 +2）！");
    }
    else if (a === "evt_hol_ok_banquet") {
      p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); state.resources.reputation += 50;
      const kidsOk = state.children.filter(c => c.alive);
      kidsOk.forEach(c => { c.stats.lit = clamp((c.stats.lit || 30) + 2, 1, 100); c.stats.sch = clamp((c.stats.sch || 30) + 2, 1, 100); });
      addLog("player", `【宗祠接風家宴勉晚輩】全族子弟向在官族親請益（和睦 +14、清譽 +10、聲望 +50，${kidsOk.length} 位子嗣文才計謀各 +2）！`);
    }
    else if (a === "evt_hol_bt_treasury") {
      state.clanTreasury = (state.clanTreasury || 0) + 210; state.resources.reputation += 45; p.stats.com = clamp(p.stats.com + 2, 1, 100);
      addLog("player", `【別房歲貢入義莊公庫】外郡別房盈餘 210 兩全數納入族庫生息（族庫現存 ${state.clanTreasury} 兩、聲望 +45、商才 +2）！`);
    }
    else if (a === "evt_hol_bt_distribute") {
      state.resources.silver += 130; state.resources.grain += 25; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); state.resources.reputation += 60;
      addLog("player", "【外郡歲貢賑恤鄉里】現銀 +130 兩入公中、粗糧 +25 擔並廣布義糧（清譽 +12、聲望 +60）！");
    }
    else if (a === "evt_hol_bt_reward") {
      state.resources.silver += 95; p.gauges.harmony = clamp(p.gauges.harmony + 16, 0, 100); state.fief.morale = clamp((state.fief.morale || 65) + 10, 10, 100); p.mood = clamp(p.mood + 16, 0, 100);
      addLog("player", "【厚賞外郡別房主事】犒賞駐守外郡親族凝聚宗脈（實收銀 +95 兩、和睦 +16、士氣 +10、心情 +16）！");
    }
    else if (a === "evt_hol_mi_just") {
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.officialMerit += 55; state.resources.reputation += 55; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 8);
      let clueExtra = "";
      if (!state.revenge.resolved) { gainRevengeClue(1, "核查六部軍餉大案時翻出當年滅門案的關聯卷宗"); clueExtra = "，更順藤摸瓜查獲血仇線索 +1"; }
      addLog("player", `【六部秉公覆案】鐵面清查軍餉稅契弊端，博得滿朝清望（清譽 +10、政績 +55、聲望 +55、忌憚 -8${clueExtra}）！`);
    }
    else if (a === "evt_hol_mi_mediate") {
      state.resources.silver += 140; p.officialMerit += 25; p.gauges.cleanRep = clamp(p.gauges.cleanRep - 3, 0, 100);
      const medPool = state.clans.filter(c => c.id !== "clan_bandit");
      const medClan = medPool.length ? pick(medPool) : null;
      if (medClan) medClan.relation = clamp((medClan.relation || 0) + 12, -100, 100);
      addLog("player", `【六部居間折衝息事】圓滑周旋令涉案諸部補銀了結，獲致謝銀 +140 兩、政績 +25${medClan ? `、「${medClan.name}」關係 +12` : ""}（清譽 -3）。`);
    }
    else if (a === "evt_hol_mi_strike") {
      const enemyPool = state.clans.filter(c => c.id !== "clan_bandit" && !c.bloodPact).sort((x, y) => (x.relation || 0) - (y.relation || 0));
      const enemyClan = enemyPool[0] || null;
      if (enemyClan) { enemyClan.power = Math.max(5, (enemyClan.power || 50) - 10); enemyClan.relation = clamp((enemyClan.relation || 0) - 14, -100, 100); enforceClanAllianceConsistency(enemyClan); }
      p.gauges.influence = clamp((p.gauges.influence || 0) + 8, 0, 100); state.resources.silver += 100; p.gauges.cleanRep = clamp(p.gauges.cleanRep - 5, 0, 100); p.gauges.wanted = clamp((p.gauges.wanted || 0) + 6, 0, 100);
      addLog("alert", `【借案彈劾政敵】順勢聯名參劾${enemyClan ? `「${enemyClan.name}」（威勢 -10、關係 -14）` : "政敵"}，獲權勢 +8、白銀 +100 兩（清譽 -5、忌憚 +6）。`);
    }
    else if (a === "evt_hol_rh_eldest") {
      p.officialMerit += 50; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); state.resources.reputation += 65; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 6);
      const crownCl = state.clans.find(c => c.id === "clan_crown");
      if (crownCl) crownCl.relation = clamp((crownCl.relation || 0) + 15, -100, 100);
      state.royalHeirBacking = "heir_eldest";
      addLog("player", "【御前力諫立嫡定國本】力主立仁德嫡長皇子為儲，深得天子與清流嘉許（政績 +50、清譽 +10、聲望 +65、洛京宗室關係 +15、忌憚 -6）！");
    }
    else if (a === "evt_hol_rh_martial") {
      p.militaryMerit += 65; state.fief.morale = clamp((state.fief.morale || 65) + 10, 10, 100); p.gauges.influence = clamp((p.gauges.influence || 0) + 8, 0, 100); state.resources.silver += 120; p.gauges.wanted = clamp((p.gauges.wanted || 0) + 5, 0, 100);
      state.royalHeirBacking = "heir_martial";
      addLog("player", "【密挺英武皇子掌軍】暗通禁軍將帥押注強藩皇子，獲軍功 +65、私兵士氣 +10、權勢 +8、密賞白銀 +120 兩（忌憚 +5）。");
    }
    else if (a === "evt_hol_rh_neutral") {
      p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 10); p.gauges.composure = clamp((p.gauges.composure || 65) + 6, 0, 100); state.resources.reputation += 25; p.mood = clamp(p.mood + 8, 0, 100);
      addLog("player", "【恪守臣節不涉儲爭】婉拒兩派遊說明哲保身，化解朝廷猜忌 -10、定力 +6、聲望 +25、心情 +8。");
    }
    else if (a === "evt_hol_cd_arbitrate") {
      state.resources.silver += 150; p.stats.com = clamp(p.stats.com + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); state.resources.reputation += 45;
      const arbPool = state.clans.filter(c => c.id !== "clan_bandit");
      const arbClan = arbPool.length ? pick(arbPool) : null;
      if (arbClan) arbClan.relation = clamp((arbClan.relation || 0) + 10, -100, 100);
      addLog("player", `【秉公裁斷商隊契紛】墊銀擔保促成跨郡履約，收回雙倍酬謝 +150 兩（淨賺 +90 兩）、商才 +2、清譽 +8、聲望 +45${arbClan ? `、「${arbClan.name}」關係 +10` : ""}！`);
    }
    else if (a === "evt_hol_cd_buyout") {
      const highGoods = TRADE_GOODS.filter(g => g.basePrice >= 64);
      const chosenGood = pick(highGoods.length ? highGoods : TRADE_GOODS);
      state.inventory.goods[chosenGood.id] = (state.inventory.goods[chosenGood.id] || 0) + 3;
      p.stats.com = clamp(p.stats.com + 2, 1, 100); state.resources.reputation += 20;
      addLog("player", `【低價收購滯留特產】以 110 兩吃下三${chosenGood.unit}「${chosenGood.name}」入庫（商才 +2、聲望 +20），可跨郡運往緊俏地高拋套利！`);
    }
    else if (a === "evt_hol_cd_decline") {
      p.gauges.composure = clamp((p.gauges.composure || 65) + 5, 0, 100); p.stamina = clamp(p.stamina + 10, 0, 100); p.mood = clamp(p.mood + 5, 0, 100);
      addLog("player", "【閉門檢點自家帳冊】不涉市井商紛，穩守門庭（定力 +5、體力 +10、心情 +5）。");
    }
    else if (a === "evt_hol_rpc_defend") {
      const crownCl = state.clans.find(c => c.id === "clan_crown");
      if (success) {
        p.militaryMerit += 95; state.resources.reputation += 90; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 12);
        if (crownCl) crownCl.relation = clamp((crownCl.relation || 0) + 25, -100, 100);
        state.dragonMeritsDone = (state.dragonMeritsDone || 0) + 1;
        addLog("player", "【保駕勤王 · 擊退逼宮藩軍】率領族中精銳馳援洛京力挫叛藩，獲聖上褒獎（軍功 +95、聲望 +90、清譽 +10、洛京宗室關係 +25、忌憚 -12，立下從龍定策之功）！");
      } else {
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); state.resources.reputation += 35;
        if ((state.fief.troops || 0) > 10) state.fief.troops = Math.max(0, state.fief.troops - 10);
        addLog("alert", "【勤王苦戰】馳援途中遭藩軍阻截折損些許部曲，仍以忠義博得清譽 +6、聲望 +35。");
      }
    }
    else if (a === "evt_hol_rpc_back") {
      if (success) {
        state.dynastyIndex = ((state.dynastyIndex || 0) + 1) % DYNASTY_ERAS.length;
        const newEra = getDynastyEra();
        state.resources.silver += 280; p.militaryMerit += 90; p.gauges.influence = clamp((p.gauges.influence || 0) + 14, 0, 100);
        state.dragonMeritsDone = (state.dragonMeritsDone || 0) + 1;
        addLog("player", `【從龍改朝 · 迎立新主（${newEra.name}）】助強藩入京登極改元！獲新朝重賞白銀 +280 兩、軍功 +90、權勢 +14，躍居開國勳貴之列！`);
        resolveDynastyTransition(newEra);
      } else {
        p.gauges.wanted = clamp((p.gauges.wanted || 0) + 18, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 10, 0, 100);
        addLog("alert", "【從龍謀洩反噬】強藩逼宮敗退，密書險些外洩引朝廷震怒（朝廷忌憚 +18、清譽 -10）！");
      }
    }
    else if (a === "evt_hol_rpc_fortify") {
      p.gauges.composure = clamp((p.gauges.composure || 65) + 8, 0, 100); state.fief.morale = clamp((state.fief.morale || 65) + 8, 10, 100); state.resources.grain += 15;
      addLog("player", "【閉堡保境 · 靜觀鼎革】任由洛京烽煙四起，我族高築塢堡、屯糧固守（定力 +8、士氣 +8、存糧 +15 擔）。");
    }
    else if (a === "evt_hol_ch_praise") {
      const heroKid = state.children.find(c => c.alive && c.age >= 12) || state.children.find(c => c.alive);
      if (heroKid) { heroKid.stats.mar = clamp((heroKid.stats.mar || 40) + 3, 1, 100); heroKid.stats.cha = clamp((heroKid.stats.cha || 60) + 2, 1, 100); heroKid.affinity = clamp((heroKid.affinity || 80) + 12, 0, 100); }
      state.resources.reputation += 60; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100);
      addLog("player", `【宗祠嘉勉行俠子嗣】公開嘉許「${heroKid ? heroKid.name : "族嗣"}」仗義救困之舉（武藝 +3、魅力 +2、親情 +12，全族聲望 +60、清譽 +10）！`);
    }
    else if (a === "evt_hol_ch_recruit") {
      const heroKid = state.children.find(c => c.alive && c.age >= 12) || state.children.find(c => c.alive);
      if (heroKid) heroKid.stats.com = clamp((heroKid.stats.com || 40) + 3, 1, 100);
      state.resources.silver += 135;
      const metHero = meetByFilter(n => n.clanId !== "clan_bandit", 16);
      addLog("romance", `【義舉結緣商旅才俊】獲救商旅登門奉上謝銀 +135 兩${heroKid ? `（「${heroKid.name}」商才 +3）` : ""}${metHero ? `，並引薦名士「${metHero.name}」相識（好感 +16）` : ""}！`, metHero ? [metHero.name] : []);
    }
    else if (a === "evt_hol_ch_caution") {
      const heroKid = state.children.find(c => c.alive && c.age >= 12) || state.children.find(c => c.alive);
      if (heroKid) { heroKid.stats.sch = clamp((heroKid.stats.sch || 40) + 3, 1, 100); heroKid.stats.lit = clamp((heroKid.stats.lit || 40) + 2, 1, 100); }
      p.gauges.composure = clamp((p.gauges.composure || 65) + 6, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100);
      addLog("player", `【溫言囑護俠義子嗣】賜配貼身護衛並勉勵「${heroKid ? heroKid.name : "族嗣"}」智勇雙全（計謀 +3、文才 +2、定力 +6、和睦 +10）！`);
    }
    else if (a === "evt_hol_gb_dividend") {
      const boomCash = 110 + state.shops.length * 35 + state.farms.length * 30;
      state.resources.silver += boomCash; p.stats.com = clamp(p.stats.com + 2, 1, 100);
      addLog("player", `【百業旺市分紅入庫】即時提領商鋪農莊旺季紅利 +${boomCash} 兩、商才 +2！`);
    }
    else if (a === "evt_hol_gb_reinvest") {
      const upShop = state.shops.find(s => s.level < 5);
      const upFarm = state.farms.find(f => f.area < 10);
      state.resources.reputation += 45;
      if (upShop) {
        upShop.level += 1;
        addLog("player", `【旺市盈餘擴建商鋪】免工料將「${upShop.name}」原地擴建至 Lv.${upShop.level}、聲望 +45！`);
      } else if (upFarm) {
        upFarm.area += 1; upFarm.farmers = Math.min(upFarm.area * 10, upFarm.farmers + 4);
        if (upFarm.farmers >= 20 && !upFarm.hasSteward) upFarm.hasSteward = true;
        addLog("player", `【旺市盈餘擴墾莊園】免銀將「${upFarm.name}」擴墾至 ${upFarm.area} 頃並添佃 4 戶、聲望 +45！`);
      } else {
        state.resources.silver += 180;
        addLog("player", "【產業悉數滿階折紅】名下商鋪莊園皆已臻極致，旺市盈餘折銀 +180 兩、聲望 +45！");
      }
    }
    else if (a === "evt_hol_gb_feast") {
      state.resources.grain += 25; p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100);
      state.npcs.filter(n => n.alive && n.isRetainer).forEach(r => { r.affinity = clamp(r.affinity + 10, -100, 100); });
      addLog("player", "【開倉犒賞全府夥計與門客】共享大豐（粗糧 +25 擔、和睦 +14、清譽 +10，在世門客好感各 +10）！");
    }
    else if (a === "evt_hol_sa_reform") {
      state.resources.silver += 165; p.stats.com = clamp(p.stats.com + 2, 1, 100); state.resources.reputation += 40;
      state.npcs.filter(n => n.alive && n.isRetainer).forEach(r => { r.affinity = clamp(r.affinity + 8, -100, 100); });
      addLog("player", "【商號聯號革新分紅】推行統一採辦新制成效斐然，回流白銀 +165 兩（淨賺 +90 兩）、商才 +2、聲望 +40，在世門客好感各 +8！");
    }
    else if (a === "evt_hol_sa_strict") {
      state.resources.silver += 120; p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.mood = clamp(p.mood - 4, 0, 100);
      addLog("player", "【鐵腕稽核追繳漏銀】逐筆清查商鋪舊帳追回 +120 兩、計謀 +2、清譽 +6（操勞微損心情 -4）。");
    }
    else if (a === "evt_hol_sa_steady") {
      state.resources.silver += 55; p.gauges.composure = clamp((p.gauges.composure || 65) + 6, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100);
      addLog("player", "【穩守商號舊制嘉勉掌櫃】結餘 +55 兩、定力 +6、後宅和睦 +8。");
    }
    else if (a === "evt_hol_as_host") {
      const aliveKidsAs = state.children.filter(c => c.alive);
      aliveKidsAs.forEach(c => { c.stats.lit = clamp((c.stats.lit || 30) + 3, 1, 100); c.stats.art = clamp((c.stats.art || 30) + 2, 1, 100); });
      (state.clanDisciples || []).forEach(d => { d.studyMonths = (d.studyMonths || 0) + 2; });
      state.resources.reputation += 65; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100);
      addLog("player", `【私塾歲試匯演驚艷名儒】${aliveKidsAs.length} 位族嗣文才 +3/藝才 +2、在學門生進度 +2、聲望 +65、清譽 +10！`);
    }
    else if (a === "evt_hol_as_banquet") {
      state.resources.reputation += 50; p.officialMerit += 35; p.stats.lit = clamp(p.stats.lit + 2, 1, 100);
      const schGuest = meetByFilter(n => n.occId === "occ_noble" || n.occId === "occ_official", 18);
      addLog("romance", `【蘭亭雅席結交文壇名儒】聲望 +50、政績 +35、文才 +2${schGuest ? `，並結識清流名士「${schGuest.name}」（好感 +18）` : ""}！`, schGuest ? [schGuest.name] : []);
    }
    else if (a === "evt_hol_as_humble") {
      p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100); p.mood = clamp(p.mood + 10, 0, 100);
      addLog("player", "【奉茶請益家學心得】與名儒靜談治學之道，文才 +2、計謀 +2、和睦 +10、心情 +10。");
    }
    else if (a === "evt_hol_bf_accept") {
      state.resources.silver += 150; state.resources.reputation += 65; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100);
      Object.values(state.branchLords || {}).forEach(cid => {
        const lc = state.children.find(x => x.id === cid && x.alive);
        if (lc) { lc.stats.cha = clamp((lc.stats.cha || 60) + 2, 1, 100); lc.stats.com = clamp((lc.stats.com || 40) + 2, 1, 100); }
      });
      addLog("player", "【外郡別房受贈德澤碑】收下商會厚禮 +150 兩、聲望 +65、清譽 +10，坐鎮房主魅力商才各 +2！");
    }
    else if (a === "evt_hol_bf_charity") {
      state.resources.grain += 32; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); state.resources.reputation += 75; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 6);
      addLog("player", "【別房賀禮悉折軍糧回運】進帳粗糧 +32 擔、清譽 +12、聲望 +75、朝廷忌憚 -6！");
    }
    else if (a === "evt_hol_bf_ally") {
      const nb = state.clans.filter(c => c.id !== "clan_bandit").slice().sort(() => Math.random() - 0.5).slice(0, 2);
      nb.forEach(cl => { cl.relation = clamp((cl.relation || 0) + 14, -100, 100); });
      state.resources.reputation += 50; state.resources.affectionPts += 12;
      addLog("player", `【外郡別房遍邀望族聯誼】與「${nb.map(x => x.name).join("、")}」關係各 +14、聲望 +50、情意 +12！`);
    }
    else if (a === "evt_hol_fh_treasury") {
      state.clanTreasury = (state.clanTreasury || 0) + 220; state.resources.reputation += 50; p.stats.com = clamp(p.stats.com + 2, 1, 100);
      addLog("player", `【封邑秋收羨餘入族庫】義莊族庫實增 +220 兩（現存 ${state.clanTreasury} 兩）、聲望 +50、商才 +2！`);
    }
    else if (a === "evt_hol_fh_granary") {
      state.resources.grain += 35; state.fief.morale = clamp((state.fief.morale || 65) + 12, 10, 100); p.militaryMerit += 45;
      addLog("player", "【封邑秋糧入倉犒軍】精糧 +35 擔、私兵士氣 +12、軍功 +45！");
    }
    else if (a === "evt_hol_fh_remit") {
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); state.resources.reputation += 80; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 8); p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100);
      addLog("player", "【封邑減免雜稅頌仁德】清譽 +12、聲望 +80、朝廷忌憚 -8、後宅和睦 +8！");
    }
    else if (a === "evt_hol_cc_accept") {
      const targetKid = state.children.find(c => c.alive && c.age >= 16 && (!c.spouseName || c.spouseWidowed));
      const goodClans = state.clans.filter(cl => cl.id !== "clan_bandit" && (cl.relation || 0) >= -15);
      const chosenCl = goodClans.length ? pick(goodClans) : null;
      if (targetKid && chosenCl) {
        // Cover marriage fee so player marries the child for free and nets +110 silver gift + standard dowry
        state.resources.silver += 150;
        const okM = arrangeChildMarriage(targetKid.id, chosenCl.id);
        if (okM) {
          state.resources.silver += 110;
          state.resources.reputation += 65;
          chosenCl.relation = clamp((chosenCl.relation || 0) + 10, -100, 100);
          addLog("romance", `【望族免聘提親 · 喜結連理】「${chosenCl.name}」敬奉賀銀 +110 兩迎娶「${targetKid.name}」締結高門親事，聲望 +65！`);
        } else {
          state.resources.silver = Math.max(0, state.resources.silver - 150);
          state.resources.silver += 110;
          state.resources.reputation += 45;
          addLog("player", "【望族登門致敬】雖暫未定親，仍收下厚禮 +110 兩、聲望 +45。");
        }
      } else {
        state.resources.silver += 110; state.resources.reputation += 50;
        addLog("player", "【望族媒官贈禮結好】收下登門厚禮 +110 兩、聲望 +50。");
      }
    }
    else if (a === "evt_hol_cc_test") {
      const targetKid = state.children.find(c => c.alive && c.age >= 16 && (!c.spouseName || c.spouseWidowed));
      if (success) {
        state.resources.silver += 140; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100);
        if (targetKid) { targetKid.stats.lit = clamp((targetKid.stats.lit || 40) + 3, 1, 100); targetKid.stats.sch = clamp((targetKid.stats.sch || 40) + 2, 1, 100); }
        addLog("player", "【當堂考校折服來親望族】敬師賀銀 +140 兩、清譽 +8，族嗣才學更添進益！");
      } else {
        state.resources.reputation += 20;
        addLog("player", "【考校平手禮貌送客】雙方以文會友結下善緣（聲望 +20）。");
      }
    }
    else if (a === "evt_hol_cc_polite") {
      const targetKid = state.children.find(c => c.alive && c.age >= 16 && (!c.spouseName || c.spouseWidowed));
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.gauges.composure = clamp((p.gauges.composure || 65) + 5, 0, 100);
      if (targetKid) { targetKid.stats.lit = clamp((targetKid.stats.lit || 40) + 2, 1, 100); targetKid.stats.sch = clamp((targetKid.stats.sch || 40) + 2, 1, 100); }
      addLog("player", "【婉辭求親勉勵功業】清譽 +6、定力 +5，族嗣文才計謀各 +2。");
    }
    else if (a === "evt_hol_gi_parade") {
      if (success) {
        const milGain = Math.round(90 * (getImperialEdict().milMeritMult || 1.0));
        p.militaryMerit += milGain; state.resources.reputation += 75; state.resources.silver += 160; state.fief.morale = clamp((state.fief.morale || 65) + 10, 10, 100);
        addLog("player", `【御前校閱軍陣大捷】兵部侍郎盛讚我族部曲軍容嚴整（軍功 +${milGain}、聲望 +75、賞銀 +160 兩、士氣 +10）！`);
      } else {
        p.militaryMerit += 25; state.fief.morale = clamp((state.fief.morale || 65) - 4, 10, 100);
        addLog("alert", "【校閱微有疏漏】陣型稍顯生疏，仍獲軍功 +25（士氣 -4）。");
      }
    }
    else if (a === "evt_hol_gi_banquet") {
      p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 10); p.officialMerit += 40; state.resources.reputation += 35;
      addLog("player", "【巡營酒宴圓滑過關】化解兵部猜忌 -10、政績 +40、聲望 +35！");
    }
    else if (a === "evt_hol_gi_humble") {
      p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 12); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.composure = clamp((p.gauges.composure || 65) + 6, 0, 100);
      addLog("player", "【斂芒示弱消除軍忌】僅呈守堡義勇名冊自保，朝廷忌憚 -12、清譽 +8、定力 +6。");
    }
    else if (a === "evt_hol_te_engrave") {
      state.resources.reputation += 75; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100); p.mood = clamp(p.mood + 10, 0, 100);
      addLog("player", "【宗祠重修玉牒入祀】焚香迎舊譜入宗祠昭明世代字輩，闔族凝聚力大增（聲望 +75、清譽 +10、後宅和睦 +8、心情 +10）！");
    }
    else if (a === "evt_hol_te_feast") {
      const goodCl = state.clans.filter(c => c.id !== "clan_bandit");
      const clHit = goodCl.length ? pick(goodCl) : null;
      if (clHit) clHit.relation = clamp((clHit.relation || 0) + 15, -100, 100);
      state.resources.reputation += 60; p.stats.com = clamp(p.stats.com + 2, 1, 100); state.resources.affectionPts += 14;
      addLog("player", `【宗親雅席重續舊世交】款待獻譜老宗親並憑舊名錄重連${clHit ? `「${clHit.name}」（關係 +15）` : "名門舊交"}，聲望 +60、商才 +2、情意 +14！`);
    }
    else if (a === "evt_hol_te_archive") {
      p.stats.lit = clamp(p.stats.lit + 3, 1, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); state.resources.reputation += 35;
      addLog("player", "【謄錄舊譜史料入藏書閣】細研先祖治家處世筆記，文才 +3、計謀 +2、清譽 +8、聲望 +35！");
    }
    else if (a === "evt_hol_dr_porridge") {
      if (state.resources.grain >= 20) {
        state.resources.grain -= 20;
        state.resources.reputation += 85; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); p.officialMerit += 40; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 8);
        addLog("player", "【開倉施粥賑濟流民】取倉糧 20 擔設棚施粥活民數百，滿城頌德（聲望 +85、清譽 +12、政績 +40、朝廷忌憚 -8）！");
      } else {
        state.resources.reputation += 25; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 4, 0, 100);
        addLog("player", "【存糧尚緊改施茶湯】雖存糧未滿 20 擔，仍傾力備辦薑茶乾糧接濟老弱（聲望 +25、清譽 +4）。");
      }
    }
    else if (a === "evt_hol_dr_hire") {
      if (state.farms.length) {
        const tf = state.farms[0];
        tf.farmers = Math.min(tf.area * 10, (tf.farmers || 0) + 3);
        state.resources.reputation += 40; p.stats.com = clamp(p.stats.com + 2, 1, 100);
        addLog("player", `【以工代賑充實莊園】雇請災民壯丁修葺「${tf.name}」並安置入莊（佃農 +3 人、商才 +2、聲望 +40）！`);
      } else {
        state.resources.grain += 18; state.resources.reputation += 40; p.stats.com = clamp(p.stats.com + 2, 1, 100);
        addLog("player", "【以工代賑修路儲糧】出資雇流民修繕商路並順勢購回粗糧 +18 擔、商才 +2、聲望 +40！");
      }
    }
    else if (a === "evt_hol_dr_guard") {
      p.gauges.composure = clamp((p.gauges.composure || 65) + 6, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 3, 0, 100);
      addLog("player", "【閉門戒備護守本族】增派護院嚴守大門安度流民潮（定力 +6，清譽微降 -3）。");
    }
    else if (a === "evt_hol_fr_generous") {
      state.children.filter(c => c.alive).forEach(c => { c.affinity = clamp((c.affinity || 80) + 10, 0, 100); });
      state.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort || n.isRetainer)).forEach(n => { n.affinity = clamp((n.affinity || 50) + 10, -100, 100); });
      p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); state.resources.reputation += 50; p.mood = clamp(p.mood + 12, 0, 100);
      addLog("player", "【歲末厚賞闔府同心】遍賞在世子嗣、門客與正側室錦緞紅封，上下感戴（全員好感/親情 +10、後宅和睦 +14、聲望 +50）！");
    }
    else if (a === "evt_hol_fr_merit") {
      state.children.filter(c => c.alive).forEach(c => { c.stats.lit = clamp((c.stats.lit || 40) + 2, 1, 100); c.stats.mar = clamp((c.stats.mar || 40) + 2, 1, 100); });
      state.npcs.filter(n => n.alive && n.isRetainer).forEach(n => { n.affinity = clamp((n.affinity || 50) + 8, -100, 100); });
      state.resources.reputation += 40; p.officialMerit += 20;
      addLog("player", "【歲末論功獎掖才俊】以典籍兵法嘉勉子弟與門客，在世子嗣文武各 +2、門客好感 +8、聲望 +40、政績 +20！");
    }
    else if (a === "evt_hol_fr_frugal") {
      state.resources.silver += 50; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.composure = clamp((p.gauges.composure || 65) + 6, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 6, 0, 100);
      addLog("player", "【親書家訓倡導勤儉】手書勉語頒發闔府並節省公銀 +50 兩歸庫，清譽 +8、定力 +6、和睦 +6！");
    }
    // 10 Balanced Sensual & Desire Events (30 unique action handlers)
    else if (a.startsWith("evt_des_")) {
      const eligibleRom = state.npcs.filter(n => n.alive && n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩").sort((x, y) => y.affinity - x.affinity);
      const spList = state.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort));
      const dTarget = (state.modeId === "pure_love" && spList[0]) ? spList[0] : (spList[0] || eligibleRom[0] || null);
      const dSecond = spList[1] || eligibleRom.find(n => dTarget && n.id !== dTarget.id) || null;
      const tName = dTarget ? dTarget.name : "心上人";
      const sName = dSecond ? dSecond.name : "紅塵知己";
      const anyPreg = !!(p.pregnancy || (dTarget && dTarget.pregnancy));

      if (a === "evt_des_inc_yield") {
        if (dTarget && !dTarget.isSpouse && !dTarget.isSideConsort && dTarget.affinity < 50) p.gauges.cleanRep = clamp(p.gauges.cleanRep - 4, 0, 100);
        if (dTarget) {
          triggerEventIntimacy(dTarget, "aphrodisiac", {
            usedAphrodisiac: !anyPreg,
            titlePrefix: anyPreg ? "【暗香輕憐 · 孕期溫存】" : "【暗香迷魂 · 醉春纏綿】",
            extraAff: 10,
            extraSyn: 2,
            extraDesire: 8,
            extraLust: 18,
            extraAffPts: 6
          });
        } else {
          p.gauges.lust = clamp((p.gauges.lust || 10) + 18, 0, 100); p.mood = clamp(p.mood + 14, 0, 100); state.resources.affectionPts += 14;
          addLog("romance", "【暗香迷魂纏綿】異域合歡香漫滿暖閣，春潮翻湧（春心 +18、情意 +14）。");
        }
      } else if (a === "evt_des_inc_cold") {
        if (success) {
          if (dTarget) dTarget.affinity = clamp(dTarget.affinity + 14, -100, 100);
          p.gauges.composure = clamp(p.gauges.composure + 8, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100); p.gauges.lust = clamp((p.gauges.lust || 10) - 10, 0, 100);
          addLog("romance", `【冷泉克己解香】你憑驚人定力扶著「${tName}」推窗引風並浸冷泉散去藥性，贏得由衷敬重（好感 +14、定力 +8、清譽 +8、和睦 +8）！`, dTarget ? [tName] : []);
        } else {
          if (dTarget) dTarget.affinity = clamp(dTarget.affinity + 8, -100, 100);
          p.health = clamp(p.health - 8, 8, 100); p.stamina = clamp(p.stamina - 15, 0, 100);
          addLog("alert", `【寒氣入體略損】強壓藥火共吹夜風受了微寒（健康 -8、體力 -15），所幸護住「${tName}」安然無恙（好感 +8）。`, dTarget ? [tName] : []);
        }
      } else if (a === "evt_des_inc_purge") {
        if (dTarget) dTarget.affinity = clamp(dTarget.affinity + 12, -100, 100);
        p.health = clamp(p.health + 6, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100); p.gauges.lust = clamp((p.gauges.lust || 10) - 15, 0, 100);
        addLog("romance", `【清心湯穩妥驅香】延醫驅盡暖閣合歡香並共飲清心湯，「${tName}」感念你處事周全（好感 +12、健康 +6、清譽 +6、和睦 +8）。`, dTarget ? [tName] : []);
      } else if (a === "evt_des_drk_rescue") {
        if (success) {
          if (dTarget) { dTarget.affinity = clamp(dTarget.affinity + 26, -100, 100); dTarget.desire = clamp((dTarget.desire || 0) + 16, 0, 100); }
          p.gauges.lust = clamp((p.gauges.lust || 10) + 14, 0, 100); state.resources.reputation += 40; p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100);
          addLog("romance", `【竹影護美人歸閣】你寒聲斥退輕薄狂徒，將醉意迷離、雙頰緋紅的「${tName}」打橫擁入懷中護送回閣，一路耳鬢廝磨情動難抑（好感 +26、情動 +16、春心 +14、聲望 +40）！`, dTarget ? [tName] : []);
        } else {
          if (dTarget) dTarget.affinity = clamp(dTarget.affinity + 14, -100, 100);
          p.health = clamp(p.health - 10, 8, 100); state.resources.reputation += 10;
          addLog("alert", `【奪人交手擦傷】與醉酒紈絝護衛推搡時擦傷臂膀（健康 -10），終將「${tName}」平安奪回（好感 +14、聲望 +10）。`, dTarget ? [tName] : []);
        }
      } else if (a === "evt_des_drk_fend") {
        if (dTarget) { dTarget.affinity = clamp(dTarget.affinity + 20, -100, 100); dTarget.desire = clamp((dTarget.desire || 0) + 12, 0, 100); }
        p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100); state.resources.reputation += 25; p.gauges.lust = clamp((p.gauges.lust || 10) + 10, 0, 100);
        addLog("romance", `【護院封園嚴懲登徒】重銀調護院嚴辦輕薄狂徒，乘軟輿護送微醺「${tName}」安眠（好感 +20、和睦 +12、聲望 +25、春心 +10）！`, dTarget ? [tName] : []);
      } else if (a === "evt_des_drk_guard") {
        if (dTarget) dTarget.affinity = clamp(dTarget.affinity - 8, -100, 100);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.mood = clamp(p.mood - 6, 0, 100);
        addLog("romance", `【避嫌遣僕解圍】派僕役送走狂徒並扶「${tName}」回院，雖守住清譽（+8、定力 +6），對方醒後卻覺你過分疏離（好感 -8）。`, dTarget ? [tName] : []);
      } else if (a === "evt_des_jel_coax") {
        if (success) {
          if (dTarget) { dTarget.affinity = clamp(dTarget.affinity + 14, -100, 100); dTarget.desire = clamp((dTarget.desire || 0) + 14, 0, 100); }
          if (dSecond) { dSecond.affinity = clamp(dSecond.affinity + 14, -100, 100); dSecond.desire = clamp((dSecond.desire || 0) + 14, 0, 100); }
          p.gauges.harmony = clamp(p.gauges.harmony + 16, 0, 100); p.gauges.lust = clamp((p.gauges.lust || 10) + 14, 0, 100); state.resources.affectionPts += 12;
          addLog("romance", `【巧言溫吻平醋海】你一手一個輕吻安撫「${tName}」與「${sName}」，定下分宵專寵之約，兩人紅著耳根化醋為甜（二人好感各 +14、和睦 +16、春心 +14、情意 +12）！`, [tName, sName]);
        } else {
          if (dTarget) dTarget.affinity = clamp(dTarget.affinity - 6, -100, 100);
          if (dSecond) dSecond.affinity = clamp(dSecond.affinity - 6, -100, 100);
          p.gauges.harmony = clamp(p.gauges.harmony - 14, 0, 100); p.mood = clamp(p.mood - 8, 0, 100);
          addLog("alert", `【醋海掀浪難平】安撫失衡反令「${tName}」與「${sName}」各自拂袖而去（和睦 -14、二人好感各 -6、心情 -8）。`, [tName, sName]);
        }
      } else if (a === "evt_des_jel_both") {
        if (dTarget) { dTarget.affinity = clamp(dTarget.affinity + 16, -100, 100); dTarget.desire = clamp((dTarget.desire || 0) + 20, 0, 100); }
        if (dSecond) { dSecond.affinity = clamp(dSecond.affinity + 16, -100, 100); dSecond.desire = clamp((dSecond.desire || 0) + 20, 0, 100); }
        p.gauges.lust = clamp((p.gauges.lust || 10) + 22, 0, 100); p.mood = clamp(p.mood + 18, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100); state.resources.affectionPts += 16; p.gauges.cleanRep = clamp(p.gauges.cleanRep - 4, 0, 100);
        addLog("romance", `【紅帳雙席戲春宵】暖酒沉香間笑留「${tName}」與「${sName}」徹夜把酒調情，帳中軟語連連春色無邊（二人好感各 +16、情動 +20、春心 +22、情意 +16、清譽 -4）！`, [tName, sName]);
      } else if (a === "evt_des_jel_fair") {
        if (dTarget) dTarget.affinity = clamp(dTarget.affinity - 8, -100, 100);
        if (dSecond) dSecond.affinity = clamp(dSecond.affinity - 8, -100, 100);
        p.gauges.composure = clamp(p.gauges.composure + 8, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony - 10, 0, 100); p.gauges.lust = clamp((p.gauges.lust || 10) - 12, 0, 100);
        addLog("romance", `【獨宿書齋正內規】請「${tName}」與「${sName}」各自回院靜心（定力 +8、清譽 +8），二人略感委屈（好感各 -8、和睦 -10）。`, [tName, sName]);
      } else if (a === "evt_des_spr_join") {
        if (success) {
          if (dTarget) { dTarget.affinity = clamp(dTarget.affinity + 22, -100, 100); dTarget.synergy = clamp((dTarget.synergy || 0) + 10, 0, 100); dTarget.desire = clamp((dTarget.desire || 0) + 18, 0, 100); }
          p.gauges.lust = clamp((p.gauges.lust || 10) + 18, 0, 100); p.health = clamp(p.health + 6, 1, 100); p.mood = clamp(p.mood + 14, 0, 100);
          addLog("romance", `【野泉霧暖共浴纏吻】借氤氳霧色寬衣步入白玉泉池，與「${tName}」水波相擁唇舌纏綿（好感 +22、默契 +10、情動 +18、春心 +18、健康 +6）！`, dTarget ? [tName] : []);
        } else {
          if (dTarget) dTarget.affinity = clamp(dTarget.affinity + 8, -100, 100);
          p.gauges.cleanRep = clamp(p.gauges.cleanRep - 4, 0, 100); p.gauges.lust = clamp((p.gauges.lust || 10) + 10, 0, 100);
          addLog("romance", `【霧池羞窘潑水】「${tName}」又羞又惱潑來一捧溫水將你趕出屏風外，眼尾卻藏著笑意（好感 +8、春心 +10、清譽 -4）。`, dTarget ? [tName] : []);
        }
      } else if (a === "evt_des_spr_tease") {
        if (dTarget) { dTarget.affinity = clamp(dTarget.affinity + 14, -100, 100); dTarget.desire = clamp((dTarget.desire || 0) + 14, 0, 100); }
        p.gauges.lust = clamp((p.gauges.lust || 10) + 12, 0, 100); p.stats.art = clamp(p.stats.art + 1, 1, 100); p.mood = clamp(p.mood + 10, 0, 100);
        addLog("romance", `【隔屏暖酒語撩撥】隔著水霧遞上溫酒錦袍與「${tName}」笑語試探，旖旎暗生（好感 +14、情動 +14、春心 +12、藝才 +1）！`, dTarget ? [tName] : []);
      } else if (a === "evt_des_spr_leave") {
        if (dTarget) dTarget.affinity = clamp(dTarget.affinity + 10, -100, 100);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 6, 0, 100);
        addLog("romance", `【君子守禮護湯泉】紅耳退避並親自守在院門免閒人誤闖，「${tName}」大為動容（清譽 +10、定力 +6、好感 +10、和睦 +6）。`, dTarget ? [tName] : []);
      } else if (a === "evt_des_rai_warm") {
        if (success) {
          if (dTarget) { dTarget.affinity = clamp(dTarget.affinity + 24, -100, 100); dTarget.synergy = clamp((dTarget.synergy || 0) + 12, 0, 100); dTarget.desire = clamp((dTarget.desire || 0) + 18, 0, 100); }
          p.gauges.lust = clamp((p.gauges.lust || 10) + 18, 0, 100); p.mood = clamp(p.mood + 16, 0, 100); state.resources.affectionPts += 12;
          addLog("romance", `【雨閣褪衣相擁取暖】暴雨敲窗，你與「${tName}」解去濕冷薄衣共披暖被相擁纏吻，體溫炙熱驅散滿室寒意（好感 +24、默契 +12、情動 +18、春心 +18、情意 +12）！`, dTarget ? [tName] : []);
        } else {
          if (dTarget) dTarget.affinity = clamp(dTarget.affinity + 10, -100, 100);
          p.gauges.lust = clamp((p.gauges.lust || 10) + 8, 0, 100); p.mood = clamp(p.mood + 6, 0, 100);
          addLog("romance", `【雨閣羞怯輕依】「${tName}」紅著臉輕輕按住你解衣的手，只願靠在肩頭聽雨低語（好感 +10、春心 +8、心情 +6）。`, dTarget ? [tName] : []);
        }
      } else if (a === "evt_des_rai_dry") {
        if (dTarget) { dTarget.affinity = clamp(dTarget.affinity + 16, -100, 100); dTarget.desire = clamp((dTarget.desire || 0) + 8, 0, 100); }
        p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100); p.health = clamp(p.health + 6, 1, 100); p.mood = clamp(p.mood + 10, 0, 100);
        addLog("romance", `【炭火絞髮訴衷腸】細心替「${tName}」擦乾濕髮披上外氅，對火長談至雨歇（好感 +16、和睦 +10、健康 +6、心情 +10）。`, dTarget ? [tName] : []);
      } else if (a === "evt_des_rai_tea") {
        if (dTarget) dTarget.affinity = clamp(dTarget.affinity + 10, -100, 100);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100);
        addLog("romance", `【雨夜薑茶清談】與「${tName}」隔案品薑茶論亂世局勢（清譽 +8、文才 +2、計謀 +2、好感 +10）。`, dTarget ? [tName] : []);
      } else if (a === "evt_des_pnt_pose") {
        if (success) {
          if (dTarget) { dTarget.affinity = clamp(dTarget.affinity + 24, -100, 100); dTarget.desire = clamp((dTarget.desire || 0) + 18, 0, 100); }
          p.stats.art = clamp(p.stats.art + 3, 1, 100); p.gauges.lust = clamp((p.gauges.lust || 10) + 16, 0, 100); state.resources.affectionPts += 14; p.mood = clamp(p.mood + 16, 0, 100);
          addLog("romance", `【硃砂點鎖骨索深吻】狼毫滑過「${tName}」微燙鎖骨點落紅印，畫未成而人先吻入懷中，春意滿室（好感 +24、藝才 +3、情動 +18、春心 +16、情意 +14）！`, dTarget ? [tName] : []);
        } else {
          if (dTarget) dTarget.affinity = clamp(dTarget.affinity + 12, -100, 100);
          p.stats.art = clamp(p.stats.art + 2, 1, 100); p.gauges.lust = clamp((p.gauges.lust || 10) + 8, 0, 100);
          addLog("romance", `【墨漬染頰笑滿室】手一抖將墨點沾在「${tName}」鼻尖，兩人互拭墨痕笑鬧成一團（好感 +12、藝才 +2、春心 +8）。`, dTarget ? [tName] : []);
        }
      } else if (a === "evt_des_pnt_switch") {
        if (dTarget) { dTarget.affinity = clamp(dTarget.affinity + 20, -100, 100); dTarget.desire = clamp((dTarget.desire || 0) + 16, 0, 100); }
        p.gauges.allure = clamp(p.gauges.allure + 5, 0, 100); p.gauges.lust = clamp((p.gauges.lust || 10) + 14, 0, 100); p.mood = clamp(p.mood + 14, 0, 100);
        addLog("romance", `【反解羅衫邀卿寫真】你含笑斜倚軟榻任「${tName}」執筆描摹絕色異瞳與微露鎖骨，令對方筆尖微顫（好感 +20、艷名 +5、情動 +16、春心 +14）！`, dTarget ? [tName] : []);
      } else if (a === "evt_des_pnt_clothed") {
        if (dTarget) dTarget.affinity = clamp(dTarget.affinity + 12, -100, 100);
        p.stats.art = clamp(p.stats.art + 2, 1, 100); p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100);
        addLog("romance", `【清雅雙人品茗丹青】改繪衣冠齊整之雅集圖藏於書齋（藝才 +2、文才 +2、清譽 +8、好感 +12、和睦 +8）。`, dTarget ? [tName] : []);
      } else if (a === "evt_des_sec_bid") {
        const unowned = ITEM_CATALOG.filter(i => i.type === "relic" && !state.inventory.relics.includes(i.id));
        p.gauges.lust = clamp((p.gauges.lust || 10) + 12, 0, 100); p.mood = clamp(p.mood + 12, 0, 100);
        if (unowned.length) {
          const gotRelic = pick(unowned);
          state.inventory.relics.push(gotRelic.id);
          state.inventory.items.med_aphrodisiac = (state.inventory.items.med_aphrodisiac || 0) + 1;
          addLog("romance", `【暗標得紅塵秘器】於松竹閣密室拍下珍稀秘器「${gotRelic.name}」並附贈「合歡醉春散」1 份（春心 +12、心情 +12）！`);
        } else {
          state.inventory.items.med_aphrodisiac = (state.inventory.items.med_aphrodisiac || 0) + 2;
          state.inventory.items.med_fertility = (state.inventory.items.med_fertility || 0) + 1;
          state.resources.affectionPts += 20;
          addLog("romance", `【暗標收西域奇藥】紅塵秘器早已集齊，改以重銀拍下「合歡醉春散」2 份與「麒麟送子湯」1 份（情意 +20、春心 +12）！`);
        }
      } else if (a === "evt_des_sec_study") {
        if (success) {
          p.stats.art = clamp(p.stats.art + 2, 1, 100); p.stats.cha = clamp(p.stats.cha + 2, 1, 100); state.resources.affectionPts += 16; p.gauges.lust = clamp((p.gauges.lust || 10) + 14, 0, 100); p.mood = clamp(p.mood + 10, 0, 100);
          addLog("romance", "【暗閱房中秘術精進】默記孤本房中養生調情心法，風韻大增（藝才 +2、魅力 +2、情意 +16、春心 +14）！");
        } else {
          p.gauges.cleanRep = clamp(p.gauges.cleanRep - 5, 0, 100); p.gauges.lust = clamp((p.gauges.lust || 10) + 8, 0, 100);
          addLog("alert", "【翻閱秘圖遭識破】被席間紈絝認出打趣，微損清譽 -5（春心 +8）。");
        }
      } else if (a === "evt_des_sec_skip") {
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); state.resources.reputation += 20;
        addLog("player", "【清雅拂袖出風月】不染紅塵暗標，清流美名更盛（清譽 +8、定力 +6、聲望 +20）。");
      } else if (a === "evt_des_oil_deep") {
        if (dTarget) { dTarget.affinity = clamp(dTarget.affinity + 22, -100, 100); dTarget.synergy = clamp((dTarget.synergy || 0) + 10, 0, 100); dTarget.desire = clamp((dTarget.desire || 0) + 18, 0, 100); }
        p.gauges.lust = clamp((p.gauges.lust || 10) + 18, 0, 100); p.stamina = clamp(p.stamina + 18, 0, 100); p.mood = clamp(p.mood + 16, 0, 100); state.resources.affectionPts += 12;
        addLog("romance", `【沉香推油翻身纏吻】「${tName}」溫熱油掌揉開腰背疲憊，你順勢翻身將人拉入懷中熱吻調情（好感 +22、默契 +10、情動 +18、春心 +18、體力 +18、情意 +12）！`, dTarget ? [tName] : []);
      } else if (a === "evt_des_oil_return") {
        if (dTarget) { dTarget.affinity = clamp(dTarget.affinity + 24, -100, 100); dTarget.desire = clamp((dTarget.desire || 0) + 14, 0, 100); }
        p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); p.gauges.lust = clamp((p.gauges.lust || 10) + 14, 0, 100); p.health = clamp(p.health + 8, 1, 100); p.mood = clamp(p.mood + 14, 0, 100);
        addLog("romance", `【反客為主暖油互愛】笑按「${tName}」於軟榻親手塗抹沉香玉露油揉按腰肩，曖昧笑聲溢滿內室（好感 +24、和睦 +14、情動 +14、春心 +14、健康 +8）！`, dTarget ? [tName] : []);
      } else if (a === "evt_des_oil_nap") {
        if (dTarget) dTarget.affinity = clamp(dTarget.affinity + 16, -100, 100);
        p.health = clamp(p.health + 12, 1, 100); p.stamina = clamp(p.stamina + 28, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100);
        addLog("romance", `【沉香暖手安眠養神】在「${tName}」輕柔推拿下安心沉睡，元氣大復（健康 +12、體力 +28、好感 +16、和睦 +10）！`, dTarget ? [tName] : []);
      } else if (a === "evt_des_std_kiss") {
        if (dTarget) { dTarget.affinity = clamp(dTarget.affinity + 22, -100, 100); dTarget.desire = clamp((dTarget.desire || 0) + 18, 0, 100); }
        p.gauges.lust = clamp((p.gauges.lust || 10) + 16, 0, 100); state.resources.affectionPts += 14; p.mood = clamp(p.mood + 16, 0, 100);
        addLog("romance", `【書齋擱筆反扣深吻】墨花暈染宣紙，你反手扣住「${tName}」後頸仰頭纏吻至氣喘吁吁（好感 +22、情動 +18、春心 +16、情意 +14、心情 +16）！`, dTarget ? [tName] : []);
      } else if (a === "evt_des_std_desk") {
        if (dTarget) { dTarget.affinity = clamp(dTarget.affinity + 26, -100, 100); dTarget.synergy = clamp((dTarget.synergy || 0) + 12, 0, 100); dTarget.desire = clamp((dTarget.desire || 0) + 22, 0, 100); }
        p.gauges.lust = clamp((p.gauges.lust || 10) + 20, 0, 100); p.mood = clamp(p.mood + 18, 0, 100); p.stamina = clamp(p.stamina - 6, 0, 100);
        addLog("romance", `【書案壓腰耳鬢廝磨】揮袖掃開案頭帳冊將「${tName}」抱上黃花梨書案極盡撩撥溫存，滿室墨香化春潮（好感 +26、默契 +12、情動 +22、春心 +20、心情 +18）！`, dTarget ? [tName] : []);
      } else if (a === "evt_des_std_poem") {
        if (dTarget) dTarget.affinity = clamp(dTarget.affinity + 18, -100, 100);
        p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.stats.art = clamp(p.stats.art + 2, 1, 100); p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100); p.gauges.lust = clamp((p.gauges.lust || 10) + 10, 0, 100);
        addLog("romance", `【握腕同題纏綿艷詞】與「${tName}」案前共執狼毫寫下情詞珍藏（好感 +18、文才 +2、藝才 +2、和睦 +12、春心 +10）！`, dTarget ? [tName] : []);
      } else if (a === "evt_des_slk_wear") {
        if (dTarget) { dTarget.affinity = clamp(dTarget.affinity + 26, -100, 100); dTarget.synergy = clamp((dTarget.synergy || 0) + 14, 0, 100); dTarget.desire = clamp((dTarget.desire || 0) + 22, 0, 100); }
        p.gauges.lust = clamp((p.gauges.lust || 10) + 20, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); state.resources.affectionPts += 16; p.mood = clamp(p.mood + 18, 0, 100);
        addLog("romance", `【紅綾薄紗傾倒枕邊人】換上「${tName}」親贈的絳紅鮫綃寢衣倚入懷中，令伴侶目眩神迷、情濃如炙（好感 +26、默契 +14、情動 +22、春心 +20、和睦 +14、情意 +16）！`, dTarget ? [tName] : []);
      } else if (a === "evt_des_slk_tease") {
        if (dTarget) { dTarget.affinity = clamp(dTarget.affinity + 24, -100, 100); dTarget.synergy = clamp((dTarget.synergy || 0) + 12, 0, 100); dTarget.desire = clamp((dTarget.desire || 0) + 20, 0, 100); }
        p.gauges.lust = clamp((p.gauges.lust || 10) + 18, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 16, 0, 100); p.stats.cha = clamp(p.stats.cha + 2, 1, 100);
        addLog("romance", `【紅燭親繫紅綾金鈴】哄著耳根通紅的「${tName}」換上薄紗新衣與鎏金小鈴，燈下細賞溫存（好感 +24、默契 +12、情動 +20、春心 +18、和睦 +16、魅力 +2）！`, dTarget ? [tName] : []);
      } else if (a === "evt_des_slk_treasure") {
        if (dTarget) dTarget.affinity = clamp(dTarget.affinity + 20, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 18, 0, 100); p.health = clamp(p.health + 8, 1, 100); p.mood = clamp(p.mood + 16, 0, 100); state.resources.affectionPts += 12;
        addLog("romance", `【珍藏紅紗對酌蜜酒】吻謝「${tName}」一番心意並妥藏朱漆螺鈿匣中，對飲桂花蜜酒溫馨相擁（好感 +20、和睦 +18、健康 +8、心情 +16、情意 +12）！`, dTarget ? [tName] : []);
      }
    }
    // 10 Balanced Passion, Flirtation, Abduction-Crisis & Pre/Post-Marriage Events (30 unique action handlers)
    else if (a.startsWith("evt_pas_")) {
      const eligibleRom = state.npcs.filter(n => n.alive && n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩").sort((x, y) => y.affinity - x.affinity);
      const spList = state.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort));
      const pTarget = (state.modeId === "pure_love" && spList[0]) ? spList[0] : (spList[0] || eligibleRom[0] || null);
      const outTarget = (state.modeId === "pure_love" && spList[0]) ? null : (eligibleRom.find(n => !n.isSpouse && !n.isSideConsort) || null);
      const tName = pTarget ? pTarget.name : "心上人";
      const oName = outTarget ? outTarget.name : "紅塵知己";

      if (a === "evt_pas_abd_fight") {
        if (success) {
          p.stats.mar = clamp(p.stats.mar + 3, 1, 100); state.resources.reputation += 55; state.resources.silver += 140;
          if (!state.revenge.resolved && Math.random() < 0.45) gainRevengeClue(1, "荒道反殺企圖強擄的悍匪，自匪首身上搜出黑風寨暗記");
          else addLog("player", "【拔劍反殺破強擄】冷眸拔劍與護衛齊心斬退企圖強擄的悍匪，繳獲銀兩 +140、武藝 +3、聲望 +55！");
        } else {
          const loss = Math.min(50, state.resources.silver); state.resources.silver -= loss; p.health = clamp(p.health - 14, 8, 100);
          addLog("alert", `【血戰負傷脫圍】力拒強擄悍匪時遭刀鋒劃傷（健康 -14、散落銀兩 -${loss}），終衝出重圍平安回宅！`);
        }
      } else if (a === "evt_pas_abd_wit") {
        if (success) {
          p.stats.sch = clamp(p.stats.sch + 3, 1, 100); p.gauges.allure = clamp(p.gauges.allure + 4, 0, 100); state.resources.reputation += 45; p.gauges.lust = clamp((p.gauges.lust || 10) + 8, 0, 100);
          addLog("player", "【迷香金針反制匪首】巧施美人計誘匪首近身後驟然點穴迷倒脫身，智勇傳遍郡城（計謀 +3、艷名 +4、聲望 +45）！");
        } else {
          p.health = clamp(p.health - 10, 8, 100); p.stamina = clamp(p.stamina - 15, 0, 100);
          addLog("alert", "【險象環生脫身】金針偏鋒驚險躍下山坡逃脫強擄（健康 -10、體力 -15）。");
        }
      } else if (a === "evt_pas_abd_rescue") {
        const rescuer = spList[0] || eligibleRom[0] || null;
        if (rescuer) {
          rescuer.affinity = clamp(rescuer.affinity + 24, -100, 100); rescuer.desire = clamp((rescuer.desire || 0) + 16, 0, 100);
          p.gauges.lust = clamp((p.gauges.lust || 10) + 14, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100); state.resources.reputation += 25;
          addLog("romance", `【英雄救美 · 驚魂深擁】響箭才起，「${rescuer.name}」便快馬斬破匪陣將驚魂未定的你一把擁入懷中，吻去額間冷汗誓護周全（好感 +24、情動 +16、春心 +14、和睦 +10、聲望 +25）！`, [rescuer.name]);
        } else if ((state.escortLevel || 0) >= 1) {
          state.resources.reputation += 35; p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100);
          addLog("player", "【玄影暗衛神速護駕】貼身玄影暗衛自林梢現身瞬殺匪眾護主安返（聲望 +35、定力 +6）！");
        } else {
          const drop = Math.min(80, state.resources.silver); state.resources.silver -= drop; p.stamina = clamp(p.stamina - 15, 0, 100);
          addLog("alert", `【棄財設餌脫險】暗中撒落碎銀 ${drop} 兩引開山匪視線，趁隙疾奔脫身（體力 -15）。`);
        }
      } else if (a === "evt_pas_har_slap") {
        if (success) {
          state.resources.reputation += 45; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.allure = clamp(p.gauges.allure + 4, 0, 100); p.mood = clamp(p.mood + 12, 0, 100);
          addLog("player", "【長街掌摑登徒子】反手點穴抽得輕薄紈絝抱頭鼠竄，滿街百姓拍手叫好（聲望 +45、清譽 +8、艷名 +4、心情 +12）！");
        } else {
          p.health = clamp(p.health - 8, 8, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 12);
          addLog("alert", "【長街推搡受氣】遭紈絝家丁簇擁拉扯略受擦傷（健康 -8、聲望 -12），憤然脫身。");
        }
      } else if (a === "evt_pas_har_tease") {
        if (success) {
          state.resources.silver += 120; p.gauges.allure = clamp(p.gauges.allure + 6, 0, 100); p.gauges.lust = clamp((p.gauges.lust || 10) + 10, 0, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100);
          addLog("romance", "【眼波反撩榨銀賠罪】幾句軟語帶刺反將好色紈絝戲耍得神魂顛倒，奉上賠罪銀 +120 兩（艷名 +6、春心 +10、計謀 +2）！");
        } else {
          p.gauges.cleanRep = clamp(p.gauges.cleanRep - 6, 0, 100); p.mood = clamp(p.mood - 6, 0, 100);
          addLog("alert", "【長街閒話微起】言語周旋被好事者添油加醋傳為風流談資（清譽 -6、心情 -6）。");
        }
      } else if (a === "evt_pas_har_guard") {
        state.resources.reputation += 30; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100);
        addLog("player", "【巡街拿辦輕薄徒】花銀 60 兩召衙差押走調戲紈絝，世家威嚴盡顯（聲望 +30、清譽 +6、定力 +6）。");
      } else if (a === "evt_pas_frc_outwit") {
        if (success) {
          p.stats.sch = clamp(p.stats.sch + 3, 1, 100); p.gauges.influence = clamp(p.gauges.influence + 10, 0, 100); state.resources.reputation += 50; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 4);
          addLog("player", "【假宴反殺握把柄】佯醉套出權貴貪墨實據反將一軍，逼其賠罪開門恭送回府（計謀 +3、權勢 +10、聲望 +50）！");
        } else {
          p.stamina = clamp(p.stamina - 20, 0, 100); p.mood = clamp(p.mood - 10, 0, 100);
          addLog("alert", "【宴中僵持耗神】與倨傲權貴唇槍舌劍周旋半夜方得脫身（體力 -20、心情 -10）。");
        }
      } else if (a === "evt_pas_frc_threat") {
        if (success) {
          p.stats.mar = clamp(p.stats.mar + 2, 1, 100); p.gauges.composure = clamp(p.gauges.composure + 10, 0, 100); state.resources.reputation += 55;
          addLog("player", "【亮刃立誓懾權貴】寒刃出鞘震懾滿廳甲士，令逼婚權貴忌憚世家剛烈只得放行（武藝 +2、定力 +10、聲望 +55）！");
        } else {
          p.health = clamp(p.health - 12, 8, 100);
          addLog("alert", "【破窗突圍受創】強行闖門脫身時遭護衛棍棒所傷（健康 -12），幸未失守清白。");
        }
      } else if (a === "evt_pas_frc_bribe") {
        p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.stats.sch = clamp(p.stats.sch + 1, 1, 100);
        addLog("player", "【重銀買通管事脫席】暗擲 95 兩假傳急報抽身離宴，化險為夷（定力 +6、計謀 +1）。");
      } else if (a === "evt_pas_mrt_kiss") {
        if (spList[0]) { spList[0].affinity = clamp(spList[0].affinity + 26, -100, 100); spList[0].desire = clamp((spList[0].desire || 0) + 22, 0, 100); }
        p.gauges.lust = clamp((p.gauges.lust || 10) + 18, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 16, 0, 100); state.resources.reputation += 25;
        addLog("romance", `【當眾吻伴平醋火】你笑著吻落「${spList[0] ? spList[0].name : "伴侶"}」頰畔宣示主權令外客灰溜溜退場，回府後更遭伴侶抵門熱吻宣洩醋意（好感 +26、情動 +22、春心 +18、和睦 +16）！`, spList[0] ? [spList[0].name] : []);
      } else if (a === "evt_pas_mrt_duel") {
        if (success) {
          if (spList[0]) spList[0].affinity = clamp(spList[0].affinity + 22, -100, 100);
          state.resources.reputation += 45; p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100);
          addLog("romance", `【並肩斥退輕薄外客】與「${spList[0] ? spList[0].name : "伴侶"}」言辭犀利聯手反擊令調戲客顏面掃地（好感 +22、聲望 +45、和睦 +14）！`, spList[0] ? [spList[0].name] : []);
        } else {
          if (spList[0]) spList[0].affinity = clamp(spList[0].affinity + 10, -100, 100);
          state.resources.reputation = Math.max(0, state.resources.reputation - 10);
          addLog("romance", `【宴席口角護短】斥退外客略擾宴席雅興（聲望 -10），然「${spList[0] ? spList[0].name : "伴侶"}」欣慰你堅定護短（好感 +10）。`, spList[0] ? [spList[0].name] : []);
        }
      } else if (a === "evt_pas_mrt_calm") {
        if (spList[0]) spList[0].affinity = clamp(spList[0].affinity - 10, -100, 100);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 4, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony - 12, 0, 100);
        addLog("romance", `【息事寧人惹伴吃醋】你顧全賓主顏面未當場翻臉，「${spList[0] ? spList[0].name : "伴侶"}」回府一路冷臉吃飛醋（好感 -10、和睦 -12）。`, spList[0] ? [spList[0].name] : []);
      } else if (a === "evt_pas_prm_kiss") {
        if (success) {
          if (pTarget) { pTarget.affinity = clamp(pTarget.affinity + 26, -100, 100); pTarget.synergy = clamp((pTarget.synergy || 0) + 12, 0, 100); pTarget.desire = clamp((pTarget.desire || 0) + 22, 0, 100); }
          p.gauges.lust = clamp((p.gauges.lust || 10) + 20, 0, 100); state.resources.affectionPts += 16; p.gauges.cleanRep = clamp(p.gauges.cleanRep - 3, 0, 100);
          addLog("romance", `【秋獵錦帳偷嘗情潮】未婚暗夜雨聲敲帳，你主動環上「${tName}」脖頸沉溺深吻，呼吸滾燙難分（好感 +26、默契 +12、情動 +22、春心 +20、情意 +16）！`, pTarget ? [tName] : []);
        } else {
          if (pTarget) pTarget.affinity = clamp(pTarget.affinity + 12, -100, 100);
          p.gauges.lust = clamp((p.gauges.lust || 10) + 10, 0, 100);
          addLog("romance", `【帳中微羞淺吻即止】與「${tName}」唇瓣輕觸便被營外馬蹄驚散，心跳如擂（好感 +12、春心 +10）。`, pTarget ? [tName] : []);
        }
      } else if (a === "evt_pas_prm_tease") {
        if (pTarget) { pTarget.affinity = clamp(pTarget.affinity + 18, -100, 100); pTarget.desire = clamp((pTarget.desire || 0) + 18, 0, 100); }
        p.gauges.lust = clamp((p.gauges.lust || 10) + 12, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.gauges.allure = clamp(p.gauges.allure + 4, 0, 100);
        addLog("romance", `【欲擒故縱釣心魂】指尖抵唇笑約三書六禮，「${tName}」眼底暗火更熾（好感 +18、情動 +18、春心 +12、清譽 +6、艷名 +4）！`, pTarget ? [tName] : []);
      } else if (a === "evt_pas_prm_guard") {
        if (pTarget) pTarget.affinity = clamp(pTarget.affinity + 10, -100, 100);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 8, 0, 100);
        addLog("romance", `【守禮夜談敬重益深】與「${tName}」隔毯清談至黎明，守住婚前清白（清譽 +10、定力 +8、好感 +10）。`, pTarget ? [tName] : []);
      } else if (a === "evt_pas_aff_meet") {
        if (success) {
          if (outTarget) { outTarget.affinity = clamp(outTarget.affinity + 28, -100, 100); outTarget.desire = clamp((outTarget.desire || 0) + 24, 0, 100); }
          p.gauges.lust = clamp((p.gauges.lust || 10) + 22, 0, 100); state.resources.affectionPts += 18; p.mood = clamp(p.mood + 16, 0, 100);
          addLog("romance", `【紅牆暗閣偷香私會】避開府中眼線與「${oName}」潛赴竹閣抵死纏吻，禁忌刺激令人心跳欲裂（好感 +28、情動 +24、春心 +22、情意 +18）！`, outTarget ? [oName] : []);
        } else {
          if (outTarget) outTarget.affinity = clamp(outTarget.affinity + 14, -100, 100);
          p.gauges.harmony = clamp(p.gauges.harmony - 14, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 8, 0, 100); p.gauges.lust = clamp((p.gauges.lust || 10) + 14, 0, 100);
          addLog("alert", `【私會風聲走漏】暗閣會見「${oName}」遭侍從撞見，內宅醋波驟起（和睦 -14、清譽 -8，對方仍感動好感 +14）！`, outTarget ? [oName] : []);
        }
      } else if (a === "evt_pas_aff_flirt") {
        if (outTarget) { outTarget.affinity = clamp(outTarget.affinity + 16, -100, 100); outTarget.desire = clamp((outTarget.desire || 0) + 16, 0, 100); }
        p.gauges.lust = clamp((p.gauges.lust || 10) + 12, 0, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.gauges.allure = clamp(p.gauges.allure + 4, 0, 100);
        addLog("romance", `【香箋曖昧若即若離】覆以纏綿隱語吊住「${oName}」心魂卻不留把柄（好感 +16、情動 +16、春心 +12、計謀 +2、艷名 +4）！`, outTarget ? [oName] : []);
      } else if (a === "evt_pas_aff_refuse") {
        if (spList[0]) spList[0].affinity = clamp(spList[0].affinity + 12, -100, 100);
        if (outTarget) outTarget.affinity = clamp(outTarget.affinity - 8, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100);
        addLog("romance", `【焚箋守節溫茶伴侶】燒掉「${oName}」密箋歸院溫存陪伴枕邊人（和睦 +14、清譽 +10、伴侶好感 +12）。`, spList[0] ? [spList[0].name] : []);
      } else if (a === "evt_pas_win_stay") {
        if (success) {
          if (pTarget) { pTarget.affinity = clamp(pTarget.affinity + 24, -100, 100); pTarget.synergy = clamp((pTarget.synergy || 0) + 12, 0, 100); pTarget.desire = clamp((pTarget.desire || 0) + 20, 0, 100); }
          p.gauges.lust = clamp((p.gauges.lust || 10) + 20, 0, 100); p.mood = clamp(p.mood + 16, 0, 100);
          addLog("romance", `【畫舫軟榻反客為主】燈搖水蕩間將微醺「${tName}」按回錦榻纏吻解帶，風流無邊（好感 +24、默契 +12、情動 +20、春心 +20）！`, pTarget ? [tName] : []);
        } else {
          if (pTarget) pTarget.affinity = clamp(pTarget.affinity + 12, -100, 100);
          p.gauges.lust = clamp((p.gauges.lust || 10) + 10, 0, 100); p.stats.art = clamp(p.stats.art + 1, 1, 100);
          addLog("romance", `【畫舫搖晃醉笑鬧】江浪一晃酒盞翻落，與「${tName}」互拭酒漬相視大笑（好感 +12、春心 +10、藝才 +1）。`, pTarget ? [tName] : []);
        }
      } else if (a === "evt_pas_win_drink") {
        if (pTarget) { pTarget.affinity = clamp(pTarget.affinity + 20, -100, 100); pTarget.desire = clamp((pTarget.desire || 0) + 16, 0, 100); }
        p.stats.art = clamp(p.stats.art + 2, 1, 100); p.gauges.lust = clamp((p.gauges.lust || 10) + 14, 0, 100); state.resources.reputation += 20;
        addLog("romance", `【秦淮絲竹對酌耳鬢】擲銀包賞清音助興，與「${tName}」醉臥畫舫調笑盡歡（好感 +20、藝才 +2、情動 +16、春心 +14、聲望 +20）！`, pTarget ? [tName] : []);
      } else if (a === "evt_pas_win_depart") {
        if (pTarget) pTarget.affinity = clamp(pTarget.affinity + 10, -100, 100);
        p.gauges.allure = clamp(p.gauges.allure + 5, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100);
        addLog("romance", `【理帶登岸留餘韻】含笑拂袖離舟令「${tName}」悵然追望（艷名 +5、清譽 +8、定力 +6、好感 +10）。`, pTarget ? [tName] : []);
      } else if (a === "evt_pas_spm_embrace") {
        if (pTarget) { pTarget.affinity = clamp(pTarget.affinity + 24, -100, 100); pTarget.synergy = clamp((pTarget.synergy || 0) + 12, 0, 100); pTarget.desire = clamp((pTarget.desire || 0) + 20, 0, 100); }
        p.gauges.lust = clamp((p.gauges.lust || 10) + 20, 0, 100); p.health = clamp(p.health + 8, 1, 100); p.mood = clamp(p.mood + 16, 0, 100);
        addLog("romance", `【玉泉池壁濕熱深吻】一把撈起水下挑釁的「${tName}」抵在白玉池壁肆意吻遍，梅瓣隨水波蕩漾（好感 +24、默契 +12、情動 +20、春心 +20、健康 +8）！`, pTarget ? [tName] : []);
      } else if (a === "evt_pas_spm_tease") {
        if (pTarget) { pTarget.affinity = clamp(pTarget.affinity + 22, -100, 100); pTarget.desire = clamp((pTarget.desire || 0) + 18, 0, 100); }
        p.gauges.lust = clamp((p.gauges.lust || 10) + 16, 0, 100); state.resources.affectionPts += 14; p.mood = clamp(p.mood + 16, 0, 100);
        addLog("romance", `【水霧捉踝反手逗弄】扣住「${tName}」纖細腳踝細細摩挲至對方耳根滴血討饒（好感 +22、情動 +18、春心 +16、情意 +14）！`, pTarget ? [tName] : []);
      } else if (a === "evt_pas_spm_soak") {
        if (pTarget) pTarget.affinity = clamp(pTarget.affinity + 18, -100, 100);
        p.health = clamp(p.health + 12, 1, 100); p.stamina = clamp(p.stamina + 24, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100);
        addLog("romance", `【梅雪野泉對飲聽水】與「${tName}」倚池品暖酒舒緩疲憊（好感 +18、健康 +12、體力 +24、和睦 +10）！`, pTarget ? [tName] : []);
      } else if (a === "evt_pas_pmv_tie") {
        if (pTarget) { pTarget.affinity = clamp(pTarget.affinity + 26, -100, 100); pTarget.synergy = clamp((pTarget.synergy || 0) + 12, 0, 100); pTarget.desire = clamp((pTarget.desire || 0) + 18, 0, 100); }
        p.gauges.lust = clamp((p.gauges.lust || 10) + 16, 0, 100); state.resources.affectionPts += 16; p.mood = clamp(p.mood + 16, 0, 100);
        addLog("romance", `【未婚貼身束帶偷吻】任「${tName}」微顫指尖替自己繫上暗香玉帶，俯身吻紅對方耳垂（好感 +26、默契 +12、情動 +18、春心 +16、情意 +16）！`, pTarget ? [tName] : []);
      } else if (a === "evt_pas_pmv_return") {
        if (pTarget) { pTarget.affinity = clamp(pTarget.affinity + 24, -100, 100); pTarget.desire = clamp((pTarget.desire || 0) + 16, 0, 100); }
        p.gauges.allure = clamp(p.gauges.allure + 4, 0, 100); p.gauges.lust = clamp((p.gauges.lust || 10) + 14, 0, 100); state.resources.reputation += 20;
        addLog("romance", `【解囊回繫氣息相融】將隨身香囊回繫「${tName}」腰間，兩心早暗許（好感 +24、艷名 +4、情動 +16、春心 +14、聲望 +20）！`, pTarget ? [tName] : []);
      } else if (a === "evt_pas_pmv_toast") {
        if (pTarget) pTarget.affinity = clamp(pTarget.affinity + 20, -100, 100);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100); p.mood = clamp(p.mood + 14, 0, 100);
        addLog("romance", `【桂花蜜酒笑許紅禮】與「${tName}」舉杯約定他日明媒正娶（好感 +20、清譽 +8、和睦 +10、心情 +14）！`, pTarget ? [tName] : []);
      } else if (a === "evt_pas_qrl_forgive") {
        if (spList[0]) { spList[0].affinity = clamp(spList[0].affinity + 26, -100, 100); spList[0].synergy = clamp((spList[0].synergy || 0) + 14, 0, 100); spList[0].desire = clamp((spList[0].desire || 0) + 22, 0, 100); }
        p.gauges.lust = clamp((p.gauges.lust || 10) + 20, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 18, 0, 100); p.mood = clamp(p.mood + 18, 0, 100);
        addLog("romance", `【紅帳熱吻床尾和解】翻身將軟糯撒嬌的「${spList[0] ? spList[0].name : "伴侶"}」壓回雲錦枕間深吻和好，滿室甜膩（好感 +26、默契 +14、情動 +22、春心 +20、和睦 +18）！`, spList[0] ? [spList[0].name] : []);
      } else if (a === "evt_pas_qrl_tease") {
        if (spList[0]) { spList[0].affinity = clamp(spList[0].affinity + 24, -100, 100); spList[0].desire = clamp((spList[0].desire || 0) + 20, 0, 100); }
        p.gauges.lust = clamp((p.gauges.lust || 10) + 18, 0, 100); state.resources.affectionPts += 16; p.gauges.harmony = clamp(p.gauges.harmony + 16, 0, 100);
        addLog("romance", `【板臉索情話賞長吻】逗得「${spList[0] ? spList[0].name : "伴侶"}」連說三聲蜜語方才賜吻，紅帳笑喘不斷（好感 +24、情動 +20、春心 +18、情意 +16、和睦 +16）！`, spList[0] ? [spList[0].name] : []);
      } else if (a === "evt_pas_qrl_cuddle") {
        if (spList[0]) spList[0].affinity = clamp(spList[0].affinity + 20, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 20, 0, 100); p.health = clamp(p.health + 8, 1, 100); p.stamina = clamp(p.stamina + 20, 0, 100);
        addLog("romance", `【枕畔相擁說開誤會】溫言安撫「${spList[0] ? spList[0].name : "伴侶"}」相依安眠（好感 +20、和睦 +20、健康 +8、體力 +20）！`, spList[0] ? [spList[0].name] : []);
      } else if (a === "evt_pas_drb_yield" || a === "evt_pas_drb_kiss" || a === "evt_pas_drb_sober") {
        if (a === "evt_pas_drb_yield") {
          if (pTarget) {
            triggerEventIntimacy(pTarget, "drunk", { titlePrefix: "【醉酒亂情 · 誤臥同榻】", extraAff: 12, extraDesire: 12, extraLust: 20, extraAffPts: 6 });
          } else {
            p.gauges.lust = clamp((p.gauges.lust || 10) + 20, 0, 100); p.mood = clamp(p.mood + 14, 0, 100);
            addLog("romance", "【醉酒亂情】陳年花雕醉人，春潮微動（春心 +20、心情 +14）。");
          }
        } else if (a === "evt_pas_drb_kiss") {
          if (success) {
            if (pTarget) { pTarget.affinity = clamp(pTarget.affinity + 16, -100, 100); pTarget.desire = clamp((pTarget.desire || 0) + 16, 0, 100); }
            p.gauges.composure = clamp(p.gauges.composure + 8, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 4, 0, 100);
            addLog("romance", `【醉吻止步守處子】在蜀錦榻上與「${tName}」抵死深吻卻於最後關頭咬牙勒馬，既燃情潮亦守清白（好感 +16、情動 +16、定力 +8、清譽 +4）！`, pTarget ? [tName] : []);
          } else {
            p.health = clamp(p.health - 6, 8, 100);
            if (pTarget) pTarget.affinity = clamp(pTarget.affinity + 10, -100, 100);
            addLog("alert", `【酒勁昏沉守禮】強壓情火卻因宿醉頭疼昏睡榻邊（健康 -6），所幸與「${tName}」相安守住處子清白（好感 +10）。`, pTarget ? [tName] : []);
          }
        } else {
          if (pTarget) pTarget.affinity = clamp(pTarget.affinity + 10, -100, 100);
          p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.health = clamp(p.health + 6, 1, 100);
          addLog("romance", `【葛根醒酒守禮分榻】冷水澆面備醒酒湯並另設偏榻歇息，與「${tName}」互敬清名（清譽 +8、健康 +6、好感 +10）。`, pTarget ? [tName] : []);
        }
      } else if (a === "evt_pas_aph_yield" || a === "evt_pas_aph_needle" || a === "evt_pas_aph_doctor") {
        if (a === "evt_pas_aph_yield") {
          if (pTarget) {
            triggerEventIntimacy(pTarget, "aphrodisiac", { usedAphrodisiac: true, titlePrefix: "【西域春藥 · 解毒纏綿】", extraAff: 14, extraSyn: 4, extraDesire: 14, extraLust: 25, extraAffPts: 8 });
          } else {
            p.gauges.lust = clamp((p.gauges.lust || 10) + 25, 0, 100);
            addLog("romance", "【春藥燥熱難抑】西域醉春散藥性灼人（春心 +25）。");
          }
        } else if (a === "evt_pas_aph_needle") {
          if (success) {
            if (pTarget) pTarget.affinity = clamp(pTarget.affinity + 14, -100, 100);
            p.gauges.composure = clamp(p.gauges.composure + 10, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100);
            addLog("romance", `【金針逼毒守冰清】咬破舌尖以銀針刺穴強逼西域春毒，「${tName}」守在門外焦急護持、更敬你鐵骨冰心（定力 +10、清譽 +10、計謀 +2、好感 +14）！`, pTarget ? [tName] : []);
          } else {
            p.health = clamp(p.health - 14, 8, 100);
            if (pTarget) pTarget.affinity = clamp(pTarget.affinity + 10, -100, 100);
            addLog("alert", `【強壓春毒內息受創】硬抗西域烈藥雖死守清白未破身，卻傷及經脈元氣（健康 -14，「${tName}」心疼照料好感 +10）。`, pTarget ? [tName] : []);
          }
        } else {
          if (pTarget) pTarget.affinity = clamp(pTarget.affinity + 12, -100, 100);
          state.resources.reputation += 30; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100);
          addLog("romance", `【重金召醫反查真兇】連夜封門延名醫灌服解毒湯並暗中揪出下藥幕後（聲望 +30、清譽 +8、計謀 +2、「${tName}」好感 +12）！`, pTarget ? [tName] : []);
        }
      } else if (a === "evt_pas_pmb_give" || a === "evt_pas_pmb_vow" || a === "evt_pas_pmb_tease") {
        const pureLockedLocal = state.modeId === "pure_love" && spList.length > 0;
        const pmbTarget = pureLockedLocal ? pTarget : (eligibleRom.find(n => {
          if (n.isSpouse || n.isSideConsort || n.affinity < 40) return false;
          const rP = (p.role === "受" && n.role !== "受") || (n.role === "攻" && p.role === "互攻");
          const rN = (n.role === "受" && p.role !== "受") || (p.role === "攻" && n.role === "互攻");
          if (rP) return !!p.virginity?.chuzi;
          if (rN) return !!n.virginity?.chuzi;
          return !!(p.virginity?.chuzi || n.virginity?.chuzi);
        }) || outTarget || pTarget);
        const pmbName = pmbTarget ? pmbTarget.name : tName;
        if (a === "evt_pas_pmb_give") {
          if (pmbTarget) {
            triggerEventIntimacy(pmbTarget, "chamber", { titlePrefix: "【婚前破身 · 紅燭交付】", extraAff: 18, extraSyn: 8, extraDesire: 14, extraAffPts: 10 });
          } else {
            state.resources.affectionPts += 18;
            addLog("romance", "【紅燭情深】暖閣情濃（情意 +18）。");
          }
        } else if (a === "evt_pas_pmb_vow") {
          if (pmbTarget) { pmbTarget.affinity = clamp(pmbTarget.affinity + 20, -100, 100); pmbTarget.synergy = clamp((pmbTarget.synergy || 0) + 12, 0, 100); }
          p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100);
          state.matchmakerDiscount = true;
          addLog("romance", `【執手約定花燭夜】與「${pmbName}」含淚相約明媒正娶當夜方交完璧處子之身，情誼愈篤並喜獲「媒官紅線七折契書」（好感 +20、默契 +12、清譽 +8）！`, pmbTarget ? [pmbName] : []);
        } else {
          if (pmbTarget) { pmbTarget.affinity = clamp(pmbTarget.affinity + 14, -100, 100); pmbTarget.desire = clamp((pmbTarget.desire || 0) + 20, 0, 100); }
          p.gauges.lust = clamp((p.gauges.lust || 10) + 16, 0, 100); state.resources.affectionPts += 12;
          addLog("romance", `【隔衣擁吻留完璧】以綿長親吻安撫「${pmbName}」翻湧情火，既增濃情又守住處子清名（好感 +14、情動 +20、春心 +16、情意 +12）！`, pmbTarget ? [pmbName] : []);
        }
      } else if (a === "evt_pas_swr_love" || a === "evt_pas_swr_token" || a === "evt_pas_swr_brother") {
        const pureLockedLocal = state.modeId === "pure_love" && spList.length > 0;
        const swTarget = pureLockedLocal ? pTarget : (state.npcs.find(n => n.alive && n.isSwornBrother && !n.isSpouse && !n.isSideConsort) || pTarget);
        const swName = swTarget ? swTarget.name : tName;
        if (a === "evt_pas_swr_love") {
          if (swTarget) {
            triggerEventIntimacy(swTarget, "drunk", { titlePrefix: "【金蘭醉月 · 情破界線】", extraAff: 16, extraSyn: 10, extraDesire: 14, extraLust: 16, extraAffPts: 10 });
          } else {
            state.resources.affectionPts += 16;
            addLog("romance", "【金蘭醉月】秋夜對飲情難自抑（情意 +16）。");
          }
        } else if (a === "evt_pas_swr_token") {
          if (swTarget) { swTarget.affinity = clamp(swTarget.affinity + 22, -100, 100); swTarget.synergy = clamp((swTarget.synergy || 0) + 14, 0, 100); }
          state.resources.affectionPts += 16; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100);
          addLog("romance", `【金蘭定心待正禮】輕吻義兄弟「${swName}」額角回應愛意，相約以十里聘禮正式化金蘭為琴瑟連理（好感 +22、默契 +14、情意 +16、清譽 +6）！`, swTarget ? [swName] : []);
        } else {
          if (swTarget) swTarget.affinity = clamp(swTarget.affinity + 8, -100, 100);
          p.gauges.composure = clamp(p.gauges.composure + 8, 0, 100); state.resources.reputation += 25; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100);
          addLog("player", `【笑解醉語全金蘭】拍肩輕笑化解秋夜酒後心動，仍與「${swName}」維持肝膽相照的八拜之交（好感 +8、定力 +8、聲望 +25、清譽 +6）。`, swTarget ? [swName] : []);
        }
      } else if (a === "evt_pas_chg_defend" || a === "evt_pas_chg_bribe" || a === "evt_pas_chg_proud") {
        if (a === "evt_pas_chg_defend") {
          if (success) {
            state.resources.reputation += 55; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.gauges.influence = clamp(p.gauges.influence + 6, 0, 100);
            if (pTarget) pTarget.affinity = clamp(pTarget.affinity + 10, -100, 100);
            addLog("romance", `【凜然護節折群小】於清流茶會援引經史反駁長舌門閥，滿座改容（聲望 +55、清譽 +10、權勢 +6${pTarget ? `、「${tName}」好感 +10` : ""}）！`, pTarget ? [tName] : []);
          } else {
            p.gauges.cleanRep = clamp(p.gauges.cleanRep - 6, 0, 100); p.mood = clamp(p.mood - 6, 0, 100);
            addLog("alert", "【清議暗湧】門閥清流固執古禮，雖據理力爭仍難免被暗中議論（清譽 -6、心情 -6）。");
          }
        } else if (a === "evt_pas_chg_bribe") {
          p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); state.resources.reputation += 30; p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100);
          addLog("player", "【雅士定調平風波】擲銀 70 兩託文壇名士改頌世家仁義佳話，坊間流言頃刻煙消雲散（清譽 +8、聲望 +30、和睦 +8）。");
        } else {
          p.gauges.composure = clamp(p.gauges.composure + 10, 0, 100); p.mood = clamp(p.mood + 12, 0, 100); p.gauges.allure = clamp(p.gauges.allure + 6, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 4, 0, 100);
          if (pTarget) pTarget.affinity = clamp(pTarget.affinity + 12, -100, 100);
          addLog("romance", `【真情無畏傲離席】淡笑一句「真情豈容庸人置喙」拂袖離席，灑脫風姿令「${tName}」更為傾心（定力 +10、心情 +12、艷名 +6、好感 +12，清譽微降 -4）！`, pTarget ? [tName] : []);
        }
      } else if (a === "evt_pas_wpp_hang" || a === "evt_pas_wpp_banquet" || a === "evt_pas_wpp_humble") {
        if (a === "evt_pas_wpp_hang") {
          state.resources.reputation += 65; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); p.officialMerit += 25; p.mood = clamp(p.mood + 12, 0, 100);
          addLog("player", "【正廳高懸冰清墨寶】懸掛白鹿書院大儒題贈之「冰清玉潔 · 百年禮範」卷軸，滿郡門閥敬仰（聲望 +65、清譽 +12、政績 +25、心情 +12）！");
        } else if (a === "evt_pas_wpp_banquet") {
          state.resources.reputation += 45; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100);
          const pureLockedWpp = state.modeId === "pure_love" && spList.length > 0;
          if (!pureLockedWpp) state.matchmakerDiscount = true;
          else state.resources.affectionPts += 16;
          const nobleGuest = meetByFilter(n => n.occId === "occ_noble" || n.occId === "occ_official", 16);
          addLog("romance", `【茶席答儒結名流】耗銀 50 兩設茶宴回謝大儒${pureLockedWpp ? "（純愛已成婚改獲情意 +16）" : "並獲「媒官紅線七折契書」"}（聲望 +45、清譽 +10${nobleGuest ? `，結識高門才俊「${nobleGuest.name}」好感 +16` : ""}）！`, nobleGuest ? [nobleGuest.name] : []);
        } else {
          p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100);
          if (pTarget) pTarget.affinity = clamp(pTarget.affinity + 14, -100, 100);
          addLog("romance", `【珍藏墨寶共誓冰清】謙謝收存大儒卷軸於書齋，與「${tName}」細品清白相守深意（清譽 +8、文才 +2、和睦 +10${pTarget ? `、「${tName}」好感 +14` : ""}）！`, pTarget ? [tName] : []);
        }
      }
    }
    else if (a.startsWith("evt_cln_")) {
      const strict = state.clanStance === "stance_strict";
      const spList = state.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort));
      const eligibleRom = state.npcs.filter(n => n.alive && n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩").sort((x, y) => y.affinity - x.affinity);
      const t1 = (state.modeId === "pure_love" && spList[0]) ? spList[0] : (spList[0] || eligibleRom[0] || null);
      const adultChild = state.children.find(c => c.alive && c.age >= 16) || null;
      const anyRetainer = state.npcs.find(n => n.alive && n.isRetainer) || null;
      const unmetPool = state.npcs.filter(n => n.alive && !n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩");
      const friendlyClans = state.clans.filter(c => c.id !== "clan_bandit");

      if (a === "evt_cln_flt_shelter") {
        if (success) {
          state.resources.reputation += 55; p.stats.mar = clamp(p.stats.mar + 2, 1, 100);
          const metNpc = unmetPool.length ? pick(unmetPool) : t1;
          if (metNpc) {
            metNpc.met = true; if (metNpc.relation === "陌生") metNpc.relation = "初識";
            metNpc.affinity = clamp(metNpc.affinity + 24, -100, 100); metNpc.desire = clamp((metNpc.desire || 0) + 16, 0, 100);
            if (state.npcs.filter(x => x.followed && x.alive).length < state.settings.followCap) metNpc.followed = true;
            addLog("romance", `【烽煙庇美 · 劍退叛騎】大雨夜開門率護院殺退追騎，將落難流亡公子「${metNpc.name}」護入塢堡！對方感激涕零眼神灼熱（好感 +24、情動 +16、聲望 +55、武藝 +2）！`, [metNpc.name]);
          } else {
            addLog("player", "【烽煙庇美 · 劍退叛騎】暴雨夜率護院殺退叛鎮追騎並護住落難公子，義名遠播（聲望 +55、武藝 +2）！");
          }
        } else {
          p.health = clamp(p.health - 12, 8, 100); state.resources.reputation += 20;
          addLog("alert", "【苦戰退追騎】雨夜攔截叛鎮追兵時臂膀負傷（健康 -12），終究保住落難公子平安入堡（聲望 +20）。");
        }
      } else if (a === "evt_cln_flt_bribe") {
        p.stats.sch = clamp(p.stats.sch + 2, 1, 100); state.resources.reputation += 30;
        const metNpc = unmetPool.length ? pick(unmetPool) : t1;
        if (metNpc) {
          metNpc.met = true; if (metNpc.relation === "陌生") metNpc.relation = "初識";
          metNpc.affinity = clamp(metNpc.affinity + 20, -100, 100); metNpc.desire = clamp((metNpc.desire || 0) + 14, 0, 100);
          if (state.npcs.filter(x => x.followed && x.alive).length < state.settings.followCap) metNpc.followed = true;
          addLog("romance", `【密室藏嬌 · 酒銀退兵】將落難公子「${metNpc.name}」引入書齋密室並備酒銀 75 兩送走追兵，燭光下相視一笑情愫暗生（好感 +20、情動 +14、計謀 +2、聲望 +30）！`, [metNpc.name]);
        } else {
          addLog("player", "【密室庇客 · 酒銀退兵】耗銀 75 兩妥善送走叛軍並暗中救下流亡世家子弟（計謀 +2、聲望 +30）。");
        }
      } else if (a === "evt_cln_flt_refuse") {
        p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 4, 0, 100);
        addLog("player", "【閉堡自保 · 贈糧指路】亂世保全族為重，贈乾糧指引偏僻山道避禍，塢堡無虞（定力 +6、清譽 -4）。");
      } else if (a === "evt_cln_elp_bless") {
        if (adultChild) { adultChild.affinity = clamp((adultChild.affinity || 70) + 20, 0, 100); adultChild.stats.art = clamp((adultChild.stats.art || 40) + 3, 1, 100); }
        p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); state.resources.affectionPts += 14; state.resources.reputation += 25;
        addLog("romance", `【開明成全族嗣良緣】念及亂世知己難尋，撥銀 85 兩明禮迎秦淮樂師入府與「${adultChild ? adultChild.name : "族中子弟"}」長相廝守，後輩泣拜感德（子嗣好感 +20、藝才 +3、和睦 +14、情意 +14、聲望 +25）！`);
      } else if (a === "evt_cln_elp_talk") {
        if (success) {
          if (adultChild) { adultChild.stats.sch = clamp((adultChild.stats.sch || 40) + 3, 1, 100); adultChild.stats.lit = clamp((adultChild.stats.lit || 40) + 2, 1, 100); adultChild.affinity = clamp((adultChild.affinity || 70) + 10, 0, 100); }
          state.resources.reputation += 35;
          addLog("player", `【秉燭深談勸回子嗣】向「${adultChild ? adultChild.name : "族中子弟"}」剖陳五季亂世凶險並允諾立業後明媒成全，後輩翻然醒悟（計謀 +3、文才 +2、好感 +10、聲望 +35）！`);
        } else {
          p.gauges.harmony = clamp(p.gauges.harmony - (strict ? 5 : 10), 0, 100); p.mood = clamp(p.mood - 8, 0, 100);
          addLog("alert", `【父子爭執微生隙】勸阻「${adultChild ? adultChild.name : "族中子弟"}」私奔時言詞略急，雖留住人卻令彼此生悶氣（和睦 -${strict ? 5 : 10}、心情 -8）。`);
        }
      } else if (a === "evt_cln_elp_forbid") {
        const hDrop = strict ? 5 : 10;
        if (adultChild) adultChild.affinity = clamp((adultChild.affinity || 70) - 12, 0, 100);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony - hDrop, 0, 100);
        addLog("player", `【嚴申家法止私奔】命護院攔下「${adultChild ? adultChild.name : "族中子弟"}」罰跪宗祠抄錄家訓，門風凜然（清譽 +10、定力 +6、子嗣好感 -12、和睦 -${hDrop}）。`);
      } else if (a === "evt_cln_ret_counter") {
        if (success) {
          p.stats.sch = clamp(p.stats.sch + 3, 1, 100); state.resources.reputation += 55; state.resources.silver += 115;
          if (anyRetainer) anyRetainer.affinity = clamp(anyRetainer.affinity + 18, -100, 100);
          if (!state.revenge.resolved && Math.random() < 0.45) gainRevengeClue(1, `策反門客「${anyRetainer ? anyRetainer.name : "門客"}」戀慕的敵藩細作，反向截獲黑風寨幕後往來密信`);
          else addLog("player", `【將計就計反釣敵藩】以真情說服門客「${anyRetainer ? anyRetainer.name : "門客"}」與細作聯手遞出假帳，反坑敵藩賠銀 +115 兩（計謀 +3、聲望 +55、門客好感 +18）！`, anyRetainer ? [anyRetainer.name] : []);
        } else {
          const loss = Math.min(65, state.resources.silver); state.resources.silver -= loss; state.resources.reputation = Math.max(0, state.resources.reputation - 15);
          addLog("alert", `【反間生變小損】細作臨陣受驚逃走並帶走些許商路消息（折損銀兩 -${loss}、聲望 -15）。`);
        }
      } else if (a === "evt_cln_ret_ransom") {
        if (anyRetainer) anyRetainer.affinity = clamp(anyRetainer.affinity + 25, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100); state.resources.affectionPts += 12; state.resources.reputation += 25;
        addLog("romance", `【擲銀贖身成全孽緣】耗銀 80 兩助細作脫籍隱名，成全門客「${anyRetainer ? anyRetainer.name : "府中門客"}」一段亂世情緣，二人誓死效忠（門客好感 +25、和睦 +10、情意 +12、聲望 +25）！`, anyRetainer ? [anyRetainer.name] : []);
      } else if (a === "evt_cln_ret_punish") {
        if (anyRetainer) anyRetainer.affinity = clamp(anyRetainer.affinity - 12, -100, 100);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100);
        if (!strict) p.gauges.harmony = clamp(p.gauges.harmony - 6, 0, 100);
        addLog("player", `【鐵面逐諜肅門規】立時逐出敵藩細作並依家法申飭門客「${anyRetainer ? anyRetainer.name : "府中門客"}」，機密無失（清譽 +8、定力 +6、門客好感 -12${strict ? "、嚴明家法免降和睦" : "、和睦 -6"}）。`, anyRetainer ? [anyRetainer.name] : []);
      } else if (a === "evt_cln_wld_defy") {
        if (success) {
          state.resources.reputation += 70; p.militaryMerit += 50; p.stats.mar = clamp(p.stats.mar + 2, 1, 100); p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100);
          addLog("player", "【塢堡亮劍震退強藩】誓死不交族中任何一人受辱，登城列陣聯防逼退驕橫節度使！闔府歡聲雷動（聲望 +70、軍功 +50、武藝 +2、和睦 +12）！");
        } else {
          const loss = Math.min(75, state.resources.silver); state.resources.silver -= loss; p.health = clamp(p.health - 10, 8, 100); state.resources.reputation += 25;
          addLog("alert", `【血戰守城保名節】城頭拒敵時略受矢傷並耗防務銀 ${loss} 兩（健康 -10），終究保住全族清白（聲望 +25）！`);
        }
      } else if (a === "evt_cln_wld_charm") {
        if (success) {
          state.resources.reputation += 60; p.gauges.influence = clamp(p.gauges.influence + 10, 0, 100); p.gauges.allure = clamp(p.gauges.allure + 5, 0, 100); p.stats.cha = clamp(p.stats.cha + 2, 1, 100); state.resources.affectionPts += 12;
          addLog("romance", "【單騎赴宴折服節度使】以絕世異瞳氣度與犀利利害舌戰軍帳，令傲慢強藩心折敬服撤軍回鎮（聲望 +60、權勢 +10、艷名 +5、魅力 +2、情意 +12）！");
        } else {
          p.stamina = clamp(p.stamina - 18, 0, 100); p.mood = clamp(p.mood - 8, 0, 100);
          addLog("alert", "【軍帳周旋耗神】與驕橫藩帥酒席交鋒半夜方保得體面脫身（體力 -18、心情 -8）。");
        }
      } else if (a === "evt_cln_wld_pay") {
        state.resources.reputation += 35; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100);
        addLog("player", "【破財勞軍保族節】備銀 110 兩體面犒軍換取強藩拔營離境，全族上下免受半分屈辱（聲望 +35、清譽 +8、和睦 +8）。");
      } else if (a === "evt_cln_crf_bail") {
        p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100); state.resources.affectionPts += 8; state.resources.reputation += 15;
        if (!strict) p.gauges.cleanRep = clamp(p.gauges.cleanRep - 3, 0, 100);
        addLog("player", `【打點軍營領回風流族弟】耗銀 70 兩將夜會花魁遭扣的旁支堂弟低調領回並好言戒勉（和睦 +10、情意 +8、聲望 +15${strict ? "、嚴明家法護住清譽" : "、清譽 -3"}）。`);
      } else if (a === "evt_cln_crf_plead") {
        if (success) {
          state.resources.reputation += 40; p.officialMerit += 20; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100);
          addLog("player", "【引律周旋體面領人】親赴巡防營據理說項令校尉賣你三分薄面放回族弟，威儀盡顯（聲望 +40、政績 +20、清譽 +6、和睦 +8）！");
        } else {
          state.resources.reputation = Math.max(0, state.resources.reputation - 14);
          addLog("alert", "【軍營交涉碰壁】遭嚴苛巡防校尉當街奚落數句方將族弟放還（聲望 -14）。");
        }
      } else if (a === "evt_cln_crf_cane") {
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); state.resources.reputation += 30; p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + (strict ? 4 : -5), 0, 100);
        addLog("player", `【宗法戒尺正家風】不徇私情責罰違禁私會的旁支族弟，滿城稱頌治家嚴明（清譽 +12、聲望 +30、定力 +6${strict ? "、嚴明家法和睦 +4" : "、和睦 -5"}）。`);
      } else if (a === "evt_cln_cnr_trust") {
        if (success) {
          if (spList[0]) { spList[0].affinity = clamp(spList[0].affinity + 24, -100, 100); spList[0].synergy = clamp((spList[0].synergy || 0) + 12, 0, 100); }
          p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); p.gauges.lust = clamp((p.gauges.lust || 10) + 14, 0, 100); state.resources.reputation += 25;
          addLog("romance", `【牽手宣愛退故人】茶席上從容與「${spList[0] ? spList[0].name : "伴侶"}」十指緊扣談笑恩愛，昔日傾慕者自愧弗如悵然告辭（伴侶好感 +24、默契 +12、和睦 +14、春心 +14、聲望 +25）！`, spList[0] ? [spList[0].name] : []);
        } else {
          p.gauges.harmony = clamp(p.gauges.harmony - 6, 0, 100);
          addLog("alert", "【故人敘舊微顯拘謹】席間舊話惹起少許尷尬，送客後頗費口舌安撫（和睦 -6）。");
        }
      } else if (a === "evt_cln_cnr_flirt") {
        if (success) {
          if (spList[0]) { spList[0].affinity = clamp(spList[0].affinity + 22, -100, 100); spList[0].desire = clamp((spList[0].desire || 0) + 24, 0, 100); }
          p.gauges.lust = clamp((p.gauges.lust || 10) + 22, 0, 100); state.resources.affectionPts += 16;
          addLog("romance", `【故意挑醋紅帳討賞】笑讚來客反惹「${spList[0] ? spList[0].name : "伴侶"}」醋意翻騰，客人才出門便被一把按進錦帳索吻宣示主權（好感 +22、情動 +24、春心 +22、情意 +16）！`, spList[0] ? [spList[0].name] : []);
        } else {
          p.gauges.harmony = clamp(p.gauges.harmony - 10, 0, 100);
          addLog("alert", "【戲語過火醋罈打翻】玩笑太甚惹得枕邊人真動了氣，冷戰半宿（和睦 -10）。");
        }
      } else if (a === "evt_cln_cnr_gift") {
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); state.resources.reputation += 35; p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100);
        if (spList[0]) spList[0].affinity = clamp(spList[0].affinity + 16, -100, 100);
        addLog("romance", `【贈銀安置彰顯大度】慨贈 60 兩盤纏妥善安頓落難故人，贏得「${spList[0] ? spList[0].name : "伴侶"}」由衷敬愛（清譽 +10、聲望 +35、好感 +16、和睦 +10）！`, spList[0] ? [spList[0].name] : []);
      } else if (a === "evt_cln_pav_buy") {
        state.resources.reputation += 35; p.gauges.allure = clamp(p.gauges.allure + 6, 0, 100); state.resources.affectionPts += 16;
        p.gauges.cleanRep = clamp(p.gauges.cleanRep - (strict ? 2 : 4), 0, 100);
        const crts = state.npcs.filter(n => n.alive && n.occId === "occ_courtesan" && !n.marriedToChildId && !n.isPriorGenElder);
        const star = crts.length ? pick(crts) : t1;
        if (star) {
          star.met = true; if (star.relation === "陌生") star.relation = "初識";
          star.affinity = clamp(star.affinity + 18, -100, 100);
          addLog("romance", `【松竹豪擲壓豪族】替風流族弟拍下頭夜雅席 90 兩力壓鄰郡豪門，順勢結交絕色花魁「${star.name}」（好感 +18、聲望 +35、艷名 +6、情意 +16）！`, [star.name]);
        } else {
          addLog("romance", "【松竹豪擲壓豪族】替族弟拍下頭夜雅席壓下豪族氣焰（聲望 +35、艷名 +6、情意 +16）！");
        }
      } else if (a === "evt_cln_pav_poem") {
        if (success) {
          p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.stats.art = clamp(p.stats.art + 2, 1, 100); state.resources.reputation += 55; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.stats.cha = clamp(p.stats.cha + 2, 1, 100);
          addLog("player", "【登樓題詩化艷聞為佳話】揮毫一首絕句驚艷松竹閣，將族弟風月爭端化作滿城文壇美談（文才 +2、藝才 +2、聲望 +55、清譽 +10、魅力 +2）！");
        } else {
          p.gauges.cleanRep = clamp(p.gauges.cleanRep - (strict ? 3 : 6), 0, 100);
          addLog("alert", `【詩席起鬨微損清名】樓下紈絝借酒起鬨添油加醋（清譽 -${strict ? 3 : 6}）。`);
        }
      } else if (a === "evt_cln_pav_drag") {
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); state.resources.reputation += 20;
        if (!strict) p.gauges.harmony = clamp(p.gauges.harmony - 4, 0, 100);
        addLog("player", `【拎回族弟抄寫家訓】遣護院將流連松竹閣的族弟押回宗祠思過，世家清譽大振（清譽 +10、定力 +6、聲望 +20${strict ? "、嚴明家法免降和睦" : "、和睦 -4"}）。`);
      } else if (a === "evt_cln_sgw_kiss") {
        if (t1) { t1.affinity = clamp(t1.affinity + 26, -100, 100); t1.synergy = clamp((t1.synergy || 0) + 14, 0, 100); t1.desire = clamp((t1.desire || 0) + 24, 0, 100); }
        p.gauges.lust = clamp((p.gauges.lust || 10) + 22, 0, 100); p.mood = clamp(p.mood + 18, 0, 100); state.resources.affectionPts += 16;
        addLog("romance", `【圍城雪夜紅爐深吻】在烽火孤堡的銀炭暖意裡將「${t1 ? t1.name : "心上人"}」擁入狐裘炙熱深吻，忘卻城外兵戈（好感 +26、默契 +14、情動 +24、春心 +22、情意 +16）！`, t1 ? [t1.name] : []);
      } else if (a === "evt_cln_sgw_feast") {
        if (t1) t1.affinity = clamp(t1.affinity + 20, -100, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 16, 0, 100); state.fief.morale = clamp(state.fief.morale + 8, 10, 100); state.resources.reputation += 45; p.mood = clamp(p.mood + 14, 0, 100);
        addLog("romance", `【雪夜並肩慰勞孤堡】與「${t1 ? t1.name : "心上人"}」踏雪分發熱酒肉湯安定闔府與守城護院（好感 +20、和睦 +16、士氣 +8、聲望 +45）！`, t1 ? [t1.name] : []);
      } else if (a === "evt_cln_sgw_vow") {
        if (t1) { t1.affinity = clamp(t1.affinity + 24, -100, 100); t1.synergy = clamp((t1.synergy || 0) + 16, 0, 100); }
        p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 8, 0, 100); p.health = clamp(p.health + 8, 1, 100);
        addLog("romance", `【紅爐生死白頭盟】與「${t1 ? t1.name : "心上人"}」在亂世雪夜十指相扣許下共度烽火白頭之約（好感 +24、默契 +16、和睦 +14、定力 +8、健康 +8）！`, t1 ? [t1.name] : []);
      } else if (a === "evt_cln_wed_preside") {
        state.resources.reputation += 65; p.gauges.harmony = clamp(p.gauges.harmony + 16, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.mood = clamp(p.mood + 16, 0, 100);
        const fc = friendlyClans.length ? pick(friendlyClans) : null;
        if (fc) fc.relation = clamp(fc.relation + 12, -100, 100);
        addLog("player", `【宗祠主婚雙喜臨門】親為旁支族弟與世交才俊主持宗祠大婚，紅綢滿院喜氣沖天（聲望 +65、和睦 +16、清譽 +10${fc ? `、${fc.name}關係 +12` : ""}）！`);
      } else if (a === "evt_cln_wed_drink") {
        state.resources.affectionPts += 16; p.gauges.lust = clamp((p.gauges.lust || 10) + 18, 0, 100); p.mood = clamp(p.mood + 18, 0, 100);
        if (t1) { t1.affinity = clamp(t1.affinity + 18, -100, 100); t1.desire = clamp((t1.desire || 0) + 16, 0, 100); }
        addLog("romance", `【喜宴暗牽春心動】族中大婚滿堂紅燭間與「${t1 ? t1.name : "心上人"}」桌下偷偷十指緊扣眉目含春（情意 +16、春心 +18${t1 ? `、${t1.name}好感 +18、情動 +16` : ""}）！`, t1 ? [t1.name] : []);
      } else if (a === "evt_cln_wed_gift") {
        state.resources.silver += 115; p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100); state.resources.reputation += 35; p.stamina = clamp(p.stamina + 16, 0, 100);
        addLog("player", "【賀儀盈門合府同慶】收下四方親友賀禮並遍賞僕役護院，淨入銀 +115 兩、和睦 +12、聲望 +35、體力 +16！");
      } else if (a === "evt_cln_sps_private") {
        p.gauges.lust = clamp((p.gauges.lust || 10) + 22, 0, 100); state.resources.affectionPts += 16; p.health = clamp(p.health + 12, 1, 100); p.mood = clamp(p.mood + 18, 0, 100);
        if (t1) { t1.affinity = clamp(t1.affinity + 24, -100, 100); t1.synergy = clamp((t1.synergy || 0) + 12, 0, 100); t1.desire = clamp((t1.desire || 0) + 22, 0, 100); }
        addLog("romance", `【白玉湯池裡池纏綿】避亂溫泉別莊屏退侍從，與「${t1 ? t1.name : "心上人"}」在雪梅霧氣中水乳交融溫存解憂（春心 +22、情意 +16、健康 +12${t1 ? `、${t1.name}好感 +24、默契 +12` : ""}）！`, t1 ? [t1.name] : []);
      } else if (a === "evt_cln_sps_clan") {
        p.health = clamp(p.health + 18, 1, 100); p.stamina = clamp(p.stamina + 30, 0, 100); p.gauges.injury = 0; p.gauges.harmony = clamp(p.gauges.harmony + 16, 0, 100);
        const kids = state.children.filter(c => c.alive);
        kids.forEach(c => { ["lit", "mar", "com", "art", "sch"].forEach(k => { c.stats[k] = clamp((c.stats[k] || 30) + 1, 1, 100); }); });
        addLog("player", `【闔府溫泉養生休整】攜全族子嗣與門客共浴山莊暖泉洗盡風霜（健康 +18、體力 +30、傷病全消、和睦 +16${kids.length ? `，全體 ${kids.length} 名子嗣諸才各 +1` : ""}）！`);
      } else if (a === "evt_cln_sps_plan") {
        p.stats.sch = clamp(p.stats.sch + 3, 1, 100); p.stats.lit = clamp(p.stats.lit + 2, 1, 100); state.resources.reputation += 45; p.officialMerit += 25; p.mood = clamp(p.mood + 14, 0, 100);
        addLog("player", "【溫泉煮茶論天下】趁戰局喘息與門客親友夜話諸藩動向，妙策頻出（計謀 +3、文才 +2、聲望 +45、政績 +25）！");
      }
    }
    else if (a.startsWith("evt_dip_")) {
      const nonBanditClans = state.clans.filter(c => c.id !== "clan_bandit");
      const rcl = nonBanditClans.length ? pick(nonBanditClans) : state.clans[0];
      const acl = state.clans.find(c => (c.allied || c.bloodPact) && c.id !== "clan_bandit") || rcl;
      const officialPool = state.npcs.filter(n => n.alive && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩" && (n.occId === "occ_official" || n.occId === "occ_noble"));
      const unmetOfficial = officialPool.filter(n => !n.met);

      if (a === "evt_dip_brd_fight") {
        if (success) {
          state.resources.reputation += 60; p.militaryMerit += 40; p.stats.mar = clamp(p.stats.mar + 2, 1, 100);
          if (rcl) { rcl.power = Math.max(10, rcl.power - 5); rcl.relation = clamp(rcl.relation - 16, -100, 100); }
          addLog("player", `【界碑奪水大捷】率塢堡私兵震退「${rcl ? rcl.name : "鄰族"}」越界人馬並重立石碑，威震四鄉（聲望 +60、軍功 +40、武藝 +2）！`);
        } else {
          p.health = clamp(p.health - 12, 8, 100); state.resources.grain = Math.max(0, state.resources.grain - 15);
          addLog("alert", "【水渠爭鬥受損】與鄰族私兵械鬥失利負傷且被毀水閘（健康 -12、糧草 -15 擔）。");
        }
      } else if (a === "evt_dip_brd_talk") {
        if (success) {
          state.resources.reputation += 45; p.officialMerit += 25; p.stats.lit = clamp(p.stats.lit + 2, 1, 100);
          if (rcl) rcl.relation = clamp(rcl.relation + 14, -100, 100);
          addLog("player", `【公堂勘界化干戈】呈上歷代舊契與「${rcl ? rcl.name : "鄰族"}」共簽分水盟約，雙贏息爭（聲望 +45、政績 +25、鄰族關係 +14）！`);
        } else {
          state.resources.reputation = Math.max(0, state.resources.reputation - 14);
          addLog("alert", "【勘界拖延受挫】鄰族賄通書吏拖延丈量，只得暫認虧損（聲望 -14）。");
        }
      } else if (a === "evt_dip_brd_yield") {
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100);
        if (rcl) rcl.relation = clamp(rcl.relation + 18, -100, 100);
        state.resources.grain = Math.max(0, state.resources.grain - 12);
        addLog("player", `【六尺巷式謙讓】主動讓出三丈荒渠以全兩族和平（清譽 +8、定力 +6、${rcl ? `${rcl.name}關係 +18` : ""}，略損秋糧 -12 擔）。`);
      } else if (a === "evt_dip_bet_counter") {
        if (success) {
          state.resources.silver += 155; p.stats.sch = clamp(p.stats.sch + 3, 1, 100); state.resources.reputation += 55;
          if (acl) { acl.power = Math.max(10, acl.power - 6); acl.relation = clamp(acl.relation - 22, -100, 100); acl.allied = false; acl.bloodPact = false; }
          addLog("player", `【改道奇計反噬背叛者】提前識破「${acl ? acl.name : "盟族"}」反水設伏，改走暗渠反抄其囤貨淨賺 +155 兩（計謀 +3、聲望 +55）！`);
        } else {
          const loss = Math.min(85, state.resources.silver); state.resources.silver -= loss; state.resources.reputation = Math.max(0, state.resources.reputation - 18);
          addLog("alert", `【盟友反水截貨】未能及時改道遭敵藩與反水舊盟聯手扣貨（折銀 -${loss}、聲望 -18）！`);
        }
      } else if (a === "evt_dip_bet_bribe") {
        state.resources.reputation += 25; p.stats.com = clamp(p.stats.com + 2, 1, 100);
        if (acl) acl.relation = clamp(acl.relation + 8, -100, 100);
        addLog("player", `【重利穩盟免兵戈】撥銀 95 兩重訂分潤契紙穩住動搖盟族「${acl ? acl.name : "舊盟"}」，保住整條亂世漕路（商才 +2、聲望 +25）。`);
      } else if (a === "evt_dip_bet_sever") {
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100);
        if (acl) { acl.allied = false; acl.bloodPact = false; acl.relation = clamp(acl.relation - 25, -100, 100); }
        const loss = Math.min(55, state.resources.silver); state.resources.silver -= loss;
        addLog("alert", `【割席斷義絕不姑息】當眾焚毀盟書與反覆小人「${acl ? acl.name : "盟族"}」一刀兩斷（清譽 +10、定力 +6，折損貨銀 -${loss}）。`);
      } else if (a === "evt_dip_imp_debate") {
        if (success) {
          p.officialMerit += 60; state.resources.reputation += 60; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 8);
          addLog("player", "【紫宸殿舌戰群儒反駁彈劾】引經據典當殿駁倒敵族御史構陷，天子龍顏大悅（政績 +60、聲望 +60、清譽 +10、忌憚 -8）！");
        } else {
          p.gauges.wanted = clamp((p.gauges.wanted || 0) + 8, 0, 100); state.resources.reputation = Math.max(0, state.resources.reputation - 22);
          addLog("alert", "【朝堂遭彈劾停俸申飭】敵族御史人多勢眾，雖力辯仍受天子小誡（聲望 -22、朝廷忌憚 +8）。");
        }
      } else if (a === "evt_dip_imp_lobby") {
        p.officialMerit += 30; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 6); state.resources.reputation += 25;
        addLog("player", "【夜訪清流大老化解彈劾】備禮銀 90 兩奔走同僚相府說項，令敵族聯名彈章胎死腹中（政績 +30、忌憚 -6、聲望 +25）。");
      } else if (a === "evt_dip_imp_bow") {
        p.gauges.composure = clamp(p.gauges.composure + 8, 0, 100); p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 10);
        state.resources.reputation = Math.max(0, state.resources.reputation - 15);
        addLog("player", "【上疏請罪以退為進】低調呈疏自陳微疵換取朝野息事寧人（忌憚 -10、定力 +8，聲望微降 -15）。");
      } else if (a === "evt_dip_hst_refuse") {
        if (success) {
          state.resources.reputation += 70; p.militaryMerit += 45; p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100);
          addLog("player", "【斷然拒質震懾群雄】怒斥強族逼質妄念並集結塢堡私兵示威，反令四方名門敬服（聲望 +70、軍功 +45、和睦 +12）！");
        } else {
          const loss = Math.min(75, state.resources.silver); state.resources.silver -= loss; p.health = clamp(p.health - 10, 8, 100);
          addLog("alert", `【拒質衝突受阻】與強族護衛在會盟高台外爆發衝突略受輕傷（健康 -10、耗銀 -${loss}），仍誓保血脈不屈。`);
        }
      } else if (a === "evt_dip_hst_envoy") {
        if (success) {
          p.stats.sch = clamp(p.stats.sch + 3, 1, 100); state.resources.reputation += 55; p.gauges.influence = clamp(p.gauges.influence + 10, 0, 100);
          if (rcl) rcl.relation = clamp(rcl.relation + 15, -100, 100);
          addLog("player", "【以文臣伴讀巧代質子】憑三寸不爛之舌將逼質化為「兩族互派學子遊學」，化險為夷（計謀 +3、聲望 +55、權勢 +10）！");
        } else {
          p.stamina = clamp(p.stamina - 18, 0, 100); p.mood = clamp(p.mood - 8, 0, 100);
          addLog("alert", "【會盟周旋疲憊】與強族謀士反覆拉鋸終保下族人，然身心俱疲（體力 -18、心情 -8）。");
        }
      } else if (a === "evt_dip_hst_pay") {
        state.resources.reputation += 35; p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100);
        if (rcl) rcl.relation = clamp(rcl.relation + 12, -100, 100);
        addLog("player", "【備軍需銀百兩免質保族】以糧餉軍費替代質子換取強族點頭退讓，闔府平安（聲望 +35、和睦 +10）。");
      } else if (a === "evt_dip_slt_join") {
        if (success) {
          state.resources.silver += 185; p.stats.com = clamp(p.stats.com + 3, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 5, 0, 100);
          if (rcl) rcl.relation = clamp(rcl.relation + 16, -100, 100);
          addLog("player", `【鹽鐵秘盟暴利分紅】於權臣畫舫私宴敲定三族鹽引聯運，入銀 +185 兩、商才 +3、${rcl ? `${rcl.name}關係 +16` : ""}（清譽 -5）！`);
        } else {
          p.gauges.wanted = clamp((p.gauges.wanted || 0) + 7, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 8, 0, 100);
          addLog("alert", "【私宴鹽案走漏風聲】遭御史台密探盯上，未得暴利反惹朝廷猜忌（忌憚 +7、清譽 -8）。");
        }
      } else if (a === "evt_dip_slt_mediate") {
        p.stats.com = clamp(p.stats.com + 2, 1, 100); state.resources.reputation += 40; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100);
        if (rcl) rcl.relation = clamp(rcl.relation + 14, -100, 100);
        addLog("player", "【平價議鹽兩不得罪】在私宴上勸服諸族按官價公平行商，既交好望族又全清譽（商才 +2、聲望 +40、清譽 +6）！");
      } else if (a === "evt_dip_slt_report") {
        if (success) {
          p.officialMerit += 65; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); state.resources.reputation += 55; p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 8);
          if (rcl) rcl.relation = clamp(rcl.relation - 18, -100, 100);
          addLog("player", "【密奏揭發囤鹽奇案】暗呈秘摺助朝廷查抄奸商官鹽，簡在帝心（政績 +65、清譽 +12、聲望 +55、忌憚 -8）！");
        } else {
          if (rcl) rcl.relation = clamp(rcl.relation - 22, -100, 100);
          state.resources.reputation = Math.max(0, state.resources.reputation - 15);
          addLog("alert", "【密奏外洩遭權貴記恨】案卷遭中樞壓下，反令鹽商世家對我族懷恨（聲望 -15）。");
        }
      } else if (a === "evt_dip_mrg_rich") {
        if (rcl) { rcl.relation = clamp(rcl.relation + 24, -100, 100); rcl.allied = true; }
        state.resources.reputation += 45; p.stats.com = clamp(p.stats.com + 2, 1, 100);
        const other = nonBanditClans.find(c => rcl && c.id !== rcl.id);
        if (other) other.relation = clamp(other.relation - 10, -100, 100);
        addLog("player", `【備厚禮赴強族聯姻喜宴】攜 80 兩賀禮力挺「${rcl ? rcl.name : "望族"}」，兩族順勢締結商盟（關係 +24、聲望 +45、商才 +2）！`);
      } else if (a === "evt_dip_mrg_balance") {
        if (success) {
          state.resources.reputation += 55; p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.stats.cha = clamp(p.stats.cha + 2, 1, 100);
          nonBanditClans.slice(0, 2).forEach(c => { c.relation = clamp(c.relation + 14, -100, 100); });
          addLog("player", "【分身賀禮左右逢源】巧派親信分赴兩家喜宴並親筆題詩，兩大望族皆大歡喜（聲望 +55、計謀 +2、魅力 +2、雙族關係 +14）！");
        } else {
          state.resources.reputation = Math.max(0, state.resources.reputation - 10);
          addLog("alert", "【兩頭討好略顯疏漏】禮單倉促微遭挑剔（聲望 -10）。");
        }
      } else if (a === "evt_dip_mrg_skip") {
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100);
        addLog("player", "【婉謝喜帖獨善其身】不捲入亂世豪門派系之爭，清流自持（清譽 +8、定力 +6）。");
      } else if (a === "evt_dip_grn_lend") {
        const giveG = Math.min(25, Math.floor(state.resources.grain));
        state.resources.grain = Math.max(0, state.resources.grain - giveG);
        if (rcl) { rcl.relation = clamp(rcl.relation + 28, -100, 100); rcl.allied = true; }
        state.resources.reputation += 65; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100);
        addLog("player", `【亂世雪中送炭借糧】慨撥存糧 ${giveG} 擔解救鄰族「${rcl ? rcl.name : "友族"}」燃眉之急，對方銘記大恩並締商盟（關係 +28、聲望 +65、清譽 +10）！`);
      } else if (a === "evt_dip_grn_sell") {
        const giveG = Math.min(20, Math.floor(state.resources.grain));
        state.resources.grain = Math.max(0, state.resources.grain - giveG);
        const pay = 115 + giveG * 2;
        state.resources.silver += pay; p.stats.com = clamp(p.stats.com + 2, 1, 100);
        if (rcl) rcl.relation = clamp(rcl.relation + 10, -100, 100);
        addLog("player", `【公道平價讓糧換銀】撥糧 ${giveG} 擔按市價讓售「${rcl ? rcl.name : "鄰族"}」，收回銀 +${pay} 兩、商才 +2（關係 +10）。`);
      } else if (a === "evt_dip_grn_decline") {
        p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100);
        if (rcl) rcl.relation = clamp(rcl.relation - 8, -100, 100);
        addLog("player", `【留糧自保婉拒外借】亂世糧草如命，優先保住自家塢堡口糧（定力 +6，${rcl ? `${rcl.name}關係 -8` : ""}）。`);
      } else if (a === "evt_dip_esc_silver") {
        state.resources.silver += 180; p.stats.com = clamp(p.stats.com + 2, 1, 100); state.resources.reputation += 45;
        if (acl) acl.relation = clamp(acl.relation + 12, -100, 100);
        addLog("player", `【三族聯鑣護商分紅】與「${acl ? acl.name : "盟族"}」聯手護商穿越烽煙官道大捷，實收分紅 +180 兩、商才 +2、聲望 +45！`);
      } else if (a === "evt_dip_esc_bond") {
        const metN = unmetOfficial.length ? pick(unmetOfficial) : (officialPool.length ? pick(officialPool) : null);
        if (metN) {
          metN.met = true; if (metN.relation === "陌生") metN.relation = "世交摯友";
          metN.affinity = clamp(metN.affinity + 22, -100, 100);
          if (state.npcs.filter(x => x.followed && x.alive).length < state.settings.followCap) metN.followed = true;
          addLog("romance", `【聯鑣大捷結交盟族才俊】慶功酒席上將大半紅利讓與同袍，結識並深交名士「${metN.name}」（好感 +22、聲望 +55、和睦 +10）！`, [metN.name]);
        } else {
          addLog("player", "【聯鑣讓利廣結善緣】讓利盟族贏盡九州人心（聲望 +55、和睦 +10）！");
        }
        state.resources.reputation += 55; p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100);
        if (acl) acl.relation = clamp(acl.relation + 18, -100, 100);
      } else if (a === "evt_dip_esc_fame") {
        p.militaryMerit += 45; state.fief.morale = clamp((state.fief.morale || 65) + 10, 10, 100); state.resources.reputation += 60; p.stats.mar = clamp(p.stats.mar + 2, 1, 100);
        addLog("player", "【聯軍平匪揚威官道】與友族聯手肅清官道流寇，聲威震動九州（軍功 +45、士氣 +10、聲望 +60、武藝 +2）！");
      } else if (a === "evt_dip_pat_merit") {
        p.officialMerit += 65; p.gauges.influence = clamp(p.gauges.influence + 10, 0, 100); state.resources.reputation += 55; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100);
        addLog("player", "【清流大老雪夜舉薦】朝堂重臣微服過訪秘室深談，親撰保摺盛讚我族政聲（政績 +65、權勢 +10、聲望 +55、清譽 +8）！");
      } else if (a === "evt_dip_pat_ally") {
        const metN = unmetOfficial.length ? pick(unmetOfficial) : (officialPool.length ? pick(officialPool) : null);
        if (metN) {
          metN.met = true; if (metN.relation === "陌生") metN.relation = "朝堂同僚";
          metN.affinity = clamp(metN.affinity + 24, -100, 100);
          if (state.npcs.filter(x => x.followed && x.alive).length < state.settings.followCap) metN.followed = true;
          addLog("romance", `【雪夜煮茶結朝堂盟友】與雪夜過訪的清流重臣「${metN.name}」暢論治世良策，一見如故（好感 +24、文才 +2、計謀 +2、聲望 +40）！`, [metN.name]);
        } else {
          addLog("player", "【雪夜論政收穫良多】與清流重臣徹夜對談受益匪淺（文才 +2、計謀 +2、聲望 +40）！");
        }
        p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100); state.resources.reputation += 40;
      } else if (a === "evt_dip_pat_clue") {
        p.stats.sch = clamp(p.stats.sch + 3, 1, 100); p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 8); state.resources.reputation += 35;
        if (!state.revenge.resolved) gainRevengeClue(1, "雪夜過訪的清流御史暗中移交一份黑風寨與京官往來密檔");
        else { p.officialMerit += 45; addLog("player", "【移交密檔固朝綱】清流大老暗贈朝堂秘卷助你穩固中樞根基（政績 +45、計謀 +3、忌憚 -8）！"); }
      } else if (a === "evt_dip_ban_lead") {
        state.resources.reputation += 85; p.officialMerit += 55; p.gauges.influence = clamp(p.gauges.influence + 10, 0, 100); p.mood = clamp(p.mood + 16, 0, 100);
        addLog("player", "【紫宸元日領銜賀表】九州世家公推我族領銜呈上元日賀表，天子嘉許震動朝野（聲望 +85、政績 +55、權勢 +10、心情 +16）！");
      } else if (a === "evt_dip_ban_trade") {
        state.resources.silver += 170; state.resources.reputation += 55;
        nonBanditClans.slice(0, 3).forEach(c => { c.relation = clamp(c.relation + 12, -100, 100); });
        addLog("player", "【朝會長袖善舞結諸族】趁元日大朝會串聯各郡世家簽下開春商約，獲定銀 +170 兩、聲望 +55、三家望族關係各 +12！");
      } else if (a === "evt_dip_ban_grace") {
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 10); p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100); state.resources.reputation += 60;
        addLog("player", "【謙遜奏對消帝王猜忌】殿前盛讚諸家同心護國而不獨居功，帝王深感欣慰（清譽 +12、忌憚 -10、和睦 +12、聲望 +60）！");
      }
    }
    // 10 Chaotic-Era Politics Affecting Everyday Family Life Event Handlers (evt_pol_*)
    else if (a.startsWith("evt_pol_")) {
      const notTaboo = n => n.alive && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩";
      const officialPool = state.npcs.filter(n => notTaboo(n) && (n.occId === "occ_official" || n.occId === "occ_noble"));
      const unmetOfficial = officialPool.filter(n => !n.met);
      const anyUnmet = state.npcs.filter(n => notTaboo(n) && !n.met);
      const spouses = state.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort));
      if (a === "evt_pol_tax_barter") {
        if (success) {
          state.resources.silver += 130; state.resources.grain += 12; p.stats.com = clamp(p.stats.com + 2, 1, 100);
          addLog("player", "【以糧易物繞過苛稅卡】串聯城郊莊戶暗中以物易物避開新藩過門重捐，省賺銀 +130 兩、糧草 +12 擔、商才 +2！");
        } else {
          const fine = Math.min(65, Math.floor(state.resources.silver));
          state.resources.silver -= fine;
          addLog("alert", `【稅卡盤查遭罰】暗中運貨走漏風聲遭新藩稅吏扣押罰銀 -${fine} 兩。`);
        }
      } else if (a === "evt_pol_tax_petition") {
        if (success) {
          state.resources.reputation += 55; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100); p.officialMerit += 30;
          addLog("player", "【聯名上書減免苛捐】援引舊制替滿街商民請命，迫使衙門暫緩過門重稅（聲望 +55、清譽 +10、政績 +30）！");
        } else {
          const fine = Math.min(60, Math.floor(state.resources.silver));
          state.resources.silver -= fine;
          addLog("alert", `【請命碰壁補繳苛捐】新藩軍費孔急不許減免，只得補繳灶戶捐 -${fine} 兩。`);
        }
      } else if (a === "evt_pol_tax_pay") {
        p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100);
        addLog("player", "【依令納捐保平安】繳納 70 兩過門灶戶捐換取稅差不再登門滋擾，闔府安穩度日（定力 +6）。");
      } else if (a === "evt_pol_crv_exempt") {
        if (success) {
          state.resources.reputation += 50; p.gauges.harmony = clamp(p.gauges.harmony + 10, 0, 100); p.officialMerit += 25;
          addLog("player", "【亮出官牒全府免役】憑世家門第與功名文牒依法力保僕役與街鄰免服苦役，滿坊感恩（聲望 +50、和睦 +10、政績 +25）！");
        } else {
          const fine = Math.min(65, Math.floor(state.resources.silver));
          state.resources.silver -= fine;
          addLog("alert", `【軍府刁難折銀代役】軍卒借戰事緊急故意刁難，被迫補交打點銀 -${fine} 兩方免抓丁。`);
        }
      } else if (a === "evt_pol_crv_buy") {
        p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100); p.mood = clamp(p.mood + 10, 0, 100); state.resources.reputation += 25;
        addLog("player", "【出銀雇夫免僕苦役】撥銀 80 兩繳納代役銀免去闔府男丁冒寒築城，僕役族人皆感念仁厚（和睦 +12、心情 +10、聲望 +25）。");
      } else if (a === "evt_pol_crv_send") {
        state.resources.grain = Math.max(0, state.resources.grain - 10);
        p.militaryMerit += 20; p.gauges.composure = clamp(p.gauges.composure + 5, 0, 100); p.mood = clamp(p.mood - 8, 0, 100);
        addLog("player", "【輪值應卯共度時艱】備乾糧 10 擔遣外院壯丁輪值築城應卯，獲軍府記功（軍功 +20、定力 +5，耗糧 -10、心情 -8）。");
      } else if (a === "evt_pol_gat_pass") {
        if (success) {
          state.resources.grain += 22; state.resources.reputation += 55; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); p.officialMerit += 25;
          addLog("player", "【官脈手令開門運糧】疏通城門校尉憑印放行菜米車隊並平價分鄰，解全街斷炊之危（糧草 +22、聲望 +55、清譽 +8、政績 +25）！");
        } else {
          p.stamina = clamp(p.stamina - 15, 0, 100);
          addLog("alert", "【城禁森嚴折返】政變風聲未歇，城守拒不開關，奔走一場徒耗體力 -15。");
        }
      } else if (a === "evt_pol_gat_smuggle") {
        if (success) {
          state.resources.silver += 145; state.resources.grain += 10; p.stats.sch = clamp(p.stats.sch + 2, 1, 100);
          addLog("player", "【夜走水門暗渡柴米】藉夜色自水關運回城中緊俏柴炭油鹽，賺銀 +145 兩、糧草 +10 擔、計謀 +2！");
        } else {
          const fine = Math.min(75, Math.floor(state.resources.silver));
          state.resources.silver -= fine;
          addLog("alert", `【水關巡卒截查】夜渡小船遭城防水軍盤獲，沒收罰銀 -${fine} 兩。`);
        }
      } else if (a === "evt_pol_gat_ration") {
        state.resources.grain = Math.max(0, state.resources.grain - 12);
        p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.mood = clamp(p.mood - 6, 0, 100);
        addLog("player", "【地窖粗粥靜待解禁】緊閉宅門清點存糧度過三日封城（定力 +6，耗存糧 -12 擔、心情 -6）。");
      } else if (a === "evt_pol_prg_burn") {
        if (success) {
          p.stats.sch = clamp(p.stats.sch + 3, 1, 100); p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 8); state.resources.reputation += 35;
          addLog("player", "【連夜銷箋化險為夷】密查書房燒毀舊朝敏感尺牘並換置清白帳冊，密探查無可乘（計謀 +3、忌憚 -8、聲望 +35）！");
        } else {
          p.gauges.wanted = clamp((p.gauges.wanted || 0) + 6, 0, 100); p.mood = clamp(p.mood - 8, 0, 100);
          addLog("alert", "【舊箋微露惹盤問】一頁遺漏詩帖引來捕頭盤詰半日（朝廷忌憚 +6、心情 -8）。");
        }
      } else if (a === "evt_pol_prg_patron") {
        p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 10); p.officialMerit += 25;
        const pat = unmetOfficial.length ? pick(unmetOfficial) : (officialPool.length ? pick(officialPool) : null);
        if (pat) {
          pat.met = true; if (pat.relation === "陌生") pat.relation = "朝堂保人";
          pat.affinity = clamp(pat.affinity + 14, -100, 100);
          if (state.npcs.filter(x => x.followed && x.alive).length < state.settings.followCap) pat.followed = true;
          addLog("romance", `【清流大老具結作保】備禮銀 85 兩拜會新朝朝官「${pat.name}」出具保結徹底消災（忌憚 -10、政績 +25、好感 +14）！`, [pat.name]);
        } else {
          addLog("player", "【清流大老具結作保】備禮銀 85 兩獲新朝重臣作保，闔族無虞（忌憚 -10、政績 +25）。");
        }
      } else if (a === "evt_pol_prg_hush") {
        p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100); p.mood = clamp(p.mood - 8, 0, 100);
        state.resources.reputation = Math.max(0, state.resources.reputation - 12);
        addLog("player", "【杜門噤聲避黨禍】下令闔府禁足七日靜待風頭過去，雖避過清查然商務略滯（定力 +6、聲望 -12、心情 -8）。");
      } else if (a === "evt_pol_slt_queue") {
        state.resources.silver += 55; state.resources.grain += 10; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100); state.resources.reputation += 30;
        addLog("player", "【守法領鹽兼助坊鄰】按族籍排隊領取官鹽布票並熱心代鄉鄰核冊，贏盡口碑（折銀 +55、糧草 +10、清譽 +8、聲望 +30）！");
      } else if (a === "evt_pol_slt_black") {
        if (success) {
          state.resources.silver += 165; p.stats.com = clamp(p.stats.com + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 4, 0, 100);
          addLog("player", "【暗調配額賺厚利】趁軍管配給收購調劑多餘鹽布票賺進差價 +165 兩、商才 +2（清譽 -4）！");
        } else {
          const fine = Math.min(60, Math.floor(state.resources.silver));
          state.resources.silver -= fine; p.gauges.cleanRep = clamp(p.gauges.cleanRep - 6, 0, 100);
          addLog("alert", `【稽查鹽票遭罰】黑票交易遭軍府巡差撞破，罰沒銀 -${fine} 兩、清譽 -6。`);
        }
      } else if (a === "evt_pol_slt_share") {
        state.resources.reputation += 55; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); p.stats.luc = clamp(p.stats.luc + 2, 1, 100); p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100);
        addLog("player", "【贈票濟貧口碑載道】將自家餘下綿布配額轉贈巷口孤寡貧戶，德聲傳遍郡城（聲望 +55、清譽 +12、幸運 +2、和睦 +8）！");
      } else if (a === "evt_pol_ref_rent") {
        state.resources.silver += 125; state.resources.reputation += 35;
        const guest = anyUnmet.length ? pick(anyUnmet) : (officialPool.length ? pick(officialPool) : null);
        if (guest) {
          guest.met = true; if (guest.relation === "陌生") guest.relation = "南渡舊交";
          guest.affinity = clamp(guest.affinity + 14, -100, 100);
          if (state.npcs.filter(x => x.followed && x.alive).length < state.settings.followCap) guest.followed = true;
          addLog("romance", `【平賃偏院結落難名士】將偏院民居公道賃予南逃士紳，收租 +125 兩、聲望 +35，並結識「${guest.name}」（好感 +14）！`, [guest.name]);
        } else {
          addLog("player", "【平賃偏院獲穩租】平價賃房予南渡名門收租 +125 兩、聲望 +35！");
        }
      } else if (a === "evt_pol_ref_hire") {
        p.stats.com = clamp(p.stats.com + 3, 1, 100); p.stats.lit = clamp(p.stats.lit + 2, 1, 100); state.resources.reputation += 45; p.stats.luc = clamp(p.stats.luc + 1, 1, 100);
        addLog("player", "【羅致南來巧匠書記】耗銀 65 兩趁亂網羅一流帳房與匠師入駐商號（商才 +3、文才 +2、聲望 +45、幸運 +1）！");
      } else if (a === "evt_pol_ref_watch") {
        const sellG = Math.min(12, Math.floor(state.resources.grain));
        state.resources.grain = Math.max(0, state.resources.grain - sellG);
        state.resources.silver += 115; p.stats.com = clamp(p.stats.com + 2, 1, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 2, 0, 100);
        addLog("player", `【趁高拋售餘糧落袋】撥糧 ${sellG} 擔逢高出清入銀 +115 兩、商才 +2（清譽微降 -2）。`);
      } else if (a === "evt_pol_crf_pass") {
        if (success) {
          state.resources.reputation += 45; p.gauges.influence = clamp(p.gauges.influence + 8, 0, 100); p.mood = clamp(p.mood + 12, 0, 100);
          addLog("player", "【申領巡防夜行腰牌】憑世家門第與官階獲兵馬使特批夜行腰牌，滿街稱羨（聲望 +45、權勢 +8、心情 +12）！");
        } else {
          p.gauges.composure = clamp(p.gauges.composure + 4, 0, 100);
          addLog("player", "【宵禁未批靜守家規】兵馬使嚴令軍機期暫停發牌，你從容歸府靜修（定力 +4）。");
        }
      } else if (a === "evt_pol_crf_home") {
        p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100); p.health = clamp(p.health + 8, 1, 100); p.stamina = clamp(p.stamina + 22, 0, 100);
        spouses.forEach(s => { s.affinity = clamp(s.affinity + 8, -100, 100); });
        addLog("romance", `【宵禁早歸暖閣夜話】少了長街應酬，闔府圍爐烹茶細話家常（和睦 +14、健康 +8、體力 +22${spouses.length ? `、${spouses.map(s => s.name).join("、")}好感各 +8` : ""}）！`, spouses.map(s => s.name));
      } else if (a === "evt_pol_crf_bribe") {
        p.stats.com = clamp(p.stats.com + 2, 1, 100); p.stats.sch = clamp(p.stats.sch + 2, 1, 100); p.gauges.lust = clamp((p.gauges.lust || 10) + 10, 0, 100); p.gauges.cleanRep = clamp(p.gauges.cleanRep - 3, 0, 100);
        addLog("player", "【打點巡夜暗道通行】耗銀 60 兩買通巡夜什長，夜間運貨與私訪暢通無阻（商才 +2、計謀 +2、春心 +10、清譽 -3）。");
      } else if (a === "evt_pol_amn_expand") {
        state.resources.silver += 175; p.stats.com = clamp(p.stats.com + 2, 1, 100); state.resources.reputation += 40;
        addLog("player", "【大赦免稅商號大賺】乘新帝停徵商稅半年之良機加開貨運，淨賺免稅紅利 +175 兩、商才 +2、聲望 +40！");
      } else if (a === "evt_pol_amn_feast") {
        state.resources.reputation += 75; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 12, 0, 100); p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100); p.officialMerit += 30;
        addLog("player", "【減租惠佃與民同慶】將朝廷免稅恩澤轉惠莊園農戶，滿郡傳頌仁義世家（聲望 +75、清譽 +12、和睦 +12、政績 +30）！");
      } else if (a === "evt_pol_amn_stock") {
        state.resources.grain += 32; state.inventory.items.med_heal = (state.inventory.items.med_heal || 0) + 1; p.mood = clamp(p.mood + 14, 0, 100);
        addLog("player", "【趁平價廣儲糧藥】趁恩詔市穩充盈地窖與藥房，糧草 +32 擔、金瘡玉露膏 +1、心情 +14！");
      } else if (a === "evt_pol_trc_trade") {
        state.resources.silver += 185; p.stats.com = clamp(p.stats.com + 3, 1, 100); p.mood = clamp(p.mood + 14, 0, 100);
        addLog("player", "【太平互市搶得頭彩】南北停戰重開城門，自家商貨一掃而空淨賺 +185 兩、商才 +3、心情 +14！");
      } else if (a === "evt_pol_trc_social") {
        state.resources.affectionPts += 14; p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100); p.mood = clamp(p.mood + 18, 0, 100);
        const fairNpc = anyUnmet.length ? pick(anyUnmet) : (officialPool.length ? pick(officialPool) : null);
        if (fairNpc) {
          fairNpc.met = true; if (fairNpc.relation === "陌生") fairNpc.relation = "互市結緣";
          fairNpc.affinity = clamp(fairNpc.affinity + 18, -100, 100);
          if (state.npcs.filter(x => x.followed && x.alive).length < state.settings.followCap) fairNpc.followed = true;
          addLog("romance", `【太平大集賞燈結緣】於久違的和平互市遍遊百戲茶攤，結識名士「${fairNpc.name}」（好感 +18、情意 +14、和睦 +12、心情 +18）！`, [fairNpc.name]);
        } else {
          addLog("romance", "【太平大集暢遊同歡】攜親友漫步太平互市大集，其樂融融（情意 +14、和睦 +12、心情 +18）！");
        }
      } else if (a === "evt_pol_trc_repair") {
        state.resources.reputation += 50; state.fief.morale = clamp((state.fief.morale || 65) + 10, 10, 100); p.health = clamp(p.health + 10, 1, 100); p.gauges.composure = clamp(p.gauges.composure + 8, 0, 100);
        addLog("player", "【休戰修堡未雨綢繆】趁停戰工料平價全面加固塢堡與農渠（聲望 +50、士氣 +10、健康 +10、定力 +8）！");
      } else if (a === "evt_pol_rlf_buy") {
        state.resources.grain += 36; state.resources.silver += 70; p.mood = clamp(p.mood + 14, 0, 100);
        addLog("player", "【官倉平糶充盈家庫】新任清官開倉平抑米價，滿載新米歸宅並省下大筆家用（糧草 +36 擔、省銀 +70、心情 +14）！");
      } else if (a === "evt_pol_rlf_assist") {
        p.officialMerit += 50; state.resources.reputation += 55; p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100);
        const cleanOff = unmetOfficial.length ? pick(unmetOfficial) : (officialPool.length ? pick(officialPool) : null);
        if (cleanOff) {
          cleanOff.met = true; if (cleanOff.relation === "陌生") cleanOff.relation = "清流同袍";
          cleanOff.affinity = clamp(cleanOff.affinity + 20, -100, 100);
          if (state.npcs.filter(x => x.followed && x.alive).length < state.settings.followCap) cleanOff.followed = true;
          addLog("romance", `【助清官賑糶結良緣】遣府僕維持粥棚秩序獲新任清官「${cleanOff.name}」青眼（政績 +50、聲望 +55、清譽 +10、好感 +20）！`, [cleanOff.name]);
        } else {
          addLog("player", "【助清官賑糶得青眼】襄助官府平糶治安獲官場交口稱譽（政績 +50、聲望 +55、清譽 +10）！");
        }
      } else if (a === "evt_pol_rlf_praise") {
        p.stats.lit = clamp(p.stats.lit + 2, 1, 100); p.stats.art = clamp(p.stats.art + 2, 1, 100); state.resources.reputation += 60; p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100);
        addLog("player", "【賦詩頌德政凝鄉誼】以清流詩文讚譽開倉仁政並寬慰闔府，傳為佳話（文才 +2、藝才 +2、聲望 +60、和睦 +12）！");
      }
    }
    else { state.resources.reputation += 30; addLog("player", "【市井奇遇】平安處置妥當，聲望 +30。"); }

    // Update dynamic equilibrium fortuneMeter based on event tone & actual net outcome
    const netLoss = (state.resources.silver < beforeSilver - 20) || (state.resources.reputation < beforeRep - 5) || (p.health < beforeHealth);
    let meterDelta = 0;
    if (ev.tone === "blessing") meterDelta = 18;
    else if (ev.tone === "crisis") meterDelta = (!success || netLoss) ? -22 : -6;
    else meterDelta = (!success || netLoss) ? -12 : 6;
    state.fortuneMeter = clamp((state.fortuneMeter || 0) + meterDelta, -100, 100);

    state.pendingEvent = null;
    checkAchievements();
    emit("update", state);
  }

  function travelToPrefecture(prefId) {
    if (!state || state.currentPrefId === prefId) return;
    const pref = state.prefectures.find(p => p.id === prefId);
    if (!pref) return;
    const hasEstateHere = (prefId === state.homePrefId) || (state.clanBranches || []).includes(prefId);
    const hasFastMount = state.player.equippedHorse || hasTrait(state.player, "御馬善射");
    const days = hasEstateHere ? (hasFastMount ? 1 : 2) : (hasFastMount ? 3 : 6);
    const cost = hasEstateHere ? 0 : 25;
    if (state.resources.silver < cost) return emit("toast", { kind: "crimson", title: "路費不足", body: `跨郡車馬盤纏需 ${cost} 兩。` });
    state.resources.silver -= cost;
    state.currentPrefId = prefId;
    advanceDays(days);
    const estateNote = hasEstateHere ? "（沿途歇腳自家別院／祖宅，免收車馬盤纏）" : "";
    const locals = state.npcs.filter(n => n.alive && !n.met && n.prefId === prefId && !(n.clanId === "clan_bandit" && !state.revenge.resolved) && !n.isPriorGenElder && !n.marriedToChildId && n.relation !== "先代長輩");
    if (locals.length) {
      const m = pick(locals);
      m.met = true;
      if (m.relation === "陌生") m.relation = "初識";
      const curFollowCount = state.npcs.filter(n => n.followed && n.alive).length;
      if (curFollowCount < state.settings.followCap) m.followed = true;
      addLog("romance", `【九州行旅】抵達「${pref.name}」（耗時 ${days} 日${estateNote}），於${pref.landmark}偶遇並結識了 ${m.name}！`, [m.name]);
      emit("toast", { kind: "gold", title: `抵達 ${pref.name}`, body: `於${pref.landmark}偶遇了 ${m.name}！` });
    } else {
      addLog("player", `【九州行旅】車馬疾行 ${days} 日${estateNote}，順利抵達「${pref.name} · ${pref.subtitle}」。`);
      emit("toast", { kind: "jade", title: `抵達 ${pref.name}`, body: pref.desc.slice(0, 38) + "……" });
    }
    emit("update", state);
  }

  function startTimer() {
    if (!state) return;
    state.paused = false;
    clearInterval(timerId);
    const intervals = { 1: 1100, 2: 550, 3: 240, 4: 95 };
    timerId = setInterval(() => {
      if (!state || state.paused || state.pendingEvent || state.activeDuel || state.gameOver) return;
      advanceDays(1);
    }, intervals[state.speed] || 550);
    emit("timer", { paused: false, speed: state.speed });
  }

  function pauseTimer() { if (state) state.paused = true; clearInterval(timerId); timerId = null; emit("timer", { paused: true, speed: state ? state.speed : 2 }); }
  function stopTimer() { clearInterval(timerId); timerId = null; }
  function togglePause() { if (!state) return; if (state.paused) startTimer(); else pauseTimer(); }
  function setSpeed(spd) { if (!state) return; state.speed = clamp(spd, 1, 4); if (!state.paused) startTimer(); else emit("timer", { paused: true, speed: state.speed }); }

  function saveToSlot(slotNum, silent = false) {
    if (!state) return false;
    try {
      const payload = { savedAt: new Date().toLocaleString("zh-TW"), summary: `${state.clanName} · 第${state.generation}代 ${state.player.name} · 第${state.date.year}年${state.date.month}月`, state };
      localStorage.setItem(SAVE_PREFIX + slotNum, JSON.stringify(payload));
      if (!silent) emit("toast", { kind: "jade", title: slotNum === 0 ? "自動存檔成功" : `存檔槽 ${slotNum} 已儲存`, body: payload.summary });
      return true;
    } catch (e) {
      if (!silent) emit("toast", { kind: "crimson", title: "存檔失敗", body: "瀏覽器儲存空間不足，建議改用 JSON 匯出備份。" });
      return false;
    }
  }

  function loadFromSlot(slotNum) {
    try {
      const raw = localStorage.getItem(SAVE_PREFIX + slotNum);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.state) return false;
      stopTimer();
      state = normalizeState(parsed.state);
      state.paused = true;
      emit("loaded", state);
      emit("toast", { kind: "jade", title: "讀取存檔成功", body: parsed.summary });
      return true;
    } catch (e) { return false; }
  }

  function listSaveSlots() {
    const out = [];
    for (let i = 0; i <= 5; i++) {
      try {
        const raw = localStorage.getItem(SAVE_PREFIX + i);
        if (raw) { const p = JSON.parse(raw); out.push({ slot: i, empty: false, savedAt: p.savedAt, summary: p.summary }); }
        else out.push({ slot: i, empty: true });
      } catch (e) { out.push({ slot: i, empty: true }); }
    }
    return out;
  }

  function exportJsonString() { return JSON.stringify({ exportedAt: new Date().toISOString(), state }, null, 2); }

  function importJsonString(str) {
    try {
      const parsed = JSON.parse(str);
      const s = parsed.state || parsed;
      if (!s || !s.player || !s.npcs) return false;
      stopTimer(); state = normalizeState(s); state.paused = true;
      emit("loaded", state);
      return true;
    } catch (e) { return false; }
  }

  function exportNovelHtml() {
    if (!state) return "";
    const pastHtml = (state.pastHeads || []).length
      ? `<ul>${state.pastHeads.map(h => `<li>第 ${h.generation} 代家主「${h.name}」（銘誌：${h.epitaph}）｜在位第 ${h.reignStart}–${h.reignEnd} 年｜官至${h.officialTitle}${h.martialExamTitle ? `（${h.martialExamTitle}）` : ""} · ${h.nobilityTitle} · ${h.clanTierTitle}${h.spouseNames && h.spouseNames.length ? `｜配偶：${h.spouseNames.join("、")}` : ""}</li>`).join("")}</ul>`
      : "<p>首代創業家主當政中，尚未傳位。</p>";
    const classicsHtml = (state.clanClassics || []).length
      ? state.clanClassics.map(cl => `「${cl.name}」（第 ${cl.authorGen} 代 ${cl.authorName} 著）`).join("、")
      : "尚未著書立說";
    const heirloomsHtml = (state.clanHeirlooms || []).length
      ? state.clanHeirlooms.map(hid => CLAN_HEIRLOOMS.find(x => x.id === hid)?.name || hid).join("、")
      : "尚未收錄鎮族傳家寶";
    const antiquesHtml = (state.clanAntiques || []).length
      ? state.clanAntiques.map(aid => CLAN_ANTIQUES.find(x => x.id === aid)?.name || aid).join("、")
      : "尚未收藏古玩書畫";
    const branchesHtml = (state.clanBranches || []).length
      ? state.clanBranches.map(pid => {
        const pNm = state.prefectures.find(x => x.id === pid)?.name || pid;
        const lordId = (state.branchLords || {})[pid];
        const lordC = lordId ? state.children.find(c => c.id === lordId && c.alive) : null;
        return lordC ? `${pNm}（別房房主：${lordC.name}）` : pNm;
      }).join("、")
      : "尚未設立外郡別院";
    const fiefBuiltList = FIEF_BUILDINGS.filter(fb => (state.fief?.buildings?.[fb.id] || 0) > 0).map(fb => `${fb.name} Lv.${state.fief.buildings[fb.id]}`);
    const fiefHtml = fiefBuiltList.length ? fiefBuiltList.join("、") : "尚未興建封邑基業";
    const plaquesHtml = (state.clanPlaques || []).length
      ? state.clanPlaques.map(pid => IMPERIAL_PLAQUES.find(x => x.id === pid)?.name || pid).join("、")
      : "尚未獲頒御匾";
    const tombsHtml = (state.clanTombs || []).length
      ? state.clanTombs.map(tid => ANCESTRAL_TOMBS.find(x => x.id === tid)?.name || tid).join("、")
      : "尚未興建祖陵碑林";
    const minesHtml = (state.clanMines || []).length
      ? state.clanMines.map(mid => CLAN_MINES.find(x => x.id === mid)?.name || mid).join("、")
      : "尚未領採山場礦脈";
    const factionObj = COURT_FACTIONS.find(f => f.id === (state.courtFaction || "fac_none")) || COURT_FACTIONS[0];
    const memoriesHtml = state.memories.slice().reverse().map(m => `<section class="chapter"><h3>${m.dateStr} · ${m.title}</h3>${m.paragraphs.map(pg => `<p>${pg}</p>`).join("")}</section>`).join("\n");
    const logsHtml = state.logs.slice().reverse().map(l => `<li><strong>[${l.dateStr}]</strong> ${l.text}</li>`).join("\n");
    return `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="UTF-8"><title>${state.clanName}傳記 · 世家手札</title>
<style>body{background:#0d1018;color:#e8dfd1;font-family:"Noto Serif TC",serif;max-width:880px;margin:40px auto;padding:28px;font-size:17px;line-height:2.0;}
h1,h2,h3{color:#e5c17b;border-bottom:1px solid rgba(229,193,123,.25);padding-bottom:8px;}
.chapter{margin:28px 0;padding:22px;background:rgba(255,255,255,.03);border:1px solid rgba(229,193,123,.2);border-radius:10px;}
li{margin:8px 0;color:#cfc4b2;}</style></head><body>
<h1>《${state.clanName}百年傳記》</h1>
<p>現任第 ${state.generation} 代家主：${state.player.name}（${state.player.role}${getGenerationChar(state.generation) ? ` · ${getGenerationChar(state.generation)}字輩` : ""}）｜宗族字輩詩：${state.clanGenerationPoem || "尚未刻定"}｜時年：${getDynastyEra().name}第 ${state.date.year} 年 ${state.date.month} 月｜當朝詔書：${getImperialEdict().name}｜家族位階：${getClanTier(state.resources.reputation).title}${state.isRoyalKin ? "【御封皇親家族】" : ""}｜朝堂立場：${factionObj.name}｜已解鎖成就：${(state.achievements || []).length}/${ACHIEVEMENTS.length}</p>
<h2>宗祠歷代家主與鎮族基業</h2>
${pastHtml}
<p><strong>鎮族家學典籍：</strong>${classicsHtml}</p>
<p><strong>宗祠傳家重器：</strong>${heirloomsHtml} ｜ <strong>朝廷勅賜御匾：</strong>${plaquesHtml} ｜ <strong>祖陵墓園：</strong>${tombsHtml}</p>
<p><strong>傳世古玩書畫：</strong>${antiquesHtml} ｜ <strong>九州外郡別院：</strong>${branchesHtml} ｜ <strong>山場礦脈：</strong>${minesHtml} ｜ <strong>封邑基業：</strong>${fiefHtml} ｜ <strong>出師門生故吏：</strong>文生 ${state.graduatedLitDisciples || 0} 人、武徒 ${state.graduatedMarDisciples || 0} 人 ｜ <strong>六部親批：</strong>${state.ministryDecreesDone || 0} 次 ｜ <strong>特產長約履約：</strong>${state.contractsCompleted || 0} 份 ｜ <strong>從龍定策：</strong>${state.dragonMeritsDone || 0} 次 ｜ <strong>救災活民：</strong>${state.disastersRelieved || 0} 次 ｜ <strong>子嗣良緣自薦：</strong>${state.selfMatchApproved || 0} 樁 ｜ <strong>盛會奪魁：</strong>${state.tournamentsWon || 0} 次 ｜ <strong>秘坊名品：</strong>${state.craftsProduced || 0} 批</p>
<h2>紅塵紀事與溫存篇章</h2>${memoriesHtml || "<p>暫無紅塵記憶篇章。</p>"}
<h2>世家大事編年史</h2><ul>${logsHtml}</ul></body></html>`;
  }

  // Invite a non-heterochromatic external clan/town child to study together as a clan study companion (once/month)
  function inviteStudyCompanion(npcChildId) {
    if (!state) return false;
    const p = state.player;
    const nc = (state.npcChildren || []).find(x => x.id === npcChildId && x.alive && !x.graduated);
    if (!nc) return false;
    const stamp = state.date.year * 100 + state.date.month;
    if (state.studyCompanionMonth === stamp) {
      emit("toast", { kind: "gold", title: "本月已邀伴讀", body: "每月限邀約一次他族或市井幼裔入府伴讀，請下月再邀。" });
      return false;
    }
    const cost = 35;
    if (state.resources.silver < cost) {
      emit("toast", { kind: "crimson", title: "茶點筆墨費不足", body: `設席邀約伴讀需備茶果筆墨 ${cost} 兩。` });
      return false;
    }
    if (p.stamina < 10) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "安排世家伴讀至少需 10 點體力。" });
      return false;
    }
    state.resources.silver -= cost;
    p.stamina = clamp(p.stamina - 10, 0, 100);
    state.studyCompanionMonth = stamp;
    nc.studiedCount = (nc.studiedCount || 0) + 1;
    nc.stats.lit = clamp((nc.stats.lit || 45) + 3, 1, 100);
    nc.stats.art = clamp((nc.stats.art || 45) + 2, 1, 100);

    const cl = state.clans.find(c => c.id === nc.clanId && c.id !== "clan_bandit");
    if (cl) cl.relation = clamp(cl.relation + 10, -100, 100);
    let parentNpc = state.npcs.find(n => n.alive && (n.name === nc.fatherName || n.name === nc.carrierName));
    if (!parentNpc && nc.clanId && nc.clanId !== "clan_bandit") {
      parentNpc = state.npcs.find(n => n.alive && n.clanId === nc.clanId && !n.marriedToChildId && !n.isPriorGenElder);
    }
    if (parentNpc) {
      parentNpc.met = true;
      if (parentNpc.relation === "陌生") parentNpc.relation = "初識";
      parentNpc.affinity = clamp(parentNpc.affinity + 8, -100, 100);
    }

    const youngClanKids = state.children.filter(c => c.alive && c.age >= 3 && c.age <= 17);
    let extraMsg = "";
    if (youngClanKids.length) {
      const k = pick(youngClanKids);
      k.stats.lit = clamp(k.stats.lit + 3, 1, 100);
      k.stats.art = clamp(k.stats.art + 2, 1, 100);
      k.stats.cha = clamp(k.stats.cha + 1, 1, 100);
      state.resources.reputation += 25;
      p.mood = clamp(p.mood + 8, 0, 100);
      extraMsg = `與族中子弟「${k.name}」同窗切磋（${k.name} 文才 +3、藝才 +2），家族聲望 +25`;
    } else {
      p.stats.lit = clamp(p.stats.lit + 1, 1, 100);
      p.stats.art = clamp(p.stats.art + 1, 1, 100);
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 4, 0, 100);
      state.resources.reputation += 20;
      p.mood = clamp(p.mood + 8, 0, 100);
      extraMsg = "你親自開蒙指點詩書（文才 +1、藝才 +1、清譽 +4、聲望 +20）";
    }
    unlockAchievement("ach_study_companion");
    addLog("player", `【世家伴讀 · 廣結下代香火】備茶果筆墨 35 兩邀來${cl ? cl.name : "市井"}非異瞳幼裔「${nc.name}」（${nc.age}歲）入府伴讀，${extraMsg}${cl ? `，${cl.name}關係 +10` : ""}${parentNpc ? `，其同族尊長 ${parentNpc.name} 好感 +8` : ""}！`, parentNpc ? [parentNpc.name] : []);
    emit("toast", { kind: "jade", title: `世家伴讀 · ${nc.name}`, body: `${extraMsg}${cl ? ` · ${cl.name}關係+10` : ""}！` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Train elite personal shadow guards (Lv.0 -> Lv.3) to protect the beauty protagonist from abductions & ambushes
  function trainShadowEscort() {
    if (!state) return false;
    const lv = state.escortLevel || 0;
    if (lv >= 3) {
      emit("toast", { kind: "gold", title: "玄影暗衛已臻滿階", body: "貼身玄影暗衛已達最高 Lv.3，護駕反殺無人能近身！" });
      return false;
    }
    const cost = 180 * (lv + 1);
    const p = state.player;
    if (state.resources.silver < cost) {
      emit("toast", { kind: "crimson", title: "軍費銀兩不足", body: `訓練貼身玄影暗衛至 Lv.${lv + 1} 需銀 ${cost} 兩。` });
      return false;
    }
    if (p.stamina < 15) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "親赴校場篩選訓練玄影暗衛需 15 點體力。" });
      return false;
    }
    state.resources.silver -= cost;
    p.stamina = clamp(p.stamina - 15, 0, 100);
    state.escortLevel = lv + 1;
    state.resources.reputation += 35;
    p.gauges.composure = clamp(p.gauges.composure + 6, 0, 100);
    unlockAchievement("ach_allure_shield");
    addLog("player", `【玄影護駕 · Lv.${state.escortLevel}/3】耗銀 ${cost} 兩於暗處練成第 ${state.escortLevel} 階貼身玄影暗衛！決鬥戰力永久 +${state.escortLevel * 6}，遇強擄調戲突圍與私會掩護勝算大幅提升！`);
    emit("toast", { kind: "jade", title: `玄影暗衛 Lv.${state.escortLevel}/3`, body: `護駕戰力 +${state.escortLevel * 6} · 遇劫強擄勝算大幅提高！` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Secret private tryst supporting pre-marriage courtship, married spouse getaway, and non-pure-love illicit affair with stealth intrigue
  function arrangePrivateTryst(npcId) {
    if (!state) return false;
    const npc = state.npcs.find(n => n.id === npcId && n.alive);
    if (!npc) return false;
    if (npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩") {
      emit("toast", { kind: "crimson", title: "禮法禁忌", body: `${npc.name} 乃家族長輩或姻親，不可相約私會！` });
      return false;
    }
    const mainSp = state.npcs.find(n => n.alive && n.isSpouse);
    const anySpouse = state.npcs.some(n => n.alive && (n.isSpouse || n.isSideConsort));
    if (state.modeId === "pure_love" && mainSp && mainSp.id !== npc.id) {
      emit("toast", { kind: "plum", title: "純愛專情誓約", body: `「一生一世一雙人」模式下既已迎立正室「${mainSp.name}」，不可與他人暗中私會！` });
      return false;
    }
    if (npc.affinity < 30) {
      emit("toast", { kind: "crimson", title: "情分尚淺", body: `與 ${npc.name} 邀赴暗香密約至少須好感達 30 以上（當前 ${npc.affinity}）。` });
      return false;
    }
    if (npc.trystThisMonth) {
      emit("toast", { kind: "gold", title: "本月已赴密約", body: `本月已與 ${npc.name} 悄悄私會過一次，慎防耳目待下月再約。` });
      return false;
    }
    const p = state.player;
    const cost = 20;
    if (state.resources.silver < cost) {
      emit("toast", { kind: "crimson", title: "銀兩不足", body: `打點暗閣茶酒赴密約需銀 ${cost} 兩。` });
      return false;
    }
    if (p.stamina < 12) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "避人耳目夜赴暗香密約需 12 點體力。" });
      return false;
    }
    state.resources.silver -= cost;
    p.stamina = clamp(p.stamina - 12, 0, 100);
    npc.trystThisMonth = true;
    npc.met = true;

    const isSpouseSelf = !!(npc.isSpouse || npc.isSideConsort);
    const isIllicit = !isSpouseSelf && anySpouse;
    if (isSpouseSelf) {
      npc.affinity = clamp(npc.affinity + 18, -100, 100);
      npc.synergy = clamp((npc.synergy || 0) + 10, 0, 100);
      npc.desire = clamp((npc.desire || 0) + 18, 0, 100);
      p.gauges.lust = clamp((p.gauges.lust || 10) + 16, 0, 100);
      p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100);
      p.mood = clamp(p.mood + 14, 0, 100);
      state.resources.affectionPts += 12;
      addLog("romance", `【避人私奔半日遊】與枕邊人「${npc.name}」偷換便裝甩開府僕，於城外竹溪紅亭擁吻溫存如初戀（好感 +18、默契 +10、春心 +16、和睦 +12、情意 +12）！`, [npc.name]);
      emit("toast", { kind: "plum", title: `私奔密約 · ${npc.name}`, body: "好感 +18 · 春心 +16 · 和睦 +12！" });
    } else if (isIllicit) {
      const stealthProb = clamp(Math.round(45 + p.stats.sch * 0.55 + (state.escortLevel || 0) * 6), 40, 95);
      const hidden = Math.random() * 100 < stealthProb;
      npc.affinity = clamp(npc.affinity + 20, -100, 100);
      npc.synergy = clamp((npc.synergy || 0) + 10, 0, 100);
      npc.desire = clamp((npc.desire || 0) + 22, 0, 100);
      p.gauges.lust = clamp((p.gauges.lust || 10) + 22, 0, 100);
      p.mood = clamp(p.mood + 14, 0, 100);
      state.resources.affectionPts += 14;
      if (hidden) {
        addLog("romance", `【紅牆暗香偷會 · 滴水不漏】避開府內耳目與「${npc.name}」於幽靜別院擁吻纏綿，心跳失序而無人察覺（隱秘勝算 ${stealthProb}%，好感 +20、情動 +22、春心 +22、情意 +14）！`, [npc.name]);
        emit("toast", { kind: "plum", title: `暗香偷會 · ${npc.name}`, body: "滴水不漏！好感 +20 · 春心 +22 · 情意 +14！" });
      } else {
        p.gauges.harmony = clamp(p.gauges.harmony - 10, 0, 100);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep - 4, 0, 100);
        addLog("alert", `【暗香偷會風聲微漏】與「${npc.name}」紅牆私會纏綿（好感 +20、春心 +22），返府時衣袖異香卻惹枕邊人起疑吃醋（後宅和睦 -10、清譽 -4）！`, [npc.name]);
        emit("toast", { kind: "crimson", title: "私會暗香微漏！", body: `${npc.name}好感 +20，但後宅和睦 -10、清譽 -4！` });
      }
    } else {
      npc.affinity = clamp(npc.affinity + 16, -100, 100);
      npc.synergy = clamp((npc.synergy || 0) + 8, 0, 100);
      npc.desire = clamp((npc.desire || 0) + 16, 0, 100);
      p.gauges.lust = clamp((p.gauges.lust || 10) + 16, 0, 100);
      p.mood = clamp(p.mood + 12, 0, 100);
      state.resources.affectionPts += 10;
      addLog("romance", `【婚前暗夜密約】未婚之際與「${npc.name}」避開世俗目光於月下假山相擁試探，耳語撩撥春心蕩漾（好感 +16、默契 +8、情動 +16、春心 +16、情意 +10）！`, [npc.name]);
      emit("toast", { kind: "plum", title: `婚前密約 · ${npc.name}`, body: "好感 +16 · 情動 +16 · 春心 +16！" });
    }
    unlockAchievement("ach_secret_tryst");
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Commission or forge a permanent multi-generation Clan Heirloom housed in the Ancestral Hall (Lv.2+)
  function forgeClanHeirloom(heirloomId) {
    if (!state) return false;
    const hl = CLAN_HEIRLOOMS.find(x => x.id === heirloomId);
    if (!hl) return false;
    if (!Array.isArray(state.clanHeirlooms)) state.clanHeirlooms = [];
    if (state.clanHeirlooms.includes(hl.id)) {
      emit("toast", { kind: "gold", title: "已永鎮宗祠", body: `「${hl.name}」早已供奉於世家宗祠世代傳承。` });
      return false;
    }
    if ((state.mansion.ancestral_hall || 0) < 2) {
      emit("toast", { kind: "crimson", title: "宗祠等級不足", body: "須先將「世家宗祠」擴建至 Lv.2 以上，方能設立鎮族傳家寶庫！" });
      return false;
    }
    const p = state.player;
    const reqMet = (hl.id === "hl_jade_seal" && state.resources.reputation >= 500)
      || (hl.id === "hl_inkstone" && (p.stats.lit >= 70 || (state.mansion.library || 0) >= 2))
      || (hl.id === "hl_abacus" && (p.stats.com >= 70 || state.shops.length >= 2))
      || (hl.id === "hl_blade" && (p.stats.mar >= 70 || (state.fief.troops || 0) >= 100));
    if (!reqMet) {
      emit("toast", { kind: "crimson", title: "傳家寶條件未達", body: `收錄「${hl.name}」須達成：${hl.reqText}。` });
      return false;
    }
    if (state.resources.silver < hl.cost) {
      emit("toast", { kind: "crimson", title: "工料銀兩不足", body: `延請名匠鍛造收錄「${hl.name}」需白銀 ${hl.cost} 兩。` });
      return false;
    }
    if (p.stamina < 20) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "親赴宗祠主持傳家寶開光入庫需消耗 20 點體力。" });
      return false;
    }
    state.resources.silver -= hl.cost;
    p.stamina = clamp(p.stamina - 20, 0, 100);
    state.clanHeirlooms.push(hl.id);
    state.resources.reputation += 60;
    p.mood = clamp(p.mood + 12, 0, 100);
    p.gauges.cleanRep = clamp(p.gauges.cleanRep + 4, 0, 100);
    addLog("player", `【鎮族傳家寶入庫 · ${hl.name}】第 ${state.generation} 代家主「${p.name}」耗銀 ${hl.cost} 兩於世家宗祠正式收錄鎮族重器「${hl.name}」— ${hl.desc}（世代永傳，即時聲望 +60、清譽 +4）！`);
    emit("toast", { kind: "gold", title: `鎮族重器 · ${hl.name}`, body: "已入庫宗祠世代傳承 · 聲望 +60！" });
    unlockAchievement("ach_clan_heirloom");
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Dispatch a monthly cross-prefecture clan trade caravan with escort/ally/heirloom risk-reward scaling
  function dispatchClanCaravan(routeId) {
    if (!state) return false;
    const route = CARAVAN_ROUTES.find(r => r.id === routeId);
    if (!route) return false;
    const monthStamp = state.date.year * 100 + state.date.month;
    if (state.caravanDoneMonth === monthStamp) {
      emit("toast", { kind: "gold", title: "本月商隊已出行", body: "每月限派遣一次跨郡家族商隊，請待下月清點回單後再發車。" });
      return false;
    }
    const p = state.player;
    if (state.resources.silver < route.capital) {
      emit("toast", { kind: "crimson", title: "貨本銀不足", body: `籌辦「${route.name}」跨郡貨本需白銀 ${route.capital} 兩。` });
      return false;
    }
    if (p.stamina < 10) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "核驗商單調遣商隊需消耗 10 點體力。" });
      return false;
    }
    state.resources.silver -= route.capital;
    p.stamina = clamp(p.stamina - 10, 0, 100);
    state.caravanDoneMonth = monthStamp;

    const allyCount = state.clans.filter(c => (c.allied || c.bloodPact) && c.id !== "clan_bandit").length;
    const era = getDynastyEra();
    const eraSafetyMod = (era.raidMult || 1.0) > 1.1 ? -6 : ((era.raidMult || 1.0) < 0.9 ? 5 : 0);
    const safeProb = clamp(Math.round(
      route.baseSafe
      + p.stats.com * 0.14
      + p.stats.mar * 0.10
      + (state.guards || 0) * 4
      + (state.escortLevel || 0) * 6
      + Math.min(15, allyCount * 3)
      + (hasHeirloom("hl_blade") ? 8 : 0)
      + (state.clanStance === "stance_martial" ? 6 : 0)
      + (state.fief.buildings?.fief_market || 0) * 3
      + eraSafetyMod
    ), 35, 97);

    const success = Math.random() * 100 < safeProb;
    if (success) {
      const profitMult = 1
        + Math.min(0.25, allyCount * 0.05)
        + (hasHeirloom("hl_abacus") ? 0.10 : 0)
        + (state.shops.some(s => s.typeId === "shop_bank") ? 0.08 : 0)
        + (state.courtFaction === "fac_shangfa" ? 0.08 : 0)
        + ((era.shopMult || 1.0) - 1.0) * 0.5;
      const rawGross = Math.round(randInt(route.minReturn, route.maxReturn) * profitMult);
      const edictCaravanMult = getImperialEdict().caravanMult || 1.0;
      const net = Math.round(Math.max(0, rawGross - route.capital) * edictCaravanMult);
      const gross = route.capital + net;
      state.resources.silver += gross;
      state.resources.reputation += route.repGain;
      p.stats.com = clamp(p.stats.com + route.comGain, 1, 100);
      if (route.meritGain > 0) p.militaryMerit += route.meritGain;
      if (route.grainBonus > 0) state.resources.grain += route.grainBonus;
      state.caravansCompleted = (state.caravansCompleted || 0) + 1;

      let treasureNote = "";
      if (route.treasureChance > 0 && Math.random() < route.treasureChance) {
        const missingRelics = ITEM_CATALOG.filter(i => i.type === "relic" && !state.inventory.relics.includes(i.id));
        if (route.id === "route_sea" && missingRelics.length && Math.random() < 0.45) {
          const rItem = pick(missingRelics);
          state.inventory.relics.push(rItem.id);
          treasureNote = `，商隊更從番舶淘回珍寶「${rItem.name}」`;
        } else {
          state.treasureFragments = (state.treasureFragments || 0) + 1;
          treasureNote = `，順道購得「藏寶圖殘片」一枚（累計 ${state.treasureFragments}/3）`;
        }
      }
      addLog("player", `【跨郡商隊凱旋 · ${route.name}】商隊安抵「${route.path}」（護商勝算 ${safeProb}%），售貨回籠 ${gross} 兩（淨賺 +${net} 兩）、聲望 +${route.repGain}、商才 +${route.comGain}${route.grainBonus ? `、帶回糧草 +${route.grainBonus} 擔` : ""}${route.meritGain ? `、軍功 +${route.meritGain}` : ""}${treasureNote}！`);
      emit("toast", { kind: "gold", title: `${route.name} · 淨賺 +${net} 兩`, body: `回籠 ${gross} 兩 · 聲望 +${route.repGain}${treasureNote}` });
    } else {
      const strongEscort = (state.guards || 0) >= 2 || (state.escortLevel || 0) >= 2 || hasHeirloom("hl_blade");
      const recoverRate = strongEscort ? 0.70 : 0.50;
      const recovered = Math.round(route.capital * recoverRate);
      const lost = route.capital - recovered;
      state.resources.silver += recovered;
      p.mood = clamp(p.mood - 8, 0, 100);
      if (strongEscort) p.stats.mar = clamp(p.stats.mar + 1, 1, 100);
      let clueNote = "";
      if (!state.revenge.resolved && Math.random() < 0.45) {
        gainRevengeClue(1, `商隊於「${route.path}」遭劫時辨認出黑風寨暗記`);
        clueNote = "，幸得鏢頭辨出匪幫暗記換回一條血仇線索";
      }
      addLog("alert", `【商隊遇匪折損 · ${route.name}】商隊行經亂世關隘遭流匪截殺（勝算 ${safeProb}%），${strongEscort ? "憑護院暗衛奮力護回七成貨本" : "倉促突圍僅護回半數貨本"}，淨損 ${lost} 兩、心情 -8${clueNote}！`);
      emit("toast", { kind: "crimson", title: `${route.name} 遭匪截貨 -${lost} 兩`, body: strongEscort ? "護衛奮戰保住七成貨本，武藝 +1！" : "建議添置護院、玄影暗衛或締結商盟提升護商勝算！" });
    }
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Join or switch Imperial Court Faction (once per year; leaving an active faction causes minor court backlash)
  function joinCourtFaction(factionId) {
    if (!state) return false;
    const fac = COURT_FACTIONS.find(f => f.id === factionId);
    if (!fac) return false;
    const cur = state.courtFaction || "fac_none";
    if (cur === fac.id) {
      emit("toast", { kind: "gold", title: "已是此派立場", body: `你當前立場已為「${fac.name}」。` });
      return false;
    }
    const p = state.player;
    if (fac.id !== "fac_none" && p.officialRank < 1 && state.resources.reputation < 120) {
      emit("toast", { kind: "crimson", title: "資歷未足", body: "須入仕任官或家族晉升「寒門立戶（聲望≥120）」後方可投身朝堂派系。" });
      return false;
    }
    if (state.factionChangedYear === state.date.year) {
      emit("toast", { kind: "gold", title: "本年已更易派系", body: "朝堂立場不可朝秦暮楚，每年限調整一次派系立場！" });
      return false;
    }
    const leavingOld = cur !== "fac_none";
    state.courtFaction = fac.id;
    state.factionChangedYear = state.date.year;
    let penaltyNote = "";
    if (leavingOld) {
      p.gauges.cleanRep = clamp(p.gauges.cleanRep - 4, 0, 100);
      p.gauges.wanted = clamp((p.gauges.wanted || 0) + 4, 0, 100);
      penaltyNote = "（脫離舊黨引來些許非議：清譽 -4、朝廷忌憚 +4）";
    } else {
      state.resources.reputation += 25;
      p.gauges.influence = clamp(p.gauges.influence + 5, 0, 100);
    }
    addLog("player", `【朝堂派系立盟】正式確立朝野立場為「${fac.name}」— ${fac.perk}${penaltyNote}`);
    emit("toast", { kind: "gold", title: `投身 ${fac.name.split(" · ")[0]}`, body: fac.perk });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Monthly active political maneuver unique to the player's current Imperial Court Faction
  function doFactionAction() {
    if (!state) return false;
    const cur = state.courtFaction || "fac_none";
    const fac = COURT_FACTIONS.find(f => f.id === cur);
    if (!fac || cur === "fac_none") {
      emit("toast", { kind: "gold", title: "尚未加入派系", body: "孤臣中立無派系聯動，若欲動用派系資源請先擇一派系加入。" });
      return false;
    }
    const monthStamp = state.date.year * 100 + state.date.month;
    if (state.factionActionMonth === monthStamp) {
      emit("toast", { kind: "gold", title: "本月已行派系運作", body: "每月限推動一次派系政治運作，請待下月再行聯絡同僚。" });
      return false;
    }
    const p = state.player;
    if (state.resources.silver < 40) {
      emit("toast", { kind: "crimson", title: "打點銀不足", body: "推動朝堂派系運作需茶會打點銀 40 兩。" });
      return false;
    }
    if (p.stamina < 10) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "奔走朝堂聯絡派系同僚需消耗 10 點體力。" });
      return false;
    }
    state.resources.silver -= 40;
    p.stamina = clamp(p.stamina - 10, 0, 100);
    state.factionActionMonth = monthStamp;

    if (cur === "fac_qingliu") {
      p.officialMerit += 32;
      state.resources.reputation += 25;
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 4, 0, 100);
      p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 5);
      addLog("player", "【清流派系 · 聯名清議】與翰林御史同僚互相舉譽清議，政績 +32、聲望 +25、清譽 +4、朝廷忌憚 -5！");
      emit("toast", { kind: "jade", title: "清流聯名舉薦成功", body: "政績 +32 · 聲望 +25 · 清譽 +4 · 忌憚 -5！" });
    } else if (cur === "fac_junzhen") {
      p.militaryMerit += 35;
      state.fief.morale = clamp((state.fief.morale || 65) + 8, 10, 100);
      state.resources.grain += 15;
      addLog("player", "【軍勳派系 · 軍鎮互保】與邊關將門合營協防交換軍報，軍功 +35、私兵士氣 +8、獲撥軍糧 +15 擔！");
      emit("toast", { kind: "gold", title: "軍鎮互保演兵大成", body: "軍功 +35 · 士氣 +8 · 軍糧 +15 擔！" });
    } else if (cur === "fac_shangfa") {
      const saltEarn = randInt(135, 180);
      const netGain = saltEarn - 40;
      state.resources.silver += saltEarn;
      p.stats.com = clamp(p.stats.com + 2, 1, 100);
      p.gauges.wanted = clamp((p.gauges.wanted || 0) + 2, 0, 100);
      addLog("player", `【商閥派系 · 批領鹽引】藉戶部鹽鐵舊誼批領官鹽專引套現，淨賺白銀 +${netGain} 兩（實收 ${saltEarn} 兩）、商才 +2，忌憚微增 +2！`);
      emit("toast", { kind: "gold", title: `官鹽專引淨賺 +${netGain} 兩`, body: "商才 +2 · 朝廷忌憚微增 +2！" });
    }
    unlockAchievement("ach_court_faction");
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Recruit a young scholar (lit) or martial apprentice (mar) into the Clan Academy (graduates in 12 study-months)
  function recruitClanDisciple(track) {
    if (!state) return false;
    const isLit = track === "lit";
    if (isLit && (state.mansion.school || 0) < 1) {
      emit("toast", { kind: "crimson", title: "尚無家族私塾", body: "須先於「府邸」修復家族私塾 Lv.1 以上方可招收文脈門生！" });
      return false;
    }
    if (!isLit && (state.mansion.martial_yard || 0) < 1) {
      emit("toast", { kind: "crimson", title: "尚無演武場", body: "須先於「府邸」修築演武場 Lv.1 以上方可招收武門弟子！" });
      return false;
    }
    if (!Array.isArray(state.clanDisciples)) state.clanDisciples = [];
    const cap = Math.min(6, (state.mansion.school || 0) + (state.mansion.martial_yard || 0));
    if (state.clanDisciples.length >= cap) {
      emit("toast", { kind: "gold", title: "門生名額已滿", body: `目前書院與演武場最多同時收徒 ${cap} 名（上限 6 名），可擴建私塾或演武場提升名額。` });
      return false;
    }
    const p = state.player;
    if (state.resources.silver < 65) {
      emit("toast", { kind: "crimson", title: "束脩資費不足", body: "招收並安頓門生食宿筆墨需 65 兩白銀。" });
      return false;
    }
    if (p.stamina < 10) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "親自主持拜師考核收徒需消耗 10 點體力。" });
      return false;
    }
    state.resources.silver -= 65;
    p.stamina = clamp(p.stamina - 10, 0, 100);
    const dName = popAllowedChildName();
    state.clanDisciples.push({
      id: "disc_" + Date.now() + "_" + randInt(10, 99),
      name: dName,
      track: isLit ? "lit" : "mar",
      studyMonths: 0,
      enrolledYear: state.date.year
    });
    state.resources.reputation += 15;
    addLog("player", `【宗族書院收徒】招收俊秀子弟「${dName}」拜入門下修習${isLit ? "科舉經史文脈" : "沙場弓馬武脈"}（現有在學門生 ${state.clanDisciples.length}/${cap} 名，積滿 12 課進度即出師立業）！`);
    emit("toast", { kind: "jade", title: `收徒成功 · ${dName}`, body: `${isLit ? "文脈門生" : "武門弟子"}入學 · 聲望 +15！` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Monthly personal clan academy lecture accelerating all active disciples (+2 study months)
  function lectureDisciples() {
    if (!state) return false;
    if (!Array.isArray(state.clanDisciples) || !state.clanDisciples.length) {
      emit("toast", { kind: "gold", title: "尚無在學門生", body: "宗族書院目前並無在學門生，請先招收門生再行升帳講學。" });
      return false;
    }
    const monthStamp = state.date.year * 100 + state.date.month;
    if (state.discipleLectureMonth === monthStamp) {
      emit("toast", { kind: "gold", title: "本月已升堂講學", body: "本月已親授書院門生課業，請待下月再行點撥。" });
      return false;
    }
    const p = state.player;
    if (p.stamina < 12) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "親赴書院講學解惑需消耗 12 點體力。" });
      return false;
    }
    p.stamina = clamp(p.stamina - 12, 0, 100);
    state.discipleLectureMonth = monthStamp;
    state.clanDisciples.forEach(d => { d.studyMonths = (d.studyMonths || 0) + 2; });
    const hasLit = state.clanDisciples.some(d => d.track === "lit");
    if (hasLit) p.stats.lit = clamp(p.stats.lit + 1, 1, 100);
    else p.stats.mar = clamp(p.stats.mar + 1, 1, 100);
    p.gauges.cleanRep = clamp(p.gauges.cleanRep + 3, 0, 100);
    state.resources.reputation += 18;
    addLog("player", `【家主親授講學】升堂為 ${state.clanDisciples.length} 位在學門生解惑點撥，全體門生學業進度 +2、家主教學相長（${hasLit ? "文才" : "武藝"} +1、清譽 +3、聲望 +18）！`);
    emit("toast", { kind: "gold", title: "書院講學教學相長", body: "全體門生進度 +2 · 清譽 +3 · 聲望 +18！" });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Annual Imperial Court contribution (grain relief, war chest silver, or private troops) to earn prestige & slash wanted
  function contributeToCourt(tributeId) {
    if (!state) return false;
    const trib = IMPERIAL_TRIBUTES.find(t => t.id === tributeId);
    if (!trib) return false;
    if (state.courtTributeYear === state.date.year) {
      emit("toast", { kind: "gold", title: "本年已行捐輸勤王", body: "每年限向朝廷呈獻一次大宗捐輸或勤王助邊，請待來年再行奏報。" });
      return false;
    }
    const p = state.player;
    if (p.stamina < 15) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "押運朝廷捐輸與上表奏報需消耗 15 點體力。" });
      return false;
    }
    if (trib.id === "trib_grain") {
      if (state.resources.grain < 60) {
        emit("toast", { kind: "crimson", title: "存糧不足", body: "開倉輸糧賑濟京畿須備存糧 60 擔。" });
        return false;
      }
      state.resources.grain -= 60;
      p.stamina = clamp(p.stamina - 15, 0, 100);
      state.courtTributeYear = state.date.year;
      state.tributesDone = (state.tributesDone || 0) + 1;
      state.resources.reputation += 95;
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100);
      p.officialMerit += 55;
      p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 12);
      addLog("player", `【勤王輸糧 · 賑濟京畿】開倉捐出存糧 60 擔解京畿荒急，天子降旨嘉勉（聲望 +95、清譽 +10、政績 +55、朝廷忌憚 -12）！`);
      emit("toast", { kind: "gold", title: "開倉輸糧獲天子嘉勉", body: "聲望 +95 · 清譽 +10 · 政績 +55 · 忌憚 -12！" });
    } else if (trib.id === "trib_silver") {
      if (state.resources.silver < 380) {
        emit("toast", { kind: "crimson", title: "銀兩不足", body: "捐輸朔邊軍餉需白銀 380 兩。" });
        return false;
      }
      state.resources.silver -= 380;
      p.stamina = clamp(p.stamina - 15, 0, 100);
      state.courtTributeYear = state.date.year;
      state.tributesDone = (state.tributesDone || 0) + 1;
      p.militaryMerit += 75;
      state.resources.reputation += 85;
      p.gauges.influence = clamp(p.gauges.influence + 8, 0, 100);
      p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 10);
      addLog("player", `【捐輸軍餉 · 助邊平亂】慷慨捐銀 380 兩充作朔邊軍費，朝野震動（軍功 +75、聲望 +85、權勢 +8、朝廷忌憚 -10）！`);
      emit("toast", { kind: "gold", title: "捐餉助邊大獲嘉獎", body: "軍功 +75 · 聲望 +85 · 權勢 +8 · 忌憚 -10！" });
    } else if (trib.id === "trib_troops") {
      if ((state.fief.troops || 0) < 60) {
        emit("toast", { kind: "crimson", title: "私兵不足", body: "撥遣 40 名義勇北上勤王須府中現有私兵達 60 人以上（免致本宅空虛）。" });
        return false;
      }
      state.fief.troops -= 40;
      p.stamina = clamp(p.stamina - 15, 0, 100);
      state.courtTributeYear = state.date.year;
      state.tributesDone = (state.tributesDone || 0) + 1;
      p.militaryMerit += 120;
      state.resources.reputation += 110;
      p.gauges.influence = clamp(p.gauges.influence + 10, 0, 100);
      p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 15);
      addLog("player", `【撥遣義勇 · 戍邊勤王】抽調 40 名精銳家族私兵赴邊勤王，龍顏大悅疑忌頓消（軍功 +120、聲望 +110、權勢 +10、朝廷忌憚 -15）！`);
      emit("toast", { kind: "gold", title: "撥兵勤王 · 疑忌頓消", body: "軍功 +120 · 聲望 +110 · 權勢 +10 · 忌憚 -15！" });
    }
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Establish a permanent Clan Branch estate in a pacified outside prefecture (max 4 branches)
  function establishClanBranch(prefId) {
    if (!state) return false;
    const pref = state.prefectures.find(p => p.id === prefId);
    if (!pref) return false;
    if (!Array.isArray(state.clanBranches)) state.clanBranches = [];
    if (prefId === state.homePrefId) {
      emit("toast", { kind: "gold", title: "此為家族祖宅本郡", body: `${pref.name}乃${state.clanName}祖宅所在，無須再設外郡別院。` });
      return false;
    }
    if (!pref.pacified) {
      emit("toast", { kind: "crimson", title: "亂匪未平不可置產", body: `${pref.name}尚處「${pref.status}」，請先領兵平叛收復後再設立世家別院！` });
      return false;
    }
    if (state.clanBranches.includes(prefId)) {
      emit("toast", { kind: "gold", title: "已設外郡別院", body: `我族早已於${pref.name}置立外郡別院商館。` });
      return false;
    }
    if (state.clanBranches.length >= 4) {
      emit("toast", { kind: "gold", title: "外郡別院已達四處上限", body: "九州四方皆已設妥世家別院據點，足敷調度。" });
      return false;
    }
    const tier = getClanTier(state.resources.reputation);
    if (tier.rank < 3) {
      emit("toast", { kind: "crimson", title: "族階未足", body: "須家族晉升「縣中大戶」（3 階，聲望≥350）後方可跨郡設立外郡別院。" });
      return false;
    }
    const cost = 480;
    if (state.resources.silver < cost) {
      emit("toast", { kind: "crimson", title: "置產銀兩不足", body: `於「${pref.name}」置辦外郡別院與商館據點需白銀 ${cost} 兩。` });
      return false;
    }
    const p = state.player;
    if (p.stamina < 15) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "跨郡勘定別院與掛匾開張需消耗 15 點體力。" });
      return false;
    }
    state.resources.silver -= cost;
    p.stamina = clamp(p.stamina - 15, 0, 100);
    state.clanBranches.push(prefId);
    state.resources.reputation += 70;
    p.gauges.influence = clamp(p.gauges.influence + 5, 0, 100);
    addLog("player", `【遍佈九州 · 設立外郡別院】耗銀 ${cost} 兩於「${pref.name}」置立${state.clanName}外郡別院（已設 ${state.clanBranches.length}/4 處）！今後赴此郡免車馬銀且日行減半、當地進貨 -4%、每月穩定創收 +65 兩與聲望 +10！`);
    emit("toast", { kind: "gold", title: `${pref.name}別院落成！`, body: "月入 +65 兩 · 聲望 +10 · 往返免費加速 · 進貨 -4%！" });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Swear formal brotherhood (Jinlan oath) with a trusted non-romantic male NPC (max 3 sworn brothers; works in pure_love mode)
  function swearBrotherhood(npcId) {
    if (!state) return false;
    const npc = state.npcs.find(n => n.id === npcId && n.alive);
    if (!npc) return false;
    if (npc.isSwornBrother) {
      emit("toast", { kind: "gold", title: "早已義結金蘭", body: `${npc.name} 已是你八拜之交的金蘭義兄弟。` });
      return false;
    }
    if (npc.isSpouse || npc.isSideConsort) {
      emit("toast", { kind: "plum", title: "已有琴瑟之盟", body: `${npc.name} 乃府中正側枕邊人，已結白首之盟無須另結金蘭。` });
      return false;
    }
    if (npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩") {
      emit("toast", { kind: "crimson", title: "長幼尊卑有別", body: `${npc.name} 乃家族長輩或族姻親家，輩分不同不可結拜為兄弟。` });
      return false;
    }
    if (npc.clanId === "clan_bandit" && !state.revenge.resolved && npc.affinity < 85) {
      emit("toast", { kind: "crimson", title: "血仇未雪", body: `${npc.name} 身屬黑風匪眾，血仇未解前須好感達 85 以上方可化敵為兄。` });
      return false;
    }
    const curSworn = state.npcs.filter(n => n.alive && n.isSwornBrother).length;
    if (curSworn >= 3) {
      emit("toast", { kind: "gold", title: "金蘭譜已滿三席", body: "金蘭八拜貴在肝膽相照，每代家主最多結拜三位生死義兄弟。" });
      return false;
    }
    if (npc.affinity < 65) {
      emit("toast", { kind: "crimson", title: "交情未深", body: `與 ${npc.name} 焚香歃酒義結金蘭須好感達 65 以上（當前 ${npc.affinity}）。` });
      return false;
    }
    const p = state.player;
    const cost = 80;
    if (state.resources.silver < cost) {
      emit("toast", { kind: "crimson", title: "香案酒禮銀不足", body: `備辦焚香金蘭譜與好酒設誓需銀 ${cost} 兩。` });
      return false;
    }
    if (p.stamina < 10) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "設香案行八拜之禮需消耗 10 點體力。" });
      return false;
    }
    state.resources.silver -= cost;
    p.stamina = clamp(p.stamina - 10, 0, 100);
    npc.isSwornBrother = true;
    npc.met = true;
    npc.followed = true;
    npc.relation = "金蘭義兄弟";
    npc.affinity = clamp(npc.affinity + 14, -100, 100);
    npc.synergy = clamp((npc.synergy || 0) + 18, 0, 100);
    state.resources.reputation += 45;
    p.mood = clamp(p.mood + 14, 0, 100);
    const clan = state.clans.find(c => c.id === npc.clanId && c.id !== "clan_bandit");
    if (clan) clan.relation = clamp(clan.relation + 15, -100, 100);
    addLog("romance", `【義結金蘭 · 八拜之交】耗銀 ${cost} 兩於香案前與「${npc.name}」焚香歃酒、互換金蘭譜，結為亂世生死義兄弟！今後每月皆依其專長助益我族（聲望 +6 與政績／軍功／銀兩），且戰陣策論同袍合擊 +20%！`, [npc.name]);
    emit("toast", { kind: "gold", title: `義結金蘭 · ${npc.name}`, body: "每月專長相助 · 決鬥同袍合擊 +20% · 永不醋海生波！" });
    unlockAchievement("ach_sworn_brothers");
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Bid and acquire a permanent multi-generation Clan Antique at the monthly antique auction
  function bidClanAntique(antiqueId) {
    if (!state) return false;
    const ant = CLAN_ANTIQUES.find(x => x.id === antiqueId);
    if (!ant) return false;
    if (!Array.isArray(state.clanAntiques)) state.clanAntiques = [];
    if (state.clanAntiques.includes(ant.id)) {
      emit("toast", { kind: "gold", title: "已入藏書齋", body: `「${ant.name}」早已珍藏於${state.clanName}博物雅室。` });
      return false;
    }
    if ((state.mansion.main_hall || 0) < 1) {
      emit("toast", { kind: "crimson", title: "尚無正房陳設", body: "須先修復祖宅「正房主宅 Lv.1」以上，方有雅室陳設傳世古玩書畫！" });
      return false;
    }
    const monthStamp = state.date.year * 100 + state.date.month;
    if (state.antiqueBidMonth === monthStamp) {
      emit("toast", { kind: "gold", title: "本月雅集已畢", body: "九州古玩雅集每月限競購一件珍寶，請待下月開拍。" });
      return false;
    }
    const p = state.player;
    if (state.resources.silver < ant.cost) {
      emit("toast", { kind: "crimson", title: "競價銀兩不足", body: `拍下「${ant.name}」須備白銀 ${ant.cost} 兩。` });
      return false;
    }
    if (p.stamina < 10) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "親赴九州古玩雅集鑑賞舉牌需消耗 10 點體力。" });
      return false;
    }
    state.resources.silver -= ant.cost;
    p.stamina = clamp(p.stamina - 10, 0, 100);
    state.antiqueBidMonth = monthStamp;
    state.clanAntiques.push(ant.id);
    state.resources.reputation += 45;
    p.gauges.cleanRep = clamp(p.gauges.cleanRep + 4, 0, 100);
    p.stats.art = clamp(p.stats.art + 2, 1, 100);
    const fullNote = state.clanAntiques.length >= CLAN_ANTIQUES.length ? "（六大傳世珍品全集共鳴達成，每月額外聲望 +12！）" : "";
    addLog("player", `【古玩雅集競寶 · ${ant.name}】耗銀 ${ant.cost} 兩於九州古玩拍賣會力壓群雄拍下「${ant.name}（${ant.category}）」— ${ant.desc}（即時聲望 +45、清譽 +4、藝才 +2）${fullNote}`);
    emit("toast", { kind: "gold", title: `入藏珍寶 · ${ant.name}`, body: `已收藏 ${state.clanAntiques.length}/${CLAN_ANTIQUES.length} 件 · 聲望 +45 · 藝才 +2！` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Annual Clan Assembly presided over by the Head to direct education, audit, harmony, or defense
  function holdAnnualClanAssembly(agendaId) {
    if (!state) return false;
    const ag = CLAN_ASSEMBLY_AGENDAS.find(x => x.id === agendaId);
    if (!ag) return false;
    if ((state.mansion.main_hall || 0) < 1 && (state.mansion.ancestral_hall || 0) < 1) {
      emit("toast", { kind: "crimson", title: "尚無議事廳堂", body: "須先修復「正房主宅」或「世家宗祠」Lv.1 以上方可召開年度宗族大議！" });
      return false;
    }
    if (state.clanAssemblyYear === state.date.year) {
      emit("toast", { kind: "gold", title: "本年族會已畢", body: "今年年度宗族大議已圓滿召開，待來年開歲再行統籌。" });
      return false;
    }
    const p = state.player;
    const cost = 50;
    if (state.resources.silver < cost) {
      emit("toast", { kind: "crimson", title: "議事茶酒銀不足", body: `召開年度宗族大議備茶果席面需白銀 ${cost} 兩。` });
      return false;
    }
    if (p.stamina < 12) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "親自主持年度宗族大議需消耗 12 點體力。" });
      return false;
    }
    state.resources.silver -= cost;
    p.stamina = clamp(p.stamina - 12, 0, 100);
    state.clanAssemblyYear = state.date.year;

    if (ag.id === "asm_scholars") {
      const kids = state.children.filter(c => c.alive);
      kids.forEach(c => {
        c.stats.lit = clamp((c.stats.lit || 20) + 3, 1, 100);
        c.stats.sch = clamp((c.stats.sch || 20) + 2, 1, 100);
      });
      (state.clanDisciples || []).forEach(d => { d.studyMonths = (d.studyMonths || 0) + 3; });
      p.stats.lit = clamp(p.stats.lit + 2, 1, 100);
      state.resources.reputation += 35;
      addLog("player", `【年度宗族大議 · 興學考課】親考全族 ${kids.length} 位子嗣（文才 +3、計謀 +2）並督課 ${(state.clanDisciples || []).length} 位門生（進度 +3），家主文才 +2、聲望 +35！`);
      emit("toast", { kind: "gold", title: "族會 · 興學考課圓滿", body: `子嗣與門生齊進 · 家主文才 +2 · 聲望 +35！` });
    } else if (ag.id === "asm_audit") {
      const recovered = 120 + state.shops.length * 35 + state.farms.length * 30;
      state.resources.silver += recovered;
      p.stats.com = clamp(p.stats.com + 2, 1, 100);
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 4, 0, 100);
      p.officialMerit += 20;
      addLog("player", `【年度宗族大議 · 清查帳目】召集各商鋪掌櫃與莊頭逐頁核帳，追回盈餘與漏銀 +${recovered} 兩（淨入 +${recovered - cost} 兩）、商才 +2、清譽 +4、政績 +20！`);
      emit("toast", { kind: "jade", title: `清帳追銀 +${recovered} 兩`, body: `淨賺 +${recovered - cost} 兩 · 商才 +2 · 清譽 +4！` });
    } else if (ag.id === "asm_harmony") {
      const innerCircle = state.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort || n.isRetainer || n.isSwornBrother));
      innerCircle.forEach(n => { n.affinity = clamp(n.affinity + 8, -100, 100); });
      p.gauges.harmony = clamp(p.gauges.harmony + 14, 0, 100);
      p.mood = clamp(p.mood + 14, 0, 100);
      state.resources.affectionPts += 12;
      addLog("romance", `【年度宗族大議 · 家法聯歡】設席慰勞正側室、門客與金蘭義兄弟共 ${innerCircle.length} 人（好感各 +8、後宅和睦 +14、心情 +14、情意 +12），闔府同心！`);
      emit("toast", { kind: "plum", title: "族會 · 闔府聯歡融融", body: `${innerCircle.length} 位核心親友全體好感 +8 · 和睦 +14！` });
    } else if (ag.id === "asm_defense") {
      state.resources.grain += 28;
      state.fief.morale = clamp((state.fief.morale || 65) + 12, 10, 100);
      p.militaryMerit += 30;
      p.stats.mar = clamp(p.stats.mar + 2, 1, 100);
      state.resources.reputation += 30;
      addLog("player", "【年度宗族大議 · 整軍備荒】合族議定亂世備荒與塢堡防務，籌足粗糧 +28 擔、私兵士氣 +12、軍功 +30、武藝 +2、聲望 +30！");
      emit("toast", { kind: "gold", title: "族會 · 整軍備荒完成", body: "糧草 +28 擔 · 士氣 +12 · 軍功 +30 · 武藝 +2！" });
    }
    unlockAchievement("ach_clan_assembly");
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Brew a Clan Apothecary tonic (monthly limit; requires warm_spring Lv.1, shop_perfume, or main_hall Lv.2)
  function brewClanTonic(tonicId, targetNpcId = null) {
    if (!state) return false;
    const tonic = CLAN_TONICS.find(t => t.id === tonicId);
    if (!tonic) return false;
    const hasFacility = (state.mansion.warm_spring || 0) >= 1
      || (state.mansion.main_hall || 0) >= 2
      || state.shops.some(s => s.typeId === "shop_perfume");
    if (!hasFacility) {
      emit("toast", { kind: "crimson", title: "尚無煎藥藥坊", body: "須先修復「湯泉藥浴 Lv.1」、「正房主宅 Lv.2」或名下置辦「玉露香粉店」方可開爐煉藥！" });
      return false;
    }
    const monthStamp = state.date.year * 100 + state.date.month;
    if (state.tonicBrewMonth === monthStamp) {
      emit("toast", { kind: "gold", title: "本月藥爐已封", body: "宗族秘藥養生館每月限開爐煉製一劑，請待下月再煉。" });
      return false;
    }
    const p = state.player;
    let targetNpc = null;
    if (tonic.id === "tonic_longevity") {
      if (targetNpcId && targetNpcId !== "player") {
        targetNpc = state.npcs.find(n => n.id === targetNpcId && n.alive && (n.isSpouse || n.isSideConsort || n.isSwornBrother));
        if (!targetNpc) {
          emit("toast", { kind: "crimson", title: "服用對象不符", body: "延壽膏僅供家主本人、在世正側室或金蘭義兄弟進補。" });
          return false;
        }
        if ((targetNpc.longevityDoses || 0) >= 2) {
          emit("toast", { kind: "gold", title: "已達延壽上限", body: `${targetNpc.name} 已服滿兩劑延壽膏（累計延壽 +10 歲），藥力已臻飽滿！` });
          return false;
        }
      } else if ((p.longevityDoses || 0) >= 2) {
        emit("toast", { kind: "gold", title: "已達延壽上限", body: "家主本人已服滿兩劑延壽膏（累計延壽 +10 歲），藥力已臻飽滿！" });
        return false;
      }
    }
    if (state.resources.silver < tonic.cost) {
      emit("toast", { kind: "crimson", title: "藥材銀兩不足", body: `煉製「${tonic.name}」需白銀 ${tonic.cost} 兩。` });
      return false;
    }
    if (state.resources.grain < tonic.grainCost) {
      emit("toast", { kind: "crimson", title: "藥引存糧不足", body: `熬煮「${tonic.name}」需粗糧 ${tonic.grainCost} 擔作為藥膳米湯。` });
      return false;
    }
    if (p.stamina < tonic.stamina) {
      emit("toast", { kind: "crimson", title: "體力不足", body: `親督火候煉藥需消耗 ${tonic.stamina} 點體力。` });
      return false;
    }

    state.resources.silver -= tonic.cost;
    state.resources.grain -= tonic.grainCost;
    p.stamina = clamp(p.stamina - tonic.stamina, 0, 100);
    state.tonicBrewMonth = monthStamp;
    state.tonicsBrewed = (state.tonicsBrewed || 0) + 1;

    if (tonic.id === "tonic_longevity") {
      if (targetNpc) {
        targetNpc.lifespan = (targetNpc.lifespan || 75) + 5;
        targetNpc.longevityDoses = (targetNpc.longevityDoses || 0) + 1;
        targetNpc.affinity = clamp(targetNpc.affinity + 10, -100, 100);
        p.mood = clamp(p.mood + 10, 0, 100);
        if (targetNpc.isSpouse || targetNpc.isSideConsort) p.gauges.harmony = clamp(p.gauges.harmony + 8, 0, 100);
        addLog("romance", `【杏林延年 · ${tonic.name}】耗銀 ${tonic.cost} 兩親為「${targetNpc.name}」熬製千年參茸延壽膏！其壽元上限永久 +5 歲至 ${targetNpc.lifespan} 歲（已服 ${targetNpc.longevityDoses}/2 劑、好感 +10、心情 +10）！`, [targetNpc.name]);
        emit("toast", { kind: "jade", title: `${targetNpc.name} 延壽 +5 歲`, body: `壽元上限增至 ${targetNpc.lifespan} 歲 · 好感 +10！` });
      } else {
        p.lifespan = (p.lifespan || 78) + 5;
        p.longevityDoses = (p.longevityDoses || 0) + 1;
        p.health = clamp(p.health + 16, 1, 100);
        p.mood = clamp(p.mood + 8, 0, 100);
        addLog("player", `【杏林延年 · ${tonic.name}】耗銀 ${tonic.cost} 兩親服千年參茸延壽膏固本培元！家主壽元上限永久 +5 歲至 ${p.lifespan} 歲（已服 ${p.longevityDoses}/2 劑、健康 +16）！`);
        emit("toast", { kind: "jade", title: "家主延壽 +5 歲！", body: `壽元上限增至 ${p.lifespan} 歲 · 健康 +16！` });
      }
    } else if (tonic.id === "tonic_fetal") {
      state.inventory.items.med_fetus = (state.inventory.items.med_fetus || 0) + 2;
      let healedCount = 0;
      if (p.pregnancy) {
        p.pregnancy.fetalHealth = clamp(p.pregnancy.fetalHealth + 15, 20, 100);
        healedCount += 1;
      }
      state.npcs.filter(n => n.alive && n.pregnancy).forEach(n => {
        n.pregnancy.fetalHealth = clamp(n.pregnancy.fetalHealth + 15, 20, 100);
        healedCount += 1;
      });
      p.gauges.harmony = clamp(p.gauges.harmony + 6, 0, 100);
      addLog("player", `【宗族秘方 · ${tonic.name}】煉成紫蘇安胎飲 +2 瓶入庫${healedCount > 0 ? `，並為全府 ${healedCount} 位有孕之人即時穩固胎象 +15%` : ""}（後宅和睦 +6）！`);
      emit("toast", { kind: "jade", title: "煉成玉露保脈安胎散", body: `紫蘇安胎飲 +2 瓶${healedCount > 0 ? ` · ${healedCount} 人胎象 +15%` : ""}！` });
    } else if (tonic.id === "tonic_beauty") {
      p.health = clamp(p.health + 22, 1, 100);
      p.gauges.injury = 0;
      p.mood = clamp(p.mood + 14, 0, 100);
      p.stats.cha = clamp(p.stats.cha + 2, 1, 100);
      p.gauges.allure = clamp((p.gauges.allure || 40) + 4, 0, 100);
      addLog("player", `【宗族秘方 · ${tonic.name}】服下九花駐春玉露丸，氣色瑩潤勝雪（健康 +22、傷病全癒、心情 +14、魅力 +2、艷名 +4）！`);
      emit("toast", { kind: "plum", title: "服下九花駐春玉露丸", body: "健康 +22 · 傷病全癒 · 魅力 +2！" });
    } else if (tonic.id === "tonic_marrow") {
      p.stamina = 100;
      p.health = clamp(p.health + 16, 1, 100);
      p.gauges.injury = 0;
      p.stats.mar = clamp(p.stats.mar + 2, 1, 100);
      p.gauges.composure = clamp((p.gauges.composure || 50) + 6, 0, 100);
      addLog("player", `【宗族秘方 · ${tonic.name}】以易筋洗髓固元湯藥浴行功，筋骨煥然一新（體力回滿 100、健康 +16、傷病全癒、武藝 +2、定力 +6）！`);
      emit("toast", { kind: "gold", title: "易筋洗髓固元湯見效", body: "體力回滿 100 · 健康 +16 · 武藝 +2！" });
    }
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Construct or upgrade a permanent multi-generation Fief Domain Estate (Lv.0 -> Lv.3; requires nobilityRank >= 1)
  function upgradeFiefBuilding(bId) {
    if (!state) return false;
    const def = FIEF_BUILDINGS.find(x => x.id === bId);
    if (!def) return false;
    const p = state.player;
    if ((p.nobilityRank || 0) < 1) {
      emit("toast", { kind: "crimson", title: "尚未受封爵位", body: "須累積軍功受封「開國縣男」以上爵位獲賜封邑，方可興建封地基業！" });
      return false;
    }
    if (!state.fief.buildings) state.fief.buildings = { fief_granary: 0, fief_market: 0, fief_armory: 0, fief_academy: 0 };
    const curLv = state.fief.buildings[bId] || 0;
    if (curLv >= def.maxLv) {
      emit("toast", { kind: "gold", title: "已臻滿階", body: `「${def.name}」已建至最高 Lv.${def.maxLv}！` });
      return false;
    }
    const cost = Math.round(def.baseCost * Math.pow(1.45, curLv));
    if (state.resources.silver < cost) {
      emit("toast", { kind: "crimson", title: "營造銀兩不足", body: `興建「${def.name} Lv.${curLv + 1}」需白銀 ${cost} 兩。` });
      return false;
    }
    if (p.stamina < 12) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "親赴封地勘定工程需消耗 12 點體力。" });
      return false;
    }
    state.resources.silver -= cost;
    p.stamina = clamp(p.stamina - 12, 0, 100);
    state.fief.buildings[bId] = curLv + 1;
    state.resources.reputation += 40;
    p.gauges.influence = clamp(p.gauges.influence + 4, 0, 100);
    addLog("player", `【封邑興建 · ${def.name} Lv.${curLv + 1}/${def.maxLv}】耗銀 ${cost} 兩擴建封地基業「${def.name}」— ${def.desc}（即時聲望 +40、權勢 +4，世代永存）！`);
    emit("toast", { kind: "gold", title: `${def.name} 升至 Lv.${curLv + 1}`, body: "封邑基業世代永傳 · 聲望 +40 · 權勢 +4！" });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Compute competitive rating for Nine-Provinces Annual Grand Tournaments (shared by engine and UI preview)
  function getTournamentScore(tourId) {
    if (!state) return 0;
    const p = state.player;
    if (tourId === "tour_literary") {
      return Math.round(
        p.stats.lit * 0.65
        + p.stats.art * 0.55
        + p.stats.cha * 0.25
        + (hasHeirloom("hl_inkstone") ? 12 : 0)
        + (hasAntique("ant_lanting") ? 10 : 0)
        + (hasAntique("ant_qin") ? 10 : 0)
        + ((state.clanClassics || []).some(c => c.id === "cls_lit" || c.id === "cls_art") ? 10 : 0)
        + (state.courtFaction === "fac_qingliu" ? 10 : 0)
        + (state.mansion.library || 0) * 3
      );
    }
    const wBonus = p.equippedWeapon ? (ITEM_CATALOG.find(i => i.id === p.equippedWeapon)?.combat || 0) * 0.8 : 0;
    const hBonus = p.equippedHorse ? (ITEM_CATALOG.find(i => i.id === p.equippedHorse)?.combat || 0) * 0.6 : 0;
    return Math.round(
      p.stats.mar * 0.70
      + p.stats.sch * 0.50
      + wBonus
      + hBonus
      + (hasHeirloom("hl_blade") ? 14 : 0)
      + (hasAntique("ant_sword") ? 10 : 0)
      + ((state.clanClassics || []).some(c => c.id === "cls_mar") ? 10 : 0)
      + (state.courtFaction === "fac_junzhen" ? 10 : 0)
      + (state.mansion.martial_yard || 0) * 3
    );
  }

  // Enter the annual Nine-Provinces Literary Salon or Martial Assembly (once per year)
  function enterGrandTournament(tourId) {
    if (!state) return false;
    const tour = GRAND_TOURNAMENTS.find(x => x.id === tourId);
    if (!tour) return false;
    if (state.tournamentDoneYear === state.date.year) {
      emit("toast", { kind: "gold", title: "本年盛會已赴", body: "九州年度文武盛會每年限赴一次，請待來年再開群英宴。" });
      return false;
    }
    const p = state.player;
    if (tour.id === "tour_martial" && p.pregnancy) {
      emit("toast", { kind: "plum", title: "孕期忌赴校場比武", body: "家主身懷六甲不宜赴武林論劍比試，請改赴清流詩畫大典或待分娩後再戰！" });
      return false;
    }
    if (state.resources.silver < tour.cost) {
      emit("toast", { kind: "crimson", title: "赴會盤纏不足", body: `備禮赴「${tour.name}」需白銀 ${tour.cost} 兩。` });
      return false;
    }
    if (p.stamina < tour.stamina) {
      emit("toast", { kind: "crimson", title: "體力不足", body: `親赴「${tour.name}」與天下群英論道較技需消耗 ${tour.stamina} 點體力。` });
      return false;
    }
    state.resources.silver -= tour.cost;
    p.stamina = clamp(p.stamina - tour.stamina, 0, 100);
    state.tournamentDoneYear = state.date.year;

    const baseScore = getTournamentScore(tour.id);
    const finalScore = baseScore + randInt(-8, 12);
    const isLit = tour.id === "tour_literary";

    if (finalScore >= 135) {
      state.tournamentsWon = (state.tournamentsWon || 0) + 1;
      state.resources.silver += 280;
      state.resources.reputation += 110;
      p.mood = clamp(p.mood + 16, 0, 100);
      if (isLit) {
        p.stats.lit = clamp(p.stats.lit + 2, 1, 100);
        p.stats.art = clamp(p.stats.art + 2, 1, 100);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100);
      } else {
        p.stats.mar = clamp(p.stats.mar + 2, 1, 100);
        p.stats.sch = clamp(p.stats.sch + 2, 1, 100);
        p.militaryMerit += 50;
        p.gauges.influence = clamp(p.gauges.influence + 6, 0, 100);
      }
      const targetOcc = isLit ? ["occ_noble", "occ_official"] : ["occ_general", "occ_noble"];
      const safePool = state.npcs.filter(n => n.alive && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩" && n.clanId !== "clan_bandit" && targetOcc.includes(n.occId));
      const admirer = pick(safePool.filter(n => !n.met)) || pick(safePool) || null;
      let meetNote = "";
      if (admirer) {
        admirer.met = true;
        if (admirer.relation === "陌生") admirer.relation = "初識";
        admirer.affinity = clamp(admirer.affinity + 16, -100, 100);
        meetNote = `，更令名流「${admirer.name}」折服登門結交（好感 +16）`;
      }
      addLog("player", `【${tour.name} · 冠絕九州奪魁】憑深厚底蘊（綜評 ${finalScore}）力壓群雄奪得頭名魁首！獲彩銀 +280 兩、聲望 +110、${isLit ? "文才藝才各 +2、清譽 +8" : "武藝計謀各 +2、軍功 +50、權勢 +6"}${meetNote}！`, admirer ? [admirer.name] : []);
      emit("toast", { kind: "gold", title: `${tour.name} · 奪得魁首！`, body: `賞銀 +280 兩 · 聲望 +110${admirer ? ` · 結識 ${admirer.name}` : ""}！` });
      unlockAchievement("ach_grand_tournament");
    } else if (finalScore >= 95) {
      state.resources.silver += 140;
      state.resources.reputation += 55;
      p.mood = clamp(p.mood + 10, 0, 100);
      if (isLit) {
        p.stats.lit = clamp(p.stats.lit + 2, 1, 100);
        p.stats.art = clamp(p.stats.art + 1, 1, 100);
      } else {
        p.stats.mar = clamp(p.stats.mar + 2, 1, 100);
        p.militaryMerit += 25;
      }
      addLog("player", `【${tour.name} · 名列三甲】於盛會中表現出眾（綜評 ${finalScore}）高居三甲，獲賞銀 +140 兩、聲望 +55、${isLit ? "文才 +2、藝才 +1" : "武藝 +2、軍功 +25"}！`);
      emit("toast", { kind: "jade", title: `${tour.name} · 名列三甲`, body: "賞銀 +140 兩 · 聲望 +55！" });
    } else {
      state.resources.reputation += 25;
      p.mood = clamp(p.mood + 4, 0, 100);
      if (isLit) p.stats.lit = clamp(p.stats.lit + 2, 1, 100);
      else p.stats.mar = clamp(p.stats.mar + 2, 1, 100);
      addLog("player", `【${tour.name} · 入圍砥礪】與九州高手切磋見識大長（綜評 ${finalScore}），雖未登三甲仍收穫聲望 +25、${isLit ? "文才 +2" : "武藝 +2"}。`);
      emit("toast", { kind: "gold", title: "赴會切磋精進", body: `聲望 +25 · ${isLit ? "文才" : "武藝"} +2，來年再爭魁首！` });
    }
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Produce a monthly batch of signature clan craftsmanship goods to sell to nobles or tribute to the Imperial Court
  function produceClanCraft(craftId, mode = "sell") {
    if (!state) return false;
    const craft = CLAN_CRAFTS.find(x => x.id === craftId);
    if (!craft) return false;
    const hasFacility = (craft.id === "craft_tea" && (state.shops.some(s => s.typeId === "shop_tea") || state.farms.length > 0))
      || (craft.id === "craft_silk" && state.shops.some(s => s.typeId === "shop_cloth" || s.typeId === "shop_jewelry"))
      || (craft.id === "craft_ink" && (state.shops.some(s => s.typeId === "shop_book") || (state.mansion.library || 0) >= 1))
      || (craft.id === "craft_wine" && (state.shops.some(s => s.typeId === "shop_perfume" || s.typeId === "shop_bamboo") || state.farms.length > 0));
    if (!hasFacility) {
      emit("toast", { kind: "crimson", title: "工坊條件未備", body: `研製「${craft.name}」${craft.reqText}。` });
      return false;
    }
    const monthStamp = state.date.year * 100 + state.date.month;
    if (state.craftDoneMonth === monthStamp) {
      emit("toast", { kind: "gold", title: "本月秘坊已開窯", body: "世家獨門名品重精不重量，每月限研製一批，請待下月再開工。" });
      return false;
    }
    const p = state.player;
    if (state.resources.silver < craft.cost) {
      emit("toast", { kind: "crimson", title: "原料工費不足", body: `研製一批「${craft.name}」需白銀 ${craft.cost} 兩。` });
      return false;
    }
    if (state.resources.grain < craft.grainCost) {
      emit("toast", { kind: "crimson", title: "耗糧不足", body: `工坊匠人膳食與原料需粗糧 ${craft.grainCost} 擔。` });
      return false;
    }
    if (p.stamina < craft.stamina) {
      emit("toast", { kind: "crimson", title: "體力不足", body: `親自把關秘坊火候品質需消耗 ${craft.stamina} 點體力。` });
      return false;
    }
    state.resources.silver -= craft.cost;
    state.resources.grain -= craft.grainCost;
    p.stamina = clamp(p.stamina - craft.stamina, 0, 100);
    state.craftDoneMonth = monthStamp;
    state.craftsProduced = (state.craftsProduced || 0) + 1;

    const brandPrefix = state.clanName.replace(/(?:世家|宗族|門閥|望族)$/, "").replace(/氏$/, "") + "氏";
    const fullBrand = `${brandPrefix} · ${craft.name}`;
    if (mode === "tribute") {
      state.resources.reputation += 65;
      p.officialMerit += 32;
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 5, 0, 100);
      p.gauges.influence = clamp(p.gauges.influence + 4, 0, 100);
      p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 6);
      p.mood = clamp(p.mood + 10, 0, 100);
      addLog("player", `【世家秘坊 · 貢品御覽】將親製之「${fullBrand}」裝匣進呈朝廷御覽，龍顏大悅（聲望 +65、政績 +32、清譽 +5、權勢 +4、朝廷忌憚 -6，累計出品 ${state.craftsProduced} 批）！`);
      emit("toast", { kind: "gold", title: `進貢御覽 · ${fullBrand}`, body: "聲望 +65 · 政績 +32 · 清譽 +5 · 忌憚 -6！" });
    } else {
      const shopLv = Math.max(0, ...state.shops.filter(s => s.typeId === craft.reqShop).map(s => s.level));
      const mult = 1.85 + (p.stats[craft.stat] || 50) * 0.008 + shopLv * 0.14 + (hasAntique("ant_jade") ? 0.12 : 0) + (hasHeirloom("hl_abacus") ? 0.12 : 0);
      const gross = Math.round(craft.cost * mult);
      const net = gross - craft.cost;
      state.resources.silver += gross;
      state.resources.reputation += 25;
      p.stats.com = clamp(p.stats.com + 1, 1, 100);
      p.mood = clamp(p.mood + 6, 0, 100);
      addLog("player", `【世家秘坊 · 名門特銷】研製「${fullBrand}」運往九州名門特銷一空，回籠 ${gross} 兩（淨賺 +${net} 兩）、聲望 +25、商才 +1（累計出品 ${state.craftsProduced} 批）！`);
      emit("toast", { kind: "jade", title: `${fullBrand} 淨賺 +${net} 兩`, body: `總售 ${gross} 兩 · 聲望 +25 · 商才 +1！` });
    }
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Send a living clan child (age >= 12, including adult heirs) on an annual Nine-Provinces Grand Tour apprenticeship
  function sendChildGrandTour(childId, tourId) {
    if (!state) return false;
    const c = state.children.find(x => x.id === childId && x.alive);
    const tour = CHILD_GRAND_TOURS.find(t => t.id === tourId);
    if (!c || !tour) return false;
    if (c.age < 12) {
      emit("toast", { kind: "crimson", title: "年歲尚幼", body: "族中子嗣須年滿 12 歲方可出外游學歷練。" });
      return false;
    }
    if (c.tourDoneYear === state.date.year) {
      emit("toast", { kind: "gold", title: "本年已赴游學", body: `${c.name} 今年已出外歷練歸來，待來年再行遠遊。` });
      return false;
    }
    const p = state.player;
    if (state.resources.silver < tour.cost) {
      emit("toast", { kind: "crimson", title: "盤纏銀不足", body: `打點「${c.name}」赴「${tour.name}」盤纏需白銀 ${tour.cost} 兩。` });
      return false;
    }
    if (p.stamina < tour.stamina) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "安排子嗣遠遊薦書與行程需消耗 10 點體力。" });
      return false;
    }
    state.resources.silver -= tour.cost;
    p.stamina = clamp(p.stamina - tour.stamina, 0, 100);
    c.tourDoneYear = state.date.year;
    state.childToursTotal = (state.childToursTotal || 0) + 1;

    if (tour.id === "ctour_academy") {
      c.stats.lit = clamp((c.stats.lit || 20) + 5, 1, 100);
      c.stats.art = clamp((c.stats.art || 20) + 3, 1, 100);
      state.resources.reputation += 25;
      addLog("player", `【萬里游學 · ${tour.name}】遣族中子弟「${c.name}」赴名儒講院聽講切磋，滿載而歸（文才 +5、藝才 +3、家族聲望 +25）！`);
      emit("toast", { kind: "jade", title: `${c.name} 游學歸來`, body: "文才 +5 · 藝才 +3 · 聲望 +25！" });
    } else if (tour.id === "ctour_border") {
      c.stats.mar = clamp((c.stats.mar || 20) + 5, 1, 100);
      c.stats.sch = clamp((c.stats.sch || 20) + 3, 1, 100);
      p.militaryMerit += 20;
      addLog("player", `【萬里游學 · ${tour.name}】遣「${c.name}」赴朔邊軍鎮觀陣習武，英氣倍增（武藝 +5、計謀 +3、軍功 +20）！`);
      emit("toast", { kind: "gold", title: `${c.name} 邊鎮歷練歸來`, body: "武藝 +5 · 計謀 +3 · 軍功 +20！" });
    } else if (tour.id === "ctour_guild") {
      c.stats.com = clamp((c.stats.com || 20) + 5, 1, 100);
      c.stats.sch = clamp((c.stats.sch || 20) + 2, 1, 100);
      state.resources.silver += 110;
      addLog("player", `【萬里游學 · ${tour.name}】遣「${c.name}」隨江南漕運商幫歷練貨殖，不僅商才 +5、計謀 +2，更帶回紅利 +110 兩（淨賺 +40 兩）！`);
      emit("toast", { kind: "jade", title: `${c.name} 帶回商利 +110 兩`, body: "商才 +5 · 計謀 +2 · 淨賺 +40 兩！" });
    } else if (tour.id === "ctour_court") {
      c.stats.cha = clamp((c.stats.cha || 50) + 3, 1, 100);
      c.stats.art = clamp((c.stats.art || 20) + 3, 1, 100);
      c.stats.luc = clamp((c.stats.luc || 40) + 2, 1, 100);
      state.resources.reputation += 30;
      const friendlyClans = state.clans.filter(cl => cl.id !== "clan_bandit");
      const cl = friendlyClans.length ? pick(friendlyClans) : null;
      if (cl) cl.relation = clamp(cl.relation + 10, -100, 100);
      addLog("player", `【萬里游學 · ${tour.name}】遣「${c.name}」赴京華名門雅集廣結善緣，風姿出眾（魅力 +3、藝才 +3、幸運 +2、聲望 +30${cl ? `、${cl.name}關係 +10` : ""}）！`);
      emit("toast", { kind: "plum", title: `${c.name} 京華揚名`, body: `魅力 +3 · 藝才 +3 · 聲望 +30${cl ? ` · ${cl.name}+10` : ""}！` });
    }
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Petition the Imperial Court for a permanent multi-generation Commemorative Plaque hung over the Clan Gate
  function petitionImperialPlaque(plaqueId) {
    if (!state) return false;
    const pl = IMPERIAL_PLAQUES.find(x => x.id === plaqueId);
    if (!pl) return false;
    if (!Array.isArray(state.clanPlaques)) state.clanPlaques = [];
    if (state.clanPlaques.includes(pl.id)) {
      emit("toast", { kind: "gold", title: "御匾早已高懸", body: `${pl.name} 早已高懸於${state.clanName}正門門楣。` });
      return false;
    }
    const p = state.player;
    const reqMet = (pl.id === "plaque_virtue" && (p.gauges.cleanRep || 0) >= 75 && (state.tributesDone || 0) >= 1)
      || (pl.id === "plaque_scholar" && ((p.officialRank || 0) >= 5 || state.children.some(c => (c.examRank || 0) >= 3)))
      || (pl.id === "plaque_martial" && ((p.nobilityRank || 0) >= 2 || !!state.revenge.resolved))
      || (pl.id === "plaque_commerce" && (state.shops.length >= 4 || (state.caravansCompleted || 0) >= 2))
      || (pl.id === "plaque_harmony" && state.children.filter(c => c.alive).length >= 3 && (p.gauges.harmony || 0) >= 80)
      || (pl.id === "plaque_legacy" && (getClanTier(state.resources.reputation).rank >= 6 || (state.generation || 1) >= 2));
    if (!reqMet) {
      emit("toast", { kind: "crimson", title: "請匾資歷未達", body: `奏請勅賜${pl.name}須達成：${pl.reqText}。` });
      return false;
    }
    if (state.resources.silver < pl.cost) {
      emit("toast", { kind: "crimson", title: "謝恩儀銀不足", body: `備辦禮部謝恩與懸匾大典需白銀 ${pl.cost} 兩。` });
      return false;
    }
    if (p.stamina < 10) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "率族迎駕接匾大典需消耗 10 點體力。" });
      return false;
    }
    state.resources.silver -= pl.cost;
    p.stamina = clamp(p.stamina - 10, 0, 100);
    state.clanPlaques.push(pl.id);
    state.resources.reputation += 75;
    p.gauges.cleanRep = clamp(p.gauges.cleanRep + 5, 0, 100);
    p.gauges.influence = clamp(p.gauges.influence + 5, 0, 100);
    p.mood = clamp(p.mood + 14, 0, 100);
    addLog("player", `【天子勅賜御匾 · ${pl.name}】耗銀 ${pl.cost} 兩率全族焚香迎旨，將金字御匾${pl.name}高懸於${state.clanName}正門門楣！${pl.desc}（已高懸 ${state.clanPlaques.length}/6 塊，即時聲望 +75、清譽 +5、權勢 +5）！`);
    emit("toast", { kind: "gold", title: `勅賜${pl.name}！`, body: "跨代高懸門楣 · 聲望 +75 · 權勢 +5！" });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Construct a permanent multi-generation Ancestral Cemetery monument (requires ancestral_hall >= 1)
  function buildAncestralTomb(tombId) {
    if (!state) return false;
    const tb = ANCESTRAL_TOMBS.find(x => x.id === tombId);
    if (!tb) return false;
    if (!Array.isArray(state.clanTombs)) state.clanTombs = [];
    if (state.clanTombs.includes(tb.id)) {
      emit("toast", { kind: "gold", title: "祖陵早已修竣", body: `「${tb.name}」早已修築妥當、世代蔭庇子孫。` });
      return false;
    }
    if ((state.mansion.ancestral_hall || 0) < 1) {
      emit("toast", { kind: "crimson", title: "宗祠尚未修復", body: "修繕世家祖陵墓園與神道碑林，須先修復「世家宗祠」Lv.1 以上！" });
      return false;
    }
    const p = state.player;
    if (state.resources.silver < tb.cost) {
      emit("toast", { kind: "crimson", title: "工料銀不足", body: `興建「${tb.name}」需白銀 ${tb.cost} 兩。` });
      return false;
    }
    if (p.stamina < tb.stamina) {
      emit("toast", { kind: "crimson", title: "體力不足", body: `親赴先塋監工修陵需消耗 ${tb.stamina} 點體力。` });
      return false;
    }
    state.resources.silver -= tb.cost;
    p.stamina = clamp(p.stamina - tb.stamina, 0, 100);
    state.clanTombs.push(tb.id);
    state.resources.reputation += 55;
    p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100);
    p.gauges.harmony = clamp(p.gauges.harmony + 6, 0, 100);
    p.mood = clamp(p.mood + 10, 0, 100);
    addLog("player", `【祖陵修繕 · ${tb.name}】耗銀 ${tb.cost} 兩於龍脈祖塋修竣「${tb.name}」並肅穆祭告先靈！${tb.desc}（已修竣 ${state.clanTombs.length}/${ANCESTRAL_TOMBS.length} 處，即時聲望 +55、清譽 +6、和睦 +6）！`);
    emit("toast", { kind: "gold", title: `修竣${tb.name}`, body: "跨代庇蔭門庭 · 聲望 +55 · 清譽 +6！" });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Explore & claim a permanent multi-generation mountain mine or salt pan (requires clanTier >= 2 or year >= 2)
  function claimClanMine(mineId) {
    if (!state) return false;
    const mn = CLAN_MINES.find(x => x.id === mineId);
    if (!mn) return false;
    if (!Array.isArray(state.clanMines)) state.clanMines = [];
    if (state.clanMines.includes(mn.id)) {
      emit("toast", { kind: "gold", title: "礦脈已歸名下", body: `「${mn.name}」早已納入${state.clanName}產業按月開採生利。` });
      return false;
    }
    const tierRank = getClanTier(state.resources.reputation).rank;
    if (tierRank < 2 && state.date.year < 2) {
      emit("toast", { kind: "crimson", title: "門第未足領礦", body: "官府勘礦批契須家族位階達「寒門立戶」(2階) 或立族滿第二年方可申請。" });
      return false;
    }
    const p = state.player;
    if (state.resources.silver < mn.cost) {
      emit("toast", { kind: "crimson", title: "開礦銀不足", body: `批領並開闢「${mn.name}」需白銀 ${mn.cost} 兩。` });
      return false;
    }
    if (p.stamina < mn.stamina) {
      emit("toast", { kind: "crimson", title: "體力不足", body: `親赴山場踏勘礦脈需消耗 ${mn.stamina} 點體力。` });
      return false;
    }
    state.resources.silver -= mn.cost;
    p.stamina = clamp(p.stamina - mn.stamina, 0, 100);
    state.clanMines.push(mn.id);
    state.resources.reputation += 45;
    p.stats.com = clamp(p.stats.com + 2, 1, 100);
    addLog("player", `【山澤開礦 · ${mn.name}】耗銀 ${mn.cost} 兩正式勘領「${mn.name}」並招募礦工開採冶煉！${mn.desc}（已領礦脈 ${state.clanMines.length}/${CLAN_MINES.length} 處，商才 +2、聲望 +45）！`);
    emit("toast", { kind: "jade", title: `開闢${mn.name}`, body: `每月穩產 +${mn.baseProfit}+ 兩 · 商才 +2 · 聲望 +45！` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Parallel Martial Imperial Exam (Wu Ke) inspired by House of Legacy martial exams
  function takeMartialExam() {
    if (!state) return null;
    const p = state.player;
    const curRank = p.martialExamRank || 0;
    if (curRank >= 4) { emit("toast", { kind: "gold", title: "已登武進士甲第", body: "你早已高中武進士名震軍鎮，可專心沙場平叛與封侯！" }); return null; }
    const monthStamp = state.date.year * 100 + state.date.month;
    if (state.martialExamDoneMonth === monthStamp) { emit("toast", { kind: "gold", title: "本月已赴武試", body: "每月限赴武科校場一次，請勤練箭術馬戰待下月開考！" }); return null; }
    const nextExam = MARTIAL_EXAM_RANKS[curRank + 1];
    const fee = 45 + curRank * 55;
    if (state.resources.silver < fee) { emit("toast", { kind: "crimson", title: "盤纏不足", body: `赴武科「${nextExam.title}」需備弓馬盤纏 ${fee} 兩。` }); return null; }
    if (p.stamina < 25) { emit("toast", { kind: "crimson", title: "體力不足", body: "武科騎射搏擊極耗氣力，至少需 25 點體力。" }); return null; }
    if (p.pregnancy && p.pregnancy.days >= 180) { emit("toast", { kind: "plum", title: "身懷六甲忌赴武場", body: "孕期中後期不宜登台拉弓馬戰，請安胎待產後再赴武試！" }); return null; }
    state.resources.silver -= fee;
    p.stamina = clamp(p.stamina - 25, 0, 100);
    state.martialExamDoneMonth = monthStamp;

    const wuBonus = (state.mansion.wu_temple || 0) * 4 + (state.mansion.martial_yard || 0) * 2
      + (hasHeirloom("hl_blade") ? 6 : 0) + (hasTomb("tomb_guardian") ? 4 : 0) + (hasPlaque("plaque_martial") ? 4 : 0)
      + (getImperialEdict().martialExamBonus || 0)
      + (state.doctrineId === "doc_martial" ? 8 : 0) + (state.clanStance === "stance_martial" ? 5 : 0)
      + (state.courtFaction === "fac_junzhen" ? 5 : 0)
      + (hasTrait(p, "武聖轉世") ? 8 : 0) + (hasTrait(p, "劍術通玄") ? 6 : 0);
    const chance = clamp(Math.round(32 + ((p.stats.mar || 30) - nextExam.marReq) * 1.45 + (p.stats.luc || 50) * 0.25 + wuBonus), 12, 96);
    const passed = Math.random() * 100 < chance;

    if (passed) {
      const prevOffRank = p.officialRank || 0;
      p.martialExamRank = curRank + 1;
      state.statsTracker.examsPassed = (state.statsTracker.examsPassed || 0) + 1;
      let honor = nextExam.title;
      let meritGain = 20;
      if (p.martialExamRank === 2) {
        if ((p.stats.mar || 0) + (p.stats.luc || 0) > 145) honor = "武解元（武鄉試第一）";
        meritGain = 45;
        if (p.officialRank < 1) p.officialRank = 1;
      } else if (p.martialExamRank === 3) {
        if ((p.stats.mar || 0) + (p.stats.luc || 0) > 155) honor = "武會元（武會試第一）";
        meritGain = 75;
      } else if (p.martialExamRank === 4) {
        const score = (p.stats.mar || 0) + (p.stats.luc || 0) * 0.5 + randInt(0, 20);
        if (score >= 132) honor = "武狀元及第";
        else if (score >= 118) honor = "武榜眼及第";
        else if (score >= 106) honor = "武探花及第";
        else honor = "二甲武進士";
        meritGain = 140;
        if (p.officialRank < 4) p.officialRank = score >= 118 ? 5 : 4;
      }
      p.martialExamTitle = honor;
      p.militaryMerit = (p.militaryMerit || 0) + meritGain;
      const repGain = Math.round(55 * p.martialExamRank * (state.modeId === "shura" ? 1.4 : 1.0));
      state.resources.reputation += repGain;
      p.mood = clamp(p.mood + 22, 0, 100);
      const newRobes = PROTAGONIST_OFFICIAL_PORTRAITS.filter(op => op.minRank > prevOffRank && op.minRank <= p.officialRank);
      const examRobeNote = newRobes.length ? `，並解鎖官服立繪「${newRobes.map(r => r.name).join("、")}」` : "";
      syncPlayerGenealogyTitle(p);
      addLog("player", `【武科金榜 · ${honor}】於武科校場力壓群雄高中「${honor}」（勝算 ${chance}%）！軍功 +${meritGain}、聲望 +${repGain}、沙場戰力永久提升${examRobeNote}！`);
      emit("toast", { kind: "gold", title: `武科高中 · ${honor}`, body: `軍功 +${meritGain} · 聲望 +${repGain} · 戰力永久提升！` });
      checkAchievements();
      emit("update", state);
      return { passed: true, honor, chance };
    } else {
      p.stats.mar = clamp(p.stats.mar + 2, 1, 100);
      p.mood = clamp(p.mood - 8, 0, 100);
      addLog("player", `【武試落第】本次「${nextExam.title}」差之毫釐（勝算 ${chance}%），實戰演練仍令武藝精進 +2，待下月再戰校場！`);
      emit("toast", { kind: "crimson", title: `${nextExam.title}落第`, body: `勝算 ${chance}%，校場切磋令武藝 +2，下月再接再厲！` });
      emit("update", state);
      return { passed: false, honor: nextExam.title, chance };
    }
  }

  // Chaotic-era Rebel Covert Diplomacy inspired by House of Legacy rebel intrigue actions
  function rebelDiplomacy(prefId, actionType, targetClanId = null) {
    if (!state) return false;
    const pr = state.prefectures.find(x => x.id === prefId);
    if (!pr || pr.pacified || (pr.rebelPower || 0) <= 0) {
      emit("toast", { kind: "gold", title: "該郡已平定", body: "此郡已無叛軍盤踞，無須施展叛軍密策。" });
      return false;
    }
    const monthStamp = state.date.year * 100 + state.date.month;
    if (state.rebelOpMonth === monthStamp) {
      emit("toast", { kind: "gold", title: "本月已行密策", body: "叛軍陰謀外交每月限籌謀一次，免引朝廷與軍鎮過早警覺。" });
      return false;
    }
    const p = state.player;
    if (p.stamina < 15) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "籌謀叛軍暗線至少需 15 點體力。" });
      return false;
    }

    if (actionType === "sow_discord") {
      if (state.resources.silver < 60) { emit("toast", { kind: "crimson", title: "銀兩不足", body: "收買內線離間叛軍需耗銀 60 兩。" }); return false; }
      state.resources.silver -= 60;
      p.stamina = clamp(p.stamina - 15, 0, 100);
      state.rebelOpMonth = monthStamp;
      const prob = clamp(Math.round(48 + (p.stats.sch || 40) * 0.45 + (p.stats.luc || 50) * 0.15 + (hasTrait(p, "神機妙算") ? 10 : 0)), 35, 94);
      if (Math.random() * 100 < prob) {
        const drop = randInt(12, 18);
        pr.rebelPower = Math.max(0, (pr.rebelPower || 0) - drop);
        let pacNote = "";
        if (pr.rebelPower === 0) { pr.pacified = true; pr.status = "朝廷治下"; state.rebelSurrenders = (state.rebelSurrenders || 0) + 1; pacNote = `，「${pr.name}」叛軍自潰就此重歸朝廷！`; }
        p.militaryMerit += 25;
        p.stats.sch = clamp(p.stats.sch + 1, 1, 100);
        state.rebelOpsDone = (state.rebelOpsDone || 0) + 1;
        addLog("player", `【離間叛軍得手 · ${pr.name}】遣密探偽造書信令匪首互相猜忌火併（勝算 ${prob}%），叛軍勢力驟降 -${drop}（現 ${pr.rebelPower}）、軍功 +25、計謀 +1${pacNote}`);
        emit("toast", { kind: "jade", title: `離間${pr.name}叛軍成功`, body: `叛軍勢力 -${drop}（餘 ${pr.rebelPower}）· 軍功 +25！` });
      } else {
        p.mood = clamp(p.mood - 5, 0, 100);
        addLog("alert", `【離間未成 · ${pr.name}】匪首識破假信未起內訌（勝算 ${prob}%），所幸暗探安全撤回。`);
        emit("toast", { kind: "crimson", title: "離間計未成", body: `勝算 ${prob}%，叛軍識破離間信，待下月再圖良機。` });
      }
    } else if (actionType === "persuade_surrender") {
      if (state.resources.silver < 110) { emit("toast", { kind: "crimson", title: "銀兩不足", body: "籌備招安犒銀與文書需耗銀 110 兩。" }); return false; }
      if ((pr.rebelPower || 0) > 28 && state.resources.reputation < 900 && (p.stats.cha || 0) < 82) {
        emit("toast", { kind: "crimson", title: "叛軍勢大難勸降", body: `「${pr.name}」叛力仍達 ${pr.rebelPower}（須先削弱至 ≤ 28，或憑聲望 ≥ 900 / 魅力 ≥ 82 威服），請先「離間叛軍」或出兵削弱！` });
        return false;
      }
      state.resources.silver -= 110;
      p.stamina = clamp(p.stamina - 15, 0, 100);
      state.rebelOpMonth = monthStamp;
      const prob = clamp(Math.round(52 + (p.stats.cha || 50) * 0.28 + (p.stats.sch || 40) * 0.25 + (p.gauges.cleanRep || 40) * 0.18 - (pr.rebelPower || 0) * 0.65), 32, 92);
      if (Math.random() * 100 < prob) {
        pr.rebelPower = 0;
        pr.pacified = true;
        pr.status = "朝廷治下";
        p.officialMerit += 65;
        p.militaryMerit += 55;
        state.resources.reputation += 90;
        p.gauges.cleanRep = clamp((p.gauges.cleanRep || 50) + 8, 0, 100);
        state.rebelOpsDone = (state.rebelOpsDone || 0) + 1;
        state.rebelSurrenders = (state.rebelSurrenders || 0) + 1;
        addLog("player", `【不戰勸降 · 收復${pr.name}】以世家信義與招安條件折服「${pr.name}」叛軍（勝算 ${prob}%），全軍卸甲歸順朝廷！獲政績 +65、軍功 +55、聲望 +90、清譽 +8！`);
        emit("toast", { kind: "gold", title: `勸降成功 · ${pr.name}歸順！`, body: "不費一兵收復全郡！政績 +65 · 軍功 +55 · 聲望 +90！" });
      } else {
        pr.rebelPower = Math.max(4, (pr.rebelPower || 0) - 6);
        addLog("alert", `【勸降暫挫 · ${pr.name}】部分頑固匪首拒絕招安（勝算 ${prob}%），但仍有部分飢兵投誠，叛力微降 -6（餘 ${pr.rebelPower}）。`);
        emit("toast", { kind: "crimson", title: "勸降未竟全功", body: `部分亂兵散去（叛力 -6，餘 ${pr.rebelPower}），可續加離間或揮師直取！` });
      }
    } else if (actionType === "harass_rival") {
      if (state.resources.silver < 100) { emit("toast", { kind: "crimson", title: "銀兩不足", body: "暗中資助叛軍騷擾敵族需耗密銀 100 兩。" }); return false; }
      const rivals = state.clans.filter(c => c.id !== "clan_bandit");
      const targetClan = (targetClanId ? rivals.find(c => c.id === targetClanId) : null) || rivals.filter(c => !c.bloodPact).sort((a, b) => (a.relation || 0) - (b.relation || 0))[0] || rivals[0];
      if (!targetClan) return false;
      if (targetClan.bloodPact) {
        emit("toast", { kind: "crimson", title: "不可暗算歃血盟族", body: `「${targetClan.name}」乃我族歃血守望盟友，豈可暗唆流寇騷擾自毀長城！` });
        return false;
      }
      state.resources.silver -= 100;
      p.stamina = clamp(p.stamina - 15, 0, 100);
      state.rebelOpMonth = monthStamp;
      p.gauges.cleanRep = clamp((p.gauges.cleanRep || 50) - 6, 0, 100);
      const prob = clamp(Math.round(48 + (p.stats.sch || 40) * 0.45 + (p.stats.luc || 50) * 0.12), 35, 90);
      if (Math.random() * 100 < prob) {
        targetClan.power = Math.max(5, targetClan.power - 10);
        p.gauges.influence = clamp((p.gauges.influence || 0) + 6, 0, 100);
        state.resources.silver += 45;
        state.rebelOpsDone = (state.rebelOpsDone || 0) + 1;
        addLog("alert", `【驅虎吞狼 · 暗唆叛軍】暗中資助「${pr.name}」叛軍劫掠敵族「${targetClan.name}」外莊（勝算 ${prob}%），敵族威勢重挫 -10（現 ${targetClan.power}）、我族權勢 +6、暗截回流銀 +45 兩（清譽 -6）！`);
        emit("toast", { kind: "gold", title: `驅虎吞狼得手 · ${targetClan.name}受創`, body: `敵族威勢 -10 · 權勢 +6 · 回流銀 +45（清譽 -6）` });
      } else {
        targetClan.relation = clamp((targetClan.relation || 0) - 22, -100, 100);
        if (targetClan.relation < 10 && (targetClan.allied || targetClan.bloodPact)) { targetClan.allied = false; targetClan.bloodPact = false; }
        p.gauges.wanted = clamp((p.gauges.wanted || 0) + 8, 0, 100);
        addLog("alert", `【通匪敗露反噬】指使「${pr.name}」叛軍騷擾「${targetClan.name}」走漏風聲！對方震怒決裂（關係 -22），朝中御史亦起疑（朝廷忌憚 +8、清譽 -6）！`);
        emit("toast", { kind: "crimson", title: "驅虎吞狼敗露！", body: `${targetClan.name}關係 -22 · 朝廷忌憚 +8！` });
      }
    } else {
      return false;
    }
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Moneyhouse (Qianzhuang) Loan & Repayment inspired by House of Legacy bank loans
  function takeBankLoan(amount) {
    if (!state) return false;
    const amt = Math.round(Number(amount) || 0);
    if (amt <= 0) return false;
    if (state.bankLoan && state.bankLoan.principal > 0) {
      emit("toast", { kind: "crimson", title: "尚有未清借款", body: `通匯錢莊尚有一筆本息共 ${state.bankLoan.principal + (state.bankLoan.interestAccrued || 0)} 兩未還清，請先結清舊債再借！` });
      return false;
    }
    const cap = getBankLoanCap();
    if (amt > cap) {
      emit("toast", { kind: "crimson", title: "超出族階額度", body: `依當前家族位階，通匯錢莊最高可借額度為 ${cap} 兩。` });
      return false;
    }
    const hasBank = state.shops.some(s => s.typeId === "shop_bank");
    const rate = hasBank ? 0.04 : 0.05;
    const dueAbs = state.date.year * 12 + state.date.month + 6;
    const dueYear = Math.floor((dueAbs - 1) / 12);
    const dueMonth = ((dueAbs - 1) % 12) + 1;
    state.bankLoan = { principal: amt, interestAccrued: 0, rate, dueYear, dueMonth };
    state.resources.silver += amt;
    addLog("player", `【通匯錢莊借貸】憑世家信用向通匯錢莊借得周轉白銀 +${amt} 兩（月息 ${Math.round(rate * 100)}%，須於第 ${dueYear} 年 ${dueMonth} 月前本息清償）。`);
    emit("toast", { kind: "gold", title: `錢莊借得 +${amt} 兩`, body: `月息 ${Math.round(rate * 100)}% · 第 ${dueYear} 年 ${dueMonth} 月到期` });
    emit("update", state);
    return true;
  }

  function repayBankLoan(amount = null) {
    if (!state || !state.bankLoan || state.bankLoan.principal <= 0) {
      emit("toast", { kind: "gold", title: "並無欠債", body: "目前通匯錢莊帳目清白，無須還款。" });
      return false;
    }
    const ln = state.bankLoan;
    const totalOwed = ln.principal + (ln.interestAccrued || 0);
    const payAmt = amount === null ? totalOwed : Math.min(totalOwed, Math.max(0, Math.round(Number(amount) || 0)));
    if (payAmt <= 0) return false;
    if (state.resources.silver < payAmt) {
      emit("toast", { kind: "crimson", title: "現銀不足", body: `本次還款需白銀 ${payAmt} 兩（現有 ${Math.floor(state.resources.silver)} 兩）。` });
      return false;
    }
    state.resources.silver -= payAmt;
    let rem = payAmt;
    const intPay = Math.min(rem, ln.interestAccrued || 0);
    ln.interestAccrued = Math.max(0, (ln.interestAccrued || 0) - intPay);
    rem -= intPay;
    ln.principal = Math.max(0, ln.principal - rem);
    if (ln.principal <= 0 && ln.interestAccrued <= 0) {
      state.bankLoan = null;
      state.player.gauges.cleanRep = clamp((state.player.gauges.cleanRep || 50) + 2, 0, 100);
      addLog("player", `【錢莊本息全清】向通匯錢莊償還 ${payAmt} 兩，舊債全清且商譽微升（清譽 +2）！`);
      emit("toast", { kind: "jade", title: "錢莊借款已全額清償！", body: `還清 ${payAmt} 兩 · 商譽清譽 +2` });
    } else {
      addLog("player", `【錢莊部分還款】向通匯錢莊償還 ${payAmt} 兩，尚餘本金 ${ln.principal} 兩、應計息 ${ln.interestAccrued} 兩。`);
      emit("toast", { kind: "jade", title: `已還款 ${payAmt} 兩`, body: `尚餘本息 ${ln.principal + ln.interestAccrued} 兩` });
    }
    emit("update", state);
    return true;
  }

  // Annual political aid from appointed clan officials in court (defuse wanted, divert military grain, or trade permits)
  function seekClanOfficialAid(aidType = "defuse_wanted") {
    if (!state) return false;
    const sum = getClanOfficialsSummary();
    if (sum.count < 1) {
      emit("toast", { kind: "crimson", title: "尚無在官族親", body: "須先令子嗣高中進士／武進士，或透過「保舉出仕」培育至少一名在官族人／門客！" });
      return false;
    }
    if (state.clanOfficialAidYear === state.date.year) {
      emit("toast", { kind: "gold", title: "本年已請族官相助", body: "族中在官親故每年限聯手相助一次，免惹同僚非議。" });
      return false;
    }
    const p = state.player;
    if (p.stamina < 10) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "修書聯絡在官族親需消耗 10 點體力。" });
      return false;
    }
    p.stamina = clamp(p.stamina - 10, 0, 100);
    state.clanOfficialAidYear = state.date.year;
    const rankSum = sum.list.reduce((s, x) => s + x.rank, 0);

    if (aidType === "defuse_wanted") {
      const cut = Math.min(24, 10 + Math.floor(rankSum * 1.2));
      p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - cut);
      p.gauges.cleanRep = clamp((p.gauges.cleanRep || 50) + 5, 0, 100);
      p.officialMerit += 25;
      addLog("player", `【一門公卿 · 族官聯名申辯】${sum.count} 位在官族親於朝堂聯名保舉作證，化解朝廷忌憚 -${cut}、清譽 +5、政績 +25！`);
      emit("toast", { kind: "jade", title: "族官聯名消忌成功", body: `朝廷忌憚 -${cut} · 清譽 +5 · 政績 +25！` });
    } else if (aidType === "divert_supply") {
      const grainGain = 24 + sum.count * 8;
      state.resources.grain += grainGain;
      p.militaryMerit += 30;
      state.resources.reputation += 30;
      addLog("player", `【外放同僚調撥軍糧】外放在官族親合調平價餘糧支援宗族（粗糧 +${grainGain} 擔、軍功 +30、聲望 +30）！`);
      emit("toast", { kind: "gold", title: `族官調撥糧草 +${grainGain} 擔`, body: "軍功 +30 · 聲望 +30！" });
    } else {
      const silverGain = Math.min(340, 120 + rankSum * 20);
      state.resources.silver += silverGain;
      p.stats.com = clamp(p.stats.com + 1, 1, 100);
      addLog("player", `【部司親故批領官引】在官族親合規舉薦自家商號承辦官鹽茶引，淨獲利銀 +${silverGain} 兩、商才 +1！`);
      emit("toast", { kind: "gold", title: `官引紅利 +${silverGain} 兩`, body: "商才 +1 · 一門簪纓厚利！" });
    }
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Appoint a non-heir adult clan child (age >= 16) as Branch Lord governing an established Outer-Prefecture Clan Branch
  function appointBranchLord(prefId, childId) {
    if (!state) return false;
    if (!(state.clanBranches || []).includes(prefId)) {
      emit("toast", { kind: "crimson", title: "尚未設立別院", body: "須先於該郡設立世家外郡別院，方可分封族中子弟出任別房房主。" });
      return false;
    }
    if (!state.branchLords || typeof state.branchLords !== "object") state.branchLords = {};
    const prevLordId = state.branchLords[prefId];
    if (!childId) {
      delete state.branchLords[prefId];
      if (prevLordId) { const prevC = state.children.find(x => x.id === prevLordId); if (prevC) syncGenealogyNode(prevC); }
      emit("update", state);
      return true;
    }
    const c = state.children.find(x => x.id === childId && x.alive);
    if (!c) return false;
    if (c.age < 16) {
      emit("toast", { kind: "crimson", title: "尚未及冠", body: "出任外郡別房房主獨當一面須年滿 16 歲。" });
      return false;
    }
    if (state.heirId === c.id) {
      emit("toast", { kind: "crimson", title: "世子宜留祖宅", body: `「${c.name}」乃現任宗族世子，宜留祖宅承祧；請委派其他成年子弟坐鎮外郡別房。` });
      return false;
    }
    // Remove child from any previous branch assignment so one child governs one branch
    Object.keys(state.branchLords).forEach(k => { if (state.branchLords[k] === c.id) delete state.branchLords[k]; });
    state.branchLords[prefId] = c.id;
    if (prevLordId && prevLordId !== c.id) { const prevC = state.children.find(x => x.id === prevLordId); if (prevC) syncGenealogyNode(prevC); }
    syncGenealogyNode(c);
    const prefName = state.prefectures.find(pr => pr.id === prefId)?.name || prefId;
    c.affinity = clamp((c.affinity || 80) + 8, 0, 100);
    state.resources.reputation += 35;
    addLog("player", `【分房鎮州 · 委任別房房主】分封成年子弟「${c.name}」坐鎮「${prefName}別院」出任別房房主！該別院月入躍升至 100+ 兩、月聲望 +16，並可每年召請外郡回援！`);
    emit("toast", { kind: "gold", title: `${c.name} 出任${prefName}別房房主`, body: "別院月入躍升 +54% · 聲望 +35 · 解鎖別房回援！" });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Annual tribute & emergency grain/silver aid summoned from appointed Outer-Prefecture Branch Lords
  function callBranchAid() {
    if (!state) return false;
    const activeEntries = Object.entries(state.branchLords || {}).filter(([pid, cid]) =>
      (state.clanBranches || []).includes(pid) && state.children.some(c => c.id === cid && c.alive)
    );
    if (!activeEntries.length) {
      emit("toast", { kind: "crimson", title: "尚無別房房主", body: "請先於「九州輿圖與別院」委任至少一位成年子弟坐鎮外郡別院！" });
      return false;
    }
    if (state.branchAidYear === state.date.year) {
      emit("toast", { kind: "gold", title: "本年已召別房回援", body: "外郡別房歲貢回援每年限召請一次，請待來年再開運糧車馬。" });
      return false;
    }
    const p = state.player;
    if (p.stamina < 10) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "飛鴿調遣外郡別房押運歲貢需消耗 10 點體力。" });
      return false;
    }
    p.stamina = clamp(p.stamina - 10, 0, 100);
    state.branchAidYear = state.date.year;
    const cnt = activeEntries.length;
    const silverGain = cnt * 95;
    const grainGain = cnt * 18;
    state.resources.silver += silverGain;
    state.resources.grain += grainGain;
    state.fief.morale = clamp((state.fief.morale || 65) + 6, 10, 100);
    state.resources.reputation += 25;
    const lordNames = activeEntries.map(([, cid]) => state.children.find(c => c.id === cid)?.name).filter(Boolean);
    addLog("player", `【別房千里回援】鎮守外郡之別房房主（${lordNames.join("、")}）齊派車馬押送歲貢入祖宅：白銀 +${silverGain} 兩、糧草 +${grainGain} 擔、私兵士氣 +6、聲望 +25！`);
    emit("toast", { kind: "gold", title: `別房回援 +${silverGain} 兩`, body: `押送糧草 +${grainGain} 擔 · 士氣 +6 · 聲望 +25！` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Evaluate Royal Kin (Huangqin) status and eligibility via marriage or blood-pact alliance with clan_crown
  function isRoyalKinStatus(targetState) {
    const st = targetState || state;
    if (!st) return { claimed: false, eligible: false, reason: "", crownRelation: 0 };
    const crown = (st.clans || []).find(c => c.id === "clan_crown");
    const crownRel = crown ? (crown.relation || 0) : 0;
    const spouseRoyal = (st.npcs || []).some(n => n.alive && (n.isSpouse || n.isSideConsort) && n.clanId === "clan_crown");
    const childRoyal = (st.children || []).some(c => c.alive && !c.spouseWidowed && c.marriedClanId === "clan_crown");
    const tierRank = getClanTier(st.resources?.reputation || 0).rank;
    const pactRoyal = !!(crown && crown.bloodPact && crownRel >= 60 && tierRank >= 5);
    const eligible = spouseRoyal || childRoyal || pactRoyal;
    const reason = spouseRoyal ? "已與洛京宗室正側聯姻" : (childRoyal ? "族中子嗣已與洛京宗室結親" : (pactRoyal ? "已與洛京宗室歃血會盟（名門以上）" : "需與洛京殘淵宗室聯姻，或江南名門(5階)以上且歃血會盟(關係≥60)"));
    return { claimed: !!st.isRoyalKin, eligible, reason, crownRelation: crownRel };
  }

  // Six-Ministries Annual Real-Power Directive (unlocked at officialRank >= 8; +25% Minister authority at officialRank >= 10)
  function executeMinistryDecree(ministryId, choiceKey) {
    if (!state) return false;
    const p = state.player;
    if ((p.officialRank || 0) < 8) {
      emit("toast", { kind: "crimson", title: "官階未入六部", body: "須官拜正四品「六部郎中」以上（Lv.8+），方具批示六部實權政務資格！" });
      return false;
    }
    if (state.ministryActionYear === state.date.year) {
      emit("toast", { kind: "gold", title: "本年部務已批示", body: "六部年度實權大政每年限親自主持批示一次，請待來年再行權衡。" });
      return false;
    }
    const dir = MINISTRY_DIRECTIVES.find(m => m.id === ministryId);
    if (!dir) return false;
    if (p.stamina < 15) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "入朝親批六部大政需消耗 15 點體力。" });
      return false;
    }
    p.stamina = clamp(p.stamina - 15, 0, 100);
    state.ministryActionYear = state.date.year;
    state.ministryDecreesDone = (state.ministryDecreesDone || 0) + 1;
    const authMult = (p.officialRank || 0) >= 10 ? 1.25 : 1.0;
    const authTag = authMult > 1 ? "（尚書／相臣總裁 +25%）" : "";

    if (ministryId === "min_personnel") {
      if (choiceKey === "merit") {
        const mGain = Math.round(55 * authMult);
        const rGain = Math.round(65 * authMult);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100);
        p.officialMerit += mGain;
        state.resources.reputation += rGain;
        const promoTargets = [
          ...state.children.filter(c => c.alive && c.recommendedOffice && (c.officialRank || 1) < 10).map(c => ({ obj: c, isChild: true })),
          ...state.npcs.filter(n => n.alive && n.recommendedOffice && (n.rank || 1) < 10).map(n => ({ obj: n, isChild: false }))
        ];
        let promoNote = "";
        if (promoTargets.length) {
          const t = pick(promoTargets);
          if (t.isChild) {
            t.obj.officialRank = Math.min(10, (t.obj.officialRank || 1) + 1);
            syncGenealogyNode(t.obj);
            promoNote = `，並合規拔擢族嗣「${t.obj.name}」晉升至${OFFICIAL_RANKS[t.obj.officialRank]?.title}`;
          } else {
            t.obj.rank = Math.min(10, (t.obj.rank || 1) + 1);
            promoNote = `，並合規拔擢門客「${t.obj.name}」晉升至${OFFICIAL_RANKS[t.obj.rank]?.title}`;
          }
        }
        addLog("player", `【吏部實權 · 唯才是舉${authTag}】親批銓選拔擢清流賢才，清譽 +8、政績 +${mGain}、聲望 +${rGain}${promoNote}！`);
        emit("toast", { kind: "jade", title: "吏部銓選 · 清流譽滿", body: `政績 +${mGain} · 聲望 +${rGain} · 清譽 +8${promoNote}` });
      } else {
        const sGain = Math.round(160 * authMult);
        const mGain = Math.round(35 * authMult);
        state.resources.silver += sGain;
        p.officialMerit += mGain;
        p.gauges.influence = clamp((p.gauges.influence || 0) + 10, 0, 100);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep - 4, 0, 100);
        p.gauges.wanted = clamp((p.gauges.wanted || 0) + 6, 0, 100);
        const friends = state.clans.filter(c => c.id !== "clan_bandit");
        const fc = friends.length ? pick(friends) : null;
        if (fc) fc.relation = clamp((fc.relation || 0) + 15, -100, 100);
        addLog("player", `【吏部實權 · 廣植門生${authTag}】於空缺授官中安插門生故吏，獲謝銀 +${sGain} 兩、權勢 +10、政績 +${mGain}${fc ? `、「${fc.name}」關係 +15` : ""}（清譽 -4、忌憚 +6）。`);
        emit("toast", { kind: "gold", title: `吏部布子 · 謝銀 +${sGain} 兩`, body: "權勢 +10 · 友族關係 +15（忌憚 +6）" });
      }
    } else if (ministryId === "min_revenue") {
      if (choiceKey === "remit") {
        const rGain = Math.round(80 * authMult);
        const mGain = Math.round(45 * authMult);
        state.resources.reputation += rGain;
        p.officialMerit += mGain;
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100);
        p.gauges.harmony = clamp(p.gauges.harmony + 5, 0, 100);
        p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 8);
        addLog("player", `【戶部實權 · 奏免苛賦${authTag}】核定各郡歲賦奏請減免苛稅，九州頌德（聲望 +${rGain}、政績 +${mGain}、清譽 +10、忌憚 -8、和睦 +5）！`);
        emit("toast", { kind: "jade", title: "戶部免賦 · 萬民頌德", body: `聲望 +${rGain} · 清譽 +10 · 忌憚 -8！` });
      } else {
        const sGain = Math.round(260 * authMult);
        const gGain = Math.round(30 * authMult);
        state.resources.silver += sGain;
        state.resources.grain += gGain;
        p.gauges.influence = clamp((p.gauges.influence || 0) + 6, 0, 100);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep - 6, 0, 100);
        p.gauges.wanted = clamp((p.gauges.wanted || 0) + 6, 0, 100);
        addLog("alert", `【戶部實權 · 嚴徵攤派${authTag}】嚴令各郡催科並截留羨餘耗羨，進帳白銀 +${sGain} 兩、糧草 +${gGain} 擔、權勢 +6（清譽 -6、忌憚 +6）。`);
        emit("toast", { kind: "gold", title: `戶部攤派 · +${sGain} 兩`, body: `糧草 +${gGain} 擔 · 權勢 +6（清譽 -6）` });
      }
    } else if (ministryId === "min_war") {
      if (choiceKey === "campaign") {
        const milGain = Math.round(85 * authMult * (getImperialEdict().milMeritMult || 1.0));
        const rGain = Math.round(70 * authMult);
        p.militaryMerit += milGain;
        state.resources.reputation += rGain;
        state.fief.morale = clamp((state.fief.morale || 65) + 8, 10, 100);
        const targetPref = state.prefectures.filter(pr => !pr.pacified && (pr.rebelPower || 0) > 0).sort((a, b) => (b.rebelPower || 0) - (a.rebelPower || 0))[0];
        let prefNote = "";
        if (targetPref) {
          const drop = Math.round(18 * authMult);
          targetPref.rebelPower = Math.max(0, (targetPref.rebelPower || 0) - drop);
          if (targetPref.rebelPower === 0) { targetPref.pacified = true; targetPref.status = "朝廷治下"; prefNote = `，禁軍一舉平定「${targetPref.name}」`; }
          else prefNote = `，重創「${targetPref.name}」叛力 -${drop}（餘 ${targetPref.rebelPower}）`;
        }
        addLog("player", `【兵部實權 · 調遣禁軍討叛${authTag}】頒發兵符遣精銳進討亂鎮（軍功 +${milGain}、聲望 +${rGain}、士氣 +8${prefNote}）！`);
        emit("toast", { kind: "gold", title: "兵部調兵 · 大捷奏凱", body: `軍功 +${milGain} · 聲望 +${rGain}${prefNote}` });
      } else {
        const gGain = Math.round(40 * authMult);
        const milGain = Math.round(45 * authMult);
        state.resources.grain += gGain;
        p.militaryMerit += milGain;
        state.fief.morale = clamp((state.fief.morale || 65) + 12, 10, 100);
        p.gauges.wanted = clamp((p.gauges.wanted || 0) + 4, 0, 100);
        addLog("player", `【兵部實權 · 移撥邊備固封${authTag}】藉兵部權柄為自家封邑與塢堡撥調軍糧精甲（糧草 +${gGain} 擔、士氣 +12、軍功 +${milGain}，忌憚 +4）。`);
        emit("toast", { kind: "jade", title: `兵部移撥 · 糧草 +${gGain} 擔`, body: `士氣 +12 · 軍功 +${milGain}（忌憚 +4）` });
      }
    } else if (ministryId === "min_justice") {
      if (choiceKey === "impartial") {
        const mGain = Math.round(50 * authMult);
        const rGain = Math.round(60 * authMult);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 10, 0, 100);
        p.officialMerit += mGain;
        state.resources.reputation += rGain;
        p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 10);
        let clueMsg = "";
        if (!state.revenge.resolved) { gainRevengeClue(1, "於刑部覆審舊案時查獲當年血案的密檔原件"); clueMsg = "，並於舊檔中覓得血仇線索 +1"; }
        addLog("player", `【刑部實權 · 明鏡平反${authTag}】覆審冤案還清流公道（清譽 +10、政績 +${mGain}、聲望 +${rGain}、忌憚 -10${clueMsg}）！`);
        emit("toast", { kind: "jade", title: "刑部平反 · 清名震朝", body: `清譽 +10 · 政績 +${mGain} · 忌憚 -10${clueMsg}` });
      } else {
        const sGain = Math.round(180 * authMult);
        const rivals = state.clans.filter(c => c.id !== "clan_bandit" && !c.bloodPact).sort((a, b) => (a.relation || 0) - (b.relation || 0));
        const target = rivals[0] || null;
        if (target) {
          target.power = Math.max(5, (target.power || 50) - Math.round(12 * authMult));
          target.relation = clamp((target.relation || 0) - 18, -100, 100);
          enforceClanAllianceConsistency(target);
        }
        state.resources.silver += sGain;
        p.gauges.influence = clamp((p.gauges.influence || 0) + 8, 0, 100);
        p.gauges.cleanRep = clamp(p.gauges.cleanRep - 4, 0, 100);
        p.gauges.wanted = clamp((p.gauges.wanted || 0) + 5, 0, 100);
        addLog("alert", `【刑部實權 · 嚴辦政敵${authTag}】核定彈章抄沒${target ? `敵族「${target.name}」（威勢大挫、關係 -18）` : "權豪"}家產，入銀 +${sGain} 兩、權勢 +8（清譽 -4、忌憚 +5）。`);
        emit("toast", { kind: "gold", title: `刑部抄沒 · +${sGain} 兩`, body: `${target ? target.name + "威勢大挫 · " : ""}權勢 +8（忌憚 +5）` });
      }
    }
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Royal Court Political Interactions with clan_crown (Royal Kin recognition, Heir Advice, Imperial Match, Royal Banquet)
  function royalCourtAction(actionType, subChoice = null) {
    if (!state) return false;
    const p = state.player;
    const crown = state.clans.find(c => c.id === "clan_crown");
    const rk = isRoyalKinStatus();

    if (actionType === "claim_royal_kin") {
      if (state.isRoyalKin) {
        emit("toast", { kind: "gold", title: "已是皇親家族", body: `${state.clanName}早已蒙聖上冊封為皇親家族。` });
        return false;
      }
      if (!rk.eligible) {
        emit("toast", { kind: "crimson", title: "未達皇親資歷", body: rk.reason });
        return false;
      }
      state.isRoyalKin = true;
      state.resources.reputation += 120;
      p.gauges.influence = clamp((p.gauges.influence || 0) + 12, 0, 100);
      p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 10);
      if (crown) crown.relation = clamp((crown.relation || 0) + 15, -100, 100);
      addLog("player", `【冊封皇親家族 · 天潢榮寵】因${rk.reason}，洛京天子頒旨冊封「${state.clanName}」為【皇親家族】！聲望 +120、權勢 +12、朝廷忌憚 -10，此後每月永久享皇親聲望 +15 與消忌 -1，並解鎖御旨賜婚權柄！`);
      emit("toast", { kind: "gold", title: "冊封【皇親家族】！", body: "聲望 +120 · 權勢 +12 · 永久享月度皇親威望！" });
      checkAchievements();
      emit("update", state);
      return true;
    }

    const canAccessRoyal = state.isRoyalKin || rk.crownRelation >= 20 || (p.officialRank || 0) >= 5 || (p.nobilityRank || 0) >= 1;
    if (!canAccessRoyal) {
      emit("toast", { kind: "crimson", title: "尚未獲准出入宮禁", body: "須官居從五品(Lv.5)、受封爵位、或與洛京殘淵宗室關係達 20 以上，方能參與皇室宗室互動！" });
      return false;
    }
    if (state.royalActionYear === state.date.year) {
      emit("toast", { kind: "gold", title: "本年已赴宮禁議事", body: "皇室宗室政治互動每年限行一次，請待來年再開宮門。" });
      return false;
    }

    if (actionType === "advise_heir") {
      if (state.resources.silver < 80) { emit("toast", { kind: "crimson", title: "禮銀不足", body: "入宮進呈立儲策疏備禮需 80 兩。" }); return false; }
      if (p.stamina < 12) { emit("toast", { kind: "crimson", title: "體力不足", body: "御前議儲需消耗 12 點體力。" }); return false; }
      state.resources.silver -= 80;
      p.stamina = clamp(p.stamina - 12, 0, 100);
      state.royalActionYear = state.date.year;
      state.royalActionsDone = (state.royalActionsDone || 0) + 1;
      const pickHeir = subChoice === "heir_martial" ? "heir_martial" : "heir_eldest";
      state.royalHeirBacking = pickHeir;
      if (pickHeir === "heir_eldest") {
        p.officialMerit += 55;
        p.gauges.cleanRep = clamp(p.gauges.cleanRep + 8, 0, 100);
        p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 8);
        state.resources.reputation += 60;
        if (crown) crown.relation = clamp((crown.relation || 0) + 15, -100, 100);
        addLog("player", "【御前密議立儲 · 輔佐仁德嫡長皇子】進表力贊立嫡長定國本，獲政績 +55、清譽 +8、聲望 +60、洛京宗室關係 +15、忌憚 -8！");
        emit("toast", { kind: "jade", title: "輔佐嫡長皇子 · 聖心甚悅", body: "政績 +55 · 清譽 +8 · 聲望 +60 · 忌憚 -8！" });
      } else {
        p.militaryMerit += 65;
        state.fief.morale = clamp((state.fief.morale || 65) + 10, 10, 100);
        p.gauges.influence = clamp((p.gauges.influence || 0) + 8, 0, 100);
        state.resources.reputation += 55;
        if (crown) crown.relation = clamp((crown.relation || 0) + 12, -100, 100);
        addLog("player", "【御前密議立儲 · 輔佐英武藩鎮皇子】建言立英武皇子統軍平亂，獲軍功 +65、私兵士氣 +10、權勢 +8、聲望 +55、洛京宗室關係 +12！");
        emit("toast", { kind: "gold", title: "輔佐英武皇子 · 軍威大振", body: "軍功 +65 · 士氣 +10 · 權勢 +8 · 聲望 +55！" });
      }
    } else if (actionType === "imperial_match") {
      if (!state.isRoyalKin && (p.officialRank || 0) < 7 && (p.nobilityRank || 0) < 3) {
        emit("toast", { kind: "crimson", title: "資格未達御旨賜婚", body: "奏請御旨賜婚須為「皇親家族」、官居從四品(Lv.7+)或爵封鎮軍伯(Lv.3+)以上！" });
        return false;
      }
      if (state.resources.silver < 100) { emit("toast", { kind: "crimson", title: "謝恩儀銀不足", body: "奏請御旨賜婚備謝恩宮禮需 100 兩。" }); return false; }
      if (p.stamina < 12) { emit("toast", { kind: "crimson", title: "體力不足", body: "入殿請旨賜婚需消耗 12 點體力。" }); return false; }
      state.resources.silver -= 100;
      p.stamina = clamp(p.stamina - 12, 0, 100);
      state.royalActionYear = state.date.year;
      state.royalActionsDone = (state.royalActionsDone || 0) + 1;
      state.resources.reputation += 65;
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + 6, 0, 100);
      const hasMain = state.npcs.some(n => n.alive && n.isSpouse);
      const pureClosed = state.modeId === "pure_love" && hasMain;
      const targetNpc = (!pureClosed && subChoice) ? state.npcs.find(n => n.id === subChoice && n.alive && !n.isSpouse && !n.isSideConsort && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩" && n.clanId !== "clan_bandit") : null;
      if (targetNpc) {
        targetNpc.met = true;
        if (targetNpc.relation === "陌生") targetNpc.relation = "御賜良緣";
        targetNpc.affinity = clamp(targetNpc.affinity + 18, -100, 100);
        state.matchmakerDiscount = true;
        const tClan = state.clans.find(c => c.id === targetNpc.clanId);
        if (tClan) tClan.relation = clamp((tClan.relation || 0) + 20, -100, 100);
        addLog("romance", `【御旨賜婚 · 紅線降臨】天子親降賜婚金旨撮合你與「${targetNpc.name}」：對方好感 +18、其宗族關係 +20、聲望 +65，並免潤筆直獲媒官紅線七折契書！`, [targetNpc.name]);
        emit("toast", { kind: "plum", title: `御旨賜婚 · ${targetNpc.name}`, body: "好感 +18 · 宗族關係 +20 · 獲紅線七折契書！" });
      } else {
        const spList = state.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort));
        spList.forEach(s => { s.affinity = clamp(s.affinity + 10, -100, 100); });
        p.gauges.harmony = clamp(p.gauges.harmony + 12, 0, 100);
        addLog("romance", `【御賜合家嘉獎】天子嘉許${state.clanName}家風清睦，賜下御釀彩緞（正側室好感各 +10、後宅和睦 +12、聲望 +65、清譽 +6）！`);
        emit("toast", { kind: "gold", title: "御賜嘉獎 · 闔府承恩", body: "正側室好感 +10 · 和睦 +12 · 聲望 +65！" });
      }
    } else if (actionType === "royal_banquet") {
      if (state.resources.silver < 90) { emit("toast", { kind: "crimson", title: "席儀銀兩不足", body: "赴洛京宗室御宴備賀禮需 90 兩。" }); return false; }
      if (p.stamina < 10) { emit("toast", { kind: "crimson", title: "體力不足", body: "赴宮宴斡旋諸藩需消耗 10 點體力。" }); return false; }
      state.resources.silver -= 90;
      p.stamina = clamp(p.stamina - 10, 0, 100);
      state.royalActionYear = state.date.year;
      state.royalActionsDone = (state.royalActionsDone || 0) + 1;
      if (crown) crown.relation = clamp((crown.relation || 0) + 18, -100, 100);
      p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 8);
      state.resources.reputation += 50;
      state.resources.affectionPts += 12;
      const unmetRoyal = state.npcs.filter(n => n.alive && !n.met && (n.clanId === "clan_crown" || n.occId === "occ_noble" || n.occId === "occ_official") && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩");
      let metMsg = "";
      if (unmetRoyal.length) {
        const guest = pick(unmetRoyal);
        guest.met = true;
        if (guest.relation === "陌生") guest.relation = "御宴初識";
        guest.affinity = clamp(guest.affinity + 14, -100, 100);
        if (state.npcs.filter(x => x.followed && x.alive).length < state.settings.followCap) guest.followed = true;
        metMsg = `，更於席間結識俊彥「${guest.name}」（好感 +14）`;
      }
      addLog("romance", `【宗室御宴 · 斡旋諸藩】應邀赴洛京宮宴與宗室王孫把酒言歡，洛京宗室關係 +18、朝廷忌憚 -8、聲望 +50、情意 +12${metMsg}！`);
      emit("toast", { kind: "gold", title: "宗室御宴圓滿歸來", body: `洛京宗室關係 +18 · 忌憚 -8 · 聲望 +50${metMsg}` });
    } else {
      return false;
    }
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Sign a 12-month Cross-Prefecture Specialty Trade Supply Contract with a friendly clan (max 2 active)
  function signTradeContract(clanId, goodId) {
    if (!state) return false;
    if (!Array.isArray(state.tradeContracts)) state.tradeContracts = [];
    if (state.tradeContracts.length >= TRADE_CONTRACT_CONFIG.maxActive) {
      emit("toast", { kind: "crimson", title: "商約席位已滿", body: `同時至多執掌 ${TRADE_CONTRACT_CONFIG.maxActive} 份跨年特產供貨合約，請待滿期盤點或提前解約。` });
      return false;
    }
    const cl = state.clans.find(c => c.id === clanId && c.id !== "clan_bandit");
    const gd = TRADE_GOODS.find(g => g.id === goodId);
    if (!cl || !gd) return false;
    if ((cl.relation || 0) < TRADE_CONTRACT_CONFIG.minRelation) {
      emit("toast", { kind: "crimson", title: "世家交誼未足", body: `與「${cl.name}」簽訂跨年特產長約須兩族關係達 ${TRADE_CONTRACT_CONFIG.minRelation} 以上（當前 ${cl.relation || 0}）。` });
      return false;
    }
    if (state.tradeContracts.some(ct => ct.clanId === cl.id && ct.goodId === gd.id)) {
      emit("toast", { kind: "gold", title: "已有同項合約", body: `我族正與「${cl.name}」履行「${gd.name}」供貨合約，請另選世家或貨品。` });
      return false;
    }
    const dep = TRADE_CONTRACT_CONFIG.deposit;
    if (state.resources.silver < dep) {
      emit("toast", { kind: "crimson", title: "履約按金不足", body: `簽署跨年特產供貨長約需押付誠意按金 ${dep} 兩。` });
      return false;
    }
    const p = state.player;
    if (p.stamina < 10) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "核驗特產貨單與用印簽約需消耗 10 點體力。" });
      return false;
    }
    state.resources.silver -= dep;
    p.stamina = clamp(p.stamina - 10, 0, 100);
    const estMonthly = Math.round((28 + gd.basePrice * 0.22 + (cl.allied ? 10 : 0)) * (1 + (p.stats.com || 40) * 0.004) * (getImperialEdict().shopMult || 1.0));
    state.tradeContracts.push({
      id: "ct_" + Date.now() + "_" + randInt(100, 999),
      clanId: cl.id,
      clanName: cl.name,
      goodId: gd.id,
      goodName: gd.name,
      monthsLeft: TRADE_CONTRACT_CONFIG.durationMonths,
      signedYear: state.date.year
    });
    cl.relation = clamp((cl.relation || 0) + 6, -100, 100);
    state.resources.reputation += 20;
    p.stats.com = clamp(p.stats.com + 1, 1, 100);
    addLog("player", `【簽署九州特產長約 · ${cl.name}】押銀 ${dep} 兩與「${cl.name}」訂立十二個月「${gd.name}」長期供貨合約！預計每月穩定分紅約 +${estMonthly} 兩，滿期再領歲末大盤點紅利 +${TRADE_CONTRACT_CONFIG.maturityBonus} 兩（商才 +1、聲望 +20）！`);
    emit("toast", { kind: "gold", title: `簽訂「${gd.name}」長約！`, body: `月紅約 +${estMonthly} 兩 · 12月滿期紅利 +${TRADE_CONTRACT_CONFIG.maturityBonus} 兩` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  function cancelTradeContract(contractId) {
    if (!state || !Array.isArray(state.tradeContracts)) return false;
    const idx = state.tradeContracts.findIndex(ct => ct.id === contractId);
    if (idx < 0) return false;
    const ct = state.tradeContracts[idx];
    state.tradeContracts.splice(idx, 1);
    const refund = 50;
    state.resources.silver += refund;
    const cl = state.clans.find(c => c.id === ct.clanId);
    if (cl) {
      cl.relation = clamp((cl.relation || 0) - 6, -100, 100);
      enforceClanAllianceConsistency(cl);
    }
    addLog("alert", `【提前解除特產商約】提前終止與「${ct.clanName}」之「${ct.goodName}」供貨合約，退回餘額按金 +${refund} 兩（兩族關係 -6）。`);
    emit("toast", { kind: "gold", title: "已解除特產長約", body: `退回餘額按金 +${refund} 兩（${ct.clanName}關係 -6）` });
    emit("update", state);
    return true;
  }

  // Batch upgrade all affordable shops (cheapest first; 5% bulk material discount when upgrading >= 2 shops)
  function batchUpgradeShops() {
    if (!state) return false;
    const cands = state.shops
      .map(s => {
        const def = SHOP_TYPES.find(t => t.id === s.typeId);
        return (def && s.level < 5) ? { shop: s, baseCost: Math.round(def.cost * 0.85 * s.level) } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.baseCost - b.baseCost);
    if (!cands.length) {
      emit("toast", { kind: "gold", title: "商鋪皆已滿級", body: "目前名下尚無可繼續擴建的商鋪。" });
      return false;
    }
    // Check if at least 2 shops fit with 5% bulk discount
    let countDiscounted = 0;
    let runningDisc = 0;
    for (const item of cands) {
      const c = Math.round(item.baseCost * 0.95);
      if (runningDisc + c <= state.resources.silver) { runningDisc += c; countDiscounted += 1; }
      else break;
    }
    const useDiscount = countDiscounted >= 2;
    let upgraded = 0;
    let totalSpent = 0;
    for (const item of cands) {
      const cost = useDiscount ? Math.round(item.baseCost * 0.95) : item.baseCost;
      if (state.resources.silver < cost) break;
      state.resources.silver -= cost;
      totalSpent += cost;
      item.shop.level += 1;
      upgraded += 1;
    }
    if (upgraded === 0) {
      emit("toast", { kind: "crimson", title: "銀兩不足", body: `最平價商鋪擴建需 ${cands[0].baseCost} 兩，現銀不足以集體修葺。` });
      return false;
    }
    if (upgraded >= 2) state.batchExpansionsDone = (state.batchExpansionsDone || 0) + 1;
    addLog("player", `【總管一鍵集體擴建商鋪】${useDiscount ? "享商幫批次工料九五折，" : ""}一次擴建 ${upgraded} 間名下商鋪，共耗銀 ${totalSpent} 兩，月利大幅攀升！`);
    emit("toast", { kind: "gold", title: `一鍵擴建 ${upgraded} 間商鋪！`, body: `共耗銀 ${totalSpent} 兩${useDiscount ? "（享批次95折）" : ""}` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Batch expand all affordable farms (cheapest first; 5% bulk discount when expanding >= 2 farms; auto-assigns steward at 20 farmers)
  function batchExpandFarms() {
    if (!state) return false;
    const cands = state.farms
      .filter(f => f.area < 10)
      .map(f => ({ farm: f, baseCost: 220 * f.area }))
      .sort((a, b) => a.baseCost - b.baseCost);
    if (!cands.length) {
      emit("toast", { kind: "gold", title: "農莊皆達十頃極限", body: "目前名下尚無可繼續擴墾的農莊。" });
      return false;
    }
    let countDiscounted = 0;
    let runningDisc = 0;
    for (const item of cands) {
      const c = Math.round(item.baseCost * 0.95);
      if (runningDisc + c <= state.resources.silver) { runningDisc += c; countDiscounted += 1; }
      else break;
    }
    const useDiscount = countDiscounted >= 2;
    let expanded = 0;
    let totalSpent = 0;
    let newStewards = 0;
    for (const item of cands) {
      const cost = useDiscount ? Math.round(item.baseCost * 0.95) : item.baseCost;
      if (state.resources.silver < cost) break;
      state.resources.silver -= cost;
      totalSpent += cost;
      item.farm.area += 1;
      item.farm.farmers = Math.min(item.farm.area * 10, item.farm.farmers + 4);
      if (item.farm.farmers >= 20 && !item.farm.hasSteward) {
        item.farm.hasSteward = true;
        newStewards += 1;
      }
      expanded += 1;
    }
    if (expanded === 0) {
      emit("toast", { kind: "crimson", title: "銀兩不足", body: `最平價莊園擴墾需 ${cands[0].baseCost} 兩，現銀不足以批次整頓。` });
      return false;
    }
    if (expanded >= 2) state.batchExpansionsDone = (state.batchExpansionsDone || 0) + 1;
    addLog("player", `【一鍵批次擴墾農莊】${useDiscount ? "享農莊整頓九五折，" : ""}一次擴墾 ${expanded} 座莊園（共耗銀 ${totalSpent} 兩${newStewards > 0 ? `，並新設 ${newStewards} 名莊頭` : ""}），田畝與佃農規模齊增！`);
    emit("toast", { kind: "jade", title: `批次擴墾 ${expanded} 座農莊！`, body: `共耗銀 ${totalSpent} 兩${useDiscount ? "（享批次95折）" : ""}` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Annual Strategic Order dispatched across all staffed Outer-Prefecture Branch Estates (once per year)
  function dispatchBranchOrder(orderId) {
    if (!state) return false;
    const ord = BRANCH_LORD_ORDERS.find(o => o.id === orderId);
    if (!ord) return false;
    const activeEntries = Object.entries(state.branchLords || {}).filter(([pid, cid]) =>
      (state.clanBranches || []).includes(pid) && state.children.some(c => c.id === cid && c.alive)
    );
    if (!activeEntries.length) {
      emit("toast", { kind: "crimson", title: "尚無坐鎮別房房主", body: "請先於「九州輿圖與別院」委派至少一位成年子弟坐鎮外郡別院，方可頒行別房軍政密令！" });
      return false;
    }
    if (state.branchOrderYear === state.date.year) {
      emit("toast", { kind: "gold", title: "本年已頒別房密令", body: "別房軍政密令每年限頒行一次，請待來年再調度外郡支脈。" });
      return false;
    }
    const p = state.player;
    if (p.stamina < 10) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "親批密令飛鴿調遣外郡別房需消耗 10 點體力。" });
      return false;
    }
    p.stamina = clamp(p.stamina - 10, 0, 100);
    state.branchOrderYear = state.date.year;
    state.branchOrdersDone = (state.branchOrdersDone || 0) + 1;
    const cnt = activeEntries.length;
    const lordKids = activeEntries.map(([, cid]) => state.children.find(c => c.id === cid && c.alive)).filter(Boolean);
    const lordNames = lordKids.map(c => c.name).join("、");

    if (orderId === "order_trade") {
      const sGain = cnt * 85;
      const rGain = cnt * 20;
      state.resources.silver += sGain;
      state.resources.reputation += rGain;
      p.stats.com = clamp(p.stats.com + 1, 1, 100);
      lordKids.forEach(c => { c.stats.com = clamp((c.stats.com || 40) + 2, 1, 100); });
      addLog("player", `【別房密令 · 外郡商路拓銷】別房房主（${lordNames}）聯手於外郡批售名產，賺回紅利 +${sGain} 兩、聲望 +${rGain}、家主商才 +1、房主商才各 +2！`);
      emit("toast", { kind: "gold", title: `外郡商路拓銷 +${sGain} 兩`, body: `聲望 +${rGain} · 房主商才各 +2！` });
    } else if (orderId === "order_charity") {
      const rGain = cnt * 35;
      const crGain = Math.min(12, cnt * 5);
      const hGain = Math.min(12, cnt * 4);
      const wCut = Math.min(12, cnt * 4);
      state.resources.reputation += rGain;
      p.gauges.cleanRep = clamp(p.gauges.cleanRep + crGain, 0, 100);
      p.gauges.harmony = clamp(p.gauges.harmony + hGain, 0, 100);
      p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - wCut);
      lordKids.forEach(c => {
        c.stats.lit = clamp((c.stats.lit || 40) + 2, 1, 100);
        c.stats.cha = clamp((c.stats.cha || 60) + 2, 1, 100);
      });
      addLog("player", `【別房密令 · 施粥廣善】別房房主（${lordNames}）於外郡開倉賑民修橋，聲望 +${rGain}、清譽 +${crGain}、和睦 +${hGain}、消忌 -${wCut}，房主文才魅力各 +2！`);
      emit("toast", { kind: "jade", title: `別房廣善 · 聲望 +${rGain}`, body: `清譽 +${crGain} · 消忌 -${wCut} · 房主文魅各 +2！` });
    } else {
      const mGain = cnt * 30;
      const milGain = cnt * 25;
      p.officialMerit += mGain;
      p.militaryMerit += milGain;
      lordKids.forEach(c => { c.stats.sch = clamp((c.stats.sch || 40) + 3, 1, 100); });
      let clueTxt = "";
      if (!state.revenge.resolved) {
        gainRevengeClue(1, `外郡別房房主（${lordNames}）透過跨郡商路暗網查獲滅門案線索`);
        clueTxt = "，並挖出滅門血仇線索 +1";
      }
      addLog("player", `【別房密令 · 外郡密網查案】別房房主（${lordNames}）聯動各郡暗線探報軍政（政績 +${mGain}、軍功 +${milGain}、房主計謀各 +3${clueTxt}）！`);
      emit("toast", { kind: "gold", title: `外郡密網回報 · 政績+${mGain}`, body: `軍功 +${milGain} · 房主計謀各 +3${clueTxt}` });
    }
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Batch educate all eligible school-age clan children (age 5-17, flat 12 stamina, 90% tuition discount when >= 2 children)
  function batchEducateChildren(trackId = "trk_lit") {
    if (!state) return false;
    const trk = CHILD_EDUCATE_TRACKS.find(t => t.id === trackId) || CHILD_EDUCATE_TRACKS[0];
    const eligible = state.children.filter(c => c.alive && c.age >= 5 && c.age <= 17 && !c.educatedThisMonth);
    if (!eligible.length) {
      emit("toast", { kind: "gold", title: "暫無待督課幼子", body: "目前並無尚未授課的 5 至 17 歲適齡子嗣。" });
      return false;
    }
    const p = state.player;
    if (p.stamina < 12) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "主持族學集體督課需消耗 12 點體力。" });
      return false;
    }
    const useDiscount = eligible.length >= 2 && state.resources.silver >= Math.round(trk.cost * 0.90) * 2;
    const unitCost = useDiscount ? Math.round(trk.cost * 0.90) : trk.cost;
    if (state.resources.silver < unitCost) {
      emit("toast", { kind: "crimson", title: "束脩不足", body: `延師集體講授「${trk.name}」至少需 ${unitCost} 兩束脩。` });
      return false;
    }
    p.stamina = clamp(p.stamina - 12, 0, 100);
    const schoolBonus = (state.mansion.school || 0);
    const tutorCount = state.npcs.filter(n => n.isRetainer && n.alive && n.retainerDuty === "tutor").length;
    const mainGain = 4 + Math.floor(schoolBonus * 0.6) + tutorCount;
    const secGain = 2 + Math.floor(schoolBonus * 0.3);
    let taught = 0;
    let totalSpent = 0;
    const xiucaiNames = [];
    for (const c of eligible) {
      if (state.resources.silver < unitCost) break;
      state.resources.silver -= unitCost;
      totalSpent += unitCost;
      c.educatedThisMonth = true;
      c.stats[trk.stat] = clamp((c.stats[trk.stat] || 20) + mainGain, 1, 100);
      c.stats[trk.secStat] = clamp((c.stats[trk.secStat] || 20) + secGain, 1, 100);
      c.schoolExp = (c.schoolExp || 0) + 1;
      if (c.age >= 12 && (c.examRank || 0) === 0 && c.stats.lit >= 65 && Math.random() < 0.35) {
        c.examRank = 1;
        c.examTitle = "少年秀才";
        state.resources.reputation += 50;
        syncGenealogyNode(c);
        xiucaiNames.push(c.name);
      }
      taught += 1;
    }
    if (taught >= 2) state.stewardBatchOpsDone = (state.stewardBatchOpsDone || 0) + 1;
    const xNote = xiucaiNames.length ? `，其中「${xiucaiNames.join("、")}」更脫穎而出高中少年秀才！` : "";
    addLog("player", `【族學一鍵集體督課 · ${trk.name}】${useDiscount ? "享族學聯課九折束脩，" : ""}一次督課 ${taught} 位適齡子嗣（共耗銀 ${totalSpent} 兩、體力 12），主屬性各 +${mainGain}、輔屬性各 +${secGain}${xNote}`);
    emit("toast", { kind: "jade", title: `集體督課 ${taught} 位子嗣！`, body: `${trk.name} · 共耗 ${totalSpent} 兩${useDiscount ? "（九折）" : ""}${xNote}` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Automatically assign idle living retainers to unassigned shops matching each shop's key stat
  function autoAssignShopManagers() {
    if (!state) return false;
    const usedIds = new Set(state.shops.map(s => s.managerNpcId).filter(Boolean));
    const idleRetainers = state.npcs.filter(n => n.alive && n.isRetainer && !usedIds.has(n.id));
    const emptyShops = state.shops.filter(s => !s.managerNpcId || !state.npcs.some(n => n.id === s.managerNpcId && n.alive && n.isRetainer));
    if (!emptyShops.length) {
      emit("toast", { kind: "gold", title: "商鋪皆已派駐掌櫃", body: "名下商鋪皆已有在世門客掌櫃坐鎮打理。" });
      return false;
    }
    if (!idleRetainers.length) {
      emit("toast", { kind: "crimson", title: "暫無空閒門客", body: "所有在世門客均已派任商鋪掌櫃，請先延攬更多門客。" });
      return false;
    }
    const pool = idleRetainers.slice();
    let assigned = 0;
    const pairs = [];
    for (const s of emptyShops) {
      if (!pool.length) break;
      const def = SHOP_TYPES.find(t => t.id === s.typeId);
      const keyStat = def ? def.stat : "com";
      pool.sort((a, b) => (b.stats[keyStat] || 0) - (a.stats[keyStat] || 0));
      const best = pool.shift();
      s.managerNpcId = best.id;
      assigned += 1;
      pairs.push(`${best.name}→${s.name}`);
    }
    if (assigned > 0) state.stewardBatchOpsDone = (state.stewardBatchOpsDone || 0) + 1;
    addLog("player", `【大總管一鍵補派掌櫃】按專長屬性自動委派 ${assigned} 位門客坐鎮空缺商鋪（${pairs.join("、")}），各鋪月利額外 +18%！`);
    emit("toast", { kind: "jade", title: `已補派 ${assigned} 位商鋪掌櫃！`, body: "依各鋪主屬性擇優派駐，月利 +18%！" });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Batch repair/upgrade all affordable mansion buildings (ruined Lv.0 first, then cheapest; 5% bulk discount when >= 2 upgrades)
  function batchUpgradeMansion() {
    if (!state) return false;
    const cands = MANSION_BUILDINGS
      .map(def => {
        const lv = state.mansion[def.id] || 0;
        if (lv >= def.maxLv) return null;
        return { def, lv, baseCost: Math.round(def.baseCost * Math.pow(1.48, lv)) };
      })
      .filter(Boolean)
      .sort((a, b) => (a.lv === 0 && b.lv > 0 ? -1 : (b.lv === 0 && a.lv > 0 ? 1 : a.baseCost - b.baseCost)));
    if (!cands.length) {
      emit("toast", { kind: "gold", title: "府邸建築皆臻滿階", body: "十二處府邸建築皆已擴建至最高等階！" });
      return false;
    }
    let discCnt = 0;
    let discSum = 0;
    for (const item of cands) {
      const dc = Math.round(item.baseCost * 0.95);
      if (discSum + dc <= state.resources.silver) { discSum += dc; discCnt += 1; }
      else break;
    }
    const useDiscount = discCnt >= 2;
    let upgraded = 0;
    let totalSpent = 0;
    let totalRep = 0;
    for (const item of cands) {
      const cost = useDiscount ? Math.round(item.baseCost * 0.95) : item.baseCost;
      if (state.resources.silver < cost) break;
      state.resources.silver -= cost;
      totalSpent += cost;
      const repGain = 20 + item.lv * 10;
      state.mansion[item.def.id] = item.lv + 1;
      state.resources.reputation += repGain;
      totalRep += repGain;
      upgraded += 1;
    }
    if (upgraded === 0) {
      emit("toast", { kind: "crimson", title: "銀兩不足", body: `最先待修之「${cands[0].def.name}」需 ${cands[0].baseCost} 兩，現銀不足以統修。` });
      return false;
    }
    if (upgraded >= 2) state.stewardBatchOpsDone = (state.stewardBatchOpsDone || 0) + 1;
    addLog("player", `【府邸營造一鍵統修】${useDiscount ? "享大工匠總包九五折，" : ""}一次修繕擴建 ${upgraded} 處府邸建築，共耗銀 ${totalSpent} 兩、聲望 +${totalRep}，宅院氣象煥然一新！`);
    emit("toast", { kind: "gold", title: `一鍵統修 ${upgraded} 處建築！`, body: `耗銀 ${totalSpent} 兩 · 聲望 +${totalRep}${useDiscount ? "（享95折）" : ""}` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Batch upgrade all affordable Fief Domain Buildings (cheapest first; flat 12 stamina; 95% bulk discount when >= 2 upgrades)
  function batchUpgradeFief() {
    if (!state) return false;
    const p = state.player;
    if ((p.nobilityRank || 0) < 1) {
      emit("toast", { kind: "crimson", title: "尚未受封爵位", body: "須先受封「開國男」以上爵位獲賜封邑，方可興建封地基業！" });
      return false;
    }
    if (!state.fief.buildings) state.fief.buildings = { fief_granary: 0, fief_market: 0, fief_armory: 0, fief_academy: 0 };
    const cands = FIEF_BUILDINGS
      .map(def => {
        const lv = state.fief.buildings[def.id] || 0;
        return lv < def.maxLv ? { def, lv, baseCost: Math.round(def.baseCost * Math.pow(1.45, lv)) } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.baseCost - b.baseCost);
    if (!cands.length) {
      emit("toast", { kind: "gold", title: "封邑基業已臻滿階", body: "四大封邑基業皆已升至最高 Lv.3！" });
      return false;
    }
    if (p.stamina < 12) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "統籌封邑營造需消耗 12 點體力。" });
      return false;
    }
    let discCnt = 0;
    let discSum = 0;
    for (const item of cands) {
      const dc = Math.round(item.baseCost * 0.95);
      if (discSum + dc <= state.resources.silver) { discSum += dc; discCnt += 1; }
      else break;
    }
    const useDiscount = discCnt >= 2;
    const minNeeded = useDiscount ? Math.round(cands[0].baseCost * 0.95) : cands[0].baseCost;
    if (state.resources.silver < minNeeded) {
      emit("toast", { kind: "crimson", title: "營造銀兩不足", body: `最平價封邑工程「${cands[0].def.name}」需 ${cands[0].baseCost} 兩。` });
      return false;
    }
    p.stamina = clamp(p.stamina - 12, 0, 100);
    let upgraded = 0;
    let totalSpent = 0;
    for (const item of cands) {
      const cost = useDiscount ? Math.round(item.baseCost * 0.95) : item.baseCost;
      if (state.resources.silver < cost) break;
      state.resources.silver -= cost;
      totalSpent += cost;
      state.fief.buildings[item.def.id] = item.lv + 1;
      state.resources.reputation += 40;
      p.gauges.influence = clamp((p.gauges.influence || 0) + 4, 0, 100);
      upgraded += 1;
    }
    if (upgraded >= 2) state.stewardBatchOpsDone = (state.stewardBatchOpsDone || 0) + 1;
    addLog("player", `【封邑基業一鍵統建】${useDiscount ? "享封邑工料九五折，" : ""}一次擴建 ${upgraded} 處封地設施（耗銀 ${totalSpent} 兩、聲望 +${upgraded * 40}、權勢 +${upgraded * 4}）！`);
    emit("toast", { kind: "gold", title: `一鍵擴建 ${upgraded} 處封邑！`, body: `耗銀 ${totalSpent} 兩 · 聲望 +${upgraded * 40}${useDiscount ? "（享95折）" : ""}` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // One-click fill clan troops up to troop cap (or maximum affordable at 6 silver per soldier)
  function fillClanTroops() {
    if (!state) return false;
    const baseCap = NOBILITY_TITLES[state.player.nobilityRank]?.troopsCap || (getClanTier(state.resources.reputation).rank >= 4 ? 120 : 0);
    const cap = baseCap + (state.fief.buildings?.fief_armory || 0) * 80;
    if (cap <= 0) {
      emit("toast", { kind: "crimson", title: "未獲練兵資格", body: "須家族晉升「一郡望族」或受封爵位後，方可招募家族私兵。" });
      return false;
    }
    const missing = Math.max(0, cap - (state.fief.troops || 0));
    if (missing <= 0) {
      emit("toast", { kind: "gold", title: "私兵已滿編", body: `當前編制上限 ${cap} 人，無須補員。` });
      return false;
    }
    const affordable = Math.floor(state.resources.silver / 6);
    const add = Math.min(missing, affordable);
    if (add <= 0) {
      emit("toast", { kind: "crimson", title: "軍費不足", body: "每招募 1 名精兵需安家銀 6 兩，現銀不足以募兵。" });
      return false;
    }
    const cost = add * 6;
    state.resources.silver -= cost;
    state.fief.troops = (state.fief.troops || 0) + add;
    addLog("player", `【一鍵滿編募兵】耗銀 ${cost} 兩一次補齊私兵 ${add} 名（現有編制 ${state.fief.troops}/${cap} 人），軍容鼎盛！`);
    emit("toast", { kind: "gold", title: `補齊私兵 +${add} 人！`, body: `耗銀 ${cost} 兩 · 現編 ${state.fief.troops}/${cap} 人` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Establish or re-engrave the Clan Generation Ranking Poem (House of Legacy generation-ranking system; preserves ALLOWED_CHARACTER_NAMES)
  function setClanGenerationPoem(poemInput) {
    if (!state) return false;
    const raw = String(poemInput || "").replace(/\s+/g, "");
    const chars = Array.from(raw);
    if (chars.length < 4 || chars.length > 8) {
      emit("toast", { kind: "crimson", title: "字輩詩長度不符", body: "宗族字輩詩須為 4 至 8 個不重複中文字（如：承景宣明德澤昭遠）。" });
      return false;
    }
    if (!/^[\u4e00-\u9fff]+$/.test(raw)) {
      emit("toast", { kind: "crimson", title: "字輩須為純漢字", body: "宗族玉牒字輩僅接受純漢字，請勿夾雜標點或英數。" });
      return false;
    }
    if (new Set(chars).size !== chars.length) {
      emit("toast", { kind: "crimson", title: "字輩不可重複", body: "字輩詩中各代排行字不可重複，以免宗譜長幼失序。" });
      return false;
    }
    if (/[\u5ac1\u5a18\u59d0\u59b9\u5973\u59bb\u6bcd\u59d1\u59e8\u5a62\u4e2b]/.test(raw)) {
      emit("toast", { kind: "crimson", title: "字輩用語不合古制", body: "本世家為全男尊脈，請擇剛健溫雅之字作為世代排行字輩。" });
      return false;
    }
    const alreadySet = !!(state.clanGenerationPoem && state.clanGenerationPoem.length >= 4);
    if (alreadySet && state.clanGenerationPoem === raw) {
      emit("toast", { kind: "gold", title: "現行字輩相同", body: `玉牒現行字輩已為「${raw}」。` });
      return false;
    }
    const cost = alreadySet ? 60 : 0;
    if (cost > 0 && state.resources.silver < cost) {
      emit("toast", { kind: "crimson", title: "重刻玉牒銀兩不足", body: `改刻宗族字輩詩須備工料香燭銀 ${cost} 兩。` });
      return false;
    }
    if (cost > 0) state.resources.silver -= cost;
    state.clanGenerationPoem = raw;
    if (!alreadySet) {
      state.resources.reputation += 40;
      state.player.gauges.cleanRep = clamp((state.player.gauges.cleanRep || 60) + 6, 0, 100);
      state.player.gauges.harmony = clamp((state.player.gauges.harmony || 70) + 6, 0, 100);
    }
    addLog("player", `【玉牒刻定字輩詩】${alreadySet ? `耗銀 ${cost} 兩重修` : "首度訂立"}${state.clanName}世代字輩詩「${chars.join(" · ")}」！族譜各代長幼昭明，宗族凝聚力永久 +4${alreadySet ? "" : "（聲望 +40、清譽 +6、和睦 +6）"}！`);
    emit("toast", { kind: "gold", title: "宗族字輩詩已刻入玉牒！", body: `${chars.join(" · ")} · 宗族凝聚 +4` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Dispatch silver or grain disaster relief to clear an active prefecture calamity (House of Legacy disaster relief)
  function relievePrefectureDisaster(prefId, method = "silver") {
    if (!state) return false;
    const pr = state.prefectures.find(x => x.id === prefId);
    if (!pr || !pr.disaster) {
      emit("toast", { kind: "gold", title: "該郡無災情", body: "此郡目前風調雨順，無須撥款賑災。" });
      return false;
    }
    const disDef = PREFECTURE_DISASTERS.find(d => d.id === pr.disaster.id) || PREFECTURE_DISASTERS[0];
    const p = state.player;
    if (p.stamina < 10) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "統籌撥款或開倉押糧賑災需消耗 10 點體力。" });
      return false;
    }
    const useGrain = method === "grain";
    if (useGrain) {
      if (state.resources.grain < disDef.grainCost) {
        emit("toast", { kind: "crimson", title: "存糧不足", body: `開倉放糧平息「${pr.name} · ${disDef.name}」須備存糧 ${disDef.grainCost} 擔。` });
        return false;
      }
      state.resources.grain -= disDef.grainCost;
    } else {
      if (state.resources.silver < disDef.silverCost) {
        emit("toast", { kind: "crimson", title: "賑銀不足", body: `撥銀賑災平息「${pr.name} · ${disDef.name}」須備白銀 ${disDef.silverCost} 兩。` });
        return false;
      }
      state.resources.silver -= disDef.silverCost;
    }
    p.stamina = clamp(p.stamina - 10, 0, 100);
    pr.disaster = null;
    state.disastersRelieved = (state.disastersRelieved || 0) + 1;
    const meritGain = Math.round(45 * (getImperialEdict().meritMult || 1.0));
    state.resources.reputation += 75;
    p.gauges.cleanRep = clamp((p.gauges.cleanRep || 60) + 10, 0, 100);
    p.gauges.influence = clamp((p.gauges.influence || 25) + 6, 0, 100);
    p.gauges.wanted = Math.max(0, (p.gauges.wanted || 0) - 6);
    p.officialMerit += meritGain;
    let lordNote = "";
    const lordId = (state.branchLords || {})[pr.id];
    const lordC = lordId ? state.children.find(c => c.id === lordId && c.alive) : null;
    if (lordC) {
      lordC.stats.lit = clamp((lordC.stats.lit || 40) + 2, 1, 100);
      lordC.stats.sch = clamp((lordC.stats.sch || 40) + 2, 1, 100);
      lordC.affinity = clamp((lordC.affinity || 80) + 8, 0, 100);
      lordNote = `，坐鎮當地之別房主「${lordC.name}」協理賑務文才計謀各 +2、親情 +8`;
    }
    addLog("player", `【救災活民 · ${pr.name}平災】${useGrain ? `開倉撥糧 ${disDef.grainCost} 擔` : `慨然撥銀 ${disDef.silverCost} 兩`}馳援「${pr.name}」平息${disDef.name}！全郡農莊與別院即刻恢復常產（聲望 +75、清譽 +10、政績 +${meritGain}、權勢 +6、忌憚 -6${lordNote}）！`);
    emit("toast", { kind: "jade", title: `平息 ${pr.name} ${disDef.name}！`, body: `聲望 +75 · 清譽 +10 · 政績 +${meritGain} · 消忌 -6` });
    checkAchievements();
    emit("update", state);
    return true;
  }

  // Annual House Head Reward for a living clan child, spouse, consort, or retainer (House of Legacy reward interaction)
  function rewardClanMember(targetType, targetId) {
    if (!state) return false;
    const p = state.player;
    const cost = 40;
    if (state.resources.silver < cost) {
      emit("toast", { kind: "crimson", title: "賞銀不足", body: `備辦錦緞筆墨賞賜族人或門客需 ${cost} 兩白銀。` });
      return false;
    }
    if (p.stamina < 5) {
      emit("toast", { kind: "crimson", title: "體力不足", body: "親自主持頒賞激勵需消耗 5 點體力。" });
      return false;
    }
    if (targetType === "child") {
      const c = state.children.find(x => x.id === targetId && x.alive);
      if (!c) return false;
      if (c.rewardedYear === state.date.year) {
        emit("toast", { kind: "gold", title: "本年已行賞賜", body: `今年已賞賜過「${c.name}」，請待來年再行嘉獎。` });
        return false;
      }
      state.resources.silver -= cost;
      p.stamina = clamp(p.stamina - 5, 0, 100);
      c.rewardedYear = state.date.year;
      c.affinity = clamp((c.affinity || 80) + 14, 0, 100);
      const topStat = [["lit", c.stats.lit || 40], ["mar", c.stats.mar || 40], ["com", c.stats.com || 40], ["sch", c.stats.sch || 40]].sort((a, b) => b[1] - a[1])[0][0];
      c.stats[topStat] = clamp((c.stats[topStat] || 40) + 2, 1, 100);
      p.gauges.harmony = clamp((p.gauges.harmony || 70) + 4, 0, 100);
      p.mood = clamp(p.mood + 6, 0, 100);
      state.memberRewardsDone = (state.memberRewardsDone || 0) + 1;
      const statNames = { lit: "文才", mar: "武藝", com: "商才", sch: "計謀" };
      addLog("player", `【家主頒賞 · 勉勵子嗣】耗銀 ${cost} 兩賞賜第 ${c.generation} 代子嗣「${c.name}」端溪文房與蜀錦衣料，其感激涕零（親情 +14、${statNames[topStat]} +2、後宅和睦 +4）！`);
      emit("toast", { kind: "gold", title: `已賞賜子嗣 ${c.name}`, body: `親情 +14 · ${statNames[topStat]} +2 · 和睦 +4` });
      checkAchievements();
      emit("update", state);
      return true;
    }
    const npc = state.npcs.find(n => n.id === targetId && n.alive && (n.isRetainer || n.isSpouse || n.isSideConsort));
    if (!npc) return false;
    if (npc.rewardedYear === state.date.year) {
      emit("toast", { kind: "gold", title: "本年已行賞賜", body: `今年已賞賜過「${npc.name}」，請待來年再行厚待。` });
      return false;
    }
    state.resources.silver -= cost;
    p.stamina = clamp(p.stamina - 5, 0, 100);
    npc.rewardedYear = state.date.year;
    npc.affinity = clamp((npc.affinity || 50) + 14, -100, 100);
    npc.synergy = clamp((npc.synergy || 0) + 6, 0, 100);
    p.gauges.harmony = clamp((p.gauges.harmony || 70) + 4, 0, 100);
    p.mood = clamp(p.mood + 6, 0, 100);
    state.memberRewardsDone = (state.memberRewardsDone || 0) + 1;
    addLog("player", `【家主頒賞 · 厚待門庭】耗銀 ${cost} 兩親頒錦緞玉器賞賜${npc.isSpouse ? "正室" : (npc.isSideConsort ? "側君" : "門客")}「${npc.name}」（好感 +14、默契 +6、後宅和睦 +4）！`, [npc.name]);
    emit("toast", { kind: "gold", title: `已厚賞 ${npc.name}`, body: "好感 +14 · 默契 +6 · 後宅和睦 +4！" });
    checkAchievements();
    emit("update", state);
    return true;
  }

  return {
    subscribe, getState, getMeta, saveMeta, getAttributeTier, getClanTier, getChildPortrait, getNpcChildPortrait, getChildStageLabel, getVirginitySummary, evaluateMarriageChastity, getWorldTrend, getDynastyEra, getImperialEdict, getClanOfficialsSummary, isRoyalKinStatus, getWorkWageMultiplier, getMansionStage, getOfficialStage, getMonthlyRoomStatus, getMansionCaps, getFengshuiCost, getMaxRetainers, getFortuneStatus, getClanCohesionStatus, getBankLoanCap, getShopSynergies, getMonthlyFinanceProjection, getLocalCommodityPrice, getEndingProgress, getTournamentScore, rollCharacterBundle, hasTrait, getGenerationChar,
    createNewGame, advanceDays, startTimer, pauseTimer, togglePause, setSpeed,
    setPersonalAction, doWorkGig, strollMarket, depositTreasury, withdrawTreasury, setClanStipendPolicy, arrangeChildMarriage, romanticDate, exchangeLoveToken, marriedLifeAction, assignHouseholdKeeper, sendAffection, redeemRelicWithAffection, clanDiplomacy, recommendForOffice, seekClanOfficialAid, executeMinistryDecree, royalCourtAction, setFiefTaxRate, upgradeBuilding, batchUpgradeMansion, buyShop, upgradeShop, batchUpgradeShops, buyFarm, expandFarm, batchExpandFarms, buyHouse,
    tradeCommodity, dispatchClanCaravan, signTradeContract, cancelTradeContract, establishClanBranch, appointBranchLord, callBranchAid, dispatchBranchOrder, relievePrefectureDisaster, produceClanCraft, claimClanMine, takeBankLoan, repayBankLoan, buyItem, bidClanAntique, useItem, performOccupationAction,
    toggleFollowNpc, greetAllFollowed, visitNpc, prepareBetrothalRite, proposeMarriage, swearBrotherhood, divorcePartner, recruitRetainer, assignRetainerDuty, assignShopManager, autoAssignShopManagers, performIntimacy, performMonthlyHouseholdIntimacy,
    doMonthlyTask, takeImperialExam, takeMartialExam, promoteOfficial, joinCourtFaction, doFactionAction, petitionImperialPlaque, enactDecree, recruitTroops, fillClanTroops, drillClanTroops, rebelDiplomacy, contributeToCourt, promoteNobility, upgradeFiefBuilding, batchUpgradeFief,
    startDuel, playDuelRound, hostClanBanquet, celebrateFestival, enterGrandTournament, setClanDoctrine, setClanStance, setClanGenerationPoem, rewardClanMember, designateHeir, abdicateToHeir,
    holdZhuazhou, educateChild, batchEducateChildren, sendChildToExam, sendChildToMartialExam, sendChildToCampaign, disciplineClanChild, sendChildGrandTour, cureGambleAddiction, holdClanTrial, holdAnnualClanAssembly, brewClanTonic, composeClanClassic, forgeClanHeirloom, recruitClanDisciple, lectureDisciples, holdAncestralSacrifice, buildAncestralTomb, dispatchClanSpy, manageFarmProject, adoptBranchChild, legitimizeChild, inscribeHeadEpitaph, switchPlayerPortrait, switchHeirAdultPortrait, inviteStudyCompanion, trainShadowEscort, arrangePrivateTryst,
    replyLetter, resolvePendingEvent, travelToPrefecture,
    saveToSlot, loadFromSlot, listSaveSlots, exportJsonString, importJsonString, exportNovelHtml,
    gainRevengeClue, addLog
  };
})();
