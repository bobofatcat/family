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
    chroniclePregOnly: false,
    chronicleLogSearch: "",
    chronicleLogCat: "all",
    chronicleAchFilter: "all",
    customPortraitTarget: null,
    monthlyRoomRole: "auto",
    intimacyConfig: {
      npcId: null,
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
        <button class="btn btn-sm btn-jade" onclick="GameEngine.performOccupationAction('${id}','peddler_buy_gift')">平價買艾草香囊 (28兩 · 省14兩)</button>
        <button class="btn btn-sm btn-primary" onclick="GameEngine.performOccupationAction('${id}','peddler_buy_med')">平價買金瘡玉露膏 (50兩 · 省25兩)</button>
      `;
    } else if (npc.occId === "occ_pawnbroker") {
      const hasAssets = (st.mansion.main_hall || 0) >= 1 || st.shops.length > 0 || st.farms.length > 0;
      const pawnYield = hasAssets ? 240 : 90;
      const pawnDone = st.pawnUsedMonth === monthStamp || npc.occUsedThisMonth;
      const treasureDone = npc.pawnTreasureMonth === monthStamp;
      buttons = `
        <button class="btn btn-sm btn-gold" ${pawnDone ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','pawn_emergency')">${pawnDone ? "本月已典當周轉" : `典當救急換現 (+${pawnYield}兩 · 聲望-8)`}</button>
        <button class="btn btn-sm btn-primary" ${treasureDone ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','pawn_treasure')">${treasureDone ? "本月流當珍品已售罄" : "淘購落魄世家流當珍寶 (160兩)"}</button>
      `;
    } else if (npc.occId === "occ_broker") {
      const caps = GameEngine.getMansionCaps();
      buttons = `
        <button class="btn btn-sm btn-jade" ${(st.servants || 0) >= caps.maxServants ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','broker_hire_servant')">僱傭男僕 (120兩 · ${st.servants || 0}/${caps.maxServants})</button>
        <button class="btn btn-sm btn-primary" ${(st.guards || 0) >= caps.maxGuards ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','broker_hire_guard')">僱傭府邸護院 (160兩 · ${st.guards || 0}/${caps.maxGuards})</button>
      `;
    } else if (npc.occId === "occ_graincloth") {
      const era = GameEngine.getDynastyEra();
      const gCost = Math.round(70 * (era.grainPriceMult || 1.0));
      buttons = `
        <button class="btn btn-sm btn-jade" onclick="GameEngine.performOccupationAction('${id}','grain_wholesale')">批發價囤米糧 (${gCost}兩 → 糧草 +55)</button>
        <button class="btn btn-sm btn-primary" onclick="GameEngine.performOccupationAction('${id}','grain_tip')">打聽下月行市漲跌 (40兩 · 商才 +2)</button>
      `;
    } else if (npc.occId === "occ_storyteller") {
      buttons = `
        <button class="btn btn-sm btn-primary" onclick="GameEngine.performOccupationAction('${id}','story_gossip')">打賞茶資探秘辛與血仇線索 (35兩)</button>
      `;
    } else if (npc.occId === "occ_matchmaker") {
      const pureMarried = st.modeId === "pure_love" && st.npcs.some(n => n.alive && n.isSpouse);
      buttons = `
        <button class="btn btn-sm btn-plum" ${pureMarried ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','match_list')">${pureMarried ? "純愛已婚無須索冊" : "索取高門適婚名流名冊 (45兩 · 結識2人)"}</button>
        <button class="btn btn-sm btn-primary" ${pureMarried || st.matchmakerDiscount ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','match_discount')">${pureMarried ? "純愛已婚無須託媒" : `託媒牽線說合 (80兩 · 下次提親減門檻且七折${st.matchmakerDiscount ? " · 已啟用" : ""})`}</button>
      `;
    } else if (npc.occId === "occ_beggar") {
      const digDone = st.treasureDigMonth === monthStamp;
      buttons = `
        <button class="btn btn-sm btn-jade" ${npc.occUsedThisMonth ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','beggar_alms')">${npc.occUsedThisMonth ? "本月已施捨濟貧" : "施捨碎銀濟貧 (25兩 · 得情報/藏寶碎片/高人奇遇)"}</button>
        <button class="btn btn-sm btn-primary" ${(st.treasureFragments || 0) < 3 || digDone ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','beggar_dig')">${digDone ? "本月已出山掘寶" : `尋幽掘寶 (殘片 ${st.treasureFragments || 0}/3)`}</button>
      `;
    } else if (npc.occId === "occ_healer") {
      const detoxCost = npc.prefId === st.currentPrefId ? 36 : 50;
      buttons = `
        <button class="btn btn-sm btn-jade" onclick="GameEngine.performOccupationAction('${id}','healer_cure')">把脈施針調理安胎 (60兩 · 健康全滿)</button>
        <button class="btn btn-sm btn-plum" onclick="GameEngine.performOccupationAction('${id}','healer_fertility')">特價求購麒麟送子湯 (190兩 · 受孕+25%)</button>
        <button class="btn btn-sm btn-jade" onclick="GameEngine.performOccupationAction('${id}','healer_contraceptive')">特價求購玉露避子湯 (65兩 · 受孕0%)</button>
        <button class="btn btn-sm btn-primary" onclick="GameEngine.performOccupationAction('${id}','healer_longevity')">求購龜齡延壽丹 (520兩 · 壽元+12年)</button>
        ${(st.gambleAddiction || 0) > 0 ? `<button class="btn btn-sm btn-gold" onclick="GameEngine.performOccupationAction('${id}','healer_detox_gamble')">清心針灸戒賭 (${detoxCost}兩 · 賭癮歸零)</button>` : ""}
      `;
    } else if (npc.occId === "occ_diviner") {
      const caps = GameEngine.getMansionCaps();
      const fsCost = GameEngine.getFengshuiCost();
      buttons = `
        <button class="btn btn-sm btn-gold" onclick="GameEngine.performOccupationAction('${id}','diviner_child')">年度幼子批命開竅 (100兩 · 每子每年一次)</button>
        <button class="btn btn-sm btn-primary" ${(st.fengshui || 0) >= caps.maxFengshui ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','diviner_fengshui')">${(st.fengshui || 0) >= caps.maxFengshui ? `風水已滿級 Lv.${caps.maxFengshui}` : `勘察祖墳龍脈風水 (${fsCost}兩 · Lv.${st.fengshui || 0}/${caps.maxFengshui})`}</button>
      `;
    } else if (npc.occId === "occ_gambler") {
      const gambleCapped = st.gambleMonthStamp === monthStamp && (st.gambleCountMonth || 0) >= 3;
      buttons = `
        <button class="btn btn-sm btn-primary" ${gambleCapped ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','gamble_small')">${gambleCapped ? "本月賭局已歇 (3/3)" : "小押一局 (100兩 · 贏得200兩)"}</button>
        <button class="btn btn-sm btn-crimson" ${gambleCapped ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','gamble_big')">${gambleCapped ? "本月賭局已歇 (3/3)" : `豪擲千金 (300兩 · 贏得600兩 · 賭癮 ${st.gambleAddiction || 0}%)`}</button>
      `;
    } else if (npc.occId === "occ_courtesan") {
      const isTabooCrt = !!(npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩");
      const hasMainCrt = st.npcs.some(n => n.alive && n.isSpouse);
      const pureBlockedCrt = st.modeId === "pure_love" && hasMainCrt && !npc.isSpouse;
      if (npc.isSpouse || npc.isSideConsort) {
        buttons = `<span class="pill pill-jade">佳人已脫籍入府安居，無須再赴松竹館包場點曲</span>`;
      } else if (isTabooCrt) {
        buttons = `<span class="pill">尊禮守序 · 不可赴風月場點曲</span>`;
      } else if (pureBlockedCrt) {
        buttons = `<span class="pill pill-plum">純愛專情誓約 · 既已迎立正室不赴風月場</span>`;
      } else {
        buttons = `
          <button class="btn btn-sm btn-plum" onclick="GameEngine.performOccupationAction('${id}','courtesan_music')">松竹館包場點曲 (90兩 · 好感+14 · 結識權貴)</button>
          <button class="btn btn-sm btn-primary" onclick="GameEngine.performOccupationAction('${id}','courtesan_redeem')">千金贖身迎入府 (好感55 · 380兩)</button>
        `;
      }
    } else if (npc.occId === "occ_thug") {
      buttons = `
        <button class="btn btn-sm btn-crimson" ${npc.occUsedThisMonth ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','thug_intimidate')">${npc.occUsedThisMonth ? "本月已交涉此地痞" : "武力震懾街頭地痞 (-12體力 · 贏聲望銀兩線索)"}</button>
        <button class="btn btn-sm btn-gold" ${npc.occUsedThisMonth ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','thug_bribe')">${npc.occUsedThisMonth ? "本月已交涉此眼線" : "暗中收買山賊眼線 (70兩 · 必得線索+1)"}</button>
      `;
    } else if (npc.occId === "occ_official") {
      buttons = `
        <button class="btn btn-sm btn-jade" ${npc.occUsedThisMonth ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','official_discuss')">${npc.occUsedThisMonth ? "本月已往來朝務" : "登門請益朝政 (30兩 · 10體力 · 政績+25+)"}</button>
        <button class="btn btn-sm btn-gold" ${npc.occUsedThisMonth || npc.affinity < 40 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','official_clear_name')">託請同僚消忌 (需好感40 · 75兩 · 忌憚-12)</button>
      `;
    } else if (npc.occId === "occ_general") {
      buttons = `
        <button class="btn btn-sm btn-jade" ${npc.occUsedThisMonth ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','general_drill')">${npc.occUsedThisMonth ? "本月已論兵往來" : "請教沙場兵略 (35兩 · 10體力 · 軍功+22)"}</button>
        <button class="btn btn-sm btn-gold" ${npc.occUsedThisMonth || npc.affinity < 35 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','general_escort')">商借邊軍過所護商 (需好感35 · 60兩 · 淨賺+45/糧+12)</button>
      `;
    } else if (npc.occId === "occ_noble") {
      buttons = `
        <button class="btn btn-sm btn-plum" ${npc.occUsedThisMonth ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','noble_salon')">${npc.occUsedThisMonth ? "本月已赴雅集" : "共赴清流詩畫雅集 (30兩 · 藝才+2 · 聲望+22)"}</button>
        <button class="btn btn-sm btn-gold" ${npc.occUsedThisMonth || npc.affinity < 45 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','noble_co_invest')">世家合股聯營商單 (需好感45 · 10體力 · 分紅銀)</button>
      `;
    } else if (npc.occId === "occ_bandit") {
      buttons = `
        <button class="btn btn-sm btn-crimson" onclick="GameEngine.performOccupationAction('${id}','bandit_clash')">直面交鋒 · 沙場武道決戰</button>
      `;
    }

    if (!buttons) return "";
    return `
      <div class="sub-card" style="margin-bottom:14px; border-color:rgba(124,198,235,0.42); background:rgba(20,30,48,0.9);">
        <h4>行當職業專屬互動 · ${esc(occ.name)} <span class="pill pill-cyan">${esc(occ.category)}</span></h4>
        <p>${esc(occ.desc)}</p>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">${buttons}</div>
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
        st.pendingPrologue = null;
      }
    } else if (type === "update") {
      renderDashboard();
      if (uiState.activeModal && uiState.activeModal !== "intimacy_result") renderActiveModal();
    } else if (type === "timer") {
      renderBanner();
    } else if (type === "toast") {
      showToast(payload);
    } else if (type === "event") {
      openEventModal(payload);
    } else if (type === "eventIntimacy") {
      uiState.intimacyConfig = {
        npcId: payload.npcId,
        playerActsAs: payload.playerActsAs,
        sceneKey: payload.sceneKey || "chamber",
        relicId: "",
        useAphrodisiac: false,
        useFertility: false,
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
        if (uiState.customPortraitTarget === "player") st.player.customPortrait = reader.result;
        else { const npc = st.npcs.find(n => n.id === uiState.customPortraitTarget); if (npc) npc.customPortrait = reader.result; }
        showToast({ kind: "jade", title: "自訂立繪已套用", body: "已更換角色頭像，存檔將一併保留。" });
        renderDashboard();
        if (uiState.activeModal) renderActiveModal();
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
    $("btn-clan-badge").textContent = `${st.clanName} · 第 ${st.generation} 代（${tier.title}）`;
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
    const curFest = SEASONAL_FESTIVALS[st.date.month];
    const festReady = curFest && st.festivalDoneMonth !== (st.date.year * 100 + st.date.month);

    const pregBanner = p.pregnancy ? `
      <div style="margin-top:10px; padding:10px 12px; border-radius:9px; background:rgba(165,56,102,0.22); border:1px solid var(--border-plum); font-size:14px;">
        <div style="display:flex; justify-content:space-between; color:#f8bdd4; font-weight:700;">
          <span>有孕在身（第 ${Math.floor(p.pregnancy.days / 30) + 1} 月）</span>
          <span>胎象 ${Math.round(p.pregnancy.fetalHealth)}%</span>
        </div>
        <div style="font-size:13px; color:var(--text-main); margin:4px 0 6px;">胎兒生父：${esc(p.pregnancy.fatherName)} · 距臨盆尚餘 ${Math.max(1, 280 - p.pregnancy.days)} 日</div>
        <div class="progress-track"><div class="progress-fill fill-plum" style="width:${Math.min(100, Math.round(p.pregnancy.days / 2.8))}%"></div></div>
        <div style="margin-top:8px; display:flex; gap:8px;">
          <button class="btn btn-sm btn-plum" onclick="GameEngine.useItem('med_fetus')">服紫蘇安胎飲 (${st.inventory.items.med_fetus || 0})</button>
          <button class="btn btn-sm" onclick="GameEngine.setPersonalAction('rest')">靜養安胎</button>
        </div>
      </div>
    ` : "";

    const act = st.currentAction;
    const bondNpc = act.type === "bond" ? st.npcs.find(n => n.id === act.targetNpcId) : null;
    const actionDefs = [
      { id: "work_casual", title: "市井打零工", sub: "零本錢掙血汗銀與粗糧" },
      { id: "socialize", title: "外出結交", sub: "茶肆長街偶遇市井名士" },
      { id: "repair", title: "修繕祖宅", sub: "清理廢墟拾遺銀線索" },
      { id: "study", title: "攻讀經史", sub: "提升文才計謀備科舉" },
      { id: "martial", title: "演武強身", sub: "提升武藝健康備剿匪" },
      { id: "commerce", title: "市井貨殖", sub: "提升商才兼賺碎銀" },
      { id: "arts", title: "琴棋書畫", sub: "提升藝才魅力與心情" },
      { id: "investigate", title: "暗查血仇", sub: "追尋黑風寨滅門鐵證" },
      { id: "rest", title: p.pregnancy ? "靜心安胎" : "休養生息", sub: p.pregnancy ? "穩固胎象恢復氣血" : "恢復體力健康心情" }
    ];

    const leftHtml = `
      <div class="card">
        <div class="hero-top" id="hero-open-detail">
          <img class="hero-avatar" src="${getPlayerPortrait(p)}" alt="${esc(p.name)}" title="點擊檢視家主詳情或更換自訂立繪">
          <div class="hero-meta">
            <div class="hero-name-row">
              <span class="hero-name">${esc(p.name)}</span>
              <span class="pill pill-plum">${p.role}</span>
              <span class="pill pill-gold">${p.age}/${maxLife}歲</span>
            </div>
            <div class="hero-sub">
              ${offObj.pin} ${offObj.title}${p.nobilityRank > 0 ? ` · ${nobObj.title}` : ""} · ${p.examTitle || examObj.title}
            </div>
            <div class="hero-sub">祖宅：${homePref.name}（正房 Lv.${st.mansion.main_hall}） · 身在：${curPref.name}</div>
            <div class="hero-sub" style="color:var(--plum);">異瞳絕色 · 魅力「${GameEngine.getAttributeTier("cha", p.stats.cha)}」 · <span class="pill ${vInfo.pillClass}" style="padding:1px 6px; font-size:12px;">${vInfo.shortLabel}</span></div>
          </div>
        </div>
        <div class="trait-row" style="margin-top:10px;">${renderCategorizedTraits(p, 4)}</div>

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
          <div class="gauge-chip" title="≥75 每月聲望+14、科舉+4%、提親門檻-5；≤15 每月忌憚+2、科舉-4%"><span>清譽</span><b style="color:${(p.gauges.cleanRep || 0) >= 75 ? "var(--jade)" : ((p.gauges.cleanRep || 0) <= 15 ? "var(--crimson)" : "")}">${Math.round(p.gauges.cleanRep)}</b></div>
          <div class="gauge-chip" title="每 12 點提供朝堂策論戰力 +1"><span>權勢</span><b>${Math.round(p.gauges.influence)}</b></div>
          <div class="gauge-chip" title="≥60 拜訪、雅約與暖閣歡好好感 +10%，外出結交增速 +15%"><span>艷名</span><b style="color:${(p.gauges.allure || 0) >= 60 ? "var(--plum)" : ""}">${Math.round(p.gauges.allure)}</b></div>
          <div class="gauge-chip"><span>風水</span><b style="color:var(--gold)">Lv.${st.fengshui || 0}</b></div>
          <div class="gauge-chip"><span>傷病</span><b style="color:${p.gauges.injury > 0 ? "var(--crimson)" : ""}">${Math.round(p.gauges.injury)}</b></div>
          <div class="gauge-chip"><span>僕/衛</span><b>${st.servants || 0}/${st.guards || 0}</b></div>
          <div class="gauge-chip"><span>情動</span><b style="color:var(--plum)">${Math.round(p.gauges.lust)}</b></div>
          <div class="gauge-chip"><span>和睦</span><b>${Math.round(p.gauges.harmony)}</b></div>
        </div>
        <div style="margin-top:8px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; font-size:12.5px; color:var(--text-sub); padding:6px 9px; border-radius:7px; background:rgba(12,16,26,0.72); border:1px solid ${(p.gauges.wanted || 0) >= 40 ? "rgba(218,74,90,0.55)" : "rgba(229,193,123,0.2)"};">
          <span title="每 15 點增朝堂策論戰力 +1；≥80 減緩賭癮增速；≥85 每月自然穩心情 +3">定力 <strong style="color:var(--cyan);">${Math.round(p.gauges.composure || 50)}</strong></span>
          <span>傳家寶 <strong style="color:var(--gold-bright);">${(st.clanHeirlooms || []).length}/4</strong></span>
          ${(p.gauges.wanted || 0) > 0
            ? `<span style="color:${(p.gauges.wanted || 0) >= 40 ? "var(--crimson)" : "var(--gold)"}; font-weight:700;" title="忌憚≥50吏部將暫緩升遷；≥60每月遭御史彈劾罰銀扣望；可透過朝官消忌、暗探闢謠或維持清譽≥50逐月化解">朝廷忌憚 ${Math.round(p.gauges.wanted)}${(p.gauges.wanted || 0) >= 50 ? "（升遷暫緩）" : ""}</span>`
            : `<span style="color:var(--jade);">朝廷無忌</span>`}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="card-title">世家血仇與門庭進程</span>
          <button class="btn btn-sm" onclick="GameUI.openModal('clan', 3)">血仇卷宗</button>
        </div>
        <div style="font-size:14px; color:var(--text-sub); margin-bottom:7px; display:flex; justify-content:space-between;">
          <span>${st.revenge.resolved ? "滅門沉冤已徹底昭雪" : `黑風寨滅門線索（第 ${st.revenge.act}/5 卷）`}</span>
          <strong style="color:${st.revenge.resolved ? "var(--jade)" : "var(--crimson)"}">${st.revenge.clues}/15</strong>
        </div>
        <div class="progress-track" style="margin-bottom:10px;"><div class="progress-fill ${st.revenge.resolved ? "fill-jade" : "fill-crimson"}" style="width:${Math.min(100, Math.round(st.revenge.clues / 15 * 100))}%"></div></div>
        <div style="font-size:13.5px; color:var(--text-sub); margin-bottom:5px;">
          本年大勢：<strong style="color:var(--gold-bright);">${esc(trend.name)}</strong>
        </div>
        <div style="font-size:13px; color:var(--cyan); margin-bottom:7px;">
          亂世政局：<strong>${esc(era.name)}</strong>（${esc(era.effectText)}）
        </div>
        <div style="font-size:13.5px; color:var(--text-sub); margin-bottom:9px;">
          子嗣：${st.children.filter(c => c.alive).length} 人 · 商鋪 ${st.shops.length}/${tier.maxShops} · 農莊 ${st.farms.length}/${tier.maxFarms} · 藏寶片 ${st.treasureFragments || 0}/3${(st.gambleAddiction || 0) > 0 ? ` · <span style="color:var(--crimson);">賭癮 ${st.gambleAddiction}%</span>` : ""}
        </div>
        <div style="display:flex; gap:7px; flex-wrap:wrap;">
          <button class="btn btn-sm ${st.resources.silver < 100 ? "btn-primary" : "btn-jade"}" onclick="GameUI.openModal('work', 0)">市井打工掙銀</button>
          <button class="btn btn-sm btn-gold" onclick="GameEngine.strollMarket()">市井閒逛 (-10體力)</button>
          <button class="btn btn-sm" onclick="GameUI.openModal('mansion', 0)">修築塢堡</button>
          <button class="btn btn-sm" onclick="GameUI.openModal('career', 0)">科舉入仕</button>
          <button class="btn btn-sm btn-crimson" onclick="GameUI.openModal('military', 0)">剿匪平叛</button>
          ${festReady ? `<button class="btn btn-sm btn-gold" onclick="GameEngine.celebrateFestival()">慶賀${esc(curFest.name)} (${curFest.cost}兩)</button>` : ""}
        </div>
      </div>

      ${roomStatus.married ? `
      <div class="card" style="border-color:${roomStatus.done ? "rgba(79,168,130,0.48)" : "rgba(216,133,172,0.62)"}; background:${roomStatus.done ? "rgba(16,26,24,0.86)" : "rgba(32,16,26,0.88)"};">
        <div class="card-header">
          <span class="card-title" style="color:${roomStatus.done ? "var(--jade)" : "#f8bdd4"};">家主月房 · 雨露均霑</span>
          <span class="pill ${roomStatus.done ? "pill-jade" : "pill-plum"}">${roomStatus.done ? "本月月房已行" : "本月尚待行房"}</span>
        </div>
        <div style="font-size:13px; color:var(--text-sub); margin-bottom:8px; line-height:1.55;">
          ${roomStatus.mainSpouse ? `正室：<strong>${esc(roomStatus.mainSpouse.name)}</strong>` : "正室：暫懸"} ｜ 側君：<strong>${roomStatus.sideConsorts.length ? roomStatus.sideConsorts.map(x => esc(x.name)).join("、") : "無"}</strong><br>
          ${roomStatus.done ? "本月已盡家主暖閣溫存之儀，內宅和樂安穩。" : "成婚後每月宜與內宅行房溫存一次（可擇宿正室、宿側君或全行；若整月冷落將損和睦 -8、好感 -4）。"}
        </div>
        ${p.role === "互攻" && !roomStatus.done ? `
        <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap; margin-bottom:8px; font-size:12.5px; color:var(--text-sub);">
          <span>本回攻受：</span>
          <button class="btn btn-sm ${uiState.monthlyRoomRole === "auto" ? "btn-gold active" : ""}" style="padding:3px 8px; font-size:12px;" onclick="GameUI.setMonthlyRoomRole('auto')">依伴侶自動</button>
          <button class="btn btn-sm ${uiState.monthlyRoomRole === "攻" ? "btn-plum active" : ""}" style="padding:3px 8px; font-size:12px;" onclick="GameUI.setMonthlyRoomRole('攻')">家主當攻</button>
          <button class="btn btn-sm ${uiState.monthlyRoomRole === "受" ? "btn-plum active" : ""}" style="padding:3px 8px; font-size:12px;" onclick="GameUI.setMonthlyRoomRole('受')">家主當受</button>
        </div>
        ` : ""}
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button class="btn btn-sm btn-plum" ${roomStatus.done || !roomStatus.mainSpouse ? "disabled" : ""} onclick="GameUI.triggerMonthlyRoom('main')">宿正室院 (-18體力)</button>
          ${st.modeId !== "pure_love" ? `<button class="btn btn-sm btn-gold" ${roomStatus.done || !roomStatus.sideConsorts.length ? "disabled" : ""} onclick="GameUI.triggerMonthlyRoom('sides')">宿側君院 (${roomStatus.sideConsorts.length > 1 ? "-25" : "-18"}體力)</button>` : ""}
          <button class="btn btn-sm btn-primary" ${roomStatus.done ? "disabled" : ""} onclick="GameUI.triggerMonthlyRoom('all')">${roomStatus.count > 1 ? "正側全行 · 雨露均霑 (-25體力)" : "暖閣行房 (-18體力)"}</button>
        </div>
      </div>
      ` : ""}

      <div class="card">
        <div class="card-header">
          <span class="card-title">個人日常行動</span>
          <span style="font-size:13.5px; color:var(--gold-bright);">進度 ${Math.min(100, Math.round(act.progress))}%</span>
        </div>
        <div class="progress-track" style="margin-bottom:11px;"><div class="progress-fill fill-gold" style="width:${Math.min(100, Math.round(act.progress))}%"></div></div>
        ${bondNpc ? `<div style="margin-bottom:9px; padding:8px 11px; border-radius:8px; background:rgba(165,56,102,0.22); border:1px solid var(--border-plum); font-size:14px; color:#f8c4d8;">當前專注與「${esc(bondNpc.name)}」朝夕相處增進感情</div>` : ""}
        <div class="action-grid">
          ${actionDefs.map(a => `
            <button type="button" class="action-btn ${act.type === a.id ? "active" : ""}" onclick="GameEngine.setPersonalAction('${a.id}')">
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
    else if (uiState.npcFilter === "romance") list = list.filter(n => n.affinity >= 35);
    else if (uiState.npcFilter === "trades") list = list.filter(n => !["occ_noble", "occ_official", "occ_general"].includes(n.occId));
    else if (uiState.npcFilter === "retainer") list = list.filter(n => n.isRetainer);

    if (!list.length) {
      const zeroMet = st.npcs.filter(n => n.met && n.alive).length === 0;
      $("npc-feed").innerHTML = `
        <div style="grid-column:1/-1; text-align:center; padding:48px 24px; color:var(--text-sub); max-width:580px; margin:0 auto;">
          <h3 style="color:var(--gold-bright); margin:0 0 12px; font-size:20px;">${zeroMet ? "孤身初返殘宅 · 尚未結識任何人" : "此分類暫無關注人物"}</h3>
          <p style="font-size:15px; line-height:1.8; margin:0 0 18px;">
            ${zeroMet
              ? "劫後餘生歸返祖宅，眼下你尚不識九州任何名士。可選擇日常行動「外出結交」推進時日偶遇各界奇人，或前往「九州人物」按職業、氣質篩選並投帖結識（含貨郎、當鋪、牙人、媒官、郎中、風水師、花魁與世家權貴）。"
              : "可前往「九州人物」將已結識或感興趣的人物加入關注清單。"}
          </p>
          <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
            <button class="btn btn-jade" onclick="GameUI.openModal('work', 0)">前往「市井打工」掙第一桶金</button>
            <button class="btn btn-primary" onclick="GameEngine.setPersonalAction('socialize'); GameEngine.advanceDays(10);">外出結交並推進 10 日</button>
            <button class="btn btn-plum" onclick="GameUI.openModal('people', 0)">前往「九州人物」瀏覽百業群英</button>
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
      const isTabooCard = !!(n.marriedToChildId || n.isPriorGenElder || n.relation === "先代長輩");
      const isPureLocked = st.modeId === "pure_love" && hasMainSp && !n.isSpouse;
      const pregTag = n.pregnancy ? `<span class="pill pill-plum">有孕 ${Math.floor(n.pregnancy.days / 30) + 1} 月 · 胎象 ${Math.round(n.pregnancy.fetalHealth)}%</span>` : "";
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
                ${pregTag}
              </div>
              <div class="npc-subline">${n.age}歲 · ${esc(n.temperament || n.personality)} · ${esc(n.hairstyle || "")}</div>
              <div class="npc-subline">身在 ${pref ? pref.name : "九州"} ${n.origin ? `· ${esc(n.origin.name)}` : ""}</div>
            </div>
          </div>
          <div class="trait-row">${renderCategorizedTraits(n, 2)}</div>
          <div class="npc-meters">
            <div>好感 <b style="color:${n.affinity >= 65 ? "var(--plum)" : "var(--gold-bright)"}">${n.affinity}</b></div>
            <div>默契 <b>${n.synergy}</b></div>
            <div>情動 <b style="color:var(--plum)">${n.desire}</b></div>
          </div>
          <div class="npc-actions">
            ${isTabooCard
              ? `<span class="pill">尊禮守序</span>`
              : (isPureLocked
                ? `<span class="pill ${n.isSwornBrother ? "pill-cyan" : ""}">${n.isSwornBrother ? "金蘭之誼" : "純愛專情"}</span>`
                : `<button class="btn btn-sm ${isBonding ? "active" : ""}" onclick="GameEngine.setPersonalAction('bond', '${n.id}')">${isBonding ? "相處中" : "增進感情"}</button>
                   <button class="btn btn-sm btn-plum" onclick="GameUI.openIntimacyModal('${n.id}')">歡好纏綿</button>`)}
            <button class="btn btn-sm" ${n.visitedThisMonth ? "disabled" : ""} onclick="GameEngine.visitNpc('${n.id}')">${n.visitedThisMonth ? "已拜訪" : "拜訪"}</button>
            ${n.pregnancy ? `<button class="btn btn-sm btn-jade" onclick="GameEngine.useItem('med_fetus', '${n.id}')">贈安胎飲</button>` : ""}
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
    renderActiveModal();
  }

  function closeModal() {
    const st = GameEngine.getState();
    if (st && (st.pendingEvent || st.activeDuel)) return;
    uiState.activeModal = null;
    $("modal-backdrop").classList.add("hidden");
  }

  function openLightbox(src) { $("lightbox-img").src = src; $("lightbox").classList.remove("hidden"); }
  function openNpcDetail(npcId) { uiState.inspectNpcId = npcId; openModal("npc_detail", 0); }

  function openIntimacyModal(npcId) {
    const st = GameEngine.getState();
    const npc = st.npcs.find(n => n.id === npcId && n.alive);
    if (!npc) return;
    if (st.modeId === "pure_love") {
      const mainSp = st.npcs.find(n => n.alive && n.isSpouse);
      if (mainSp && mainSp.id !== npc.id) {
        return showToast({ kind: "plum", title: "純愛專情誓約", body: `「一生一世一雙人」模式下既已迎立正室「${mainSp.name}」，當專情相守、不可移情外室！` });
      }
    }
    uiState.intimacyConfig = {
      npcId,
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

  function pickEventChoice(idx) {
    GameEngine.resolvePendingEvent(idx);
    if (!GameEngine.getState().pendingEvent && uiState.activeModal === "pending_event") {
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
    };

    if (m === "work") { $("modal-title").textContent = "亂世市井營生 · 打工掙銀與謀糧"; setTabs([]); bodyEl.innerHTML = renderWorkModalBody(st); }
    else if (m === "clan") { $("modal-title").textContent = `${st.clanName} · 宗族殿堂`; setTabs(["宗族總覽與家訓", "全世代血脈族譜樹", "異瞳子嗣與傳位", "血海深仇卷宗"]); bodyEl.innerHTML = renderClanTab(st, uiState.activeTab); }
    else if (m === "mansion") { $("modal-title").textContent = "祖宅府邸 · 修繕與營造"; setTabs(["十二處府邸建築", "自動管事與宅院人手"]); bodyEl.innerHTML = renderMansionTab(st, uiState.activeTab); }
    else if (m === "industry") { $("modal-title").textContent = "家族產業 · 農莊商鋪與行市"; setTabs(["城中商鋪與民居", "郊外農莊田產", "九州貨殖行市", "世家秘坊 (4)"]); bodyEl.innerHTML = renderIndustryTab(st, uiState.activeTab); }
    else if (m === "career") { $("modal-title").textContent = "科舉仕途與朝堂政務"; setTabs(["科舉功名試場", "本月衙門庶務", "十二階官職與郡政令"]); bodyEl.innerHTML = renderCareerTab(st, uiState.activeTab); }
    else if (m === "military") { $("modal-title").textContent = "軍政封地 · 平叛剿匪"; setTabs(["十三郡平叛與黑風寨", "爵位封地與私兵"]); bodyEl.innerHTML = renderMilitaryTab(st, uiState.activeTab); }
    else if (m === "items") { $("modal-title").textContent = "行囊庫房與九州坊市"; setTabs(["行囊庫房", "坊市採買", "紅塵秘閣 (12)", "商隊貨物", "古玩雅集 (6)"]); bodyEl.innerHTML = renderItemsTab(st, uiState.activeTab); }
    else if (m === "people") { $("modal-title").textContent = `九州百業人物志（共 ${st.npcs.filter(n => n.alive).length} 位名流男兒 · ${NPC_PORTRAIT_CATALOG.length} 款立繪）`; setTabs([]); bodyEl.innerHTML = renderPeopleDirectory(st); bindPeopleFilters(); }
    else if (m === "npc_detail") { const npc = st.npcs.find(n => n.id === uiState.inspectNpcId); if (!npc) { closeModal(); return; } $("modal-title").textContent = `人物詳情 · ${npc.name}`; setTabs([]); bodyEl.innerHTML = renderNpcDetailBody(st, npc); }
    else if (m === "hero_detail") { $("modal-title").textContent = `家主詳情 · ${st.player.name}`; setTabs([]); bodyEl.innerHTML = renderHeroDetailBody(st); }
    else if (m === "intimacy") { $("modal-box").className = "modal-box modal-narrow"; const npc = st.npcs.find(n => n.id === uiState.intimacyConfig.npcId); $("modal-title").textContent = npc ? `紅燭暖閣 · 與 ${npc.name} 歡好纏綿` : "紅燭暖閣"; setTabs([]); bodyEl.innerHTML = renderIntimacyModalBody(st, npc); }
    else if (m === "letters") { $("modal-title").textContent = "飛鴿傳書 · 往來帖箋"; setTabs([]); bodyEl.innerHTML = renderLettersBody(st); }
    else if (m === "map") { $("modal-title").textContent = "五季九州十三郡輿圖"; setTabs([]); bodyEl.innerHTML = renderMapBody(st); }
    else if (m === "gazette") { $("modal-title").textContent = `《九州邸報》· ${st.gazette?.issue || ""}`; setTabs([]); bodyEl.innerHTML = renderGazetteBody(st); }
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
    if (tab === 0) {
      const trend = GameEngine.getWorldTrend();
      const fStat = GameEngine.getFortuneStatus();
      const coh = GameEngine.getClanCohesionStatus(st);
      const fest = SEASONAL_FESTIVALS[st.date.month];
      const festDone = fest && st.festivalDoneMonth === (st.date.year * 100 + st.date.month);
      return `
        <div class="cg-banner"><img src="${CG_BANNERS.ancestral}" alt="世家宗祠大殿"><div class="cg-caption"><span>${esc(st.clanName)} · 第 ${tier.rank}/9 階「${tier.title}」</span><span>聲望 ${Math.floor(st.resources.reputation)}${nextTier ? ` / ${nextTier.repReq}` : "（已登絕頂）"}</span></div></div>
        <div class="sub-card" style="margin-bottom:14px; border-color:${coh.tier === "solid" ? "rgba(79,168,130,0.52)" : (coh.tier === "watch" ? "rgba(229,193,123,0.45)" : "rgba(218,92,108,0.55)")}; background:${coh.tier === "solid" ? "rgba(14,26,22,0.84)" : (coh.tier === "watch" ? "rgba(26,22,16,0.84)" : "rgba(30,14,18,0.84)")};">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
            <h4 style="margin:0;">家風凝聚與內宅秩序 · 家族內鬥視數值而定</h4>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <span class="pill ${coh.pillClass}">${esc(coh.label)}（凝聚 ${coh.score}/100）</span>
              ${coh.infightBlocked ? '<span class="pill pill-jade">內鬥鎖閉 · 闔府零內耗</span>' : (coh.tier === "solid" ? '<span class="pill pill-jade">嚴重內鬥已鎖閉</span>' : '<span class="pill pill-crimson">內耗風險浮現</span>')}
            </div>
          </div>
          <p style="margin:0 0 6px; font-size:13.5px;">${esc(coh.desc)}</p>
          <div style="font-size:12.5px; color:var(--text-sub);">核心指標：後宅和睦 ${Math.round(st.player.gauges.harmony || 0)} · 家主定力 ${Math.round(st.player.gauges.composure || 0)} · 清譽 ${Math.round(st.player.gauges.cleanRep || 0)}${coh.factors.length ? ` ｜ 影響因子：${coh.factors.map(f => esc(f)).join(" · ")}` : ""}</div>
        </div>
        <div class="grid-2" style="margin-bottom:14px;">
          <div class="sub-card">
            <h4>宗族階級特權與風水</h4>
            <p>${tier.perk}</p>
            <p>商鋪上限 ${tier.maxShops} · 農莊上限 ${tier.maxFarms} · 門客席位 ${GameEngine.getMaxRetainers()} · 祖墳宅邸風水 Lv.${st.fengshui || 0}</p>
            ${nextTier ? `<p style="color:var(--gold);">下一階「${nextTier.title}」需聲望 ${nextTier.repReq}：${nextTier.perk}</p>` : `<p style="color:var(--jade);">已達九階萬世帝族！</p>`}
            ${(st.gambleAddiction || 0) > 0 ? `<div style="margin-top:8px;"><button class="btn btn-sm btn-jade" onclick="GameEngine.cureGambleAddiction()">宗祠跪香戒賭 (體力20 · 賭癮-35% · 現行 ${st.gambleAddiction}%)</button></div>` : ""}
          </div>
          <div class="sub-card">
            <h4>天道盈虧、天下大勢與歲時節慶</h4>
            <p style="margin-bottom:6px;">族運氣數：<span class="pill ${fStat.pillClass}">${esc(fStat.label)}（${fStat.meter >= 0 ? "+" : ""}${fStat.meter}）</span> — <span style="font-size:13px; color:var(--text-sub);">${esc(fStat.desc)}</span></p>
            <p style="color:var(--gold-bright); margin-bottom:6px;"><strong>第 ${st.date.year} 年大勢：${esc(trend.name)}</strong> — ${esc(trend.desc)}</p>
            ${(() => { const ed = GameEngine.getImperialEdict(st); return `<p style="color:var(--cyan); margin-bottom:6px;"><strong>天子詔書：${esc(ed.name)}</strong> <span class="pill pill-gold" style="font-size:11.5px; padding:1px 6px;">${esc(ed.shortEffect)}</span></p>`; })()}
            ${fest
              ? `<p style="color:var(--plum);">本月佳節：<strong>${esc(fest.name)}</strong> — ${esc(fest.desc)}</p>
                 <button class="btn btn-sm btn-gold" ${festDone ? "disabled" : ""} onclick="GameEngine.celebrateFestival()">${festDone ? `今年「${fest.name}」已慶賀` : `舉辦${fest.name} (${fest.cost}兩 · 聲望+${fest.rep} · 關注好感+${fest.aff})`}</button>`
              : `<p style="color:var(--text-sub);">歲時佳節將於正月上元、三月清明、五月端午、八月中秋及十二月除夕開啟。</p>`
            }
          </div>
        </div>
        <div class="grid-2" style="margin-bottom:16px;">
          <div class="sub-card">
            <h4>宗族族庫 · 義莊積蓄（現存 ${Math.floor(st.clanTreasury || 0)} 兩）</h4>
            <p>存入義莊族庫之銀錢可避過亂世「亂匪夜劫」；家族達 2 階「寒門立戶」或擁有「通匯錢莊」後，每月自動生息 3%（上限 600～1000 兩/月）！</p>
            <div style="display:flex; gap:7px; flex-wrap:wrap; margin-bottom:10px;">
              <button class="btn btn-sm btn-primary" ${st.resources.silver < 100 ? "disabled" : ""} onclick="GameEngine.depositTreasury(100)">存入 100</button>
              <button class="btn btn-sm btn-primary" ${st.resources.silver < 500 ? "disabled" : ""} onclick="GameEngine.depositTreasury(500)">存入 500</button>
              <button class="btn btn-sm btn-jade" ${(st.clanTreasury || 0) < 100 ? "disabled" : ""} onclick="GameEngine.withdrawTreasury(100)">支取 100</button>
              <button class="btn btn-sm btn-jade" ${(st.clanTreasury || 0) < 1 ? "disabled" : ""} onclick="GameEngine.withdrawTreasury(${Math.floor(st.clanTreasury || 0)})">全額支取</button>
            </div>
            <div style="padding-top:8px; border-top:1px solid rgba(229,193,123,0.2);">
              <div style="font-size:13px; color:var(--gold-bright); font-weight:700; margin-bottom:6px;">義莊族規章程（本銀 ≥ 300 兩可啟用分紅惠族）：</div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                ${CLAN_STIPEND_POLICIES.map(sp => {
                  const isAct = (st.clanStipendPolicy || "stipend_frugal") === sp.id;
                  const canAfford = (st.clanTreasury || 0) >= sp.reqTreasury;
                  return `<button class="btn btn-sm ${isAct ? "btn-gold active" : ""}" ${isAct || !canAfford ? "disabled" : ""} title="${esc(sp.desc)}" onclick="GameEngine.setClanStipendPolicy('${sp.id}')">${esc(sp.name.split(" · ")[0])}${isAct ? " (現行)" : ""}</button>`;
                }).join("")}
              </div>
              <div style="font-size:12.5px; color:var(--text-sub); margin-top:5px;">${esc((CLAN_STIPEND_POLICIES.find(x => x.id === (st.clanStipendPolicy || "stipend_frugal")) || CLAN_STIPEND_POLICIES[0]).desc)}</div>
            </div>
          </div>
          <div class="sub-card">
            <h4>舉辦世家雅宴（需戲台花廳 Lv.1 · 耗銀 180）</h4>
            <p>每月限辦一次，邀請各郡名士公子赴府賞戲品茗，擴展人脈並大幅提升家族聲望與後宅和睦度。</p>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button class="btn btn-sm btn-primary" ${st.banquetDoneThisMonth ? "disabled" : ""} onclick="GameEngine.hostClanBanquet('春宵賞燈宴')">辦賞燈宴</button>
              <button class="btn btn-sm btn-jade" ${st.banquetDoneThisMonth ? "disabled" : ""} onclick="GameEngine.hostClanBanquet('竹林吟詩宴')">辦竹林詩宴</button>
              <button class="btn btn-sm btn-plum" ${st.banquetDoneThisMonth ? "disabled" : ""} onclick="GameEngine.hostClanBanquet('秋日賞菊宴')">辦賞菊雅宴</button>
            </div>
          </div>
        </div>
        <div class="sub-card" style="margin-bottom:16px; border-color:rgba(229,193,123,0.42); background:rgba(26,22,16,0.78);">
          <h4>宗祠祭祖 · 先靈庇蔭（需世家宗祠 Lv.1 · 每年限一次）${st.sacrificeDoneYear === st.date.year ? ' <span class="pill pill-jade">本年祭禮已畢</span>' : ""}</h4>
          <p>每年於世家宗祠備辦祭品告慰先靈，凝聚全族向心力與氣運；舉辦「三牲花雕宗祠大祭」更能庇蔭全體在世子嗣才學進益並調和天道氣數。</p>
          <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
            <button class="btn btn-sm btn-jade" ${(st.mansion.ancestral_hall || 0) < 1 || st.sacrificeDoneYear === st.date.year ? "disabled" : ""} onclick="GameEngine.holdAncestralSacrifice('simple')">簡樸香燭祭祖 (35兩 · 體力10 · 聲望+30 · 和睦+6)</button>
            <button class="btn btn-sm btn-gold" ${(st.mansion.ancestral_hall || 0) < 1 || st.sacrificeDoneYear === st.date.year ? "disabled" : ""} onclick="GameEngine.holdAncestralSacrifice('grand')">三牲花雕宗祠大祭 (120兩 · 體力15 · 聲望+75 · 幸運+2 · 庇蔭子嗣)</button>
            ${(st.mansion.ancestral_hall || 0) < 1 ? `<span style="font-size:13px; color:var(--crimson);">須先於「府邸」修復世家宗祠 Lv.1</span>` : ""}
          </div>
        </div>
        ${(() => {
          const tombs = st.clanTombs || [];
          const deadTablets = (st.genealogy || []).filter(g => !g.alive).length;
          const hasHallT = (st.mansion.ancestral_hall || 0) >= 1;
          return `
            <div class="sub-card" style="margin-bottom:16px; border-color:rgba(229,193,123,0.46); background:rgba(24,20,16,0.82);">
              <h4>祖陵墓園與功德牌位閣 · 慎終追遠（已修竣 ${tombs.length}/${ANCESTRAL_TOMBS.length} · 宗祠故去牌位 ${deadTablets} 座 · 跨代永存）</h4>
              <p style="margin:0 0 10px; font-size:13.5px;">仿古世家修築神道碑林、松柏祖陵與功德牌位閣，世代庇蔭全族聲望、科舉、孕脈安胎與沙場軍心${!hasHallT ? ` <span style="color:var(--crimson);">（須先修復世家宗祠 Lv.1）</span>` : ""}。</p>
              <div class="grid-2">
                ${ANCESTRAL_TOMBS.map(tb => {
                  const built = tombs.includes(tb.id);
                  return `
                    <div class="sub-card" style="margin:0; ${built ? "border-color:var(--gold-bright); background:rgba(229,193,123,0.12);" : ""}">
                      <h4 style="font-size:14.5px; margin:0 0 5px;">${esc(tb.name)} ${built ? '<span class="pill pill-jade">已修竣承蔭</span>' : ""}</h4>
                      <p style="font-size:12.5px; margin:0 0 8px;">${esc(tb.desc)}</p>
                      ${built ? `<span style="font-size:12.5px; color:var(--gold-bright);">世代永鎮祖塋，庇蔭已生效</span>` : `<button class="btn btn-sm btn-gold" ${!hasHallT ? "disabled" : ""} onclick="GameEngine.buildAncestralTomb('${tb.id}')">${hasHallT ? `修繕興建 (${tb.cost}兩 · ${tb.stamina}體力)` : "需世家宗祠 Lv.1"}</button>`}
                    </div>
                  `;
                }).join("")}
              </div>
            </div>
          `;
        })()}
        ${(() => {
          const asmDone = st.clanAssemblyYear === st.date.year;
          const noHall = (st.mansion.main_hall || 0) < 1 && (st.mansion.ancestral_hall || 0) < 1;
          return `
            <div class="sub-card" style="margin-bottom:16px; border-color:rgba(95,180,152,0.45); background:rgba(16,24,22,0.82);">
              <h4>年度宗族大議 · 家主親批族務（需正房或宗祠 Lv.1 · 每年限一次 · 50兩 · 12體力）${asmDone ? ' <span class="pill pill-jade">本年族會已畢</span>' : ""}</h4>
              <p style="margin:0 0 10px;">每年親自主持合族大會，擇一核心議題統籌興學、查帳、聯歡或備荒，將世家內外基業擰成一股繩！${noHall ? ` <span style="color:var(--crimson);">（須先於「府邸」修復正房主宅或世家宗祠 Lv.1）</span>` : ""}</p>
              <div class="grid-2">
                ${CLAN_ASSEMBLY_AGENDAS.map(ag => `
                  <div class="sub-card" style="margin:0;">
                    <h4 style="font-size:14.5px; margin:0 0 5px;">${esc(ag.name)}</h4>
                    <p style="font-size:12.5px; margin:0 0 8px;">${esc(ag.desc)}</p>
                    <button class="btn btn-sm btn-jade" ${asmDone || noHall ? "disabled" : ""} onclick="GameEngine.holdAnnualClanAssembly('${ag.id}')">${noHall ? "需正房或宗祠 Lv.1" : (asmDone ? "本年已召開" : "召開此項族會 (50兩 · 12體力)")}</button>
                  </div>
                `).join("")}
              </div>
            </div>
          `;
        })()}
        ${(() => {
          const curStance = st.clanStance || "stance_open";
          const stanceLocked = st.stanceChangedMonth === (st.date.year * 100 + st.date.month);
          return `
            <h4 style="color:var(--gold); margin:0 0 10px; font-size:16.5px;">亂世門庭戒備方略（每月限更易一次 · 因應五季亂世情勢隨時切換）${stanceLocked ? ' <span class="pill pill-jade">本月已調整</span>' : ""}</h4>
            <div class="grid-3" style="margin-bottom:18px;">
              ${CLAN_STANCES.map(sc => {
                const isAct = curStance === sc.id;
                return `<div class="sub-card" style="${isAct ? "border-color:var(--gold-bright); background:rgba(229,193,123,0.12);" : ""}"><h4>${esc(sc.name)} ${isAct ? '<span class="pill pill-gold">現行方略</span>' : ""}</h4><p>${esc(sc.desc)}</p>${!isAct ? `<button class="btn btn-sm btn-primary" ${stanceLocked ? "disabled" : ""} onclick="GameEngine.setClanStance('${sc.id}')">${stanceLocked ? "本月已更動" : "改行此方略"}</button>` : ""}</div>`;
              }).join("")}
            </div>
          `;
        })()}
        <h4 style="color:var(--gold); margin:0 0 10px; font-size:16.5px;">祖祠開山家訓（擇一立碑，世代永享加成）</h4>
        <div class="grid-3" style="margin-bottom:18px;">
          ${CLAN_DOCTRINES.map(d => `<div class="sub-card" style="${st.doctrineId === d.id ? "border-color:var(--gold-bright); background:rgba(229,193,123,0.12);" : ""}"><h4>${d.name} ${st.doctrineId === d.id ? '<span class="pill pill-gold">已立碑</span>' : ""}</h4><p>${d.desc}</p>${!st.doctrineId ? `<button class="btn btn-sm btn-primary" onclick="GameEngine.setClanDoctrine('${d.id}')">刻碑立訓</button>` : ""}</div>`).join("")}
        </div>
        <h4 style="color:var(--gold); margin:0 0 10px; font-size:16.5px;">世家藏書閣 · 鎮族家學典籍（家主對應才學達 80 可著書立說，世代永傳）</h4>
        <div class="grid-3" style="margin-bottom:18px;">
          ${CLAN_CLASSICS.map(cl => {
            const done = (st.clanClassics || []).find(x => x.id === cl.id);
            const curVal = st.player.stats[cl.stat] || 0;
            return `<div class="sub-card" style="${done ? "border-color:var(--jade); background:rgba(79,168,130,0.12);" : ""}"><h4>${cl.name} ${done ? '<span class="pill pill-jade">永鎮藏書閣</span>' : `<span class="pill">需${cl.statLabel}≥80</span>`}</h4><p>${cl.desc}</p>${done ? `<p style="font-size:13px; color:var(--gold-bright); margin:0;">第 ${done.authorGen} 代家主「${esc(done.authorName)}」著（第 ${done.year} 年）</p>` : `<button class="btn btn-sm btn-primary" ${curVal < 80 ? "disabled" : ""} onclick="GameEngine.composeClanClassic('${cl.id}')">${curVal < 80 ? `${cl.statLabel}尚差 ${80 - curVal}` : `著書立說 (${cl.cost}兩 · 30體力)`}</button>`}</div>`;
          }).join("")}
        </div>
        <h4 style="color:var(--gold); margin:0 0 10px; font-size:16.5px;">鎮族傳家寶庫 · 世代傳承重器（需世家宗祠 Lv.2 · 傳位世代永繼 · 已收錄 ${(st.clanHeirlooms || []).length}/4）</h4>
        <div class="grid-2">
          ${CLAN_HEIRLOOMS.map(hl => {
            const owned = (st.clanHeirlooms || []).includes(hl.id);
            const hallOk = (st.mansion.ancestral_hall || 0) >= 2;
            const reqMet = (hl.id === "hl_jade_seal" && st.resources.reputation >= 500)
              || (hl.id === "hl_inkstone" && (st.player.stats.lit >= 70 || (st.mansion.library || 0) >= 2))
              || (hl.id === "hl_abacus" && (st.player.stats.com >= 70 || st.shops.length >= 2))
              || (hl.id === "hl_blade" && (st.player.stats.mar >= 70 || (st.fief.troops || 0) >= 100));
            return `<div class="sub-card" style="${owned ? "border-color:var(--gold-bright); background:rgba(229,193,123,0.13);" : ""}"><h4>${esc(hl.name)} ${owned ? '<span class="pill pill-gold">永鎮宗祠</span>' : `<span class="pill ${reqMet ? "pill-jade" : ""}">${esc(hl.reqText)}</span>`}</h4><p>${esc(hl.desc)}</p>${owned ? `<p style="font-size:13px; color:var(--jade); margin:0;">鎮族重器已供奉於宗祠寶庫，歷代家主皆永久蒙受庇蔭。</p>` : `<button class="btn btn-sm btn-gold" ${!hallOk || !reqMet ? "disabled" : ""} onclick="GameEngine.forgeClanHeirloom('${hl.id}')">${!hallOk ? "須先擴建世家宗祠至 Lv.2" : (!reqMet ? `尚未達成：${esc(hl.reqText)}` : `鍛造收錄 (${hl.cost}兩 · 20體力)`)}</button>`}</div>`;
          }).join("")}
        </div>
      `;
    }
    if (tab === 1) {
      const gens = [...new Set(st.genealogy.map(g => g.generation))].sort((a, b) => a - b);
      const p = st.player;
      const pastHeads = Array.isArray(st.pastHeads) ? st.pastHeads : [];
      const curSpouses = st.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort)).map(n => `${n.relation}·${n.name}`);
      const aliveGeneCount = st.genealogy.filter(g => g.alive).length;
      const tabletCount = st.genealogy.filter(g => !g.alive).length;
      const legitCount = st.children.filter(c => c.alive && ["嫡子", "記名嫡子", "過繼嫡嗣"].includes(c.birthStatus || "嫡子")).length;
      const branchOutCount = st.children.filter(c => c.alive && !!c.spouseName).length;
      return `
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(124,198,235,0.4); background:rgba(14,20,30,0.82);">
          <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center; font-size:13.5px;">
            <strong style="color:var(--gold-bright);">宗譜總紀：</strong>
            <span class="pill pill-gold">載譜總數 ${st.genealogy.length} 人</span>
            <span class="pill pill-jade">在世族人 ${aliveGeneCount} 人</span>
            <span class="pill pill-gold">在世嫡脈 ${legitCount} 人</span>
            <span class="pill pill-plum">開枝聯姻 ${branchOutCount} 房</span>
            <span class="pill pill-crimson">宗祠牌位 ${tabletCount} 座</span>
            <span class="pill pill-cyan">御匾 ${(st.clanPlaques || []).length}/6 · 祖陵 ${(st.clanTombs || []).length}/4</span>
          </div>
        </div>
        <div class="sub-card" style="margin-bottom:16px; border-color:rgba(229,193,123,0.48); background:rgba(26,22,16,0.82);">
          <h4>歷代家主功績碑 · 世家堂號銘誌（第 ${st.generation} 代現任家主：${esc(p.name)}${p.epitaph ? ` · 銘誌「${esc(p.epitaph)}」` : ""}）</h4>
          <p style="margin:0 0 8px;">現任家主在位：第 ${st.reignStartYear || 1}–${st.date.year} 年 ｜ 官階：${OFFICIAL_RANKS[p.officialRank || 0]?.title} ｜ 爵位：${NOBILITY_TITLES[p.nobilityRank || 0]?.title} ｜ 族階：${tier.title} ｜ 血仇：${st.revenge.resolved ? "已雪昭告天下" : `查案 ${st.revenge.clues}/15`}${curSpouses.length ? ` ｜ 正側室：${esc(curSpouses.join("、"))}` : ""}</p>
          ${!p.epitaph
            ? `<div style="display:flex; gap:7px; flex-wrap:wrap; align-items:center;">
                <span style="font-size:13px; color:var(--text-sub);">擇定本代宗祠銘誌（需宗祠 Lv.1 · 30兩 · 5體力 · 聲望+35）：</span>
                ${HEAD_EPITHETS.map(ep => `<button class="btn btn-sm btn-gold" ${(st.mansion.ancestral_hall || 0) < 1 ? "disabled" : ""} title="${esc(ep.desc)}" onclick="GameEngine.inscribeHeadEpitaph('${ep.id}')">刻銘「${ep.name}」</button>`).join("")}
               </div>`
            : `<p style="margin:0; font-size:13.5px; color:var(--jade);">本代功績銘誌「${esc(p.epitaph)}」已鐫刻宗祠石碑，待傳位後將永載歷代家主功績錄。</p>`
          }
          ${pastHeads.length ? `
            <div class="grid-2" style="margin-top:10px;">
              ${pastHeads.map(h => `
                <div class="sub-card" style="margin:0; border-color:rgba(229,193,123,0.35);">
                  <h4>第 ${h.generation} 代 · ${esc(h.name)} <span class="pill pill-gold">${esc(h.epitaph)}</span></h4>
                  <p style="margin:0; font-size:13px;">在位第 ${h.reignStart}–${h.reignEnd} 年（退位／享壽 ${h.ageAtEnd} 歲） · 官至${esc(h.officialTitle)} · ${esc(h.nobilityTitle)} · 族至「${esc(h.clanTierTitle)}」${h.spouseNames && h.spouseNames.length ? ` · 配偶：${esc(h.spouseNames.join("、"))}` : ""}${h.revengeDone ? " · 昭雪滅門血仇" : ""}</p>
                </div>
              `).join("")}
            </div>
          ` : ""}
        </div>
        ${(() => {
          const curPoem = st.clanGenerationPoem || "";
          const poemChars = curPoem ? Array.from(curPoem) : [];
          return `
            <div class="sub-card" style="margin-bottom:16px; border-color:rgba(229,193,123,0.52); background:rgba(26,20,14,0.86);">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                <h4 style="margin:0;">宗族玉牒字輩詩 · 昭明世代長幼（源自《吾今有世家》 · 刻定後永久凝聚 +4）</h4>
                ${curPoem ? `<span class="pill pill-gold">現行字輩：${esc(poemChars.join(" · "))}</span>` : '<span class="pill pill-jade">首度刻定免費 · 聲望 +40 · 清譽 +6</span>'}
              </div>
              <p style="margin:0 0 8px; font-size:13px; color:var(--text-sub);">依古制訂立 4 至 8 字不重複宗族字輩詩（重刻改訂需 60 兩），各世代族人於族譜樹與傳記電子書皆自動標註「某字輩」尊序！</p>
              <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
                ${CLAN_GENERATION_POEMS.map(pm => `<button class="btn btn-sm ${curPoem === pm.chars ? "btn-gold active" : "btn-primary"}" ${curPoem === pm.chars ? "disabled" : ""} title="${esc(pm.desc)}" onclick="GameEngine.setClanGenerationPoem('${pm.chars}')">${esc(pm.name)}（${esc(pm.chars)}）</button>`).join("")}
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                <input id="clan-poem-input" type="text" maxlength="8" placeholder="自訂 4–8 字不重複字輩詩（如：承景宣明德澤昭遠）" value="${esc(curPoem)}" style="flex:1; min-width:220px; background:rgba(8,11,18,0.88); border:1px solid var(--border-gold); color:var(--text-main); padding:6px 10px; border-radius:7px; font-size:13.5px;">
                <button class="btn btn-sm btn-gold" onclick="GameEngine.setClanGenerationPoem(document.getElementById('clan-poem-input')?.value)">${curPoem ? "重刻玉牒字輩 (60兩)" : "刻定字輩入玉牒 (免費)"}</button>
              </div>
            </div>
          `;
        })()}
        <p style="color:var(--text-sub); margin-top:0;">記載${esc(st.clanName)}自戰禍劫後餘生以降的歷代異瞳血脈與牌位（金框：家主／嫡脈；青框：庶出支脈；紫框：外室支脈；赤框：宗祠牌位）。</p>
        ${gens.map(gen => {
          const members = st.genealogy.filter(g => g.generation === gen);
          const gChar = gen >= 1 ? GameEngine.getGenerationChar(gen, st) : "";
          return `<div class="gene-gen-row"><div class="gene-gen-title">${gen === 0 ? "第 0 代 · 罹難先祖（宗祠牌位）" : `第 ${gen} 代血脈族人${gChar ? ` · 「${esc(gChar)}」字輩` : ""}（共 ${members.length} 人）`}</div><div class="grid-3">${members.map(m => {
            const isCurHead = m.id === p.id;
            const isHeirNode = m.id === st.heirId && m.alive;
            const bs = m.birthStatus || (m.generation > 0 ? "嫡子" : "");
            const isLegitNode = ["嫡子", "記名嫡子", "過繼嫡嗣"].includes(bs);
            const cardStyle = !m.alive
              ? "border-color:rgba(210,85,95,0.45); background:rgba(38,16,20,0.55);"
              : (isCurHead || isHeirNode || isLegitNode
                ? "border-color:rgba(229,193,123,0.52); background:rgba(28,22,14,0.72);"
                : (bs === "庶子"
                  ? "border-color:rgba(79,168,130,0.48); background:rgba(16,28,24,0.7);"
                  : "border-color:rgba(216,133,172,0.5); background:rgba(28,16,26,0.72);"));
            const bsPillCls = isLegitNode ? "pill-gold" : (bs === "庶子" ? "pill-jade" : "pill-plum");
            return `<div class="sub-card" style="${cardStyle}"><h4>${esc(m.name)} <span class="pill ${m.alive ? "pill-jade" : "pill-crimson"}">${m.role}</span>${!m.alive ? ' <span class="pill pill-crimson">宗祠牌位</span>' : ""}${isCurHead ? ' <span class="pill pill-gold">現任家主</span>' : (isHeirNode ? ' <span class="pill pill-gold">世子</span>' : "")}${m.alive && bs && !isCurHead ? ` <span class="pill ${bsPillCls}">${esc(bs)}</span>` : ""}</h4><p style="margin:4px 0;">${esc(m.status)}</p><p style="font-size:13.5px; margin:4px 0;">功名官職：${esc(m.officialTitle || "無")}</p>${m.fatherName ? `<p style="font-size:13.5px; color:var(--plum); margin:4px 0 0;">生父：${esc(m.fatherName)} · 懷胎孕育：${esc(m.carrierName)}</p>` : ""}</div>`;
          }).join("")}</div></div>`;
        }).join("")}
      `;
    }
    if (tab === 2) {
      const aliveKids = st.children.filter(c => c.alive);
      const trialDone = st.clanTrialDoneYear === st.date.year;
      const adoptWait = st.adoptDoneYear ? Math.max(0, 3 - (st.date.year - st.adoptDoneYear)) : 0;
      const canAdoptRank = tier.rank >= 2 || st.date.year >= 3;
      const trialCard = `
        <div class="grid-2" style="margin-bottom:14px;">
          <div class="sub-card" style="border-color:rgba(229,193,123,0.45); background:rgba(229,193,123,0.06);">
            <h4>年度宗族大比 · 世家家學考核（第 ${st.date.year} 年${trialDone ? " · 已舉辦" : " · 可開考"}）</h4>
            <p style="margin:0 0 8px;">每歲可親自主持一次文會或演武族比（耗銀 60 · 15體力），考校 6 歲以上族人與門客，奪魁者屬性大漲並凝聚全族聲望與和睦。</p>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button class="btn btn-sm btn-primary" ${trialDone || (st.mansion.school || 0) < 1 ? "disabled" : ""} onclick="GameEngine.holdClanTrial('literary')">文會詩策大比 (${(st.mansion.school || 0) < 1 ? "需私塾 Lv.1" : (trialDone ? "本年已辦" : "60兩 · 文才/計謀")})</button>
              <button class="btn btn-sm btn-jade" ${trialDone || (st.mansion.martial_yard || 0) < 1 ? "disabled" : ""} onclick="GameEngine.holdClanTrial('martial')">演武校場大比 (${(st.mansion.martial_yard || 0) < 1 ? "需演武場 Lv.1" : (trialDone ? "本年已辦" : "60兩 · 武藝/士氣")})</button>
            </div>
          </div>
          <div class="sub-card" style="border-color:rgba(130,200,220,0.42); background:rgba(15,22,30,0.72);">
            <h4>宗祠過繼旁支子弟 · 承祧續嗣（每三年限一次）</h4>
            <p style="margin:0 0 8px;">若本支尚缺子嗣或欲壯大宗族人手，可於宗祠備禮 180 兩過繼一名 6–10 歲異瞳旁支俊彥入譜培養（上限 8 名在世子嗣）。</p>
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
              <button class="btn btn-sm btn-gold" ${(st.mansion.ancestral_hall || 0) < 1 || !canAdoptRank || adoptWait > 0 || aliveKids.length >= 8 ? "disabled" : ""} onclick="GameEngine.adoptBranchChild()">${(st.mansion.ancestral_hall || 0) < 1 ? "需世家宗祠 Lv.1" : (!canAdoptRank ? "需寒門立戶或滿三年" : (adoptWait > 0 ? `宗法間隔（尚須 ${adoptWait} 年）` : (aliveKids.length >= 8 ? "府中子嗣已滿 8 人" : "過繼旁支俊彥 (180兩 · 15體力)")))}</button>
            </div>
          </div>
        </div>
      `;
      const aliveNpcKids = (st.npcChildren || []).filter(nc => nc.alive && !nc.graduated);
      const compStamp = st.date.year * 100 + st.date.month;
      const compDone = st.studyCompanionMonth === compStamp;
      const discList = Array.isArray(st.clanDisciples) ? st.clanDisciples : [];
      const discCap = Math.min(6, (st.mansion.school || 0) + (st.mansion.martial_yard || 0));
      const lectDone = st.discipleLectureMonth === compStamp;
      const litGrad = st.graduatedLitDisciples || 0;
      const marGrad = st.graduatedMarDisciples || 0;
      const disciplesSection = `
        <div class="sub-card" style="margin-top:16px; border-color:rgba(229,193,123,0.44); background:rgba(24,20,14,0.8);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <h4 style="margin:0;">宗族書院與武館 · 招收門生故吏（在學 ${discList.length}/${discCap} 名 · 已出師文生 ${litGrad} / 武徒 ${marGrad}）</h4>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button class="btn btn-sm btn-primary" ${(st.mansion.school || 0) < 1 || discList.length >= discCap ? "disabled" : ""} onclick="GameEngine.recruitClanDisciple('lit')">招收文脈門生 (65兩)</button>
              <button class="btn btn-sm btn-jade" ${(st.mansion.martial_yard || 0) < 1 || discList.length >= discCap ? "disabled" : ""} onclick="GameEngine.recruitClanDisciple('mar')">招收武門弟子 (65兩)</button>
              <button class="btn btn-sm btn-gold" ${!discList.length || lectDone ? "disabled" : ""} onclick="GameEngine.lectureDisciples()">${lectDone ? "本月已講學" : "家主親授講學 (-12體力 · 全員+2課)"}</button>
            </div>
          </div>
          <p style="margin:0 0 8px; font-size:13.5px;">世家欲成百年閥閱須廣育桃李（需先修復私塾或演武場 Lv.1，名額隨兩者等級提升至多 6 名）。在學門生每月自動進修 +1 課（有西席門客或端溪傳家硯則 +2 課），滿 12 課出師即享終身門生回報：已出師文門生月獻聲望 +${Math.min(24, litGrad * 4)}／政績 +${Math.min(18, litGrad * 3)}，武門生月獻軍功 +${Math.min(18, marGrad * 3)}、沙場戰力 +${Math.min(12, marGrad * 2)}！</p>
          ${discList.length ? `
            <div class="grid-3">
              ${discList.map(d => `
                <div class="sub-card" style="margin:0; border-color:${d.track === "lit" ? "rgba(124,198,235,0.35)" : "rgba(79,168,130,0.35)"};">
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
      `;
      const npcKidsSection = `
        ${disciplesSection}
        <div class="sub-card" style="margin-top:16px; border-color:rgba(130,200,220,0.42); background:rgba(14,20,28,0.78);">
          <h4>九州名門與市井幼裔 · 他族非異瞳子弟（世家伴讀名冊 · 共 ${aliveNpcKids.length} 人）${compDone ? ' <span class="pill pill-jade">本月伴讀已邀</span>' : ""}</h4>
          <p style="margin:0 0 10px;">天下他族名門與市井行當亦有自家非異瞳幼童與少年成長（隨歲月於 16 歲加冠步入九州名流）。每月可備茶果筆墨 35 兩邀約一名幼裔入府伴讀，促進彼此才學並增進兩族香火情誼！</p>
          <div class="grid-3">
            ${aliveNpcKids.map(nc => {
              const ncSrc = GameEngine.getNpcChildPortrait(nc);
              const cl = st.clans.find(x => x.id === nc.clanId);
              const stage = GameEngine.getChildStageLabel(nc.age);
              return `
                <div class="sub-card" style="margin:0;">
                  <div style="display:flex; gap:10px; align-items:flex-start; margin-bottom:8px;">
                    <img src="${ncSrc}" class="npc-avatar" style="width:62px; height:82px;" alt="${esc(nc.name)}" onclick="GameUI.openLightbox('${ncSrc}')">
                    <div style="min-width:0; flex:1;">
                      <h4 style="margin:0 0 4px; font-size:15px;">${esc(nc.name)} <span class="pill pill-cyan">${stage} · ${nc.age}歲</span></h4>
                      <div style="font-size:12.5px; color:var(--gold-bright);">${esc(cl ? cl.name : "市井人家")} · ${esc(nc.background || "名門幼裔")}</div>
                      <div style="font-size:12.5px; color:var(--text-sub);">親長：${esc(nc.fatherName)} · ${esc(nc.carrierName)}</div>
                      <div style="font-size:12px; color:var(--jade); margin-top:3px;">文 ${nc.stats.lit} · 武 ${nc.stats.mar} · 藝 ${nc.stats.art} · 計 ${nc.stats.sch}${nc.studiedCount ? ` · 伴讀 ${nc.studiedCount} 次` : ""}</div>
                    </div>
                  </div>
                  <button class="btn btn-sm btn-primary" ${compDone ? "disabled" : ""} onclick="GameEngine.inviteStudyCompanion('${nc.id}')">${compDone ? "本月伴讀已畢" : "邀為世家伴讀 (35兩 · 10體力)"}</button>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
      if (!aliveKids.length) {
        return `
          ${trialCard}
          <div class="sub-card" style="margin-bottom:14px;">
            <h4>異瞳子嗣成長立繪預覽（幼兒 → 小童 → 少年）</h4>
            <p>孩子將承襲主角的雙色異瞳美貌與冰清元陽處子之身，隨年齡自動更換幼兒（0–5歲）、小童（6–11歲）與少年（12歲以上）立繪，並可舉辦周歲抓周與家族私塾定向培養！</p>
            <div style="display:grid; grid-template-columns:repeat(5, 1fr); gap:10px; margin-top:10px;">
              ${[...CHILD_PORTRAITS.toddler, ...CHILD_PORTRAITS.young, ...CHILD_PORTRAITS.teen].map(cp => `
                <div style="text-align:center;">
                  <img src="${cp.src}" alt="${esc(cp.label)}" style="width:100%; aspect-ratio:3/4; object-fit:cover; object-position:top center; background:#fff; border-radius:8px; border:1px solid var(--border-gold); cursor:pointer;" onclick="GameUI.openLightbox('${cp.src}')">
                  <div style="font-size:12.5px; color:var(--gold-bright); margin-top:4px;">${esc(cp.label)}</div>
                </div>
              `).join("")}
            </div>
          </div>
          <div class="sub-card"><p>目前尚無血脈子嗣。請先外出結交或投帖結識心儀人物，待好感達 35 後前往暖閣歡好——全男世界中被內射方有 15% 基礎機率懷孕，十月懷胎即可誕下新一代異瞳麟兒！</p></div>
          ${npcKidsSection}
        `;
      }
      const batchSchoolKids = aliveKids.filter(c => c.age >= 5 && c.age <= 17 && !c.educatedThisMonth);
      return `
        ${trialCard}
        ${batchSchoolKids.length >= 2 ? `
          <div class="sub-card" style="margin-bottom:14px; border-color:rgba(79,168,130,0.48); background:rgba(14,24,22,0.84);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:7px;">
              <h4 style="margin:0;">家族私塾 · 一鍵集體督課（待授課適齡子嗣 ${batchSchoolKids.length} 人 · 僅耗 12 體力 · 聯課享九折束脩）</h4>
              <span class="pill pill-jade">每人 ${Math.round(60 * 0.9)} 兩 · 共約 ${Math.round(60 * 0.9) * batchSchoolKids.length} 兩</span>
            </div>
            <div style="display:flex; gap:7px; flex-wrap:wrap;">
              ${CHILD_EDUCATE_TRACKS.map(t => `<button class="btn btn-sm btn-jade" onclick="GameEngine.batchEducateChildren('${t.id}')" title="${esc(t.desc)}">全體修習 · ${t.name}</button>`).join("")}
            </div>
          </div>
        ` : ""}
        <p style="color:var(--text-sub); margin-top:0;">子嗣皆承襲雙色異瞳並隨年齡自動成長換裝（幼兒 → 小童 → 少年）。1–5 歲可舉辦「周歲抓周禮」，5–17 歲可每月於「家族私塾」定向培養（12 歲以上文才達 65 更有機會高中少年秀才），年滿 15 歲即可主動傳位！</p>
        <div class="grid-2">
          ${aliveKids.map(c => {
            const isHeir = st.heirId === c.id;
            const cSrc = GameEngine.getChildPortrait(c);
            const stage = GameEngine.getChildStageLabel(c.age);
            const relTag = c.generation <= st.generation ? "同輩兄弟" : (c.generation === st.generation + 1 ? `第 ${c.generation} 代直系子嗣` : `第 ${c.generation} 代直系孫輩`);
            const vChild = GameEngine.getVirginitySummary(c);
            const bStatus = c.birthStatus || "嫡子";
            const bPill = (bStatus === "嫡子" || bStatus === "記名嫡子" || bStatus === "過繼嫡嗣") ? "pill-gold" : (bStatus === "庶子" ? "pill-jade" : "pill-plum");
            const canLegitimize = (bStatus === "庶子" || bStatus === "外室子");
            const hasHall = (st.mansion.ancestral_hall || 0) >= 1;
            const reformableFlaws = (c.flaws || []).filter(f => REFORMABLE_FLAWS.includes(f));
            const marryClans = st.clans.filter(cl => cl.id !== "clan_bandit" && (cl.relation || 0) >= -15);
            return `
              <div class="sub-card" style="${isHeir ? "border-color:var(--gold-bright);" : ""}">
                <div style="display:flex; gap:12px; align-items:flex-start; margin-bottom:10px;">
                  <img src="${cSrc}" class="npc-avatar" alt="${esc(c.name)}" onclick="GameUI.openLightbox('${cSrc}')">
                  <div>
                    <h4 style="margin:0 0 4px;">${esc(c.name)} <span class="pill ${bPill}">${esc(bStatus)}</span> <span class="pill pill-plum">${c.role}</span> <span class="pill pill-cyan">${stage} · ${c.age}歲</span> ${isHeir ? '<span class="pill pill-gold">世子</span>' : ""}</h4>
                    <div style="font-size:13px; color:var(--text-sub); margin-bottom:3px;">${relTag} · <span class="pill ${vChild.pillClass}" style="padding:1px 6px; font-size:11.5px;">${vChild.shortLabel}</span>${c.examTitle ? ` <span class="pill pill-gold" style="padding:1px 6px; font-size:11.5px;">${esc(c.examTitle)}</span>` : ""}${c.martialExamTitle ? ` <span class="pill pill-crimson" style="padding:1px 6px; font-size:11.5px;">${esc(c.martialExamTitle)}</span>` : ""}${c.campaignMerits ? ` <span class="pill pill-jade" style="padding:1px 6px; font-size:11.5px;">從軍建功×${c.campaignMerits}</span>` : ""}${c.zhuazhouItem ? ` <span class="pill pill-cyan" style="padding:1px 6px; font-size:11.5px;">抓周·${esc(c.zhuazhouItem)}</span>` : ""}${c.spouseName ? ` <span class="pill ${c.spouseWidowed ? "pill-crimson" : "pill-plum"}" style="padding:1px 6px; font-size:11.5px;">${c.spouseWidowed ? `喪偶·${esc(c.spouseName)}` : `已娶·${esc(c.spouseName)}`}</span>` : ""}${c.recommendedOffice ? ` <span class="pill pill-jade" style="padding:1px 6px; font-size:11.5px;">舉薦在官</span>` : ""}</div>
                    <div style="font-size:13px; color:var(--plum);">生父：${esc(c.fatherName)} · 孕育：${esc(c.carrierName)} · 親情 ${Math.round(c.affinity || 80)}</div>
                    <div class="trait-row" style="margin-top:6px;">${renderCategorizedTraits(c, 2)}</div>
                  </div>
                </div>
                <div class="stats-7-grid" style="margin-bottom:10px;">
                  <div class="stat-mini"><span>文</span><strong>${c.stats.lit}</strong></div>
                  <div class="stat-mini"><span>武</span><strong>${c.stats.mar}</strong></div>
                  <div class="stat-mini"><span>商</span><strong>${c.stats.com}</strong></div>
                  <div class="stat-mini"><span>藝</span><strong>${c.stats.art}</strong></div>
                  <div class="stat-mini"><span>計</span><strong>${c.stats.sch}</strong></div>
                  <div class="stat-mini"><span>魅</span><strong>${c.stats.cha}</strong></div>
                  <div class="stat-mini"><span>運</span><strong>${c.stats.luc}</strong></div>
                </div>
                ${!c.zhuazhouDone && c.age >= 1 && c.age <= 5 ? `
                  <div style="padding:8px 10px; border-radius:8px; background:rgba(229,193,123,0.1); border:1px solid var(--border-gold); margin-bottom:10px;">
                    <div style="font-size:13px; color:var(--gold-bright); margin-bottom:6px; font-weight:700;">周歲抓周大禮（50兩 · 擇吉物祈福啟迪）：</div>
                    <div style="display:flex; gap:5px; flex-wrap:wrap;">
                      ${ZHUAZHOU_ITEMS.map(z => `<button class="btn btn-sm" onclick="GameEngine.holdZhuazhou('${c.id}','${z.id}')" title="${esc(z.desc)}">${z.name}</button>`).join("")}
                    </div>
                  </div>
                ` : ""}
                ${c.age >= 5 && c.age <= 17 ? `
                  <div style="padding:8px 10px; border-radius:8px; background:rgba(79,168,130,0.1); border:1px solid rgba(79,168,130,0.35); margin-bottom:10px;">
                    <div style="font-size:13px; color:var(--jade); margin-bottom:6px; font-weight:700;">家族私塾定向培養（60兩 · 10體力 · ${c.educatedThisMonth ? "本月已授課" : "本月可教"}）：</div>
                    <div style="display:flex; gap:5px; flex-wrap:wrap;">
                      ${CHILD_EDUCATE_TRACKS.map(t => `<button class="btn btn-sm" ${c.educatedThisMonth ? "disabled" : ""} onclick="GameEngine.educateChild('${c.id}','${t.id}')" title="${esc(t.desc)}">${t.name}</button>`).join("")}
                    </div>
                  </div>
                ` : ""}
                ${c.age >= 12 ? `
                  <div style="padding:8px 10px; border-radius:8px; background:rgba(124,198,235,0.09); border:1px solid rgba(124,198,235,0.35); margin-bottom:10px;">
                    <div style="font-size:13px; color:var(--cyan); margin-bottom:6px; font-weight:700;">萬里游學歷練（70兩 · 10體力 · 每年限一次 · ${c.tourDoneYear === st.date.year ? "本年已歸" : "本年可赴"}）：</div>
                    <div style="display:flex; gap:5px; flex-wrap:wrap;">
                      ${CHILD_GRAND_TOURS.map(tr => `<button class="btn btn-sm" ${c.tourDoneYear === st.date.year ? "disabled" : ""} onclick="GameEngine.sendChildGrandTour('${c.id}','${tr.id}')" title="${esc(tr.desc)}">${tr.name}</button>`).join("")}
                    </div>
                  </div>
                ` : ""}
                ${c.age >= 10 ? `
                  <div style="padding:8px 10px; border-radius:8px; background:rgba(229,193,123,0.08); border:1px solid rgba(229,193,123,0.32); margin-bottom:10px;">
                    <div style="font-size:13px; color:var(--gold-bright); margin-bottom:6px; font-weight:700;">宗祠家法管束（每年限一次 · ${c.disciplinedYear === st.date.year ? "本年已教誨" : "本年可行"}${reformableFlaws.length ? ` · 可革除缺陷：${reformableFlaws.join("、")}` : ""}）：</div>
                    <div style="display:flex; gap:6px; flex-wrap:wrap;">
                      <button class="btn btn-sm btn-jade" ${c.disciplinedYear === st.date.year ? "disabled" : ""} onclick="GameEngine.disciplineClanChild('${c.id}','counsel')">溫言訓誡 (10體力 · 親情+10/和睦+4)</button>
                      <button class="btn btn-sm btn-gold" ${c.disciplinedYear === st.date.year ? "disabled" : ""} onclick="GameEngine.disciplineClanChild('${c.id}','strict')">家法戒尺 (10體力 · 清譽+6/必革惡習)</button>
                      ${c.age >= 16 && !isHeir ? `<button class="btn btn-sm btn-crimson" onclick="if(confirm('確定於宗祠除名並將「${esc(c.name)}」逐出宗族？此舉不可逆！')) GameEngine.disciplineClanChild('${c.id}','expel')">逐出宗族</button>` : ""}
                    </div>
                  </div>
                ` : ""}
                ${c.age >= 16 && (!c.spouseName || c.spouseWidowed) ? `
                  <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; padding:8px 10px; border-radius:8px; background:rgba(216,133,172,0.09); border:1px solid rgba(216,133,172,0.32); margin-bottom:10px;">
                    <select id="marry-clan-${c.id}" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:4px 7px; border-radius:6px; font-size:12.5px;">
                      <option value="">不限望族（自動擇吉聯姻）</option>
                      ${marryClans.map(cl => `<option value="${cl.id}">${esc(cl.name)}（威勢${cl.power} · 關係${cl.relation}）</option>`).join("")}
                    </select>
                    <button class="btn btn-sm btn-plum" onclick="GameEngine.arrangeChildMarriage('${c.id}', document.getElementById('marry-clan-${c.id}')?.value || null)">${c.spouseWidowed ? "擇族續弦聯姻 (150兩 · 門第回禮)" : "擇族聯姻開枝散葉 (150兩 · 門第回禮)"}</button>
                  </div>
                ` : ""}
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  <button class="btn btn-sm btn-gold" ${c.rewardedYear === st.date.year ? "disabled" : ""} onclick="GameEngine.rewardClanMember('child','${c.id}')">${c.rewardedYear === st.date.year ? "本年已頒賞" : "家主頒賞 (40兩 · 親情+14 · 才學+2)"}</button>
                  ${!isHeir ? `<button class="btn btn-sm" onclick="GameEngine.designateHeir('${c.id}')">立為世子</button>` : ""}
                  ${canLegitimize ? `<button class="btn btn-sm btn-gold" ${!hasHall ? "disabled" : ""} onclick="GameEngine.legitimizeChild('${c.id}')">${hasHall ? "宗祠記嫡歸宗 (120兩 · 10體力)" : "宗祠記嫡 (需宗祠Lv.1)"}</button>` : ""}
                  ${c.age >= 12 && (c.examRank || 0) < 4 ? `<button class="btn btn-sm btn-gold" ${c.examDoneYear === st.date.year ? "disabled" : ""} onclick="GameEngine.sendChildToExam('${c.id}')">${c.examDoneYear === st.date.year ? "本年已赴文試" : `送赴文試 (${EXAM_RANKS[(c.examRank || 0) + 1].title} · ${45 + (c.examRank || 0) * 45}兩)`}</button>` : ""}
                  ${c.age >= 12 && (c.martialExamRank || 0) < 4 ? `<button class="btn btn-sm btn-crimson" ${c.martialExamDoneYear === st.date.year ? "disabled" : ""} onclick="GameEngine.sendChildToMartialExam('${c.id}')">${c.martialExamDoneYear === st.date.year ? "本年已赴武試" : `送赴武試 (${MARTIAL_EXAM_RANKS[(c.martialExamRank || 0) + 1].title} · ${50 + (c.martialExamRank || 0) * 45}兩)`}</button>` : ""}
                  ${c.age >= 15 ? `<button class="btn btn-sm btn-crimson" ${c.campaignDoneYear === st.date.year ? "disabled" : ""} onclick="GameEngine.sendChildToCampaign('${c.id}')">${c.campaignDoneYear === st.date.year ? "本年已赴軍陣" : "派遣從軍征戰 (65兩 · 10體力)"}</button>` : ""}
                  ${c.age >= 15 && !c.recommendedOffice && st.player.officialRank >= 6 ? `<button class="btn btn-sm btn-jade" onclick="GameEngine.recommendForOffice('child','${c.id}')">保舉出仕 (100兩 · 官脈月紅+47+·逐年升遷)</button>` : ""}
                  <button class="btn btn-sm btn-primary" ${c.age < 15 || st.player.pregnancy ? "disabled" : ""} onclick="GameEngine.abdicateToHeir('${c.id}')">${st.player.pregnancy ? "懷孕中暫不可傳位" : (c.age < 15 ? `尚差 ${15 - c.age} 歲成年` : "主動傳位繼承")}</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
        ${npcKidsSection}
      `;
    }
    return `
      <div class="cg-banner"><img src="${CG_BANNERS.war}" alt="血仇卷宗"><div class="cg-caption"><span>滅門血案追查 · 黑風寨與幕後權貴</span><span>線索進度 ${st.revenge.clues} / 15</span></div></div>
      <div class="choice-stack">
        ${REVENGE_ACTS.map(a => {
          const unlocked = a.act >= 5 ? st.revenge.resolved : (st.revenge.clues >= a.clueReq || st.revenge.resolved);
          return `<div class="sub-card" style="opacity:${unlocked ? 1 : 0.55}; ${unlocked ? "border-color:var(--gold);" : ""}"><h4>${a.title} ${unlocked ? '<span class="pill pill-jade">已查明</span>' : `<span class="pill">${a.act >= 5 ? "須擊破黑風總寨" : `需線索 ${a.clueReq}`}</span>`}</h4><p>${unlocked ? a.summary : (a.act >= 5 ? "集齊前四卷線索（10條以上）後，即可親率義師進攻黑風總寨昭雪滿門血仇！" : "尚未查獲足夠證據，請透過暗查血仇、酒樓說書人打聽、收買山賊眼線或施捨乞丐蒐證。")}</p></div>`;
        }).join("")}
      </div>
      <div style="margin-top:16px; text-align:right;">
        ${st.revenge.resolved ? `<span class="pill pill-jade" style="font-size:15px; padding:8px 16px;">滅門血仇已徹底昭雪，牌位榮耀九州</span>` : `<button class="btn btn-crimson btn-lg" ${st.revenge.clues < 10 ? "disabled" : ""} onclick="GameEngine.startDuel({mode:'combat', enemyName:'黑風總寨首領 · 茶朔洵與鬼童丸', enemyPower:105, prefId:'pref_changsha', isRevengeFinal:true})">${st.revenge.clues < 10 ? `需集滿 10 條線索方可發動總攻（現 ${st.revenge.clues}/10）` : "親率義師 · 決戰黑風總寨雪恨！"}</button>`}
      </div>
    `;
  }

  function renderMansionTab(st, tab) {
    if (tab === 0) {
      const mStage = GameEngine.getMansionStage(st);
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
      return `
        <div class="cg-banner"><img src="${mStage.cg}" alt="${esc(mStage.title)}"><div class="cg-caption"><span>${esc(st.clanName)} · ${esc(mStage.title)}（${esc(mStage.subtitle)}）</span><span>白銀 ${Math.floor(st.resources.silver)} 兩 · 僕役 ${st.servants || 0} · 護院 ${st.guards || 0}</span></div></div>
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.42); background:rgba(24,20,16,0.78);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <h4 style="margin:0;">府宅氣象四階演變（破敗殘垣 → 修葺小院 → 亂世塢堡 → 柱國華府）</h4>
            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
              ${mUpCands.length ? `<button class="btn btn-sm btn-gold" ${mBatchCnt === 0 ? "disabled" : ""} onclick="GameEngine.batchUpgradeMansion()">${mBatchCnt >= 2 ? `一鍵統修建築 (${mBatchCnt}處 · ${mBatchCost}兩 · 享95折)` : (mBatchCnt === 1 ? `一鍵修繕首處 (${mBatchCost}兩)` : `一鍵統修府邸 (需${mBatchCost}兩)`)}</button>` : '<span class="pill pill-jade">十二處建築皆臻滿階</span>'}
              <span class="pill pill-gold">現處第 ${mStage.stage + 1}/4 階</span>
            </div>
          </div>
          <p style="margin:0 0 10px; font-size:13.5px; color:var(--gold-bright);">${esc(mStage.nextHint)}</p>
          <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:10px;">
            ${stageGallery.map(sg => {
              const unlocked = mStage.stage >= sg.stage;
              const isCur = mStage.stage === sg.stage;
              return `
                <div style="text-align:center; padding:6px; border-radius:8px; border:1px solid ${isCur ? "var(--gold-bright)" : (unlocked ? "rgba(79,168,130,0.45)" : "rgba(255,255,255,0.12)")}; background:${isCur ? "rgba(229,193,123,0.12)" : "rgba(10,12,18,0.5)"}; opacity:${unlocked ? 1 : 0.48};">
                  <img src="${sg.cg}" alt="${esc(sg.label)}" style="width:100%; aspect-ratio:16/9; object-fit:cover; border-radius:6px; cursor:pointer;" onclick="GameUI.openLightbox('${sg.cg}')">
                  <div style="font-size:12.5px; font-weight:700; color:${isCur ? "var(--gold-bright)" : (unlocked ? "var(--jade)" : "var(--text-sub)")}; margin-top:5px;">${esc(sg.label)}</div>
                  <div style="font-size:11.5px; color:var(--text-sub);">${isCur ? "當前府邸氣象" : (unlocked ? "已歷階段" : sg.req)}</div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
        <div class="grid-3">
          ${MANSION_BUILDINGS.map(b => {
            const lv = st.mansion[b.id] || 0;
            const cost = Math.round(b.baseCost * Math.pow(1.48, lv));
            const label = lv === 0 ? b.ruinedName : `${b.name} Lv.${lv}/${b.maxLv}`;
            return `<div class="sub-card" style="${lv === 0 ? "border-color:rgba(234,120,130,0.4);" : ""}"><h4>${label}</h4><p>${b.effect}</p><div style="display:flex; justify-content:space-between; align-items:center;"><span class="pill">${b.category}</span>${lv >= b.maxLv ? `<span class="pill pill-jade">已臻極致</span>` : `<button class="btn btn-sm ${lv === 0 ? "btn-primary" : ""}" onclick="GameEngine.upgradeBuilding('${b.id}')">${lv === 0 ? "修復" : "擴建"} (${cost}兩)</button>`}</div></div>`;
          }).join("")}
        </div>
      `;
    }
      const unlocked = (st.mansion.main_hall || 0) >= 2;
      const retainers = st.npcs.filter(n => n.isRetainer && n.alive);
      const spyRetainers = retainers.filter(r => r.retainerDuty === "spy");
      const spyDoneThisMonth = st.spyMissionMonth === (st.date.year * 100 + st.date.month);
    return `
      <div class="grid-2" style="margin-bottom:14px;">
        <div class="sub-card">
          <h4>府邸總管自動減負（正房達 Lv.2 解鎖）</h4>
          <p>${unlocked ? "總管已就位，可自由勾選每月自動處理之繁瑣家務。" : "目前正房仍顯簡陋，請先將「正房主宅」修繕至 Lv.2 以延請總管。"}</p>
          <div style="display:flex; flex-direction:column; gap:12px; margin-top:12px; font-size:15px;">
            <label style="display:flex; align-items:center; gap:10px; cursor:pointer;"><input type="checkbox" ${!unlocked ? "disabled" : ""} ${st.stewardAuto.autoBuyGrain ? "checked" : ""} onchange="GameEngine.getState().stewardAuto.autoBuyGrain=this.checked; GameUI.renderActiveModal();"><span>月末存糧低於 20 擔時自動按時價（當前 ${Math.round(70 * (GameEngine.getDynastyEra().grainPriceMult || 1.0))} 兩）購入 55 擔米糧防斷糧</span></label>
            <label style="display:flex; align-items:center; gap:10px; cursor:pointer;"><input type="checkbox" ${!unlocked ? "disabled" : ""} ${st.stewardAuto.greetFollowed ? "checked" : ""} onchange="GameEngine.getState().stewardAuto.greetFollowed=this.checked; GameUI.renderActiveModal();"><span>每月自動遣僕向全部關注人物致意問候（全員好感 +1）</span></label>
            <label style="display:flex; align-items:center; gap:10px; cursor:pointer;"><input type="checkbox" ${!unlocked ? "disabled" : ""} ${st.stewardAuto.carePregnant ? "checked" : ""} onchange="GameEngine.getState().stewardAuto.carePregnant=this.checked; GameUI.renderActiveModal();"><span>自動照料府中有孕伴侶與族人（每日額外穩定胎象）</span></label>
          </div>
        </div>
        <div class="sub-card">
          <h4>宅邸內宅人手、玄影暗衛與風水</h4>
          <p>府邸男僕：<strong>${st.servants || 0} 名</strong>（月俸 4兩/名 · 助益健康與心情恢復）</p>
          <p>武藝護院：<strong>${st.guards || 0} 名</strong>（月俸 6兩/名 · 決鬥戰力 +${(st.guards || 0) * 5}）</p>
          <p>貼身玄影暗衛：<strong>Lv.${st.escortLevel || 0}/3</strong>（戰力 +${(st.escortLevel || 0) * 6} · 遇強擄調戲突圍與私會掩護 +${(st.escortLevel || 0) * 6}%）
            ${(st.escortLevel || 0) < 3 ? `<button class="btn btn-sm btn-gold" style="margin-left:8px;" onclick="GameEngine.trainShadowEscort()">訓練玄影暗衛 Lv.${(st.escortLevel || 0) + 1} (${180 * ((st.escortLevel || 0) + 1)}兩 · 15體力)</button>` : '<span class="pill pill-jade" style="margin-left:6px;">已滿階</span>'}
          </p>
          <p>祖墳宅邸風水：<strong>Lv.${st.fengshui || 0}</strong>（每月額外增聲望 +${(st.fengshui || 0) * 12}）</p>
          ${(st.gambleAddiction || 0) > 0 ? `<p style="color:var(--crimson);">當前賭癮：<strong>${st.gambleAddiction}%</strong> <button class="btn btn-sm btn-jade" style="margin-left:8px;" onclick="GameEngine.cureGambleAddiction()">宗祠跪香戒賭 (-35%)</button></p>` : ""}
          <p style="color:var(--cyan);">提示：可前往「九州人物」篩選「牙人／牙行掌櫃」僱傭僕役護院，或尋訪「算命先生／風水師」勘察風水！</p>
        </div>
      </div>
      <div class="sub-card">
        <h4>家族門客職司委任（現有門客 ${retainers.length} / ${GameEngine.getMaxRetainers()} 名 · 月俸 22兩/名）</h4>
        ${retainers.length
          ? `<div class="grid-2" style="margin-top:10px;">${retainers.map(r => `
              <div class="sub-card" style="margin:0;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; gap:6px; flex-wrap:wrap;">
                  <strong><span class="inline-npc" onclick="GameUI.openNpcDetail('${r.id}')">${esc(r.name)}</span>${r.recommendedOffice ? ' <span class="pill pill-jade">舉薦在官</span>' : ""}</strong>
                  <span class="pill pill-cyan">文${r.stats.lit} 武${r.stats.mar} 商${r.stats.com} 計${r.stats.sch}</span>
                </div>
                <select onchange="GameEngine.assignRetainerDuty('${r.id}', this.value)" style="width:100%; background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:7px 9px; border-radius:7px; font-size:14px; margin-bottom:6px;">
                  ${Object.values(RETAINER_DUTIES).map(d => `<option value="${d.id}" ${(r.retainerDuty || "none") === d.id ? "selected" : ""}>${d.name} — ${d.desc.slice(0, 18)}……</option>`).join("")}
                </select>
                ${!r.recommendedOffice && r.clanId !== "clan_bandit" && st.player.officialRank >= 6 ? `<button class="btn btn-sm btn-jade" onclick="GameEngine.recommendForOffice('retainer','${r.id}')">保舉門客出仕 (100兩 · 官脈月紅+47+·逐年升遷)</button>` : ""}
              </div>
            `).join("")}</div>`
          : `<p style="margin:0; color:var(--text-sub);">尚未延攬門客。先於「產業」購置城中民居，並於人物詳情將好感達 40 之才俊招為門客，即可在此委派「商號總管 / 族學西席 / 暗探密諜 / 護院教頭」！</p>`
        }
      </div>
      <div class="sub-card" style="margin-top:14px; border-color:rgba(130,200,220,0.42); background:rgba(15,22,30,0.82);">
        <h4>門閥情報網 · 暗探密諜指令（需委任暗探門客 · 每月限一次）${spyDoneThisMonth ? ' <span class="pill pill-jade">本月密諜已出動</span>' : ""}</h4>
        <p>${spyRetainers.length ? `當前暗探密諜：<strong>${spyRetainers.map(s => esc(s.name)).join("、")}</strong>。可按月親批密令，探查滅門血仇、搶占市肆商情或暗中平息朝野風波。` : "尚未指派暗探門客。請先於上方「家族門客職司委任」將至少一名門客調任為「暗探密諜」，即可啟動門閥情報網！"}</p>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-sm btn-crimson" ${!spyRetainers.length || spyDoneThisMonth ? "disabled" : ""} onclick="GameEngine.dispatchClanSpy('intel_revenge')">暗查血仇與朝政 (35兩 · 體力10 · 血仇線索/政績+35)</button>
          <button class="btn btn-sm btn-gold" ${!spyRetainers.length || spyDoneThisMonth ? "disabled" : ""} onclick="GameEngine.dispatchClanSpy('intel_market')">密探市肆行市套利 (35兩 · 體力10 · 商情差價 · 商才+2)</button>
          <button class="btn btn-sm btn-jade" ${!spyRetainers.length || spyDoneThisMonth ? "disabled" : ""} onclick="GameEngine.dispatchClanSpy('intel_clean')">暗中散財平息風波 (45兩 · 體力10 · 忌憚-10 · 清譽+8)</button>
        </div>
      </div>
      ${(() => {
        const hasApoth = (st.mansion.warm_spring || 0) >= 1 || (st.mansion.main_hall || 0) >= 2 || st.shops.some(s => s.typeId === "shop_perfume");
        const brewDone = st.tonicBrewMonth === (st.date.year * 100 + st.date.month);
        const longTargets = st.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort || n.isSwornBrother));
        return `
          <div class="sub-card" style="margin-top:14px; border-color:rgba(95,180,152,0.45); background:rgba(16,26,22,0.82);">
            <h4>宗族秘藥養生館 · 延壽與保胎秘方（每月限煉一劑 · 累計已煉 ${st.tonicsBrewed || 0} 劑）${brewDone ? ' <span class="pill pill-jade">本月藥爐已封</span>' : ""}</h4>
            <p style="margin:0 0 10px;">${hasApoth ? "藥爐火候已備，可按月熬製世家秘藥，為家主本人、正側室或金蘭義兄弟延年益壽（每人至多延壽 +10 歲）與全府安胎固本。" : '<span style="color:var(--crimson);">須先修復「湯泉藥浴 Lv.1」、「正房主宅 Lv.2」或名下置辦「玉露香粉店」方可開爐煉藥！</span>'}</p>
            <div style="margin-bottom:10px; display:flex; gap:8px; align-items:center; flex-wrap:wrap; font-size:13.5px;">
              <span>延壽膏進補對象：</span>
              <select id="tonic-longevity-target" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:6px 10px; border-radius:7px; font-size:13.5px;">
                <option value="player">家主 ${esc(st.player.name)}（${st.player.age}/${st.player.lifespan}歲 · 延壽 ${st.player.longevityDoses || 0}/2）</option>
                ${longTargets.map(n => `<option value="${n.id}">${esc(n.name)}（${n.isSpouse ? "正室" : (n.isSideConsort ? "側君" : "金蘭")} · ${n.age}/${n.lifespan}歲 · 延壽 ${n.longevityDoses || 0}/2）</option>`).join("")}
              </select>
            </div>
            <div class="grid-2">
              ${CLAN_TONICS.map(t => `
                <div class="sub-card" style="margin:0;">
                  <h4 style="font-size:14.5px; margin:0 0 5px;">${esc(t.name)} <span class="pill pill-gold">${t.cost}兩 · ${t.grainCost}糧</span></h4>
                  <p style="font-size:12.5px; margin:0 0 8px;">${esc(t.desc)}</p>
                  <button class="btn btn-sm btn-jade" ${!hasApoth || brewDone ? "disabled" : ""} onclick="GameEngine.brewClanTonic('${t.id}', ${t.supportsTarget ? "document.getElementById('tonic-longevity-target')?.value || 'player'" : "null"})">${!hasApoth ? "需藥浴/正房Lv.2/香粉店" : (brewDone ? "本月已煉藥" : `開爐煉製 (-${t.stamina}體力)`)}</button>
                </div>
              `).join("")}
            </div>
          </div>
        `;
      })()}
    `;
  }

  function renderIndustryTab(st, tab) {
    const tier = GameEngine.getClanTier(st.resources.reputation);
    if (tab === 0) {
      const retainers = st.npcs.filter(n => n.isRetainer && n.alive);
      const proj = GameEngine.getMonthlyFinanceProjection();
      const shopSyn = GameEngine.getShopSynergies();
      const activeSynIds = new Set(shopSyn.active.map(x => x.id));
      return `
        ${proj ? `
          <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.45); background:rgba(28,24,18,0.85);">
            <h4>家族賬房 · 本月收支預算總覽 <span class="pill pill-cyan">${esc(proj.eraName || "")}：${esc(proj.eraEffect || "")}</span></h4>
            <div style="display:flex; gap:14px; flex-wrap:wrap; font-size:14px; margin-bottom:4px;">
              <span>預期總入：<strong style="color:var(--jade);">+${proj.totalIncome} 兩</strong>（俸祿/封地 ${proj.offSalary + proj.fiefIncome} · 商鋪 ${proj.shopProfit} · 農莊 ${proj.farmRent}${proj.mineProfit > 0 ? ` · 山場礦脈 ${proj.mineProfit}` : ""}${proj.contractProfit > 0 ? ` · 特產商約 ${proj.contractProfit}` : ""}${proj.clanOfficialBonus > 0 ? ` · 官脈分紅 ${proj.clanOfficialBonus}` : ""}${proj.branchIncome > 0 ? ` · 外郡別院 ${proj.branchIncome}` : ""}${proj.swornSilver > 0 ? ` · 金蘭相助 ${proj.swornSilver}` : ""}${proj.keeperSavings > 0 ? ` · ${esc(proj.keeperName)}理家節流 ${proj.keeperSavings}` : ""}${proj.treasuryInterest > 0 ? ` · 族庫孳息 +${proj.treasuryInterest}` : ""}）</span>
              <span>預期總支：<strong style="color:var(--crimson);">-${proj.totalExpense} 兩</strong>（府邸 ${proj.mansionUpkeep} · 門客 ${proj.retainerPay} · 僕衛私兵 ${proj.troopUpkeep}${proj.loanMonthlyInterest > 0 ? ` · 錢莊月息記帳 ${proj.loanMonthlyInterest}` : ""}）</span>
              <span>預計淨利：<strong style="color:${proj.netSilver >= 0 ? "var(--gold-bright)" : "var(--crimson)"};">${proj.netSilver >= 0 ? "+" : ""}${proj.netSilver} 兩/月</strong> ｜ 糧草淨變化：<strong style="color:${proj.netGrain >= 0 ? "var(--jade)" : "var(--crimson)"};">${proj.netGrain >= 0 ? "+" : ""}${proj.netGrain} 擔/月</strong></span>
            </div>
          </div>
        ` : ""}
        ${(() => {
          const loan = st.bankLoan && st.bankLoan.principal > 0 ? st.bankLoan : null;
          const cap = GameEngine.getBankLoanCap(st);
          const hasBankShop = st.shops.some(s => s.typeId === "shop_bank");
          const ratePct = hasBankShop ? 4 : 5;
          const totalOwed = loan ? (loan.principal + (loan.interestAccrued || 0)) : 0;
          const overdue = loan && ((st.date.year * 12 + st.date.month) > (loan.dueYear * 12 + loan.dueMonth));
          return `
            <div class="sub-card" style="margin-bottom:14px; border-color:${overdue ? "rgba(218,92,108,0.65)" : "rgba(229,193,123,0.45)"}; background:${overdue ? "rgba(32,14,18,0.85)" : "rgba(22,20,16,0.82)"};">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
                <h4 style="margin:0;">通匯錢莊 · 世家借貸周轉（族階最高額度 ${cap} 兩 · 月息 ${ratePct}%${hasBankShop ? " · 自營錢莊享優惠" : ""}）</h4>
                ${loan ? `<span class="pill ${overdue ? "pill-crimson" : "pill-gold"}">${overdue ? "已逾還款期！" : `第 ${loan.dueYear} 年 ${loan.dueMonth} 月到期`}</span>` : '<span class="pill pill-jade">帳目清白 · 可隨時舉債周轉</span>'}
              </div>
              ${loan
                ? `<p style="margin:0 0 8px; font-size:13.5px;">當前欠款：本金 <strong>${loan.principal} 兩</strong> ＋ 應計息 <strong style="color:var(--crimson);">${loan.interestAccrued || 0} 兩</strong> ＝ 總計 <strong style="color:var(--gold-bright);">${totalOwed} 兩</strong>（六個月內本息清償即可免損商譽）。</p>
                   <div style="display:flex; gap:8px; flex-wrap:wrap;">
                     <button class="btn btn-sm btn-jade" ${st.resources.silver < Math.min(100, totalOwed) ? "disabled" : ""} onclick="GameEngine.repayBankLoan(${Math.min(100, totalOwed)})">先還 ${Math.min(100, totalOwed)} 兩</button>
                     <button class="btn btn-sm btn-gold" ${st.resources.silver < totalOwed ? "disabled" : ""} onclick="GameEngine.repayBankLoan()">全額清償 (${totalOwed} 兩 · 清譽+2)</button>
                   </div>`
                : `<p style="margin:0 0 8px; font-size:13.5px;">源自《吾今有世家》城中錢莊借貸：急缺現銀搶購低價行市、修築祖陵礦脈或操辦六禮婚儀時，可向錢莊舉債六個月周轉（同時僅限一筆未清借款）。</p>
                   <div style="display:flex; gap:8px; flex-wrap:wrap;">
                     <button class="btn btn-sm btn-primary" onclick="GameEngine.takeBankLoan(150)">借貸 150 兩</button>
                     <button class="btn btn-sm btn-primary" ${cap < 300 ? "disabled" : ""} onclick="GameEngine.takeBankLoan(300)">借貸 300 兩</button>
                     <button class="btn btn-sm btn-gold" onclick="GameEngine.takeBankLoan(${cap})">滿額借貸 (${cap} 兩)</button>
                   </div>`}
            </div>
          `;
        })()}
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(79,168,130,0.42); background:rgba(14,24,22,0.78);">
          <h4>門閥商幫 · 跨業聯營組合（已激活 ${shopSyn.active.length} / ${SHOP_SYNERGIES.length} 組${shopSyn.profitBonus > 0 ? ` · 總商利加成 +${Math.round(shopSyn.profitBonus * 100)}%` : ""}）</h4>
          <div class="grid-2" style="margin-top:8px;">
            ${SHOP_SYNERGIES.map(syn => {
              const on = activeSynIds.has(syn.id);
              return `<div class="sub-card" style="margin:0; ${on ? "border-color:var(--jade); background:rgba(79,168,130,0.14);" : "opacity:0.72;"}"><div style="display:flex; justify-content:space-between; align-items:center; gap:6px;"><strong>${syn.name}</strong><span class="pill ${on ? "pill-jade" : ""}">${on ? "已聯營生效" : syn.reqText}</span></div><p style="margin:4px 0 0; font-size:13px;">${syn.desc}</p></div>`;
            }).join("")}
          </div>
        </div>
        ${(() => {
          const upCands = st.shops.map(s => { const def = SHOP_TYPES.find(t => t.id === s.typeId); return (def && s.level < 5) ? Math.round(def.cost * 0.85 * s.level) : null; }).filter(x => x !== null).sort((a, b) => a - b);
          let discCnt = 0, discSum = 0;
          for (const c of upCands) { const dc = Math.round(c * 0.95); if (discSum + dc <= st.resources.silver) { discSum += dc; discCnt += 1; } else break; }
          const bCnt = discCnt >= 2 ? discCnt : (upCands.length && st.resources.silver >= upCands[0] ? 1 : 0);
          const bCost = discCnt >= 2 ? discSum : (upCands[0] || 0);
          const usedMgrIds = new Set(st.shops.map(s => s.managerNpcId).filter(Boolean));
          const idleMgrCnt = retainers.filter(r => !usedMgrIds.has(r.id)).length;
          const emptyShopCnt = st.shops.filter(s => !s.managerNpcId || !retainers.some(r => r.id === s.managerNpcId)).length;
          const canAutoMgr = Math.min(idleMgrCnt, emptyShopCnt);
          return `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; flex-wrap:wrap; gap:10px;">
              <span style="color:var(--gold-bright); font-size:15.5px;">已購商鋪：${st.shops.length} / ${tier.maxShops} ｜ 城中民居：${st.houses} 處（總門客席位 ${GameEngine.getMaxRetainers()} 名）</span>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                ${canAutoMgr > 0 ? `<button class="btn btn-sm btn-jade" onclick="GameEngine.autoAssignShopManagers()">一鍵補派掌櫃 (${canAutoMgr}鋪 · 月利+18%)</button>` : ""}
                ${upCands.length ? `<button class="btn btn-sm btn-gold" ${bCnt === 0 ? "disabled" : ""} onclick="GameEngine.batchUpgradeShops()">${bCnt >= 2 ? `一鍵集體擴建 (${bCnt}間 · ${bCost}兩 · 享95折)` : (bCnt === 1 ? `一鍵擴建最平商鋪 (${bCost}兩)` : `一鍵擴建商鋪 (需${bCost}兩)`)}</button>` : ""}
                <button class="btn btn-sm btn-primary" onclick="GameEngine.buyHouse()">購置城中民居 (${260 + st.houses * 120}兩)</button>
              </div>
            </div>
          `;
        })()}
        ${st.shops.length ? `<h4 style="color:var(--gold); margin:10px 0;">名下商鋪（委派門客掌櫃可額外增利 +18%）</h4><div class="grid-3" style="margin-bottom:16px;">${st.shops.map(s => { const def = SHOP_TYPES.find(x => x.id === s.typeId); const upCost = Math.round(def.cost * 0.85 * s.level); return `<div class="sub-card"><h4>${esc(s.name)} <span class="pill pill-gold">Lv.${s.level}</span></h4><p>${def.desc}</p><div style="margin-bottom:8px;"><select onchange="GameEngine.assignShopManager('${s.id}', this.value)" style="width:100%; background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:5px 8px; border-radius:6px; font-size:13px;"><option value="">家主親理（未派門客）</option>${retainers.map(r => `<option value="${r.id}" ${s.managerNpcId === r.id ? "selected" : ""}>掌櫃：${esc(r.name)}（主屬性 ${r.stats[def.stat]}）</option>`).join("")}</select></div><button class="btn btn-sm" ${s.level >= 5 ? "disabled" : ""} onclick="GameEngine.upgradeShop('${s.id}')">${s.level >= 5 ? "已滿級" : `擴建 (${upCost}兩)`}</button></div>`; }).join("")}</div>` : ""}
        <h4 style="color:var(--gold); margin:10px 0;">可購置商鋪類型（源自《吾今有世家》城中商肆）</h4>
        <div class="grid-3">${SHOP_TYPES.map(def => `<div class="sub-card"><h4>${def.name} <span class="pill pill-jade">月利約 ${def.baseProfit}+</span></h4><p>${def.desc}</p><button class="btn btn-sm btn-primary" onclick="GameEngine.buyShop('${def.id}')">購置開張 (${def.cost}兩)</button></div>`).join("")}</div>
      `;
    }
    if (tab === 1) {
      const farmCost = 360 + st.farms.length * 220;
      const proj = GameEngine.getMonthlyFinanceProjection();
      const irrLv = st.farmIrrigationLv || 0;
      const irrCost = 180 + irrLv * 140;
      const reliefDone = st.farmReliefMonth === (st.date.year * 100 + st.date.month);
      const reliefSilver = GameEngine.getWorldTrend().id === "trend_drought" ? 75 : 55;
      return `
        ${(() => {
          const exCands = st.farms.filter(f => f.area < 10).map(f => 220 * f.area).sort((a, b) => a - b);
          let fDiscCnt = 0, fDiscSum = 0;
          for (const c of exCands) { const dc = Math.round(c * 0.95); if (fDiscSum + dc <= st.resources.silver) { fDiscSum += dc; fDiscCnt += 1; } else break; }
          const fbCnt = fDiscCnt >= 2 ? fDiscCnt : (exCands.length && st.resources.silver >= exCands[0] ? 1 : 0);
          const fbCost = fDiscCnt >= 2 ? fDiscSum : (exCands[0] || 0);
          return `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:8px;">
              <span style="color:var(--gold-bright); font-size:15.5px;">家族農莊：${st.farms.length} / ${tier.maxFarms} 座（佃農達 20 人自動設立莊頭按月繳租產糧）</span>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                ${exCands.length ? `<button class="btn btn-sm btn-gold" ${fbCnt === 0 ? "disabled" : ""} onclick="GameEngine.batchExpandFarms()">${fbCnt >= 2 ? `一鍵批次擴墾 (${fbCnt}座 · ${fbCost}兩 · 享95折)` : (fbCnt === 1 ? `一鍵擴墾最平農莊 (${fbCost}兩)` : `一鍵批次擴墾 (需${fbCost}兩)`)}</button>` : ""}
                <button class="btn btn-sm btn-primary" onclick="GameEngine.buyFarm()">置辦新農莊 (${farmCost}兩)</button>
              </div>
            </div>
          `;
        })()}
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(79,168,130,0.45); background:rgba(16,28,24,0.82);">
          <h4>莊園水利與義倉平糶 · 天時農政（水利 Lv.${irrLv}/3 · 全莊佃租與糧產 +${irrLv * 10}%）</h4>
          <p style="margin:0 0 8px;">興修水利渠堰可永久增產並抵禦旱蝗天災；存糧充裕時亦可每月開倉平糶惠及鄉里，將餘糧轉為白銀、聲望、清譽與政績！</p>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button class="btn btn-sm btn-jade" ${!st.farms.length || irrLv >= 3 ? "disabled" : ""} onclick="GameEngine.manageFarmProject('irrigate')">${irrLv >= 3 ? "水利渠堰已臻極致 (Lv.3)" : (!st.farms.length ? "須先置辦農莊方可興修水利" : `興修水利渠堰 Lv.${irrLv + 1} (${irrCost}兩 · 15體力 · 永久+10%)`)}</button>
            <button class="btn btn-sm btn-gold" ${reliefDone || st.resources.grain < 25 ? "disabled" : ""} onclick="GameEngine.manageFarmProject('relief')">${reliefDone ? "本月已開倉平糶" : `開倉平糶賑鄉 (-25擔糧 · 10體力 · +${reliefSilver}兩/聲望+35/清譽+8)`}</button>
          </div>
        </div>
        ${!st.farms.length ? `<div class="sub-card" style="margin-bottom:16px;"><p>尚未置辦郊外農莊。購置農莊後流民會自動投奔開墾水田、茶樹與魚塘，源源提供白銀與軍糧。</p></div>` : `<div class="grid-2" style="margin-bottom:16px;">${st.farms.map(f => { const fd = proj?.farmDetails?.[f.id] || { rent: Math.round(f.farmers * 4.5), grain: Math.round(f.farmers * 2.2) }; return `<div class="sub-card"><h4>${esc(f.name)} ${f.hasSteward ? '<span class="pill pill-jade">已設莊頭</span>' : '<span class="pill">招佃中</span>'}</h4><p>田畝規模：${f.area} 頃 · 農戶：${f.farmers} / ${f.area * 10} 戶 · 預計月產佃租 ~${fd.rent} 兩、糧草 ~${fd.grain} 擔</p><button class="btn btn-sm btn-jade" ${f.area >= 10 ? "disabled" : ""} onclick="GameEngine.expandFarm('${f.id}')">${f.area >= 10 ? "已達十頃極限" : `開墾擴建 (${220 * f.area}兩)`}</button></div>`; }).join("")}</div>`}
        ${(() => {
          const mines = st.clanMines || [];
          const canMineRank = tier.rank >= 2 || st.date.year >= 2;
          return `
            <div class="sub-card" style="border-color:rgba(229,193,123,0.48); background:rgba(24,20,16,0.82);">
              <h4>九州山場礦脈 · 勘礦採冶（已領 ${mines.length}/${CLAN_MINES.length} 處${proj?.mineProfit ? ` · 預計月產 +${proj.mineProfit} 兩` : ""} · 跨代永存）</h4>
              <p style="margin:0 0 10px; font-size:13.5px;">源自《吾今有世家》山澤礦場：達「寒門立戶」(2階) 或立族滿第 2 年即可勘領官鹽、赤鐵、青銅與暖玉礦脈，源源提供月銀、聲望、軍功與沙場戰力！</p>
              <div class="grid-2">
                ${CLAN_MINES.map(mn => {
                  const owned = mines.includes(mn.id);
                  return `
                    <div class="sub-card" style="margin:0; ${owned ? "border-color:var(--jade); background:rgba(79,168,130,0.12);" : ""}">
                      <h4 style="font-size:14.5px; margin:0 0 5px;">${esc(mn.name)} ${owned ? '<span class="pill pill-jade">開採生利中</span>' : `<span class="pill pill-gold">基準 +${mn.baseProfit}兩/月</span>`}</h4>
                      <p style="font-size:12.5px; margin:0 0 8px;">${esc(mn.desc)}</p>
                      ${owned ? `<span style="font-size:12.5px; color:var(--jade);">已納入${esc(st.clanName)}永久山場產業，按月結算</span>` : `<button class="btn btn-sm btn-gold" ${!canMineRank ? "disabled" : ""} onclick="GameEngine.claimClanMine('${mn.id}')">${canMineRank ? `勘領開採 (${mn.cost}兩 · ${mn.stamina}體力)` : "需寒門立戶或滿第2年"}</button>`}
                    </div>
                  `;
                }).join("")}
              </div>
            </div>
          `;
        })()}
      `;
    }
    if (tab === 2) {
      const curPref = st.prefectures.find(pr => pr.id === st.currentPrefId) || PREFECTURES[0];
      const hasFeeWaiver = st.doctrineId === "doc_commerce" || st.shops.some(s => s.typeId === "shop_bank");
      const hasAbacus = (st.clanHeirlooms || []).includes("hl_abacus");
      const hasBranchHere = (st.clanBranches || []).includes(curPref.id);
      const taxLabel = hasFeeWaiver
        ? '<strong style="color:var(--jade);">0%（貨殖興邦／錢莊免市稅）</strong>'
        : (st.courtFaction === "fac_shangfa" ? '<strong style="color:var(--gold-bright);">2.5%（商閥派系市稅減半）</strong>' : "<strong>5% 牙行市稅</strong>");
      const monthStamp = st.date.year * 100 + st.date.month;
      const caravanDone = st.caravanDoneMonth === monthStamp;
      const allyCount = st.clans.filter(c => (c.allied || c.bloodPact) && c.id !== "clan_bandit").length;
      const era = GameEngine.getDynastyEra();
      const eraSafetyMod = (era.raidMult || 1.0) > 1.1 ? -6 : ((era.raidMult || 1.0) < 0.9 ? 5 : 0);
      const hasBlade = (st.clanHeirlooms || []).includes("hl_blade");
      const fiefMarketBonus = (st.fief.buildings?.fief_market || 0) * 3;
      return `
        <p style="color:var(--text-sub); margin-top:0;">當前身處「<strong style="color:var(--gold-bright);">${esc(curPref.name)}</strong>（特產：${esc(curPref.specialty)}）」！在特產產地進貨享 <strong style="color:var(--jade);">-22% 產地低價</strong>，跨郡運往非產地拋售即賺高額差價！出貨市稅：${taxLabel}${hasAbacus ? ' ｜ <strong style="color:var(--gold-bright);">紫檀黃金如意算盤：進貨價 -5%</strong>' : ""}${hasBranchHere ? ' ｜ <strong style="color:var(--cyan);">本郡外館別院：進貨再 -4%</strong>' : ""}。</p>
        <div class="grid-2" style="margin-bottom:18px;">
          ${TRADE_GOODS.map(g => {
            const loc = GameEngine.getLocalCommodityPrice(g.id);
            const held = st.inventory.goods[g.id] || 0;
            const tCls = loc.trend === "暴漲" ? "pill pill-crimson" : (loc.trend === "暴跌" ? "pill pill-jade" : "pill");
            const locCls = loc.isOrigin ? "pill pill-jade" : (loc.tag === "異地緊俏" ? "pill pill-gold" : "pill");
            const priceLabel = (loc.buyPrice && loc.buyPrice < loc.price) ? `進 ${loc.buyPrice} / 售 ${loc.price} 兩/${g.unit}` : `${loc.price} 兩/${g.unit}`;
            return `<div class="sub-card" style="${loc.isOrigin ? "border-color:rgba(79,168,130,0.45);" : ""}"><div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;"><h4 style="margin:0;">${g.name} <span class="${tCls}">${loc.trend}</span> <span class="${locCls}">${loc.tag}</span></h4><strong style="color:var(--gold-bright); font-size:15.5px;">${priceLabel}</strong></div><p>九州均價 ${loc.baseMarket} 兩 · 產地特產：${g.specialtyKey} · 庫存：${held} ${g.unit}</p><div style="display:flex; gap:7px; flex-wrap:wrap;"><button class="btn btn-sm btn-primary" onclick="GameEngine.tradeCommodity('${g.id}', 1, true)">買 1</button><button class="btn btn-sm" onclick="GameEngine.tradeCommodity('${g.id}', 5, true)">買 5</button><button class="btn btn-sm btn-jade" ${held < 1 ? "disabled" : ""} onclick="GameEngine.tradeCommodity('${g.id}', 1, false)">賣 1</button><button class="btn btn-sm btn-jade" ${held < 1 ? "disabled" : ""} onclick="GameEngine.tradeCommodity('${g.id}', ${held}, false)">全拋</button></div></div>`;
          }).join("")}
        </div>
        <h4 style="color:var(--gold); margin:0 0 8px; font-size:16.5px;">亂世商道 · 家族跨郡商隊押運（每月限派一次 · 累計凱旋 ${st.caravansCompleted || 0} 次）${caravanDone ? ' <span class="pill pill-jade">本月已發車</span>' : ""}</h4>
        <p style="color:var(--text-sub); margin:0 0 10px; font-size:13.5px;">商隊平安率受商才、武藝、護院（${st.guards || 0}名）、玄影暗衛（Lv.${st.escortLevel || 0}）、結盟世家（${allyCount}家）、封邑榷場（+${fiefMarketBonus}%）、玄鐵龍淵劍及政局影響；如遇匪伏，強大護衛可保回七成貨本並有機會奪得血仇線索。</p>
        <div class="grid-2">
          ${CARAVAN_ROUTES.map(r => {
            const safeProb = Math.min(97, Math.max(35, Math.round(r.baseSafe + st.player.stats.com * 0.14 + st.player.stats.mar * 0.10 + (st.guards || 0) * 4 + (st.escortLevel || 0) * 6 + Math.min(15, allyCount * 3) + (hasBlade ? 8 : 0) + (st.clanStance === "stance_martial" ? 6 : 0) + fiefMarketBonus + eraSafetyMod)));
            return `<div class="sub-card" style="border-color:rgba(229,193,123,0.34);">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:6px;">
                <h4 style="margin:0;">${esc(r.name)} <span class="pill pill-cyan">${esc(r.path)}</span></h4>
                <span class="pill ${safeProb >= 80 ? "pill-jade" : (safeProb >= 65 ? "pill-gold" : "pill-crimson")}">平安率 ${safeProb}%</span>
              </div>
              <p style="margin:0 0 8px;">${esc(r.desc)}</p>
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                <span style="font-size:13px; color:var(--gold-bright);">貨本 ${r.capital} 兩 → 預計回籠 ${r.minReturn}–${r.maxReturn} 兩+</span>
                <button class="btn btn-sm btn-gold" ${caravanDone || st.resources.silver < r.capital ? "disabled" : ""} onclick="GameEngine.dispatchClanCaravan('${r.id}')">${caravanDone ? "本月已出行" : `派遣商隊 (${r.capital}兩 · 10體力)`}</button>
              </div>
            </div>`;
          }).join("")}
        </div>
        ${(() => {
          const contracts = st.tradeContracts || [];
          const eligibleClans = st.clans.filter(c => c.id !== "clan_bandit" && (c.relation || 0) >= TRADE_CONTRACT_CONFIG.minRelation);
          const edMult = GameEngine.getImperialEdict(st).shopMult || 1.0;
          return `
            <div class="sub-card" style="margin-top:16px; border-color:rgba(79,168,130,0.48); background:rgba(14,24,22,0.84);">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                <h4 style="margin:0;">九州特產跨年供貨合約 · 歲末大盤點紅利（進行中 ${contracts.length}/${TRADE_CONTRACT_CONFIG.maxActive} · 累計履約 ${st.contractsCompleted || 0} 份）</h4>
                <span class="pill pill-gold">按金 ${TRADE_CONTRACT_CONFIG.deposit}兩 · 12月滿期賞 +${TRADE_CONTRACT_CONFIG.maturityBonus}兩</span>
              </div>
              <p style="margin:0 0 10px; font-size:13.5px; color:var(--text-sub);">與關係達 ${TRADE_CONTRACT_CONFIG.minRelation} 以上之友好世家簽訂十二個月特產長期供貨合約，按月坐收穩定批發分紅，滿期更享歲末大盤點紅利（+${TRADE_CONTRACT_CONFIG.maturityBonus}兩、聲望+${TRADE_CONTRACT_CONFIG.maturityRep}、關係+${TRADE_CONTRACT_CONFIG.maturityRel}；若交惡至 -20 以下則商約破裂）。</p>
              ${contracts.length ? `
                <div class="grid-2" style="margin-bottom:10px;">
                  ${contracts.map(ct => {
                    const pc = st.clans.find(c => c.id === ct.clanId);
                    const gd = TRADE_GOODS.find(g => g.id === ct.goodId);
                    const mCut = (pc && gd) ? Math.round((28 + gd.basePrice * 0.22 + (pc.allied ? 10 : 0)) * (1 + (st.player.stats.com || 40) * 0.004) * edMult) : 0;
                    return `<div class="sub-card" style="margin:0; border-color:var(--jade); background:rgba(79,168,130,0.11);">
                      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                        <strong>${esc(ct.clanName)} · ${esc(ct.goodName)}</strong>
                        <span class="pill pill-jade">尚餘 ${ct.monthsLeft} 月</span>
                      </div>
                      <div style="font-size:12.5px; color:var(--text-sub); margin-bottom:6px;">預計月分紅 <strong style="color:var(--gold-bright);">+${mCut} 兩</strong> · 滿期紅利 +${TRADE_CONTRACT_CONFIG.maturityBonus} 兩</div>
                      <button class="btn btn-sm btn-crimson" onclick="GameEngine.cancelTradeContract('${ct.id}')">提前解約 (退按金50兩 · 關係-6)</button>
                    </div>`;
                  }).join("")}
                </div>
              ` : ""}
              ${contracts.length < TRADE_CONTRACT_CONFIG.maxActive ? (
                eligibleClans.length ? `
                  <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                    <select id="trade-contract-clan" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:6px 9px; border-radius:7px; font-size:13.5px;">
                      ${eligibleClans.map(c => `<option value="${c.id}">${esc(c.name)}（關係 ${c.relation}${c.allied ? " · 商盟+10/月" : ""}）</option>`).join("")}
                    </select>
                    <select id="trade-contract-good" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:6px 9px; border-radius:7px; font-size:13.5px;">
                      ${TRADE_GOODS.map(g => `<option value="${g.id}">${esc(g.name)}（均價 ${g.basePrice}兩 · 產地${g.specialtyKey}）</option>`).join("")}
                    </select>
                    <button class="btn btn-sm btn-gold" ${st.resources.silver < TRADE_CONTRACT_CONFIG.deposit ? "disabled" : ""} onclick="GameEngine.signTradeContract(document.getElementById('trade-contract-clan')?.value, document.getElementById('trade-contract-good')?.value)">簽訂 12 月供貨長約 (${TRADE_CONTRACT_CONFIG.deposit}兩 · 10體力)</button>
                  </div>
                ` : `<p style="margin:0; font-size:13px; color:var(--gold);">尚無關係達 ${TRADE_CONTRACT_CONFIG.minRelation} 以上之友好世家，請先於「九州輿圖／世家名錄」遣使修好後再行簽約。</p>`
              ) : `<span class="pill pill-jade">已達同時兩份跨年長約上限</span>`}
            </div>
          `;
        })()}
      `;
    }
    const monthStampC = st.date.year * 100 + st.date.month;
    const craftDone = st.craftDoneMonth === monthStampC;
    const brandPrefix = st.clanName.replace(/(?:世家|宗族|門閥|望族)$/, "").replace(/氏$/, "") + "氏";
    const hasJade = (st.clanAntiques || []).includes("ant_jade");
    const hasAbacusC = (st.clanHeirlooms || []).includes("hl_abacus");
    return `
      <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.45); background:rgba(26,22,16,0.82);">
        <h4>世家傳承秘坊 · 四大獨門名品（每月限開窯一批 · 累計已出品 ${st.craftsProduced || 0} 批）${craftDone ? ' <span class="pill pill-jade">本月秘坊已出品</span>' : ""}</h4>
        <p style="margin:0;">依託名下商鋪、農莊或藏書閣研製「${esc(brandPrefix)}」獨門傳世名品！可擇一<strong>名門特銷換取重金</strong>（受家主專長、商鋪等級、如意算盤與白玉璧加乘），或<strong>裝匣進貢朝廷御覽</strong>速增聲望、政績、清譽並化解朝廷忌憚！</p>
      </div>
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
            <div class="sub-card" style="${unlocked ? "border-color:rgba(95,180,152,0.45);" : "opacity:0.78;"}">
              <h4>${esc(brandPrefix)} · ${esc(cr.name)} <span class="pill pill-gold">${cr.cost}兩 · ${cr.grainCost}糧</span></h4>
              <p style="margin:0 0 8px;">${esc(cr.desc)}</p>
              ${unlocked
                ? `<div style="display:flex; gap:8px; flex-wrap:wrap;">
                     <button class="btn btn-sm btn-jade" ${craftDone ? "disabled" : ""} onclick="GameEngine.produceClanCraft('${cr.id}','sell')">${craftDone ? "本月已出品" : `名門特銷 (估收 ${estGross}兩 · +25聲望)`}</button>
                     <button class="btn btn-sm btn-gold" ${craftDone ? "disabled" : ""} onclick="GameEngine.produceClanCraft('${cr.id}','tribute')">${craftDone ? "本月已出品" : "進貢御覽 (+65聲望 · +32政績 · 忌憚-6)"}</button>
                   </div>`
                : `<span class="pill pill-crimson">${esc(cr.reqText)}</span>`}
            </div>
          `;
        }).join("")}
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
      const wenBonus = (st.mansion.wen_temple || 0) * 4 + (st.fengshui || 0) * 2 + (trend.examBonus || 0) + (era.examBonus || 0) + classicLitBonus + stipendExamBonus + cleanRepExamMod + heirloomExamBonus + factionExamBonus + fiefAcademyBonus + plaqueExamBonus + tombExamBonus + edictExamBonus + (st.doctrineId === "doc_scholar" ? 8 : 0) + (st.clanStance === "stance_strict" ? 6 : 0) + (GameEngine.hasTrait(p, "文魁轉世") ? 8 : 0) + (GameEngine.hasTrait(p, "文章錦繡") ? 6 : 0);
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
        + (GameEngine.hasTrait(p, "武聖轉世") ? 8 : 0) + (GameEngine.hasTrait(p, "劍術通玄") ? 6 : 0);
      const marChance = nextMarExam ? Math.min(96, Math.max(12, Math.round(32 + ((p.stats.mar || 30) - nextMarExam.marReq) * 1.45 + (p.stats.luc || 50) * 0.25 + wuBonus))) : 100;
      const marFee = 45 + curMarRank * 55;
      const marCombatBonus = [0, 2, 4, 6, 10][curMarRank] || 0;
      const marDone = st.martialExamDoneMonth === (st.date.year * 100 + st.date.month);
      return `
        <div class="cg-banner"><img src="${CG_BANNERS.study}" alt="書齋科舉"><div class="cg-caption"><span>文科功名：${p.examTitle || curExam.title} ｜ 武科功名：${p.martialExamTitle || curMarExam.title}</span><span>文才 ${p.stats.lit} · 武藝 ${p.stats.mar} · 幸運 ${p.stats.luc}${tombExamBonus ? " · 牌位閣 +3%" : ""}${plaqueExamBonus ? " · 御匾 +3%" : ""}${st.clanStance === "stance_strict" ? " · 嚴明家法 +6%" : ""}</span></div></div>
        <h4 style="color:var(--gold-bright); margin:0 0 8px;">文科科舉 · 經史策論取仕</h4>
        <div class="choice-grid-4" style="margin-bottom:14px;">${EXAM_RANKS.slice(1).map(ex => `<div class="sub-card" style="${p.examRank >= ex.level ? "border-color:var(--jade); background:rgba(46,134,98,0.12);" : ""}"><h4>${ex.title} ${p.examRank >= ex.level ? '<span class="pill pill-jade">已中</span>' : ""}</h4><p>建議文才 ≥ ${ex.litReq}</p><p>${ex.bonus}</p></div>`).join("")}</div>
        ${nextExam ? `<div class="sub-card" style="margin-bottom:18px;"><h4>文科試煉：應考「${nextExam.title}」</h4><p>依當前文才、幸運、風水、牌位閣、大勢與才能天賦加成核算，本次高中勝算約 <strong style="color:var(--gold-bright); font-size:17px;">${chance}%</strong>（需盤纏 ${fee} 兩、體力 25；每月限赴文試一次，高中並結交科場同年／座師！）。</p><button class="btn btn-primary btn-lg" ${st.examDoneMonth === (st.date.year * 100 + st.date.month) ? "disabled" : ""} onclick="GameEngine.takeImperialExam()">${st.examDoneMonth === (st.date.year * 100 + st.date.month) ? "本月已赴文試（待下月開考）" : `整冠入場 · 應考${nextExam.title}`}</button></div>` : `<div class="sub-card" style="margin-bottom:18px;"><p style="color:var(--jade);">你已文科金榜題名高中「${p.examTitle}」，可專心於官場升遷與主政郡縣！</p></div>`}
        <div class="sub-card" style="border-color:rgba(218,92,108,0.42); background:rgba(26,16,18,0.82);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <h4 style="margin:0; color:var(--gold-bright);">武科科舉 · 弓馬校場取仕（源自《吾今有世家》文武雙科並舉）</h4>
            <span class="pill ${curMarRank > 0 ? "pill-jade" : "pill-gold"}">當前：${esc(p.martialExamTitle || curMarExam.title)}${marCombatBonus > 0 ? ` · 沙場戰力 +${marCombatBonus}` : ""}</span>
          </div>
          <div class="choice-grid-4" style="margin-bottom:12px;">${MARTIAL_EXAM_RANKS.slice(1).map(mx => `<div class="sub-card" style="margin:0; ${curMarRank >= mx.level ? "border-color:var(--jade); background:rgba(46,134,98,0.12);" : ""}"><h4>${mx.title} ${curMarRank >= mx.level ? '<span class="pill pill-jade">已中</span>' : ""}</h4><p>建議武藝 ≥ ${mx.marReq}</p><p>${mx.bonus}</p></div>`).join("")}</div>
          ${nextMarExam
            ? `<p style="margin:0 0 10px; font-size:13.5px;">依當前武藝（${p.stats.mar}）、幸運、武聖祠、演武場、傳家寶刀與守陵義廬核算，應考「${nextMarExam.title}」勝算約 <strong style="color:var(--gold-bright); font-size:17px;">${marChance}%</strong>（需盤纏 ${marFee} 兩、體力 25；與文試分開計次，高中直獲軍功與永久沙場戰力加成！）。</p>
               <button class="btn btn-crimson btn-lg" ${marDone ? "disabled" : ""} onclick="GameEngine.takeMartialExam()">${marDone ? "本月已赴武試（待下月開考）" : `披甲登台 · 應考${nextMarExam.title}`}</button>`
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
      return `
        <div class="cg-banner"><img src="${CG_BANNERS.official_county}" alt="衙署簽押差事"><div class="cg-caption"><span>每月衙署與坊市庶務 · 歷練積累政績</span><span>當前官階：${OFFICIAL_RANKS[p.officialRank]?.title || "布衣白身"} · 累計政績 ${p.officialMerit}</span></div></div>
        <p style="color:var(--text-sub); margin-top:0;">每月刷新五項差事，每項皆可選擇「穩妥完成 (100%)」或「冒險立功」，每次耗體力 15（已依亂世政局「${esc(era.name)}」、本年大勢與天賦實算賞銀與政績）。</p>
        <div class="choice-stack">
          ${st.monthlyTasks.map(t => {
            const statVal = p.stats[t.stat] || 40;
            const skillBonus = GameEngine.hasTrait(p, "權謀機變") ? 8 : 0;
            const prob = Math.min(95, Math.max(30, Math.round(45 + statVal * 0.45 + p.stats.luc * 0.12 + skillBonus - (st.modeId === "shura" ? 8 : 0))));
            const safeSilver = Math.round(t.safeSilver * shuraMult);
            const riskSilver = Math.round(t.riskSilver * shuraMult);
            const safeMerit = Math.round(t.safeMerit * shuraMult * meritMult);
            const riskMerit = Math.round(t.riskMerit * shuraMult * meritMult);
            return `<div class="sub-card" style="opacity:${t.done ? 0.52 : 1};"><div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;"><div><h4 style="margin:0 0 4px;">${t.title} ${t.done ? '<span class="pill pill-jade">本月已辦</span>' : ""}</h4><p style="margin:0;">${t.desc}</p></div><div style="display:flex; gap:8px; flex-wrap:wrap;"><button class="btn btn-sm btn-jade" ${t.done ? "disabled" : ""} onclick="GameEngine.doMonthlyTask('${t.id}', false)">穩妥完成 (100% · +${safeSilver}兩 · 政績+${safeMerit})</button><button class="btn btn-sm btn-primary" ${t.done ? "disabled" : ""} onclick="GameEngine.doMonthlyTask('${t.id}', true)">冒險立功 (${prob}% · +${riskSilver}兩 · 政績+${riskMerit})</button></div></div></div>`;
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
      <div class="cg-banner"><img src="${oStage.cg}" alt="${esc(oStage.title)}"><div class="cg-caption"><span>${esc(oStage.title)}（${esc(oStage.subtitle)}）</span><span>官階：${curOff.pin} ${curOff.title} · 政績 ${p.officialMerit}</span></div></div>
      <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.42); background:rgba(24,20,16,0.78);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
          <h4 style="margin:0;">主角仕途官署四階演變（布衣寒窗 → 縣衙初仕 → 郡守開府 → 政事登相）</h4>
          <span class="pill pill-gold">現處第 ${oStage.stage + 1}/4 階</span>
        </div>
        <p style="margin:0 0 10px; font-size:13.5px; color:var(--gold-bright);">${esc(oStage.nextHint)}</p>
        <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:10px; margin-bottom:12px;">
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
        <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:10px;">
          <div style="display:flex; gap:10px; align-items:center; padding:8px; border-radius:8px; background:rgba(12,18,28,0.68); border:1px solid rgba(124,198,235,0.3);">
            <img src="${CG_BANNERS.other_official}" alt="他官清流御史秘室" style="width:116px; aspect-ratio:16/9; object-fit:cover; border-radius:6px; cursor:pointer;" onclick="GameUI.openLightbox('${CG_BANNERS.other_official}')">
            <div style="font-size:12.5px;"><strong style="color:var(--cyan);">他官風貌 · 清流御史府秘室</strong><div style="color:var(--text-sub); margin-top:2px;">朝中清流同僚與座師夜議彈章、秘商舉薦之所</div></div>
          </div>
          <div style="display:flex; gap:10px; align-items:center; padding:8px; border-radius:8px; background:rgba(28,14,22,0.68); border:1px solid rgba(216,133,172,0.3);">
            <img src="${CG_BANNERS.corrupt_banquet}" alt="權臣高官畫舫私宴" style="width:116px; aspect-ratio:16/9; object-fit:cover; border-radius:6px; cursor:pointer;" onclick="GameUI.openLightbox('${CG_BANNERS.corrupt_banquet}')">
            <div style="font-size:12.5px;"><strong style="color:var(--plum);">他官風貌 · 權臣高官畫舫私宴</strong><div style="color:var(--text-sub); margin-top:2px;">豪門權臣與藩鎮大員把酒分贓、縱橫結黨之所</div></div>
          </div>
        </div>
      </div>
      <div class="grid-2" style="margin-bottom:16px;">
        <div class="sub-card">
          <h4>當前官階：${curOff.pin} · ${curOff.title} ${(p.gauges.wanted || 0) >= 50 ? '<span class="pill pill-crimson">朝廷忌憚過高 · 升遷暫緩</span>' : ""}</h4><p>${curOff.desc}</p>
          <p>實領月俸：${Math.round(curOff.salary * (GameEngine.getDynastyEra().salaryMult || 1.0))} 兩（基準 ${curOff.salary} 兩 · ${esc(GameEngine.getDynastyEra().name)}） ｜ 累計政績：${p.officialMerit}${nextOff ? ` / 晉升「${nextOff.title}」需 ${nextOff.meritReq}` : "（已位極人臣）"}</p>
          ${(() => {
            const remAssess = 3 - ((st.date.year - 1) % 3);
            const nextAssessYear = st.date.year + remAssess;
            const cr = Math.round(p.gauges.cleanRep || 0);
            const wt = Math.round(p.gauges.wanted || 0);
            const projEval = (cr >= 65 && wt < 25)
              ? '<span style="color:var(--gold-bright);">上上考 · 卓異嘉獎（+220兩 · 政績+85 · 聲望+90）</span>'
              : ((wt < 50 && cr >= 25)
                ? '<span style="color:var(--jade);">中平考 · 稱職留任（+80兩 · 政績+35）</span>'
                : '<span style="color:var(--crimson);">下考風險 · 罰俸申飭（請提清譽或消忌！）</span>');
            return `<p style="font-size:13px; color:var(--text-sub); margin-top:4px;">三年朝廷京察大計：第 ${nextAssessYear} 年開歲考評（尚餘 ${remAssess} 年${p.officialRank < 1 ? " · 入仕後生效" : ""}） ｜ 當前清譽 ${cr} · 忌憚 ${wt} → 預計評等：${projEval}</p>`;
          })()}
          <div style="display:flex; gap:8px; flex-wrap:wrap;">${nextOff ? `<button class="btn btn-sm ${(p.gauges.wanted || 0) >= 50 ? "btn-crimson" : "btn-primary"}" onclick="GameEngine.promoteOfficial()">${(p.gauges.wanted || 0) >= 50 ? `忌憚 ${Math.round(p.gauges.wanted)} ≥ 50（暫緩晉升）` : `請旨晉升 ${nextOff.title}`}</button>` : ""}<button class="btn btn-sm btn-crimson" ${(p.officialRank < 1 && p.examRank < 1) || st.debateDoneThisMonth ? "disabled" : ""} onclick="GameEngine.startDuel({mode:'debate', enemyName:'朝堂反對派清流重臣', enemyPower:${52 + p.officialRank * 7}})">${(p.officialRank < 1 && p.examRank < 1) ? "須秀才或入仕方可策論" : (st.debateDoneThisMonth ? "本月已赴朝堂策論" : "朝堂策論交鋒 (-15體力 · 賺政績)")}</button></div>
        </div>
        <div class="sub-card">
          <h4>${homePref.name}郡政令（官居五品郡守以上可頒行 · 每月限更易一次）${st.decreeEnactedMonth === (st.date.year * 100 + st.date.month) ? ' <span class="pill pill-jade">本月已施政</span>' : ""}</h4>
          <p>現行郡令：${homePref.activeDecree ? PREFECTURE_DECREES.find(d => d.id === homePref.activeDecree)?.name : "尚未頒行"}${p.officialRank < 6 ? "（尚須晉升至郡守方具頒令權限）" : ""}</p>
          <div style="display:flex; gap:7px; flex-wrap:wrap;">${PREFECTURE_DECREES.map(d => `<button class="btn btn-sm ${homePref.activeDecree === d.id ? "active" : ""}" ${p.officialRank < 6 || homePref.activeDecree === d.id || st.decreeEnactedMonth === (st.date.year * 100 + st.date.month) ? "disabled" : ""} title="${esc(d.desc)}" onclick="GameEngine.enactDecree('${d.id}')">${d.name}</button>`).join("")}</div>
        </div>
      </div>
      ${(() => {
        const curFacId = st.courtFaction || "fac_none";
        const curFac = COURT_FACTIONS.find(f => f.id === curFacId) || COURT_FACTIONS[0];
        const facLocked = st.factionChangedYear === st.date.year;
        const facActDone = st.factionActionMonth === (st.date.year * 100 + st.date.month);
        const canJoin = p.officialRank >= 1 || st.resources.reputation >= 120;
        return `
          <div class="sub-card" style="margin-bottom:16px; border-color:rgba(124,198,235,0.42); background:rgba(16,24,38,0.82);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
              <h4 style="margin:0;">五季朝堂派系 · 門閥政治立場 <span class="pill pill-gold">${esc(curFac.name)}</span></h4>
              ${curFac.actionName ? `<button class="btn btn-sm btn-gold" ${facActDone ? "disabled" : ""} title="${esc(curFac.actionDesc)}" onclick="GameEngine.doFactionAction()">${facActDone ? "本月已行派系運作" : esc(curFac.actionName)}</button>` : `<span class="pill pill-jade">不黨孤臣 · 消忌更快</span>`}
            </div>
            <p style="margin:0 0 10px; font-size:13.5px; color:var(--text-sub);">${esc(curFac.perk)}${curFac.actionDesc ? ` ｜ 月度運作：${esc(curFac.actionDesc)}` : ""}（每年限調整一次派系；脫離舊黨將引清譽 -4、忌憚 +4）</p>
            <div class="grid-2">
              ${COURT_FACTIONS.map(f => {
                const isAct = curFacId === f.id;
                const needQual = f.id !== "fac_none" && !canJoin;
                return `<div style="padding:8px 10px; border-radius:8px; border:1px solid ${isAct ? "var(--gold-bright)" : "rgba(255,255,255,0.12)"}; background:${isAct ? "rgba(229,193,123,0.11)" : "rgba(8,12,20,0.55)"};">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                    <strong style="font-size:13.5px; color:${isAct ? "var(--gold-bright)" : "var(--text-main)"};">${esc(f.name)}</strong>
                    ${isAct ? '<span class="pill pill-gold">當前立場</span>' : `<button class="btn btn-sm" ${facLocked || needQual ? "disabled" : ""} onclick="GameEngine.joinCourtFaction('${f.id}')">${needQual ? "需入仕或聲望120" : (facLocked ? "本年已調整" : "改投此派")}</button>`}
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
              <button class="btn btn-sm btn-jade" ${offSum.count < 1 || aidDone ? "disabled" : ""} onclick="GameEngine.seekClanOfficialAid('defuse_wanted')">族官聯名申辯消忌 (10體力 · 消忌/清譽+5/政績+25)</button>
              <button class="btn btn-sm btn-primary" ${offSum.count < 1 || aidDone ? "disabled" : ""} onclick="GameEngine.seekClanOfficialAid('divert_supply')">外放同僚調撥軍糧 (10體力 · 糧草/軍功+30)</button>
              <button class="btn btn-sm btn-gold" ${offSum.count < 1 || aidDone ? "disabled" : ""} onclick="GameEngine.seekClanOfficialAid('trade_license')">部司親故批領官引 (10體力 · 紅利銀+120~340)</button>
            </div>
          </div>
          ${(() => {
            const minUnlocked = (p.officialRank || 0) >= 8;
            const minDone = st.ministryActionYear === st.date.year;
            const isMinister = (p.officialRank || 0) >= 10;
            const rk = GameEngine.isRoyalKinStatus(st);
            const royalUnlocked = rk.claimed || rk.crownRelation >= 20 || (p.officialRank || 0) >= 5 || (p.nobilityRank || 0) >= 1;
            const royalDone = st.royalActionYear === st.date.year;
            const canImpMatch = rk.claimed || (p.officialRank || 0) >= 7 || (p.nobilityRank || 0) >= 3;
            const hasMainNow = st.npcs.some(n => n.alive && n.isSpouse);
            const pureClosedNow = st.modeId === "pure_love" && hasMainNow;
            const matchPool = pureClosedNow ? [] : st.npcs.filter(n => n.alive && !n.isSpouse && !n.isSideConsort && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩" && n.clanId !== "clan_bandit" && (n.clanId === "clan_crown" || n.occId === "occ_noble" || n.occId === "occ_official")).sort((a, b) => (b.affinity || 0) - (a.affinity || 0)).slice(0, 18);
            return `
              <div class="sub-card" style="margin-bottom:16px; border-color:rgba(124,198,235,0.48); background:rgba(14,20,34,0.86);">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                  <h4 style="margin:0;">六部尚書實權政務批示（源自《吾今有世家》 · 累計親批 ${st.ministryDecreesDone || 0} 次）</h4>
                  <span class="pill ${!minUnlocked ? "pill-crimson" : (minDone ? "pill-jade" : "pill-gold")}">${!minUnlocked ? "需官居正四品六部郎中 (Lv.8+)" : (minDone ? "本年部務已批示" : (isMinister ? "尚書／相臣總裁 · 成效 +25%" : "已入六部 · 每年可親批 1 次"))}</span>
                </div>
                <p style="margin:0 0 10px; font-size:13.5px; color:var(--text-sub);">官居正四品「六部郎中」以上即可每年親批一項吏、戶、兵、刑部實權大政（官拜正二品六部尚書以上成效再 +25%），清流正道與權臣強勢皆可自由權衡！</p>
                <div class="grid-2">
                  ${MINISTRY_DIRECTIVES.map(md => `
                    <div class="sub-card" style="margin:0; ${!minUnlocked ? "opacity:0.72;" : ""}">
                      <h4 style="font-size:14.5px; margin:0 0 4px;">${esc(md.ministry)}</h4>
                      <p style="font-size:12px; margin:0 0 8px;">${esc(md.desc)}</p>
                      <div style="display:flex; flex-direction:column; gap:6px;">
                        <button class="btn btn-sm btn-jade" style="white-space:normal; text-align:left; line-height:1.45;" ${!minUnlocked || minDone ? "disabled" : ""} title="${esc(md.optA.summary)}" onclick="GameEngine.executeMinistryDecree('${md.id}','${md.optA.id}')"><strong>${esc(md.optA.label)}</strong><span style="display:block; font-size:11.5px; opacity:0.9;">${esc(md.optA.summary)}</span></button>
                        <button class="btn btn-sm btn-gold" style="white-space:normal; text-align:left; line-height:1.45;" ${!minUnlocked || minDone ? "disabled" : ""} title="${esc(md.optB.summary)}" onclick="GameEngine.executeMinistryDecree('${md.id}','${md.optB.id}')"><strong>${esc(md.optB.label)}</strong><span style="display:block; font-size:11.5px; opacity:0.9;">${esc(md.optB.summary)}</span></button>
                      </div>
                    </div>
                  `).join("")}
                </div>
              </div>
              <div class="sub-card" style="margin-bottom:16px; border-color:rgba(216,133,172,0.48); background:rgba(28,16,26,0.84);">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                  <h4 style="margin:0;">皇室宗室互動 · 皇親冊封、立儲表態與御旨賜婚（洛京宗室關係 ${rk.crownRelation}${st.royalHeirBacking ? ` · 已表態：${st.royalHeirBacking === "heir_eldest" ? "仁德嫡長皇子" : "英武藩鎮皇子"}` : ""}）</h4>
                  ${rk.claimed ? '<span class="pill pill-gold">御封皇親家族 · 月聲望+15 / 消忌-1</span>' : (rk.eligible ? `<button class="btn btn-sm btn-gold" onclick="GameEngine.royalCourtAction('claim_royal_kin')">奏請冊封【皇親家族】(+120聲望 · +12權勢)</button>` : `<span class="pill">${esc(rk.reason)}</span>`)}
                </div>
                <p style="margin:0 0 10px; font-size:13.5px; color:var(--text-sub);">與洛京殘淵宗室聯姻結親或歃血會盟可獲封「皇親家族」；凡官居從五品、受封爵位或宗室關係 ≥ 20，每年可赴宮禁行一項皇室政治互動（累計 ${st.royalActionsDone || 0} 次 · 從龍定策 ${st.dragonMeritsDone || 0} 次；押注儲君將於每四年五季易鼎或宮變時觸發從龍封賞結算）。</p>
                <div class="grid-3">
                  <div class="sub-card" style="margin:0;">
                    <h4 style="font-size:14px; margin:0 0 5px;">御前密議立儲 <span class="pill pill-gold">80兩 · 12體力</span></h4>
                    <select id="royal-heir-select" style="width:100%; background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:5px 7px; border-radius:6px; font-size:12.5px; margin-bottom:7px;">
                      ${ROYAL_HEIR_CANDIDATES.map(rc => `<option value="${rc.id}" ${st.royalHeirBacking === rc.id ? "selected" : ""}>${esc(rc.name)}</option>`).join("")}
                    </select>
                    <button class="btn btn-sm btn-primary" ${!royalUnlocked || royalDone ? "disabled" : ""} onclick="GameEngine.royalCourtAction('advise_heir', document.getElementById('royal-heir-select')?.value)">${!royalUnlocked ? "需5品/封爵/宗室20" : (royalDone ? "本年已赴宮禁" : "進表輔佐儲君")}</button>
                  </div>
                  <div class="sub-card" style="margin:0;">
                    <h4 style="font-size:14px; margin:0 0 5px;">奏請御旨賜婚 <span class="pill pill-plum">100兩 · 12體力</span></h4>
                    <select id="royal-match-target" style="width:100%; background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:5px 7px; border-radius:6px; font-size:12.5px; margin-bottom:7px;">
                      <option value="">賜福闔府正側室（全體好感+10·和睦+12）</option>
                      ${matchPool.map(mn => `<option value="${mn.id}">賜婚：${esc(mn.name)}（好感${mn.affinity} · ${OCCUPATION_CATALOG[mn.occId]?.name || "名流"}）</option>`).join("")}
                    </select>
                    <button class="btn btn-sm btn-plum" ${!royalUnlocked || royalDone || !canImpMatch ? "disabled" : ""} onclick="GameEngine.royalCourtAction('imperial_match', document.getElementById('royal-match-target')?.value || null)">${!canImpMatch ? "需皇親/從四品/鎮軍伯" : (royalDone ? "本年已赴宮禁" : "請頒御旨賜婚")}</button>
                  </div>
                  <div class="sub-card" style="margin:0;">
                    <h4 style="font-size:14px; margin:0 0 5px;">赴宗室御宴斡旋 <span class="pill pill-jade">90兩 · 10體力</span></h4>
                    <p style="font-size:12px; margin:0 0 8px;">與洛京王孫把酒言歡：宗室關係 +18、消忌 -8、聲望 +50、情意 +12 並結識名流。</p>
                    <button class="btn btn-sm btn-jade" ${!royalUnlocked || royalDone ? "disabled" : ""} onclick="GameEngine.royalCourtAction('royal_banquet')">${!royalUnlocked ? "需5品/封爵/宗室20" : (royalDone ? "本年已赴宮禁" : "應邀赴洛京御宴")}</button>
                  </div>
                </div>
              </div>
            `;
          })()}
        `;
      })()}
      ${(() => {
        const ownedPlaques = st.clanPlaques || [];
        const tierRankP = GameEngine.getClanTier(st.resources.reputation).rank;
        const aliveKidsP = st.children.filter(c => c.alive).length;
        return `
          <div class="sub-card" style="margin-bottom:16px; border-color:rgba(229,193,123,0.52); background:rgba(28,22,14,0.84);">
            <h4>朝廷勅賜御匾 · 六大門庭金字榮匾（已高懸 ${ownedPlaques.length} / ${IMPERIAL_PLAQUES.length} 塊 · 跨代永存門楣）</h4>
            <p style="margin:0 0 10px; font-size:13.5px;">凡我世家於德行、科舉、忠勇、貨殖、家風或族望達成盛舉，即可奏請天子勅賜金字御匾高懸正門，世代永享加成並光耀百代！</p>
            <div class="grid-3">
              ${IMPERIAL_PLAQUES.map(pl => {
                const has = ownedPlaques.includes(pl.id);
                const reqMet = (pl.id === "plaque_virtue" && (p.gauges.cleanRep || 0) >= 75 && (st.tributesDone || 0) >= 1)
                  || (pl.id === "plaque_scholar" && ((p.officialRank || 0) >= 5 || st.children.some(c => (c.examRank || 0) >= 3)))
                  || (pl.id === "plaque_martial" && ((p.nobilityRank || 0) >= 2 || !!st.revenge.resolved))
                  || (pl.id === "plaque_commerce" && (st.shops.length >= 4 || (st.caravansCompleted || 0) >= 2))
                  || (pl.id === "plaque_harmony" && aliveKidsP >= 3 && (p.gauges.harmony || 0) >= 80)
                  || (pl.id === "plaque_legacy" && (tierRankP >= 6 || (st.generation || 1) >= 2));
                return `
                  <div class="sub-card" style="margin:0; ${has ? "border-color:var(--gold-bright); background:rgba(229,193,123,0.12);" : ""}">
                    <h4 style="font-size:14px; margin:0 0 4px;">${esc(pl.name)} ${has ? '<span class="pill pill-jade">已高懸門楣</span>' : ""}</h4>
                    <div style="font-size:11.5px; color:${reqMet || has ? "var(--jade)" : "var(--text-sub)"}; margin-bottom:5px;">條件：${esc(pl.reqText)}</div>
                    <p style="font-size:12px; margin:0 0 8px;">${esc(pl.desc)}</p>
                    ${has ? `<span style="font-size:12px; color:var(--gold-bright);">御匾永鎮門庭，跨代生效中</span>` : `<button class="btn btn-sm btn-gold" ${!reqMet ? "disabled" : ""} onclick="GameEngine.petitionImperialPlaque('${pl.id}')">${reqMet ? `請頒勅賜 (${pl.cost}兩 · 10體力)` : "資歷未達"}</button>`}
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        `;
      })()}
      <h4 style="color:var(--gold); margin:0 0 10px;">五季十二階文官仕途表</h4>
      <div class="grid-3">${OFFICIAL_RANKS.slice(1).map(o => `<div class="sub-card" style="${p.officialRank >= o.rank ? "border-color:var(--gold);" : "opacity:0.75;"}"><h4>${o.rank}. ${o.title} <span class="pill pill-gold">${o.pin}</span></h4><p>月俸 ${o.salary} 兩 · 需政績 ${o.meritReq}</p></div>`).join("")}</div>
    `;
  }

  function renderMilitaryTab(st, tab) {
    const p = st.player;
    if (tab === 0) {
      const troubled = st.prefectures.filter(pr => !pr.pacified);
      const rebelOpDone = st.rebelOpMonth === (st.date.year * 100 + st.date.month);
      const rivalOpts = st.clans.filter(c => c.id !== "clan_bandit" && !c.bloodPact);
      return `
        <div class="cg-banner"><img src="${CG_BANNERS.war}" alt="平叛剿匪"><div class="cg-caption"><span>亂世烽火 · 揮師平叛與叛軍陰謀外交</span><span>當前軍功：${p.militaryMerit} · 私兵 ${st.fief.troops} 人 · 密策累計 ${st.rebelOpsDone || 0} 次</span></div></div>
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.42); background:rgba(22,18,16,0.82);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <span style="font-size:13.5px;"><strong>叛軍陰謀外交（源自《吾今有世家》）</strong>：除直接領兵出征外，每月可暗行一次「離間叛軍」「不戰招安勸降」或「驅虎吞狼騷擾敵族」密策。</span>
            <span class="pill ${rebelOpDone ? "pill-jade" : "pill-gold"}">${rebelOpDone ? "本月叛軍密策已施" : "本月尚可籌謀 1 次密策"}</span>
          </div>
        </div>
        ${!troubled.length ? `<div class="sub-card"><p style="color:var(--jade);">九州十三郡皆已重歸治下，海內清平！</p></div>` : `<div class="grid-2">${troubled.map(pr => `
          <div class="sub-card">
            <h4>${pr.name} <span class="pill pill-crimson">${pr.status}</span></h4>
            <p>${pr.desc}</p>
            <p>殘餘叛軍／匪眾勢力：<strong style="color:var(--crimson);">${pr.rebelPower}</strong>${pr.rebelPower <= 28 ? ' <span class="pill pill-jade">已達招安勸降門檻</span>' : ""}</p>
            <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
              <button class="btn btn-sm btn-crimson" onclick="GameEngine.startDuel({mode:'combat', enemyName:'${pr.name}亂軍與匪首', enemyPower:${45 + pr.rebelPower}, prefId:'${pr.id}'})">領兵出征平叛 (-20體力)</button>
              <button class="btn btn-sm btn-jade" ${rebelOpDone ? "disabled" : ""} onclick="GameEngine.rebelDiplomacy('${pr.id}', 'sow_discord')">離間叛軍 (60兩 · 15體力)</button>
              <button class="btn btn-sm btn-gold" ${rebelOpDone ? "disabled" : ""} onclick="GameEngine.rebelDiplomacy('${pr.id}', 'persuade_surrender')">招安勸降 (110兩 · 15體力)</button>
            </div>
            ${rivalOpts.length ? `<div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; padding-top:6px; border-top:1px solid rgba(255,255,255,0.08);">
              <select id="rebel-target-${pr.id}" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:4px 7px; border-radius:6px; font-size:12.5px;">${rivalOpts.map(rc => `<option value="${rc.id}">${esc(rc.name)}（威勢${rc.power}${rc.allied ? " · 商盟" : ""}）</option>`).join("")}</select>
              <button class="btn btn-sm btn-plum" ${rebelOpDone ? "disabled" : ""} onclick="GameEngine.rebelDiplomacy('${pr.id}', 'harass_rival', document.getElementById('rebel-target-${pr.id}')?.value)">驅虎吞狼騷擾 (100兩 · 清譽-6)</button>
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
    const effFiefIncome = Math.round((curNob.fiefIncome + (fb.fief_market || 0) * 75) * taxMult * fiefEdictMult);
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
          ${nextNob ? `<button class="btn btn-primary" onclick="GameEngine.promoteNobility()">以軍功請封「${nextNob.title}」（需軍功 ${nextNob.meritReq}）</button>` : `<span class="pill pill-gold">已封攝政郡王，權震天下</span>`}
        </div>
        <div class="sub-card"><h4>家族私兵軍營（現有 ${st.fief.troops} / ${cap} 人 · 士氣 ${st.fief.morale}）</h4><p>每招募 1 名精兵需 6 兩安家費，每月軍餉 0.35 兩，可於沙場決戰提供強大私兵齊射加成；每月亦可犒軍演武提振士氣。</p><div style="display:flex; gap:8px; flex-wrap:wrap;"><button class="btn btn-sm btn-jade" onclick="GameEngine.recruitTroops(20)">募兵 20 人 (120兩)</button><button class="btn btn-sm btn-primary" onclick="GameEngine.recruitTroops(100)">募兵 100 人 (600兩)</button><button class="btn btn-sm btn-gold" ${cap <= 0 || missingTroops <= 0 || fillAdd <= 0 ? "disabled" : ""} onclick="GameEngine.fillClanTroops()">${cap <= 0 ? "未獲練兵資格" : (missingTroops <= 0 ? "私兵已滿編" : (fillAdd > 0 ? `一鍵滿編 (+${fillAdd}人 · ${fillCost}兩)` : `一鍵滿編 (需${missingTroops * 6}兩)`))}</button><button class="btn btn-sm btn-plum" ${st.fief.troops <= 0 || st.drilledMonth === (st.date.year * 100 + st.date.month) ? "disabled" : ""} onclick="GameEngine.drillClanTroops()">${st.drilledMonth === (st.date.year * 100 + st.date.month) ? "本月已演武操兵" : "校場演武操兵 (50兩 · 士氣+14)"}</button></div></div>
      </div>
      <div class="sub-card" style="margin-bottom:16px; border-color:rgba(95,180,152,0.45); background:rgba(16,24,22,0.82);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
          <h4 style="margin:0;">爵位封邑興建 · 四大傳世封地基業（受封開國縣男解鎖 · 跨代永存 · 累計 ${fiefTotalLv}/12 級）</h4>
          ${fiefCands.length ? `<button class="btn btn-sm btn-gold" ${p.nobilityRank < 1 || fiefBatchCnt === 0 || p.stamina < 12 ? "disabled" : ""} onclick="GameEngine.batchUpgradeFief()">${p.nobilityRank < 1 ? "需受封爵位方可統建" : (fiefBatchCnt >= 2 ? `一鍵統建封邑 (${fiefBatchCnt}處 · ${fiefBatchCost}兩 · 享95折)` : (fiefBatchCnt === 1 ? `一鍵興建封邑 (1處 · ${fiefBatchCost}兩 · 12體力)` : `一鍵統建 (需${fiefCands[0].baseCost}兩)`))}</button>` : '<span class="pill pill-jade">四大基業皆滿階</span>'}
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
                  : `<button class="btn btn-sm btn-jade" ${p.nobilityRank < 1 ? "disabled" : ""} onclick="GameEngine.upgradeFiefBuilding('${bDef.id}')">${p.nobilityRank < 1 ? "需受封爵位" : `${lv === 0 ? "興建" : "擴建"}至 Lv.${lv + 1} (${cost}兩 · 12體力)`}</button>`}
              </div>
            `;
          }).join("")}
        </div>
      </div>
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
                  <button class="btn btn-sm btn-gold" ${tribDone || !canAfford ? "disabled" : ""} onclick="GameEngine.contributeToCourt('${tb.id}')">${tribDone ? "本年已奏報" : esc(tb.costLabel)}</button>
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
      if (!owned.length) return `<div class="sub-card"><p>行囊暫空，請切換至「坊市採買」或向「貨郎／當鋪掌櫃／坐堂郎中」購買物資。</p></div>`;
      return `<div class="grid-3">${owned.map(([id, cnt]) => { const it = ITEM_CATALOG.find(x => x.id === id); if (!it) return ""; const isEquipped = st.player.equippedWeapon === it.id || st.player.equippedHorse === it.id; const isIntimacyMed = !!(it.fertilityBoost || it.aphrodisiac || it.contraceptive); const btnLabel = it.type === "book" ? "研讀" : (it.type === "medicine" ? (it.fetalCare ? "服藥安胎" : "服用") : (it.type === "horse" ? (isEquipped ? "已配鞍裝備" : "配鞍裝備") : (it.combat ? (isEquipped ? "已佩戴兵器" : "佩戴兵器") : "可於人物頁贈禮"))); const canSelfUse = (it.type === "book" || (it.type === "medicine" && !isIntimacyMed) || it.type === "horse" || it.combat); return `<div class="sub-card" style="${isEquipped ? "border-color:var(--jade);" : ""}"><h4>${it.name} <span class="pill pill-gold">×${cnt}</span> ${isEquipped ? '<span class="pill pill-jade">已裝備</span>' : ""}</h4><p>${it.desc}</p>${isIntimacyMed ? `<span class="pill pill-plum">暖閣歡好時勾選使用</span>` : (canSelfUse ? `<button class="btn btn-sm btn-primary" ${isEquipped ? "disabled" : ""} onclick="GameEngine.useItem('${it.id}')">${btnLabel}</button>` : `<span class="pill">請於人物詳情贈送</span>`)}</div>`; }).join("")}</div>`;
    }
    if (tab === 1) {
      const shopItems = ITEM_CATALOG.filter(i => i.type !== "relic");
      return `<div class="grid-3">${shopItems.map(it => `<div class="sub-card"><h4>${it.name} <span class="pill pill-gold">${it.price}兩</span></h4><p>${it.desc}</p><button class="btn btn-sm btn-primary" onclick="GameEngine.buyItem('${it.id}')">購買</button></div>`).join("")}</div>`;
    }
    if (tab === 2) {
      const relics = ITEM_CATALOG.filter(i => i.type === "relic");
      const affPts = Math.floor(st.resources.affectionPts || 0);
      return `<p style="color:var(--plum); margin-top:0;">已珍藏紅塵秘器：${st.inventory.relics.length} / ${relics.length} 件 ｜ 當前可用情意：<strong>${affPts}</strong> 點（可免銀兩以 80 情意訂製秘器）</p><div class="grid-3">${relics.map(it => { const has = st.inventory.relics.includes(it.id); return `<div class="sub-card" style="${has ? "border-color:var(--border-plum); background:rgba(145,52,92,0.14);" : ""}"><h4>${it.name} ${has ? '<span class="pill pill-plum">已珍藏</span>' : `<span class="pill pill-gold">${it.price}兩</span>`}</h4><p>${it.desc}</p>${!has ? `<div style="display:flex; gap:6px; flex-wrap:wrap;"><button class="btn btn-sm btn-plum" onclick="GameEngine.buyItem('${it.id}')">購銀收入 (${it.price}兩)</button><button class="btn btn-sm btn-gold" ${affPts < 80 ? "disabled" : ""} onclick="GameEngine.redeemRelicWithAffection('${it.id}')">以 80 情意兌換</button></div>` : ""}</div>`; }).join("")}</div>`;
    }
    if (tab === 3) {
      const held = Object.entries(st.inventory.goods).filter(([, c]) => c > 0);
      return held.length ? `<div class="grid-3">${held.map(([gid, cnt]) => { const g = TRADE_GOODS.find(x => x.id === gid); const loc = GameEngine.getLocalCommodityPrice(gid); return `<div class="sub-card"><h4>${g.name} ×${cnt} <span class="pill ${loc.isOrigin ? "pill-jade" : "pill-gold"}">${loc.tag}</span></h4><p>${loc.prefName}現價 ${loc.price} 兩/${g.unit}（${loc.trend}）</p><button class="btn btn-sm btn-jade" onclick="GameEngine.tradeCommodity('${gid}', ${cnt}, false)">於${loc.prefName}全拋</button></div>`; }).join("")}</div>` : `<div class="sub-card"><p>目前商隊無存貨，請至「產業 → 九州貨殖行市」在特產產地低買、跨郡高賣。</p></div>`;
    }
    const ownedAntiques = st.clanAntiques || [];
    const monthStamp = st.date.year * 100 + st.date.month;
    const bidLocked = st.antiqueBidMonth === monthStamp;
    const hasHall = (st.mansion.main_hall || 0) >= 1;
    return `
      <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.45); background:rgba(26,22,16,0.82);">
        <h4>九州古玩雅集拍賣會 · 傳世書畫珍藏（已入藏 ${ownedAntiques.length} / ${CLAN_ANTIQUES.length} 件 · 每月限拍一件）${bidLocked ? ' <span class="pill pill-jade">本月已拍得珍品</span>' : ""}</h4>
        <p style="margin:0;">拍得之古玩書畫世代永傳不因傳位散失，除即時增聲望 +45、清譽 +4、藝才 +2 外，更長享專屬月度與修煉加成！${ownedAntiques.length >= CLAN_ANTIQUES.length ? ` <span class="pill pill-gold">六珍齊聚共鳴已啟：每月額外聲望 +12</span>` : ` 收齊全部 6 件再啟全集共鳴（每月額外聲望 +12）。`}${!hasHall ? ` <span style="color:var(--crimson);">（須先修復祖宅「正房主宅 Lv.1」方有雅室陳設）</span>` : ""}</p>
      </div>
      <div class="grid-2">
        ${CLAN_ANTIQUES.map(ant => {
          const owned = ownedAntiques.includes(ant.id);
          return `
            <div class="sub-card" style="${owned ? "border-color:var(--jade); background:rgba(79,168,130,0.12);" : ""}">
              <h4>${esc(ant.name)} <span class="pill">${esc(ant.category)}</span> ${owned ? '<span class="pill pill-jade">已入藏雅室</span>' : `<span class="pill pill-gold">${ant.cost}兩</span>`}</h4>
              <p>${esc(ant.desc)}</p>
              ${owned ? `<span style="font-size:13px; color:var(--jade);">已永鎮${esc(st.clanName)}博物雅室，跨代生效中</span>` : `<button class="btn btn-sm btn-gold" ${!hasHall || bidLocked ? "disabled" : ""} onclick="GameEngine.bidClanAntique('${ant.id}')">${!hasHall ? "需正房 Lv.1" : (bidLocked ? "本月已拍一件" : `參與競拍 (${ant.cost}兩 · 10體力)`)}</button>`}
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
    else if (uiState.peopleScope === "sworn") list = list.filter(n => n.isSwornBrother);
    else if (uiState.peopleScope === "retainer") list = list.filter(n => n.isRetainer);
    else if (uiState.peopleScope === "virgin") list = list.filter(n => n.virginity && n.virginity.yuanyang && n.virginity.chuzi);
    else if (uiState.peopleScope === "featured") list = list.filter(n => n.featured);

    list.sort((a, b) => {
      if (uiState.peopleSort === "affinity") return b.affinity - a.affinity;
      if (uiState.peopleSort === "cha") return b.stats.cha - a.stats.cha;
      if (uiState.peopleSort === "lit") return b.stats.lit - a.stats.lit;
      if (uiState.peopleSort === "mar") return b.stats.mar - a.stats.mar;
      return a.age - b.age;
    });

    const selStyle = "background:rgba(8,11,18,0.88); border:1px solid var(--border-gold); color:var(--text-main); padding:7px 9px; border-radius:7px; font-size:14px;";
    return `
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px; align-items:center;">
        <input id="ppl-search" type="text" placeholder="搜姓名/職業/髮型/氣質……" value="${esc(uiState.peopleSearch)}" style="${selStyle} width:210px;">
        <select id="ppl-scope" style="${selStyle}">
          <option value="all" ${uiState.peopleScope === "all" ? "selected" : ""}>全部九州男兒</option>
          <option value="featured" ${uiState.peopleScope === "featured" ? "selected" : ""}>${NPC_PORTRAIT_CATALOG.length} 款立繪核心群英</option>
          <option value="npc_children" ${uiState.peopleScope === "npc_children" ? "selected" : ""}>九州他族幼裔（非異瞳孩童）</option>
          <option value="virgin" ${uiState.peopleScope === "virgin" ? "selected" : ""}>元陽處子雙全</option>
          <option value="orphan" ${uiState.peopleScope === "orphan" ? "selected" : ""}>劫後遺孤出身</option>
          <option value="met" ${uiState.peopleScope === "met" ? "selected" : ""}>已結識</option>
          <option value="followed" ${uiState.peopleScope === "followed" ? "selected" : ""}>已關注</option>
          <option value="spouse" ${uiState.peopleScope === "spouse" ? "selected" : ""}>正室側君</option>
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
          <option value="affinity" ${uiState.peopleSort === "affinity" ? "selected" : ""}>按好感排序</option>
          <option value="cha" ${uiState.peopleSort === "cha" ? "selected" : ""}>按魅力排序</option>
          <option value="lit" ${uiState.peopleSort === "lit" ? "selected" : ""}>按文才排序</option>
          <option value="mar" ${uiState.peopleSort === "mar" ? "selected" : ""}>按武藝排序</option>
          <option value="age" ${uiState.peopleSort === "age" ? "selected" : ""}>按年齡排序</option>
        </select>
        <span style="font-size:14px; color:var(--text-sub);">符合 ${uiState.peopleScope === "npc_children" ? (st.npcChildren || []).filter(nc => nc.alive && !nc.graduated).length : list.length} 人${uiState.peopleScope !== "npc_children" && list.length > 100 ? "（顯示前 100 人，可用篩選縮小範圍）" : ""}</span>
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
                <button class="btn btn-sm btn-primary" ${compDone ? "disabled" : ""} onclick="GameEngine.inviteStudyCompanion('${nc.id}')">${compDone ? "本月伴讀已邀" : "邀為世家伴讀 (35兩)"}</button>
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
          return `
            <div class="sub-card">
              <div style="display:flex; gap:12px; align-items:flex-start; margin-bottom:8px;">
                <img class="npc-avatar" src="${getNpcPortrait(n)}" alt="${esc(n.name)}" onclick="GameUI.openNpcDetail('${n.id}')">
                <div style="min-width:0; flex:1;">
                  <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                    <span class="npc-name-link" onclick="GameUI.openNpcDetail('${n.id}')">${esc(n.name)}</span>
                    <span class="pill pill-plum">${n.role}</span>
                    <span class="pill pill-cyan">${esc(occ.name)}</span>
                    <span class="pill ${vNpc.pillClass}">${esc(qingguanTag)}</span>
                    <span class="pill">${n.met ? n.relation : "素昧平生"}</span>
                  </div>
                  <div class="npc-subline">${n.age}歲 · ${esc(n.temperament || "")} · ${esc(n.hairstyle || "")} · 好感 ${n.affinity}</div>
                  ${n.origin ? `<div class="npc-subline" style="color:var(--gold);">出身：${esc(n.origin.name)}</div>` : ""}
                  <div class="trait-row" style="margin-top:5px;">${renderCategorizedTraits(n, 2)}</div>
                </div>
              </div>
              <div style="display:flex; gap:7px; flex-wrap:wrap;">
                <button class="btn btn-sm ${n.followed ? "active" : "btn-primary"}" onclick="GameEngine.toggleFollowNpc('${n.id}')">${n.followed ? "已關注" : (n.met ? "加入關注" : "投帖結識並關注")}</button>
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
    const isTaboo = !!(npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩");
    const pureLockedOther = st.modeId === "pure_love" && hasMainSpouse && !npc.isSpouse;
    const swDisc = npc.isSwornBrother ? 5 : 0;
    const rites = Array.isArray(npc.betrothalRites) ? npc.betrothalRites : [];
    const riteAffDisc = isPromotingSide ? 0 : ((rites.includes("rite_nacai") ? 4 : 0) + (rites.includes("rite_naji") ? 6 : 0));
    const riteSilverCredit = isPromotingSide ? 0 : (rites.includes("rite_naji") ? 80 : 0);
    const hasFullSixRites = !isPromotingSide && rites.includes("rite_nacai") && rites.includes("rite_naji") && rites.includes("rite_qingqi");
    const chEvalMain = (!isTaboo && !isPromotingSide && !npc.isSpouse) ? GameEngine.evaluateMarriageChastity(npc, true) : null;
    const chEvalSide = (!isTaboo && !npc.isSpouse && !npc.isSideConsort) ? GameEngine.evaluateMarriageChastity(npc, false) : null;
    const chBanner = (!isTaboo && !pureLockedOther && !npc.isSpouse && !npc.isSideConsort) ? ((!hasMainSpouse && chEvalMain) ? chEvalMain : chEvalSide) : null;
    const mainReqAff = Math.max(25, (isPromotingSide ? 65 : 75) - (st.matchmakerDiscount ? 15 : 0) - tierDisc - cleanRepDisc - swDisc - riteAffDisc + (chEvalMain ? chEvalMain.reqAffDelta : 0));
    const mainCost = Math.max(40, Math.round((isPromotingSide ? 120 : 320) * (st.matchmakerDiscount ? 0.7 : 1.0)) - riteSilverCredit);
    const sideReqAff = Math.max(25, 60 - (st.matchmakerDiscount ? 15 : 0) - tierDisc - cleanRepDisc - swDisc - riteAffDisc + (chEvalSide ? chEvalSide.reqAffDelta : 0));
    const sideCost = Math.max(40, Math.round(180 * (st.matchmakerDiscount ? 0.7 : 1.0)) - riteSilverCredit);
    const isSoulmate = !isTaboo && npc.affinity >= 85 && (npc.synergy || 0) >= 50;
    const isMarriedPartner = !isTaboo && (npc.isSpouse || npc.isSideConsort);
    const isHouseholdKeeper = isMarriedPartner && st.householdKeeperId === npc.id;
    const marriedYears = (isMarriedPartner && npc.marriedYear) ? Math.max(1, st.date.year - npc.marriedYear + 1) : 0;
    return `
      <div style="display:flex; gap:20px; flex-wrap:wrap; margin-bottom:16px;">
        <div style="text-align:center;">
          <img src="${getNpcPortrait(npc)}" alt="${esc(npc.name)}" style="width:160px; height:210px; object-fit:cover; object-position:top center; background:#ffffff; border-radius:12px; border:2px solid var(--gold); cursor:pointer;" onclick="GameUI.openLightbox('${getNpcPortrait(npc)}')">
          <div style="margin-top:8px;"><button class="btn btn-sm" onclick="GameUI.triggerCustomPortrait('${npc.id}')">自訂上傳立繪</button></div>
        </div>
        <div style="flex:1; min-width:260px;">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            <h3 style="margin:0; color:var(--gold-bright); font-size:24px;">${esc(npc.name)}</h3>
            <span class="pill pill-plum">${npc.role}</span>
            <span class="pill pill-cyan">${esc(occ.name)}</span>
            <span class="pill ${vNpc.pillClass}">${esc(vNpc.label)}</span>
            <span class="pill pill-gold">${npc.met ? npc.relation : "素昧平生"}</span>
            ${npc.loveToken ? `<span class="pill pill-plum">定情·${esc(npc.loveToken)}</span>` : ""}
            ${npc.isSwornBrother ? `<span class="pill pill-cyan">金蘭義兄弟 · 合擊+20%${!pureLockedOther ? " · 可相愛成親(門檻-5)" : ""}</span>` : ""}
            ${isSoulmate ? `<span class="pill pill-gold">靈魂知己 · 合擊+20%</span>` : ""}
            ${isHouseholdKeeper ? `<span class="pill pill-jade">掌理中饋 · 省費20%</span>` : ""}
            ${marriedYears > 0 ? `<span class="pill">結髮第 ${marriedYears} 載</span>` : ""}
            ${npc.pregnancy ? `<span class="pill pill-plum">懷孕第 ${Math.floor(npc.pregnancy.days / 30) + 1} 月 · 生父 ${esc(npc.pregnancy.fatherName)}</span>` : ""}
          </div>
          <div style="margin-bottom:8px; display:flex; gap:6px; flex-wrap:wrap;">
            <span class="pill pill-gold">氣質：${esc(npc.temperament || npc.personality)}</span>
            <span class="pill">髮式：${esc(npc.hairstyle || "束髮")}</span>
            <span class="pill pill-plum">${esc(npc.beautyType || "風姿出眾")}</span>
            ${npc.occId === "occ_courtesan" && npc.virginity?.chuzi && !npc.isSpouse && !npc.isSideConsort ? `<span class="pill pill-jade">清倌處子 · 賣藝不賣身（好感65或贖身方可破身）</span>` : ""}
          </div>
          ${npc.origin ? `<div style="margin-bottom:8px; padding:7px 11px; border-radius:8px; background:rgba(124,198,235,0.1); border:1px solid rgba(124,198,235,0.3); font-size:14px; color:var(--cyan);"><strong>出身背景：${esc(npc.origin.name)}</strong>（${esc(npc.origin.tier)}）</div>` : ""}
          <p style="margin:0 0 10px; color:var(--text-main); font-size:15px; line-height:1.7;">${esc(npc.bio)}</p>
          <div style="font-size:14px; color:var(--text-sub); margin-bottom:10px; display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span>年齡：${npc.age} 歲 ｜ 所屬：${clan ? clan.name : "九州百業"} ｜ ${npc.rank > 0 ? `官職：${OFFICIAL_RANKS[npc.rank]?.title || "布衣名士"}` : `行當：${esc(occ.name)}`} ｜ 所在：${pref ? pref.name : "九州"}${samePref ? "（同郡當面 · 拜訪+25%）" : "（異地）"}</span>
            ${!samePref && pref ? (() => {
              const hasEst = (pref.id === st.homePrefId) || (st.clanBranches || []).includes(pref.id);
              const fast = st.player.equippedHorse || GameEngine.hasTrait(st.player, "御馬善射");
              const tDays = hasEst ? (fast ? 1 : 2) : (fast ? 3 : 6);
              return `<button class="btn btn-sm btn-primary" onclick="GameEngine.travelToPrefecture('${pref.id}')">策馬赴${esc(pref.name)} (${hasEst ? "別院免費" : "25兩"} · ${tDays}日)</button>`;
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
            <div class="stat-mini"><span>好感</span><strong style="color:var(--plum)">${npc.affinity}</strong></div>
            <div class="stat-mini"><span>默契</span><strong>${npc.synergy}</strong></div>
          </div>
        </div>
      </div>

      ${renderOccupationActionsCard(st, npc)}

      ${npc.isRetainer ? `
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(79,168,130,0.45);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <h4 style="margin:0;">家族門客職司委任（現任：${esc(RETAINER_DUTIES[npc.retainerDuty || "none"]?.name || "閒居候命")}）</h4>
            <button class="btn btn-sm btn-gold" ${npc.rewardedYear === st.date.year ? "disabled" : ""} onclick="GameEngine.rewardClanMember('npc','${npc.id}')">${npc.rewardedYear === st.date.year ? "本年已頒賞" : "家主頒賞門客 (40兩 · 好感+14 · 默契+6)"}</button>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${Object.values(RETAINER_DUTIES).map(d => `<button class="btn btn-sm ${(npc.retainerDuty || "none") === d.id ? "btn-jade active" : ""}" onclick="GameEngine.assignRetainerDuty('${npc.id}','${d.id}')" title="${esc(d.desc)}">${d.name}</button>`).join("")}
          </div>
        </div>
      ` : ""}

      ${isMarriedPartner ? `
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.55); background:rgba(229,193,123,0.06);">
          <h4>婚後雅居 · 舉案齊眉 ${npc.marriedActThisMonth ? '<span class="pill">本月已共度</span>' : '<span class="pill pill-gold">本月可相伴</span>'} ${isHouseholdKeeper ? '<span class="pill pill-jade">現任中饋總理（月省府費20%·和睦+3）</span>' : ""}</h4>
          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            ${MARRIED_LIFE_ACTIONS.map(ma => `<button class="btn btn-sm btn-gold" ${npc.marriedActThisMonth ? "disabled" : ""} onclick="GameEngine.marriedLifeAction('${npc.id}','${ma.id}')" title="${esc(ma.desc)}">${ma.name}${ma.cost > 0 ? ` (${ma.cost}兩)` : ""}</button>`).join("")}
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-sm ${isHouseholdKeeper ? "btn-crimson" : "btn-jade"}" onclick="GameEngine.assignHouseholdKeeper('${isHouseholdKeeper ? "" : npc.id}')">${isHouseholdKeeper ? "收回中饋玄鑰（暫由家主親理）" : "委任掌理中饋（府邸月費 -20% · 月增和睦 +3 · 內宅節流）"}</button>
            <button class="btn btn-sm btn-gold" ${npc.rewardedYear === st.date.year ? "disabled" : ""} onclick="GameEngine.rewardClanMember('npc','${npc.id}')">${npc.rewardedYear === st.date.year ? "本年已頒賞" : "家主頒賞錦緞玉器 (40兩 · 好感+14 · 默契+6)"}</button>
          </div>
        </div>
      ` : ""}

      ${!isTaboo && !pureLockedOther ? `
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(216,133,172,0.45); background:rgba(185,68,118,0.06);">
          <h4>紅塵雅約 · 細水長流雙人出遊 ${npc.datedThisMonth ? '<span class="pill">本月已同遊</span>' : '<span class="pill pill-plum">本月可約</span>'} ${npc.loveToken ? `<span class="pill pill-gold">已結信物：${esc(npc.loveToken)}（情誼+15%）</span>` : ""}</h4>
          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            ${ROMANTIC_DATE_SPOTS.map(sp => `<button class="btn btn-sm" ${npc.datedThisMonth ? "disabled" : ""} onclick="GameEngine.romanticDate('${npc.id}','${sp.id}')" title="${esc(sp.desc)}">${sp.name} (${sp.cost}兩)</button>`).join("")}
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${(() => {
              const anySp = st.npcs.some(x => x.alive && (x.isSpouse || x.isSideConsort));
              const trystLabel = (npc.isSpouse || npc.isSideConsort) ? "避人私奔半日遊" : (anySp ? "紅牆暗香偷會" : "婚前暗夜密約");
              return `<button class="btn btn-sm btn-plum" ${npc.trystThisMonth || npc.affinity < 30 ? "disabled" : ""} onclick="GameEngine.arrangePrivateTryst('${npc.id}')">${npc.trystThisMonth ? "本月已赴密約" : `${trystLabel} (20兩 · 12體力 · 需好感30)`}</button>`;
            })()}
            ${!npc.loveToken ? `<button class="btn btn-sm btn-gold" ${npc.affinity < 60 || (st.resources.affectionPts || 0) < 30 ? "disabled" : ""} onclick="GameEngine.exchangeLoveToken('${npc.id}')">互換定情信物 (需好感60 · -30情意 · 永久情誼+15%)</button>` : ""}
          </div>
        </div>
      ` : ""}

      ${!isTaboo && !pureLockedOther && !npc.isSpouse && !npc.isSideConsort ? `
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.48); background:rgba(229,193,123,0.06);">
          <h4>三書六禮 · 世家籌婚儀制（進度 ${rites.length} / 3${riteAffDisc > 0 ? ` · 提親門檻 -${riteAffDisc}` : ""}${riteSilverCredit > 0 ? ` · 聘禮折抵 ${riteSilverCredit}兩` : ""}${hasFullSixRites ? " · 十里紅妝已備" : ""}）</h4>
          <p style="margin:0 0 8px; font-size:13.2px; color:var(--text-sub);">婚前可依古禮循序行「納采問名 → 納吉納徵 → 請期親迎」（需好感達 45；亦可直接提親）。三禮俱全完婚即觸發十里紅妝盛典並解鎖「三書六禮」！</p>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${BETROTHAL_RITES.map(rt => {
              const done = rites.includes(rt.id);
              const prevDone = !rt.reqRite || rites.includes(rt.reqRite);
              const canDo = !done && prevDone && npc.affinity >= rt.reqAff;
              return `<button class="btn btn-sm ${done ? "btn-jade active" : (canDo ? "btn-gold" : "")}" ${!canDo ? "disabled" : ""} title="${esc(rt.desc)}" onclick="GameEngine.prepareBetrothalRite('${npc.id}','${rt.id}')">${done ? `${rt.step}. ${rt.name.split(" · ")[0]} (已禮成)` : `${rt.step}. ${rt.name} (${rt.cost}兩 · ${rt.stamina}體力)`}</button>`;
            }).join("")}
          </div>
        </div>
      ` : ""}

      <div class="sub-card" style="margin-bottom:14px;">
        <h4>情感互動與世家聯姻 ${st.matchmakerDiscount ? '<span class="pill pill-plum">媒官紅線七折生效中</span>' : ""}${tierDisc > 0 ? '<span class="pill pill-gold">名門聯姻門檻 -8</span>' : ""}${cleanRepDisc > 0 ? '<span class="pill pill-jade">清譽卓著門檻 -5</span>' : ""}${riteAffDisc > 0 ? `<span class="pill pill-gold">六禮籌婚門檻 -${riteAffDisc}</span>` : ""}${npc.isSwornBrother && !pureLockedOther ? '<span class="pill pill-cyan">金蘭知心 · 成親門檻 -5</span>' : ""}${isTaboo ? `<span class="pill pill-crimson">${npc.marriedToChildId ? "族姻親家 · 守禮不可逾矩" : "先代長輩 · 敬重不可逾禮"}</span>` : (pureLockedOther ? '<span class="pill pill-plum">純愛專情誓約 · 既已迎立正室，唯以友誼／金蘭／門客相待</span>' : "")}</h4>
        ${chBanner ? `<div style="margin-bottom:10px; padding:9px 12px; border-radius:8px; font-size:13.8px; line-height:1.6; ${chBanner.status === "pure" ? "background:rgba(79,168,130,0.14); border:1px solid rgba(79,168,130,0.45); color:#c9f5df;" : (chBanner.status === "premarital_same" ? "background:rgba(185,68,118,0.16); border:1px solid rgba(216,133,172,0.5); color:#ffd8ea;" : "background:rgba(210,85,95,0.16); border:1px solid rgba(210,85,95,0.55); color:#ffd2d6;")}"><strong>婚嫁受方處子禮法 · ${esc(chBanner.shortTag)}：</strong>${esc(chBanner.detail)}</div>` : ""}
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-sm ${npc.followed ? "active" : "btn-primary"}" onclick="GameEngine.toggleFollowNpc('${npc.id}')">${npc.followed ? "取消關注" : (npc.met ? "加入關注" : "投帖結識並關注")}</button>
          <button class="btn btn-sm" ${npc.visitedThisMonth ? "disabled" : ""} onclick="GameEngine.visitNpc('${npc.id}')">${samePref ? "登門拜訪 (同郡+25%)" : "跨郡傳帖拜訪"}</button>
          ${!isTaboo && !pureLockedOther ? `
            <button class="btn btn-sm" onclick="GameEngine.setPersonalAction('bond', '${npc.id}'); GameUI.closeModal();">設為增進感情對象</button>
            <button class="btn btn-sm btn-gold" ${(st.resources.affectionPts || 0) < 20 ? "disabled" : ""} onclick="GameEngine.sendAffection('${npc.id}')">傾心傳情 (-20情意 · 好感+8)</button>
            <button class="btn btn-sm btn-plum" onclick="GameUI.openIntimacyModal('${npc.id}')">紅燭暖閣 · 歡好纏綿</button>
            ${!npc.isSpouse && !hasMainSpouse ? `<button class="btn btn-sm btn-primary" onclick="GameEngine.proposeMarriage('${npc.id}', true)">${isPromotingSide ? `深情扶正為正室 (好感${mainReqAff} · ${mainCost}兩)` : (npc.isSwornBrother ? `金蘭定白首 · 提親立為正室 (好感${mainReqAff} · ${mainCost}兩)` : `提親立為正室 (好感${mainReqAff} · ${mainCost}兩)`)}</button>` : ""}
            ${!npc.isSpouse && !npc.isSideConsort && st.modeId !== "pure_love" ? `<button class="btn btn-sm btn-plum" onclick="GameEngine.proposeMarriage('${npc.id}', false)">${npc.isSwornBrother ? "金蘭定情 · 納為側君" : "納為側君"} (好感${sideReqAff} · ${sideCost}兩)</button>` : ""}
            ${(npc.isSpouse || npc.isSideConsort) ? `<button class="btn btn-sm btn-crimson" onclick="GameEngine.divorcePartner('${npc.id}')">和平和離 · 賜還庚帖 (遣散銀 60兩)</button>` : ""}
          ` : ""}
          ${!isTaboo && !npc.isSpouse && !npc.isSideConsort && !npc.isSwornBrother ? `<button class="btn btn-sm btn-gold" ${npc.affinity < 65 ? "disabled" : ""} onclick="GameEngine.swearBrotherhood('${npc.id}')">義結金蘭 · 異姓兄弟 (好感65 · 80兩)</button>` : ""}
          ${!npc.isRetainer && !npc.isPriorGenElder && npc.relation !== "先代長輩" ? `<button class="btn btn-sm btn-jade" onclick="GameEngine.recruitRetainer('${npc.id}')">招為家族門客 (好感40 · 150兩)</button>` : ""}
          ${npc.pregnancy ? `<button class="btn btn-sm btn-jade" onclick="GameEngine.useItem('med_fetus', '${npc.id}')">贈紫蘇安胎飲 (${st.inventory.items.med_fetus || 0})</button>` : ""}
          <button class="btn btn-sm btn-crimson" ${npc.sparredThisMonth ? "disabled" : ""} onclick="GameEngine.startDuel({mode:'spar', npcId:'${npc.id}', enemyName:'${esc(npc.name)}（切磋）', enemyPower:${Math.round(npc.stats.mar * 0.9 + 20)}})">${npc.sparredThisMonth ? "本月已切磋" : "以武切磋 (-15體力)"}</button>
        </div>
      </div>

      <div class="sub-card">
        <h4>贈送禮品提升好感</h4>
        ${gifts.length
          ? `<div style="display:flex; gap:8px; flex-wrap:wrap;">${gifts.map(g => `<button class="btn btn-sm" onclick="GameEngine.useItem('${g.id}', '${npc.id}')">贈送 ${g.name} (×${st.inventory.items[g.id]} · 好感+${g.affinity})</button>`).join("")}</div>`
          : `<p style="margin:0;">行囊暫無可贈禮品，可向「貨郎／雜貨鋪老闆」平價購買艾草香囊，或至坊市購置折扇玉珮。</p>`
        }
      </div>
    `;
  }

  function renderHeroDetailBody(st) {
    const p = st.player;
    const vHero = GameEngine.getVirginitySummary(p);
    return `
      <div style="display:flex; gap:20px; flex-wrap:wrap; margin-bottom:16px;">
        <div style="text-align:center;">
          <img src="${getPlayerPortrait(p)}" alt="${esc(p.name)}" style="width:160px; height:210px; object-fit:cover; object-position:top center; background:#ffffff; border-radius:12px; border:2px solid var(--gold); cursor:pointer;" onclick="GameUI.openLightbox('${getPlayerPortrait(p)}')">
          <div style="margin-top:8px;"><button class="btn btn-sm btn-primary" onclick="GameUI.triggerCustomPortrait('player')">更換自訂頭像</button></div>
        </div>
        <div style="flex:1;">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            <h3 style="margin:0; color:var(--gold-bright); font-size:22px;">${esc(p.name)} · ${esc(st.clanName)}第 ${st.generation} 代家主（異瞳大美人）</h3>
            <span class="pill ${vHero.pillClass}">${esc(vHero.label)}</span>
            <span class="pill ${(p.gauges.lust || 0) >= 65 ? "pill-plum" : ""}">春心 ${Math.round(p.gauges.lust || 0)}${(p.gauges.lust || 0) >= 65 ? " · 情動欲燃" : ""}</span>
          </div>
          <p style="margin:0 0 10px; color:var(--text-sub); font-size:14.5px;">攻受定位：${p.role} ｜ 年齡：${p.age} 歲 ｜ 生辰：${p.birthMonth}月${p.birthDay}日 ｜ 裝備兵器：${p.equippedWeapon ? ITEM_CATALOG.find(i => i.id === p.equippedWeapon)?.name : "無"} ｜ 坐騎：${p.equippedHorse ? ITEM_CATALOG.find(i => i.id === p.equippedHorse)?.name : "無"}</p>
          ${p.virginity?.firstNightDate ? `<p style="margin:0 0 10px; font-size:14px; color:var(--plum);">初夜印記：${esc(p.virginity.firstNightDate)}${p.virginity.firstTopWith ? ` · 初授元陽予 ${esc(p.virginity.firstTopWith)}` : ""}${p.virginity.firstBottomWith ? ` · 初破處子予 ${esc(p.virginity.firstBottomWith)}` : ""}</p>` : ""}
          ${(st.gambleAddiction || 0) > 0 ? `<div style="margin-bottom:10px;"><span class="pill pill-crimson">賭癮 ${st.gambleAddiction}%</span> <button class="btn btn-sm btn-jade" style="margin-left:6px;" onclick="GameEngine.cureGambleAddiction()">宗祠跪香戒賭 (-35%)</button></div>` : ""}
          ${(p.gauges.wanted || 0) > 0 ? `<div style="margin-bottom:10px;"><span class="pill pill-crimson">朝廷忌憚 ${Math.round(p.gauges.wanted)}</span> <span style="font-size:13px; color:var(--text-sub);">（≥50暫緩升官、≥60月遭彈劾；可藉清譽≥50自然消解，或託朝官消忌／暗探闢謠／清流清議／勤王捐輸化解）</span></div>` : ""}
          <div style="margin-bottom:10px; display:flex; gap:6px; flex-wrap:wrap; font-size:13px;">
            <span class="pill pill-cyan">朝堂派系：${esc((COURT_FACTIONS.find(f => f.id === (st.courtFaction || "fac_none")) || COURT_FACTIONS[0]).name.split(" · ")[0])}</span>
            <span class="pill pill-gold">外郡別院：${(st.clanBranches || []).length}/4</span>
            <span class="pill pill-plum">傳世古玩：${(st.clanAntiques || []).length}/${CLAN_ANTIQUES.length}</span>
            <span class="pill pill-gold">朝廷御匾：${(st.clanPlaques || []).length}/${IMPERIAL_PLAQUES.length}</span>
            <span class="pill">延壽進補：${p.longevityDoses || 0}/2</span>
            <span class="pill pill-jade">金蘭義兄弟：${st.npcs.filter(n => n.alive && n.isSwornBrother).map(n => esc(n.name)).join("、") || "暫無"}</span>
          </div>
          <div class="grid-2">${["lit", "mar", "com", "art", "sch", "cha", "luc"].map(k => { const names = { lit: "文才", mar: "武藝", com: "商才", art: "藝才", sch: "計謀", cha: "魅力", luc: "幸運" }; return `<div class="stat-mini"><span>${names[k]}（${GameEngine.getAttributeTier(k, p.stats[k])}）</span><strong>${p.stats[k]}</strong></div>`; }).join("")}</div>
        </div>
      </div>
      ${(st.generation === 1 || p.age >= 18) ? `
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(229,193,123,0.45); background:rgba(24,20,16,0.82);">
          <h4>家主衣冠換裝 · 主角三階官服與常服異瞳立繪（當前官階：${OFFICIAL_RANKS[p.officialRank || 0]?.pin} ${OFFICIAL_RANKS[p.officialRank || 0]?.title}）</h4>
          <p style="margin:0 0 10px; font-size:13.5px; color:var(--text-sub);">主角入仕升遷達正九品（縣令官服）、正六品（郡守官袍）、從四品（宰相朝服）將依序解鎖專屬異瞳官服立繪，隨時可與四套常服自由換穿！</p>
          <div style="font-size:13.5px; color:var(--gold-bright); font-weight:700; margin-bottom:6px;">朝堂官服異瞳立繪（依仕途品秩解鎖）：</div>
          <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:10px; margin-bottom:12px;">
            ${PROTAGONIST_OFFICIAL_PORTRAITS.map(op => {
              const unlocked = (p.officialRank || 0) >= op.minRank;
              const isCur = p.portraitSrc === op.src && !p.customPortrait;
              const reqObj = OFFICIAL_RANKS[op.minRank];
              return `
                <div style="text-align:center; padding:8px; border-radius:9px; border:1px solid ${isCur ? "var(--gold-bright)" : (unlocked ? "rgba(79,168,130,0.48)" : "rgba(255,255,255,0.12)")}; background:${isCur ? "rgba(229,193,123,0.14)" : "rgba(10,12,18,0.55)"}; opacity:${unlocked ? 1 : 0.52};">
                  <img src="${op.src}" alt="${esc(op.name)}" style="width:100%; aspect-ratio:3/4; object-fit:cover; object-position:top center; background:#fff; border-radius:7px; cursor:pointer;" onclick="GameUI.openLightbox('${op.src}')">
                  <div style="font-size:13px; font-weight:700; color:${isCur ? "var(--gold-bright)" : "var(--text-main)"}; margin-top:6px;">${esc(op.name)}</div>
                  <div style="font-size:11.5px; color:var(--text-sub); margin-bottom:6px;">${esc(op.subtitle)}</div>
                  <button class="btn btn-sm ${isCur ? "btn-gold active" : (unlocked ? "btn-primary" : "")}" ${!unlocked || isCur ? "disabled" : ""} onclick="GameEngine.switchPlayerPortrait('${op.src}')">${isCur ? "當前著裝" : (unlocked ? "換穿官服" : `需 ${reqObj ? `${reqObj.pin} ${reqObj.title}` : `官階${op.minRank}`}`)}</button>
                </div>
              `;
            }).join("")}
          </div>
          <div style="font-size:13.5px; color:var(--plum); font-weight:700; margin-bottom:6px;">世家常服異瞳立繪（四套隨時切換）：</div>
          <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:8px;">
            ${FOUNDER_PORTRAITS.map(fp => {
              const isCur = p.portraitSrc === fp.src && !p.customPortrait;
              return `
                <div style="text-align:center; padding:6px; border-radius:8px; border:1px solid ${isCur ? "var(--plum)" : "rgba(255,255,255,0.12)"}; background:${isCur ? "rgba(185,68,118,0.16)" : "rgba(10,12,18,0.45)"};">
                  <img src="${fp.src}" alt="${esc(fp.name)}" style="width:100%; aspect-ratio:3/4; object-fit:cover; object-position:top center; background:#fff; border-radius:6px; cursor:pointer;" onclick="GameUI.openLightbox('${fp.src}')">
                  <div style="font-size:12px; color:var(--text-main); margin:4px 0;">${esc(fp.name.split("·")[0])}</div>
                  <button class="btn btn-sm ${isCur ? "btn-plum active" : ""}" ${isCur ? "disabled" : ""} onclick="GameEngine.switchPlayerPortrait('${fp.src}')">${isCur ? "當前" : "換穿"}</button>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      ` : ""}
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
        ${res.firstNight ? `<div style="padding:11px 15px; border-radius:9px; background:rgba(229,193,123,0.18); border:1px solid var(--gold); color:#fae5b8; margin-bottom:12px; font-weight:700; font-size:15px;">初夜落紅締結！此番元陽與處子初交已鐫刻為永恆羈絆（額外好感 +15 · 默契 +12）！</div>` : ""}
        ${res.virginWeddingUnlocked ? `<div style="padding:11px 15px; border-radius:9px; background:rgba(79,168,130,0.22); border:1px solid #4fa882; color:#d2fae5; margin-bottom:12px; font-weight:700; font-size:15px;">花燭落紅 · 完璧良緣達成！大婚後方初破受方冰清處子之身，滿座門閥交口稱譽（聲望 +30 · 清譽 +8 · 和睦 +12）！</div>` : ""}
        ${res.conceived ? `<div style="padding:12px 16px; border-radius:9px; background:rgba(185,68,118,0.28); border:1px solid var(--plum); color:#ffe0ed; margin-bottom:16px; font-weight:700; font-size:15.5px;">喜脈初結！${esc(res.receiverName)}在本次親密內射中成功懷孕！十月懷胎後將為${esc(st.clanName)}誕下新一代異瞳麟兒！</div>` : ""}
        <div class="story-prose">${res.story.paragraphs.map(pg => `<p>${esc(pg)}</p>`).join("")}</div>
        <div style="display:flex; justify-content:space-between; margin-top:18px;"><button class="btn btn-plum" onclick="GameUI.resetIntimacyResult()">再續溫存</button><button class="btn btn-primary" onclick="GameUI.closeModal()">擁眠歇息</button></div>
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
      && npc.affinity < 65;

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
    }
    const pregPreviewLine = alreadyPreg
      ? `提示：被內射方「${esc(receiverObj.name)}」目前已懷有身孕，本回將進入「孕期輕憐溫存」專屬敘事（忌燃催情香、免服送子湯）。`
      : (overAge
        ? `提示：被內射方「${esc(receiverObj.name)}」年逾五十五歲已過適孕之齡，本回不觸發受孕（免服送子湯）。`
        : (useContraActive
          ? `已勾選服用「玉露避子湯」：被內射方「${esc(receiverObj.name)}」本次受孕機率降至 <strong>0%</strong>，可安心溫存防範婚前／外室受孕！`
          : `被內射方「${esc(receiverObj.name)}」本次受孕機率：<strong>${Math.round(chance * 100)}%</strong>（基礎 ${Math.round(st.settings.pregnancyRate * 100)}%${GameEngine.hasTrait(receiverObj, "多子福澤") ? " + 多子福澤 5%" : ""}${hasTaiyang ? " + 胎養令 3%" : ""}${cfg.useFertility ? " + 麒麟送子湯 25%" : ""}）`));

    return `
      <div class="cg-banner"><img src="${cfg.sceneKey === "spring" ? CG_BANNERS.spring : ((cfg.sceneKey === "study_desk" || cfg.sceneKey === "pavilion_rain") ? CG_BANNERS.study : CG_BANNERS.chamber)}" alt="紅燭暖閣"><div class="cg-caption"><span>與 ${esc(npc.name)} 共度良宵（好感 ${npc.affinity} · 體力需 20）</span><span>全男孕育 · 被內射方基礎 15%</span></div></div>
      ${(p.gauges.lust || 0) >= 65 ? `<div style="padding:10px 14px; border-radius:9px; background:rgba(185,68,118,0.22); border:1px solid var(--plum); color:#ffe0ed; margin-bottom:12px; font-size:14.5px;"><strong>春心暗動（情慾 ${Math.round(p.gauges.lust)} / 100）：</strong>積蓄多日的情潮正盛！本回歡好將觸發「春心銷魂倍增」加成（好感 +15% · 默契 +20% · 情意額外 +4），事後自然舒緩。</div>` : ""}
      ${(topVirgin || botVirgin) ? `<div style="padding:10px 14px; border-radius:9px; background:rgba(79,168,130,0.16); border:1px solid rgba(79,168,130,0.45); color:#c9f5df; margin-bottom:12px; font-size:14.5px;"><strong>珍貴初夜預告：</strong>${topVirgin ? `攻方「${esc(topObj.name)}」尚守純粹元陽` : ""}${topVirgin && botVirgin ? "；" : ""}${botVirgin ? `受方「${esc(receiverObj.name)}」尚守冰清處子之身` : ""}。本回破身將觸發「初夜落紅」專屬劇情，額外獲好感 +15、默契 +12，受孕先天胎象 +10！${botVirgin && !npc.isSpouse && !npc.isSideConsort ? "（世家禮法提醒：雙方尚未完婚，若於婚前破除受方處子之身，日後與眼前此人成婚仍享情深補禮，若另覓他人成婚則須承受門閥清議與提親門檻提高。）" : ""}</div>` : ""}
      ${roleClash ? `<div style="padding:10px 14px; border-radius:9px; background:rgba(210,85,95,0.18); border:1px solid var(--crimson); color:#ffd2d6; margin-bottom:12px; font-size:14px;"><strong>攻受本位提醒：</strong>你本回為「${playerRole}」，而 ${esc(npc.name)} 固定為「${npc.role}」。${npc.affinity >= 85 ? "因情深意重（好感≥85），對方願為你破例反轉！" : "須好感達 85 以上，或勾選「合歡醉春散」方可破例共度。"}</div>` : ""}
      ${isQingguanLock ? `<div style="padding:10px 14px; border-radius:9px; background:rgba(185,68,118,0.2); border:1px solid var(--plum); color:#ffe0ed; margin-bottom:12px; font-size:14px;"><strong>松竹館清倌處子：</strong>${esc(npc.name)} 賣藝不賣身、尚守清白處子初夜！請先包場聽曲令好感達 65 以上，或為其贖身迎入府中方可梳攏破身。</div>` : ""}
      <div class="sub-card" style="margin-bottom:12px;">
        <h4>一、本回攻受方位與受孕預覽</h4>
        ${p.role === "互攻" ? `<div style="display:flex; gap:10px; margin-bottom:10px; flex-wrap:wrap;"><button class="btn btn-sm ${cfg.playerActsAs === "攻" ? "btn-plum active" : ""}" onclick="GameUI.setIntimacyField('playerActsAs','攻')">由 ${esc(p.name)} 當攻（內射 ${esc(npc.name)}）</button><button class="btn btn-sm ${cfg.playerActsAs === "受" ? "btn-plum active" : ""}" onclick="GameUI.setIntimacyField('playerActsAs','受')">由 ${esc(p.name)} 當受（承受 ${esc(npc.name)} 內射）</button></div>` : `<p>你的固定定位為「${p.role}」：本回將由 <strong>${esc(topObj.name)}</strong> 為攻、<strong>${esc(receiverObj.name)}</strong> 為受承受內射。</p>`}
        <div style="font-size:14.5px; color:#f8c4d8;">${pregPreviewLine}</div>
      </div>
      <div class="grid-2" style="margin-bottom:12px;">
        <div class="sub-card"><h4>二、選擇場景氛圍</h4><select onchange="GameUI.setIntimacyField('sceneKey', this.value)" style="width:100%; background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:9px; border-radius:7px; font-size:14.5px;"><option value="chamber" ${cfg.sceneKey === "chamber" || (cfg.sceneKey === "wedding" && !npc.isSpouse && !npc.isSideConsort) ? "selected" : ""}>紅燭暖閣 · 帳底溫存</option><option value="spring" ${cfg.sceneKey === "spring" ? "selected" : ""}>霧鎖湯池 · 水月纏綿</option><option value="drunk" ${cfg.sceneKey === "drunk" ? "selected" : ""}>醉酒微醺 · 情難自禁</option><option value="study_desk" ${cfg.sceneKey === "study_desk" ? "selected" : ""}>書齋暗香 · 硯台壓腰</option><option value="pavilion_rain" ${cfg.sceneKey === "pavilion_rain" ? "selected" : ""}>聽雨軒窗 · 倚欄纏綿</option>${(npc.isSpouse || npc.isSideConsort) ? `<option value="wedding" ${cfg.sceneKey === "wedding" ? "selected" : ""}>花燭洞房 · 永結同心</option>` : ""}</select></div>
        <div class="sub-card"><h4>三、紅塵秘器助興</h4><select onchange="GameUI.setIntimacyField('relicId', this.value)" style="width:100%; background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:9px; border-radius:7px; font-size:14.5px;"><option value="">不使用秘器（徒手相擁）</option>${st.inventory.relics.map(rid => { const it = ITEM_CATALOG.find(x => x.id === rid); return `<option value="${rid}" ${cfg.relicId === rid ? "selected" : ""}>${it.name}</option>`; }).join("")}</select></div>
      </div>
      <div class="sub-card" style="margin-bottom:16px;"><h4>四、輔助良藥</h4><div style="display:flex; gap:18px; flex-wrap:wrap; font-size:14.5px;"><label style="display:flex; align-items:center; gap:8px; cursor:pointer; ${!canConceive ? "opacity:0.55;" : ""}"><input type="checkbox" ${!canConceive || (st.inventory.items.med_fertility || 0) < 1 ? "disabled" : ""} ${cfg.useFertility && canConceive ? "checked" : ""} onchange="GameUI.setIntimacyField('useFertility', this.checked)"><span>服「麒麟送子湯」（庫存 ${st.inventory.items.med_fertility || 0}${!canConceive ? " · 已孕／逾齡免服" : " · 受孕率 +25%"}）</span></label><label style="display:flex; align-items:center; gap:8px; cursor:pointer; ${!canConceive ? "opacity:0.55;" : ""}"><input type="checkbox" ${!canConceive || (st.inventory.items.med_contraceptive || 0) < 1 ? "disabled" : ""} ${cfg.useContraceptive && canConceive ? "checked" : ""} onchange="GameUI.setIntimacyField('useContraceptive', this.checked)"><span>服「玉露避子湯」（庫存 ${st.inventory.items.med_contraceptive || 0}${!canConceive ? " · 已孕／逾齡免服" : " · 受孕率降至 0%"}）</span></label><label style="display:flex; align-items:center; gap:8px; cursor:pointer; ${alreadyPreg ? "opacity:0.55;" : ""}"><input type="checkbox" ${alreadyPreg || (st.inventory.items.med_aphrodisiac || 0) < 1 ? "disabled" : ""} ${cfg.useAphrodisiac && !alreadyPreg ? "checked" : ""} onchange="GameUI.setIntimacyField('useAphrodisiac', this.checked)"><span>燃「合歡醉春散」（庫存 ${st.inventory.items.med_aphrodisiac || 0}${alreadyPreg ? " · 孕期禁用安胎" : " · 觸發熾烈忘情劇情"}）</span></label></div></div>
      <div style="text-align:right;"><button class="btn btn-plum btn-lg" onclick="GameUI.confirmIntimacy()">燈燭搖紅 · 共赴巫山</button></div>
    `;
  }

  function setIntimacyField(k, v) {
    uiState.intimacyConfig[k] = v;
    if (k === "useContraceptive" && v) uiState.intimacyConfig.useFertility = false;
    if (k === "useFertility" && v) uiState.intimacyConfig.useContraceptive = false;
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
  function resetIntimacyResult() { uiState.intimacyConfig.lastResult = null; renderActiveModal(); }
  function confirmIntimacy() { const res = GameEngine.performIntimacy(uiState.intimacyConfig); if (res) { uiState.intimacyConfig.lastResult = res; renderActiveModal(); } }
  function setMonthlyRoomRole(roleVal) {
    uiState.monthlyRoomRole = roleVal || "auto";
    renderLeftColumn();
  }
  function triggerMonthlyRoom(scope) {
    const res = GameEngine.performMonthlyHouseholdIntimacy(scope, uiState.monthlyRoomRole);
    if (!res) return;
    uiState.intimacyConfig = {
      npcId: res.primaryNpcId,
      playerActsAs: res.playerActsAs,
      sceneKey: "wedding",
      relicId: "",
      useAphrodisiac: false,
      useFertility: false,
      lastResult: res
    };
    openModal("intimacy", 0);
  }

  function renderLettersBody(st) {
    if (!st.letters.length) return `<div class="sub-card"><p>尚無往來書信。待你結識各地才俊，或有成年未婚族嗣、外派別房房主與在官子弟推進時日後，將會主動飛鴿傳書問候、稟報或自請議親。</p></div>`;
    return `<div class="choice-stack">${st.letters.map(l => {
      const isChild = !!l.isChildLetter;
      const isMatch = !!l.isMatchProposal;
      const borderStyle = !l.replied
        ? (isMatch ? "border-color:var(--gold-bright); background:rgba(34,20,28,0.86);" : (isChild ? "border-color:var(--gold-bright); background:rgba(28,22,14,0.82);" : "border-color:var(--border-plum);"))
        : "opacity:0.75;";
      const nameHtml = isChild
        ? `<span class="inline-npc" onclick="GameUI.openModal('clan', 2)">${esc(l.npcName)}</span> <span class="pill pill-gold">${esc(l.senderTag || "外放族嗣家書")}</span>${isMatch ? ` <span class="pill pill-plum">良緣自薦 · ${esc(l.proposedClanName || "名門")}</span>` : ""}`
        : `<span class="inline-npc" onclick="GameUI.openNpcDetail('${l.npcId}')">${esc(l.npcName)}</span>`;
      return `<div class="sub-card" style="${borderStyle}"><div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:8px;"><h4 style="margin:0;">${nameHtml} · ${esc(l.subject)}</h4><span class="pill ${l.replied ? "" : (isChild ? "pill-gold" : "pill-plum")}">${l.replied ? "已回箋" : l.dateStr}</span></div><p style="color:var(--text-main); font-size:15px; line-height:1.8;">${esc(l.body)}</p>${!l.replied ? `<div style="display:flex; flex-direction:column; gap:8px; margin-top:10px;">${l.choices.map((c, idx) => `<button class="choice-card" style="padding:11px 14px;" onclick="GameEngine.replyLetter('${l.id}', ${idx})"><div class="cc-title" style="font-size:15px;">${esc(c.label)}</div><div class="cc-meta">${esc(c.effectText)}</div></button>`).join("")}</div>` : ""}</div>`;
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
      const disObj = p.disaster ? (PREFECTURE_DISASTERS.find(d => d.id === p.disaster.id) || PREFECTURE_DISASTERS[0]) : null;
      const fill = isHere ? "#e5c17b" : (disObj ? "#e68a3c" : (p.pacified ? "#4fa882" : "#c95863"));
      const tag = disObj ? `（${disObj.shortTag}）` : (isHere ? "（身在）" : (isHome ? "（祖宅）" : (isBr ? "（別院）" : "")));
      return `<g class="map-node" onclick="GameUI.selectMapPref('${p.id}')">${disObj ? `<circle cx="${p.x}" cy="${p.y}" r="18" fill="none" stroke="#f0944d" stroke-width="2.2" stroke-dasharray="4 2"/>` : ""}${isBr ? `<circle cx="${p.x}" cy="${p.y}" r="16" fill="none" stroke="#e5c17b" stroke-width="2"/>` : ""}${isSel ? `<circle cx="${p.x}" cy="${p.y}" r="21" fill="none" stroke="#f7de9f" stroke-width="2.2" stroke-dasharray="3 2"/>` : ""}<circle cx="${p.x}" cy="${p.y}" r="${p.id === "pref_capital" ? 14 : 11}" fill="${fill}" stroke="#0d111b" stroke-width="2"/><text x="${p.x}" y="${p.y + 27}" text-anchor="middle" fill="${disObj ? "#ffb978" : (isBr ? "#f7de9f" : "#f0e8da")}" font-size="13.5" font-weight="${isHere || isHome || isBr || disObj ? "700" : "400"}">${p.name}${tag}</text></g>`;
    }).join("");
    const selIsHome = sel.id === st.homePrefId;
    const selIsBranch = branches.includes(sel.id);
    const selDisDef = sel.disaster ? (PREFECTURE_DISASTERS.find(d => d.id === sel.disaster.id) || PREFECTURE_DISASTERS[0]) : null;
    const hasEstateHere = selIsHome || selIsBranch;
    const fastMount = st.player.equippedHorse || GameEngine.hasTrait(st.player, "御馬善射");
    const travelDays = hasEstateHere ? (fastMount ? 1 : 2) : (fastMount ? 3 : 6);
    const tierRank = GameEngine.getClanTier(st.resources.reputation).rank;
    const branchLords = st.branchLords || {};
    const activeLordsCount = branches.filter(pid => branchLords[pid] && st.children.some(c => c.id === branchLords[pid] && c.alive)).length;
    const eligibleBranchKids = st.children.filter(c => c.alive && c.age >= 16 && c.id !== st.heirId);
    const selLordId = branchLords[sel.id] || "";
    const selLord = selLordId ? st.children.find(c => c.id === selLordId && c.alive) : null;
    const branchAidDone = st.branchAidYear === st.date.year;
    const branchOrderDone = st.branchOrderYear === st.date.year;
    return `
      <div class="map-wrap"><svg viewBox="0 0 840 500">${linesSvg}${nodesSvg}</svg></div>
      ${disPrefList.length ? `
        <div style="margin-bottom:10px; padding:10px 12px; border-radius:8px; background:rgba(42,20,16,0.88); border:1px solid rgba(240,148,77,0.6); font-size:13px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:7px;">
            <strong style="color:#ffb978;">九州郡邑急報 · 現行天災賑災（源自《吾今有世家》 · 累計救災活民 ${st.disastersRelieved || 0} 次）</strong>
            <span class="pill pill-crimson">賑災獲聲望+75 · 清譽+10 · 政績+45 · 消忌-6</span>
          </div>
          <div style="display:flex; flex-direction:column; gap:7px;">
            ${disPrefList.map(dp => {
              const dd = PREFECTURE_DISASTERS.find(x => x.id === dp.disaster.id) || PREFECTURE_DISASTERS[0];
              const ownTag = dp.id === st.homePrefId ? "祖宅所在 · 農莊 -15%" : (branches.includes(dp.id) ? "外郡別院 · 月入 -40%" : "外郡賑濟 · 博望清譽");
              return `<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:6px 9px; border-radius:6px; background:rgba(16,10,12,0.6);">
                <span><strong style="color:#ffd0a1;">${esc(dp.name)} · ${esc(dd.name)}</strong>（餘 ${dp.disaster.monthsLeft} 月 · ${ownTag}）</span>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  <button class="btn btn-sm btn-gold" ${st.resources.silver < dd.silverCost || st.player.stamina < 10 ? "disabled" : ""} onclick="GameEngine.relievePrefectureDisaster('${dp.id}','silver')">撥銀賑災 (${dd.silverCost}兩 · 10體力)</button>
                  <button class="btn btn-sm btn-jade" ${st.resources.grain < dd.grainCost || st.player.stamina < 10 ? "disabled" : ""} onclick="GameEngine.relievePrefectureDisaster('${dp.id}','grain')">開倉放糧 (${dd.grainCost}擔 · 10體力)</button>
                </div>
              </div>`;
            }).join("")}
          </div>
        </div>
      ` : ""}
      <div style="margin-bottom:10px; padding:8px 12px; border-radius:8px; background:rgba(24,20,14,0.78); border:1px solid rgba(229,193,123,0.35); font-size:13.5px; color:var(--text-sub); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <span>世家外郡別院據點（<strong style="color:var(--gold-bright);">${branches.length} / 4</strong> · 鎮州別房房主 <strong style="color:var(--jade);">${activeLordsCount}</strong> 位）：${branches.length ? branches.map(bid => { const pn = st.prefectures.find(x => x.id === bid)?.name || bid; const ld = branchLords[bid] ? st.children.find(c => c.id === branchLords[bid] && c.alive) : null; return `${esc(pn)}${ld ? `(${esc(ld.name)}坐鎮)` : ""}`; }).join("、") : "尚未設立（達 3 階縣中大戶可於已平定外郡設院）"}</span>
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
          <span style="color:var(--jade);">有房主坐鎮月入 +100 兩／無則 +65 兩</span>
          ${activeLordsCount > 0 ? `<button class="btn btn-sm btn-gold" ${branchAidDone ? "disabled" : ""} onclick="GameEngine.callBranchAid()">${branchAidDone ? "本年已召回援" : `召請別房回援 (+${activeLordsCount * 95}兩 · +${activeLordsCount * 18}糧)`}</button>` : ""}
        </div>
      </div>
      ${activeLordsCount > 0 ? `
        <div style="margin-bottom:10px; padding:9px 12px; border-radius:8px; background:rgba(14,24,22,0.82); border:1px solid rgba(79,168,130,0.42); font-size:13px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:7px;">
            <strong style="color:var(--jade);">別房軍政密令 · 調遣外郡房主歷練建功（每年限頒一次 · 累計 ${st.branchOrdersDone || 0} 次 · 10體力）</strong>
            <span class="pill ${branchOrderDone ? "pill-jade" : "pill-gold"}">${branchOrderDone ? "本年密令已執行" : `聯動 ${activeLordsCount} 座房主別院`}</span>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${BRANCH_LORD_ORDERS.map(ord => `<button class="btn btn-sm ${ord.id === "order_trade" ? "btn-gold" : (ord.id === "order_charity" ? "btn-jade" : "btn-primary")}" ${branchOrderDone ? "disabled" : ""} title="${esc(ord.desc)}" onclick="GameEngine.dispatchBranchOrder('${ord.id}')">${esc(ord.name)} (${ord.id === "order_trade" ? `+${activeLordsCount * 85}兩` : (ord.id === "order_charity" ? `聲望+${activeLordsCount * 35}·消忌` : `政績+${activeLordsCount * 30}·查案`)})</button>`).join("")}
          </div>
        </div>
      ` : ""}
      <div class="sub-card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:10px;">
          <h4 style="margin:0;">${sel.name} · ${sel.subtitle} <span class="pill ${sel.pacified ? "pill-jade" : "pill-crimson"}">${sel.status}</span>${selDisDef ? ` <span class="pill pill-crimson">${esc(selDisDef.name)}（餘${sel.disaster.monthsLeft}月）</span>` : ""}${selIsHome ? ' <span class="pill pill-gold">家族祖宅</span>' : (selIsBranch ? ` <span class="pill pill-gold">世家外郡別院${selLord ? ` · ${esc(selLord.name)}坐鎮` : ""}</span>` : "")}</h4>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">${selDisDef ? `<button class="btn btn-sm btn-gold" ${st.resources.silver < selDisDef.silverCost || st.player.stamina < 10 ? "disabled" : ""} onclick="GameEngine.relievePrefectureDisaster('${sel.id}','silver')">撥銀賑災 (${selDisDef.silverCost}兩)</button><button class="btn btn-sm btn-jade" ${st.resources.grain < selDisDef.grainCost || st.player.stamina < 10 ? "disabled" : ""} onclick="GameEngine.relievePrefectureDisaster('${sel.id}','grain')">開倉放糧 (${selDisDef.grainCost}擔)</button>` : ""}${sel.id !== st.currentPrefId ? `<button class="btn btn-sm btn-primary" onclick="GameEngine.travelToPrefecture('${sel.id}')">車馬前往 (${hasEstateHere ? "別院免費" : "25兩"} · ${travelDays}日)</button>` : `<span class="pill pill-gold">你正身處此郡</span>`}${!selIsHome && !selIsBranch && sel.pacified ? `<button class="btn btn-sm btn-gold" ${tierRank < 3 || branches.length >= 4 ? "disabled" : ""} onclick="GameEngine.establishClanBranch('${sel.id}')">${tierRank < 3 ? "需3階縣中大戶設別院" : (branches.length >= 4 ? "別院已滿4處" : "設立外郡別院 (480兩 · 15體力)")}</button>` : ""}${!sel.pacified ? `<button class="btn btn-sm btn-crimson" onclick="GameEngine.startDuel({mode:'combat', enemyName:'${sel.name}亂匪', enemyPower:${45 + sel.rebelPower}, prefId:'${sel.id}'})">出兵平叛</button>` : ""}</div>
        </div>
        ${selDisDef ? `<p style="margin:0 0 8px; color:#ffb978; font-size:13.5px;"><strong>現行災情：</strong>${esc(selDisDef.desc)}</p>` : ""}
        ${selIsBranch ? `
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; padding:8px 10px; margin-bottom:10px; border-radius:8px; background:rgba(79,168,130,0.1); border:1px solid rgba(79,168,130,0.38);">
            <strong style="font-size:13px; color:var(--jade);">分房鎮州 · 委任外郡別房房主（限年滿 16 歲非世子子嗣，月入躍升 +54%）：</strong>
            <select onchange="GameEngine.appointBranchLord('${sel.id}', this.value)" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:4px 8px; border-radius:6px; font-size:12.5px;">
              <option value="">暫由管事代管（月入 +65 兩）</option>
              ${eligibleBranchKids.map(k => `<option value="${k.id}" ${selLordId === k.id ? "selected" : ""}>${esc(k.name)}（${k.age}歲 · ${esc(k.birthStatus || "嫡子")} · 商${k.stats.com}/計${k.stats.sch}）</option>`).join("")}
            </select>
          </div>
        ` : ""}
        <p>${sel.desc}</p><p>下轄縣邑：${sel.counties.join("、")} ｜ 勝地書院：${sel.landmark} ｜ 特產：${sel.specialty}</p>
        <div style="font-size:14px; color:var(--text-sub);">本地各行人物：${localNpcs.map(n => `<span class="inline-npc" style="margin-right:10px;" onclick="GameUI.openNpcDetail('${n.id}')">${esc(n.name)}（${esc(OCCUPATION_CATALOG[n.occId]?.name.split("／")[0] || "名士")}）</span>`).join("") || "暫無"}</div>
      </div>
    `;
  }

  function selectMapPref(pid) { uiState.mapSelectedPrefId = pid; renderActiveModal(); }

  function renderGazetteBody(st) {
    const g = st.gazette; if (!g) return "";
    const era = GameEngine.getDynastyEra();
    const curEdict = GameEngine.getImperialEdict(st);
    return `
      <div class="cg-banner"><img src="${CG_BANNERS.edict_gate}" alt="九州邸報"><div class="cg-caption"><span>${g.issue}</span><span>五季亂世政局與天子現行詔書</span></div></div>
      <div class="sub-card" style="margin-bottom:12px; border-color:rgba(124,198,235,0.45); background:rgba(16,24,36,0.84);">
        <h4>【五季政局對民生與家業之實質影響 · ${esc(era.name)}】</h4>
        <p style="margin:0; color:var(--cyan);">${esc(g.eraNotice || `${era.name}（${era.subtitle}）— ${era.effectText}`)}</p>
        <p style="margin:6px 0 0; font-size:13.5px; color:var(--gold-bright);"><strong>現行天子詔書：${esc(curEdict.name)}</strong> — ${esc(curEdict.desc)}</p>
        <p style="margin:4px 0 0; font-size:13px; color:var(--text-sub);">${esc(era.desc)}</p>
      </div>
      <div class="grid-2">
        <div class="sub-card"><h4>【朝野頭條】</h4><p style="color:var(--text-main);">${esc(g.headline)}</p></div>
        <div class="sub-card"><h4>【商路行市情報】</h4><p style="color:var(--jade);">${esc(g.marketTip)}</p><button class="btn btn-sm btn-primary" onclick="GameUI.openModal('industry', 2)">立即前往行市套利</button></div>
        <div class="sub-card"><h4>【名流雅集線索】</h4><p>${esc(g.socialLead)}</p>${g.socialNpcId && !g.claimedIntro ? `<button class="btn btn-sm btn-plum" onclick="GameUI.claimGazetteIntro()">遣使遞帖拜會 (35兩 · 結識並好感 +8)</button>` : `<span class="pill pill-jade">本月已遞帖</span>`}</div>
        <div class="sub-card"><h4>【刊登世家善舉】</h4><p>花費 100 兩於邸報刊登${esc(st.clanName)}賑災修橋善舉，令九州世家傳頌清譽。</p><button class="btn btn-sm btn-gold" ${g.claimedAd ? "disabled" : ""} onclick="GameUI.claimGazetteAd()">${g.claimedAd ? "本月已刊登" : "出資刊報 (100兩 · 聲望 +45 · 清譽 +4)"}</button></div>
      </div>
    `;
  }

  function claimGazetteIntro() {
    const st = GameEngine.getState(); const g = st.gazette;
    if (!g || g.claimedIntro) return;
    if (st.resources.silver < 35) return showToast({ kind: "crimson", title: "銀兩不足", body: "遣使遞帖拜會需 35 兩白銀。" });
    const npc = st.npcs.find(n => n.id === g.socialNpcId && n.alive);
    if (!npc) return showToast({ kind: "gold", title: "故人已逝", body: "本期邸報提及之名士已辭世，請待下月新刊。" });
    if (npc.clanId === "clan_bandit" && !st.revenge.resolved) return showToast({ kind: "crimson", title: "匪類不可遞帖", body: "此人乃黑風寨悍匪，未雪血仇前不可遣使遞帖拜會。" });
    st.resources.silver -= 35; g.claimedIntro = true;
    npc.met = true;
    if (st.npcs.filter(x => x.followed && x.alive).length < st.settings.followCap) npc.followed = true;
    if (npc.relation === "陌生") npc.relation = "初識";
    npc.affinity = Math.min(100, npc.affinity + 8);
    GameEngine.addLog("romance", `【邸報結緣】循《九州邸報》消息遣使遞帖拜會 ${npc.name}，成功結識並增好感 +8！`, [npc.name]);
    showToast({ kind: "plum", title: `結識 ${npc.name}`, body: "已結識並增好感 +8！" });
    renderDashboard(); renderActiveModal();
  }

  function claimGazetteAd() {
    const st = GameEngine.getState(); const g = st.gazette;
    if (!g || g.claimedAd) return;
    if (st.resources.silver < 100) return showToast({ kind: "crimson", title: "銀兩不足", body: "出資刊登世家善舉需 100 兩白銀。" });
    st.resources.silver -= 100; g.claimedAd = true; st.resources.reputation += 45;
    st.player.gauges.cleanRep = Math.min(100, (st.player.gauges.cleanRep || 0) + 4);
    GameEngine.addLog("player", `【邸報揚名】出資百兩刊登賑濟善舉，${st.clanName}聲望 +45、清譽 +4！`);
    showToast({ kind: "gold", title: "善舉登報揚名", body: "家族聲望 +45 · 清譽 +4！" });
    renderDashboard(); renderActiveModal();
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
                  return `
                    <div class="sub-card" style="margin:0;">
                      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px; flex-wrap:wrap;">
                        <h4 style="font-size:14.5px; margin:0;">${esc(t.name)}</h4>
                        <span class="pill ${tierCls}">實算綜評 ${sc} · ${tierTag}</span>
                      </div>
                      <p style="font-size:12.5px; margin:0 0 8px;">${esc(t.desc)}</p>
                      <button class="btn btn-sm btn-gold" ${tourDone ? "disabled" : ""} onclick="GameEngine.enterGrandTournament('${t.id}')">${tourDone ? "本年已赴盛會" : `整裝赴會 (${t.cost}兩 · ${t.stamina}體力)`}</button>
                    </div>
                  `;
                }).join("")}
              </div>
            </div>
          `;
        })()}
        <p style="color:var(--text-sub); margin-top:0;">亂世門閥非獨善可存！每月可向各家遣使修好（80兩）、締結商盟分紅（需關係30 · 10體力）、歃血守望盟約（需關係50 · 150兩）、遣使聯訪借糧結識族中俊彥（需關係35 · 10體力），或憑計謀≥45 發動輿論打壓（有反噬風險且關係過低將斷盟）！</p>
        <div class="choice-stack">${allClans.map((c, i) => `
          <div class="sub-card" style="${c.isPlayer ? "border-color:var(--gold-bright); background:rgba(229,193,123,0.08);" : (c.bloodPact ? "border-color:rgba(79,168,130,0.55); background:rgba(46,134,98,0.08);" : "")}">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div><strong>第 ${i + 1} 名 · ${esc(c.name)}</strong> <span class="pill pill-gold">${esc(c.tier)}</span>${c.isPlayer && st.isRoyalKin ? ' <span class="pill pill-plum">御封皇親</span>' : ""}${c.id === "clan_crown" && st.isRoyalKin ? ' <span class="pill pill-plum">皇親宗室</span>' : ""}${c.bloodPact ? ' <span class="pill pill-gold">歃血盟約</span>' : ""}${c.allied ? ' <span class="pill pill-jade">商盟</span>' : ""}${(st.tradeContracts || []).some(ct => ct.clanId === c.id) ? ' <span class="pill pill-cyan">特產長約</span>' : ""}${c.specialty ? ` <span class="pill">${esc(c.specialty)}</span>` : ""}</div>
              <div style="font-size:14px; color:var(--text-sub);">威勢 <strong style="color:var(--gold-bright);">${c.power}</strong>${c.isPlayer ? "" : ` · 關係 <strong style="color:${c.relation >= 30 ? "var(--jade)" : (c.relation < 0 ? "var(--crimson)" : "var(--text-main)")};">${c.relation}</strong>`}</div>
            </div>
            ${!c.isPlayer ? `
              <div style="display:flex; gap:7px; flex-wrap:wrap; margin-top:8px;">
                <button class="btn btn-sm btn-primary" ${c.diploUsedThisMonth || (c.id === "clan_bandit" && !st.revenge.resolved) ? "disabled" : ""} onclick="GameEngine.clanDiplomacy('${c.id}','gift')">${(c.id === "clan_bandit" && !st.revenge.resolved) ? "血仇大敵不可修好" : (c.diploUsedThisMonth ? "本月已交涉" : `遣使修好 (80兩 · 關係+${(st.clanHeirlooms || []).includes("hl_jade_seal") ? 22 : 18})`)}</button>
                <button class="btn btn-sm btn-jade" ${c.diploUsedThisMonth || c.relation < 30 || (c.id === "clan_bandit" && !st.revenge.resolved) ? "disabled" : ""} onclick="GameEngine.clanDiplomacy('${c.id}','trade')">${c.allied ? "商盟續紅 (-10體力)" : "締結商盟 (-10體力 · 關係30)"}</button>
                <button class="btn btn-sm btn-gold" ${c.diploUsedThisMonth || c.bloodPact || c.relation < 50 || (c.id === "clan_bandit" && !st.revenge.resolved) ? "disabled" : ""} onclick="GameEngine.clanDiplomacy('${c.id}','pact')">${c.bloodPact ? "已締歃血盟約" : "歃血會盟 (150兩 · 關係50)"}</button>
                <button class="btn btn-sm btn-plum" ${c.diploUsedThisMonth || c.relation < 35 || (c.id === "clan_bandit" && !st.revenge.resolved) ? "disabled" : ""} onclick="GameEngine.clanDiplomacy('${c.id}','envoy')">聯訪借糧結交 (-10體力 · 關係35)</button>
                <button class="btn btn-sm btn-crimson" ${c.diploUsedThisMonth || st.player.stats.sch < 45 ? "disabled" : ""} onclick="GameEngine.clanDiplomacy('${c.id}','smear')">輿論打壓 (-15體力 · 削威勢)</button>
              </div>
            ` : ""}
          </div>
        `).join("")}</div>
      `;
    }
    const key = tab === 1 ? "rank" : (tab === 2 ? "cha" : "lit");
    const list = st.npcs.filter(n => n.alive).slice().sort((a, b) => key === "rank" ? b.rank - a.rank : (key === "cha" ? b.stats.cha - a.stats.cha : (b.stats.lit + b.stats.mar) - (a.stats.lit + a.stats.mar))).slice(0, 20);
    return `<div class="grid-2">${list.map((n, i) => `<div class="sub-card" style="display:flex; justify-content:space-between; align-items:center;"><div><span style="color:var(--gold); font-weight:700; margin-right:8px;">#${i + 1}</span><span class="inline-npc" onclick="GameUI.openNpcDetail('${n.id}')">${esc(n.name)}</span> <span class="pill pill-cyan">${esc(OCCUPATION_CATALOG[n.occId]?.name.split("／")[0] || "")}</span></div><div style="font-size:14px; color:var(--text-sub);">${key === "rank" ? OFFICIAL_RANKS[n.rank]?.title : (key === "cha" ? `魅力 ${n.stats.cha}` : `文 ${n.stats.lit} / 武 ${n.stats.mar}`)}</div></div>`).join("")}</div>`;
  }

  function renderChronicleTab(st, tab) {
    const selStyle = "background:rgba(8,11,18,0.88); border:1px solid var(--border-gold); color:var(--text-main); padding:7px 9px; border-radius:7px; font-size:14px;";
    if (tab === 0) {
      if (!st.memories.length) return `<div class="sub-card"><p>尚無紅塵溫存記憶，與心儀之人於暖閣纏綿後將完整收錄於此，並可一鍵匯出為古風章回小說！</p></div>`;
      const q = (uiState.chronicleMemSearch || "").trim();
      const filteredMem = st.memories.filter(m => {
        if (uiState.chroniclePregOnly && !m.conceived) return false;
        if (!q) return true;
        return (m.title || "").includes(q) || (m.dateStr || "").includes(q) || (m.paragraphs || []).some(pg => pg.includes(q));
      });
      return `
        <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center; margin-bottom:14px; padding:10px 12px; border-radius:9px; background:rgba(16,18,28,0.82); border:1px solid rgba(229,193,123,0.3);">
          <input id="chr-mem-search" type="text" placeholder="搜尋對象姓名、章題或關鍵詞……" value="${esc(uiState.chronicleMemSearch)}" style="${selStyle} flex:1; min-width:200px;">
          <label style="display:flex; align-items:center; gap:6px; cursor:pointer; font-size:14px; color:var(--plum);"><input id="chr-mem-preg" type="checkbox" ${uiState.chroniclePregOnly ? "checked" : ""}><span>僅看喜結珠胎</span></label>
          <span class="pill pill-gold">符合 ${filteredMem.length} / ${st.memories.length} 篇</span>
        </div>
        ${filteredMem.length
          ? `<div class="choice-stack">${filteredMem.map(m => `<div class="sub-card"><h4>${esc(m.dateStr)} · ${esc(m.title)} ${m.conceived ? '<span class="pill pill-plum">喜結珠胎</span>' : ""}</h4><div class="story-prose">${m.paragraphs.map(pg => `<p>${esc(pg)}</p>`).join("")}</div></div>`).join("")}</div>`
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
      return `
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
          : `<div class="sub-card"><p>${achFilter === "todo" ? "恭喜！全數八十項世家成就皆已圓滿達成！" : "目前尚未達成任何成就，請於亂世中步步經營開創門閥傳奇！"}</p></div>`}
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

  function updateSetting(k, v) { const st = GameEngine.getState(); st.settings[k] = v; applyThemeAndSettings(st); renderDashboard(); renderActiveModal(); }

  function renderWorkModalBody(st) {
    const p = st.player;
    const era = GameEngine.getDynastyEra();
    const wageMult = GameEngine.getWorkWageMultiplier();
    const statLabels = { lit: "文才", mar: "武藝", com: "商才", art: "藝才", sch: "計謀", cha: "魅力" };
    return `
      <div class="cg-banner"><img src="${CG_BANNERS.market}" alt="亂世打工"><div class="cg-caption"><span>${esc(era.name)} · 市井百業零本錢謀生</span><span>當前體力 ${Math.round(p.stamina)}/100 · 現銀 ${Math.floor(st.resources.silver)} 兩 · 存糧 ${Math.floor(st.resources.grain)} 擔</span></div></div>
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px; font-size:14.5px; color:var(--text-sub);">
        <span>身無分文起步，可任擇下列八處工坊消耗體力掙銀與粗糧（36% 結識行當名士），亦可隨時上街體驗古風市井奇遇！${wageMult > 1 ? `（底蘊工錢加成 ×${wageMult.toFixed(1)}）` : ""}</span>
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
          <button class="btn btn-sm btn-gold" ${p.stamina < 10 ? "disabled" : ""} onclick="GameUI.closeModal(); GameEngine.strollMarket();">市井閒逛 · 街巷奇遇 (-10體力 · 14種市井事件)</button>
          <span class="pill pill-gold">累計做工 ${st.workCountTotal || 0} 次</span>
        </div>
      </div>
      ${p.pregnancy ? `<div style="padding:10px 14px; border-radius:9px; background:rgba(185,68,118,0.2); border:1px solid var(--plum); color:#ffe0ed; margin-bottom:12px; font-size:14px;"><strong>孕期勞作提醒：</strong>你正懷有身孕，建議選擇書肆抄經、藥鋪碾藥、松竹館伴奏或幕府書吏等輕活；若強行前往碼頭扛包或鏢局走鏢將損及胎象 -8！</div>` : ""}
      <div class="grid-2">
        ${WORK_GIGS.map(g => {
          const statVal = p.stats[g.stat] || 35;
          const secVal = p.stats[g.secStat] || 35;
          const estPay = Math.round((g.basePay + statVal * 0.42 + secVal * 0.22) * wageMult);
          const lockedLit = g.reqLit && p.stats.lit < g.reqLit && p.examRank < 1;
          const lowStam = p.stamina < g.stamina;
          return `
            <div class="sub-card" style="${g.id === "gig_music_hall" ? "border-color:rgba(185,68,118,0.45);" : (g.risk > 0 ? "border-color:rgba(210,85,95,0.45);" : "")}">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:6px;">
                <h4 style="margin:0;">${esc(g.name)}</h4>
                <span class="pill pill-cyan">${esc(g.place)}</span>
              </div>
              <p style="margin:0 0 8px;">${esc(g.desc)}</p>
              <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
                <span class="pill pill-gold">預估工錢 ~${estPay} 兩</span>
                ${g.grainReward > 0 ? `<span class="pill pill-jade">附粗糧 +${g.grainReward} 擔</span>` : ""}
                <span class="pill">耗體力 ${g.stamina}</span>
                <span class="pill">主看 ${statLabels[g.stat] || g.stat}</span>
                ${g.heavyForPregnant ? `<span class="pill pill-crimson">孕期忌重勞</span>` : ""}
                ${g.risk > 0 ? `<span class="pill pill-crimson">亂世遇匪風險</span>` : ""}
              </div>
              <button class="btn btn-sm ${lockedLit || lowStam ? "" : "btn-primary"}" ${lockedLit || lowStam ? "disabled" : ""} onclick="GameEngine.doWorkGig('${g.id}')">${lockedLit ? `需文才 ${g.reqLit} 或秀才` : (lowStam ? `體力不足 (需 ${g.stamina})` : `立即上工 (-${g.stamina}體力)`)}</button>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  function renderOverviewBody(st) {
    const facObj = COURT_FACTIONS.find(f => f.id === (st.courtFaction || "fac_none")) || COURT_FACTIONS[0];
    const discGrad = (st.graduatedLitDisciples || 0) + (st.graduatedMarDisciples || 0);
    const tiles = [
      { m: "work", t: "亂世市井打工 (8處)", d: `身無分文謀生掙銀領糧 · 累計上工 ${st.workCountTotal || 0} 次` },
      { m: "clan", t: "宗族與異瞳子嗣", d: `第 ${st.generation} 代 · 子嗣 ${st.children.filter(c => c.alive).length} 人 · 傳家寶 ${(st.clanHeirlooms || []).length}/4 · 門生出師 ${discGrad} 人` },
      { m: "mansion", t: "祖宅塢堡與門客", d: `正房 Lv.${st.mansion.main_hall} · 圍牆 Lv.${st.mansion.gate_wall} · 僕 ${st.servants || 0} · 衛 ${st.guards || 0}` },
      { m: "industry", t: "農莊商鋪與商隊", d: `商鋪 ${st.shops.length} 間 · 農莊 ${st.farms.length} 座 · 跨郡商隊凱旋 ${st.caravansCompleted || 0} 次` },
      { m: "career", t: "科舉仕途與派系", d: `${OFFICIAL_RANKS[st.player.officialRank].title} · ${facObj.name.split(" · ")[0]} · 庶務待辦 ${st.monthlyTasks.filter(x => !x.done).length} 項` },
      { m: "military", t: "軍政封地與勤王", d: `${NOBILITY_TITLES[st.player.nobilityRank].title} · 私兵 ${st.fief.troops} 人 · 封邑 ${Object.values(st.fief.buildings || {}).reduce((a, v) => a + (v || 0), 0)}/12 級` },
      { m: "people", t: `九州百業人物 (${NPC_PORTRAIT_CATALOG.length}畫)`, d: `十六種職業 · 金蘭 ${st.npcs.filter(n => n.alive && n.isSwornBrother).length}/3 · 已結識 ${st.npcs.filter(n => n.met && n.alive).length} 人` },
      { m: "items", t: "行囊坊市與古玩", d: `紅塵秘器 ${st.inventory.relics.length}/12 · 古玩珍藏 ${(st.clanAntiques || []).length}/${CLAN_ANTIQUES.length} 件` },
      { m: "letters", t: "飛鴿傳書", d: `未回覆信件 ${st.letters.filter(l => !l.replied).length} 封` },
      { m: "map", t: "九州輿圖與別院", d: `已收復 ${st.prefectures.filter(p => p.pacified).length}/13 郡 · 外郡別院 ${(st.clanBranches || []).length}/4 處` },
      { m: "chronicle", t: "紀事電子書", d: `紅塵記憶 ${st.memories.length} 篇 · 成就 ${st.achievements.length}/${ACHIEVEMENTS.length}` }
    ];
    return `<div class="grid-3">${tiles.map(x => `<div class="sub-card" style="cursor:pointer;" onclick="GameUI.openModal('${x.m}', 0)"><h4>${x.t}</h4><p>${x.d}</p></div>`).join("")}</div>`;
  }

  function renderDuelBody(st) {
    const d = st.activeDuel; if (!d) return "";
    const labels = d.mode === "debate" ? { attack: "銳辭直諫", scheme: "縱橫設局", defend: "援禮固守" } : { attack: "凌厲攻勢", scheme: "奇謀誘敵", defend: "穩守固陣" };
    const counters = { attack: "defend", scheme: "attack", defend: "scheme" };
    const recommended = counters[d.enemyIntent];
    const helpers = st.npcs.filter(n => n.alive && n.affinity >= 45 && n.followed && n.id !== d.npcId);
    return `
      <div class="duel-arena">
        <div><div style="color:var(--gold-bright); font-weight:700; font-size:17px;">${esc(st.player.name)}</div><div style="font-size:14px; color:var(--text-sub);">戰力 ${d.playerPower} · 已勝 ${d.playerScore} 局</div></div>
        <div style="text-align:center;"><div class="pill pill-gold">第 ${d.round} / ${d.maxRounds} 回合</div><div style="font-size:13.5px; color:var(--crimson); margin-top:5px;">敵方蓄勢意圖：${labels[d.enemyIntent]}</div></div>
        <div style="text-align:right;"><div style="color:var(--crimson); font-weight:700; font-size:17px;">${esc(d.enemyName)}</div><div style="font-size:14px; color:var(--text-sub);">戰力 ${d.enemyPower} · 已勝 ${d.enemyScore} 局</div></div>
      </div>
      <div style="margin-bottom:12px; display:flex; gap:10px; align-items:center; flex-wrap:wrap; font-size:14.5px;">
        <span>助陣親友／伴侶：</span>
        <select onchange="GameEngine.getState().activeDuel.assistNpcId=this.value; GameUI.renderActiveModal();" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:6px 10px; border-radius:7px; font-size:14.5px;"><option value="">獨自迎戰</option>${helpers.map(h => { const isSoul = !h.marriedToChildId && !h.isPriorGenElder && h.relation !== "先代長輩" && h.affinity >= 85 && (h.synergy || 0) >= 50; const tag = h.isSwornBrother ? " · 金蘭同袍+20%" : (isSoul ? " · 靈魂知己+20%" : ""); return `<option value="${h.id}" ${d.assistNpcId === h.id ? "selected" : ""}>${esc(h.name)}（好感 ${h.affinity}${tag}）</option>`; }).join("")}</select>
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
      const lines = [
        `《${st.clanName}百年世家傳記》`,
        `現任家主：${st.player.name}（第${st.generation}代 · ${st.player.role}）｜朝堂立場：${facObj.name}｜成就：${(st.achievements || []).length}/${ACHIEVEMENTS.length}`,
        "", "=== 宗祠歷代家主與鎮族基業 ===", ...pastLines,
        `鎮族家學典籍：${classicsStr}`, `宗祠傳家重器：${heirloomsStr}`, `朝廷勅賜御匾：${plaquesStr}`,
        `傳世古玩書畫：${antiquesStr}`, `九州外郡別院：${branchesStr}`, `爵位封邑基業：${fiefStr}`,
        `出師門生故吏：文生 ${st.graduatedLitDisciples || 0} 人 · 武徒 ${st.graduatedMarDisciples || 0} 人 ｜ 盛會奪魁：${st.tournamentsWon || 0} 次 ｜ 秘坊名品：${st.craftsProduced || 0} 批`,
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

  return {
    init, openModal, closeModal, openLightbox, openNpcDetail, openIntimacyModal,
    pickEventChoice, setIntimacyField, resetIntimacyResult, confirmIntimacy, triggerMonthlyRoom, setMonthlyRoomRole,
    selectMapPref, claimGazetteIntro, claimGazetteAd, spendLegacy, updateSetting,
    stepDuel, autoResolveDuel, triggerCustomPortrait,
    downloadSaveJson, importIngameJson, downloadNovel, returnToTitle, renderActiveModal
  };
})();

window.addEventListener("DOMContentLoaded", () => GameUI.init());
