// UI Controller: renders creation screen (4 heterochromatic beauty protagonists, random skills/gifts/flaws,
// random home prefecture), spacious large-font 3-column dashboard, zero-initial-acquaintance flow,
// 5 heterochromatic child growth portraits, 50 multi-hairstyle/temperament NPC portraits,
// 16 interactive occupations, SVG Nine Provinces map, genealogy tree, duel, intimacy chamber, and exports.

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
    customPortraitTarget: null,
    intimacyConfig: {
      npcId: null,
      playerActsAs: "攻",
      sceneKey: "chamber",
      relicId: "",
      useAphrodisiac: false,
      useFertility: false,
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

    if (npc.occId === "occ_peddler") {
      buttons = `
        <button class="btn btn-sm btn-jade" onclick="GameEngine.performOccupationAction('${id}','peddler_buy_gift')">平價買艾草香囊 (28兩 · 省14兩)</button>
        <button class="btn btn-sm btn-primary" onclick="GameEngine.performOccupationAction('${id}','peddler_buy_med')">平價買金瘡玉露膏 (50兩 · 省25兩)</button>
      `;
    } else if (npc.occId === "occ_pawnbroker") {
      buttons = `
        <button class="btn btn-sm btn-gold" ${npc.occUsedThisMonth ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','pawn_emergency')">${npc.occUsedThisMonth ? "本月已典當" : "典當救急換現 (+260兩 · 聲望-8)"}</button>
        <button class="btn btn-sm btn-primary" onclick="GameEngine.performOccupationAction('${id}','pawn_treasure')">淘購落魄世家流當珍寶 (160兩)</button>
      `;
    } else if (npc.occId === "occ_broker") {
      const caps = GameEngine.getMansionCaps();
      buttons = `
        <button class="btn btn-sm btn-jade" ${(st.servants || 0) >= caps.maxServants ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','broker_hire_servant')">僱傭男僕 (120兩 · ${st.servants || 0}/${caps.maxServants})</button>
        <button class="btn btn-sm btn-primary" ${(st.guards || 0) >= caps.maxGuards ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','broker_hire_guard')">僱傭府邸護院 (160兩 · ${st.guards || 0}/${caps.maxGuards})</button>
      `;
    } else if (npc.occId === "occ_graincloth") {
      buttons = `
        <button class="btn btn-sm btn-jade" onclick="GameEngine.performOccupationAction('${id}','grain_wholesale')">批發價囤米糧 (70兩 → 糧草 +55)</button>
        <button class="btn btn-sm btn-primary" onclick="GameEngine.performOccupationAction('${id}','grain_tip')">打聽下月行市漲跌 (40兩 · 商才 +2)</button>
      `;
    } else if (npc.occId === "occ_storyteller") {
      buttons = `
        <button class="btn btn-sm btn-primary" onclick="GameEngine.performOccupationAction('${id}','story_gossip')">打賞茶資探秘辛與血仇線索 (35兩)</button>
      `;
    } else if (npc.occId === "occ_matchmaker") {
      buttons = `
        <button class="btn btn-sm btn-plum" onclick="GameEngine.performOccupationAction('${id}','match_list')">索取高門適婚名流名冊 (45兩 · 結識2人)</button>
        <button class="btn btn-sm btn-primary" onclick="GameEngine.performOccupationAction('${id}','match_discount')">託媒牽線說合 (80兩 · 下次提親減門檻且七折${st.matchmakerDiscount ? " · 已啟用" : ""})</button>
      `;
    } else if (npc.occId === "occ_beggar") {
      buttons = `
        <button class="btn btn-sm btn-jade" onclick="GameEngine.performOccupationAction('${id}','beggar_alms')">施捨碎銀濟貧 (25兩 · 得情報/藏寶碎片/高人奇遇)</button>
        <button class="btn btn-sm btn-primary" ${(st.treasureFragments || 0) < 3 ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','beggar_dig')">尋幽掘寶 (殘片 ${st.treasureFragments || 0}/3)</button>
      `;
    } else if (npc.occId === "occ_healer") {
      const detoxCost = npc.prefId === st.currentPrefId ? 36 : 50;
      buttons = `
        <button class="btn btn-sm btn-jade" onclick="GameEngine.performOccupationAction('${id}','healer_cure')">把脈施針調理安胎 (60兩 · 健康全滿)</button>
        <button class="btn btn-sm btn-plum" onclick="GameEngine.performOccupationAction('${id}','healer_fertility')">特價求購麒麟送子湯 (190兩 · 受孕+25%)</button>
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
      buttons = `
        <button class="btn btn-sm btn-primary" onclick="GameEngine.performOccupationAction('${id}','gamble_small')">小押一局 (100兩 · 贏得220兩)</button>
        <button class="btn btn-sm btn-crimson" onclick="GameEngine.performOccupationAction('${id}','gamble_big')">豪擲千金 (300兩 · 贏得660兩 · 賭癮 ${st.gambleAddiction || 0}%)</button>
      `;
    } else if (npc.occId === "occ_courtesan") {
      buttons = `
        <button class="btn btn-sm btn-plum" onclick="GameEngine.performOccupationAction('${id}','courtesan_music')">松竹館包場點曲 (90兩 · 好感+14 · 結識權貴)</button>
        ${!npc.isSpouse && !npc.isSideConsort ? `<button class="btn btn-sm btn-primary" onclick="GameEngine.performOccupationAction('${id}','courtesan_redeem')">千金贖身迎入府 (好感55 · 380兩)</button>` : ""}
      `;
    } else if (npc.occId === "occ_thug") {
      buttons = `
        <button class="btn btn-sm btn-crimson" ${npc.occUsedThisMonth ? "disabled" : ""} onclick="GameEngine.performOccupationAction('${id}','thug_intimidate')">${npc.occUsedThisMonth ? "本月已震懾此地痞" : "武力震懾街頭地痞 (-12體力 · 贏聲望銀兩線索)"}</button>
        <button class="btn btn-sm btn-gold" onclick="GameEngine.performOccupationAction('${id}','thug_bribe')">暗中收買山賊眼線 (70兩 · 必得線索+1)</button>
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
          <div class="gauge-chip"><span>清譽</span><b>${Math.round(p.gauges.cleanRep)}</b></div>
          <div class="gauge-chip"><span>權勢</span><b>${Math.round(p.gauges.influence)}</b></div>
          <div class="gauge-chip"><span>艷名</span><b>${Math.round(p.gauges.allure)}</b></div>
          <div class="gauge-chip"><span>風水</span><b style="color:var(--gold)">Lv.${st.fengshui || 0}</b></div>
          <div class="gauge-chip"><span>傷病</span><b style="color:${p.gauges.injury > 0 ? "var(--crimson)" : ""}">${Math.round(p.gauges.injury)}</b></div>
          <div class="gauge-chip"><span>僕/衛</span><b>${st.servants || 0}/${st.guards || 0}</b></div>
          <div class="gauge-chip"><span>情動</span><b style="color:var(--plum)">${Math.round(p.gauges.lust)}</b></div>
          <div class="gauge-chip"><span>和睦</span><b>${Math.round(p.gauges.harmony)}</b></div>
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
        <div style="font-size:13.5px; color:var(--text-sub); margin-bottom:7px;">
          本年大勢：<strong style="color:var(--gold-bright);">${esc(trend.name)}</strong>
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

    $("npc-feed").innerHTML = list.map(n => {
      const occ = OCCUPATION_CATALOG[n.occId] || OCCUPATION_CATALOG.occ_noble;
      const pref = st.prefectures.find(pr => pr.id === n.prefId);
      const isBonding = st.currentAction.type === "bond" && st.currentAction.targetNpcId === n.id;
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
            ${!(n.marriedToChildId || n.isPriorGenElder || n.relation === "先代長輩")
              ? `<button class="btn btn-sm ${isBonding ? "active" : ""}" onclick="GameEngine.setPersonalAction('bond', '${n.id}')">${isBonding ? "相處中" : "增進感情"}</button>
                 <button class="btn btn-sm btn-plum" onclick="GameUI.openIntimacyModal('${n.id}')">歡好纏綿</button>`
              : `<span class="pill">尊禮守序</span>`}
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
    uiState.intimacyConfig = {
      npcId,
      playerActsAs: st.player.role === "攻" ? "攻" : (st.player.role === "受" ? "受" : (npc.role === "攻" ? "受" : "攻")),
      sceneKey: npc.isSpouse ? "wedding" : ((st.mansion.warm_spring || 0) >= 1 ? "spring" : "chamber"),
      relicId: st.inventory.relics[0] || "",
      useAphrodisiac: false,
      useFertility: false,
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
    if (!GameEngine.getState().pendingEvent) { uiState.activeModal = null; $("modal-backdrop").classList.add("hidden"); }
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
    else if (m === "industry") { $("modal-title").textContent = "家族產業 · 農莊商鋪與行市"; setTabs(["城中商鋪與民居", "郊外農莊田產", "九州貨殖行市"]); bodyEl.innerHTML = renderIndustryTab(st, uiState.activeTab); }
    else if (m === "career") { $("modal-title").textContent = "科舉仕途與朝堂政務"; setTabs(["科舉功名試場", "本月衙門庶務", "十二階官職與郡政令"]); bodyEl.innerHTML = renderCareerTab(st, uiState.activeTab); }
    else if (m === "military") { $("modal-title").textContent = "軍政封地 · 平叛剿匪"; setTabs(["十三郡平叛與黑風寨", "爵位封地與私兵"]); bodyEl.innerHTML = renderMilitaryTab(st, uiState.activeTab); }
    else if (m === "items") { $("modal-title").textContent = "行囊庫房與九州坊市"; setTabs(["行囊庫房", "坊市採買", "紅塵秘閣 (12)", "商隊貨物"]); bodyEl.innerHTML = renderItemsTab(st, uiState.activeTab); }
    else if (m === "people") { $("modal-title").textContent = `九州百業人物志（共 ${st.npcs.filter(n => n.alive).length} 位名流男兒 · ${NPC_PORTRAIT_CATALOG.length} 款立繪）`; setTabs([]); bodyEl.innerHTML = renderPeopleDirectory(st); bindPeopleFilters(); }
    else if (m === "npc_detail") { const npc = st.npcs.find(n => n.id === uiState.inspectNpcId); if (!npc) { closeModal(); return; } $("modal-title").textContent = `人物詳情 · ${npc.name}`; setTabs([]); bodyEl.innerHTML = renderNpcDetailBody(st, npc); }
    else if (m === "hero_detail") { $("modal-title").textContent = `家主詳情 · ${st.player.name}`; setTabs([]); bodyEl.innerHTML = renderHeroDetailBody(st); }
    else if (m === "intimacy") { $("modal-box").className = "modal-box modal-narrow"; const npc = st.npcs.find(n => n.id === uiState.intimacyConfig.npcId); $("modal-title").textContent = npc ? `紅燭暖閣 · 與 ${npc.name} 歡好纏綿` : "紅燭暖閣"; setTabs([]); bodyEl.innerHTML = renderIntimacyModalBody(st, npc); }
    else if (m === "letters") { $("modal-title").textContent = "飛鴿傳書 · 往來帖箋"; setTabs([]); bodyEl.innerHTML = renderLettersBody(st); }
    else if (m === "map") { $("modal-title").textContent = "五季九州十三郡輿圖"; setTabs([]); bodyEl.innerHTML = renderMapBody(st); }
    else if (m === "gazette") { $("modal-title").textContent = `《九州邸報》· ${st.gazette?.issue || ""}`; setTabs([]); bodyEl.innerHTML = renderGazetteBody(st); }
    else if (m === "rankings") { $("modal-title").textContent = "九州群英榜單"; setTabs(["天下世家榜", "朝堂名臣榜", "絕代風華榜", "文武英才榜"]); bodyEl.innerHTML = renderRankingsTab(st, uiState.activeTab); }
    else if (m === "chronicle") { $("modal-title").textContent = "世家紀事冊 · 傳記匯出與輪迴底蘊"; setTabs(["紅塵溫存記憶", "全部世家履歷", "成就與結局圖鑑", "輪迴底蘊與電子書"]); bodyEl.innerHTML = renderChronicleTab(st, uiState.activeTab); }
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
      const fest = SEASONAL_FESTIVALS[st.date.month];
      const festDone = fest && st.festivalDoneMonth === (st.date.year * 100 + st.date.month);
      return `
        <div class="cg-banner"><img src="${CG_BANNERS.court}" alt="宗族殿堂"><div class="cg-caption"><span>${esc(st.clanName)} · 第 ${tier.rank}/9 階「${tier.title}」</span><span>聲望 ${Math.floor(st.resources.reputation)}${nextTier ? ` / ${nextTier.repReq}` : "（已登絕頂）"}</span></div></div>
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
            <p style="color:var(--gold-bright);"><strong>第 ${st.date.year} 年大勢：${esc(trend.name)}</strong> — ${esc(trend.desc)}</p>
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
            <div style="display:flex; gap:7px; flex-wrap:wrap;">
              <button class="btn btn-sm btn-primary" ${st.resources.silver < 100 ? "disabled" : ""} onclick="GameEngine.depositTreasury(100)">存入 100</button>
              <button class="btn btn-sm btn-primary" ${st.resources.silver < 500 ? "disabled" : ""} onclick="GameEngine.depositTreasury(500)">存入 500</button>
              <button class="btn btn-sm btn-jade" ${(st.clanTreasury || 0) < 100 ? "disabled" : ""} onclick="GameEngine.withdrawTreasury(100)">支取 100</button>
              <button class="btn btn-sm btn-jade" ${(st.clanTreasury || 0) < 1 ? "disabled" : ""} onclick="GameEngine.withdrawTreasury(${Math.floor(st.clanTreasury || 0)})">全額支取</button>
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
        <h4 style="color:var(--gold); margin:0 0 10px; font-size:16.5px;">祖祠開山家訓（擇一立碑，世代永享加成）</h4>
        <div class="grid-3" style="margin-bottom:18px;">
          ${CLAN_DOCTRINES.map(d => `<div class="sub-card" style="${st.doctrineId === d.id ? "border-color:var(--gold-bright); background:rgba(229,193,123,0.12);" : ""}"><h4>${d.name} ${st.doctrineId === d.id ? '<span class="pill pill-gold">已立碑</span>' : ""}</h4><p>${d.desc}</p>${!st.doctrineId ? `<button class="btn btn-sm btn-primary" onclick="GameEngine.setClanDoctrine('${d.id}')">刻碑立訓</button>` : ""}</div>`).join("")}
        </div>
        <h4 style="color:var(--gold); margin:0 0 10px; font-size:16.5px;">世家藏書閣 · 鎮族家學典籍（家主對應才學達 80 可著書立說，世代永傳）</h4>
        <div class="grid-3">
          ${CLAN_CLASSICS.map(cl => {
            const done = (st.clanClassics || []).find(x => x.id === cl.id);
            const curVal = st.player.stats[cl.stat] || 0;
            return `<div class="sub-card" style="${done ? "border-color:var(--jade); background:rgba(79,168,130,0.12);" : ""}"><h4>${cl.name} ${done ? '<span class="pill pill-jade">永鎮藏書閣</span>' : `<span class="pill">需${cl.statLabel}≥80</span>`}</h4><p>${cl.desc}</p>${done ? `<p style="font-size:13px; color:var(--gold-bright); margin:0;">第 ${done.authorGen} 代家主「${esc(done.authorName)}」著（第 ${done.year} 年）</p>` : `<button class="btn btn-sm btn-primary" ${curVal < 80 ? "disabled" : ""} onclick="GameEngine.composeClanClassic('${cl.id}')">${curVal < 80 ? `${cl.statLabel}尚差 ${80 - curVal}` : `著書立說 (${cl.cost}兩 · 30體力)`}</button>`}</div>`;
          }).join("")}
        </div>
      `;
    }
    if (tab === 1) {
      const gens = [...new Set(st.genealogy.map(g => g.generation))].sort((a, b) => a - b);
      const p = st.player;
      const pastHeads = Array.isArray(st.pastHeads) ? st.pastHeads : [];
      return `
        <div class="sub-card" style="margin-bottom:16px; border-color:rgba(229,193,123,0.48); background:rgba(26,22,16,0.82);">
          <h4>歷代家主功績碑 · 世家堂號銘誌（第 ${st.generation} 代現任家主：${esc(p.name)}${p.epitaph ? ` · 銘誌「${esc(p.epitaph)}」` : ""}）</h4>
          <p style="margin:0 0 8px;">現任家主在位：第 ${st.reignStartYear || 1}–${st.date.year} 年 ｜ 官階：${OFFICIAL_RANKS[p.officialRank || 0]?.title} ｜ 爵位：${NOBILITY_TITLES[p.nobilityRank || 0]?.title} ｜ 族階：${tier.title} ｜ 血仇：${st.revenge.resolved ? "已雪昭告天下" : `查案 ${st.revenge.clues}/15`}</p>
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
                  <p style="margin:0; font-size:13px;">在位第 ${h.reignStart}–${h.reignEnd} 年（退位／享壽 ${h.ageAtEnd} 歲） · 官至${esc(h.officialTitle)} · ${esc(h.nobilityTitle)} · 族至「${esc(h.clanTierTitle)}」${h.revengeDone ? " · 昭雪滅門血仇" : ""}</p>
                </div>
              `).join("")}
            </div>
          ` : ""}
        </div>
        <p style="color:var(--text-sub); margin-top:0;">記載${esc(st.clanName)}自戰禍劫後餘生以降的歷代異瞳血脈與牌位。</p>
        ${gens.map(gen => {
          const members = st.genealogy.filter(g => g.generation === gen);
          return `<div class="gene-gen-row"><div class="gene-gen-title">${gen === 0 ? "第 0 代 · 罹難先祖（宗祠牌位）" : `第 ${gen} 代血脈族人`}</div><div class="grid-3">${members.map(m => `<div class="sub-card"><h4>${esc(m.name)} <span class="pill ${m.alive ? "pill-jade" : "pill-crimson"}">${m.role}</span></h4><p>${esc(m.status)}</p><p style="font-size:13.5px;">功名官職：${esc(m.officialTitle || "無")}</p>${m.fatherName ? `<p style="font-size:13.5px; color:var(--plum);">生父：${esc(m.fatherName)} · 懷胎孕育：${esc(m.carrierName)}</p>` : ""}</div>`).join("")}</div></div>`;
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
      const npcKidsSection = `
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
      return `
        ${trialCard}
        <p style="color:var(--text-sub); margin-top:0;">子嗣皆承襲雙色異瞳並隨年齡自動成長換裝（幼兒 → 小童 → 少年）。1–5 歲可舉辦「周歲抓周禮」，5–17 歲可每月於「家族私塾」定向培養（12 歲以上文才達 65 更有機會高中少年秀才），年滿 15 歲即可主動傳位！</p>
        <div class="grid-2">
          ${aliveKids.map(c => {
            const isHeir = st.heirId === c.id;
            const cSrc = GameEngine.getChildPortrait(c);
            const stage = GameEngine.getChildStageLabel(c.age);
            const relTag = c.generation <= st.generation ? "同輩兄弟" : (c.generation === st.generation + 1 ? `第 ${c.generation} 代直系子嗣` : `第 ${c.generation} 代直系孫輩`);
            const vChild = GameEngine.getVirginitySummary(c);
            return `
              <div class="sub-card" style="${isHeir ? "border-color:var(--gold-bright);" : ""}">
                <div style="display:flex; gap:12px; align-items:flex-start; margin-bottom:10px;">
                  <img src="${cSrc}" class="npc-avatar" alt="${esc(c.name)}" onclick="GameUI.openLightbox('${cSrc}')">
                  <div>
                    <h4 style="margin:0 0 4px;">${esc(c.name)} <span class="pill pill-plum">${c.role}</span> <span class="pill pill-cyan">${stage} · ${c.age}歲</span> ${isHeir ? '<span class="pill pill-gold">世子</span>' : ""}</h4>
                    <div style="font-size:13px; color:var(--text-sub); margin-bottom:3px;">${relTag} · <span class="pill ${vChild.pillClass}" style="padding:1px 6px; font-size:11.5px;">${vChild.shortLabel}</span>${c.examTitle ? ` <span class="pill pill-gold" style="padding:1px 6px; font-size:11.5px;">${esc(c.examTitle)}</span>` : ""}${c.zhuazhouItem ? ` <span class="pill pill-cyan" style="padding:1px 6px; font-size:11.5px;">抓周·${esc(c.zhuazhouItem)}</span>` : ""}${c.spouseName ? ` <span class="pill ${c.spouseWidowed ? "pill-crimson" : "pill-plum"}" style="padding:1px 6px; font-size:11.5px;">${c.spouseWidowed ? `喪偶·${esc(c.spouseName)}` : `已娶·${esc(c.spouseName)}`}</span>` : ""}${c.recommendedOffice ? ` <span class="pill pill-jade" style="padding:1px 6px; font-size:11.5px;">舉薦在官</span>` : ""}</div>
                    <div style="font-size:13px; color:var(--plum);">生父：${esc(c.fatherName)} · 孕育：${esc(c.carrierName)}</div>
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
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  ${!isHeir ? `<button class="btn btn-sm" onclick="GameEngine.designateHeir('${c.id}')">立為世子</button>` : ""}
                  ${c.age >= 12 && (c.examRank || 0) < 4 ? `<button class="btn btn-sm btn-gold" ${c.examDoneYear === st.date.year ? "disabled" : ""} onclick="GameEngine.sendChildToExam('${c.id}')">${c.examDoneYear === st.date.year ? "本年已赴科舉" : `送赴科舉 (${EXAM_RANKS[(c.examRank || 0) + 1].title} · ${45 + (c.examRank || 0) * 45}兩)`}</button>` : ""}
                  ${c.age >= 16 && !c.spouseName ? `<button class="btn btn-sm btn-plum" onclick="GameEngine.arrangeChildMarriage('${c.id}')">操辦聯姻開枝散葉 (150兩)</button>` : ""}
                  ${c.age >= 15 && !c.recommendedOffice && st.player.officialRank >= 6 ? `<button class="btn btn-sm btn-jade" onclick="GameEngine.recommendForOffice('child','${c.id}')">保舉出仕 (100兩 · 月分紅+45)</button>` : ""}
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
      return `
        <div class="cg-banner"><img src="${CG_BANNERS.mansion}" alt="祖宅府邸"><div class="cg-caption"><span>${esc(st.clanName)}祖宅 · 從斷壁殘垣到朱門閥閱</span><span>白銀 ${Math.floor(st.resources.silver)} 兩 · 僕役 ${st.servants || 0} · 護院 ${st.guards || 0}</span></div></div>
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
            <label style="display:flex; align-items:center; gap:10px; cursor:pointer;"><input type="checkbox" ${!unlocked ? "disabled" : ""} ${st.stewardAuto.autoBuyGrain ? "checked" : ""} onchange="GameEngine.getState().stewardAuto.autoBuyGrain=this.checked; GameUI.renderActiveModal();"><span>月末存糧低於 20 擔時自動耗 70 兩購入 55 擔米糧防斷糧</span></label>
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
                ${!r.recommendedOffice && r.clanId !== "clan_bandit" && st.player.officialRank >= 6 ? `<button class="btn btn-sm btn-jade" onclick="GameEngine.recommendForOffice('retainer','${r.id}')">保舉門客出仕 (100兩 · 月分紅+45)</button>` : ""}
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
            <h4>家族賬房 · 本月收支預算總覽</h4>
            <div style="display:flex; gap:14px; flex-wrap:wrap; font-size:14px; margin-bottom:4px;">
              <span>預期總入：<strong style="color:var(--jade);">+${proj.totalIncome} 兩</strong>（俸祿/封地 ${proj.offSalary + proj.fiefIncome} · 商鋪 ${proj.shopProfit} · 農莊 ${proj.farmRent}${proj.clanOfficialBonus > 0 ? ` · 官脈分紅 ${proj.clanOfficialBonus}` : ""}${proj.keeperSavings > 0 ? ` · ${esc(proj.keeperName)}理家節流 ${proj.keeperSavings}` : ""}${proj.treasuryInterest > 0 ? ` · 族庫孳息 +${proj.treasuryInterest}` : ""}）</span>
              <span>預期總支：<strong style="color:var(--crimson);">-${proj.totalExpense} 兩</strong>（府邸 ${proj.mansionUpkeep} · 門客 ${proj.retainerPay} · 僕衛私兵 ${proj.troopUpkeep}）</span>
              <span>預計淨利：<strong style="color:${proj.netSilver >= 0 ? "var(--gold-bright)" : "var(--crimson)"};">${proj.netSilver >= 0 ? "+" : ""}${proj.netSilver} 兩/月</strong> ｜ 糧草淨變化：<strong style="color:${proj.netGrain >= 0 ? "var(--jade)" : "var(--crimson)"};">${proj.netGrain >= 0 ? "+" : ""}${proj.netGrain} 擔/月</strong></span>
            </div>
          </div>
        ` : ""}
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(79,168,130,0.42); background:rgba(14,24,22,0.78);">
          <h4>門閥商幫 · 跨業聯營組合（已激活 ${shopSyn.active.length} / ${SHOP_SYNERGIES.length} 組${shopSyn.profitBonus > 0 ? ` · 總商利加成 +${Math.round(shopSyn.profitBonus * 100)}%` : ""}）</h4>
          <div class="grid-2" style="margin-top:8px;">
            ${SHOP_SYNERGIES.map(syn => {
              const on = activeSynIds.has(syn.id);
              return `<div class="sub-card" style="margin:0; ${on ? "border-color:var(--jade); background:rgba(79,168,130,0.14);" : "opacity:0.72;"}"><div style="display:flex; justify-content:space-between; align-items:center; gap:6px;"><strong>${syn.name}</strong><span class="pill ${on ? "pill-jade" : ""}">${on ? "已聯營生效" : syn.reqText}</span></div><p style="margin:4px 0 0; font-size:13px;">${syn.desc}</p></div>`;
            }).join("")}
          </div>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; flex-wrap:wrap; gap:10px;">
          <span style="color:var(--gold-bright); font-size:15.5px;">已購商鋪：${st.shops.length} / ${tier.maxShops} ｜ 城中民居：${st.houses} 處（總門客席位 ${GameEngine.getMaxRetainers()} 名）</span>
          <button class="btn btn-sm btn-primary" onclick="GameEngine.buyHouse()">購置城中民居 (${260 + st.houses * 120}兩)</button>
        </div>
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
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:8px;">
          <span style="color:var(--gold-bright); font-size:15.5px;">家族農莊：${st.farms.length} / ${tier.maxFarms} 座（佃農達 20 人自動設立莊頭按月繳租產糧）</span>
          <button class="btn btn-sm btn-primary" onclick="GameEngine.buyFarm()">置辦新農莊 (${farmCost}兩)</button>
        </div>
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(79,168,130,0.45); background:rgba(16,28,24,0.82);">
          <h4>莊園水利與義倉平糶 · 天時農政（水利 Lv.${irrLv}/3 · 全莊佃租與糧產 +${irrLv * 10}%）</h4>
          <p style="margin:0 0 8px;">興修水利渠堰可永久增產並抵禦旱蝗天災；存糧充裕時亦可每月開倉平糶惠及鄉里，將餘糧轉為白銀、聲望、清譽與政績！</p>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button class="btn btn-sm btn-jade" ${!st.farms.length || irrLv >= 3 ? "disabled" : ""} onclick="GameEngine.manageFarmProject('irrigate')">${irrLv >= 3 ? "水利渠堰已臻極致 (Lv.3)" : (!st.farms.length ? "須先置辦農莊方可興修水利" : `興修水利渠堰 Lv.${irrLv + 1} (${irrCost}兩 · 15體力 · 永久+10%)`)}</button>
            <button class="btn btn-sm btn-gold" ${reliefDone || st.resources.grain < 25 ? "disabled" : ""} onclick="GameEngine.manageFarmProject('relief')">${reliefDone ? "本月已開倉平糶" : `開倉平糶賑鄉 (-25擔糧 · 10體力 · +${reliefSilver}兩/聲望+35/清譽+8)`}</button>
          </div>
        </div>
        ${!st.farms.length ? `<div class="sub-card"><p>尚未置辦郊外農莊。購置農莊後流民會自動投奔開墾水田、茶樹與魚塘，源源提供白銀與軍糧。</p></div>` : `<div class="grid-2">${st.farms.map(f => { const fd = proj?.farmDetails?.[f.id] || { rent: Math.round(f.farmers * 4.5), grain: Math.round(f.farmers * 2.2) }; return `<div class="sub-card"><h4>${esc(f.name)} ${f.hasSteward ? '<span class="pill pill-jade">已設莊頭</span>' : '<span class="pill">招佃中</span>'}</h4><p>田畝規模：${f.area} 頃 · 農戶：${f.farmers} / ${f.area * 10} 戶 · 預計月產佃租 ~${fd.rent} 兩、糧草 ~${fd.grain} 擔</p><button class="btn btn-sm btn-jade" ${f.area >= 10 ? "disabled" : ""} onclick="GameEngine.expandFarm('${f.id}')">${f.area >= 10 ? "已達十頃極限" : `開墾擴建 (${220 * f.area}兩)`}</button></div>`; }).join("")}</div>`}
      `;
    }
    const curPref = st.prefectures.find(pr => pr.id === st.currentPrefId) || PREFECTURES[0];
    const hasFeeWaiver = st.doctrineId === "doc_commerce" || st.shops.some(s => s.typeId === "shop_bank");
    return `
      <p style="color:var(--text-sub); margin-top:0;">當前身處「<strong style="color:var(--gold-bright);">${esc(curPref.name)}</strong>（特產：${esc(curPref.specialty)}）」！在特產產地進貨享 <strong style="color:var(--jade);">-22% 產地低價</strong>，跨郡運往非產地拋售即賺高額差價！出貨市稅：${hasFeeWaiver ? '<strong style="color:var(--jade);">0%（貨殖興邦／錢莊免市稅）</strong>' : "<strong>5% 牙行市稅</strong>"}。</p>
      <div class="grid-2">
        ${TRADE_GOODS.map(g => {
          const loc = GameEngine.getLocalCommodityPrice(g.id);
          const held = st.inventory.goods[g.id] || 0;
          const tCls = loc.trend === "暴漲" ? "pill pill-crimson" : (loc.trend === "暴跌" ? "pill pill-jade" : "pill");
          const locCls = loc.isOrigin ? "pill pill-jade" : (loc.tag === "異地緊俏" ? "pill pill-gold" : "pill");
          return `<div class="sub-card" style="${loc.isOrigin ? "border-color:rgba(79,168,130,0.45);" : ""}"><div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;"><h4 style="margin:0;">${g.name} <span class="${tCls}">${loc.trend}</span> <span class="${locCls}">${loc.tag}</span></h4><strong style="color:var(--gold-bright); font-size:16px;">${loc.price} 兩/${g.unit}</strong></div><p>九州均價 ${loc.baseMarket} 兩 · 產地特產：${g.specialtyKey} · 庫存：${held} ${g.unit}</p><div style="display:flex; gap:7px; flex-wrap:wrap;"><button class="btn btn-sm btn-primary" onclick="GameEngine.tradeCommodity('${g.id}', 1, true)">買 1</button><button class="btn btn-sm" onclick="GameEngine.tradeCommodity('${g.id}', 5, true)">買 5</button><button class="btn btn-sm btn-jade" ${held < 1 ? "disabled" : ""} onclick="GameEngine.tradeCommodity('${g.id}', 1, false)">賣 1</button><button class="btn btn-sm btn-jade" ${held < 1 ? "disabled" : ""} onclick="GameEngine.tradeCommodity('${g.id}', ${held}, false)">全拋</button></div></div>`;
        }).join("")}
      </div>
    `;
  }

  function renderCareerTab(st, tab) {
    const p = st.player;
    if (tab === 0) {
      const curExam = EXAM_RANKS[p.examRank]; const nextExam = EXAM_RANKS[p.examRank + 1];
      const trend = GameEngine.getWorldTrend();
      const classicLitBonus = (st.clanClassics || []).some(cl => cl.id === "cls_lit") ? 5 : 0;
      const wenBonus = (st.mansion.wen_temple || 0) * 4 + (st.fengshui || 0) * 2 + (trend.examBonus || 0) + classicLitBonus + (st.doctrineId === "doc_scholar" ? 8 : 0) + (GameEngine.hasTrait(p, "文魁轉世") ? 8 : 0) + (GameEngine.hasTrait(p, "文章錦繡") ? 6 : 0);
      const chance = nextExam ? Math.min(96, Math.max(12, Math.round(32 + (p.stats.lit - nextExam.litReq) * 1.45 + p.stats.luc * 0.25 + wenBonus))) : 100;
      const fee = 40 + p.examRank * 55;
      return `
        <div class="cg-banner"><img src="${CG_BANNERS.court}" alt="科舉試場"><div class="cg-caption"><span>當前功名：${p.examTitle || curExam.title}</span><span>文才 ${p.stats.lit} · 幸運 ${p.stats.luc}${trend.examBonus ? ` · 本年大勢加成 +${trend.examBonus}%` : ""}</span></div></div>
        <div class="choice-grid-4" style="margin-bottom:16px;">${EXAM_RANKS.slice(1).map(ex => `<div class="sub-card" style="${p.examRank >= ex.level ? "border-color:var(--jade); background:rgba(46,134,98,0.12);" : ""}"><h4>${ex.title} ${p.examRank >= ex.level ? '<span class="pill pill-jade">已中</span>' : ""}</h4><p>建議文才 ≥ ${ex.litReq}</p><p>${ex.bonus}</p></div>`).join("")}</div>
        ${nextExam ? `<div class="sub-card"><h4>下一場試煉：應考「${nextExam.title}」</h4><p>依當前文才、幸運、風水、本年大勢與才能天賦加成核算，本次高中勝算約 <strong style="color:var(--gold-bright); font-size:17px;">${chance}%</strong>（需盤纏 ${fee} 兩、體力 25；每月限赴考一次，高中並結交科場同年／座師！）。</p><button class="btn btn-primary btn-lg" ${st.examDoneMonth === (st.date.year * 100 + st.date.month) ? "disabled" : ""} onclick="GameEngine.takeImperialExam()">${st.examDoneMonth === (st.date.year * 100 + st.date.month) ? "本月已赴科場（待下月開考）" : `整冠入場 · 應考${nextExam.title}`}</button></div>` : `<div class="sub-card"><p style="color:var(--jade);">你已金榜題名高中「${p.examTitle}」，可專心於官場升遷與主政郡縣！</p></div>`}
      `;
    }
    if (tab === 1) {
      return `
        <p style="color:var(--text-sub); margin-top:0;">每月刷新五項差事，每項皆可選擇「穩妥完成 (100%)」或「冒險立功」，每次耗體力 15。</p>
        <div class="choice-stack">
          ${st.monthlyTasks.map(t => {
            const statVal = p.stats[t.stat] || 40;
            const skillBonus = GameEngine.hasTrait(p, "權謀機變") ? 8 : 0;
            const prob = Math.min(95, Math.max(30, Math.round(45 + statVal * 0.45 + p.stats.luc * 0.12 + skillBonus - (st.modeId === "shura" ? 8 : 0))));
            return `<div class="sub-card" style="opacity:${t.done ? 0.52 : 1};"><div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;"><div><h4 style="margin:0 0 4px;">${t.title} ${t.done ? '<span class="pill pill-jade">本月已辦</span>' : ""}</h4><p style="margin:0;">${t.desc}</p></div><div style="display:flex; gap:8px; flex-wrap:wrap;"><button class="btn btn-sm btn-jade" ${t.done ? "disabled" : ""} onclick="GameEngine.doMonthlyTask('${t.id}', false)">穩妥完成 (100% · +${t.safeSilver}兩)</button><button class="btn btn-sm btn-primary" ${t.done ? "disabled" : ""} onclick="GameEngine.doMonthlyTask('${t.id}', true)">冒險立功 (${prob}% · +${t.riskSilver}兩)</button></div></div></div>`;
          }).join("")}
        </div>
      `;
    }
    const curOff = OFFICIAL_RANKS[p.officialRank]; const nextOff = OFFICIAL_RANKS[p.officialRank + 1];
    const homePref = st.prefectures.find(x => x.id === st.homePrefId);
    return `
      <div class="grid-2" style="margin-bottom:16px;">
        <div class="sub-card">
          <h4>當前官階：${curOff.pin} · ${curOff.title}</h4><p>${curOff.desc}</p>
          <p>月俸：${curOff.salary} 兩 ｜ 累計政績：${p.officialMerit}${nextOff ? ` / 晉升「${nextOff.title}」需 ${nextOff.meritReq}` : "（已位極人臣）"}</p>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">${nextOff ? `<button class="btn btn-sm btn-primary" onclick="GameEngine.promoteOfficial()">請旨晉升 ${nextOff.title}</button>` : ""}<button class="btn btn-sm btn-crimson" ${(p.officialRank < 1 && p.examRank < 1) || st.debateDoneThisMonth ? "disabled" : ""} onclick="GameEngine.startDuel({mode:'debate', enemyName:'朝堂反對派清流重臣', enemyPower:${52 + p.officialRank * 7}})">${(p.officialRank < 1 && p.examRank < 1) ? "須秀才或入仕方可策論" : (st.debateDoneThisMonth ? "本月已赴朝堂策論" : "朝堂策論交鋒 (-15體力 · 賺政績)")}</button></div>
        </div>
        <div class="sub-card">
          <h4>${homePref.name}郡政令（官居五品郡守以上可頒行 · 每月限更易一次）${st.decreeEnactedMonth === (st.date.year * 100 + st.date.month) ? ' <span class="pill pill-jade">本月已施政</span>' : ""}</h4>
          <p>現行郡令：${homePref.activeDecree ? PREFECTURE_DECREES.find(d => d.id === homePref.activeDecree)?.name : "尚未頒行"}${p.officialRank < 6 ? "（尚須晉升至郡守方具頒令權限）" : ""}</p>
          <div style="display:flex; gap:7px; flex-wrap:wrap;">${PREFECTURE_DECREES.map(d => `<button class="btn btn-sm ${homePref.activeDecree === d.id ? "active" : ""}" ${p.officialRank < 6 || homePref.activeDecree === d.id || st.decreeEnactedMonth === (st.date.year * 100 + st.date.month) ? "disabled" : ""} title="${esc(d.desc)}" onclick="GameEngine.enactDecree('${d.id}')">${d.name}</button>`).join("")}</div>
        </div>
      </div>
      <h4 style="color:var(--gold); margin:0 0 10px;">五季十二階文官仕途表</h4>
      <div class="grid-3">${OFFICIAL_RANKS.slice(1).map(o => `<div class="sub-card" style="${p.officialRank >= o.rank ? "border-color:var(--gold);" : "opacity:0.75;"}"><h4>${o.rank}. ${o.title} <span class="pill pill-gold">${o.pin}</span></h4><p>月俸 ${o.salary} 兩 · 需政績 ${o.meritReq}</p></div>`).join("")}</div>
    `;
  }

  function renderMilitaryTab(st, tab) {
    const p = st.player;
    if (tab === 0) {
      const troubled = st.prefectures.filter(pr => !pr.pacified);
      return `
        <div class="cg-banner"><img src="${CG_BANNERS.war}" alt="平叛剿匪"><div class="cg-caption"><span>亂世烽火 · 收復十三郡建功封爵</span><span>當前軍功：${p.militaryMerit} · 私兵 ${st.fief.troops} 人</span></div></div>
        ${!troubled.length ? `<div class="sub-card"><p style="color:var(--jade);">九州十三郡皆已重歸治下，海內清平！</p></div>` : `<div class="grid-2">${troubled.map(pr => `<div class="sub-card"><h4>${pr.name} <span class="pill pill-crimson">${pr.status}</span></h4><p>${pr.desc}</p><p>殘餘叛軍／匪眾勢力：<strong style="color:var(--crimson);">${pr.rebelPower}</strong></p><button class="btn btn-sm btn-crimson" onclick="GameEngine.startDuel({mode:'combat', enemyName:'${pr.name}亂軍與匪首', enemyPower:${45 + pr.rebelPower}, prefId:'${pr.id}'})">領兵出征平叛 (-20體力)</button></div>`).join("")}</div>`}
      `;
    }
    const curNob = NOBILITY_TITLES[p.nobilityRank]; const nextNob = NOBILITY_TITLES[p.nobilityRank + 1];
    const cap = curNob.troopsCap || (GameEngine.getClanTier(st.resources.reputation).rank >= 4 ? 120 : 0);
    const taxRate = st.fief.taxRate || 10;
    const taxMult = taxRate === 5 ? 0.8 : (taxRate === 18 ? 1.45 : 1.0);
    const effFiefIncome = Math.round(curNob.fiefIncome * taxMult);
    return `
      <div class="grid-2" style="margin-bottom:16px;">
        <div class="sub-card">
          <h4>當前爵位：${curNob.title}</h4>
          <p>封地月入：${effFiefIncome} 兩（稅率 ${taxRate}%） ｜ 私兵上限：${cap} 人 ｜ 累計軍功：${p.militaryMerit}</p>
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
        <div class="sub-card"><h4>家族私兵軍營（現有 ${st.fief.troops} / ${cap} 人 · 士氣 ${st.fief.morale}）</h4><p>每招募 1 名精兵需 6 兩安家費，每月軍餉 0.35 兩，可於沙場決戰提供強大私兵齊射加成；每月亦可犒軍演武提振士氣。</p><div style="display:flex; gap:8px; flex-wrap:wrap;"><button class="btn btn-sm btn-jade" onclick="GameEngine.recruitTroops(20)">募兵 20 人 (120兩)</button><button class="btn btn-sm btn-primary" onclick="GameEngine.recruitTroops(100)">募兵 100 人 (600兩)</button><button class="btn btn-sm btn-gold" ${st.fief.troops <= 0 || st.drilledMonth === (st.date.year * 100 + st.date.month) ? "disabled" : ""} onclick="GameEngine.drillClanTroops()">${st.drilledMonth === (st.date.year * 100 + st.date.month) ? "本月已演武操兵" : "校場演武操兵 (50兩 · 士氣+14)"}</button></div></div>
      </div>
      <div class="grid-3">${NOBILITY_TITLES.slice(1).map(n => `<div class="sub-card" style="${p.nobilityRank >= n.rank ? "border-color:var(--gold);" : "opacity:0.75;"}"><h4>${n.title}</h4><p>需軍功 ${n.meritReq} · 封地月入 ${n.fiefIncome} 兩 · 私兵上限 ${n.troopsCap}</p></div>`).join("")}</div>
    `;
  }

  function renderItemsTab(st, tab) {
    if (tab === 0) {
      const owned = Object.entries(st.inventory.items).filter(([, cnt]) => cnt > 0);
      if (!owned.length) return `<div class="sub-card"><p>行囊暫空，請切換至「坊市採買」或向「貨郎／當鋪掌櫃／坐堂郎中」購買物資。</p></div>`;
      return `<div class="grid-3">${owned.map(([id, cnt]) => { const it = ITEM_CATALOG.find(x => x.id === id); if (!it) return ""; const isEquipped = st.player.equippedWeapon === it.id || st.player.equippedHorse === it.id; const isIntimacyMed = !!(it.fertilityBoost || it.aphrodisiac); const btnLabel = it.type === "book" ? "研讀" : (it.type === "medicine" ? (it.fetalCare ? "服藥安胎" : "服用") : (it.type === "horse" ? (isEquipped ? "已配鞍裝備" : "配鞍裝備") : (it.combat ? (isEquipped ? "已佩戴兵器" : "佩戴兵器") : "可於人物頁贈禮"))); const canSelfUse = (it.type === "book" || (it.type === "medicine" && !isIntimacyMed) || it.type === "horse" || it.combat); return `<div class="sub-card" style="${isEquipped ? "border-color:var(--jade);" : ""}"><h4>${it.name} <span class="pill pill-gold">×${cnt}</span> ${isEquipped ? '<span class="pill pill-jade">已裝備</span>' : ""}</h4><p>${it.desc}</p>${isIntimacyMed ? `<span class="pill pill-plum">暖閣歡好時勾選使用</span>` : (canSelfUse ? `<button class="btn btn-sm btn-primary" ${isEquipped ? "disabled" : ""} onclick="GameEngine.useItem('${it.id}')">${btnLabel}</button>` : `<span class="pill">請於人物詳情贈送</span>`)}</div>`; }).join("")}</div>`;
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
    const held = Object.entries(st.inventory.goods).filter(([, c]) => c > 0);
    return held.length ? `<div class="grid-3">${held.map(([gid, cnt]) => { const g = TRADE_GOODS.find(x => x.id === gid); const loc = GameEngine.getLocalCommodityPrice(gid); return `<div class="sub-card"><h4>${g.name} ×${cnt} <span class="pill ${loc.isOrigin ? "pill-jade" : "pill-gold"}">${loc.tag}</span></h4><p>${loc.prefName}現價 ${loc.price} 兩/${g.unit}（${loc.trend}）</p><button class="btn btn-sm btn-jade" onclick="GameEngine.tradeCommodity('${gid}', ${cnt}, false)">於${loc.prefName}全拋</button></div>`; }).join("")}</div>` : `<div class="sub-card"><p>目前商隊無存貨，請至「產業 → 九州貨殖行市」在特產產地低買、跨郡高賣。</p></div>`;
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
    const hasMainSpouse = st.npcs.some(n => n.alive && n.isSpouse);
    const isPromotingSide = npc.isSideConsort && !hasMainSpouse;
    const mainReqAff = Math.max(30, (isPromotingSide ? 65 : 75) - (st.matchmakerDiscount ? 15 : 0) - tierDisc);
    const mainCost = Math.round((isPromotingSide ? 120 : 320) * (st.matchmakerDiscount ? 0.7 : 1.0));
    const sideReqAff = Math.max(30, 60 - (st.matchmakerDiscount ? 15 : 0) - tierDisc);
    const isTaboo = !!(npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩");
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
            ${!samePref && pref ? `<button class="btn btn-sm btn-primary" onclick="GameEngine.travelToPrefecture('${pref.id}')">策馬赴${esc(pref.name)} (25兩)</button>` : ""}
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
          <h4>家族門客職司委任（現任：${esc(RETAINER_DUTIES[npc.retainerDuty || "none"]?.name || "閒居候命")}）</h4>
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
          <button class="btn btn-sm ${isHouseholdKeeper ? "btn-crimson" : "btn-jade"}" onclick="GameEngine.assignHouseholdKeeper('${isHouseholdKeeper ? "" : npc.id}')">${isHouseholdKeeper ? "收回中饋玄鑰（暫由家主親理）" : "委任掌理中饋（府邸月費 -20% · 月增和睦 +3 · 內宅節流）"}</button>
        </div>
      ` : ""}

      ${!isTaboo ? `
        <div class="sub-card" style="margin-bottom:14px; border-color:rgba(216,133,172,0.45); background:rgba(185,68,118,0.06);">
          <h4>紅塵雅約 · 細水長流雙人出遊 ${npc.datedThisMonth ? '<span class="pill">本月已同遊</span>' : '<span class="pill pill-plum">本月可約</span>'} ${npc.loveToken ? `<span class="pill pill-gold">已結信物：${esc(npc.loveToken)}（情誼+15%）</span>` : ""}</h4>
          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            ${ROMANTIC_DATE_SPOTS.map(sp => `<button class="btn btn-sm" ${npc.datedThisMonth ? "disabled" : ""} onclick="GameEngine.romanticDate('${npc.id}','${sp.id}')" title="${esc(sp.desc)}">${sp.name} (${sp.cost}兩)</button>`).join("")}
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${(() => {
              const anySp = st.npcs.some(x => x.alive && (x.isSpouse || x.isSideConsort));
              const trystLabel = (npc.isSpouse || npc.isSideConsort) ? "避人私奔半日遊" : (anySp ? "紅牆暗香偷會" : "婚前暗夜密約");
              const pureBlocked = st.modeId === "pure_love" && hasMainSpouse && !npc.isSpouse;
              return !pureBlocked ? `<button class="btn btn-sm btn-plum" ${npc.trystThisMonth || npc.affinity < 30 ? "disabled" : ""} onclick="GameEngine.arrangePrivateTryst('${npc.id}')">${npc.trystThisMonth ? "本月已赴密約" : `${trystLabel} (20兩 · 12體力 · 需好感30)`}</button>` : "";
            })()}
            ${!npc.loveToken ? `<button class="btn btn-sm btn-gold" ${npc.affinity < 60 || (st.resources.affectionPts || 0) < 30 ? "disabled" : ""} onclick="GameEngine.exchangeLoveToken('${npc.id}')">互換定情信物 (需好感60 · -30情意 · 永久情誼+15%)</button>` : ""}
          </div>
        </div>
      ` : ""}

      <div class="sub-card" style="margin-bottom:14px;">
        <h4>情感互動與世家聯姻 ${st.matchmakerDiscount ? '<span class="pill pill-plum">媒官紅線七折生效中</span>' : ""}${tierDisc > 0 ? '<span class="pill pill-gold">名門聯姻門檻 -8</span>' : ""}${isTaboo ? `<span class="pill pill-crimson">${npc.marriedToChildId ? "族姻親家 · 守禮不可逾矩" : "先代長輩 · 敬重不可逾禮"}</span>` : ""}</h4>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-sm ${npc.followed ? "active" : "btn-primary"}" onclick="GameEngine.toggleFollowNpc('${npc.id}')">${npc.followed ? "取消關注" : (npc.met ? "加入關注" : "投帖結識並關注")}</button>
          <button class="btn btn-sm" ${npc.visitedThisMonth ? "disabled" : ""} onclick="GameEngine.visitNpc('${npc.id}')">${samePref ? "登門拜訪 (同郡+25%)" : "跨郡傳帖拜訪"}</button>
          ${!isTaboo ? `
            <button class="btn btn-sm" onclick="GameEngine.setPersonalAction('bond', '${npc.id}'); GameUI.closeModal();">設為增進感情對象</button>
            <button class="btn btn-sm btn-gold" ${(st.resources.affectionPts || 0) < 20 ? "disabled" : ""} onclick="GameEngine.sendAffection('${npc.id}')">傾心傳情 (-20情意 · 好感+8)</button>
            <button class="btn btn-sm btn-plum" onclick="GameUI.openIntimacyModal('${npc.id}')">紅燭暖閣 · 歡好纏綿</button>
            ${!npc.isSpouse ? `<button class="btn btn-sm btn-primary" onclick="GameEngine.proposeMarriage('${npc.id}', true)">${isPromotingSide ? `深情扶正為正室 (好感${mainReqAff} · ${mainCost}兩)` : `提親立為正室 (好感${mainReqAff} · ${mainCost}兩)`}</button>` : ""}
            ${!npc.isSpouse && !npc.isSideConsort && st.modeId !== "pure_love" ? `<button class="btn btn-sm btn-plum" onclick="GameEngine.proposeMarriage('${npc.id}', false)">納為側君 (好感${sideReqAff} · ${st.matchmakerDiscount ? 126 : 180}兩)</button>` : ""}
            ${(npc.isSpouse || npc.isSideConsort) ? `<button class="btn btn-sm btn-crimson" onclick="GameEngine.divorcePartner('${npc.id}')">和平和離 · 賜還庚帖 (遣散銀 60兩)</button>` : ""}
          ` : ""}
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
          ${(p.gauges.wanted || 0) > 0 ? `<div style="margin-bottom:10px;"><span class="pill pill-crimson">朝堂清流忌憚 ${Math.round(p.gauges.wanted)}</span> <span style="font-size:13px; color:var(--text-sub);">（保持清譽達 50 以上將按月自然消解）</span></div>` : ""}
          <div class="grid-2">${["lit", "mar", "com", "art", "sch", "cha", "luc"].map(k => { const names = { lit: "文才", mar: "武藝", com: "商才", art: "藝才", sch: "計謀", cha: "魅力", luc: "幸運" }; return `<div class="stat-mini"><span>${names[k]}（${GameEngine.getAttributeTier(k, p.stats[k])}）</span><strong>${p.stats[k]}</strong></div>`; }).join("")}</div>
        </div>
      </div>
      ${st.generation >= 2 && p.age >= 18 ? `
        <div class="sub-card" style="margin-bottom:14px;">
          <h4>加冠煥顏 · 更換成年異瞳大美人立繪</h4>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${FOUNDER_PORTRAITS.map(fp => `<button class="btn btn-sm ${p.portraitSrc === fp.src ? "btn-primary active" : ""}" onclick="GameEngine.switchHeirAdultPortrait('${fp.src}')">${esc(fp.name)}</button>`).join("")}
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
    let chance = st.settings.pregnancyRate;
    if (GameEngine.hasTrait(receiverObj, "多子福澤")) chance += 0.05;
    const homePref = st.prefectures.find(pr => pr.id === st.homePrefId);
    const hasTaiyang = homePref && homePref.activeDecree === "dec_taiyang";
    if (hasTaiyang) chance += 0.03;
    if (cfg.useFertility && canConceive && (st.inventory.items.med_fertility || 0) > 0) chance += 0.25;
    const pregPreviewLine = alreadyPreg
      ? `提示：被內射方「${esc(receiverObj.name)}」目前已懷有身孕，本回將進入「孕期輕憐溫存」專屬敘事（忌燃催情香、免服送子湯）。`
      : (overAge
        ? `提示：被內射方「${esc(receiverObj.name)}」年逾五十五歲已過適孕之齡，本回不觸發受孕（免服送子湯）。`
        : `被內射方「${esc(receiverObj.name)}」本次受孕機率：<strong>${Math.round(chance * 100)}%</strong>（基礎 ${Math.round(st.settings.pregnancyRate * 100)}%${GameEngine.hasTrait(receiverObj, "多子福澤") ? " + 多子福澤 5%" : ""}${hasTaiyang ? " + 胎養令 3%" : ""}${cfg.useFertility ? " + 麒麟送子湯 25%" : ""}）`);

    return `
      <div class="cg-banner"><img src="${cfg.sceneKey === "spring" ? CG_BANNERS.spring : CG_BANNERS.chamber}" alt="紅燭暖閣"><div class="cg-caption"><span>與 ${esc(npc.name)} 共度良宵（好感 ${npc.affinity} · 體力需 20）</span><span>全男孕育 · 被內射方基礎 15%</span></div></div>
      ${(p.gauges.lust || 0) >= 65 ? `<div style="padding:10px 14px; border-radius:9px; background:rgba(185,68,118,0.22); border:1px solid var(--plum); color:#ffe0ed; margin-bottom:12px; font-size:14.5px;"><strong>春心暗動（情慾 ${Math.round(p.gauges.lust)} / 100）：</strong>積蓄多日的情潮正盛！本回歡好將觸發「春心銷魂倍增」加成（好感 +15% · 默契 +20% · 情意額外 +4），事後自然舒緩。</div>` : ""}
      ${(topVirgin || botVirgin) ? `<div style="padding:10px 14px; border-radius:9px; background:rgba(79,168,130,0.16); border:1px solid rgba(79,168,130,0.45); color:#c9f5df; margin-bottom:12px; font-size:14.5px;"><strong>珍貴初夜預告：</strong>${topVirgin ? `攻方「${esc(topObj.name)}」尚守純粹元陽` : ""}${topVirgin && botVirgin ? "；" : ""}${botVirgin ? `受方「${esc(receiverObj.name)}」尚守冰清處子之身` : ""}。本回破身將觸發「初夜落紅」專屬劇情，額外獲好感 +15、默契 +12，受孕先天胎象 +10！</div>` : ""}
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
      <div class="sub-card" style="margin-bottom:16px;"><h4>四、輔助良藥</h4><div style="display:flex; gap:18px; flex-wrap:wrap; font-size:14.5px;"><label style="display:flex; align-items:center; gap:8px; cursor:pointer; ${!canConceive ? "opacity:0.55;" : ""}"><input type="checkbox" ${!canConceive || (st.inventory.items.med_fertility || 0) < 1 ? "disabled" : ""} ${cfg.useFertility && canConceive ? "checked" : ""} onchange="GameUI.setIntimacyField('useFertility', this.checked)"><span>服「麒麟送子湯」（庫存 ${st.inventory.items.med_fertility || 0}${!canConceive ? " · 已孕／逾齡免服" : " · 受孕率 +25%"}）</span></label><label style="display:flex; align-items:center; gap:8px; cursor:pointer; ${alreadyPreg ? "opacity:0.55;" : ""}"><input type="checkbox" ${alreadyPreg || (st.inventory.items.med_aphrodisiac || 0) < 1 ? "disabled" : ""} ${cfg.useAphrodisiac && !alreadyPreg ? "checked" : ""} onchange="GameUI.setIntimacyField('useAphrodisiac', this.checked)"><span>燃「合歡醉春散」（庫存 ${st.inventory.items.med_aphrodisiac || 0}${alreadyPreg ? " · 孕期禁用安胎" : " · 觸發熾烈忘情劇情"}）</span></label></div></div>
      <div style="text-align:right;"><button class="btn btn-plum btn-lg" onclick="GameUI.confirmIntimacy()">燈燭搖紅 · 共赴巫山</button></div>
    `;
  }

  function setIntimacyField(k, v) {
    uiState.intimacyConfig[k] = v;
    if (k === "playerActsAs") {
      const st = GameEngine.getState();
      const npc = st?.npcs.find(n => n.id === uiState.intimacyConfig.npcId && n.alive);
      if (st && npc) {
        const rec = v === "受" ? st.player : npc;
        if (rec.pregnancy) { uiState.intimacyConfig.useAphrodisiac = false; uiState.intimacyConfig.useFertility = false; }
        else if (rec.age > 55) { uiState.intimacyConfig.useFertility = false; }
      }
    }
    renderActiveModal();
  }
  function resetIntimacyResult() { uiState.intimacyConfig.lastResult = null; renderActiveModal(); }
  function confirmIntimacy() { const res = GameEngine.performIntimacy(uiState.intimacyConfig); if (res) { uiState.intimacyConfig.lastResult = res; renderActiveModal(); } }

  function renderLettersBody(st) {
    if (!st.letters.length) return `<div class="sub-card"><p>尚無往來書信。待你結識各地才俊並推進時日後，已相識之名士將會主動飛鴿傳書問候與邀約。</p></div>`;
    return `<div class="choice-stack">${st.letters.map(l => `<div class="sub-card" style="${!l.replied ? "border-color:var(--border-plum);" : "opacity:0.75;"}"><div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;"><h4 style="margin:0;"><span class="inline-npc" onclick="GameUI.openNpcDetail('${l.npcId}')">${esc(l.npcName)}</span> · ${esc(l.subject)}</h4><span class="pill ${l.replied ? "" : "pill-plum"}">${l.replied ? "已回箋" : l.dateStr}</span></div><p style="color:var(--text-main); font-size:15px; line-height:1.8;">${esc(l.body)}</p>${!l.replied ? `<div style="display:flex; flex-direction:column; gap:8px; margin-top:10px;">${l.choices.map((c, idx) => `<button class="choice-card" style="padding:11px 14px;" onclick="GameEngine.replyLetter('${l.id}', ${idx})"><div class="cc-title" style="font-size:15px;">${esc(c.label)}</div><div class="cc-meta">${esc(c.effectText)}</div></button>`).join("")}</div>` : ""}</div>`).join("")}</div>`;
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
    const nodesSvg = st.prefectures.map(p => {
      const isHere = p.id === st.currentPrefId; const isHome = p.id === st.homePrefId; const isSel = p.id === sel.id;
      const fill = isHere ? "#e5c17b" : (p.pacified ? "#4fa882" : "#c95863");
      const tag = isHere ? "（身在）" : (isHome ? "（祖宅）" : "");
      return `<g class="map-node" onclick="GameUI.selectMapPref('${p.id}')">${isSel ? `<circle cx="${p.x}" cy="${p.y}" r="20" fill="none" stroke="#f7de9f" stroke-width="2.2" stroke-dasharray="3 2"/>` : ""}<circle cx="${p.x}" cy="${p.y}" r="${p.id === "pref_capital" ? 14 : 11}" fill="${fill}" stroke="#0d111b" stroke-width="2"/><text x="${p.x}" y="${p.y + 27}" text-anchor="middle" fill="#f0e8da" font-size="13.5" font-weight="${isHere || isHome ? "700" : "400"}">${p.name}${tag}</text></g>`;
    }).join("");
    return `
      <div class="map-wrap"><svg viewBox="0 0 840 500">${linesSvg}${nodesSvg}</svg></div>
      <div class="sub-card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:10px;">
          <h4 style="margin:0;">${sel.name} · ${sel.subtitle} <span class="pill ${sel.pacified ? "pill-jade" : "pill-crimson"}">${sel.status}</span></h4>
          <div style="display:flex; gap:8px;">${sel.id !== st.currentPrefId ? `<button class="btn btn-sm btn-primary" onclick="GameEngine.travelToPrefecture('${sel.id}')">車馬前往 (25兩 · ${(st.player.equippedHorse || GameEngine.hasTrait(st.player, "御馬善射")) ? 3 : 6}日)</button>` : `<span class="pill pill-gold">你正身處此郡</span>`}${!sel.pacified ? `<button class="btn btn-sm btn-crimson" onclick="GameEngine.startDuel({mode:'combat', enemyName:'${sel.name}亂匪', enemyPower:${45 + sel.rebelPower}, prefId:'${sel.id}'})">出兵平叛</button>` : ""}</div>
        </div>
        <p>${sel.desc}</p><p>下轄縣邑：${sel.counties.join("、")} ｜ 勝地書院：${sel.landmark} ｜ 特產：${sel.specialty}</p>
        <div style="font-size:14px; color:var(--text-sub);">本地各行人物：${localNpcs.map(n => `<span class="inline-npc" style="margin-right:10px;" onclick="GameUI.openNpcDetail('${n.id}')">${esc(n.name)}（${esc(OCCUPATION_CATALOG[n.occId]?.name.split("／")[0] || "名士")}）</span>`).join("") || "暫無"}</div>
      </div>
    `;
  }

  function selectMapPref(pid) { uiState.mapSelectedPrefId = pid; renderActiveModal(); }

  function renderGazetteBody(st) {
    const g = st.gazette; if (!g) return "";
    return `
      <div class="cg-banner"><img src="${CG_BANNERS.court}" alt="九州邸報"><div class="cg-caption"><span>${g.issue}</span><span>九州政商與名流風聞</span></div></div>
      <div class="grid-2">
        <div class="sub-card"><h4>【朝野頭條】</h4><p style="color:var(--text-main);">${esc(g.headline)}</p></div>
        <div class="sub-card"><h4>【商路行市情報】</h4><p style="color:var(--jade);">${esc(g.marketTip)}</p><button class="btn btn-sm btn-primary" onclick="GameUI.openModal('industry', 2)">立即前往行市套利</button></div>
        <div class="sub-card"><h4>【名流雅集線索】</h4><p>${esc(g.socialLead)}</p>${g.socialNpcId && !g.claimedIntro ? `<button class="btn btn-sm btn-plum" onclick="GameUI.claimGazetteIntro()">遣使遞帖拜會 (35兩 · 結識並好感 +8)</button>` : `<span class="pill pill-jade">本月已遞帖</span>`}</div>
        <div class="sub-card"><h4>【刊登世家善舉】</h4><p>花費 100 兩於邸報刊登${esc(st.clanName)}賑災修橋善舉，令九州世家傳頌清譽。</p><button class="btn btn-sm btn-gold" ${g.claimedAd ? "disabled" : ""} onclick="GameUI.claimGazetteAd()">${g.claimedAd ? "本月已刊登" : "出資刊報 (100兩 · 聲望 +45)"}</button></div>
      </div>
    `;
  }

  function claimGazetteIntro() {
    const st = GameEngine.getState(); const g = st.gazette;
    if (!g || g.claimedIntro) return;
    if (st.resources.silver < 35) return showToast({ kind: "crimson", title: "銀兩不足", body: "遣使遞帖拜會需 35 兩白銀。" });
    const npc = st.npcs.find(n => n.id === g.socialNpcId && n.alive);
    if (!npc) return showToast({ kind: "gold", title: "故人已逝", body: "本期邸報提及之名士已辭世，請待下月新刊。" });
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
    GameEngine.addLog("player", `【邸報揚名】出資百兩刊登賑濟善舉，${st.clanName}聲望 +45！`);
    showToast({ kind: "gold", title: "善舉登報揚名", body: "家族聲望 +45！" });
    renderDashboard(); renderActiveModal();
  }

  function renderRankingsTab(st, tab) {
    if (tab === 0) {
      const playerPower = Math.min(100, Math.round(20 + st.resources.reputation / 140 + st.shops.length * 4 + st.fief.troops * 0.02));
      const allClans = [{ id: "player_clan", name: st.clanName + "（我族）", tier: GameEngine.getClanTier(st.resources.reputation).title, power: playerPower, relation: 100, specialty: "異瞳中興", isPlayer: true }, ...st.clans].sort((a, b) => b.power - a.power);
      return `
        <p style="color:var(--text-sub); margin-top:0;">九州名門與割據勢力榜單。每月可向各世家遣使修好（80兩）、關係達 30 後締結商盟分紅，或憑計謀≥45 發動輿論打壓敵族威勢！</p>
        <div class="choice-stack">${allClans.map((c, i) => `
          <div class="sub-card" style="${c.isPlayer ? "border-color:var(--gold-bright); background:rgba(229,193,123,0.08);" : ""}">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div><strong>第 ${i + 1} 名 · ${esc(c.name)}</strong> <span class="pill pill-gold">${esc(c.tier)}</span>${c.allied ? ' <span class="pill pill-jade">商盟</span>' : ""}${c.specialty ? ` <span class="pill">${esc(c.specialty)}</span>` : ""}</div>
              <div style="font-size:14px; color:var(--text-sub);">威勢 <strong style="color:var(--gold-bright);">${c.power}</strong>${c.isPlayer ? "" : ` · 關係 <strong style="color:${c.relation >= 30 ? "var(--jade)" : (c.relation < 0 ? "var(--crimson)" : "var(--text-main)")};">${c.relation}</strong>`}</div>
            </div>
            ${!c.isPlayer ? `
              <div style="display:flex; gap:7px; flex-wrap:wrap; margin-top:8px;">
                <button class="btn btn-sm btn-primary" ${c.diploUsedThisMonth || (c.id === "clan_bandit" && !st.revenge.resolved) ? "disabled" : ""} onclick="GameEngine.clanDiplomacy('${c.id}','gift')">${(c.id === "clan_bandit" && !st.revenge.resolved) ? "血仇大敵不可修好" : (c.diploUsedThisMonth ? "本月已交涉" : "遣使修好 (80兩 · 關係+18)")}</button>
                <button class="btn btn-sm btn-jade" ${c.diploUsedThisMonth || c.relation < 30 || (c.id === "clan_bandit" && !st.revenge.resolved) ? "disabled" : ""} onclick="GameEngine.clanDiplomacy('${c.id}','trade')">締結商盟分紅 (需關係30)</button>
                <button class="btn btn-sm btn-crimson" ${c.diploUsedThisMonth || st.player.stats.sch < 45 ? "disabled" : ""} onclick="GameEngine.clanDiplomacy('${c.id}','smear')">輿論打壓 (-15體力 · 削敵威勢)</button>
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
    if (tab === 0) {
      if (!st.memories.length) return `<div class="sub-card"><p>尚無紅塵溫存記憶，與心儀之人於暖閣纏綿後將完整收錄於此，並可一鍵匯出為古風章回小說！</p></div>`;
      return `<div class="choice-stack">${st.memories.map(m => `<div class="sub-card"><h4>${esc(m.dateStr)} · ${esc(m.title)} ${m.conceived ? '<span class="pill pill-plum">喜結珠胎</span>' : ""}</h4><div class="story-prose">${m.paragraphs.map(pg => `<p>${esc(pg)}</p>`).join("")}</div></div>`).join("")}</div>`;
    }
    if (tab === 1) return `<div class="choice-stack">${st.logs.map(l => `<div class="log-entry cat-${l.category}"><div class="log-date">${l.dateStr}</div><div>${esc(l.text)}</div></div>`).join("")}</div>`;
    if (tab === 2) {
      const endingsProg = GameEngine.getEndingProgress();
      const doneEnds = endingsProg.filter(e => e.unlockedRun || e.unlockedMeta).length;
      return `
        <h4 style="color:var(--gold); margin-top:0;">世家結局圖鑑（已解鎖 ${doneEnds} / ${ENDINGS.length} · 每個結局首度達成贈輪迴底蘊 +2）</h4>
        <div class="grid-2" style="margin-bottom:18px;">${endingsProg.map(e => { const done = e.unlockedRun || e.unlockedMeta; return `<div class="sub-card" style="${done ? "border-color:var(--gold-bright); background:rgba(229,193,123,0.10);" : "opacity:0.78;"}"><h4>${e.name} ${e.unlockedRun ? '<span class="pill pill-jade">本世達成</span>' : (e.unlockedMeta ? '<span class="pill pill-gold">歷世已解</span>' : "")}</h4><p>達成條件：${e.cond}</p><p style="font-size:13px; color:${done ? "var(--jade)" : "var(--cyan)"};">即時進度：${esc(e.prog)}</p></div>`; }).join("")}</div>
        <h4 style="color:var(--gold);">世家成就碑（${st.achievements.length} / ${ACHIEVEMENTS.length}）</h4>
        <div class="grid-3">${ACHIEVEMENTS.map(a => { const done = st.achievements.includes(a.id); return `<div class="sub-card" style="opacity:${done ? 1 : 0.48}; ${done ? "border-color:var(--gold);" : ""}"><h4>${a.name} ${done ? '<span class="pill pill-jade">達成</span>' : ""}</h4><p>${a.desc}</p></div>`; }).join("")}</div>
      `;
    }
    const meta = GameEngine.getMeta();
    return `
      <div class="grid-2">
        <div class="sub-card"><h4>匯出整世傳記電子書</h4><p>將歷代家主、全部紅塵溫存篇章與世家編年史一鍵匯出為精裝離線檔案收藏。</p><div style="display:flex; gap:10px; flex-wrap:wrap;"><button class="btn btn-primary" onclick="GameUI.downloadNovel('html')">匯出精裝電子書 (.html)</button><button class="btn btn-jade" onclick="GameUI.downloadNovel('txt')">匯出章回小說 (.txt)</button></div></div>
        <div class="sub-card"><h4>輪迴世家底蘊（可用點數：${meta.legacyPoints}）</h4><p>加點後永久生效於往後每次新開局，助身無分文起步之下世家主早日重振門庭。</p><div style="display:flex; flex-direction:column; gap:8px;">${[{ k: "silver", label: "營生積財（每級打工工錢 +20%）" }, { k: "stats", label: "書香門第（每級五維天資 +4）" }, { k: "charm", label: "傾國風華（每級魅力 +5）" }, { k: "luck", label: "天命眷顧（每級幸運 +5）" }].map(t => `<div style="display:flex; justify-content:space-between; align-items:center;"><span style="font-size:14.5px;">${t.label}：Lv.${meta.talents[t.k] || 0}</span><button class="btn btn-sm btn-primary" ${meta.legacyPoints < 1 ? "disabled" : ""} onclick="GameUI.spendLegacy('${t.k}')">+1</button></div>`).join("")}</div></div>
      </div>
    `;
  }

  function spendLegacy(key) { const meta = GameEngine.getMeta(); if (meta.legacyPoints < 1) return; meta.legacyPoints -= 1; meta.talents[key] = (meta.talents[key] || 0) + 1; GameEngine.saveMeta(meta); renderActiveModal(); }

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
    const tiles = [
      { m: "work", t: "亂世市井打工 (8處)", d: `身無分文謀生掙銀領糧 · 累計上工 ${st.workCountTotal || 0} 次` },
      { m: "clan", t: "宗族與異瞳子嗣", d: `第 ${st.generation} 代 · 子嗣 ${st.children.filter(c => c.alive).length} 人 · 血仇線索 ${st.revenge.clues}/15` },
      { m: "mansion", t: "祖宅塢堡與門客", d: `正房 Lv.${st.mansion.main_hall} · 圍牆 Lv.${st.mansion.gate_wall} · 僕 ${st.servants || 0} · 衛 ${st.guards || 0}` },
      { m: "industry", t: "農莊商鋪行市", d: `商鋪 ${st.shops.length} 間 · 農莊 ${st.farms.length} 座 · 民居 ${st.houses} 處` },
      { m: "career", t: "科舉仕途", d: `${OFFICIAL_RANKS[st.player.officialRank].title} · 本月待辦 ${st.monthlyTasks.filter(x => !x.done).length} 項` },
      { m: "military", t: "軍政封地", d: `${NOBILITY_TITLES[st.player.nobilityRank].title} · 私兵 ${st.fief.troops} 人` },
      { m: "people", t: "九州百業人物 (50畫)", d: `十六種職業 · 四大氣質系 · 已結識 ${st.npcs.filter(n => n.met && n.alive).length} 人` },
      { m: "letters", t: "飛鴿傳書", d: `未回覆信件 ${st.letters.filter(l => !l.replied).length} 封` },
      { m: "map", t: "九州輿圖", d: `已收復 ${st.prefectures.filter(p => p.pacified).length} / 13 郡` },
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
        <select onchange="GameEngine.getState().activeDuel.assistNpcId=this.value; GameUI.renderActiveModal();" style="background:#090c14; color:var(--text-main); border:1px solid var(--border-gold); padding:6px 10px; border-radius:7px; font-size:14.5px;"><option value="">獨自迎戰</option>${helpers.map(h => { const isSoul = !h.marriedToChildId && !h.isPriorGenElder && h.relation !== "先代長輩" && h.affinity >= 85 && (h.synergy || 0) >= 50; return `<option value="${h.id}" ${d.assistNpcId === h.id ? "selected" : ""}>${esc(h.name)}（好感 ${h.affinity}${isSoul ? " · 靈魂知己+20%" : ""}）</option>`; }).join("")}</select>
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
    while (st.activeDuel) { const rec = counters[st.activeDuel.enemyIntent] || "attack"; const res = GameEngine.playDuelRound(rec, !st.activeDuel.usedUltimates.secret ? "secret" : null); if (res && res.finished) break; }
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
      const lines = [`《${st.clanName}百年世家傳記》`, `家主：${st.player.name}（第${st.generation}代 · ${st.player.role}）`, "", "=== 紅塵溫存記憶 ===", ...st.memories.slice().reverse().flatMap(m => [`\n【${m.dateStr} · ${m.title}】`, ...m.paragraphs]), "\n=== 世家大事編年史 ===", ...st.logs.slice().reverse().map(l => `[${l.dateStr}] ${l.text}`)];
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
    pickEventChoice, setIntimacyField, resetIntimacyResult, confirmIntimacy,
    selectMapPref, claimGazetteIntro, claimGazetteAd, spendLegacy, updateSetting,
    stepDuel, autoResolveDuel, triggerCustomPortrait,
    downloadSaveJson, importIngameJson, downloadNovel, returnToTitle, renderActiveModal
  };
})();

window.addEventListener("DOMContentLoaded", () => GameUI.init());
