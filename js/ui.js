// UI Controller: renders creation screen (4 casual + 3 official-robe heterochromatic beauty protagonists,
// random skills/gifts/flaws, random home prefecture), spacious large-font 3-column dashboard, zero-initial-acquaintance flow,
// 5 heterochromatic + 7 NPC child portraits, 91 multi-hairstyle/temperament NPC portraits, 20 scene CGs,
// post-marriage monthly inner-court intimacy panel, 16 interactive occupations, SVG map, genealogy, duel, and exports.

const GameUI = (() => {
  const draft = {
    portraitIdx: 0,
    role: "互攻",
    modeId: "standard",
    stats: { lit: 42, mar: 38, com: 40, art: 38, sch: 42, cha: 86, luc: 50 },
    skills: [],
    gifts: [],
    flaws: []
  };

  const uiState = {
    npcFilter: "all",
    logFilter: "all",
    mobilePane: "hero",
    activeModal: null,
    activeTab: 0,
    inspectNpcId: null,
    mapSelectedPrefId: "pref_nanjun",
    peopleSearch: "",
    peopleRole: "all",
    peopleScope: "all",
    peopleOcc: "all",
    peopleTemp: "all",
    peopleClan: "all",
    peopleSort: "affinity",
    chronicleMemSearch: "",
    chronicleMemType: "all",
    chroniclePregOnly: false,
    chronicleLogSearch: "",
    chronicleLogCat: "all",
    chronicleAchFilter: "all",
    childFilter: "all",
    geneFilter: "all",
    subTabs: {
      clan0: 0,
      clan1: 0,
      clan2: 0,
      mansion0: 0,
      mansion1: 0,
      industry0: 0,
      industry1: 0,
      industry2: 0,
      industry3: 0
    },
    customPortraitTarget: null,
    monthlyRoomRole: "auto",
    intimacyConfig: {
      npcId: null,
      npMode: false,
      npIds: [],
      npFormation: "auto",
      playerActsAs: "攻",
      sceneKey: "chamber",
      relicId: "",
      useAphrodisiac: false,
      useFertility: false,
      useContraceptive: false,
      lastResult: null
    }
  };

  const $ = (id) => document.getElementById(id);

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getNpcPortrait(npc) {
    if (npc.customPortrait) return npc.customPortrait;
    return NPC_PORTRAIT_MAP[npc.portraitKey] || "assets/npc_01.jpg";
  }

  function getPlayerPortrait(p) {
    return p.customPortrait || p.portraitSrc || FOUNDER_PORTRAITS[0].src;
  }

  function renderSubTabBar(key, items) {
    const active = (uiState.subTabs && typeof uiState.subTabs[key] === "number") ? uiState.subTabs[key] : 0;
    return `<div class="subtab-bar">${items.map((it, i) => `<button type="button" class="subtab-btn ${active === i ? "active" : ""}" onclick="GameUI.setSubTab('${key}', ${i})">${esc(it.label)}${it.badge ? ` <span class="subtab-tag">${esc(it.badge)}</span>` : ""}</button>`).join("")}</div>`;
  }

  function renderCategorizedTraits(charObj, maxPerCat = 3) {
    const sk = (charObj.skills || []).slice(0, maxPerCat).map(t =>
      `<span class="pill pill-jade" title="才能：${esc(TRAIT_CATALOG[t]?.desc || "")}">才·${esc(t)}</span>`
    );
    const gf = (charObj.gifts || []).slice(0, maxPerCat).map(t =>
      `<span class="pill pill-gold" title="天賦：${esc(TRAIT_CATALOG[t]?.desc || "")}">賦·${esc(t)}</span>`
    );
    const fl = (charObj.flaws || []).slice(0, maxPerCat).map(t =>
      `<span class="pill pill-crimson" title="缺陷：${esc(TRAIT_CATALOG[t]?.desc || "")}">缺·${esc(t)}</span>`
    );
    return [...sk, ...gf, ...fl].join("");
  }

  // Render occupation-specific interactive buttons for any NPC detail view
  function renderOccupationActionsCard(st, npc) {
    const occ = OCCUPATION_CATALOG[npc.occId] || OCCUPATION_CATALOG.occ_noble;
    let buttons = "";
    const id = npc.id;
    const monthStamp = st.date.year * 100 + st.date.month;

    if (npc.occId === "occ_peddler") {
      buttons = `
        <button class="btn btn-sm btn-jade" ${st.resources.silver < 28 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','peddler_buy_gift')">平價買艾草香囊 (28兩 · 省14兩)</button>
        <button class="btn btn-sm btn-primary" ${st.resources.silver < 50 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','peddler_buy_med')">平價買金瘡玉露膏 (50兩 · 省25兩)</button>
      `;
    } else if (npc.occId === "occ_pawnbroker") {
      const hasAssets = (st.mansion.main_hall || 0) >= 1 || st.shops.length > 0 || st.farms.length > 0;
      const pawnYield = hasAssets ? 240 : 90;
      const pawnDone = st.pawnUsedMonth === monthStamp || npc.occUsedThisMonth;
      const treasureDone = npc.pawnTreasureMonth === monthStamp;
      buttons = `
        <button class="btn btn-sm btn-gold" ${pawnDone ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','pawn_emergency')">${pawnDone ? "本月已典當周轉" : `典當救急換現 (+${pawnYield}兩 · 聲望-8)`}</button>
        <button class="btn btn-sm btn-primary" ${treasureDone || st.resources.silver < 160 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','pawn_treasure')">${treasureDone ? "本月流當珍品已售罄" : "淘購落魄世家流當珍寶 (160兩)"}</button>
      `;
    } else if (npc.occId === "occ_broker") {
      const caps = GameEngine.getMansionCaps();
      buttons = `
        <button class="btn btn-sm btn-jade" ${(st.servants || 0) >= caps.maxServants || st.resources.silver < 120 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','broker_hire_servant')">僱傭男僕 (120兩 · ${st.servants || 0}/${caps.maxServants})</button>
        <button class="btn btn-sm btn-primary" ${(st.guards || 0) >= caps.maxGuards || st.resources.silver < 160 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','broker_hire_guard')">僱傭府邸護院 (160兩 · ${st.guards || 0}/${caps.maxGuards})</button>
      `;
    } else if (npc.occId === "occ_graincloth") {
      const era = GameEngine.getDynastyEra();
      const gCost = Math.round(70 * (era.grainPriceMult || 1.0));
      buttons = `
        <button class="btn btn-sm btn-jade" ${st.resources.silver < gCost ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','grain_wholesale')">批發價囤米糧 (${gCost}兩 → 糧草 +55)</button>
        <button class="btn btn-sm btn-primary" ${npc.occUsedThisMonth || st.resources.silver < 40 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','grain_tip')">${npc.occUsedThisMonth ? "本月已探得行市" : "打聽下月行市漲跌 (40兩 · 7體力 · 商才 +2)"}</button>
      `;
    } else if (npc.occId === "occ_storyteller") {
      buttons = `
        <button class="btn btn-sm btn-primary" ${npc.occUsedThisMonth || st.resources.silver < 35 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','story_gossip')">${npc.occUsedThisMonth ? "本月已探訪評書" : (st.revenge?.resolved ? "打賞茶資探朝野秘辛與名士行蹤 (35兩 · 7體力)" : "打賞茶資探秘辛與血仇線索 (35兩 · 7體力)")}</button>
      `;
    } else if (npc.occId === "occ_matchmaker") {
      const pureMarried = GameEngine.isHeadPureLoveLocked(st) && st.npcs.some(n => n.alive && n.isSpouse);
      buttons = `
        <button class="btn btn-sm btn-plum" ${pureMarried || npc.occUsedThisMonth || st.resources.silver < 45 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','match_list')">${pureMarried ? "純愛已婚無須索冊" : (npc.occUsedThisMonth ? "本月已索紅線冊" : "索取高門適婚名流名冊 (45兩 · 結識2人)")}</button>
        <button class="btn btn-sm btn-primary" ${pureMarried || st.matchmakerDiscount || st.resources.silver < 80 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','match_discount')">${pureMarried ? "純愛已婚無須託媒" : `託媒牽線說合 (80兩 · 下次提親減門檻且七折${st.matchmakerDiscount ? " · 已啟用" : ""})`}</button>
      `;
    } else if (npc.occId === "occ_beggar") {
      const digDone = st.treasureDigMonth === monthStamp;
      buttons = `
        <button class="btn btn-sm btn-jade" ${npc.occUsedThisMonth || st.resources.silver < 25 || st.player.stamina < 5 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','beggar_alms')">${npc.occUsedThisMonth ? "本月已施捨濟貧" : "施捨碎銀濟貧 (25兩 · 5體力 · 得情報/藏寶碎片/高人奇遇)"}</button>
        <button class="btn btn-sm btn-primary" ${(st.treasureFragments || 0) < 3 || digDone || st.player.stamina < 8 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','beggar_dig')">${digDone ? "本月已出山掘寶" : `尋幽掘寶 (殘片 ${st.treasureFragments || 0}/3 · 8體力)`}</button>
      `;
    } else if (npc.occId === "occ_healer") {
      const detoxCost = npc.prefId === st.currentPrefId ? 36 : 50;
      buttons = `
        <button class="btn btn-sm btn-jade" ${st.resources.silver < 60 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','healer_cure')">把脈施針調理安胎 (60兩 · 健康全滿)</button>
        <button class="btn btn-sm btn-plum" ${st.resources.silver < 190 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','healer_fertility')">特價求購麒麟送子湯 (190兩 · 受孕+25%)</button>
        <button class="btn btn-sm btn-jade" ${st.resources.silver < 65 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','healer_contraceptive')">特價求購玉露避子湯 (65兩 · 受孕0%)</button>
        <button class="btn btn-sm btn-primary" ${st.resources.silver < 520 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','healer_longevity')">求購龜齡延壽丹 (520兩 · 壽元+8年)</button>
        ${(st.gambleAddiction || 0) > 0 ? `<button class="btn btn-sm btn-gold" ${st.resources.silver < detoxCost ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','healer_detox_gamble')">清心針灸戒賭 (${detoxCost}兩 · 賭癮歸零)</button>` : ""}
      `;
    } else if (npc.occId === "occ_diviner") {
      const caps = GameEngine.getMansionCaps();
      const fsCost = GameEngine.getFengshuiCost();
      const hasYoungDivKids = st.children.some(c => c.alive && !c.expelled && !c.splitOut && !c.inPalace && !c.abductedByNpcId && c.age < 15 && !c.divinedThisYear);
      buttons = `
        <button class="btn btn-sm btn-gold" ${!hasYoungDivKids || st.resources.silver < 100 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','diviner_child')">${hasYoungDivKids ? "年度幼子批命開竅 (100兩 · 每子每年一次)" : "本年已批命或暫無未滿15歲幼子"}</button>
        <button class="btn btn-sm btn-primary" ${(st.fengshui || 0) >= caps.maxFengshui || st.resources.silver < fsCost ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','diviner_fengshui')">${(st.fengshui || 0) >= caps.maxFengshui ? `風水已滿級 Lv.${caps.maxFengshui}` : `勘察祖墳龍脈風水 (${fsCost}兩 · Lv.${st.fengshui || 0}/${caps.maxFengshui})`}</button>
      `;
    } else if (npc.occId === "occ_gambler") {
      const gambleCapped = st.gambleMonthStamp === monthStamp && (st.gambleCountMonth || 0) >= 3;
      buttons = `
        <button class="btn btn-sm btn-primary" ${gambleCapped || st.resources.silver < 100 || st.player.stamina < 5 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','gamble_small')">${gambleCapped ? "本月賭局已歇 (3/3)" : "小押一局 (100兩 · 5體力 · 贏得200兩)"}</button>
        <button class="btn btn-sm btn-crimson" ${gambleCapped || st.resources.silver < 300 || st.player.stamina < 5 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','gamble_big')">${gambleCapped ? "本月賭局已歇 (3/3)" : `豪擲千金 (300兩 · 5體力 · 贏得600兩 · 賭癮 ${st.gambleAddiction || 0}%)`}</button>
      `;
    } else if (npc.occId === "occ_courtesan") {
      const isTabooCrt = !!(npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩" || GameEngine.isPlayerBioKin(npc, st));
      const hasMainCrt = st.npcs.some(n => n.alive && n.isSpouse);
      const pureBlockedCrt = GameEngine.isHeadPureLoveLocked(st) && hasMainCrt && !npc.isSpouse;
      const hostileCrt = !!(npc.clanId === "clan_bandit" && !(st.revenge && st.revenge.resolved) && (npc.affinity || 0) < 85);
      const isTakenCrt = GameEngine.isNpcTakenByOther(npc, st);
      const isPlatonicSwornCrt = !!(npc.isSwornBrother && !npc.isSpouse && !npc.isSideConsort && npc.bondIntent !== "romance" && !npc.loveToken && !(npc.intimacyCount > 0) && (npc.romance || 0) < 35);
      const isFriendCrt = !!(npc.bondIntent === "friendship" && !npc.isSpouse && !npc.isSideConsort) || isTakenCrt || isPlatonicSwornCrt;
      if (npc.isSpouse || npc.isSideConsort) {
        buttons = `<span class="pill pill-jade">佳人已脫籍入府安居，無須再赴松竹館包場點曲</span>`;
      } else if (isTabooCrt) {
        buttons = `<span class="pill">尊禮守序 · 不可赴風月場點曲</span>`;
      } else if (pureBlockedCrt) {
        buttons = `<span class="pill pill-plum">純愛專情誓約 · 既已迎立正室不赴風月場</span>`;
      } else {
        buttons = `
          <button class="btn btn-sm ${isFriendCrt ? "btn-gold" : "btn-plum"}" ${hostileCrt || npc.occUsedThisMonth || st.resources.silver < 90 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','courtesan_music')">${npc.occUsedThisMonth ? "本月已包場聽曲" : (isFriendCrt ? "松竹館包場清賞 (90兩 · 7體力 · 友誼+8·藝才+2 · 結識權貴)" : "松竹館包場點曲 (90兩 · 7體力 · 友誼+8·愛戀+8 · 結識權貴)")}</button>
          <button class="btn btn-sm btn-primary" ${hostileCrt || isFriendCrt || (npc.affinity < 50 && (npc.romance || 0) < 40) || st.resources.silver < 380 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','courtesan_redeem')">${isTakenCrt ? "對方已有家室／婚約不可贖身" : (isFriendCrt ? "現為純友情路線 (欲贖身請先轉愛戀)" : "千金贖身迎入府 (友誼50/愛戀40 · 380兩)")}</button>
        `;
      }
    } else if (npc.occId === "occ_thug") {
      const thugIsKin = !!(npc.isSpouse || npc.isSideConsort || npc.isRetainer || npc.isSwornBrother || npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩" || GameEngine.isPlayerBioKin(npc, st));
      const thugPreg = !!st.player.pregnancy;
      buttons = `
        <button class="btn btn-sm btn-crimson" ${npc.occUsedThisMonth || thugIsKin || thugPreg || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','thug_intimidate')">${thugIsKin ? "已成自家至親無須震懾" : (thugPreg ? "懷胎期間忌動武震懾" : (npc.occUsedThisMonth ? "本月已交涉此地痞" : "武力震懾街頭地痞 (-7體力 · 贏聲望銀兩線索)"))}</button>
        <button class="btn btn-sm btn-gold" ${npc.occUsedThisMonth || thugIsKin || st.resources.silver < 70 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','thug_bribe')">${thugIsKin ? "已成自家至親無須收買" : (npc.occUsedThisMonth ? "本月已交涉此眼線" : (st.revenge?.resolved ? "暗中收買暗市眼線 (70兩 · 7體力 · 計謀+2 · 好感+7)" : "暗中收買山賊眼線 (70兩 · 7體力 · 計謀+2 · 30%暗報線索)"))}</button>
      `;
    } else if (npc.occId === "occ_official") {
      buttons = `
        <button class="btn btn-sm btn-jade" ${npc.occUsedThisMonth || st.resources.silver < 30 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','official_discuss')">${npc.occUsedThisMonth ? "本月已往來朝務" : "登門請益朝政 (30兩 · 7體力 · 政績+6+)"}</button>
        <button class="btn btn-sm btn-gold" ${npc.occUsedThisMonth || npc.affinity < 40 || st.resources.silver < 75 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','official_clear_name')">託請同僚消忌 (需好感40 · 75兩 · 7體力 · 忌憚-7)</button>
      `;
    } else if (npc.occId === "occ_general") {
      buttons = `
        <button class="btn btn-sm btn-jade" ${npc.occUsedThisMonth || st.resources.silver < 35 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','general_drill')">${npc.occUsedThisMonth ? "本月已論兵往來" : "請教沙場兵略 (35兩 · 7體力 · 軍功+6)"}</button>
        <button class="btn btn-sm btn-gold" ${npc.occUsedThisMonth || npc.affinity < 35 || st.resources.silver < 60 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','general_escort')">商借邊軍過所護商 (需好感35 · 60兩 · 7體力 · 淨賺+45/糧+12)</button>
      `;
    } else if (npc.occId === "occ_noble") {
      buttons = `
        <button class="btn btn-sm btn-plum" ${npc.occUsedThisMonth || st.resources.silver < 30 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','noble_salon')">${npc.occUsedThisMonth ? "本月已赴雅集" : "共赴清流詩畫雅集 (30兩 · 7體力 · 藝才+2 · 聲望+6)"}</button>
        <button class="btn btn-sm btn-gold" ${npc.occUsedThisMonth || npc.affinity < 45 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','noble_co_invest')">世家合股聯營商單 (需好感45 · 7體力 · 分紅銀)</button>
      `;
    } else if (npc.occId === "occ_bandit") {
      const banditIsKin = !!(npc.isSpouse || npc.isSideConsort || npc.isRetainer || npc.isSwornBrother || npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩" || GameEngine.isPlayerBioKin(npc, st));
      buttons = banditIsKin
        ? `<span class="pill pill-jade">已歸附府中／至親故舊，無須兵戎相見</span>`
        : `<button class="btn btn-sm btn-crimson" ${npc.occUsedThisMonth || st.player.pregnancy || st.player.stamina < 9 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','bandit_clash')">${st.player.pregnancy ? "孕期忌赴匪陣交鋒" : (npc.occUsedThisMonth ? "本月已與此悍匪交鋒" : "直面交鋒 · 沙場武道決戰 (-9體力)")}</button>`;
    }

    if (!buttons) return "";
    const accOcc = GameEngine.canAccessNpcStratum(npc, st);
    const occCrisis = GameEngine.getNpcCrisisLockReason(npc, st);
    const occPlayerCap = GameEngine.getPlayerCaptiveLockReason(st);
    const occDead = !npc.alive;
    const occFeud = GameEngine.isBloodFeudEnemy(npc) && npc.occId !== "occ_bandit";
    const occLocked = !npc.met && !accOcc.allowed;
    const occBlocked = occDead || !!occPlayerCap || occLocked || !!occCrisis || occFeud;
    const occStatusPill = occDead
      ? ' <span class="pill pill-crimson">故人已逝</span>'
      : (occPlayerCap
        ? ` <span class="pill pill-crimson">${esc(occPlayerCap.title)}</span>`
        : (occFeud
          ? ' <span class="pill pill-crimson">血仇宿敵 · 絕無往來</span>'
          : (occCrisis ? ` <span class="pill pill-crimson">${esc(occCrisis.title)}</span>` : (occLocked ? ` <span class="pill pill-crimson">門第未及 · 需${esc(accOcc.reqStratum.title)}</span>` : ""))));
    const occBlockMsg = occDead
      ? `「${esc(npc.name)}」已然辭世，無法再行當往來。`
      : (occPlayerCap
        ? esc(occPlayerCap.body)
        : (occFeud
          ? `「${esc(npc.name)}」與本族結有不共戴天之血海深仇，豈能照常行當往來！`
          : (occCrisis ? esc(occCrisis.body) : `須先晉升第 ${accOcc.reqTier} 階「${esc(accOcc.reqStratum.title)}」（${esc(accOcc.reqStratum.reqDesc)}）結識本人後，方可啟用此行當專屬往來。`)));
    return `
      <div class="sub-card" style="margin-bottom:14px; border-color:${occBlocked ? "rgba(218,92,108,0.42)" : "rgba(124,198,235,0.42)"}; background:rgba(20,30,48,0.9); ${occBlocked ? "opacity:0.84;" : ""}">
        <h4>行當職業專屬互動 · ${esc(occ.name)} <span class="pill pill-cyan">${esc(occ.category)}</span>${occStatusPill}</h4>
        <p>${esc(occ.desc)}</p>
        ${occBlocked
          ? `<div style="font-size:13px; color:#ffc7cf;">${occBlockMsg}</div>`
          : `<div style="display:flex; gap:8px; flex-wrap:wrap;">${buttons}</div>`}
      </div>
    `;
  }

  // ==================== INITIALIZATION ====================

  function init() {
    initParticles();
    initCreationScreen();
    bindGlobalEvents();
    GameEngine.subscribe(onEngineEvent);
  }

  function onEngineEvent(type, payload, st) {
    if (type === "newGame" || type === "loaded") {
      uiState.mapSelectedPrefId = st.homePrefId || "pref_nanjun";
      $("creation-screen").classList.add("hidden");
      $("game-shell").classList.remove("hidden");
      applyThemeAndSettings(st);
      renderDashboard();
      if (st.pendingPrologue) {
        openPrologueModal(st.pendingPrologue);
        GameEngine.dismissPrologue();
      }
    } else if (type === "update") {
      renderDashboard();
      if (uiState.activeModal && uiState.activeModal !== "intimacy_result" && uiState.activeModal !== "event_story") renderActiveModal();
    } else if (type === "timer") {
      renderBanner();
    } else if (type === "toast") {
      showToast(payload);
    } else if (type === "event") {
      openEventModal(payload);
    } else if (type === "openFestivalInvite") {
      openFestivalInviteModal();
    } else if (type === "eventStory") {
      openStoryModal(payload);
    } else if (type === "eventIntimacy") {
      uiState.intimacyConfig = {
        npcId: payload.npcId,
        playerActsAs: payload.playerActsAs,
        sceneKey: payload.sceneKey || "chamber",
        relicId: "",
        useAphrodisiac: false,
        useFertility: false,
        useContraceptive: false,
        lastResult: payload.result
      };
      openModal("intimacy", 0);
    } else if (type === "duel") {
      openDuelModal();
    } else if (type === "gameOver") {
      openGameOverModal(payload);
    }
  }

  function applyThemeAndSettings(st) {
    if (!st) return;
    document.body.className = st.settings.bgTheme || "theme_ink";
    document.documentElement.style.setProperty("--font-size-base", (st.settings.fontSize || 16) + "px");
    $("particle-canvas").style.display = st.settings.particles ? "block" : "none";
  }

  // ==================== CREATION SCREEN ====================

  function rollDraftBundle() {
    const b = GameEngine.rollCharacterBundle();
    draft.stats = b.stats;
    draft.skills = b.skills;
    draft.gifts = b.gifts;
    draft.flaws = b.flaws;
    renderDraftStatsAndTraits();
  }

  function initCreationScreen() {
    renderDraftPortraits();
    renderDraftRoles();
    rollDraftBundle();
    renderDraftModes();

    const meta = GameEngine.getMeta();
    $("meta-legacy-info").textContent = `輪迴世家底蘊：剩餘 ${meta.legacyPoints} 點（已開局 ${meta.runs} 次 · 可於局內紀事冊加點）`;

    const slots = GameEngine.listSaveSlots();
    const hasSave = slots.some(s => !s.empty);
    $("btn-continue-slot").disabled = !hasSave;
    $("btn-continue-slot").onclick = () => {
      const target = slots.find(s => !s.empty);
      if (target) GameEngine.loadFromSlot(target.slot);
    };

    $("btn-reroll-stats").onclick = rollDraftBundle;

    $("btn-import-start").onclick = () => $("file-import-start").click();
    $("file-import-start").onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const ok = GameEngine.importJsonString(reader.result);
        if (!ok) showToast({ kind: "crimson", title: "匯入失敗", body: "存檔 JSON 格式無效。" });
      };
      reader.readAsText(file);
    };

    $("btn-start-game").onclick = () => {
      GameEngine.createNewGame({
        playerName: $("inp-player-name").value,
        clanName: $("inp-clan-name").value,
        age: $("inp-age").value,
        birthMonth: $("inp-bmonth").value,
        birthDay: $("inp-bday").value,
        role: draft.role,
        portraitSrc: FOUNDER_PORTRAITS[draft.portraitIdx].src,
        modeId: draft.modeId,
        stats: draft.stats,
        skills: draft.skills,
        gifts: draft.gifts,
        flaws: draft.flaws
      });
    };
  }

  function renderDraftPortraits() {
    $("create-portraits").innerHTML = FOUNDER_PORTRAITS.map((fp, i) => `
      <div class="portrait-option ${draft.portraitIdx === i ? "selected" : ""}" data-pidx="${i}">
        <img src="${fp.src}" alt="${esc(fp.name)}">
        <div class="p-name">${esc(fp.name)}</div>
        <div class="p-sub">${esc(fp.subtitle)}</div>
      </div>
    `).join("");
    $("create-portraits").querySelectorAll(".portrait-option").forEach(el => {
      el.onclick = () => { draft.portraitIdx = parseInt(el.dataset.pidx, 10); renderDraftPortraits(); };
    });
  }

  function renderDraftRoles() {
    const roles = [
      { id: "攻", title: "攻（主動方）", desc: "親密歡好時由你主導內射，受方伴侶具 15% 基礎受孕機率，為家族開枝散葉。" },
      { id: "受", title: "受（承歡方）", desc: "親密歡好時承受對方深處內射，由你本人具 15% 基礎懷孕機率，親懷十月誕下異瞳麟兒。" },
      { id: "互攻", title: "互攻（隨心切換）", desc: "每次歡好皆可自由選擇當攻或當受，被內射之一方固定享有 15% 基礎懷孕機率。" }
    ];
    $("create-roles").innerHTML = roles.map(r => `
      <div class="sel-card ${draft.role === r.id ? "selected" : ""}" data-role="${r.id}">
        <div class="sc-head"><span>${r.title}</span><span class="pill pill-plum">${r.id}</span></div>
        <div class="sc-desc">${r.desc}</div>
      </div>
    `).join("");
    $("create-roles").querySelectorAll(".sel-card").forEach(el => {
      el.onclick = () => { draft.role = el.dataset.role; renderDraftRoles(); };
    });
  }

  function renderDraftStatsAndTraits() {
    const labels = { lit: "文才", mar: "武藝", com: "商才", art: "藝才", sch: "計謀", cha: "魅力", luc: "幸運" };
    $("create-stats").innerHTML = Object.keys(labels).map(k => `
      <div class="stat-roll-pill">
        <div class="k">${labels[k]}</div>
        <div class="v">${draft.stats[k]}</div>
      </div>
    `).join("");

    $("create-traits-bundle").innerHTML = `
      <div class="bundle-box box-skill">
        <h4><span>隨機才能（專長技藝）</span><span class="pill pill-jade">${draft.skills.length} 項</span></h4>
        ${draft.skills.map(s => `<div class="bundle-item"><span class="pill pill-jade">${esc(s)}</span><p>${esc(TALENT_SKILLS[s]?.desc || "")}</p></div>`).join("")}
      </div>
      <div class="bundle-box box-gift">
        <h4><span>隨機天賦（先天命格）</span><span class="pill pill-gold">${draft.gifts.length} 項</span></h4>
        ${draft.gifts.map(g => `<div class="bundle-item"><span class="pill pill-gold">${esc(g)}</span><p>${esc(INNATE_GIFTS[g]?.desc || "")}</p></div>`).join("")}
      </div>
      <div class="bundle-box box-flaw">
        <h4><span>隨機缺陷（命途掣肘）</span><span class="pill pill-crimson">${draft.flaws.length} 項</span></h4>
        ${draft.flaws.map(f => `<div class="bundle-item"><span class="pill pill-crimson">${esc(f)}</span><p>${esc(INNATE_FLAWS[f]?.desc || "")}</p></div>`).join("")}
      </div>
    `;
  }

  function renderDraftModes() {
    $("create-modes").innerHTML = DESTINY_MODES.map(m => `
      <div class="sel-card ${draft.modeId === m.id ? "selected" : ""}" data-mid="${m.id}">
        <div class="sc-head"><span>${esc(m.name)}</span></div>
        <div style="font-size:13px; color:var(--gold); margin-bottom:5px;">${esc(m.subtitle)}</div>
        <div class="sc-desc">${esc(m.desc)}</div>
      </div>
    `).join("");
    $("create-modes").querySelectorAll(".sel-card").forEach(el => {
      el.onclick = () => { draft.modeId = el.dataset.mid; renderDraftModes(); };
    });
  }

  // ==================== GLOBAL EVENTS & SHORTCUTS ====================

  function bindGlobalEvents() {
    $("btn-toggle-pause").onclick = () => GameEngine.togglePause();
    document.querySelectorAll(".speed-btn").forEach(b => { b.onclick = () => GameEngine.setSpeed(parseInt(b.dataset.speed, 10)); });
    $("btn-skip-10").onclick = () => GameEngine.advanceDays(10);
    $("btn-skip-30").onclick = () => GameEngine.advanceDays(30);
    $("btn-seclude").onclick = () => {
      if (!GameEngine.getState()) return;
      const elapsed = GameEngine.advanceDays(60);
      if (elapsed > 0) {
        showToast({ kind: "jade", title: elapsed >= 60 ? "閉門進修兩月" : `進修暫停（已歷 ${elapsed} 日）`, body: elapsed >= 60 ? "已依當前個人行動推進 60 日。" : `已推進 ${elapsed} 日，途中觸發世家要事先行暫停。` });
      }
    };

    $("btn-clan-badge").onclick = () => openModal("clan", 0);
    $("res-silver").onclick = () => openModal("industry", 0);
    $("res-grain").onclick = () => openModal("industry", 1);
    $("res-rep").onclick = () => openModal("clan", 0);
    $("res-aff").onclick = () => openModal("items", 2);

    document.querySelectorAll(".nav-btn").forEach(b => { b.onclick = () => openModal(b.dataset.modal, 0); });

    const mobileNav = $("mobile-bottom-nav");
    if (mobileNav) {
      mobileNav.querySelectorAll(".mobile-tab-btn[data-pane]").forEach(b => {
        b.onclick = () => setMobilePane(b.dataset.pane);
      });
    }
    const mbMenuBtn = $("btn-mobile-menu");
    if (mbMenuBtn) {
      mbMenuBtn.onclick = () => openModal("overview", 0);
    }

    $("btn-greet-all").onclick = () => GameEngine.greetAllFollowed();
    $("btn-open-people").onclick = () => openModal("people", 0);
    $("btn-open-full-log").onclick = () => openModal("chronicle", 0);

    $("modal-close").onclick = closeModal;
    $("modal-backdrop").onclick = (e) => { if (e.target === $("modal-backdrop")) closeModal(); };
    $("lightbox").onclick = () => $("lightbox").classList.add("hidden");

    $("custom-portrait-input").onchange = (e) => {
      const file = e.target.files[0];
      const st = GameEngine.getState();
      if (!file || !st) return;
      const reader = new FileReader();
      reader.onload = () => {
        GameEngine.setCustomPortrait(uiState.customPortraitTarget, reader.result);
      };
      reader.readAsDataURL(file);
      e.target.value = "";
    };

    document.addEventListener("keydown", (e) => {
      const st = GameEngine.getState();
      if (!st || !$("creation-screen").classList.contains("hidden")) return;
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT") return;
      if (e.code === "Space") { e.preventDefault(); GameEngine.togglePause(); }
      else if (e.key === "1") GameEngine.setSpeed(1);
      else if (e.key === "2") GameEngine.setSpeed(2);
      else if (e.key === "3") GameEngine.setSpeed(3);
      else if (e.key === "4") GameEngine.setSpeed(4);
      else if (e.key === "Escape") {
        if (!$("lightbox").classList.contains("hidden")) $("lightbox").classList.add("hidden");
        else if (uiState.activeModal && !st.pendingEvent && !st.activeDuel) closeModal();
      }
    });
  }

  // ==================== MAIN DASHBOARD RENDERING ====================

  function renderDashboard() {
    const st = GameEngine.getState();
    if (!st) return;
    renderBanner();
    renderLeftColumn();
    renderCenterColumn();
    renderRightColumn();
  }

  function renderBanner() {
    const st = GameEngine.getState();
    if (!st) return;
    const tier = GameEngine.getClanTier(st.resources.reputation);
    const era = GameEngine.getDynastyEra();
    $("btn-clan-badge").textContent = `${st.clanName} · 第 ${st.generation} 代${st.generation >= 10 ? "·百年巨族" : ""}（${tier.title}）`;
    $("date-display").textContent = `${era.name}第 ${st.date.year} 年 ${st.date.month} 月 ${st.date.day} 日 · ${st.date.season}`;
    const pacifiedCount = st.prefectures.filter(p => p.pacified).length;
    $("world-state-pill").textContent = st.revenge.resolved ? `海內清平 · 已復 ${pacifiedCount}/13 郡` : `五季亂世 · 已復 ${pacifiedCount}/13 郡`;

    $("btn-toggle-pause").textContent = st.paused ? "繼續" : "暫停";
    $("btn-toggle-pause").className = st.paused ? "btn btn-sm btn-primary" : "btn btn-sm btn-crimson";
    document.querySelectorAll(".speed-btn").forEach(b => { b.classList.toggle("active", parseInt(b.dataset.speed, 10) === st.speed); });

    $("res-silver").innerHTML = `白銀<strong>${Math.floor(st.resources.silver)}</strong>`;
    $("res-grain").innerHTML = `糧草<strong>${Math.floor(st.resources.grain)}</strong>`;
    $("res-rep").innerHTML = `聲望<strong>${Math.floor(st.resources.reputation)}</strong>`;
    $("res-aff").innerHTML = `情意<strong>${Math.floor(st.resources.affectionPts)}</strong>`;

    const pendingTasks = st.monthlyTasks.filter(t => !t.done).length;
    const bTasks = $("badge-tasks");
    bTasks.style.display = pendingTasks > 0 ? "inline-flex" : "none";
    bTasks.textContent = pendingTasks;

    const unreadLtr = st.letters.filter(l => !l.replied).length;
    const bLtr = $("badge-letters");
    bLtr.style.display = unreadLtr > 0 ? "inline-flex" : "none";
    bLtr.textContent = unreadLtr;

    const totalAlerts = pendingTasks + unreadLtr;
    const bMob = $("badge-mobile-menu");
    if (bMob) {
      bMob.style.display = totalAlerts > 0 ? "inline-flex" : "none";
      bMob.textContent = totalAlerts;
    }
    const mbFollow = $("mb-follow-count");
    if (mbFollow) {
      const fCnt = st.npcs.filter(n => n.followed && n.alive).length;
      mbFollow.textContent = fCnt > 0 ? `(${fCnt})` : "";
    }
  }

  function setMobilePane(pane) {
    const valid = ["hero", "people", "log"];
    uiState.mobilePane = valid.includes(pane) ? pane : "hero";
    const grid = $("main-grid");
    if (grid) grid.dataset.activePane = uiState.mobilePane;
    const mobileNav = $("mobile-bottom-nav");
    if (mobileNav) {
      mobileNav.querySelectorAll(".mobile-tab-btn[data-pane]").forEach(b => {
        b.classList.toggle("active", b.dataset.pane === uiState.mobilePane);
      });
    }
    if (window.innerWidth <= 900) window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function syncActiveNavButtons() {
    const cur = uiState.activeModal;
    document.querySelectorAll(".nav-btn").forEach(b => {
      b.classList.toggle("active", !!cur && b.dataset.modal === cur);
    });
    const mbMenuBtn = $("btn-mobile-menu");
    if (mbMenuBtn) mbMenuBtn.classList.toggle("active", cur === "overview");
  }

  function renderLeftColumn() {
    const st = GameEngine.getState();
    const p = st.player;
    const tier = GameEngine.getClanTier(st.resources.reputation);
    const offObj = OFFICIAL_RANKS[p.officialRank];
    const nobObj = NOBILITY_TITLES[p.nobilityRank];
    const examObj = EXAM_RANKS[p.examRank];
    const curPref = st.prefectures.find(x => x.id === st.currentPrefId) || st.prefectures[1];
    const homePref = st.prefectures.find(x => x.id === st.homePrefId) || curPref;
    const maxLife = Math.round(p.lifespan * st.settings.lifespanMult);
    const vInfo = GameEngine.getVirginitySummary(p);
    const trend = GameEngine.getWorldTrend();
    const era = GameEngine.getDynastyEra();
    const roomStatus = GameEngine.getMonthlyRoomStatus(st);
    const headPureLove = GameEngine.isHeadPureLoveLocked(st);
    const npCandsLeft = !headPureLove ? GameEngine.getNpIntimacyCandidates(st) : [];
    const curFest = SEASONAL_FESTIVALS[st.date.month];
    const curFestStamp = st.date.year * 100 + st.date.month;
    const festReady = curFest && st.festivalDoneMonth !== curFestStamp;
    const festInviteReady = curFest && st.festivalInviteMonth !== curFestStamp && GameEngine.getFestivalInviteCandidates().length > 0;

    const captiveCaptor = p.abductedByNpcId ? st.npcs.find(n => n.id === p.abductedByNpcId && n.alive) : null;
    const curCaptiveAbs = st.date.year * 12 + st.date.month;
    const escapeTriedThisMonth = p.captiveEscapeTriedMonth === curCaptiveAbs;
    const captiveBanner = p.abductedByNpcId ? `
      <div style="margin-top:10px; padding:10px 12px; border-radius:9px; background:rgba(198,62,78,0.22); border:1px solid rgba(226,95,112,0.72); font-size:13.5px; color:#ffd8dd;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; color:#ff9aa6; font-weight:700; margin-bottom:4px;">
          <span>家主遭擄 · 淪為禁臠玩物（已囚 ${Math.max(1, p.captiveMonths || 1)} 月）</span>
          <span class="pill pill-crimson">${p.captiveIndefinite ? "重鎖死守 · 須滅敵" : `約 ${Math.max(1, p.captiveEscapeMonths || 1)} 月後可伺機逃出`}</span>
        </div>
        <div style="font-size:12.8px; line-height:1.55; margin-bottom:8px;">
          施暴囚禁者：<strong>${esc(captiveCaptor ? captiveCaptor.name : "惡徒")}</strong>。${p.captiveIndefinite
            ? "對方派重兵死守暗閣鎖鏈，絕無自逃之機，每月皆有遭單人或多人凌辱內射之危！惟有密令族眾徹底滅殺對方，方可重獲自由！"
            : `遭囚期間每月皆有遭單人或多人凌辱內射之危，除待約 ${Math.max(1, p.captiveEscapeMonths || 1)} 月後趁隙自行逃出外，亦可趁夜撬鎖逃脫或密令族眾直接滅殺對方救主！`}
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          ${!p.captiveIndefinite ? `<button class="btn btn-sm btn-gold" ${p.stamina < 7 || escapeTriedThisMonth || st.pendingEvent || st.activeDuel ? "disabled" : ""} onclick="GameEngine.attemptPlayerCaptiveEscape()">${escapeTriedThisMonth ? "本月已試圖逃脫" : "趁夜撬鎖伺機逃脫 (-7體力)"}</button>` : ""}
          ${captiveCaptor ? `<button class="btn btn-sm btn-crimson" ${st.pendingEvent || st.activeDuel ? "disabled" : ""} onclick="GameEngine.eliminateCaptor('${captiveCaptor.id}','assault')">密令族兵圍剿滅殺「${esc(captiveCaptor.name)}」救主</button>` : ""}
          ${captiveCaptor ? `<button class="btn btn-sm btn-plum" ${st.pendingEvent || st.activeDuel ? "disabled" : ""} onclick="GameEngine.eliminateCaptor('${captiveCaptor.id}','assassin')">密令暗衛潛殺「${esc(captiveCaptor.name)}」救主</button>` : ""}
          ${captiveCaptor ? `<button class="btn btn-sm" onclick="GameUI.openNpcDetail('${captiveCaptor.id}')">檢視擄主</button>` : ""}
        </div>
      </div>
    ` : "";

    const pCaptive = !!p.abductedByNpcId;
    const captiveClanNpcs = st.npcs.filter(n => n.alive && n.abductedByNpcId && (n.isSpouse || n.isSideConsort || n.isRetainer || n.marriedToChildId || n.followed));
    const captiveClanKids = st.children.filter(c => c.alive && !c.expelled && !c.splitOut && !c.inPalace && c.abductedByNpcId);
    const clanCaptiveTotal = captiveClanNpcs.length + captiveClanKids.length;
    const clanCaptiveBanner = clanCaptiveTotal > 0 ? `
      <div style="margin-top:10px; padding:9px 11px; border-radius:9px; background:rgba(176,46,64,0.18); border:1px solid rgba(226,95,112,0.58); font-size:13px; color:#ffd8dd;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; color:#ff9aa6; font-weight:700; margin-bottom:6px;">
          <span>全族與故舊遭擄／禁臠急報</span>
          <span class="pill pill-crimson">${clanCaptiveTotal} 人待援</span>
        </div>
        <div style="display:flex; gap:5px; flex-wrap:wrap;">
          ${captiveClanKids.map(ch => `<button class="btn btn-sm btn-crimson" onclick="GameUI.setChildFilter('abducted'); GameUI.openModal('clan', 2)">族嗣·${esc(ch.name)}（${ch.captivePlaything ? (ch.captiveIndefinite ? "禁臠·須滅敵" : "禁臠") : "遭擄"}）</button>`).join("")}
          ${captiveClanNpcs.map(cn => `<button class="btn btn-sm btn-crimson" onclick="GameUI.openNpcDetail('${cn.id}')">${esc(cn.name)}（${cn.captivePlaything ? (cn.captiveIndefinite ? "禁臠·須滅敵" : "禁臠") : "遭擄"}）</button>`).join("")}
        </div>
      </div>
    ` : "";

    const pregBanner = p.pregnancy ? `
      <div style="margin-top:10px; padding:10px 12px; border-radius:9px; background:rgba(165,56,102,0.22); border:1px solid var(--border-plum); font-size:14px;">
        <div style="display:flex; justify-content:space-between; color:${p.pregnancy.isForcedPregnancy ? "#ff9aa6" : "#f8bdd4"}; font-weight:700;">
          <span>${p.pregnancy.isForcedPregnancy ? "劫餘秘胎" : "有孕在身"}（第 ${Math.floor(p.pregnancy.days / 30) + 1} 月）</span>
          <span>胎象 ${Math.round(p.pregnancy.fetalHealth)}%</span>
        </div>
        <div style="font-size:13px; color:var(--text-main); margin:4px 0 6px;">胎兒生父：${esc(p.pregnancy.fatherName)} · 距臨盆尚餘 ${Math.max(1, 280 - p.pregnancy.days)} 日</div>
        <div class="progress-track"><div class="progress-fill fill-plum" style="width:${Math.min(100, Math.round(p.pregnancy.days / 2.8))}%"></div></div>
        <div style="margin-top:8px; display:flex; gap:8px;">
          <button class="btn btn-sm btn-plum" ${(st.inventory.items.med_fetus || 0) <= 0 ? "disabled" : ""} onclick="GameEngine.useItem('med_fetus')">服紫蘇安胎飲 (${st.inventory.items.med_fetus || 0})</button>
          <button class="btn btn-sm" onclick="GameEngine.setPersonalAction('rest')">靜養安胎</button>
        </div>
      </div>
    ` : "";

    const act = st.currentAction;
    const bondNpc = act.type === "bond" ? st.npcs.find(n => n.id === act.targetNpcId) : null;
    const workStatus = GameEngine.getMonthlyWorkStatus(st);
    const clueStatus = GameEngine.getRevengeClueStatus(st);
    const isActiveOfficial = (p.officialRank || 0) >= 1 && !p.retiredOfficial;
    const cultActions = [
      { id: "study", title: "攻讀經史", sub: "文才 +2 · 計謀 +1" },
      { id: "martial", title: "演武強身", sub: "武藝 +2 · 健康 +3" },
      { id: "commerce", title: "籌算商道", sub: "商才 +2 · 計謀 +1" },
      { id: "arts", title: "琴棋書畫", sub: "藝才 +2 · 魅力 +1 · 心情 +6" }
    ];
    const workBtnTitle = workStatus.gig
      ? `市井打工 · ${esc(workStatus.gig.name)}`
      : "市井打工 · 待擇本月方向";
    const workBtnSub = workStatus.gig
      ? `${esc(workStatus.gig.place)} · ${esc(workStatus.masteryTitle)}（已歷 ${workStatus.exp} 次）`
      : "請於下方選定本月打工門路，日常將循該方向精進";

    const leftHtml = `
      <div class="card">
        <div class="hero-top" id="hero-open-detail">
          <img class="hero-avatar" src="${getPlayerPortrait(p)}" alt="${esc(p.name)}" title="點擊檢視家主詳情或更換自訂立繪">
          <div class="hero-meta">
            <div class="hero-name-row">
              <span class="hero-name">${esc(p.name)}</span>
              <span class="pill pill-plum">${p.role}</span>
              <span class="pill pill-gold">${p.age}/${maxLife}歲</span>
              ${p.isPureLove ? '<span class="pill pill-jade">純愛專情</span>' : ""}
              ${p.abductedByNpcId ? `<span class="pill pill-crimson">${p.captiveIndefinite ? "禁臠囚禁 · 須滅敵" : "禁臠囚禁中"}</span>` : ""}
            </div>
            <div class="hero-sub">
              ${p.retiredOfficial ? `${esc(p.retiredOfficial.honorTitle)}（原${esc(p.retiredOfficial.title)}）` : `${offObj.pin} ${offObj.title}`}${p.nobilityRank > 0 ? ` · ${nobObj.title}` : ""} · ${p.examTitle || examObj.title}
            </div>
            <div class="hero-sub">祖宅：${homePref.name}（正房 Lv.${st.mansion.main_hall}） · 身在：${curPref.name}</div>
            <div class="hero-sub" style="color:var(--plum);">異瞳絕色 · 魅力「${GameEngine.getAttributeTier("cha", p.stats.cha)}」 · <span class="pill ${vInfo.pillClass}" style="padding:1px 6px; font-size:12px;">${vInfo.shortLabel}</span></div>
          </div>
        </div>
        <div class="trait-row" style="margin-top:10px;">${renderCategorizedTraits(p, 4)}</div>

        ${captiveBanner}
        ${clanCaptiveBanner}
        ${pregBanner}

        <div class="bars-grid">
          <div class="mini-bar-box"><div class="mini-bar-label"><span>健康</span><strong>${Math.round(p.health)}</strong></div><div class="progress-track"><div class="progress-fill fill-jade" style="width:${p.health}%"></div></div></div>
          <div class="mini-bar-box"><div class="mini-bar-label"><span>心情</span><strong>${Math.round(p.mood)}</strong></div><div class="progress-track"><div class="progress-fill fill-gold" style="width:${p.mood}%"></div></div></div>
          <div class="mini-bar-box"><div class="mini-bar-label"><span>體力</span><strong>${Math.round(p.stamina)}</strong></div><div class="progress-track"><div class="progress-fill fill-cyan" style="width:${p.stamina}%"></div></div></div>
        </div>

        <div class="stats-7-grid">
          <div class="stat-mini" title="${GameEngine.getAttributeTier("lit", p.stats.lit)}"><span>文才</span><strong>${p.stats.lit}</strong></div>
          <div class="stat-mini" title="${GameEngine.getAttributeTier("mar", p.stats.mar)}"><span>武藝</span><strong>${p.stats.mar}</strong></div>
          <div class="stat-mini" title="${GameEngine.getAttributeTier("com", p.stats.com)}"><span>商才</span><strong>${p.stats.com}</strong></div>
          <div class="stat-mini" title="${GameEngine.getAttributeTier("art", p.stats.art)}"><span>藝才</span><strong>${p.stats.art}</strong></div>
          <div class="stat-mini" title="${GameEngine.getAttributeTier("sch", p.stats.sch)}"><span>計謀</span><strong>${p.stats.sch}</strong></div>
          <div class="stat-mini" title="${GameEngine.getAttributeTier("cha", p.stats.cha)}"><span>魅力</span><strong>${p.stats.cha}</strong></div>
          <div class="stat-mini" title="${GameEngine.getAttributeTier("luc", p.stats.luc)}"><span>幸運</span><strong>${p.stats.luc}</strong></div>
          <div class="stat-mini"><span>私兵</span><strong>${st.fief.troops}</strong></div>
        </div>

        <div class="gauges-grid">
          <div class="gauge-chip" title="≥75 每月聲望+4、科舉+4%、提親門檻-5；≤15 每月忌憚+2、科舉-4%"><span>清譽</span><b style="color:${(p.gauges.cleanRep || 0) >= 75 ? "var(--jade)" : ((p.gauges.cleanRep || 0) <= 15 ? "var(--crimson)" : "")}">${Math.round(p.gauges.cleanRep)}</b></div>
          <div class="gauge-chip" title="每 12 點提供朝堂策論戰力 +1"><span>權勢</span><b>${Math.round(p.gauges.influence)}</b></div>
          <div class="gauge-chip" title="≥60 拜訪、雅約與暖閣歡好好感 +10%，外出結交增速 +15%"><span>艷名</span><b style="color:${(p.gauges.allure || 0) >= 60 ? "var(--plum)" : ""}">${Math.round(p.gauges.allure)}</b></div>
          <div class="gauge-chip"><span>風水</span><b style="color:var(--gold)">Lv.${st.fengshui || 0}</b></div>
          <div class="gauge-chip"><span>傷病</span><b style="color:${p.gauges.injury > 0 ? "var(--crimson)" : ""}">${Math.round(p.gauges.injury)}</b></div>
          <div class="gauge-chip"><span>僕/衛</span><b>${st.servants || 0}/${st.guards || 0}</b></div>
          <div class="gauge-chip"><span>情動</span><b style="color:var(--plum)">${Math.round(p.gauges.lust)}</b></div>
          <div class="gauge-chip"><span>和睦</span><b>${Math.round(p.gauges.harmony)}</b></div>
          <div class="gauge-chip" title="每 15 點增朝堂策論戰力 +1；≥80 減緩賭癮增速；≥85 每月穩心情 +3"><span>定力</span><b style="color:var(--cyan)">${Math.round(p.gauges.composure || 50)}</b></div>
          <div class="gauge-chip" title="忌憚≥50吏部暫緩升遷；≥60月遭彈劾罰銀扣望"><span>忌憚</span><b style="color:${(p.gauges.wanted || 0) >= 40 ? "var(--crimson)" : ((p.gauges.wanted || 0) > 0 ? "var(--gold)" : "var(--jade)")}">${(p.gauges.wanted || 0) > 0 ? Math.round(p.gauges.wanted) : "無"}</b></div>
          <div class="gauge-chip" title="已鑄造鎮族傳家寶數量（宗祠 Lv.2+ 可鑄）"><span>傳家</span><b style="color:var(--gold-bright)">${(st.clanHeirlooms || []).length}/4</b></div>
          <div class="gauge-chip" title="集滿 3 片藏寶圖殘片可向丐客出山掘寶"><span>藏寶</span><b style="color:var(--gold)">${st.treasureFragments || 0}/3</b></div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="card-title">世家血仇與門庭大勢</span>
          <button class="btn btn-sm" onclick="GameUI.openModal('clan', 3)">血仇卷宗</button>
        </div>
        <div style="font-size:13.8px; color:var(--text-sub); margin-bottom:6px; display:flex; justify-content:space-between; gap:6px; flex-wrap:wrap;">
          <span>${st.revenge.resolved ? "滅門沉冤已徹底昭雪" : `黑風寨滅門線索（第 ${st.revenge.act}/5 卷）`}</span>
          <strong style="color:${st.revenge.resolved ? "var(--jade)" : "var(--crimson)"}">${st.revenge.clues}/15</strong>
        </div>
        <div class="progress-track" style="margin-bottom:7px;"><div class="progress-fill ${st.revenge.resolved ? "fill-jade" : "fill-crimson"}" style="width:${Math.min(100, Math.round(st.revenge.clues / 15 * 100))}%"></div></div>
        ${!st.revenge.resolved ? `<div style="font-size:12.3px; color:var(--text-sub); margin-bottom:7px;">當前層級：${esc(clueStatus.nextTierLabel)}</div>` : ""}
        <div style="font-size:13px; color:var(--text-sub); margin-bottom:5px; line-height:1.55;">
          大勢 <strong style="color:var(--gold-bright);">${esc(trend.name)}</strong> ｜ 政局 <strong style="color:var(--cyan);">${esc(era.name)}</strong>（${esc(era.effectText)}）
        </div>
        <div style="font-size:13px; color:var(--text-sub); margin-bottom:9px;">
          子嗣 ${st.children.filter(c => c.alive && !c.expelled && !c.splitOut && !c.inPalace).length} 人 · 商鋪 ${st.shops.length}/${tier.maxShops} · 農莊 ${st.farms.length}/${tier.maxFarms}${(st.gambleAddiction || 0) > 0 ? ` · <span style="color:var(--crimson);">賭癮 ${st.gambleAddiction}%</span>` : ""}
        </div>
        <div style="display:flex; gap:7px; flex-wrap:wrap;">
          <button class="btn btn-sm btn-gold" ${st.player.stamina < 7 || pCaptive ? "disabled" : ""} onclick="GameEngine.strollMarket()">${pCaptive ? "遭囚中 · 無法外出" : "市井閒逛 (-7體力)"}</button>
          ${festReady ? `<button class="btn btn-sm btn-primary" ${st.resources.silver < curFest.cost || pCaptive ? "disabled" : ""} onclick="GameEngine.celebrateFestival()">慶賀${esc(curFest.name)} (${curFest.cost}兩)</button>` : ""}
          ${festInviteReady ? `<button class="btn btn-sm btn-plum" ${pCaptive ? "disabled" : ""} onclick="GameUI.openFestivalInviteModal()">邀人共遊${esc(curFest.name)}</button>` : ""}
          ${!roomStatus.married && npCandsLeft.length >= 2 ? `<button class="btn btn-sm btn-plum" ${pCaptive ? "disabled" : ""} onclick="GameUI.openNpIntimacyModal()">多人同衾（NP · ${npCandsLeft.length}人）</button>` : ""}
        </div>
      </div>

      ${roomStatus.married ? `
      <div class="card" style="border-color:${roomStatus.done ? "rgba(79,168,130,0.48)" : "rgba(216,133,172,0.62)"}; background:${roomStatus.done ? "rgba(16,26,24,0.86)" : "rgba(32,16,26,0.88)"};">
        <div class="card-header">
          <span class="card-title" style="color:${roomStatus.done ? "var(--jade)" : "#f8bdd4"};">家主月房 · 雨露均霑</span>
          <span class="pill ${pCaptive ? "pill-crimson" : (roomStatus.done ? "pill-jade" : "pill-plum")}">${pCaptive ? "遭囚中 · 免計冷落" : (roomStatus.done ? "本月月房已行" : "本月尚待行房")}</span>
        </div>
        <div style="font-size:13px; color:var(--text-sub); margin-bottom:8px; line-height:1.55;">
          ${roomStatus.mainSpouse ? `正室：<strong>${esc(roomStatus.mainSpouse.name)}</strong>` : "正室：暫懸"} ｜ 側君：<strong>${roomStatus.sideConsorts.length ? roomStatus.sideConsorts.map(x => esc(x.name)).join("、") : "無"}</strong><br>
          ${pCaptive ? "家主正遭囚於禁臠暗閣，本月暫無法返府行房，亦不計冷落內宅懲罰。" : (roomStatus.done ? "本月已盡家主暖閣溫存之儀，內宅和樂安穩。" : "成婚後每月宜與內宅行房溫存一次（可擇宿正室、宿側君或全行；若整月冷落將損和睦 -8、好感 -4）。")}
        </div>
        ${p.role === "互攻" && !roomStatus.done && !pCaptive ? `
        <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap; margin-bottom:8px; font-size:12.5px; color:var(--text-sub);">
          <span>本回攻受：</span>
          <button class="btn btn-sm ${uiState.monthlyRoomRole === "auto" ? "btn-gold active" : ""}" style="padding:3px 8px; font-size:12px;" onclick="GameUI.setMonthlyRoomRole('auto')">依伴侶自動</button>
          <button class="btn btn-sm ${uiState.monthlyRoomRole === "攻" ? "btn-plum active" : ""}" style="padding:3px 8px; font-size:12px;" onclick="GameUI.setMonthlyRoomRole('攻')">家主當攻</button>
          <button class="btn btn-sm ${uiState.monthlyRoomRole === "受" ? "btn-plum active" : ""}" style="padding:3px 8px; font-size:12px;" onclick="GameUI.setMonthlyRoomRole('受')">家主當受</button>
        </div>
        ` : ""}
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button class="btn btn-sm btn-plum" ${pCaptive || roomStatus.done || !roomStatus.mainSpouse || p.stamina < 9 ? "disabled" : ""} onclick="GameUI.triggerMonthlyRoom('main')">宿正室院 (-9體力)</button>
          ${!headPureLove ? `<button class="btn btn-sm btn-gold" ${pCaptive || roomStatus.done || !roomStatus.sideConsorts.length || p.stamina < 9 ? "disabled" : ""} onclick="GameUI.triggerMonthlyRoom('sides')">宿側君院 (-9體力)</button>` : ""}
          <button class="btn btn-sm btn-primary" ${pCaptive || roomStatus.done || p.stamina < 9 ? "disabled" : ""} onclick="GameUI.triggerMonthlyRoom('all')">${roomStatus.count > 1 ? "正側全行 · 雨露均霑 (-9體力)" : "暖閣行房 (-9體力)"}</button>
          ${!headPureLove && npCandsLeft.length >= 2 ? `<button class="btn btn-sm btn-plum" ${pCaptive ? "disabled" : ""} onclick="GameUI.openNpIntimacyModal()">多人同衾（NP · ${npCandsLeft.length}人可邀）</button>` : ""}
        </div>
      </div>
      ` : ""}

      <div class="card">
        <div class="card-header">
          <span class="card-title">個人日常行動</span>
          <span style="font-size:13.5px; color:var(--gold-bright);">進度 ${Math.min(100, Math.round(act.progress))}%</span>
        </div>
        <div class="progress-track" style="margin-bottom:10px;"><div class="progress-fill fill-gold" style="width:${Math.min(100, Math.round(act.progress))}%"></div></div>
        ${pCaptive ? `<div style="margin-bottom:9px; padding:7px 10px; border-radius:8px; background:rgba(198,62,78,0.18); border:1px solid rgba(226,95,112,0.58); font-size:12.8px; color:#ffd8dd;">家主正遭囚於禁臠暗閣，日常僅能休養蓄力；請於上方急報趁夜逃脫或密令族眾滅敵救主！</div>` : ""}
        ${bondNpc ? (() => {
          const isFrdAct = act.bondMode === "friendship" || (bondNpc.bondIntent === "friendship" && !bondNpc.isSpouse && !bondNpc.isSideConsort);
          return `<div style="margin-bottom:9px; padding:8px 11px; border-radius:8px; background:${isFrdAct ? "rgba(62,145,186,0.22)" : "rgba(165,56,102,0.22)"}; border:1px solid ${isFrdAct ? "rgba(124,198,235,0.45)" : "var(--border-plum)"}; font-size:13.5px; color:${isFrdAct ? "#bfe8ff" : "#f8c4d8"};">${isFrdAct ? `當前專注與「${esc(bondNpc.name)}」煮茶論道 · 專行友情` : `當前專注與「${esc(bondNpc.name)}」朝夕相處增進愛戀`}</div>`;
        })() : ""}

        <div class="action-group-label">生計與起居</div>
        ${isActiveOfficial ? `
          <div class="action-grid" style="margin-bottom:8px;">
            <button type="button" class="action-btn ${act.type === "gov_duty" ? "active" : ""}" ${pCaptive ? "disabled" : ""} onclick="GameEngine.setPersonalAction('gov_duty')">
              <span class="ab-title">公署理政</span>
              <span class="ab-sub">政績 +8 · 計謀 +1 · 清譽 +1</span>
            </button>
            <button type="button" class="action-btn ${act.type === "work_casual" ? "active" : ""}" ${pCaptive ? "disabled" : ""} onclick="GameEngine.setPersonalAction('work_casual')">
              <span class="ab-title">${workStatus.gig ? esc(workStatus.gig.name) : "市井打工"}</span>
              <span class="ab-sub">${workStatus.gig ? `${esc(workStatus.gig.place)} · ${esc(workStatus.masteryTitle)}` : "擇定本月門路後營生"}</span>
            </button>
          </div>
        ` : `
          <button type="button" class="action-btn action-primary-card ${act.type === "work_casual" ? "active" : ""}" ${pCaptive ? "disabled" : ""} onclick="GameEngine.setPersonalAction('work_casual')">
            <span class="ab-title">${workBtnTitle}</span>
            <span class="ab-sub">${workBtnSub}</span>
          </button>
        `}
        ${(!isActiveOfficial || act.type === "work_casual") ? `
          <div class="work-dir-bar">
            <label for="sel-monthly-work-dir">本月打工方向</label>
            <select id="sel-monthly-work-dir" class="work-dir-select" ${!workStatus.canChangeThisMonth || pCaptive ? "disabled" : ""} onchange="if(this.value) GameEngine.setMonthlyWorkDirection(this.value, true)">
              <option value="">${workStatus.gig ? `目前：${esc(workStatus.gig.name)}` : "— 請擇定本月打工方向 —"}</option>
              ${WORK_GIGS.map(g => {
                const lockLit = g.reqLit && p.stats.lit < g.reqLit && p.examRank < 1;
                return `<option value="${g.id}" ${workStatus.gigId === g.id ? "selected" : ""} ${lockLit ? "disabled" : ""}>${esc(g.name)}（${esc(g.place)}${lockLit ? ` · 需文才${g.reqLit}` : ""}）</option>`;
              }).join("")}
            </select>
            ${!workStatus.canChangeThisMonth ? `<span class="work-dir-lock">本月已定 · 下月可改選</span>` : ""}
          </div>
        ` : ""}
        <div class="action-grid" style="margin-bottom:10px;">
          <button type="button" class="action-btn ${act.type === "socialize" ? "active" : ""}" ${pCaptive ? "disabled" : ""} onclick="GameEngine.setPersonalAction('socialize')">
            <span class="ab-title">外出走訪</span>
            <span class="ab-sub">依門第結交相稱名士</span>
          </button>
          <button type="button" class="action-btn ${act.type === "rest" ? "active" : ""}" onclick="GameEngine.setPersonalAction('rest')">
            <span class="ab-title">${p.pregnancy ? "靜心安胎" : "休養生息"}</span>
            <span class="ab-sub">${p.pregnancy ? "穩固胎象恢復氣血" : "恢復體力健康心情"}</span>
          </button>
        </div>

        <div class="action-group-label">修身進業</div>
        <div class="action-grid">
          ${cultActions.map(a => `
            <button type="button" class="action-btn ${act.type === a.id ? "active" : ""}" ${pCaptive ? "disabled" : ""} onclick="GameEngine.setPersonalAction('${a.id}')">
              <span class="ab-title">${a.title}</span>
              <span class="ab-sub">${a.sub}</span>
            </button>
          `).join("")}
        </div>
      </div>
    `;

    $("left-col").innerHTML = leftHtml;
    $("hero-open-detail").onclick = () => openModal("hero_detail", 0);
  }

  function renderCenterColumn() {
    const st = GameEngine.getState();
    const followed = st.npcs.filter(n => n.followed && n.alive);
    $("follow-title").textContent = `關注人物（${followed.length} / ${st.settings.followCap}）`;

    const filters = [
      { id: "all", label: `全部 (${followed.length})` },
      { id: "spouse", label: "正室側君" },
      { id: "sworn", label: "金蘭義兄弟" },
      { id: "pregnant", label: "有孕照料" },
      { id: "romance", label: "情投意合" },
      { id: "friend", label: "純友情" },
      { id: "trades", label: "市井百業" },
      { id: "retainer", label: "門客幕僚" }
    ];
    $("npc-filter-bar").innerHTML = filters.map(f =>
      `<button type="button" class="filter-pill ${uiState.npcFilter === f.id ? "active" : ""}" data-nf="${f.id}">${f.label}</button>`
    ).join("");
    $("npc-filter-bar").querySelectorAll(".filter-pill").forEach(b => {
      b.onclick = () => { uiState.npcFilter = b.dataset.nf; renderCenterColumn(); };
    });

    let list = followed;
    if (uiState.npcFilter === "spouse") list = list.filter(n => n.isSpouse || n.isSideConsort);
    else if (uiState.npcFilter === "sworn") list = list.filter(n => n.isSwornBrother);
    else if (uiState.npcFilter === "pregnant") list = list.filter(n => !!n.pregnancy);
    else if (uiState.npcFilter === "romance") list = list.filter(n => { const rsf = GameEngine.getRomanceStage(n); return !rsf.isFriendshipOnly && !rsf.isTakenByOther && ((n.romance || 0) >= 20 || n.isSpouse || n.isSideConsort); });
    else if (uiState.npcFilter === "friend") list = list.filter(n => { const rsf = GameEngine.getRomanceStage(n); return rsf.isFriendshipOnly || rsf.isTakenByOther; });
    else if (uiState.npcFilter === "trades") list = list.filter(n => !["occ_noble", "occ_official", "occ_general"].includes(n.occId));
    else if (uiState.npcFilter === "retainer") list = list.filter(n => n.isRetainer);

    if (!list.length) {
      const zeroMet = st.npcs.filter(n => n.met && n.alive).length === 0;
      $("npc-feed").innerHTML = `
        <div style="grid-column:1/-1; text-align:center; padding:48px 24px; color:var(--text-sub); max-width:580px; margin:0 auto;">
          <h3 style="color:var(--gold-bright); margin:0 0 12px; font-size:20px;">${zeroMet ? "孤身初返殘宅 · 尚未結識任何人" : "此分類暫無關注人物"}</h3>
          <p style="font-size:15px; line-height:1.8; margin:0 0 18px;">
            ${zeroMet
              ? "劫後餘生歸返祖宅，眼下你尚不識九州任何名士。可選擇日常行動「外出走訪」推進時日偶遇各界奇人，或點選上方「結識九州群英」按行當氣質遞帖結交。"
              : "可點選上方「結識九州群英」將已結識或感興趣的人物加入關注清單。"}
          </p>
          <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
            <button class="btn btn-primary" ${st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.setPersonalAction('socialize'); GameEngine.advanceDays(10);">${st.player.abductedByNpcId ? "家主遭擄暫不可外出" : "外出走訪並推進 10 日"}</button>
          </div>
        </div>
      `;
      return;
    }

    const hasMainSp = st.npcs.some(x => x.alive && x.isSpouse);
    $("npc-feed").innerHTML = list.map(n => {
      const occ = OCCUPATION_CATALOG[n.occId] || OCCUPATION_CATALOG.occ_noble;
      const pref = st.prefectures.find(pr => pr.id === n.prefId);
      const isBonding = st.currentAction.type === "bond" && st.currentAction.targetNpcId === n.id;
      const isBondingFriend = isBonding && (st.currentAction.bondMode === "friendship" || (n.bondIntent === "friendship" && !n.isSpouse && !n.isSideConsort));
      const isBondingRom = isBonding && !isBondingFriend;
      const isBioKinCard = GameEngine.isPlayerBioKin(n, st);
      const isTabooCard = !!(n.marriedToChildId || n.isPriorGenElder || n.relation === "先代長輩" || isBioKinCard);
      const isPureLocked = GameEngine.isHeadPureLoveLocked(st) && hasMainSp && !n.isSpouse;
      const pregTag = n.pregnancy ? `<span class="pill ${n.pregnancy.isForcedPregnancy ? "pill-crimson" : "pill-plum"}">${n.pregnancy.isForcedPregnancy ? "劫餘秘胎" : "有孕"} ${Math.floor(n.pregnancy.days / 30) + 1} 月 · 胎象 ${Math.round(n.pregnancy.fetalHealth)}%</span>` : "";
      const rsCard = GameEngine.getRomanceStage(n);
      const fsCard = GameEngine.getFriendshipStage(n);
      const isTakenCard = !!rsCard.isTakenByOther;
      const extCard = rsCard.externalPartner;
      const isFriendOnlyCard = !!rsCard.isFriendshipOnly || isTakenCard;
      const isCaptiveCard = !!(n.abductedByNpcId || (n.imprisonedMonths || 0) > 0);
      const isBloodEnemyCard = GameEngine.isBloodFeudEnemy(n);
      const crisisCardTag = n.abductedByNpcId
        ? `<span class="pill pill-crimson">${n.captivePlaything ? (n.captiveIndefinite ? "禁臠玩物 · 須滅敵" : "禁臠玩物") : "遭擄中"}</span>`
        : ((n.imprisonedMonths || 0) > 0
          ? `<span class="pill pill-crimson">冤獄中</span>`
          : (isBloodEnemyCard ? `<span class="pill pill-crimson">血仇宿敵</span>` : ""));
      const frdEvtTag = (!isTabooCard && !fsCard.isHostileBandit && !isBloodEnemyCard && !isCaptiveCard && fsCard.stage >= 1) ? `<span class="pill ${fsCard.nextEventStage ? "pill-cyan" : ""}">交誼·${esc(fsCard.title)}${fsCard.nextEventStage ? "（將觸發）" : ""}</span>` : "";
      const romEvtTag = (!isTabooCard && !isPureLocked && !isFriendOnlyCard && !rsCard.isHostileBandit && !isBloodEnemyCard && !isCaptiveCard && rsCard.stage >= 1) ? `<span class="pill ${rsCard.nextEventStage ? "pill-crimson" : "pill-plum"}">愛戀·${esc(rsCard.title)}${rsCard.nextEventStage ? "（將觸發）" : ""}</span>` : "";
      const extTag = extCard ? `<span class="pill ${extCard.type === "spouse" ? "pill-gold" : "pill-cyan"}">${esc(extCard.label)} · ${esc(extCard.partnerName)}</span>` : "";
      const routeTag = (!isTabooCard && !rsCard.isHostileBandit && !isBloodEnemyCard && !n.isSpouse && !n.isSideConsort && !extCard && rsCard.isFriendshipOnly) ? `<span class="pill pill-cyan">純友情</span>` : "";
      return `
        <article class="npc-card ${n.pregnancy ? "pregnant-card" : ""}">
          <div class="npc-head">
            <img class="npc-avatar" src="${getNpcPortrait(n)}" alt="${esc(n.name)}" onclick="GameUI.openLightbox('${getNpcPortrait(n)}')">
            <div class="npc-info">
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <span class="npc-name-link" onclick="GameUI.openNpcDetail('${n.id}')">${esc(n.name)}</span>
                <span class="pill pill-plum">${n.role}</span>
                <span class="pill pill-cyan">${esc(occ.name)}</span>
                <span class="pill pill-gold">${n.relation}</span>
                ${isBioKinCard ? '<span class="pill pill-gold">血脈骨肉</span>' : ""}
                ${crisisCardTag}
                ${extTag}
                ${routeTag}
                ${pregTag}
                ${frdEvtTag}
                ${romEvtTag}
              </div>
              <div class="npc-subline">${n.age}歲 · ${esc(n.temperament || n.personality)} · ${esc(n.hairstyle || "")}</div>
              <div class="npc-subline">身在 ${pref ? pref.name : "九州"} ${n.origin ? `· ${esc(n.origin.name)}` : ""}</div>
            </div>
          </div>
          <div class="trait-row">${renderCategorizedTraits(n, 2)}</div>
          <div class="npc-meters">
            <div>友誼 <b style="color:var(--gold-bright)">${n.affinity}</b></div>
            <div>${isTabooCard ? (n.marriedToChildId ? "親家 <b>敬重</b>" : (isBioKinCard && !n.isPriorGenElder && n.relation !== "先代長輩" ? "血親 <b>守禮</b>" : "長輩 <b>敬重</b>")) : (extCard ? `家室 <b style='color:var(--gold-bright)'>${esc(extCard.label)}</b>` : (isFriendOnlyCard ? "路線 <b style='color:var(--cyan)'>純友情</b>" : `愛戀 <b style="color:var(--plum)">${n.romance || 0}</b>`))}</div>
            <div>默契 <b>${n.synergy}</b></div>
            <div>情動 <b style="color:var(--plum)">${(isTabooCard || isFriendOnlyCard) ? 0 : n.desire}</b></div>
          </div>
          <div class="npc-actions">
            ${st.player.abductedByNpcId
              ? `<span class="pill pill-crimson">家主遭擄待救</span>`
              : (isTabooCard
                ? `<span class="pill">尊禮守序</span>`
                : (isCaptiveCard
                  ? `<span class="pill pill-crimson">${n.abductedByNpcId ? (n.captivePlaything ? (n.captiveIndefinite ? "禁臠 · 須滅敵" : "禁臠待隙") : "遭擄待救") : "身陷冤獄"}</span>`
                  : (rsCard.isHostileBandit || isBloodEnemyCard
                    ? `<span class="pill pill-crimson">血仇未雪</span>`
                    : (isPureLocked
                      ? `<span class="pill ${n.isSwornBrother ? "pill-cyan" : ""}">${n.isSwornBrother ? "金蘭之誼" : "純愛專情"}</span>
                         <button class="btn btn-sm ${isBondingFriend ? "active" : ""}" onclick="GameEngine.setPersonalAction('bond', '${n.id}', 'friendship')">${isBondingFriend ? "知交中" : "專行友情"}</button>`
                      : (isFriendOnlyCard
                        ? `<button class="btn btn-sm ${isBondingFriend ? "active" : ""}" onclick="GameEngine.setPersonalAction('bond', '${n.id}', 'friendship')">${isBondingFriend ? "知交中" : "專行友情"}</button>`
                        : ((n.isSpouse || n.isSideConsort)
                          ? `<button class="btn btn-sm ${isBonding ? "active" : ""}" onclick="GameEngine.setPersonalAction('bond', '${n.id}', 'romance')">${isBonding ? "相處中" : "增進感情"}</button>
                             <button class="btn btn-sm btn-plum" onclick="GameUI.openIntimacyModal('${n.id}')">歡好纏綿</button>`
                          : `<button class="btn btn-sm ${isBondingFriend ? "active" : ""}" onclick="GameEngine.setPersonalAction('bond', '${n.id}', 'friendship')">${isBondingFriend ? "知交中" : "專行友情"}</button>
                             <button class="btn btn-sm ${isBondingRom ? "active" : ""}" onclick="GameEngine.setPersonalAction('bond', '${n.id}', 'romance')">${isBondingRom ? "戀慕中" : "增進愛戀"}</button>
                             <button class="btn btn-sm btn-plum" onclick="GameUI.openIntimacyModal('${n.id}')">歡好纏綿</button>`))))))}
            <button class="btn btn-sm" ${!!st.player.abductedByNpcId || n.visitedThisMonth || isCaptiveCard || isBloodEnemyCard ? "disabled" : ""} onclick="GameEngine.visitNpc('${n.id}')">${st.player.abductedByNpcId ? "暫不可訪" : (isCaptiveCard ? "暫不可訪" : (isBloodEnemyCard ? "血仇絕交" : (n.visitedThisMonth ? "已拜訪" : "拜訪")))}</button>
            ${n.pregnancy ? `<button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || (st.inventory.items.med_fetus || 0) <= 0 || isCaptiveCard || isBloodEnemyCard ? "disabled" : ""} onclick="GameEngine.useItem('med_fetus', '${n.id}')">贈安胎飲 (${st.inventory.items.med_fetus || 0})</button>` : ""}
            <button class="btn btn-sm btn-primary" onclick="GameUI.openNpcDetail('${n.id}')">詳情／行當</button>
          </div>
        </article>
      `;
    }).join("");
  }

  function renderRightColumn() {
    const st = GameEngine.getState();
    const tabs = [
      { id: "all", label: "全部" },
      { id: "player", label: "僅主角" },
      { id: "alert", label: "危急警訊" },
      { id: "romance", label: "紅塵情緣" }
    ];
    $("log-filter-bar").innerHTML = tabs.map(t =>
      `<button type="button" class="filter-pill ${uiState.logFilter === t.id ? "active" : ""}" data-lf="${t.id}">${t.label}</button>`
    ).join("");
    $("log-filter-bar").querySelectorAll(".filter-pill").forEach(b => {
      b.onclick = () => { uiState.logFilter = b.dataset.lf; renderRightColumn(); };
    });

    const filtered = uiState.logFilter === "all" ? st.logs : st.logs.filter(l => l.category === uiState.logFilter);

    $("log-list").innerHTML = filtered.slice(0, 75).map(l => {
      let htmlText = esc(l.text);
      if (l.npcNames && l.npcNames.length) {
        for (const nm of l.npcNames) {
          const npc = st.npcs.find(x => x.name === nm);
          if (npc) htmlText = htmlText.split(esc(nm)).join(`<span class="inline-npc" onclick="GameUI.openNpcDetail('${npc.id}')">${esc(nm)}</span>`);
        }
      }
      return `<div class="log-entry cat-${l.category}"><div class="log-date">${l.dateStr}</div><div>${htmlText}</div></div>`;
    }).join("");
  }

  // ==================== MODAL FRAMEWORK ====================

  function openModal(modalName, tabIdx = 0) {
    uiState.activeModal = modalName;
    uiState.activeTab = tabIdx;
    $("modal-box").className = "modal-box";
    $("modal-backdrop").classList.remove("hidden");
    syncActiveNavButtons();
    renderActiveModal();
  }

  function closeModal() {
    const st = GameEngine.getState();
    if (st && (st.pendingEvent || st.activeDuel)) return;
    const cfg = uiState.intimacyConfig;
    const postIntimacyIds = (uiState.activeModal === "intimacy" && cfg && cfg.lastResult)
      ? (Array.isArray(cfg.lastResult.partnerIds) && cfg.lastResult.partnerIds.length
        ? cfg.lastResult.partnerIds.slice()
        : (cfg.npMode && Array.isArray(cfg.npIds) && cfg.npIds.length ? cfg.npIds.slice() : (cfg.npcId ? [cfg.npcId] : [])))
      : [];
    uiState.activeModal = null;
    $("modal-backdrop").classList.add("hidden");
    syncActiveNavButtons();
    if (postIntimacyIds.length) {
      uiState.intimacyConfig.lastResult = null;
      for (const nid of postIntimacyIds) {
        if (GameEngine.getState()?.pendingEvent) break;
        GameEngine.checkAutoBondMilestoneEvents(nid);
      }
    }
  }

  function openLightbox(src) { $("lightbox-img").src = src; $("lightbox").classList.remove("hidden"); }
  function openNpcDetail(npcId) { uiState.inspectNpcId = npcId; openModal("npc_detail", 0); }

  function openIntimacyModal(npcId) {
    const st = GameEngine.getState();
    const pCapUi = GameEngine.getPlayerCaptiveLockReason(st);
    if (pCapUi) {
      return showToast({ kind: "crimson", title: pCapUi.title, body: pCapUi.body });
    }
    const npc = st.npcs.find(n => n.id === npcId && n.alive);
    if (!npc) return;
    const crisisLockUi = GameEngine.getNpcCrisisLockReason(npc);
    if (crisisLockUi) {
      return showToast({ kind: "crimson", title: crisisLockUi.title, body: crisisLockUi.body });
    }
    if (GameEngine.isBloodFeudEnemy(npc)) {
      return showToast({ kind: "crimson", title: "血仇未雪不可親近", body: `${npc.name} 與我族尚有血海深仇未解，不可暖閣纏綿！` });
    }
    const accIntUi = GameEngine.canAccessNpcStratum(npc, st);
    if (!npc.met && !accIntUi.allowed) {
      return showToast({ kind: "crimson", title: "門第懸殊 · 門房拒帖", body: `尚未與 ${npc.name} 結識，須晉升第 ${accIntUi.reqTier} 階「${accIntUi.reqStratum.title}」後方可親近往來！` });
    }
    if (npc.marriedToChildId) {
      return showToast({ kind: "crimson", title: "族姻倫常禁忌", body: `${npc.name} 已與族中子嗣成親，乃自家姻親，不可逾越倫常！` });
    }
    if (npc.isPriorGenElder || npc.relation === "先代長輩" || GameEngine.isPlayerBioKin(npc, st)) {
      return showToast({ kind: "crimson", title: "長幼與血親禮法禁忌", body: `${npc.name} 乃先代長輩或生身血親，不可逾越世家禮法！` });
    }
    const rsIntUi = GameEngine.getRomanceStage(npc);
    if (rsIntUi.isHostileBandit) {
      return showToast({ kind: "crimson", title: "血仇未雪不可親近", body: `${npc.name} 身屬黑風匪眾，血海深仇未雪前須好感達 85 以上化敵為侶，方可暖閣纏綿！` });
    }
    if (rsIntUi.isTakenByOther) {
      return showToast({ kind: "crimson", title: `名花有主 · ${rsIntUi.externalPartner.label}`, body: `「${npc.name}」已與「${rsIntUi.externalPartner.partnerName}」${rsIntUi.externalPartner.type === "spouse" ? "喜結連理" : "訂下婚約"}，不可逾禮強求歡好！` });
    }
    if (rsIntUi.isPlatonicSworn) {
      return showToast({ kind: "cyan", title: "金蘭純友情 · 止乎禮義", body: `「${npc.name}」為八拜金蘭義兄弟（預設守純友情），若欲由友轉愛請先於人物詳情切換為「發展愛戀」。` });
    }
    if (rsIntUi.isFriendshipOnly) {
      return showToast({ kind: "cyan", title: "現為純友情路線", body: `「${npc.name}」目前設定為純友情路線，不進行歡好纏綿；若欲發展愛戀請先於人物詳情切換路線。` });
    }
    if (GameEngine.isHeadPureLoveLocked(st)) {
      const mainSp = st.npcs.find(n => n.alive && n.isSpouse);
      if (mainSp && mainSp.id !== npc.id) {
        return showToast({ kind: "plum", title: "純愛專情誓約", body: `當前家主恪守「一生一世一雙人」純愛誓約，既已迎立正室「${mainSp.name}」，當專情相守、不可移情外室！` });
      }
    }
    uiState.intimacyConfig = {
      npcId,
      npMode: false,
      npIds: [npcId],
      npFormation: st.player.role === "攻" ? "all_top" : (st.player.role === "受" ? "all_bottom" : "versatile"),
      playerActsAs: st.player.role === "攻" ? "攻" : (st.player.role === "受" ? "受" : (npc.role === "攻" ? "受" : "攻")),
      sceneKey: (npc.isSpouse || npc.isSideConsort) ? "wedding" : ((st.mansion.warm_spring || 0) >= 1 ? "spring" : "chamber"),
      relicId: st.inventory.relics[0] || "",
      useAphrodisiac: false,
      useFertility: false,
      useContraceptive: false,
      lastResult: null
    };
    openModal("intimacy", 0);
  }

  function openNpIntimacyModal(primaryNpcId = null) {
    const st = GameEngine.getState();
    if (!st) return;
    const pCapNp = GameEngine.getPlayerCaptiveLockReason(st);
    if (pCapNp) {
      return showToast({ kind: "crimson", title: pCapNp.title, body: pCapNp.body });
    }
    if (GameEngine.isHeadPureLoveLocked(st)) {
      return showToast({ kind: "plum", title: "純愛專情誓約", body: "當前家主恪守「一生一世一雙人」純愛誓約，不開放多人同衾！" });
    }
    const cands = GameEngine.getNpIntimacyCandidates(st);
    if (cands.length < 2) {
      return showToast({ kind: "crimson", title: "可邀伴侶不足", body: "開啟多人同衾（NP）至少須有 2 位愛戀達標（正側室≥25、未婚知己≥35）且自由在世之伴侶！" });
    }
    const primary = (primaryNpcId && cands.find(x => x.id === primaryNpcId)) || cands[0];
    const second = cands.find(x => x.id !== primary.id && !(primary.rivalNpcIds || []).includes(x.id) && !(x.rivalNpcIds || []).includes(primary.id) && !GameEngine.isBiologicalKinPair(primary, x));
    const initIds = second ? [primary.id, second.id] : [primary.id];
    const initPartners = initIds.map(id => cands.find(x => x.id === id)).filter(Boolean);
    const allSp = initPartners.length >= 2 && initPartners.every(n => n.isSpouse || n.isSideConsort);
    let initForm = st.player.role === "攻" ? "all_top" : (st.player.role === "受" ? "all_bottom" : "versatile");
    if (st.player.role === "互攻" && initPartners.length >= 2) {
      const hasT = initPartners.some(n => n.role === "攻" || n.role === "互攻");
      const hasB = initPartners.some(n => n.role === "受" || n.role === "互攻");
      initForm = (hasT && hasB) ? "versatile" : (hasT ? "all_bottom" : "all_top");
    }
    uiState.intimacyConfig = {
      npcId: primary.id,
      npMode: true,
      npIds: initIds,
      npFormation: initForm,
      playerActsAs: st.player.role === "攻" ? "攻" : (st.player.role === "受" ? "受" : (primary.role === "攻" ? "受" : "攻")),
      sceneKey: allSp ? "wedding" : ((st.mansion.warm_spring || 0) >= 1 ? "spring" : "chamber"),
      relicId: st.inventory.relics[0] || "",
      useAphrodisiac: false,
      useFertility: false,
      useContraceptive: false,
      lastResult: null
    };
    openModal("intimacy", 0);
  }

  function openPrologueModal(pro) {
    uiState.activeModal = "prologue";
    $("modal-box").className = "modal-box modal-narrow";
    $("modal-title").textContent = pro.title;
    $("modal-tabs").style.display = "none";
    $("modal-body").innerHTML = `
      <div class="cg-banner"><img src="${pro.cg}" alt="開場插圖"><div class="cg-caption"><span>序章 · 五代十六國亂世孤子歸鄉</span><span>身無分文 · 白手起家</span></div></div>
      <div class="story-prose">${pro.paragraphs.map(p => `<p>${esc(p)}</p>`).join("")}</div>
      <div style="text-align:right; margin-top:18px;"><button class="btn btn-primary btn-lg" onclick="GameUI.closeModal()">扶正牌位 · 開啟世家之路</button></div>
    `;
    $("modal-backdrop").classList.remove("hidden");
  }

  function openEventModal(ev) {
    uiState.activeModal = "pending_event";
    $("modal-box").className = "modal-box modal-narrow";
    $("modal-title").textContent = ev.title;
    $("modal-tabs").style.display = "none";
    const fStat = GameEngine.getFortuneStatus();
    const toneMeta = ev.tone === "crisis"
      ? { tag: "【考驗 · 亂世災厄】", color: "#f6a5ad" }
      : (ev.tone === "blessing"
        ? { tag: "【吉運 · 興盛際遇】", color: "#8ee6bd" }
        : { tag: "【權衡 · 利弊抉擇】", color: "#f7de9f" });
    $("modal-body").innerHTML = `
      <div class="cg-banner"><img src="${ev.cg}" alt="劇情插圖"><div class="cg-caption"><span style="color:${toneMeta.color};">${toneMeta.tag}</span><span>天道族運：${esc(fStat.label)}</span></div></div>
      <div class="story-prose"><p>${esc(ev.desc)}</p></div>
      <div class="choice-stack">${ev.choices.map((c, idx) => `<button type="button" class="choice-card" onclick="GameUI.pickEventChoice(${idx})"><div class="cc-title">${esc(c.title)}</div><div class="cc-meta">${esc(c.meta)}</div></button>`).join("")}</div>
    `;
    $("modal-backdrop").classList.remove("hidden");
  }

  function openStoryModal(payload) {
    if (!payload || !payload.story) return;
    const story = payload.story;
    uiState.activeModal = "event_story";
    $("modal-box").className = "modal-box modal-wide";
    $("modal-title").textContent = story.title || "花廳醉夜秘情";
    $("modal-tabs").style.display = "none";
    $("modal-body").innerHTML = `
      <div class="cg-banner"><img src="${story.cg || CG_BANNERS.chamber}" alt="醉夜暖閣"><div class="cg-caption"><span>${esc(story.title || "醉夜篇章")}</span><span style="color:var(--plum);">${esc(payload.badgeText || "完整過程已收錄紅塵記憶")}</span></div></div>
      <div class="story-prose">${(story.paragraphs || []).map(pg => `<p>${esc(pg)}</p>`).join("")}</div>
      <div style="display:flex; gap:10px; justify-content:flex-end; margin-top:16px; flex-wrap:wrap;">
        <button class="btn btn-plum" onclick="GameUI.openModal('chronicle', 0)">前往紅塵溫存記憶回顧</button>
        <button class="btn btn-primary" onclick="GameUI.closeModal()">收起篇章</button>
      </div>
    `;
    $("modal-backdrop").classList.remove("hidden");
  }

  function pickEventChoice(idx) {
    GameEngine.resolvePendingEvent(idx);
    if (!GameEngine.getState().pendingEvent && uiState.activeModal === "pending_event") {
      uiState.activeModal = null;
      $("modal-backdrop").classList.add("hidden");
    }
  }

  function openFestivalInviteModal(preselectNpcId = null) {
    const st = GameEngine.getState();
    if (!st) return;
    const pCapFest = GameEngine.getPlayerCaptiveLockReason(st);
    if (pCapFest) {
      return showToast({ kind: "crimson", title: pCapFest.title, body: pCapFest.body });
    }
    const fest = SEASONAL_FESTIVALS[st.date.month];
    if (!fest) {
      return showToast({ kind: "gold", title: "非節慶月份", body: "須於正月上元、三月清明、五月端午、八月中秋或十二月除夕方可邀約共遊。" });
    }
    const stamp = st.date.year * 100 + st.date.month;
    if (st.festivalInviteMonth === stamp) {
      return showToast({ kind: "gold", title: "本月已邀人同遊", body: `今年「${fest.name}」已邀過親友共度，請待下次佳節再約。` });
    }
    const cands = GameEngine.getFestivalInviteCandidates();
    const ordered = preselectNpcId
      ? [...cands.filter(x => x.npc.id === preselectNpcId), ...cands.filter(x => x.npc.id !== preselectNpcId)]
      : cands;
    uiState.activeModal = "festival_invite";
    $("modal-box").className = "modal-box modal-wide";
    $("modal-title").textContent = `歲時佳節 · 邀約親友共度「${fest.name}」`;
    $("modal-tabs").style.display = "none";
    const canSober = st.resources.silver >= 30 && st.player.stamina >= 6;
    const canDrink = st.resources.silver >= 50 && st.player.stamina >= 7;
    const playerPregFest = !!st.player.pregnancy;
    const festCgMap = {
      fest_lantern: CG_BANNERS.festival_lantern,
      fest_qingming: CG_BANNERS.ancestral_tomb,
      fest_dragonboat: CG_BANNERS.canal_caravan,
      fest_midautumn: CG_BANNERS.garden_banquet,
      fest_newyear: CG_BANNERS.mansion_courtyard
    };
    const festCg = festCgMap[fest.id] || CG_BANNERS.festival_lantern;
    $("modal-body").innerHTML = `
      <div class="cg-banner cg-compact" style="margin-bottom:12px;"><img src="${festCg}" alt="${esc(fest.name)}" onclick="GameUI.openLightbox('${festCg}')" style="cursor:zoom-in;"><div class="cg-caption"><span>歲時佳節 · ${esc(fest.name)}</span><span>親友同遊 · 賞景或把酒共歡</span></div></div>
      <div class="sub-card" style="margin-bottom:14px; border-color:rgba(216,133,172,0.45); background:rgba(36,18,32,0.52);">
        <p style="margin:0; font-size:14px; line-height:1.7; color:var(--text-main);">
          正值<strong>${esc(fest.name)}</strong>，可邀請任一位已結識之<strong>純友情知交或愛戀對象（含正室、側君、金蘭、門客）</strong>攜手共遊！<br>
          選擇「<strong>清遊賞節</strong>」（30兩 · 6體力）純粹賞景暢談無酒醉風險；選擇「<strong>把酒共歡</strong>」（50兩 · 7體力）暢飲佳節醇酒，更有機會因酒醉微醺觸發親密事件！
        </p>
        ${playerPregFest ? `<p style="margin:8px 0 0; font-size:13px; color:#f2a6b3;"><strong>孕期提醒：</strong>家主現正懷胎在身，把酒醉後纏綿將微損胎氣，建議優先選擇「清遊賞節」以護胎象。</p>` : ""}
      </div>
      ${ordered.length ? `
        <div class="grid-2">
          ${ordered.map(c => {
            const n = c.npc;
            const routeBadge = (n.isSpouse || n.isSideConsort)
              ? `<span class="pill pill-gold">${esc(n.relation)}</span>`
              : (c.takenByOther && c.externalPartner
                ? `<span class="pill ${c.externalPartner.type === "spouse" ? "pill-gold" : "pill-cyan"}">${esc(c.externalPartner.label)} · ${esc(c.externalPartner.partnerName)}</span>`
                : (c.isFriendOnly
                  ? `<span class="pill pill-cyan">純友情知交</span>`
                  : (c.isPlatonicSworn ? `<span class="pill pill-cyan">金蘭義兄弟 · 守友情</span>` : `<span class="pill pill-plum">${esc(n.relation)}</span>`)));
            const pregWarnPill = (n.pregnancy || playerPregFest)
              ? `<span class="pill pill-crimson">${n.pregnancy ? "對方有孕 · 宜選清遊" : "家主有孕 · 宜選清遊"}</span>`
              : "";
            const drinkLabel = c.drunkEligible
              ? `把酒共歡 (50兩 · 醉情${c.drunkChance}%)`
              : (c.takenByOther ? `把酒共歡 (50兩 · 已有家室守禮)` : `把酒共歡 (50兩 · 純愛守禮)`);
            return `
              <div class="sub-card" style="margin:0; ${preselectNpcId === n.id ? "border-color:var(--gold-bright);" : ""}">
                <div style="display:flex; gap:10px; align-items:center; margin-bottom:8px;">
                  <img src="${getNpcPortrait(n)}" alt="${esc(n.name)}" style="width:52px; height:64px; object-fit:cover; object-position:top center; border-radius:8px; border:1px solid var(--gold);">
                  <div style="min-width:0; flex:1;">
                    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                      <strong style="font-size:15px; color:var(--gold-bright);">${esc(n.name)}</strong>
                      ${routeBadge}
                      <span class="pill">${esc(n.role)}</span>
                      ${pregWarnPill}
                    </div>
                    <div style="font-size:12.8px; color:var(--text-sub); margin-top:3px;">
                      友誼 <strong style="color:var(--gold-bright);">${n.affinity}</strong>${(c.isFriendOnly || c.isPlatonicSworn || c.takenByOther) ? "" : ` · 愛戀 <strong style="color:var(--plum);">${n.romance || 0}</strong>`} · 默契 ${n.synergy || 0}
                    </div>
                  </div>
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  <button class="btn btn-sm btn-gold" ${!canSober ? "disabled" : ""} onclick="GameUI.submitFestivalInvite('${n.id}', 'sober')">清遊賞節 (30兩 · 6體力)</button>
                  <button class="btn btn-sm btn-plum" ${!canDrink ? "disabled" : ""} onclick="GameUI.submitFestivalInvite('${n.id}', 'drink')">${drinkLabel}</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      ` : `
        <div class="sub-card" style="text-align:center; padding:24px;">
          <p style="margin:0 0 12px; color:var(--text-sub);">目前尚未結識可邀約共遊之親友（先代長輩、子嗣姻親與未化敵之黑風匪眾除外）。可先透過「外出走訪」或「九州人物」結交親友。</p>
          <button class="btn btn-sm btn-primary" onclick="GameUI.openModal('people', 0)">前往九州人物結識名士</button>
        </div>
      `}
      <div style="text-align:right; margin-top:14px;">
        <button class="btn btn-sm" onclick="GameUI.closeModal()">稍後再約</button>
      </div>
    `;
    $("modal-backdrop").classList.remove("hidden");
  }

  function submitFestivalInvite(npcId, mode) {
    const ok = GameEngine.inviteFestivalCompanion(npcId, mode);
    if (ok && !GameEngine.getState().pendingEvent && uiState.activeModal === "festival_invite") {
      uiState.activeModal = null;
      $("modal-backdrop").classList.add("hidden");
    }
  }

  function openDuelModal() {
    uiState.activeModal = "duel";
    $("modal-box").className = "modal-box modal-narrow";
    $("modal-backdrop").classList.remove("hidden");
    renderActiveModal();
  }

  function openGameOverModal(payload) {
    uiState.activeModal = "gameover";
    $("modal-box").className = "modal-box modal-narrow";
    $("modal-title").textContent = "一代世家 · 傳承落幕";
    $("modal-tabs").style.display = "none";
    $("modal-body").innerHTML = `
      <div class="cg-banner"><img src="${CG_BANNERS.mansion}" alt="落幕"></div>
      <p style="font-size:16px; color:var(--text-main);">${esc(payload.reason)}</p>
      <div style="display:flex; gap:12px; margin-top:18px; justify-content:flex-end;">
        <button class="btn btn-jade" onclick="GameUI.downloadNovel('html')">匯出本世傳記 (.html)</button>
        <button class="btn btn-primary" onclick="GameUI.returnToTitle()">重開新輪迴</button>
      </div>
    `;
    $("modal-backdrop").classList.remove("hidden");
  }

  function renderActiveModal() {
    const st = GameEngine.getState();
    if (!st) return;
    const m = uiState.activeModal;
    const tabsEl = $("modal-tabs");
    const bodyEl = $("modal-body");

    const setTabs = (names) => {
      if (!names || !names.length) { tabsEl.style.display = "none"; return; }
      tabsEl.style.display = "flex";
      tabsEl.innerHTML = names.map((nm, i) => `<button type="button" class="modal-tab ${uiState.activeTab === i ? "active" : ""}" data-tidx="${i}">${nm}</button>`).join("");
      tabsEl.querySelectorAll(".modal-tab").forEach(b => { b.onclick = () => { uiState.activeTab = parseInt(b.dataset.tidx, 10); renderActiveModal(); }; });
      const activeBtn = tabsEl.querySelector(".modal-tab.active");
      if (activeBtn && typeof activeBtn.scrollIntoView === "function") {
        try { activeBtn.scrollIntoView({ inline: "nearest", block: "nearest" }); } catch (_) {}
      }
    };

    if (m === "work") { $("modal-title").textContent = "亂世市井營生 · 打工掙銀與謀糧"; setTabs([]); bodyEl.innerHTML = renderWorkModalBody(st); }
    else if (m === "clan") { $("modal-title").textContent = `${st.clanName} · 宗族殿堂`; setTabs(["宗族總覽", "血脈族譜", "子嗣與育才", "血海深仇"]); bodyEl.innerHTML = renderClanTab(st, uiState.activeTab); }
    else if (m === "mansion") { $("modal-title").textContent = "祖宅府邸 · 營造與總管"; setTabs(["府邸營造與雅苑", "總管、門客與暗網"]); bodyEl.innerHTML = renderMansionTab(st, uiState.activeTab); }
    else if (m === "industry") { $("modal-title").textContent = "家族產業 · 商鋪農莊與行市"; setTabs(["商鋪、民居與錢莊", "郊外農莊與礦脈", "貨殖、商會與漕運", "秘坊、酒坊與藥廬"]); bodyEl.innerHTML = renderIndustryTab(st, uiState.activeTab); }
    else if (m === "career") { $("modal-title").textContent = "科舉仕途與朝堂政務"; setTabs(["科舉功名試場", "本月衙門庶務", "十二階官職與郡政令"]); bodyEl.innerHTML = renderCareerTab(st, uiState.activeTab); }
    else if (m === "military") { $("modal-title").textContent = "軍政封地 · 平叛剿匪"; setTabs([st.revenge?.resolved ? "十三郡平叛與邊防" : "十三郡平叛與黑風寨", "爵位封地與私兵"]); bodyEl.innerHTML = renderMilitaryTab(st, uiState.activeTab); }
    else if (m === "items") { $("modal-title").textContent = "行囊庫房與九州坊市"; setTabs(["行囊庫房", "坊市採買", "紅塵秘閣 (12)", "商隊貨物", "古玩雅集 (6)"]); bodyEl.innerHTML = renderItemsTab(st, uiState.activeTab); }
    else if (m === "people") { $("modal-title").textContent = `九州百業人物志（共 ${st.npcs.filter(n => n.alive).length} 位名流男兒 · ${NPC_PORTRAIT_CATALOG.length} 款立繪）`; setTabs([]); bodyEl.innerHTML = renderPeopleDirectory(st); bindPeopleFilters(); }
    else if (m === "npc_detail") { const npc = st.npcs.find(n => n.id === uiState.inspectNpcId); if (!npc) { closeModal(); return; } $("modal-title").textContent = `人物詳情 · ${npc.name}`; setTabs([]); bodyEl.innerHTML = renderNpcDetailBody(st, npc); }
    else if (m === "hero_detail") { $("modal-title").textContent = `家主詳情 · ${st.player.name}`; setTabs([]); bodyEl.innerHTML = renderHeroDetailBody(st); }
    else if (m === "intimacy") { $("modal-box").className = "modal-box modal-narrow"; const npc = st.npcs.find(n => n.id === uiState.intimacyConfig.npcId); const isNpTitle = !!uiState.intimacyConfig.npMode && !GameEngine.isHeadPureLoveLocked(st); $("modal-title").textContent = isNpTitle ? "紅燭暖閣 · 多人同衾（NP）" : (npc ? `紅燭暖閣 · 與 ${npc.name} 歡好纏綿` : "紅燭暖閣"); setTabs([]); bodyEl.innerHTML = renderIntimacyModalBody(st, npc); }
    else if (m === "letters") { $("modal-title").textContent = "飛鴿傳書 · 往來帖箋"; setTabs([]); bodyEl.innerHTML = renderLettersBody(st); }
    else if (m === "map") { $("modal-title").textContent = "五季九州十三郡輿圖"; setTabs([]); bodyEl.innerHTML = renderMapBody(st); }
    else if (m === "gazette") { $("modal-title").textContent = `《京報》· ${st.gazette?.issue || ""}`; setTabs(["頭版論說與專電", "商情船期・戲碼廣告", "宮門抄・上諭奏摺", "文藝副刊"]); bodyEl.innerHTML = renderGazetteBody(st, uiState.activeTab); }
    else if (m === "rankings") { $("modal-title").textContent = "九州群英榜單"; setTabs(["天下世家榜", "朝堂名臣榜", "絕代風華榜", "文武英才榜"]); bodyEl.innerHTML = renderRankingsTab(st, uiState.activeTab); }
    else if (m === "chronicle") { $("modal-title").textContent = "世家紀事冊 · 傳記匯出與輪迴底蘊"; setTabs(["紅塵溫存記憶", "全部世家履歷", "成就與結局圖鑑", "輪迴底蘊與電子書"]); bodyEl.innerHTML = renderChronicleTab(st, uiState.activeTab); bindChronicleFilters(); }
    else if (m === "settings") { $("modal-title").textContent = "設定、規則微調與本機存檔"; setTabs(["本機存檔與備份", "介面主題與規則微調"]); bodyEl.innerHTML = renderSettingsTab(st, uiState.activeTab); }
    else if (m === "overview") { $("modal-title").textContent = "世家總覽 · 快速入口"; setTabs([]); bodyEl.innerHTML = renderOverviewBody(st); }
    else if (m === "duel") { $("modal-title").textContent = st.activeDuel?.mode === "debate" ? "朝堂策論交鋒" : (st.activeDuel?.mode === "spar" ? "以武切磋 · 點到為止" : "沙場武道對決"); setTabs([]); bodyEl.innerHTML = renderDuelBody(st); }
  }

  // ==================== MODAL RENDERERS ====================

  function renderClanTab(st, tab) {
    const tier = GameEngine.getClanTier(st.resources.reputation);
    const nextTier = CLAN_TIERS.find(t => t.rank === tier.rank + 1);

    // Tab 0: Clan Overview (segmented into 3 clean sub-tabs)
    if (tab === 0) {
      const sub = uiState.subTabs?.clan0 || 0;
      const trend = GameEngine.getWorldTrend();
      const fStat = GameEngine.getFortuneStatus();
      const coh = GameEngine.getClanCohesionStatus(st);
      const fest = SEASONAL_FESTIVALS[st.date.month];
      const festDone = fest && st.festivalDoneMonth === (st.date.year * 100 + st.date.month);
      const eligibleTablets = (st.genealogy || []).filter(g => !g.alive && !g.expelled);
      const enshrinedList = eligibleTablets.filter(g => !!g.enshrined);
      const buriedList = eligibleTablets.filter(g => !!g.buried);
      const tabCap = GameEngine.getAncestralTabletCap(st);
      const tombs = st.clanTombs || [];
      const hasHallT = (st.mansion.ancestral_hall || 0) >= 1;
      const tr = st.clanTroupe || { formed: false, playsDone: 0, lastPlayStamp: 0 };
      const hasStage = (st.mansion.stage_hall || 0) >= 1;
      const stageLv2 = (st.mansion.stage_hall || 0) >= 2;
      const curSeasonStamp = st.date.year * 10 + Math.ceil(st.date.month / 3);
      const playDone = tr.lastPlayStamp === curSeasonStamp;
      const asmDone = st.clanAssemblyYear === st.date.year;
      const noHall = (st.mansion.main_hall || 0) < 1 && !hasHallT;
      const curStance = st.clanStance || "stance_open";
      const stanceLocked = st.stanceChangedMonth === (st.date.year * 100 + st.date.month);
      const p = st.player;
      const pAge = p.age || 18;
      const curDec = Math.floor(pAge / 10);
      const doneDec = p.lastLongevityBanquetDecade || 0;
      const canLongevity = pAge >= 30 && curDec > doneDec;
      const nextAge = pAge < 30 ? 30 : (canLongevity ? curDec * 10 : (curDec + 1) * 10);
      const friendlyCnt = GameEngine.getAccessiblePeerClans(st).filter(cl => (cl.relation || 0) >= 20).length;
      const estGift = Math.min(360, 180 + friendlyCnt * 25);
      const pendingTablets = eligibleTablets.length - enshrinedList.length;

      const headerBlock = `
        <div class="cg-banner cg-compact"><img src="${CG_BANNERS.ancestral}" alt="世家宗祠大殿" onclick="GameUI.openLightbox('${CG_BANNERS.ancestral}')" style="cursor:zoom-in;"><div class="cg-caption"><span>${esc(st.clanName)} · 第 ${tier.rank}/9 階「${tier.title}」</span><span>聲望 ${Math.floor(st.resources.reputation)}${nextTier ? ` / ${nextTier.repReq}` : "（已登絕頂）"}</span></div></div>
        <div class="kpi-strip">
          <div class="kpi-tile">
            <div class="kpi-label">家風凝聚</div>
            <div class="kpi-val ${coh.tier === "solid" ? "val-jade" : (coh.tier === "watch" ? "" : "val-crimson")}">${coh.score} / 100</div>
            <div class="kpi-sub">${esc(coh.label)}</div>
          </div>
          <div class="kpi-tile">
            <div class="kpi-label">義莊族庫</div>
            <div class="kpi-val">${Math.floor(st.clanTreasury || 0)} 兩</div>
            <div class="kpi-sub">滿2階／錢莊月息 3%</div>
          </div>
          <div class="kpi-tile">
            <div class="kpi-label">宗祠靈位與祖陵</div>
            <div class="kpi-val val-cyan">${enshrinedList.length}/${tabCap} 位 · ${tombs.length}/${ANCESTRAL_TOMBS.length} 陵</div>
            <div class="kpi-sub">歸葬立碑 ${buriedList.length} 位</div>
          </div>
          <div class="kpi-tile">
            <div class="kpi-label">傳世典籍與重器</div>
            <div class="kpi-val val-jade">${(st.clanClassics || []).length}/${CLAN_CLASSICS.length} 典 · ${(st.clanHeirlooms || []).length}/4 寶</div>
            <div class="kpi-sub">風水 Lv.${st.fengshui || 0}（月聲望 +${(st.fengshui || 0) * 2}）</div>
          </div>
        </div>
        ${renderSubTabBar("clan0", [
          { label: "治家與族庫", badge: fest && !festDone ? "佳節" : "" },
          { label: "宗祠與先靈", badge: pendingTablets > 0 ? `待奉${pendingTablets}` : "" },
          { label: "家訓、傳家與雅宴", badge: canLongevity ? "整壽" : "" }
        ])}
      `;

      if (sub === 0) {
        const ed = GameEngine.getImperialEdict(st);
        const curStipend = CLAN_STIPEND_POLICIES.find(x => x.id === (st.clanStipendPolicy || "stipend_frugal")) || CLAN_STIPEND_POLICIES[0];
        return `
          ${headerBlock}
          <div class="section-band ${coh.tier === "solid" ? "band-jade" : (coh.tier === "watch" ? "band-gold" : "band-crimson")}">
            <div class="section-band-head">
              <h4 class="section-band-title">家風凝聚與內宅秩序</h4>
              <div class="section-band-meta">
                <span class="pill ${coh.pillClass}">${esc(coh.label)}（${coh.score}/100）</span>
                ${coh.infightBlocked ? '<span class="pill pill-jade">內鬥鎖閉 · 闔府零內耗</span>' : (coh.tier === "solid" ? '<span class="pill pill-jade">嚴重內鬥已鎖閉</span>' : '<span class="pill pill-crimson">內耗風險浮現</span>')}
              </div>
            </div>
            <p class="section-desc" style="margin-bottom:6px;">${esc(coh.desc)}</p>
            <div style="font-size:12.5px; color:var(--text-sub);">核心指標：後宅和睦 ${Math.round(p.gauges.harmony || 0)} · 家主定力 ${Math.round(p.gauges.composure || 0)} · 清譽 ${Math.round(p.gauges.cleanRep || 0)}${coh.factors.length ? ` ｜ 影響因子：${coh.factors.map(f => esc(f)).join(" · ")}` : ""}</div>
          </div>

          <div class="grid-2" style="margin-bottom:14px;">
            <div class="section-band band-gold" style="margin-bottom:0;">
              <div class="section-band-head"><h4 class="section-band-title">宗族階級特權</h4><span class="pill pill-gold">第 ${tier.rank}/9 階</span></div>
              <p class="section-desc" style="margin-bottom:6px;">${tier.perk}</p>
              <p class="section-desc" style="margin-bottom:6px;">商鋪上限 ${tier.maxShops} · 農莊上限 ${tier.maxFarms} · 門客席位 ${GameEngine.getMaxRetainers()} · 風水 Lv.${st.fengshui || 0}</p>
              ${nextTier ? `<p style="margin:0; font-size:13px; color:var(--gold);">下一階「${nextTier.title}」需聲望 ${nextTier.repReq}：${nextTier.perk}</p>` : `<p style="margin:0; font-size:13px; color:var(--jade);">已達九階萬世帝族！</p>`}
              ${(st.gambleAddiction || 0) > 0 ? `<div style="margin-top:8px;"><button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || (st.mansion.ancestral_hall || 0) < 1 || st.player.stamina < 9 ? "disabled" : ""} onclick="GameEngine.cureGambleAddiction()">${st.player.abductedByNpcId ? "家主遭擄暫不可戒賭" : `宗祠跪香戒賭 (9體力 · 賭癮-9% · 現行 ${st.gambleAddiction}%)`}</button></div>` : ""}
            </div>
            <div class="section-band band-cyan" style="margin-bottom:0;">
              <div class="section-band-head"><h4 class="section-band-title">天道氣數、大勢與歲時佳節</h4><span class="pill ${fStat.pillClass}">${esc(fStat.label)} (${fStat.meter >= 0 ? "+" : ""}${fStat.meter})</span></div>
              <p class="section-desc" style="margin-bottom:5px;"><strong style="color:var(--gold-bright);">第 ${st.date.year} 年大勢 · ${esc(trend.name)}</strong>：${esc(trend.desc)}</p>
              <p class="section-desc" style="margin-bottom:8px;"><strong style="color:var(--cyan);">天子詔書 · ${esc(ed.name)}</strong> <span class="pill pill-gold" style="font-size:11px; padding:1px 6px;">${esc(ed.shortEffect)}</span></p>
              ${fest
                ? `<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; padding-top:6px; border-top:1px solid rgba(229,193,123,0.14);">
                     <span style="font-size:13px; color:var(--plum);">本月佳節：<strong>${esc(fest.name)}</strong>（${st.date.month}月${fest.day || 15}日自動觸發事件，亦可提前舉辦或邀親友把酒共遊）</span>
                     <div style="display:flex; gap:6px; flex-wrap:wrap;">
                       <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || festDone || st.resources.silver < fest.cost ? "disabled" : ""} onclick="GameEngine.celebrateFestival()">${st.player.abductedByNpcId ? "家主遭擄暫不可辦" : (festDone ? `今年已慶賀` : `舉辦 (${fest.cost}兩 · 聲望+${fest.rep})`)}</button>
                       <button class="btn btn-sm btn-plum" ${!!st.player.abductedByNpcId || st.festivalInviteMonth === (st.date.year * 100 + st.date.month) || !GameEngine.getFestivalInviteCandidates().length ? "disabled" : ""} onclick="GameUI.openFestivalInviteModal()">${st.player.abductedByNpcId ? "家主遭擄" : (st.festivalInviteMonth === (st.date.year * 100 + st.date.month) ? "本月已邀人同遊" : "邀友共遊／把酒")}</button>
                     </div>
                   </div>`
                : `<div style="font-size:12.5px; color:var(--text-sub);">歲時佳節於正月十五上元、三月十八清明、五月初五端午、八月十五中秋與十二月廿八除夕自動觸發。</div>`}
            </div>
          </div>

          <div class="section-band band-gold">
            <div class="section-band-head">
              <h4 class="section-band-title">宗族義莊族庫與分紅章程</h4>
              <span class="pill pill-gold">現存 ${Math.floor(st.clanTreasury || 0)} 兩</span>
            </div>
            <p class="section-desc">存入義莊族庫可避過亂世夜劫；達 2 階「寒門立戶」或自營「通匯錢莊」後，每月自動孳息 3%（上限 600～1000 兩/月）。</p>
            <div style="display:flex; gap:7px; flex-wrap:wrap; margin-bottom:10px;">
              <button class="btn btn-sm btn-primary" ${st.resources.silver < 100 ? "disabled" : ""} onclick="GameEngine.depositTreasury(100)">存入 100</button>
              <button class="btn btn-sm btn-primary" ${st.resources.silver < 500 ? "disabled" : ""} onclick="GameEngine.depositTreasury(500)">存入 500</button>
              <button class="btn btn-sm btn-jade" ${(st.clanTreasury || 0) < 100 ? "disabled" : ""} onclick="GameEngine.withdrawTreasury(100)">支取 100</button>
              <button class="btn btn-sm btn-jade" ${(st.clanTreasury || 0) < 1 ? "disabled" : ""} onclick="GameEngine.withdrawTreasury(${Math.floor(st.clanTreasury || 0)})">全額支取</button>
            </div>
            <div style="padding-top:9px; border-top:1px solid rgba(229,193,123,0.16);">
              <div style="font-size:12.5px; color:var(--gold); font-weight:700; margin-bottom:6px;">義莊章程（本銀 ≥ 300 兩可啟用分紅惠族）：</div>
              <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:6px;">
                ${CLAN_STIPEND_POLICIES.map(sp => {
                  const isAct = (st.clanStipendPolicy || "stipend_frugal") === sp.id;
                  const canAfford = (st.clanTreasury || 0) >= sp.reqTreasury;
                  return `<button class="btn btn-sm ${isAct ? "btn-gold active" : ""}" ${isAct || !canAfford ? "disabled" : ""} title="${esc(sp.desc)}" onclick="GameEngine.setClanStipendPolicy('${sp.id}')">${esc(sp.name.split(" · ")[0])}${isAct ? " (現行)" : ""}</button>`;
                }).join("")}
              </div>
              <div style="font-size:12.5px; color:var(--text-sub);">${esc(curStipend.desc)}</div>
            </div>
          </div>

          <div class="section-band band-jade">
            <div class="section-band-head">
              <h4 class="section-band-title">年度宗族大議 · 家主親批族務</h4>
              <span class="pill ${asmDone ? "pill-jade" : "pill-gold"}">${asmDone ? "本年族會已畢" : "每年限一次 · 50兩 · 7體力"}</span>
            </div>
            <p class="section-desc">每年親自主持合族大會，擇一議題統籌興學、查帳、聯歡或備荒${noHall ? ` <span style="color:var(--crimson);">（須先修復正房主宅或世家宗祠 Lv.1）</span>` : ""}。</p>
            <div class="grid-2">
              ${CLAN_ASSEMBLY_AGENDAS.map(ag => `
                <div class="sub-card" style="margin:0;">
                  <h4 style="font-size:14px; margin:0 0 4px;">${esc(ag.name)}</h4>
                  <p style="font-size:12.5px; margin:0 0 8px;">${esc(ag.desc)}</p>
                  <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || asmDone || noHall || st.resources.silver < 50 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.holdAnnualClanAssembly('${ag.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可辦" : (noHall ? "需正房或宗祠 Lv.1" : (asmDone ? "本年已召開" : "召開族會 (50兩 · 7體力)"))}</button>
                </div>
              `).join("")}
            </div>
          </div>

          <div class="section-band band-gold">
            <div class="section-band-head">
              <h4 class="section-band-title">亂世門庭戒備方略</h4>
              <span class="pill ${stanceLocked ? "pill-jade" : "pill-cyan"}">${stanceLocked ? "本月已調整" : "每月限更易一次"}</span>
            </div>
            <div class="grid-3">
              ${CLAN_STANCES.map(sc => {
                const isAct = curStance === sc.id;
                return `<div class="sub-card" style="margin:0; ${isAct ? "border-color:var(--gold-bright);" : ""}"><h4>${esc(sc.name)} ${isAct ? '<span class="pill pill-gold">現行</span>' : ""}</h4><p style="font-size:12.5px;">${esc(sc.desc)}</p>${!isAct ? `<button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId || stanceLocked ? "disabled" : ""} onclick="GameEngine.setClanStance('${sc.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可改" : (stanceLocked ? "本月已更動" : "改行此方略")}</button>` : ""}</div>`;
              }).join("")}
            </div>
          </div>
        `;
      }

      if (sub === 1) {
        const tabMonthRep = Math.min(9, enshrinedList.length);
        const buryMonthRep = Math.min(9, buriedList.length);
        return `
          ${headerBlock}
          <div class="section-band band-gold">
            <div class="section-band-head">
              <h4 class="section-band-title">宗祠歲祭 · 告慰先靈</h4>
              <span class="pill ${st.sacrificeDoneYear === st.date.year ? "pill-jade" : "pill-gold"}">${st.sacrificeDoneYear === st.date.year ? "本年祭禮已畢" : "每年限一次 · 需宗祠 Lv.1"}</span>
            </div>
            <p class="section-desc">每年於世家宗祠備辦祭品告慰先靈，凝聚全族向心力與氣運；「三牲花雕宗祠大祭」更能庇蔭全體在世子嗣才學進益並調和天道氣數。</p>
            <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
              <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || !hasHallT || st.sacrificeDoneYear === st.date.year || st.resources.silver < 35 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.holdAncestralSacrifice('simple')">簡樸香燭祭祖 (35兩 · 體力7 · 聲望+6起 · 和睦+6)</button>
              <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || !hasHallT || st.sacrificeDoneYear === st.date.year || st.resources.silver < 120 || st.player.stamina < 8 ? "disabled" : ""} onclick="GameEngine.holdAncestralSacrifice('grand')">三牲花雕宗祠大祭 (120兩 · 體力8 · 聲望+8起 · 幸運+2 · 庇蔭子嗣)</button>
              ${!hasHallT ? `<span style="font-size:13px; color:var(--crimson);">須先於「府邸」修復世家宗祠 Lv.1</span>` : ""}
            </div>
          </div>

          <div class="section-band band-gold">
            <div class="section-band-head">
              <h4 class="section-band-title">宗祠靈位閣與先人治喪歸葬</h4>
              <div class="section-band-meta">
                <span class="pill ${enshrinedList.length > 0 ? "pill-gold" : ""}">靈位 ${enshrinedList.length}/${tabCap} · 月聲望 +${tabMonthRep}</span>
                <span class="pill ${buriedList.length > 0 ? "pill-jade" : ""}">立碑 ${buriedList.length} 位 · 月聲望 +${buryMonthRep}</span>
              </div>
            </div>
            <p class="section-desc">為故去先祖與辭世族人精刻檀木靈位入祠供奉（前 9 座每座永增月聲望 +1），並可操辦治喪歸葬與墓誌刻碑大典（收賻儀、增清譽，前 9 座每座永享月聲望 +1 與歲祭庇蔭）。</p>
            ${eligibleTablets.length
              ? `<div class="grid-2" style="max-height:460px; overflow-y:auto; padding-right:4px;">${eligibleTablets.slice().reverse().map(g => `
                  <div class="sub-card" style="margin:0; padding:10px 12px; ${g.enshrined && g.buried ? "border-color:var(--gold-bright);" : ""}">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                      <strong style="font-size:14.5px;">${esc(g.name)}</strong>
                      <div style="display:flex; gap:4px;">
                        <span class="pill ${g.enshrined ? "pill-gold" : "pill-crimson"}">${g.enshrined ? "靈位入祠" : `第${g.generation}代`}</span>
                        ${g.buried ? '<span class="pill pill-jade">已歸葬立碑</span>' : ""}
                      </div>
                    </div>
                    <div style="font-size:12px; color:var(--text-sub); margin-bottom:8px;">${esc(g.status)}</div>
                    <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center; margin-bottom:${g.buried ? "4px" : "8px"};">
                      ${g.enshrined
                        ? `<span style="font-size:12px; color:var(--jade);">香火長明 · 月聲望 +1 · 歲祭 +1</span>`
                        : `<button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || !hasHallT || enshrinedList.length >= tabCap || st.resources.silver < 30 || st.player.stamina < 5 ? "disabled" : ""} onclick="GameEngine.enshrineAncestralTablet('${g.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可辦" : (!hasHallT ? "需世家宗祠 Lv.1" : (enshrinedList.length >= tabCap ? "龕位已滿" : "製牌供奉 (30兩 · 5體力)"))}</button>`}
                    </div>
                    ${g.buried
                      ? `<div style="font-size:12px; color:var(--gold-bright);">已依「${esc(FUNERAL_TIERS.find(t => t.id === g.funeralTier)?.name || "宗族禮制")}」扶柩歸塋刻碑 · 月聲望 +1</div>`
                      : `<div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center; padding-top:6px; border-top:1px solid rgba(255,255,255,0.08);">
                          <select id="funeral-tier-${g.id}" class="ledger-select" style="flex:1; min-width:155px; font-size:12px;">
                            ${FUNERAL_TIERS.map(ft => `<option value="${ft.id}" ${ft.id === "fun_grand" ? "selected" : ""}>${esc(ft.name)}（${ft.cost}兩 · 賻儀${ft.condolenceMin}-${ft.condolenceMax}兩）</option>`).join("")}
                          </select>
                          <button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.holdAncestralFuneral('${g.id}', document.getElementById('funeral-tier-${g.id}')?.value || 'fun_grand')">${st.player.abductedByNpcId ? "家主遭擄暫不可辦" : "操辦治喪歸葬"}</button>
                        </div>`}
                  </div>
                `).join("")}</div>`
              : `<p style="margin:0; font-size:13px; color:var(--text-sub);">目前尚無待供奉或待歸葬之先人。</p>`}
          </div>

          <div class="section-band band-jade">
            <div class="section-band-head">
              <h4 class="section-band-title">松柏祖陵與神道碑林</h4>
              <span class="pill pill-gold">已修竣 ${tombs.length}/${ANCESTRAL_TOMBS.length} · 跨代永存</span>
            </div>
            <div class="cg-banner cg-compact"><img src="${CG_BANNERS.ancestral_tomb}" alt="世家松柏祖陵墓園" onclick="GameUI.openLightbox('${CG_BANNERS.ancestral_tomb}')" style="cursor:zoom-in;"><div class="cg-caption"><span>${esc(st.clanName)} · 松柏祖陵與神道碑林</span><span>歸葬先人 ${buriedList.length} 位</span></div></div>
            <p class="section-desc">修築神道碑林、松柏祖陵與功德牌位閣，世代庇蔭全族聲望、科舉、孕脈安胎與沙場軍心${!hasHallT ? ` <span style="color:var(--crimson);">（須先修復世家宗祠 Lv.1）</span>` : ""}。</p>
            <div class="grid-2">
              ${ANCESTRAL_TOMBS.map(tb => {
                const built = tombs.includes(tb.id);
                return `
                  <div class="sub-card" style="margin:0; ${built ? "border-color:var(--gold-bright);" : ""}">
                    <h4 style="font-size:14.5px; margin:0 0 5px;">${esc(tb.name)} ${built ? '<span class="pill pill-jade">已修竣承蔭</span>' : ""}</h4>
                    <p style="font-size:12.5px; margin:0 0 8px;">${esc(tb.desc)}</p>
                    ${built ? `<span style="font-size:12.5px; color:var(--gold-bright);">世代永鎮祖塋，庇蔭已生效</span>` : `<button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || !hasHallT || st.resources.silver < tb.cost || st.player.stamina < tb.stamina ? "disabled" : ""} onclick="GameEngine.buildAncestralTomb('${tb.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可修" : (hasHallT ? `修繕興建 (${tb.cost}兩 · ${tb.stamina}體力)` : "需世家宗祠 Lv.1")}</button>`}
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        `;
      }

      // Sub 2: Doctrines, Heirlooms, Banquets & Opera Troupe
      return `
        ${headerBlock}
        <div class="grid-2" style="margin-bottom:14px;">
          <div class="section-band band-plum" style="margin-bottom:0;">
            <div class="section-band-head">
              <h4 class="section-band-title">舉辦世家雅宴</h4>
              <span class="pill ${st.banquetDoneThisMonth ? "pill-jade" : "pill-gold"}">${st.clanTroupe?.formed ? "150兩 · 梨園省30兩" : "180兩 · 需戲台Lv.1"}</span>
            </div>
            <p class="section-desc">每月限辦一次，邀請各郡名士公子赴府賞戲品茗，擴展人脈並提升聲望與後宅和睦${st.clanTroupe?.formed ? "（私家梨園登台：聲望額外 +2、和睦 +1）" : ""}。</p>
            <div style="display:flex; gap:7px; flex-wrap:wrap;">
              <button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId || st.banquetDoneThisMonth || !hasStage || st.resources.silver < (st.clanTroupe?.formed ? 150 : 180) ? "disabled" : ""} onclick="GameEngine.hostClanBanquet('春宵賞燈宴')">辦賞燈宴</button>
              <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || st.banquetDoneThisMonth || !hasStage || st.resources.silver < (st.clanTroupe?.formed ? 150 : 180) ? "disabled" : ""} onclick="GameEngine.hostClanBanquet('竹林吟詩宴')">辦竹林詩宴</button>
              <button class="btn btn-sm btn-plum" ${!!st.player.abductedByNpcId || st.banquetDoneThisMonth || !hasStage || st.resources.silver < (st.clanTroupe?.formed ? 150 : 180) ? "disabled" : ""} onclick="GameEngine.hostClanBanquet('秋日賞菊宴')">辦賞菊雅宴</button>
            </div>
          </div>
          <div class="section-band band-gold" style="margin-bottom:0;">
            <div class="section-band-head">
              <h4 class="section-band-title">宗族整壽賀壽大典</h4>
              <span class="pill ${canLongevity ? "pill-gold" : "pill-cyan"}">${canLongevity ? `可設 ${curDec * 10} 歲整壽` : `下屆：${nextAge} 歲（現 ${pAge} 歲）`}</span>
            </div>
            <p class="section-desc">每逢十載整壽於宗祠大開中門設宴受賀（120 兩 · 8 體力）：實收壽禮約 <strong>+${estGift} 兩</strong>，闔府好感與友好世家關係 +7、聲望 +7、和睦 +7（累計大禮 ${st.grandRitesDone || 0} 次）。</p>
            <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || !canLongevity || st.resources.silver < 120 || p.stamina < 8 ? "disabled" : ""} onclick="GameEngine.holdLongevityBanquet()">${st.player.abductedByNpcId ? "家主遭擄暫不可辦" : (canLongevity ? `大開 ${curDec * 10} 歲整壽賀典 (120兩 · 8體力)` : (pAge < 30 ? `尚須年滿 30 歲（差 ${30 - pAge} 年）` : `已賀 ${curDec * 10} 歲大壽 · 待 ${nextAge} 歲再啟`))}</button>
          </div>
        </div>

        <div class="section-band band-plum">
          <div class="section-band-head">
            <h4 class="section-band-title">世家私家梨園戲班 · 四大傳世話本</h4>
            <div class="section-band-meta">
              ${tr.formed ? `<span class="pill pill-gold">戲班已立${stageLv2 ? " · 戲台Lv.2+20%" : ""} · 累計 ${tr.playsDone || 0} 場</span>` : '<span class="pill">需戲台花廳 Lv.1</span>'}
              ${tr.formed ? `<span class="pill ${playDone ? "pill-jade" : "pill-plum"}">${playDone ? "本季已開戲" : "本季可演 1 場"}</span>` : ""}
            </div>
          </div>
          <div class="cg-banner cg-compact"><img src="${CG_BANNERS.opera_playhouse}" alt="城中戲園與私家梨園戲台" onclick="GameUI.openLightbox('${CG_BANNERS.opera_playhouse}')" style="cursor:zoom-in;"><div class="cg-caption"><span>丹桂戲樓 · 世家梨園大戲台</span><span>水袖絲竹 · 雅俗共賞</span></div></div>
          ${!tr.formed
            ? `<p class="section-desc">招募名角樂師組建私家戲班：每季可擇四大經典話本開戲賺銀博望，舉辦世家雅宴永久省費 30 兩並獲額外聲望 +2、和睦 +1。</p>
               <button class="btn btn-sm btn-plum" ${!!st.player.abductedByNpcId || !hasStage || st.resources.silver < 240 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.foundClanTroupe()">${st.player.abductedByNpcId ? "家主遭擄暫不可立班" : (hasStage ? "組建私家梨園戲班 (240兩 · 7體力 · 聲望+7 · 藝才+2)" : "須先修復府邸「戲台花廳 Lv.1」")}</button>`
            : `<div class="grid-2">${CLAN_OPERA_SCRIPTS.map(sc => `
                <div class="sub-card" style="margin:0; padding:10px 12px;">
                  <h4 style="font-size:14px; margin:0 0 4px;">${esc(sc.name)} <span class="pill pill-gold">${sc.cost}兩 · 7體力</span></h4>
                  <p style="font-size:12.5px; margin:0 0 8px;">${esc(sc.desc)}</p>
                  <button class="btn btn-sm btn-plum" ${!!st.player.abductedByNpcId || !hasStage || playDone || st.resources.silver < sc.cost || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.performClanOpera('${sc.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可演" : (playDone ? "本季戲台已畢" : "登台開戲演出")}</button>
                </div>
              `).join("")}</div>`}
        </div>

        <div class="section-band band-gold">
          <div class="section-band-head">
            <h4 class="section-band-title">祖祠開山家訓</h4>
            <span class="pill pill-gold">${st.doctrineId ? "已刻碑立訓" : "擇一立碑 · 世代永享"}</span>
          </div>
          <div class="grid-3">
            ${CLAN_DOCTRINES.map(d => `<div class="sub-card" style="margin:0; ${st.doctrineId === d.id ? "border-color:var(--gold-bright);" : ""}"><h4>${d.name} ${st.doctrineId === d.id ? '<span class="pill pill-gold">已立碑</span>' : ""}</h4><p style="font-size:12.5px;">${d.desc}</p>${!st.doctrineId ? `<button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.setClanDoctrine('${d.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可立訓" : "刻碑立訓"}</button>` : ""}</div>`).join("")}
          </div>
        </div>

        <div class="section-band band-jade">
          <div class="section-band-head">
            <h4 class="section-band-title">鎮族家學典籍與傳家寶庫</h4>
            <span class="pill pill-jade">典籍 ${(st.clanClassics || []).length}/${CLAN_CLASSICS.length} · 重器 ${(st.clanHeirlooms || []).length}/4</span>
          </div>
          <div class="section-group-label">鎮族家學典籍（家主對應才學達 80 可著書立說，世代永傳）</div>
          <div class="grid-3" style="margin-bottom:12px;">
            ${CLAN_CLASSICS.map(cl => {
              const done = (st.clanClassics || []).find(x => x.id === cl.id);
              const curVal = st.player.stats[cl.stat] || 0;
              const hasClassicHall = (st.mansion.ancestral_hall || 0) >= 1 || (st.mansion.school || 0) >= 1 || (st.mansion.library || 0) >= 1;
              return `<div class="sub-card" style="margin:0; ${done ? "border-color:var(--jade);" : ""}"><h4>${cl.name} ${done ? '<span class="pill pill-jade">永鎮書閣</span>' : `<span class="pill">需${cl.statLabel}≥80</span>`}</h4><p style="font-size:12.5px;">${cl.desc}</p>${done ? `<p style="font-size:12.5px; color:var(--gold-bright); margin:0;">第 ${done.authorGen} 代家主「${esc(done.authorName)}」著（第 ${done.year} 年）</p>` : `<button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId || !hasClassicHall || curVal < 80 || st.resources.silver < cl.cost || st.player.stamina < 9 ? "disabled" : ""} onclick="GameEngine.composeClanClassic('${cl.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可著書" : (!hasClassicHall ? "需修復宗祠／私塾／藏書樓" : (curVal < 80 ? `${cl.statLabel}尚差 ${80 - curVal}` : `著書立說 (${cl.cost}兩 · 9體力)`))}</button>`}</div>`;
            }).join("")}
          </div>
          <div class="section-group-label">鎮族傳家寶庫（需世家宗祠 Lv.2 · 傳位世代永繼）</div>
          <div class="grid-2">
            ${CLAN_HEIRLOOMS.map(hl => {
              const owned = (st.clanHeirlooms || []).includes(hl.id);
              const hallOk = (st.mansion.ancestral_hall || 0) >= 2;
              const reqMet = (hl.id === "hl_jade_seal" && st.resources.reputation >= 500)
                || (hl.id === "hl_inkstone" && (st.player.stats.lit >= 70 || (st.mansion.library || 0) >= 2))
                || (hl.id === "hl_abacus" && (st.player.stats.com >= 70 || st.shops.length >= 2))
                || (hl.id === "hl_blade" && (st.player.stats.mar >= 70 || (st.fief.troops || 0) >= 100));
              return `<div class="sub-card" style="margin:0; ${owned ? "border-color:var(--gold-bright);" : ""}"><h4>${esc(hl.name)} ${owned ? '<span class="pill pill-gold">永鎮宗祠</span>' : `<span class="pill ${reqMet ? "pill-jade" : ""}">${esc(hl.reqText)}</span>`}</h4><p style="font-size:12.5px;">${esc(hl.desc)}</p>${owned ? `<p style="font-size:12.5px; color:var(--jade); margin:0;">鎮族重器已供奉於宗祠寶庫，歷代家主永久蒙蔭。</p>` : `<button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || !hallOk || !reqMet || st.resources.silver < hl.cost || st.player.stamina < 9 ? "disabled" : ""} onclick="GameEngine.forgeClanHeirloom('${hl.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可鍛造" : (!hallOk ? "須先擴建宗祠至 Lv.2" : (!reqMet ? `尚待：${esc(hl.reqText)}` : `鍛造收錄 (${hl.cost}兩 · 9體力)`))}</button>`}</div>`;
            }).join("")}
          </div>
        </div>
      `;
    }

    // Tab 1: Genealogy Tree & Epitaphs / Cadet Houses (2 clean sub-tabs)
    if (tab === 1) {
      const sub1 = uiState.subTabs?.clan1 || 0;
      const gens = [...new Set(st.genealogy.map(g => g.generation))].sort((a, b) => a - b);
      const p = st.player;
      const pastHeads = Array.isArray(st.pastHeads) ? st.pastHeads : [];
      const curSpouses = st.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort)).map(n => `${n.relation}·${n.name}`);
      const aliveGeneCount = st.genealogy.filter(g => g.alive).length;
      const tabletCount = st.genealogy.filter(g => !g.alive && !g.expelled).length;
      const enshrinedGeneCount = st.genealogy.filter(g => !g.alive && !g.expelled && !!g.enshrined).length;
      const legitCount = st.children.filter(c => c.alive && !c.expelled && ["嫡子", "記名嫡子", "過繼嫡嗣"].includes(c.birthStatus || "嫡子")).length;
      const branchOutCount = st.children.filter(c => c.alive && !c.expelled && !!c.spouseName).length;
      const cadets = st.cadetHouses || [];
      const curPoem = st.clanGenerationPoem || "";
      const poemChars = curPoem ? Array.from(curPoem) : [];

      const topBar1 = `
        <div class="kpi-strip">
          <div class="kpi-tile"><div class="kpi-label">載譜世代</div><div class="kpi-val">第 ${Math.max(1, st.generation || 1)} 代 · ${st.genealogy.length} 人</div><div class="kpi-sub">${st.generation >= 10 ? "百年十代門閥" : "在世 " + aliveGeneCount + " 人"}</div></div>
          <div class="kpi-tile"><div class="kpi-label">嫡脈與聯姻</div><div class="kpi-val val-jade">嫡脈 ${legitCount} · 聯姻 ${branchOutCount} 房</div><div class="kpi-sub">同姓別房 ${cadets.length}/${CADET_HOUSE_CONFIG.maxHouses}</div></div>
          <div class="kpi-tile"><div class="kpi-label">先人靈位</div><div class="kpi-val val-crimson">${enshrinedGeneCount} / ${tabletCount} 入祠</div><div class="kpi-sub">御匾 ${(st.clanPlaques || []).length}/6 · 祖陵 ${(st.clanTombs || []).length}/4</div></div>
          <div class="kpi-tile"><div class="kpi-label">玉牒字輩詩</div><div class="kpi-val val-cyan">${curPoem ? `${poemChars.length} 代已刻定` : "尚未刻定"}</div><div class="kpi-sub">${curPoem ? esc(poemChars.slice(0, 6).join("·")) + (poemChars.length > 6 ? "…" : "") : "首度刻定免費"}</div></div>
        </div>
        ${renderSubTabBar("clan1", [
          { label: "全世代族譜樹", badge: `${gens.length}代` },
          { label: "功績碑、字輩與別房", badge: cadets.length ? `${cadets.length}房` : "" }
        ])}
      `;

      if (sub1 === 0) {
        const gf = uiState.geneFilter || "all";
        const maxGen = gens.length ? gens[gens.length - 1] : 1;
        const headIdSet = new Set([p.id, ...(st.pastHeads || []).map(h => (st.genealogy.find(g => g.generation === h.generation && g.name === h.name) || {}).id)].filter(Boolean));
        const displayGens = gf === "recent5" ? gens.filter(g => g === 0 || g >= maxGen - 4) : gens;
        return `
          ${topBar1}
          <div class="action-strip">
            <span style="font-size:13px; color:var(--text-sub);">金框：家主／嫡脈 ｜ 青框：庶出 ｜ 藍框：分家別房 ｜ 紫框：外室 ｜ 赤框：牌位</span>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button class="btn btn-sm ${gf === "all" ? "btn-gold active" : ""}" onclick="GameUI.setGeneFilter('all')">全部世代 (${gens.length}代)</button>
              <button class="btn btn-sm ${gf === "recent5" ? "btn-gold active" : ""}" onclick="GameUI.setGeneFilter('recent5')">近五代焦點</button>
              <button class="btn btn-sm ${gf === "heads" ? "btn-gold active" : ""}" onclick="GameUI.setGeneFilter('heads')">歷代家主主軸</button>
            </div>
          </div>
          ${displayGens.map((gen, gIdx) => {
            const rawMembers = st.genealogy.filter(g => g.generation === gen);
            const members = gf === "heads" ? rawMembers.filter(m => gen === 0 || headIdSet.has(m.id) || m.id === st.heirId || (m.status || "").includes("家主")) : rawMembers;
            if (!members.length) return "";
            const gChar = gen >= 1 ? GameEngine.getGenerationChar(gen, st) : "";
            const connector = gIdx > 0 ? `<div style="text-align:center; color:var(--gold); font-size:12.5px; letter-spacing:3px; margin:4px 0 8px; opacity:0.85;">│<br>▼ 血脈承續 · 第 ${gen} 代${gChar ? `「${esc(gChar)}」字輩` : ""} ▼</div>` : "";
            return `${connector}<div class="gene-gen-row" style="padding:10px 12px; border-radius:10px; border:1px solid rgba(229,193,123,0.22); background:rgba(12,15,24,0.55); margin-bottom:8px;"><div class="gene-gen-title" style="margin-bottom:8px;">${gen === 0 ? "第 0 代 · 罹難先祖（宗祠牌位）" : `第 ${gen} 代血脈族人${gChar ? ` · 「${esc(gChar)}」字輩` : ""}（共 ${members.length} 人）`}</div><div class="grid-3">${members.map(m => {
              const isCurHead = m.id === p.id;
              const isHeirNode = m.id === st.heirId && m.alive;
              const isCadet = !!m.splitOut;
              const bs = m.birthStatus || (m.generation > 0 ? "嫡子" : "");
              const isLegitNode = ["嫡子", "記名嫡子", "過繼嫡嗣"].includes(bs);
              const cardStyle = !m.alive
                ? "border-color:rgba(210,85,95,0.45); background:rgba(32,15,20,0.55);"
                : (isCadet
                  ? "border-color:rgba(124,198,235,0.55); background:rgba(14,22,34,0.72);"
                  : (isCurHead || isHeirNode || isLegitNode
                    ? "border-color:rgba(229,193,123,0.48); background:rgba(24,20,15,0.68);"
                    : (bs === "庶子"
                      ? "border-color:rgba(79,168,130,0.45); background:rgba(15,24,22,0.68);"
                      : "border-color:rgba(216,133,172,0.48); background:rgba(24,16,24,0.68);")));
              const bsPillCls = isLegitNode ? "pill-gold" : (bs === "庶子" ? "pill-jade" : "pill-plum");
              return `<div class="sub-card" style="${cardStyle}"><h4>${esc(m.name)} <span class="pill ${m.alive ? "pill-jade" : "pill-crimson"}">${m.role}</span>${!m.alive ? (m.expelled ? ' <span class="pill">除名除籍</span>' : (m.enshrined ? ' <span class="pill pill-gold">已供奉靈位</span>' : ' <span class="pill pill-crimson">待製靈位</span>')) : ""}${isCurHead ? ' <span class="pill pill-gold">現任家主</span>' : (isHeirNode ? ' <span class="pill pill-gold">世子</span>' : "")}${isCadet ? ' <span class="pill pill-cyan">分家別房主</span>' : ""}${m.alive && bs && !isCurHead && !isCadet ? ` <span class="pill ${bsPillCls}">${esc(bs)}</span>` : ""}</h4><p style="margin:4px 0;">${esc(m.status)}</p><p style="font-size:13px; margin:4px 0;">功名官職：${esc(m.officialTitle || "無")}</p>${m.fatherName ? `<p style="font-size:13px; color:var(--plum); margin:4px 0 0;">生父：${esc(m.fatherName)} · 懷胎孕育：${esc(m.carrierName)}</p>` : ""}</div>`;
            }).join("")}</div></div>`;
          }).join("")}
        `;
      }

      return `
        ${topBar1}
        <div class="section-band band-gold">
          <div class="section-band-head">
            <h4 class="section-band-title">歷代家主功績碑 · 世家堂號銘誌</h4>
            <span class="pill pill-gold">第 ${st.generation} 代：${esc(p.name)}${p.epitaph ? ` · ${esc(p.epitaph)}` : ""}</span>
          </div>
          <p class="section-desc">在位第 ${st.reignStartYear || 1}–${st.date.year} 年 ｜ 官階：${p.retiredOfficial ? `${esc(p.retiredOfficial.honorTitle)}（原${esc(p.retiredOfficial.title)}）` : OFFICIAL_RANKS[p.officialRank || 0]?.title} ｜ 爵位：${NOBILITY_TITLES[p.nobilityRank || 0]?.title} ｜ 血仇：${st.revenge.resolved ? "已雪" : `查案 ${st.revenge.clues}/15`}${curSpouses.length ? ` ｜ 正側室：${esc(curSpouses.join("、"))}` : ""}</p>
          ${!p.epitaph
            ? `<div style="display:flex; gap:7px; flex-wrap:wrap; align-items:center;">
                <span style="font-size:13px; color:var(--text-sub);">擇定本代銘誌（需宗祠 Lv.1 · 30兩 · 5體力）：</span>
                ${HEAD_EPITHETS.map(ep => `<button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || (st.mansion.ancestral_hall || 0) < 1 ? "disabled" : ""} title="${esc(ep.desc)}" onclick="GameEngine.inscribeHeadEpitaph('${ep.id}')">刻銘「${ep.name}」</button>`).join("")}
               </div>`
            : `<p style="margin:0; font-size:13px; color:var(--jade);">本代功績銘誌「${esc(p.epitaph)}」已鐫刻宗祠石碑，待傳位後永載歷代功績錄。</p>`}
          ${pastHeads.length ? `
            <div class="grid-2" style="margin-top:10px; max-height:280px; overflow-y:auto; padding-right:4px;">
              ${pastHeads.map(h => `
                <div class="sub-card" style="margin:0;">
                  <h4>第 ${h.generation} 代 · ${esc(h.name)} <span class="pill pill-gold">${esc(h.epitaph)}</span></h4>
                  <p style="margin:0; font-size:12.5px;">在位第 ${h.reignStart}–${h.reignEnd} 年（${h.ageAtEnd}歲） · 官至${esc(h.officialTitle)} · ${esc(h.nobilityTitle)} · 「${esc(h.clanTierTitle)}」${h.spouseNames && h.spouseNames.length ? ` · 配偶：${esc(h.spouseNames.join("、"))}` : ""}${h.revengeDone ? " · 昭雪滅門血仇" : ""}</p>
                </div>
              `).join("")}
            </div>` : ""}
        </div>

        <div class="section-band band-gold">
          <div class="section-band-head">
            <h4 class="section-band-title">宗族玉牒字輩詩（支援十六至二十代長遠傳承 · 永久凝聚 +4）</h4>
            ${curPoem ? `<span class="pill pill-gold">現行（${poemChars.length}代）：${esc(poemChars.join(" · "))}</span>` : '<span class="pill pill-jade">首度刻定免費 · 聲望 +8 · 清譽 +6</span>'}
          </div>
          <p class="section-desc">訂立 4 至 20 字不重複宗族字輩詩（重刻改訂需 60 兩），滿十代以上亦能輩分分明不紊，族譜樹與傳記電子書皆自動標註「某字輩」尊序。</p>
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
            ${CLAN_GENERATION_POEMS.map(pm => `<button class="btn btn-sm ${curPoem === pm.chars ? "btn-gold active" : "btn-primary"}" ${!!st.player.abductedByNpcId || curPoem === pm.chars || (curPoem && st.resources.silver < 60) ? "disabled" : ""} title="${esc(pm.desc)}" onclick="GameEngine.setClanGenerationPoem('${pm.chars}')">${esc(pm.name)}（16字）</button>`).join("")}
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <input id="clan-poem-input" type="text" maxlength="20" placeholder="自訂 4–20 字不重複字輩詩（如：承景宣明德澤昭遠崇禮興仁萬世昌榮）" value="${esc(curPoem)}" style="flex:1; min-width:220px; background:rgba(8,11,18,0.88); border:1px solid var(--border-gold); color:var(--text-main); padding:6px 10px; border-radius:7px; font-size:13.5px;">
            <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || (curPoem && st.resources.silver < 60) ? "disabled" : ""} onclick="GameEngine.setClanGenerationPoem(document.getElementById('clan-poem-input')?.value)">${st.player.abductedByNpcId ? "家主遭擄暫不可刻" : (curPoem ? "重刻玉牒字輩 (60兩)" : "刻定字輩入玉牒 (免費)")}</button>
          </div>
        </div>

        <div class="section-band band-cyan">
          <div class="section-band-head">
            <h4 class="section-band-title">同姓聯宗別房 · 分家析產外援</h4>
            <span class="pill ${cadets.length ? "pill-jade" : "pill-cyan"}">已立 ${cadets.length}/${CADET_HOUSE_CONFIG.maxHouses} 房 · 月聲望 +${cadets.length * CADET_HOUSE_CONFIG.monthlyRepPerHouse}</span>
          </div>
          ${cadets.length ? `
            <div class="grid-2">
              ${cadets.map(h => {
                const aidDone = h.lastAidYear === st.date.year;
                const curBrGen = h.currentGen || h.generation || 1;
                const curBrHead = h.currentHeadName || h.founderName;
                return `<div class="sub-card" style="margin:0;">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px; flex-wrap:wrap;">
                    <strong>${esc(h.houseName)}</strong>
                    <span class="pill pill-cyan">實力 ${h.power} · 情誼 ${h.affinity}</span>
                  </div>
                  <p style="font-size:12.5px; margin:0 0 8px;">始祖：第 ${h.generation} 代 ${esc(h.founderName)}${h.founderAlive === false ? "（已歸道）" : ""} ｜ 現任第 ${curBrGen} 代房主：${esc(curBrHead)}（坐鎮${esc(h.prefName)}）</p>
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || aidDone ? "disabled" : ""} onclick="GameEngine.callCadetHouseAid('${h.id}','silver')">${st.player.abductedByNpcId ? "家主遭擄暫不可召" : (aidDone ? "本年已援" : "召請歲敬 (+115+兩)")}</button>
                    <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || aidDone ? "disabled" : ""} onclick="GameEngine.callCadetHouseAid('${h.id}','grain')">${st.player.abductedByNpcId ? "家主遭擄暫不可召" : (aidDone ? "本年已援" : "別房運糧 (+28+擔)")}</button>
                    <button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId || aidDone ? "disabled" : ""} onclick="GameEngine.callCadetHouseAid('${h.id}','court')">${st.player.abductedByNpcId ? "家主遭擄暫不可召" : (aidDone ? "本年已援" : "朝野聲援 (政績+7/消忌-6)")}</button>
                  </div>
                </div>`;
              }).join("")}
            </div>
          ` : `<p class="section-desc" style="margin:0;">非世子成年子嗣年滿 ${CADET_HOUSE_CONFIG.minAge} 歲後，可於「子嗣與育才」撥銀 ${CADET_HOUSE_CONFIG.endowmentSilver} 兩析產立戶開創同姓別房（大宗無嗣時亦可入繼承祧），每歲召請銀潤、運糧與朝野聲援。</p>`}
        </div>
      `;
    }

    // Tab 2: Heirs, Children, Clan Academy, Trials, Disciples & Study Companions (3 clean sub-tabs)
    if (tab === 2) {
      const sub2 = uiState.subTabs?.clan2 || 0;
      const aliveKids = st.children.filter(c => c.alive);
      const homeAliveKids = aliveKids.filter(c => !c.expelled && !c.splitOut && !c.inPalace);
      const nextGenHomeKids = homeAliveKids.filter(c => (c.generation || 1) > (st.generation || 1));
      const heirObj = homeAliveKids.find(c => c.id === st.heirId) || null;
      const rawMaster = st.clanSchoolMaster || null;
      const curMaster = GameEngine.resolveActiveSchoolMaster(st);
      const masterSuspended = !!(rawMaster && !curMaster && ((rawMaster.type === "npc" && st.npcs.some(n => n.id === rawMaster.id && n.alive)) || (rawMaster.type === "child" && st.children.some(c => c.id === rawMaster.id && c.alive))));
      const discList = Array.isArray(st.clanDisciples) ? st.clanDisciples : [];
      const discCap = Math.min(6, (st.mansion.school || 0) + (st.mansion.martial_yard || 0));
      const litGrad = st.graduatedLitDisciples || 0;
      const marGrad = st.graduatedMarDisciples || 0;
      const trialDone = st.clanTrialDoneYear === st.date.year;
      const adoptWait = st.adoptDoneYear ? Math.max(0, 3 - (st.date.year - st.adoptDoneYear)) : 0;
      const canAdoptRank = tier.rank >= 2 || st.date.year >= 3;
      const contestDone = st.contestMatchYear === st.date.year;
      const contestKids = homeAliveKids.filter(c => !c.abductedByNpcId && !c.pregnancy && c.age >= 16 && (!c.spouseName || (c.spouseWidowed && !c.isPureLove)));
      const playerPureLocked = GameEngine.isHeadPureLoveLocked(st) && st.npcs.some(n => n.alive && n.isSpouse);
      const contestTargets = [];
      if (!playerPureLocked) {
        contestTargets.push({ value: "player:", label: `家主本人「${st.player.name}」（擇九州魁首 · 友誼+7·愛戀+7 · 媒官七折）` });
      }
      contestKids.forEach(c => {
        contestTargets.push({ value: `child:${c.id}`, label: `第 ${c.generation} 代子弟「${c.name}」（${c.age}歲 · 免聘禮收彩禮 +120 兩）` });
      });
      const schoolLvM = st.mansion.school || 0;
      const curSeasonML = st.date.year * 10 + Math.ceil(st.date.month / 3);
      const lectureDone = st.masterLectureSeason === curSeasonML;
      const npcMasters = st.npcs.filter(n => n.alive && !n.abductedByNpcId && !(n.imprisonedMonths > 0) && n.clanId !== "clan_bandit" && !GameEngine.isBloodFeudEnemy(n) && (n.isRetainer || n.isSpouse || n.isSideConsort || (n.met && (n.affinity || 0) >= 50)));
      const aliveNpcKids = (st.npcChildren || []).filter(nc => nc.alive && !nc.graduated);
      const compStamp = st.date.year * 100 + st.date.month;
      const compDone = st.studyCompanionMonth === compStamp;
      const lectDone = st.discipleLectureMonth === compStamp;
      const batchSchoolKids = homeAliveKids.filter(c => !c.abductedByNpcId && c.age >= 5 && c.age <= 17 && !c.educatedThisMonth);
      const baseTrackCost = CHILD_EDUCATE_TRACKS[0]?.cost || 60;
      const discUnitCost = Math.round(baseTrackCost * 0.9);

      const topBar2 = `
        <div class="kpi-strip">
          <div class="kpi-tile"><div class="kpi-label">本支在世子嗣</div><div class="kpi-val">${aliveKids.length} 人</div><div class="kpi-sub">在府 ${homeAliveKids.length} · 待督課 ${batchSchoolKids.length}</div></div>
          <div class="kpi-tile"><div class="kpi-label">世子儲君</div><div class="kpi-val val-gold">${heirObj ? esc(heirObj.name) : "尚未立儲"}</div><div class="kpi-sub">${heirObj ? `${heirObj.age}歲 · ${heirObj.age >= 15 ? "可傳位" : "尚差" + (15 - heirObj.age) + "年"}` : "子嗣年滿15歲可繼承"}</div></div>
          <div class="kpi-tile"><div class="kpi-label">私塾主講先生</div><div class="kpi-val val-cyan">${curMaster ? esc(curMaster.name) : (masterSuspended ? `${esc(rawMaster.name)}（暫離）` : "未延聘")}</div><div class="kpi-sub">${curMaster ? `科舉勝算 +${curMaster.examBonus}%` : (masterSuspended ? "遭擄／獄中／血仇暫停授課" : (schoolLvM >= 1 ? "可赴「私塾與族比」禮聘" : "需私塾 Lv.1"))}</div></div>
          <div class="kpi-tile"><div class="kpi-label">門生故吏</div><div class="kpi-val val-jade">在學 ${discList.length}/${discCap}</div><div class="kpi-sub">出師 文${litGrad} / 武${marGrad}</div></div>
        </div>
        ${renderSubTabBar("clan2", [
          { label: "本支異瞳子嗣", badge: `${aliveKids.length}` },
          { label: "私塾、族比與招親", badge: !trialDone ? "可大比" : "" },
          { label: "門生故吏與伴讀", badge: `${discList.length}/${discCap}` }
        ])}
      `;

      if (sub2 === 0) {
        if (!aliveKids.length) {
          return `
            ${topBar2}
            <div class="section-band band-gold">
              <div class="section-band-head"><h4 class="section-band-title">異瞳子嗣成長立繪預覽（幼兒 → 小童 → 少年）</h4><span class="pill pill-plum">尚無在世血脈</span></div>
              <p class="section-desc">結識心儀人物並於愛戀達 25 後共赴暖閣歡好，全男世界中被內射方有 15% 基礎機率懷孕，十月懷胎即可誕下承襲雙色異瞳與冰清元陽之身的新一代麟兒；亦可在「私塾、族比與招親」於宗祠過繼旁支俊彥。</p>
              <div class="ui-grid-3">
                ${[...CHILD_PORTRAITS.toddler, ...CHILD_PORTRAITS.young, ...CHILD_PORTRAITS.teen].map(cp => `
                  <div style="text-align:center;">
                    <img src="${cp.src}" alt="${esc(cp.label)}" style="width:100%; aspect-ratio:3/4; object-fit:cover; object-position:top center; background:#fff; border-radius:8px; border:1px solid var(--border-gold); cursor:zoom-in;" onclick="GameUI.openLightbox('${cp.src}')">
                    <div style="font-size:12.5px; color:var(--gold-bright); margin-top:4px;">${esc(cp.label)}</div>
                  </div>
                `).join("")}
              </div>
            </div>
          `;
        }
        const cf = uiState.childFilter || "all";
        const abdKidsCount = aliveKids.filter(c => !!c.abductedByNpcId).length;
        const pureKidsCount = aliveKids.filter(c => !!c.isPureLove).length;
        const filterDefs = [
          { id: "all", label: `全部 (${aliveKids.length})` },
          ...(abdKidsCount > 0 ? [{ id: "abducted", label: `遭擄待救 (${abdKidsCount})` }] : []),
          { id: "pure_love", label: `純愛專情 (${pureKidsCount})` },
          { id: "school", label: `待督課 (${aliveKids.filter(c => !c.abductedByNpcId && c.age >= 5 && c.age <= 17 && !c.educatedThisMonth).length})` },
          { id: "unmarried", label: `適婚未娶 (${aliveKids.filter(c => !c.abductedByNpcId && c.age >= 16 && (!c.spouseName || c.spouseWidowed)).length})` },
          { id: "official", label: `在官舉薦 (${aliveKids.filter(c => !!c.recommendedOffice).length})` },
          { id: "heir_cand", label: `成年可傳位 (${aliveKids.filter(c => !c.abductedByNpcId && c.age >= 15 && c.generation >= st.generation).length})` }
        ];
        const filteredKids = aliveKids.filter(c => {
          if (cf === "abducted") return !!c.abductedByNpcId;
          if (cf === "pure_love") return !!c.isPureLove;
          if (cf === "school") return !c.abductedByNpcId && c.age >= 5 && c.age <= 17 && !c.educatedThisMonth;
          if (cf === "unmarried") return !c.abductedByNpcId && c.age >= 16 && (!c.spouseName || c.spouseWidowed);
          if (cf === "official") return !!c.recommendedOffice;
          if (cf === "heir_cand") return !c.abductedByNpcId && c.age >= 15 && c.generation >= st.generation;
          return true;
        });
        return `
          ${topBar2}
          ${batchSchoolKids.length >= 2 ? `
            <div class="section-band band-jade">
              <div class="section-band-head">
                <h4 class="section-band-title">家族私塾 · 一鍵集體督課（待授課 ${batchSchoolKids.length} 人 · 聯課九折${curMaster ? " · 名師+2" : ""}）</h4>
                <span class="pill pill-jade">每人 ${discUnitCost} 兩 · 共 ${discUnitCost * batchSchoolKids.length} 兩 · 7體力</span>
              </div>
              <div style="display:flex; gap:7px; flex-wrap:wrap;">
                ${CHILD_EDUCATE_TRACKS.map(t => `<button class="btn btn-sm btn-jade" ${st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.batchEducateChildren('${t.id}')" title="${esc(t.desc)}">全體修習 · ${t.name}</button>`).join("")}
              </div>
            </div>
          ` : ""}
          <div class="action-strip">
            <span style="font-size:13px; color:var(--gold);">快速篩選子嗣：</span>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              ${filterDefs.map(fd => `<button class="btn btn-sm ${cf === fd.id ? "btn-gold active" : ""}" onclick="GameUI.setChildFilter('${fd.id}')">${fd.label}</button>`).join("")}
            </div>
          </div>
          <div class="grid-2">
            ${!filteredKids.length
              ? `<div class="sub-card" style="grid-column:1/-1;"><p style="margin:0; color:var(--text-sub);">此篩選條件下暫無符合之族嗣，請切換上方篩選檢視全部在世血脈。</p></div>`
              : filteredKids.map(c => {
                const isHeir = st.heirId === c.id;
                const cSrc = GameEngine.getChildPortrait(c);
                const stage = GameEngine.getChildStageLabel(c.age);
                const relTag = c.generation < st.generation
                  ? `第 ${c.generation} 代族叔長輩`
                  : (c.generation === st.generation
                    ? "同輩兄弟"
                    : (c.generation === st.generation + 1
                      ? `第 ${c.generation} 代直系子嗣`
                      : (c.generation === st.generation + 2 ? `第 ${c.generation} 代直系孫輩` : `第 ${c.generation} 代曾玄後輩`)));
                const vChild = GameEngine.getVirginitySummary(c);
                const bStatus = c.birthStatus || "嫡子";
                const bPill = (bStatus === "嫡子" || bStatus === "記名嫡子" || bStatus === "過繼嫡嗣") ? "pill-gold" : (bStatus === "庶子" ? "pill-jade" : ((bStatus === "劫餘秘嗣" || bStatus === "劫餘秘孫") ? "pill-crimson" : "pill-plum"));
                const canLegitimize = ["庶子", "外室子", "內宅秘嗣", "劫餘秘嗣"].includes(bStatus);
                const hasHall = (st.mansion.ancestral_hall || 0) >= 1;
                const reformableFlaws = (c.flaws || []).filter(f => REFORMABLE_FLAWS.includes(f));
                const childMarryAllowCrown = GameEngine.getSocialStatus(st).tier >= 3 || !!st.isRoyalKin;
                const marryClans = st.clans.filter(cl => cl.id !== "clan_bandit" && (cl.relation || 0) >= -15 && (cl.id !== "clan_crown" || childMarryAllowCrown));
                const captorChildObj = c.abductedByNpcId ? st.npcs.find(x => x.id === c.abductedByNpcId && x.alive) : null;
                const playerHeldByChildCap = !!(captorChildObj && st.player.abductedByNpcId === captorChildObj.id);
                return `
                  <div class="sub-card" style="${c.abductedByNpcId ? "border-color:rgba(226,95,112,0.75);" : (isHeir ? "border-color:var(--gold-bright);" : "")}">
                    <div style="display:flex; gap:12px; align-items:flex-start; margin-bottom:10px;">
                      <img src="${cSrc}" class="npc-avatar" alt="${esc(c.name)}" onclick="GameUI.openLightbox('${cSrc}')">
                      <div style="min-width:0; flex:1;">
                        <h4 style="margin:0 0 4px;">${esc(c.name)}${c.courtesyName ? ` <span class="pill pill-gold">字·${esc(c.courtesyName)}</span>` : ""} <span class="pill ${bPill}">${esc(bStatus)}</span> <span class="pill pill-plum">${c.role}</span> <span class="pill pill-cyan">${stage} · ${c.age}歲</span> ${isHeir ? '<span class="pill pill-gold">世子</span>' : ""}${c.isPureLove ? ' <span class="pill pill-jade">純愛專情</span>' : ""}${c.abductedByNpcId ? ` <span class="pill pill-crimson">${c.captivePlaything ? (c.captiveIndefinite ? "禁臠玩物 · 須滅敵" : `禁臠玩物 (${c.abductedMonths || 1}月)`) : `遭擄待救 (${c.abductedMonths || 1}月)`}</span>` : ""}${c.pregnancy ? ` <span class="pill ${c.pregnancy.isForcedPregnancy ? "pill-crimson" : "pill-plum"}">${c.pregnancy.isForcedPregnancy ? "劫餘秘胎" : "有孕"} ${Math.min(10, Math.max(1, Math.ceil((c.pregnancy.days || 1) / 28)))}月</span>` : ""}</h4>
                        <div style="font-size:12.5px; color:var(--text-sub); margin-bottom:3px;">${relTag} · <span class="pill ${vChild.pillClass}" style="padding:1px 6px; font-size:11px;">${vChild.shortLabel}</span>${c.examTitle ? ` <span class="pill pill-gold" style="padding:1px 6px; font-size:11px;">${esc(c.examTitle)}</span>` : ""}${c.martialExamTitle ? ` <span class="pill pill-crimson" style="padding:1px 6px; font-size:11px;">${esc(c.martialExamTitle)}</span>` : ""}${c.campaignMerits ? ` <span class="pill pill-jade" style="padding:1px 6px; font-size:11px;">從軍×${c.campaignMerits}</span>` : ""}${c.zhuazhouItem ? ` <span class="pill pill-cyan" style="padding:1px 6px; font-size:11px;">抓周·${esc(c.zhuazhouItem)}</span>` : ""}${c.spouseName ? ` <span class="pill ${c.spouseWidowed ? "pill-crimson" : "pill-plum"}" style="padding:1px 6px; font-size:11px;">${c.spouseWidowed ? `喪偶·${esc(c.spouseName)}` : `已娶·${esc(c.spouseName)}`}</span>` : ""}${Array.isArray(c.sideConsorts) && c.sideConsorts.length ? c.sideConsorts.map(sc => ` <span class="pill pill-plum" style="padding:1px 6px; font-size:11px;">納側·${esc(sc.name)}</span>`).join("") : ""}${c.admiredNpcName ? ` <span class="pill pill-cyan" style="padding:1px 6px; font-size:11px;">傾心·${esc(c.admiredNpcName)}${c.admiredAnchorName ? `（${esc(c.admiredAnchorName)}本家）` : ""}</span>` : ""}${c.secretAffairWithName ? ` <span class="pill pill-crimson" style="padding:1px 6px; font-size:11px;">深宅密情·${esc(c.secretAffairWithName)}</span>` : ""}${c.recommendedOffice ? ` <span class="pill pill-jade" style="padding:1px 6px; font-size:11px;">在官</span>` : ""}${c.horseName ? ` <span class="pill pill-gold" style="padding:1px 6px; font-size:11px;">${esc(c.horseName)}</span>` : ""}</div>
                        <div style="font-size:12.5px; color:var(--plum);">生父：${esc(c.fatherName)} · 孕育：${esc(c.carrierName)} · 親情 ${Math.round(c.affinity || 80)}</div>
                        <div class="trait-row" style="margin-top:5px;">${renderCategorizedTraits(c, 2)}</div>
                      </div>
                    </div>
                    <div class="stats-7-grid" style="margin-bottom:6px;">
                      <div class="stat-mini"><span>文</span><strong>${c.stats.lit}</strong></div>
                      <div class="stat-mini"><span>武</span><strong>${c.stats.mar}</strong></div>
                      <div class="stat-mini"><span>商</span><strong>${c.stats.com}</strong></div>
                      <div class="stat-mini"><span>藝</span><strong>${c.stats.art}</strong></div>
                      <div class="stat-mini"><span>計</span><strong>${c.stats.sch}</strong></div>
                      <div class="stat-mini"><span>魅</span><strong>${c.stats.cha}</strong></div>
                      <div class="stat-mini"><span>運</span><strong>${c.stats.luc}</strong></div>
                    </div>
                    ${Array.isArray(c.deeds) && c.deeds.length ? `
                      <div style="margin-bottom:7px; padding:6px 9px; border-radius:7px; background:rgba(229,193,123,0.08); border:1px solid rgba(229,193,123,0.28); font-size:12px; color:var(--text-main);">
                        <div style="color:var(--gold-bright); font-weight:600; margin-bottom:3px;">子弟生平紀事（近 ${c.deeds.length} 則）</div>
                        <div style="max-height:74px; overflow-y:auto; display:flex; flex-direction:column; gap:2px;">
                          ${c.deeds.slice().reverse().map(d => `<div><span style="color:var(--gold); margin-right:5px;">${esc(d.dateStr)}</span>${esc(d.text)}</div>`).join("")}
                        </div>
                      </div>
                    ` : ""}
                    ${c.abductedByNpcId ? `
                      <div style="margin-bottom:8px; padding:9px 11px; border-radius:8px; background:rgba(198,62,78,0.16); border:1px solid rgba(226,95,112,0.62); color:#ffd8dd;">
                        <div style="font-weight:700; color:#ff9aa6; margin-bottom:5px; font-size:13.5px;">${c.captivePlaything ? (c.captiveIndefinite ? "族嗣淪為禁臠玩物 · 須滅敵救嗣" : "族嗣淪為禁臠玩物 · 待隙自逃或滅敵") : "族嗣遭擄急報 · 急盼營救"}</div>
                        <div style="font-size:12.5px; line-height:1.55; margin-bottom:7px;">${c.captivePlaything && c.captiveIndefinite
                          ? `「${esc(c.name)}」已淪為「${esc(captorChildObj?.name || "惡徒")}」暗閣內的禁臠玩物（已囚 ${Math.max(1, c.captivePlaythingMonths || 1)} 月）！對方派重兵死守、拒不議贖，每月恐遭單人或多人凌辱內射（縱為攻方獲救後亦可能懷孕）！普通營救與贖金皆已無效，惟有徹底滅殺對方始能救出！`
                          : (c.captivePlaything
                            ? `「${esc(c.name)}」已淪為「${esc(captorChildObj?.name || "惡徒")}」暗閣禁臠玩物（預計仍困 ${c.abductedMonths || 1} 月後或可趁隙自行逃出），期間每月恐遭單人或多人凌辱內射（縱為攻方獲救後亦可能懷孕）！若強救或贖回失利恐致徹底鎖死，亦可直接發兵或遣暗衛滅殺對方救出！`
                            : `「${esc(c.name)}」正遭「${esc(captorChildObj?.name || "惡徒")}」擄走囚禁暗寨（預計仍困 ${c.abductedMonths || 1} 月），遭囚期間恐遭單人或多人強行凌辱內射（縱為攻方獲救後亦可能懷孕）；若營救或議贖受阻恐淪為對方禁臠玩物！`)}</div>
                        <div style="display:flex; gap:6px; flex-wrap:wrap;">
                          ${c.captivePlaything && c.captiveIndefinite
                            ? `<span class="pill pill-crimson" style="align-self:center;">惡徒重鎖拒贖 · 須滅掉對方</span>`
                            : `<button class="btn btn-sm btn-crimson" ${!!st.player.abductedByNpcId || st.player.stamina < 8 || st.pendingEvent || st.activeDuel ? "disabled" : ""} onclick="GameEngine.rescueAbductedChild('${c.id}','force')">夜闖暗寨營救 (-8體力 · 有死戰風險 · 親情+9)</button>
                               <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || st.resources.silver < 100 || st.player.stamina < 4 || st.pendingEvent || st.activeDuel ? "disabled" : ""} onclick="GameEngine.rescueAbductedChild('${c.id}','ransom')">斥銀 100 兩贖回 (-4體力 · 親情+8)</button>`}
                          ${captorChildObj && !captorChildObj.isSpouse && !captorChildObj.isSideConsort ? `
                            <button class="btn btn-sm btn-crimson" ${(!!st.player.abductedByNpcId && !playerHeldByChildCap) || (!playerHeldByChildCap && (st.resources.silver < 80 || st.player.stamina < 8)) || st.pendingEvent || st.activeDuel ? "disabled" : ""} onclick="GameEngine.eliminateCaptor('${captorChildObj.id}','assault')">發兵圍剿滅殺「${esc(captorChildObj.name)}」救嗣 (${playerHeldByChildCap ? "族軍救主" : "80兩 · -8體力"})</button>
                            <button class="btn btn-sm btn-plum" ${(!!st.player.abductedByNpcId && !playerHeldByChildCap) || (!playerHeldByChildCap && (st.resources.silver < 110 || st.player.stamina < 5)) || st.pendingEvent || st.activeDuel ? "disabled" : ""} onclick="GameEngine.eliminateCaptor('${captorChildObj.id}','assassin')">遣暗衛潛殺「${esc(captorChildObj.name)}」救嗣 (${playerHeldByChildCap ? "暗衛救主" : "110兩 · -5體力"})</button>
                            <button class="btn btn-sm" onclick="GameUI.openNpcDetail('${captorChildObj.id}')">檢視施暴者</button>
                          ` : ""}
                        </div>
                      </div>
                    ` : `
                    ${!c.zhuazhouDone && c.age >= 1 && c.age <= 5 ? `
                      <div class="child-row-group">
                        <div class="child-row-label"><span>周歲抓周大禮（50兩 · 擇吉物啟迪）</span></div>
                        <div style="display:flex; gap:5px; flex-wrap:wrap;">
                          ${ZHUAZHOU_ITEMS.map(z => `<button class="btn btn-sm" ${st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.holdZhuazhou('${c.id}','${z.id}')" title="${esc(z.desc)}">${z.name}</button>`).join("")}
                        </div>
                      </div>
                    ` : ""}
                    ${c.age >= 5 && c.age <= 17 ? `
                      <div class="child-row-group">
                        <div class="child-row-label lbl-jade"><span>私塾定向培養（60兩 · 7體力）</span><span>${c.educatedThisMonth ? "本月已授課" : "本月可教"}</span></div>
                        <div style="display:flex; gap:5px; flex-wrap:wrap;">
                          ${CHILD_EDUCATE_TRACKS.map(t => `<button class="btn btn-sm" ${!!st.player.abductedByNpcId || c.educatedThisMonth ? "disabled" : ""} onclick="GameEngine.educateChild('${c.id}','${t.id}')" title="${esc(t.desc)}">${t.name}</button>`).join("")}
                        </div>
                      </div>
                    ` : ""}
                    ${c.age >= 5 && c.age <= 18 ? `
                      <div class="child-row-group">
                        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                          <span style="font-size:12.5px; color:var(--cyan);"><strong>藏書閣借閱：</strong>${(st.mansion.library || 0) < 1 ? "須藏書閣 Lv.1" : (c.autoLibraryRead ? `自動研讀 (+${(st.mansion.library || 1) >= 4 ? 3 : 2}/月)` : "未開啟")}</span>
                          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                            ${(st.libraryBooks || []).length > 0 && c.autoLibraryRead ? `
                              <select onchange="GameEngine.setChildLibraryRead('${c.id}', true, this.value)" class="ledger-select" style="padding:3px 6px; font-size:12px;">
                                <option value="">自動補最弱項</option>
                                ${(st.libraryBooks || []).map(bid => { const bk = ITEM_CATALOG.find(i => i.id === bid); return bk ? `<option value="${bk.id}" ${c.libraryFocusBookId === bk.id ? "selected" : ""}>專讀 ${esc(bk.name)}</option>` : ""; }).join("")}
                              </select>
                            ` : ""}
                            <button class="btn btn-sm ${c.autoLibraryRead ? "btn-jade" : ""}" ${(st.mansion.library || 0) < 1 ? "disabled" : ""} onclick="GameEngine.setChildLibraryRead('${c.id}', ${!c.autoLibraryRead})">${c.autoLibraryRead ? "借閱中" : "開啟借閱"}</button>
                          </div>
                        </div>
                      </div>
                    ` : ""}
                    ${c.age >= 12 ? `
                      <div class="child-row-group">
                        <div class="child-row-label lbl-cyan"><span>萬里游學歷練（70兩 · 7體力 · 年限一次）</span><span>${c.pregnancy ? "安胎中" : (c.tourDoneYear === st.date.year ? "本年已歸" : "可啟程")}</span></div>
                        <div style="display:flex; gap:5px; flex-wrap:wrap;">
                          ${CHILD_GRAND_TOURS.map(tr => `<button class="btn btn-sm" ${!!st.player.abductedByNpcId || c.tourDoneYear === st.date.year || c.pregnancy ? "disabled" : ""} onclick="GameEngine.sendChildGrandTour('${c.id}','${tr.id}')" title="${esc(tr.desc)}">${tr.name}</button>`).join("")}
                        </div>
                      </div>
                    ` : ""}
                    ${c.age >= 10 ? `
                      <div class="child-row-group">
                        <div class="child-row-label"><span>宗祠家法管束（年限一次${reformableFlaws.length ? ` · 可革除：${reformableFlaws.join("、")}` : ""}）</span><span>${c.disciplinedYear === st.date.year ? "本年已教" : "可行"}</span></div>
                        <div style="display:flex; gap:6px; flex-wrap:wrap;">
                          <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || c.disciplinedYear === st.date.year || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.disciplineClanChild('${c.id}','counsel')">溫言訓誡 (7體力)</button>
                          <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || c.disciplinedYear === st.date.year || c.pregnancy || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.disciplineClanChild('${c.id}','strict')">${c.pregnancy ? "孕期忌動戒尺" : "家法戒尺 (7體力 · 革除惡習)"}</button>
                          ${c.age >= 16 && !isHeir ? `<button class="btn btn-sm btn-crimson" ${!!st.player.abductedByNpcId || c.pregnancy ? "disabled" : ""} onclick="if(confirm('確定於宗祠除名並將「${esc(c.name)}」逐出宗族？此舉不可逆！')) GameEngine.disciplineClanChild('${c.id}','expel')">${c.pregnancy ? "孕期不可除名" : "逐出宗族"}</button>` : ""}
                        </div>
                      </div>
                    ` : ""}
                    ${c.age >= 16 && !c.courtesyName ? (() => {
                      const usedCN = new Set([st.player.courtesyName, ...st.children.map(x => x.courtesyName)].filter(Boolean));
                      const defCN = COURTESY_NAMES.find(cn => !usedCN.has(cn)) || COURTESY_NAMES[0];
                      return `
                      <div class="child-row-group">
                        <div class="child-row-label"><span>宗祠加冠定字禮</span></div>
                        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                          <select id="capping-name-${c.id}" class="ledger-select" style="font-size:12.5px;">
                            ${COURTESY_NAMES.map(cn => `<option value="${esc(cn)}" ${cn === defCN ? "selected" : ""}>賜表字「${esc(cn)}」${usedCN.has(cn) ? "（已用）" : ""}</option>`).join("")}
                          </select>
                          <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || st.resources.silver < 65 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.holdCappingCeremony('${c.id}', document.getElementById('capping-name-${c.id}')?.value || null)">行加冠定字禮 (65兩 · 7體力)</button>
                        </div>
                      </div>`;
                    })() : ""}
                    ${c.age >= 16 && (!c.spouseName || c.spouseWidowed) ? (c.isPureLove && c.spouseWidowed ? `
                      <div class="child-row-group">
                        <div style="font-size:12.5px; color:var(--jade);"><strong>純愛守節 · 追思故偶：</strong>「${esc(c.name)}」天性純愛專情，故偶「${esc(c.spouseName)}」辭世後誓願守節不再續弦。</div>
                      </div>
                    ` : `
                      <div class="child-row-group">
                        <div class="child-row-label lbl-plum"><span>擇族聯姻開枝散葉${c.isPureLove ? "（天性純愛 · 成婚享琴瑟和鳴加成）" : ""}</span></div>
                        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                          <select id="marry-clan-${c.id}" class="ledger-select" style="flex:1; min-width:160px; font-size:12.5px;">
                            <option value="">不限望族（自動擇吉聯姻）</option>
                            ${marryClans.map(cl => `<option value="${cl.id}">${esc(cl.name)}（威勢${cl.power} · 關係${cl.relation}）</option>`).join("")}
                          </select>
                          <button class="btn btn-sm btn-plum" ${!!st.player.abductedByNpcId || c.pregnancy ? "disabled" : ""} onclick="GameEngine.arrangeChildMarriage('${c.id}', document.getElementById('marry-clan-${c.id}')?.value || null)">${c.pregnancy ? "孕期暫不議親" : (c.spouseWidowed ? "擇族續弦 (150兩)" : "擇族聯姻 (150兩)")}</button>
                        </div>
                      </div>
                    `) : (c.isPureLove && c.spouseName && !c.spouseWidowed ? `
                      <div class="child-row-group">
                        <div style="font-size:12.5px; color:var(--jade);"><strong>天性純愛專情：</strong>此生唯守正室「${esc(c.spouseName)}」一生一世一雙人，絕不納立側室（琴瑟和鳴添孫機率提升）。</div>
                      </div>
                    ` : (st.modeId !== "pure_love" && c.age >= 20 && c.spouseName && !c.spouseWidowed && (!Array.isArray(c.sideConsorts) || c.sideConsorts.length < 2) ? `
                      <div class="child-row-group">
                        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                          <span style="font-size:12.5px; color:#f4bdd3;"><strong>後代側院（${(c.sideConsorts || []).length}/2）：</strong>可自主或由家主替其納側開枝散葉</span>
                          <button class="btn btn-sm btn-plum" ${!!st.player.abductedByNpcId || c.pregnancy || st.resources.silver < 100 ? "disabled" : ""} onclick="GameEngine.arrangeChildSideConsort('${c.id}', '${c.admiredNpcId || ""}')">${c.pregnancy ? "孕期暫不納側" : (c.admiredNpcName ? `迎納傾心·${esc(c.admiredNpcName)}為側 (100兩)` : "替子納側君 (100兩)")}</button>
                        </div>
                      </div>
                    ` : ""))}
                    <div class="child-row-group">
                      <div style="display:flex; gap:6px; flex-wrap:wrap;">
                        ${c.pregnancy ? `<button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || !!c.abductedByNpcId || (st.inventory.items.med_fetus || 0) <= 0 ? "disabled" : ""} onclick="GameEngine.useItem('med_fetus','${c.id}')">${c.abductedByNpcId ? "子嗣遭擄暫不可贈藥" : `贈安胎飲 (庫存${st.inventory.items.med_fetus || 0} · 胎象${Math.round(c.pregnancy.fetalHealth || 82)}%)`}</button>` : ""}
                        <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || c.rewardedYear === st.date.year ? "disabled" : ""} onclick="GameEngine.rewardClanMember('child','${c.id}')">${c.rewardedYear === st.date.year ? "本年已賞" : "家主頒賞 (40兩)"}</button>
                        ${!isHeir && c.generation >= st.generation ? `<button class="btn btn-sm" ${st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.designateHeir('${c.id}')">立為世子</button>` : ""}
                        ${canLegitimize ? `<button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || !hasHall ? "disabled" : ""} onclick="GameEngine.legitimizeChild('${c.id}')">${hasHall ? "宗祠記嫡 (120兩)" : "記嫡需宗祠Lv.1"}</button>` : ""}
                        ${c.age >= 12 && (c.examRank || 0) < 4 ? (() => { const cs = GameEngine.getExamScheduleStatus(c, "civil", st); return `<button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || !cs.canTake ? "disabled" : ""} onclick="GameEngine.sendChildToExam('${c.id}')">${cs.canTake ? `赴文試 (${EXAM_RANKS[(c.examRank || 0) + 1].title} · ${45 + (c.examRank || 0) * 45}兩)` : `文試待${cs.nextOpenMonth}月`}</button>`; })() : ""}
                        ${c.age >= 12 && (c.martialExamRank || 0) < 4 ? (() => { const ms = GameEngine.getExamScheduleStatus(c, "martial", st); return `<button class="btn btn-sm btn-crimson" ${!!st.player.abductedByNpcId || !ms.canTake || c.pregnancy ? "disabled" : ""} onclick="GameEngine.sendChildToMartialExam('${c.id}')">${c.pregnancy ? "孕期忌武試" : (ms.canTake ? `赴武試 (${MARTIAL_EXAM_RANKS[(c.martialExamRank || 0) + 1].title} · ${50 + (c.martialExamRank || 0) * 45}兩)` : `武試待${ms.nextOpenMonth}月`)}</button>`; })() : ""}
                        ${c.age >= 15 ? `<button class="btn btn-sm btn-crimson" ${!!st.player.abductedByNpcId || c.campaignDoneYear === st.date.year || c.pregnancy ? "disabled" : ""} onclick="GameEngine.sendChildToCampaign('${c.id}')">${c.pregnancy ? "孕期忌從軍" : (c.campaignDoneYear === st.date.year ? "本年已從軍" : "派遣從軍 (65兩)")}</button>` : ""}
                        ${c.age >= 15 && !c.recommendedOffice && Math.max(st.player.officialRank || 0, st.player.retiredOfficial?.rank || 0) >= 6 ? `<button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || c.pregnancy ? "disabled" : ""} onclick="GameEngine.recommendForOffice('child','${c.id}')">${c.pregnancy ? "孕期暫不出仕" : "保舉出仕 (100兩)"}</button>` : ""}
                        ${c.recommendedOffice ? `<button class="btn btn-sm btn-crimson" ${st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.recallClanOfficial('child','${c.id}')">辭官歸家</button>` : ""}
                        ${c.age >= CADET_HOUSE_CONFIG.minAge && (c.generation || 1) >= (st.generation || 1) && !isHeir && (st.cadetHouses || []).length < CADET_HOUSE_CONFIG.maxHouses ? `<button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || c.pregnancy ? "disabled" : ""} onclick="if(confirm('確定撥銀 ${CADET_HOUSE_CONFIG.endowmentSilver} 兩為「${esc(c.name)}」分家析產立戶？立戶後該子將開立同姓聯宗別房並按歲提供外援！')) GameEngine.establishCadetHouse('${c.id}')">${c.pregnancy ? "孕期暫不分家" : `分家立戶 (${CADET_HOUSE_CONFIG.endowmentSilver}兩)`}</button>` : ""}
                        <button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId || c.age < 15 || c.generation < st.generation || st.player.pregnancy || st.pendingEvent || st.activeDuel ? "disabled" : ""} onclick="GameEngine.abdicateToHeir('${c.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可傳位" : (st.pendingEvent || st.activeDuel ? "請先處置當前事件" : (st.player.pregnancy ? "孕期不可傳位" : (c.generation < st.generation ? "長輩不可逆傳" : (c.age < 15 ? `差 ${15 - c.age} 歲傳位` : "主動傳位繼承"))))}</button>
                      </div>
                    </div>
                    `}
                  </div>
                `;
              }).join("")}
          </div>
        `;
      }

      if (sub2 === 1) {
        return `
          ${topBar2}
          <div class="section-band band-cyan">
            <div class="section-band-head">
              <h4 class="section-band-title">家族私塾名師延聘與杏壇講席</h4>
              <div class="section-band-meta">
                <span class="pill ${curMaster ? "pill-cyan" : "pill-crimson"}">${curMaster ? `現任：${esc(curMaster.name)}（科舉+${curMaster.examBonus}%）` : (masterSuspended ? `暫離席：${esc(rawMaster.name)}（遭擄／獄中／血仇）` : (schoolLvM >= 1 ? "尚無主講先生" : "需家族私塾 Lv.1"))}</span>
                ${curMaster ? `<button class="btn btn-sm btn-cyan" ${!!st.player.abductedByNpcId || lectureDone || st.resources.silver < 45 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.holdMasterLecture()">${st.player.abductedByNpcId ? "家主遭擄暫不可講席" : (lectureDone ? "本季已講席" : `杏壇講席 (45兩 · 累計${st.masterLecturesDone || 0})`)}</button>` : ""}
              </div>
            </div>
            <p class="section-desc">${schoolLvM >= 1 ? "延聘大儒名師或禮請高才門客／熟識名士出任主講先生：全體 5–17 歲在學子嗣每月受教精進、督課額外 +2，文武科舉獲臨考指點加乘。" : "請先於「祖宅府邸」修築「家族私塾」至 Lv.1，方可開壇延聘主講名師督學。"}</p>
            <div class="grid-3" style="margin-bottom:10px;">
              ${CLAN_SCHOOL_MASTERS.map(m => {
                const isCurM = curMaster && curMaster.type === "hired" && curMaster.id === m.id;
                return `
                  <div class="sub-card" style="margin:0; ${isCurM ? "border-color:var(--cyan);" : ""}">
                    <h4 style="font-size:14px; margin:0 0 4px;">${esc(m.name)} ${isCurM ? '<span class="pill pill-cyan">在任</span>' : `<span class="pill pill-gold">${m.cost}兩</span>`}</h4>
                    <p style="font-size:12px; margin:0 0 8px;">${esc(m.desc)}</p>
                    <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || schoolLvM < 1 || isCurM || st.resources.silver < m.cost || st.player.stamina < 8 ? "disabled" : ""} onclick="GameEngine.appointSchoolMaster('hired:${m.id}')">${isCurM ? "已聘任主講" : `禮聘掌塾 (${m.cost}兩)`}</button>
                  </div>
                `;
              }).join("")}
            </div>
            ${npcMasters.length ? `
              <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; padding-top:8px; border-top:1px solid rgba(255,255,255,0.08);">
                <strong style="font-size:13px; color:var(--gold);">或禮請門客／熟識名士親任西席（45兩 · 好感+7）：</strong>
                <select id="school-master-npc-select" class="ledger-select" style="flex:1; min-width:200px;">
                  ${npcMasters.map(n => `<option value="${n.id}">${esc(n.name)}（${esc(n.relation)} · 文${n.stats.lit}/武${n.stats.mar}）</option>`).join("")}
                </select>
                <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || schoolLvM < 1 || st.resources.silver < 45 || st.player.stamina < 8 ? "disabled" : ""} onclick="GameEngine.appointSchoolMaster('npc:' + document.getElementById('school-master-npc-select')?.value)">禮請掌塾 (45兩)</button>
              </div>
            ` : ""}
          </div>

          <div class="grid-2" style="margin-bottom:14px;">
            <div class="section-band band-gold" style="margin-bottom:0;">
              <div class="section-band-head"><h4 class="section-band-title">年度宗族大比</h4><span class="pill ${trialDone ? "pill-jade" : "pill-gold"}">${trialDone ? "本年已辦" : "第 " + st.date.year + " 年可開考"}</span></div>
              <p class="section-desc">每歲親自主持一次文會或演武族比（60兩 · 8體力），考校 6 歲以上族人與門客，奪魁者屬性精進並凝聚全族聲望與和睦。</p>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                ${(() => {
                  const martTrialPregBlock = !!st.player.pregnancy && !homeAliveKids.some(c => !c.abductedByNpcId && c.age >= 6 && !c.pregnancy) && !st.npcs.some(n => n.alive && n.isRetainer && !n.abductedByNpcId && !(n.imprisonedMonths > 0) && !GameEngine.isBloodFeudEnemy(n) && !n.pregnancy);
                  return `
                    <button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId || trialDone || (st.mansion.school || 0) < 1 || st.resources.silver < 60 || st.player.stamina < 8 ? "disabled" : ""} onclick="GameEngine.holdClanTrial('literary')">${st.player.abductedByNpcId ? "家主遭擄暫不可辦" : `文會詩策大比 (${(st.mansion.school || 0) < 1 ? "需私塾Lv.1" : (trialDone ? "已辦" : "60兩·8體力")})`}</button>
                    <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || trialDone || (st.mansion.martial_yard || 0) < 1 || martTrialPregBlock || st.resources.silver < 60 || st.player.stamina < 8 ? "disabled" : ""} onclick="GameEngine.holdClanTrial('martial')">${st.player.abductedByNpcId ? "家主遭擄暫不可辦" : `演武校場大比 (${(st.mansion.martial_yard || 0) < 1 ? "需演武場Lv.1" : (martTrialPregBlock ? "孕期忌獨自演武" : (trialDone ? "已辦" : "60兩·8體力"))})`}</button>
                  `;
                })()}
              </div>
            </div>
            <div class="section-band band-cyan" style="margin-bottom:0;">
              <div class="section-band-head"><h4 class="section-band-title">宗祠過繼旁支子弟</h4><span class="pill pill-cyan">每三年限一次</span></div>
              <p class="section-desc">若本支尚缺子嗣或欲壯大人手，可於宗祠備禮 180 兩過繼一名 6–10 歲異瞳旁支俊彥入譜培養（上限 8 名在府子嗣）。</p>
              <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || (st.mansion.ancestral_hall || 0) < 1 || !canAdoptRank || adoptWait > 0 || nextGenHomeKids.length >= 8 || st.resources.silver < 180 || st.player.stamina < 8 ? "disabled" : ""} onclick="GameEngine.adoptBranchChild()">${st.player.abductedByNpcId ? "家主遭擄暫不可過繼" : ((st.mansion.ancestral_hall || 0) < 1 ? "需世家宗祠 Lv.1" : (!canAdoptRank ? "需寒門立戶或滿三年" : (adoptWait > 0 ? `宗法間隔（尚須 ${adoptWait} 年）` : (nextGenHomeKids.length >= 8 ? "本支在府後輩子嗣已滿 8 人" : "過繼旁支俊彥 (180兩 · 8體力)"))))}</button>
            </div>
          </div>

          <div class="section-band band-plum">
            <div class="section-band-head">
              <h4 class="section-band-title">世家比文／比武招親大會</h4>
              <span class="pill ${contestDone ? "pill-jade" : "pill-plum"}">${contestDone ? `第 ${st.date.year} 年已舉辦` : `每年一場 · 累計 ${st.matchContestsDone || 0} 場`}</span>
            </div>
            <p class="section-desc">於郡城搭設高臺廣發英雄帖遴選九州未婚英傑：為成年未婚子嗣設擂免聘禮並收親家彩禮 +120 兩；為家主設擂則由奪魁名士拜見並獲媒官紅線七折契書。</p>
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
              <select id="match-contest-target" class="ledger-select" style="flex:1; min-width:220px;">
                ${contestTargets.length
                  ? contestTargets.map(opt => `<option value="${esc(opt.value)}">${esc(opt.label)}</option>`).join("")
                  : `<option value="">純愛模式已有正室且暫無 16 歲以上未婚子嗣</option>`}
              </select>
              ${(() => {
                const onlyPregPlayer = contestTargets.length === 1 && contestTargets[0].value === "player:" && !!st.player.pregnancy;
                return `
                  <button class="btn btn-sm btn-plum" ${!!st.player.abductedByNpcId || contestDone || !contestTargets.length || st.resources.silver < 80 || st.player.stamina < 8 ? "disabled" : ""} onclick="const v=(document.getElementById('match-contest-target')?.value||'').split(':'); GameEngine.hostMatchmakingContest(v[0]||'player', v[1]||null, 'literary')">${st.player.abductedByNpcId ? "家主遭擄暫不可辦" : (contestDone ? "本年已辦" : "比文招親 (80兩 · 8體力)")}</button>
                  <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || contestDone || !contestTargets.length || onlyPregPlayer || st.resources.silver < 80 || st.player.stamina < 8 ? "disabled" : ""} onclick="const v=(document.getElementById('match-contest-target')?.value||'').split(':'); GameEngine.hostMatchmakingContest(v[0]||'player', v[1]||null, 'martial')">${st.player.abductedByNpcId ? "家主遭擄暫不可辦" : (contestDone ? "本年已辦" : (onlyPregPlayer ? "孕期忌登武擂" : "比武招親 (80兩 · 8體力)"))}</button>
                `;
              })()}
            </div>
          </div>
        `;
      }

      // Sub 2: Disciples & Study Companions
      return `
        ${topBar2}
        <div class="section-band band-gold">
          <div class="section-band-head">
            <h4 class="section-band-title">宗族書院與武館 · 招收門生故吏（在學 ${discList.length}/${discCap}）</h4>
            <div class="section-band-meta">
              <button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId || (st.mansion.school || 0) < 1 || discList.length >= discCap || st.resources.silver < 65 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.recruitClanDisciple('lit')">招收文門生 (65兩 · 7體力)</button>
              <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || (st.mansion.martial_yard || 0) < 1 || discList.length >= discCap || st.resources.silver < 65 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.recruitClanDisciple('mar')">招收武弟子 (65兩 · 7體力)</button>
              <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || !discList.length || lectDone || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.lectureDisciples()">${st.player.abductedByNpcId ? "家主遭擄暫不可講" : (lectDone ? "本月已講學" : "親授講學 (-7體力 · +2課)")}</button>
            </div>
          </div>
          <p class="section-desc">修復私塾或演武場 Lv.1 後可廣育桃李（上限 6 名）。在學門生每月自動進修 +1 課（有西席或端溪硯 +2 課），滿 12 課出師即享終身門生回報：已出師文門生月獻聲望 +${Math.min(8, litGrad)}／政績 +${Math.min(9, litGrad * 2)}，武門生月獻軍功 +${Math.min(9, marGrad * 2)}、沙場戰力 +${Math.min(12, marGrad * 2)}。</p>
          ${discList.length ? `
            <div class="grid-3">
              ${discList.map(d => `
                <div class="sub-card" style="margin:0;">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
                    <strong>${esc(d.name)}</strong>
                    <span class="pill ${d.track === "lit" ? "pill-cyan" : "pill-jade"}">${d.track === "lit" ? "文脈門生" : "武門弟子"}</span>
                  </div>
                  <div style="font-size:12.5px; color:var(--text-sub); margin-bottom:5px;">修業進度：${Math.min(12, d.studyMonths || 0)} / 12 課（第 ${d.enrolledYear || 1} 年入門）</div>
                  <div class="progress-track"><div class="progress-fill ${d.track === "lit" ? "fill-cyan" : "fill-jade"}" style="width:${Math.min(100, Math.round(((d.studyMonths || 0) / 12) * 100))}%"></div></div>
                </div>
              `).join("")}
            </div>
          ` : `<p style="margin:0; font-size:13px; color:var(--text-sub);">書院尚無在學門生，修復「家族私塾」或「演武場」後即可招收俊秀子弟入門培植桃李。</p>`}
        </div>

        <div class="section-band band-cyan">
          <div class="section-band-head">
            <h4 class="section-band-title">九州他族幼裔 · 世家伴讀名冊（共 ${aliveNpcKids.length} 人）</h4>
            <span class="pill ${compDone ? "pill-jade" : "pill-cyan"}">${compDone ? "本月伴讀已邀" : "每月可邀 1 人 · 35兩"}</span>
          </div>
          <p class="section-desc">天下他族名門與市井行當亦有自家非異瞳幼童與少年成長（16 歲加冠步入九州名流）。每月可備茶果筆墨 35 兩邀約一名幼裔入府伴讀，促進才學並增進兩族香火情誼。</p>
          <div class="grid-3">
            ${aliveNpcKids.map(nc => {
              const ncSrc = GameEngine.getNpcChildPortrait(nc);
              const cl = st.clans.find(x => x.id === nc.clanId);
              const stage = GameEngine.getChildStageLabel(nc.age);
              const compSoc = GameEngine.getSocialStatus(st);
              const reqCompTier = nc.clanId === "clan_crown" ? 3 : ((nc.clanId && nc.clanId !== "clan_bandit" && nc.clanId !== "clan_market") ? 1 : 0);
              const compTierLock = compSoc.tier < reqCompTier;
              return `
                <div class="sub-card" style="margin:0;">
                  <div style="display:flex; gap:10px; align-items:flex-start; margin-bottom:8px;">
                    <img src="${ncSrc}" class="npc-avatar" style="width:58px; height:76px;" alt="${esc(nc.name)}" onclick="GameUI.openLightbox('${ncSrc}')">
                    <div style="min-width:0; flex:1;">
                      <h4 style="margin:0 0 3px; font-size:14.5px;">${esc(nc.name)} <span class="pill pill-cyan">${stage} · ${nc.age}歲</span></h4>
                      <div style="font-size:12px; color:var(--gold-bright);">${esc(cl ? cl.name : "市井人家")} · ${esc(nc.background || "名門幼裔")}</div>
                      <div style="font-size:12px; color:var(--text-sub);">親長：${esc(nc.fatherName)} · ${esc(nc.carrierName)}</div>
                      <div style="font-size:12px; color:var(--jade); margin-top:2px;">文${nc.stats.lit} · 武${nc.stats.mar} · 藝${nc.stats.art} · 計${nc.stats.sch}${nc.studiedCount ? ` · 伴讀${nc.studiedCount}` : ""}</div>
                    </div>
                  </div>
                  <button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId || compDone || compTierLock || st.resources.silver < 35 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.inviteStudyCompanion('${nc.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可邀" : (compTierLock ? `門第未及 (需${esc(SOCIAL_STRATA[reqCompTier]?.title || `第${reqCompTier}階`)})` : (compDone ? "本月伴讀已畢" : "邀為伴讀 (35兩 · 7體力)"))}</button>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    // Tab 3: Blood Feud Dossier
    const clStatus = GameEngine.getRevengeClueStatus(st);
    return `
      <div class="cg-banner cg-compact"><img src="${st.revenge.resolved ? CG_BANNERS.ancestral : CG_BANNERS.night_raid}" alt="血仇卷宗"><div class="cg-caption"><span>${st.revenge.resolved ? "滅門血案卷宗 · 沉冤已雪（歸檔存記）" : "滅門血案追查 · 黑風寨與幕後權貴"}</span><span>${st.revenge.resolved ? "全卷已結案" : `線索進度 ${st.revenge.clues} / 15`}</span></div></div>
      <div class="section-band band-crimson">
        <div class="section-band-head">
          <h4 class="section-band-title" style="color:#ffc4cb;">${st.revenge.resolved ? "滅門血案歸檔總錄 · 沉冤昭雪" : "三層追查脈絡（步步深挖 · 還原真相）"}</h4>
          <span class="pill ${st.revenge.resolved ? "pill-jade" : "pill-crimson"}">${st.revenge.resolved ? "血仇已昭雪" : `已查明 ${st.revenge.clues} / 15`}</span>
        </div>
        <p style="margin:0 0 6px; font-size:13.5px; color:var(--text-main);">當前追查階段：<strong>${esc(clStatus.nextTierLabel)}</strong></p>
        <p class="section-desc" style="margin:0;">${st.revenge.resolved ? "黑風總寨業已踏平、幕後元兇悉數伏法，全部五卷血案密檔已正式封存歸檔，留作後世子孫世代銘記家史。" : "市井外圍風聞（打工、說書、茶肆、巷議）至多查明前 4 條（隔 3 月）；第 5–9 條須憑家族暗探密諜、府中私獄審訊、別房密網、鬼市或匪線深查（隔 2 月）；第 10–14 條須藉刑部覆審、御史巡按、朝堂密案，或四階世家高計暗探（計謀≥75）／三級圍牆私獄方能揭出幕後黑手。"}</p>
      </div>
      <div class="choice-stack">
        ${REVENGE_ACTS.map(a => {
          const unlocked = a.act >= 5 ? st.revenge.resolved : (st.revenge.clues >= a.clueReq || st.revenge.resolved);
          return `<div class="sub-card" style="opacity:${unlocked ? 1 : 0.65}; ${unlocked ? "border-color:var(--gold);" : ""}"><h4>${a.title} ${unlocked ? '<span class="pill pill-jade">已查明</span>' : `<span class="pill">${a.act >= 5 ? "須擊破黑風總寨" : `需線索 ${a.clueReq}`}</span>`}</h4><p>${unlocked ? a.summary : esc(a.tierHint || "尚未查獲足夠鐵證，請循暗探、私獄與官府舊檔步步深挖。")}</p></div>`;
        }).join("")}
      </div>
      <div style="margin-top:16px; text-align:right;">
        ${st.revenge.resolved ? `<span class="pill pill-jade" style="font-size:15px; padding:8px 16px;">滅門血仇已徹底昭雪，牌位榮耀九州</span>` : `<button class="btn btn-crimson btn-lg" ${!!st.player.abductedByNpcId || st.revenge.clues < 10 || st.player.stamina < 9 ? "disabled" : ""} onclick="GameEngine.startDuel({mode:'combat', enemyName:'黑風總寨首領 · 茶朔洵與鬼童丸', enemyPower:105, prefId:'pref_changsha', isRevengeFinal:true})">${st.player.abductedByNpcId ? "家主遭擄待救暫不可出戰" : (st.revenge.clues < 10 ? `需集滿 10 條鐵證方可發動總攻（現 ${st.revenge.clues}/10）` : "親率義師 · 決戰黑風總寨雪恨！ (-9體力)")}</button>`}
      </div>
    `;
  }

  function renderMansionTab(st, tab) {
    // Tab 0: Mansion Buildings, Evolution Stage, Gardens, Seasonal Parties & Shrines (2 clean sub-tabs)
    if (tab === 0) {
      const sub0 = uiState.subTabs?.mansion0 || 0;
      const mStage = GameEngine.getMansionStage(st);
      const builtBldCnt = MANSION_BUILDINGS.filter(b => (st.mansion[b.id] || 0) >= 1).length;
      const builtG = Array.isArray(st.clanGardens) ? st.clanGardens : [];
      const envScore = GameEngine.getMansionEnvironmentScore(st);
      const stageGallery = [
        { stage: 0, label: "一階 · 破敗殘垣", cg: CG_BANNERS.mansion, req: "開局初始" },
        { stage: 1, label: "二階 · 修葺小院", cg: CG_BANNERS.mansion_courtyard, req: "正房Lv.1／總階3" },
        { stage: 2, label: "三階 · 亂世塢堡", cg: CG_BANNERS.mansion_fortress, req: "正房/圍牆Lv.3／總階14" },
        { stage: 3, label: "四階 · 柱國華府", cg: CG_BANNERS.mansion_palace, req: "正房Lv.6／總階32" }
      ];
      const mUpCands = MANSION_BUILDINGS
        .map(b => { const lv = st.mansion[b.id] || 0; return lv < b.maxLv ? { lv, cost: Math.round(b.baseCost * Math.pow(1.48, lv)) } : null; })
        .filter(Boolean)
        .sort((a, b) => (a.lv === 0 && b.lv > 0 ? -1 : (b.lv === 0 && a.lv > 0 ? 1 : a.cost - b.cost)));
      let mDiscCnt = 0, mDiscSum = 0;
      for (const item of mUpCands) { const dc = Math.round(item.cost * 0.95); if (mDiscSum + dc <= st.resources.silver) { mDiscSum += dc; mDiscCnt += 1; } else break; }
      const mBatchCnt = mDiscCnt >= 2 ? mDiscCnt : (mUpCands.length && st.resources.silver >= mUpCands[0].cost ? 1 : 0);
      const mBatchCost = mDiscCnt >= 2 ? mDiscSum : (mUpCands[0]?.cost || 0);
      const curSeasonP = st.date.year * 10 + Math.ceil(st.date.month / 3);
      const partyDone = st.seasonalPartySeason === curSeasonP;
      const worshipDone = st.templeWorshipSeason === curSeasonP;

      const topBar0 = `
        <div class="cg-banner cg-compact"><img src="${mStage.cg}" alt="${esc(mStage.title)}" onclick="GameUI.openLightbox('${mStage.cg}')" style="cursor:zoom-in;"><div class="cg-caption"><span>${esc(st.clanName)} · ${esc(mStage.title)}（${esc(mStage.subtitle)}）</span><span>現銀 ${Math.floor(st.resources.silver)} 兩 · 僕役 ${st.servants || 0} · 護院 ${st.guards || 0}</span></div></div>
        <div class="kpi-strip">
          <div class="kpi-tile"><div class="kpi-label">府宅氣象</div><div class="kpi-val">第 ${mStage.stage + 1}/4 階</div><div class="kpi-sub">${esc(mStage.title)}</div></div>
          <div class="kpi-tile"><div class="kpi-label">已修建築</div><div class="kpi-val val-jade">${builtBldCnt} / 12 處</div><div class="kpi-sub">${mUpCands.length ? `尚有 ${mUpCands.length} 處可擴建` : "十二處盡臻滿階"}</div></div>
          <div class="kpi-tile"><div class="kpi-label">園林環境值</div><div class="kpi-val val-cyan">${envScore}</div><div class="kpi-sub">雅景 ${builtG.length} / ${MANSION_GARDENS.length} 處</div></div>
          <div class="kpi-tile"><div class="kpi-label">本季雅集與祠廟</div><div class="kpi-val val-plum">${partyDone ? "雅集已畢" : "可辦雅集"}</div><div class="kpi-sub">${worshipDone ? "本季已上香" : "本季可上香祈福"}</div></div>
        </div>
        ${renderSubTabBar("mansion0", [
          { label: "十二處建築與氣象", badge: `${builtBldCnt}/12` },
          { label: "園林、雅集與祠廟", badge: `${builtG.length}/${MANSION_GARDENS.length}` }
        ])}
      `;

      if (sub0 === 0) {
        const bldGroups = [
          { title: "立身根本（正宅 · 防務 · 宗祠）", ids: ["main_hall", "gate_wall", "ancestral_hall"] },
          { title: "文武家學（藏書 · 私塾 · 演武）", ids: ["library", "school", "martial_yard"] },
          { title: "雅苑情韻（園林 · 暖閣 · 戲台）", ids: ["garden", "warm_spring", "stage_hall"] },
          { title: "三尊祠廟（文廟 · 武廟 · 財神）", ids: ["wen_temple", "wu_temple", "wealth_temple"] }
        ];
        const renderBldCard = (b) => {
          const lv = st.mansion[b.id] || 0;
          const cost = Math.round(b.baseCost * Math.pow(1.48, lv));
          const label = lv === 0 ? b.ruinedName : `${b.name} Lv.${lv}/${b.maxLv}`;
          return `<div class="sub-card" style="margin:0; ${lv === 0 ? "border-color:rgba(218,92,108,0.38);" : (lv >= b.maxLv ? "border-color:rgba(79,168,130,0.45);" : "")}">
            <h4 style="font-size:14.5px; margin:0 0 5px;">${label}</h4>
            <p style="font-size:12.5px; margin:0 0 9px;">${b.effect}</p>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
              <span class="pill">${b.category}</span>
              ${lv >= b.maxLv ? `<span class="pill pill-jade">已臻極致</span>` : `<button class="btn btn-sm ${lv === 0 ? "btn-primary" : ""}" ${!!st.player.abductedByNpcId || st.resources.silver < cost ? "disabled" : ""} onclick="GameEngine.upgradeBuilding('${b.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可修" : `${lv === 0 ? "修復" : "擴建"} (${cost}兩)`}</button>`}
            </div>
          </div>`;
        };
        return `
          ${topBar0}
          <div class="section-band band-gold">
            <div class="section-band-head">
              <h4 class="section-band-title">府宅氣象四階演變</h4>
              <div class="section-band-meta">
                ${mUpCands.length ? `<button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || mBatchCnt === 0 ? "disabled" : ""} onclick="GameEngine.batchUpgradeMansion()">${st.player.abductedByNpcId ? "家主遭擄暫不可修" : (mBatchCnt >= 2 ? `一鍵統修建築 (${mBatchCnt}處 · ${mBatchCost}兩 · 享95折)` : (mBatchCnt === 1 ? `一鍵修繕首處 (${mBatchCost}兩)` : `一鍵統修府邸 (需${mBatchCost}兩)`))}</button>` : '<span class="pill pill-jade">十二處建築皆臻滿階</span>'}
              </div>
            </div>
            <p class="section-desc" style="color:var(--gold-bright); margin-bottom:9px;">${esc(mStage.nextHint)}</p>
            <div class="mansion-stage-strip">
              ${stageGallery.map(sg => {
                const unlocked = mStage.stage >= sg.stage;
                const isCur = mStage.stage === sg.stage;
                return `
                  <div class="stage-mini-card ${isCur ? "is-current" : (unlocked ? "is-unlocked" : "is-locked")}">
                    <img src="${sg.cg}" alt="${esc(sg.label)}" onclick="GameUI.openLightbox('${sg.cg}')">
                    <div style="font-size:12px; font-weight:700; color:${isCur ? "var(--gold-bright)" : (unlocked ? "var(--jade)" : "var(--text-sub)")}; margin-top:4px;">${esc(sg.label)}</div>
                    <div style="font-size:11px; color:var(--text-sub);">${isCur ? "當前氣象" : (unlocked ? "已達成" : sg.req)}</div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>

          <div class="section-band band-gold">
            <div class="section-band-head">
              <h4 class="section-band-title">十二處府邸建築營造</h4>
              <span class="pill pill-gold">依功用分列四組</span>
            </div>
            ${bldGroups.map(grp => {
              const items = grp.ids.map(id => MANSION_BUILDINGS.find(x => x.id === id)).filter(Boolean);
              return `
                <div class="section-group-label">${grp.title}</div>
                <div class="grid-3" style="margin-bottom:6px;">${items.map(renderBldCard).join("")}</div>
              `;
            }).join("")}
          </div>
        `;
      }

      // Sub 1: Gardens, Seasonal Parties & Shrines
      const hasPartyVenue = (st.mansion.garden || 0) >= 1 || (st.mansion.stage_hall || 0) >= 1 || (st.mansion.main_hall || 0) >= 1;
      const hasWenBless = st.wenTempleBlessYear === st.date.year;
      return `
        ${topBar0}
        <div class="section-band band-jade">
          <div class="section-band-head">
            <h4 class="section-band-title">府邸園林雅景 · 環境值營建</h4>
            <div class="section-band-meta">
              <span class="pill pill-jade">總環境值 ${envScore}</span>
              <span class="pill pill-gold">已竣工 ${builtG.length}/${MANSION_GARDENS.length}</span>
            </div>
          </div>
          <p class="section-desc">增建影壁、牌坊、涼亭、古銀杏、青松翠柏與白玉荷池，永久提升環境值並按月滋養聲望、健康、和睦與心情；栽植古銀杏與松柏更可永久增長家主與在世族人壽元。</p>
          <div class="grid-3">
            ${MANSION_GARDENS.map(g => {
              const owned = builtG.includes(g.id);
              return `
                <div class="sub-card" style="margin:0; ${owned ? "border-color:var(--jade);" : ""}">
                  <h4 style="font-size:14px; margin:0 0 4px;">${esc(g.name)} ${owned ? '<span class="pill pill-jade">已竣工</span>' : `<span class="pill pill-gold">環境 +${g.envScore}</span>`}</h4>
                  <p style="font-size:12px; margin:0 0 8px;">${esc(g.desc)}</p>
                  ${owned ? `<span style="font-size:12px; color:var(--jade);">清雅澤被闔府，跨代永存</span>` : `<button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || st.resources.silver < g.cost || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.buildMansionGarden('${g.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可建" : `營建雅景 (${g.cost}兩 · 7體力)`}</button>`}
                </div>
              `;
            }).join("")}
          </div>
        </div>

        <div class="section-band band-plum">
          <div class="section-band-head">
            <h4 class="section-band-title">宴會閣四季雅集 · 賞花賞荷與團圓家宴</h4>
            <div class="section-band-meta">
              <span class="pill pill-plum">時令：${esc(st.date.season)}季（應景聲望+5）</span>
              <span class="pill ${partyDone ? "pill-jade" : (hasPartyVenue ? "pill-gold" : "pill-crimson")}">${!hasPartyVenue ? "須正房／園林／戲台 Lv.1" : (partyDone ? "本季雅集已畢" : `累計 ${st.seasonalPartiesDone || 0} 場`)}</span>
            </div>
          </div>
          <div class="cg-banner cg-compact"><img src="${CG_BANNERS.garden_banquet}" alt="宴會閣四季雅集水榭" onclick="GameUI.openLightbox('${CG_BANNERS.garden_banquet}')" style="cursor:zoom-in;"><div class="cg-caption"><span>${esc(st.clanName)} · 宴會閣曲水花亭</span><span>四時佳席 · 名士雅聚</span></div></div>
          <div class="grid-2">
            ${SEASONAL_PARTIES.map(sp => {
              const isMatchSeason = st.date.season === sp.season;
              return `
                <div class="sub-card" style="margin:0; ${isMatchSeason ? "border-color:var(--gold-bright);" : ""}">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                    <h4 style="font-size:14px; margin:0;">${esc(sp.name)}</h4>
                    <span class="pill ${isMatchSeason ? "pill-gold" : ""}">${isMatchSeason ? `當季應景（${sp.season}）` : `${sp.season}季佳選`}</span>
                  </div>
                  <p style="font-size:12px; margin:0 0 8px;">${esc(sp.desc)}</p>
                  <button class="btn btn-sm ${isMatchSeason ? "btn-gold" : "btn-plum"}" ${!!st.player.abductedByNpcId || !hasPartyVenue || partyDone || st.resources.silver < sp.cost || st.player.stamina < sp.stamina ? "disabled" : ""} onclick="GameEngine.hostSeasonalParty('${sp.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可辦" : (!hasPartyVenue ? "須修復宴飲雅亭" : (partyDone ? "本季已辦雅集" : `開席迎賓 (${sp.cost}兩 · ${sp.stamina}體力)`))}</button>
                </div>
              `;
            }).join("")}
          </div>
        </div>

        <div class="section-band band-gold">
          <div class="section-band-head">
            <h4 class="section-band-title">府邸與郡城祠廟上香祈福</h4>
            <div class="section-band-meta">
              ${hasWenBless ? '<span class="pill pill-cyan">文曲吉籤生效中 · 本年文科+5%</span>' : ""}
              <span class="pill ${worshipDone ? "pill-jade" : "pill-gold"}">${worshipDone ? "本季已上香" : `每季 1 次 · 累計 ${st.templeWorshipsDone || 0} 次`}</span>
            </div>
          </div>
          <p class="section-desc">每季備香燭赴文廟、武廟或財神廟禮拜求籤（自家已建祠廟者香油僅需 25 兩），澤被闔府文武才學與流年財運。</p>
          <div class="grid-3">
            ${TEMPLE_SHRINES.map(sh => {
              const hasOwn = !!(sh.reqBld && (st.mansion[sh.reqBld] || 0) >= 1);
              const effFee = hasOwn ? sh.ownCost : sh.cityCost;
              return `
                <div class="sub-card" style="margin:0;">
                  <h4 style="font-size:14px; margin:0 0 4px;">${esc(sh.name)}</h4>
                  <div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:6px;">
                    <span class="pill ${hasOwn ? "pill-jade" : "pill-gold"}">${effFee} 兩${hasOwn ? " (自家祠廟)" : ""}</span>
                    <span class="pill pill-cyan">${sh.stamina} 體力</span>
                  </div>
                  <p style="font-size:12px; margin:0 0 8px;">${esc(sh.desc)}</p>
                  <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || worshipDone || st.resources.silver < effFee || st.player.stamina < sh.stamina ? "disabled" : ""} onclick="GameEngine.worshipClanTemple('${sh.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可往" : (worshipDone ? "本季已上香" : `焚香禮拜 (${effFee}兩)`)}</button>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    // Tab 1: Steward, Staff, Retainers, Library, Prison & Spy Network (3 clean sub-tabs)
    const sub1 = uiState.subTabs?.mansion1 || 0;
    const unlocked = (st.mansion.main_hall || 0) >= 2;
    const retainers = st.npcs.filter(n => n.isRetainer && n.alive);
    const spyRetainers = retainers.filter(r => r.retainerDuty === "spy");
    const activeSpiesUi = spyRetainers.filter(s => !s.pregnancy && !s.abductedByNpcId && !(s.imprisonedMonths > 0) && !GameEngine.isBloodFeudEnemy(s));
    const spyDoneThisMonth = st.spyMissionMonth === (st.date.year * 100 + st.date.month);
    const curBg = st.bodyguard || null;
    const activeBgObj = GameEngine.resolveActiveBodyguard(st);
    const curBgEnt = activeBgObj ? activeBgObj.entity : null;
    const curBgPower = curBgEnt ? (Math.round((curBgEnt.stats?.mar || 50) * 0.16) + (curBgEnt.horseId ? 5 : 0)) : 0;
    const captives = Array.isArray(st.prisoners) ? st.prisoners : [];
    const libLv = st.mansion.library || 0;
    const libCap = GameEngine.getLibraryBookCap(st);
    const archived = st.libraryBooks || [];

    const topBar1 = `
      <div class="kpi-strip">
        <div class="kpi-tile"><div class="kpi-label">僕役與護院</div><div class="kpi-val">僕 ${st.servants || 0} · 衛 ${st.guards || 0}</div><div class="kpi-sub">玄影暗衛 Lv.${st.escortLevel || 0}/3 · 風水 Lv.${st.fengshui || 0}</div></div>
        <div class="kpi-tile"><div class="kpi-label">貼身親衛</div><div class="kpi-val ${curBgEnt ? "val-jade" : (curBg ? "val-crimson" : "")}">${curBgEnt ? esc(curBgEnt.name) : (curBg ? `${esc(curBg.name)}（暫離值）` : "未委任")}</div><div class="kpi-sub">${curBgEnt ? `實戰 +${curBgPower} · 護駕 +10%` : (curBg ? "遭擄／獄中／孕期暫停護駕" : "須武藝 ≥ 50 之府中人手")}</div></div>
        <div class="kpi-tile"><div class="kpi-label">門客與藏書閣</div><div class="kpi-val val-cyan">門客 ${retainers.length}/${GameEngine.getMaxRetainers()}</div><div class="kpi-sub">藏書 ${archived.length}/${libCap} 冊（閣 Lv.${libLv}）</div></div>
        <div class="kpi-tile"><div class="kpi-label">私獄與暗探網</div><div class="kpi-val ${captives.length ? "val-crimson" : ""}">在押 ${captives.length}/3</div><div class="kpi-sub">${spyRetainers.length > activeSpiesUi.length ? `暗探可用 ${activeSpiesUi.length}/${spyRetainers.length}` : `暗探 ${activeSpiesUi.length} 名`}${spyDoneThisMonth ? " · 本月已動" : ""}</div></div>
      </div>
      ${renderSubTabBar("mansion1", [
        { label: "總管、僕衛與養生" },
        { label: "門客、幕僚與藏書", badge: `${retainers.length}/${GameEngine.getMaxRetainers()}` },
        { label: "私獄地牢與暗探網", badge: captives.length ? `押${captives.length}` : (activeSpiesUi.length ? `探${activeSpiesUi.length}` : (spyRetainers.length ? `休${spyRetainers.length}` : "")) }
      ])}
    `;

    if (sub1 === 0) {
      const bgNpcCands = st.npcs.filter(n => n.alive && !n.abductedByNpcId && !(n.imprisonedMonths > 0) && !n.pregnancy && (n.isRetainer || n.isSpouse || n.isSideConsort) && n.clanId !== "clan_bandit" && !GameEngine.isBloodFeudEnemy(n) && (n.stats?.mar || 0) >= 50).sort((a, b) => (b.stats?.mar || 0) - (a.stats?.mar || 0));
      const bgChildCands = st.children.filter(c => c.alive && !c.expelled && !c.splitOut && !c.inPalace && !c.abductedByNpcId && !c.pregnancy && c.age >= 15 && (c.stats?.mar || 0) >= 50).sort((a, b) => (b.stats?.mar || 0) - (a.stats?.mar || 0));
      const curBgKey = curBg ? `${curBg.type}:${curBg.id}` : "";
      const hasApoth = (st.mansion.warm_spring || 0) >= 1 || (st.mansion.main_hall || 0) >= 2 || st.shops.some(s => s.typeId === "shop_perfume");
      const brewDone = st.tonicBrewMonth === (st.date.year * 100 + st.date.month);
      const longTargets = st.npcs.filter(n => n.alive && !n.abductedByNpcId && !(n.imprisonedMonths > 0) && !GameEngine.isBloodFeudEnemy(n) && (n.isSpouse || n.isSideConsort || n.isSwornBrother));
      return `
        ${topBar1}
        <div class="grid-2" style="margin-bottom:14px;">
          <div class="section-band band-gold" style="margin-bottom:0;">
            <div class="section-band-head"><h4 class="section-band-title">府邸總管自動減負</h4><span class="pill ${unlocked ? "pill-jade" : "pill-crimson"}">${unlocked ? "正房 Lv.2+ 已啟用" : "需正房 Lv.2"}</span></div>
            <p class="section-desc">${unlocked ? "總管已就位，可自由勾選每月自動處理之繁瑣家務。" : "請先將「正房主宅」修繕至 Lv.2 以延請總管代勞。"}</p>
            <div style="display:flex; flex-direction:column; gap:10px; font-size:14px;">
              <label style="display:flex; align-items:center; gap:9px; cursor:pointer;"><input type="checkbox" ${!unlocked ? "disabled" : ""} ${st.stewardAuto.autoBuyGrain ? "checked" : ""} onchange="GameEngine.toggleStewardAuto('autoBuyGrain', this.checked)"><span>月末存糧低於 20 擔自動按時價（當前 ${Math.round(70 * (GameEngine.getDynastyEra().grainPriceMult || 1.0))} 兩）購入 55 擔防斷糧</span></label>
              <label style="display:flex; align-items:center; gap:9px; cursor:pointer;"><input type="checkbox" ${!unlocked ? "disabled" : ""} ${st.stewardAuto.greetFollowed ? "checked" : ""} onchange="GameEngine.toggleStewardAuto('greetFollowed', this.checked)"><span>每月自動遣僕向全部關注人物致意問候（全員友誼 +1）</span></label>
              <label style="display:flex; align-items:center; gap:9px; cursor:pointer;"><input type="checkbox" ${!unlocked ? "disabled" : ""} ${st.stewardAuto.carePregnant ? "checked" : ""} onchange="GameEngine.toggleStewardAuto('carePregnant', this.checked)"><span>自動照料府中有孕伴侶與族人（每日額外穩定胎象）</span></label>
            </div>
          </div>
          <div class="section-band band-cyan" style="margin-bottom:0;">
            <div class="section-band-head"><h4 class="section-band-title">宅邸僕衛、玄影暗衛與風水</h4><span class="pill pill-cyan">風水 Lv.${st.fengshui || 0}</span></div>
            <p class="section-desc" style="margin-bottom:6px;">府邸男僕：<strong>${st.servants || 0} 名</strong>（月俸 4兩/名 · 助益康復） ｜ 護院：<strong>${st.guards || 0} 名</strong>（月俸 6兩/名 · 戰力 +${(st.guards || 0) * 5}）</p>
            <p class="section-desc" style="margin-bottom:6px;">玄影暗衛：<strong>Lv.${st.escortLevel || 0}/3</strong>（戰力 +${(st.escortLevel || 0) * 6} · 突圍掩護 +${(st.escortLevel || 0) * 6}%）
              ${(st.escortLevel || 0) < 3 ? `<button class="btn btn-sm btn-gold" style="margin-left:6px;" ${!!st.player.abductedByNpcId || st.resources.silver < 180 * ((st.escortLevel || 0) + 1) || st.player.stamina < 8 ? "disabled" : ""} onclick="GameEngine.trainShadowEscort()">${st.player.abductedByNpcId ? "家主遭擄暫不可訓衛" : `訓練 Lv.${(st.escortLevel || 0) + 1} (${180 * ((st.escortLevel || 0) + 1)}兩 · 8體力)`}</button>` : '<span class="pill pill-jade" style="margin-left:6px;">已滿階</span>'}
            </p>
            <p class="section-desc" style="margin-bottom:6px;">祖墳宅邸風水：<strong>Lv.${st.fengshui || 0}</strong>（每月額外增聲望 +${(st.fengshui || 0) * 2}）</p>
            ${(st.gambleAddiction || 0) > 0 ? `<p style="color:var(--crimson); margin:0 0 6px; font-size:13px;">當前賭癮：<strong>${st.gambleAddiction}%</strong> <button class="btn btn-sm btn-jade" style="margin-left:6px;" ${!!st.player.abductedByNpcId || (st.mansion.ancestral_hall || 0) < 1 || st.player.stamina < 9 ? "disabled" : ""} onclick="GameEngine.cureGambleAddiction()">${st.player.abductedByNpcId ? "家主遭擄暫不可戒賭" : "宗祠跪香戒賭 (-9體力 · -9%)"}</button></p>` : ""}
            <p style="color:var(--cyan); margin:0; font-size:12.5px;">提示：於「九州人物」尋訪「牙行掌櫃」僱僕衛，或尋「風水師」勘察風水。</p>
          </div>
        </div>

        <div class="section-band band-gold">
          <div class="section-band-head">
            <h4 class="section-band-title">家主貼身親衛指派 · 寸步不離護駕</h4>
            <div class="section-band-meta">
              ${curBgEnt
                ? `<span class="pill pill-jade">當值：${esc(curBgEnt.name)}（武藝 ${curBgEnt.stats?.mar || 50}${curBgEnt.horseName ? ` · ${esc(curBgEnt.horseName)}` : ""}）</span><span class="pill pill-gold">戰力 +${curBgPower} · 護駕 +10%</span>`
                : `<span class="pill">尚未委任貼身親衛</span>`}
            </div>
          </div>
          <p class="section-desc">委任一名武藝 ≥ 50 且未懷孕之門客、正側室或成年子嗣（≥15歲）充任貼身親衛：實戰依武藝 ×16%（配良駒再 +5）直接灌注戰力，危急事件勝算 +10%，按月增好感 +2 與武藝 +1。</p>
          <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
            <span style="font-size:13.5px; color:var(--gold);">委任人選：</span>
            <select id="personal-bodyguard-select" class="ledger-select" ${st.player.abductedByNpcId ? "disabled" : ""} onchange="GameEngine.assignPersonalBodyguard(this.value)" style="min-width:250px;">
              <option value="">暫不委任貼身親衛</option>
              ${bgNpcCands.map(n => `<option value="npc:${n.id}" ${curBgKey === `npc:${n.id}` ? "selected" : ""}>${n.isSpouse ? "正室" : (n.isSideConsort ? "側君" : "門客")}：${esc(n.name)}（武藝 ${n.stats.mar}${n.horseName ? ` · ${esc(n.horseName)}` : ""} · 戰力+${Math.round(n.stats.mar * 0.16) + (n.horseId ? 5 : 0)}）</option>`).join("")}
              ${bgChildCands.map(c => `<option value="child:${c.id}" ${curBgKey === `child:${c.id}` ? "selected" : ""}>族嗣：${esc(c.name)}（${c.age}歲 · 武藝 ${c.stats.mar}${c.horseName ? ` · ${esc(c.horseName)}` : ""} · 戰力+${Math.round(c.stats.mar * 0.16) + (c.horseId ? 5 : 0)}）</option>`).join("")}
            </select>
            ${!bgNpcCands.length && !bgChildCands.length ? `<span style="font-size:12.5px; color:var(--crimson);">尚無武藝 ≥ 50 之府中門客、正側室或成年子嗣。</span>` : ""}
          </div>
        </div>

        <div class="section-band band-jade">
          <div class="section-band-head">
            <h4 class="section-band-title">宗族秘藥養生館 · 延壽與保胎秘方</h4>
            <span class="pill ${brewDone ? "pill-jade" : "pill-gold"}">${brewDone ? "本月藥爐已封" : `每月限煉一劑 · 累計 ${st.tonicsBrewed || 0} 劑`}</span>
          </div>
          <p class="section-desc">${hasApoth ? "藥爐火候已備，可按月熬製延壽膏（每人至多延壽 +10 歲）或全府安胎固本秘藥。" : '<span style="color:var(--crimson);">須先修復「暖閣湯池 Lv.1」、「正房主宅 Lv.2」或名下置辦「玉露香粉店」方可開爐煉藥。</span>'}</p>
          <div class="action-strip">
            <span style="font-size:13px; color:var(--gold);">延壽膏進補對象：</span>
            <select id="tonic-longevity-target" class="ledger-select" style="flex:1; min-width:220px;">
              <option value="player">家主 ${esc(st.player.name)}（${st.player.age}/${st.player.lifespan}歲 · 延壽 ${st.player.longevityDoses || 0}/2）</option>
              ${longTargets.map(n => `<option value="${n.id}">${esc(n.name)}（${n.isSpouse ? "正室" : (n.isSideConsort ? "側君" : "金蘭")} · ${n.age}/${n.lifespan}歲 · 延壽 ${n.longevityDoses || 0}/2）</option>`).join("")}
            </select>
          </div>
          <div class="grid-2">
            ${CLAN_TONICS.map(t => `
              <div class="sub-card" style="margin:0;">
                <h4 style="font-size:14px; margin:0 0 5px;">${esc(t.name)} <span class="pill pill-gold">${t.cost}兩 · ${t.grainCost}糧</span></h4>
                <p style="font-size:12.5px; margin:0 0 8px;">${esc(t.desc)}</p>
                <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || !hasApoth || brewDone || st.resources.silver < t.cost || st.resources.grain < t.grainCost || st.player.stamina < t.stamina ? "disabled" : ""} onclick="GameEngine.brewClanTonic('${t.id}', ${t.supportsTarget ? "document.getElementById('tonic-longevity-target')?.value || 'player'" : "null"})">${st.player.abductedByNpcId ? "家主遭擄暫不可煉藥" : (!hasApoth ? "需湯池/正房Lv.2/香粉店" : (brewDone ? "本月已煉藥" : `開爐煉製 (-${t.stamina}體力)`))}</button>
              </div>
            `).join("")}
          </div>
        </div>
      `;
    }

    if (sub1 === 1) {
      const allBooks = ITEM_CATALOG.filter(i => i.type === "book");
      const schoolKidsL = st.children.filter(c => c.alive && !c.expelled && !c.splitOut && !c.inPalace && !c.abductedByNpcId && c.age >= 5 && c.age <= 18);
      const autoOnCnt = schoolKidsL.filter(c => c.autoLibraryRead).length;
      const advRetainers = retainers.filter(r => r.clanId !== "clan_bandit" && !r.abductedByNpcId && !(r.imprisonedMonths > 0) && !GameEngine.isBloodFeudEnemy(r) && !r.pregnancy && (r.stats?.sch || 0) >= 55);
      const advClans = st.clans.filter(c => c.id !== "clan_bandit");
      const advCurTier = GameEngine.getSocialStatus(st).tier;
      const advDoneYr = st.advisorRecYear === st.date.year;
      return `
        ${topBar1}
        <div class="section-band band-gold">
          <div class="section-band-head">
            <h4 class="section-band-title">家族門客職司委任（月俸 22兩/名）</h4>
            <span class="pill pill-gold">現有 ${retainers.length} / ${GameEngine.getMaxRetainers()} 名</span>
          </div>
          ${retainers.length
            ? `<div class="grid-2">${retainers.map(r => {
                const rCrisis = !!(r.abductedByNpcId || (r.imprisonedMonths || 0) > 0);
                const rFeud = GameEngine.isBloodFeudEnemy(r);
                return `
                <div class="sub-card" style="margin:0;">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; gap:6px; flex-wrap:wrap;">
                    <strong><span class="inline-npc" onclick="GameUI.openNpcDetail('${r.id}')">${esc(r.name)}</span>${r.recommendedOffice ? ' <span class="pill pill-jade">舉薦在官</span>' : ""}${rCrisis ? ' <span class="pill pill-crimson">身陷險境</span>' : ""}</strong>
                    <span class="pill pill-cyan">文${r.stats.lit} 武${r.stats.mar} 商${r.stats.com} 計${r.stats.sch}</span>
                  </div>
                  <select ${!!st.player.abductedByNpcId || rCrisis || rFeud ? "disabled" : ""} onchange="GameEngine.assignRetainerDuty('${r.id}', this.value)" class="ledger-select" style="width:100%; margin-bottom:6px;">
                    ${Object.values(RETAINER_DUTIES).map(d => `<option value="${d.id}" ${(r.retainerDuty || "none") === d.id ? "selected" : ""}>${d.name} — ${d.desc.slice(0, 18)}……</option>`).join("")}
                  </select>
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    ${!r.recommendedOffice && r.clanId !== "clan_bandit" && !rFeud && Math.max(st.player.officialRank || 0, st.player.retiredOfficial?.rank || 0) >= 6 ? `<button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || r.pregnancy || rCrisis ? "disabled" : ""} onclick="GameEngine.recommendForOffice('retainer','${r.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可保舉" : (rCrisis ? "身陷險境暫不出仕" : (r.pregnancy ? "孕期暫不出仕" : "保舉出仕 (100兩)"))}</button>` : ""}
                    ${r.recommendedOffice ? `<button class="btn btn-sm btn-crimson" ${!!st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.recallClanOfficial('retainer','${r.id}')">辭官歸府</button>` : ""}
                  </div>
                </div>
              `;
              }).join("")}</div>`
            : `<div class="sub-card" style="margin:0; border-color:rgba(229,193,123,0.38); background:rgba(229,193,123,0.05);">
                <p class="section-desc" style="margin:0 0 8px;">尚未延攬門客（目前席位上限 <strong>${GameEngine.getMaxRetainers()}</strong> 名${GameEngine.getMaxRetainers() === 0 ? " · 尚須先購置民居開通席位" : ""}）。取得門客三步走：</p>
                <p style="margin:0 0 10px; font-size:13px; color:var(--text-sub); line-height:1.7;">
                  1. 至「產業 → 商鋪、民居與錢莊 → 民居招租」購置城中民居（每處 +2 門客席位；家族晉升 4 階額外免費 +2 席）。<br>
                  2. 至「九州人物」挑選合乎門第之才俊，透過拜訪、贈禮或專行友情將友誼提升至 40 以上（未平寨前黑風匪眾須 80）。<br>
                  3. 點入該人物詳情頁耗 150 兩安家銀點擊「招為家族門客」（日常隨機事件「茶樓奇士拜門」亦有機會免費招納）。
                </p>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  <button class="btn btn-sm btn-gold" onclick="GameUI.openModal('industry', 0); GameUI.setSubTab('industry0', 1);">前往產業購置民居（擴充席位）</button>
                  <button class="btn btn-sm btn-primary" onclick="GameUI.openModal('people', 0);">前往九州人物挑選才俊</button>
                </div>
              </div>`}
          ${retainers.length > 0 && retainers.length >= GameEngine.getMaxRetainers() ? `
            <div style="margin-top:8px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; font-size:12.8px; color:var(--text-sub);">
              <span>門客席位已滿（${retainers.length}/${GameEngine.getMaxRetainers()}），可再購置城中民居擴充席位（每處 +2 席）。</span>
              <button class="btn btn-sm btn-gold" onclick="GameUI.openModal('industry', 0); GameUI.setSubTab('industry0', 1);">購置民居擴席</button>
            </div>
          ` : ""}
        </div>

        <div class="section-band band-gold">
          <div class="section-band-head">
            <h4 class="section-band-title">運籌幕府 · 舉薦高計謀門客任客座幕僚</h4>
            <span class="pill ${advDoneYr ? "pill-jade" : "pill-gold"}">${advDoneYr ? "本年已舉薦" : `累計 ${st.advisorsRecommended || 0} 次 · 每年 1 次`}</span>
          </div>
          <p class="section-desc">擇計謀 ≥ 55 之非匪門客赴九州望族或洛京宗室客座參贊軍政（門客仍忠於本府）：立得關係 +8、聘禮 +160 兩起、聲望 +7、權勢 +6；舉薦予洛京宗室更額外消忌 -8、政績 +7。</p>
          ${advRetainers.length ? `
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
              <select id="adv-retainer-id" class="ledger-select">
                ${advRetainers.map(r => `<option value="${r.id}">${esc(r.name)}（計謀 ${r.stats.sch}）</option>`).join("")}
              </select>
              <select id="adv-clan-id" class="ledger-select">
                ${advClans.map(cl => {
                  const reqT = cl.id === "clan_crown" ? 3 : 2;
                  const lockTag = advCurTier < reqT ? ` · 需第${reqT}階${SOCIAL_STRATA[reqT].title}` : "";
                  return `<option value="${cl.id}" ${advCurTier < reqT ? "disabled" : ""}>${esc(cl.name)}（關係 ${cl.relation}${cl.id === "clan_crown" ? " · 消忌-8/政績+7" : ""}${lockTag}）</option>`;
                }).join("")}
              </select>
              <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || advCurTier < 2 || advDoneYr || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.recommendRetainerAdvisor(document.getElementById('adv-retainer-id')?.value, document.getElementById('adv-clan-id')?.value)">${st.player.abductedByNpcId ? "家主遭擄暫不可舉薦" : (advCurTier < 2 ? "需第2階城中體面" : (advDoneYr ? "本年已舉薦" : "致書舉薦幕僚 (7體力)"))}</button>
            </div>
          ` : `<span style="font-size:13px; color:var(--gold);">尚無計謀 ≥ 55 之非匪門客，延攬高計謀賢才入府即可開啟。</span>`}
        </div>

        <div class="section-band band-cyan">
          <div class="section-band-head">
            <h4 class="section-band-title">府邸藏書閣 · 典籍入庫與族嗣自動借閱</h4>
            <div class="section-band-meta">
              <span class="pill ${libLv >= 1 ? "pill-jade" : "pill-crimson"}">藏書閣 Lv.${libLv} · 已藏 ${archived.length}/${libCap} 冊</span>
              ${libLv >= 1 && schoolKidsL.length ? `<button class="btn btn-sm btn-jade" onclick="GameEngine.setChildLibraryRead('all', true)">全員開啟借閱 (${autoOnCnt}/${schoolKidsL.length})</button>` : ""}
            </div>
          </div>
          <p class="section-desc">${libLv >= 1
            ? `典籍入庫後，已開「自動借閱」之 5–18 歲族嗣每月自動研讀（每冊月增對應才學 +${libLv >= 4 ? 3 : 2}；累計自動借閱 ${st.libraryAutoReadsDone || 0} 次）。`
            : "須先修復「藏書閣」Lv.1（每級擴充 2 冊容量），方可將典籍入閣珍藏並供族嗣自動借閱。"}</p>
          <div class="grid-3">
            ${allBooks.map(bk => {
              const inLib = archived.includes(bk.id);
              const ownedCnt = st.inventory.items[bk.id] || 0;
              const full = archived.length >= libCap;
              return `<div class="sub-card" style="margin:0; ${inLib ? "border-color:var(--jade);" : ""}">
                <h4 style="font-size:13.5px; margin:0 0 4px;">${esc(bk.name)} ${inLib ? '<span class="pill pill-jade">已在閣</span>' : `<span class="pill pill-gold">${ownedCnt > 0 ? `行囊 ${ownedCnt}` : `${bk.price}兩`}</span>`}</h4>
                <p style="font-size:12px; margin:0 0 8px;">${esc(bk.desc)}</p>
                ${inLib
                  ? `<span style="font-size:12px; color:var(--jade);">全族子嗣皆可循環借閱</span>`
                  : `<button class="btn btn-sm ${ownedCnt > 0 ? "btn-jade" : "btn-primary"}" ${!!st.player.abductedByNpcId || libLv < 1 || full || (ownedCnt < 1 && st.resources.silver < bk.price) ? "disabled" : ""} onclick="GameEngine.depositBookToLibrary('${bk.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可入閣" : (libLv < 1 ? "需藏書閣Lv.1" : (full ? "架位已滿" : (ownedCnt > 0 ? "自囊免費入閣" : `購置入閣 (${bk.price}兩)`)))}</button>`}
              </div>`;
            }).join("")}
          </div>
        </div>
      `;
    }

    // Sub 2: Private Prison & Spy Network
    const prisonReady = (st.mansion.gate_wall || 0) >= 2 || (st.guards || 0) >= 2;
    const curSeasonP = st.date.year * 10 + Math.ceil(st.date.month / 3);
    const patrolDone = st.prisonPatrolSeason === curSeasonP;
    const fc = GameEngine.getSpyIntelForecast(st);
    const counterDone = st.spyCounterSeason === curSeasonP;
    return `
      ${topBar1}
      <div class="section-band band-crimson">
        <div class="section-band-head">
          <h4 class="section-band-title">世家私獄與府中地牢 · 緝拿細作與問獄處置</h4>
          <div class="section-band-meta">
            <span class="pill ${prisonReady ? "pill-jade" : "pill-crimson"}">${prisonReady ? `在押 ${captives.length}/3 · 結案 ${st.prisonersHandled || 0}` : "須塢堡圍牆 Lv.2 或護院 ≥ 2"}</span>
            <button class="btn btn-sm btn-crimson" ${!!st.player.abductedByNpcId || !prisonReady || patrolDone || captives.length >= 3 || st.resources.silver < 35 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.patrolCapturePrisoner()">${st.player.abductedByNpcId ? "家主遭擄暫不可巡防" : (patrolDone ? "本季已巡防" : (captives.length >= 3 ? "牢房已滿 (3/3)" : "巡防緝捕 (35兩 · 7體力)"))}</button>
          </div>
        </div>
        <p class="section-desc">${prisonReady
          ? (st.revenge?.resolved
            ? "每季遣護院生擒細作、暗樁或惡霸押入地牢；可擇「暗室審訊套秘（朝堂暗帳／計謀）」、「勒索贖銀」或「移交郡衙法辦（大增清譽政績並消忌憚）」。"
            : "每季遣護院生擒細作、匪探或惡霸押入地牢；可擇「暗室審訊套秘（血仇線索／計謀）」、「勒索贖銀」或「移交郡衙法辦（大增清譽政績並消忌憚）」。")
          : "修築「塢堡圍牆」達 Lv.2 或僱傭至少 2 名護院後，即可啟用府中地牢私獄。"}</p>
        ${captives.length
          ? `<div class="choice-stack">${captives.map(cp => `
              <div class="sub-card" style="margin:0;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
                  <div><strong style="color:var(--gold-bright); font-size:14.5px;">${esc(cp.label)}</strong> <span class="pill pill-crimson">第 ${cp.capturedYear} 年 ${cp.capturedMonth} 月緝獲</span></div>
                  <span style="font-size:12.5px; color:var(--text-sub);">罪狀：${esc(cp.crime)}</span>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  <button class="btn btn-sm btn-cyan" ${!!st.player.abductedByNpcId || st.player.stamina < 8 ? "disabled" : ""} onclick="GameEngine.resolvePrisoner('${cp.id}', 'interrogate')">${st.revenge?.resolved ? "暗室審訊 (8體力 · 計謀+2 · 暗帳/銀兩)" : "暗室審訊 (8體力 · 計謀+2 · 線索/暗帳)"}</button>
                  <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.resolvePrisoner('${cp.id}', 'ransom')">放人索贖銀 (+${cp.ransomMin}–${cp.ransomMax}兩 · 清譽-4)</button>
                  <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.resolvePrisoner('${cp.id}', 'handover')">移交郡衙法辦 (政績+7 · 清譽+7 · 忌憚-6)</button>
                </div>
              </div>
            `).join("")}</div>`
          : `<p style="margin:0; font-size:12.5px; color:var(--text-sub);">${prisonReady ? "目前地牢空置無犯，點擊右上按鈕即可遣護院巡防緝捕。" : "尚未啟用私獄牢房。"}</p>`}
      </div>

      <div class="section-band band-cyan">
        <div class="section-band-head">
          <h4 class="section-band-title">門閥情報網 · 暗探密諜指令（累計出動 ${st.spyMissionsDone || 0} 次）</h4>
          <span class="pill ${spyDoneThisMonth ? "pill-jade" : "pill-cyan"}">${spyDoneThisMonth ? "本月密諜已出動" : "每月限一次"}</span>
        </div>
        <p class="section-desc">${!spyRetainers.length
          ? "請先於「門客、幕僚與藏書」將至少一名門客調任為「暗探密諜」以啟動情報網。"
          : (!activeSpiesUi.length
            ? `現有暗探門客（${spyRetainers.map(s => esc(s.name)).join("、")}）正處孕期、遭擄、獄中或血仇狀態，暫無法出勤涉險。`
            : `可出勤暗探：<strong>${activeSpiesUi.map(s => esc(s.name)).join("、")}</strong>。按月親批五大密令，${st.revenge?.resolved ? "刺探朝政諸藩、套利商情、平息忌憚或削弱敵勢" : "追查血仇、套利商情、平息忌憚或削弱敵勢"}。`)}</p>
        <div style="display:flex; gap:7px; flex-wrap:wrap;">
          <button class="btn btn-sm btn-crimson" ${!!st.player.abductedByNpcId || !activeSpiesUi.length || spyDoneThisMonth || st.resources.silver < 35 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.dispatchClanSpy('intel_revenge')">${st.player.abductedByNpcId ? "家主遭擄暫不可派" : (st.revenge?.resolved ? "刺探朝政與諸藩 (35兩 · 7體力)" : "暗查血仇與朝政 (35兩 · 7體力)")}</button>
          <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || !activeSpiesUi.length || spyDoneThisMonth || st.resources.silver < 35 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.dispatchClanSpy('intel_market')">${st.player.abductedByNpcId ? "家主遭擄暫不可派" : "密探市肆套利 (35兩 · 7體力)"}</button>
          <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || !activeSpiesUi.length || spyDoneThisMonth || st.resources.silver < 45 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.dispatchClanSpy('intel_clean')">${st.player.abductedByNpcId ? "家主遭擄暫不可派" : "暗中平息風波 (45兩 · 7體力 · 忌憚-7)"}</button>
          <button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId || !activeSpiesUi.length || spyDoneThisMonth || st.resources.silver < 50 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.dispatchClanSpy('intel_sabotage')">${st.player.abductedByNpcId ? "家主遭擄暫不可派" : "策反外郡叛軍 (50兩 · 7體力 · 叛力-8)"}</button>
          <button class="btn btn-sm btn-plum" ${!!st.player.abductedByNpcId || !activeSpiesUi.length || spyDoneThisMonth || st.resources.silver < 45 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.dispatchClanSpy('intel_clan_dossier')">${st.player.abductedByNpcId ? "家主遭擄暫不可派" : "敵族密檔蒐證 (45兩 · 7體力 · 威勢-8)"}</button>
        </div>
      </div>

      <div class="section-band band-cyan">
        <div class="section-band-head">
          <h4 class="section-band-title">情報總司 · 九州動向預警與季節反制</h4>
          <span class="pill ${!fc?.unlocked ? "pill-crimson" : (counterDone ? "pill-jade" : "pill-cyan")}">${!fc?.unlocked ? "須委任非孕期暗探" : (counterDone ? `本季已反制 · 累計 ${st.spyCounterOpsDone || 0}` : `主探：${esc(fc.leadSpyName)}（計謀 ${fc.leadSpySch}）`)}</span>
        </div>
        ${fc?.unlocked ? `
          <div class="grid-3" style="margin-bottom:10px;">
            <div class="sub-card" style="margin:0; padding:8px 10px;"><div style="font-size:12px; color:var(--text-sub);">榜首非盟敵族</div><div style="font-size:13.5px; font-weight:700; color:var(--crimson); margin-top:2px;">${fc.topRival ? `${esc(fc.topRival.name)}（威勢 ${fc.topRival.power}）` : "九州望族盡已結盟"}</div></div>
            <div class="sub-card" style="margin:0; padding:8px 10px;"><div style="font-size:12px; color:var(--text-sub);">高利特產差價</div><div style="font-size:13.5px; font-weight:700; color:var(--gold-bright); margin-top:2px;">${fc.bestArbitrage ? `${esc(fc.bestArbitrage.goodName)}：${esc(fc.bestArbitrage.buyPref)}(${fc.bestArbitrage.buyPrice})→${esc(fc.bestArbitrage.sellPref)}(${fc.bestArbitrage.sellPrice})` : "市道平穩"}</div></div>
            <div class="sub-card" style="margin:0; padding:8px 10px;"><div style="font-size:12px; color:var(--text-sub);">叛軍熱點預警</div><div style="font-size:13.5px; font-weight:700; color:var(--cyan); margin-top:2px;">${fc.topRebel ? `${esc(fc.topRebel.name)} 叛勢 ${fc.topRebel.rebelPower}` : "九州叛軍皆已平定"}</div></div>
          </div>
          <p class="section-desc" style="color:var(--gold); margin-bottom:10px;">【暗樁綜評】${esc(fc.alertLine)}</p>
          <div class="grid-3">
            ${SPY_COUNTER_OPS.map(op => `
              <div class="sub-card" style="margin:0; padding:9px 10px;">
                <h4 style="font-size:14px; margin:0 0 4px;">${esc(op.name)} <span class="pill pill-gold">${op.cost}兩</span></h4>
                <p style="font-size:12px; margin:0 0 8px;">${esc(op.desc)}</p>
                <button class="btn btn-sm btn-cyan" ${!!st.player.abductedByNpcId || counterDone || st.resources.silver < op.cost || st.player.stamina < op.stamina ? "disabled" : ""} onclick="GameEngine.executeSpyCounterOp('${op.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可行" : (counterDone ? "本季已行反制" : `執行季節反制 (${op.stamina}體力)`)}</button>
              </div>
            `).join("")}
          </div>
        ` : `<p class="section-desc" style="margin:0;">指派至少一名非孕期門客司暗探後，即可即時預警敵族動向、叛軍熱點與跨郡商機，並每季動用暗樁反制強閥。</p>`}
      </div>
    `;
  }

  function renderIndustryTab(st, tab) {
    const tier = GameEngine.getClanTier(st.resources.reputation);

    // Tab 0: Shops, Houses, Bank Loans & Teahouse Salon (3 clean sub-tabs)
    if (tab === 0) {
      const sub0 = uiState.subTabs?.industry0 || 0;
      const retainers = st.npcs.filter(n => n.isRetainer && n.alive);
      const proj = GameEngine.getMonthlyFinanceProjection();
      const shopSyn = GameEngine.getShopSynergies();
      const activeSynIds = new Set(shopSyn.active.map(x => x.id));
      const loan = st.bankLoan && st.bankLoan.principal > 0 ? st.bankLoan : null;
      const teaStamp = st.date.year * 100 + st.date.month;
      const teaDone = st.teahouseMonth === teaStamp;

      const ledgerHeader = proj ? `
        <div class="kpi-strip">
          <div class="kpi-tile"><div class="kpi-label">預期月總入</div><div class="kpi-val val-jade">+${proj.totalIncome} 兩</div><div class="kpi-sub">商鋪 ${proj.shopProfit} · 農莊 ${proj.farmRent} · 俸祿 ${proj.offSalary + proj.fiefIncome}</div></div>
          <div class="kpi-tile"><div class="kpi-label">預期月總支</div><div class="kpi-val val-crimson">-${proj.totalExpense} 兩</div><div class="kpi-sub">府邸 ${proj.mansionUpkeep} · 門客 ${proj.retainerPay} · 僕衛 ${proj.troopUpkeep}</div></div>
          <div class="kpi-tile"><div class="kpi-label">預計月淨利</div><div class="kpi-val ${proj.netSilver >= 0 ? "" : "val-crimson"}">${proj.netSilver >= 0 ? "+" : ""}${proj.netSilver} 兩</div><div class="kpi-sub">${esc(proj.eraName || "")}</div></div>
          <div class="kpi-tile"><div class="kpi-label">糧草淨變化</div><div class="kpi-val ${proj.netGrain >= 0 ? "val-jade" : "val-crimson"}">${proj.netGrain >= 0 ? "+" : ""}${proj.netGrain} 擔/月</div><div class="kpi-sub">民居月租 +${proj.houseRent || 0} 兩</div></div>
        </div>
      ` : "";

      const topBar0 = `
        ${ledgerHeader}
        ${renderSubTabBar("industry0", [
          { label: "城中商鋪", badge: `${st.shops.length}/${tier.maxShops}` },
          { label: "民居招租與錢莊", badge: loan ? "有借款" : `${st.houses}處` },
          { label: "城中茶肆雅座", badge: teaDone ? "已赴" : "可品茗" }
        ])}
      `;

      if (sub0 === 0) {
        const upCands = st.shops.map(s => { const def = SHOP_TYPES.find(t => t.id === s.typeId); return (def && s.level < 5) ? Math.round(def.cost * 0.85 * s.level) : null; }).filter(x => x !== null).sort((a, b) => a - b);
        let discCnt = 0, discSum = 0;
        for (const c of upCands) { const dc = Math.round(c * 0.95); if (discSum + dc <= st.resources.silver) { discSum += dc; discCnt += 1; } else break; }
        const bCnt = discCnt >= 2 ? discCnt : (upCands.length && st.resources.silver >= upCands[0] ? 1 : 0);
        const bCost = discCnt >= 2 ? discSum : (upCands[0] || 0);
        const usedMgrIds = new Set(st.shops.map(s => s.managerNpcId).filter(Boolean));
        const idleMgrCnt = retainers.filter(r => !r.pregnancy && !r.abductedByNpcId && !(r.imprisonedMonths > 0) && !GameEngine.isBloodFeudEnemy(r) && !usedMgrIds.has(r.id)).length;
        const emptyShopCnt = st.shops.filter(s => !s.managerNpcId || !retainers.some(r => r.id === s.managerNpcId && !r.abductedByNpcId && !(r.imprisonedMonths > 0) && !GameEngine.isBloodFeudEnemy(r))).length;
        const canAutoMgr = Math.min(idleMgrCnt, emptyShopCnt);
        return `
          ${topBar0}
          <div class="action-strip">
            <span style="color:var(--gold-bright); font-size:14.5px; font-weight:700;">已購商鋪：${st.shops.length} / ${tier.maxShops} 間${shopSyn.profitBonus > 0 ? ` · 商幫聯營 +${Math.round(shopSyn.profitBonus * 100)}%` : ""}</span>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              ${canAutoMgr > 0 ? `<button class="btn btn-sm btn-jade" ${st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.autoAssignShopManagers()">一鍵補派掌櫃 (${canAutoMgr}鋪 · +18%)</button>` : ""}
              ${upCands.length ? `<button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || bCnt === 0 ? "disabled" : ""} onclick="GameEngine.batchUpgradeShops()">${st.player.abductedByNpcId ? "家主遭擄暫不可擴" : (bCnt >= 2 ? `一鍵擴建 (${bCnt}間 · ${bCost}兩 · 95折)` : (bCnt === 1 ? `一鍵擴建最平商鋪 (${bCost}兩)` : `一鍵擴建商鋪 (需${bCost}兩)`))}</button>` : ""}
            </div>
          </div>

          ${st.shops.length ? `
            <div class="section-band band-gold">
              <div class="section-band-head"><h4 class="section-band-title">名下商鋪管理</h4><span class="pill pill-jade">委派門客掌櫃月利 +18%</span></div>
              <div class="grid-3">
                ${st.shops.map(s => {
                  const def = SHOP_TYPES.find(x => x.id === s.typeId);
                  const upCost = Math.round(def.cost * 0.85 * s.level);
                  return `<div class="sub-card" style="margin:0;">
                    <h4 style="margin:0 0 5px; font-size:14.5px;">${esc(s.name)} <span class="pill pill-gold">Lv.${s.level}</span></h4>
                    <p style="font-size:12.5px; margin:0 0 8px;">${def.desc}</p>
                    <div style="margin-bottom:8px;">
                      <select ${st.player.abductedByNpcId ? "disabled" : ""} onchange="GameEngine.assignShopManager('${s.id}', this.value)" class="ledger-select" style="width:100%;">
                        <option value="">家主親理（未派門客）</option>
                        ${retainers.map(r => { const rFeud = GameEngine.isBloodFeudEnemy(r); const rLocked = !!(r.pregnancy || r.abductedByNpcId || (r.imprisonedMonths || 0) > 0 || rFeud); const rNote = rFeud ? " · 血仇" : (r.abductedByNpcId ? " · 遭擄中" : ((r.imprisonedMonths || 0) > 0 ? " · 獄中" : (r.pregnancy ? " · 孕期休養" : ""))); return `<option value="${r.id}" ${s.managerNpcId === r.id ? "selected" : ""} ${rLocked && s.managerNpcId !== r.id ? "disabled" : ""}>掌櫃：${esc(r.name)}（主屬性 ${r.stats[def.stat]}${rNote}）</option>`; }).join("")}
                      </select>
                    </div>
                    <button class="btn btn-sm" ${!!st.player.abductedByNpcId || s.level >= 5 || st.resources.silver < upCost ? "disabled" : ""} onclick="GameEngine.upgradeShop('${s.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可擴" : (s.level >= 5 ? "已滿級" : `擴建 (${upCost}兩)`)}</button>
                  </div>`;
                }).join("")}
              </div>
            </div>
          ` : ""}

          <div class="section-band band-gold">
            <div class="section-band-head"><h4 class="section-band-title">城中可購置商鋪目錄</h4><span class="pill pill-gold">共 ${SHOP_TYPES.length} 種行當</span></div>
            <div class="grid-3">
              ${SHOP_TYPES.map(def => `<div class="sub-card" style="margin:0;"><h4 style="margin:0 0 5px; font-size:14.5px;">${def.name} <span class="pill pill-jade">月利 ${def.baseProfit}+</span></h4><p style="font-size:12.5px; margin:0 0 9px;">${def.desc}</p><button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId || st.shops.length >= tier.maxShops || st.resources.silver < def.cost || (def.id === "shop_bank" && tier.rank < 3) ? "disabled" : ""} onclick="GameEngine.buyShop('${def.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可購" : (def.id === "shop_bank" && tier.rank < 3 ? "需 3 階縣中大戶" : (st.shops.length >= tier.maxShops ? "商鋪已達上限" : `購置開張 (${def.cost}兩)`))}</button></div>`).join("")}
            </div>
          </div>

          <div class="section-band band-jade">
            <div class="section-band-head">
              <h4 class="section-band-title">門閥商幫 · 跨業聯營組合</h4>
              <span class="pill pill-jade">已激活 ${shopSyn.active.length} / ${SHOP_SYNERGIES.length} 組${shopSyn.profitBonus > 0 ? ` · 總商利 +${Math.round(shopSyn.profitBonus * 100)}%` : ""}</span>
            </div>
            <div class="grid-2">
              ${SHOP_SYNERGIES.map(syn => {
                const on = activeSynIds.has(syn.id);
                return `<div class="sub-card" style="margin:0; ${on ? "border-color:var(--jade);" : "opacity:0.72;"}"><div style="display:flex; justify-content:space-between; align-items:center; gap:6px;"><strong>${syn.name}</strong><span class="pill ${on ? "pill-jade" : ""}">${on ? "已聯營生效" : syn.reqText}</span></div><p style="margin:4px 0 0; font-size:12.5px;">${syn.desc}</p></div>`;
              }).join("")}
            </div>
          </div>
        `;
      }

      if (sub0 === 1) {
        const curRentPol = HOUSE_RENT_POLICIES.find(x => x.id === (st.houseRentPolicy || "rent_std")) || HOUSE_RENT_POLICIES[1];
        const cap = GameEngine.getBankLoanCap(st);
        const hasBankShop = st.shops.some(s => s.typeId === "shop_bank");
        const ratePct = hasBankShop ? 4 : 5;
        const totalOwed = loan ? (loan.principal + (loan.interestAccrued || 0)) : 0;
        const overdue = loan && ((st.date.year * 12 + st.date.month) > (loan.dueYear * 12 + loan.dueMonth));
        return `
          ${topBar0}
          <div class="section-band band-jade">
            <div class="section-band-head">
              <h4 class="section-band-title">城中民居購置與對外招租策略</h4>
              <div class="section-band-meta">
                <span class="pill pill-gold">現有 ${st.houses} 處 · 門客席位 ${GameEngine.getMaxRetainers()} 名</span>
                <span class="pill pill-jade">預計月租 +${proj?.houseRent || 0} 兩</span>
              </div>
            </div>
            <p class="section-desc">購置民居可每處擴充 2 個門客席位，並按月對外招租生財；可依門風自由切換薄租博清譽、市價平租或精裝高租（現行：<strong>${esc(curRentPol.name)}</strong>）。</p>
            <div class="action-strip">
              <button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId || st.resources.silver < (260 + st.houses * 120) ? "disabled" : ""} onclick="GameEngine.buyHouse()">${st.player.abductedByNpcId ? "家主遭擄暫不可購" : `購置城中民居 (${260 + st.houses * 120}兩)`}</button>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                ${HOUSE_RENT_POLICIES.map(hp => `<button class="btn btn-sm ${(st.houseRentPolicy || "rent_std") === hp.id ? "btn-gold active" : ""}" title="${esc(hp.desc)}" onclick="GameEngine.setHouseRentPolicy('${hp.id}')">${esc(hp.name)} (${hp.silverPerHouse}兩/處${hp.cleanMonthly > 0 ? ` · 清譽+${hp.cleanMonthly}` : (hp.cleanMonthly < 0 ? ` · 清譽${hp.cleanMonthly}` : "")})</button>`).join("")}
              </div>
            </div>
          </div>

          <div class="section-band ${overdue ? "band-crimson" : "band-gold"}">
            <div class="section-band-head">
              <h4 class="section-band-title">通匯錢莊 · 世家借貸周轉</h4>
              <div class="section-band-meta">
                <span class="pill pill-gold">額度 ${cap} 兩 · 月息 ${ratePct}%${hasBankShop ? " (自營優惠)" : ""}</span>
                ${loan ? `<span class="pill ${overdue ? "pill-crimson" : "pill-gold"}">${overdue ? "已逾還款期！" : `第 ${loan.dueYear} 年 ${loan.dueMonth} 月到期`}</span>` : '<span class="pill pill-jade">帳目清白</span>'}
              </div>
            </div>
            ${loan
              ? `<p class="section-desc">當前欠款：本金 <strong>${loan.principal} 兩</strong> ＋ 應計息 <strong style="color:var(--crimson);">${loan.interestAccrued || 0} 兩</strong> ＝ 總計 <strong style="color:var(--gold-bright);">${totalOwed} 兩</strong>（六個月內本息清償即可免損商譽）。</p>
                 <div style="display:flex; gap:8px; flex-wrap:wrap;">
                   <button class="btn btn-sm btn-jade" ${st.resources.silver < Math.min(100, totalOwed) ? "disabled" : ""} onclick="GameEngine.repayBankLoan(${Math.min(100, totalOwed)})">先還 ${Math.min(100, totalOwed)} 兩</button>
                   <button class="btn btn-sm btn-gold" ${st.resources.silver < totalOwed ? "disabled" : ""} onclick="GameEngine.repayBankLoan()">全額清償 (${totalOwed} 兩 · 清譽+2)</button>
                 </div>`
              : (() => {
                  const loanUsedThisMonth = st.bankLoanMonth === (st.date.year * 100 + st.date.month);
                  const loanLocked = !!st.player.abductedByNpcId || loanUsedThisMonth;
                  return `<p class="section-desc">急缺現銀搶購低價行市、修築祖陵礦脈或操辦婚儀時，可向城中錢莊舉債六個月周轉（同時僅限一筆未清借款，每月限辦一次）。</p>
                 <div style="display:flex; gap:8px; flex-wrap:wrap;">
                   <button class="btn btn-sm btn-primary" ${loanLocked || cap < 150 ? "disabled" : ""} onclick="GameEngine.takeBankLoan(150)">${st.player.abductedByNpcId ? "家主遭擄暫不可借貸" : (loanUsedThisMonth ? "本月已舉債" : "借貸 150 兩")}</button>
                   <button class="btn btn-sm btn-primary" ${loanLocked || cap < 300 ? "disabled" : ""} onclick="GameEngine.takeBankLoan(300)">${st.player.abductedByNpcId ? "家主遭擄暫不可借貸" : (loanUsedThisMonth ? "本月已舉債" : "借貸 300 兩")}</button>
                   <button class="btn btn-sm btn-gold" ${loanLocked ? "disabled" : ""} onclick="GameEngine.takeBankLoan(${cap})">${st.player.abductedByNpcId ? "家主遭擄暫不可借貸" : (loanUsedThisMonth ? "本月已舉債" : `滿額借貸 (${cap} 兩)`)}</button>
                 </div>`;
                })()}
          </div>
        `;
      }

      // Sub 2: City Teahouse Salon
      const ownsTea = st.shops.some(s => s.typeId === "shop_tea");
      const teaSocUi = GameEngine.getSocialStatus(st);
      return `
        ${topBar0}
        <div class="section-band band-gold">
          <div class="section-band-head">
            <h4 class="section-band-title">城中茶肆雅座 · 品茗聽曲結交九州名流</h4>
            <div class="section-band-meta">
              ${ownsTea ? '<span class="pill pill-jade">自營清風茶肆 · 散座雅閣免費 / 花廳半價</span>' : ""}
              <span class="pill ${teaDone ? "pill-jade" : "pill-gold"}">${teaDone ? "本月已赴雅聚" : `每月 1 次 · 累計 ${st.teahouseVisitsDone || 0} 次`}</span>
            </div>
          </div>
          <div class="cg-banner cg-compact"><img src="${CG_BANNERS.teahouse_salon}" alt="城中水畔茶肆與戲台" onclick="GameUI.openLightbox('${CG_BANNERS.teahouse_salon}')" style="cursor:zoom-in;"><div class="cg-caption"><span>江南水畔茶肆雅座 · 聽戲品茗結九州名流</span><span>當前門第：第 ${teaSocUi.tier} 階·${esc(teaSocUi.title)}</span></div></div>
          <p class="section-desc">擇席品茗可定向結交合乎門第之市井奇人、寒門清流或世家名士並紓解心神：雅閣須達第 1 階「寒門士商」、天字花廳須達第 2 階「郡中望戶」。</p>
          <div class="grid-3">
            ${TEAHOUSE_SEATS.map(ts => {
              const effFee = ownsTea ? (ts.teaShopFree ? 0 : Math.round(ts.cost * 0.5)) : ts.cost;
              const tierLocked = teaSocUi.tier < (ts.minSocialTier || 0);
              const reqS = SOCIAL_STRATA[ts.minSocialTier || 0];
              return `
                <div class="sub-card" style="margin:0; ${tierLocked ? "opacity:0.78;" : ""}">
                  <h4 style="margin:0 0 5px; font-size:14.5px;">${esc(ts.name)}</h4>
                  <div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:6px;">
                    <span class="pill ${tierLocked ? "pill-crimson" : "pill-jade"}">${tierLocked ? `須${reqS.title}` : (ts.minSocialTier > 0 ? `門第已符` : "布衣可入")}</span>
                    <span class="pill ${effFee === 0 ? "pill-jade" : "pill-gold"}">${effFee === 0 ? "免茶銀" : `${effFee}兩`}</span>
                    <span class="pill pill-cyan">${ts.stamina}體力</span>
                  </div>
                  <p style="margin:0 0 8px; font-size:12px;">${esc(ts.desc)}</p>
                  <button class="btn btn-sm ${tierLocked ? "" : "btn-gold"}" ${!!st.player.abductedByNpcId || tierLocked || teaDone || st.resources.silver < effFee || st.player.stamina < ts.stamina ? "disabled" : ""} onclick="GameEngine.visitTeahouseSalon('${ts.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可往" : (tierLocked ? `需第${reqS.tier}階·${reqS.title}` : (teaDone ? "本月已品茗" : `入座品茗 (${effFee === 0 ? "免費" : `${effFee}兩`})`))}</button>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    // Tab 1: Suburban Farms, Procurement & Clan Mines (2 clean sub-tabs)
    if (tab === 1) {
      const sub1 = uiState.subTabs?.industry1 || 0;
      const farmCost = 360 + st.farms.length * 220;
      const proj = GameEngine.getMonthlyFinanceProjection();
      const irrLv = st.farmIrrigationLv || 0;
      const irrCost = 180 + irrLv * 140;
      const reliefDone = st.farmReliefMonth === (st.date.year * 100 + st.date.month);
      const reliefSilver = GameEngine.getWorldTrend().id === "trend_drought" ? 75 : 55;
      const curFarmSeasonUi = st.date.year * 10 + Math.ceil(st.date.month / 3);
      const farmFertDone = st.farmFertilizeSeason === curFarmSeasonUi;
      const farmFertCost = st.farms.length * 35;
      const procDone = st.farmProcureSeason === curFarmSeasonUi;
      const mines = st.clanMines || [];
      const canMineRank = tier.rank >= 2 || st.date.year >= 2;

      const topBar1 = `
        <div class="cg-banner cg-compact"><img src="${CG_BANNERS.farm_harvest}" alt="郊外農莊金秋豐稔" onclick="GameUI.openLightbox('${CG_BANNERS.farm_harvest}')" style="cursor:zoom-in;"><div class="cg-caption"><span>${esc(st.clanName)} · 郊外莊園、水利渠堰與山場礦脈</span><span>農莊 ${st.farms.length}/${tier.maxFarms} 座 · 存糧 ${Math.floor(st.resources.grain)} 擔</span></div></div>
        <div class="kpi-strip">
          <div class="kpi-tile"><div class="kpi-label">郊外農莊</div><div class="kpi-val">${st.farms.length} / ${tier.maxFarms} 座</div><div class="kpi-sub">預計月租 +${proj?.farmRent || 0} 兩</div></div>
          <div class="kpi-tile"><div class="kpi-label">水利與肥田</div><div class="kpi-val val-jade">水利 Lv.${irrLv}/3</div><div class="kpi-sub">${farmFertDone ? "本季全莊肥田 +30%" : "本季尚未肥田"}</div></div>
          <div class="kpi-tile"><div class="kpi-label">倉廩存糧</div><div class="kpi-val val-cyan">${Math.floor(st.resources.grain)} 擔</div><div class="kpi-sub">月淨變 ${(proj?.netGrain || 0) >= 0 ? "+" : ""}${proj?.netGrain || 0} 擔</div></div>
          <div class="kpi-tile"><div class="kpi-label">山場礦脈</div><div class="kpi-val">${mines.length} / ${CLAN_MINES.length} 處</div><div class="kpi-sub">月礦產 +${proj?.mineProfit || 0} 兩</div></div>
        </div>
        ${renderSubTabBar("industry1", [
          { label: "郊外農莊與官採", badge: `${st.farms.length}/${tier.maxFarms}` },
          { label: "九州山場礦脈", badge: `${mines.length}/${CLAN_MINES.length}` }
        ])}
      `;

      if (sub1 === 0) {
        const exCands = st.farms.filter(f => f.area < 10).map(f => 220 * f.area).sort((a, b) => a - b);
        let fDiscCnt = 0, fDiscSum = 0;
        for (const c of exCands) { const dc = Math.round(c * 0.95); if (fDiscSum + dc <= st.resources.silver) { fDiscSum += dc; fDiscCnt += 1; } else break; }
        const fbCnt = fDiscCnt >= 2 ? fDiscCnt : (exCands.length && st.resources.silver >= exCands[0] ? 1 : 0);
        const fbCost = fDiscCnt >= 2 ? fDiscSum : (exCands[0] || 0);
        return `
          ${topBar1}
          <div class="section-band band-jade">
            <div class="section-band-head">
              <h4 class="section-band-title">農莊營建、水利肥田與義倉平糶</h4>
              <div class="section-band-meta">
                ${exCands.length ? `<button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || fbCnt === 0 ? "disabled" : ""} onclick="GameEngine.batchExpandFarms()">${st.player.abductedByNpcId ? "家主遭擄暫不可墾" : (fbCnt >= 2 ? `一鍵擴墾 (${fbCnt}座 · ${fbCost}兩 · 95折)` : (fbCnt === 1 ? `擴墾最平農莊 (${fbCost}兩)` : `批次擴墾 (需${fbCost}兩)`))}</button>` : ""}
                <button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId || st.farms.length >= tier.maxFarms || st.resources.silver < farmCost ? "disabled" : ""} onclick="GameEngine.buyFarm()">${st.player.abductedByNpcId ? "家主遭擄暫不可購" : (st.farms.length >= tier.maxFarms ? "農莊已達上限" : `置辦新農莊 (${farmCost}兩)`)}</button>
              </div>
            </div>
            <p class="section-desc">佃農達 20 人自動設莊頭（產量 +15%）；興修水利永久增產（+${irrLv * 10}%），每季可一鍵肥田令全莊增產 +30%，並隨時切換三業配比。</p>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || !st.farms.length || irrLv >= 3 || st.resources.silver < irrCost || st.player.stamina < 8 ? "disabled" : ""} onclick="GameEngine.manageFarmProject('irrigate')">${st.player.abductedByNpcId ? "家主遭擄暫不可修" : (irrLv >= 3 ? "水利已滿 (Lv.3)" : (!st.farms.length ? "須先置辦農莊" : `興修水利 Lv.${irrLv + 1} (${irrCost}兩 · 8體力)`))}</button>
              <button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId || !st.farms.length || farmFertDone || st.resources.silver < farmFertCost || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.fertilizeAllFarms()">${st.player.abductedByNpcId ? "家主遭擄暫不可辦" : (!st.farms.length ? "須先置辦農莊" : (farmFertDone ? "本季已肥田 (+30%)" : `一鍵全莊肥田 (${farmFertCost}兩 · 7體力)`))}</button>
              <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || reliefDone || st.resources.grain < 25 ? "disabled" : ""} onclick="GameEngine.manageFarmProject('relief')">${st.player.abductedByNpcId ? "家主遭擄暫不可辦" : (reliefDone ? "本月已開倉平糶" : `開倉平糶 (-25擔糧 · +${reliefSilver}兩/聲望+7)`)}</button>
            </div>
          </div>

          <div class="section-band band-gold">
            <div class="section-band-head"><h4 class="section-band-title">名下農莊清單與三業切換</h4><span class="pill pill-gold">${st.farms.length} 座</span></div>
            ${!st.farms.length
              ? `<p class="section-desc" style="margin:0;">尚未置辦郊外農莊。購置農莊後流民會自動投奔開墾水田、茶樹與魚塘，源源提供白銀與軍糧。</p>`
              : `<div class="grid-2">${st.farms.map(f => {
                  const fd = proj?.farmDetails?.[f.id] || { rent: Math.round(f.farmers * 4.5), grain: Math.round(f.farmers * 2.2) };
                  const curFocus = f.focus || "grain";
                  return `<div class="sub-card" style="margin:0;">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
                      <h4 style="margin:0;">${esc(f.name)}</h4>
                      <div style="display:flex; gap:5px;">${f.hasSteward ? '<span class="pill pill-jade">莊頭 +15%</span>' : '<span class="pill">招佃中</span>'}${farmFertDone ? '<span class="pill pill-gold">肥田 +30%</span>' : ""}</div>
                    </div>
                    <p style="margin:0 0 8px; font-size:13px;">規模 ${f.area} 頃 · 農戶 ${f.farmers}/${f.area * 10} 戶 · 月產 <strong style="color:var(--gold-bright);">~${fd.rent} 兩</strong>、<strong style="color:var(--jade);">~${fd.grain} 擔</strong></p>
                    <div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:8px;">
                      ${FARM_FOCUS_MODES.map(m => `<button class="btn btn-sm ${curFocus === m.id ? "btn-gold active" : ""}" title="${esc(m.desc)}" onclick="GameEngine.setFarmFocus('${f.id}','${m.id}')">${esc(m.name)}</button>`).join("")}
                    </div>
                    <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || f.area >= 10 || st.resources.silver < (220 * f.area) ? "disabled" : ""} onclick="GameEngine.expandFarm('${f.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可墾" : (f.area >= 10 ? "已達十頃極限" : `開墾擴建 (${220 * f.area}兩)`)}</button>
                  </div>`;
                }).join("")}</div>`}
          </div>

          <div class="section-band band-gold">
            <div class="section-band-head">
              <h4 class="section-band-title">朝廷採辦與商號直供大單</h4>
              <span class="pill ${!st.farms.length ? "pill-crimson" : (procDone ? "pill-jade" : "pill-gold")}">${!st.farms.length ? "須置辦農莊" : (procDone ? "本季已履約" : `對口三業溢價 +25% · 累計 ${st.farmProcurementsDone || 0} 單`)}</span>
            </div>
            <div class="grid-2">
              ${FARM_PROCUREMENT_ORDERS.map(od => {
                const matched = st.farms.some(f => (f.focus || "grain") === od.matchFocus);
                const estPay = Math.round(od.baseSilver * (matched ? 1.25 : 1.0));
                const lack = !st.farms.length || procDone || st.resources.grain < od.grainCost || st.resources.silver < od.silverCost || st.player.stamina < od.stamina;
                return `
                  <div class="sub-card" style="margin:0; ${matched ? "border-color:var(--gold-bright);" : ""}">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px; flex-wrap:wrap;">
                      <h4 style="font-size:14px; margin:0;">${esc(od.name)}</h4>
                      <span class="pill ${matched ? "pill-gold" : ""}">${matched ? `溢價 +25% · 實收 ${estPay}兩` : `基準 ${estPay}兩`}</span>
                    </div>
                    <p style="font-size:12px; margin:0 0 8px;">${esc(od.desc)}</p>
                    <button class="btn btn-sm ${matched ? "btn-gold" : "btn-primary"}" ${!!st.player.abductedByNpcId || lack ? "disabled" : ""} onclick="GameEngine.fulfillFarmProcurement('${od.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可交付" : (!st.farms.length ? "須置辦農莊" : (procDone ? "本季已履約" : `交付大單 (${od.grainCost}糧${od.silverCost ? `·${od.silverCost}兩` : ""} · ${od.stamina}體力)`))}</button>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        `;
      }

      // Sub 1: Clan Mines
      return `
        ${topBar1}
        <div class="section-band band-gold">
          <div class="section-band-head">
            <h4 class="section-band-title">九州山場礦脈 · 勘礦採冶</h4>
            <span class="pill pill-gold">已領 ${mines.length}/${CLAN_MINES.length} 處 · 跨代永存</span>
          </div>
          <p class="section-desc">達「寒門立戶」(2階) 或立族滿第 2 年即可勘領官鹽、赤鐵、青銅與暖玉礦脈，源源提供月銀、聲望、軍功與沙場戰力。</p>
          <div class="grid-2">
            ${CLAN_MINES.map(mn => {
              const owned = mines.includes(mn.id);
              return `
                <div class="sub-card" style="margin:0; ${owned ? "border-color:var(--jade);" : ""}">
                  <h4 style="font-size:14.5px; margin:0 0 5px;">${esc(mn.name)} ${owned ? '<span class="pill pill-jade">開採中</span>' : `<span class="pill pill-gold">+${mn.baseProfit}兩/月</span>`}</h4>
                  <p style="font-size:12.5px; margin:0 0 8px;">${esc(mn.desc)}</p>
                  ${owned ? `<span style="font-size:12.5px; color:var(--jade);">已納入${esc(st.clanName)}永久山場產業，按月結算</span>` : `<button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || !canMineRank || st.resources.silver < mn.cost || st.player.stamina < mn.stamina ? "disabled" : ""} onclick="GameEngine.claimClanMine('${mn.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可勘領" : (canMineRank ? `勘領開採 (${mn.cost}兩 · ${mn.stamina}體力)` : "需寒門立戶或滿第2年")}</button>`}
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    // Tab 2: Commodity Market, Remote Branches, Caravans, Contracts, Guild & Canal (3 clean sub-tabs)
    if (tab === 2) {
      const sub2 = uiState.subTabs?.industry2 || 0;
      const curPref = st.prefectures.find(pr => pr.id === st.currentPrefId) || PREFECTURES[0];
      const gs = GameEngine.getMerchantGuildStatus(st);
      const hasFeeWaiver = st.doctrineId === "doc_commerce" || st.shops.some(s => s.typeId === "shop_bank") || !!gs.feeWaiver;
      const hasAbacus = (st.clanHeirlooms || []).includes("hl_abacus");
      const hasBranchHere = (st.clanBranches || []).includes(curPref.id);
      const taxShort = gs.isChairman ? "0% (會長免稅)" : (hasFeeWaiver ? "0% (免市稅)" : (st.courtFaction === "fac_shangfa" ? "2.5% (商閥減半)" : "5% 牙行市稅"));
      const monthStamp = st.date.year * 100 + st.date.month;
      const seasonStampG = st.date.year * 10 + Math.ceil(st.date.month / 3);
      const caravanDone = st.caravanDoneMonth === monthStamp;
      const contracts = st.tradeContracts || [];
      const totalGoodsHeld = Object.values(st.inventory.goods || {}).reduce((a, v) => a + (v || 0), 0);

      const topBar2 = `
        <div class="cg-banner cg-compact"><img src="${CG_BANNERS.canal_caravan}" alt="大運河漕運碼頭與商隊" onclick="GameUI.openLightbox('${CG_BANNERS.canal_caravan}')" style="cursor:zoom-in;"><div class="cg-caption"><span>九州商會總堂、運河貨殖行市與鏢局商隊</span><span>當前：${esc(curPref.name)}（特產：${esc(curPref.specialty)}）</span></div></div>
        <div class="kpi-strip">
          <div class="kpi-tile"><div class="kpi-label">身處郡城</div><div class="kpi-val">${esc(curPref.name)}</div><div class="kpi-sub">特產 ${esc(curPref.specialty)}（進貨-22%）</div></div>
          <div class="kpi-tile"><div class="kpi-label">市稅與倉貨</div><div class="kpi-val val-jade">${taxShort}</div><div class="kpi-sub">在倉貨物共 ${totalGoodsHeld} 件</div></div>
          <div class="kpi-tile"><div class="kpi-label">九州商會</div><div class="kpi-val val-cyan">${esc(gs.rank.title)}</div><div class="kpi-sub">貢獻 ${gs.contribution}${gs.nextRank ? ` / ${gs.nextRank.minContrib}` : " (頂階)"}</div></div>
          <div class="kpi-tile"><div class="kpi-label">商隊與長約</div><div class="kpi-val">${caravanDone ? "本月已發車" : "可派商隊"}</div><div class="kpi-sub">長約 ${contracts.length}/${TRADE_CONTRACT_CONFIG.maxActive} · 凱旋 ${st.caravansCompleted || 0} 次</div></div>
        </div>
        ${renderSubTabBar("industry2", [
          { label: "行市買賣與別院調撥", badge: totalGoodsHeld ? `倉${totalGoodsHeld}` : "" },
          { label: "商隊押運與長約", badge: !caravanDone ? "可發車" : "" },
          { label: "商會總堂與運河漕運", badge: esc(gs.rank.title) }
        ])}
      `;

      if (sub2 === 0) {
        const arb = GameEngine.getPrefectureArbitrageSummary(st);
        const selNetPrefId = (arb.networkPrefs.find(np => !np.isCurrent) || arb.networkPrefs[0])?.id || st.homePrefId;
        return `
          ${topBar2}
          <div class="section-band band-cyan">
            <div class="section-band-head">
              <h4 class="section-band-title">九州商路行情預警與別院遠程調撥</h4>
              <span class="pill pill-cyan">據點 ${arb.networkPrefs.length} 郡 · 累計 ${st.branchTradesDone || 0} 次</span>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px; font-size:12.5px;">
              <span class="pill pill-crimson">暴漲高拋：${arb.hotSells.length ? arb.hotSells.map(x => `${esc(x.name)}(均${x.price}兩·倉${x.held})`).join("、") : "暫無暴漲"}</span>
              <span class="pill pill-jade">暴跌抄底：${arb.bargainBuys.length ? arb.bargainBuys.map(x => `${esc(x.name)}(均${x.price}兩·產:${x.origins.join("/")})`).join("、") : "暫無暴跌"}</span>
            </div>
            <div class="action-strip" style="margin-bottom:0;">
              <select id="remote-trade-pref" class="ledger-select" style="flex:1; min-width:180px;">
                ${arb.networkPrefs.map(np => `<option value="${np.id}" ${np.id === selNetPrefId ? "selected" : ""}>${esc(np.name)}（特產:${esc(np.specialty)} · 腳力${np.courierFeePct}%${np.lordName ? ` · ${esc(np.lordName)}` : ""}${np.garrisonShielded ? " · 護商" : ""}${np.rebelHazard ? " · 賊稅+3%" : ""}）</option>`).join("")}
              </select>
              <select id="remote-trade-good" class="ledger-select">
                ${TRADE_GOODS.map(g => `<option value="${g.id}">${esc(g.name)}（倉${st.inventory.goods[g.id] || 0}${g.unit} · 均${st.marketPrices[g.id]?.price || g.basePrice}兩）</option>`).join("")}
              </select>
              <div style="display:flex; gap:5px; flex-wrap:wrap;">
                <button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.remoteBranchTrade(document.getElementById('remote-trade-pref')?.value, document.getElementById('remote-trade-good')?.value, 1, true)">${st.player.abductedByNpcId ? "遭擄暫禁" : "遠買 1"}</button>
                <button class="btn btn-sm" ${!!st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.remoteBranchTrade(document.getElementById('remote-trade-pref')?.value, document.getElementById('remote-trade-good')?.value, 5, true)">${st.player.abductedByNpcId ? "遭擄暫禁" : "遠買 5"}</button>
                <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.remoteBranchTrade(document.getElementById('remote-trade-pref')?.value, document.getElementById('remote-trade-good')?.value, 1, false)">${st.player.abductedByNpcId ? "遭擄暫禁" : "遠賣 1"}</button>
                <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.remoteBranchTrade(document.getElementById('remote-trade-pref')?.value, document.getElementById('remote-trade-good')?.value, 999999, false)">${st.player.abductedByNpcId ? "遭擄暫禁" : "遠程全拋"}</button>
              </div>
            </div>
          </div>

          <div class="section-band band-gold">
            <div class="section-band-head">
              <h4 class="section-band-title">${esc(curPref.name)}本地貨殖行市（產地進貨 -22%）</h4>
              <div class="section-band-meta">
                ${hasAbacus ? '<span class="pill pill-gold">如意算盤 -5%</span>' : ""}
                ${hasBranchHere ? '<span class="pill pill-cyan">本郡別院 -4%</span>' : ""}
                ${gs.buyDiscount > 0 ? `<span class="pill pill-gold">商會 -${Math.round(gs.buyDiscount * 100)}%</span>` : ""}
              </div>
            </div>
            <div class="grid-2">
              ${TRADE_GOODS.map(g => {
                const loc = GameEngine.getLocalCommodityPrice(g.id);
                const held = st.inventory.goods[g.id] || 0;
                const tCls = loc.trend === "暴漲" ? "pill pill-crimson" : (loc.trend === "暴跌" ? "pill pill-jade" : "pill");
                const locCls = loc.isOrigin ? "pill pill-jade" : (loc.tag === "異地緊俏" ? "pill pill-gold" : "pill");
                const priceLabel = (loc.buyPrice && loc.buyPrice < loc.price) ? `進 ${loc.buyPrice} / 售 ${loc.price} 兩/${g.unit}` : `${loc.price} 兩/${g.unit}`;
                return `<div class="sub-card" style="margin:0; ${loc.isOrigin ? "border-color:rgba(79,168,130,0.45);" : ""}">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:6px;">
                    <h4 style="margin:0; font-size:14.5px;">${g.name} <span class="${tCls}">${loc.trend}</span> <span class="${locCls}">${loc.tag}</span></h4>
                    <strong style="color:var(--gold-bright); font-size:14.5px;">${priceLabel}</strong>
                  </div>
                  <p style="font-size:12.5px; margin:0 0 8px;">均價 ${loc.baseMarket}兩 · 產地：${g.specialtyKey} · 庫存：${held}${g.unit} · 餘貨：${loc.remainingStock}/${loc.monthlyBuyCap}</p>
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId || loc.remainingStock < 1 ? "disabled" : ""} onclick="GameEngine.tradeCommodity('${g.id}', 1, true)">買 1</button>
                    <button class="btn btn-sm" ${!!st.player.abductedByNpcId || loc.remainingStock < 1 ? "disabled" : ""} onclick="GameEngine.tradeCommodity('${g.id}', 5, true)">買 5</button>
                    <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || held < 1 ? "disabled" : ""} onclick="GameEngine.tradeCommodity('${g.id}', 1, false)">賣 1</button>
                    <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || held < 1 ? "disabled" : ""} onclick="GameEngine.tradeCommodity('${g.id}', ${held}, false)">全拋</button>
                  </div>
                </div>`;
              }).join("")}
            </div>
          </div>
        `;
      }

      if (sub2 === 1) {
        const allyCount = st.clans.filter(c => (c.allied || c.bloodPact) && c.id !== "clan_bandit").length;
        const era = GameEngine.getDynastyEra();
        const eraSafetyMod = (era.raidMult || 1.0) > 1.1 ? -6 : ((era.raidMult || 1.0) < 0.9 ? 5 : 0);
        const hasBlade = (st.clanHeirlooms || []).includes("hl_blade");
        const fiefMarketBonus = (st.fief.buildings?.fief_market || 0) * 3;
        const escortKids = st.children.filter(c => c.alive && !c.expelled && !c.splitOut && !c.inPalace && !c.abductedByNpcId && !c.pregnancy && c.age >= 15);
        const escortRets = st.npcs.filter(n => n.alive && n.isRetainer && !n.abductedByNpcId && !(n.imprisonedMonths > 0) && !GameEngine.isBloodFeudEnemy(n) && !n.pregnancy);
        const eligibleClans = GameEngine.getAccessiblePeerClans(st).filter(c => (c.relation || 0) >= TRADE_CONTRACT_CONFIG.minRelation);
        const edMult = GameEngine.getImperialEdict(st).shopMult || 1.0;
        return `
          ${topBar2}
          <div class="section-band band-gold">
            <div class="section-band-head">
              <h4 class="section-band-title">跨郡商隊與九州鏢局押運</h4>
              <div class="section-band-meta">
                <span class="pill pill-cyan">累計凱旋 ${st.caravansCompleted || 0} · 押鏢 ${st.escortCaravansDone || 0}</span>
                <span class="pill ${caravanDone ? "pill-jade" : "pill-gold"}">${caravanDone ? "本月已發車" : "每月限派 1 次"}</span>
              </div>
            </div>
            <p class="section-desc">平安率受商才、武藝、護院（${st.guards || 0}名）、玄影（Lv.${st.escortLevel || 0}）、盟族（${allyCount}家）與封邑榷場（+${fiefMarketBonus}%）影響${gs.shopBonus > 0 ? `；商會「${esc(gs.rank.title)}」額外增利 +${Math.round(gs.shopBonus * 50)}%` : ""}。</p>
            <div class="action-strip">
              <strong style="font-size:13px; color:var(--gold-bright);">押運護鏢方案：</strong>
              <select id="caravan-escort-select" class="ledger-select" style="flex:1; min-width:240px;">
                <option value="">府中常規護衛（免鏢銀 · 遇匪保本 50–70%）</option>
                <option value="agency">九州鏢局保價押運（+${ESCORT_AGENCY_CONFIG.fee}兩 · 平安+${ESCORT_AGENCY_CONFIG.safeBonus}% · 遇匪賠95%）</option>
                ${escortKids.map(c => {
                  const kb = Math.min(22, Math.max(8, Math.round(8 + (c.stats.mar || 40) * 0.12 + (c.horseId ? 5 : 0))));
                  return `<option value="child:${c.id}">子嗣押鏢：${esc(c.name)}（武${c.stats.mar}${c.horseId ? " · 配駒+5%" : ""} · 平安+${kb}% · 軍功+5）</option>`;
                }).join("")}
                ${escortRets.map(r => {
                  const rb = Math.min(22, Math.max(8, Math.round(8 + (r.stats.mar || 40) * 0.12 + (r.horseId ? 5 : 0))));
                  return `<option value="retainer:${r.id}">門客押鏢：${esc(r.name)}（武${r.stats.mar}${r.horseId ? " · 配駒+5%" : ""} · 平安+${rb}% · 好感+6）</option>`;
                }).join("")}
              </select>
            </div>
            <div class="grid-2">
              ${CARAVAN_ROUTES.map(r => {
                const safeProb = Math.min(97, Math.max(35, Math.round(r.baseSafe + st.player.stats.com * 0.14 + st.player.stats.mar * 0.10 + (st.guards || 0) * 4 + (st.escortLevel || 0) * 6 + Math.min(15, allyCount * 3) + (hasBlade ? 8 : 0) + (st.clanStance === "stance_martial" ? 6 : 0) + fiefMarketBonus + eraSafetyMod)));
                return `<div class="sub-card" style="margin:0;">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:6px; flex-wrap:wrap;">
                    <h4 style="margin:0; font-size:14.5px;">${esc(r.name)} <span class="pill pill-cyan">${esc(r.path)}</span></h4>
                    <span class="pill ${safeProb >= 80 ? "pill-jade" : (safeProb >= 65 ? "pill-gold" : "pill-crimson")}">平安 ${safeProb}%</span>
                  </div>
                  <p style="font-size:12.5px; margin:0 0 8px;">${esc(r.desc)}</p>
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                    <span style="font-size:12.5px; color:var(--gold-bright);">貨本 ${r.capital} 兩 → 預計 ${r.minReturn}–${r.maxReturn} 兩+</span>
                    <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || caravanDone || st.resources.silver < r.capital || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.dispatchClanCaravan('${r.id}', document.getElementById('caravan-escort-select')?.value || '')">${st.player.abductedByNpcId ? "家主遭擄暫不可發隊" : (caravanDone ? "本月已出行" : `派遣商隊 (${r.capital}兩+ · 7體力)`)}</button>
                  </div>
                </div>`;
              }).join("")}
            </div>
          </div>

          <div class="section-band band-jade">
            <div class="section-band-head">
              <h4 class="section-band-title">九州特產跨年供貨合約（進行中 ${contracts.length}/${TRADE_CONTRACT_CONFIG.maxActive} · 履約 ${st.contractsCompleted || 0} 份）</h4>
              <span class="pill pill-gold">按金 ${TRADE_CONTRACT_CONFIG.deposit}兩 · 滿期賞 +${TRADE_CONTRACT_CONFIG.maturityBonus}兩</span>
            </div>
            <p class="section-desc">與關係 ≥ ${TRADE_CONTRACT_CONFIG.minRelation} 之友好世家簽訂 12 個月供貨長約，按月領穩定批發分紅，滿期另享歲末紅利。</p>
            ${contracts.length ? `
              <div class="grid-2" style="margin-bottom:10px;">
                ${contracts.map(ct => {
                  const pc = st.clans.find(c => c.id === ct.clanId);
                  const gd = TRADE_GOODS.find(g => g.id === ct.goodId);
                  const mCut = (pc && gd) ? Math.round((28 + gd.basePrice * 0.22 + (pc.allied ? 10 : 0)) * (1 + (st.player.stats.com || 40) * 0.004) * edMult) : 0;
                  return `<div class="sub-card" style="margin:0; border-color:var(--jade);">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                      <strong>${esc(ct.clanName)} · ${esc(ct.goodName)}</strong>
                      <span class="pill pill-jade">尚餘 ${ct.monthsLeft} 月</span>
                    </div>
                    <div style="font-size:12.5px; color:var(--text-sub); margin-bottom:6px;">預計月分紅 <strong style="color:var(--gold-bright);">+${mCut} 兩</strong> · 滿期 +${TRADE_CONTRACT_CONFIG.maturityBonus} 兩</div>
                    <button class="btn btn-sm btn-crimson" ${!!st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.cancelTradeContract('${ct.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可解約" : "提前解約 (退按金50兩 · 關係-6)"}</button>
                  </div>`;
                }).join("")}
              </div>
            ` : ""}
            ${contracts.length < TRADE_CONTRACT_CONFIG.maxActive ? (
              eligibleClans.length ? `
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                  <select id="trade-contract-clan" class="ledger-select">
                    ${eligibleClans.map(c => `<option value="${c.id}">${esc(c.name)}（關係 ${c.relation}${c.allied ? " · 商盟+10/月" : ""}）</option>`).join("")}
                  </select>
                  <select id="trade-contract-good" class="ledger-select">
                    ${TRADE_GOODS.map(g => `<option value="${g.id}">${esc(g.name)}（均${g.basePrice}兩 · 產${g.specialtyKey}）</option>`).join("")}
                  </select>
                  <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || st.resources.silver < TRADE_CONTRACT_CONFIG.deposit || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.signTradeContract(document.getElementById('trade-contract-clan')?.value, document.getElementById('trade-contract-good')?.value)">${st.player.abductedByNpcId ? "家主遭擄暫不可簽約" : `簽訂 12 月長約 (${TRADE_CONTRACT_CONFIG.deposit}兩 · 7體力)`}</button>
                </div>
              ` : `<p style="margin:0; font-size:13px; color:var(--gold);">尚無關係達 ${TRADE_CONTRACT_CONFIG.minRelation} 以上之友好世家，請先於「九州群英榜單 → 天下世家榜」遣使修好。</p>`
            ) : `<span class="pill pill-jade">已達同時兩份跨年長約上限</span>`}
          </div>
        `;
      }

      // Sub 2: Merchant Guild & Grand Canal Shipping
      const guildTaskDone = gs.lastTaskStamp === seasonStampG;
      const guildOrderDone = gs.lastPriceOrderStamp === seasonStampG;
      const guildChildCands = st.children.filter(c => c.alive && !c.expelled && !c.splitOut && !c.inPalace && !c.abductedByNpcId && !c.pregnancy && c.age >= 15 && !c.recommendedOffice);
      const guildRetCands = st.npcs.filter(n => n.alive && !n.abductedByNpcId && !(n.imprisonedMonths > 0) && !GameEngine.isBloodFeudEnemy(n) && n.isRetainer && !n.recommendedOffice && !n.pregnancy);
      const curRepKey = gs.rep ? `${gs.repType}:${gs.repId}` : "";
      const canalDone = st.canalFleetSeason === seasonStampG;
      const hasCanalBase = st.shops.length >= 1 || (st.clanBranches || []).length >= 1 || (st.clanMines || []).length >= 1;
      return `
        ${topBar2}
        <div class="section-band band-gold">
          <div class="section-band-head">
            <h4 class="section-band-title">九州商會總堂 · 派駐代表與會長競逐</h4>
            <div class="section-band-meta">
              <span class="pill ${gs.isChairman ? "pill-gold" : "pill-jade"}">${esc(gs.rank.title)}</span>
              <span class="pill pill-cyan">貢獻 ${gs.contribution}${gs.nextRank ? ` / ${gs.nextRank.minContrib}` : " (頂階)"}</span>
              ${guildTaskDone ? '<span class="pill pill-jade">本季公差已辦</span>' : ""}
            </div>
          </div>
          <p class="section-desc">${esc(gs.rank.desc)}（派駐非在官成年子嗣或門客常駐議事，每季承辦一樁商會公差；累計 96 貢獻榮膺會長，享商鋪 +12%、進貨 -6%、全境免市稅與定價權）。</p>
          <div class="action-strip">
            <span style="font-size:13px; color:var(--gold);">常駐代表（非在官）：</span>
            <select class="ledger-select" ${st.player.abductedByNpcId ? "disabled" : ""} style="flex:1; min-width:220px;" onchange="const v=this.value; if(!v){ GameEngine.appointGuildRepresentative(null,null); } else { const ps=v.split(':'); GameEngine.appointGuildRepresentative(ps[0], ps[1]); }">
              <option value="">尚未派駐代表（請擇非在官子嗣或門客）</option>
              ${guildChildCands.map(c => `<option value="child:${c.id}" ${curRepKey === `child:${c.id}` ? "selected" : ""}>子嗣：${esc(c.name)}（${c.age}歲 · 商才 ${c.stats.com}）</option>`).join("")}
              ${guildRetCands.map(r => `<option value="retainer:${r.id}" ${curRepKey === `retainer:${r.id}` ? "selected" : ""}>門客：${esc(r.name)}（商才 ${r.stats.com}）</option>`).join("")}
            </select>
            ${gs.rep ? `<span class="pill pill-jade">駐席：${esc(gs.repName)} (商${gs.repStat})</span>` : `<span class="pill pill-crimson">未派駐代表</span>`}
          </div>
          <div class="grid-2" style="margin-bottom:12px;">
            ${MERCHANT_GUILD_TASKS.map(tk => {
              const needShop = tk.reqShop && st.shops.length < 1;
              const lackRes = (tk.costSilver > 0 && st.resources.silver < tk.costSilver) || (tk.costGrain > 0 && st.resources.grain < tk.costGrain);
              return `<div class="sub-card" style="margin:0;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                  <strong style="font-size:14px;">${esc(tk.name)}</strong>
                  <span class="pill pill-gold">貢獻 +${tk.contrib}+</span>
                </div>
                <p style="font-size:12.5px; margin:0 0 8px;">${esc(tk.desc)}</p>
                <button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId || !gs.rep || guildTaskDone || needShop || lackRes || st.player.stamina < tk.stamina ? "disabled" : ""} onclick="GameEngine.completeGuildTask('${tk.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可辦" : (!gs.rep ? "請先派駐代表" : (guildTaskDone ? "本季已辦公差" : (needShop ? "須至少 1 間商鋪" : `承接公差 (${tk.stamina}體力)`)))}</button>
              </div>`;
            }).join("")}
          </div>
          <div class="action-strip" style="margin-bottom:0;">
            <div style="font-size:13px;">
              <strong style="color:var(--gold-bright);">會長定價令：</strong>
              ${gs.isChairman ? "每季推升一項指定特產均價 +22% 並領總會分紅 +80 兩" : `尚差 ${Math.max(0, 96 - gs.contribution)} 貢獻當選會長解鎖`}
            </div>
            ${gs.isChairman ? `
              <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                <select id="guild-price-good" class="ledger-select">
                  ${TRADE_GOODS.map(g => `<option value="${g.id}">${esc(g.name)}（均${st.marketPrices[g.id]?.price || g.basePrice}兩）</option>`).join("")}
                </select>
                <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || guildOrderDone || st.player.stamina < 8 ? "disabled" : ""} onclick="GameEngine.issueGuildPriceOrder(document.getElementById('guild-price-good')?.value)">${st.player.abductedByNpcId ? "家主遭擄暫不可頒" : (guildOrderDone ? "本季已頒令" : "頒漲價令 (8體力)")}</button>
              </div>
            ` : `<span class="pill">會長限定</span>`}
          </div>
        </div>

        <div class="section-band band-cyan">
          <div class="section-band-head">
            <h4 class="section-band-title">大運河漕運包船 · 水陸聯運（凱旋 ${st.canalFleetsDone || 0} 航）</h4>
            <span class="pill ${!hasCanalBase ? "pill-crimson" : (canalDone ? "pill-jade" : "pill-cyan")}">${!hasCanalBase ? "須至少 1 鋪／別院／礦脈" : (canalDone ? "本季已發航" : "每季可發 1 幫")}</span>
          </div>
          <p class="section-desc">籌組官鹽、蘇杭錦緞或荊襄軍糧水運船隊，擁有對口礦脈、綢緞莊或外郡別院更獲 +20% 聯動暴利；船資與利潤隨水文與戰局浮動。</p>
          <div class="grid-3">
            ${CANAL_FLEET_ROUTES.map(rt => {
              const hydro = GameEngine.getCanalHydrologyStatus(rt.id, st);
              const effCost = hydro.effectiveCostSilver;
              const hasSyn = (rt.id === "canal_salt" && (st.clanMines || []).includes("mine_salt"))
                || (rt.id === "canal_silk" && ((st.merchantGuild?.contribution || 0) >= 24 || st.shops.some(s => s.typeId === "shop_cloth")))
                || (rt.id === "canal_grain" && (st.clanBranches || []).length >= 1);
              const lack = !hasCanalBase || canalDone || st.resources.silver < effCost || (rt.costGrain > 0 && st.resources.grain < rt.costGrain) || st.player.stamina < rt.stamina;
              return `
                <div class="sub-card" style="margin:0; ${hasSyn ? "border-color:var(--gold-bright);" : ""}">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:5px; margin-bottom:4px; flex-wrap:wrap;">
                    <h4 style="font-size:14px; margin:0;">${esc(rt.name)}</h4>
                    ${hasSyn ? '<span class="pill pill-gold">聯動 +20%</span>' : `<span class="pill">${effCost}兩${rt.costGrain ? `·${rt.costGrain}糧` : ""}</span>`}
                  </div>
                  <div style="margin-bottom:5px;"><span class="pill ${hydro.tagClass}" style="font-size:11px;">${esc(hydro.label)}</span></div>
                  <p style="font-size:12px; margin:0 0 4px;">${esc(rt.desc)}</p>
                  <div style="font-size:11.5px; color:${hasSyn ? "var(--jade)" : "var(--text-sub)"}; margin-bottom:8px;">${esc(rt.bonusDesc)}（當季船資 ${effCost} 兩）</div>
                  <button class="btn btn-sm ${hasSyn ? "btn-gold" : "btn-cyan"}" ${!!st.player.abductedByNpcId || lack ? "disabled" : ""} onclick="GameEngine.dispatchCanalFleet('${rt.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可發船" : (!hasCanalBase ? "缺商脈根基" : (canalDone ? "本季已發航" : `啟航包船 (${rt.stamina}體力)`))}</button>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    // Tab 3: Clan Workshop Crafts, Private Winery & Apothecary (3 clean sub-tabs)
    const sub3 = uiState.subTabs?.industry3 || 0;
    const monthStampC = st.date.year * 100 + st.date.month;
    const craftDone = st.craftDoneMonth === monthStampC;
    const brewDone = st.wineBrewMonth === monthStampC;
    const apothDone = st.apothecaryCraftMonth === monthStampC;
    const brandPrefix = st.clanName.replace(/(?:世家|宗族|門閥|望族)$/, "").replace(/氏$/, "") + "氏";
    const hasJade = (st.clanAntiques || []).includes("ant_jade");
    const hasAbacusC = (st.clanHeirlooms || []).includes("hl_abacus");
    const guildBonusB = GameEngine.getMerchantGuildStatus(st).shopBonus || 0;
    const haggleProbC = Math.min(95, Math.max(35, Math.round(42 + (st.player.stats.com || 40) * 0.45 + (st.player.stats.sch || 40) * 0.20 + guildBonusB * 100)));
    const hasHerb = (st.mansion.warm_spring || 0) >= 1 || (st.mansion.garden || 0) >= 2 || st.farms.length >= 1;
    const hasDocSkill = GameEngine.hasTrait(st.player, "杏林妙手");

    const topBar3 = `
      <div class="kpi-strip">
        <div class="kpi-tile"><div class="kpi-label">世家秘坊名品</div><div class="kpi-val ${craftDone ? "val-jade" : ""}">${craftDone ? "本月已開窯" : "本月可出品"}</div><div class="kpi-sub">累計出品 ${st.craftsProduced || 0} 批</div></div>
        <div class="kpi-tile"><div class="kpi-label">私家釀酒坊</div><div class="kpi-val ${brewDone ? "val-jade" : "val-plum"}">${brewDone ? "本月已啟封" : "本月可精釀"}</div><div class="kpi-sub">累計 ${st.winesBrewedDone || 0} 壇 · 議價 ${haggleProbC}%</div></div>
        <div class="kpi-tile"><div class="kpi-label">世家藥廬丹房</div><div class="kpi-val ${apothDone ? "val-jade" : "val-cyan"}">${apothDone ? "本月已煉畢" : (hasHerb ? "本月可開爐" : "尚缺藥圃")}</div><div class="kpi-sub">累計自煉 ${st.medicinesCraftedDone || 0} 批</div></div>
      </div>
      ${renderSubTabBar("industry3", [
        { label: "世家秘坊名品", badge: !craftDone ? "可開窯" : "已畢" },
        { label: "私家釀酒坊", badge: !brewDone ? "可啟窖" : "已畢" },
        { label: "世家藥廬丹房", badge: !apothDone && hasHerb ? "可開爐" : "" }
      ])}
    `;

    if (sub3 === 0) {
      return `
        ${topBar3}
        <div class="section-band band-gold">
          <div class="section-band-head">
            <h4 class="section-band-title">${esc(brandPrefix)}傳承秘坊 · 四大獨門名品</h4>
            <span class="pill ${craftDone ? "pill-jade" : "pill-gold"}">${craftDone ? "本月已出品" : "每月限開窯一批"}</span>
          </div>
          <p class="section-desc">依託商鋪、農莊或藏書閣研製「${esc(brandPrefix)}」獨門傳世名品，可擇「名門特銷換重金」或「裝匣進貢朝廷御覽」速增聲望、政績並消減朝廷忌憚。</p>
          <div class="grid-2">
            ${CLAN_CRAFTS.map(cr => {
              const unlocked = (cr.id === "craft_tea" && (st.shops.some(s => s.typeId === "shop_tea") || st.farms.length > 0))
                || (cr.id === "craft_silk" && st.shops.some(s => s.typeId === "shop_cloth" || s.typeId === "shop_jewelry"))
                || (cr.id === "craft_ink" && (st.shops.some(s => s.typeId === "shop_book") || (st.mansion.library || 0) >= 1))
                || (cr.id === "craft_wine" && (st.shops.some(s => s.typeId === "shop_perfume" || s.typeId === "shop_bamboo") || st.farms.length > 0));
              const shopLv = Math.max(0, ...st.shops.filter(s => s.typeId === cr.reqShop).map(s => s.level));
              const mult = 1.85 + (st.player.stats[cr.stat] || 50) * 0.008 + shopLv * 0.14 + (hasJade ? 0.12 : 0) + (hasAbacusC ? 0.12 : 0);
              const estGross = Math.round(cr.cost * mult);
              return `
                <div class="sub-card" style="margin:0; ${unlocked ? "border-color:rgba(95,180,152,0.45);" : "opacity:0.75;"}">
                  <h4 style="margin:0 0 5px;">${esc(brandPrefix)} · ${esc(cr.name)} <span class="pill pill-gold">${cr.cost}兩 · ${cr.grainCost}糧 · ${cr.stamina}體力</span></h4>
                  <p style="font-size:12.5px; margin:0 0 8px;">${esc(cr.desc)}</p>
                  ${unlocked
                    ? `<div style="display:flex; gap:7px; flex-wrap:wrap;">
                         <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || craftDone || st.resources.silver < cr.cost || st.resources.grain < cr.grainCost || st.player.stamina < cr.stamina ? "disabled" : ""} onclick="GameEngine.produceClanCraft('${cr.id}','sell')">${st.player.abductedByNpcId ? "家主遭擄暫不可開窯" : (craftDone ? "本月已出品" : `名門特銷 (估${estGross}兩 · +6聲望)`)}</button>
                         <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || craftDone || st.resources.silver < cr.cost || st.resources.grain < cr.grainCost || st.player.stamina < cr.stamina ? "disabled" : ""} onclick="GameEngine.produceClanCraft('${cr.id}','tribute')">${st.player.abductedByNpcId ? "家主遭擄暫不可進貢" : (craftDone ? "本月已出品" : "進貢御覽 (+7聲望 · 忌憚-6)")}</button>
                       </div>`
                    : `<span class="pill pill-crimson">${esc(cr.reqText)}</span>`}
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    if (sub3 === 1) {
      return `
        ${topBar3}
        <div class="section-band band-plum">
          <div class="section-band-head">
            <h4 class="section-band-title">世家私家釀酒坊 · 陳釀名酒與西域議價</h4>
            <div class="section-band-meta">
              <span class="pill pill-cyan">西域議價勝算 ${haggleProbC}%</span>
              ${st.fineWineStock ? '<span class="pill pill-plum">窖藏佳釀備妥 · 下回宴同僚加成</span>' : ""}
              <span class="pill ${brewDone ? "pill-jade" : "pill-gold"}">${brewDone ? "本月已啟封" : "每月限釀一壇"}</span>
            </div>
          </div>
          <p class="section-desc">消耗粗糧與工本銀啟窖精釀名酒：可與西域胡商討價還價外銷博暴利，或留窖自飲犒賞回氣血、親睦正側室並備妥朝堂宴客佐酒佳釀。</p>
          <div class="grid-3">
            ${CLAN_BREWS.map(br => {
              const canAfford = st.resources.grain >= br.grainCost && st.resources.silver >= br.silverCost && st.player.stamina >= br.stamina;
              return `
                <div class="sub-card" style="margin:0;">
                  <h4 style="margin:0 0 5px; font-size:14.5px;">${esc(br.name)}</h4>
                  <div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:6px;">
                    <span class="pill pill-jade">${br.grainCost}糧</span>
                    <span class="pill pill-gold">${br.silverCost}兩</span>
                    <span class="pill pill-cyan">${br.stamina}體力</span>
                  </div>
                  <p style="margin:0 0 9px; font-size:12.5px;">${esc(br.desc)}</p>
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || brewDone || !canAfford ? "disabled" : ""} onclick="GameEngine.brewClanWine('${br.id}','haggle')">${st.player.abductedByNpcId ? "家主遭擄暫不可釀" : (brewDone ? "本月已釀" : "西域議價外銷")}</button>
                    <button class="btn btn-sm btn-plum" ${!!st.player.abductedByNpcId || brewDone || !canAfford ? "disabled" : ""} onclick="GameEngine.brewClanWine('${br.id}','feast')">${st.player.abductedByNpcId ? "家主遭擄暫不可釀" : (brewDone ? "本月已釀" : "留窖自飲犒賞")}</button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    // Sub 2: Apothecary Hall
    return `
      ${topBar3}
      <div class="section-band band-jade">
        <div class="section-band-head">
          <h4 class="section-band-title">世家藥廬丹房 · 採藥自煉常備成藥</h4>
          <div class="section-band-meta">
            ${hasDocSkill ? '<span class="pill pill-cyan">杏林妙手 · 每批 +1</span>' : ""}
            <span class="pill ${!hasHerb ? "pill-crimson" : (apothDone ? "pill-jade" : "pill-gold")}">${!hasHerb ? "須湯池Lv.1 / 園林Lv.2 / 農莊≥1" : (apothDone ? "本月已煉畢" : "每月可自煉 1 批")}</span>
          </div>
        </div>
        <div class="cg-banner cg-compact"><img src="${CG_BANNERS.apothecary_hall}" alt="世家藥廬與濟世藥堂" onclick="GameUI.openLightbox('${CG_BANNERS.apothecary_hall}')" style="cursor:zoom-in;"><div class="cg-caption"><span>世家藥廬丹房 · 百子藥櫃與草堂</span><span>自煉成藥 · 亂世濟民</span></div></div>
        <p class="section-desc">以低廉工本銀與農莊粗糧自煉金瘡玉露膏、紫蘇安胎飲、麒麟送子湯與合歡醉春散直入行囊，無懼亂世坊市藥價騰貴。</p>
        <div class="grid-2">
          ${APOTHECARY_RECIPES.map(rx => {
            const ownedCnt = st.inventory.items[rx.itemId] || 0;
            const canMake = hasHerb && !apothDone && st.resources.silver >= rx.silverCost && st.resources.grain >= rx.grainCost && st.player.stamina >= rx.stamina;
            const effQty = rx.qty + (hasDocSkill ? 1 : 0);
            return `
              <div class="sub-card" style="margin:0;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                  <h4 style="font-size:14.5px; margin:0;">${esc(rx.name)} ×${effQty}</h4>
                  <span class="pill pill-cyan">行囊現存 ${ownedCnt}</span>
                </div>
                <div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:6px;">
                  <span class="pill pill-gold">${rx.silverCost}兩</span>
                  <span class="pill pill-jade">${rx.grainCost}擔糧</span>
                  <span class="pill">${rx.stamina}體力</span>
                </div>
                <p style="font-size:12px; margin:0 0 8px;">${esc(rx.desc)}</p>
                <button class="btn btn-sm btn-jade" ${!canMake || !!st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.craftApothecaryMedicine('${rx.id}')">${st.player.abductedByNpcId ? "身陷魔掌暫不可煉" : (!hasHerb ? "尚無藥圃草源" : (apothDone ? "本月已開爐" : `開爐自煉 (${rx.silverCost}兩 · ${rx.grainCost}糧)`))}</button>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  function renderCareerTab(st, tab) {
    const p = st.player;
    if (tab === 0) {
      const curExam = EXAM_RANKS[p.examRank]; const nextExam = EXAM_RANKS[p.examRank + 1];
      const trend = GameEngine.getWorldTrend();
      const era = GameEngine.getDynastyEra();
      const classicLitBonus = (st.clanClassics || []).some(cl => cl.id === "cls_lit") ? 5 : 0;
      const stipendExamBonus = (st.clanStipendPolicy === "stipend_scholars" && (st.clanTreasury || 0) >= 300) ? 5 : 0;
      const cleanRepExamMod = (p.gauges.cleanRep || 0) >= 75 ? 4 : ((p.gauges.cleanRep || 0) <= 15 ? -4 : 0);
      const heirloomExamBonus = (st.clanHeirlooms || []).includes("hl_inkstone") ? 5 : 0;
      const factionExamBonus = st.courtFaction === "fac_qingliu" ? 4 : 0;
      const fiefAcademyBonus = st.fief.buildings?.fief_academy || 0;
      const plaqueExamBonus = (st.clanPlaques || []).includes("plaque_scholar") ? 3 : 0;
      const tombExamBonus = (st.clanTombs || []).includes("tomb_tablet_hall") ? 3 : 0;
      const curEdict = GameEngine.getImperialEdict(st);
      const edictExamBonus = curEdict.examBonus || 0;
      const elderExamBonus = GameEngine.getElderStatesmanBonus(st).examBonus || 0;
      const templeWenBonusUi = st.wenTempleBlessYear === st.date.year ? 5 : 0;
      const wenBonus = (st.mansion.wen_temple || 0) * 4 + (st.fengshui || 0) * 2 + (trend.examBonus || 0) + (era.examBonus || 0) + classicLitBonus + stipendExamBonus + cleanRepExamMod + heirloomExamBonus + factionExamBonus + fiefAcademyBonus + plaqueExamBonus + tombExamBonus + edictExamBonus + elderExamBonus + templeWenBonusUi + (st.doctrineId === "doc_scholar" ? 8 : 0) + (st.clanStance === "stance_strict" ? 6 : 0) + (GameEngine.hasTrait(p, "文魁轉世") ? 8 : 0) + (GameEngine.hasTrait(p, "文章錦繡") ? 6 : 0);
      const chance = nextExam ? Math.min(96, Math.max(12, Math.round(32 + (p.stats.lit - nextExam.litReq) * 1.45 + p.stats.luc * 0.25 + wenBonus))) : 100;
      const fee = 40 + p.examRank * 55;
      const curMarRank = p.martialExamRank || 0;
      const curMarExam = MARTIAL_EXAM_RANKS[curMarRank] || MARTIAL_EXAM_RANKS[0];
      const nextMarExam = MARTIAL_EXAM_RANKS[curMarRank + 1];
      const wuBonus = (st.mansion.wu_temple || 0) * 4 + (st.mansion.martial_yard || 0) * 2
        + ((st.clanHeirlooms || []).includes("hl_blade") ? 6 : 0)
        + ((st.clanTombs || []).includes("tomb_guardian") ? 4 : 0)
        + ((st.clanPlaques || []).includes("plaque_martial") ? 4 : 0)
        + (curEdict.martialExamBonus || 0)
        + (st.doctrineId === "doc_martial" ? 8 : 0) + (st.clanStance === "stance_martial" ? 5 : 0)
        + (st.courtFaction === "fac_junzhen" ? 5 : 0)
        + (p.horseId || p.equippedHorse ? 5 : 0)
        + (st.wuTempleBlessYear === st.date.year ? 5 : 0)
        + (GameEngine.hasTrait(p, "武聖轉世") ? 8 : 0) + (GameEngine.hasTrait(p, "劍術通玄") ? 6 : 0);
      const marChance = nextMarExam ? Math.min(96, Math.max(12, Math.round(32 + ((p.stats.mar || 30) - nextMarExam.marReq) * 1.45 + (p.stats.luc || 50) * 0.25 + wuBonus))) : 100;
      const marFee = 45 + curMarRank * 55;
      const marCombatBonus = [0, 2, 4, 6, 10][curMarRank] || 0;
      const civilSched = GameEngine.getExamScheduleStatus(p, "civil", st);
      const martialSched = GameEngine.getExamScheduleStatus(p, "martial", st);
      const latePregMartialBlocked = !!(p.pregnancy && p.pregnancy.days >= 180);
      return `
        <div class="cg-banner"><img src="${CG_BANNERS.exam_hall}" alt="九州貢院科舉試場" onclick="GameUI.openLightbox('${CG_BANNERS.exam_hall}')" style="cursor:zoom-in;"><div class="cg-caption"><span>文科功名：${p.examTitle || curExam.title} ｜ 武科功名：${p.martialExamTitle || curMarExam.title}</span><span>現時第 ${st.date.year} 年 ${st.date.month} 月 · 文才 ${p.stats.lit} · 武藝 ${p.stats.mar} · 幸運 ${p.stats.luc}${elderExamBonus ? ` · 元老遺澤 +${elderExamBonus}%` : ""}${tombExamBonus ? " · 牌位閣 +3%" : ""}${plaqueExamBonus ? " · 御匾 +3%" : ""}${st.clanStance === "stance_strict" ? " · 嚴明家法 +6%" : ""}</span></div></div>
        <div class="sub-card" style="margin-bottom:14px; padding:10px 14px; border-color:rgba(229,193,123,0.42); background:rgba(20,17,12,0.85);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:4px;">
            <strong style="color:var(--gold-bright);">古代科舉正科曆制（按月定試 · 各階相隔備試）</strong>
            <span class="pill pill-cyan">當月：第 ${st.date.year} 年 ${st.date.month} 月</span>
          </div>
          <div style="font-size:12.5px; color:var(--text-sub); line-height:1.6;">
            文舉：2–3月春季童試（秀才）→ 隔滿5月赴 8月秋闈鄉試（舉人）→ 隔滿5月赴次年 2月春闈會試（貢士）→ 隔滿2月赴 4月金鑾殿試（進士）。<br>
            武舉：3–4月武童試（武秀才）→ 隔滿5月赴 10月孟冬武鄉試（武舉人）→ 隔滿5月赴次年 3月兵部武會試（武貢士）→ 隔滿2月赴 5月武殿試（武進士）。
          </div>
        </div>
        <h4 style="color:var(--gold-bright); margin:0 0 8px;">文科科舉 · 經史策論取仕</h4>
        <div class="choice-grid-4" style="margin-bottom:14px;">${EXAM_RANKS.slice(1).map(ex => `<div class="sub-card" style="${p.examRank >= ex.level ? "border-color:var(--jade); background:rgba(46,134,98,0.12);" : (nextExam && nextExam.level === ex.level && civilSched.canTake ? "border-color:var(--gold-bright); background:rgba(229,193,123,0.10);" : "")}"><h4>${ex.title} ${p.examRank >= ex.level ? '<span class="pill pill-jade">已中</span>' : (nextExam && nextExam.level === ex.level && civilSched.canTake ? '<span class="pill pill-gold">本月開考</span>' : "")}</h4><p style="color:var(--cyan); font-size:12px;">${esc(ex.scheduleLabel)}</p><p>建議文才 ≥ ${ex.litReq} · ${ex.bonus}</p></div>`).join("")}</div>
        ${nextExam ? `<div class="sub-card" style="margin-bottom:18px;"><div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;"><h4 style="margin:0;">文科試煉：應考「${nextExam.title}」</h4><span class="pill ${civilSched.canTake ? "pill-jade" : "pill-gold"}">${esc(civilSched.statusText)}</span></div><p>依當前文才、幸運、風水、牌位閣、大勢與才能天賦加成核算，本次高中勝算約 <strong style="color:var(--gold-bright); font-size:17px;">${chance}%</strong>（需盤纏 ${fee} 兩、體力 9；嚴格遵循正科考期與階間相隔月數，高中並結交科場同年／座師！）。</p><button class="btn btn-primary btn-lg" ${!!p.abductedByNpcId || !civilSched.canTake || st.resources.silver < fee || p.stamina < 9 ? "disabled" : ""} onclick="GameEngine.takeImperialExam()">${p.abductedByNpcId ? "家主遭擄暫不可赴考" : (civilSched.canTake ? `整冠入場 · 應考${nextExam.title}（${nextExam.seasonTag}）` : `${civilSched.reason}（第 ${civilSched.nextOpenYear} 年 ${civilSched.nextOpenMonth} 月開考 · 尚須 ${civilSched.monthsUntil} 個月）`)}</button></div>` : `<div class="sub-card" style="margin-bottom:18px;"><p style="color:var(--jade);">你已文科金榜題名高中「${p.examTitle}」，可專心於官場升遷與主政郡縣！</p></div>`}
        <div class="sub-card" style="border-color:rgba(218,92,108,0.42); background:rgba(26,16,18,0.82);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <h4 style="margin:0; color:var(--gold-bright);">武科科舉 · 弓馬校場取仕</h4>
            <span class="pill ${curMarRank > 0 ? "pill-jade" : "pill-gold"}">當前：${esc(p.martialExamTitle || curMarExam.title)}${marCombatBonus > 0 ? ` · 沙場戰力 +${marCombatBonus}` : ""}</span>
          </div>
          <div class="choice-grid-4" style="margin-bottom:12px;">${MARTIAL_EXAM_RANKS.slice(1).map(mx => `<div class="sub-card" style="margin:0; ${curMarRank >= mx.level ? "border-color:var(--jade); background:rgba(46,134,98,0.12);" : (nextMarExam && nextMarExam.level === mx.level && martialSched.canTake ? "border-color:var(--crimson); background:rgba(218,92,108,0.14);" : "")}"><h4>${mx.title} ${curMarRank >= mx.level ? '<span class="pill pill-jade">已中</span>' : (nextMarExam && nextMarExam.level === mx.level && martialSched.canTake ? '<span class="pill pill-crimson">本月開考</span>' : "")}</h4><p style="color:var(--cyan); font-size:12px;">${esc(mx.scheduleLabel)}</p><p>建議武藝 ≥ ${mx.marReq} · ${mx.bonus}</p></div>`).join("")}</div>
          ${nextMarExam
            ? `<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;"><span style="font-size:13.5px;">應考「${nextMarExam.title}」預估勝算 <strong style="color:var(--gold-bright); font-size:17px;">${marChance}%</strong>（盤纏 ${marFee} 兩、體力 9）</span><span class="pill ${martialSched.canTake && !latePregMartialBlocked ? "pill-jade" : "pill-gold"}">${latePregMartialBlocked ? "身懷六甲中後期（≥180日）忌赴武場" : esc(martialSched.statusText)}</span></div>
               <button class="btn btn-crimson btn-lg" ${!!p.abductedByNpcId || !martialSched.canTake || latePregMartialBlocked || st.resources.silver < marFee || p.stamina < 9 ? "disabled" : ""} onclick="GameEngine.takeMartialExam()">${p.abductedByNpcId ? "家主遭擄暫不可赴試" : (latePregMartialBlocked ? "身懷六甲中後期 · 請安胎待產後再赴武試" : (martialSched.canTake ? `披甲登台 · 應考${nextMarExam.title}（${nextMarExam.seasonTag}）` : `${martialSched.reason}（第 ${martialSched.nextOpenYear} 年 ${martialSched.nextOpenMonth} 月開考 · 尚須 ${martialSched.monthsUntil} 個月）`))}</button>`
            : `<p style="color:var(--jade); margin:0;">你已武科登頂高中「${esc(p.martialExamTitle)}」，沙場戰力永久 +10，威震九州軍鎮！</p>`}
        </div>
      `;
    }
    if (tab === 1) {
      const trend = GameEngine.getWorldTrend();
      const era = GameEngine.getDynastyEra();
      const shuraMult = (st.modeId === "shura" ? 1.4 : 1.0) * (trend.meritMult || 1.0);
      const edictMeritMult = GameEngine.getImperialEdict(st).meritMult || 1.0;
      const meritMult = (GameEngine.hasTrait(p, "奇骨貫頂") ? 1.2 : 1.0) * (GameEngine.hasTrait(p, "權謀機變") ? 1.15 : 1.0) * (era.meritMult || 1.0) * edictMeritMult;
      const gCase = GameEngine.getQuarterlyGovernanceCase(st);
      const curSeasonGC = st.date.year * 10 + Math.ceil(st.date.month / 3);
      const caseDone = st.caseJudgedSeason === curSeasonGC;
      const maxJudgeRank = Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0, GameEngine.getClanOfficialsSummary(st).maxRank || 0);
      const canJudge = maxJudgeRank >= 3;
      return `
        <div class="cg-banner"><img src="${CG_BANNERS.official_county}" alt="衙署簽押差事"><div class="cg-caption"><span>每月衙署與坊市庶務 · 歷練積累政績</span><span>當前官階：${p.retiredOfficial ? esc(p.retiredOfficial.honorTitle) : (OFFICIAL_RANKS[p.officialRank]?.title || "布衣白身")} · 累計政績 ${p.officialMerit}</span></div></div>
        ${gCase ? `
          <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.52); background:rgba(24,20,14,0.88);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
              <h4 style="margin:0; color:var(--gold-bright);">州郡官場吏治大案 · 升堂審案裁斷（累計斷案 ${st.casesJudgedDone || 0} 宗）</h4>
              <span class="pill ${!canJudge ? "pill-crimson" : (caseDone ? "pill-jade" : "pill-gold")}">${!canJudge ? "須正七品知縣以上或族中有七品族官" : (caseDone ? "本季大案已審結" : "本季新卷宗候審 · 7體力")}</span>
            </div>
            <div style="padding:8px 11px; border-radius:7px; background:rgba(10,12,20,0.72); border:1px solid rgba(229,193,123,0.26); margin-bottom:10px;">
              <div style="font-size:14.5px; color:var(--gold-bright); font-weight:700; margin-bottom:3px;">【${esc(gCase.title)}】涉案人：${esc(gCase.accused)}</div>
              <div style="font-size:13px; color:var(--text-main);">${esc(gCase.desc)}</div>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button class="btn btn-sm btn-jade" ${!!p.abductedByNpcId || !canJudge || caseDone || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.adjudicateGovernanceCase('strict')">鐵面執法嚴辦 (政績+7 · 清譽+7 · 忌憚-8 · 公賞+95兩)</button>
              <button class="btn btn-sm btn-gold" ${!!p.abductedByNpcId || !canJudge || caseDone || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.adjudicateGovernanceCase('mediate')">圓融調停退贓 (收銀+140兩 · 政績+7 · 世家友好+8)</button>
              <button class="btn btn-sm btn-plum" ${!!p.abductedByNpcId || !canJudge || caseDone || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.adjudicateGovernanceCase('bribe')">暗受賄銀輕判 (收銀+280–340兩 · 權勢+8 · 清譽-8)</button>
            </div>
          </div>
        ` : ""}
        <p style="color:var(--text-sub); margin-top:0;">每月刷新五項差事，每項皆可選擇「穩妥完成 (100%)」或「冒險立功」，每次耗體力 8（已依亂世政局「${esc(era.name)}」、本年大勢與天賦實算賞銀與政績）。</p>
        <div class="choice-stack">
          ${st.monthlyTasks.map(t => {
            const statVal = p.stats[t.stat] || 40;
            const skillBonus = GameEngine.hasTrait(p, "權謀機變") ? 8 : 0;
            const prob = Math.min(95, Math.max(30, Math.round(45 + statVal * 0.45 + p.stats.luc * 0.12 + skillBonus - (st.modeId === "shura" ? 8 : 0))));
            const safeSilver = Math.round(t.safeSilver * shuraMult);
            const riskSilver = Math.round(t.riskSilver * shuraMult);
            const safeMerit = Math.min(9, Math.round(t.safeMerit * shuraMult * meritMult));
            const riskMerit = Math.min(9, Math.round(t.riskMerit * shuraMult * meritMult));
            return `<div class="sub-card" style="opacity:${t.done ? 0.52 : 1};"><div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;"><div><h4 style="margin:0 0 4px;">${t.title} ${t.done ? '<span class="pill pill-jade">本月已辦</span>' : ""}</h4><p style="margin:0;">${t.desc}</p></div><div style="display:flex; gap:8px; flex-wrap:wrap;"><button class="btn btn-sm btn-jade" ${!!p.abductedByNpcId || t.done || p.stamina < 8 ? "disabled" : ""} onclick="GameEngine.doMonthlyTask('${t.id}', false)">${p.abductedByNpcId ? "家主遭擄暫不可辦" : `穩妥完成 (100% · +${safeSilver}兩 · 政績+${safeMerit})`}</button><button class="btn btn-sm btn-primary" ${!!p.abductedByNpcId || t.done || p.stamina < 8 ? "disabled" : ""} onclick="GameEngine.doMonthlyTask('${t.id}', true)">${p.abductedByNpcId ? "家主遭擄暫不可辦" : `冒險立功 (${prob}% · +${riskSilver}兩 · 政績+${riskMerit})`}</button></div></div></div>`;
          }).join("")}
        </div>
      `;
    }
    const curOff = OFFICIAL_RANKS[p.officialRank]; const nextOff = OFFICIAL_RANKS[p.officialRank + 1];
    const homePref = st.prefectures.find(x => x.id === st.homePrefId);
    const oStage = GameEngine.getOfficialStage(st);
    const offGallery = [
      { stage: 0, label: "一階 · 布衣寒窗", cg: CG_BANNERS.study, req: "白身初始" },
      { stage: 1, label: "二階 · 縣衙初仕", cg: CG_BANNERS.official_county, req: "正九品縣尉起" },
      { stage: 2, label: "三階 · 郡守開府", cg: CG_BANNERS.official_prefect, req: "正六品郡尉起" },
      { stage: 3, label: "四階 · 政事登相", cg: CG_BANNERS.official_chancellor, req: "從四品御史起" }
    ];
    return `
      <div class="cg-banner"><img src="${oStage.cg}" alt="${esc(oStage.title)}"><div class="cg-caption"><span>${esc(oStage.title)}（${esc(oStage.subtitle)}）</span><span>${p.retiredOfficial ? `${esc(p.retiredOfficial.honorTitle)}（原${esc(p.retiredOfficial.title)}）` : `官階：${curOff.pin} ${curOff.title}`} · 政績 ${p.officialMerit}</span></div></div>
      <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.42); background:rgba(24,20,16,0.78);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
          <h4 style="margin:0;">主角仕途官署四階演變（布衣寒窗 → 縣衙初仕 → 郡守開府 → 政事登相）</h4>
          <span class="pill pill-gold">現處第 ${oStage.stage + 1}/4 階</span>
        </div>
        <p style="margin:0 0 10px; font-size:13.5px; color:var(--gold-bright);">${esc(oStage.nextHint)}</p>
        <div class="ui-grid-4" style="margin-bottom:12px;">
          ${offGallery.map(og => {
            const unlocked = oStage.stage >= og.stage;
            const isCur = oStage.stage === og.stage;
            return `
              <div style="text-align:center; padding:6px; border-radius:8px; border:1px solid ${isCur ? "var(--gold-bright)" : (unlocked ? "rgba(79,168,130,0.45)" : "rgba(255,255,255,0.12)")}; background:${isCur ? "rgba(229,193,123,0.12)" : "rgba(10,12,18,0.5)"}; opacity:${unlocked ? 1 : 0.48};">
                <img src="${og.cg}" alt="${esc(og.label)}" style="width:100%; aspect-ratio:16/9; object-fit:cover; border-radius:6px; cursor:pointer;" onclick="GameUI.openLightbox('${og.cg}')">
                <div style="font-size:12.5px; font-weight:700; color:${isCur ? "var(--gold-bright)" : (unlocked ? "var(--jade)" : "var(--text-sub)")}; margin-top:5px;">${esc(og.label)}</div>
                <div style="font-size:11.5px; color:var(--text-sub);">${isCur ? "當前官署氣象" : (unlocked ? "已歷官署" : og.req)}</div>
              </div>
            `;
          }).join("")}
        </div>
        <div class="ui-grid-2">
          <div class="official-cg-card" style="background:rgba(12,18,28,0.68); border:1px solid rgba(124,198,235,0.3);">
            <img src="${CG_BANNERS.other_official}" alt="他官清流御史秘室" onclick="GameUI.openLightbox('${CG_BANNERS.other_official}')">
            <div style="font-size:12.5px;"><strong style="color:var(--cyan);">他官風貌 · 清流御史府秘室</strong><div style="color:var(--text-sub); margin-top:2px;">朝中清流同僚與座師夜議彈章、秘商舉薦之所</div></div>
          </div>
          <div class="official-cg-card" style="background:rgba(28,14,22,0.68); border:1px solid rgba(216,133,172,0.3);">
            <img src="${CG_BANNERS.corrupt_banquet}" alt="權臣高官畫舫私宴" onclick="GameUI.openLightbox('${CG_BANNERS.corrupt_banquet}')">
            <div style="font-size:12.5px;"><strong style="color:var(--plum);">他官風貌 · 權臣高官畫舫私宴</strong><div style="color:var(--text-sub); margin-top:2px;">豪門權臣與藩鎮大員把酒分贓、縱橫結黨之所</div></div>
          </div>
        </div>
      </div>
      <div class="grid-2" style="margin-bottom:16px;">
        <div class="sub-card">
          <h4>當前官階：${p.retiredOfficial ? `${esc(p.retiredOfficial.honorTitle)} <span class="pill pill-gold">原${esc(p.retiredOfficial.pin)} ${esc(p.retiredOfficial.title)}</span>` : `${curOff.pin} · ${curOff.title}`} ${(!p.retiredOfficial && (p.gauges.wanted || 0) >= 50) ? '<span class="pill pill-crimson">朝廷忌憚過高 · 升遷暫緩</span>' : ""}</h4>
          <p>${p.retiredOfficial ? "已蒙天子恩准上表告老致仕榮歸，月領致仕半俸、免受京察彈劾與忌憚清零，門生故吏遺澤長蔭後世！" : curOff.desc}</p>
          <p>${p.retiredOfficial
            ? `實領致仕半俸：${Math.round((p.retiredOfficial.pension || 0) * (GameEngine.getDynastyEra().salaryMult || 1.0))} 兩/月（基準 ${p.retiredOfficial.pension} 兩 · ${esc(GameEngine.getDynastyEra().name)}） ｜ 致仕年份：第 ${p.retiredOfficial.year} 年`
            : `實領月俸：${Math.round(curOff.salary * (GameEngine.getDynastyEra().salaryMult || 1.0))} 兩（基準 ${curOff.salary} 兩 · ${esc(GameEngine.getDynastyEra().name)}） ｜ 累計政績：${p.officialMerit}${nextOff ? ` / 晉升「${nextOff.title}」需 ${nextOff.meritReq}` : "（已位極人臣）"}`}</p>
          ${(() => {
            if (p.retiredOfficial) {
              return `<p style="font-size:13px; color:var(--jade); margin-top:4px;">三年朝廷京察大計：已致仕榮歸免列考評，無彈劾罰俸之憂。</p>`;
            }
            const remAssess = 3 - ((st.date.year - 1) % 3);
            const nextAssessYear = st.date.year + remAssess;
            const cr = Math.round(p.gauges.cleanRep || 0);
            const wt = Math.round(p.gauges.wanted || 0);
            const projEval = (cr >= 65 && wt < 25)
              ? '<span style="color:var(--gold-bright);">上上考 · 卓異嘉獎（+140兩 · 政績+7 · 聲望+8）</span>'
              : ((wt < 50 && cr >= 25)
                ? '<span style="color:var(--jade);">中平考 · 稱職留任（+80兩 · 政績+6 · 聲望+6）</span>'
                : '<span style="color:var(--crimson);">下考風險 · 罰俸申飭（請提清譽或消忌！）</span>');
            return `<p style="font-size:13px; color:var(--text-sub); margin-top:4px;">三年朝廷京察大計：第 ${nextAssessYear} 年開歲考評（尚餘 ${remAssess} 年${p.officialRank < 1 ? " · 入仕後生效" : ""}） ｜ 當前清譽 ${cr} · 忌憚 ${wt} → 預計評等：${projEval}</p>`;
          })()}
          <div style="display:flex; gap:8px; flex-wrap:wrap;">${(!p.retiredOfficial && nextOff) ? `<button class="btn btn-sm ${(p.gauges.wanted || 0) >= 50 ? "btn-crimson" : "btn-primary"}" ${!!p.abductedByNpcId || (p.gauges.wanted || 0) >= 50 || p.officialMerit < nextOff.meritReq || (p.officialRank === 0 && p.examRank < 2 && (p.martialExamRank || 0) < 2 && p.militaryMerit < 100) ? "disabled" : ""} onclick="GameEngine.promoteOfficial()">${p.abductedByNpcId ? "家主遭擄暫不可晉升" : ((p.gauges.wanted || 0) >= 50 ? `忌憚 ${Math.round(p.gauges.wanted)} ≥ 50（暫緩晉升）` : `請旨晉升 ${nextOff.title}`)}</button>` : ""}<button class="btn btn-sm btn-crimson" ${!!p.abductedByNpcId || (p.officialRank < 1 && p.examRank < 1 && !p.retiredOfficial) || st.debateDoneThisMonth || p.stamina < 8 ? "disabled" : ""} onclick="GameEngine.startDuel({mode:'debate', enemyName:'朝堂反對派清流重臣', enemyPower:${52 + (p.officialRank || p.retiredOfficial?.rank || 1) * 7}})">${p.abductedByNpcId ? "家主遭擄暫不可赴朝" : ((p.officialRank < 1 && p.examRank < 1 && !p.retiredOfficial) ? "須秀才或入仕方可策論" : (st.debateDoneThisMonth ? "本月已赴朝堂策論" : "朝堂策論交鋒 (-8體力 · 賺政績)"))}</button></div>
        </div>
        <div class="sub-card">
          <h4>${homePref.name}郡政令（官居五品郡守以上可頒行 · 每月限更易一次）${st.decreeEnactedMonth === (st.date.year * 100 + st.date.month) ? ' <span class="pill pill-jade">本月已施政</span>' : ""}</h4>
          <p>現行郡令：${homePref.activeDecree ? PREFECTURE_DECREES.find(d => d.id === homePref.activeDecree)?.name : "尚未頒行"}${p.officialRank < 6 ? "（尚須晉升至郡守方具頒令權限）" : ""}</p>
          <div style="display:flex; gap:7px; flex-wrap:wrap;">${PREFECTURE_DECREES.map(d => `<button class="btn btn-sm ${homePref.activeDecree === d.id ? "active" : ""}" ${!!p.abductedByNpcId || p.officialRank < 6 || homePref.activeDecree === d.id || st.decreeEnactedMonth === (st.date.year * 100 + st.date.month) || p.stamina < 7 ? "disabled" : ""} title="${esc(d.desc)}" onclick="GameEngine.enactDecree('${d.id}')">${d.name}</button>`).join("")}</div>
        </div>
      </div>
      ${(() => {
        const maxGovRank = Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0, GameEngine.getClanOfficialsSummary(st).maxRank || 0);
        const canGovBuild = maxGovRank >= 6;
        const civicDoneYear = st.civicBuildYear === st.date.year;
        const prosLv = homePref.prosperity || 0;
        const prosPct = Math.min(24, prosLv * 4);
        const homeDisDef = homePref.disaster ? (PREFECTURE_DISASTERS.find(d => d.id === homePref.disaster.id) || { name: typeof homePref.disaster === "string" ? homePref.disaster : "郡邑天災" }) : null;
        return `
          <div class="sub-card" style="margin-bottom:16px; border-color:rgba(79,168,130,0.48); background:rgba(14,24,22,0.84);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
              <h4 style="margin:0; color:var(--gold-bright);">主政郡城建設 · ${esc(homePref.name)}營建民房與規劃招標商鋪（累計 ${st.civicBuildsDone || 0} 次）</h4>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <span class="pill pill-jade">本郡繁榮 Lv.${prosLv}/6（商鋪月利 +${prosPct}%）</span>
                ${homeDisDef ? `<span class="pill pill-crimson">當前天災：${esc(homeDisDef.name)}</span>` : ""}
                <span class="pill ${civicDoneYear ? "pill-jade" : (canGovBuild ? "pill-gold" : "pill-crimson")}">${!canGovBuild ? "須正五品郡守以上或族中有郡守" : (civicDoneYear ? "本年已主持郡城營建" : "本年可督辦 1 項大工")}</span>
              </div>
            </div>
            <p style="margin:0 0 10px; font-size:13px; color:var(--text-sub);">官居正五品郡守以上（含致仕或族中子弟、門客任郡守以上）每年可於故里「${esc(homePref.name)}」督辦一項大型城建工程：每提升 1 級郡城繁榮度（最高 Lv.6），本郡所有自家商鋪月利皆永久加成 +4%（最高 +24%）！</p>
            <div class="grid-3">
              ${PREFECTURE_CIVIC_PROJECTS.map(proj => `
                <div class="sub-card" style="margin:0; border-color:rgba(229,193,123,0.32);">
                  <h4 style="font-size:14.5px; margin:0 0 4px;">${esc(proj.name)}</h4>
                  <div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:6px;">
                    <span class="pill pill-gold">${proj.cost} 兩</span>
                    <span class="pill pill-cyan">${proj.stamina} 體力</span>
                  </div>
                  <p style="font-size:12px; margin:0 0 8px;">${esc(proj.desc)}</p>
                  <button class="btn btn-sm btn-jade" ${!!p.abductedByNpcId || !canGovBuild || civicDoneYear || st.resources.silver < proj.cost || p.stamina < proj.stamina ? "disabled" : ""} onclick="GameEngine.buildPrefectureCivic('${proj.id}')">${p.abductedByNpcId ? "家主遭擄暫不可建" : (civicDoneYear ? "本年已督辦" : `下令動工 (${proj.cost}兩)`)}</button>
                </div>
              `).join("")}
            </div>
          </div>
        `;
      })()}
      ${(() => {
        const elderBon = GameEngine.getElderStatesmanBonus(st);
        const canRetireNow = !p.retiredOfficial && (p.officialRank || 0) >= 3 && (p.age >= 40 || (p.officialRank || 0) >= 8);
        return `
          <div class="sub-card" style="margin-bottom:16px; border-color:rgba(229,193,123,0.48); background:rgba(24,20,14,0.84);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
              <h4 style="margin:0; color:var(--gold-bright);">朝廷告老致仕 · 門生故吏與太上老家主庇蔭</h4>
              <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                <span class="pill ${elderBon.count > 0 ? "pill-jade" : "pill-gold"}">元老遺澤：${elderBon.count} 世（文科+${elderBon.examBonus}% / 族官升遷+${elderBon.promoBonus}%）</span>
                ${elderBon.livingElders.length ? `<span class="pill pill-cyan">在世太上老家主：${elderBon.livingElders.map(e => `${esc(e.name)}(${e.age}歲)`).join("、")}</span>` : ""}
              </div>
            </div>
            <p style="margin:0 0 10px; font-size:13.5px; color:var(--text-sub);">官居正七品知縣（官階 ≥ 3）且年滿 40 歲或晉升從四品御史（官階 ≥ 8）以上，可急流勇退上表乞骸骨：月領致仕半俸、清零朝廷忌憚免受彈劾，更永留門生故吏遺澤澤被後世子孫！此外主動傳位之太上老家主亦將歲歲庇蔭門風直至壽終入祠。</p>
            <div class="grid-3" style="margin-bottom:10px;">
              ${RETIREMENT_HONORS.map(rh => {
                const isCurH = p.retiredOfficial && p.retiredOfficial.honorTitle === rh.title;
                const matchNow = !p.retiredOfficial && (p.officialRank || 0) >= rh.minRank && (p.officialRank || 0) <= rh.maxRank;
                return `<div class="sub-card" style="margin:0; ${isCurH ? "border-color:var(--jade); background:rgba(46,134,98,0.14);" : (matchNow ? "border-color:var(--gold-bright);" : "")}">
                  <h4 style="font-size:13.5px; margin:0 0 4px;">${esc(rh.title)} ${isCurH ? '<span class="pill pill-jade">已獲榮銜</span>' : (matchNow ? '<span class="pill pill-gold">符合本階</span>' : "")}</h4>
                  <p style="font-size:12px; margin:0;">官階 ${rh.minRank}–${rh.maxRank}：${esc(rh.desc)}</p>
                </div>`;
              }).join("")}
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <span style="font-size:13px; color:var(--gold);">${p.retiredOfficial
                ? `現已榮膺「${esc(p.retiredOfficial.honorTitle)}」（月領致仕半俸 ${p.retiredOfficial.pension} 兩基準）`
                : (canRetireNow
                  ? `已符合致仕資格：上表即領半俸 ${Math.max(25, Math.round((curOff.salary || 50) * 0.5))} 兩/月並永留後世元老遺澤！`
                  : `尚未符合門檻（當前官階 ${p.officialRank || 0}/3 · 年齡 ${p.age}/40 歲，或官階達 8 以上即可隨時急流勇退）`)}</span>
              <button class="btn btn-sm btn-gold" ${!!p.abductedByNpcId || !canRetireNow ? "disabled" : ""} onclick="GameEngine.retireFromOffice()">${p.abductedByNpcId ? "家主遭擄暫不可上表" : (p.retiredOfficial ? "已告老致仕榮歸" : "上表乞骸骨 · 告老致仕")}</button>
            </div>
          </div>
        `;
      })()}
      ${(() => {
        const curFacId = st.courtFaction || "fac_none";
        const curFac = COURT_FACTIONS.find(f => f.id === curFacId) || COURT_FACTIONS[0];
        const facLocked = st.factionChangedYear === st.date.year;
        const facActDone = st.factionActionMonth === (st.date.year * 100 + st.date.month);
        const canJoin = Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0) >= 1 || st.resources.reputation >= 120;
        return `
          <div class="sub-card" style="margin-bottom:16px; border-color:rgba(124,198,235,0.42); background:rgba(16,24,38,0.82);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
              <h4 style="margin:0;">五季朝堂派系 · 門閥政治立場 <span class="pill pill-gold">${esc(curFac.name)}</span></h4>
              ${curFac.actionName ? `<button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || facActDone || st.resources.silver < 40 || p.stamina < 7 ? "disabled" : ""} title="${esc(curFac.actionDesc)}" onclick="GameEngine.doFactionAction()">${facActDone ? "本月已行派系運作" : esc(curFac.actionName)}</button>` : `<span class="pill pill-jade">不黨孤臣 · 消忌更快</span>`}
            </div>
            <p style="margin:0 0 10px; font-size:13.5px; color:var(--text-sub);">${esc(curFac.perk)}${curFac.actionDesc ? ` ｜ 月度運作：${esc(curFac.actionDesc)}` : ""}（每年限調整一次派系；脫離舊黨將引清譽 -4、忌憚 +4）</p>
            <div class="grid-2">
              ${COURT_FACTIONS.map(f => {
                const isAct = curFacId === f.id;
                const needQual = f.id !== "fac_none" && !canJoin;
                return `<div style="padding:8px 10px; border-radius:8px; border:1px solid ${isAct ? "var(--gold-bright)" : "rgba(255,255,255,0.12)"}; background:${isAct ? "rgba(229,193,123,0.11)" : "rgba(8,12,20,0.55)"};">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                    <strong style="font-size:13.5px; color:${isAct ? "var(--gold-bright)" : "var(--text-main)"};">${esc(f.name)}</strong>
                    ${isAct ? '<span class="pill pill-gold">當前立場</span>' : `<button class="btn btn-sm" ${!!p.abductedByNpcId || facLocked || needQual ? "disabled" : ""} onclick="GameEngine.joinCourtFaction('${f.id}')">${p.abductedByNpcId ? "家主遭擄暫不可調" : (needQual ? "需入仕或聲望120" : (facLocked ? "本年已調整" : "改投此派"))}</button>`}
                  </div>
                  <div style="font-size:12.5px; color:var(--text-sub);">${esc(f.perk)}</div>
                </div>`;
              }).join("")}
            </div>
          </div>
        `;
      })()}
      ${(() => {
        const ed = GameEngine.getImperialEdict(st);
        const offSum = GameEngine.getClanOfficialsSummary(st);
        const aidDone = st.clanOfficialAidYear === st.date.year;
        return `
          <div class="sub-card" style="margin-bottom:16px; border-color:rgba(229,193,123,0.45); background:rgba(24,20,14,0.84);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
              <h4 style="margin:0;">天子現行詔書 · 朝廷大政（每兩年輪替頒行）</h4>
              <span class="pill pill-gold">${esc(ed.name)} · ${esc(ed.shortEffect)}</span>
            </div>
            <p style="margin:0; font-size:13.5px; color:var(--text-sub);">${esc(ed.desc)}</p>
          </div>
          <div class="sub-card" style="margin-bottom:16px; border-color:rgba(79,168,130,0.48); background:rgba(14,24,22,0.84);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
              <h4 style="margin:0;">一門公卿 · 族親仕途外放與朝堂助力（在官 ${offSum.count} 人 · 官脈月紅 +${offSum.totalSilver} 兩${offSum.wantedRelief > 0 ? ` · 月消忌 -${offSum.wantedRelief}` : ""}）</h4>
              <span class="pill ${aidDone ? "pill-jade" : "pill-gold"}">${aidDone ? "本年已請族官相助" : "每年可聯手助族 1 次"}</span>
            </div>
            ${offSum.list.length
              ? `<div class="grid-3" style="margin-bottom:10px;">${offSum.list.map(o => `<div class="sub-card" style="margin:0; padding:8px 10px;"><strong>${esc(o.name)}</strong> <span class="pill ${o.type === "child" ? "pill-gold" : "pill-cyan"}">${o.type === "child" ? "族嗣" : "門客"}</span><div style="font-size:12.5px; color:var(--jade); margin-top:4px;">${esc(o.pin)} ${esc(o.title)}</div><div style="font-size:12px; color:var(--text-sub);">月獻 +${o.silver} 兩 · 聲望 +${o.rep}（每年自動考評升遷）</div></div>`).join("")}</div>`
              : `<p style="margin:0 0 8px; font-size:13px; color:var(--text-sub);">尚無在官族親。子嗣高中進士／武進士，或於官居五品郡守後透過「保舉出仕」推舉成年子弟與門客，即可成就滿門公卿！</p>`}
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button class="btn btn-sm btn-jade" ${!!p.abductedByNpcId || offSum.count < 1 || aidDone || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.seekClanOfficialAid('defuse_wanted')">族官聯名申辯消忌 (7體力 · 消忌/清譽+5/政績+6)</button>
              <button class="btn btn-sm btn-primary" ${!!p.abductedByNpcId || offSum.count < 1 || aidDone || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.seekClanOfficialAid('divert_supply')">外放同僚調撥軍糧 (7體力 · 糧草/軍功+7)</button>
              <button class="btn btn-sm btn-gold" ${!!p.abductedByNpcId || offSum.count < 1 || aidDone || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.seekClanOfficialAid('trade_license')">部司親故批領官引 (7體力 · 紅利銀+120~340)</button>
            </div>
          </div>
          ${(() => {
            const effOffCensor = Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0);
            const censorUnlocked = effOffCensor >= 5 || offSum.count >= 1;
            const censorDone = st.censorInspectYear === st.date.year;
            const pacifiedPrefs = st.prefectures.filter(pr => pr.pacified);
            return `
              <div class="sub-card" style="margin-bottom:16px; border-color:rgba(229,193,123,0.48); background:rgba(20,22,30,0.86);">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                  <h4 style="margin:0; color:var(--gold-bright);">御史巡按察吏 · 審查全郡財政與吏治（累計 ${st.censorInspectsDone || 0} 次）</h4>
                  <span class="pill ${!censorUnlocked ? "pill-crimson" : (censorDone ? "pill-jade" : "pill-gold")}">${!censorUnlocked ? "需從五品(含致仕)或族官≥1" : (censorDone ? "本年巡按已畢" : "每年可奉旨巡按 1 次")}</span>
                </div>
                <p style="margin:0 0 10px; font-size:13.5px; color:var(--text-sub);">擇定一座朝廷治下郡城開展財政與吏治清查：行「鐵面清查」可肅貪賞銀、大幅消忌與縮短當地災情（並有機會順藤摸瓜查出滅門線索）；行「查帳收編」則可厚斂私潤、壯大權勢並納地方官員入己脈！</p>
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                  <select id="censor-pref-select" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:6px 10px; border-radius:7px; font-size:13.5px; min-width:210px;">
                    ${pacifiedPrefs.map(pr => `<option value="${pr.id}" ${pr.id === st.homePrefId ? "selected" : ""}>${esc(pr.name)}${pr.disaster ? `（災情尚餘${pr.disaster.monthsLeft}月）` : "（治下平靖）"}</option>`).join("")}
                  </select>
                  <button class="btn btn-sm btn-jade" ${!!p.abductedByNpcId || !censorUnlocked || censorDone || !pacifiedPrefs.length || p.stamina < 8 ? "disabled" : ""} onclick="GameEngine.inspectPrefectureGovernance(document.getElementById('censor-pref-select')?.value, 'clean')">鐵面清查吏治 (8體力 · 政績+7 · 清譽+7 · 消忌-8 · 公賞+110兩)</button>
                  <button class="btn btn-sm btn-gold" ${!!p.abductedByNpcId || !censorUnlocked || censorDone || !pacifiedPrefs.length || p.stamina < 8 ? "disabled" : ""} onclick="GameEngine.inspectPrefectureGovernance(document.getElementById('censor-pref-select')?.value, 'patronage')">查帳收編門生 (8體力 · 私潤+240兩 · 權勢+7 · 結交官員)</button>
                </div>
              </div>
            `;
          })()}
          ${(() => {
            const effOffCol = Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0);
            const colUnlocked = effOffCol >= 1 || offSum.count >= 1;
            const colDone = st.colleagueBanquetMonth === (st.date.year * 100 + st.date.month);
            const colNpcs = st.npcs
              .filter(n => n.alive && !n.abductedByNpcId && !(n.imprisonedMonths > 0) && !GameEngine.isBloodFeudEnemy(n) && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩" && (n.occId === "occ_official" || n.occId === "occ_noble") && (n.met || GameEngine.canAccessNpcStratum(n, st).allowed))
              .sort((a, b) => ((b.rank || 0) - (a.rank || 0)) || ((b.affinity || 0) - (a.affinity || 0)))
              .slice(0, 20);
            return `
              <div class="sub-card" style="margin-bottom:16px; border-color:rgba(216,133,172,0.44); background:rgba(24,18,28,0.84);">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                  <h4 style="margin:0; color:var(--gold-bright);">每月宴請朝堂同僚 · 結交同寅與府中家宴（累計 ${st.colleagueBanquetsDone || 0} 席${(st.homeBanquetAffairs || 0) > 0 ? ` · 醉夜秘情 ${st.homeBanquetAffairs} 段` : ""}）</h4>
                  <span class="pill ${!colUnlocked ? "pill-crimson" : (colDone ? "pill-jade" : "pill-plum")}">${!colUnlocked ? "需入仕(含致仕)或族官≥1" : (colDone ? "本月已設席宴同僚" : "每月可設席 1 次")}</span>
                </div>
                <p style="margin:0 0 10px; font-size:13.5px; color:var(--text-sub);">擇定一位朝官或世家名流設席款待並擇定「府中花廳家宴」或「外城酒樓雅間」：於府中設家宴免包廂費且好感與宗族加成更高，惟酒酣耳熱之際有機會觸發醉夜情動，與主角、正室、側君、已及冠成年子弟或府中門客展開三千字完整親密篇章（亦可隨時奉茶禮送回府拒之）！</p>
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-bottom:10px;">
                  <strong style="font-size:13.5px; color:var(--gold);">受邀同僚：</strong>
                  <select id="colleague-banquet-npc" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:6px 10px; border-radius:7px; font-size:13.5px; flex:1; min-width:210px;">
                    ${colNpcs.map(cn => `<option value="${cn.id}">${esc(cn.name)}（${OCCUPATION_CATALOG[cn.occId]?.name || "名士"} · 官品${cn.rank || 1} · 好感${cn.affinity}${cn.met ? "" : " · 未識"}）</option>`).join("")}
                  </select>
                  <strong style="font-size:13.5px; color:var(--plum);">設宴地點：</strong>
                  <select id="colleague-banquet-venue" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:6px 10px; border-radius:7px; font-size:13.5px; flex:1; min-width:230px;">
                    <option value="home">府中花廳家宴（免場地費 · 好感+1/宗族+1 · 有機會醉酒情動）</option>
                    <option value="tavern">外城酒樓雅間（+20兩包廂費 · 公事公辦 · 零醉酒秘情風險）</option>
                  </select>
                </div>
                <div class="grid-3">
                  ${COLLEAGUE_BANQUET_STYLES.map(cs => `
                    <div class="sub-card" style="margin:0; border-color:rgba(229,193,123,0.3);">
                      <strong style="font-size:13.5px; color:var(--gold-bright);">${esc(cs.name)}</strong>
                      <p style="font-size:12px; margin:5px 0 8px;">${esc(cs.desc)}</p>
                      <button class="btn btn-sm ${cs.id === "secret_pact" ? "btn-gold" : (cs.id === "fine_wine" ? "btn-plum" : "btn-jade")}" ${!!p.abductedByNpcId || !colUnlocked || colDone || !colNpcs.length || (cs.costSilver > 0 && st.resources.silver < cs.costSilver) || p.stamina < cs.stamina ? "disabled" : ""} onclick="GameEngine.hostColleagueBanquet(document.getElementById('colleague-banquet-npc')?.value, '${cs.id}', document.getElementById('colleague-banquet-venue')?.value || 'home')">${p.abductedByNpcId ? "家主遭擄暫不可設席" : (colDone ? "本月已設席" : `設席宴請 (${cs.costSilver ? `${cs.costSilver}兩+ · ` : "免費/20兩 · "}${cs.stamina}體力)`)}</button>
                    </div>
                  `).join("")}
                </div>
              </div>
            `;
          })()}
          ${(() => {
            const minUnlocked = (p.officialRank || 0) >= 8;
            const minDone = st.ministryActionYear === st.date.year;
            const isMinister = (p.officialRank || 0) >= 10;
            const rk = GameEngine.isRoyalKinStatus(st);
            const effOffRankR = Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0);
            const royalUnlocked = rk.claimed || rk.crownRelation >= 20 || effOffRankR >= 5 || (p.nobilityRank || 0) >= 1;
            const royalDone = st.royalActionYear === st.date.year;
            const canImpMatch = rk.claimed || effOffRankR >= 7 || (p.nobilityRank || 0) >= 3;
            const impChildMatchDone = st.imperialChildMatchYear === st.date.year;
            const impChildCands = st.children.filter(c => c.alive && !c.expelled && !c.splitOut && !c.inPalace && !c.abductedByNpcId && !c.pregnancy && c.age >= 16 && (!c.spouseName || (c.spouseWidowed && !c.isPureLove)));
            const impClanCands = st.clans.filter(cl => cl.id !== "clan_bandit");
            const canHereditary = effOffRankR >= 9 || (p.nobilityRank || 0) >= 3 || rk.claimed;
            const herWaitY = st.hereditaryOfficeYear ? Math.max(0, 3 - (st.date.year - st.hereditaryOfficeYear)) : 0;
            const herChildCands = st.children.filter(c => c.alive && !c.expelled && !c.splitOut && !c.inPalace && !c.abductedByNpcId && !c.pregnancy && c.age >= 16 && !c.recommendedOffice);
            const litD = st.graduatedLitDisciples || 0;
            const marD = st.graduatedMarDisciples || 0;
            const elderCntD = st.elderStatesmanLegacy?.count || 0;
            const totalDiscNet = litD + marD + elderCntD;
            const rallyDone = st.discipleRallyYear === st.date.year;
            const spouseOfficials = st.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort) && n.recommendedOffice);
            const hasMainNow = st.npcs.some(n => n.alive && n.isSpouse);
            const pureClosedNow = GameEngine.isHeadPureLoveLocked(st) && hasMainNow;
            const matchPool = pureClosedNow ? [] : st.npcs.filter(n => n.alive && !n.abductedByNpcId && !(n.imprisonedMonths > 0) && !GameEngine.isBloodFeudEnemy(n) && !GameEngine.isPlayerBioKin(n, st) && !(n.isSwornBrother && n.bondIntent !== "romance") && !n.isSpouse && !n.isSideConsort && !n.marriedToChildId && !n.spouseNpcId && !n.fianceNpcId && !n.isPriorGenElder && n.relation !== "先代長輩" && n.bondIntent !== "friendship" && n.clanId !== "clan_bandit" && (n.clanId === "clan_crown" || n.occId === "occ_noble" || n.occId === "occ_official")).sort((a, b) => (b.affinity || 0) - (a.affinity || 0)).slice(0, 18);
            return `
              <div class="sub-card" style="margin-bottom:16px; border-color:rgba(229,193,123,0.52); background:rgba(26,20,14,0.86);">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                  <h4 style="margin:0; color:var(--gold-bright);">天恩蔭子補官與門生故吏朝堂奧援</h4>
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <span class="pill ${canHereditary ? "pill-gold" : "pill-crimson"}">${canHereditary ? (herWaitY > 0 ? `恩蔭候期 ${herWaitY} 年` : "可請領恩蔭補官") : "恩蔭須從三品／伯爵／皇親"}</span>
                    <span class="pill pill-cyan">門生故吏網：文 ${litD} · 武 ${marD} · 元老 ${elderCntD}</span>
                  </div>
                </div>
                <div class="grid-2" style="gap:10px;">
                  <div class="sub-card" style="margin:0; border-color:rgba(229,193,123,0.34);">
                    <strong style="color:var(--gold-bright); font-size:14px;">恩蔭補官 · 免試直授八品／七品官職（每三年一次 · 累計 ${st.hereditaryOfficesDone || 0} 次）</strong>
                    <p style="font-size:12px; margin:5px 0 8px; color:var(--text-sub);">憑顯赫官爵奏請聖上恩蔭成年未仕子嗣（≥16歲、未懷孕），免歷科場直接授任正八品縣丞／正七品知縣實官，聲望 +8、權勢 +6！</p>
                    ${herChildCands.length ? `
                      <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                        <select id="hereditary-child-select" style="flex:1; min-width:160px; background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:5px 8px; border-radius:6px; font-size:12.5px;">
                          ${herChildCands.map(c => `<option value="${c.id}">${esc(c.name)}（${c.age}歲 · 文${c.stats.lit}/計${c.stats.sch}）</option>`).join("")}
                        </select>
                        <button class="btn btn-sm btn-gold" ${!!p.abductedByNpcId || !canHereditary || herWaitY > 0 || st.resources.silver < 120 || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.grantHereditaryOffice(document.getElementById('hereditary-child-select')?.value)">${p.abductedByNpcId ? "家主遭擄暫不可奏" : (herWaitY > 0 ? `尚須候 ${herWaitY} 年` : "奏請恩蔭補官 (120兩 · 7體力)")}</button>
                      </div>
                    ` : `<span style="font-size:12px; color:var(--text-sub);">暫無年滿 16 歲且尚未任官之在府成年子嗣。</span>`}
                    ${spouseOfficials.length ? `<div style="margin-top:8px; padding-top:6px; border-top:1px solid rgba(255,255,255,0.08); font-size:12px;">在官正側室：${spouseOfficials.map(sp => `${esc(sp.name)} <button class="btn btn-sm btn-crimson" ${!!p.abductedByNpcId ? "disabled" : ""} style="padding:1px 6px; font-size:11px; margin-left:4px;" onclick="GameEngine.recallClanOfficial('retainer','${sp.id}')">辭官歸府</button>`).join(" ")}</div>` : ""}
                  </div>
                  <div class="sub-card" style="margin:0; border-color:rgba(124,198,235,0.34);">
                    <strong style="color:var(--cyan); font-size:14px;">匯聚門生故吏奧援（每年一次 · 免費 7體力 · 累計 ${st.discipleRalliesDone || 0} 次）</strong>
                    <p style="font-size:12px; margin:5px 0 8px; color:var(--text-sub);">動員本宗歷代出師文生、武徒與致仕元老脈絡協理朝政、商路或軍務（規模隨出師人數與元老世數水漲船高）！</p>
                    <div style="display:flex; gap:6px; flex-wrap:wrap;">
                      <button class="btn btn-sm btn-jade" ${!!p.abductedByNpcId || totalDiscNet < 1 || rallyDone || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.rallyClanDisciples('court')">門生保奏 (政績+${Math.min(9, 5 + litD + elderCntD)} · 忌憚-8)</button>
                      <button class="btn btn-sm btn-gold" ${!!p.abductedByNpcId || totalDiscNet < 1 || rallyDone || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.rallyClanDisciples('commerce')">故吏籌銀 (+${Math.min(340, 120 + totalDiscNet * 25)}兩 · 商會+9)</button>
                      <button class="btn btn-sm btn-crimson" ${!!p.abductedByNpcId || totalDiscNet < 1 || rallyDone || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.rallyClanDisciples('military')">武徒效命 (軍功+${Math.min(9, 5 + marD + elderCntD)} · 士氣+7)</button>
                    </div>
                  </div>
                </div>
              </div>
              <div class="sub-card" style="margin-bottom:16px; border-color:rgba(124,198,235,0.48); background:rgba(14,20,34,0.86);">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                  <h4 style="margin:0;">六部尚書實權政務批示（累計親批 ${st.ministryDecreesDone || 0} 次）</h4>
                  <span class="pill ${!minUnlocked ? "pill-crimson" : (minDone ? "pill-jade" : "pill-gold")}">${!minUnlocked ? "需官居正四品六部郎中 (Lv.8+)" : (minDone ? "本年部務已批示" : (isMinister ? "尚書／相臣總裁 · 成效 +25%" : "已入六部 · 每年可親批 1 次"))}</span>
                </div>
                <p style="margin:0 0 10px; font-size:13.5px; color:var(--text-sub);">官居正四品「六部郎中」以上即可每年親批一項吏、戶、兵、刑部實權大政（官拜正二品六部尚書以上成效再 +25%），清流正道與權臣強勢皆可自由權衡！</p>
                <div class="grid-2">
                  ${MINISTRY_DIRECTIVES.map(md => `
                    <div class="sub-card" style="margin:0; ${!minUnlocked ? "opacity:0.72;" : ""}">
                      <h4 style="font-size:14.5px; margin:0 0 4px;">${esc(md.ministry)}</h4>
                      <p style="font-size:12px; margin:0 0 8px;">${esc(md.desc)}</p>
                      <div style="display:flex; flex-direction:column; gap:6px;">
                        <button class="btn btn-sm btn-jade" style="white-space:normal; text-align:left; line-height:1.45;" ${!!p.abductedByNpcId || !minUnlocked || minDone || p.stamina < 8 ? "disabled" : ""} title="${esc(md.optA.summary)}" onclick="GameEngine.executeMinistryDecree('${md.id}','${md.optA.id}')"><strong>${esc(md.optA.label)}</strong><span style="display:block; font-size:11.5px; opacity:0.9;">${esc(md.optA.summary)}</span></button>
                        <button class="btn btn-sm btn-gold" style="white-space:normal; text-align:left; line-height:1.45;" ${!!p.abductedByNpcId || !minUnlocked || minDone || p.stamina < 8 ? "disabled" : ""} title="${esc(md.optB.summary)}" onclick="GameEngine.executeMinistryDecree('${md.id}','${md.optB.id}')"><strong>${esc(md.optB.label)}</strong><span style="display:block; font-size:11.5px; opacity:0.9;">${esc(md.optB.summary)}</span></button>
                      </div>
                    </div>
                  `).join("")}
                </div>
              </div>
              <div class="sub-card" style="margin-bottom:16px; border-color:rgba(216,133,172,0.48); background:rgba(28,16,26,0.84);">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                  <h4 style="margin:0;">皇室宗室互動 · 皇親冊封、立儲表態與御旨賜婚（洛京宗室關係 ${rk.crownRelation}${st.royalHeirBacking ? ` · 已表態：${st.royalHeirBacking === "heir_eldest" ? "仁德嫡長皇子" : "英武藩鎮皇子"}` : ""}）</h4>
                  ${rk.claimed ? '<span class="pill pill-gold">御封皇親家族 · 月聲望+5 / 消忌-1</span>' : (rk.eligible ? `<button class="btn btn-sm btn-gold" ${!!p.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.royalCourtAction('claim_royal_kin')">${p.abductedByNpcId ? "家主遭擄暫不可奏" : "奏請冊封【皇親家族】(+8聲望 · +7權勢)"}</button>` : `<span class="pill">${esc(rk.reason)}</span>`)}
                </div>
                <p style="margin:0 0 10px; font-size:13.5px; color:var(--text-sub);">與洛京殘淵宗室聯姻結親或歃血會盟可獲封「皇親家族」；凡官居從五品、受封爵位或宗室關係 ≥ 20，每年可赴宮禁行一項皇室政治互動（累計 ${st.royalActionsDone || 0} 次 · 從龍定策 ${st.dragonMeritsDone || 0} 次；押注儲君將於每四年五季易鼎或宮變時觸發從龍封賞結算）。</p>
                <div class="grid-3">
                  <div class="sub-card" style="margin:0;">
                    <h4 style="font-size:14px; margin:0 0 5px;">御前密議立儲 <span class="pill pill-gold">80兩 · 7體力</span></h4>
                    <select id="royal-heir-select" style="width:100%; background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:5px 7px; border-radius:6px; font-size:12.5px; margin-bottom:7px;">
                      ${ROYAL_HEIR_CANDIDATES.map(rc => `<option value="${rc.id}" ${st.royalHeirBacking === rc.id ? "selected" : ""}>${esc(rc.name)}</option>`).join("")}
                    </select>
                    <button class="btn btn-sm btn-primary" ${!!p.abductedByNpcId || !royalUnlocked || royalDone || st.resources.silver < 80 || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.royalCourtAction('advise_heir', document.getElementById('royal-heir-select')?.value)">${p.abductedByNpcId ? "家主遭擄暫不可赴" : (!royalUnlocked ? "需5品/封爵/宗室20" : (royalDone ? "本年已赴宮禁" : "進表輔佐儲君"))}</button>
                  </div>
                  <div class="sub-card" style="margin:0;">
                    <h4 style="font-size:14px; margin:0 0 5px;">奏請御旨賜婚 <span class="pill pill-plum">100兩 · 7體力</span></h4>
                    <select id="royal-match-target" style="width:100%; background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:5px 7px; border-radius:6px; font-size:12.5px; margin-bottom:7px;">
                      <option value="">賜福闔府正側室（全體好感+7·和睦+7）</option>
                      ${matchPool.map(mn => `<option value="${mn.id}">賜婚：${esc(mn.name)}（好感${mn.affinity} · ${OCCUPATION_CATALOG[mn.occId]?.name || "名流"}）</option>`).join("")}
                    </select>
                    <button class="btn btn-sm btn-plum" ${!!p.abductedByNpcId || !royalUnlocked || royalDone || !canImpMatch || st.resources.silver < 100 || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.royalCourtAction('imperial_match', document.getElementById('royal-match-target')?.value || null)">${p.abductedByNpcId ? "家主遭擄暫不可赴" : (!canImpMatch ? "需皇親/從四品/鎮軍伯" : (royalDone ? "本年已赴宮禁" : "請頒御旨賜婚"))}</button>
                  </div>
                  <div class="sub-card" style="margin:0;">
                    <h4 style="font-size:14px; margin:0 0 5px;">赴宗室御宴斡旋 <span class="pill pill-jade">90兩 · 7體力</span></h4>
                    <p style="font-size:12px; margin:0 0 8px;">與洛京王孫把酒言歡：宗室關係 +8、消忌 -8、聲望 +6、情意 +7 並結識名流。</p>
                    <button class="btn btn-sm btn-jade" ${!!p.abductedByNpcId || !royalUnlocked || royalDone || st.resources.silver < 90 || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.royalCourtAction('royal_banquet')">${p.abductedByNpcId ? "家主遭擄暫不可赴" : (!royalUnlocked ? "需5品/封爵/宗室20" : (royalDone ? "本年已赴宮禁" : "應邀赴洛京御宴"))}</button>
                  </div>
                </div>
                <div style="margin-top:12px; padding:10px 12px; border-radius:8px; background:rgba(14,10,18,0.72); border:1px solid rgba(229,193,123,0.34);">
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:7px;">
                    <strong style="font-size:14px; color:var(--gold-bright);">奏請聖上為族嗣御旨賜婚（累計 ${st.imperialChildMatchesDone || 0} 樁）</strong>
                    <div style="display:flex; gap:6px; flex-wrap:wrap;">
                      <span class="pill pill-gold">免聘禮 · 御賞 +220 兩 · 親家關係 +8</span>
                      <span class="pill ${impChildMatchDone ? "pill-jade" : "pill-plum"}">${impChildMatchDone ? "本年已請頒子嗣賜婚旨" : "每年可奏請 1 樁"}</span>
                    </div>
                  </div>
                  ${impChildCands.length
                    ? `<div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                        <select id="royal-child-match-child" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:6px 9px; border-radius:6px; font-size:13px; min-width:190px;">
                          ${impChildCands.map(c => `<option value="${c.id}">${esc(c.name)}（第${c.generation}代 · ${c.age}歲 · ${c.role}${c.spouseWidowed ? " · 喪偶" : ""}）</option>`).join("")}
                        </select>
                        <select id="royal-child-match-clan" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:6px 9px; border-radius:6px; font-size:13px; min-width:190px;">
                          ${impClanCands.map(cl => `<option value="${cl.id}">${esc(cl.name)}（勢力 ${cl.power} · 關係 ${cl.relation}）</option>`).join("")}
                        </select>
                        <button class="btn btn-sm btn-gold" ${!!p.abductedByNpcId || !canImpMatch || impChildMatchDone || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.petitionImperialChildMatch(document.getElementById('royal-child-match-child')?.value, document.getElementById('royal-child-match-clan')?.value)">${p.abductedByNpcId ? "家主遭擄暫不可奏" : (!canImpMatch ? "需皇親/從四品/鎮軍伯" : (impChildMatchDone ? "本年已請旨" : "入殿奏請子嗣賜婚 (7體力 · 免聘禮)"))}</button>
                      </div>`
                    : `<p style="margin:0; font-size:12.5px; color:var(--text-sub);">府中暫無年滿 16 歲之未婚或喪偶成年子弟，待子弟及冠後即可奏請聖上御旨作伐、免聘禮並領宮廷彩銀 +220 兩！</p>`}
                </div>
                ${(() => {
                  const selTierOk = GameEngine.getClanTier(st.resources.reputation).rank >= 3 || Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0) >= 3 || (p.nobilityRank || 0) >= 1 || !!st.isRoyalKin;
                  const selWait = st.imperialSelectionYear ? Math.max(0, 3 - (st.date.year - st.imperialSelectionYear)) : 0;
                  const selCands = st.children.filter(c => c.alive && !c.expelled && !c.splitOut && !c.inPalace && !c.abductedByNpcId && !c.pregnancy && c.id !== st.heirId && c.age >= 16 && c.age <= 30 && (c.generation || 1) >= (st.generation || 1) && (!c.spouseName || (c.spouseWidowed && !c.isPureLove)) && !(Array.isArray(c.sideConsorts) && c.sideConsorts.length > 0));
                  const palaceList = (Array.isArray(st.palaceConsorts) ? st.palaceConsorts : []).filter(pc => pc.alive !== false);
                  return `
                    <div style="margin-top:12px; padding:10px 12px; border-radius:8px; background:rgba(24,12,24,0.78); border:1px solid rgba(216,133,172,0.42);">
                      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:7px;">
                        <strong style="font-size:14px; color:var(--gold-bright);">洛京皇家君侍選秀 · 舉薦絕色俊彥入宮承恩（在宮 ${palaceList.length} 人）</strong>
                        <span class="pill ${!selTierOk ? "pill-crimson" : (selWait > 0 ? "pill-jade" : "pill-plum")}">${!selTierOk ? "需 3 階縣望或七品官" : (selWait > 0 ? `每三載一屆（尚須 ${selWait} 年）` : "本屆可薦 1 名非世子俊彥 · 100兩")}</span>
                      </div>
                      ${palaceList.length ? `<div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">${palaceList.map(pc => `<span class="pill pill-gold">${esc(pc.name)}（${pc.age || 18}歲）· ${esc(pc.rankTitle || pc.title || "君侍")}（月賞+${pc.monthlySilver}兩 / 聲望+${pc.monthlyRep} / 消忌-${pc.wantedRelief}）</span>`).join("")}</div>` : ""}
                      ${selCands.length
                        ? `<div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                            <select id="royal-selection-child" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:6px 9px; border-radius:6px; font-size:13px; flex:1; min-width:230px;">
                              ${selCands.map(c => `<option value="${c.id}">${esc(c.name)}（第${c.generation}代 · ${c.age}歲 · 魅${c.stats.cha}/藝${c.stats.art}/文${c.stats.lit}${(!c.virginity || c.virginity.chuzi) ? " · 處子完璧+10" : ""}）</option>`).join("")}
                            </select>
                            <button class="btn btn-sm btn-plum" ${!!p.abductedByNpcId || !selTierOk || selWait > 0 || st.resources.silver < 100 || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.enterImperialSelection(document.getElementById('royal-selection-child')?.value)">${p.abductedByNpcId ? "家主遭擄暫不可薦" : (!selTierOk ? "門第未達" : (selWait > 0 ? `尚候 ${selWait} 年` : "應召入宮選秀 (100兩 · 7體力)"))}</button>
                          </div>`
                        : `<p style="margin:0; font-size:12.5px; color:var(--text-sub);">府中暫無 16–30 歲之未婚、未孕且非世子之同輩或後輩俊彥（魅力、藝才、文才與處子完璧皆助高中玉階貴君，入選即享皇親資格與月俸恩賞）！</p>`}
                    </div>
                  `;
                })()}
              </div>
              ${(() => {
                const effOffMem = Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0);
                const memUnlocked = effOffMem >= 5 || (p.nobilityRank || 0) >= 2 || !!st.isRoyalKin;
                const memDone = st.memorialYear === st.date.year;
                const rebelPrefs = st.prefectures.filter(pr => !pr.pacified && (pr.rebelPower || 0) > 0);
                const impeachClans = st.clans.filter(cl => cl.id !== "clan_bandit" && cl.id !== "clan_crown");
                return `
                  <div class="sub-card" style="margin-bottom:16px; border-color:rgba(218,92,108,0.48); background:rgba(26,16,20,0.86);">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                      <h4 style="margin:0; color:var(--gold-bright);">御前奏疏 · 奏請朝廷出兵收復失郡與彈劾世家（累計 ${st.memorialsDone || 0} 封）</h4>
                      <span class="pill ${!memUnlocked ? "pill-crimson" : (memDone ? "pill-jade" : "pill-gold")}">${!memUnlocked ? "需從五品(含致仕) / 男爵 / 皇親" : (memDone ? "本年御前奏疏已遞" : "每年限呈 1 封 · 95兩 · 7體力")}</span>
                    </div>
                    <p style="margin:0 0 10px; font-size:13.5px; color:var(--text-sub);">官居從五品(Lv.5+)含致仕、受封男爵(Lv.2+)或為皇親家族，即可於早朝快馬上呈重大奏摺：奏請洛京發兵重創並收復叛亂失郡，或鐵面彈劾敵對世家奪其威勢並領御賜檢舉嘉獎！</p>
                    <div class="grid-2">
                      <div class="sub-card" style="margin:0;">
                        <h4 style="font-size:14px; margin:0 0 5px;">奏請王師出兵收復失郡 <span class="pill pill-crimson">重創叛力 20–32</span></h4>
                        ${rebelPrefs.length
                          ? `<select id="memorial-expedition-pref" style="width:100%; background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:5px 7px; border-radius:6px; font-size:12.5px; margin-bottom:8px;">
                              ${rebelPrefs.map(pr => `<option value="${pr.id}">${esc(pr.name)}（叛軍勢力 ${pr.rebelPower} · ${esc(pr.status)}）</option>`).join("")}
                            </select>
                            <button class="btn btn-sm btn-crimson" ${!!p.abductedByNpcId || !memUnlocked || memDone || st.resources.silver < 95 || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.submitImperialMemorial('expedition', document.getElementById('memorial-expedition-pref')?.value)">${p.abductedByNpcId ? "家主遭擄暫不可奏" : (!memUnlocked ? "資格未達" : (memDone ? "本年已呈奏摺" : "呈遞出兵奏摺 (95兩 · 7體力)"))}</button>`
                          : `<p style="margin:0; font-size:12.5px; color:var(--jade);">九州十三郡已悉數光復歸於王化，暫無失郡待討！</p>`}
                      </div>
                      <div class="sub-card" style="margin:0;">
                        <h4 style="font-size:14px; margin:0 0 5px;">上書鐵面彈劾敵對世家 <span class="pill pill-gold">奪勢 · 賞銀 +145兩</span></h4>
                        <select id="memorial-impeach-clan" style="width:100%; background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:5px 7px; border-radius:6px; font-size:12.5px; margin-bottom:8px;">
                          ${impeachClans.map(cl => `<option value="${cl.id}">${esc(cl.name)}（威勢 ${cl.power} · 關係 ${cl.relation}）</option>`).join("")}
                        </select>
                        <button class="btn btn-sm btn-gold" ${!!p.abductedByNpcId || !memUnlocked || memDone || st.resources.silver < 95 || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.submitImperialMemorial('impeach', document.getElementById('memorial-impeach-clan')?.value)">${p.abductedByNpcId ? "家主遭擄暫不可奏" : (!memUnlocked ? "資格未達" : (memDone ? "本年已呈奏摺" : "呈遞彈劾奏摺 (95兩 · 7體力)"))}</button>
                      </div>
                    </div>
                  </div>
                `;
              })()}
            `;
          })()}
        `;
      })()}
      ${(() => {
        const ownedPlaques = st.clanPlaques || [];
        const tierRankP = GameEngine.getClanTier(st.resources.reputation).rank;
        const aliveKidsP = GameEngine.countLivingClanDescendants(st);
        return `
          <div class="sub-card" style="margin-bottom:16px; border-color:rgba(229,193,123,0.52); background:rgba(28,22,14,0.84);">
            <h4>朝廷勅賜御匾 · 六大門庭金字榮匾（已高懸 ${ownedPlaques.length} / ${IMPERIAL_PLAQUES.length} 塊 · 跨代永存門楣）</h4>
            <p style="margin:0 0 10px; font-size:13.5px;">凡我世家於德行、科舉、忠勇、貨殖、家風或族望達成盛舉，即可奏請天子勅賜金字御匾高懸正門，世代永享加成並光耀百代！</p>
            <div class="grid-3">
              ${IMPERIAL_PLAQUES.map(pl => {
                const has = ownedPlaques.includes(pl.id);
                const reqMet = (pl.id === "plaque_virtue" && (p.gauges.cleanRep || 0) >= 75 && (st.tributesDone || 0) >= 1)
                  || (pl.id === "plaque_scholar" && (Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0) >= 5 || st.children.some(c => !c.expelled && (c.examRank || 0) >= 3)))
                  || (pl.id === "plaque_martial" && ((p.nobilityRank || 0) >= 2 || !!st.revenge.resolved))
                  || (pl.id === "plaque_commerce" && (st.shops.length >= 4 || (st.caravansCompleted || 0) >= 2))
                  || (pl.id === "plaque_harmony" && aliveKidsP >= 3 && (p.gauges.harmony || 0) >= 80)
                  || (pl.id === "plaque_legacy" && (tierRankP >= 6 || (st.generation || 1) >= 2));
                return `
                  <div class="sub-card" style="margin:0; ${has ? "border-color:var(--gold-bright); background:rgba(229,193,123,0.12);" : ""}">
                    <h4 style="font-size:14px; margin:0 0 4px;">${esc(pl.name)} ${has ? '<span class="pill pill-jade">已高懸門楣</span>' : ""}</h4>
                    <div style="font-size:11.5px; color:${reqMet || has ? "var(--jade)" : "var(--text-sub)"}; margin-bottom:5px;">條件：${esc(pl.reqText)}</div>
                    <p style="font-size:12px; margin:0 0 8px;">${esc(pl.desc)}</p>
                    ${has ? `<span style="font-size:12px; color:var(--gold-bright);">御匾永鎮門庭，跨代生效中</span>` : `<button class="btn btn-sm btn-gold" ${!!p.abductedByNpcId || !reqMet || st.resources.silver < pl.cost || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.petitionImperialPlaque('${pl.id}')">${p.abductedByNpcId ? "家主遭擄暫不可請" : (reqMet ? `請頒勅賜 (${pl.cost}兩 · 7體力)` : "資歷未達")}</button>`}
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        `;
      })()}
      <h4 style="color:var(--gold); margin:0 0 10px;">五季十二階文官仕途表</h4>
      <div class="grid-3">${OFFICIAL_RANKS.slice(1).map(o => `<div class="sub-card" style="${Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0) >= o.rank ? "border-color:var(--gold);" : "opacity:0.75;"}"><h4>${o.rank}. ${o.title} <span class="pill pill-gold">${o.pin}</span></h4><p>月俸 ${o.salary} 兩 · 需政績 ${o.meritReq}</p></div>`).join("")}</div>
    `;
  }

  function renderMilitaryTab(st, tab) {
    const p = st.player;
    if (tab === 0) {
      const troubled = st.prefectures.filter(pr => !pr.pacified);
      const rebelOpDone = st.rebelOpMonth === (st.date.year * 100 + st.date.month);
      const rivalOpts = st.clans.filter(c => c.id !== "clan_bandit" && c.id !== "clan_crown" && !c.bloodPact);
      return `
        <div class="cg-banner"><img src="${CG_BANNERS.war}" alt="平叛剿匪"><div class="cg-caption"><span>亂世烽火 · 揮師平叛與叛軍陰謀外交</span><span>當前軍功：${p.militaryMerit} · 私兵 ${st.fief.troops} 人 · 密策累計 ${st.rebelOpsDone || 0} 次</span></div></div>
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.42); background:rgba(22,18,16,0.82);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <span style="font-size:13.5px;"><strong>叛軍陰謀外交</strong>：除直接領兵出征外，每月可暗行一次「離間叛軍」「不戰招安勸降」或「驅虎吞狼騷擾敵族」密策。</span>
            <span class="pill ${rebelOpDone ? "pill-jade" : "pill-gold"}">${rebelOpDone ? "本月叛軍密策已施" : "本月尚可籌謀 1 次密策"}</span>
          </div>
        </div>
        ${(() => {
          const curSeasonW = st.date.year * 10 + Math.ceil(st.date.month / 3);
          const warSupDone = st.warSupportSeason === curSeasonW;
          return `
            <div class="sub-card" style="margin-bottom:14px; border-color:rgba(218,92,108,0.48); background:rgba(24,16,18,0.86);">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                <h4 style="margin:0; color:var(--gold-bright);">朝廷軍糧徵調與跨郡協防 · 勤王護國（累計 ${st.warSupportsDone || 0} 次）</h4>
                <span class="pill ${warSupDone ? "pill-jade" : "pill-gold"}">${warSupDone ? "本季勤王支援已辦" : "每季可支援禁軍 1 次"}</span>
              </div>
              <p style="margin:0 0 10px; font-size:13px; color:var(--text-sub);">亂世烽煙不息，世家可每季主動向皇家禁軍籌措軍糧、捐輸軍餉或調派私兵協防他郡官軍，重創指定叛亂州郡賊勢並速獲高額軍功、封爵捷徑與洛京聖眷！</p>
              ${troubled.length ? `
                <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-bottom:10px;">
                  <strong style="font-size:13px; color:var(--gold);">指定支援前線戰區：</strong>
                  <select id="war-support-pref" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:5px 9px; border-radius:6px; font-size:13px;">
                    ${troubled.map(tp => `<option value="${tp.id}">${esc(tp.name)}（叛力 ${tp.rebelPower} · ${esc(tp.status)}）</option>`).join("")}
                  </select>
                </div>
              ` : ""}
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button class="btn btn-sm btn-gold" ${!!p.abductedByNpcId || warSupDone || st.resources.grain < 45 || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.supportImperialWarEffort('supply_grain', document.getElementById('war-support-pref')?.value || null)">籌措軍糧助禁軍 (45糧 · 7體力 · 軍功+7 · 削賊-10)</button>
                <button class="btn btn-sm btn-crimson" ${!!p.abductedByNpcId || warSupDone || (st.fief.troops || 0) < 60 || st.resources.silver < 60 || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.supportImperialWarEffort('dispatch_reinforce', document.getElementById('war-support-pref')?.value || null)">遣私兵協防鄰郡 (私兵≥60 · 60兩 · 軍功+7 · 削賊-16)</button>
                <button class="btn btn-sm btn-jade" ${!!p.abductedByNpcId || warSupDone || st.resources.silver < 160 || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.supportImperialWarEffort('war_bond', null)">捐輸軍餉募義勇 (160兩 · 7體力 · 軍功+7 · 忌憚-7)</button>
              </div>
            </div>
          `;
        })()}
        ${(() => {
          const allyBorrowCands = GameEngine.getAccessiblePeerClans(st).filter(c => (c.allied || c.bloodPact) && (c.relation || 0) >= 45);
          const allyDone = st.allyTroopYear === st.date.year;
          const curSeasonB = st.date.year * 10 + Math.ceil(st.date.month / 3);
          const allyBuffOn = st.alliedWarBuffSeason === curSeasonB;
          return `
            <div class="sub-card" style="margin-bottom:16px; border-color:rgba(124,198,235,0.52); background:rgba(14,20,32,0.86);">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
                <h4 style="margin:0; color:var(--gold-bright);">同盟世家虎符借兵 · 合縱聯軍平叛（累計 ${st.allyTroopsDone || 0} 次）</h4>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  ${allyBuffOn ? '<span class="pill pill-gold">本季盟軍助陣 · 實戰戰力 +14</span>' : ""}
                  <span class="pill ${allyDone ? "pill-jade" : (allyBorrowCands.length ? "pill-cyan" : "pill-crimson")}">${allyDone ? "本年已持虎符借兵" : (allyBorrowCands.length ? `可借兵盟族 ${allyBorrowCands.length} 家（每年 1 次）` : "須結商盟／歃血盟約且關係 ≥ 45")}</span>
                </div>
              </div>
              <p style="margin:0 0 10px; font-size:13px; color:var(--text-sub);">亂世合縱方成大事！凡與本宗締結「九州商盟」或「歃血盟約」且關係達 45 以上之望族，每年皆可持虎符與犒軍銀借調其精銳部曲：既可聯軍突襲叛亂州郡重創賊勢（歃血盟約威勢加倍），亦可借兵入營令本季沙場對決戰力 +14 並充實私兵義勇！</p>
              ${allyBorrowCands.length ? `
                <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-bottom:10px;">
                  <select id="ally-troop-clan" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:5px 9px; border-radius:6px; font-size:13px;">
                    ${allyBorrowCands.map(ac => `<option value="${ac.id}">${esc(ac.name)}（${ac.bloodPact ? "歃血盟約" : "九州商盟"} · 威勢${ac.power} · 關係${ac.relation}）</option>`).join("")}
                  </select>
                  ${troubled.length ? `
                    <select id="ally-troop-pref" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:5px 9px; border-radius:6px; font-size:13px;">
                      ${troubled.map(tp => `<option value="${tp.id}">聯軍突襲：${esc(tp.name)}（叛力 ${tp.rebelPower}）</option>`).join("")}
                    </select>
                  ` : ""}
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  <button class="btn btn-sm btn-gold" ${!!p.abductedByNpcId || allyDone || st.resources.silver < 80 || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.requestAllyTroops(document.getElementById('ally-troop-clan')?.value, 'pacify', document.getElementById('ally-troop-pref')?.value || null)">${troubled.length ? "持虎符聯軍平叛 (80兩 · 7體力 · 削賊-14~26 · 軍功+7)" : "九州聯軍大閱兵 (80兩 · 7體力 · 士氣+7 · 軍功+7)"}</button>
                  <button class="btn btn-sm btn-cyan" ${!!p.abductedByNpcId || allyDone || st.resources.silver < 90 || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.requestAllyTroops(document.getElementById('ally-troop-clan')?.value, 'reinforce', null)">借調精銳入營助戰 (90兩 · 7體力 · 本季戰力+14 · 添兵)</button>
                </div>
              ` : `<span style="font-size:12.5px; color:var(--text-sub);">請先往「九州榜單 → 天下世家榜」與他族締結商盟或歃血盟約並維持關係 ≥ 45，即可開啟虎符借兵！</span>`}
            </div>
          `;
        })()}
        ${!troubled.length ? `<div class="sub-card"><p style="color:var(--jade);">九州十三郡皆已重歸治下，海內清平！</p></div>` : `<div class="grid-2">${troubled.map(pr => `
          <div class="sub-card">
            <h4>${pr.name} <span class="pill pill-crimson">${pr.status}</span></h4>
            <p>${pr.desc}</p>
            <p>殘餘叛軍／匪眾勢力：<strong style="color:var(--crimson);">${pr.rebelPower}</strong>${pr.rebelPower <= 28 ? ' <span class="pill pill-jade">已達招安勸降門檻</span>' : ""}</p>
            <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
              <button class="btn btn-sm btn-crimson" ${!!p.abductedByNpcId || p.pregnancy || p.stamina < 9 ? "disabled" : ""} onclick="GameEngine.startDuel({mode:'combat', enemyName:'${pr.name}亂軍與匪首', enemyPower:${45 + pr.rebelPower}, prefId:'${pr.id}'})">${p.abductedByNpcId ? "家主遭擄暫不可出兵" : (p.pregnancy ? "孕期忌出兵平叛" : "領兵出征平叛 (-9體力)")}</button>
              <button class="btn btn-sm btn-jade" ${!!p.abductedByNpcId || rebelOpDone || st.resources.silver < 60 || p.stamina < 8 ? "disabled" : ""} onclick="GameEngine.rebelDiplomacy('${pr.id}', 'sow_discord')">離間叛軍 (60兩 · 8體力)</button>
              <button class="btn btn-sm btn-gold" ${!!p.abductedByNpcId || rebelOpDone || st.resources.silver < 110 || p.stamina < 8 ? "disabled" : ""} onclick="GameEngine.rebelDiplomacy('${pr.id}', 'persuade_surrender')">招安勸降 (110兩 · 8體力)</button>
            </div>
            ${rivalOpts.length ? `<div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; padding-top:6px; border-top:1px solid rgba(255,255,255,0.08);">
              <select id="rebel-target-${pr.id}" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:4px 7px; border-radius:6px; font-size:12.5px;">${rivalOpts.map(rc => `<option value="${rc.id}">${esc(rc.name)}（威勢${rc.power}${rc.allied ? " · 商盟" : ""}）</option>`).join("")}</select>
              <button class="btn btn-sm btn-plum" ${!!p.abductedByNpcId || rebelOpDone || st.resources.silver < 100 || p.stamina < 8 ? "disabled" : ""} onclick="GameEngine.rebelDiplomacy('${pr.id}', 'harass_rival', document.getElementById('rebel-target-${pr.id}')?.value)">驅虎吞狼騷擾 (100兩 · 8體力 · 清譽-6)</button>
            </div>` : ""}
          </div>`).join("")}</div>`}
      `;
    }
    const curNob = NOBILITY_TITLES[p.nobilityRank]; const nextNob = NOBILITY_TITLES[p.nobilityRank + 1];
    const fb = st.fief.buildings || {};
    const fiefTotalLv = Object.values(fb).reduce((a, v) => a + (v || 0), 0);
    const baseCap = curNob.troopsCap || (GameEngine.getClanTier(st.resources.reputation).rank >= 4 ? 120 : 0);
    const cap = baseCap + (fb.fief_armory || 0) * 80;
    const taxRate = st.fief.taxRate || 10;
    const taxMult = taxRate === 5 ? 0.8 : (taxRate === 18 ? 1.45 : 1.0);
    const fiefEdictMult = GameEngine.getImperialEdict(st).fiefMult || 1.0;
    const effFiefIncome = Math.round((curNob.fiefIncome + (fb.fief_market || 0) * 75 + (st.fiefBonusIncome || 0)) * taxMult * fiefEdictMult);
    const missingTroops = Math.max(0, cap - (st.fief.troops || 0));
    const fillAdd = Math.min(missingTroops, Math.floor(st.resources.silver / 6));
    const fillCost = fillAdd * 6;
    const fiefCands = FIEF_BUILDINGS
      .map(bDef => { const lv = fb[bDef.id] || 0; return lv < bDef.maxLv ? { bDef, lv, baseCost: Math.round(bDef.baseCost * Math.pow(1.45, lv)) } : null; })
      .filter(Boolean)
      .sort((a, b) => a.baseCost - b.baseCost);
    let fiefBatchCnt = 0;
    let fiefBatchCost = 0;
    if (p.nobilityRank >= 1 && fiefCands.length) {
      let dCnt = 0;
      let dSum = 0;
      for (const it of fiefCands) {
        const dc = Math.round(it.baseCost * 0.95);
        if (dSum + dc <= st.resources.silver) { dSum += dc; dCnt += 1; }
        else break;
      }
      if (dCnt >= 2) { fiefBatchCnt = dCnt; fiefBatchCost = dSum; }
      else if (fiefCands[0].baseCost <= st.resources.silver) { fiefBatchCnt = 1; fiefBatchCost = fiefCands[0].baseCost; }
    }
    return `
      <div class="cg-banner"><img src="${CG_BANNERS.fief_stronghold}" alt="世家封邑大營與城防" onclick="GameUI.openLightbox('${CG_BANNERS.fief_stronghold}')" style="cursor:pointer;"><div class="cg-caption"><span>${esc(st.clanName)} · 爵位封邑要塞與私兵大營</span><span>當前爵位：${esc(curNob.title)} · 私兵 ${st.fief.troops}/${cap} 人</span></div></div>
      <div class="grid-2" style="margin-bottom:16px;">
        <div class="sub-card">
          <h4>當前爵位：${curNob.title}</h4>
          <p>封地月入：${effFiefIncome} 兩（稅率 ${taxRate}%${fiefEdictMult > 1 ? " · 含世襲詔+20%" : ""}） ｜ 私兵上限：${cap} 人 ｜ 累計軍功：${p.militaryMerit}</p>
          <div style="margin:8px 0 10px;">
            <div style="font-size:13.5px; color:var(--text-sub); margin-bottom:6px;">封地賦稅政策（受封爵位後可調整，仁政積望／重斂增稅）：</div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button class="btn btn-sm ${taxRate === 5 ? "btn-jade active" : ""}" ${p.nobilityRank < 1 ? "disabled" : ""} onclick="GameEngine.setFiefTaxRate(5)">輕賦仁政 5%</button>
              <button class="btn btn-sm ${taxRate === 10 ? "btn-primary active" : ""}" ${p.nobilityRank < 1 ? "disabled" : ""} onclick="GameEngine.setFiefTaxRate(10)">中庸常賦 10%</button>
              <button class="btn btn-sm ${taxRate === 18 ? "btn-crimson active" : ""}" ${p.nobilityRank < 1 ? "disabled" : ""} onclick="GameEngine.setFiefTaxRate(18)">重斂急徵 18%</button>
            </div>
          </div>
          ${nextNob ? `<button class="btn btn-primary" ${!!p.abductedByNpcId || p.militaryMerit < nextNob.meritReq ? "disabled" : ""} onclick="GameEngine.promoteNobility()">${p.abductedByNpcId ? "家主遭擄暫不可請封" : `以軍功請封「${nextNob.title}」（需軍功 ${nextNob.meritReq}）`}</button>` : `<span class="pill pill-gold">已封攝政郡王，權震天下</span>`}
        </div>
        <div class="sub-card"><h4>家族私兵軍營（現有 ${st.fief.troops} / ${cap} 人 · 士氣 ${st.fief.morale}）</h4><p>每招募 1 名精兵需 6 兩安家費，每月軍餉 0.35 兩，可於沙場決戰提供強大私兵齊射加成；每月亦可犒軍演武提振士氣。</p><div style="display:flex; gap:8px; flex-wrap:wrap;"><button class="btn btn-sm btn-jade" ${cap <= 0 || missingTroops <= 0 || st.resources.silver < Math.min(20, missingTroops) * 6 ? "disabled" : ""} onclick="GameEngine.recruitTroops(20)">募兵 20 人 (120兩)</button><button class="btn btn-sm btn-primary" ${cap <= 0 || missingTroops <= 0 || st.resources.silver < Math.min(100, missingTroops) * 6 ? "disabled" : ""} onclick="GameEngine.recruitTroops(100)">募兵 100 人 (600兩)</button><button class="btn btn-sm btn-gold" ${cap <= 0 || missingTroops <= 0 || fillAdd <= 0 ? "disabled" : ""} onclick="GameEngine.fillClanTroops()">${cap <= 0 ? "未獲練兵資格" : (missingTroops <= 0 ? "私兵已滿編" : (fillAdd > 0 ? `一鍵滿編 (+${fillAdd}人 · ${fillCost}兩)` : `一鍵滿編 (需${missingTroops * 6}兩)`))}</button><button class="btn btn-sm btn-plum" ${!!p.abductedByNpcId || st.fief.troops <= 0 || st.drilledMonth === (st.date.year * 100 + st.date.month) || st.resources.silver < 50 || p.stamina < 8 ? "disabled" : ""} onclick="GameEngine.drillClanTroops()">${p.abductedByNpcId ? "家主遭擄暫不可演武" : (st.drilledMonth === (st.date.year * 100 + st.date.month) ? "本月已演武操兵" : "校場演武操兵 (50兩 · 8體力 · 士氣+8)")}</button></div></div>
      </div>
      ${(() => {
        const arms = st.troopArmaments || {};
        const totalArmLv = TROOP_ARMAMENTS.reduce((sum, a) => sum + (arms[a.id] || 0), 0);
        const totalArmPow = TROOP_ARMAMENTS.reduce((sum, a) => sum + ((arms[a.id] || 0) * a.powerPerLv), 0);
        const canForgeArm = (st.fief.troops || 0) >= 20 || (p.nobilityRank || 0) >= 1;
        const garOptions = [st.homePrefId, ...(st.clanBranches || [])].map(pid => st.prefectures.find(pr => pr.id === pid)).filter(Boolean);
        const curGarPref = st.garrisonPrefId ? st.prefectures.find(pr => pr.id === st.garrisonPrefId) : null;
        return `
          <div class="sub-card" style="margin-bottom:16px; border-color:rgba(218,92,108,0.52); background:rgba(24,14,16,0.86);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
              <h4 style="margin:0; color:var(--gold-bright);">私兵軍械強化與九州駐防大營</h4>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <span class="pill pill-crimson">軍械總階：${totalArmLv}/12（沙場戰力 +${totalArmPow}）</span>
                <span class="pill ${curGarPref ? "pill-jade" : "pill-gold"}">${curGarPref ? `駐防大營：${esc(curGarPref.name)}` : "尚未派駐外營（需私兵 ≥ 50）"}</span>
              </div>
            </div>
            <p style="margin:0 0 10px; font-size:13px; color:var(--text-sub);">鍛造精鋼長兵、明光重甲、神臂強弩與玄甲重騎全面強化私兵戰力、減免戰損並放大軍功；統帥 50 名以上私兵更可進駐祖宅本郡或外郡別院設營駐防（每月聲望 +6、軍功 +5、士氣 +2 並顯著減輕該郡天災損耗）！</p>
            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; padding:8px 10px; margin-bottom:12px; border-radius:8px; background:rgba(12,18,22,0.72); border:1px solid rgba(79,168,130,0.38);">
              <strong style="font-size:13px; color:var(--jade);">九州私兵駐防大營調遣：</strong>
              <select id="garrison-pref-select" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:5px 9px; border-radius:6px; font-size:13px; flex:1; min-width:210px;">
                <option value="">撤回大營休整（不派駐）</option>
                ${garOptions.map(gp => `<option value="${gp.id}" ${st.garrisonPrefId === gp.id ? "selected" : ""}>${esc(gp.name)}${gp.id === st.homePrefId ? "（祖宅本郡）" : "（外郡別院）"}</option>`).join("")}
              </select>
              <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || ((st.fief.troops || 0) < 50 && !st.garrisonPrefId) ? "disabled" : ""} onclick="GameEngine.setGarrisonPrefecture(document.getElementById('garrison-pref-select')?.value || '')">${st.player.abductedByNpcId ? "家主遭擄暫不可調" : "下令移防駐鎮"}</button>
            </div>
            <div class="grid-2">
              ${TROOP_ARMAMENTS.map(arm => {
                const lv = arms[arm.id] || 0;
                const maxed = lv >= arm.maxLv;
                const nextCost = Math.round(arm.baseCost * Math.pow(1.45, lv));
                return `
                  <div class="sub-card" style="margin:0; ${maxed ? "border-color:var(--jade); background:rgba(46,134,98,0.12);" : "border-color:rgba(229,193,123,0.32);"}">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                      <h4 style="font-size:14.5px; margin:0;">${esc(arm.name)}</h4>
                      <span class="pill ${maxed ? "pill-jade" : "pill-crimson"}">Lv.${lv} / ${arm.maxLv}</span>
                    </div>
                    <p style="font-size:12px; margin:0 0 8px;">${esc(arm.desc)}</p>
                    ${maxed
                      ? `<span style="font-size:12px; color:var(--jade);">已精鑄至頂階（戰力 +${lv * arm.powerPerLv}）</span>`
                      : `<button class="btn btn-sm btn-crimson" ${!!p.abductedByNpcId || !canForgeArm || st.resources.silver < nextCost || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.upgradeTroopArmament('${arm.id}')">${p.abductedByNpcId ? "家主遭擄暫不可鑄" : (!canForgeArm ? "須私兵 ≥ 20 或受爵" : `鍛造強化 Lv.${lv + 1} (${nextCost}兩 · 7體力)`)}</button>`}
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        `;
      })()}
      ${(() => {
        const seasonStampH = st.date.year * 10 + Math.ceil(st.date.month / 3);
        const huntDone = st.huntDoneSeason === seasonStampH;
        const isAut = st.date.season === "秋";
        const effOffH = Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0);
        const huntKids = st.children.filter(c => c.alive && !c.expelled && !c.splitOut && !c.inPalace && !c.abductedByNpcId && !c.pregnancy && c.age >= 12);
        const huntSpouses = st.npcs.filter(n => n.alive && !n.abductedByNpcId && !(n.imprisonedMonths > 0) && !GameEngine.isBloodFeudEnemy(n) && (n.isSpouse || n.isSideConsort) && !n.pregnancy);
        const huntRets = st.npcs.filter(n => n.alive && !n.abductedByNpcId && !(n.imprisonedMonths > 0) && !GameEngine.isBloodFeudEnemy(n) && n.isRetainer && !n.pregnancy);
        return `
          <div class="sub-card" style="margin-bottom:16px; border-color:rgba(218,92,108,0.48); background:rgba(26,16,18,0.84);">
            <div class="cg-banner" style="margin-bottom:10px;"><img src="${CG_BANNERS.hunting_ground}" alt="金秋皇家與深山圍場" onclick="GameUI.openLightbox('${CG_BANNERS.hunting_ground}')" style="cursor:pointer;"><div class="cg-caption"><span>皇家南苑與深山圍場 · 騎射校獵</span><span>時令：${esc(st.date.season)}季 · 累計圍獵 ${st.huntsCompleted || 0} 次</span></div></div>
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
              <h4 style="margin:0; color:var(--gold-bright);">世家圍場秋獮狩獵 · 族親騎射與山珍入庫（累計 ${st.huntsCompleted || 0} 次）</h4>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                ${isAut ? '<span class="pill pill-gold">秋獮時令 · 獵獲+25%</span>' : ""}
                <span class="pill ${p.pregnancy ? "pill-plum" : (huntDone ? "pill-jade" : "pill-crimson")}">${p.pregnancy ? "懷孕中忌騎射圍獵" : (huntDone ? "本季圍獵已畢" : "每季可率隊圍獵 1 次")}</span>
              </div>
            </div>
            <p style="margin:0 0 10px; font-size:13.5px; color:var(--text-sub);">率領族中少年子嗣（12歲以上）、未孕正側室或忠心門客馳騁圍場校射：獵肉自動入倉補糧、皮毛鹿茸售銀，並同步磨礪全員武藝、提升私兵士氣與積累軍功（寶馬、名兵、玄鐵龍淵劍與秋季時令皆可增勝算）！</p>
            <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap; margin-bottom:12px;">
              <strong style="font-size:13.5px; color:var(--gold);">隨行圍獵同行人選：</strong>
              <select id="hunt-companion-select" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:6px 10px; border-radius:7px; font-size:13.5px; flex:1; min-width:250px;">
                <option value="">家主單騎率獵犬出獵</option>
                ${huntKids.map(c => `<option value="child:${c.id}">族嗣同行：${esc(c.name)}（${c.age}歲 · 武藝 ${c.stats.mar} · 同增武藝與親情+7）</option>`).join("")}
                ${huntSpouses.map(s => `<option value="spouse:${s.id}">伴侶並轡：${esc(s.name)}（${esc(s.relation)} · 武藝 ${s.stats.mar} · 同增武藝與好感+7）</option>`).join("")}
                ${huntRets.map(r => `<option value="retainer:${r.id}">門客護射：${esc(r.name)}（武藝 ${r.stats.mar} · 同增武藝與好感+7）</option>`).join("")}
              </select>
            </div>
            <div class="grid-3">
              ${CLAN_HUNT_GROUNDS.map(g => {
                const locked = (g.id === "hunt_mountain" && (st.guards || 0) < 2 && (p.nobilityRank || 0) < 1)
                  || (g.id === "hunt_royal" && !st.isRoyalKin && effOffH < 5 && (p.nobilityRank || 0) < 1);
                const lackRes = (g.costSilver > 0 && st.resources.silver < g.costSilver) || p.stamina < g.stamina;
                return `
                  <div class="sub-card" style="margin:0; ${locked ? "opacity:0.7;" : "border-color:rgba(229,193,123,0.34);"}">
                    <h4 style="font-size:14.5px; margin:0 0 4px;">${esc(g.name)}</h4>
                    <div style="font-size:11.5px; color:${locked ? "var(--crimson)" : "var(--jade)"}; margin-bottom:5px;">${esc(g.reqText)}</div>
                    <p style="font-size:12px; margin:0 0 8px;">${esc(g.desc)}</p>
                    <button class="btn btn-sm ${g.id === "hunt_royal" ? "btn-gold" : "btn-crimson"}" ${!!p.abductedByNpcId || p.pregnancy || huntDone || locked || lackRes ? "disabled" : ""} onclick="GameEngine.hostClanHunt('${g.id}', document.getElementById('hunt-companion-select')?.value || '')">${p.abductedByNpcId ? "家主遭擄暫不可出獵" : (p.pregnancy ? "孕期忌出獵" : (huntDone ? "本季已出獵" : (locked ? "資格未達" : `鳴鏑出獵 (${g.costSilver ? `${g.costSilver}兩 · ` : ""}${g.stamina}體力)`)))}</button>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        `;
      })()}
      ${(() => {
        const stableCap = GameEngine.getStableCap(st);
        const horseKidsAll = st.children.filter(c => c.alive && !c.expelled && !c.splitOut && !c.inPalace);
        const horseKids = horseKidsAll.filter(c => !c.abductedByNpcId);
        const horseNpcsAll = st.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort || n.isRetainer));
        const horseNpcs = horseNpcsAll.filter(n => !n.abductedByNpcId && !(n.imprisonedMonths > 0) && !GameEngine.isBloodFeudEnemy(n));
        const usedStable = (p.horseId ? 1 : 0) + horseKidsAll.filter(c => !!c.horseId).length + horseNpcsAll.filter(n => !!n.horseId).length;
        return `
          <div class="sub-card" style="margin-bottom:16px; border-color:rgba(229,193,123,0.48); background:rgba(24,20,14,0.84);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
              <h4 style="margin:0; color:var(--gold-bright);">九州騾馬市與家族馬廄 · 買馬贈嗣馴養名駒（累計 ${st.clanHorsesOwned || 0} 匹）</h4>
              <span class="pill ${usedStable >= stableCap ? "pill-crimson" : "pill-gold"}">馬廄槽位：${usedStable} / ${stableCap}（擴建門牆／封邑武備庫可擴容）</span>
            </div>
            <p style="margin:0 0 10px; font-size:13.5px; color:var(--text-sub);">於九州騾馬市重金相馬並配予家主、在世子嗣、正側室或門客：永久提升受贈者武藝／魅力／氣運，子嗣獲駒更於武科校場、從軍征戰、圍場秋獮與跨郡押鏢全面加乘！</p>
            <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap; margin-bottom:10px;">
              <strong style="font-size:13.5px; color:var(--gold);">受贈名駒人選：</strong>
              <select id="horse-gift-target" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:6px 10px; border-radius:7px; font-size:13.5px; flex:1; min-width:250px;">
                <option value="player">家主本人「${esc(p.name)}」${p.horseName ? `（現騎：${esc(p.horseName)} · 換騎免額外槽位）` : "（尚無專屬名駒）"}</option>
                ${horseKids.map(c => `<option value="child:${c.id}">族嗣：${esc(c.name)}（${c.age}歲 · 武藝 ${c.stats.mar}${c.horseName ? ` · 現騎 ${esc(c.horseName)}` : ""}）</option>`).join("")}
                ${horseNpcs.map(n => `<option value="npc:${n.id}">${esc(n.isSpouse ? "正室" : (n.isSideConsort ? "側君" : "門客"))}：${esc(n.name)}（武藝 ${n.stats.mar}${n.horseName ? ` · 現騎 ${esc(n.horseName)}` : ""}）</option>`).join("")}
              </select>
            </div>
            <div class="grid-2">
              ${CLAN_HORSES.map(h => `
                <div class="sub-card" style="margin:0; border-color:rgba(229,193,123,0.34);">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                    <h4 style="font-size:14.5px; margin:0;">${esc(h.name)}</h4>
                    <span class="pill pill-gold">${h.cost} 兩 · 8 體力</span>
                  </div>
                  <p style="font-size:12px; margin:0 0 8px;">${esc(h.desc)}</p>
                  <button class="btn btn-sm btn-gold" ${!!p.abductedByNpcId || st.resources.silver < h.cost || p.stamina < 8 ? "disabled" : ""} onclick="GameEngine.buyAndGiftHorse('${h.id}', document.getElementById('horse-gift-target')?.value || 'player')">${p.abductedByNpcId ? "家主遭擄暫不可購" : `購駒配贈 (${h.cost}兩)`}</button>
                </div>
              `).join("")}
            </div>
          </div>
        `;
      })()}
      <div class="sub-card" style="margin-bottom:16px; border-color:rgba(95,180,152,0.45); background:rgba(16,24,22,0.82);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
          <h4 style="margin:0;">爵位封邑興建 · 四大傳世封地基業（受封開國縣男解鎖 · 跨代永存 · 累計 ${fiefTotalLv}/12 級）</h4>
          ${fiefCands.length ? `<button class="btn btn-sm btn-gold" ${!!p.abductedByNpcId || p.nobilityRank < 1 || fiefBatchCnt === 0 || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.batchUpgradeFief()">${p.abductedByNpcId ? "家主遭擄暫不可建" : (p.nobilityRank < 1 ? "需受封爵位方可統建" : (fiefBatchCnt >= 2 ? `一鍵統建封邑 (${fiefBatchCnt}處 · ${fiefBatchCost}兩 · 享95折)` : (fiefBatchCnt === 1 ? `一鍵興建封邑 (1處 · ${fiefBatchCost}兩 · 7體力)` : `一鍵統建 (需${fiefCands[0].baseCost}兩)`)))}</button>` : '<span class="pill pill-jade">四大基業皆滿階</span>'}
        </div>
        <p style="margin:0 0 10px; font-size:13.5px;">於所受封邑興建義倉、榷場、武備庫與官學，將虛銜爵位轉化為世代生財、產糧、養兵與育才之鐵桶江山！${p.nobilityRank < 1 ? ' <span style="color:var(--crimson);">（須先累積軍功受封爵位方可興建）</span>' : ""}</p>
        <div class="grid-2">
          ${FIEF_BUILDINGS.map(bDef => {
            const lv = fb[bDef.id] || 0;
            const cost = Math.round(bDef.baseCost * Math.pow(1.45, lv));
            return `
              <div class="sub-card" style="margin:0; ${lv > 0 ? "border-color:rgba(95,180,152,0.5);" : ""}">
                <h4 style="font-size:14.5px; margin:0 0 5px;">${esc(bDef.name)} <span class="pill ${lv >= bDef.maxLv ? "pill-jade" : "pill-gold"}">Lv.${lv}/${bDef.maxLv}</span></h4>
                <p style="font-size:12.5px; margin:0 0 8px;">${esc(bDef.desc)}</p>
                ${lv >= bDef.maxLv
                  ? `<span class="pill pill-jade">已臻滿階 · 世代永享</span>`
                  : `<button class="btn btn-sm btn-jade" ${!!p.abductedByNpcId || p.nobilityRank < 1 || st.resources.silver < cost || p.stamina < 7 ? "disabled" : ""} onclick="GameEngine.upgradeFiefBuilding('${bDef.id}')">${p.abductedByNpcId ? "家主遭擄暫不可建" : (p.nobilityRank < 1 ? "需受封爵位" : `${lv === 0 ? "興建" : "擴建"}至 Lv.${lv + 1} (${cost}兩 · 7體力)`)}</button>`}
              </div>
            `;
          }).join("")}
        </div>
      </div>
      ${(() => {
        const fprojUnlocked = (p.nobilityRank || 0) >= 1 || GameEngine.getClanTier(st.resources.reputation).rank >= 4;
        const fprojDone = st.fiefProjectYear === st.date.year;
        return `
          <div class="sub-card" style="margin-bottom:16px; border-color:rgba(124,198,235,0.46); background:rgba(14,22,30,0.84);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
              <h4 style="margin:0; color:var(--gold-bright);">封地民夫營建與流民收編 · 改地造田與入營補兵（累計 ${st.fiefProjectsDone || 0} 次）</h4>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                ${(st.fiefBonusIncome || 0) > 0 ? `<span class="pill pill-jade">闢田增收 +${st.fiefBonusIncome}兩/月</span>` : ""}
                ${(st.fiefEnvBonus || 0) > 0 ? `<span class="pill pill-cyan">開湖環境 +${st.fiefEnvBonus}</span>` : ""}
                <span class="pill ${!fprojUnlocked ? "pill-crimson" : (fprojDone ? "pill-jade" : "pill-gold")}">${!fprojUnlocked ? "需封爵或 4 階望族" : (fprojDone ? "本年封地大工已畢" : "每年限辦 1 次")}</span>
              </div>
            </div>
            <p style="margin:0 0 10px; font-size:13px; color:var(--text-sub);">受封爵位或家族達 4 階望族即可每年於封邑興辦大工：夷山闢田永增封地月收、開湖植林提升環境值與糧倉，或撫納亂世流民免費編入私兵軍營！</p>
            <div class="grid-3">
              ${FIEF_PROJECTS.map(fp => `
                <div class="sub-card" style="margin:0; border-color:rgba(124,198,235,0.34);">
                  <h4 style="font-size:14.5px; margin:0 0 5px;">${esc(fp.name)} <span class="pill pill-gold">${fp.cost}兩 · ${fp.stamina}體力</span></h4>
                  <p style="font-size:12px; margin:0 0 8px;">${esc(fp.desc)}</p>
                  <button class="btn btn-sm btn-primary" ${!!p.abductedByNpcId || !fprojUnlocked || fprojDone || st.resources.silver < fp.cost || p.stamina < fp.stamina ? "disabled" : ""} onclick="GameEngine.executeFiefProject('${fp.id}')">${p.abductedByNpcId ? "家主遭擄暫不可辦" : (!fprojUnlocked ? "資格未達" : (fprojDone ? "本年已辦" : `興辦此工 (${fp.cost}兩)`))}</button>
                </div>
              `).join("")}
            </div>
          </div>
        `;
      })()}
      ${(() => {
        const tribDone = st.courtTributeYear === st.date.year;
        return `
          <div class="sub-card" style="margin-bottom:16px; border-color:rgba(229,193,123,0.45); background:rgba(26,20,16,0.82);">
            <h4>五季亂世 · 朝廷捐輸與勤王助邊（每年限一次 · 累計功在社稷 ${st.tributesDone || 0} 次）${tribDone ? ' <span class="pill pill-jade">本年已行捐輸</span>' : ""}</h4>
            <p style="margin:0 0 10px; font-size:13.5px;">亂世朝廷軍糧匱乏，世家主動開倉輸糧、捐銀助邊或撥遣義勇勤王，不僅可速積軍功、政績與權勢，更是大幅化解「朝廷忌憚」之上策！</p>
            <div class="grid-3">
              ${IMPERIAL_TRIBUTES.map(tb => {
                const canAfford = (tb.id === "trib_grain" && st.resources.grain >= 60)
                  || (tb.id === "trib_silver" && st.resources.silver >= 380)
                  || (tb.id === "trib_troops" && (st.fief.troops || 0) >= 60);
                return `<div class="sub-card" style="margin:0;">
                  <h4 style="font-size:14.5px; margin:0 0 5px;">${esc(tb.name)}</h4>
                  <p style="font-size:12.5px; margin:0 0 8px;">${esc(tb.desc)}</p>
                  <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || tribDone || !canAfford ? "disabled" : ""} onclick="GameEngine.contributeToCourt('${tb.id}')">${tribDone ? "本年已奏報" : esc(tb.costLabel)}</button>
                </div>`;
              }).join("")}
            </div>
          </div>
        `;
      })()}
      <div class="grid-3">${NOBILITY_TITLES.slice(1).map(n => `<div class="sub-card" style="${p.nobilityRank >= n.rank ? "border-color:var(--gold);" : "opacity:0.75;"}"><h4>${n.title}</h4><p>需軍功 ${n.meritReq} · 封地月入 ${n.fiefIncome} 兩 · 私兵上限 ${n.troopsCap}</p></div>`).join("")}</div>
    `;
  }

  function renderItemsTab(st, tab) {
    if (tab === 0) {
      const owned = Object.entries(st.inventory.items).filter(([, cnt]) => cnt > 0);
      const tickets = Array.isArray(st.pawnTickets) ? st.pawnTickets : [];
      const pawnPanel = `
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.48); background:rgba(26,20,14,0.84);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
            <h4 style="margin:0; color:var(--gold-bright);">城中當鋪 · 實物典當換現與限期贖回</h4>
            <span class="pill ${tickets.length ? "pill-gold" : "pill-jade"}">有效當票 ${tickets.length}/${PAWNSHOP_CONFIG.maxActive} · 累計周轉 ${st.pawnOpsDone || 0} 次</span>
          </div>
          <p style="margin:0 ${tickets.length ? "0 10px" : ""}; font-size:13px; color:var(--text-sub);">行囊中估價滿 ${PAWNSHOP_CONFIG.minItemPrice} 兩之典籍、良藥、寶兵、名駒與高階禮品皆可隨時典當換取 <strong>72% 現銀</strong>應急；六個月贖期內可備 <strong>85% 贖銀</strong>持票原物贖回並增清譽 +2，逾期未贖則成絕當！</p>
          ${tickets.length ? `
            <div class="grid-3">
              ${tickets.map(tk => `
                <div class="sub-card" style="margin:0; border-color:var(--gold);">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                    <strong style="font-size:13.5px;">${esc(tk.itemName)}</strong>
                    <span class="pill pill-crimson">第${tk.dueYear}年${tk.dueMonth}月到期</span>
                  </div>
                  <div style="font-size:12px; color:var(--text-sub); margin-bottom:7px;">已得典銀 ${tk.pawnValue} 兩 · 贖銀 <strong style="color:var(--gold-bright);">${tk.redeemCost} 兩</strong></div>
                  <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || st.resources.silver < tk.redeemCost ? "disabled" : ""} onclick="GameEngine.redeemPawnTicket('${tk.id}')">持票贖回 (${tk.redeemCost}兩 · 清譽+2)</button>
                </div>
              `).join("")}
            </div>
          ` : ""}
        </div>
      `;
      if (!owned.length) return `${pawnPanel}<div class="sub-card"><p>行囊暫空，請切換至「坊市採買」或向「貨郎／當鋪掌櫃／坐堂郎中」購買物資。</p></div>`;
      return `${pawnPanel}<div class="grid-3">${owned.map(([id, cnt]) => { const it = ITEM_CATALOG.find(x => x.id === id); if (!it) return ""; const isEquipped = st.player.equippedWeapon === it.id || st.player.equippedHorse === it.id; const isIntimacyMed = !!(it.fertilityBoost || it.aphrodisiac || it.contraceptive); const btnLabel = it.type === "book" ? "研讀" : (it.type === "medicine" ? (it.fetalCare ? "服藥安胎" : "服用") : (it.type === "horse" ? (isEquipped ? "已配鞍裝備" : "配鞍裝備") : (it.combat ? (isEquipped ? "已佩戴兵器" : "佩戴兵器") : "可於人物頁贈禮"))); const canSelfUse = (it.type === "book" || (it.type === "medicine" && !isIntimacyMed) || it.type === "horse" || it.combat); const canPawn = (it.price || 0) >= PAWNSHOP_CONFIG.minItemPrice && tickets.length < PAWNSHOP_CONFIG.maxActive; const pawnYield = Math.round((it.price || 0) * PAWNSHOP_CONFIG.loanRatio); return `<div class="sub-card" style="${isEquipped ? "border-color:var(--jade);" : ""}"><h4>${it.name} <span class="pill pill-gold">×${cnt}</span> ${isEquipped ? '<span class="pill pill-jade">已裝備</span>' : ""}</h4><p>${it.desc}</p><div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">${isIntimacyMed ? `<span class="pill pill-plum">暖閣歡好時勾選使用</span>` : (canSelfUse ? `<button class="btn btn-sm btn-primary" ${isEquipped ? "disabled" : ""} onclick="GameEngine.useItem('${it.id}')">${btnLabel}</button>` : `<span class="pill">請於人物詳情贈送</span>`)}${canPawn ? `<button class="btn btn-sm btn-gold" ${st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.pawnInventoryItem('${it.id}')">典當換現 (+${pawnYield}兩)</button>` : ""}</div></div>`; }).join("")}</div>`;
    }
    if (tab === 1) {
      const shopItems = ITEM_CATALOG.filter(i => i.type !== "relic");
      return `<div class="grid-3">${shopItems.map(it => `<div class="sub-card"><h4>${it.name} <span class="pill pill-gold">${it.price}兩</span></h4><p>${it.desc}</p><button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId || st.resources.silver < it.price ? "disabled" : ""} onclick="GameEngine.buyItem('${it.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可買" : "購買"}</button></div>`).join("")}</div>`;
    }
    if (tab === 2) {
      const relics = ITEM_CATALOG.filter(i => i.type === "relic");
      const affPts = Math.floor(st.resources.affectionPts || 0);
      return `<p style="color:var(--plum); margin-top:0;">已珍藏紅塵秘器：${st.inventory.relics.length} / ${relics.length} 件 ｜ 當前可用情意：<strong>${affPts}</strong> 點（可免銀兩以 80 情意訂製秘器）</p><div class="grid-3">${relics.map(it => { const has = st.inventory.relics.includes(it.id); return `<div class="sub-card" style="${has ? "border-color:var(--border-plum); background:rgba(145,52,92,0.14);" : ""}"><h4>${it.name} ${has ? '<span class="pill pill-plum">已珍藏</span>' : `<span class="pill pill-gold">${it.price}兩</span>`}</h4><p>${it.desc}</p>${!has ? `<div style="display:flex; gap:6px; flex-wrap:wrap;"><button class="btn btn-sm btn-plum" ${!!st.player.abductedByNpcId || st.resources.silver < it.price ? "disabled" : ""} onclick="GameEngine.buyItem('${it.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可購" : `購銀收入 (${it.price}兩)`}</button><button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || affPts < 80 ? "disabled" : ""} onclick="GameEngine.redeemRelicWithAffection('${it.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可兌" : "以 80 情意兌換"}</button></div>` : ""}</div>`; }).join("")}</div>`;
    }
    if (tab === 3) {
      const held = Object.entries(st.inventory.goods).filter(([, c]) => c > 0);
      return held.length ? `<div class="grid-3">${held.map(([gid, cnt]) => { const g = TRADE_GOODS.find(x => x.id === gid); if (!g) return ""; const loc = GameEngine.getLocalCommodityPrice(gid); return `<div class="sub-card"><h4>${g.name} ×${cnt} <span class="pill ${loc.isOrigin ? "pill-jade" : "pill-gold"}">${loc.tag}</span></h4><p>${loc.prefName}現價 ${loc.price} 兩/${g.unit}（${loc.trend}）</p><button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.tradeCommodity('${gid}', ${cnt}, false)">${st.player.abductedByNpcId ? "家主遭擄暫不可售" : `於${loc.prefName}全拋`}</button></div>`; }).join("")}</div>` : `<div class="sub-card"><p>目前商隊無存貨，請至「產業 → 九州貨殖行市」在特產產地低買、跨郡高賣。</p></div>`;
    }
    const ownedAntiques = st.clanAntiques || [];
    const monthStamp = st.date.year * 100 + st.date.month;
    const bidLocked = st.antiqueBidMonth === monthStamp;
    const hasHall = (st.mansion.main_hall || 0) >= 1;
    const curSeasonApp = st.date.year * 10 + Math.ceil(st.date.month / 3);
    const appDone = st.appraisalSalonSeason === curSeasonApp;
    const hasAppVenue = ownedAntiques.length >= 1 || (st.mansion.library || 0) >= 1 || (st.mansion.stage_hall || 0) >= 1;
    return `
      <div class="cg-banner"><img src="${CG_BANNERS.teahouse_salon}" alt="世家書畫古玩雅鑒水榭" onclick="GameUI.openLightbox('${CG_BANNERS.teahouse_salon}')" style="cursor:pointer;"><div class="cg-caption"><span>${esc(st.clanName)} · 九州古玩拍賣與書畫雅鑒</span><span>珍藏 ${ownedAntiques.length}/${CLAN_ANTIQUES.length} 件 · 雅鑒 ${st.appraisalSalonsDone || 0} 場</span></div></div>
      <div class="sub-card" style="margin-bottom:14px; border-color:rgba(216,133,172,0.52); background:rgba(26,16,24,0.86);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
          <h4 style="margin:0; color:var(--gold-bright);">世家古玩書畫雅鑒品茗會（每季限開一席 · 累計 ${st.appraisalSalonsDone || 0} 場 · 藏品加成生效中）</h4>
          <span class="pill ${!hasAppVenue ? "pill-crimson" : (appDone ? "pill-jade" : "pill-plum")}">${!hasAppVenue ? "須藏品≥1或藏書閣/戲台" : (appDone ? "本季雅鑒會已畢" : `藏品 ${ownedAntiques.length} 件加成`)}</span>
        </div>
        <p style="margin:0 0 10px; font-size:13px; color:var(--text-sub);">依託府中書畫珍玩與藏書閣舉辦蘭亭雅集、珍玩名流鑑賣或名山清茗論道：收藏古玩愈多收益愈豐，席間更有敵族牙客暗夾贗品試探眼力，識破可大振清譽並挫敵威！</p>
        <div class="grid-3">
          ${APPRAISAL_SALONS.map(sl => `
            <div class="sub-card" style="margin:0; padding:9px 10px;">
              <h4 style="font-size:14px; margin:0 0 4px;">${esc(sl.name)} <span class="pill pill-gold">${sl.costSilver}兩</span></h4>
              <p style="font-size:12px; margin:0 0 8px;">${esc(sl.desc)}</p>
              <button class="btn btn-sm btn-plum" ${!!st.player.abductedByNpcId || !hasAppVenue || appDone || st.resources.silver < sl.costSilver || st.player.stamina < sl.stamina ? "disabled" : ""} onclick="GameEngine.hostAntiqueAppraisal('${sl.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可辦" : (!hasAppVenue ? "須藏品或雅室" : (appDone ? "本季已辦雅鑒" : `開席主持 (${sl.stamina}體力)`))}</button>
            </div>
          `).join("")}
        </div>
      </div>
      <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.45); background:rgba(26,22,16,0.82);">
        <h4>九州古玩雅集拍賣會 · 傳世書畫珍藏（已入藏 ${ownedAntiques.length} / ${CLAN_ANTIQUES.length} 件 · 每月限拍一件）${bidLocked ? ' <span class="pill pill-jade">本月已拍得珍品</span>' : ""}</h4>
        <p style="margin:0;">拍得之古玩書畫世代永傳不因傳位散失，除即時增聲望 +6、清譽 +4、藝才 +2 外，更長享專屬月度與修煉加成！${ownedAntiques.length >= CLAN_ANTIQUES.length ? ` <span class="pill pill-gold">六珍齊聚共鳴已啟：每月額外聲望 +4</span>` : ` 收齊全部 6 件再啟全集共鳴（每月額外聲望 +4）。`}${!hasHall ? ` <span style="color:var(--crimson);">（須先修復祖宅「正房主宅 Lv.1」方有雅室陳設）</span>` : ""}</p>
      </div>
      <div class="grid-2">
        ${CLAN_ANTIQUES.map(ant => {
          const owned = ownedAntiques.includes(ant.id);
          return `
            <div class="sub-card" style="${owned ? "border-color:var(--jade); background:rgba(79,168,130,0.12);" : ""}">
              <h4>${esc(ant.name)} <span class="pill">${esc(ant.category)}</span> ${owned ? '<span class="pill pill-jade">已入藏雅室</span>' : `<span class="pill pill-gold">${ant.cost}兩</span>`}</h4>
              <p>${esc(ant.desc)}</p>
              ${owned ? `<span style="font-size:13px; color:var(--jade);">已永鎮${esc(st.clanName)}博物雅室，跨代生效中</span>` : `<button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || !hasHall || bidLocked || st.resources.silver < ant.cost || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.bidClanAntique('${ant.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可拍" : (!hasHall ? "需正房 Lv.1" : (bidLocked ? "本月已拍一件" : `參與競拍 (${ant.cost}兩 · 7體力)`))}</button>`}
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  function renderPeopleDirectory(st) {
    let list = st.npcs.filter(n => n.alive);
    if (uiState.peopleSearch.trim()) {
      const q = uiState.peopleSearch.trim();
      list = list.filter(n => n.name.includes(q) || (n.temperament || "").includes(q) || (n.hairstyle || "").includes(q) || (OCCUPATION_CATALOG[n.occId]?.name || "").includes(q) || (n.origin && n.origin.name.includes(q)));
    }
    if (uiState.peopleRole !== "all") list = list.filter(n => n.role === uiState.peopleRole);
    if (uiState.peopleOcc !== "all") list = list.filter(n => n.occId === uiState.peopleOcc);
    if (uiState.peopleTemp !== "all") list = list.filter(n => n.temperamentGroup === uiState.peopleTemp);
    if (uiState.peopleClan !== "all") list = list.filter(n => n.clanId === uiState.peopleClan);
    if (uiState.peopleScope === "met") list = list.filter(n => n.met);
    else if (uiState.peopleScope === "followed") list = list.filter(n => n.followed);
    else if (uiState.peopleScope === "orphan") list = list.filter(n => n.origin && n.origin.tier === "亂世遺孤");
    else if (uiState.peopleScope === "pregnant") list = list.filter(n => !!n.pregnancy);
    else if (uiState.peopleScope === "spouse") list = list.filter(n => n.isSpouse || n.isSideConsort);
    else if (uiState.peopleScope === "romance_route") list = list.filter(n => { const rsd = GameEngine.getRomanceStage(n); const taboo = !!(n.marriedToChildId || n.isPriorGenElder || n.relation === "先代長輩" || GameEngine.isPlayerBioKin(n, st)); return !taboo && !rsd.isFriendshipOnly && !rsd.isTakenByOther && !rsd.isPlatonicSworn && ((n.romance || 0) >= 20 || n.bondIntent === "romance" || n.isSpouse || n.isSideConsort); });
    else if (uiState.peopleScope === "friend_route") list = list.filter(n => { const rsd = GameEngine.getRomanceStage(n); return rsd.isFriendshipOnly || rsd.isPlatonicSworn; });
    else if (uiState.peopleScope === "npc_married") list = list.filter(n => GameEngine.isNpcTakenByOther(n, st));
    else if (uiState.peopleScope === "has_deeds") list = list.filter(n => Array.isArray(n.deeds) && n.deeds.some(d => d && d.dateStr !== "初載"));
    else if (uiState.peopleScope === "crisis") list = list.filter(n => !!(n.abductedByNpcId || (n.imprisonedMonths || 0) > 0 || n.forcedMarriage));
    else if (uiState.peopleScope === "sworn") list = list.filter(n => n.isSwornBrother);
    else if (uiState.peopleScope === "retainer") list = list.filter(n => n.isRetainer);
    else if (uiState.peopleScope === "virgin") list = list.filter(n => n.virginity && n.virginity.yuanyang && n.virginity.chuzi);
    else if (uiState.peopleScope === "featured") list = list.filter(n => n.featured);

    list.sort((a, b) => {
      if (uiState.peopleSort === "affinity") return b.affinity - a.affinity;
      if (uiState.peopleSort === "romance") return (b.romance || 0) - (a.romance || 0);
      if (uiState.peopleSort === "cha") return b.stats.cha - a.stats.cha;
      if (uiState.peopleSort === "lit") return b.stats.lit - a.stats.lit;
      if (uiState.peopleSort === "mar") return b.stats.mar - a.stats.mar;
      return a.age - b.age;
    });

    const selStyle = "background:rgba(8,11,18,0.88); border:1px solid var(--border-gold); color:var(--text-main); padding:7px 9px; border-radius:7px; font-size:14px;";
    const socNow = GameEngine.getSocialStatus(st);
    return `
      <div class="sub-card" style="margin-bottom:12px; padding:10px 14px; border-color:rgba(229,193,123,0.45); background:rgba(22,18,12,0.86);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:4px;">
          <strong style="color:var(--gold-bright);">當前門第圈層：第 ${socNow.tier} 階「${esc(socNow.title)}」</strong>
          <span class="pill pill-cyan">${esc(socNow.badge)}</span>
        </div>
        <div style="font-size:12.5px; color:var(--text-sub); line-height:1.55;">
          ${esc(socNow.accessDesc)}<br>
          <span style="color:var(--gold);">${esc(socNow.nextHint)}</span>
        </div>
      </div>
      <div class="people-filter-bar">
        <input id="ppl-search" type="text" placeholder="搜姓名/職業/髮型/氣質……" value="${esc(uiState.peopleSearch)}" style="${selStyle}">
        <select id="ppl-scope" style="${selStyle}">
          <option value="all" ${uiState.peopleScope === "all" ? "selected" : ""}>全部九州男兒</option>
          <option value="featured" ${uiState.peopleScope === "featured" ? "selected" : ""}>${NPC_PORTRAIT_CATALOG.length} 款立繪核心群英</option>
          <option value="npc_children" ${uiState.peopleScope === "npc_children" ? "selected" : ""}>九州他族幼裔（非異瞳孩童）</option>
          <option value="virgin" ${uiState.peopleScope === "virgin" ? "selected" : ""}>元陽處子雙全</option>
          <option value="orphan" ${uiState.peopleScope === "orphan" ? "selected" : ""}>劫後遺孤出身</option>
          <option value="met" ${uiState.peopleScope === "met" ? "selected" : ""}>已結識</option>
          <option value="followed" ${uiState.peopleScope === "followed" ? "selected" : ""}>已關注</option>
          <option value="spouse" ${uiState.peopleScope === "spouse" ? "selected" : ""}>正室側君</option>
          <option value="romance_route" ${uiState.peopleScope === "romance_route" ? "selected" : ""}>愛戀心動</option>
          <option value="friend_route" ${uiState.peopleScope === "friend_route" ? "selected" : ""}>純友情路線</option>
          <option value="npc_married" ${uiState.peopleScope === "npc_married" ? "selected" : ""}>他族已婚／訂婚</option>
          <option value="has_deeds" ${uiState.peopleScope === "has_deeds" ? "selected" : ""}>近有生平事蹟</option>
          <option value="crisis" ${uiState.peopleScope === "crisis" ? "selected" : ""}>遇險待援（遭擄／禁臠／冤獄／迫婚）</option>
          <option value="sworn" ${uiState.peopleScope === "sworn" ? "selected" : ""}>金蘭義兄弟</option>
          <option value="pregnant" ${uiState.peopleScope === "pregnant" ? "selected" : ""}>有孕之人</option>
          <option value="retainer" ${uiState.peopleScope === "retainer" ? "selected" : ""}>家族門客</option>
        </select>
        <select id="ppl-occ" style="${selStyle}">
          <option value="all">全部十六類職業行當</option>
          ${Object.values(OCCUPATION_CATALOG).map(o => `<option value="${o.id}" ${uiState.peopleOcc === o.id ? "selected" : ""}>${o.category} · ${o.name}</option>`).join("")}
        </select>
        <select id="ppl-temp" style="${selStyle}">
          <option value="all">全部四大氣質系</option>
          ${TEMPERAMENT_GROUPS.map(g => `<option value="${g.group}" ${uiState.peopleTemp === g.group ? "selected" : ""}>${g.group}</option>`).join("")}
        </select>
        <select id="ppl-role" style="${selStyle}">
          <option value="all" ${uiState.peopleRole === "all" ? "selected" : ""}>全攻受定位</option>
          <option value="攻" ${uiState.peopleRole === "攻" ? "selected" : ""}>僅看 攻</option>
          <option value="受" ${uiState.peopleRole === "受" ? "selected" : ""}>僅看 受</option>
          <option value="互攻" ${uiState.peopleRole === "互攻" ? "selected" : ""}>僅看 互攻</option>
        </select>
        <select id="ppl-sort" style="${selStyle}">
          <option value="affinity" ${uiState.peopleSort === "affinity" ? "selected" : ""}>按友誼排序</option>
          <option value="romance" ${uiState.peopleSort === "romance" ? "selected" : ""}>按愛戀排序</option>
          <option value="cha" ${uiState.peopleSort === "cha" ? "selected" : ""}>按魅力排序</option>
          <option value="lit" ${uiState.peopleSort === "lit" ? "selected" : ""}>按文才排序</option>
          <option value="mar" ${uiState.peopleSort === "mar" ? "selected" : ""}>按武藝排序</option>
          <option value="age" ${uiState.peopleSort === "age" ? "selected" : ""}>按年齡排序</option>
        </select>
        <span class="people-filter-count">符合 ${(() => {
          if (uiState.peopleScope !== "npc_children") return list.length;
          const q = uiState.peopleSearch.trim();
          return (st.npcChildren || []).filter(nc => {
            if (!nc.alive || nc.graduated) return false;
            if (!q) return true;
            const clName = st.clans.find(x => x.id === nc.clanId)?.name || "";
            return nc.name.includes(q) || (nc.background || "").includes(q) || clName.includes(q) || (nc.fatherName || "").includes(q);
          }).length;
        })()} 人${uiState.peopleScope !== "npc_children" && list.length > 100 ? "（顯示前 100 人，可用篩選縮小範圍）" : ""}</span>
      </div>
      ${uiState.peopleScope === "npc_children" ? `
        <div class="grid-3">
          ${(st.npcChildren || []).filter(nc => {
            if (!nc.alive || nc.graduated) return false;
            const q = uiState.peopleSearch.trim();
            if (!q) return true;
            const clName = st.clans.find(x => x.id === nc.clanId)?.name || "";
            return nc.name.includes(q) || (nc.background || "").includes(q) || clName.includes(q) || (nc.fatherName || "").includes(q);
          }).map(nc => {
            const ncSrc = GameEngine.getNpcChildPortrait(nc);
            const cl = st.clans.find(x => x.id === nc.clanId);
            const stage = GameEngine.getChildStageLabel(nc.age);
            const compDone = st.studyCompanionMonth === (st.date.year * 100 + st.date.month);
            const compSocDir = GameEngine.getSocialStatus(st);
            const reqCompTierDir = nc.clanId === "clan_crown" ? 3 : ((nc.clanId && nc.clanId !== "clan_bandit" && nc.clanId !== "clan_market") ? 1 : 0);
            const compTierLockDir = compSocDir.tier < reqCompTierDir;
            return `
              <div class="sub-card">
                <div style="display:flex; gap:10px; align-items:flex-start; margin-bottom:8px;">
                  <img class="npc-avatar" src="${ncSrc}" alt="${esc(nc.name)}" onclick="GameUI.openLightbox('${ncSrc}')">
                  <div style="min-width:0; flex:1;">
                    <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                      <strong style="color:var(--gold-bright); font-size:16px;">${esc(nc.name)}</strong>
                      <span class="pill pill-cyan">${stage} · ${nc.age}歲</span>
                      <span class="pill pill-plum">${nc.role}</span>
                    </div>
                    <div class="npc-subline">${esc(cl ? cl.name : "市井人家")} · ${esc(nc.background || "非異瞳幼裔")}</div>
                    <div class="npc-subline">親長：${esc(nc.fatherName)} · ${esc(nc.carrierName)}</div>
                    <div class="trait-row" style="margin-top:5px;">${renderCategorizedTraits(nc, 2)}</div>
                  </div>
                </div>
                <button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId || compDone || compTierLockDir || st.resources.silver < 35 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.inviteStudyCompanion('${nc.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可邀" : (compTierLockDir ? `門第未及 (需${esc(SOCIAL_STRATA[reqCompTierDir]?.title || `第${reqCompTierDir}階`)})` : (compDone ? "本月伴讀已邀" : "邀為世家伴讀 (35兩 · 7體力)"))}</button>
              </div>
            `;
          }).join("")}
        </div>
      ` : `
      <div class="grid-2">
        ${list.slice(0, 100).map(n => {
          const occ = OCCUPATION_CATALOG[n.occId] || OCCUPATION_CATALOG.occ_noble;
          const vNpc = GameEngine.getVirginitySummary(n);
          const qingguanTag = (n.occId === "occ_courtesan" && n.virginity?.chuzi && !n.isSpouse && !n.isSideConsort) ? "清倌處子" : vNpc.shortLabel;
          const acc = GameEngine.canAccessNpcStratum(n, st);
          const rsDir = GameEngine.getRomanceStage(n);
          const fsDir = GameEngine.getFriendshipStage(n);
          const isBioKinDir = GameEngine.isPlayerBioKin(n, st);
          const isTabooDir = !!(n.marriedToChildId || n.isPriorGenElder || n.relation === "先代長輩" || isBioKinDir);
          const latestRealDeed = Array.isArray(n.deeds) ? [...n.deeds].reverse().find(d => d && d.dateStr !== "初載") : null;
          const latestRealDeedMeta = latestRealDeed ? GameEngine.getDeedMeta(latestRealDeed) : null;
          const respDeedDir = Array.isArray(n.deeds) ? [...n.deeds].reverse().find(d => GameEngine.canRespondNpcDeed(n, d, st)) : null;
          const respDeedDirMeta = respDeedDir ? GameEngine.getDeedMeta(respDeedDir) : null;
          const relDir = GameEngine.getNpcRelationships(n, st);
          const nHeldCnt = (st.player.abductedByNpcId === n.id ? 1 : 0)
            + st.npcs.filter(x => x.alive && x.abductedByNpcId === n.id).length
            + (st.children || []).filter(c => c.alive && !c.expelled && !c.splitOut && !c.inPalace && c.abductedByNpcId === n.id).length;
          return `
            <div class="sub-card" style="${!acc.allowed ? "border-color:rgba(218,92,108,0.32);" : ""}">
              <div style="display:flex; gap:12px; align-items:flex-start; margin-bottom:8px;">
                <img class="npc-avatar" src="${getNpcPortrait(n)}" alt="${esc(n.name)}" onclick="GameUI.openNpcDetail('${n.id}')">
                <div style="min-width:0; flex:1;">
                  <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                    <span class="npc-name-link" onclick="GameUI.openNpcDetail('${n.id}')">${esc(n.name)}</span>
                    <span class="pill pill-plum">${n.role}</span>
                    <span class="pill pill-cyan">${esc(occ.name)}</span>
                    <span class="pill ${rsDir.archetype.pillClass}">${esc(rsDir.archetype.name)}</span>
                    <span class="pill ${vNpc.pillClass}">${esc(qingguanTag)}</span>
                    <span class="pill">${n.met ? n.relation : "素昧平生"}</span>
                    ${isBioKinDir ? `<span class="pill pill-gold">血脈骨肉</span>` : ""}
                    ${rsDir.externalPartner ? `<span class="pill ${rsDir.externalPartner.type === "spouse" ? "pill-gold" : "pill-cyan"}">${esc(rsDir.externalPartner.label)} · ${esc(rsDir.externalPartner.partnerName)}</span>` : (!isTabooDir && !rsDir.isHostileBandit && rsDir.isFriendshipOnly ? `<span class="pill pill-cyan">純友情</span>` : (!isTabooDir && !rsDir.isHostileBandit && rsDir.isPlatonicSworn ? `<span class="pill pill-cyan">金蘭守友情</span>` : ""))}
                    ${respDeedDirMeta ? `<span class="pill ${respDeedDirMeta.respondKind === "comfort" ? "pill-cyan" : "pill-jade"}">${respDeedDirMeta.respondKind === "comfort" ? "近事可慰問" : "近事可致賀"}</span>` : ""}
                    ${n.abductedByNpcId ? `<span class="pill pill-crimson">${n.captivePlaything ? (n.captiveIndefinite ? "禁臠玩物 · 須滅敵" : "禁臠玩物") : "遭擄待救"}</span>` : ""}
                    ${nHeldCnt > 0 ? `<span class="pill pill-crimson">囚禁禁臠 ×${nHeldCnt}</span>` : ""}
                    ${(n.imprisonedMonths || 0) > 0 ? `<span class="pill pill-crimson">身陷冤獄 (${n.imprisonedMonths}月)</span>` : ""}
                    ${n.forcedMarriage ? `<span class="pill pill-crimson">被迫聯姻</span>` : ""}
                    ${n.met && !isTabooDir && !fsDir.isHostileBandit && !n.abductedByNpcId && !(n.imprisonedMonths > 0) && !GameEngine.isBloodFeudEnemy(n) && fsDir.nextEventStage ? `<span class="pill pill-cyan">交誼可觸發</span>` : ""}
                    ${!acc.allowed ? `<span class="pill pill-crimson">需第 ${acc.reqTier} 階·${esc(acc.reqStratum.title)}</span>` : ""}
                  </div>
                  <div class="npc-subline">${n.age}歲 · ${esc(n.temperament || "")} · 友誼 ${n.affinity}（${esc(fsDir.title)}）${isTabooDir ? (n.marriedToChildId ? " · 親家敬重" : (isBioKinDir && !n.isPriorGenElder && n.relation !== "先代長輩" ? " · 血脈骨肉 · 恪守倫常" : " · 長輩敬重")) : (rsDir.externalPartner ? ` · 與${esc(rsDir.externalPartner.partnerName)}${esc(rsDir.externalPartner.label)}` : (rsDir.isFriendshipOnly ? " · 路線 純友情" : (rsDir.isPlatonicSworn ? " · 金蘭之交（預設守友情）" : ` · 愛戀 ${n.romance || 0}（${esc(rsDir.title)}）`)))}</div>
                  ${n.origin ? `<div class="npc-subline" style="color:var(--gold);">出身：${esc(n.origin.name)}</div>` : ""}
                  <div class="npc-subline" style="color:#b7e3ff;">人際關係：${esc(relDir.summaryText)}</div>
                  ${latestRealDeed ? `<div class="npc-subline" style="color:#d6e7f5;">近事（${esc(latestRealDeedMeta.tag || "紀事")}）：${esc(latestRealDeed.text)}</div>` : ""}
                  <div class="trait-row" style="margin-top:5px;">${renderCategorizedTraits(n, 2)}</div>
                </div>
              </div>
              <div style="display:flex; gap:7px; flex-wrap:wrap;">
                <button class="btn btn-sm ${n.followed ? "active" : (!acc.allowed ? "" : "btn-primary")}" ${!n.followed && !acc.allowed ? "disabled" : ""} onclick="GameEngine.toggleFollowNpc('${n.id}')">${n.followed ? "已關注" : (n.met ? "加入關注" : (!acc.allowed ? `門第未及 (需${esc(acc.reqStratum.title)})` : "投帖結識並關注"))}</button>
                <button class="btn btn-sm btn-jade" onclick="GameUI.openNpcDetail('${n.id}')">詳情／行當互動</button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
      `}
    `;
  }

  function bindPeopleFilters() {
    const inp = $("ppl-search");
    if (inp) inp.oninput = () => { uiState.peopleSearch = inp.value; renderActiveModal(); };
    ["ppl-scope", "ppl-occ", "ppl-temp", "ppl-role", "ppl-sort"].forEach(id => {
      const el = $(id);
      if (!el) return;
      el.onchange = () => {
        uiState.peopleScope = $("ppl-scope").value;
        uiState.peopleOcc = $("ppl-occ").value;
        uiState.peopleTemp = $("ppl-temp").value;
        uiState.peopleRole = $("ppl-role").value;
        uiState.peopleSort = $("ppl-sort").value;
        renderActiveModal();
      };
    });
  }

  function renderNpcDetailBody(st, npc) {
    const clan = st.clans.find(c => c.id === npc.clanId);
    const pref = st.prefectures.find(p => p.id === npc.prefId);
    const occ = OCCUPATION_CATALOG[npc.occId] || OCCUPATION_CATALOG.occ_noble;
    const gifts = ITEM_CATALOG.filter(i => (i.type === "gift" || i.type === "horse") && (st.inventory.items[i.id] || 0) > 0);
    const vNpc = GameEngine.getVirginitySummary(npc);
    const samePref = npc.prefId === st.currentPrefId || npc.isSpouse || npc.isSideConsort || npc.isRetainer;
    const clanTier = GameEngine.getClanTier(st.resources.reputation);
    const tierDisc = clanTier.rank >= 5 ? 8 : 0;
    const cleanRepDisc = (st.player.gauges.cleanRep || 0) >= 75 ? 5 : 0;
    const hasMainSpouse = st.npcs.some(n => n.alive && n.isSpouse);
    const isPromotingSide = npc.isSideConsort && !hasMainSpouse;
    const isTaboo = !!(npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩" || GameEngine.isPlayerBioKin(npc, st));
    const pureLockedOther = GameEngine.isHeadPureLoveLocked(st) && hasMainSpouse && !npc.isSpouse;
    const swDisc = npc.isSwornBrother ? 5 : 0;
    const rites = Array.isArray(npc.betrothalRites) ? npc.betrothalRites : [];
    const sideRites = Array.isArray(npc.sideBetrothalRites) ? npc.sideBetrothalRites : [];
    const riteAffDisc = isPromotingSide ? 0 : ((rites.includes("rite_nacai") ? 4 : 0) + (rites.includes("rite_naji") ? 6 : 0));
    const riteSilverCredit = isPromotingSide ? 0 : (rites.includes("rite_naji") ? 80 : 0);
    const hasFullSixRites = !isPromotingSide && rites.includes("rite_nacai") && rites.includes("rite_naji") && rites.includes("rite_qingqi");
    const sideRiteAffDisc = !isPromotingSide ? ((sideRites.includes("side_rite_post") ? 4 : 0) + (sideRites.includes("side_rite_gifts") ? 5 : 0)) : 0;
    const sideRiteSilverCredit = (!isPromotingSide && sideRites.includes("side_rite_gifts")) ? 50 : 0;
    const hasFullSideRites = !isPromotingSide && sideRites.includes("side_rite_post") && sideRites.includes("side_rite_gifts") && sideRites.includes("side_rite_tea");
    const effSideAffDisc = Math.max(riteAffDisc, sideRiteAffDisc);
    const effSideSilverCredit = Math.max(riteSilverCredit, sideRiteSilverCredit);
    const chEvalMain = (!isTaboo && !isPromotingSide && !npc.isSpouse) ? GameEngine.evaluateMarriageChastity(npc, true) : null;
    const chEvalSide = (!isTaboo && !npc.isSpouse && !npc.isSideConsort) ? GameEngine.evaluateMarriageChastity(npc, false) : null;
    const chBanner = (!isTaboo && !pureLockedOther && !npc.isSpouse && !npc.isSideConsort) ? ((!hasMainSpouse && chEvalMain) ? chEvalMain : chEvalSide) : null;
    const mainReqRom = Math.max(20, (isPromotingSide ? 55 : 65) - (st.matchmakerDiscount ? 15 : 0) - tierDisc - cleanRepDisc - swDisc - riteAffDisc + (chEvalMain ? chEvalMain.reqAffDelta : 0));
    const mainReqFriend = isPromotingSide ? 35 : 40;
    const mainCost = Math.max(40, Math.round((isPromotingSide ? 120 : 320) * (st.matchmakerDiscount ? 0.7 : 1.0)) - riteSilverCredit);
    const sideReqRom = Math.max(20, 50 - (st.matchmakerDiscount ? 15 : 0) - tierDisc - cleanRepDisc - swDisc - effSideAffDisc + (chEvalSide ? chEvalSide.reqAffDelta : 0));
    const sideReqFriend = 30;
    const sideCost = Math.max(40, Math.round(180 * (st.matchmakerDiscount ? 0.7 : 1.0)) - effSideSilverCredit);
    const curFestDetail = SEASONAL_FESTIVALS[st.date.month] || null;
    const festInviteDoneDetail = curFestDetail && st.festivalInviteMonth === (st.date.year * 100 + st.date.month);
    const rsNpc = GameEngine.getRomanceStage(npc);
    const fsNpc = GameEngine.getFriendshipStage(npc);
    const extPartner = rsNpc.externalPartner;
    const isTakenOther = !!rsNpc.isTakenByOther;
    const isFriendOnly = !!rsNpc.isFriendshipOnly || isTakenOther;
    const isSoulmate = !isTaboo && ((npc.affinity || 0) >= 85 || (!isFriendOnly && (npc.romance || 0) >= 85)) && (npc.synergy || 0) >= 50;
    const isMarriedPartner = !isTaboo && (npc.isSpouse || npc.isSideConsort);
    const isHouseholdKeeper = isMarriedPartner && st.householdKeeperId === npc.id;
    const marriedYears = (isMarriedPartner && npc.marriedYear) ? Math.max(1, st.date.year - npc.marriedYear + 1) : 0;
    const accD = GameEngine.canAccessNpcStratum(npc, st);
    const stratumLocked = !npc.met && !accD.allowed;
    const crisisLockD = GameEngine.getNpcCrisisLockReason ? GameEngine.getNpcCrisisLockReason(npc, st) : null;
    const isCaptiveOrJailed = !!crisisLockD;
    const isBloodEnemyD = GameEngine.isBloodFeudEnemy ? GameEngine.isBloodFeudEnemy(npc) : false;
    const playerCaptiveD = !!st.player.abductedByNpcId;
    const interactLocked = !npc.alive || stratumLocked || isCaptiveOrJailed || playerCaptiveD;
    const canChooseIntent = !isTaboo && !pureLockedOther && !rsNpc.isHostileBandit && !isBloodEnemyD && !isMarriedPartner && !isTakenOther;
    const npcOwnKids = (st.npcChildren || []).filter(nc => nc.alive && ((Array.isArray(npc.childrenIds) && npc.childrenIds.includes(nc.id)) || nc.fatherName === npc.name || nc.carrierName === npc.name));
    const heldNpcsByThis = npc.alive ? st.npcs.filter(x => x.alive && x.abductedByNpcId === npc.id) : [];
    const heldKidsByThis = npc.alive ? (st.children || []).filter(c => c.alive && !c.expelled && !c.splitOut && !c.inPalace && c.abductedByNpcId === npc.id) : [];
    const holdsPlayerByThis = !!(npc.alive && st.player.abductedByNpcId === npc.id);
    const holdsAnyCaptive = holdsPlayerByThis || heldNpcsByThis.length > 0 || heldKidsByThis.length > 0;
    const victimCaptorObj = npc.abductedByNpcId ? st.npcs.find(x => x.id === npc.abductedByNpcId && x.alive) : null;
    const playerHeldByVictimCap = !!(victimCaptorObj && st.player.abductedByNpcId === victimCaptorObj.id);
    const curRetCnt = st.npcs.filter(n => n.alive && n.isRetainer).length;
    const maxRetCnt = GameEngine.getMaxRetainers();
    return `
      <div class="detail-split">
        <div style="text-align:center;">
          <img src="${getNpcPortrait(npc)}" alt="${esc(npc.name)}" style="width:160px; height:210px; object-fit:cover; object-position:top center; background:#ffffff; border-radius:12px; border:2px solid var(--gold); cursor:pointer;" onclick="GameUI.openLightbox('${getNpcPortrait(npc)}')">
          <div style="margin-top:8px;"><button class="btn btn-sm" onclick="GameUI.triggerCustomPortrait('${npc.id}')">自訂上傳立繪</button></div>
        </div>
        <div class="detail-split-info">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            <h3 style="margin:0; color:var(--gold-bright); font-size:24px;">${esc(npc.name)}</h3>
            <span class="pill pill-plum">${npc.role}</span>
            <span class="pill pill-cyan">${esc(occ.name)}</span>
            <span class="pill ${vNpc.pillClass}">${esc(vNpc.label)}</span>
            <span class="pill pill-gold">${npc.met ? npc.relation : "素昧平生"}</span>
            ${!npc.alive ? `<span class="pill pill-crimson">已故 · 伏誅</span>` : ""}
            ${extPartner ? `<span class="pill ${extPartner.type === "spouse" ? "pill-gold" : "pill-cyan"}">${esc(extPartner.label)} · ${esc(extPartner.partnerName)}</span>` : ""}
            ${npc.abductedByNpcId ? `<span class="pill pill-crimson">${npc.captivePlaything ? (npc.captiveIndefinite ? "淪為禁臠玩物 · 須滅敵" : "淪為禁臠玩物 · 待隙自逃") : "遭擄待救"}</span>` : ""}
            ${holdsAnyCaptive ? `<span class="pill pill-crimson">關押人質／禁臠中</span>` : ""}
            ${(npc.imprisonedMonths || 0) > 0 ? `<span class="pill pill-crimson">身陷冤獄 (${npc.imprisonedMonths}月)</span>` : ""}
            ${npc.forcedMarriage ? `<span class="pill pill-crimson">被迫聯姻</span>` : ""}
            ${isBloodEnemyD ? `<span class="pill pill-crimson">血海深仇 · 禁止情緣</span>` : ""}
            ${GameEngine.isPlayerBioKin(npc, st) ? `<span class="pill pill-gold">血脈骨肉 · 恪守倫常</span>` : ""}
            ${npc.loveToken ? `<span class="pill pill-plum">定情·${esc(npc.loveToken)}</span>` : ""}
            ${npc.isSwornBrother ? `<span class="pill pill-cyan">金蘭義兄弟 · 合擊+20%${(!isTaboo && !pureLockedOther && !isFriendOnly) ? " · 可相愛成親(門檻-5)" : ""}</span>` : ""}
            ${isSoulmate ? `<span class="pill pill-gold">靈魂知己 · 合擊+20%</span>` : ""}
            ${isHouseholdKeeper ? `<span class="pill ${isCaptiveOrJailed || isBloodEnemyD ? "pill-crimson" : "pill-jade"}">${isCaptiveOrJailed || isBloodEnemyD ? "掌理中饋 · 暫離值" : "掌理中饋 · 省費20%"}</span>` : ""}
            ${marriedYears > 0 ? `<span class="pill">結髮第 ${marriedYears} 載</span>` : ""}
            ${npc.pregnancy ? `<span class="pill ${npc.pregnancy.isForcedPregnancy ? "pill-crimson" : "pill-plum"}">${npc.pregnancy.isForcedPregnancy ? "劫餘秘胎" : "懷孕"}第 ${Math.floor(npc.pregnancy.days / 30) + 1} 月 · 生父 ${esc(npc.pregnancy.fatherName)}</span>` : ""}
          </div>
          <div style="margin-bottom:8px; display:flex; gap:6px; flex-wrap:wrap;">
            <span class="pill pill-gold">氣質：${esc(npc.temperament || npc.personality)}</span>
            <span class="pill">髮式：${esc(npc.hairstyle || "束髮")}</span>
            <span class="pill pill-plum">${esc(npc.beautyType || "風姿出眾")}</span>
            ${npc.occId === "occ_courtesan" && npc.virginity?.chuzi && !npc.isSpouse && !npc.isSideConsort ? `<span class="pill pill-jade">清倌處子 · 賣藝不賣身（愛戀55或贖身方可破身）</span>` : ""}
          </div>
          ${npc.origin ? `<div style="margin-bottom:8px; padding:7px 11px; border-radius:8px; background:rgba(124,198,235,0.1); border:1px solid rgba(124,198,235,0.3); font-size:14px; color:var(--cyan);"><strong>出身背景：${esc(npc.origin.name)}</strong>（${esc(npc.origin.tier)}）</div>` : ""}
          ${(extPartner || npcOwnKids.length || npc.widowedFromNpcName) ? `
            <div style="margin-bottom:8px; padding:8px 12px; border-radius:8px; background:rgba(229,193,123,0.11); border:1px solid rgba(229,193,123,0.42); font-size:13.5px; color:var(--text-main); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                ${extPartner
                  ? `<strong>他族家室：</strong>已與「<span style="color:var(--gold-bright);">${esc(extPartner.partnerName)}</span>」${extPartner.type === "spouse" ? "結為夫夫百年好合" : "互換庚帖訂立婚約"}${npcOwnKids.length ? ` ｜ 育有子嗣：${npcOwnKids.map(k => `${esc(k.name)}(${k.age}歲)`).join("、")}` : ""}`
                  : (npcOwnKids.length
                    ? `<strong>他族子嗣：</strong>${npcOwnKids.map(k => `${esc(k.name)}(${k.age}歲)`).join("、")}${npc.widowedFromNpcName ? ` ｜ 先伴侶「${esc(npc.widowedFromNpcName)}」已故` : ""}`
                    : `<strong>先室故情：</strong>前伴侶「${esc(npc.widowedFromNpcName)}」已故，如今孤身在世`)}
              </div>
              ${extPartner ? `<button class="btn btn-sm btn-gold" onclick="GameUI.openNpcDetail('${extPartner.partnerId}')">查看伴侶詳情</button>` : ""}
            </div>
          ` : ""}
          ${(isCaptiveOrJailed || npc.forcedMarriage) ? `
            <div style="margin-bottom:10px; padding:10px 13px; border-radius:9px; background:rgba(198,62,78,0.16); border:1px solid rgba(226,95,112,0.62); color:#ffd8dd;">
              <div style="font-weight:700; color:#ff9aa6; margin-bottom:6px; font-size:14.5px;">${npc.abductedByNpcId && npc.captivePlaything ? (npc.captiveIndefinite ? "淪為禁臠玩物 · 須滅掉對方救出" : "淪為禁臠玩物 · 待隙自逃或滅敵救出") : "險境急報 · 待君出手相援"}</div>
              ${npc.abductedByNpcId ? `
                <div style="font-size:13.2px; line-height:1.6; margin-bottom:7px;">${npc.captivePlaything && npc.captiveIndefinite
                  ? `「${esc(npc.name)}」已徹底淪為「${esc(crisisLockD?.captorName || "惡徒")}」暗閣內的禁臠玩物（已囚 ${Math.max(1, npc.captivePlaythingMonths || 1)} 月）！對方派重兵死守、拒不議贖，每月皆有遭單人或多人凌辱內射之危！普通強救與贖回皆已無效，惟有徹底滅殺對方方可救出！`
                  : (npc.captivePlaything
                    ? `「${esc(npc.name)}」已淪為「${esc(crisisLockD?.captorName || "惡徒")}」暗閣內的禁臠玩物（預計仍困 ${npc.abductedMonths || 1} 月後或可趁隙自行逃出），期間每月恐遭單人或多人凌辱內射！若營救或議贖受挫恐致徹底鎖死，亦可直接發兵或遣暗衛滅殺對方救出！`
                    : `「${esc(npc.name)}」目前正遭「${esc(crisisLockD?.captorName || "惡徒")}」擄走囚禁（預計仍困 ${npc.abductedMonths || 1} 月），期間無法照常拜訪、雅約或議親，若久拖或營救受挫恐淪為對方禁臠玩物！`)}</div>
                <div style="display:flex; gap:7px; flex-wrap:wrap; margin-bottom:${(npc.imprisonedMonths || 0) > 0 || npc.forcedMarriage ? "8px" : "0"};">
                  ${npc.captivePlaything && npc.captiveIndefinite
                    ? `<span class="pill pill-crimson" style="align-self:center;">惡徒拒贖 · 須滅掉對方</span>`
                    : `<button class="btn btn-sm btn-crimson" ${playerCaptiveD || st.player.stamina < 8 || st.pendingEvent || st.activeDuel ? "disabled" : ""} onclick="GameEngine.rescueAbductedNpc('${npc.id}','force')">夜闖暗寨營救 (-8體力 · 有死戰風險 · 友誼+9)</button>
                       <button class="btn btn-sm btn-gold" ${playerCaptiveD || st.resources.silver < 100 || st.player.stamina < 4 || st.pendingEvent || st.activeDuel ? "disabled" : ""} onclick="GameEngine.rescueAbductedNpc('${npc.id}','ransom')">斥銀 100 兩贖回脫險 (-4體力 · 友誼+8)</button>`}
                  ${victimCaptorObj && !victimCaptorObj.isSpouse && !victimCaptorObj.isSideConsort ? `
                    <button class="btn btn-sm btn-crimson" ${(playerCaptiveD && !playerHeldByVictimCap) || (!playerHeldByVictimCap && (st.resources.silver < 80 || st.player.stamina < 8)) || st.pendingEvent || st.activeDuel ? "disabled" : ""} onclick="GameEngine.eliminateCaptor('${victimCaptorObj.id}','assault')">發兵圍剿滅殺「${esc(victimCaptorObj.name)}」救出人質 (${playerHeldByVictimCap ? "族軍救主" : "80兩 · -8體力"})</button>
                    <button class="btn btn-sm btn-plum" ${(playerCaptiveD && !playerHeldByVictimCap) || (!playerHeldByVictimCap && (st.resources.silver < 110 || st.player.stamina < 5)) || st.pendingEvent || st.activeDuel ? "disabled" : ""} onclick="GameEngine.eliminateCaptor('${victimCaptorObj.id}','assassin')">遣暗衛潛殺「${esc(victimCaptorObj.name)}」救出人質 (${playerHeldByVictimCap ? "暗衛救主" : "110兩 · -5體力"})</button>
                    <button class="btn btn-sm" onclick="GameUI.openNpcDetail('${victimCaptorObj.id}')">檢視施暴者</button>
                  ` : ""}
                </div>
              ` : ""}
              ${(npc.imprisonedMonths || 0) > 0 ? `
                <div style="font-size:13.2px; line-height:1.6; margin-bottom:7px;">「${esc(npc.name)}」遭「${esc(crisisLockD?.framerName || "政敵")}」偽證構陷，正收押於州府地牢（尚餘 ${npc.imprisonedMonths} 月），無法外出會面！</div>
                <div style="display:flex; gap:7px; flex-wrap:wrap; margin-bottom:${npc.forcedMarriage ? "8px" : "0"};">
                  <button class="btn btn-sm btn-jade" ${playerCaptiveD || isBloodEnemyD || st.pendingEvent || st.activeDuel || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.clearFramedNpc('${npc.id}','law')">${isBloodEnemyD ? "血仇死敵無須相救" : "公堂陳詞洗雪冤獄 (-7體力 · 友誼+9·清譽+8)"}</button>
                  <button class="btn btn-sm btn-gold" ${playerCaptiveD || isBloodEnemyD || st.pendingEvent || st.activeDuel || st.resources.silver < 90 || st.player.stamina < 4 ? "disabled" : ""} onclick="GameEngine.clearFramedNpc('${npc.id}','bribe')">${isBloodEnemyD ? "血仇死敵無須保釋" : "花銀 90 兩疏通保釋 (-4體力 · 友誼+8)"}</button>
                </div>
              ` : ""}
              ${npc.forcedMarriage && npc.spouseNpcId ? `
                <div style="font-size:13.2px; line-height:1.6; margin-bottom:7px;">「${esc(npc.name)}」乃遭家族與權勢逼迫方與「${esc(extPartner?.partnerName || "權貴")}」聯姻成婚，心中鬱鬱寡歡。</div>
                <div style="display:flex; gap:7px; flex-wrap:wrap;">
                  <button class="btn btn-sm btn-primary" ${playerCaptiveD || isBloodEnemyD || isCaptiveOrJailed || st.pendingEvent || st.activeDuel || st.resources.silver < 90 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.liberateForcedMarriageNpc('${npc.id}')">${isBloodEnemyD ? "血仇死敵無須退帖" : (isCaptiveOrJailed ? "身陷險境請先相救脫險" : "仗義退帖解除迫婚 (90兩 · -7體力 · 重歸自由 · 友誼+9)")}</button>
                </div>
              ` : ""}
            </div>
          ` : ""}
          ${holdsAnyCaptive ? `
            <div style="margin-bottom:10px; padding:10px 13px; border-radius:9px; background:rgba(168,38,54,0.22); border:1px solid rgba(226,95,112,0.72); color:#ffd8dd;">
              <div style="font-weight:700; color:#ff9aa6; margin-bottom:6px; font-size:14.5px;">暗閣禁臠關押名單 · 滅殺此賊可救全數人質</div>
              <div style="font-size:13px; line-height:1.6; margin-bottom:8px;">
                「${esc(npc.name)}」名下正囚禁：
                ${holdsPlayerByThis ? `<span class="pill pill-crimson">家主 · ${esc(st.player.name)}${st.player.captiveIndefinite ? "（須滅敵）" : "（禁臠）"}</span> ` : ""}
                ${heldKidsByThis.map(ch => `<span class="pill pill-crimson">族嗣 · ${esc(ch.name)}${ch.captivePlaything ? (ch.captiveIndefinite ? "（禁臠·須滅敵）" : "（禁臠）") : "（遭擄）"}</span>`).join(" ")}
                ${heldNpcsByThis.map(hn => `<span class="pill pill-crimson">${esc(hn.name)}${hn.captivePlaything ? (hn.captiveIndefinite ? "（禁臠·須滅敵）" : "（禁臠）") : "（遭擄）"}</span>`).join(" ")}
              </div>
              ${!npc.isSpouse && !npc.isSideConsort ? `
                <div style="display:flex; gap:7px; flex-wrap:wrap;">
                  <button class="btn btn-sm btn-crimson" ${(playerCaptiveD && !holdsPlayerByThis) || (!holdsPlayerByThis && (st.resources.silver < 80 || st.player.stamina < 8)) || st.pendingEvent || st.activeDuel ? "disabled" : ""} onclick="GameEngine.eliminateCaptor('${npc.id}','assault')">發兵圍剿滅殺「${esc(npc.name)}」救出全數人質 (${holdsPlayerByThis ? "族軍救主" : "80兩 · -8體力"})</button>
                  <button class="btn btn-sm btn-plum" ${(playerCaptiveD && !holdsPlayerByThis) || (!holdsPlayerByThis && (st.resources.silver < 110 || st.player.stamina < 5)) || st.pendingEvent || st.activeDuel ? "disabled" : ""} onclick="GameEngine.eliminateCaptor('${npc.id}','assassin')">遣暗衛潛殺「${esc(npc.name)}」救出全數人質 (${holdsPlayerByThis ? "暗衛救主" : "110兩 · -5體力"})</button>
                </div>
              ` : ""}
            </div>
          ` : ""}
          ${stratumLocked ? `<div style="margin-bottom:8px; padding:8px 12px; border-radius:8px; background:rgba(218,92,108,0.14); border:1px solid rgba(218,92,108,0.45); font-size:13.5px; color:#ffc7cf;"><strong>門第懸殊 · 門房拒帖：</strong>你現為第 ${accD.curTier} 階「${esc(accD.curStratum.title)}」，尚未具備平起平坐之門第。須晉升第 ${accD.reqTier} 階「${esc(accD.reqStratum.title)}」（${esc(accD.reqStratum.reqDesc)}）後方可主動遞帖拜會或贈禮結交！</div>` : ""}
          <p style="margin:0 0 10px; color:var(--text-main); font-size:15px; line-height:1.7;">${esc(npc.bio)}</p>
          ${(() => {
            const relInfo = GameEngine.getNpcRelationships(npc, st);
            const relRows = [];
            relRows.push(`
              <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                <span style="color:var(--text-sub); min-width:74px;">與家主關係：</span>
                <span class="pill ${relInfo.playerRel.tone ? `pill-${relInfo.playerRel.tone}` : ""}">${esc(relInfo.playerRel.label)}</span>
                <span style="color:var(--text-main);">${esc(relInfo.playerRel.detail)}</span>
              </div>
            `);
            if (relInfo.partner || relInfo.widowedFrom) {
              relRows.push(`
                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                  <span style="color:var(--text-sub); min-width:74px;">伴侶與婚約：</span>
                  ${relInfo.partner ? (relInfo.partner.npcId
                    ? `<button class="btn btn-sm ${relInfo.partner.forced ? "btn-crimson" : "btn-gold"}" onclick="GameUI.openNpcDetail('${relInfo.partner.npcId}')">${esc(relInfo.partner.label)} · ${esc(relInfo.partner.name)}</button>`
                    : `<span class="pill pill-plum">${esc(relInfo.partner.label)} · ${esc(relInfo.partner.name)}</span>`) : ""}
                  ${relInfo.widowedFrom ? `<span class="pill">故偶追思 · ${esc(relInfo.widowedFrom)}</span>` : ""}
                </div>
              `);
            }
            if (relInfo.parents.length || relInfo.children.length) {
              relRows.push(`
                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                  <span style="color:var(--text-sub); min-width:74px;">親長與子嗣：</span>
                  ${relInfo.parents.map(pr => pr.npcId
                    ? `<button class="btn btn-sm btn-cyan" onclick="GameUI.openNpcDetail('${pr.npcId}')">${esc(pr.role)} · ${esc(pr.name)}</button>`
                    : `<span class="pill pill-cyan">${esc(pr.role)} · ${esc(pr.name)}</span>`).join("")}
                  ${relInfo.children.map(ch => ch.graduatedNpcId
                    ? `<button class="btn btn-sm btn-gold" onclick="GameUI.openNpcDetail('${ch.graduatedNpcId}')">${esc(ch.name)}（${esc(ch.statusLabel)}）</button>`
                    : `<span class="pill pill-gold">${esc(ch.name)}（${esc(ch.statusLabel)}）</span>`).join("")}
                </div>
              `);
            }
            if (relInfo.friends.length) {
              relRows.push(`
                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                  <span style="color:var(--text-sub); min-width:74px;">摯交好友：</span>
                  ${relInfo.friends.map(fn => `<button class="btn btn-sm btn-jade" onclick="GameUI.openNpcDetail('${fn.id}')">${esc(fn.name)}（${esc(fn.occName)}）</button>`).join("")}
                </div>
              `);
            }
            if (relInfo.rivals.length || relInfo.crisisLinks.length) {
              relRows.push(`
                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                  <span style="color:var(--text-sub); min-width:74px;">宿敵與恩怨：</span>
                  ${relInfo.rivals.map(rn => `<button class="btn btn-sm btn-crimson" onclick="GameUI.openNpcDetail('${rn.id}')">宿敵 · ${esc(rn.name)}（${esc(rn.occName)}）</button>`).join("")}
                  ${relInfo.crisisLinks.map(cl => cl.type === "captive_player"
                    ? `<button class="btn btn-sm btn-crimson" onclick="GameUI.openModal('hero_detail')">${esc(cl.label)} · ${esc(cl.name)}</button>`
                    : (cl.type === "captive_child"
                      ? `<button class="btn btn-sm btn-crimson" onclick="GameUI.openModal('clan', 2)">${esc(cl.label)} · ${esc(cl.name)}</button>`
                      : `<button class="btn btn-sm btn-crimson" onclick="GameUI.openNpcDetail('${cl.id}')">${esc(cl.label)} · ${esc(cl.name)}</button>`)).join("")}
                </div>
              `);
            }
            if (relInfo.clanPeers.length) {
              relRows.push(`
                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                  <span style="color:var(--text-sub); min-width:74px;">同宗族親：</span>
                  ${relInfo.clanPeers.map(cp => `<button class="btn btn-sm" onclick="GameUI.openNpcDetail('${cp.id}')">${esc(cp.name)}（${esc(cp.occName)}）</button>`).join("")}
                </div>
              `);
            }
            if (Array.isArray(relInfo.secretAffairs) && relInfo.secretAffairs.length) {
              relRows.push(`
                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                  <span style="color:var(--text-sub); min-width:74px;">深宅密情：</span>
                  ${relInfo.secretAffairs.map(sa => sa.npcId
                    ? `<button class="btn btn-sm btn-plum" onclick="GameUI.openNpcDetail('${sa.npcId}')">私情相好 · ${esc(sa.name)}</button>`
                    : `<span class="pill pill-plum">私情相好 · ${esc(sa.name)}</span>`).join("")}
                </div>
              `);
            }
            return `
              <div style="margin:0 0 10px; padding:9px 11px; border-radius:8px; background:rgba(20,30,46,0.72); border:1px solid rgba(126,184,230,0.34); font-size:13px; display:flex; flex-direction:column; gap:6px;">
                <div style="font-weight:700; color:#bfe8ff; font-size:13.5px;">人際關係脈絡</div>
                ${relRows.join("")}
              </div>
            `;
          })()}
          <div style="font-size:14px; color:var(--text-sub); margin-bottom:10px; display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span>年齡：${npc.age} 歲 ｜ 所屬：${clan ? clan.name : "九州百業"} ｜ ${npc.rank > 0 ? `官職：${OFFICIAL_RANKS[npc.rank]?.title || "布衣名士"}` : `行當：${esc(occ.name)}`} ｜ 所在：${pref ? pref.name : "九州"}${samePref ? "（同郡當面 · 拜訪+25%）" : "（異地）"}</span>
            ${!samePref && pref ? (() => {
              const hasEst = (pref.id === st.homePrefId) || (st.clanBranches || []).includes(pref.id);
              const fast = st.player.equippedHorse || st.player.horseId || GameEngine.hasTrait(st.player, "御馬善射");
              const tDays = hasEst ? (fast ? 1 : 2) : (fast ? 3 : 6);
              return `<button class="btn btn-sm btn-primary" ${playerCaptiveD || (!hasEst && st.resources.silver < 25) ? "disabled" : ""} onclick="GameEngine.travelToPrefecture('${pref.id}')">${playerCaptiveD ? "家主遭擄暫不可出行" : `策馬赴${esc(pref.name)} (${hasEst ? "別院免費" : "25兩"} · ${tDays}日)`}</button>`;
            })() : ""}
          </div>
          <div class="trait-row" style="margin-bottom:12px;">${renderCategorizedTraits(npc, 4)}</div>
          <div class="stats-7-grid">
            <div class="stat-mini"><span>文才</span><strong>${npc.stats.lit}</strong></div>
            <div class="stat-mini"><span>武藝</span><strong>${npc.stats.mar}</strong></div>
            <div class="stat-mini"><span>商才</span><strong>${npc.stats.com}</strong></div>
            <div class="stat-mini"><span>藝才</span><strong>${npc.stats.art}</strong></div>
            <div class="stat-mini"><span>計謀</span><strong>${npc.stats.sch}</strong></div>
            <div class="stat-mini"><span>魅力</span><strong>${npc.stats.cha}</strong></div>
            <div class="stat-mini"><span>友誼</span><strong style="color:var(--gold-bright)">${npc.affinity}</strong></div>
            <div class="stat-mini"><span>${isTakenOther ? "家室" : "愛戀"}</span><strong style="color:${isTakenOther ? "var(--gold-bright)" : (isFriendOnly ? "var(--cyan)" : "var(--plum)")}">${isTaboo ? "—" : (isTakenOther ? esc(extPartner.label) : (isFriendOnly ? "純友情" : (npc.romance || 0)))}</strong></div>
            <div class="stat-mini"><span>默契</span><strong>${npc.synergy}</strong></div>
          </div>
        </div>
      </div>

      ${(() => {
        const npcDeeds = Array.isArray(npc.deeds) ? npc.deeds.slice().reverse() : [];
        if (!npcDeeds.length) return "";
        return `
          <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.42); background:rgba(18,22,32,0.78);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:8px;">
              <h4 style="margin:0; color:var(--gold-bright);">生平事蹟誌</h4>
              <span class="pill">共載 ${npcDeeds.length} 則生平紀事</span>
            </div>
            ${npcDeeds.length ? `
              <div style="max-height:175px; overflow-y:auto; display:flex; flex-direction:column; gap:5px; font-size:13px; color:var(--text-main);">
                ${npcDeeds.map(d => {
                  const dm = GameEngine.getDeedMeta(d);
                  const canResp = GameEngine.canRespondNpcDeed(npc, d, st);
                  const isComf = dm.respondKind === "comfort";
                  const toneCls = dm.tone ? `pill-${dm.tone}` : "pill-gold";
                  return `<div style="padding:5px 8px; border-radius:6px; background:rgba(255,255,255,0.04); display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                    <div style="min-width:0; flex:1;"><span style="color:var(--gold); margin-right:6px;">${esc(d.dateStr)}</span><span class="pill ${toneCls}" style="font-size:11px; padding:1px 6px; margin-right:5px;">${esc(dm.tag || "紀事")}</span>${esc(d.text)}</div>
                    ${canResp
                      ? `<button class="btn btn-sm ${isComf ? "btn-cyan" : "btn-jade"}" ${playerCaptiveD || st.player.stamina < 2 ? "disabled" : ""} onclick="GameEngine.respondNpcDeed('${npc.id}','${esc(d.id)}')">${playerCaptiveD ? "遭擄暫不可致意" : (isComf ? "慰問致意 (-2體力 · 友誼+4)" : "致賀近事 (-2體力 · 友誼+4)")}</button>`
                      : (d.responded ? `<span class="pill pill-jade" style="font-size:11px;">已致意</span>` : "")}
                  </div>`;
                }).join("")}
              </div>
            ` : ""}
          </div>
        `;
      })()}

      ${(!isTaboo && !fsNpc.isHostileBandit) || (!isTaboo && !pureLockedOther && !rsNpc.isHostileBandit) ? `
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(216,133,172,0.48); background:rgba(22,20,34,0.74);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <h4 style="margin:0; color:#f7e2b5;">性格專屬進階 · 達標自動觸發</h4>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <span class="pill ${fsNpc.archetype.pillClass}">性格型：${esc(fsNpc.archetype.name)}（${esc(npc.personality || "")}）</span>
              <span class="pill">達 20／45／70／90 自動觸發劇情</span>
            </div>
          </div>
          <div class="bond-stage-grid">
            ${!isTaboo && !fsNpc.isHostileBandit ? `
              <div class="bond-stage-box" style="border-color:rgba(124,198,235,0.38); background:rgba(16,30,40,0.62);">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:6px;">
                  <strong style="color:#bfe8ff; font-size:14px;">知交情誼</strong>
                  <span class="pill ${fsNpc.pillClass || "pill-cyan"}">友誼 ${fsNpc.affinity}/100 · ${esc(fsNpc.title)}</span>
                </div>
                <p style="margin:0 0 8px; font-size:12.8px; color:var(--text-sub);">${esc(fsNpc.archetype.friendDesc || fsNpc.archetype.desc)}</p>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  ${FRIENDSHIP_STAGES.filter(s => s.stage >= 1).map(s => {
                    const isDone = fsNpc.doneStages.includes("f" + s.stage);
                    const isReady = fsNpc.affinity >= s.minAffinity && !isDone;
                    return `<span class="pill ${isDone ? "pill-jade" : (isReady ? "pill-cyan" : "")}">第 ${s.stage} 階 · ${esc(s.title)} (${s.minAffinity}) ${isDone ? "· 已歷" : (isReady ? "· 待自動觸發" : "· 未達")}</span>`;
                  }).join("")}
                </div>
              </div>
            ` : ""}
            ${!isTaboo && !pureLockedOther && !rsNpc.isHostileBandit && !isFriendOnly ? `
              <div class="bond-stage-box" style="border-color:rgba(216,133,172,0.42); background:rgba(36,16,30,0.62);">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:6px;">
                  <strong style="color:#ffd6ea; font-size:14px;">情緣心跡</strong>
                  <span class="pill ${rsNpc.pillClass || "pill-plum"}">愛戀 ${rsNpc.romance}/100 · ${esc(rsNpc.title)}</span>
                </div>
                <p style="margin:0 0 8px; font-size:12.8px; color:var(--text-sub);">${esc(rsNpc.archetype.desc)}</p>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  ${ROMANCE_STAGES.filter(s => s.stage >= 1).map(s => {
                    const isDone = rsNpc.doneStages.includes("s" + s.stage);
                    const isReady = rsNpc.romance >= s.minRomance && !isDone;
                    return `<span class="pill ${isDone ? "pill-jade" : (isReady ? (rsNpc.isPlatonicSworn ? "pill-cyan" : "pill-crimson") : "")}">第 ${s.stage} 階 · ${esc(s.title)} (${s.minRomance}) ${isDone ? "· 已歷" : (isReady ? (rsNpc.isPlatonicSworn ? "· 守金蘭未啟" : "· 待自動觸發") : "· 未達")}</span>`;
                  }).join("")}
                </div>
              </div>
            ` : ""}
          </div>
          ${canChooseIntent ? `
            <div style="margin-top:10px; padding:9px 12px; border-radius:8px; border:1px solid ${isFriendOnly ? "rgba(124,198,235,0.45)" : "rgba(216,133,172,0.42)"}; background:${isFriendOnly ? "rgba(18,34,46,0.68)" : "rgba(38,18,32,0.58)"}; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div style="font-size:13px; color:var(--text-main);">
                <strong>相處路線自選：</strong>
                <span class="pill ${isFriendOnly ? "pill-cyan" : (npc.bondIntent === "romance" ? "pill-plum" : (rsNpc.isPlatonicSworn ? "pill-cyan" : "pill-gold"))}">${isFriendOnly ? "目前：純友情路線（不累計愛戀、不觸發情緣／催婚）" : (npc.bondIntent === "romance" ? "目前：發展愛戀（達標自動觸發六禮與成親事件）" : (rsNpc.isPlatonicSworn ? "目前：金蘭之交（預設守友情 · 點擊「發展愛戀」可化金蘭為連理）" : "目前：未定調（可隨時擇定純友情或愛戀）"))}</span>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button class="btn btn-sm ${isFriendOnly ? "btn-primary active" : ""}" onclick="GameEngine.setNpcBondIntent('${npc.id}', 'friendship')">專行友情 · 止乎知交</button>
                <button class="btn btn-sm ${npc.bondIntent === "romance" ? "btn-plum active" : ""}" onclick="GameEngine.setNpcBondIntent('${npc.id}', 'romance')">發展愛戀 · 傾心相許</button>
              </div>
            </div>
          ` : ""}
        </div>
      ` : ""}

      ${renderOccupationActionsCard(st, npc)}

      ${npc.isRetainer ? `
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(79,168,130,0.45);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <h4 style="margin:0;">家族門客職司委任（現任：${esc(RETAINER_DUTIES[npc.retainerDuty || "none"]?.name || "閒居候命")}）${isCaptiveOrJailed ? ' <span class="pill pill-crimson">身陷險境暫不可調任</span>' : ""}</h4>
            <button class="btn btn-sm btn-gold" ${!npc.alive || playerCaptiveD || isCaptiveOrJailed || isBloodEnemyD || npc.rewardedYear === st.date.year ? "disabled" : ""} onclick="GameEngine.rewardClanMember('npc','${npc.id}')">${npc.rewardedYear === st.date.year ? "本年已頒賞" : "家主頒賞門客 (40兩 · 好感+8 · 默契+6)"}</button>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${Object.values(RETAINER_DUTIES).map(d => `<button class="btn btn-sm ${(npc.retainerDuty || "none") === d.id ? "btn-jade active" : ""}" ${!npc.alive || playerCaptiveD || isCaptiveOrJailed ? "disabled" : ""} onclick="GameEngine.assignRetainerDuty('${npc.id}','${d.id}')" title="${esc(d.desc)}">${d.name}</button>`).join("")}
          </div>
        </div>
      ` : ""}

      ${isMarriedPartner ? `
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.55); background:rgba(229,193,123,0.06);">
          <h4>婚後雅居 · 舉案齊眉 ${isCaptiveOrJailed ? '<span class="pill pill-crimson">身陷險境暫不可行</span>' : (isBloodEnemyD ? '<span class="pill pill-crimson">血仇隔閡暫不可行</span>' : (npc.marriedActThisMonth ? '<span class="pill">本月已共度</span>' : '<span class="pill pill-gold">本月可相伴</span>'))} ${isHouseholdKeeper ? '<span class="pill pill-jade">現任中饋總理（月省府費20%·和睦+3）</span>' : ""}</h4>
          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            ${MARRIED_LIFE_ACTIONS.map(ma => `<button class="btn btn-sm btn-gold" ${!npc.alive || playerCaptiveD || isCaptiveOrJailed || isBloodEnemyD || npc.marriedActThisMonth ? "disabled" : ""} onclick="GameEngine.marriedLifeAction('${npc.id}','${ma.id}')" title="${esc(ma.desc)}">${ma.name}${ma.cost > 0 ? ` (${ma.cost}兩)` : ""}</button>`).join("")}
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-sm ${isHouseholdKeeper ? "btn-crimson" : "btn-jade"}" ${!npc.alive || playerCaptiveD || (!isHouseholdKeeper && (isCaptiveOrJailed || isBloodEnemyD)) ? "disabled" : ""} onclick="GameEngine.assignHouseholdKeeper('${isHouseholdKeeper ? "" : npc.id}')">${isHouseholdKeeper ? "收回中饋玄鑰（暫由家主親理）" : "委任掌理中饋（府邸月費 -20% · 月增和睦 +3 · 內宅節流）"}</button>
            <button class="btn btn-sm btn-gold" ${!npc.alive || playerCaptiveD || isCaptiveOrJailed || isBloodEnemyD || npc.rewardedYear === st.date.year ? "disabled" : ""} onclick="GameEngine.rewardClanMember('npc','${npc.id}')">${npc.rewardedYear === st.date.year ? "本年已頒賞" : "家主頒賞錦緞玉器 (40兩 · 好感+8 · 默契+6)"}</button>
          </div>
        </div>
      ` : ""}

      ${!isTaboo && !pureLockedOther && !rsNpc.isHostileBandit && !isBloodEnemyD && !isFriendOnly ? `
        <div class="sub-card" style="margin-bottom:14px; border-color:${stratumLocked ? "rgba(218,92,108,0.38)" : "rgba(216,133,172,0.45)"}; background:rgba(185,68,118,0.06); ${stratumLocked ? "opacity:0.78;" : ""}">
          <h4>紅塵雅約 · 細水長流雙人出遊 ${stratumLocked ? `<span class="pill pill-crimson">門第未及 · 需${esc(accD.reqStratum.title)}</span>` : (npc.datedThisMonth ? '<span class="pill">本月已同遊</span>' : '<span class="pill pill-plum">本月可約</span>')} ${npc.loveToken ? `<span class="pill pill-gold">已結信物：${esc(npc.loveToken)}（情誼+15%）</span>` : ""}</h4>
          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            ${ROMANTIC_DATE_SPOTS.map(sp => `<button class="btn btn-sm" ${interactLocked || npc.datedThisMonth || st.resources.silver < sp.cost || st.player.stamina < sp.stamina ? "disabled" : ""} onclick="GameEngine.romanticDate('${npc.id}','${sp.id}')" title="${esc(sp.desc)}">${sp.name} (${sp.cost}兩 · ${sp.stamina}體力)</button>`).join("")}
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${(() => {
              const anySp = st.npcs.some(x => x.alive && (x.isSpouse || x.isSideConsort));
              const trystLabel = (npc.isSpouse || npc.isSideConsort) ? "避人私奔半日遊" : (anySp ? "紅牆暗香偷會" : "婚前暗夜密約");
              return `<button class="btn btn-sm btn-plum" ${interactLocked || npc.trystThisMonth || (npc.romance || 0) < 20 || st.resources.silver < 20 || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.arrangePrivateTryst('${npc.id}')">${npc.trystThisMonth ? "本月已赴密約" : `${trystLabel} (20兩 · 7體力 · 需愛戀20)`}</button>`;
            })()}
            ${!npc.loveToken ? `<button class="btn btn-sm btn-gold" ${interactLocked || (npc.romance || 0) < 45 || npc.affinity < 35 || (st.resources.affectionPts || 0) < 30 ? "disabled" : ""} onclick="GameEngine.exchangeLoveToken('${npc.id}')">互換定情信物 (需愛戀45·友誼35 · -30情意)</button>` : ""}
          </div>
        </div>
      ` : ""}

      ${!isTaboo && !pureLockedOther && !rsNpc.isHostileBandit && !isBloodEnemyD && !isFriendOnly && !npc.isSpouse && !npc.isSideConsort && !hasMainSpouse ? `
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.48); background:rgba(229,193,123,0.06);">
          <h4>三書六禮 · 迎立正室籌婚儀制（進度 ${rites.length} / 3${riteAffDisc > 0 ? ` · 提親門檻 -${riteAffDisc}` : ""}${riteSilverCredit > 0 ? ` · 聘禮折抵 ${riteSilverCredit}兩` : ""}${hasFullSixRites ? " · 十里紅妝已備" : ""} · 合條件自動觸發）</h4>
          <p style="margin:0 0 8px; font-size:13.2px; color:var(--text-sub);">迎娶正室可依古禮循序行「納采問名 → 納吉納徵 → 請期親迎」（友誼≥35、愛戀≥35 且銀兩體力充裕時將自動觸發媒官登門事件，亦可在此主動辦理）。三禮俱全完婚即觸發十里紅妝盛典並解鎖「三書六禮」！</p>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${BETROTHAL_RITES.map(rt => {
              const done = rites.includes(rt.id);
              const prevDone = !rt.reqRite || rites.includes(rt.reqRite);
              const canDo = !interactLocked && !done && prevDone && npc.affinity >= 35 && (npc.romance || 0) >= 35;
              return `<button class="btn btn-sm ${done ? "btn-jade active" : (canDo ? "btn-gold" : "")}" ${!canDo ? "disabled" : ""} title="${esc(rt.desc)}" onclick="GameEngine.prepareBetrothalRite('${npc.id}','${rt.id}')">${done ? `${rt.step}. ${rt.name.split(" · ")[0]} (已禮成)` : `${rt.step}. ${rt.name} (${rt.cost}兩 · ${rt.stamina}體力)`}</button>`;
            }).join("")}
          </div>
        </div>
      ` : ""}

      ${!isTaboo && !pureLockedOther && !rsNpc.isHostileBandit && !isBloodEnemyD && !isFriendOnly && !npc.isSpouse && !npc.isSideConsort && !GameEngine.isHeadPureLoveLocked(st) ? `
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(216,133,172,0.48); background:rgba(165,56,102,0.08);">
          <h4>納側三禮 · 禮聘側君過門儀制（進度 ${sideRites.length} / 3${sideRiteAffDisc > 0 ? ` · 納側門檻 -${sideRiteAffDisc}` : ""}${sideRiteSilverCredit > 0 ? ` · 聘禮折抵 ${sideRiteSilverCredit}兩` : ""}${hasFullSideRites ? " · 青廬敬茶盛儀已備" : ""} · 合條件自動觸發）</h4>
          <p style="margin:0 0 8px; font-size:13.2px; color:var(--text-sub);">迎納側君亦講世家禮數，可依古禮循序行「遞送側帖 → 彩緞納徵 → 青廬敬茶」（友誼≥30、愛戀≥30；已有正室時合條件即自動觸發籌禮事件）。三禮俱全過門即享「青廬納側 · 敬茶過門盛儀」，更令正室滿意和睦！</p>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${SIDE_CONSORT_RITES.map(rt => {
              const done = sideRites.includes(rt.id);
              const prevDone = !rt.reqRite || sideRites.includes(rt.reqRite);
              const canDo = !interactLocked && !done && prevDone && npc.affinity >= 30 && (npc.romance || 0) >= 30;
              return `<button class="btn btn-sm ${done ? "btn-jade active" : (canDo ? "btn-plum" : "")}" ${!canDo ? "disabled" : ""} title="${esc(rt.desc)}" onclick="GameEngine.prepareSideConsortRite('${npc.id}','${rt.id}')">${done ? `${rt.step}. ${rt.name.split(" · ")[0]} (已禮成)` : `${rt.step}. ${rt.name} (${rt.cost}兩 · ${rt.stamina}體力)`}</button>`;
            }).join("")}
          </div>
        </div>
      ` : ""}

      <div class="sub-card" style="margin-bottom:14px;">
        <h4>情感互動與世家聯姻 ${isTakenOther ? `<span class="pill pill-gold">已與「${esc(extPartner.partnerName)}」${esc(extPartner.label)} · 止乎摯友清交</span>` : (isFriendOnly ? '<span class="pill pill-cyan">純友情路線 · 專增友誼不論婚嫁</span>' : "")}${!isFriendOnly && st.matchmakerDiscount ? '<span class="pill pill-plum">媒官紅線七折生效中</span>' : ""}${!isFriendOnly && tierDisc > 0 ? '<span class="pill pill-gold">名門聯姻門檻 -8</span>' : ""}${!isFriendOnly && cleanRepDisc > 0 ? '<span class="pill pill-jade">清譽卓著門檻 -5</span>' : ""}${!isFriendOnly && riteAffDisc > 0 ? `<span class="pill pill-gold">六禮籌婚門檻 -${riteAffDisc}</span>` : ""}${!isFriendOnly && sideRiteAffDisc > 0 ? `<span class="pill pill-plum">納側三禮門檻 -${sideRiteAffDisc}</span>` : ""}${npc.isSwornBrother && !pureLockedOther && !isFriendOnly ? '<span class="pill pill-cyan">金蘭知心 · 成親門檻 -5</span>' : ""}${rsNpc.isHostileBandit ? '<span class="pill pill-crimson">血仇未雪 · 須平寨雪仇或好感85化敵後方可論情緣與切磋</span>' : ""}${isTaboo ? `<span class="pill pill-crimson">${npc.marriedToChildId ? "族姻親家 · 守禮不可逾矩" : "先代長輩 · 敬重不可逾禮"}</span>` : (pureLockedOther ? '<span class="pill pill-plum">純愛專情誓約 · 既已迎立正室，唯以友誼／金蘭／門客相待</span>' : "")}</h4>
        ${!isFriendOnly && chBanner ? `<div style="margin-bottom:10px; padding:9px 12px; border-radius:8px; font-size:13.8px; line-height:1.6; ${chBanner.status === "pure" ? "background:rgba(79,168,130,0.14); border:1px solid rgba(79,168,130,0.45); color:#c9f5df;" : (chBanner.status === "premarital_same" ? "background:rgba(185,68,118,0.16); border:1px solid rgba(216,133,172,0.5); color:#ffd8ea;" : "background:rgba(210,85,95,0.16); border:1px solid rgba(210,85,95,0.55); color:#ffd2d6;")}"><strong>婚嫁受方處子禮法 · ${esc(chBanner.shortTag)}：</strong>${esc(chBanner.detail)}</div>` : ""}
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-sm ${npc.followed ? "active" : (stratumLocked ? "" : "btn-primary")}" ${stratumLocked && !npc.followed ? "disabled" : ""} onclick="GameEngine.toggleFollowNpc('${npc.id}')">${npc.followed ? "取消關注" : (npc.met ? "加入關注" : (stratumLocked ? `門第未及 (需${esc(accD.reqStratum.title)})` : "投帖結識並關注"))}</button>
          <button class="btn btn-sm" ${interactLocked || isBloodEnemyD || npc.visitedThisMonth ? "disabled" : ""} onclick="GameEngine.visitNpc('${npc.id}')">${isBloodEnemyD ? "血仇宿敵 · 絕無拜會" : (isCaptiveOrJailed ? (npc.abductedByNpcId ? "遭擄中 · 請先營救" : "冤獄中 · 請先洗冤") : (isFriendOnly ? (samePref ? "知交拜訪 (同郡+25% · 專增友誼)" : "跨郡知交拜訪 (專增友誼)") : (samePref ? "登門拜訪 (同郡+25%)" : "跨郡傳帖拜訪")))}</button>
          ${curFestDetail && !isTaboo && !rsNpc.isHostileBandit && !isBloodEnemyD ? `<button class="btn btn-sm btn-plum" ${interactLocked || festInviteDoneDetail ? "disabled" : ""} onclick="GameUI.openFestivalInviteModal('${npc.id}')">${festInviteDoneDetail ? `本月已邀人過${esc(curFestDetail.name)}` : (isTakenOther ? `邀共度${esc(curFestDetail.name)} (摯友同遊)` : `邀共度${esc(curFestDetail.name)} (可把酒)`)}</button>` : ""}
          ${!isTaboo && !rsNpc.isHostileBandit && !isBloodEnemyD && !isMarriedPartner ? `
            <button class="btn btn-sm" ${interactLocked ? "disabled" : ""} onclick="GameEngine.setPersonalAction('bond', '${npc.id}', 'friendship'); GameUI.closeModal();">設為日常知交（專行友情）</button>
          ` : ""}
          ${!isTaboo && !pureLockedOther && !rsNpc.isHostileBandit && !isBloodEnemyD && !isFriendOnly ? `
            <button class="btn btn-sm" ${interactLocked ? "disabled" : ""} onclick="GameEngine.setPersonalAction('bond', '${npc.id}', 'romance'); GameUI.closeModal();">${isMarriedPartner ? "設為朝夕相伴對象" : "設為增進愛戀對象"}</button>
            <button class="btn btn-sm btn-gold" ${interactLocked || (st.resources.affectionPts || 0) < 9 ? "disabled" : ""} onclick="GameEngine.sendAffection('${npc.id}')">傾心傳情 (-9情意 · 愛戀+7·友誼+4)</button>
            <button class="btn btn-sm btn-plum" ${interactLocked ? "disabled" : ""} onclick="GameUI.openIntimacyModal('${npc.id}')">紅燭暖閣 · 歡好纏綿 (需愛戀25)</button>
            ${!npc.isSpouse && !hasMainSpouse ? `<button class="btn btn-sm btn-primary" ${interactLocked ? "disabled" : ""} onclick="GameEngine.proposeMarriage('${npc.id}', true)">${isPromotingSide ? `深情扶正為正室 (愛戀${mainReqRom}·友誼${mainReqFriend} · ${mainCost}兩)` : (npc.isSwornBrother ? `金蘭定白首 · 提親立為正室 (愛戀${mainReqRom}·友誼${mainReqFriend} · ${mainCost}兩)` : `提親立為正室 (愛戀${mainReqRom}·友誼${mainReqFriend} · ${mainCost}兩)`)}</button>` : ""}
            ${!npc.isSpouse && !npc.isSideConsort && !GameEngine.isHeadPureLoveLocked(st) ? `<button class="btn btn-sm btn-plum" ${interactLocked ? "disabled" : ""} onclick="GameEngine.proposeMarriage('${npc.id}', false)">${npc.isSwornBrother ? "金蘭定情 · 納為側君" : "納為側君"} (愛戀${sideReqRom}·友誼${sideReqFriend} · ${sideCost}兩)</button>` : ""}
          ` : ""}
          ${isMarriedPartner && !isTaboo ? (() => {
            const divPregBlock = !!(npc.pregnancy || (st.player.pregnancy && st.player.pregnancy.fatherId === npc.id));
            return `<button class="btn btn-sm btn-crimson" ${!npc.alive || playerCaptiveD || divPregBlock || isCaptiveOrJailed ? "disabled" : ""} onclick="GameEngine.divorcePartner('${npc.id}')">${isCaptiveOrJailed ? "身陷險境請先相救" : (playerCaptiveD ? "家主遭擄暫不可行" : (divPregBlock ? "孕期不宜和離" : "和平和離 · 賜還庚帖 (遣散銀 60兩)"))}</button>`;
          })() : ""}
          ${(() => {
            if (isTaboo || isBloodEnemyD || npc.isSpouse || npc.isSideConsort || npc.isSwornBrother) return "";
            const reqSwornAff = (npc.clanId === "clan_bandit" && !st.revenge.resolved) ? 85 : 65;
            const curSwornCnt = st.npcs.filter(n => n.alive && n.isSwornBrother).length;
            return `<button class="btn btn-sm btn-gold" ${interactLocked || curSwornCnt >= 3 || npc.affinity < reqSwornAff ? "disabled" : ""} onclick="GameEngine.swearBrotherhood('${npc.id}')">${curSwornCnt >= 3 ? "金蘭譜已滿 (3/3)" : `義結金蘭 · 異姓兄弟 (友誼${reqSwornAff} · 80兩)`}</button>`;
          })()}
          ${(() => {
            if (npc.isRetainer || isBloodEnemyD || npc.isSpouse || npc.isSideConsort || npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩") return "";
            const reqRetAff = (npc.clanId === "clan_bandit" && !st.revenge.resolved) ? 80 : 40;
            const slotHint = maxRetCnt === 0 ? "需先於產業購民居" : `席位${curRetCnt}/${maxRetCnt}`;
            return `<button class="btn btn-sm btn-jade" ${interactLocked ? "disabled" : ""} title="${maxRetCnt === 0 ? "請先至頂欄「產業 → 民居」購置城中民居（每處 +2 門客席位）" : `目前門客席位 ${curRetCnt}/${maxRetCnt}`}" onclick="GameEngine.recruitRetainer('${npc.id}')">招為家族門客 (友誼${reqRetAff} · 150兩 · ${slotHint})</button>`;
          })()}
          ${npc.pregnancy ? `<button class="btn btn-sm btn-jade" ${interactLocked || (st.inventory.items.med_fetus || 0) <= 0 ? "disabled" : ""} onclick="GameEngine.useItem('med_fetus', '${npc.id}')">贈紫蘇安胎飲 (${st.inventory.items.med_fetus || 0})</button>` : ""}
          <button class="btn btn-sm btn-crimson" ${interactLocked || isBloodEnemyD || npc.sparredThisMonth || rsNpc.isHostileBandit || st.player.pregnancy || npc.pregnancy || st.player.stamina < 8 ? "disabled" : ""} onclick="GameEngine.startDuel({mode:'spar', npcId:'${npc.id}', enemyName:'${esc(npc.name)}（切磋）', enemyPower:${Math.round(npc.stats.mar * 0.9 + 20)}})">${(rsNpc.isHostileBandit || isBloodEnemyD) ? "血仇大敵不可切磋" : (isCaptiveOrJailed ? "身陷險境不可切磋" : (st.player.pregnancy || npc.pregnancy ? "孕期不宜切磋" : (npc.sparredThisMonth ? "本月已切磋" : "以武切磋 (-8體力)")))}</button>
        </div>
      </div>

      <div class="sub-card">
        <h4>贈送禮品提升好感${isBloodEnemyD ? ` <span class="pill pill-crimson">血仇宿敵 · 絕不贈禮</span>` : (isCaptiveOrJailed ? ` <span class="pill pill-crimson">身陷險境 · 無法遞禮</span>` : (stratumLocked ? ` <span class="pill pill-crimson">門第未及 · 門房拒收</span>` : ""))}</h4>
        ${gifts.length
          ? `<div style="display:flex; gap:8px; flex-wrap:wrap;">${gifts.map(g => `<button class="btn btn-sm" ${interactLocked || isBloodEnemyD ? "disabled" : ""} onclick="GameEngine.useItem('${g.id}', '${npc.id}')">贈送 ${g.name} (×${st.inventory.items[g.id]} · 好感+${g.affinity})</button>`).join("")}</div>`
          : `<p style="margin:0;">行囊暫無可贈禮品，可向「貨郎／雜貨鋪老闆」平價購買艾草香囊，或至坊市購置折扇玉珮。</p>`
        }
      </div>
    `;
  }

  function renderHeroDetailBody(st) {
    const p = st.player;
    const vHero = GameEngine.getVirginitySummary(p);
    const heroCap = p.abductedByNpcId ? st.npcs.find(n => n.id === p.abductedByNpcId && n.alive) : null;
    const heroEscTried = p.captiveEscapeTriedMonth === (st.date.year * 12 + st.date.month);
    return `
      <div class="detail-split">
        <div style="text-align:center;">
          <img src="${getPlayerPortrait(p)}" alt="${esc(p.name)}" style="width:160px; height:210px; object-fit:cover; object-position:top center; background:#ffffff; border-radius:12px; border:2px solid var(--gold); cursor:pointer;" onclick="GameUI.openLightbox('${getPlayerPortrait(p)}')">
          <div style="margin-top:8px;"><button class="btn btn-sm btn-primary" onclick="GameUI.triggerCustomPortrait('player')">更換自訂頭像</button></div>
        </div>
        <div class="detail-split-info">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            <h3 style="margin:0; color:var(--gold-bright); font-size:22px;">${esc(p.name)}${p.courtesyName ? `（字${esc(p.courtesyName)}）` : ""} · ${esc(st.clanName)}第 ${st.generation} 代家主（異瞳大美人）</h3>
            <span class="pill ${vHero.pillClass}">${esc(vHero.label)}</span>
            ${GameEngine.isHeadPureLoveLocked(st) ? `<span class="pill pill-plum">純愛專情（一生一雙人）</span>` : ""}
            ${p.abductedByNpcId ? `<span class="pill pill-crimson">${p.captiveIndefinite ? "禁臠囚禁 · 須滅敵救主" : "禁臠囚禁中"}</span>` : ""}
            <span class="pill ${(p.gauges.lust || 0) >= 65 ? "pill-plum" : ""}">春心 ${Math.round(p.gauges.lust || 0)}${(p.gauges.lust || 0) >= 65 ? " · 情動欲燃" : ""}</span>
          </div>
          ${p.abductedByNpcId ? `
            <div style="margin-bottom:10px; padding:9px 12px; border-radius:8px; background:rgba(198,62,78,0.20); border:1px solid rgba(226,95,112,0.70); color:#ffd8dd; font-size:13.2px;">
              <div style="font-weight:700; color:#ff9aa6; margin-bottom:4px;">家主遭擄 · 淪為「${esc(heroCap ? heroCap.name : "惡徒")}」禁臠玩物（已囚 ${Math.max(1, p.captiveMonths || 1)} 月）</div>
              <div style="margin-bottom:7px;">${p.captiveIndefinite ? "重鎖死守，無法獨自逃出，須密令族眾徹底滅殺對方始得脫困！" : `約 ${Math.max(1, p.captiveEscapeMonths || 1)} 月後或可趁隙自行逃出，亦可趁夜撬鎖逃脫或密令族眾直接滅殺對方！`}</div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                ${!p.captiveIndefinite ? `<button class="btn btn-sm btn-gold" ${p.stamina < 7 || heroEscTried || st.pendingEvent || st.activeDuel ? "disabled" : ""} onclick="GameEngine.attemptPlayerCaptiveEscape()">${heroEscTried ? "本月已試圖逃脫" : "趁夜撬鎖伺機逃脫 (-7體力)"}</button>` : ""}
                ${heroCap ? `<button class="btn btn-sm btn-crimson" ${st.pendingEvent || st.activeDuel ? "disabled" : ""} onclick="GameEngine.eliminateCaptor('${heroCap.id}','assault')">密令族兵圍剿滅殺「${esc(heroCap.name)}」救主</button>` : ""}
                ${heroCap ? `<button class="btn btn-sm btn-plum" ${st.pendingEvent || st.activeDuel ? "disabled" : ""} onclick="GameEngine.eliminateCaptor('${heroCap.id}','assassin')">密令暗衛潛殺「${esc(heroCap.name)}」救主</button>` : ""}
                ${heroCap ? `<button class="btn btn-sm" onclick="GameUI.openNpcDetail('${heroCap.id}')">檢視擄主</button>` : ""}
              </div>
            </div>
          ` : ""}
          <p style="margin:0 0 10px; color:var(--text-sub); font-size:14.5px;">攻受定位：${p.role} ｜ 年齡：${p.age} 歲 ｜ 生辰：${p.birthMonth}月${p.birthDay}日 ｜ 裝備兵器：${p.equippedWeapon ? ITEM_CATALOG.find(i => i.id === p.equippedWeapon)?.name : "無"} ｜ 坐騎：${esc(p.horseName || (p.equippedHorse ? ITEM_CATALOG.find(i => i.id === p.equippedHorse)?.name : "無"))}</p>
          ${p.virginity?.firstNightDate ? `<p style="margin:0 0 10px; font-size:14px; color:var(--plum);">初夜印記：${esc(p.virginity.firstNightDate)}${p.virginity.firstTopWith ? ` · 初授元陽予 ${esc(p.virginity.firstTopWith)}` : ""}${p.virginity.firstBottomWith ? ` · 初破處子予 ${esc(p.virginity.firstBottomWith)}` : ""}</p>` : ""}
          ${(st.gambleAddiction || 0) > 0 ? `<div style="margin-bottom:10px;"><span class="pill pill-crimson">賭癮 ${st.gambleAddiction}%</span> <button class="btn btn-sm btn-jade" style="margin-left:6px;" ${!!p.abductedByNpcId || (st.mansion.ancestral_hall || 0) < 1 || st.player.stamina < 9 ? "disabled" : ""} onclick="GameEngine.cureGambleAddiction()">${p.abductedByNpcId ? "家主遭擄暫不可行" : "宗祠跪香戒賭 (-9體力 · -9%)"}</button></div>` : ""}
          ${(p.gauges.wanted || 0) > 0 ? `<div style="margin-bottom:10px;"><span class="pill pill-crimson">朝廷忌憚 ${Math.round(p.gauges.wanted)}</span> <span style="font-size:13px; color:var(--text-sub);">（≥50暫緩升官、≥60月遭彈劾；可藉清譽≥50自然消解，或託朝官消忌／暗探闢謠／清流清議／勤王捐輸化解）</span></div>` : ""}
          <div style="margin-bottom:10px; display:flex; gap:6px; flex-wrap:wrap; font-size:13px;">
            <span class="pill pill-cyan">朝堂派系：${esc((COURT_FACTIONS.find(f => f.id === (st.courtFaction || "fac_none")) || COURT_FACTIONS[0]).name.split(" · ")[0])}</span>
            <span class="pill ${GameEngine.resolveActiveBodyguard(st) ? "pill-crimson" : ""}">貼身親衛：${(() => { const abg = GameEngine.resolveActiveBodyguard(st); return abg ? esc(abg.name) : (st.bodyguard ? `${esc(st.bodyguard.name)}（暫離值）` : "未委任"); })()}</span>
            <span class="pill ${GameEngine.resolveActiveHouseholdKeeper(st) ? "pill-jade" : (st.householdKeeperId ? "pill-crimson" : "")}">掌理中饋：${(() => { const ak = GameEngine.resolveActiveHouseholdKeeper(st); if (ak) return `${esc(ak.name)}（省費20%）`; const rawK = st.householdKeeperId ? st.npcs.find(n => n.id === st.householdKeeperId) : null; return rawK ? `${esc(rawK.name)}（暫離值）` : "家主親理"; })()}</span>
            <span class="pill pill-gold">外郡別院：${(st.clanBranches || []).length}/4</span>
            <span class="pill pill-plum">傳世古玩：${(st.clanAntiques || []).length}/${CLAN_ANTIQUES.length}</span>
            <span class="pill pill-gold">朝廷御匾：${(st.clanPlaques || []).length}/${IMPERIAL_PLAQUES.length}</span>
            <span class="pill">延壽進補：${p.longevityDoses || 0}/2</span>
            <span class="pill pill-jade">金蘭義兄弟：${st.npcs.filter(n => n.alive && n.isSwornBrother).map(n => esc(n.name)).join("、") || "暫無"}</span>
          </div>
          <div class="grid-2">${["lit", "mar", "com", "art", "sch", "cha", "luc"].map(k => { const names = { lit: "文才", mar: "武藝", com: "商才", art: "藝才", sch: "計謀", cha: "魅力", luc: "幸運" }; return `<div class="stat-mini"><span>${names[k]}（${GameEngine.getAttributeTier(k, p.stats[k])}）</span><strong>${p.stats[k]}</strong></div>`; }).join("")}</div>
        </div>
      </div>
      ${(st.generation === 1 || p.age >= 18) ? (() => {
        const wearingOfficial = PROTAGONIST_OFFICIAL_PORTRAITS.some(op => op.src === p.portraitSrc) && !p.customPortrait;
        const baseCasualSrc = p.basePortraitSrc || FOUNDER_PORTRAITS[0].src;
        return `
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.45); background:rgba(24,20,16,0.82);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
            <h4 style="margin:0;">家主衣冠換裝 · 五階官武爵專屬異瞳華服（當前品爵：${p.retiredOfficial ? `${esc(p.retiredOfficial.honorTitle)} · 原${esc(p.retiredOfficial.pin)} ${esc(p.retiredOfficial.title)}` : `${OFFICIAL_RANKS[p.officialRank || 0]?.pin} ${OFFICIAL_RANKS[p.officialRank || 0]?.title}`}${(p.nobilityRank || 0) > 0 ? ` · ${NOBILITY_TITLES[p.nobilityRank]?.title}` : ""}${st.isRoyalKin ? " · 御封皇親" : ""}）</h4>
            ${wearingOfficial ? `<button class="btn btn-sm btn-plum" onclick="GameEngine.switchPlayerPortrait('${esc(baseCasualSrc)}')">換回原貌常服</button>` : ""}
          </div>
          <p style="margin:0 0 10px; font-size:13.5px; color:var(--text-sub);">主角入仕升遷達正九品（縣令）、正六品（郡守）、從四品（宰相），或武試進士／開國子／軍功滿二百五（驃騎戎裝），或受封忠武侯以上／獲冊封皇親／官至從一品（王公蟒袍），將依序解鎖五套專屬異瞳華服立繪，已換穿官服時可隨時換回原貌常服。</p>
          <div style="font-size:13.5px; color:var(--gold-bright); font-weight:700; margin-bottom:6px;">朝堂文武官服與王公蟒袍異瞳立繪（五階品爵解鎖）：</div>
          <div class="ui-grid-5">
            ${PROTAGONIST_OFFICIAL_PORTRAITS.map(op => {
              const unlocked = GameEngine.isOfficialPortraitUnlocked(p, op, st);
              const isCur = p.portraitSrc === op.src && !p.customPortrait;
              const reqObj = typeof op.minRank === "number" ? OFFICIAL_RANKS[op.minRank] : null;
              const lockText = op.id === "off_general"
                ? "需武進士／子爵／軍功二百五"
                : (op.minNobility ? "需忠武侯／皇親／從一品" : `需 ${reqObj ? `${reqObj.pin} ${reqObj.title}` : `官階${op.minRank}`}`);
              return `
                <div style="text-align:center; padding:7px; border-radius:9px; border:1px solid ${isCur ? "var(--gold-bright)" : (unlocked ? "rgba(79,168,130,0.48)" : "rgba(255,255,255,0.12)")}; background:${isCur ? "rgba(229,193,123,0.14)" : "rgba(10,12,18,0.55)"}; opacity:${unlocked ? 1 : 0.52};">
                  <img src="${op.src}" alt="${esc(op.name)}" style="width:100%; aspect-ratio:3/4; object-fit:cover; object-position:top center; background:#fff; border-radius:7px; cursor:pointer;" onclick="GameUI.openLightbox('${op.src}')">
                  <div style="font-size:12.5px; font-weight:700; color:${isCur ? "var(--gold-bright)" : "var(--text-main)"}; margin-top:6px;">${esc(op.name)}</div>
                  <div style="font-size:11px; color:var(--text-sub); margin-bottom:6px;">${esc(op.subtitle)}</div>
                  <button class="btn btn-sm ${isCur ? "btn-gold active" : (unlocked ? "btn-primary" : "")}" ${!unlocked || isCur ? "disabled" : ""} onclick="GameEngine.switchPlayerPortrait('${op.src}')">${isCur ? "當前著裝" : (unlocked ? "換穿華服" : lockText)}</button>
                </div>
              `;
            }).join("")}
          </div>
        </div>
        `;
      })() : ""}
      <div class="trait-bundle-grid">
        <div class="bundle-box box-skill"><h4><span>才能（專長）</span></h4>${(p.skills || []).map(t => `<div class="bundle-item"><span class="pill pill-jade">${esc(t)}</span><p>${esc(TALENT_SKILLS[t]?.desc || "")}</p></div>`).join("") || "<p>無</p>"}</div>
        <div class="bundle-box box-gift"><h4><span>天賦（命格）</span></h4>${(p.gifts || []).map(t => `<div class="bundle-item"><span class="pill pill-gold">${esc(t)}</span><p>${esc(INNATE_GIFTS[t]?.desc || "")}</p></div>`).join("") || "<p>無</p>"}</div>
        <div class="bundle-box box-flaw"><h4><span>缺陷（掣肘）</span></h4>${(p.flaws || []).map(t => `<div class="bundle-item"><span class="pill pill-crimson">${esc(t)}</span><p>${esc(INNATE_FLAWS[t]?.desc || "")}</p></div>`).join("") || "<p>無</p>"}</div>
      </div>
    `;
  }

  function renderIntimacyModalBody(st, npc) {
    if (!npc) return "";
    const cfg = uiState.intimacyConfig;
    const p = st.player;

    if (cfg.lastResult) {
      const res = cfg.lastResult;
      const resultBadge = res.conceived
        ? `喜結珠胎 · ${res.receiverName}受孕！`
        : (res.receiverPregnant ? "孕期溫存 · 輕憐蜜愛" : (res.receiverOverAge ? "逾適孕齡 · 溫存相伴" : `被內射受孕判定 ${Math.round(res.pregChance * 100)}%`));
      return `
        <div class="cg-banner"><img src="${res.story.cg}" alt="暖閣纏綿"><div class="cg-caption"><span>${esc(res.story.title)}</span><span>${resultBadge}</span></div></div>
        ${res.firstNight ? `<div style="padding:11px 15px; border-radius:9px; background:rgba(229,193,123,0.18); border:1px solid var(--gold); color:#fae5b8; margin-bottom:12px; font-weight:700; font-size:15px;">初夜落紅締結！此番元陽與處子初交已鐫刻為永恆羈絆（愛戀與友誼額外加深 · 默契提升）！</div>` : ""}
        ${res.virginWeddingUnlocked ? `<div style="padding:11px 15px; border-radius:9px; background:rgba(79,168,130,0.22); border:1px solid #4fa882; color:#d2fae5; margin-bottom:12px; font-weight:700; font-size:15px;">花燭落紅 · 完璧良緣達成！大婚後方初破受方冰清處子之身，滿座門閥交口稱譽（聲望 +7 · 清譽 +8 · 和睦 +7）！</div>` : ""}
        ${res.conceived ? `<div style="padding:12px 16px; border-radius:9px; background:rgba(185,68,118,0.28); border:1px solid var(--plum); color:#ffe0ed; margin-bottom:16px; font-weight:700; font-size:15.5px;">喜脈初結！${esc(res.receiverName)}在本次親密內射中成功懷孕！十月懷胎後將為${esc(st.clanName)}誕下新一代異瞳麟兒！</div>` : ""}
        <div class="story-prose">${res.story.paragraphs.map(pg => `<p>${esc(pg)}</p>`).join("")}</div>
        <div style="display:flex; justify-content:space-between; margin-top:18px;"><button class="btn btn-plum" onclick="GameUI.resetIntimacyResult()">再續溫存</button><button class="btn btn-primary" onclick="GameUI.closeModal()">擁眠歇息</button></div>
      `;
    }

    const canUseNpMode = !GameEngine.isHeadPureLoveLocked(st);
    const npCandidates = canUseNpMode ? GameEngine.getNpIntimacyCandidates(st) : [];
    const isNp = !!(canUseNpMode && cfg.npMode);
    const modeSwitchBar = canUseNpMode ? `
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px; padding:8px 10px; border-radius:9px; background:rgba(185,68,118,0.12); border:1px solid rgba(216,133,172,0.34); align-items:center; justify-content:space-between;">
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-sm ${!isNp ? "btn-plum active" : ""}" onclick="GameUI.setIntimacyField('npMode', false)">雙人獨處（1v1）</button>
          <button class="btn btn-sm ${isNp ? "btn-gold active" : ""}" ${npCandidates.length < 2 ? "disabled" : ""} onclick="GameUI.setIntimacyField('npMode', true)">多人同衾（NP · 3P／4P${npCandidates.length >= 2 ? ` · ${npCandidates.length}人可選` : " · 需2位以上伴侶"}）</button>
        </div>
        <span style="font-size:12px; color:var(--text-sub);">${isNp ? "擇 2–3 位和睦伴侶共赴紅帳（耗 9 體力）" : "與單一伴侶暖閣溫存"}</span>
      </div>
    ` : "";

    if (isNp) {
      const selIds = Array.isArray(cfg.npIds) ? cfg.npIds.filter(id => npCandidates.some(x => x.id === id)) : [npc.id];
      const selPartners = selIds.map(id => npCandidates.find(x => x.id === id)).filter(Boolean);
      const shareableConsortsNp = selPartners.filter(n => (n.isSpouse || n.isSideConsort) && (n.role === "受" || n.role === "互攻"));
      const canShareConsortNp = selPartners.length >= 2 && shareableConsortsNp.length >= 1;
      const defaultRoleForm = p.role === "攻" ? "all_top" : (p.role === "受" ? "all_bottom" : "versatile");
      const effForm = (cfg.npFormation === "share_consort" && canShareConsortNp)
        ? "share_consort"
        : (p.role === "攻" ? "all_top" : (p.role === "受" ? "all_bottom" : (["all_top", "all_bottom", "versatile"].includes(cfg.npFormation) ? cfg.npFormation : "versatile")));
      const allSp = selPartners.length >= 2 && selPartners.every(n => n.isSpouse || n.isSideConsort);
      const shareLeadConsort = canShareConsortNp ? (shareableConsortsNp.find(n => n.role === "受") || shareableConsortsNp[0]) : null;
      const shareOtherTops = shareLeadConsort ? selPartners.filter(n => n.id !== shareLeadConsort.id) : [];
      const playerIsBottomNp = effForm === "all_bottom" || effForm === "versatile" || (effForm === "share_consort" && p.role === "受");
      const bottomPartnersNp = effForm === "share_consort"
        ? (shareLeadConsort ? [shareLeadConsort] : [])
        : (effForm === "all_top" ? selPartners : (effForm === "versatile" ? selPartners.filter((n, idx) => n.role === "受" || (n.role === "互攻" && idx > 0)) : []));
      const receiversNp = [...(playerIsBottomNp ? [p] : []), ...(effForm === "share_consort" ? bottomPartnersNp : (effForm === "all_top" ? selPartners : (effForm === "versatile" ? (bottomPartnersNp.length ? bottomPartnersNp : selPartners.slice(1, 2)) : [])))];
      const anyPregNp = receiversNp.some(r => !!r.pregnancy);
      const anyCanConcNp = receiversNp.some(r => !r.pregnancy && r.age <= 55);
      const rivalPairWarn = (() => {
        for (let i = 0; i < selPartners.length; i++) {
          for (let j = i + 1; j < selPartners.length; j++) {
            if ((selPartners[i].rivalNpcIds || []).includes(selPartners[j].id) || (selPartners[j].rivalNpcIds || []).includes(selPartners[i].id)) {
              return `「${selPartners[i].name}」與「${selPartners[j].name}」乃宿敵，不可同入一帳！`;
            }
            if (GameEngine.isBiologicalKinPair(selPartners[i], selPartners[j])) {
              return `「${selPartners[i].name}」與「${selPartners[j].name}」乃直系骨肉或同胞血親，不可同入一帳！`;
            }
          }
        }
        return "";
      })();
      const lowRomList = selPartners.filter(n => (n.romance || 0) < ((n.isSpouse || n.isSideConsort) ? 25 : 35));
      const formDesc = effForm === "share_consort" && shareLeadConsort
        ? `家主「${esc(p.name)}」親許同席「${shareOtherTops.map(x => esc(x.name)).join("、")}」進入並內射${shareLeadConsort.isSpouse ? "正室" : "側君"}「${esc(shareLeadConsort.name)}」（受孕將忠實記載生父血脈並由家主親認入譜）`
        : (effForm === "all_top"
          ? `由家主「${esc(p.name)}」為攻，同寵 ${selPartners.map(x => esc(x.name)).join("、")}`
          : (effForm === "all_bottom"
            ? `由 ${selPartners.map(x => esc(x.name)).join("、")} 輪番為攻，共寵家主「${esc(p.name)}」`
            : `家主「${esc(p.name)}」互攻前後同歡，與 ${selPartners.map(x => esc(x.name)).join("、")} 交融承歡`));

      return `
        ${modeSwitchBar}
        <div class="cg-banner"><img src="${cfg.sceneKey === "spring" ? CG_BANNERS.spring : (cfg.sceneKey === "study_desk" ? CG_BANNERS.study : (cfg.sceneKey === "pavilion_rain" ? CG_BANNERS.secret_pavilion : (cfg.sceneKey === "wedding" && allSp ? CG_BANNERS.wedding_banquet : CG_BANNERS.np_chamber)))}" alt="紅帳多人同衾"><div class="cg-caption"><span>多人同衾（NP）· 已選 ${selPartners.length}/3 位伴侶（共 ${selPartners.length + 1} 人 · 體力需 9）</span><span>3000+ 字完整交融過程 · 含共寵內射與受孕判定</span></div></div>
        ${rivalPairWarn ? `<div style="padding:9px 13px; border-radius:8px; background:rgba(210,85,95,0.2); border:1px solid var(--crimson); color:#ffd2d6; margin-bottom:10px; font-size:13.5px;"><strong>同帳衝突：</strong>${esc(rivalPairWarn)}</div>` : ""}
        ${lowRomList.length ? `<div style="padding:9px 13px; border-radius:8px; background:rgba(185,68,118,0.18); border:1px solid var(--plum); color:#ffe0ed; margin-bottom:10px; font-size:13.5px;"><strong>愛戀門檻提醒：</strong>${lowRomList.map(x => `${esc(x.name)}(${x.romance || 0})`).join("、")} 尚未達多人同衾愛戀門檻（正側室≥25、未婚知己≥35），請先增進愛戀或勾選「合歡醉春散」。</div>` : ""}
        <div class="sub-card" style="margin-bottom:12px;">
          <h4>一、擇定同衾伴侶（請選 2 至 3 位，已選 ${selPartners.length} 位）</h4>
          <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(175px, 1fr)); gap:8px; max-height:210px; overflow-y:auto; padding-right:2px;">
            ${npCandidates.map(cn => {
              const picked = selIds.includes(cn.id);
              const isRivalOfSel = !picked && selPartners.some(sp => (sp.rivalNpcIds || []).includes(cn.id) || (cn.rivalNpcIds || []).includes(sp.id));
              const isKinOfSel = !picked && selPartners.some(sp => GameEngine.isBiologicalKinPair(sp, cn));
              const isBlockedSel = isRivalOfSel || isKinOfSel;
              return `
                <button type="button" class="btn btn-sm ${picked ? "btn-plum active" : ""}" style="display:flex; align-items:center; gap:7px; text-align:left; padding:6px 8px; white-space:normal; ${isBlockedSel ? "opacity:0.52;" : ""}" ${(!picked && selIds.length >= 3) || isBlockedSel ? "disabled" : ""} onclick="GameUI.toggleNpPartner('${cn.id}')">
                  <img src="${getNpcPortrait(cn)}" alt="${esc(cn.name)}" style="width:32px; height:32px; border-radius:50%; object-fit:cover; object-position:top center; flex-shrink:0;">
                  <span style="min-width:0; line-height:1.3; font-size:12.5px;">
                    <strong>${esc(cn.name)}</strong> ${picked ? "（已選）" : ""}<br>
                    <span style="opacity:0.85; font-size:11.5px;">${esc(cn.relation)} · ${cn.role} · 愛戀${cn.romance || 0}${cn.pregnancy ? " · 有孕" : ""}${isRivalOfSel ? " · 宿敵" : (isKinOfSel ? " · 血親" : "")}</span>
                  </span>
                </button>
              `;
            }).join("")}
          </div>
        </div>
        <div class="sub-card" style="margin-bottom:12px;">
          <h4>二、本回多人攻受方位與受孕預覽</h4>
          ${p.role === "互攻" ? `
            <div style="display:flex; gap:8px; margin-bottom:9px; flex-wrap:wrap;">
              <button class="btn btn-sm ${effForm === "all_top" ? "btn-plum active" : ""}" onclick="GameUI.setIntimacyField('npFormation','all_top')">家主當攻（一攻御多受）</button>
              <button class="btn btn-sm ${effForm === "all_bottom" ? "btn-plum active" : ""}" onclick="GameUI.setIntimacyField('npFormation','all_bottom')">家主當受（多攻寵一受）</button>
              <button class="btn btn-sm ${effForm === "versatile" ? "btn-gold active" : ""}" onclick="GameUI.setIntimacyField('npFormation','versatile')">前後互融（家主互攻同歡）</button>
              ${canShareConsortNp ? `<button class="btn btn-sm ${effForm === "share_consort" ? "btn-crimson active" : ""}" onclick="GameUI.setIntimacyField('npFormation','share_consort')">共寵內室（容許他伴內射正／側室）</button>` : ""}
            </div>
          ` : `
            <div style="display:flex; gap:8px; margin-bottom:9px; flex-wrap:wrap; align-items:center;">
              <button class="btn btn-sm ${effForm === defaultRoleForm ? "btn-plum active" : ""}" onclick="GameUI.setIntimacyField('npFormation','${defaultRoleForm}')">本位同歡（${p.role === "攻" ? "一攻御多受" : "多攻寵一受"}）</button>
              ${canShareConsortNp ? `<button class="btn btn-sm ${effForm === "share_consort" ? "btn-crimson active" : ""}" onclick="GameUI.setIntimacyField('npFormation','share_consort')">共寵內室（容許他伴內射正／側室）</button>` : `<span style="font-size:12.5px; color:var(--text-sub);">（擇定受方或互攻之正側室後可啟用「共寵內室 · 容許他伴內射」）</span>`}
            </div>
          `}
          <div style="font-size:13.5px; color:#f8c4d8;">${formDesc}。${anyPregNp ? "（帳內已有有孕之人，將自動溫柔護胎且忌燃催情香。）" : (anyCanConcNp ? `被內射方可觸發受孕判定（基礎 ${Math.round(st.settings.pregnancyRate * 100)}%${(effForm === "all_bottom" || effForm === "share_consort") && selPartners.length > 1 ? " + 多攻疊加" : ""}）。` : "被內射方已逾適孕之齡，本回純享溫存。")}</div>
        </div>
        <div class="grid-2" style="margin-bottom:12px;">
          <div class="sub-card"><h4>三、選擇場景氛圍</h4><select onchange="GameUI.setIntimacyField('sceneKey', this.value)" style="width:100%; background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:9px; border-radius:7px; font-size:14px;"><option value="chamber" ${cfg.sceneKey === "chamber" || (cfg.sceneKey === "wedding" && !allSp) ? "selected" : ""}>紅燭暖閣 · 多人同衾</option><option value="spring" ${cfg.sceneKey === "spring" ? "selected" : ""}>霧鎖湯池 · 水月共浴</option><option value="drunk" ${cfg.sceneKey === "drunk" ? "selected" : ""}>醉酒微醺 · 放浪沉淪</option><option value="study_desk" ${cfg.sceneKey === "study_desk" ? "selected" : ""}>書齋暗香 · 案畔秘歡</option><option value="pavilion_rain" ${cfg.sceneKey === "pavilion_rain" ? "selected" : ""}>聽雨軒窗 · 共枕承歡</option>${allSp ? `<option value="wedding" ${cfg.sceneKey === "wedding" ? "selected" : ""}>錦帳合歡 · 滿門同心</option>` : ""}</select></div>
          <div class="sub-card"><h4>四、紅塵秘器助興</h4><select onchange="GameUI.setIntimacyField('relicId', this.value)" style="width:100%; background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:9px; border-radius:7px; font-size:14px;"><option value="">不使用秘器（徒手相擁）</option>${st.inventory.relics.map(rid => { const it = ITEM_CATALOG.find(x => x.id === rid); if (!it) return ""; return `<option value="${rid}" ${cfg.relicId === rid ? "selected" : ""}>${it.name}</option>`; }).join("")}</select></div>
        </div>
        <div class="sub-card" style="margin-bottom:16px;"><h4>五、輔助良藥</h4><div style="display:flex; gap:16px; flex-wrap:wrap; font-size:14px;"><label style="display:flex; align-items:center; gap:7px; cursor:pointer; ${!anyCanConcNp ? "opacity:0.55;" : ""}"><input type="checkbox" ${!anyCanConcNp || (st.inventory.items.med_fertility || 0) < 1 ? "disabled" : ""} ${cfg.useFertility && anyCanConcNp ? "checked" : ""} onchange="GameUI.setIntimacyField('useFertility', this.checked)"><span>服「麒麟送子湯」（庫存 ${st.inventory.items.med_fertility || 0} · 受孕 +25%）</span></label><label style="display:flex; align-items:center; gap:7px; cursor:pointer; ${!anyCanConcNp ? "opacity:0.55;" : ""}"><input type="checkbox" ${!anyCanConcNp || (st.inventory.items.med_contraceptive || 0) < 1 ? "disabled" : ""} ${cfg.useContraceptive && anyCanConcNp ? "checked" : ""} onchange="GameUI.setIntimacyField('useContraceptive', this.checked)"><span>服「玉露避子湯」（庫存 ${st.inventory.items.med_contraceptive || 0} · 受孕降至 0%）</span></label><label style="display:flex; align-items:center; gap:7px; cursor:pointer; ${anyPregNp ? "opacity:0.55;" : ""}"><input type="checkbox" ${anyPregNp || (st.inventory.items.med_aphrodisiac || 0) < 1 ? "disabled" : ""} ${cfg.useAphrodisiac && !anyPregNp ? "checked" : ""} onchange="GameUI.setIntimacyField('useAphrodisiac', this.checked)"><span>燃「合歡醉春散」（庫存 ${st.inventory.items.med_aphrodisiac || 0}${anyPregNp ? " · 孕期禁用" : " · 破例忘情"}）</span></label></div></div>
        <div style="text-align:right;"><button class="btn btn-plum btn-lg" ${selPartners.length < 2 || !!rivalPairWarn || p.stamina < 9 ? "disabled" : ""} onclick="GameUI.confirmIntimacy()">燈燭搖紅 · ${selPartners.length >= 2 ? `${selPartners.length + 1}人共赴巫山` : "請至少擇 2 位伴侶"}</button></div>
      `;
    }

    const playerRole = p.role === "互攻" ? cfg.playerActsAs : p.role;
    const receiverObj = playerRole === "受" ? p : npc;
    const topObj = playerRole === "受" ? npc : p;
    const roleClash = (playerRole === "攻" && npc.role === "攻") || (playerRole === "受" && npc.role === "受");
    const topVirgin = topObj.virginity?.yuanyang;
    const botVirgin = receiverObj.virginity?.chuzi;
    const isQingguanLock = npc.occId === "occ_courtesan" && !npc.isSpouse && !npc.isSideConsort
      && ((playerRole === "攻" && npc.virginity?.chuzi) || (playerRole === "受" && npc.virginity?.yuanyang))
      && (npc.romance || 0) < 55;

    const alreadyPreg = !!receiverObj.pregnancy;
    const overAge = receiverObj.age > 55;
    const canConceive = !alreadyPreg && !overAge;
    const homePref = st.prefectures.find(pr => pr.id === st.homePrefId);
    const hasTaiyang = homePref && homePref.activeDecree === "dec_taiyang";
    const useContraActive = !!(cfg.useContraceptive && canConceive && (st.inventory.items.med_contraceptive || 0) > 0);
    let chance = useContraActive ? 0 : st.settings.pregnancyRate;
    if (!useContraActive) {
      if (GameEngine.hasTrait(receiverObj, "多子福澤")) chance += 0.05;
      if (hasTaiyang) chance += 0.03;
      if (cfg.useFertility && canConceive && (st.inventory.items.med_fertility || 0) > 0) chance += 0.25;
      chance = Math.min(0.85, Math.max(0, chance));
    }
    const pregPreviewLine = alreadyPreg
      ? `提示：被內射方「${esc(receiverObj.name)}」目前已懷有身孕，本回將進入「孕期輕憐溫存」專屬敘事（忌燃催情香、免服送子湯）。`
      : (overAge
        ? `提示：被內射方「${esc(receiverObj.name)}」年逾五十五歲已過適孕之齡，本回不觸發受孕（免服送子湯）。`
        : (useContraActive
          ? `已勾選服用「玉露避子湯」：被內射方「${esc(receiverObj.name)}」本次受孕機率降至 <strong>0%</strong>，可安心溫存防範婚前／外室受孕！`
          : `被內射方「${esc(receiverObj.name)}」本次受孕機率：<strong>${Math.round(chance * 100)}%</strong>（基礎 ${Math.round(st.settings.pregnancyRate * 100)}%${GameEngine.hasTrait(receiverObj, "多子福澤") ? " + 多子福澤 5%" : ""}${hasTaiyang ? " + 胎養令 3%" : ""}${cfg.useFertility ? " + 麒麟送子湯 25%" : ""}）`));

    return `
      ${modeSwitchBar}
      <div class="cg-banner"><img src="${cfg.sceneKey === "spring" ? CG_BANNERS.spring : (cfg.sceneKey === "study_desk" ? CG_BANNERS.study : (cfg.sceneKey === "pavilion_rain" ? CG_BANNERS.secret_pavilion : (cfg.sceneKey === "wedding" && (npc.isSpouse || npc.isSideConsort) ? CG_BANNERS.wedding_banquet : CG_BANNERS.chamber)))}" alt="紅燭暖閣"><div class="cg-caption"><span>與 ${esc(npc.name)} 共度良宵（愛戀 ${npc.romance || 0} · 友誼 ${npc.affinity} · 體力需 9）</span><span>全男孕育 · 被內射方基礎 ${Math.round(st.settings.pregnancyRate * 100)}%</span></div></div>
      ${(p.gauges.lust || 0) >= 65 ? `<div style="padding:10px 14px; border-radius:9px; background:rgba(185,68,118,0.22); border:1px solid var(--plum); color:#ffe0ed; margin-bottom:12px; font-size:14.5px;"><strong>春心暗動（情慾 ${Math.round(p.gauges.lust)} / 100）：</strong>積蓄多日的情潮正盛！本回歡好將觸發「春心銷魂倍增」加成（愛戀友誼 +15% · 默契 +10% · 情意額外 +2），事後自然舒緩。</div>` : ""}
      ${(topVirgin || botVirgin) ? `<div style="padding:10px 14px; border-radius:9px; background:rgba(79,168,130,0.16); border:1px solid rgba(79,168,130,0.45); color:#c9f5df; margin-bottom:12px; font-size:14.5px;"><strong>珍貴初夜預告：</strong>${topVirgin ? `攻方「${esc(topObj.name)}」尚守純粹元陽` : ""}${topVirgin && botVirgin ? "；" : ""}${botVirgin ? `受方「${esc(receiverObj.name)}」尚守冰清處子之身` : ""}。本回破身將觸發「初夜落紅」專屬劇情，額外獲愛戀與友誼大增、默契額外 +2（單回上限 +9），受孕先天胎象 +8！${botVirgin && !npc.isSpouse && !npc.isSideConsort ? "（世家禮法提醒：雙方尚未完婚，若於婚前破除受方處子之身，日後與眼前此人成婚仍享情深補禮，若另覓他人成婚則須承受門閥清議與提親門檻提高。）" : ""}</div>` : ""}
      ${roleClash ? `<div style="padding:10px 14px; border-radius:9px; background:rgba(210,85,95,0.18); border:1px solid var(--crimson); color:#ffd2d6; margin-bottom:12px; font-size:14px;"><strong>攻受本位提醒：</strong>你本回為「${playerRole}」，而 ${esc(npc.name)} 固定為「${npc.role}」。${(npc.romance || 0) >= 75 ? "因愛戀深重（愛戀≥75），對方願為你破例反轉！" : "須愛戀達 75 以上，或勾選「合歡醉春散」方可破例共度。"}</div>` : ""}
      ${isQingguanLock ? `<div style="padding:10px 14px; border-radius:9px; background:rgba(185,68,118,0.2); border:1px solid var(--plum); color:#ffe0ed; margin-bottom:12px; font-size:14px;"><strong>松竹館清倌處子：</strong>${esc(npc.name)} 賣藝不賣身、尚守清白處子初夜！請先雅約傳情令愛戀達 55 以上，或為其贖身迎入府中方可梳攏破身。</div>` : ""}
      <div class="sub-card" style="margin-bottom:12px;">
        <h4>一、本回攻受方位與受孕預覽</h4>
        ${p.role === "互攻" ? `<div style="display:flex; gap:10px; margin-bottom:10px; flex-wrap:wrap;"><button class="btn btn-sm ${cfg.playerActsAs === "攻" ? "btn-plum active" : ""}" onclick="GameUI.setIntimacyField('playerActsAs','攻')">由 ${esc(p.name)} 當攻（內射 ${esc(npc.name)}）</button><button class="btn btn-sm ${cfg.playerActsAs === "受" ? "btn-plum active" : ""}" onclick="GameUI.setIntimacyField('playerActsAs','受')">由 ${esc(p.name)} 當受（承受 ${esc(npc.name)} 內射）</button></div>` : `<p>你的固定定位為「${p.role}」：本回將由 <strong>${esc(topObj.name)}</strong> 為攻、<strong>${esc(receiverObj.name)}</strong> 為受承受內射。</p>`}
        <div style="font-size:14.5px; color:#f8c4d8;">${pregPreviewLine}</div>
      </div>
      <div class="grid-2" style="margin-bottom:12px;">
        <div class="sub-card"><h4>二、選擇場景氛圍</h4><select onchange="GameUI.setIntimacyField('sceneKey', this.value)" style="width:100%; background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:9px; border-radius:7px; font-size:14.5px;"><option value="chamber" ${cfg.sceneKey === "chamber" || (cfg.sceneKey === "wedding" && !npc.isSpouse && !npc.isSideConsort) ? "selected" : ""}>紅燭暖閣 · 帳底溫存</option><option value="spring" ${cfg.sceneKey === "spring" ? "selected" : ""}>霧鎖湯池 · 水月纏綿</option><option value="drunk" ${cfg.sceneKey === "drunk" ? "selected" : ""}>醉酒微醺 · 情難自禁</option><option value="study_desk" ${cfg.sceneKey === "study_desk" ? "selected" : ""}>書齋暗香 · 硯台壓腰</option><option value="pavilion_rain" ${cfg.sceneKey === "pavilion_rain" ? "selected" : ""}>聽雨軒窗 · 倚欄纏綿</option>${(npc.isSpouse || npc.isSideConsort) ? `<option value="wedding" ${cfg.sceneKey === "wedding" ? "selected" : ""}>花燭洞房 · 永結同心</option>` : ""}</select></div>
        <div class="sub-card"><h4>三、紅塵秘器助興</h4><select onchange="GameUI.setIntimacyField('relicId', this.value)" style="width:100%; background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:9px; border-radius:7px; font-size:14.5px;"><option value="">不使用秘器（徒手相擁）</option>${st.inventory.relics.map(rid => { const it = ITEM_CATALOG.find(x => x.id === rid); if (!it) return ""; return `<option value="${rid}" ${cfg.relicId === rid ? "selected" : ""}>${it.name}</option>`; }).join("")}</select></div>
      </div>
      <div class="sub-card" style="margin-bottom:16px;"><h4>四、輔助良藥</h4><div style="display:flex; gap:18px; flex-wrap:wrap; font-size:14.5px;"><label style="display:flex; align-items:center; gap:8px; cursor:pointer; ${!canConceive ? "opacity:0.55;" : ""}"><input type="checkbox" ${!canConceive || (st.inventory.items.med_fertility || 0) < 1 ? "disabled" : ""} ${cfg.useFertility && canConceive ? "checked" : ""} onchange="GameUI.setIntimacyField('useFertility', this.checked)"><span>服「麒麟送子湯」（庫存 ${st.inventory.items.med_fertility || 0}${!canConceive ? " · 已孕／逾齡免服" : " · 受孕率 +25%"}）</span></label><label style="display:flex; align-items:center; gap:8px; cursor:pointer; ${!canConceive ? "opacity:0.55;" : ""}"><input type="checkbox" ${!canConceive || (st.inventory.items.med_contraceptive || 0) < 1 ? "disabled" : ""} ${cfg.useContraceptive && canConceive ? "checked" : ""} onchange="GameUI.setIntimacyField('useContraceptive', this.checked)"><span>服「玉露避子湯」（庫存 ${st.inventory.items.med_contraceptive || 0}${!canConceive ? " · 已孕／逾齡免服" : " · 受孕率降至 0%"}）</span></label><label style="display:flex; align-items:center; gap:8px; cursor:pointer; ${alreadyPreg ? "opacity:0.55;" : ""}"><input type="checkbox" ${alreadyPreg || (st.inventory.items.med_aphrodisiac || 0) < 1 ? "disabled" : ""} ${cfg.useAphrodisiac && !alreadyPreg ? "checked" : ""} onchange="GameUI.setIntimacyField('useAphrodisiac', this.checked)"><span>燃「合歡醉春散」（庫存 ${st.inventory.items.med_aphrodisiac || 0}${alreadyPreg ? " · 孕期禁用安胎" : " · 觸發熾烈忘情劇情"}）</span></label></div></div>
      <div style="text-align:right;"><button class="btn btn-plum btn-lg" onclick="GameUI.confirmIntimacy()">燈燭搖紅 · 共赴巫山</button></div>
    `;
  }

  function setIntimacyField(k, v) {
    uiState.intimacyConfig[k] = v;
    if (k === "useContraceptive" && v) uiState.intimacyConfig.useFertility = false;
    if (k === "useFertility" && v) uiState.intimacyConfig.useContraceptive = false;
    if (k === "npMode" && v) {
      const st = GameEngine.getState();
      const cands = GameEngine.getNpIntimacyCandidates(st);
      const curIds = Array.isArray(uiState.intimacyConfig.npIds) ? uiState.intimacyConfig.npIds.filter(id => cands.some(x => x.id === id)) : [];
      if (!curIds.length && uiState.intimacyConfig.npcId && cands.some(x => x.id === uiState.intimacyConfig.npcId)) curIds.push(uiState.intimacyConfig.npcId);
      if (curIds.length < 2) {
        const firstObj = cands.find(x => x.id === curIds[0]) || null;
        const extra = cands.find(x => !curIds.includes(x.id) && (!firstObj || (!(firstObj.rivalNpcIds || []).includes(x.id) && !(x.rivalNpcIds || []).includes(firstObj.id) && !GameEngine.isBiologicalKinPair(firstObj, x))));
        if (extra) curIds.push(extra.id);
      }
      uiState.intimacyConfig.npIds = curIds.slice(0, 3);
      uiState.intimacyConfig.useAphrodisiac = false;
    }
    if (k === "npFormation") {
      uiState.intimacyConfig.useAphrodisiac = false;
    }
    if (k === "playerActsAs") {
      const st = GameEngine.getState();
      const npc = st?.npcs.find(n => n.id === uiState.intimacyConfig.npcId && n.alive);
      if (st && npc) {
        const rec = v === "受" ? st.player : npc;
        if (rec.pregnancy) { uiState.intimacyConfig.useAphrodisiac = false; uiState.intimacyConfig.useFertility = false; uiState.intimacyConfig.useContraceptive = false; }
        else if (rec.age > 55) { uiState.intimacyConfig.useFertility = false; uiState.intimacyConfig.useContraceptive = false; }
      }
    }
    renderActiveModal();
  }
  function toggleNpPartner(npcId) {
    const cfg = uiState.intimacyConfig;
    const list = Array.isArray(cfg.npIds) ? cfg.npIds.slice() : [];
    const idx = list.indexOf(npcId);
    if (idx >= 0) {
      if (list.length <= 1) return;
      list.splice(idx, 1);
    } else {
      if (list.length >= 3) return;
      const st = GameEngine.getState();
      const cand = st?.npcs.find(n => n.id === npcId && n.alive);
      if (cand && list.some(id => {
        const prev = st.npcs.find(n => n.id === id && n.alive);
        return prev && ((prev.rivalNpcIds || []).includes(cand.id) || (cand.rivalNpcIds || []).includes(prev.id) || GameEngine.isBiologicalKinPair(prev, cand));
      })) return;
      list.push(npcId);
    }
    cfg.npIds = list;
    cfg.useAphrodisiac = false;
    renderActiveModal();
  }
  function resetIntimacyResult() { uiState.intimacyConfig.lastResult = null; renderActiveModal(); }
  function confirmIntimacy() {
    const cfg = uiState.intimacyConfig;
    const res = cfg.npMode
      ? GameEngine.performNpIntimacy({
          npcIds: cfg.npIds,
          formation: cfg.npFormation,
          allowConsortShare: cfg.npFormation === "share_consort",
          sceneKey: cfg.sceneKey,
          relicId: cfg.relicId,
          useAphrodisiac: cfg.useAphrodisiac,
          useFertility: cfg.useFertility,
          useContraceptive: cfg.useContraceptive,
          deferAutoEvents: true
        })
      : GameEngine.performIntimacy({ ...cfg, deferAutoEvents: true });
    if (res) {
      uiState.intimacyConfig.lastResult = res;
      renderActiveModal();
    }
  }
  function setMonthlyRoomRole(roleVal) {
    uiState.monthlyRoomRole = roleVal || "auto";
    renderLeftColumn();
  }
  function triggerMonthlyRoom(scope) {
    const res = GameEngine.performMonthlyHouseholdIntimacy(scope, uiState.monthlyRoomRole, true);
    if (!res) return;
    uiState.intimacyConfig = {
      npcId: res.primaryNpcId,
      npMode: false,
      npIds: Array.isArray(res.partnerIds) ? res.partnerIds.slice() : [res.primaryNpcId],
      playerActsAs: res.playerActsAs,
      sceneKey: "wedding",
      relicId: "",
      useAphrodisiac: false,
      useFertility: false,
      useContraceptive: false,
      lastResult: res
    };
    openModal("intimacy", 0);
  }

  function renderLettersBody(st) {
    if (!st.letters.length) return `<div class="sub-card"><p>尚無往來書信。待你結識各地才俊，或有成年未婚族嗣、外派別房房主與在官子弟推進時日後，將會主動飛鴿傳書問候、稟報或自請議親。</p></div>`;
    const pCapNotice = st.player?.abductedByNpcId
      ? `<div class="sub-card" style="border-color:rgba(226,95,112,0.72); background:rgba(198,62,78,0.18); color:#ffd8dd; margin-bottom:10px; font-size:13.5px;"><strong>家主遭囚禁臠暗閣 · 暫無法飛鴿覆箋：</strong>待趁夜逃脫或密令族眾滅敵救主後，方可回覆下列書信。</div>`
      : "";
    return `${pCapNotice}<div class="choice-stack">${st.letters.map(l => {
      const isChild = !!l.isChildLetter;
      const isMatch = !!l.isMatchProposal;
      const chObj = isChild ? (st.children || []).find(c => c.id === l.childId) : null;
      const npcObj = !isChild ? (st.npcs || []).find(n => n.id === l.npcId) : null;
      const senderStatusPill = isChild
        ? (chObj && chObj.abductedByNpcId ? ` <span class="pill pill-crimson">${chObj.captivePlaything ? "禁臠待救" : "遭擄未歸"}</span>` : (chObj && !chObj.alive ? ` <span class="pill">已故</span>` : ""))
        : (!npcObj ? "" : (!npcObj.alive
          ? ` <span class="pill">故人已逝</span>`
          : (npcObj.abductedByNpcId
            ? ` <span class="pill pill-crimson">${npcObj.captivePlaything ? (npcObj.captiveIndefinite ? "禁臠 · 須滅敵" : "禁臠待隙") : "遭擄待救"}</span>`
            : ((npcObj.imprisonedMonths || 0) > 0
              ? ` <span class="pill pill-crimson">冤獄中</span>`
              : (GameEngine.isBloodFeudEnemy(npcObj) ? ` <span class="pill pill-crimson">血仇宿敵</span>` : "")))));
      const borderStyle = !l.replied
        ? (isMatch ? "border-color:var(--gold-bright); background:rgba(34,20,28,0.86);" : (isChild ? "border-color:var(--gold-bright); background:rgba(28,22,14,0.82);" : "border-color:var(--border-plum);"))
        : "opacity:0.75;";
      const nameHtml = isChild
        ? `<span class="inline-npc" onclick="GameUI.openModal('clan', 2)">${esc(l.npcName)}</span> <span class="pill pill-gold">${esc(l.senderTag || "外放族嗣家書")}</span>${isMatch ? ` <span class="pill pill-plum">良緣自薦 · ${esc(l.proposedClanName || "名門")}</span>` : ""}${senderStatusPill}`
        : `<span class="inline-npc" onclick="GameUI.openNpcDetail('${l.npcId}')">${esc(l.npcName)}</span>${senderStatusPill}`;
      return `<div class="sub-card" style="${borderStyle}"><div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:8px;"><h4 style="margin:0;">${nameHtml} · ${esc(l.subject)}</h4><span class="pill ${l.replied ? "" : (isChild ? "pill-gold" : "pill-plum")}">${l.replied ? "已回箋" : l.dateStr}</span></div><p style="color:var(--text-main); font-size:15px; line-height:1.8;">${esc(l.body)}</p>${!l.replied ? `<div style="display:flex; flex-direction:column; gap:8px; margin-top:10px;">${l.choices.map((c, idx) => `<button class="choice-card" style="padding:11px 14px;" ${st.player?.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.replyLetter('${l.id}', ${idx})"><div class="cc-title" style="font-size:15px;">${esc(c.label)}</div><div class="cc-meta">${esc(c.effectText)}</div></button>`).join("")}</div>` : ""}</div>`;
    }).join("")}</div>`;
  }

  function renderMapBody(st) {
    const sel = st.prefectures.find(p => p.id === uiState.mapSelectedPrefId) || st.prefectures[1];
    const localNpcs = st.npcs.filter(n => n.alive && n.prefId === sel.id).slice(0, 10);
    const drawn = new Set(); let linesSvg = "";
    st.prefectures.forEach(p => {
      p.neighbors.forEach(nid => {
        const key = [p.id, nid].sort().join("--"); if (drawn.has(key)) return; drawn.add(key);
        const nb = st.prefectures.find(x => x.id === nid);
        if (nb) linesSvg += `<line x1="${p.x}" y1="${p.y}" x2="${nb.x}" y2="${nb.y}" stroke="rgba(229,193,123,0.32)" stroke-width="1.8" stroke-dasharray="5 4"/>`;
      });
    });
    const branches = Array.isArray(st.clanBranches) ? st.clanBranches : [];
    const disPrefList = st.prefectures.filter(pr => !!pr.disaster);
    const nodesSvg = st.prefectures.map(p => {
      const isHere = p.id === st.currentPrefId; const isHome = p.id === st.homePrefId; const isSel = p.id === sel.id; const isBr = branches.includes(p.id);
      const isGar = p.id === st.garrisonPrefId;
      const disObj = p.disaster ? (PREFECTURE_DISASTERS.find(d => d.id === p.disaster.id) || PREFECTURE_DISASTERS[0]) : null;
      const fill = isHere ? "#e5c17b" : (disObj ? "#e68a3c" : (p.pacified ? "#4fa882" : "#c95863"));
      const tag = disObj ? `（${disObj.shortTag}）` : (isHere ? "（身在）" : (isGar ? "（駐軍）" : (isHome ? "（祖宅）" : (isBr ? "（別院）" : ""))));
      return `<g class="map-node" onclick="GameUI.selectMapPref('${p.id}')">${disObj ? `<circle cx="${p.x}" cy="${p.y}" r="18" fill="none" stroke="#f0944d" stroke-width="2.2" stroke-dasharray="4 2"/>` : ""}${isGar ? `<circle cx="${p.x}" cy="${p.y}" r="19" fill="none" stroke="#7cc6eb" stroke-width="2"/>` : ""}${isBr ? `<circle cx="${p.x}" cy="${p.y}" r="16" fill="none" stroke="#e5c17b" stroke-width="2"/>` : ""}${isSel ? `<circle cx="${p.x}" cy="${p.y}" r="22" fill="none" stroke="#f7de9f" stroke-width="2.2" stroke-dasharray="3 2"/>` : ""}<circle cx="${p.x}" cy="${p.y}" r="${p.id === "pref_capital" ? 14 : 11}" fill="${fill}" stroke="#0d111b" stroke-width="2"/><text x="${p.x}" y="${p.y + 27}" text-anchor="middle" fill="${disObj ? "#ffb978" : (isGar ? "#7cc6eb" : (isBr ? "#f7de9f" : "#f0e8da"))}" font-size="13.5" font-weight="${isHere || isHome || isBr || isGar || disObj ? "700" : "400"}">${p.name}${tag}</text></g>`;
    }).join("");
    const selIsHome = sel.id === st.homePrefId;
    const selIsBranch = branches.includes(sel.id);
    const selIsGar = sel.id === st.garrisonPrefId;
    const selProsLv = sel.prosperity || 0;
    const selDecreeName = sel.activeDecree ? (PREFECTURE_DECREES.find(d => d.id === sel.activeDecree)?.name || "") : "";
    const selDisDef = sel.disaster ? (PREFECTURE_DISASTERS.find(d => d.id === sel.disaster.id) || PREFECTURE_DISASTERS[0]) : null;
    const hasEstateHere = selIsHome || selIsBranch;
    const fastMount = st.player.equippedHorse || st.player.horseId || GameEngine.hasTrait(st.player, "御馬善射");
    const travelDays = hasEstateHere ? (fastMount ? 1 : 2) : (fastMount ? 3 : 6);
    const tierRank = GameEngine.getClanTier(st.resources.reputation).rank;
    const branchLords = st.branchLords || {};
    const activeLordsCount = branches.filter(pid => branchLords[pid] && st.children.some(c => c.id === branchLords[pid] && c.alive && !c.expelled && !c.splitOut && !c.inPalace && !c.abductedByNpcId)).length;
    const selLordId = branchLords[sel.id] || "";
    const eligibleBranchKids = st.children.filter(c => c.alive && !c.expelled && !c.splitOut && !c.inPalace && (!c.abductedByNpcId || c.id === selLordId) && (!c.pregnancy || c.id === selLordId) && c.age >= 16 && c.id !== st.heirId);
    const selLord = selLordId ? st.children.find(c => c.id === selLordId && c.alive && !c.expelled && !c.splitOut && !c.inPalace && !c.abductedByNpcId) : null;
    const branchAidDone = st.branchAidYear === st.date.year;
    const branchOrderDone = st.branchOrderYear === st.date.year;
    return `
      <div class="map-wrap"><svg viewBox="0 0 840 500">${linesSvg}${nodesSvg}</svg></div>
      ${disPrefList.length ? `
        <div style="margin-bottom:10px; padding:10px 12px; border-radius:8px; background:rgba(42,20,16,0.88); border:1px solid rgba(240,148,77,0.6); font-size:13px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:7px;">
            <strong style="color:#ffb978;">九州郡邑急報 · 現行天災賑災（累計救災活民 ${st.disastersRelieved || 0} 次）</strong>
            <span class="pill pill-crimson">賑災獲聲望+8 · 清譽+7 · 政績+7 · 消忌-6</span>
          </div>
          <div style="display:flex; flex-direction:column; gap:7px;">
            ${disPrefList.map(dp => {
              const dd = PREFECTURE_DISASTERS.find(x => x.id === dp.disaster.id) || PREFECTURE_DISASTERS[0];
              const ownTag = dp.id === st.homePrefId ? "祖宅所在 · 農莊 -15%" : (branches.includes(dp.id) ? "外郡別院 · 月入 -40%" : "外郡賑濟 · 博望清譽");
              return `<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:6px 9px; border-radius:6px; background:rgba(16,10,12,0.6);">
                <span><strong style="color:#ffd0a1;">${esc(dp.name)} · ${esc(dd.name)}</strong>（餘 ${dp.disaster.monthsLeft} 月 · ${ownTag}）</span>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || st.resources.silver < dd.silverCost || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.relievePrefectureDisaster('${dp.id}','silver')">撥銀賑災 (${dd.silverCost}兩 · 7體力)</button>
                  <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || st.resources.grain < dd.grainCost || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.relievePrefectureDisaster('${dp.id}','grain')">開倉放糧 (${dd.grainCost}擔 · 7體力)</button>
                </div>
              </div>`;
            }).join("")}
          </div>
        </div>
      ` : ""}
      <div style="margin-bottom:10px; padding:8px 12px; border-radius:8px; background:rgba(24,20,14,0.78); border:1px solid rgba(229,193,123,0.35); font-size:13.5px; color:var(--text-sub); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <span>世家外郡別院據點（<strong style="color:var(--gold-bright);">${branches.length} / 4</strong> · 鎮州別房房主 <strong style="color:var(--jade);">${activeLordsCount}</strong> 位）：${branches.length ? branches.map(bid => { const pn = st.prefectures.find(x => x.id === bid)?.name || bid; const ld = branchLords[bid] ? st.children.find(c => c.id === branchLords[bid] && c.alive && !c.expelled && !c.splitOut && !c.inPalace) : null; return `${esc(pn)}${ld ? (ld.abductedByNpcId ? `(${esc(ld.name)}遭擄暫缺)` : `(${esc(ld.name)}坐鎮)`) : ""}`; }).join("、") : "尚未設立（達 3 階縣中大戶可於已平定外郡設院）"}</span>
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
          <span style="color:var(--jade);">有房主坐鎮月入 +100 兩／無則 +65 兩</span>
          ${activeLordsCount > 0 ? `<button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || branchAidDone ? "disabled" : ""} onclick="GameEngine.callBranchAid()">${st.player.abductedByNpcId ? "家主遭擄暫不可召" : (branchAidDone ? "本年已召回援" : `召請別房回援 (+${activeLordsCount * 95}兩 · +${activeLordsCount * 18}糧)`)}</button>` : ""}
        </div>
      </div>
      ${activeLordsCount > 0 ? `
        <div style="margin-bottom:10px; padding:9px 12px; border-radius:8px; background:rgba(14,24,22,0.82); border:1px solid rgba(79,168,130,0.42); font-size:13px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:7px;">
            <strong style="color:var(--jade);">別房軍政密令 · 調遣外郡房主歷練建功（每年限頒一次 · 累計 ${st.branchOrdersDone || 0} 次 · 7體力）</strong>
            <span class="pill ${branchOrderDone ? "pill-jade" : "pill-gold"}">${branchOrderDone ? "本年密令已執行" : `聯動 ${activeLordsCount} 座房主別院`}</span>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${BRANCH_LORD_ORDERS.map(ord => `<button class="btn btn-sm ${ord.id === "order_trade" ? "btn-gold" : (ord.id === "order_charity" ? "btn-jade" : "btn-primary")}" ${!!st.player.abductedByNpcId || branchOrderDone || st.player.stamina < 7 ? "disabled" : ""} title="${esc(ord.desc)}" onclick="GameEngine.dispatchBranchOrder('${ord.id}')">${esc(ord.name)} (${ord.id === "order_trade" ? `+${Math.min(240, activeLordsCount * 75)}兩` : (ord.id === "order_charity" ? `聲望+${Math.min(9, activeLordsCount * 3)}·消忌` : `政績+${Math.min(9, activeLordsCount * 4)}·查案`)})</button>`).join("")}
          </div>
        </div>
      ` : ""}
      <div class="sub-card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:10px;">
          <h4 style="margin:0;">${sel.name} · ${sel.subtitle} <span class="pill ${sel.pacified ? "pill-jade" : "pill-crimson"}">${sel.status}</span>${selProsLv > 0 ? ` <span class="pill pill-jade">繁榮 Lv.${selProsLv}/6（商鋪+${Math.min(24, selProsLv * 4)}%）</span>` : ""}${selDecreeName ? ` <span class="pill pill-cyan">郡令：${esc(selDecreeName)}</span>` : ""}${selIsGar ? ' <span class="pill pill-cyan">私兵駐防中</span>' : ""}${selDisDef ? ` <span class="pill pill-crimson">${esc(selDisDef.name)}（餘${sel.disaster.monthsLeft}月）</span>` : ""}${selIsHome ? ' <span class="pill pill-gold">家族祖宅</span>' : (selIsBranch ? ` <span class="pill pill-gold">世家外郡別院${selLord ? ` · ${esc(selLord.name)}坐鎮` : ""}</span>` : "")}</h4>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">${selDisDef ? `<button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || st.resources.silver < selDisDef.silverCost || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.relievePrefectureDisaster('${sel.id}','silver')">撥銀賑災 (${selDisDef.silverCost}兩)</button><button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || st.resources.grain < selDisDef.grainCost || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.relievePrefectureDisaster('${sel.id}','grain')">開倉放糧 (${selDisDef.grainCost}擔)</button>` : ""}${sel.id !== st.currentPrefId ? `<button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId ? "disabled" : ""} onclick="GameEngine.travelToPrefecture('${sel.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可出行" : `車馬前往 (${hasEstateHere ? "別院免費" : "25兩"} · ${travelDays}日)`}</button>` : `<span class="pill pill-gold">你正身處此郡</span>`}${!selIsHome && !selIsBranch && sel.pacified ? `<button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || tierRank < 3 || branches.length >= 4 || st.resources.silver < 480 || st.player.stamina < 8 ? "disabled" : ""} onclick="GameEngine.establishClanBranch('${sel.id}')">${st.player.abductedByNpcId ? "家主遭擄暫不可設院" : (tierRank < 3 ? "需3階縣中大戶設別院" : (branches.length >= 4 ? "別院已滿4處" : "設立外郡別院 (480兩 · 8體力)"))}</button>` : ""}${!sel.pacified ? `<button class="btn btn-sm btn-crimson" ${!!st.player.abductedByNpcId || st.player.pregnancy || st.player.stamina < 9 ? "disabled" : ""} onclick="GameEngine.startDuel({mode:'combat', enemyName:'${sel.name}亂匪', enemyPower:${45 + sel.rebelPower}, prefId:'${sel.id}'})">${st.player.abductedByNpcId ? "家主遭擄暫不可出兵" : (st.player.pregnancy ? "孕期忌出兵平叛" : "出兵平叛 (-9體力)")}</button>` : ""}</div>
        </div>
        ${selDisDef ? `<p style="margin:0 0 8px; color:#ffb978; font-size:13.5px;"><strong>現行災情：</strong>${esc(selDisDef.desc)}</p>` : ""}
        ${selIsBranch ? `
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; padding:8px 10px; margin-bottom:10px; border-radius:8px; background:rgba(79,168,130,0.1); border:1px solid rgba(79,168,130,0.38);">
            <strong style="font-size:13px; color:var(--jade);">分房鎮州 · 委任外郡別房房主（限年滿 16 歲非世子子嗣，月入躍升 +54%）：</strong>
            <select ${st.player.abductedByNpcId ? "disabled" : ""} onchange="GameEngine.appointBranchLord('${sel.id}', this.value)" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:4px 8px; border-radius:6px; font-size:12.5px;">
              <option value="">暫由管事代管（月入 +65 兩）</option>
              ${eligibleBranchKids.map(k => `<option value="${k.id}" ${selLordId === k.id ? "selected" : ""} ${(k.abductedByNpcId || k.pregnancy) && selLordId !== k.id ? "disabled" : ""}>${esc(k.name)}（${k.age}歲 · ${esc(k.birthStatus || "嫡子")} · 商${k.stats.com}/計${k.stats.sch}${k.abductedByNpcId ? " · 遭擄暫缺" : (k.pregnancy ? " · 孕期休養" : "")}）</option>`).join("")}
            </select>
          </div>
        ` : ""}
        <p>${sel.desc}</p><p>下轄縣邑：${sel.counties.join("、")} ｜ 勝地書院：${sel.landmark} ｜ 特產：${sel.specialty}</p>
        <div style="font-size:14px; color:var(--text-sub);">本地各行人物：${localNpcs.map(n => `<span class="inline-npc" style="margin-right:10px;" onclick="GameUI.openNpcDetail('${n.id}')">${esc(n.name)}（${esc(OCCUPATION_CATALOG[n.occId]?.name.split("／")[0] || "名士")}）</span>`).join("") || "暫無"}</div>
      </div>
      ${(() => {
        const acadDone = st.academyStudyYear === st.date.year;
        const acadKids = st.children.filter(c => c.alive && !c.expelled && !c.splitOut && !c.inPalace && !c.abductedByNpcId && c.age >= 10);
        return `
          <div class="sub-card" style="margin-top:12px; border-color:rgba(124,198,235,0.48); background:rgba(14,20,32,0.86);">
            <div class="cg-banner" style="margin-bottom:10px;"><img src="${CG_BANNERS.academy_courtyard}" alt="九州名山書院講壇" onclick="GameUI.openLightbox('${CG_BANNERS.academy_courtyard}')" style="cursor:pointer;"><div class="cg-caption"><span>白鹿、岳麓、浣花等九州六大名山書院</span><span>累計求學進修 ${st.academyStudiesDone || 0} 次</span></div></div>
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
              <h4 style="margin:0;">九州六大名山書院 · 拜師求學進修（每年限赴 1 次 · 累計 ${st.academyStudiesDone || 0} 次）</h4>
              <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                <select id="academy-student-select" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:4px 8px; border-radius:6px; font-size:12.5px;">
                  <option value="player">家主親赴：${esc(st.player.name)}${st.player.pregnancy ? "（孕中忌武院）" : "（有機會結識名士同窗）"}</option>
                  ${acadKids.map(k => `<option value="${k.id}">送赴族嗣：${esc(k.name)}（${k.age}歲 · 文${k.stats.lit}/武${k.stats.mar}/商${k.stats.com}/計${k.stats.sch}${k.pregnancy ? " · 孕中忌武院" : ""}）</option>`).join("")}
                </select>
                <span class="pill ${acadDone ? "pill-jade" : "pill-gold"}">${acadDone ? "本年已赴書院" : "本年可拜師 1 次"}</span>
              </div>
            </div>
            <div class="grid-3">
              ${FAMOUS_ACADEMIES.map(ac => {
                const localTie = st.currentPrefId === ac.prefId || st.homePrefId === ac.prefId || branches.includes(ac.prefId);
                const effCost = localTie ? Math.round(ac.cost * 0.75) : ac.cost;
                const martAcadPregBlock = ac.mainStat === "mar" && !!st.player.pregnancy && acadKids.length === 0;
                return `
                  <div class="sub-card" style="margin:0; padding:9px 10px; ${sel.id === ac.prefId ? "border-color:var(--gold-bright); background:rgba(229,193,123,0.10);" : ""}">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:4px; margin-bottom:4px; flex-wrap:wrap;">
                      <strong style="font-size:14px;">${esc(ac.name)}</strong>
                      <span class="pill ${localTie ? "pill-jade" : "pill-cyan"}">${esc(ac.prefName)}${localTie ? " · 75折" : ""}</span>
                    </div>
                    <p style="font-size:12px; margin:0 0 8px;">${esc(ac.desc)}</p>
                    <button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId || acadDone || martAcadPregBlock || st.resources.silver < effCost || st.player.stamina < 8 ? "disabled" : ""} onclick="GameEngine.studyAtAcademy('${ac.id}', document.getElementById('academy-student-select')?.value || 'player')">${st.player.abductedByNpcId ? "家主遭擄暫不可求學" : (acadDone ? "本年已求學" : (martAcadPregBlock ? "孕期忌赴武院" : `拜師進修 (${effCost}兩 · 8體力)`))}</button>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        `;
      })()}
    `;
  }

  function selectMapPref(pid) { uiState.mapSelectedPrefId = pid; renderActiveModal(); }

  function renderGazetteClueTrackerBar(st) {
    const g = st.gazette;
    if (!g) return "";
    const cap = (typeof JINGBAO_LEAD_MONTHLY_CAP !== "undefined" ? JINGBAO_LEAD_MONTHLY_CAP : 1);
    const activeClues = Array.isArray(st.gazetteClues) ? st.gazetteClues : [];
    const trackedThisIssue = activeClues.filter(c => c.issue === g.issue).length;
    const usedSlots = (g.leadsTriggeredThisMonth || 0) + trackedThisIssue;
    const soc = GameEngine.getSocialStatus(st);
    const clueTags = activeClues.map(c => {
      const rem = Math.max(0, (c.triggerAfterTotalDays || 0) - (st.date?.totalDays || 0));
      return `<span class="pill pill-cyan">${esc(c.categoryLabel)}（${rem <= 0 ? "隨時觸發" : `約 ${rem} 日內／漫步觸發`}）</span>`;
    }).join(" ");
    return `
      <div class="sub-card" style="margin-bottom:12px; border-color:rgba(124,198,235,0.42); background:rgba(12,20,30,0.84); padding:10px 14px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div style="font-size:13.2px; color:var(--text-main);">
            <strong style="color:var(--gold-bright);">【京報情報線索機制】</strong>凡地位與數值匹配之報載情報，皆可記下線索並於日後行進、漫步長街或抵郡時自然觸發對應事件（不可直接越階拜會）。
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
            <span class="pill pill-gold">當前門第：${esc(soc.title)}</span>
            <span class="pill ${usedSlots >= cap ? "pill-crimson" : "pill-jade"}">本月線索名額：${usedSlots} / ${cap}</span>
          </div>
        </div>
        ${activeClues.length ? `<div style="margin-top:8px; display:flex; gap:6px; flex-wrap:wrap; align-items:center;"><span style="font-size:12.5px; color:var(--cyan);">追蹤中線索：</span>${clueTags}</div>` : ""}
      </div>
    `;
  }

  function renderGazetteLeadCard(st, lead) {
    if (!lead) return "";
    const g = st.gazette;
    const ev = GameEngine.evaluateGazetteLead(lead, st);
    const cap = (typeof JINGBAO_LEAD_MONTHLY_CAP !== "undefined" ? JINGBAO_LEAD_MONTHLY_CAP : 1);
    const activeClues = Array.isArray(st.gazetteClues) ? st.gazetteClues : [];
    const isTracked = activeClues.some(c => c.id === lead.id && c.issue === g.issue);
    const usedSlots = (g.leadsTriggeredThisMonth || 0) + activeClues.filter(c => c.issue === g.issue).length;
    const capReached = usedSlots >= cap;

    let statusBadge = `<span class="pill pill-crimson">條件未合</span>`;
    if (lead.resolved) statusBadge = `<span class="pill pill-jade">本期已觸發事件</span>`;
    else if (!ev.valid) statusBadge = `<span class="pill">線索失效</span>`;
    else if (isTracked) statusBadge = `<span class="pill pill-cyan">已記下線索 · 待觸發</span>`;
    else if (ev.matched) statusBadge = `<span class="pill pill-jade">門第與數值匹配</span>`;

    let actionHtml = "";
    if (lead.resolved) {
      actionHtml = `<span class="pill pill-jade">本期此情報線索之相應事件已完成</span>`;
    } else if (!ev.valid) {
      actionHtml = `<span class="pill">${esc(ev.failReasons[0] || "線索已失效")}</span>`;
    } else if (!ev.matched) {
      actionHtml = `<button type="button" class="btn btn-sm" disabled>條件未合 · 無法觸發事件（${esc(ev.failReasons[0] || "須提升地位或數值")}）</button>`;
    } else if (isTracked) {
      actionHtml = `
        <span class="pill pill-cyan">行進數日、漫步長街或抵達目標郡城將自動觸發</span>
        <button type="button" class="btn btn-sm btn-plum" ${!!st.player.abductedByNpcId || st.player.stamina < 9 ? "disabled" : ""} onclick="GameUI.investigateGazetteLead('${esc(lead.id)}')">${st.player.abductedByNpcId ? "家主遭擄暫不可赴" : "循線赴事 (-9體力 · 立即觸發)"}</button>
        <button type="button" class="btn btn-sm" onclick="GameUI.untrackGazetteLead('${esc(lead.id)}')">取消追蹤</button>
      `;
    } else if (capReached) {
      actionHtml = `<span class="pill">本月線索追蹤名額已滿 (${usedSlots}/${cap}) · 可先取消其他追蹤或待下月</span>`;
    } else {
      actionHtml = `
        <button type="button" class="btn btn-sm btn-cyan" ${!!st.player.abductedByNpcId ? "disabled" : ""} onclick="GameUI.trackGazetteLead('${esc(lead.id)}')">${st.player.abductedByNpcId ? "家主遭擄暫不可追蹤" : "記下線索（伺機自然觸發事件）"}</button>
        <button type="button" class="btn btn-sm btn-plum" ${!!st.player.abductedByNpcId || st.player.stamina < 9 ? "disabled" : ""} onclick="GameUI.investigateGazetteLead('${esc(lead.id)}')">${st.player.abductedByNpcId ? "家主遭擄暫不可赴" : "循線前往查探 (-9體力 · 觸發事件)"}</button>
      `;
    }

    return `
      <div class="sub-card" style="margin:10px 0 0; border-color:${lead.resolved ? "rgba(79,168,130,0.45)" : (isTracked ? "rgba(124,198,235,0.62)" : (ev.matched ? "rgba(216,133,172,0.52)" : "rgba(255,255,255,0.16)"))}; background:rgba(18,16,26,0.82); padding:10px 12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:5px;">
          <strong style="font-size:13.8px; color:var(--gold-bright);">【情報線索】${esc(lead.title)}</strong>
          ${statusBadge}
        </div>
        <p style="margin:0 0 8px; font-size:12.8px; line-height:1.65; color:var(--text-main);">${esc(lead.summary)}</p>
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
          <span class="pill ${ev.statusOk ? "pill-jade" : "pill-crimson"}">地位：${esc(ev.statusReqText)}</span>
          <span class="pill ${ev.statOk ? "pill-jade" : "pill-crimson"}">數值：${esc(ev.statReqText)}</span>
          ${ev.assetReqText ? `<span class="pill ${ev.assetOk ? "pill-jade" : "pill-crimson"}">資力：${esc(ev.assetReqText)}</span>` : ""}
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
          ${actionHtml}
        </div>
      </div>
    `;
  }

  function renderGazetteBody(st, tab = 0) {
    const g = st.gazette; if (!g) return "";
    const era = GameEngine.getDynastyEra();
    const curEdict = GameEngine.getImperialEdict(st);
    const ed = g.editorial || { topic: "時政論說", title: "論五季商政與民生自強", leadNote: "", body: era.desc };
    const wires = Array.isArray(g.telegraphs) ? g.telegraphs : [{ wire: "朝野專電", title: g.headline, body: g.marketTip }];
    const socList = Array.isArray(g.societyNews) ? g.societyNews : [];
    const comm = g.commerce || { marketBoard: [], steamerSchedules: [], theaterListings: [], classifiedAds: [] };
    const court = g.courtSection || { palaceLog: [], imperialEdict: { name: curEdict.name, desc: curEdict.desc, decreeText: curEdict.desc }, memorials: [] };
    const lit = g.literarySupplement || null;
    const leadMap = {};
    (Array.isArray(g.leads) ? g.leads : []).forEach(l => { leadMap[l.id] = l; });

    if (tab === 0) {
      return `
        <div class="cg-banner"><img src="${CG_BANNERS.jingbao_press}" alt="京報報館與電報房" onclick="GameUI.openLightbox('${CG_BANNERS.jingbao_press}')" style="cursor:zoom-in;"><div class="cg-caption"><span>《京報》報館與電報房 · ${esc(g.issue)}</span><span>兼具政務、專電、商情與大眾文化之綜合性日報</span></div></div>
        ${renderGazetteClueTrackerBar(st)}
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.62); background:rgba(30,24,14,0.88);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
            <h4 style="margin:0; color:var(--gold-bright); font-size:17px;">【頭版 · 論說】${esc(ed.title)}</h4>
            <span class="pill pill-gold">${esc(ed.topic)} · 固定短評</span>
          </div>
          ${ed.leadNote ? `<p style="margin:0 0 6px; font-size:13px; color:var(--cyan);">${esc(ed.leadNote)}</p>` : ""}
          <p style="margin:0; font-size:14.5px; line-height:1.85; color:var(--text-main);">${esc(ed.body)}</p>
          <div style="margin-top:8px; font-size:12.8px; color:var(--text-sub); border-top:1px solid rgba(229,193,123,0.18); padding-top:6px;">當朝政局：${esc(g.eraNotice || `${era.name}（${era.subtitle}）— ${era.effectText}`)}</div>
          ${renderGazetteLeadCard(st, leadMap.lead_editorial)}
        </div>

        <h4 style="color:var(--cyan); margin:0 0 8px;">【電報專電 · 國內外要聞與戰事急電】</h4>
        <div class="grid-3" style="margin-bottom:8px;">
          ${wires.map(w => `
            <div class="sub-card" style="margin:0; border-color:rgba(124,198,235,0.42); background:rgba(14,22,34,0.86);">
              <div style="margin-bottom:5px;"><span class="pill pill-cyan">${esc(w.wire)}</span></div>
              <h4 style="margin:0 0 6px; font-size:14.5px; color:var(--gold-bright);">${esc(w.title)}</h4>
              <p style="margin:0; font-size:13px; line-height:1.7;">${esc(w.body)}</p>
            </div>
          `).join("")}
        </div>
        <div style="margin-bottom:14px;">${renderGazetteLeadCard(st, leadMap.lead_telegraph)}</div>

        <h4 style="color:var(--gold); margin:0 0 8px;">【市井社會新聞 · 巷議民生百態】</h4>
        <div class="grid-2">
          ${socList.map(sn => `
            <div class="sub-card" style="margin:0; border-color:rgba(216,133,172,0.34); background:rgba(24,18,26,0.82);">
              <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:5px;">
                <span class="pill pill-plum">${esc(sn.tag)}</span>
                <span class="pill">${esc(sn.prefName)}來稿</span>
              </div>
              <h4 style="margin:0 0 5px; font-size:15px;">${esc(sn.title)}</h4>
              <p style="margin:0; font-size:13.2px; line-height:1.72;">${esc(sn.body)}</p>
            </div>
          `).join("")}
        </div>
        ${renderGazetteLeadCard(st, leadMap.lead_society)}

        ${(() => {
          const recentDeeds = GameEngine.getRecentWorldDeeds(4, st);
          if (!recentDeeds.length) return "";
          return `
            <div class="sub-card" style="margin-top:14px; border-color:rgba(229,193,123,0.45); background:rgba(22,20,16,0.86);">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:8px;">
                <h4 style="margin:0; color:var(--gold-bright);">【九州人物風雲近事 · 各郡名流動向】</h4>
                <span class="pill pill-gold">近六月實錄 · 已結識者可點擊致賀或慰問</span>
              </div>
              <div style="display:flex; flex-direction:column; gap:6px;">
                ${recentDeeds.map(rd => `
                  <div style="padding:6px 9px; border-radius:7px; background:rgba(255,255,255,0.04); display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; font-size:13px;">
                    <div style="min-width:0; flex:1;">
                      <span style="color:var(--gold); margin-right:6px;">${esc(rd.dateStr)}</span>
                      <span class="pill pill-${esc(rd.tone)}" style="font-size:11px; padding:1px 6px; margin-right:5px;">${esc(rd.tag)}</span>
                      <strong style="color:var(--gold-bright);">${esc(rd.npcName)}</strong>（${esc(rd.occName)}）：${esc(rd.text)}
                    </div>
                    ${rd.alive ? `<button class="btn btn-sm ${rd.canRespond ? (rd.respondKind === "comfort" ? "btn-cyan" : "btn-jade") : ""}" onclick="GameUI.openNpcDetail('${rd.npcId}')">${rd.canRespond ? (rd.respondKind === "comfort" ? "前往慰問" : "前往致賀") : "查看人物"}</button>` : `<span class="pill pill-crimson">已辭世</span>`}
                  </div>
                `).join("")}
              </div>
            </div>
          `;
        })()}

        ${(() => {
          const fc = GameEngine.getSpyIntelForecast(st);
          if (!fc || !fc.unlocked) return "";
          return `
            <div class="sub-card" style="margin-top:14px; border-color:rgba(124,198,235,0.48); background:rgba(12,20,30,0.88);">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                <h4 style="margin:0; color:var(--cyan);">【門閥暗探密報快訊 · 主探 ${esc(fc.leadSpyName)}】</h4>
                <button class="btn btn-sm btn-cyan" onclick="GameUI.openModal('mansion', 1)">前往暗探總司反制</button>
              </div>
              <p style="margin:6px 0 0; font-size:13.5px; color:var(--text-main);">${esc(fc.alertLine)}${fc.topRival ? ` ｜ 榜首非盟敵族：${esc(fc.topRival.name)}（威勢 ${fc.topRival.power}）` : ""}${fc.bestArbitrage ? ` ｜ 最優價差：${esc(fc.bestArbitrage.goodName)}（${esc(fc.bestArbitrage.buyPref)} → ${esc(fc.bestArbitrage.sellPref)}）` : ""}</p>
            </div>
          `;
        })()}
      `;
    }

    if (tab === 1) {
      return `
        <div class="cg-banner"><img src="${CG_BANNERS.steamer_wharf}" alt="沿江輪船渡口與通商碼頭" onclick="GameUI.openLightbox('${CG_BANNERS.steamer_wharf}')" style="cursor:zoom-in;"><div class="cg-caption"><span>《京報》商情專版 · 輪船船期與行市戲碼</span><span>江海通商 · 市井繁華</span></div></div>
        ${renderGazetteClueTrackerBar(st)}
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(79,168,130,0.52); background:rgba(14,26,22,0.86);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <h4 style="margin:0; color:var(--jade);">【米糧與九州行市物價行情表】</h4>
            <button class="btn btn-sm btn-primary" onclick="GameUI.openModal('industry', 2)">前往九州行市套利</button>
          </div>
          <p style="margin:0 0 10px; font-size:13.5px; color:var(--gold-bright);">${esc(g.marketTip)}</p>
          <div class="grid-3">
            ${(comm.marketBoard || []).map(item => `
              <div class="sub-card" style="margin:0; padding:10px 12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                  <strong style="font-size:14px;">${esc(item.name)}</strong>
                  <span class="pill ${item.trend === "暴漲" ? "pill-crimson" : (item.trend === "暴跌" ? "pill-jade" : "")}">${esc(item.trend)}</span>
                </div>
                <div style="margin-top:4px; font-size:15px; color:var(--gold-bright); font-weight:700;">${item.price} 兩</div>
                <div style="font-size:12px; color:var(--text-sub);">${esc(item.note)}</div>
              </div>
            `).join("")}
          </div>
        </div>

        <h4 style="color:var(--cyan); margin:0 0 8px;">【沿江與大運河輪船船期預告】</h4>
        <div class="grid-2" style="margin-bottom:14px;">
          ${(comm.steamerSchedules || []).map(stm => `
            <div class="sub-card" style="margin:0; border-color:rgba(124,198,235,0.38);">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:4px;">
                <strong style="color:var(--gold-bright);">${esc(stm.vessel)} · ${esc(stm.route)}</strong>
                <span class="pill pill-cyan">${esc(stm.waterStatus || "準點開航")}</span>
              </div>
              <div style="font-size:13px; color:var(--text-main); line-height:1.65;">
                船期：${esc(stm.departDays)}（航程：${esc(stm.duration)}）<br>
                運價：${esc(stm.fare)} ｜ ${esc(stm.cargoHint)}
              </div>
            </div>
          `).join("")}
        </div>

        <h4 style="color:var(--plum); margin:0 0 8px;">【城中戲園戲碼預告】</h4>
        <div class="grid-3" style="margin-bottom:8px;">
          ${(comm.theaterListings || []).map(th => `
            <div class="sub-card" style="margin:0; border-color:rgba(216,133,172,0.4);">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                <strong style="color:#ffd4e8;">${esc(th.venue)}</strong>
                <span class="pill pill-plum">${esc(th.showTime)}</span>
              </div>
              <div style="font-size:14px; font-weight:700; color:var(--gold-bright); margin-bottom:3px;">${esc(th.play)}</div>
              <div style="font-size:12.5px; color:var(--text-sub); line-height:1.55;">${esc(th.lead)}<br>票價：${esc(th.ticket)}</div>
            </div>
          `).join("")}
        </div>
        <div style="margin-bottom:14px;">${renderGazetteLeadCard(st, leadMap.lead_commerce)}</div>

        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
          <h4 style="margin:0; color:var(--gold-bright);">【各類商品與世家商號分類廣告】</h4>
          ${(() => {
            const adTierOk = GameEngine.getSocialStatus(st).tier >= 1 || (st.shops && st.shops.length > 0);
            const adDisabled = !!st.player.abductedByNpcId || g.claimedAd || !adTierOk || st.resources.silver < 180 || st.player.stamina < 5;
            const adLabel = g.claimedAd
              ? "本期已刊登本族頭等啟事"
              : (!adTierOk
                ? "出資刊登商告 (須初立門戶或擁有商鋪)"
                : `出資刊登${esc(st.clanName)}頭等啟事 (180兩 · 5體力 · 聲望 +${(st.shops && st.shops.length > 0) ? 5 : 4} · 清譽 +2)`);
            return `<button class="btn btn-sm btn-gold" ${adDisabled ? "disabled" : ""} onclick="GameUI.claimGazetteAd()">${adLabel}</button>`;
          })()}
        </div>
        <div class="grid-2">
          ${(comm.classifiedAds || []).map(ad => `
            <div class="sub-card" style="margin:0; ${ad.isPlayerAd ? "border-color:var(--gold-bright); background:rgba(229,193,123,0.12);" : ""}">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                <strong style="color:${ad.isPlayerAd ? "var(--gold-bright)" : "var(--text-main)"};">${esc(ad.shop)}</strong>
                <span class="pill ${ad.isPlayerAd ? "pill-gold" : ""}">${esc(ad.category)}</span>
              </div>
              <p style="margin:0; font-size:13px; line-height:1.65;">${esc(ad.copy)}</p>
            </div>
          `).join("")}
        </div>
      `;
    }

    if (tab === 2) {
      return `
        <div class="cg-banner"><img src="${CG_BANNERS.edict_gate}" alt="宮門抄與天子上諭" onclick="GameUI.openLightbox('${CG_BANNERS.edict_gate}')" style="cursor:zoom-in;"><div class="cg-caption"><span>《京報》宮門抄 · 上諭奏摺與官紳雅集</span><span>朝野政令 · 名流動向</span></div></div>
        ${renderGazetteClueTrackerBar(st)}
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.58); background:rgba(32,24,14,0.88);">
          <h4 style="color:var(--gold-bright); margin:0 0 6px;">【天子上諭摘錄 · ${esc(court.imperialEdict?.name || curEdict.name)}】</h4>
          <p style="margin:0; font-size:14.5px; line-height:1.85; color:#ffefc8;">${esc(court.imperialEdict?.decreeText || curEdict.desc)}</p>
        </div>

        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(124,198,235,0.45); background:rgba(14,22,34,0.86);">
          <h4 style="color:var(--cyan); margin:0 0 8px;">【宮門抄 · 紫宸殿朝會與科舉開考告示】</h4>
          <ul style="margin:0; padding-left:18px; line-height:1.8; font-size:13.8px; color:var(--text-main);">
            ${(court.palaceLog || []).map(line => `<li>${esc(line)}</li>`).join("")}
          </ul>
        </div>

        <h4 style="color:var(--gold); margin:0 0 8px;">【朝臣奏摺摘錄】</h4>
        <div class="grid-2" style="margin-bottom:8px;">
          ${(court.memorials || []).map(mem => `
            <div class="sub-card" style="margin:0;">
              <div style="margin-bottom:4px;"><span class="pill pill-gold">${esc(mem.author)}</span></div>
              <h4 style="margin:0 0 5px; font-size:14.8px;">${esc(mem.title)}</h4>
              <p style="margin:0; font-size:13.2px; line-height:1.72;">${esc(mem.summary)}</p>
            </div>
          `).join("")}
        </div>
        <div style="margin-bottom:14px;">${renderGazetteLeadCard(st, leadMap.lead_court)}</div>

        <div class="sub-card" style="border-color:rgba(216,133,172,0.42);">
          <h4 style="margin:0 0 6px;">【官紳雅集名流線索】</h4>
          <p style="margin:0 0 6px;">${esc(g.socialLead || "本期暫無名流動向。")}</p>
          ${leadMap.lead_social ? renderGazetteLeadCard(st, leadMap.lead_social) : `<span class="pill">本期暫無可循跡之名流線索</span>`}
        </div>
      `;
    }

    return `
      <div class="cg-banner"><img src="${CG_BANNERS.study}" alt="京報文藝副刊書齋" onclick="GameUI.openLightbox('${CG_BANNERS.study}')" style="cursor:zoom-in;"><div class="cg-caption"><span>《京報》文藝副刊 · 詩詞筆記與士林唱和</span><span>翰墨清流 · 亂世餘韻</span></div></div>
      ${renderGazetteClueTrackerBar(st)}
      <div class="sub-card" style="border-color:rgba(229,193,123,0.52); background:rgba(24,20,18,0.9); padding:18px 20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
          <div>
            <span class="pill pill-plum">${esc(lit?.genre || "文藝副刊")}</span>
            <span class="pill pill-gold" style="margin-left:6px;">${esc(lit?.authorTag || "匿名詞客")}</span>
          </div>
          <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || g.claimedLiterary || st.player.stamina < 5 ? "disabled" : ""} onclick="GameUI.claimGazetteLiterary()">${st.player.abductedByNpcId ? "家主遭擄暫不可行" : (g.claimedLiterary ? "本期副刊已品讀" : `細品副刊 · 抄錄怡情 (5體力 · 心情 +3 · 定力 +1~2；${lit?.stat === "art" ? "藝才" : "文才"}<52偶悟+1)`)}</button>
        </div>
        <h3 style="margin:0 0 12px; color:var(--gold-bright); font-size:21px; letter-spacing:2px;">${esc(lit?.title || "《江樓夜雨》")}</h3>
        <div style="padding:14px 18px; border-left:3px solid var(--gold); background:rgba(10,12,18,0.65); border-radius:6px; font-size:15.5px; line-height:2.05; color:var(--text-main); margin-bottom:12px;">
          ${esc(lit?.content || "")}
        </div>
        <p style="margin:0; font-size:13.5px; color:var(--cyan);">${esc(lit?.commentary || "")}</p>
        ${renderGazetteLeadCard(st, leadMap.lead_literary)}
      </div>
    `;
  }

  function claimGazetteIntro() {
    GameEngine.trackGazetteLead("lead_social");
  }

  function trackGazetteLead(leadId) {
    GameEngine.trackGazetteLead(leadId);
  }

  function untrackGazetteLead(leadId) {
    GameEngine.untrackGazetteLead(leadId);
  }

  function investigateGazetteLead(leadId) {
    GameEngine.investigateGazetteLead(leadId);
  }

  function claimGazetteAd() {
    GameEngine.claimGazetteAction("ad");
  }

  function claimGazetteLiterary() {
    GameEngine.claimGazetteAction("literary");
  }

  function renderRankingsTab(st, tab) {
    if (tab === 0) {
      const playerPower = Math.min(100, Math.round(20 + st.resources.reputation / 140 + st.shops.length * 4 + st.fief.troops * 0.02));
      const allyCount = st.clans.filter(c => c.allied && c.id !== "clan_bandit").length;
      const pactCount = st.clans.filter(c => c.bloodPact && c.id !== "clan_bandit").length;
      const allClans = [{ id: "player_clan", name: st.clanName + "（我族）", tier: GameEngine.getClanTier(st.resources.reputation).title, power: playerPower, relation: 100, specialty: "異瞳中興", isPlayer: true }, ...st.clans].sort((a, b) => b.power - a.power);
      return `
        <div class="cg-banner"><img src="${CG_BANNERS.clan_summit}" alt="亂世世家會盟"><div class="cg-caption"><span>五季亂世 · 九州世家合縱連橫與門閥角力</span><span>商盟 ${allyCount} 家 · 歃血盟約 ${pactCount} 家（戰陣策論 +${Math.min(18, pactCount * 6)}）</span></div></div>
        ${(() => {
          const tourDone = st.tournamentDoneYear === st.date.year;
          return `
            <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.48); background:rgba(28,22,14,0.84);">
              <h4>九州年度文武盛會 · 以才會友奪魁揚名（每年限赴一會 · 累計奪魁 ${st.tournamentsWon || 0} 次）${tourDone ? ' <span class="pill pill-jade">本年盛會已赴</span>' : ""}</h4>
              <div class="grid-2" style="margin-top:8px;">
                ${GRAND_TOURNAMENTS.map(t => {
                  const sc = GameEngine.getTournamentScore(t.id);
                  const tierTag = sc >= 135 ? "奪魁有望 (≥135)" : (sc >= 95 ? "三甲實力 (≥95)" : "切磋砥礪");
                  const tierCls = sc >= 135 ? "pill-gold" : (sc >= 95 ? "pill-jade" : "");
                  const pregBlock = t.id === "tour_martial" && !!st.player.pregnancy;
                  return `
                    <div class="sub-card" style="margin:0;">
                      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px; flex-wrap:wrap;">
                        <h4 style="font-size:14.5px; margin:0;">${esc(t.name)}</h4>
                        <span class="pill ${tierCls}">實算綜評 ${sc} · ${tierTag}</span>
                      </div>
                      <p style="font-size:12.5px; margin:0 0 8px;">${esc(t.desc)}</p>
                      <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || tourDone || pregBlock || st.resources.silver < t.cost || st.player.stamina < t.stamina ? "disabled" : ""} onclick="GameEngine.enterGrandTournament('${t.id}')">${st.player.abductedByNpcId ? "身陷魔掌暫不可赴" : (pregBlock ? "孕期忌赴校場比武" : (tourDone ? "本年已赴盛會" : `整裝赴會 (${t.cost}兩 · ${t.stamina}體力)`))}</button>
                    </div>
                  `;
                }).join("")}
              </div>
            </div>
          `;
        })()}
        ${(() => {
          const bloodClans = st.clans.filter(c => c.bloodPact && c.id !== "clan_bandit");
          const tradeClans = st.clans.filter(c => c.allied && c.id !== "clan_bandit");
          const contracts = Array.isArray(st.tradeContracts) ? st.tradeContracts : [];
          const marriedKids = st.children.filter(c => c.alive && !c.expelled && c.spouseName);
          const palConsorts = (Array.isArray(st.palaceConsorts) ? st.palaceConsorts : []).filter(pc => pc.alive !== false);
          const cadets = Array.isArray(st.cadetHouses) ? st.cadetHouses : [];
          const borrowReadyCnt = GameEngine.getAccessiblePeerClans(st).filter(c => (c.allied || c.bloodPact) && (c.relation || 0) >= 45).length;
          return `
            <div class="sub-card" style="margin-bottom:14px; border-color:rgba(124,198,235,0.48); background:rgba(14,20,30,0.86);">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                <h4 style="margin:0; color:var(--gold-bright);">九州世家姻親與同盟關係譜總覽 · 縱橫網絡</h4>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  ${st.isRoyalKin ? '<span class="pill pill-plum">御封皇親家族</span>' : ""}
                  <span class="pill pill-gold">歃血盟約 ${bloodClans.length} 家</span>
                  <span class="pill pill-jade">九州商盟 ${tradeClans.length} 家</span>
                  ${borrowReadyCnt > 0 ? `<span class="pill pill-crimson">可虎符借兵 ${borrowReadyCnt} 家</span>` : ""}
                  <span class="pill pill-plum">聯姻子嗣 ${marriedKids.length} 房</span>
                  <span class="pill pill-cyan">同姓分家 ${cadets.length} 房</span>
                </div>
              </div>
              <div class="grid-2" style="gap:10px; font-size:13px;">
                <div class="sub-card" style="margin:0; border-color:rgba(216,133,172,0.35);">
                  <strong style="color:var(--plum);">姻親聯姻與宮廷外戚脈絡</strong>
                  <p style="margin:5px 0 0; color:var(--text-sub); line-height:1.7;">
                    ${palConsorts.length ? `在宮君侍：${palConsorts.map(pc => `${esc(pc.name)}（${esc(pc.rankTitle || pc.title || "君侍")} · ${pc.age || 18}歲 · 月俸${pc.monthlySilver}兩）`).join("、")}<br>` : ""}
                    ${marriedKids.length
                      ? marriedKids.map(c => {
                        const cl = st.clans.find(x => x.id === c.marriedClanId);
                        return `${esc(c.name)}${c.courtesyName ? `(字${esc(c.courtesyName)})` : ""} 配 ${esc(c.spouseName)}${c.spouseWidowed ? "（喪偶）" : ""}${cl ? `［${esc(cl.name)} · 關係 ${cl.relation}］` : ""}`;
                      }).join("<br>")
                      : "尚無子嗣與九州望族結親，可於「宗族 → 異瞳子嗣」擇族聯姻、辦招親大會或於朝堂奏請御旨賜婚。"}
                  </p>
                </div>
                <div class="sub-card" style="margin:0; border-color:rgba(79,168,130,0.35);">
                  <strong style="color:var(--jade);">歃血同盟、商約與同姓別房</strong>
                  <p style="margin:5px 0 0; color:var(--text-sub); line-height:1.7;">
                    歃血盟族：${bloodClans.length ? bloodClans.map(c => `${esc(c.name)}(${c.relation})`).join("、") : "暫無"}<br>
                    九州商盟：${tradeClans.length ? tradeClans.map(c => esc(c.name)).join("、") : "暫無"}${contracts.length ? ` ｜ 履約中長約：${contracts.map(ct => { const cl = st.clans.find(x => x.id === ct.clanId); const gd = TRADE_GOODS.find(g => g.id === ct.goodId); return `${esc(cl ? cl.name : ct.clanId)}·${esc(gd ? gd.name : ct.goodId)}(餘${ct.monthsLeft}月)`; }).join("、")}` : ""}<br>
                    同姓分家：${cadets.length ? cadets.map(ch => `${esc(ch.houseName)}(勢力${ch.power})`).join("、") : "尚無析產立戶之同姓別房"}
                  </p>
                </div>
              </div>
            </div>
          `;
        })()}
        ${(() => {
          const dipSocUi = GameEngine.getSocialStatus(st);
          return `
            <p style="color:var(--text-sub); margin-top:0;">亂世門閥講究門當戶對（當前第 ${dipSocUi.tier} 階「${esc(dipSocUi.title)}」）：一般世家修好／打壓須第 1 階「寒門士商」、商盟／會盟／聯訪須第 2 階「郡中望戶」、與洛京皇室往來須第 3 階「閥閱公卿」！（${esc(dipSocUi.nextHint)}）</p>
            <div class="choice-stack">${allClans.map((c, i) => {
              const isBandit = c.id === "clan_bandit";
              const reqBasic = isBandit ? 0 : (c.id === "clan_crown" ? 3 : 1);
              const reqDeep = isBandit ? 0 : (c.id === "clan_crown" ? 3 : 2);
              const lockBasic = !c.isPlayer && dipSocUi.tier < reqBasic;
              const lockDeep = !c.isPlayer && dipSocUi.tier < reqDeep;
              const reqBasicTitle = SOCIAL_STRATA[reqBasic]?.title || "";
              const reqDeepTitle = SOCIAL_STRATA[reqDeep]?.title || "";
              return `
                <div class="sub-card" style="${c.isPlayer ? "border-color:var(--gold-bright); background:rgba(229,193,123,0.08);" : (c.bloodPact ? "border-color:rgba(79,168,130,0.55); background:rgba(46,134,98,0.08);" : "")}">
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                    <div><strong>第 ${i + 1} 名 · ${esc(c.name)}</strong> <span class="pill pill-gold">${esc(c.tier)}</span>${isBandit && st.revenge.resolved ? ' <span class="pill">已剿滅覆滅</span>' : ""}${lockBasic ? ` <span class="pill pill-crimson">外交需第 ${reqBasic} 階·${esc(reqBasicTitle)}</span>` : ""}${c.isPlayer && st.isRoyalKin ? ' <span class="pill pill-plum">御封皇親</span>' : ""}${c.id === "clan_crown" && st.isRoyalKin ? ' <span class="pill pill-plum">皇親宗室</span>' : ""}${c.bloodPact ? ' <span class="pill pill-gold">歃血盟約</span>' : ""}${c.allied ? ' <span class="pill pill-jade">商盟</span>' : ""}${(st.tradeContracts || []).some(ct => ct.clanId === c.id) ? ' <span class="pill pill-cyan">特產長約</span>' : ""}${c.specialty ? ` <span class="pill">${esc(c.specialty)}</span>` : ""}</div>
                    <div style="font-size:14px; color:var(--text-sub);">威勢 <strong style="color:var(--gold-bright);">${c.power}</strong>${c.isPlayer ? "" : ` · 關係 <strong style="color:${c.relation >= 30 ? "var(--jade)" : (c.relation < 0 ? "var(--crimson)" : "var(--text-main)")};">${c.relation}</strong>`}</div>
                  </div>
                  ${!c.isPlayer ? `
                    <div style="display:flex; gap:7px; flex-wrap:wrap; margin-top:8px;">
                      <button class="btn btn-sm btn-primary" ${!!st.player.abductedByNpcId || lockBasic || c.diploUsedThisMonth || isBandit || st.resources.silver < 80 ? "disabled" : ""} onclick="GameEngine.clanDiplomacy('${c.id}','gift')">${st.player.abductedByNpcId ? "家主遭擄暫不可交涉" : (lockBasic ? `門第未及 (需${esc(reqBasicTitle)})` : (isBandit ? (st.revenge.resolved ? "黑風寨已覆滅" : "血仇大敵不可修好") : (c.diploUsedThisMonth ? "本月已交涉" : `遣使修好 (80兩 · 關係+${(st.clanHeirlooms || []).includes("hl_jade_seal") ? 9 : 7})`))) }</button>
                      <button class="btn btn-sm btn-jade" ${!!st.player.abductedByNpcId || lockDeep || c.diploUsedThisMonth || c.relation < 30 || isBandit || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.clanDiplomacy('${c.id}','trade')">${st.player.abductedByNpcId ? "家主遭擄暫不可通商" : (lockDeep ? `需${esc(reqDeepTitle)}` : (isBandit ? (st.revenge.resolved ? "黑風寨已覆滅" : "血仇大敵不可通商") : (c.allied ? "商盟續紅 (-7體力)" : "締結商盟 (-7體力 · 關係30)")))}</button>
                      <button class="btn btn-sm btn-gold" ${!!st.player.abductedByNpcId || lockDeep || c.diploUsedThisMonth || c.bloodPact || c.relation < 50 || isBandit || st.resources.silver < 150 || st.player.stamina < 8 ? "disabled" : ""} onclick="GameEngine.clanDiplomacy('${c.id}','pact')">${st.player.abductedByNpcId ? "家主遭擄暫不可會盟" : (lockDeep ? `需${esc(reqDeepTitle)}` : (isBandit ? (st.revenge.resolved ? "黑風寨已覆滅" : "血仇大敵不可會盟") : (c.bloodPact ? "已締歃血盟約" : "歃血會盟 (150兩 · 8體力 · 關係50)")))}</button>
                      <button class="btn btn-sm btn-plum" ${!!st.player.abductedByNpcId || lockDeep || c.diploUsedThisMonth || c.relation < 35 || isBandit || st.player.stamina < 7 ? "disabled" : ""} onclick="GameEngine.clanDiplomacy('${c.id}','envoy')">${st.player.abductedByNpcId ? "家主遭擄暫不可聯訪" : (lockDeep ? `需${esc(reqDeepTitle)}` : (isBandit ? (st.revenge.resolved ? "黑風寨已覆滅" : "血仇大敵不可聯訪") : "聯訪借糧結交 (-7體力 · 關係35)"))}</button>
                      <button class="btn btn-sm btn-crimson" ${!!st.player.abductedByNpcId || lockBasic || c.diploUsedThisMonth || c.id === "clan_crown" || (isBandit && st.revenge.resolved) || st.player.stats.sch < 45 || st.player.stamina < 8 ? "disabled" : ""} onclick="GameEngine.clanDiplomacy('${c.id}','smear')">${st.player.abductedByNpcId ? "家主遭擄暫不可打壓" : (c.id === "clan_crown" ? "皇室不可打壓" : ((isBandit && st.revenge.resolved) ? "黑風寨已覆滅" : (lockBasic ? `需${esc(reqBasicTitle)}` : "輿論打壓 (-8體力 · 削威勢)")))}</button>
                    </div>
                  ` : ""}
                </div>
              `;
            }).join("")}</div>
          `;
        })()}
      `;
    }
    const key = tab === 1 ? "rank" : (tab === 2 ? "cha" : "lit");
    const list = st.npcs.filter(n => n.alive).slice().sort((a, b) => key === "rank" ? b.rank - a.rank : (key === "cha" ? b.stats.cha - a.stats.cha : (b.stats.lit + b.stats.mar) - (a.stats.lit + a.stats.mar))).slice(0, 20);
    return `<div class="grid-2">${list.map((n, i) => `<div class="sub-card" style="display:flex; justify-content:space-between; align-items:center;"><div><span style="color:var(--gold); font-weight:700; margin-right:8px;">#${i + 1}</span><span class="inline-npc" onclick="GameUI.openNpcDetail('${n.id}')">${esc(n.name)}</span> <span class="pill pill-cyan">${esc(OCCUPATION_CATALOG[n.occId]?.name.split("／")[0] || "")}</span></div><div style="font-size:14px; color:var(--text-sub);">${key === "rank" ? OFFICIAL_RANKS[n.rank]?.title : (key === "cha" ? `魅力 ${n.stats.cha}` : `文 ${n.stats.lit} / 武 ${n.stats.mar}`)}</div></div>`).join("")}</div>`;
  }

  function renderChronicleTab(st, tab) {
    const selStyle = "background:rgba(8,11,18,0.88); border:1px solid var(--border-gold); color:var(--text-main); padding:7px 9px; border-radius:7px; font-size:14px;";
    if (tab === 0) {
      if (!st.memories.length) return `<div class="sub-card"><p>尚無紅塵溫存記憶，與心儀之人於暖閣纏綿後將完整收錄於此，並可一鍵匯出為古風章回小說！（百年世家里程碑與歲末總帳考評錄請見「世家編年史」分頁）</p></div>`;
      const q = (uiState.chronicleMemSearch || "").trim();
      const memType = uiState.chronicleMemType || "all";
      const filteredMem = st.memories.filter(m => {
        if (uiState.chroniclePregOnly && !m.conceived) return false;
        if (memType === "np" && !m.isNp) return false;
        if (memType === "affair" && !m.isInternalAffair) return false;
        if (memType === "first_night" && !m.firstNight) return false;
        if (memType === "forced" && !m.isForced) return false;
        if (!q) return true;
        return (m.title || "").includes(q) || (m.dateStr || "").includes(q) || (m.npcName || "").includes(q) || (m.paragraphs || []).some(pg => pg.includes(q));
      });
      const renderMemPills = m => [
        m.sharedConsort ? '<span class="pill pill-crimson">共寵內室</span>' : (m.isNp ? '<span class="pill pill-plum">多人同衾（NP）</span>' : ""),
        m.isInternalAffair ? '<span class="pill pill-cyan">深宅暗情</span>' : "",
        m.isForcedMulti ? '<span class="pill pill-crimson">多人輪番強掠</span>' : (m.isForced ? '<span class="pill pill-crimson">強掠暗潮</span>' : ""),
        m.firstNight ? '<span class="pill pill-gold">初夜落紅</span>' : "",
        m.conceived ? '<span class="pill pill-plum">喜結珠胎</span>' : ""
      ].filter(Boolean).join(" ");
      return `
        <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center; margin-bottom:14px; padding:10px 12px; border-radius:9px; background:rgba(16,18,28,0.82); border:1px solid rgba(229,193,123,0.3);">
          <input id="chr-mem-search" type="text" placeholder="搜尋對象姓名、章題或關鍵詞……" value="${esc(uiState.chronicleMemSearch)}" style="${selStyle} flex:1; min-width:190px;">
          <select id="chr-mem-type" style="${selStyle}">
            <option value="all" ${memType === "all" ? "selected" : ""}>全部篇章</option>
            <option value="np" ${memType === "np" ? "selected" : ""}>多人同衾 / 共寵內室</option>
            <option value="affair" ${memType === "affair" ? "selected" : ""}>深宅暗情</option>
            <option value="first_night" ${memType === "first_night" ? "selected" : ""}>初夜落紅</option>
            <option value="forced" ${memType === "forced" ? "selected" : ""}>強掠暗潮</option>
          </select>
          <label style="display:flex; align-items:center; gap:6px; cursor:pointer; font-size:14px; color:var(--plum);"><input id="chr-mem-preg" type="checkbox" ${uiState.chroniclePregOnly ? "checked" : ""}><span>僅看喜結珠胎</span></label>
          <span class="pill pill-gold">符合 ${filteredMem.length} / ${st.memories.length} 篇</span>
        </div>
        ${filteredMem.length
          ? `<div class="choice-stack">${filteredMem.map(m => `<div class="sub-card"><h4>${esc(m.dateStr)} · ${esc(m.title)} ${renderMemPills(m)}</h4><div class="story-prose">${m.paragraphs.map(pg => `<p>${esc(pg)}</p>`).join("")}</div></div>`).join("")}</div>`
          : `<div class="sub-card"><p>未找到符合條件的溫存記憶，請清空搜尋詞或取消篩選條件。</p></div>`}
      `;
    }
    if (tab === 1) {
      const q = (uiState.chronicleLogSearch || "").trim();
      const cat = uiState.chronicleLogCat || "all";
      const filteredLogs = st.logs.filter(l => {
        if (cat !== "all" && l.category !== cat) return false;
        if (!q) return true;
        return (l.text || "").includes(q) || (l.dateStr || "").includes(q);
      });
      const reports = Array.isArray(st.annualReports) ? st.annualReports : [];
      const milestones = Array.isArray(st.clanMilestones) ? st.clanMilestones : [];
      const tagColor = tag => ({
        "開基": "pill-gold", "金榜": "pill-cyan", "登相": "pill-gold", "致仕": "pill-jade",
        "封爵": "pill-gold", "雪仇": "pill-crimson", "皇親": "pill-plum", "賜婚": "pill-plum",
        "分家": "pill-jade", "商魁": "pill-gold", "傳位": "pill-cyan", "秋獮": "pill-crimson", "巡按": "pill-cyan",
        "星殞": "pill-crimson", "同寅": "pill-gold", "園林": "pill-jade", "招親": "pill-plum", "佳釀": "pill-gold", "收復": "pill-crimson", "彈劾": "pill-cyan", "茶客": "pill-jade", "駿馬": "pill-gold", "闢土": "pill-jade", "選秀": "pill-plum", "祈福": "pill-cyan", "興城": "pill-jade", "鐵牢": "pill-crimson", "杏壇": "pill-cyan", "強軍": "pill-crimson", "斷案": "pill-cyan", "貨通": "pill-gold", "勤王": "pill-crimson", "丹房": "pill-jade", "禮典": "pill-gold", "親衛": "pill-crimson", "治喪": "pill-gold", "聯軍": "pill-crimson", "恩蔭": "pill-gold", "雅集": "pill-plum", "農政": "pill-jade", "暗樁": "pill-cyan", "漕運": "pill-cyan", "鑑藏": "pill-plum"
      }[tag] || "pill-gold");
      const totalClanWealth = Math.floor(st.resources.silver + (st.clanTreasury || 0));
      const livingLineageCnt = st.children.filter(c => c.alive && !c.expelled).length;
      const curHeadRow = {
        generation: st.generation,
        name: st.player.name,
        reignSpan: `第 ${st.reignStartYear || 1}–${st.date.year} 年（在位）`,
        officialTitle: st.player.retiredOfficial ? `${st.player.retiredOfficial.honorTitle}（原${st.player.retiredOfficial.title}）` : (OFFICIAL_RANKS[st.player.officialRank || 0]?.title || "布衣白身"),
        nobilityTitle: NOBILITY_TITLES[st.player.nobilityRank || 0]?.title || "無爵",
        clanTierTitle: GameEngine.getClanTier(st.resources.reputation).title,
        epitaph: st.player.epitaph || "當政開拓中"
      };
      const lineageRows = [
        curHeadRow,
        ...(st.pastHeads || []).map(h => ({
          generation: h.generation,
          name: h.name,
          reignSpan: `第 ${h.reignStart}–${h.reignEnd} 年`,
          officialTitle: h.officialTitle || "布衣白身",
          nobilityTitle: h.nobilityTitle || "無爵",
          clanTierTitle: h.clanTierTitle || "世家",
          epitaph: h.epitaph || "承先啟後"
        }))
      ];
      return `
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.52); background:rgba(20,18,14,0.88);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <h4 style="margin:0; color:var(--gold-bright);">百年世家跨代功績總覽看板 · ${esc(st.clanName)}歷代家主盛績</h4>
            <span class="pill pill-gold">第 ${st.generation} 代 · 建族第 ${st.date.year} 載</span>
          </div>
          <div style="display:flex; gap:7px; flex-wrap:wrap; margin-bottom:10px;">
            <span class="pill pill-gold">總資產 ${totalClanWealth} 兩（義莊 ${st.clanTreasury || 0}）</span>
            <span class="pill pill-jade">載譜 ${st.genealogy.length} 人 · 在世血脈 ${livingLineageCnt} 人</span>
            <span class="pill pill-cyan">文武科舉 ${st.statsTracker?.examsPassed || 0} 次 · 勝仗 ${st.statsTracker?.battlesWon || 0} 場</span>
            <span class="pill pill-plum">成就 ${st.achievements.length}/${ACHIEVEMENTS.length} · 結局 ${(st.unlockedEndings || []).length}/${ENDINGS.length}</span>
            <span class="pill">外郡別院 ${(st.clanBranches || []).length}/4 · 同姓別房 ${(st.cadetHouses || []).length}</span>
          </div>
          <div style="display:flex; flex-direction:column; gap:6px; max-height:175px; overflow-y:auto;">
            ${lineageRows.map((lr, idx) => `
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; padding:6px 10px; border-radius:6px; background:${idx === 0 ? "rgba(229,193,123,0.12)" : "rgba(10,12,20,0.68)"}; border:1px solid ${idx === 0 ? "rgba(229,193,123,0.45)" : "rgba(255,255,255,0.08)"}; font-size:12.5px;">
                <div><strong style="color:var(--gold-bright);">第 ${lr.generation} 代 · ${esc(lr.name)}</strong> <span class="pill pill-cyan" style="margin-left:4px;">${esc(lr.epitaph)}</span></div>
                <div style="color:var(--text-sub);">${esc(lr.reignSpan)} ｜ ${esc(lr.officialTitle)} · ${esc(lr.nobilityTitle)} · ${esc(lr.clanTierTitle)}</div>
              </div>
            `).join("")}
          </div>
        </div>
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(216,133,172,0.48); background:rgba(24,16,26,0.84);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <h4 style="margin:0; color:var(--gold-bright);">百年世家里程碑大事記時間軸（已鐫刻 ${milestones.length} 座歷史豐碑）</h4>
            <span class="pill pill-gold">重大興族盛舉自動立碑並隨傳記匯出</span>
          </div>
          ${milestones.length
            ? `<div style="max-height:245px; overflow-y:auto; padding:2px 6px 2px 8px;"><div style="position:relative; padding-left:18px; border-left:2px solid rgba(229,193,123,0.45); display:flex; flex-direction:column; gap:8px;">${milestones.slice().reverse().map(m => `
                <div style="position:relative; padding:7px 10px; border-radius:7px; background:rgba(10,12,20,0.72); border:1px solid rgba(229,193,123,0.24); font-size:13px;">
                  <span style="position:absolute; left:-24px; top:12px; width:10px; height:10px; border-radius:50%; background:var(--gold-bright); box-shadow:0 0 8px rgba(229,193,123,0.65);"></span>
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:3px;">
                    <strong style="color:var(--gold-bright);"><span class="pill ${tagColor(m.tag)}" style="margin-right:6px;">${esc(m.tag)}</span>${esc(m.title)}</strong>
                    <span style="font-size:12px; color:var(--cyan);">第 ${m.year} 年 ${m.month} 月</span>
                  </div>
                  <div style="color:var(--text-sub);">${esc(m.desc)}</div>
                </div>
              `).join("")}</div></div>`
            : `<p style="margin:0; font-size:13px; color:var(--text-sub);">尚無鐫刻里程碑。</p>`}
        </div>
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.46); background:rgba(24,20,14,0.84);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
            <h4 style="margin:0;">歷年世家歲末總帳考評錄（已歸檔 ${reports.length} 載）</h4>
            <span class="pill pill-gold">每歲十二月結算自動歸檔</span>
          </div>
          ${reports.length
            ? `<div style="display:flex; flex-direction:column; gap:7px; max-height:220px; overflow-y:auto; padding-right:4px;">${reports.map(r => `
                <div style="padding:7px 10px; border-radius:7px; background:rgba(10,12,20,0.68); border:1px solid rgba(229,193,123,0.22); font-size:13px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:3px;">
                    <strong style="color:var(--gold-bright);">第 ${r.year} 年 · ${esc(r.eraName)}（第${r.generation}代 ${esc(r.headName)} · ${esc(r.clanTierTitle)}）</strong>
                    <span class="pill ${r.netSilverProj >= 0 ? "pill-jade" : "pill-crimson"}">${esc(r.summary)}</span>
                  </div>
                  <div style="color:var(--text-sub);">現銀 ${r.silver} 兩 · 義莊 ${r.treasury} 兩 · 糧 ${r.grain} 擔 · 聲望 ${r.reputation} ｜ 商鋪 ${r.shopsCount} · 農莊 ${r.farmsCount} · 別院 ${r.branchesCount} · 私兵 ${r.troops} · 在官 ${r.officialsCount} · 靈位 ${r.enshrinedTablets}</div>
                </div>
              `).join("")}</div>`
            : `<p style="margin:0; font-size:13px; color:var(--text-sub);">尚處開局首年，待本年十二月跨年結算後將自動生成首份年度世家總帳與各房考評錄！</p>`}
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center; margin-bottom:14px; padding:10px 12px; border-radius:9px; background:rgba(16,18,28,0.82); border:1px solid rgba(229,193,123,0.3);">
          <input id="chr-log-search" type="text" placeholder="檢索家譜大事、人名、年份、封賞或事件……" value="${esc(uiState.chronicleLogSearch)}" style="${selStyle} flex:1; min-width:220px;">
          <select id="chr-log-cat" style="${selStyle}">
            <option value="all" ${cat === "all" ? "selected" : ""}>全部分類履歷</option>
            <option value="player" ${cat === "player" ? "selected" : ""}>世家與家主 (player)</option>
            <option value="romance" ${cat === "romance" ? "selected" : ""}>紅塵情緣與婚育 (romance)</option>
            <option value="world" ${cat === "world" ? "selected" : ""}>亂世朝局與九州 (world)</option>
            <option value="alert" ${cat === "alert" ? "selected" : ""}>危急警訊與考驗 (alert)</option>
          </select>
          <span class="pill pill-gold">符合 ${filteredLogs.length} / ${st.logs.length} 筆${filteredLogs.length > 160 ? "（顯示最新 160 筆）" : ""}</span>
        </div>
        ${filteredLogs.length
          ? `<div class="choice-stack">${filteredLogs.slice(0, 160).map(l => `<div class="log-entry cat-${l.category}"><div class="log-date">${l.dateStr}</div><div>${esc(l.text)}</div></div>`).join("")}</div>`
          : `<div class="sub-card"><p>尚無符合檢索條件的世家履歷紀錄，可調整關鍵字或切換分類。</p></div>`}
      `;
    }
    if (tab === 2) {
      const endingsProg = GameEngine.getEndingProgress();
      const doneEnds = endingsProg.filter(e => e.unlockedRun || e.unlockedMeta).length;
      const achFilter = uiState.chronicleAchFilter || "all";
      const filteredAchs = ACHIEVEMENTS.filter(a => {
        const done = st.achievements.includes(a.id);
        if (achFilter === "done") return done;
        if (achFilter === "todo") return !done;
        return true;
      });
      return `
        <h4 style="color:var(--gold); margin-top:0;">世家結局圖鑑（已解鎖 ${doneEnds} / ${ENDINGS.length} · 每個結局首度達成贈輪迴底蘊 +2）</h4>
        <div class="grid-2" style="margin-bottom:18px;">${endingsProg.map(e => { const done = e.unlockedRun || e.unlockedMeta; return `<div class="sub-card" style="${done ? "border-color:var(--gold-bright); background:rgba(229,193,123,0.10);" : "opacity:0.78;"}"><h4>${e.name} ${e.unlockedRun ? '<span class="pill pill-jade">本世達成</span>' : (e.unlockedMeta ? '<span class="pill pill-gold">歷世已解</span>' : "")}</h4><p>達成條件：${e.cond}</p><p style="font-size:13px; color:${done ? "var(--jade)" : "var(--cyan)"};">即時進度：${esc(e.prog)}</p></div>`; }).join("")}</div>
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
          <h4 style="color:var(--gold); margin:0;">世家成就碑（已達成 ${st.achievements.length} / ${ACHIEVEMENTS.length} · 尚餘 ${ACHIEVEMENTS.length - st.achievements.length} 項）</h4>
          <select id="chr-ach-filter" style="${selStyle}">
            <option value="all" ${achFilter === "all" ? "selected" : ""}>顯示全部成就 (${ACHIEVEMENTS.length})</option>
            <option value="done" ${achFilter === "done" ? "selected" : ""}>僅看已達成 (${st.achievements.length})</option>
            <option value="todo" ${achFilter === "todo" ? "selected" : ""}>僅看未解鎖 (${ACHIEVEMENTS.length - st.achievements.length})</option>
          </select>
        </div>
        ${filteredAchs.length
          ? `<div class="grid-3">${filteredAchs.map(a => { const done = st.achievements.includes(a.id); return `<div class="sub-card" style="opacity:${done ? 1 : 0.48}; ${done ? "border-color:var(--gold);" : ""}"><h4>${a.name} ${done ? '<span class="pill pill-jade">達成</span>' : ""}</h4><p>${a.desc}</p></div>`; }).join("")}</div>`
          : `<div class="sub-card"><p>${achFilter === "todo" ? `恭喜！全數 ${ACHIEVEMENTS.length} 項世家成就皆已圓滿達成！` : "目前尚未達成任何成就，請於亂世中步步經營開創門閥傳奇！"}</p></div>`}
      `;
    }
    const meta = GameEngine.getMeta();
    return `
      <div class="grid-2">
        <div class="sub-card"><h4>匯出整世傳記電子書</h4><p>將歷代家主、全部紅塵溫存篇章與世家編年史一鍵匯出為精裝離線檔案收藏。</p><div style="display:flex; gap:10px; flex-wrap:wrap;"><button class="btn btn-primary" onclick="GameUI.downloadNovel('html')">匯出精裝電子書 (.html)</button><button class="btn btn-jade" onclick="GameUI.downloadNovel('txt')">匯出章回小說 (.txt)</button></div></div>
        <div class="sub-card"><h4>輪迴世家底蘊（可用點數：${meta.legacyPoints} · 每項上限 Lv.5）</h4><p>加點後永久生效於往後每次新開局，助身無分文起步之下世家主早日重振門庭。</p><div style="display:flex; flex-direction:column; gap:8px;">${[{ k: "silver", label: "營生積財（每級打工工錢 +20%）" }, { k: "stats", label: "書香門第（每級五維天資 +4）" }, { k: "charm", label: "傾國風華（每級魅力 +5）" }, { k: "luck", label: "天命眷顧（每級幸運 +5）" }].map(t => { const lv = meta.talents[t.k] || 0; return `<div style="display:flex; justify-content:space-between; align-items:center;"><span style="font-size:14.5px;">${t.label}：Lv.${lv}/5</span><button class="btn btn-sm btn-primary" ${meta.legacyPoints < 1 || lv >= 5 ? "disabled" : ""} onclick="GameUI.spendLegacy('${t.k}')">${lv >= 5 ? "已滿" : "+1"}</button></div>`; }).join("")}</div></div>
      </div>
    `;
  }

  function bindChronicleFilters() {
    const bindText = (id, key) => {
      const inp = $(id);
      if (!inp) return;
      inp.oninput = () => {
        const pos = inp.selectionStart;
        uiState[key] = inp.value;
        renderActiveModal();
        const next = $(id);
        if (next) {
          next.focus();
          if (typeof pos === "number") next.setSelectionRange(pos, pos);
        }
      };
    };
    bindText("chr-mem-search", "chronicleMemSearch");
    bindText("chr-log-search", "chronicleLogSearch");
    const pregEl = $("chr-mem-preg");
    if (pregEl) pregEl.onchange = () => { uiState.chroniclePregOnly = pregEl.checked; renderActiveModal(); };
    const memTypeEl = $("chr-mem-type");
    if (memTypeEl) memTypeEl.onchange = () => { uiState.chronicleMemType = memTypeEl.value; renderActiveModal(); };
    const catEl = $("chr-log-cat");
    if (catEl) catEl.onchange = () => { uiState.chronicleLogCat = catEl.value; renderActiveModal(); };
    const achEl = $("chr-ach-filter");
    if (achEl) achEl.onchange = () => { uiState.chronicleAchFilter = achEl.value; renderActiveModal(); };
  }

  function spendLegacy(key) { const meta = GameEngine.getMeta(); if (meta.legacyPoints < 1 || (meta.talents[key] || 0) >= 5) return; meta.legacyPoints -= 1; meta.talents[key] = (meta.talents[key] || 0) + 1; GameEngine.saveMeta(meta); renderActiveModal(); }

  function renderSettingsTab(st, tab) {
    if (tab === 0) {
      const slots = GameEngine.listSaveSlots();
      return `
        <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:16px;">
          <button class="btn btn-primary" onclick="GameUI.downloadSaveJson()">匯出 JSON 存檔備份</button>
          <button class="btn btn-jade" onclick="document.getElementById('file-import-ingame').click()">匯入 JSON 存檔</button>
          <input id="file-import-ingame" type="file" accept=".json" style="display:none;" onchange="GameUI.importIngameJson(this)">
          <button class="btn btn-crimson" onclick="GameUI.returnToTitle()">返回開局創角頁</button>
        </div>
        <div class="choice-stack">${slots.map(s => `<div class="sub-card" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;"><div><strong style="font-size:15.5px;">${s.slot === 0 ? "自動存檔槽" : `手動存檔槽 ${s.slot}`}</strong><div style="font-size:13.5px; color:var(--text-sub);">${s.empty ? "（空槽位）" : `${esc(s.summary)} · ${s.savedAt}`}</div></div><div style="display:flex; gap:8px;">${s.slot !== 0 ? `<button class="btn btn-sm btn-primary" onclick="GameEngine.saveToSlot(${s.slot}); GameUI.renderActiveModal();">儲存至此</button>` : ""}<button class="btn btn-sm btn-jade" ${s.empty ? "disabled" : ""} onclick="GameEngine.loadFromSlot(${s.slot}); GameUI.closeModal();">讀取</button></div></div>`).join("")}</div>
      `;
    }
    const cfg = st.settings;
    return `
      <div class="grid-2">
        <div class="sub-card">
          <h4>畫境主題與粒子特效</h4>
          <div style="display:flex; gap:7px; flex-wrap:wrap; margin-bottom:12px;">${[{ id: "theme_ink", name: "玄墨星夜" }, { id: "theme_mansion", name: "殘宅暮雪" }, { id: "theme_court", name: "京華宮闕" }, { id: "theme_chamber", name: "紅燭暖閣" }, { id: "theme_minimal", name: "素墨極簡" }].map(th => `<button class="btn btn-sm ${cfg.bgTheme === th.id ? "active" : ""}" onclick="GameUI.updateSetting('bgTheme','${th.id}')">${th.name}</button>`).join("")}</div>
          <label style="display:flex; align-items:center; gap:9px; cursor:pointer; margin-bottom:12px; font-size:14.5px;"><input type="checkbox" ${cfg.particles ? "checked" : ""} onchange="GameUI.updateSetting('particles', this.checked)"><span>開啟四季飄落粒子特效（春花／夏螢／秋楓／冬雪）</span></label>
          <label style="display:block; font-size:14.5px;">字體大小：${cfg.fontSize}px<input type="range" min="14" max="20" value="${cfg.fontSize}" style="width:100%;" oninput="GameUI.updateSetting('fontSize', parseInt(this.value, 10))"></label>
        </div>
        <div class="sub-card">
          <h4>即時世界規則微調</h4>
          <label style="display:block; font-size:14.5px; margin-bottom:12px;">被內射方基礎懷孕機率：<strong style="color:var(--plum);">${Math.round(cfg.pregnancyRate * 100)}%</strong>（預設 15%）<input type="range" min="0" max="50" value="${Math.round(cfg.pregnancyRate * 100)}" style="width:100%;" oninput="GameUI.updateSetting('pregnancyRate', parseInt(this.value, 10)/100)"></label>
          <label style="display:block; font-size:14.5px; margin-bottom:12px;">壽元倍率：${cfg.lifespanMult.toFixed(1)}×<input type="range" min="7" max="16" value="${Math.round(cfg.lifespanMult * 10)}" style="width:100%;" oninput="GameUI.updateSetting('lifespanMult', parseInt(this.value, 10)/10)"></label>
          <label style="display:block; font-size:14.5px;">關注人物上限：${cfg.followCap} 人<input type="range" min="20" max="100" step="5" value="${cfg.followCap}" style="width:100%;" oninput="GameUI.updateSetting('followCap', parseInt(this.value, 10))"></label>
        </div>
      </div>
    `;
  }

  function updateSetting(k, v) { GameEngine.updateGameSetting(k, v); const st = GameEngine.getState(); if (st) { applyThemeAndSettings(st); renderDashboard(); renderActiveModal(); } }

  function renderWorkModalBody(st) {
    const p = st.player;
    const era = GameEngine.getDynastyEra();
    const curPref = (st.prefectures || []).find(pr => pr.id === st.currentPrefId);
    const eraPayMult = Math.min(1.25, Math.max(0.72, (era.shopMult || 1.0) * (curPref && curPref.disaster ? 0.85 : 1.0)));
    const wageMult = GameEngine.getWorkWageMultiplier() * (GameEngine.hasTrait(p, "愛財如命") ? 1.12 : 1.0);
    const ws = GameEngine.getMonthlyWorkStatus(st);
    const statLabels = { lit: "文才", mar: "武藝", com: "商才", art: "藝才", sch: "計謀", cha: "魅力" };
    return `
      <div class="cg-banner"><img src="${CG_BANNERS.market}" alt="亂世打工"><div class="cg-caption"><span>${esc(era.name)} · 市井百業貼近民生營生</span><span>當前體力 ${Math.round(p.stamina)}/100 · 現銀 ${Math.floor(st.resources.silver)} 兩 · 存糧 ${Math.floor(st.resources.grain)} 擔</span></div></div>
      <div class="sub-card" style="margin-bottom:12px; border-color:${ws.gig ? "rgba(79,168,130,0.48)" : "rgba(229,193,123,0.52)"}; background:rgba(16,24,22,0.72);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
          <h4 style="margin:0; color:var(--gold-bright);">本月日常打工方向：${ws.gig ? `${esc(ws.gig.name)}（${esc(ws.gig.place)}）` : "尚未擇定（請於下方 8 種門路任擇其一）"}</h4>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            ${ws.gig ? `<span class="pill pill-jade">熟練度：${esc(ws.masteryTitle)} · 累計 ${ws.exp} 次</span>` : `<span class="pill pill-crimson">未擇方向時日常打工不會自動跑街</span>`}
            <span class="pill pill-gold">累計做工 ${st.workCountTotal || 0} 次 · 職場事件 ${st.workEventsTriggered || 0} 宗</span>
          </div>
        </div>
        <p style="margin:0; font-size:13.2px; color:var(--text-sub); line-height:1.55;">每月擇定一項打工方向後，個人日常行動「市井打工」即會按該門路的工價、才藝成長、同業結識與專屬職場事件推進，並逐步累積本行熟練度（3 次熟手 +10%、6 次老師傅 +20%）。${!ws.canChangeThisMonth ? "（本月既已出工結算，下月初一可改選其他方向）" : "（本月尚未結算前皆可隨時切換方向）"}${curPref && curPref.disaster ? "（本郡災荒工價 -15%）" : ""}${wageMult > 1.01 ? `（薪資加成 ×${wageMult.toFixed(2)}）` : ""}</p>
      </div>
      ${p.pregnancy ? `<div style="padding:10px 14px; border-radius:9px; background:rgba(185,68,118,0.2); border:1px solid var(--plum); color:#ffe0ed; margin-bottom:12px; font-size:14px;"><strong>孕期勞作提醒：</strong>你正懷有身孕，建議選擇書肆抄經、藥鋪碾藥、松竹館伴奏或幕府書吏等輕活；若強行前往碼頭扛包或鏢局走鏢將損及胎象 -8！</div>` : ""}
      <div class="grid-2">
        ${WORK_GIGS.map(g => {
          const statVal = p.stats[g.stat] || 35;
          const secVal = p.stats[g.secStat] || 35;
          const gExp = (st.workDirExp && st.workDirExp[g.id]) || 0;
          const gMult = gExp >= 6 ? 1.20 : (gExp >= 3 ? 1.10 : 1.0);
          const estPay = Math.max(3, Math.round((g.basePay + statVal * 0.09 + secVal * 0.04) * wageMult * eraPayMult * gMult));
          const lockedLit = g.reqLit && p.stats.lit < g.reqLit && p.examRank < 1;
          const lowStam = p.stamina < g.stamina;
          const isCurDir = ws.gigId === g.id;
          const dirLockedOther = !ws.canChangeThisMonth && !isCurDir;
          return `
            <div class="sub-card" style="${isCurDir ? "border-color:rgba(79,168,130,0.72); background:rgba(18,34,28,0.68);" : (g.id === "gig_music_hall" ? "border-color:rgba(185,68,118,0.45);" : (g.risk > 0 ? "border-color:rgba(210,85,95,0.45);" : ""))}">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:6px;">
                <h4 style="margin:0;">${esc(g.name)}${isCurDir ? ' <span class="pill pill-jade">本月方向</span>' : ""}</h4>
                <span class="pill pill-cyan">${esc(g.place)}</span>
              </div>
              <p style="margin:0 0 8px;">${esc(g.desc)}</p>
              <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
                <span class="pill pill-gold">預估工錢 ~${estPay} 兩</span>
                ${g.grainReward > 0 ? `<span class="pill pill-jade">附粗糧 +${g.grainReward} 擔</span>` : ""}
                <span class="pill">耗體力 ${g.stamina}</span>
                <span class="pill">主看 ${statLabels[g.stat] || g.stat}</span>
                ${gExp > 0 ? `<span class="pill pill-jade">熟練 ${gExp} 次</span>` : ""}
                ${g.heavyForPregnant ? `<span class="pill pill-crimson">孕期忌重勞</span>` : ""}
                ${g.risk > 0 ? `<span class="pill pill-crimson">亂世遇匪風險</span>` : ""}
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button class="btn btn-sm ${isCurDir ? "btn-jade active" : (!!p.abductedByNpcId || lockedLit || dirLockedOther ? "" : "btn-gold")}" ${!!p.abductedByNpcId || lockedLit || dirLockedOther || isCurDir ? "disabled" : ""} onclick="GameEngine.setMonthlyWorkDirection('${g.id}', true)">${p.abductedByNpcId ? "家主遭擄" : (isCurDir ? "已定為本月方向" : (dirLockedOther ? "下月可改選" : (lockedLit ? `需文才 ${g.reqLit} 或秀才` : "定為本月打工方向")))}</button>
                <button class="btn btn-sm ${!!p.abductedByNpcId || lockedLit || lowStam ? "" : "btn-primary"}" ${!!p.abductedByNpcId || lockedLit || lowStam ? "disabled" : ""} onclick="GameEngine.doWorkGig('${g.id}')">${p.abductedByNpcId ? "家主遭擄暫不可上工" : (lockedLit ? `才學未達` : (lowStam ? `體力不足 (需 ${g.stamina})` : `立即上工 (-${g.stamina}體力)`))}</button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  function renderOverviewBody(st) {
    const facObj = COURT_FACTIONS.find(f => f.id === (st.courtFaction || "fac_none")) || COURT_FACTIONS[0];
    const discGrad = (st.graduatedLitDisciples || 0) + (st.graduatedMarDisciples || 0);
    const enshrinedCnt = (st.genealogy || []).filter(g => !g.alive && !g.expelled && !!g.enshrined).length;
    const activeDisCnt = (st.prefectures || []).filter(pr => !!pr.disaster).length;
    const guildOv = GameEngine.getMerchantGuildStatus(st);
    const pendingTaskCnt = st.monthlyTasks.filter(x => !x.done).length;
    const unreadLtrCnt = st.letters.filter(l => !l.replied).length;
    const sections = [
      {
        title: "立身興家 · 治產仕途",
        tiles: [
          { m: "work", t: "市井打工營生", d: `8 處亂世打工掙銀領糧 · 累計上工 ${st.workCountTotal || 0} 次` },
          { m: "clan", t: "宗族殿堂與子嗣", d: `第 ${st.generation} 代 · 子嗣 ${st.children.filter(c => c.alive && !c.expelled && !c.splitOut && !c.inPalace).length} 人 · 靈位 ${enshrinedCnt} 座 · 門生 ${discGrad} 人` },
          { m: "mansion", t: "祖宅府邸與藏書", d: `正房 Lv.${st.mansion.main_hall} · 藏書 ${(st.libraryBooks || []).length}/${GameEngine.getLibraryBookCap(st)} 冊 · 僕 ${st.servants || 0} · 衛 ${st.guards || 0}` },
          { m: "industry", t: "家族產業與商會", d: `商鋪 ${st.shops.length} 間 · 農莊 ${st.farms.length} 座 · ${guildOv.rank.title}(${guildOv.contribution}) · 商隊 ${st.caravansCompleted || 0} 次` },
          { m: "career", t: "科舉仕途與朝務", badge: pendingTaskCnt, d: `${st.player.retiredOfficial ? st.player.retiredOfficial.honorTitle : OFFICIAL_RANKS[st.player.officialRank].title} · ${facObj.name.split(" · ")[0]} · 待辦 ${pendingTaskCnt} 項` },
          { m: "military", t: "軍政封地與剿匪", d: `${NOBILITY_TITLES[st.player.nobilityRank].title} · 私兵 ${st.fief.troops} 人 · 封邑 ${Object.values(st.fief.buildings || {}).reduce((a, v) => a + (v || 0), 0)}/12 級` },
          { m: "items", t: "行囊坊市與古玩", d: `紅塵秘器 ${st.inventory.relics.length}/12 · 古玩珍藏 ${(st.clanAntiques || []).length}/${CLAN_ANTIQUES.length} 件` }
        ]
      },
      {
        title: "人脈情緣 · 九州交際",
        tiles: [
          { m: "people", t: `九州百業人物志`, d: `${NPC_PORTRAIT_CATALOG.length} 款立繪 · 十六行當 · 金蘭 ${st.npcs.filter(n => n.alive && n.isSwornBrother).length}/3 · 已結識 ${st.npcs.filter(n => n.met && n.alive).length} 人` },
          { m: "letters", t: "飛鴿傳書往來", badge: unreadLtrCnt, d: unreadLtrCnt > 0 ? `有 ${unreadLtrCnt} 封來信待親啟回覆` : `累計往復書信 ${st.letters.length} 封 · 暫無未讀` }
        ]
      },
      {
        title: "天下大勢 · 九州輿圖與時報",
        tiles: [
          { m: "map", t: "五季九州輿圖", d: `已收復 ${st.prefectures.filter(p => p.pacified).length}/13 郡 · 別院 ${(st.clanBranches || []).length}/4 處${activeDisCnt > 0 ? ` · 災情 ${activeDisCnt} 郡待賑` : ""}` },
          { m: "gazette", t: "今日《京報》", d: `${esc(st.gazette?.issue || "最新一期")} · 論說專電、商情與情報線索${(st.gazetteClues || []).length ? `（追蹤中 ${st.gazetteClues.length} 條）` : ""}` },
          { m: "rankings", t: "九州群英榜單", d: "天下世家榜、朝堂名臣榜、絕代風華榜、文武英才榜" }
        ]
      },
      {
        title: "典藏系統 · 紀事與存檔",
        tiles: [
          { m: "chronicle", t: "世家紀事冊與電子書", d: `紅塵記憶 ${st.memories.length} 篇 · 年報 ${(st.annualReports || []).length} 載 · 成就 ${st.achievements.length}/${ACHIEVEMENTS.length}` },
          { m: "settings", t: "設定、主題與存檔", d: `字號 ${st.settings.fontSize || 16}px · 本機存檔槽與 JSON 備份匯出入` }
        ]
      }
    ];
    return sections.map(sec => `
      <div class="overview-cat-title"><span>${sec.title}</span><span class="pill">${sec.tiles.length} 項</span></div>
      <div class="grid-3">
        ${sec.tiles.map(x => `
          <div class="sub-card overview-tile" role="button" tabindex="0" onclick="GameUI.openModal('${x.m}', 0)">
            <div class="overview-tile-head">
              <h4>${x.t}</h4>
              ${x.badge ? `<span class="pill pill-crimson">待辦 ${x.badge}</span>` : ""}
            </div>
            <p style="margin:0;">${x.d}</p>
          </div>
        `).join("")}
      </div>
    `).join("");
  }

  function renderDuelBody(st) {
    const d = st.activeDuel; if (!d) return "";
    const labels = d.mode === "debate" ? { attack: "銳辭直諫", scheme: "縱橫設局", defend: "援禮固守" } : { attack: "凌厲攻勢", scheme: "奇謀誘敵", defend: "穩守固陣" };
    const counters = { attack: "defend", scheme: "attack", defend: "scheme" };
    const recommended = counters[d.enemyIntent];
    const helpers = st.npcs
      .filter(n => n.alive && n.met && !n.abductedByNpcId && !(n.imprisonedMonths > 0) && !GameEngine.isBloodFeudEnemy(n) && (n.isSpouse || n.isSideConsort || n.isRetainer || n.isSwornBrother || (n.followed && (n.affinity || 0) >= 45)) && !(n.clanId === "clan_bandit" && !st.revenge?.resolved && (n.affinity || 0) < 85) && n.id !== d.npcId && (d.mode === "debate" || !n.pregnancy))
      .sort((a, b) => {
        const pri = x => (x.isSpouse ? 4 : (x.isSwornBrother ? 3 : (x.isSideConsort ? 2 : (x.isRetainer ? 1 : 0))));
        return (pri(b) - pri(a)) || ((b.affinity || 0) - (a.affinity || 0));
      });
    return `
      <div class="duel-arena">
        <div><div style="color:var(--gold-bright); font-weight:700; font-size:17px;">${esc(st.player.name)}</div><div style="font-size:14px; color:var(--text-sub);">戰力 ${d.playerPower} · 已勝 ${d.playerScore} 局</div></div>
        <div style="text-align:center;"><div class="pill pill-gold">第 ${d.round} / ${d.maxRounds} 回合</div><div style="font-size:13.5px; color:var(--crimson); margin-top:5px;">敵方蓄勢意圖：${labels[d.enemyIntent]}</div></div>
        <div style="text-align:right;"><div style="color:var(--crimson); font-weight:700; font-size:17px;">${esc(d.enemyName)}</div><div style="font-size:14px; color:var(--text-sub);">戰力 ${d.enemyPower} · 已勝 ${d.enemyScore} 局</div></div>
      </div>
      <div style="margin-bottom:12px; display:flex; gap:10px; align-items:center; flex-wrap:wrap; font-size:14.5px;">
        <span>助陣親友／伴侶：</span>
        <select onchange="GameEngine.setDuelAssistNpc(this.value)" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:6px 10px; border-radius:7px; font-size:14.5px;"><option value="">獨自迎戰</option>${helpers.map(h => { const rsH = GameEngine.getRomanceStage(h); const isBioKinH = GameEngine.isPlayerBioKin(h, st); const isBioBondH = isBioKinH && (h.affinity || 0) >= 85 && (h.synergy || 0) >= 50; const isSoul = !isBioKinH && !h.marriedToChildId && !h.isPriorGenElder && h.relation !== "先代長輩" && ((h.affinity || 0) >= 85 || (!rsH.isFriendshipOnly && !rsH.isTakenByOther && (h.romance || 0) >= 85)) && (h.synergy || 0) >= 50; const tag = h.isSwornBrother ? " · 金蘭同袍+20%" : (isBioBondH ? " · 血脈同心+20%" : (isSoul ? " · 靈魂知己+20%" : "")); const hTag = (d.mode !== "debate" && h.horseId) ? " · 駿馬+4" : ""; return `<option value="${h.id}" ${d.assistNpcId === h.id ? "selected" : ""}>${esc(h.name)}（好感 ${h.affinity}${tag}${hTag}）</option>`; }).join("")}</select>
        <button class="btn btn-sm btn-primary" onclick="GameUI.autoResolveDuel()">一鍵策略快算</button>
      </div>
      <div class="grid-3" style="margin-bottom:12px;">${["attack", "scheme", "defend"].map(mv => { const isRec = mv === recommended; const isWeak = counters[mv] === d.enemyIntent; return `<button type="button" class="choice-card" style="text-align:center; ${isRec ? "border-color:var(--jade);" : (isWeak ? "border-color:var(--crimson);" : "")}" onclick="GameUI.stepDuel('${mv}', null)"><div class="cc-title">${labels[mv]}</div><div class="cc-meta" style="color:${isRec ? "var(--jade)" : (isWeak ? "var(--crimson)" : "var(--text-sub)")}">${isRec ? "推薦剋制 (+28%)" : (isWeak ? "遭敵反制 (-22%)" : "勢均力敵")}</div></button>`; }).join("")}</div>
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;"><button class="btn btn-sm btn-gold" ${d.usedUltimates.secret ? "disabled" : ""} onclick="GameUI.stepDuel('${recommended}', 'secret')">絕技 · 家傳秘學 (+24)</button><button class="btn btn-sm btn-plum" ${d.usedUltimates.partner || !d.assistNpcId ? "disabled" : ""} onclick="GameUI.stepDuel('${recommended}', 'partner')">合擊 · 親友助陣</button>${d.mode === "combat" ? `<button class="btn btn-sm btn-crimson" ${d.usedUltimates.army || (st.fief.troops || 0) <= 0 ? "disabled" : ""} onclick="GameUI.stepDuel('${recommended}', 'army')">${(st.fief.troops || 0) <= 0 ? "陣法 · 私兵齊出 (無私兵)" : "陣法 · 私兵齊出"}</button>` : ""}</div>
      <div class="duel-log">${d.log.map(x => `<div>${esc(x)}</div>`).join("")}</div>
    `;
  }

  function stepDuel(move, ult) { const res = GameEngine.playDuelRound(move, ult); if (res && res.finished) { uiState.activeModal = null; $("modal-backdrop").classList.add("hidden"); } }
  function autoResolveDuel() {
    const st = GameEngine.getState(); const counters = { attack: "defend", scheme: "attack", defend: "scheme" };
    while (st.activeDuel) {
      const d = st.activeDuel;
      const rec = counters[d.enemyIntent] || "attack";
      const ult = !d.usedUltimates.secret
        ? "secret"
        : (!d.usedUltimates.partner && d.assistNpcId && d.assistNpcId !== d.npcId
          ? "partner"
          : (d.mode === "combat" && !d.usedUltimates.army && (st.fief.troops || 0) > 0 ? "army" : null));
      const res = GameEngine.playDuelRound(rec, ult);
      if (res && res.finished) break;
    }
    uiState.activeModal = null; $("modal-backdrop").classList.add("hidden");
  }

  function showToast({ kind = "gold", title = "", body = "", letterId = null }) {
    const box = $("toast-container");
    const div = document.createElement("div");
    div.className = `toast-item toast-${kind}`;
    div.innerHTML = `<div class="toast-title"><span>${esc(title)}</span><span style="cursor:pointer; opacity:0.7;">×</span></div><div class="toast-body">${esc(body)}</div>${letterId ? `<div style="margin-top:8px; text-align:right;"><button class="btn btn-sm btn-plum">立即查閱回覆</button></div>` : ""}`;
    div.querySelector(".toast-title span:last-child").onclick = () => div.remove();
    if (letterId) div.querySelector("button").onclick = () => { div.remove(); openModal("letters", 0); };
    while (box.children.length >= 4) box.lastElementChild.remove();
    box.prepend(div);
    setTimeout(() => { if (div.parentNode) div.remove(); }, 5500);
  }

  function triggerCustomPortrait(target) { uiState.customPortraitTarget = target; $("custom-portrait-input").click(); }
  function downloadFile(filename, content, mime) { const blob = new Blob([content], { type: mime }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
  function downloadSaveJson() { const st = GameEngine.getState(); if (!st) return; downloadFile(`${st.clanName}_第${st.date.year}年_存檔.json`, GameEngine.exportJsonString(), "application/json"); }
  function importIngameJson(input) { const file = input.files[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { const ok = GameEngine.importJsonString(reader.result); if (ok) closeModal(); else showToast({ kind: "crimson", title: "匯入失敗", body: "JSON 存檔無法解析。" }); }; reader.readAsText(file); }
  function downloadNovel(fmt) {
    const st = GameEngine.getState(); if (!st) return;
    if (fmt === "html") downloadFile(`${st.clanName}_百年世家傳記.html`, GameEngine.exportNovelHtml(), "text/html;charset=utf-8");
    else {
      const facObj = COURT_FACTIONS.find(f => f.id === (st.courtFaction || "fac_none")) || COURT_FACTIONS[0];
      const pastLines = (st.pastHeads || []).length
        ? st.pastHeads.map(h => `- 第${h.generation}代「${h.name}」（${h.epitaph}）｜在位第${h.reignStart}-${h.reignEnd}年｜${h.officialTitle}·${h.nobilityTitle}`)
        : ["- 首代創業家主當政中"];
      const classicsStr = (st.clanClassics || []).length ? st.clanClassics.map(c => c.name).join("、") : "尚未著書";
      const heirloomsStr = (st.clanHeirlooms || []).length ? st.clanHeirlooms.map(id => CLAN_HEIRLOOMS.find(x => x.id === id)?.name || id).join("、") : "尚未收錄";
      const plaquesStr = (st.clanPlaques || []).length ? st.clanPlaques.map(id => IMPERIAL_PLAQUES.find(x => x.id === id)?.name || id).join("、") : "尚未獲頒";
      const antiquesStr = (st.clanAntiques || []).length ? st.clanAntiques.map(id => CLAN_ANTIQUES.find(x => x.id === id)?.name || id).join("、") : "尚未收錄";
      const branchesStr = (st.clanBranches || []).length ? st.clanBranches.map(id => PREFECTURES.find(pr => pr.id === id)?.name || id).join("、") : "尚未設立";
      const fiefBuiltTxt = FIEF_BUILDINGS.filter(fb => (st.fief?.buildings?.[fb.id] || 0) > 0).map(fb => `${fb.name} Lv.${st.fief.buildings[fb.id]}`);
      const fiefStr = fiefBuiltTxt.length ? fiefBuiltTxt.join("、") : "尚未興建";
      const tombsStr = (st.clanTombs || []).length ? st.clanTombs.map(id => ANCESTRAL_TOMBS.find(x => x.id === id)?.name || id).join("、") : "尚未興建";
      const minesStr = (st.clanMines || []).length ? st.clanMines.map(id => CLAN_MINES.find(x => x.id === id)?.name || id).join("、") : "尚未領採";
      const enshrinedStr = (st.genealogy || []).filter(g => !g.alive && !g.expelled && !!g.enshrined).map(g => `${g.name}(第${g.generation}代)`).join("、") || "尚未供奉";
      const elderTxt = GameEngine.getElderStatesmanBonus(st);
      const guildTxt = GameEngine.getMerchantGuildStatus(st);
      const activeBgTxt = GameEngine.resolveActiveBodyguard(st);
      const bgLabelTxt = activeBgTxt ? activeBgTxt.name : (st.bodyguard ? `${st.bodyguard.name}（暫離值）` : "未委任");
      const palTotTxt = (st.palaceConsorts || []).length;
      const palAliveTxt = (st.palaceConsorts || []).filter(pc => pc.alive !== false).length;
      const palLabelTxt = palTotTxt > palAliveTxt ? `在宮 ${palAliveTxt} 人（累計 ${palTotTxt} 人）` : `${palAliveTxt} 人`;
      const annualTxt = (st.annualReports || []).length
        ? ["", "=== 歷年世家歲末總帳考評錄 ===", ...st.annualReports.slice().reverse().map(r => `- 第${r.year}年(${r.eraName})｜${r.clanTierTitle}｜銀${r.silver}/族庫${r.treasury}/糧${r.grain}/聲望${r.reputation}｜${r.summary}`)]
        : [];
      const milestonesTxt = (st.clanMilestones || []).length
        ? ["", "=== 百年世家里程碑大事記 ===", ...st.clanMilestones.slice().reverse().map(m => `- 第${m.year}年${m.month}月【${m.tag}】${m.title}：${m.desc}`)]
        : [];
      const lines = [
        `《${st.clanName}百年世家傳記》`,
        `現任家主：${st.player.name}${st.player.courtesyName ? `（字${st.player.courtesyName}）` : ""}（第${st.generation}代 · ${st.player.role}${GameEngine.getGenerationChar(st.generation, st) ? ` · ${GameEngine.getGenerationChar(st.generation, st)}字輩` : ""}）｜宗族字輩詩：${st.clanGenerationPoem || "尚未刻定"}｜朝堂立場：${facObj.name}｜成就：${(st.achievements || []).length}/${ACHIEVEMENTS.length}`,
        "", "=== 宗祠歷代家主與鎮族基業 ===", ...pastLines,
        `鎮族家學典籍：${classicsStr}`, `宗祠傳家重器：${heirloomsStr}`, `朝廷勅賜御匾：${plaquesStr}`,
        `祖陵墓園：${tombsStr}`, `宗祠供奉靈位：${enshrinedStr}`, `山場礦脈：${minesStr}`,
        `傳世古玩書畫：${antiquesStr}`, `九州外郡別院：${branchesStr}`, `爵位封邑基業：${fiefStr}`,
        `出師門生故吏：文生 ${st.graduatedLitDisciples || 0} 人 · 武徒 ${st.graduatedMarDisciples || 0} 人 ｜ 府邸園林雅景：${(st.clanGardens || []).length}/${MANSION_GARDENS.length} 處（環境值 ${GameEngine.getMansionEnvironmentScore(st)}） ｜ 藏書閣珍藏：${(st.libraryBooks || []).length}/6 冊（自動借閱 ${st.libraryAutoReadsDone || 0} 次） ｜ 舉薦幕僚：${st.advisorsRecommended || 0} 次 ｜ 同姓分家別房：${(st.cadetHouses || []).length} 房 ｜ 當鋪周轉：${st.pawnOpsDone || 0} 次 ｜ 鏢局押運凱旋：${st.escortCaravansDone || 0} 次 ｜ 御旨子嗣賜婚：${st.imperialChildMatchesDone || 0} 樁 ｜ 圍場秋獮狩獵：${st.huntsCompleted || 0} 次 ｜ 御史巡按察吏：${st.censorInspectsDone || 0} 次 ｜ 農莊肥田豐收：${st.farmFertilizesDone || 0} 季 ｜ 朝堂同僚雅宴：${st.colleagueBanquetsDone || 0} 席（醉夜秘情 ${st.homeBanquetAffairs || 0} 段） ｜ 致仕元老遺澤：${elderTxt.count} 世（文科+${elderTxt.examBonus}%/升官+${elderTxt.promoBonus}%） ｜ 九州商會：${guildTxt.rank.title}（貢獻 ${guildTxt.contribution}） ｜ 六部親批：${st.ministryDecreesDone || 0} 次 ｜ 救災活民：${st.disastersRelieved || 0} 次 ｜ 暗探密令：${st.spyMissionsDone || 0} 次 ｜ 名山求學：${st.academyStudiesDone || 0} 次 ｜ 戲班開戲：${st.clanTroupe?.playsDone || 0} 場 ｜ 良緣自薦：${st.selfMatchApproved || 0} 樁 ｜ 盛會奪魁：${st.tournamentsWon || 0} 次 ｜ 秘坊名品：${st.craftsProduced || 0} 批 ｜ 擂台招親大會：${st.matchContestsDone || 0} 場 ｜ 私家釀酒坊：${st.winesBrewedDone || 0} 壇 ｜ 御前奏疏：${st.memorialsDone || 0} 封 ｜ 茶肆雅聚：${st.teahouseVisitsDone || 0} 次 ｜ 馬廄名駒：${st.clanHorsesOwned || 0} 匹 ｜ 封邑營建闢土：${st.fiefProjectsDone || 0} 次 ｜ 入宮君侍：${palLabelTxt} ｜ 祠廟上香：${st.templeWorshipsDone || 0} 次 ｜ 主政郡城營建：${st.civicBuildsDone || 0} 次 ｜ 私獄緝捕結案：${st.prisonersHandled || 0} 人 ｜ 私塾名師講席：${st.masterLecturesDone || 0} 場 ｜ 私兵軍械強化：${Object.values(st.troopArmaments || {}).reduce((a, v) => a + (v || 0), 0)}/12 階 ｜ 州郡吏治斷案：${st.casesJudgedDone || 0} 宗 ｜ 別院遠程貨殖：${st.branchTradesDone || 0} 次 ｜ 勤王軍糧協防：${st.warSupportsDone || 0} 次 ｜ 藥廬自煉成藥：${st.medicinesCraftedDone || 0} 批 ｜ 冠禮壽典：${st.grandRitesDone || 0} 次 ｜ 貼身親衛：${bgLabelTxt} ｜ 宗族治喪歸葬：${st.funeralsHeldDone || 0} 次 ｜ 同盟虎符借兵：${st.allyTroopsDone || 0} 次 ｜ 恩蔭補官：${st.hereditaryOfficesDone || 0} 次 ｜ 門生故吏奧援：${st.discipleRalliesDone || 0} 次 ｜ 宴會閣四季雅集：${st.seasonalPartiesDone || 0} 場 ｜ 農莊朝廷採辦：${st.farmProcurementsDone || 0} 單 ｜ 暗探情報反制：${st.spyCounterOpsDone || 0} 次 ｜ 大運河漕運包船：${st.canalFleetsDone || 0} 航 ｜ 書畫古玩雅鑒：${st.appraisalSalonsDone || 0} 場`,
        ...milestonesTxt,
        ...annualTxt,
        "", "=== 紅塵溫存記憶 ===", ...st.memories.slice().reverse().flatMap(m => [`\n【${m.dateStr} · ${m.title}】`, ...m.paragraphs]),
        "\n=== 世家大事編年史 ===", ...st.logs.slice().reverse().map(l => `[${l.dateStr}] ${l.text}`)
      ];
      downloadFile(`${st.clanName}_百年世家傳記.txt`, lines.join("\n"), "text/plain;charset=utf-8");
    }
  }
  function returnToTitle() { GameEngine.pauseTimer(); closeModal(); $("game-shell").classList.add("hidden"); $("creation-screen").classList.remove("hidden"); initCreationScreen(); }

  function initParticles() {
    const canvas = $("particle-canvas"); const ctx = canvas.getContext("2d"); const pts = [];
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    window.addEventListener("resize", resize); resize();
    for (let i = 0; i < 34; i++) pts.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, r: 1.5 + Math.random() * 2.6, vx: -0.3 + Math.random() * 0.6, vy: 0.35 + Math.random() * 0.75, a: 0.25 + Math.random() * 0.5 });
    function loop() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const st = GameEngine.getState(); const season = st ? st.date.season : "冬";
      const colors = { "春": "rgba(244,180,206,", "夏": "rgba(235,215,130,", "秋": "rgba(226,130,90,", "冬": "rgba(230,238,250," };
      const col = colors[season] || colors["冬"];
      for (const p of pts) {
        p.x += p.vx + Math.sin(p.y * 0.01) * 0.25; p.y += p.vy;
        if (p.y > canvas.height + 10) { p.y = -10; p.x = Math.random() * canvas.width; }
        if (p.x < -10) p.x = canvas.width + 10; if (p.x > canvas.width + 10) p.x = -10;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fillStyle = col + p.a + ")"; ctx.fill();
      }
      requestAnimationFrame(loop);
    }
    loop();
  }

  function setChildFilter(mode) { uiState.childFilter = mode || "all"; renderActiveModal(); }
  function setGeneFilter(mode) { uiState.geneFilter = mode || "all"; renderActiveModal(); }
  function setSubTab(key, idx) {
    if (!uiState.subTabs) uiState.subTabs = {};
    uiState.subTabs[key] = idx;
    renderActiveModal();
    const bodyEl = $("modal-body");
    if (bodyEl) bodyEl.scrollTop = 0;
  }

  return {
    init, openModal, closeModal, openLightbox, openNpcDetail, openIntimacyModal, openNpIntimacyModal, openFestivalInviteModal, submitFestivalInvite, setMobilePane,
    pickEventChoice, setIntimacyField, toggleNpPartner, resetIntimacyResult, confirmIntimacy, triggerMonthlyRoom, setMonthlyRoomRole, setChildFilter, setGeneFilter, setSubTab,
    selectMapPref, claimGazetteIntro, trackGazetteLead, untrackGazetteLead, investigateGazetteLead, claimGazetteAd, claimGazetteLiterary, spendLegacy, updateSetting,
    stepDuel, autoResolveDuel, triggerCustomPortrait,
    downloadSaveJson, importIngameJson, downloadNovel, returnToTitle, renderActiveModal
  };
})();

window.addEventListener("DOMContentLoaded", () => GameUI.init());
