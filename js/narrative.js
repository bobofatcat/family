// Dynamic Traditional Chinese narrative corpus engine.
// Generates layered prose blending environment, inner monologue, personality-specific dialogue,
// emotional progression, intimate encounters (with 15% internal-ejaculation conception lore),
// ancestor dreams, letters, and family chronicles.

const NarrativeEngine = (() => {
  // Helper to pick deterministic or random element
  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // Check whether the current Clan Head is bound by a lifelong Pure-Love vow (modeId or inherited isPureLove)
  function isPureHead(st) {
    return !!(st && (st.modeId === "pure_love" || (st.player && st.player.isPureLove)));
  }

  // Seasonal environmental mood templates
  const SEASON_ENV = {
    "春": [
      "暮春的微雨細細敲打著窗欞，庭中海棠被夜風吹落幾瓣，濕潤的泥土混著淡雅青梅香漫入廊下。",
      "春夜溫柔，簷角燈籠在風裡輕輕晃動，院裡新栽的垂柳拖著細碎月影，靜謐得連更漏聲都格外清晰。",
      "東風拂過雕花軒窗，爐裡燃著新製的梨花香，暖意與微涼夜氣交織在紗帳四周。"
    ],
    "夏": [
      "仲夏之夜蟬鳴漸歇，荷塘吹來的晚風帶著水汽與清荷冷香，驅散白日的暑熱。",
      "窗外流螢點點掠過竹影，室內冰鑑散出淡淡寒氣，燭火將屏風上的山水映得如夢似幻。",
      "夏夜暴雨初停，瓦簷滴滴答答淌著雨水，空氣裡浮動著濕熱的草木與沉香氣息。"
    ],
    "秋": [
      "深秋夜涼如水，庭中丹桂開得正盛，幽甜花香隨西風鑽入暖閣，階前落葉沙沙作響。",
      "一輪冷月懸在飛簷之上，秋蟲在牆角斷續吟唱，屋內紅泥小爐煨著溫酒，映亮半室暖光。",
      "秋風捲起窗紗，案頭孤燈搖曳不定，遠處隱約傳來打更人的梆子聲，更襯得屋內溫存難得。"
    ],
    "冬": [
      "大雪紛飛的冬夜寂靜無聲，窗外梅枝壓著厚雪，屋裡銀霜炭燒得正旺，暖意融融烘透錦帳。",
      "朔風拍打著厚重木窗，屋內卻點滿紅燭、燻著溫熱沉水香，與門外酷寒彷彿隔成兩重天地。",
      "冬夜漫長，湯池氤氳著白茫茫的水霧，窗縫透入幾絲清冷月光，落在微潮的青磚之上。"
    ]
  };

  // Personality voice lines for everyday visits, emotional bonding, and intimate encounters
  const PERSONALITY_DIALOGUES = {
    "溫潤腹黑": {
      visit: [
        "「外頭風波未平，你倒是還顧著替祖宅添磚加瓦。過來坐吧，這盞新茶溫得正好。」",
        "「世家傾軋從來只看輸贏，不過有我在旁替你擋著暗箭，你只管放心往前走。」"
      ],
      tender: [
        "「旁人見我總說城府太深，唯獨在你面前，我連半分遮掩都省了。」",
        "「把手給我，指尖這樣涼，難道方才又獨自在祠堂裡站了許久？」"
      ],
      topSpeak: [
        "「別咬唇忍著……叫出來給我聽，這屋裡只有你我二人。」",
        "「平日裡端著家主的架子撐得太累了，今晚便安心交給我，好不好？」"
      ],
      bottomSpeak: [
        "「慢些……你明知我平日最講規矩，偏偏就愛這樣欺負人……」",
        "「唔……別只盯著我看，手拿開些……不，再抱緊一點。」"
      ]
    },
    "沉穩儒雅": {
      visit: [
        "「古人云，百足之蟲死而不僵，更何況你心志沉穩。這幾冊古籍留給你，閒暇時可細讀。」",
        "「今日見你氣色比前月好了許多，宗族之事切忌操之過急，身子才是根本。」"
      ],
      tender: [
        "「與你並肩聽雨品茗，竟比執掌半朝典章還要令我心安。」",
        "「你不必獨自背負亡族之痛，既已結緣，往後風雨便由你我共擔。」"
      ],
      topSpeak: [
        "「放鬆些，別怕疼。我會順著你的呼吸慢慢來，絕不傷你半分。」",
        "「喚我的名字……今夜往後，你便再也不是孤身一人了。」"
      ],
      bottomSpeak: [
        "「嗯……你這般急切，倒叫我有些招架不住了……輕一點。」",
        "「別停……靠過來些，讓我聽見你的心跳。」"
      ]
    },
    "清冷克制": {
      visit: [
        "「你來了。案上備了安神茶，若是有難處，直言便是。」",
        "「朝局詭譎，黑風寨餘孽仍在暗處窺伺，你近日出行務必多帶護衛。」"
      ],
      tender: [
        "「我向來拙於言辭，可若有人敢動你分毫，我必令其付出血的代價。」",
        "「別看別處……方才心口發悶，只因許久未見你安然坐在面前。」"
      ],
      topSpeak: [
        "「腰別躲……明明是你自己靠過來的，如今又想往哪裡退？」",
        "「呼吸亂了。抓緊我的肩膀，別壓著聲音。」"
      ],
      bottomSpeak: [
        "「唔……太深了……你、你且停一停，讓我緩口氣……」",
        "「別總親那裡……衣襟都濕透了，真是胡鬧……」"
      ]
    },
    "霸道梟雄": {
      visit: [
        "「瞧你這副逞強模樣，缺銀子還是缺人手？開口便是我一句話的事。」",
        "「這郡城潭水深得很，想報滅門血仇，單靠讀書考功名可太慢了，不如跟緊我。」"
      ],
      tender: [
        "「天下人皆畏我三分，偏你敢直視我的眼睛討價還價。真叫人想把你鎖在身邊。」",
        "「記住了，你的命、你的族，今後都歸我護著，誰也搶不走。」"
      ],
      topSpeak: [
        "「逃什麼？落進我手裡，今晚便別想輕易下榻——叫大聲點！」",
        "「眼神發軟成這樣，嘴上卻還硬氣……看你能撐到什麼時候。」"
      ],
      bottomSpeak: [
        "「哼……本事倒是見長，敢這樣壓著我。用力些，別跟蚊子叮似的！」",
        "「嘶……輕點咬……你這傢伙，當真仗著我縱容你便無法無天了。」"
      ]
    },
    "外冷內熱": {
      visit: [
        "「脈象仍有些氣虛，夜裡別再熬著看帳本了。這幾包安神調理的藥記得按時煎服。」",
        "「我順路經過，見你院裡的燈還亮著，便進來瞧一眼。」"
      ],
      tender: [
        "「旁人的生死我見慣了，唯獨見你受委屈或染病，連握針的手都會發緊。」",
        "「以後不論是傷痛還是懷胎艱辛，都有我在側，你不必一人硬撐。」"
      ],
      topSpeak: [
        "「別繃著身子，我掌心已經捂熱了。疼的話就抓緊我，不許悶著不說。」",
        "「你臉都紅透了……這般敏感，叫我如何能輕易放過你？」"
      ],
      bottomSpeak: [
        "「唔嗯……你手往哪裡摸呢……燈還亮著，先熄了燭火……」",
        "「別再逗我了……快、快些進來吧……」"
      ]
    },
    "溫柔忠犬": {
      visit: [
        "「少主！聽說你近日忙著修繕宗祠，我特意帶了些新採的梅子酒和點心過來。」",
        "「只要少主一句吩咐，不管是巡查農莊還是上山剿匪，我隨時隨地都在。」"
      ],
      tender: [
        "「自從結識少主以來，看你孤身撐起家業一日日好起來，我心裡比誰都歡喜。」",
        "「你別總說連累我……只要能一直留在你身邊，刀山火海我都甘之如飴。」"
      ],
      topSpeak: [
        "「少主……你身上好軟、好香，我是不是太重了？會不會弄疼你？」",
        "「別怕，我會很小心……可我實在太喜歡你了，忍不住想離你更近一點。」"
      ],
      bottomSpeak: [
        "「啊……少主、慢一點……那裡太癢了，渾身都使不上勁了……」",
        "「只要是你想要的，我全都給你……求你再多抱抱我……」"
      ]
    },
    "驕矜風流": {
      visit: [
        "「稀客呀，我還當你整日埋首故紙堆裡，早把我都忘到九霄雲外去了呢。」",
        "「這幅新繪的秋山圖本打算賣給丹陽豪族，既是你來了，便索性送你掛在正房吧。」"
      ],
      tender: [
        "「少拿那套客套話敷衍我！我只要你親口說一句，心裡究竟有沒有我？」",
        "「哼，嘴笨得很，還好長得合我眼緣……過來，讓我靠一會兒。」"
      ],
      topSpeak: [
        "「方才還那麼正經，這會兒眼尾卻紅得像染了胭脂……真好看，再哭幾聲給我聽。」",
        "「別遮臉呀，你這副沉溺模樣，我可要一筆一劃記進心裡。」"
      ],
      bottomSpeak: [
        "「討厭……你怎麼老往那處頂撞……嗯啊……腿都軟了，壞死了你！」",
        "「別鬆手……哼，既然招惹了我，今夜便得好好哄我到天亮才行……」"
      ]
    },
    "偏執深情": {
      visit: [
        "「這幾日你去了城南茶肆？那邊魚龍混雜，下回再出門，必須先遞信讓我陪你。」",
        "「我看過這世間太多背叛與離散，好不容易才再尋見你，絕不許你再從眼皮底下消失。」"
      ],
      tender: [
        "「別人對你好，是圖你們世家將來的聲望；我對你好，是因為沒有你，我連活著都覺得空洞。」",
        "「答應我，不管將來飛黃騰達還是身陷險境，第一個喊的名字永遠是我。」"
      ],
      topSpeak: [
        "「看著我，眼裡只許映出我一個人……身體記住我的溫度了嗎？」",
        "「別想推開。我要把屬於我的印記深深留進你骨血裡，叫你永遠忘不掉。」"
      ],
      bottomSpeak: [
        "「再深一點……讓我確信你真的就在這裡，沒有離開過……」",
        "「嗯……用力抱緊我，就算弄疼我也沒關係，只要你是我的……」"
      ]
    },
    "風流算計": {
      visit: [
        "「算起來，今日這一局我可是把所有籌碼都押在你身上了。家主可別讓我輸太慘啊。」",
        "「商場如戰場，情場亦然。不過對你嘛，我倒很樂意做一回虧本買賣。」"
      ],
      tender: [
        "「笑什麼？我這輩子算得準銀錢利弊，唯獨算不準自己何時對你動了真心。」",
        "「既已入局，便別想全身而退——把你的餘生，也一併押給我吧。」"
      ],
      topSpeak: [
        "「抖成這樣，還說自己定力十足？這場博弈，今晚看來是我贏了。」",
        "「乖，張開點，讓我看看一向冷靜自持的家主大人能失控成什麼模樣。」"
      ],
      bottomSpeak: [
        "「哈啊……算你狠……專挑最磨人的地方折騰，這次我認輸還不行嗎……」",
        "「唔……別笑，再敢戲弄我，明兒便斷了你的商號銀根……啊、慢些！」"
      ]
    },
    "清雅病弱": {
      visit: [
        "「咳……外頭風露重，快進屋暖暖手。你能抽空來看我，我心裡便踏實多了。」",
        "「我這身子骨不爭氣，幫不上朝堂征伐的大忙，唯有替你抄幾卷經書祈福。」"
      ],
      tender: [
        "「從前覺得孤身老死在這深院裡也不足惜，直到遇見你，才貪戀起人間煙火。」",
        "「若能替你誕下麒麟子嗣、延續世家血脈，便是折損幾年壽元我也心甘情願。」"
      ],
      topSpeak: [
        "「別顧慮我身子弱……此時此刻，我只想好好疼惜你，讓你忘了所有苦楚。」",
        "「你的體溫真暖……靠在我懷裡，別亂動。」"
      ],
      bottomSpeak: [
        "「唔……太、太滿了……身子發熱得厲害，求你輕些疼我……」",
        "「嗯啊……別走，抱緊我……今夜只聽你的……」"
      ]
    },
    "桀驁剛烈": {
      visit: [
        "「這點匪患算什麼？等你湊足人馬，我提槍替你踏平黑風寨！」",
        "「少擺那些酸儒客套，陪我喝三大碗烈酒，有什麼心事痛快說出來！」"
      ],
      tender: [
        "「老子這輩子沒服過幾個人，你明明瘦削文弱，骨子裡那股韌勁卻比沙場老兵還狠。」",
        "「誰敢欺負你，先問過我手裡的長槍答不答應！」"
      ],
      topSpeak: [
        "「腰抬起來點，抓穩床柱——今晚定叫你明早連下地的力氣都沒有！」",
        "「聲音這麼好聽，捂著嘴做什麼？放開了喊給我聽！」"
      ],
      bottomSpeak: [
        "「嘶……你這家夥力氣倒不小！來呀，別婆婆媽媽的，痛快點！」",
        "「唔……別捏那裡……可惡，怎麼偏偏在你身下就硬氣不起來了……」"
      ]
    },
    "朗潤赤誠": {
      visit: [
        "「聽說城東書肆進了孤本，我一早便排隊買下來送給你！快瞧瞧合不合心意？」",
        "「無論如今門庭多艱難，我都信總有一天，你的名字會寫進史冊最耀眼的那一頁。」"
      ],
      tender: [
        "「和你在一起的時候，連寒冬的風都覺得暖和。我會一直站在你身後。」",
        "「別總把眼淚憋回心底，難過的時候靠著我肩膀歇會兒吧。」"
      ],
      topSpeak: [
        "「你眼裡亮晶晶的，真好看……我動作會盡量溫柔，要是不舒服就拍我。」",
        "「好暖……我從沒想過，和心愛之人水乳交融竟是這般令人心悸。」"
      ],
      bottomSpeak: [
        "「啊……好燙……我快忍不住了，再抱緊我一點好不好……」",
        "「嗯……叫我的名字吧，聽你喊我，心裡就滿滿當當的……」"
      ]
    },
    "務實忠誠": {
      visit: [
        "「這月的炭火與米糧帳目我替你核過了，省出三十兩銀子，正好拿去修補祖宅屋瓦。」",
        "「別老亂花銀錢請外人吃酒，先把咱們自己的鋪子盤穩了最要緊。」"
      ],
      tender: [
        "「我這人不懂風花雪月，可只要是你交託的家業與心願，我豁出命也會替你守住。」",
        "「算盤能算盡天下利弊，唯獨你這筆帳，我甘願一輩子算不清。」"
      ],
      topSpeak: [
        "「燈燭都點上了，別再想那些煩心帳目……今晚只許想我。」",
        "「抓著我的手臂。別憋氣，順著我來。」"
      ],
      bottomSpeak: [
        "「唔……你、你別鬧了……明日一早還要巡查商鋪呢……啊、慢些……」",
        "「真是敗給你了……輕點揉腰，都酸透了……」"
      ]
    },
    "冷峻權貴": {
      visit: [
        "「我難得撥冗微服前來，你這盞粗茶倒比貴府貢茶更合心意。」",
        "「朝堂之上人人都想踩落水之犬，偏我倒要看看，你究竟能爬到多高的位置。」"
      ],
      tender: [
        "「高處不勝寒，唯有在你這方小院裡，我才不必時時防備枕邊人藏刀。」",
        "「過來，坐到我膝上。這滿城權柄我可以分你一半，只要你心裡裝著我。」"
      ],
      topSpeak: [
        "「身子抖得這麼厲害，還在強裝鎮定？記住今晚是誰讓你如此失態。」",
        "「仰起頭承受著。你是屬於我的，每一寸肌膚皆然。」"
      ],
      bottomSpeak: [
        "「放肆……竟敢這樣按著我……唔……手別移開，繼續……」",
        "「嗯……你若敢把今夜之事說出去半句……嘶、慢些頂撞……」"
      ]
    },
    "端方克制": {
      visit: [
        "「貴族舊案的卷宗我已暗中調閱三卷，線索尚缺關鍵物證，還須你我謹慎行事。」",
        "「君子立身以正，縱使家道中落，切莫因一時忿恨行險誤入歧途。」"
      ],
      tender: [
        "「平生嚴守禮法規矩，唯獨遇見你之後，方知情難自禁四字的分量。」",
        "「若這世道容不下清正之人，我便與你攜手，親手重訂這朝堂規矩。」"
      ],
      topSpeak: [
        "「失禮了……可你靠得這般近，我實在無法再維持平日的克制。」",
        "「告訴我這樣可好？若覺得太重，我便放緩些力道。」"
      ],
      bottomSpeak: [
        "「唔……有違禮數……快把帷帳放下……啊、那裡不行……」",
        "「別咬鎖骨……明日上朝衣領遮不住的……嗯啊……」"
      ]
    }
  };

  function getVoice(personality) {
    return PERSONALITY_DIALOGUES[personality] || PERSONALITY_DIALOGUES["沉穩儒雅"];
  }

  // Opening prologue tailored to Five Dynasties & Sixteen Kingdoms chaos, penniless 0-silver start, and lone survivor backstory
  function buildPrologue(state) {
    const p = state.player;
    const pref = PREFECTURES.find(x => x.id === state.homePrefId) || PREFECTURES[1];
    const era = DYNASTY_ERAS[state.dynastyIndex || 0] || DYNASTY_ERAS[0];
    const skillsText = (p.skills || []).join("、") || "尚待磨礪";
    const giftsText = (p.gifts || []).join("、") || "平實穩重";
    const flawsText = (p.flaws || []).join("、") || "無顯著缺陷";
    return {
      title: `${era.name} · ${state.clanName}身無分文孤子歸來`,
      cg: CG_BANNERS.mansion,
      paragraphs: [
        `天崩五季，十六藩鎮割據稱雄。自大淵王朝土崩瓦解以來，中原如五代更迭般烽火連年，北疆胡漢鐵騎南下、江南衣冠南渡，兵強馬壯者便自立為王，天下十室九空。半年前叛鎮大軍南侵，曾煊赫一方的「${state.clanName}」被迫棄城舉族走難，誰料車隊行至山谷荒道時，竟遭數百名號稱「黑風寨」的悍匪精準截殺。火光衝天，兩位先父與族中長輩拼死斷後，滿門老小盡數葬身血泊，行囊細軟亦遭洗劫一空，唯有年僅 ${p.age} 歲、生就雙色異瞳絕世容顏的${p.name}九死一生逃出重圍。`,
        `輾轉流亡數月後，囊空如洗、身無分文的${p.name}孤身踏回隨機落腳的「${pref.name}（${pref.subtitle}）」殘破祖宅舊址。昔日朱門塢堡如今只剩斷壁殘垣，正房漏雨、宗祠牌位蒙塵，翻遍全身竟連一文碎銀也無，僅餘牆角殘存的粗糧 ${state.resources.grain} 擔與一罐舊傷藥。放眼此郡舉目無親，此刻你尚不識天下任何人，唯有守著一身冰清元陽處子之身，憑著與生俱來的才能「${skillsText}」、天賦「${giftsText}」，背負自身缺陷「${flawsText}」，先往市井打工掙下第一文血汗銀，白手於亂世中求生！`,
        `這方天地皆為男子之世，門閥聯姻、紅塵情緣、孕育嗣續皆由男兒承擔。${p.name}身為「${p.role}」，在殘破宗祠前扶正先祖牌位，點燃半截殘香立下重誓：一要往書肆、碼頭、茶肆、藥堂或松竹館打工營生，掙下銀糧修築塢堡圍牆、收容流民、重振${state.clanName}香火；二要在五季群雄並起之亂世中結交各路才俊、科舉入幕或從軍建功，延續異瞳血脈；三要追查黑風寨與幕後藩鎮權貴，讓滅門血債十倍奉還！`
      ]
    };
  }

  // Intimate encounter detailed narrative generator
  // Supports Top/Bottom/Switch perspective, Yuanyang & Chuzi virginity first-night scenes,
  // Lush 3000+ character sensual & romantic intimacy story builder covering 7 intimate scenes,
  // deep inner monologue, concrete top-insertion & bottom-receiving sensations, personality-driven
  // dialogue & vocalizations, relic play, Yuanyang/Chuzi first nights, pregnant gentle tenderness,
  // lust-surge resonance, enemies-to-lovers tension, role reversal, mutual climax & post-ejaculation visuals.
  function buildIntimacyStory({ state, npc, playerActsAs, sceneKey, relic, usedAphrodisiac, usedFertility, usedContraceptive, pregChance, conceived, receiverIsPlayer, receiverPregnant, receiverOverAge, firstTimeInfo, enemyTension, roleOverride, lustSurge, festivalName = null, isFriendDrunk = false }) {
    const p = state.player;
    const season = state.date.season;
    const envDesc = pick(SEASON_ENV[season] || SEASON_ENV["秋"]);
    const voice = getVoice(npc.personality);

    const topName = playerActsAs === "攻" ? p.name : npc.name;
    const bottomName = playerActsAs === "攻" ? npc.name : p.name;
    const topIsPlayer = playerActsAs === "攻";
    const ft = firstTimeInfo || {};
    const anyFirstNight = !!(ft.topLosesYuanyang || ft.bottomLosesChuzi);
    const isSoulmate = npc.affinity >= 85 && (npc.synergy || 0) >= 50;
    const isRoughMode = !receiverPregnant && (sceneKey === "aphrodisiac" || sceneKey === "drunk");

    const sceneMap = {
      chamber: {
        title: anyFirstNight ? "紅燭初夜 · 元陽處子初合" : "紅燭暖閣 · 帳底溫存",
        open: `暖閣裡早早燃起龍鳳紅燭與沉水薰香，重重緋色鮫綃紗帳自雕花拔步床頂垂落下來，將門外五季亂世的風霜算計盡數隔絕在外。銅鶴香爐裡吐出細軟青煙，暖意順著腳下炭盆緩緩漫過整座內室，紅燭淚沿著銅台蜿蜒凝成溫潤珊瑚。${envDesc}屋內靜得能聽見彼此衣襟摩挲與心跳重疊的聲響，連空氣都彷彿被這層暖橘燭光烘得又軟又燙。`,
        stageMove: `兩人十指緊扣跌入鬆軟的蜀錦大床深處，重重紅帳隨著床架輕微晃動而翻湧起落。${topName}單膝跪進${bottomName}腿間，掌心托起對方修長而微微打顫的大腿架在自己勁瘦腰側，俯身將整個人密不透風地覆壓上去。彼此胸膛嚴絲合縫地緊貼著，細密薄汗順著鎖骨凹陷滑進被褥，每一下深沉而穩健的研磨與撞擊都將床頭垂落的流蘇搖得叮咚作響。`
      },
      spring: {
        title: anyFirstNight ? "霧鎖湯池 · 碧水破身初夜" : "霧鎖湯池 · 水月纏綿",
        open: `後院白玉砌就的暖閣湯池蒸騰著濃密氤氳的白霧，溫熱泉水漫過肩頸，水面漂浮著幾瓣新摘的紅梅與淡淡藥香，連池畔青石也被水氣潤得濕滑發亮。${envDesc}紗燈透過層層水霧映出朦朧暈黃，水珠沿著兩人白皙緊實的肩背與鎖骨緩緩滾落，在微涼夜氣與滾燙池水的交界處激起陣陣令人心悸的酥麻，衣衫早已散落池畔玉階，唯有肌膚在水波間若隱若現。`,
        stageMove: `溫熱泉水成為最曖昧的助興之物，${topName}雙手穩穩托住${bottomName}渾圓滑膩的臀瓣，將人抵在溫潤微涼的白玉池壁之上。隨著腰胯一次次破開水波深頂進去，蕩開的浪花接連拍打在兩人緊貼的小腹與胸口，發出清脆又令人面紅耳赤的拍水聲。水氣蒸得兩人眼尾透出極艷的緋紅，${bottomName}雙腿緊緊勾住對方勁腰，腳尖在水面晃出碎銀般的水光，每一記深埋都激起一圈圈止不住的漣漪。`
      },
      drunk: {
        title: festivalName
          ? (anyFirstNight ? `${festivalName}醉夜初合 · 酒暖破元陽` : `${festivalName}醉夜亂情 · 帳底沉淪`)
          : (anyFirstNight ? "醉酒初夜 · 亂情破元陽" : "醉酒微醺 · 情難自禁"),
        open: festivalName
          ? `外頭仍飄著${festivalName}的絲竹餘韻與淡雅花酒餘香，方才席間幾壺溫熱花雕與佳節陳釀下肚，暖閣裡早已瀰漫著甘醇醉人的氣息。兩人眼尾皆染上抹不去的桃花醉色，吐息發燙得幾乎能灼傷耳垂，白日裡端著的世家禮數與分寸早被烈酒燒成一縷輕煙。${envDesc}傾倒的玉壺在紫檀矮几上滾出幾滴琥珀酒液，誰也無暇顧及，視線在昏紅燈影裡驟然相撞，便如火星跌進乾柴般轟然點燃整室滾燙情火。`
          : `幾壺陳年會稽花雕與桃花釀下肚，暖閣裡瀰漫著清冽醉人的酒香。兩人眼尾皆染上抹不去的桃花醉色，連吐息間都帶著甘醇發燙的酒氣，平日裡在世家朝堂間端著的禮數克制早被烈酒燒得一乾二淨。${envDesc}酒盞歪倒在紫檀矮几上，琥珀色酒液沿著桌緣滴落毯面，誰也顧不上收拾，目光甫一對上便像火星落入乾柴般轟然燒灼起來。`,
        stageMove: `酒勁徹底衝垮了最後一分理智與章法，${topName}眼神暗沉如墨，單手扣住${bottomName}兩隻纖細手腕強硬地壓過頭頂按在錦枕上，另一隻滾燙大掌死死掐住那截一握便軟的細腰。攻勢驟然變得既猛且重，大開大合地將人按在凌亂錦被間反覆深撞，帶著酒香的熱吻粗暴地輾過鎖骨與胸口，留下深深淺淺的紅印，床榻在急促而沉重的肉體拍擊聲裡咯吱微顫。`
      },
      aphrodisiac: {
        title: anyFirstNight ? "春風醉香 · 蝕骨初夜" : "春風醉香 · 蝕骨銷魂",
        open: `西域傳來的合歡醉春散在暖玉香爐裡化作一縷甜膩迷離的異香，順著呼吸悄然融進四肢百骸。血脈裡像燃起了一團壓不滅的暗火，連最輕微的衣料摩擦都令人渾身發燙戰慄，喉頭乾渴難耐，眼底浮起一層揮之不去的瀲灩水霧。${envDesc}此刻什麼門第規矩與冷靜矜持全被滾燙情潮吞沒，唯有彼此相擁貼近才能稍稍止住骨縫裡鑽出的空虛與燥熱。`,
        stageMove: `藥力在血脈深處徹底爆發，理智早已在洶湧情潮裡化為齏粉。${topName}幾乎是失控般地掰開${bottomName}修長雙腿壓向胸口，雙臂青筋微凸地鎖死那具滾燙發顫的身軀，狂風驟雨般沉腰猛力撞擊，每一次都惡狠狠地碾過體內最脆弱敏感的軟肉。異香混著滾燙汗水與曖昧水聲在帳內炸開，逼得${bottomName}連指尖都酥麻到蜷起，只能哭喘著仰頭承接這場近乎失控的佔有。`
      },
      wedding: {
        title: anyFirstNight ? "花燭洞房 · 落紅初夜定終身" : "花燭洞房 · 永結同心",
        open: `喜堂外喧囂賓客漸次散去，洞房內一對龍鳳喜燭燒得正旺，忽然輕輕爆開一朵明亮喜慶的燈花。大紅雲錦鴛鴦被鋪滿雕花喜床，案頭雙鸞合巹杯裡尚留著餘溫醇甜的桂花釀，帳角懸著的並蒂香囊隨夜風輕晃，將滿室映得既莊重又令人心跳失序。${envDesc}脫去繁複的婚服喜冠，眼前人是自此往後要與你共白首、同生死、攜手撐起百年門庭的枕邊道侶。`,
        stageMove: `紅燭光影在錦被上搖曳流轉，${topName}緩緩拉過大紅錦被半遮住彼此交疊的身軀，將${bottomName}嚴嚴實實圈在自己滾燙懷抱裡。這回沒有絲毫敷衍與急躁，每一下起落都既深重又滿含珍重，額頭相抵著交換綿長纏綿的深吻，讓彼此的姓名在濕熱唇齒間反覆低喚。大紅喜帳隨韻律微微起伏，彷彿連這座劫後重生的古宅也在此刻被溫柔填滿。`
      },
      study_desk: {
        title: anyFirstNight ? "書齋初夜 · 墨香破身" : "書齋暗香 · 硯台壓腰",
        open: `午後斜陽透過茜紗花窗落滿書齋，端硯裡新磨的松煙墨散發著微涼清苦的氣息，案頭還攤著未批完的郡縣帳冊與詩卷。本該端肅靜心的書房裡，此刻卻因兩人驟然貼近的呼吸而變得旖旎危險。${envDesc}門栓輕輕一落，衣袂翻飛間將書案邊角壓得微響，白日裡藏在禮法衣冠下的隱秘渴望，在滿室墨香與紙頁沙沙聲中再也按捺不住。`,
        stageMove: `${topName}反手一揮，將案頭幾卷無關緊要的舊書推至一旁，雙手托起${bottomName}的腰臀穩穩抱上那張寬大的黃花梨書案。冰涼光滑的桌面貼上赤裸微燙的腰背，激得${bottomName}渾身輕顫著抱緊對方脖頸。${topName}站在案前分開那雙修長白腿壓向案沿，就著這個居高臨下又一覽無遺的姿勢沉腰深頂，每一次重重沒入都令案頭鎮紙與青瓷筆洗跟著輕輕碰響，滿室斯文墨韻盡化作難耐春色。`
      },
      pavilion_rain: {
        title: anyFirstNight ? "聽雨初夜 · 軒窗落紅" : "聽雨軒窗 · 倚欄纏綿",
        open: `夜雨忽至，細密雨珠噼啪敲打著後園芭蕉與雕花軒窗，帶著草木泥土清氣的涼風從半支起的竹簾縫隙溜進來，吹得案頭孤燈明滅搖曳。窗外煙雨迷濛看不清遠山，窗內卻早已被彼此貼近的體溫烘得滾燙難當。${envDesc}兩人並肩倚在臨水雕花長欄前，衣襟早被微潮夜氣與滾燙手掌揉得散亂，屋簷滴水聲成了掩蓋滿室細碎低喘最好的天然屏障。`,
        stageMove: `${topName}從身後將${bottomName}牢牢壓向微涼的雕花窗櫺，掌心隔著滑落肩頭的素色中衣覆上滾燙胸膛，逼得對方雙手撐住紅漆窗框才能勉強站穩。微涼雨霧隔著半捲竹簾偶爾拂過汗濕的背脊，激起一身細密雞皮疙瘩，而體內深處卻正被灼熱硬挺反覆填滿研磨，冰火兩重天的極致感官衝擊令${bottomName}腰肢發軟，只能咬住下唇試圖將泣吟藏進窗外嘩嘩雨聲裡。`
      }
    };

    const sc = sceneMap[sceneKey] || sceneMap.chamber;
    const paragraphs = [];

    // Paragraph 1: Lush environmental setting & sensory stage
    paragraphs.push(sc.open);

    // Paragraph 2: Deep layered inner monologue (150+ chars, grounded in survival, emotion & lustSurge)
    const tokenPrelude = npc.loveToken ? `解衣相貼之際，兩人貼身珍藏的定情信物「${npc.loveToken}」在微光下輕輕碰響，冰潤觸感喚起往日相知相許的每一寸記憶。` : "";
    const lustNote = lustSurge
      ? `連日來積蓄在心底與血脈裡的春心早已飽脹欲燃，光是被眼前人溫熱指尖無意掃過腕骨，小腹深處便猛地竄起一陣難以壓抑的焦渴與戰慄，恨不得立刻將所有克制拋諸腦後，徹底融入彼此的溫度裡。`
      : `夜色沉沉如水，體內壓抑多時的情潮正隨著對方漸近的氣息一點點翻湧上來，讓人心頭又酸又軟，只想緊緊抱住眼前的真實體溫。`;

    if (enemyTension) {
      paragraphs.push(
        `滅門血仇猶如一柄冷刃懸在頭頂，${p.name}心底明明白白清楚眼前這位黑風寨中人與自家血案牽扯甚深，理當恨入骨髓、拔劍相向。可當${npc.name}帶著危險而灼熱的壓迫感步步逼近，指腹重重摩挲過自己眼尾異瞳時，胸臆間湧上的卻是愛恨撕扯、幾欲失控的致命沉淪。${lustNote}兩人唇舌甫一碰上便帶著近乎報復的啃咬與試探，明明在彼此較勁誰先認輸，呼吸卻在越貼越緊的糾纏裡先亂了節拍。`
      );
    } else if (isFriendDrunk) {
      paragraphs.push(
        `平日裡與${npc.name}本只以知交摯友相稱，對弈論道、把茶言歡皆守著君子分寸，從未想過有朝一日會越過這道清白界線。可今夜${festivalName || "佳節"}佳釀實在醉人，溫熱酒氣蒸得耳廓與心口一起發燙，看著素來熟悉的眉眼在紅燭與醉意裡變得陌生又令人心悸，${p.name}胸臆間竟同時湧起措手不及的驚慌與難以言喻的隱秘悸動。${lustNote}${npc.name}微醺的呼吸沉重地拂過頸側，低啞著嗓音喚出你的名字，那股藏在漫長友誼底下、連彼此都未曾細究過的滾燙牽絆，終於在酒香與夜色裡徹底決堤。`
      );
    } else if (npc.isSwornBrother) {
      paragraphs.push(
        `${tokenPrelude}曾幾何時於香案前焚香歃酒、自許生死與共的八拜金蘭，如今卻在滾燙燭影與微醺酒氣裡徹底越過了兄友分寸。${p.name}望著近在咫尺的${npc.name}，心頭又驚又亂，細細回想這一路並肩擋過刀劍、分擔過朝堂風雨的日日夜夜，才猛然驚覺那份早刻進骨血裡的牽掛與佔有，早已從義氣悄然發酵成難抑的深愛。${lustNote}${npc.name}沙啞著嗓音抵住額頭低喃：${pick(voice.tender)}昔日金蘭之盟在此刻燒作滾燙愛火，兩顆心徹底向彼此敞開。`
      );
    } else if (isSoulmate) {
      paragraphs.push(
        `${tokenPrelude}一路走過亂世霜雪、朝堂冷眼與無數孤立無援的寒夜，${p.name}曾以為滅門之後自己再難向任何人交付真心，直到與${npc.name}並肩撐過一次次風雨，才發覺這世間竟真有一人能看穿自己所有堅強背後的脆弱。${npc.isSpouse ? "既是明媒正娶、共掌中饋的結髮正室，" : (npc.isSideConsort ? "既是深情相守的府中側君，" : "")}此刻燭影搖紅，無須隻言片語，只消一個溫熱凝視便讓心底築起多年的高牆轟然軟化。${lustNote}${npc.name}低沉而溫柔的聲音落在耳畔：${pick(voice.tender)}一句話便燙得眼眶發熱，只願將懷中人揉進骨血裡再無分離。`
      );
    } else if (npc.affinity >= 85) {
      paragraphs.push(
        `${tokenPrelude}回想起孤身逃難踏回殘破祖宅那年冬夜的徹骨寒冷，${p.name}望著近在咫尺的${npc.name}，心頭湧起說不盡的失而復得與滾燙眷戀。世人皆羨慕世家華服與權柄，唯有眼前人懂得自己深夜獨對燈火時的疲憊與孤勇。${lustNote}聽見${npc.name}貼在耳側柔聲低語：${pick(voice.tender)}那份壓在心口許久的重擔悄然卸下，取而代之的是毫無保留的信任，以及想在今夜將彼此徹底交付的灼熱渴望。`
      );
    } else {
      paragraphs.push(
        `${tokenPrelude}兩人雖仍各自背負世家門第與亂世算計，心底尚藏著幾分未曾言明的試探與防備，可四目相接的剎那，空氣裡那股無聲拉扯的曖昧張力卻早已繃到極致。${p.name}望著對方近在咫尺的眉眼，想起這一路獨自掙扎求生的艱辛與孤寂，心防竟在對方滾燙掌心覆上腰際的一瞬悄然潰散。${lustNote}既然亂世朝不保夕，何妨趁今宵良辰醉一回紅塵，哪怕明朝風雨再起，至少此刻懷中人的心跳真切滾燙。`
      );
    }

    // Paragraph 3: Situational context (pregnancy care / role override) + natural banter & undressing
    const situationalLines = [];
    if (receiverPregnant) {
      situationalLines.push(`念及${bottomName}如今腹中正孕育著${state.clanName}的新生血脈，${topName}眉眼間平添了十倍珍重與克制，特意在身後墊上兩隻厚軟鬆彈的蜀錦靠枕，又起身將暖閣銅爐撥得更暖幾分，俯身極輕地吻過對方微紅眼尾低聲哄道：「莫怕，我一定放慢力道、小心護著小腹，斷不會傷著你與孩兒半分。」`);
    }
    if (roleOverride) {
      situationalLines.push(`兩人平日裡皆有固守的攻受本位，今夜卻因情深意重或藥香難耐甘願為彼此破例反轉。${bottomName}眼底閃過一抹罕見的驚詫與羞惱，耳廓瞬間燒得通紅，卻終究在對方滾燙綿密的吻與低啞哄勸下緩緩鬆開攥緊衣襟的指節，咬著下唇任由${topName}俯身將自己徹底壓進溫軟錦被深處。`);
    }
    const undressLine = `隨著最後一句低笑消散在唇齒之間，${topName}骨節分明的手指順著${bottomName}的玉帶暗扣緩緩勾開，腰間環珮叮噹墜落軟毯。外袍與素白中衣被一層層褪至臂彎，露出如上好羊脂玉般細膩光潔的肩頸與線條清瘦卻暗藏韌勁的腰背。${bottomName}呼吸微亂，指尖也帶著薄汗伸進對方領口，摸索著褪去束縛的玄錦外衫，當兩具溫熱赤裸的軀體毫無阻隔地緊密貼合在一起時，彼此胸膛劇烈起伏的心跳彷彿瞬間融成了同一個頻率，一陣細密酥麻自相觸的每一寸肌膚蔓延至四肢百骸。`;
    paragraphs.push(`${situationalLines.join("")}${undressLine}`);

    // Paragraph 4: Deep kissing, tactile body exploration & breath escalation
    const kissLine = isRoughMode
      ? `${topName}再難按捺胸臆翻湧的燥熱，一隻手扣住${bottomName}後腦，滾燙唇瓣幾乎帶著掠奪意味重重覆上去，舌尖強勢撬開微顫的齒關長驅直入，追逐著對方閃躲的軟舌肆意糾纏吮吸。津液來不及吞嚥，沿著嫣紅唇角牽出一縷晶瑩銀絲，在昏黃光影下顯得格外靡麗。${bottomName}被吻得喘不過氣，喉間溢出幾聲含糊脆弱的嗚咽，卻仍本能地仰起脖頸迎合這場讓人頭暈目眩的深吻。`
      : `${topName}的吻由淺入深，先是珍而重之地啄吻過對方微濕的眼睫與泛紅鼻尖，隨即溫柔含住那兩片柔軟微涼的唇瓣細細吮磨，舌尖描摹過唇縫後緩緩探入，與對方濕軟舌尖溫存交纏。濕熱氣息交融難分，細微而清晰的水聲在安靜內室裡不斷放大，攪得兩人耳根發熱、呼吸漸漸凌亂。`;

    paragraphs.push(
      `${kissLine}一吻方歇，${topName}滾燙的唇便順著對方線條優雅的頸側與微凸喉結一路向下游走，齒尖偶爾輕咬敏感的鎖骨凹陷，留下幾朵曖昧嫣紅的吻痕。溫熱微糙的掌心沿著緊繃的脊線反覆愛撫，一路向下揉捏過兩點早已在情動間顫巍巍挺立的殷紅茱萸，又滑過緊實平坦的小腹與敏感腰窩。每當指腹惡劣地捏弄打轉，${bottomName}便止不住地輕弓起腰身，喉間滾出細碎軟糯的抽氣聲，潔白肌膚上泛起一層薄粉紅潮，細汗順著鬢角緩緩滑入枕畔。`
    );

    // Paragraph 5: Intimate Relic Play OR Bare-Hand Oil Prep + Detailed Finger Opening (with Chuzi virgin care)
    let relicProse = "";
    if (relic) {
      const relicDetails = {
        relic_oil: `案頭備好的「沉水香玉露油」正透著溫潤暖意，${topName}倒出滿滿一掌清亮香油，雙手搓熱後均勻抹遍${bottomName}的大腿內側、緊實臀肉與最隱秘的褶皺深處，沉水冷香混著滾燙體溫蒸騰開來，令每一寸肌膚都變得如絲緞般滑膩生光。`,
        relic_ribbon: `案頭那條「鮫綃紅綾帶」柔滑勝雪，${topName}含笑將紅綾輕柔卻不容掙脫地纏繞在${bottomName}纖細雙腕間繫成活結，一端高高引向床柱。緋紅絲緞映著如玉皓腕與微紅眼尾，些許受制於人的無力感反而激起${bottomName}骨子裡更洶湧的羞恥與戰慄。`,
        relic_incense: `床頭「暖玉合歡爐」裡正嫋嫋升起催人心醉的溫甜薰香，將周遭空氣烘得暖融粘稠。香氣鑽入鼻端，令兩人每一次呼吸都格外綿長滾燙，連指尖輕觸都彷彿帶了微弱電流，直往心尖最軟處鑽去。`,
        relic_bell: `${topName}俯身握住${bottomName}白皙精緻的腳踝，親手替他繫上一對「鎏金玉踝鈴」。冰涼金飾貼上滾燙肌膚激得腳背微微繃直，只要雙腿稍一顫動或被頂得晃蕩，清脆細碎的鈴聲便會在帳內叮噹作響，羞得${bottomName}耳尖幾乎滴血。`,
        relic_jade_rod: `早早以溫水浸得暖融融的「羊脂暖玉勢」被塗滿透亮香油，${topName}先以溫熱玉端在${bottomName}緊緻幽口外緣細細打轉按壓，待那處軟肉羞怯張合後再一點點旋入開拓，玉質獨有的微硬圓潤觸感精準刮過敏感壁壘，激起陣陣失控輕喘。`,
        relic_brush: `${topName}拾起案頭「狼毫點絳筆」，蘸取溫熱花露沿著${bottomName}滾燙鎖骨、胸口與敏感小腹慢條斯理地勾畫題字。細軟狼毫掃過緊繃皮膚帶起一陣陣癢到骨頭裡的酥麻，逼得${bottomName}縮腰躲閃卻又被牢牢按回懷中，笑罵裡全變了調的軟吟。`,
        relic_winecup: `${topName}舉起「雙鸞合巹杯」淺啜一口溫甜花釀，俯身吻住${bottomName}將醇美酒液渡入對方口中，未及吞嚥的晶瑩酒珠順著下巴滑落鎖骨，又被滾燙舌尖一點點舔舐乾淨，醉意與慾火頃刻難分彼此。`,
        relic_mirror: `床側早早擺好的「菱花鎏金鏡」將錦帳內交纏相擁的春色纖毫畢現地映入眼底。${topName}故意托起${bottomName}下巴讓他看著鏡中自己眼尾泛紅、衣衫半褪的動情模樣，羞赧與視覺刺激交織，令體內敏感處愈發濕熱難耐。`,
        relic_feather: `${topName}執起「孔雀翠羽拂」，以輕盈羽尖若有似無地拂過${bottomName}敏感的耳垂、側腰與大腿內側軟肉，那種抓心撓肝卻又搔不到癢處的細密刺激，逼得${bottomName}雙腿微顫發軟，眼尾泛淚地主動攀住對方肩頭求饒。`,
        relic_chain: `觸膚微涼的「銀絲鏤空鐲」輕輕扣上${bottomName}修長手腕，細碎銀鏈隨著每一次抬手喘息發出微不可察的清鳴。冰冷金屬與灼熱體溫的強烈反差，令這場親密平添了幾分偏執佔有與無處可逃的沉溺。`,
        relic_beads: `經溫水潤熱的「暖玉連心珠」抹滿香油，${topName}耐著性子將一顆顆圓潤玉珠輕緩送入${bottomName}濕軟深處再緩慢抽拉，每過一顆都令內壁軟肉緊緊咬合戰慄，徹底將深處撩撥得又酸又漲、汁水淋漓。`,
        relic_brocade: `身下鋪展的「雲錦鴛鴦被」柔軟光滑，蜀錦暗紋摩挲著發燙赤裸的背脊，將滿身溫熱牢牢鎖在方寸錦帳之間，令每一次翻覆纏綿都如新婚燕爾般溫存銷魂。`
      };
      relicProse = relicDetails[relic.id] || `案頭備好的「${relic.name}」派上了用場，${topName}借著這件紅塵秘器沿著${bottomName}敏感的鎖骨、腰窩與大腿內側細細描摹撩撥，冰涼與溫熱交替的奇異刺激立時激起一陣難以自抑的輕顫。`;
    } else {
      relicProse = `${topName}取過床頭溫熱的沉香茶油，指尖沾滿瑩潤油露後沿著${bottomName}修長腰側一路滑向微顫的腿根，大掌輕揉著微涼卻緊實的臀肉，待掌心將那片細膩肌膚捂得滾燙發紅，才緩緩將指腹貼上那道藏在幽暗深處的羞澀入口。`;
    }

    const fingerPrep = ft.bottomLosesChuzi
      ? `${bottomName}至今仍守著冰清玉潔的處子之身，從未容任何外人觸碰過半分隱秘處。當那根沾滿暖油的指節剛抵上生澀緊閉的窄口時，${bottomName}登時倒抽一口涼氣，整具身子繃得如拉滿的弓弦，耳根、脖頸連同眼尾瞬間燒得一片緋紅，十指死死揪住身下錦被微微發抖。${topName}見狀心疼又愛極，忙俯身吻去他唇邊細碎的抽氣，放輕語氣一聲聲喚著他的名字耐心安撫，待緊繃稍緩才極盡溫柔地先探入一指緩慢撐開，又循序漸進添至兩指、三指細細按揉擴張，直到緊澀幽徑漸漸軟化濕潤、不再抗拒地微微吞吐著指節。`
      : `沾滿溫熱香油的修長手指輕緩按開緊緻柔韌的褶皺，先探入一指細細塗抹潤滑，很快又添作兩指、三指在溫熱濕軟的甬道裡輕輕撐開轉動。熟稔彼此身體的${topName}很快便準確尋到了內壁深處那塊微凸的軟肉，指腹刻意彎起力道輕刮按壓，登時激得${bottomName}小腹猛然一緊，腳背綳直著從喉底溢出一聲甜膩發顫的低哼，溫熱內壁本能地分泌出更多濕潤清液，將探入的指節絞得又滑又熱。`;

    paragraphs.push(`${relicProse}${fingerPrep}`);

    // Paragraph 6: Crucial Detailed Penetration — BOTH Top Inserting AND Bottom Being Inserted Sensations (zero mechanical words)
    const entryOpen = ft.bottomLosesChuzi
      ? `待到未經人事的緊緻入口在耐心開拓下漸漸變得柔軟濕熱、不再乾澀，${topName}緩緩抽出沾滿水光的指節，分開${bottomName}微微打顫的修長雙腿，扶著早已蓄勢待發、滾燙硬挺的昂揚輕輕抵在守候多年的處子關隘處。他俯身吻住對方汗濕的額角，低聲柔語令懷中人放鬆呼吸，隨後腰胯穩穩向前一沉，一寸一寸極盡克制地破開那道緊澀窄口緩緩沒入。初破處子之身的剎那，一陣細微撕裂般的酸脹刺痛沿著緊繃邊緣傳開，${bottomName}忍不住仰起修長脖頸低呼出聲，眼角頓時滾落兩滴晶瑩生理淚珠，身下素白錦帕間也悄然暈開幾點殷紅落紅，見證著冰清處子之身從此徹底交付予眼前人。`
      : `待到幽口在指尖愛撫下變得濕軟微張、難耐地輕輕翕動，${topName}抽回沾滿清亮水色的手指，將早已滾燙發脹、青筋微凸的灼熱昂揚穩穩抵住那處入口，先借著水液在敏感褶皺間輕輕磨蹭了兩下，隨即伴隨著兩人同時響起的一聲壓抑長喘，沉腰一點點撐開緊窒濕軟的壁壘、毫無保留地深埋進去。`;

    const topInsertSensation = ft.topLosesYuanyang
      ? `對守持純粹元陽多年的${topName}而言，這是此生頭一回真正沒入戀人溫熱身體的最深處——甫一破開那道緊緻窄門，滾燙得近乎灼人的層層軟肉便毫無保留地從四面八方緊密包裹上來，既生澀緊窒得像要將他生生箍斷，又隨著對方的戰慄一圈圈溫柔吸附搏動。前所未有的極致銷魂快感如電流般自腰眼轟然炸開，順著脊骨直衝天靈，逼得向來克制自持的${topName}額角青筋微跳、呼吸驟然粗濁，竟停在深處足足數息不敢輕動，唯恐一動便失了所有分寸。`
      : `對身為攻方的${topName}而言，一寸寸推進的每分每毫都是極致的感官折磨與享受——那方濕熱窄道緊緻得驚人，柔嫩的內壁褶皺層層疊疊地箍緊滾燙硬挺，每深入一寸便能清晰感覺到體內柔滑軟肉急切地吸附絞纏上來，將頂端包裹得密不透風，連對方細微的抽氣與痙攣都能透過內壁的溫熱脈動傳遞到他身上。酥麻酸爽自下腹直竄脊髓，逼得${topName}喉結劇烈滾動，從胸腔深處溢出一聲低沉沙啞、滿含饜足與渴求的悶哼。`;

    const bottomInsertSensation = ft.bottomLosesChuzi
      ? `而初承雨露的${bottomName}更是渾身如過電般戰慄不止——初入時的緊澀脹痛與被徹底撐開的異物感很快在滾燙體溫與溫柔安撫中化作排山倒海的酸軟脹滿。他能清清楚楚感覺到那根灼熱硬挺在自己身體裡一點點開疆拓土，將每一道生澀軟肉熨帖得發燙發麻；待到最飽滿滾燙的頂端終於不偏不倚抵上深處那塊軟嫩敏感處輕輕一磨，一股從未體會過的滅頂電流驟然自小腹炸向指尖與腳趾，逼得他眼底瞬間漫上水霧，雙手無助地死死揪緊對方肩頭。`
      : `而身下承受著一切的${bottomName}，更是清晰體會到那股灼熱硬實的龐然存在如何將自己緊緻的入口一寸寸撐至極限。充盈飽滿的脹意順著濕熱壁壘直抵小腹最深處，既帶著微微發酸的羞恥沉墜感，又在對方緩緩推進、滾燙頂端精準擦過體內那點柔嫩凸起的瞬間，轟然炸開一陣令頭皮發麻的滅頂快感！雙腿登時軟得合不攏，潔白腳趾不受控地緊緊蜷縮起來，滾燙汗珠順著緋紅臉頰滑落鎖骨，整個身子都被這場徹底的填滿釘在了雲端。`;

    paragraphs.push(`${entryOpen}${topInsertSensation}${bottomInsertSensation}`);

    // Paragraph 7: Personality-Specific Dialogue & Authentic Broken Moans
    const npcDialog = topIsPlayer ? pick(voice.bottomSpeak) : pick(voice.topSpeak);
    const playerReply = topIsPlayer
      ? `「別咬著唇忍著……叫出來給我聽。${npc.name}，你裡頭咬得這麼緊，讓我怎麼捨得慢下來……」`
      : `「唔……${npc.name}……別、別只磨那一處……太脹了……慢一點……啊嗯……」`;

    paragraphs.push(
      `兩人緊密相連得再無半分縫隙，短暫停頓適應過後，${topName}便開始緩慢抽出大半再穩穩深頂到底。每一次抽離都帶出細嫩泛紅的內壁微翻，發出濕潤黏膩的水聲，而緊接而來的深重沒入又將滿腹空虛徹底填滿。${npc.name}眼尾浸著晃動水光，聲音微顫破碎地從微張唇間溢出來：${npcDialog}${p.name}聞言胸口一燙，氣息紊亂地低聲回應：${playerReply}帳內再無白日裡客套克制的世家辭令，只剩最坦誠赤裸的情話與止不住的軟糯呻吟交織迴盪。`
    );

    // Paragraph 8: Scene-Specific Choreography & Rhythm Shift (with gentle prenatal override)
    if (receiverPregnant) {
      paragraphs.push(
        `因時刻記掛著${bottomName}腹中孕育的世家骨血，${topName}中途小心翼翼將人轉成側臥依偎的姿態，自己從身後緊密貼合環抱住那具微暖的身軀，一隻手始終穩穩托護在對方微微隆起的小腹下方避免受半分壓迫，另一手輕抬起對方纖細修長的大腿微微分開。沒有急躁狂暴的深撞，取而代之的是綿長、穩重而又恰到好處的緩慢淺抽與深處打轉輕碾。這般極盡溫柔的磨人節奏反而將每一分快感拉得無比細長，激得${bottomName}靠在寬闊溫熱的懷裡軟成一灘春水，回過頭去主動尋著唇瓣索吻，低泣著喚著對方的名姓。`
      );
    } else {
      paragraphs.push(sc.stageMove);
    }

    // Paragraph 9: Escalation, Intense Vocalizations, Sweat, Scratches & Mutual Surrender
    const intenseMoan = isRoughMode
      ? `「啊嗯……太快了……受不了了……唔啊……頂得太深了……慢、慢些……啊啊——」`
      : `「嗯啊……那裡……別總頂那裡……好脹……唔嗯……再、再深一點……啊……」`;

    paragraphs.push(
      `隨著律動愈發緊密急促，帳內早已被交錯凌亂的喘息、肌膚相撞的清脆聲響與壓不住的嬌軟浪吟徹底填滿。${intenseMoan}破碎綿軟的叫床聲隨著每一次深重頂弄斷斷續續灑落枕邊，尾音帶著令人心碎又心動的哭腔。${bottomName}眼底水霧朦朧失了焦距，白皙胸膛隨劇烈呼吸起伏不定，沾滿薄汗的雙臂緊緊攀纏住${topName}結實滑膩的肩背，修剪圓潤的指尖無意識陷進皮肉裡劃出一道道淡紅曖昧的抓痕。汗珠從${topName}緊鎖的眉骨滑落，一滴滴砸在懷中人滾燙的鎖骨與小腹上，順著緊實腰線滾入相連處激起更濕滑的泥濘水聲。兩人徹底卸下所有世家風儀與矜持，只憑著最原始熾烈的本能與深愛彼此索取、彼此沉溺。`
    );

    // Paragraph 10: Approaching the Summit — Coiling Climax Tension for Both Sides
    paragraphs.push(
      `情潮終於在反覆精準的碾磨撞擊中攀向無可挽回的頂峰。${topName}只覺那方濕熱花穴愈發炙燙，層層內壁不再規律舒張，而是開始一陣陣急促紊亂地收縮緊咬，像一張滾燙的絲絨柔網死死箍住他不肯放開，逼得他太陽穴突突直跳，下腹積蓄的熱流洶湧翻騰、再難自持，喉間滾出低沉壓抑的粗喘。而懷中的${bottomName}更早已到達承受極限，小腹深處像盤踞著一團越收越緊的白熾電流，每一次深頂擦過內裡紅心都令眼前閃過大片耀眼白光，修長脖頸無力向後仰成極致脆弱的弧度，前端早已溢滿清亮晶瑩的愛液，在緊貼摩擦的小腹間拖曳出一片濕滑水光，整個人如狂浪中的一葉扁舟般劇烈顫抖著，口中只剩帶著嗚咽的破碎呼喚。`
    );

    // Paragraph 11: Mutual Climax & Deep Internal Ejaculation (with Yuanyang burst if first time)
    const climaxYuanyang = ft.topLosesYuanyang
      ? `那陣密密麻麻、近乎榨乾魂魄的致命絞吸徹底擊潰了${topName}守持多年的最後一道防線——積蘊半生的純粹元陽在此刻如決堤熔金般轟然迸發！${topName}發出一聲低沉沙啞、近乎壓抑不住的長哼，雙臂鐵箍般將懷中顫抖泣喘的愛侶死死鎖入懷中，腰胯重重頂到最無可再深的盡頭，隨即隨著體內一波強過一波的劇烈脈動，將滾燙濃稠的初泄元陽毫無保留地全數傾瀉灌注進最深處，灼熱白濁一波接一波拍打在顫抖不止的敏感內壁之上，直將那方緊緻腹腔填得又熱又滿。`
      : `那陣密密麻麻、直擊靈魂的劇烈絞吸徹底沖垮了${topName}最後一絲自持——他喉間滾出低沉性感的沙啞悶哼，扣緊懷中人汗濕纖腰猛然沉身頂至最深處，緊貼著那塊劇烈痙攣的敏感軟肉徹底釋放！滾燙濃稠的精液隨著猛烈搏動一股接一股盡數傾瀉灌注進溫熱幽深的腹腔之中，滾燙熱流沖刷過最脆弱的內壁，引得${bottomName}小腹一陣陣敏感收縮，發出一聲綿長微弱、幾近昏厥的銷魂吟哦。`;

    paragraphs.push(
      `「啊——！不、不行了……要去了……嗯啊啊——！」${bottomName}渾身劇烈弓起，纖細腳趾緊繃得泛白，在一聲拔高而綿長、帶著甜膩哭腔的絕頂浪吟中率先登上了雲端極樂！前端劇烈抖動著，接連噴灑出數股滾燙清白的熱液，稀稀落落濺滿了彼此劇烈起伏的小腹、胸口與緊貼的大腿內側，與此同時，體內深處更因滅頂快感一陣陣不受控地瘋狂痙攣絞緊。${climaxYuanyang}兩具被汗水浸透的軀體在餘韻浪潮裡緊緊相擁震顫，唇舌依舊難捨難分地輕啄著，久久聽得見彼此如雷鼓般狂跳的心聲。`
    );

    // Paragraph 12: Post-Climax Withdrawal, Semen Outflow & Sensual Visuals
    const redMarkVisual = ft.bottomLosesChuzi
      ? `伴隨著一聲輕微濕滑的「啵」聲，那道早已充血紅腫、微微合不攏的柔嫩穴口頓時兜不住滿溢的濃精，幾縷滾燙濃稠的乳白濁液混著幾絲初夜淡粉落紅緩緩湧了出來，順著白皙微顫的大腿內側蜿蜒流淌，滴落在凌亂緋紅錦被上暈開大片濕痕。`
      : `伴隨著一聲清晰濕軟的水聲，那道已被徹底疼愛至充血紅腫、一時難以合攏的嬌嫩穴口再也兜不住過滿的熱液，濃稠溫熱的乳白精液立刻一縷接一縷地緩緩溢出，順著泛紅打顫的腿根與大腿內側滑落下去，將白皙細膩的腿肉染得一片濕滑發亮。`;

    paragraphs.push(
      `許久之後，狂風驟雨般的喘息才漸漸平息下來。${topName}俯身溫柔吻去${bottomName}額際汗濕的碎髮與眼角未乾淚痕，戀戀不捨地緩緩退開身軀。${redMarkVisual}放眼望去，${bottomName}滿身皆是深淺錯落的曖昧紅印與未乾薄汗，平坦小腹、微張腿間乃至身下錦被處處佈滿了彼此交歡留下的晶瑩白濁，濃郁而曖昧的麝香混著殘燭沉香瀰漫整座暖閣，勾勒出一幅香艷旖旎、令人看一眼便心頭再次發燙的春宵絕色圖景。`
    );

    // Paragraph 13: Tender Aftercare, First-Night & Conception / Pregnancy Epilogue
    const pctText = Math.round(pregChance * 100);
    const firstNightTag = anyFirstNight
      ? `【初夜締結 · ${ft.topLosesYuanyang && ft.bottomLosesChuzi ? "元陽處子雙交" : (ft.bottomLosesChuzi ? `${bottomName}初破處子` : `${topName}初泄元陽`)}】此番珍貴初夜令兩人羈絆深植骨血，額外獲好感 +8、默契 +7。`
      : "";
    const lustTag = lustSurge ? "【春心銷魂倍增】多日積蓄的情潮盡情宣洩，本回好感額外 +15%、默契 +10%、情意額外 +2，身心歸於慵懶饜足。" : "";

    if (conceived) {
      const targetWho = receiverIsPlayer ? `${p.name}（你自己）` : `${npc.name}`;
      paragraphs.push(
        `${firstNightTag}${lustTag}【溫存餘韻 · 喜結珠胎】事後${topName}赤著腳下榻取來早已溫在炭盆旁的清水與柔軟錦帕，極盡輕柔地替昏昏欲睡的${bottomName}擦淨腿間流出的殘液與滿身香汗，再將人嚴嚴實實裹進乾燥鬆暖的雲錦被中，低頭親了親對方泛紅的鼻尖輕拍哄睡。就在這場深情熾烈的內射交融之中（本次受孕機率 ${pctText}%${usedFertility ? "，已服麒麟送子湯加持" : ""}${anyFirstNight ? "，元陽初合先天胎象 +8" : ""}），溫熱新脈已悄然在${targetWho}腹中落地生根——一段承襲雙色異瞳的新生世家血脈就此孕育！`
      );
    } else if (receiverPregnant) {
      paragraphs.push(
        `${firstNightTag}${lustTag}【孕期溫存 · 安胎護脈】餘韻未散，${topName}早已體貼端來溫水與軟帕細細替${bottomName}清理乾淨，換上一件寬鬆柔軟的素紗中衣，再拉過雲錦暖被將人輕輕圈回懷中。溫熱大掌極為珍重地覆上對方微隆的小腹感受細微胎動，貼著耳畔輕聲商量著日後孩兒抓周取名與教養的點點滴滴，直到懷中人安穩沉睡。（${sceneKey === "drunk" ? "孕期微醺略顯勞累，胎象 -4，建議日後改擇暖閣靜溫存" : "輕憐蜜愛安神護脈，胎象 +2"}。）`
      );
    } else if (receiverOverAge) {
      paragraphs.push(
        `${firstNightTag}${lustTag}【溫存餘韻 · 攜手白頭】燭淚漸漸堆成溫潤紅珊瑚，${topName}細心替${bottomName}拭去身上汗跡與濃液後熄去外燈，兩人在雲錦被中十指相扣、依偎著細數半生並肩走過的亂世風雨。歲月沉澱下的愛意比年少熾烈時更顯醇厚深長。（${bottomName}已過適孕之齡，兩人純享魚水溫存之樂。）`
      );
    } else if (usedContraceptive) {
      paragraphs.push(
        `${firstNightTag}${lustTag}【溫存餘韻 · 玉露避子】紅燭燃過半寸，${topName}細心用溫帕拭淨${bottomName}腰腹與腿間沾染的汗水與白濁，又自紫銅小爐上端來一碗早已溫好的「玉露避子湯」，親自吹涼一勺勺餵入微喘的懷中人口中。淡淡草木清香壓下了滿室甜膩，兩人相擁著低語片刻，既享盡銷魂蝕骨之歡，亦穩妥避開了此時不宜添丁的顧慮。（已服玉露避子湯，本次受孕機率 0%，安全無虞。）`
      );
    } else {
      paragraphs.push(
        `${firstNightTag}${lustTag}【溫存餘韻 · 枕畔私語】紅燭燃過半寸，${topName}細心用溫帕拭淨${bottomName}腰腹與腿間沾染的汗水與白濁，隨後重新鑽進暖被將軟綿綿的懷中人嚴實摟緊。兩人貼著微燙臉頰說了許久無關朝政的體己閒話，笑聲輕軟散入靜夜，方在滿室餘香裡相擁沉沉入夢。（本次被內射方為${bottomName}，受孕判定機率 ${pctText}%，暫未受孕。）`
      );
    }

    return {
      title: `${receiverPregnant && !anyFirstNight ? "孕期溫存 · 輕憐蜜愛" : sc.title} · ${p.name} × ${npc.name}`,
      cg: sceneKey === "wedding" ? CG_BANNERS.wedding_banquet : (sceneKey === "spring" ? CG_BANNERS.spring : (sceneKey === "study_desk" ? CG_BANNERS.study : (sceneKey === "pavilion_rain" ? CG_BANNERS.secret_pavilion : CG_BANNERS.chamber))),
      paragraphs
    };
  }

  // Full 3,500+ character sensory-rich vernacular narrative for multi-partner (3P / 4P) protagonist intimacy
  // Supports all 3 formations: all_bottom (multiple tops loving protagonist), all_top (protagonist loving multiple bottoms),
  // and versatile (protagonist both penetrated and penetrating in tandem/rotation), with concrete sensations, dialogue, moans, climaxes & outflow.
  function buildNpIntimacyStory({
    state, partners, formation, topNpcs, bottomNpcs, sceneKey, relic,
    usedAphrodisiac, usedFertility, usedContraceptive,
    conceivedRecords, anyReceiverPregnant, anyFirstNight, firstTimeSummary,
    lustSurge, allSpouses, sharedConsorts = [], otherTops = [], playerAlsoTops = false, playerAlsoBottoms = false
  }) {
    const p = state.player;
    const season = state.date.season;
    const envDesc = pick(SEASON_ENV[season] || SEASON_ENV["秋"]);
    const pNames = partners.map(n => n.name);
    const totalCount = partners.length + 1;
    const groupLabel = totalCount >= 4 ? "四人同衾" : "三人同衾";
    const partnerJoin = pNames.join("、");
    const pA = partners[0];
    const pB = partners[1];
    const pC = partners[2] || null;
    const vA = getVoice(pA.personality);
    const vB = getVoice(pB.personality);
    const vC = pC ? getVoice(pC.personality) : null;
    const isRough = !anyReceiverPregnant && (sceneKey === "aphrodisiac" || sceneKey === "drunk");
    const isShareConsort = formation === "share_consort" && sharedConsorts.length > 0 && otherTops.length > 0;
    const scLead = isShareConsort ? sharedConsorts[0] : null;
    const scSecond = isShareConsort && sharedConsorts[1] ? sharedConsorts[1] : null;
    const otLead = isShareConsort ? otherTops[0] : null;
    const otSecond = isShareConsort && otherTops[1] ? otherTops[1] : null;
    const scTitle = scLead ? (scLead.isSpouse ? "正室" : "側君") : "伴侶";

    const topLead = (topNpcs && topNpcs[0]) || pA;
    const topSecond = (topNpcs && topNpcs[1]) || (formation === "all_bottom" ? pB : null);
    const topThird = (topNpcs && topNpcs[2]) || null;
    const botLead = (bottomNpcs && bottomNpcs[0]) || pA;
    const botSecond = (bottomNpcs && bottomNpcs[1]) || (formation === "all_top" ? pB : null);
    const botThird = (bottomNpcs && bottomNpcs[2]) || null;

    const sceneCfg = {
      chamber: {
        title: allSpouses ? `紅帳共歡 · ${groupLabel}` : `錦帳承歡 · ${groupLabel}`,
        cg: CG_BANNERS.np_chamber,
        open: `寬闊的紫檀拔步大床四面垂落著層層疊疊的緋紅鮫綃紗帳，銅鶴香爐裡細細吐出溫軟纏綿的沉水薰香，兩側紅燭將整座暖閣映得流光溢彩。${envDesc}平日裡只容兩人依偎的錦帳深處，今夜卻同時容納了${p.name}與${partnerJoin}共${totalCount}道修長俊逸的身影。酒盞早已擱在紫檀矮几上，衣香、炭暖與漸漸升溫的男子體氣在帳內交織蒸騰，每一次低眉對視都像火星濺進乾柴，把滿室靜謐徹底烘得滾燙迷離。`
      },
      spring: {
        title: `湯池共浴 · ${groupLabel}`,
        cg: CG_BANNERS.spring,
        open: `後院白玉砌就的暖閣大湯池正蒸騰著濃密如雪的白霧，溫熱泉水漫過眾人緊實白皙的鎖骨，水面漂浮著新摘的紅梅花瓣與淡雅藥香。${envDesc}四盞宮燈透過水霧投下朦朧暈黃，${p.name}被${partnerJoin}簇擁在溫潤水波中央，幾具修長勻稱的男兒身軀在霧氣裡若隱若現。滾燙池水順著寬肩與窄腰滑落，激得水波輕晃拍岸，微涼夜氣與炙熱肌膚相貼的瞬間，幾道灼熱呼吸早已在水汽間悄然交纏在一處。`
      },
      drunk: {
        title: `醉夜同衾 · ${groupLabel}`,
        cg: CG_BANNERS.np_chamber,
        open: `花廳夜酌方歇，幾壇陳年會稽花雕與桂花清釀早已把滿室燻得酒香四溢。${envDesc}${p.name}與${partnerJoin}皆飲得眼尾泛起抹不去的緋紅醉色，平日裡端在眉宇間的世家清貴與分寸全被烈酒燒得所剩無幾。幾人半扶半擁著跌入鋪滿狐裘與緋色蜀錦的寬大軟榻，滾燙酒氣混著急促吐息彼此撲面，誰也沒有鬆開拉住衣袖的手，只順著滾沸血脈把這場荒唐又銷魂的醉夜越推越深。`
      },
      study_desk: {
        title: `書齋秘歡 · ${groupLabel}`,
        cg: CG_BANNERS.study,
        open: `書齋內四壁書架高聳，松墨清香與淡淡檀煙在燭影裡緩緩浮動，長條黃花梨書案上猶攤著未收的詩箋與玉鎮紙。${envDesc}夜漏深沉，門閂早已悄然落緊，${p.name}與${partnerJoin}擠在燭火搖曳的案畔與軟榻之間，幾雙灼熱的目光肆無忌憚地在彼此微敞的衣襟上流連。墨香本該清雅端方，此刻卻偏偏成了最令人血脈僨張的催情引子，讓這場多人相擁的書齋秘歡添了幾分禁忌又滾燙的戰慄。`
      },
      pavilion_rain: {
        title: `聽雨共枕 · ${groupLabel}`,
        cg: CG_BANNERS.secret_pavilion,
        open: `簷外細雨淅淅瀝瀝敲打著芭蕉與青瓦，臨水軒閣裡厚重的織金錦簾已悉數垂下，唯留半扇雕花窗透進濕潤清涼的雨氣。${envDesc}窗外風雨蕭瑟，閣內寬榻卻鋪滿鬆軟厚褥、炭盆烘得暖意融融。${p.name}與${partnerJoin}相擁偎在一處避寒取暖，雨聲恰好遮掩了室內的低喘與衣帶滑落聲，幾具溫熱軀體越靠越緊，很快便將微涼雨夜燒成了春潮翻湧的銷魂溫柔鄉。`
      },
      wedding: {
        title: `錦帳合歡 · ${groupLabel}`,
        cg: CG_BANNERS.wedding_banquet,
        open: `龍鳳喜燭在鎏金燭臺上燃得正旺，大紅百子被鋪滿寬闊拔步大床，滿室皆是名貴蘇合香與新釀合巹酒的甜潤氣息。${envDesc}${p.name}與${partnerJoin}同為一家至親良緣，今夜不必分院獨守，反而齊聚紅帳深處共敘魚水深情。彼此卸下朝堂與內宅重擔，笑語裡帶著掩不住的眷戀與細膩佔有慾，在溫暖流金的喜燭光影下十指相扣，願把這份滿門同心的濃情盡數交付今宵。`
      },
      aphrodisiac: {
        title: `醉春迷香 · ${groupLabel}`,
        cg: CG_BANNERS.np_chamber,
        open: `紫銅博山爐裡燃著一丸名貴的合歡醉春散，濃郁甜暖的異香如絲如縷鑽進每一個人的肺腑，很快便把四肢百骸燒得又軟又燙。${envDesc}重重紅帳內燭影搖晃，${p.name}與${partnerJoin}雙頰俱已染上極艷的春色，眸底水光瀲灩、呼吸粗重發顫。在秘香催動下，連平日裡最清冷克制的人都卸下了所有心防，只剩對懷中摯愛與眼前彼此近乎貪婪的渴望，恨不得立刻將骨血徹底揉進一處。`
      }
    };
    const sc = sceneCfg[sceneKey] || sceneCfg.chamber;
    const paragraphs = [];

    // Paragraph 1: Atmospheric multi-partner scene setting
    paragraphs.push(sc.open);

    // Paragraph 2: Deep 200+ char psychological monologue (affection, subtle sweet rivalry, trust & desire coexisting)
    const formationMind = isShareConsort
      ? `${p.name}倚在鋪著猩紅織錦的寬榻上，指腹輕撫過懷中${scTitle}「${scLead.name}」微燙泛紅的臉頰，眼底燃起一股既縱容又帶著極致暗火的複雜情愫。他明知尋常世家家主最忌他人染指內室，可此刻看著摯愛「${scLead.name}」在自己親口首肯與低聲哄慰下，被同樣深愛並信賴的「${otLead.name}${otSecond ? `、${otSecond.name}` : ""}」灼熱目光緊緊鎖住、耳根紅得滴血卻仍乖順點頭的嬌艷模樣，胸腔裡那股混雜著佔有、驕傲與隱秘刺激的滾燙血氣反而燒得更加失控。懷裡的${scLead.name}${scSecond ? `與${scSecond.name}` : ""}心跳如擂鼓，既為要在夫主眼皮底下張開雙腿承接他人滾燙索求而羞恥得指尖發顫，又在${p.name}始終不曾離身的溫柔擁抱與親吻裡湧起無邊安心與難以言喻的背德戰慄，連體內深處都因這份徹底被愛與縱容的奇異情致悄然泛起溫熱水澤。而得了家主親口默許的${otLead.name}${otSecond ? `與${otSecond.name}` : ""}更是呼吸驟重、眸光暗紅發燙，既感念家主毫無保留的厚愛與信任，又再也按捺不住心底翻湧的滾燙慾火，誓要在這滿帳紅燭下傾盡全力將懷中內室疼愛至神魂顛倒。`
      : (formation === "all_bottom"
        ? `${p.name}靠在錦枕間，望著身側步步逼近的${partnerJoin}，心頭頓時湧上一股近乎暈眩的滾燙悸動。平日裡他們在朝野市井各有傲骨與鋒芒，此刻卻為了自己甘願同處一帳、收起彼此間的些微醋意，只剩下眼底毫不掩飾的炙熱癡迷與珍視。他一邊因被多雙灼熱目光同時鎖定而羞恥得耳根發燙、脊背輕顫，心底暗暗擔憂自己這副身子待會兒能否承受得住幾人接連不斷的熾烈索求；另一邊卻又在這份被徹底包圍、毫無縫隙的深情與佔有裡生出一種隱秘的雀躍與甘願沉淪，連小腹深處都隨著期待悄悄泛起陣陣酸軟熱意。而${pA.name}與${pB.name}${pC ? `、${pC.name}` : ""}彼此交換了一個帶著幾分暗較勁卻又默契十足的眼神，心知今宵絕不能輸給身旁人，誓要將懷中這朵絕色異瞳奇葩寵愛得再也離不開自己半分。`
        : (formation === "all_top"
          ? `${p.name}垂眸望著錦褥間並肩依偎、眼波流轉的${partnerJoin}，胸腔裡那股積蓄多日的溫熱血氣驟然翻騰起來。亂世浮沉裡，眼前這幾位風姿各異的男子皆願卸下一身傲骨、將最脆弱柔軟的一面毫無保留地展露在自己眼前，這份深沉的信賴既令他心生憐惜，又點燃了骨子裡最霸道的佔有慾。他一邊暗自叮囑自己今夜務必雨露均霑、細細照顧好每一個人的呼吸與情致，絕不讓任何一人受了冷落；另一邊指尖撫過幾人微燙的鎖骨與腰線時，看著他們在自己掌下彼此相依又暗藏爭寵的羞紅神態，心底那點說不清道不明的征服快意便越燒越旺。而被摟在懷裡的${pA.name}與${pB.name}${pC ? `、${pC.name}` : ""}既為當著同伴之面袒露情慾而害羞得指尖發抖，又貪戀著家主滾燙而霸道的懷抱，只恨不得將整顆心都捧出來討他歡心。`
          : `${p.name}置身於${partnerJoin}之間，前後左右皆是滾燙而熟悉的體溫與急促呼吸，一時竟覺心跳快得幾乎要衝破胸膛。身兼互攻之姿，他既眷戀著被${topLead.name}從身後牢牢擁緊、毫無保留填滿佔有的極致安全感與戰慄，又難以抗拒懷前${botLead.name}眼尾含春、細聲索吻時那股勾魂攝魄的誘惑。理智裡還殘存著一絲「今夜這般交纏會否太過放縱」的清淺羞意，可當身後滾燙胸膛緊貼脊背、懷中軟玉溫香又主動仰頭吻上唇角的那一剎那，所有顧忌便全數融化在滿室沉香與濃情之中。${pA.name}與${pB.name}${pC ? `、${pC.name}` : ""}亦在這場不分彼此的親密裡漸漸放下拘謹，眼神交匯間盡是對${p.name}深入骨髓的眷戀與配合，誓要共赴一場畢生難忘的極樂春宵。`));
    paragraphs.push(formationMind);

    // Paragraph 3: Simultaneous disrobing, multi-hand caresses & layered kisses
    const thirdTouchClause = pC
      ? `而一旁的${pC.name}也沒閒著，傾身貼近另一側，修長指節沿著緊實腰窩與敏感大腿內側緩緩游走摩挲，時不時湊上前用溫熱唇瓣輕啄泛紅的肩頭與微立的胸前紅櫻，`
      : "";
    paragraphs.push(
      `衣帶落地聲接連響起，寬大錦袍與素白中衣很快便散落榻畔，幾具修長緊實、在紅燭下泛著溫潤玉光的男兒身軀坦誠相見。${pA.name}率先俯身吻住${formation === "all_top" ? `${p.name}微涼的唇角，反被${p.name}反客為主撬開牙關深吻` : `${p.name}泛紅濕潤的唇瓣，滾燙靈舌長驅直入反覆勾纏吮吸`}；與此同時，${pB.name}已自另一側貼上來，帶著薄繭的炙熱掌心穩穩托住後腰，溫濕唇瓣沿著敏感耳垂、凸起喉結與白皙鎖骨細細啃咬舔舐，在細膩皮肉上烙下一連串深紅曖昧的印記。${thirdTouchClause}多雙滾燙手掌同時在胸膛、腰腹與渾圓緊緻的臀瓣間揉捏愛撫，前胸後背皆是令人無處可逃的熾熱觸感，激得喘息聲此起彼落、體溫節節攀升，連指尖都染上了濕滑薄汗與濃濃春潮。`
    );

    // Paragraph 4: Detailed finger preparation & optional relic play
    const relicPara = relic
      ? `趁著眾人呼吸紊亂，案頭備好的紅塵秘器「${relic.name}」也被取進帳內助興。冰涼溫潤的器物甫一沾上溫熱潤肌脂貼向敏感秘處，便與滾燙肌膚形成極致鮮明的反差刺激；秘器沿著敏感紅心與柔嫩褶皺緩緩打轉按壓、淺淺進出，激得承受刺激之人腰肢猛地繃直、口中溢出壓抑不住的甜膩泣喘，更將眾人眼底的情火徹底燒至沸點。`
      : `溫熱的玉蘭潤肌脂與香膏被均勻抹在修長指節上，借著漸濃的水色耐心展開細緻開拓。`;

    let prepDetail = "";
    if (isShareConsort) {
      prepDetail = `${p.name}將${scTitle}「${scLead.name}」穩穩擁在懷中仰靠著自己胸膛，低聲輕哄著親吻他沁出薄汗的鬢角與耳廓，一隻手溫柔托開他微微打顫的修長雙腿，將那處泛著淡粉光澤的秘境毫無保留地展露在${otLead.name}眼前。${otLead.name}跪俯於兩人身前，先是帶著近乎虔誠的炙熱吻過${scLead.name}汗濕的大腿內側，隨即把沾滿溫熱玉蘭潤肌脂的修長指節輕柔探入那道緊緻入口——從一指細細打轉揉軟，到兩指、三指並進反覆抽插按壓，指腹精準擦過腹內那處微凸敏感紅心！${scLead.name}頓時渾身一抖，在${p.name}懷裡軟了腰身發出甜膩嗚咽，緊窄內壁瞬間泌出大片滑膩清液。${scSecond ? `一旁的${scSecond.name}也被${p.name}親手撫慰開拓得雙頰潮紅、喘息不止，` : (otSecond ? `另一側的${otSecond.name}則與${p.name}前後呼應，溫熱唇掌交替安撫著${scLead.name}的鎖骨與前端，` : "")}整座錦帳裡水聲微響、羞恥與滾燙期待徹底沸騰。`;
    } else if (formation === "all_bottom") {
      prepDetail = `${topLead.name}分開${p.name}微微發顫的修長雙腿，沾滿溫熱香膏的指腹先在緊閉紅潤的入口處細細打轉揉按，隨後溫柔而堅定地探入兩根修長指節緩緩抽插撐開；${topSecond ? `${topSecond.name}則俯身與${p.name}唇舌交纏分散心神，另一隻手順著平坦小腹滑落，輕輕握住前端隨著體內指節的節奏反覆套弄撫慰` : ""}。${pC && topThird ? `${topThird.name}亦溫柔揉捏著${p.name}汗濕的腰臀與胸前紅櫻，指尖時輕時重地撥弄引得對方陣陣輕顫。` : ""}當體內修長手指加至三指曲起、精準刮過內壁深處那一塊微凸軟肉時，${p.name}渾身如遭電擊般驟然弓起，濕軟緊緻的後穴頓時收縮吸吮並滲出清亮滑膩的水液，連聲低吟著軟倒在幾人溫暖結實的懷抱裡。`;
    } else if (formation === "all_top") {
      prepDetail = `${p.name}跪在${partnerJoin}中間，雙手齊出——左手修長指節蘸著溫熱潤肌脂探進${botLead.name}早已濕軟微張的秘境裡細細開拓按壓，右手則輕柔揉開${botSecond.name}緊繃敏感的褶皺，指腹輪番在兩人體內深處精準點按刮蹭。${botThird ? `待兩人皆已軟成春水，${p.name}又笑著攬過滿眼羨慕微喘的${botThird.name}，以沾滿蜜液的指節細細開拓探入，直弄得三人同時泛起潮紅。` : ""}${botLead.name}與${botSecond.name}隔著家主滾燙胸膛彼此緊扣十指，望見對方眼尾染紅、難耐扭腰的模樣，更添了幾分羞恥又熾熱的共鳴，濕熱秘處很快便變得又軟又滑、一張一合地渴求著真正的填滿。`;
    } else {
      prepDetail = `${topLead.name}從身後將${p.name}嚴實摟進寬闊胸膛，修長手指沾了溫熱玉蘭香膏探向${p.name}腿間秘處，從一指到兩指、三指細心撐開揉軟，指腹有意無意擦過深處敏感紅心，激得${p.name}低喘著向前一傾，正好跌進${botLead.name}微涼卻柔軟的懷裡。${p.name}強忍著身後湧上來的酸麻快感，亦俯身吻著${botLead.name}泛紅的耳根，手指熟練探入${botLead.name}濕潤緊窄的秘徑裡溫柔擴張抽插。${pC ? `一旁的${pC.name}則在兩人身側穿梭愛撫，唇舌交替安撫著彼此汗濕的脖頸與鎖骨，令整座錦帳內水聲微響、春潮瀰漫。` : ""}前後雙向的挑逗與濕軟觸感交疊而來，把所有人的理智盡數燒成漫天滾燙星火。`;
    }
    paragraphs.push(`${relicPara}${prepDetail}`);

    // Paragraph 5 & 6: CORE PENETRATION SENSATIONS — Concrete Top Inserting + Bottom Being Inserted across ALL formations!
    const firstNightClause = anyFirstNight
      ? `今夜更有珍貴的初夜落紅在此間締結——破開未經人事的緊繃關隘時，那一陣細銳酸脹與滾燙包覆瞬間讓眾人呼吸同時一滯，素白錦褥間悄然綻開點點淡粉殷紅，更令這場多人交融添了幾分刻骨銘心的鄭重與迷狂。`
      : "";

    if (isShareConsort) {
      const shareSecondPara = playerAlsoTops
        ? `待${otLead.name}在${scLead.name}體內深沉抽送得水聲四溢、激得${scLead.name}雙目失神軟成一灘春水時，一旁早已看得血脈僨張的${p.name}亦順勢接過懷中濕燙的身軀——待${otLead.name}稍稍退開露出那道猶自微微張合、泛著晶瑩濕澤的嫣紅幽口，${p.name}立刻扶著自己同樣滾燙硬挺的男根一舉挺進那條剛被他人暖熱撐開的濕軟秘道，與${otLead.name}交替輪番寵愛！對${p.name}而言，感受著自己心愛的${scTitle}體內那份加倍柔滑濕熱卻仍死死纏咬著自己的銷魂觸感，醋意與極致佔有快意交織翻湧，爽得指尖都在輕顫；而前後承接夫主與${otLead.name}${otSecond ? `、${otSecond.name}` : ""}雙重熾熱頂弄的${scLead.name}${scSecond ? `（以及身側同樣被細細疼愛的${scSecond.name}）` : ""}早已淚光瀲灩、雙腿軟得合不攏，連呼吸都化作一串串甜軟破碎的嬌喘。`
        : `見懷中${scTitle}「${scLead.name}」在${otLead.name}深沉猛烈的抽送下仰起雪白脖頸泣喘不止，${p.name}既憐愛地用唇舌細細吮去他眼尾滾落的淚珠，又親手托緊他隨著撞擊輕輕晃動的肩背與細腰，任由這場香艷無比的畫面在眼前淋漓展開！${playerAlsoBottoms ? `不等這波熾熱潮汐歇息，${otSecond ? otSecond.name : otLead.name}更是轉身將眼尾同樣泛起水紅的${p.name}壓進錦枕，扶著灼熱硬挺一寸寸深埋進${p.name}早已濕軟的秘境裡沉腰重頂！` : ""}對身下承受著${otLead.name}一次次精準搗弄敏感紅心的${scLead.name}而言，一邊在夫主溫柔滾燙的親吻與凝視下徹底沉淪、一邊體會著陌生而炙熱的粗硬存在將自己撐滿填實，羞恥感與滅頂快意交疊成無邊海浪；而${otLead.name}感受著懷中美人越夾越緊、劇烈收縮吸吮的柔嫩腸壁，更覺魂飛天外，腰胯拍擊聲越發清脆緊密！`;
      paragraphs.push(
        `在${p.name}溫柔而篤定的點頭首肯下，${otLead.name}深吸一口氣，握住${scLead.name}修長白皙的雙腿大開架在自己勁瘦腰際，扶起早已青筋浮起、滾燙如鐵的灼熱男根抵住那道濕潤微張的嫣紅入口，沉腰一寸寸穩穩破開緊緻軟肉、毫無保留地深埋到底！${firstNightClause}對終於如願侵入家主心愛${scTitle}體內的${otLead.name}而言，剛一沒入便被層層炙熱緊窄、彷彿會自主吸吮吞吐的嫩肉密不透風地包裹絞緊，那份夾雜著禁忌感與極致溫潤的銷魂觸感沿著腰胯直衝天靈，逼得他額角滲汗、喉間滾出一聲沙啞低吼。而正靠在${p.name}懷裡的${scLead.name}更是渾身劇烈一震、雙手無助反勾住夫主脖頸，清晰體會著屬於${otLead.name}的滾燙碩大如何將自己從未輕易示人的秘境徹底撐開填滿，沉甸甸的酸脹與陌生熾熱直抵小腹深處，當頂端重重擦過敏感紅心猛力一頂，他頓時眼尾飆淚、腳趾緊蜷，在夫主眼前徹底失守！`
      );
      paragraphs.push(shareSecondPara);
    } else if (formation === "all_bottom") {
      const thirdTopLine = topThird
        ? `一旁的${topThird.name}緊盯著兩人嚴絲合縫交合的艷麗畫面，眸色早已暗得發燙，修長手掌緊扣住${p.name}汗濕的肩膀不斷親吻其脖頸與胸前，指尖蓄勢待發地安撫著懷中人顫抖的身軀，只待下一輪接手將這份炙熱延續下去。`
        : "";
      paragraphs.push(
        `待到後方幽穴被開拓得濕軟滾燙、難耐地輕輕收縮，${topLead.name}率先分開${p.name}修長雙腿架上自己勁瘦腰側，扶著早已青筋隱現、滾燙硬挺的灼熱男根抵住濕潤褶皺，深吸一口氣後沉腰緩緩頂入深處！${firstNightClause}對率先侵入的${topLead.name}而言，剛一破開緊緻入口便被層層炙熱柔滑的軟肉密不透風地包裹絞緊，每一寸深入都能感受到內壁急切吸附吞吐的驚人彈性，酥麻快感自腰胯直衝天靈，逼得他額角滲汗、喉間滾出一聲沉啞滿足的低哼。而身下承受這一切的${p.name}，更清晰體會到那股灼熱碩大的存在如何將自己一寸寸撐至極致，沉甸甸的酸脹與填滿感直抵小腹最深處，當滾燙頂端精準擦過腹內敏感紅心輕輕一碾，一道白熾電流頓時竄遍四肢百骸！`
      );
      paragraphs.push(
        `不等${p.name}從第一輪深沉頂弄裡回過神來，${topSecond.name}早已壓抑不住眼底翻湧的佔有火光——待${topLead.name}刻意緩緩抽離、帶出一片紅潤微張且亮澤濕滑的柔嫩入口時，${topSecond.name}立刻順勢俯身接手，將自己同樣炙熱粗硬的昂揚毫不猶豫地沿著那條已被暖熱撐開的濕滑秘道長驅直入、一頂到底！對${topSecond.name}而言，鑽入這處剛被他人疼愛過、既燙又滑卻依舊緊緊絞纏吸吮的深處，帶著難以言喻的微妒與極致征服快感，溫熱內壁如絲絨般緊裹著頂端劇烈脈動，爽得他脊骨發麻、手指死死掐進對方纖韌腰窩。而連續承接兩人截然不同粗細、溫度與力道的${p.name}更是雙眼迷離、腳趾緊緊蜷起，只覺體內還殘留著${topLead.name}的滾燙形狀，轉瞬又被${topSecond.name}更深更重地填得水洩不通，前頭還被空出手來的${topLead.name}親吻逗弄著唇舌與胸口，整個人如浮沉在滾燙春潮裡般徹底失神軟化。${thirdTopLine}`
      );
    } else if (formation === "all_top") {
      const thirdBotLine = botThird
        ? `緊接著，${p.name}又反手攬過早已在榻畔雙頰潮紅、小聲央求的${botThird.name}，將仍沾著晶瑩濕澤的炙熱硬挺抵住那處同樣緊窄發燙的入口緩緩埋入到底，頓時換來${botThird.name}一聲高昂嬌軟的驚喘與緊密絞吸，三道絕色身影在錦帳裡交疊成最動人心魄的艷麗春畫。`
        : "";
      paragraphs.push(
        `見懷中幾位佳人早已濕軟難耐，${p.name}眸光幽深發亮，先將身側喘息最急的${botLead.name}擁進懷中抬起一條白皙修長的腿，把早已脹痛滾燙的硬挺抵上濕潤微張的秘口，隨著一聲低沉溫柔的安撫，沉腰穩穩破開層層緊緻軟肉、毫無保留地深埋到底！${firstNightClause}對身為攻方的${p.name}而言，${botLead.name}的體內緊窄而滾燙得驚人，柔嫩內壁隨著對方細微的戰慄一圈圈死死箍緊吸附，每一次抽插都帶起清脆黏膩的水聲與直透脊髓的銷魂酸爽。而身下的${botLead.name}只覺整個人被家主滾燙粗硬的存在徹底貫穿撐滿，小腹深處酸脹發麻，每一下精準撞擊敏感紅心都激得他眼前發白、手指無助地揪緊身側${botSecond.name}的衣袖與手臂。`
      );
      paragraphs.push(
        `一旁的${botSecond.name}親眼看著摯愛與同伴緊密相連的香艷情狀，早已被勾得渾身發燙、前端沁出晶瑩水光。${p.name}笑著騰出一手撫慰過他的腰胯，隨即自${botLead.name}戀戀不捨絞咬著的紅潤幽口緩緩抽出，趁著滾燙餘熱未散，轉身便壓上仰頸相迎的${botSecond.name}，一寸寸深深沒入另一方截然不同卻同樣銷魂蝕骨的濕熱秘境！對${p.name}來說，從${botLead.name}的緊窒嬌軟轉入${botSecond.name}的溫潤柔韌，雙重截然不同的緊緻包覆與濕滑吸吮輪番沖刷感官，令他血脈僨張、喉間滾出難以自持的粗重喘息。而終於盼得家主深埋進來的${botSecond.name}更是如願以償般仰起修長脖頸長吟出聲，清晰體會著那根剛沾滿水澤的炙熱硬挺將自己嚴絲合縫塞得滿滿當當，連脊骨都跟著一陣陣酥麻戰慄。${thirdBotLine}`
      );
    } else {
      const thirdVersLine = pC
        ? `而身畔的${pC.name}則在兩人前後交疊之際溫柔湊近，一面用滾燙唇舌細細安撫著${p.name}微仰喘息的脖頸與${botLead.name}泛紅的臉頰，一面借著輪換空檔順勢切入承歡或深頂，令四具汗濕身軀徹底融成密不可分的一體！`
        : "";
      paragraphs.push(
        `情火燃至極處，三人默契無間地擺開了最令人血脈僨張的相擁姿態——${botLead.name}雙膝跪伏在柔軟錦枕間微微塌下細腰，${p.name}俯身覆上其光潔脊背，扶著自己滾燙昂揚抵住${botLead.name}濕軟微張的秘口，緩緩沉腰一寸寸深埋到底；與此同時，${topLead.name}亦自後方貼上${p.name}汗濕的腰線，扶著同樣灼熱粗硬的男根抵上${p.name}早被開拓得水光瀲灩的後穴，隨著一聲沙啞低語，霸道而溫柔地齊根沒入！${firstNightClause}那一剎那，前後同時貫穿相連的滅頂感官瞬間如驚雷般炸開！`
      );
      paragraphs.push(
        `對夾在中間的${p.name}而言，這是一場前所未有的雙重極致衝擊——前方被${botLead.name}濕熱緊窄的柔嫩內壁密不透風地包裹絞吸，每推進一分皆是令人頭皮發麻的征服快感；而後方又同時被${topLead.name}粗大炙熱的硬挺嚴絲合縫撐開填滿，沉重有力的頂弄隔著腸壁一波波撞擊在自己體內最要命的敏感紅心上，每一下後方深頂更推著自己腰胯不由自主地撞進${botLead.name}更深處！對後方的${topLead.name}而言，感受著懷中${p.name}因前後夾擊而瘋狂痙攣絞緊的滾燙幽道，爽得額角青筋微跳；而前方的${botLead.name}則承受著家主疊加了兩人重量的狂猛深埋，只覺體內被頂得酸軟發麻、一波波白熾電流直衝腦海，三道截然不同的心跳與喘息在這一刻徹底合拍共振！${thirdVersLine}`
      );
    }

    // Paragraph 7: Personality-driven multi-voice dialogue & explicit moans
    const lineA = (isShareConsort ? (otherTops.some(x => x.id === pA.id) ? pick(vA.topSpeak) : pick(vA.bottomSpeak)) : ((formation === "all_bottom" || (formation === "versatile" && topLead.id === pA.id)) ? pick(vA.topSpeak) : pick(vA.bottomSpeak)));
    const lineB = (isShareConsort ? (otherTops.some(x => x.id === pB.id) ? pick(vB.topSpeak) : pick(vB.bottomSpeak)) : ((formation === "all_bottom" || (formation === "versatile" && topLead.id === pB.id)) ? pick(vB.topSpeak) : pick(vB.bottomSpeak)));
    const lineC = vC ? (isShareConsort ? (otherTops.some(x => x.id === pC.id) ? pick(vC.topSpeak) : pick(vC.bottomSpeak)) : ((formation === "all_bottom" || (formation === "versatile" && topNpcs.some(x => x.id === pC.id))) ? pick(vC.topSpeak) : pick(vC.bottomSpeak))) : "";
    const moanExchange = isShareConsort
      ? `「唔啊……家主……別、別那樣看著我……${otLead.name}頂得太深了……啊嗯……裡頭好脹、好燙……要壞掉了……嗯啊——」${scLead.name}雙頰紅得彷彿要滴出血來，攀緊${p.name}的肩膀漏出一串又羞又媚、帶著泣音的破碎叫床聲。${p.name}低笑著親吻他汗濕的唇角柔聲安撫：「莫怕，乖乖張開受著，今夜有我在旁陪你。」俯身深頂的${otLead.name}眼底火光灼灼、粗喘著啞聲回應：${otherTops[0].id === pA.id ? lineA : lineB}身下緊緊承受的${scLead.name}則淚眼迷離地輕吟：${scLead.id === pA.id ? lineA : lineB}${lineC ? `一旁的${pC.name}亦呼吸發燙地低聲附和：${lineC}` : ""}`
      : (formation === "all_bottom"
        ? `「唔啊……${topLead.name}……慢、慢一點……${topSecond.name}別再咬那裡了……啊嗯……太脹了……兩個都好燙……受不了了……唔嗯——」${p.name}眼角掛著晶瑩淚珠，破碎甜膩的叫床聲混在交錯的吻裡斷斷續續灑落枕畔。${pA.name}啞聲低笑道：${lineA}身側的${pB.name}也趁隙吻上他汗濕的耳垂，帶著濃濃佔有慾低吟道：${lineB}${lineC ? `${pC.name}亦溫熱喘息著接聲安撫：${lineC}` : ""}`
        : (formation === "all_top"
          ? `「啊嗯……家主……別只顧著他……我這邊也好空……唔啊……輕、輕些……頂到最裡頭了……啊——」${botLead.name}與${botSecond.name}${botThird ? `、${botThird.name}` : ""}的嬌軟浪吟此起彼落、交織成片。${pA.name}雙頰潮紅地攀緊${p.name}汗濕的肩背，泣喘著低語：${lineA}一旁的${pB.name}亦眼波迷離地迎上腰胯，帶著微顫尾音呢喃：${lineB}${lineC ? `${pC.name}則泛紅著眼尾輕哼回應：${lineC}` : ""}`
          : `「啊嗯……前頭好緊……後頭、後頭也頂得太深了……唔啊啊……${topLead.name}慢些……${botLead.name}別夾這麼緊……要瘋了……嗯啊——」${p.name}仰起白皙修長的脖頸，在前後雙重夾擊裡漏出一串又媚又顫的破碎叫床聲。身後的${pA.name}貼著耳廓粗喘低語：${lineA}懷裡的${pB.name}也跟著渾身打顫哭吟：${lineB}${lineC ? `身側的${pC.name}眼尾泛紅輕聲附和：${lineC}` : ""}`));
    paragraphs.push(
      `暖閣之內早已不復白日裡的半分矜持，只剩濕滑清脆的水聲、密集肉體碰撞聲與露骨滾燙的呢喃交錯迴盪。${moanExchange}幾人的名字在粗重喘息間被反覆呼喚，每一次視線相接與低語挑逗都像往烈火裡再潑一瓢熱油，令彼此的靈魂與肌膚貼合得再無一絲縫隙。`
    );

    // Paragraph 8: Escalating rhythm (with loving prenatal care if any receiver is pregnant, or feverish abandon otherwise)
    if (anyReceiverPregnant) {
      paragraphs.push(
        `縱然滿室情潮翻湧如浪，眾人掌心觸及有孕之人微隆溫熱的小腹時，仍默契萬分地同時收住猛撞勢頭。大家細心墊高錦枕改採最安穩舒緩的側臥依偎之姿，一人穩穩托護著胎腹避免半分受壓，另一人則以深沉緩慢、極盡溫存的淺抽細碾反覆磨過內壁敏感軟點，同時輕吻安撫著微微發汗的眉心與鬢角。這般既克制又綿長入骨的疼愛，反倒將每一縷酥麻快意拉得格外悠長銷魂，直讓懷中人軟成一灘春水，眼尾浸著幸福淚光輕聲嗚咽。`
      );
    } else if (isRough) {
      paragraphs.push(
        `${usedAphrodisiac ? "合歡醉春散的烈性異香" : "陳年花雕的洶湧酒勁"}徹底燒斷了所有理智的弦！眾人不再講究半點克制，交替變換著仰躺、側臥與跪趴等諸般香艷姿勢，動作驟然變得大開大合、既快且猛！清脆密集的「啪啪」肉體拍擊聲與黏膩水聲在紅帳裡連綿不斷，拔步床頂垂落的鎏金流蘇劇烈晃蕩。滾燙汗珠順著緊繃的肩線、鎖骨與腰窩恣意滑落，在彼此緊貼交錯的胸腹間碾成一片反光水澤，每一次重重深頂都激起一陣控制不住的高亢叫床聲與發顫痙攣。`
      );
    } else {
      paragraphs.push(
        `隨著眾人漸入佳境，彼此的呼吸與律動越發默契緊密。幾具修長身軀在緋紅蜀錦間流暢變換姿態，時而十指交扣面對面深吻慢磨，時而自背後貼緊肩背沉腰重頂，指尖在汗濕滑膩的肌膚上留下一道道淡紅曖昧的印痕。汗水混著淡雅沉香與肌膚幽香蒸騰滿室，每一下深沉有力的抽送都伴隨著清脆濕軟的水聲與止不住的甜膩泣喘，將錦帳內的情慾熱浪一波高過一波地推向無可挽回的極致頂峰。`
      );
    }

    // Paragraph 9: Coiling tension before multi-person climax
    paragraphs.push(
      `熾熱情潮在連綿不絕的深處碾磨裡終於匯聚到了臨界點！每一次進出都彷彿擦過點燃的火摺子，濕熱幽穴變得滾燙無比，層層柔嫩內壁不再規律舒張，而是開始一陣陣急促紊亂地收縮痙攣，像無數道溫熱絲絨柔環死死咬住深埋其中的炙熱男根不放。眾人額角俱已滲滿細密熱汗、太陽穴突突直跳，下腹積蓄已久的滾燙精元翻江倒海般湧動欲裂；而承歡之處更早被逼到承受極限，前端早已溢滿晶瑩滑膩的清液，在緊貼摩擦的小腹與大腿間拖曳出一道道曖昧水痕，修長脖頸無力向後仰成極致脆弱動人的弧度，連呼吸都碎成了止不住的哭吟。`
    );

    // Paragraph 10: Layered Multi-Partner Climaxes & Deep Internal Ejaculation
    let climaxPara = "";
    if (isShareConsort) {
      climaxPara = `「啊啊——！家主……他、他射進來了……好燙……滿了……唔啊啊——！」在${otLead.name}如疾風驟雨般的最後數十下深頂碾磨裡，${scLead.name}渾身劇烈弓成一道顫抖的雪白弧線，雙腿死死勾住對方窄腰、前端劇烈抽動著噴出數股清白熱液濺滿自己小腹與${p.name}相貼的胸口！體內深處隨即展開排山倒海般的瘋狂絞吸，徹底擊潰了${otLead.name}的最後克制！得到家主容許的${otLead.name}仰起頭滾出一聲極致沙啞壓抑的低吼，死死按緊${scLead.name}汗濕細腰猛力頂至最深最軟的秘處，滾燙濃稠的精液隨著灼熱脈動一股接一股毫無保留地盡數射進家主心愛${scTitle}的腹腔深處！${otSecond ? `緊接著早已按捺不住的${otSecond.name}亦俯身接替頂入，將又一輪滾燙白濁層層澆灌進那處早已滿溢痙攣的濕熱深處！` : ""}${playerAlsoTops ? `親眼望著這幕香艷絕倫的內射景象，${p.name}亦熱血沸騰至極點，在懷中人顫抖泣吟裡順勢壓上深頂，伴著一聲低沉饜足的喘息將自己的滾燙濃精一併注入${scSecond ? `${scSecond.name}與${scLead.name}` : scLead.name}滾燙柔嫩的深處！` : `目睹心愛之人於自己懷抱裡被他人徹頭徹尾灌滿精液而失神抽搐，${p.name}亦被這股滅頂感官逼上絕頂，在一聲微顫低吟中盡數釋放，滾燙濁液灑落彼此緊貼起伏的小腹之間！`}`;
    } else if (formation === "all_bottom") {
      climaxPara = `「啊——！不行了……太深了……要、要去了……好燙……唔啊啊——！」${p.name}渾身劇烈弓起，白皙腳趾緊緊繃直，在前後左右齊齊湧來的滅頂快感中率先發出一聲拔高綿長、甜膩帶哭腔的絕頂浪吟！前端劇烈抖動著噴灑出數股清白滾燙的濁液，盡數濺滿自己起伏不定的平坦小腹與緊貼的錦被；體內深處更隨著高潮瘋狂絞緊吸吮，徹底擊潰了身旁摯愛的最後一道防線！${topLead.name}喉間滾出一聲低沉沙啞、近乎壓抑不住的長哼，死死掐緊${p.name}汗濕細腰狠狠頂進最深處，滾燙濃稠的精液隨著劇烈脈動一股接一股盡數傾瀉灌注進炙熱腹腔！未待餘韻平息，早已瀕臨爆發的${topSecond.name}${topThird ? `與${topThird.name}` : ""}亦緊接著頂入那處早被灌滿卻依舊瘋狂痙攣的濕熱深處，伴著低沉性感的粗喘與嘶吼，將積蓄已久的灼熱白濁層層疊疊盡數射進最裡頭，滾燙濃精把${p.name}的小腹深處澆灌得發漲發燙，逼得他渾身抽搐著幾近暈厥在極樂雲端！`;
    } else if (formation === "all_top") {
      climaxPara = `「啊嗯——！家主……好燙……不行了……要去了……嗯啊啊——！」在${p.name}密密麻麻、精準狠辣的深處頂弄下，${botLead.name}與${botSecond.name}${botThird ? `、${botThird.name}` : ""}相繼到達崩潰極限，雙眸迷離泛白、接連爆發出此起彼落的絕頂高吟！幾人前端同時劇烈抖動著噴灑出熾白愛液，稀稀落落濺滿了彼此緊貼起伏的小腹、胸口與腿根，濕熱後穴更一陣陣瘋狂收縮絞咬！那股近乎榨乾魂魄的致命吸吮徹底引爆了${p.name}下腹翻騰的滾燙岩漿——他發出一聲低沉暗啞、滿含饜足的長吟，雙掌緊扣著懷中人汗濕纖腰猛力深埋，隨即分批將積蓄充盈的灼熱濃精一波接一波盡數傾瀉灌注進${partnerJoin}痙攣不止的溫熱腹腔最深處，灼燙白濁沖刷過每一寸脆弱敏感的內壁，引得懷中幾人同時弓腰泣顫，癱軟在滿帳銷魂餘韻之中！`;
    } else {
      climaxPara = `「啊啊——！前頭、後頭一起……好燙……受不了了……要去了……唔啊啊——！」前後夾擊的極致滅頂刺激徹底沖垮了所有人的理智防線！懷前的${botLead.name}率先渾身弓起、在一聲甜軟哭吟中泄出股股白濁，緊縮痙攣的濕熱內壁如鐵鉗般死死絞吸住${p.name}；與此同時，身後的${topLead.name}感受到懷中${p.name}後穴瘋狂收縮吸吮，再也按捺不住，仰頭滾出一聲低沉沙啞的粗喘，雙手鐵箍般鎖緊${p.name}細腰猛然頂至最深處，將滾燙濃稠的精液一股接一股全數灌進${p.name}最深最軟的腹腔！滾燙熱流狠狠澆在腸壁敏感處的瞬間，${p.name}眼前炸開漫天耀眼白光，喉間溢出一聲銷魂蝕骨的長吟，腰胯猛力一挺，將自己同樣滾燙充盈的濃稠精液全數射進前方${botLead.name}顫抖收縮的體內！${pC ? `一旁的${pC.name}也在彼此擁吻顫抖間迎來高潮釋放，灼熱白濁灑落幾人汗濕的胸腹之間！` : ""}前後同泄、交融無間的極樂浪潮令眾人久久擁抱戰慄，心跳如擂鼓般緊貼共鳴。`;
    }
    paragraphs.push(climaxPara);

    // Paragraph 11: Post-Climax Withdrawal, Semen Outflow & Body-Covered Visuals
    const outflowTarget = isShareConsort
      ? `${sharedConsorts.map(x => x.name).join("、")}${playerAlsoBottoms ? `與${p.name}` : ""}`
      : (formation === "all_bottom"
        ? p.name
        : (formation === "all_top" ? partnerJoin : `${p.name}與${botLead.name}`));
    paragraphs.push(
      `許久之後，狂風驟雨般的急促喘息才緩緩平息下來。眾人戀戀不捨地緩緩退開緊密相連的身軀，伴隨著幾聲清晰濕滑的「啵」聲，那道早已充血紅腫、一時難以合攏的柔嫩穴口頓時再也兜不住灌得過滿的濃稠熱液——乳白滾燙的精液頓時一縷接一縷緩緩湧了出來${anyFirstNight ? "，其間還夾雜著幾絲淡粉動人的初夜落紅" : ""}，順著${outflowTarget}白皙微顫的腿根與大腿內側蜿蜒滑落，滴落在凌亂猩紅的蜀錦褥單上暈開大片濕亮水痕。燭光下放眼望去，幾具修長俊美的身軀處處佈滿深淺錯落的曖昧紅痕、牙印與未乾香汗，平坦小腹、微張腿間乃至彼此胸膛都沾滿了交歡留下的晶瑩白濁，濃郁香艷的麝香混著殘燭沉香瀰漫整座暖閣，勾勒出一幅旖旎至極、教人心跳不止的絕色春宵圖。`
    );

    // Paragraph 12: Tender Group Aftercare, Pillow Talk & Exact Pregnancy / First-Night Epilogue
    const firstTag = anyFirstNight && firstTimeSummary ? `【初夜落紅 · ${firstTimeSummary}】` : "";
    const lustTag = lustSurge ? "【春心銷魂倍增】" : "";
    let epilogueTail = "";
    if (conceivedRecords && conceivedRecords.length > 0) {
      const cDesc = conceivedRecords.map(r => `${r.carrierName}（生父：${r.fatherName}）`).join("、");
      epilogueTail = `就在這場熱烈交融的深處內射之中${usedFertility ? "（得麒麟送子湯加持）" : ""}，一縷溫熱新脈已悄然落地生根——喜結珠胎：${cDesc}成功受孕！十月懷胎後必將為${state.clanName}再添承襲雙色異瞳的新生麟兒！`;
    } else if (anyReceiverPregnant) {
      epilogueTail = `（因帳內已有孕身，今夜格外收斂力道護胎安神，胎象平穩無虞。）`;
    } else if (usedContraceptive) {
      epilogueTail = `（事後已細心服下玉露避子湯，今宵受孕機率降至 0%，盡興溫存而無添丁之憂。）`;
    } else {
      epilogueTail = `（今夜交歡雖濃情蜜意，暫未結成珠胎，唯餘滿室餘溫與更勝往昔的深情羈絆。）`;
    }
    paragraphs.push(
      `${firstTag}${lustTag}【帳底溫存 · 暖帕善後】餘韻漸歇，最先緩過氣來的人赤足下榻端來溫水與柔軟錦帕，幾人彼此幫著細細擦淨腿間猶自滑落的殘精與滿身香汗，換去沾濕的錦單，重新擠進乾燥鬆暖的雲錦大被裡頭靠頭依偎在一處。紅燭漸短，${p.name}被${partnerJoin}溫暖的臂彎左右環繞，聽著身畔此起彼落的輕柔笑語與安穩呼吸，只覺亂世再大風雨也抵不過此刻滿室溫香軟玉、同心相守的愜意。${epilogueTail}`
    );

    return {
      title: `${isShareConsort ? `共寵內室 · ${groupLabel}` : sc.title} · ${p.name} × ${partnerJoin}`,
      cg: sc.cg,
      paragraphs
    };
  }

  // Full 3000+ character sensory-rich vernacular narrative for secret internal clan affairs (NPC-to-NPC / adult child-to-NPC)
  // Covers concrete top inserting & bottom being inserted sensations, deep inner monologue, dialogue, explicit moans, dual climax & semen outflow
  function buildInternalAffairIntimacyStory({
    state, actorA, actorB, labelA, labelB, pairKind, topObj, bottomObj,
    topLosesYuanyang, bottomLosesChuzi, conceived, pregChance, receiverPregnant, receiverOverAge
  }) {
    const season = state.date.season;
    const envDesc = pick(SEASON_ENV[season] || SEASON_ENV["秋"]);
    const vTop = getVoice(topObj.personality || "溫潤腹黑");
    const vBot = getVoice(bottomObj.personality || "沉穩儒雅");
    const topName = topObj.name;
    const botName = bottomObj.name;
    const anyFirstNight = !!(topLosesYuanyang || bottomLosesChuzi);
    const paragraphs = [];

    const venueMap = {
      retainer_consort: {
        title: `深院暗情 · ${topName} × ${botName}`,
        cg: CG_BANNERS.secret_pavilion,
        open: `三更梆子聲遠遠掠過${state.clanName}高聳的青磚院牆，後宅西側臨池的偏院暖閣只點了一盞幽暗如豆的紅紗角燈，窗外修竹在夜風裡沙沙搖曳，把細碎影跡投在半垂的緋色鮫綃帳上。${envDesc}白日裡府中人來人往、禮法森嚴，誰也不會料到此刻門閂緊鎖的暖閣錦榻上，平日裡進退有度的${labelA}「${actorA.name}」竟與${labelB}「${actorB.name}」悄然私會在一處。桌案上猶留著半盞早已微涼的合歡茶，炭盆裡沉香嫋嫋，混著彼此愈發急促滾燙的男子體息，在寂靜無聲的深院裡燃起一場令人心跳失序的禁忌暗火。`
      },
      retainer_retainer: {
        title: `西廂私約 · ${topName} × ${botName}`,
        cg: CG_BANNERS.study,
        open: `夜深人靜，${state.clanName}外院西廂的兩間門客書齋早已熄了大半燈火，唯獨靠東那扇雕花窗裡透出一線暖橘微光。${envDesc}同在幕府效命的${labelA}「${actorA.name}」與${labelB}「${actorB.name}」白日裡並肩理帳巡坊、默契十足，此刻卻屏退小廝、反手落下木閂，在書案旁鋪著厚實錦褥的羅漢塌上緊緊相擁。墨香與淡雅松煙環繞四周，連窗外偶爾掠過的巡夜燈籠光影，都讓這場躲在世家高牆之下的幽會平添幾分屏息戰慄的刺激。`
      },
      child_retainer: {
        title: `書齋秘戀 · ${topName} × ${botName}`,
        cg: CG_BANNERS.study,
        open: `暮色沉沉罩住${state.clanName}藏書閣後的靜思小軒，紅燭在青銅鶴形燭臺上靜靜搖曳，案頭攤著未及批註完的兵策與詩卷。${envDesc}原是前來請教切磋的${labelA}「${actorA.name}」與平日朝夕相處的${labelB}「${actorB.name}」，不知何時早已擱下筆墨與木劍，靠在暖帳低垂的榻畔四目相對。夜漏滴答作響，白日裡長幼主從的分際在驟然拉近的溫熱吐息間寸寸瓦解，滿室書香頓時染上了濃烈難抑的青春躁動與暗湧情火。`
      },
      child_consort: {
        title: `月下秘帳 · ${topName} × ${botName}`,
        cg: CG_BANNERS.secret_pavilion,
        open: `月色如霜灑滿荷塘曲廊，偏院雕花木門悄無聲息地掩上了最後一道縫隙。${envDesc}本該恪守內宅分寸的${labelA}「${actorA.name}」與${labelB}「${actorB.name}」，因著連日來亭臺偶遇、詩酒投契而暗生難言情愫，終究在這個無人打擾的深夜按捺不住，越過了世家大宅最隱秘的那道界線。帳內紅燭搖紅，沉水香如絲如縷纏繞在兩人驟然升溫的肌膚之間，每聽見遠處廊下傳來一聲輕微風響，兩人便心跳如雷地抱得更緊一分。`
      },
      inlaw_retainer: {
        title: `偏閣幽會 · ${topName} × ${botName}`,
        cg: CG_BANNERS.secret_pavilion,
        open: `子時剛過，${state.clanName}後院梨花偏閣裡燈影昏黃，唯有銅爐裡殘香細細浮動。${envDesc}門庭深似海，${labelA}「${actorA.name}」與${labelB}「${actorB.name}」平日裡在府中往來辦差、幾番解圍相護，竟在寂寞長夜裡暗通款曲、情意失控。此時門扉緊閉、簾幕重垂，白日裡壓抑在規矩與名分之下的滾燙思念終於決堤，在無人知曉的錦帳深處徹底傾瀉而出。`
      }
    };
    const vc = venueMap[pairKind] || venueMap.retainer_consort;
    paragraphs.push(vc.open);

    // Paragraph 2: Deep 220+ char psychological monologue (guilt, loneliness, longing, mutual tenderness & forbidden thrill)
    paragraphs.push(
      `兩人緊緊相擁在錦枕之間，胸口劇烈起伏，彼此都能聽清對方失了章法的心跳聲。${botName}垂著微顫的長睫，心底其實比誰都明白這場發生在${state.clanName}高牆之內的私情究竟有多危險——只要門外稍有風吹草動、或是被家主與執事撞破半點端倪，平日裡苦心維持的體面、名分與前程便可能頃刻化為泡影。可每當他試圖喚回理智推開身前人時，連日來深宅獨處的孤清、彼此朝夕相望時無聲積累的柔情，以及此刻${topName}貼在耳畔那道滾燙發顫的溫熱呼吸，卻又像無形絲線般將他牢牢捆住。善念與顧忌反覆拉扯著神經，最終全數化作一聲壓抑不住的輕嘆，指尖鬼使神差地反手攥緊了對方的衣襟。而俯身將人圈進懷裡的${topName}同樣心知此舉越矩逾禮，眸底卻翻湧著壓抑許久的癡迷與心疼——亂世浮沉、身不由己，今夜他偏要不顧一切地把懷中人抱進骨血裡，哪怕明天便是狂風驟雨，今宵也要將這份見不得光的滾燙深情償個淋漓盡致。`
    );

    // Paragraph 3: Trembling disrobing, hushed kisses & neck/chest caresses
    paragraphs.push(
      `玉帶扣鬆開時發出極輕的一聲脆響，在寂靜暖閣裡竟顯得格外驚心動魄。兩人互相扯落繁複的外袍與素白中衣，修長緊實的男兒身軀在昏黃紅燭下赤誠相貼，滾燙體溫瞬間燙得彼此同時輕顫。${topName}一手穩穩按住${botName}後腦，滾燙唇瓣重重覆上那張微涼而微張的薄唇，靈舌長驅直入反覆吮吸勾纏，直到將對方吻得氣息紊亂、唇角拉出曖昧銀絲方才稍退半寸，轉而沿著泛紅耳垂、凸起喉結與精巧鎖骨細細啃咬流連，在雪白肌膚上烙下一枚枚深紅印痕。另一隻帶著薄繭的大掌則順著緊緻脊溝緩緩滑下，先在胸前兩點漸漸硬挺的紅櫻上輕揉慢撚，再滑過平坦溫熱的小腹與纖韌腰線，重重揉捏起渾圓緊實的臀瓣，激得${botName}腰肢發軟、忍不住從鼻腔裡漏出一聲黏膩甜軟的悶哼。`
    );

    // Paragraph 4: Careful lubrication & finger expansion
    paragraphs.push(
      `唯恐動作過急弄傷懷中人，${topName}自枕畔暗盒裡摸出一盒淡雅玉蘭潤肌脂，指腹蘸滿溫潤膏體，輕輕分開${botName}白皙修長卻已微微發抖的雙腿，覆上那道緊閉嫣紅的秘處入口耐心打轉揉按。微涼滑膩的膏脂很快被體溫烘得滾燙，${topName}緩緩將一根修長指節推進去輕輕撐開，待緊繃褶皺漸漸適應吸吮後，再順勢加至兩指、三指並進，在濕熱柔滑的內壁間緩緩抽送擴張。當指腹刻意曲起、精準刮擦過腹內深處那一塊微凸敏感軟肉時，${botName}如遭電流貫穿般猛地弓起腰背，雙手緊緊捂住自己微微張開的嘴唇生怕叫出聲來，眼尾卻早已沁滿晶瑩水光，濕軟緊緻的後穴一陣陣不受控地收縮吞吐，泌出大片清亮滑膩的水液沾濕了彼此腿根。`
    );

    // Paragraph 5 & 6: Core Penetration — Concrete Top Inserting + Bottom Being Inserted Sensations!
    const firstClause = anyFirstNight
      ? `今夜更是驚心動魄的初夜落紅——破開未經人事的青澀關隘時，那抹細銳酸澀混著滾燙吞納的劇烈衝擊令兩人同時渾身僵直，素白錦褥間悄然暈開一抹淡粉殷紅，更將這段秘情徹底烙印進骨髓之中。`
      : "";
    paragraphs.push(
      `見身下佳人早已軟成一灘春水、濕潤入口正難耐地一張一合，${topName}再也忍耐不住，雙掌穩穩托起${botName}微微發抖的修長雙腿架上自己精瘦腰側，扶著早已青筋暴起、滾燙如鐵的灼熱男根抵住濕滑褶皺，俯身吻去對方眼角細淚，隨即沉腰一寸寸穩健破開層層柔嫩軟肉、毫無保留地深埋到底！${firstClause}對緩緩挺入的${topName}而言，甫一破開那道緊窄熱燙的門戶，四周濕滑如絲絨般的軟肉便立刻密不透風地包裹絞緊，隨著身下人每一次壓抑的輕顫，緊緻內壁如活物般一圈圈死死吸附吞咬著炙熱硬挺，那種夾雜著禁忌背德感與無邊溫潤的滅頂酸爽瞬間自尾椎炸向天靈，逼得他太陽穴突突直跳、喉間滾出一聲極力壓低的粗啞悶哼。`
    );
    paragraphs.push(
      `而身下承受這一切的${botName}更是渾身酥軟無力，十根纖長手指死死揪進身下凌亂的錦被裡——他無比清晰地體會著那根灼熱粗硬的存在如何將自己狹窄緊緻的秘徑一寸寸撐至極致，沉甸甸的充實脹滿感直頂小腹最深處，彷彿連五臟六腑都被這股陌生而強勢的體溫徹底佔據。待${topName}開始緩緩抽離大半再沉腰重重頂入深處，每一次滾燙頂端精準碾過體內敏感紅心，都激得${botName}眼前白光閃爍、脊骨發麻，連小腹都隨著頂弄微微泛起無法抗拒的酸軟熱潮，原本還死守在理智裡的最後一絲矜持，瞬間在清脆黏膩的濕滑水聲與肌膚拍擊聲中徹底崩塌。`
    );

    // Paragraph 7: Personality-driven hushed dialogue & explicit vocalizations
    paragraphs.push(
      `門外深院寂靜無聲，越是害怕驚動廊下巡夜之人，帳內的每一下碰撞與低吟便越顯得撩人魂魄。「唔、唔啊……輕些……外面有人走過……啊嗯……別頂那裡……太深了……要忍不住叫出來了……嗚嗯——」${botName}眼尾嫣紅欲滴，一手無助地抵在${topName}汗濕結實的胸膛上，卻偏偏又在每一次深頂裡誠實地抬高腰胯迎合，甜膩破碎的叫床聲全被吞進彼此交纏的濕吻與粗重喘息之中。${topName}雙眸暗紅滾燙，緊扣住他滑膩細腰將人按得更深，貼著汗濕耳廓啞聲低哄：${pick(vTop.topSpeak)}${botName}聽得渾身一顫、雙腿勾緊對方勁腰，泣喘著斷斷續續回話：${pick(vBot.bottomSpeak)}`
    );

    // Paragraph 8: Escalating rhythm (respecting prenatal care if already pregnant)
    if (receiverPregnant) {
      paragraphs.push(
        `縱然帳內情潮滾燙難抑，${topName}掌心觸及${botName}微隆溫熱的小腹時仍下意識收住猛撞力道，細心替對方墊高錦枕改為輕柔側臥，一手穩穩托護著胎腹，改以深沉綿長的緩抽細碾反覆磨過敏感軟點。這般克制而深情的疼愛反倒將每一絲酥麻拉得極長，逼得${botName}咬著唇畔軟軟泣顫、眼底水光瀲灩，徹底迷失在這場溫柔又危險的秘歡裡。`
      );
    } else {
      paragraphs.push(
        `隨著理智徹底被滾燙慾火焚燒殆盡，兩人再也顧不得克制聲響，在寬大錦榻上變換著仰躺、側擁與背後深抱等香艷姿態，抽送速度越來越快、力道越來越重！清脆密集的「啪啪」肉體拍擊聲混著濕滑水聲在紅帳深處連綿炸響，滾燙汗珠順著${topName}緊繃的肩胛與下頷不斷滑落，砸在${botName}起伏劇烈的胸口與平坦小腹上碎成一片晶亮水光。每一次大開大合的狠狠深頂都撞得${botName}連連上移，又被炙熱大手一把撈回懷裡重新貫穿到底，高亢壓抑不住的浪吟與急促喘息層層拔高，將滿室暗香攪動得翻江倒海。`
      );
    }

    // Paragraph 9 & 10: Coiling Climax Tension, Dual Ejaculation & Deep Internal Creampie
    paragraphs.push(
      `不知過了多久，積蓄到極限的情潮終於衝破最後一道堤防！${botName}體內的柔嫩腸壁變得滾燙似火，開始不受控制地一陣陣急促痙攣絞緊，彷彿要將深埋其中的炙熱存在徹底吞噬榨乾；他前端早已泛起艷紅、泌滿滑膩清液，隨著腰胯瘋狂頂撞在兩人相貼的小腹間不斷摩擦，整個人被逼上懸崖邊緣，連腳趾都緊緊繃直打顫。`
    );
    paragraphs.push(
      `「啊嗯——！不行了……要去了……別、別射在裡頭……唔啊啊——好燙——！」在${topName}最後數十下又深又準的狠辣衝撞下，${botName}仰起雪白脖頸發出一聲極力壓低卻依舊綿長銷魂的絕頂哭吟，前端劇烈抽搐著噴灑出股股熾白濁液，盡數濺滿自己微顫的小腹與${topName}精實胸腹！瘋狂絞咬收縮的高潮內壁瞬間榨乾了${topName}最後一絲克制——他雙目赤紅、額角青筋微跳，死死鎖緊懷中人汗濕纖腰將自己狠狠埋至最深處，伴著一聲壓抑不住的沙啞低吼，滾燙濃稠的精液頓時隨著劇烈脈動一股接一股盡數傾瀉射進${botName}炙熱敏感的腹腔最深處！滾燙白濁狠狠沖刷在最脆弱的敏感軟肉上，燙得${botName}雙眸失神泛白、渾身劇烈抽搐，在極樂浪潮裡幾乎徹底軟暈在對方滾燙的懷抱裡。`
    );

    // Paragraph 11: Post-Climax Withdrawal, Semen Outflow & Body-Covered Visuals
    paragraphs.push(
      `許久之後，劇烈如擂鼓的心跳與粗重喘息才慢慢平緩。${topName}戀戀不捨地自那處緊緊絞咬不放的溫熱秘境裡緩緩抽身而出，伴著一聲清晰濕軟的「啵」響，那道早已被操弄得紅腫微張的柔嫩穴口頓時兜不住滿溢而出的濃稠熱液——乳白滾燙的精液頓時一縷接一縷緩緩流淌出來${anyFirstNight ? "，還夾雜著幾縷動人鮮艷的淡粉落紅" : ""}，順著${botName}白皙微顫的臀縫與修長大腿內側蜿蜒滑落，滴落在猩紅蜀錦被褥上暈開大片濕亮曖昧的水漬。幽暗紅燭下，兩人修長汗濕的身軀遍佈深紅吻痕、指印與未乾白濁，平坦小腹、腿根與胸膛間皆沾染著情事留下的濃郁濕澤，滿室交織著麝香、香汗與殘燭沉煙，旖旎得教人移不開目光。`
    );

    // Paragraph 12: Hurried Tender Aftercare & Conception Epilogue
    let epilogue = "";
    if (conceived) {
      epilogue = `誰也沒有料到，這場深院暗夜裡毫無防備的滾燙內射竟暗結珠胎——${botName}已悄然懷上${topName}的骨肉！這枚秘密誕生的骨肉，日後必將為${state.clanName}的深宅往事添上最難言的一筆波瀾。`;
    } else if (receiverPregnant) {
      epilogue = `（因懷中人本已有孕在身，今夜格外收斂力道未傷胎氣，胎象依舊平穩無虞。）`;
    } else if (receiverOverAge) {
      epilogue = `（今夜雖抵死纏綿，因已逾適孕之齡並未結成珠胎，唯有這段深院秘情深埋彼此心底。）`;
    } else {
      epilogue = `（今夜深處內射暫未結成珠胎（判定 ${Math.round((pregChance || 0) * 100)}%），然兩人經此一夜，早已在世家高牆之內結下難以割捨的隱秘情絲。）`;
    }
    paragraphs.push(
      `【深院善後 · 悄然掩跡】更鼓已近四更，兩人強撐著發軟的身子取來溫水錦帕，小心翼翼替彼此擦淨腿間猶在緩緩滲出的殘精與滿身香汗，換去沾濕的錦單並整理好微亂衣袍。臨別門扉前，${topName}仍忍不住反手將${botName}按在門後深吻片刻，低聲約定來日暗中相照，隨後才躡手躡腳隱入夜色竹影之中。${epilogue}`
    );

    return {
      title: vc.title,
      cg: vc.cg,
      paragraphs
    };
  }

  // Interactive event when a married adult clan descendant falls for an eligible NPC and seeks to take a Side Consort
  function buildChildAutoSideConsortEvent(state, child, candNpc) {
    const clanNameOfCand = (state.clans.find(cl => cl.id === candNpc.clanId)?.name) || "州郡名門";
    const occName = (OCCUPATION_CATALOG[candNpc.occId]?.name || "名士").split("／")[0];
    const sideCount = (child.sideConsorts || []).length;
    return {
      id: "evt_child_side_consort",
      category: "romance",
      tone: "blessing",
      targetChildId: child.id,
      targetNpcId: candNpc.id,
      title: `族嗣納側 · ${child.name}欲納「${candNpc.name}」為側君`,
      cg: CG_BANNERS.wedding_banquet,
      desc: `第 ${child.generation} 代成年子弟「${child.name}」（現年 ${child.age} 歲，正室為「${child.spouseName}」）近日在外奔走歷練與詩酒雅集之際，與出身「${clanNameOfCand}」的${occName}「${candNpc.name}」（${candNpc.age} 歲 · ${candNpc.role}）一見傾心、情意相投。今晨「${child.name}」特赴正堂向家主叩請，言已與正室商妥，盼依世家舊禮納「${candNpc.name}」入府為側君（目前側君 ${sideCount}/2 位），替宗族開枝散葉。`,
      childSideContext: {
        childId: child.id,
        npcId: candNpc.id
      },
      choices: [
        {
          title: `【家主首肯 · 公中備銀 100 兩依禮操辦納側之儀】明媒下帖納「${candNpc.name}」入府，盡顯世家氣度`,
          meta: "耗銀 100 兩 · 100% · 子嗣親情 +7、聲望 +6、和睦 +5、對方宗族關係 +6（後代可再添庶脈孫輩）",
          prob: 100,
          costSilver: 100,
          action: "evt_csc_approve"
        },
        {
          title: `【允其自主簡儀納側 · 由${child.name}自籌私房備禮迎進側院】不費公中銀兩，成全後輩心意`,
          meta: "免費 · 100% · 完成納側 · 子嗣親情 +6、聲望 +4、對方宗族關係 +4",
          prob: 100,
          action: "evt_csc_autonom"
        },
        {
          title: `【恪守清簡家風 · 溫言勸勉專情正室、婉拒納側】令其收斂情思、以功業為重`,
          meta: "免費 · 100% · 清譽 +5、後宅和睦 +4、子嗣文才/計謀各 +1（子嗣親情微降 -3）",
          prob: 100,
          action: "evt_csc_reject"
        }
      ]
    };
  }

  // Interactive event when an adult clan descendant develops romantic interest in a kinsman from the protagonist's spouse/side-consort natal clan
  function buildChildInLawInterestEvent(state, child, anchorConsort, kinNpc, isForSide) {
    const anchorTitle = anchorConsort.isSpouse ? "正室" : "側君";
    const kinClanName = (state.clans.find(cl => cl.id === anchorConsort.clanId)?.name) || "姻親望族";
    const occName = (OCCUPATION_CATALOG[kinNpc.occId]?.name || "名門俊彥").split("／")[0];
    const matchLabel = isForSide ? "納為側君" : "迎娶為正室";
    const costSil = isForSide ? 100 : 150;
    return {
      id: "evt_child_inlaw_interest",
      category: "romance",
      tone: "blessing",
      targetChildId: child.id,
      targetNpcId: kinNpc.id,
      title: `親上加親 · ${child.name}傾心${anchorTitle}本家俊彥「${kinNpc.name}」`,
      cg: CG_BANNERS.garden_banquet,
      desc: `近日歲時往來賀節，第 ${child.generation} 代族中子弟「${child.name}」（${child.age} 歲 · ${child.role}）隨府中赴${anchorTitle}「${anchorConsort.name}」之本家宗族「${kinClanName}」拜會敘親，席間竟與${anchorConsort.name}的本家旁支俊彥「${kinNpc.name}」（${kinNpc.age} 歲 · ${occName} · ${kinNpc.role}）投契無間、彼此暗生傾慕！回府後「${child.name}」面帶緋紅向你傾訴心意，而「${anchorConsort.name}」聞訊亦含笑稱讚族弟品貌俱佳，若能親上加親${matchLabel}，實乃兩族美談。`,
      inLawContext: {
        childId: child.id,
        anchorNpcId: anchorConsort.id,
        kinNpcId: kinNpc.id,
        isForSide: !!isForSide
      },
      choices: [
        {
          title: `【親上加親 · 玉成良緣】備禮 ${costSil} 兩替「${child.name}」向「${kinClanName}」下聘${matchLabel}「${kinNpc.name}」`,
          meta: `耗銀 ${costSil} 兩 · 100% · 正式締結婚姻 · 「${kinClanName}」關係 +7、${anchorConsort.name}友誼 +6、聲望 +6、和睦 +6`,
          prob: 100,
          costSilver: costSil,
          action: "evt_cili_match"
        },
        {
          title: `【暫許往來 · 觀其品性】許二人書信雅聚往來，靜觀情誼日深再議婚期`,
          meta: `免費 · 100% · 記下傾心對象 · 「${kinClanName}」關係 +5、${anchorConsort.name}友誼 +4、子嗣魅力 +2、親情 +5`,
          prob: 100,
          action: "evt_cili_court"
        },
        {
          title: `【顧忌外戚勢重 · 溫言勸阻另擇名門】恐姻親勢力過於集中，勉勵子嗣另覓良配`,
          meta: "免費 · 100% · 清譽 +4、子嗣計謀 +1、朝廷忌憚 -3（該子與正側室微有失落）",
          prob: 100,
          action: "evt_cili_decline"
        }
      ]
    };
  }

  // Interactive event when two internal clan household members are discovered in a secret romantic entanglement
  function buildClanInternalAffairEvent(state, affair) {
    const p = state.player;
    const { actorA, actorB, labelA, labelB, pairKind, canJoinNp } = affair;
    const introMap = {
      retainer_consort: `夜深巡視後宅荷塘時，你遠遠見西側偏院暖閣燈影搖晃，推門縫一瞥，竟驚見府中${labelA}「${actorA.name}」與本該安歇內院的${labelB}「${actorB.name}」正在緋色帳前抵額低語、十指緊扣！兩人衣衫微敞、眼尾含春，顯然早已在深宅日久生情、暗通款曲，此刻正欲熄燈共赴錦床……`,
      retainer_retainer: `深夜查核帳房途經西廂門客院落，卻聞東側書齋裡傳出壓抑急促的喘息與低柔喚名。透過半掩雕花窗格望去，府中${labelA}「${actorA.name}」與${labelB}「${actorB.name}」竟早已反鎖門閂、在羅漢塌上擁作一團，衣帶半解、情火正熾……`,
      child_retainer: `三更時分你本欲赴藏書閣靜思小軒探望挑燈夜讀的成年子弟「${actorA.name}」，卻在廊角驀然撞見他與府中${labelB}「${actorB.name}」躲在紅燭屏風後緊緊相擁熱吻！兩人平日師友相稱，此刻卻早已跨過主從分寸，眉眼間滿是壓抑不住的禁忌迷戀……`,
      child_consort: `月色沉沉，你夜行過梨花偏閣時忽聽內室傳來低語與輕顫喘息，駐足細辨竟是成年子弟「${actorA.name}」與府中${labelB}「${actorB.name}」在無人處私會相擁！兩人並無血緣孕育之親卻終究共處一門，此刻衣襟散亂、眼波流轉，眼看便要沉淪於這場驚世駭俗的深院暗情……`,
      inlaw_retainer: `子時剛過，你行經後院曲廊時忽見兩道身影閃入無人的梨花偏閣。靠近窗畔細聽，竟是${labelA}「${actorA.name}」與府中${labelB}「${actorB.name}」正相擁傾訴衷腸，衣衫已解開大半，顯然在偌大府邸裡悄然暗結私情已非一日……`
    };
    const choices = [
      {
        title: `【屏息窺探 · 暗自默許此段深院秘情】不驚動兩人，任其在暖閣裡抵死纏綿並暗記於心`,
        meta: "免費 · 100% · 展開 3000+ 字完整內部私情親密過程（含元陽處子與受孕判定） · 權勢 +4、雙方好感加深（和睦 -4）",
        prob: 100,
        action: "evt_cia_tolerate"
      }
    ];
    if (canJoinNp && !isPureHead(state)) {
      choices.push({
        title: `【推門而入 · 笑攬二人順勢共赴三人同衾（3P NP）】既然情火難抑，不如由家主同入紅帳共掌春宵`,
        meta: `免費 · 100% · 直接展開主角「${p.name}」× ${actorA.name} × ${actorB.name} 3000+ 字三人同衾（含容許共寵內射與受孕判定） · 三人愛戀/友誼大增、心情 +8`,
        prob: 100,
        action: "evt_cia_join_np"
      });
    }
    choices.push(
      {
        title: `【推門喝止 · 嚴明世家禮法訓誡分開】趁未釀大錯當場斥責拆散，守住門庭體面`,
        meta: "免費 · 100% · 零親密 · 清譽 +6、聲望 +5、後宅和睦 +4（兩人心懷愧懼、好感微降）",
        prob: 100,
        action: "evt_cia_scold"
      },
      {
        title: `【動用家法 · 嚴懲示警並隔絕往來】立威震懾內外院，杜絕後宅流言蜚語`,
        meta: "免費 · 100% · 零親密 · 清譽 +7、權勢 +5、聲望 +4（涉事者好感/親情 -8、和睦 -3）",
        prob: 100,
        action: "evt_cia_punish"
      }
    );
    return {
      id: "evt_clan_internal_affair",
      category: "romance",
      tone: "tradeoff",
      targetNpcId: actorA.isChildActor ? (actorB.isChildActor ? null : actorB.id) : actorA.id,
      targetNpcId2: (!actorA.isChildActor && !actorB.isChildActor) ? actorB.id : null,
      targetChildId: actorA.isChildActor ? actorA.id : (actorB.isChildActor ? actorB.id : null),
      title: `深宅暗情 · 撞破「${actorA.name}」與「${actorB.name}」私會`,
      cg: pairKind === "retainer_retainer" || pairKind === "child_retainer" ? CG_BANNERS.study : CG_BANNERS.secret_pavilion,
      desc: introMap[pairKind] || introMap.retainer_consort,
      affairContext: {
        pairKind,
        actorAType: actorA.isChildActor ? "child" : "npc",
        actorAId: actorA.id,
        labelA,
        actorBType: actorB.isChildActor ? "child" : "npc",
        actorBId: actorB.id,
        labelB,
        canJoinNp: !!canJoinNp
      },
      choices
    };
  }

  // NPC-to-NPC vivid atmospheric romance/intimacy world chronicle vignette
  function buildNpcIntimacyLog(topNpc, bottomNpc, conceived) {
    const scenes = [
      `暖閣紅燭搖曳，${topNpc.name}在桃花陳釀的醉意微醺間將${bottomNpc.name}抵入緋色錦帳，指尖挑開玉帶一路吻落鎖骨，兩人低喘與破碎呻吟交織至夜深，終在情難自禁的深處內射裡徹底水乳交融。`,
      `細雨敲打青瓦，${topNpc.name}於後院白玉湯池的白霧氤氳中從身後緊擁${bottomNpc.name}溫存纏綿，滾燙肌膚在水波裡緊貼起落，拍水聲與細碎叫床聲相和，直待雙雙攀上熾熱高潮方擁眠歇息。`,
      `秋夜桂香穿窗入懷，${topNpc.name}與${bottomNpc.name}秉燭對酌敘舊後春心難抑，書案前寬衣擁吻至錦床深處，紅帳裡喘息汗濕、抵死纏綿，一番濃情內射後直鬧到三更方歇。`
    ];
    let text = pick(scenes);
    if (conceived) {
      text += `數日後醫官過府診出喜脈，${bottomNpc.name}竟已暗結珠胎，待十月懷胎將誕下非異瞳新丁，令兩家大喜過望！`;
    }
    return text;
  }

  // Build interactive 3-choice event when hosting a Court Colleague Banquet at home triggers drunken passion
  function buildColleagueHomeDrunkEvent(state, colleagueNpc, targetInfo) {
    const p = state.player;
    const tName = targetInfo.name;
    const tLabel = targetInfo.label;
    const isPlayerTarget = targetInfo.type === "player";
    const witProb = Math.min(95, Math.max(40, Math.round(42 + (p.stats.lit + p.stats.sch) * 0.36)));
    const desc = isPlayerTarget
      ? `府中花廳紅燭漸短，幾壺陳年會稽花雕下肚後，受邀赴宴的朝堂同僚「${colleagueNpc.name}」早已雙頰飛紅、眼底浮起深濃醉意。僕役退下換茶之際，他忽然起身拉住你的衣袖，借著七分酒膽將你輕擁至雕花屏風後側，滾燙吐息伴著清冽酒香拂過耳廓，低啞傾訴仰慕你絕色風華與滿腹經綸已久，指尖竟順著腰間玉帶摩挲起來……`
      : `府中花廳夜宴至三更，賓客微醺散席之際，你暫離偏廳核對茶點，卻見醉意燻然的朝堂同僚「${colleagueNpc.name}」在曲廊暖閣外與前來奉醒酒茶的${tLabel}「${tName}」撞個滿懷！琥珀酒香混著夜風瀰漫，${colleagueNpc.name}眼尾泛紅、酒後失態地攥住${tName}微涼手腕將人半擁入偏閣竹簾之內，而${tName}亦似被酒氣與對方顯赫風儀擾亂心神，耳根泛紅卻一時未能掙開……`;

    const mainSpDrk = isPureHead(state) ? state.npcs.find(n => n.alive && n.isSpouse) : null;
    const playerInterceptShieldOnly = !!(p.pregnancy || (mainSpDrk && mainSpDrk.id !== colleagueNpc.id));
    const choices = isPlayerTarget
      ? [
          {
            title: `【順水推舟 · 留宿暖閣與${colleagueNpc.name}醉夜纏綿】放任酒意燃情，共度銷魂春宵並深結朝堂密契`,
            meta: "100% 免費 · 展開 3000+ 字完整醉酒親密過程（15%受孕判定） · 友誼 +9、愛戀 +8、政績 +7、權勢 +6（未婚清譽 -4）",
            prob: 100,
            action: "evt_hbd_yield"
          },
          {
            title: `【巧言調笑周旋 · 趁醉套取朝堂秘辛而不失分寸】借機試探同僚底牌，既保清白又賺實利`,
            meta: `勝算 ${witProb}% · 免費 · 零緋聞 · 成功獲政績 +7、朝廷忌憚 -6、清譽 +4；小挫僅定力 +5`,
            prob: witProb,
            action: "evt_hbd_intercept"
          },
          {
            title: `【端上醒酒清茶 · 恪守禮法遣護院禮送回府】從容化解醉態，守住清白門風`,
            meta: "100% 免費 · 零親密 · 清譽 +6、後宅和睦 +8、定力 +6",
            prob: 100,
            action: "evt_hbd_sober"
          }
        ]
      : [
          {
            title: `【默許偏閣春色 · 暗中屏退僕役成全這場醉夜秘情】任由${colleagueNpc.name}與${tLabel}「${tName}」沉淪酒意，以此換取莫大朝堂奧援`,
            meta: "100% 免費 · 展開 3000+ 字完整 NPC 醉酒親密過程（含元陽處子與 15% 受孕判定） · 政績 +7、權勢 +8、同僚友誼 +7（和睦 -8、清譽 -6）",
            prob: 100,
            action: "evt_hbd_yield"
          },
          playerInterceptShieldOnly
            ? {
                title: `【家主挺身解圍 · 護回${tName}並親遣護院禮送${colleagueNpc.name}歸邸】${p.pregnancy ? "身懷六甲亦從容斡旋護親，守禮送客兼保朝堂情面" : "恪守純愛專情誓約，從容護親並體面送客兼顧朝堂情面"}`,
                meta: "100% 免費 · 零親密守節 · 家人親情／好感 +7、後宅和睦 +8、清譽 +8、政績 +7",
                prob: 100,
                action: "evt_hbd_intercept"
              }
            : {
                title: `【家主挺身接管 · 護回${tName}並由自己陪${colleagueNpc.name}留宿暖閣】護住家人名節，親自承接同僚醉後熾熱索求`,
                meta: "100% 免費 · 護住家人清白並觸發主角 × 同僚 3000+ 字醉酒纏綿 · 家人親情／好感 +7、後宅和睦 +8、同僚友誼 +9、愛戀 +8、政績 +7",
                prob: 100,
                action: "evt_hbd_intercept"
              },
          {
            title: `【即刻現身奉上醒酒茶 · 禮送${colleagueNpc.name}登車歸府】凜然護住${tLabel}名節，絕不容許府中失儀`,
            meta: "100% 免費 · 零親密 · 清譽 +8、後宅和睦 +7、家人親情／好感 +7、定力 +6",
            prob: 100,
            action: "evt_hbd_sober"
          }
        ];

    return {
      id: "evt_colleague_home_drunk",
      category: "romance",
      tone: "tradeoff",
      targetNpcId: colleagueNpc.id,
      targetNpcId2: ["spouse", "side", "retainer"].includes(targetInfo.type) ? targetInfo.id : null,
      targetChildId: targetInfo.type === "child" ? targetInfo.id : null,
      title: `花廳醉夜 · ${colleagueNpc.name}酒後情動（${isPlayerTarget ? "家主本人" : `${tLabel}·${tName}`}）`,
      cg: CG_BANNERS.chamber,
      desc,
      choices,
      drunkContext: {
        colleagueId: colleagueNpc.id,
        targetType: targetInfo.type,
        targetId: targetInfo.id,
        targetName: tName,
        targetLabel: tLabel
      }
    };
  }

  // Full 3000+ character sensory-rich vernacular narrative for drunken home-banquet NPC-to-NPC intimacy
  // Covers spouse, side consort, adult clan child (age >= 18), or clan retainer with concrete top/bottom sensations,
  // deep inner monologue, dialogue, explicit vocalizations, dual climax, internal ejaculation & outflow visuals.
  function buildDrunkBanquetNpcStory({ state, colleagueNpc, targetObj, targetType, targetLabel, topObj, bottomObj, topLosesYuanyang, bottomLosesChuzi, conceived, pregChance, receiverPregnant, receiverOverAge }) {
    const season = state.date.season;
    const envDesc = pick(SEASON_ENV[season] || SEASON_ENV["秋"]);
    const voice = getVoice(colleagueNpc.personality);
    const topName = topObj.name;
    const bottomName = bottomObj.name;
    const cName = colleagueNpc.name;
    const tName = targetObj.name;
    const isTopColleague = topObj.id === colleagueNpc.id;
    const anyFirstNight = !!(topLosesYuanyang || bottomLosesChuzi);
    const paragraphs = [];

    // Paragraph 1: Atmospheric Home Banquet Setting & Intoxicated Silence
    paragraphs.push(
      `三更鼓聲遠遠自長街傳來，${state.clanName}花廳外的朱漆燈籠在夜風裡微微晃動，投下一片暖橘而迷離的光暈。席間殘酒猶溫，白玉壺裡剩著半壺醇香濃烈的會稽花雕與桂花陳釀，琥珀酒液在紅燭映照下泛出誘人微光。${envDesc}偏廳暖閣裡厚重的猩紅絨簾已被夜風拂合，門外僕役早被遠遠支開，滿室靜得只剩銅爐裡沉香緩緩燃燒的細響，以及隔著一扇雕花紫檀屏風愈發沉重滾燙的急促呼吸。酒香與沉香交織蒸騰，把整間暖閣烘得彷彿與世隔絕，連平日裡最森嚴的世家門禁與禮法界線，也在這場微醺夜色裡悄然軟化融解。`
    );

    // Paragraph 2: Deep 150+ Char Psychological Monologue tailored to target role (good & desire coexisting)
    const innerMonologueMap = {
      spouse: `作為執掌中饋的正室，${tName}心底原是明鏡似地清楚分寸與禮法。方才步入偏閣替客官奉醒酒茶時，他原只打算依著世家規矩妥帖安頓便退回內院；可當${cName}帶著濃冽酒氣俯身逼近、滾燙掌心驟然握住自己微涼腕骨的那一瞬，連日來操持偌大家業積攢的孤清、委屈與壓抑許久的隱秘渴望，竟像被點燃的枯葦般轟然翻湧。他一邊暗自警醒眼前人是家主宴請的朝堂同僚、稍有差池便會招致後宅波瀾，另一邊卻在對方帶著上位者強勢與灼熱愛慕的凝視下呼吸發緊，骨縫裡湧上一陣背德又戰慄的悸動，連推拒的手掌都軟了力道。而七分醉意的${cName}眼底暗火翻騰，早已把白日裡官場的謹小慎微拋諸腦後，腦中只剩懷中這具清貴溫潤的身軀，明知越矩卻偏要順著心底最貪婪的念頭將人徹底佔為己有。`,
      side: `身為府中側君，${tName}向來懂得察言觀色、進退合宜。今夜在花廳外撞見微醺失態的${cName}時，他起初還低垂著眼睫想借口回房避嫌；誰料這位手握權柄的朝中貴客借著酒勁扣住他的腰際，啞聲吐出滿含炙熱讚嘆的低語，那股陌生又危險的滾燙氣息直撲面門，竟令他向來沉靜的心湖驟然掀起狂瀾。他心裡明明白白計較著這番糾纏既能替門庭換來強援、又恐觸犯內宅忌諱，羞恥與隱秘的期待在胸腔裡反覆拉扯，最終全被醇厚酒氣與身體本能的躁動淹沒，指尖微微發顫地攥緊了對方的官袍錦袖。醉眼迷離的${cName}望著眼前人眼尾微紅、欲拒還迎的絕色神態，心中早無半分官場顧忌，只覺今宵千金難買，誓要在這錦帳深處將這份動人心魄的軟玉溫香嚐個徹底。`,
      child: `年已及冠的${tName}本是${state.clanName}寄予厚望的成年才俊，白日裡總端著世家公子的清俊矜持與傲骨。方才席間陪客多飲了兩盞陳釀，臉頰猶帶著淺淺緋紅，此刻在偏廳暖閣被位高權重的朝堂前輩${cName}借著醉意逼至錦榻邊，他胸膛急促起伏，腦中一片空白與灼熱交錯。理智反覆提醒自己眼前人是府中尊客、切莫酒後失儀，可少年成年後初醒的滾燙血氣卻在對方滾燙掌心觸及頸側的剎那節節敗退，從未有過的羞恥、好奇與難以言喻的悸動順著脊骨竄遍全身，竟令他咬緊下唇卻挪不開半分腳步。而微醺的${cName}垂眸看著眼前年輕修長、帶著淡淡松墨清香與青澀酒暈的世家子弟，只覺心頭那股壓抑多時的暗火再難遏制，理智與克制在烈酒催化下瞬間土崩瓦解。`,
      retainer: `在府中聽命效力的門客${tName}平日裡行事沉穩幹練，今夜奉命照看醉客歸宿，原只當是一樁尋常差事。可當他攙扶著腳步虛浮的${cName}踏進偏廳暖閣、剛替對方卸下沉重玉帶時，竟冷不防被對方反手扣住肩背按倒在軟墊錦榻之上。四目相對的瞬間，濃郁酒香混著彼此驟然加快的呼吸噴灑在唇齒之間。${tName}心頭劇震，腦海裡掠過府中規矩與門客本分，卻也在對方灼熱而毫不掩飾的渴求目光裡生出一絲破罐破摔的隱秘心動——亂世浮沉，今夜這場無人知曉的荒唐沉淪彷彿成了彼此卸下重擔的唯一出口。酒意上頭的${cName}更不管什麼賓主禮數，只順著身體最熾烈的渴望牢牢扣住懷中人，決意今宵徹底放縱一場。`
    };
    paragraphs.push(innerMonologueMap[targetType] || innerMonologueMap.retainer);

    // Paragraph 3: Drunken Escalation, Pinning & First Kisses
    paragraphs.push(
      `「別走……今夜酒太烈，屋裡又這般靜，陪我再坐片刻……」${topName}沙啞低沉的嗓音貼著耳廓響起，溫熱酒氣直鑽進敏感的耳道，激得${bottomName}渾身輕輕一顫。不等回應，${topName}便借著酒勁猛地將人抵在鋪著厚實狐裘與猩紅蜀錦的軟榻深處，滾燙修長的手指毫不客氣地扣住對方微微發顫的下巴抬起，低頭便重重吻上那兩片早已因酒意而泛紅濕潤的唇瓣。起初還帶著幾分醉後的莽撞與試探，唇齒相碰間滿是甘醇花雕的餘香，很快便化作近乎掠奪般的深吻——滾燙靈舌撬開微微合攏的貝齒長驅直入，纏住對方退縮不及的軟舌反覆吮吸糾纏，直吻得${bottomName}肺腑間空氣稀薄、眼尾漫出一層晃動的水霧，從喉間逸出幾聲壓抑不住的細碎嗚咽，雙手推在對方堅實胸膛上反倒像無力的欲拒還迎。`
    );

    // Paragraph 4: Disrobing, Skin Contact & Torso Caresses
    paragraphs.push(
      `清脆一聲輕響，腰間玉帶被${topName}帶著薄繭的指節俐落挑開滑落榻畔，層層交領錦袍隨即順著修長肩線褪至臂彎，露出大片在紅燭下白皙得近乎發光的鎖骨與緊實胸膛。微涼夜氣甫一觸及裸露肌膚，便立刻被${topName}滾燙如炭的軀體密不透風地覆蓋取暖。熱吻沿著微仰的修長脖頸一路向下蔓延，時而以濕熱唇瓣細密親吻跳動的頸側脈搏，時而帶著醉酒的壞心眼用齒尖輕咬白嫩鎖骨與胸前兩點早已挺立泛紅的茱萸，舔舐吮吸間直激得${bottomName}腰肢不受控地向上弓起，白皙腳踝無意識地在錦被間輕輕磨蹭。滾燙大掌沿著細韌腰線一路下滑，肆意揉捏著渾圓緊緻而富有彈性的臀肉，掌心細汗與肌膚溫度彼此交融，將最後一絲清醒與矜持徹底燒成漫天春潮。`
    );

    // Paragraph 5: Detailed Foreplay & Slick Finger Opening
    const prepDesc = bottomLosesChuzi
      ? `指尖探向雙腿間那處從未遭人涉足的秘境時，${bottomName}頓時羞恥地併緊雙腿渾身發抖，緊緻柔嫩的處子入口乾澀而怯生生地縮成一團。${topName}眼底暗色愈濃，俯身從案頭取來溫熱未冷的玉蘭潤肌脂與清酒潤濕指節，先以指腹打著圈溫柔按壓揉軟那片敏感褶皺，趁著對方喘息微鬆的剎那緩緩擠入一截修長指節。溫熱而緊窒得驚人的嫩肉立刻死死咬住入侵的手指，${bottomName}忍不住倒抽一口冷氣、眼眶泛紅低泣。${topName}低聲哄著不斷加重愛撫，從一指輕柔抽插漸漸加至兩指、三指細細撐開擴張，指腹精準擦過體內一處微凸柔嫩的軟肉時，${bottomName}竟像觸電般猛地一顫，緊繃的身體驟然軟化，體內漸漸滲出溫熱濕滑的清亮水液，連呼吸都變得黏膩破碎。`
      : `滾燙修長的手指順著臀縫緩緩探入微張的秘處，蘸著案畔備好的玉蘭香膏耐心地在濕軟入口處打轉揉按，很快便順暢滑入兩根修長指節。體內早已在方才的熱吻與酒意挑逗下變得滾燙濕潤，柔滑軟肉急切地吸附著進出的手指發出細微黏膩的水聲。${topName}有意曲起指節在深處反覆按壓刮蹭那點要命的敏感紅心，直弄得${bottomName}腰眼發軟、白皙小腹不受控地輕微抽搐，前端早已高高抬頭滲出晶瑩清液，微張的口中溢出斷斷續續的甜膩喘息，雙腿不知不覺越張越開，坦然迎接著更深更燙的佔有。`;
    paragraphs.push(prepDesc);

    // Paragraph 6: Crucial Penetration — BOTH Top Inserting & Bottom Being Inserted Sensations (zero mechanical words)
    const entryDesc = bottomLosesChuzi
      ? `待到未經人事的緊窄幽口在細心開拓下變得柔軟濕滑，${topName}抽回沾滿水光的手指，分開${bottomName}微微發顫的修長雙腿架上自己勁瘦腰側，扶著早已滾燙漲硬、青筋隱現的灼熱昂揚緩緩抵在守持多年的處子關隘。他低頭親吻對方汗濕發燙的眼角，腰胯沉穩而霸道地向前緩緩一頂，一寸寸破開那層生澀緊繃的壁壘徹底沒入。破開處子關隘的剎那，一陣細銳撕裂般的酸脹痛意沿著入口蔓延開來，${bottomName}猛地仰起修長脖頸低呼出聲，晶瑩淚珠順著緋紅眼尾滑落鬢髮，身下素白蜀錦單上亦悄然暈開幾點殷紅落紅，見證著清白之身在這場醉夜裡徹底交付。`
      : `待到那方幽口在愛撫下變得濕軟滾燙、難耐地一張一合，${topName}抽出沾滿亮澤水色的手指，將早已灼熱飽脹得發疼的硬挺抵上濕潤褶皺，先輕輕磨蹭兩下引出懷中人一聲急切泣喘，隨即伴隨著兩人同時響起的壓抑長吟，沉腰一點點撐開層層緊緻軟肉、毫無保留地深埋到底。`;

    const topFeel = topLosesYuanyang
      ? `對向來守持純粹元陽的${topName}而言，這是此生頭一回沒入男子體內最深處的銷魂秘境——甫一突破窄口，近乎灼人的層層軟肉便密不透風地從四面八方緊密包裹上來，生澀緊窒得彷彿要把他整個人活活箍碎，又隨著懷中人細密的抽氣與戰慄一圈圈主動吸附吞吐。排山倒海的酥麻快感自腰眼轟然炸開直竄脊髓，逼得醉意微醺的${topName}喉結劇烈滾動、額角青筋微跳，竟死死按住對方細腰停在深處數息才敢緩緩動身，唯恐稍一放縱便當場潰不成軍。`
      : `對身為攻方的${topName}而言，一寸寸深入的每分每秒皆是銷魂蝕骨的感官煎熬與極致享受——那條濕熱窄道緊緻得超乎想像，柔嫩褶皺層層箍緊滾燙硬挺，每推進一分都能清晰感受到內壁滾燙軟肉急切地吸附絞纏上來，將頂端包裹得水洩不通，連對方最細微的抽搐與脈動都毫無保留地傳遞到自己身上。酸爽酥麻直衝天靈，逼得${topName}從胸腔深處溢出一聲低沉暗啞、滿含饜足與野性的粗重悶哼。`;

    const bottomFeel = bottomLosesChuzi
      ? `而初承男歡的${bottomName}更是渾身如墜熔爐般戰慄難抑——起初被硬生生撐開的緊澀脹痛很快便在滾燙體溫與綿密熱吻間化作令人頭暈目眩的酸軟脹滿。他無比清晰地感覺到那根灼熱碩大的硬挺在自己體內一寸寸破開生澀嫩肉、將深處褶皺徹底熨平填實；當最飽滿滾燙的頂端終於精準抵上腹內那點柔軟凸起輕輕一碾，一道滅頂電流驟然自小腹炸散至四肢百骸，逼得他眼前發白、雙手無助地死死揪緊對方肩背錦衣，連腳趾都因劇烈快感而緊緊蜷起。`
      : `而身下承接這一切的${bottomName}，更清楚體會到那股滾燙硬實的龐然存在如何將緊緻入口撐至極致。沉甸甸的飽脹充盈順著濕滑內壁直抵小腹深處，帶著微酸又羞恥的極致填滿感，而每當滾燙頂端精準擦過體內那點柔嫩紅心時，轟然炸開的銷魂電流便令頭皮發麻、雙腿軟得完全合不攏，熱汗順著緋紅雙頰滑進頸窩，整個人被這份霸道的侵入徹底釘在雲端之上，再也找不回半點白日裡的清冷自持。`;

    paragraphs.push(`${entryDesc}${topFeel}${bottomFeel}`);

    // Paragraph 7: Authentic Personality-Driven Dialogue & Explicit Moans
    const colVoiceLine = isTopColleague ? pick(voice.topSpeak) : pick(voice.bottomSpeak);
    const targetReplyMap = {
      spouse: `「唔啊……${cName}……別、別在這偏閣叫這麼大聲……外頭還有人……啊嗯……慢一點……太深了……」`,
      side: `「嗯啊……大人醉得厲害……別總頂那裡……要壞掉了……唔嗯……輕、輕些……啊……」`,
      child: `「唔……前輩……別這樣……太、太脹了……受不了了……啊嗯……別再磨那處了……嗯啊……」`,
      retainer: `「啊嗯……大人……這般荒唐若叫人瞧見……唔啊……別、別頂這麼重……腰要軟了……啊……」`
    };
    const tReply = targetReplyMap[targetType] || targetReplyMap.retainer;

    paragraphs.push(
      `兩人嚴絲合縫地緊密相連，短暫適應過後，${topName}便開始緩慢抽出大半再穩穩重重深頂到底。每一次抽離都帶出紅潤微翻的柔嫩內壁，伴隨清脆濕滑的黏膩水聲，緊接著又是一記毫不留情的深埋撞擊將所有空虛盡數填滿。${cName}眼尾浸著濃濃酒色與動情水光，沙啞低語道：${colVoiceLine}${tName}聞言耳根紅得幾乎滴血，身體卻誠實得緊緊絞住對方不放，斷斷續續從微張唇縫裡溢出一串甜膩發顫的破碎呻吟：${tReply}暖閣內早無半點世家禮教的客套寒暄，只剩露骨滾燙的呢喃與止不住的軟糯叫床聲此起彼落。`
    );

    // Paragraph 8: Drunken Rhythm Escalation (with gentle prenatal safeguard if already pregnant)
    if (receiverPregnant) {
      paragraphs.push(
        `縱使酒意洶湧，${topName}掌心撫過${bottomName}微微隆起的小腹時仍倏地清醒了幾分，唯恐衝撞了腹中胎脈，連忙收住莽撞勢頭，小心翼翼將人翻成側臥依偎的姿勢。他自背後嚴實環抱住那具微暖顫抖的軀體，一手穩穩托護在對方小腹下方避免受壓，另一手輕托起一條白皙修長的大腿微微拉開角度，改以深沉、緩慢而又極盡折磨的淺抽細碾持續進出。溫存克制的力道反倒將每一次擦過敏感紅心的酥麻拉得無比綿長，激得${bottomName}靠在對方寬闊溫熱的懷裡軟成一灘春水，忍不住回頭迎上滾燙熱吻，泣喘著喚出對方名字。`
      );
    } else {
      paragraphs.push(
        `陳釀酒勁徹底燒斷了理智的最後一根弦，${topName}眼神暗沉發燙，單手扣住${bottomName}兩隻纖細手腕強硬壓過頭頂按進錦枕，另一隻大掌死死掐住那截一握便軟的細腰，攻勢驟然變得大開大合、既快且猛！兩人身軀在凌亂蜀錦間反覆劇烈拍擊，發出清脆又令人臉紅心跳的肉體碰撞聲，床榻與雕花屏風在急促撞擊裡微微震顫。滾燙汗珠順著${topName}緊鎖的眉骨與下頜滑落，一滴滴砸在懷中人劇烈起伏的白皙胸膛與小腹上，順著緊實腰窩滾入緊密相連的腿間，激起更濕滑泥濘的水聲。`
      );
    }

    // Paragraph 9: Heightened Vocalizations, Scratches & Complete Surrender
    paragraphs.push(
      `「啊嗯……太快了……頂到最裡頭了……唔啊……不要……啊、啊啊——！」清脆軟糯又帶著泣音的叫床聲再也壓抑不住，隨著每一記重重深頂破碎地灑落錦帳。${bottomName}雙眸迷離失了焦距，潮紅從白皙雙頰一路蔓延至胸口與腿根，滿是薄汗的雙臂緊緊攀住${topName}結實滑膩的肩背，修剪圓潤的指尖無意識陷進皮肉，在滾燙脊背上劃出一道道淡紅曖昧的抓痕。兩人唇舌交纏間早已分不清誰在主導、誰在臣服，只憑著醉酒後最赤裸熾熱的本能彼此索求、彼此沉溺，把世家名利與門戶顧忌盡數拋在九霄雲外。`
    );

    // Paragraph 10: Approaching Mutual Climax
    paragraphs.push(
      `滾燙情潮在反覆精準的碾磨撞擊中終於推向無可挽回的頂峰。${topName}只覺那方濕熱幽穴愈發炙燙收緊，柔嫩內壁不再規律舒張，而是開始一陣陣急促紊亂地痙攣絞咬，如一張滾燙絲絨柔網死死箍緊頂端不放，逼得他太陽穴突突直跳、下腹積蓄的滾燙熱流翻騰欲裂，喉間滾出低沉壓抑的粗喘。而身下的${bottomName}早已到達承受極限，小腹深處像聚起一團越縮越緊的白熾電流，每一次深頂擦過內裡敏感處都激得眼前白光閃爍，修長脖頸無力向後仰起，前端早溢滿晶瑩愛液，在緊貼摩擦的小腹間拖曳出一片濕滑水光，整個人如狂潮中的扁舟般劇烈顫抖泣喘。`
    );

    // Paragraph 11: Dual Climax & Deep Internal Ejaculation
    const yuanyangBurst = topLosesYuanyang
      ? `那股密密麻麻、近乎抽空魂魄的極致絞吸徹底擊潰了${topName}守持半生的防線——積蓄多年的純粹元陽在這一刻如熔金決堤般轟然迸發！${topName}喉間滾出一聲低沉沙啞、再也壓抑不住的長哼，雙臂鐵箍般將懷中泣喘打顫的人死死鎖緊，腰胯猛地頂至最無可再深的盡頭，隨著體內一波強過一波的劇烈脈動，將滾燙濃稠的初泄元陽全數傾瀉灌注進最深處，灼熱白濁一波接一波拍打在痙攣不止的柔嫩內壁之上，直將那方溫熱腹腔灌得滿滿當當。`
      : `那股密密麻麻、直擊靈魂的劇烈絞吸徹底沖垮了${topName}最後一絲自持——他發出一聲低沉性感的沙啞悶哼，雙手死死掐緊懷中人汗濕纖腰猛然沉身頂至最深處，緊貼著那塊瘋狂抽搐的敏感軟肉徹底釋放！滾燙濃稠的精液隨著猛烈搏動一股接一股盡數傾瀉灌注進幽深溫熱的腹腔之中，滾燙熱流沖刷過最脆弱敏感的內壁，逼得${bottomName}小腹一陣陣痙攣收縮，發出一聲綿長微弱、幾近昏厥的銷魂吟哦。`;

    paragraphs.push(
      `「啊——！不行了……要去了……好燙……唔啊啊——！」${bottomName}渾身劇烈弓起，潔白腳趾緊繃得泛白，在一聲拔高綿長、甜膩帶哭腔的絕頂浪吟裡率先登上雲端極樂！前端猛烈抖動著接連噴灑出數股滾燙清白濁液，稀稀落落濺滿了彼此起伏不定的小腹、胸膛與緊貼的大腿內側，與此同時，體內深處因滅頂高潮瘋狂絞緊抽搐。${yuanyangBurst}兩具被汗水與酒氣浸透的身軀在餘韻浪潮裡緊緊相擁戰慄，唇瓣依舊難分難捨地輕啄著，久久迴盪著急促紊亂的喘息與心跳。`
    );

    // Paragraph 12: Post-Climax Withdrawal, Semen Outflow & Sensual Visuals
    const outflowVisual = bottomLosesChuzi
      ? `伴隨著一聲輕微濕滑的「啵」聲，那道早已充血紅腫、一時合不攏的柔嫩處子穴口頓時兜不住灌得過滿的濃精，幾縷滾燙濃稠的乳白濁液混著數絲淡粉初夜落紅緩緩湧了出來，沿著白皙微顫的大腿內側蜿蜒滑落，滴在凌亂猩紅蜀錦上暈開大片曖昧濕痕。`
      : `伴隨著一聲清晰濕軟的水聲，那道被徹底疼愛至充血泛紅、一時難以合攏的柔嫩穴口再也兜不住滿溢熱液，滾燙濃稠的乳白精液頓時一縷接一縷緩緩流出，順著泛紅打顫的腿根與大腿內側向下流淌，將白皙細膩的腿肉染得一片濕滑發亮。`;

    paragraphs.push(
      `許久之後，狂風驟雨般的喘息方才漸漸平復。${topName}垂眸望著懷中眼尾猶濕、滿面春潮的${bottomName}，低頭吻去對方額際汗濕的碎髮，戀戀不捨地緩緩退開身軀。${outflowVisual}燭光下放眼望去，${bottomName}白皙身軀處處佈滿深淺不一的曖昧紅印與細密薄汗，平坦小腹、微張腿間與身下蜀錦更是沾滿了交歡留下的晶瑩白濁，濃郁曖昧的麝香混著殘留花雕酒氣瀰漫整座偏閣，勾勒出一幅香艷至極、令人心頭滾燙的醉夜春圖。`
    );

    // Paragraph 13: Morning Aftercare, Secret Pact & 15% Pregnancy Outcome
    const pctText = Math.round((pregChance || 0.15) * 100);
    const firstTag = anyFirstNight
      ? `【初夜落紅 · ${topLosesYuanyang && bottomLosesChuzi ? "元陽處子雙交" : (bottomLosesChuzi ? `${bottomName}初破處子` : `${topName}初泄元陽`)}】`
      : "";
    let pregOutcomeText = "";
    if (conceived) {
      pregOutcomeText = `就在這場酒酣失控的深處內射之中（受孕判定機率 ${pctText}%），一縷隱秘而熾熱的新生血脈竟悄然在${bottomName}腹中落地生根！日後十月懷胎分娩之時，必將為${state.clanName}內宅與朝堂牽出一段牽動多方的百年秘辛。`;
    } else if (receiverPregnant) {
      pregOutcomeText = `（因${bottomName}本已懷有身孕，此番格外收斂力道護胎，胎象安穩無虞。）`;
    } else if (receiverOverAge) {
      pregOutcomeText = `（${bottomName}已過適孕之齡，今宵僅留這段銷魂醉夢，並無添丁之虞。）`;
    } else {
      pregOutcomeText = `（本次被內射方為${bottomName}，受孕判定機率 ${pctText}%，暫未受孕。）`;
    }
    paragraphs.push(
      `${firstTag}【醉夜秘情 · 溫帕善後】窗外漸透微白，${topName}赤足下榻取來溫水與素帕，極盡溫柔地替昏昏欲睡的${bottomName}擦淨腿間流出的殘精與滿身汗跡，仔細替對方攏好衣襟遮去鎖骨紅痕，又俯身在耳畔低語許下日後於朝堂全力照拂${state.clanName}的密約，方才趁著晨霧未散悄然整冠出閣。這段藏在花廳酒香裡的秘密春宵無人外傳，卻已在兩人心底烙下難以抹去的滾燙印記。${pregOutcomeText}`
    );

    return {
      title: `花廳醉夜秘情 · ${topName} × ${bottomName}（${targetLabel}）`,
      cg: CG_BANNERS.chamber,
      paragraphs
    };
  }

  // Full 3,000+ character dramatic vernacular narrative for non-consensual violation scenes (abduction, prison, forced marriage trap)
  // Supports protagonist, NPC (including spouses/consorts/retainers), and adult clan child victims; single or multi-aggressor (1-3) gang violation;
  // explicitly depicts alpha-top victims being overpowered and internally ejaculated into, with post-rescue pregnancy continuity
  function buildForcedViolationStory({ state, aggressorNpc, aggressorNpcs = null, biologicalFatherNpc = null, victimType = "player", victimObj, victimIsPlayer, sceneKey, contextLabel, topLosesYuanyang, bottomLosesChuzi, conceived, pregChance, receiverPregnant, receiverOverAge }) {
    const rawAggs = (Array.isArray(aggressorNpcs) && aggressorNpcs.length) ? aggressorNpcs.filter(Boolean) : (aggressorNpc ? [aggressorNpc] : []);
    const agg1 = rawAggs[0] || aggressorNpc || { name: "惡徒", rank: 0, occId: "occ_bandit" };
    const agg2 = rawAggs[1] || null;
    const agg3 = rawAggs[2] || null;
    const isMulti = rawAggs.length >= 2;
    const allAggNames = rawAggs.length ? rawAggs.map(a => a.name).join("、") : (agg1.name || "惡徒");
    const topName = agg1.name || "惡徒";
    const bioFatherName = biologicalFatherNpc?.name || topName;
    const botName = victimObj?.name || (state?.player?.name || "徐寶寶");
    const victimIsTop = victimObj?.role === "攻";
    const topTitle = agg1?.rank > 0 ? (OFFICIAL_RANKS[agg1.rank]?.title || "權貴") : (OCCUPATION_CATALOG[agg1?.occId]?.name || "梟雄");
    const sceneMap = {
      abduction_lair: {
        titleTag: isMulti ? "暗寨遭擄 · 群惡輪辱" : "暗寨遭擄受辱",
        cg: CG_BANNERS.captive_chamber,
        place: "黑松暗寨深處的石砌密室",
        air: "潮冷松脂味、鐵鏽氣與烈酒的嗆辣氣息",
        bed: "鋪著粗麻虎皮的硬木長榻",
        restraint: "雙腕被浸水麻繩反縛在床頭鐵環上，手腕已被磨出一圈暗紅血痕",
        light: "牆角那盞昏黃油燈在山風縫隙裡劇烈搖曳，將糾纏拉長的影子投在冰冷斑駁的石壁上"
      },
      prison_cell: {
        titleTag: isMulti ? "詔獄暗夜 · 輪番受辱" : "詔獄暗夜遭辱",
        cg: CG_BANNERS.court,
        place: "陰濕幽暗的州府地牢內間",
        air: "發霉稻草、鐵鎖冷霜與濃重沉香混雜的窒息味道",
        bed: "冰冷堅硬的青石囚榻與薄薄一層殘破氈布",
        restraint: "腕間沉重鐵鐐叮噹作響，冰涼鐵鏈死死鎖住行動，叫人退無可退",
        light: "高牆鐵窗外漏進一縷慘白冷月，混著獄廊外搖晃的紅紗風燈，映得滿室陰森逼人"
      },
      forced_bridal: {
        titleTag: isMulti ? "逼婚別院 · 群惡折辱" : "逼婚別院遭辱",
        cg: CG_BANNERS.captive_chamber,
        place: "重門反鎖的朱漆逼婚別院暖閣",
        air: "濃烈刺鼻的合歡薰香、傾翻的殘酒與冷雨穿窗的濕寒",
        bed: "垂著暗紅紗帳卻宛如囚籠的雕花拔步大床",
        restraint: "身中蒙汗軟筋散，四肢酸軟發沉，雙腕更被對方扯下赤紅錦帶緊緊捆在床柱之上",
        light: "兩支龍鳳喜燭燃得劈啪作響，滴落滾燙燭淚，反襯得滿室荒誕又凌厲"
      },
      ambush_manor: {
        titleTag: isMulti ? "荒宅遇伏 · 輪番遭辱" : "荒宅遇伏遭辱",
        cg: CG_BANNERS.night_raid,
        place: "城郊荒廢已久的廢棄山莊偏院",
        air: "枯葉腐泥、夜露寒霧與男子身上滾燙的酒氣",
        bed: "覆著薄灰的陳舊梨木羅漢榻",
        restraint: "雙臂被點住穴道兼以素巾死死反綁，肩背被重重壓在冰冷榻沿上動彈不得",
        light: "半截殘燭在缺口青瓷碟上幽幽跳動，照亮漫天飛舞的塵埃與男人眼底肆無忌憚的掠奪暗火"
      },
      plaything_cage: {
        titleTag: isMulti ? "禁臠暗閣 · 群惡玩弄" : "禁臠暗閣 · 淪為玩物",
        cg: CG_BANNERS.captive_chamber,
        place: "重兵把守、以鎏金鎖鏈封門的私密禁臠內閣",
        air: "濃郁催情沉香、酒氣與揮之不去的淫靡溫熱氣息",
        bed: "鋪著暗紅錦褥卻四角釘著精鋼鎖環的寬大軟榻",
        restraint: "腳踝與手腕皆被刻花玄鐵長鏈鎖死在床柱之間，活動範圍不過方寸，徹底淪為任人擺佈的禁臠玩物",
        light: "數盞猩紅紗燈終日不熄，昏昧曖昧的紅光將帳內無處可逃的屈辱與顫抖映照得一清二楚"
      }
    };
    const sc = sceneMap[sceneKey] || sceneMap.abduction_lair;
    const clanLabel = state?.clanName || "徐氏";
    const anyFirstNight = !!(topLosesYuanyang || bottomLosesChuzi);
    const victimRoleNote = victimIsPlayer
      ? `身為${clanLabel}家主，${botName}平日裡運籌帷幄、清貴自持，那一雙流轉異彩的眸子何曾受過這等折辱`
      : (victimType === "child"
        ? `身為${clanLabel}第 ${victimObj?.generation || 2} 代悉心培育的俊雅子弟，「${botName}」平日裡錦衣玉食、清俊傲岸，何曾料到竟會遭惡黨設計擄入魔窟`
        : (victimObj?.isSpouse || victimObj?.isSideConsort
          ? `身為${clanLabel}府中備受寵愛敬重的${victimObj.isSpouse ? "正室" : "側君"}，「${botName}」何曾料到外出竟會遭惡徒截擄，落入這等暗無天日的囚室之中`
          : `素來清高傲骨的「${botName}」何曾料到竟會落入「${allAggNames}」設下的毒計之中`));
    const topVictimHumiliation = victimIsTop
      ? `更叫${botName}肝膽欲裂、目眥盡裂的是，自己向來是俯視掌控他人的剛烈攻方，平生從未想像過竟會被人用蒙汗藥與麻繩死死制伏，淪落到雙腿被迫大張、任由這些卑劣惡徒壓在身下強行侵犯後穴甚至內射灌精的境地！`
      : "";
    const paragraphs = [];

    if (!isMulti) {
      // Single-aggressor 13-paragraph full narrative (3,400+ chars)
      paragraphs.push(
        `夜色如墨，寒雨敲打著簷瓦發出急促而冷酷的聲響。${sc.place}內門閂落鎖，空氣裡瀰漫著${sc.air}。${sc.light}。${botName}被重重摔落在${sc.bed}上，${sc.restraint}。門軸發出刺耳的吱呀聲後被反手插緊，${topTitle}「${topName}」披著尚未散盡寒氣的玄色大氅步步逼近，鞋底踩在石磚上的每一下悶響都像敲在繃緊的心弦上。那雙帶著居高臨下侵略慾的眼睛肆無忌憚地從${botName}微亂的髮冠一路滑過白皙修長的頸項，最後停在被扯散衣襟後微微起伏的胸膛上，唇角勾起一抹殘酷又熾熱的冷笑。`
      );
      paragraphs.push(
        `${victimRoleNote}！${topVictimHumiliation}冰冷的怒意與屈辱像毒蛇般順著脊背猛然竄上心頭，${botName}胸口劇烈起伏，幾乎要將一口銀牙咬碎在唇齒之間。腦海裡一瞬間閃過無數念頭：若此刻自絕經脈硬拚一死，固然可以保全清白，可門庭基業、族中尚待扶持的親眷故友又該託付給誰？仇人仍在眼前猖狂得意，若真就這樣窩囊地死在暗無天日的囚室裡，只會叫親者痛、仇者快！這口蝕骨之恨必須活著嚥下去，哪怕今晚血肉受盡踐踏、清名蒙上塵埃，也要牢牢記住${topName}每一寸嘴臉與每一分折辱。來日只要留得殘軀脫出樊籠，他日定要百倍千倍討還今日血債，叫這衣冠禽獸連本帶利墜入無間地獄！想到此處，${botName}眼底翻湧的淚意竟被一股近乎慘烈的冷靜生生逼回，唯餘下刀鋒般冰冷的恨意死死釘在逼近的身影上。`
      );
      const topTaunt = victimIsTop
        ? `「平日裡在人前擺盡強硬攻勢的架子，誰曉得被捆在榻上後腰身竟生得這般勁瘦誘人？今夜便叫你親口嘗嘗被人壓在身下、後頭被活生生撐開灌滿精液是什麼滋味！」`
        : `「怎地，平日裡高高在上的清貴架子呢？如今落在我的掌心裡，倒還敢拿這種想剮了我的眼神瞪人？」`;
      paragraphs.push(
        `${topTaunt}${topName}俯身單膝壓上榻沿，大手猛地攥住${botName}清瘦的下頷，指腹粗暴地摩挲過對方泛白卻依舊緊抿的唇瓣，低聲哂笑，「越是這副寧死不屈的硬骨頭，折斷起來才越叫人血脈僨張。」${botName}猛力偏頭想甩開那隻令人作嘔的鐵掌，喉間滾出沙啞卻字字帶血的冷斥：「${topName}，你這卑鄙無恥的小人！用下三濫的手段算計暗算，算什麼英雄好漢？有種今日便一刀殺了我，否則只要我還剩一口氣，來日必將你碎屍萬段！」那聲厲叱非但沒嚇退眼前惡徒，反倒像澆在烈火上的熱油，${topName}瞳孔驟然一暗，低笑著俯頭逼近：「殺你？這般絕色的身骨、這般烈性的脾氣，殺了豈不可惜？今夜我便要親手剝光你一身傲骨，叫你記住是誰徹底佔了你的身子！」`
      );
      paragraphs.push(
        `話音未落，嘶啦一聲裂帛脆響震破了室內的死寂。${topName}毫不憐香惜玉地扯斷了${botName}腰間玉帶與中衣繫繩，粗暴地將素色錦袍從肩頭一路褪至肘彎，連同褻褲也狠狠拽過膝頭扔落在地。驟然襲來的夜寒讓${botName}赤裸的脊背激起一層細密戰慄，清瘦修長卻線條勻稱的身軀毫無遮掩地曝露在昏黃燭影之下。被反縛的雙肩被迫向後張開，鎖骨凹陷處隨著急促呼吸劇烈起伏，平坦小腹緊緊繃成一道孤傲卻脆弱的弧線。${topName}喉結劇烈滾動了一下，帶著厚繭的炙熱手掌隨即重重覆上對方光潔的胸膛與腰側，五指收攏時毫不留情地在細膩肌膚上掐出深紅指印。${botName}拚命扭動腰胯想要躲開那雙滾燙如烙鐵的髒手，卻只換來對方更沉的膝蓋強硬頂進雙腿之間，將掙扎的兩條修長大腿死死分開壓在冰冷榻面上。`
      );
      paragraphs.push(
        `滾燙而帶著酒氣的唇舌蠻橫地封了下來，全然沒有半分溫存，盡是懲罰與佔有的撕咬。${botName}緊緊閉齒抗拒，下唇很快被咬破滲出一絲腥甜血味，${topName}乾脆用指節捏開牙關，滾燙舌尖霸道地長驅直入，追逐攪弄著拚命躲閃的軟舌，逼得喉間溢出一陣陣破碎壓抑的嗚咽。待對方快要窒息缺氧時，${topName}才鬆開紅腫沾血的唇瓣，一路啃咬向下，在白皙頸側、凸起喉結與鎖骨上留下一個又一個深紫發燙的牙印與吮痕。粗糙舌面掃過胸前那兩點因寒意與羞憤而緊繃微立的紅櫻時，牙齒故意重重一碾，激得${botName}渾身劇烈一震，脊背猛地弓離榻面，從齒縫裡漏出一聲極力壓抑卻依舊發顫的痛哼：「唔……放開……別碰我……滾開！」那帶著哭腔卻硬撐著的喘息在空曠暗室裡迴盪，更徹底勾起了施暴者骨子裡的獸性。`
      );
      paragraphs.push(
        `${topName}單手鉗住${botName}劇烈掙扎的細腰，另一手抓過案上冰涼的殘酒與一盒粗製脂膏，毫無預兆地直接潑灑在兩人之間隱秘緊閉的股縫處。刺骨冷液激得${botName}失聲抽氣，整個身子僵成拉滿的弓弦。「別急，免得等會兒傷得太重、叫你撐不到天亮。」${topName}沙啞低哼著，修長卻生滿繭子的手指毫不講理地抵住那處從未任人輕褻、緊緊縮成一團的柔嫩後穴，憑著蠻力生生擠了進去！${victimIsTop ? `身為攻方的${botName}平生何曾被人這般探指入後，那種尊嚴被徹底碾碎的駭然與異物強撬的劇痛同時炸開，` : `驟然被異物強行撬開的撕裂與異樣羞恥瞬間席捲全身，`}${botName}雙眼驟然瞪圓，脖頸青筋暴起，汗珠順著蒼白額角大顆滑落：「呃啊——！混帳……快拿出去……！」可那兩根冰冷又迅速被體溫捂熱的手指卻肆無忌憚地在緊窒濕滑的內壁裡抽插翻攪、強行撐開收縮抗拒的軟肉，指腹甚至惡意地反覆刮過深處那一塊令身子驟然發麻的隱秘突起，逼得${botName}大腿根止不住地痙攣打顫，又痛又恨得指尖幾乎摳進掌心肉裡。`
      );
      const breakDetail = bottomLosesChuzi
        ? `那處守身多年、${victimIsTop ? "身為攻方更是從未承歡過的" : ""}處子秘境從未承受過這等粗大熾熱的侵犯，剛被硬生生抵開半寸，便傳來一陣幾乎要將身軀一分為二的銳利撕痛，一縷溫熱殷紅的落紅隨即順著緊繃穴口滲了出來！`
        : `那處幽深緊窄的秘徑因極度抗拒而死死收緊，每一寸軟肉都在拼命排斥外來的入侵，卻終究敵不過對方傾盡全身重量的野蠻下壓！`;
      paragraphs.push(
        `不等後方徹底適應，${topName}早已按捺不住胯下脹痛欲裂的熾熱慾望，草草抽出沾滿酒液與脂膏的手指，單臂將${botName}兩條踢踹不止的長腿高高折向胸口，把那根青筋盤結、滾燙駭人的粗大男根直接抵在顫抖不止的後穴口，隨後沉腰狠狠一挺，強硬無比地破關直入！${breakDetail}對施暴者${topName}而言，前端剛一擠開那道頑強緊鎖的門戶，便立刻被一股灼熱潮濕、緊到幾乎令人窒息的軟肉死死箍住，層層疊疊的嫩壁因劇痛與驚懼劇烈抽搐絞緊，帶來一陣直衝天靈蓋的酥麻與殘酷征服感，激得他悶哼出聲，不顧身下人慘白臉色，硬生生扶著對方抖動的腰胯一路破開阻礙頂進最深處。而對身下被強行貫穿的${botName}來說，那一瞬間宛如一柄燒紅的鈍鐵被硬生生楔入體內，下身被徹底撐裂塞滿的劇痛、脹滿與冰冷屈辱同時炸開，滾燙粗碩的肉刃頂得五臟六腑都似移了位，每一寸脆弱內壁都被粗暴地刮開貼緊，連胸腔裡的空氣都被這記蠻橫貫穿生生撞碎！`
      );
      paragraphs.push(
        `「呃啊——！！痛……滾出去……你這禽獸……放開我……！」${botName}仰起修長脆弱的脖頸，發出一聲撕心裂肺的痛呼，眼尾終究被劇痛逼出滾燙淚水，順著微紅眼角滑落進鬢髮之間。身下那處被強行填滿的地方火辣辣地發脹作痛，每一次微微喘息都會牽動深埋在體內的粗長凶器，激起更深沉的酸脹與陣陣無力感。${topName}卻伏在耳畔貪婪地嗅著對方汗濕頸項間淡淡的清香，呼吸粗重得像頭失控野獸，咬著對方發紅的耳垂低啞嘲弄：「叫吧，儘管叫大聲些，這地方方圓三里連隻野狗都聽不見！嘴上罵得這般兇狠，底下這張小嘴卻把老子咬得死緊，恨不得吞進肚子裡去！」話剛說完，便毫無憐惜地抽出大半截，再挾著雷霆之勢狠狠撞回最深處！`
      );
      paragraphs.push(
        `啪、啪、啪——密集而沉重的肉體拍擊聲很快充斥了整間暗室。${topName}雙掌死死箍在${botName}泛紅纖韌的腰窩上，每一次沉腰撞擊都又深又重，將那截滾燙炙硬的凶器在緊窒滾熱的甬道裡反覆拖曳碾壓。${topName}只覺體內火氣愈燒愈旺，被對方緊得發瘋的濕熱內壁裹挾吸吮，每一下深撞都爽得脊骨發麻、額角青筋微跳，動作越發狂暴無章。而${botName}被撞得整個人像暴風雨裡的一葉孤舟般不斷向上滑動，又被粗魯地拖回身下重新貫穿。最令${botName}感到絕望又羞憤欲絕的，是經過幾十下狂風驟雨般的撞擊後，起初尖銳的撕痛竟漸漸化作一種無法控制的滾燙酸麻，每當對方粗大前端重重碾過腸壁深處那塊敏感軟點時，一陣觸電般的戰慄便強行衝垮理智，逼得腿心止不住湧出更多黏膩熱液，喉嚨裡竟開始不受控制地泄出細碎羞恥的泣音與哭喘：「唔……別……別撞那裡……啊啊……太深了……會壞掉的……停下……」`
      );
      paragraphs.push(
        `見身下這向來孤高自傲的男人終於在狂暴掠奪下眼波迷離、哭喘連連，${topName}心底那股扭曲的佔有慾更是膨脹到了極致。他低喘著強行將${botName}翻壓成半跪趴伏在榻邊的羞恥姿勢，一手狠狠按住對方汗濕顫抖的後頸將臉壓進粗布枕畔，另一手揪住細韌腰肢抬高臀線，從後方大開大合地展開更猛烈的衝撞！這個角度讓本就深入的肉刃毫無阻礙地一寸寸頂向最幽深的秘處，每一次重擊都讓${botName}膝蓋發軟幾乎癱倒，卻又被那雙鐵鉗般的大手硬生生提著腰繼續承受。滾燙汗珠順著兩人緊貼交錯的胸背肆意滑落，撞擊聲混著濕膩的水聲與壓抑不住的哭吟交織成一場荒誕又香艷的夢魘。「哈啊……唔嗯……滾開……啊啊啊……不要再進來了……」${botName}雙手死死攥緊身下粗糙床褥，指節泛白，嘴裡明明還在咬牙咒罵，聲線卻早已在連綿不絕的深處頂弄裡碎得不成樣子，每一聲尾音都帶著泣顫與令人血脈噴張的媚啞。`
      );
      paragraphs.push(
        `狂風驟雨般的掠奪持續了不知多少刻，室內的燭火已然燃去大半。${topName}雙眼赤紅，感受著身下甬道越收越緊、燙得幾乎能灼傷人的瘋狂痙攣，明白自己已然逼近頂點，乾脆伸手繞到前方惡意握住${botName}早已在劇烈刺激與羞憤中被迫半昂起、滲出清液的前端，一邊在後方死命專挑深處敏感點發瘋般連續猛撞，一邊粗魯套弄！前後夾擊的滅頂刺激終於徹底擊潰了身體最後一道防線，${botName}猛地睜大盈滿淚光的眼眸，喉間爆發出一聲絕望又沙啞的高亢泣吟：「呃啊啊——！不要……要……唔啊！！」整具修長身軀如離水之魚般劇烈弓起抽搐，在無法自控的極致羞辱與生理高潮裡，前端一陣陣顫抖著噴濺出幾股熾白濃濁的精液，盡數灑在自己劇烈起伏的平坦小腹與身下凌亂床褥上。與此同時，被內部瘋狂絞緊吸吮的${topName}也再也按捺不住，仰頭發出一聲野獸般低沉粗嘎的嘶吼，死死按住${botName}癱軟的腰臀猛力頂至最盡頭，滾燙腫脹的凶器在最深處劇烈脈動，一股接一股炙熱滾燙、黏稠滾沸的大量精液毫無保留地全數噴射澆灌進了${botName}最隱秘的體內深處！`
      );
      const outflowDetail = bottomLosesChuzi
        ? `隨著那根沾滿汗水、白濁與一抹刺目落紅的粗大男根緩緩抽出，被徹底撐開紅腫發燙的後穴再也關合不住，一大股濃稠滾燙的乳白精液夾雜著淡紅血絲頓時「汩汩」從微張痙攣的穴口緩緩湧流而出，順著白皙顫抖的大腿內側蜿蜒滑落，將身下粗布浸濕出一大片觸目驚心的曖昧污跡。`
        : `隨著那根沾滿晶瑩濁液的粗大男根緩緩抽離，被反覆撞擊得紅腫微張的後穴猶在細細抽搐，滿滿一肚子滾燙黏稠的乳白精液隨即「汩汩」從合不攏的穴口緩緩流出，沿著汗濕光潔的股縫與修長大腿內側一路淌落，在身下凌亂褥面上洇開大片刺目的濕痕。`;
      paragraphs.push(
        `不知過了多久，室內狂亂粗重的喘息方才漸漸沉寂下來。${topName}意猶未盡地在${botName}汗濕滿是咬痕的肩背上又重重舔咬了一口，才慢條斯理地退開身軀。${outflowDetail}昏黃燭影下，${botName}無力地側蜷在冰冷榻上，修長清瘦的玉體從鎖骨、胸膛到腰側處處皆是青紫指印與暗紅齒痕，汗濕的青絲黏在蒼白臉頰上，小腹與腿間盡數沾滿了方才被迫高潮與外泄留下的黏膩白濁，濃烈的精麝腥味混雜著冷酒與血氣在密室裡久久不散。`
      );
    } else {
      // Multi-aggressor (2 or 3 captors) sequential gang-violation 13-paragraph full narrative (3,500+ chars)
      const n1 = agg1.name;
      const n2 = agg2.name;
      const n3 = agg3 ? agg3.name : null;
      const gangPhrase = n3 ? `「${n1}」「${n2}」與「${n3}」三人` : `「${n1}」與「${n2}」二人`;
      paragraphs.push(
        `夜色沉如濃墨，寒風捲著冷雨劈頭蓋臉砸在屋瓦上。${sc.place}內沉重門閂落鎖，空氣裡瀰漫著${sc.air}。${sc.light}。${botName}渾身乏力地被推摔在${sc.bed}上，${sc.restraint}。未及喘息，門軸吱呀一聲重啟又反鎖，領頭惡徒「${n1}」竟帶著同黨「${n2}」${n3 ? `與「${n3}」` : ""}一同大步跨入密室！幾道高大陰沉的身影瞬間圍攏在榻邊，渾身酒氣與赤裸裸的淫邪目光交錯壓迫而來，將榻上孤立無援的${botName}死死困在暗影中央。`
      );
      paragraphs.push(
        `${victimRoleNote}！${topVictimHumiliation}眼前竟圍著${gangPhrase}這群豺狼虎豹，冰冷絕望與焚心烈怒同時在胸腔裡猛烈衝撞。${botName}牙關咬得咯咯作響，連唇角都滲出一縷猩紅血絲，腦海裡飛快盤算著脫身與活命的可能：方才遭人暗算中了軟筋散，此刻雙腕反縛、孤身對敵，硬拚一死固然乾淨，可族中血脈親眷、滿門基業與尚未清算的恩怨將盡數化作泡影！倘若今日能咬牙熬過這場人間煉獄般的群惡折辱、留得一條殘命回到外頭，這筆血海深仇定要叫${allAggNames}這群畜生求生不得、求死不能，一個接一個連根拔除！那股慘烈的求生執念像一根寒冰釘死在心底，叫${botName}雖渾身發抖，眼底卻燒起令人毛骨悚然的森寒殺意。`
      );
      paragraphs.push(
        `「老大好眼光，這等清貴絕色的身骨竟被咱們哥幾個撞上！」${n2}搓著粗糙大掌湊近榻邊，色瞇瞇地伸手去摸${botName}發涼的側臉，「${victimIsTop ? "聽說這小子平日裡還是個眼高於頂的硬氣攻方？今夜咱們哥幾個偏要輪流把他按在榻上操成軟腳蝦，把肚子給他灌得滿滿當當！" : "這張臉長得比松竹館頭牌還勾魂，今晚可夠兄弟們好好消受一夜了！"}」${botName}猛力偏頭避開髒手，聲線沙啞卻字字擲地有聲：「${n1}、${n2}${n3 ? `、${n3}` : ""}，你們這群卑劣無恥的畜生！有種給老子痛快一刀，今日只要我留著一口氣，來日必屠盡爾等滿門！」${n1}聞言放聲大笑，一把攥住${botName}下頷狠狠抬起：「好一張帶刺的嘴！老二${n3 ? "、老三" : ""}，幫我按住他這對不老實的腿，今夜我先開頭炮，待會兒一個個輪著來，叫他連罵人的力氣都喊啞在床上！」`
      );
      paragraphs.push(
        `話音甫落，幾雙生滿厚繭、滾燙粗糙的大手同時撲了上來！嘶啦數聲裂帛脆響接連炸開，${botName}身上華貴的外袍、中衣與褻褲在粗暴撕扯下轉眼化作碎布散落榻邊。冰冷夜氣驟然撲打在赤裸雪白的肌膚上，激得修長緊實的胸膛與平坦小腹泛起細密戰慄。${n2}單膝壓上榻沿，蠻橫地將${botName}拚命踢踹的兩條長腿向左右大開折壓在床板上${n3 ? `，${n3}則扣住他劇烈扭動的雙肩與腰側，讓他連抬頭閃躲都做不到` : "，另一手死死扣住他劇烈掙扎的腰胯"}。昏黃油燈之下，${botName}滿身清貴傲骨此刻毫無遮掩地攤開在群惡眼前，鎖骨、胸口與白皙大腿根迅速被四處亂摸掐捏的髒手揉出一片片紅紫指印。`
      );
      paragraphs.push(
        `${n1}率先欺身壓進被架開的雙腿之間，滾燙酒氣噴灑在耳畔，粗魯的唇舌毫不留情地堵上${botName}猶在咒罵的雙唇，撬開牙關肆意攪弄吮咬。與此同時，一旁的${n2}也俯下身去，滾燙手掌揉捏著${botName}劇烈起伏的胸膛，粗糙唇舌順著白皙頸側與凸起喉結一路舔咬向下，牙齒狠狠啃住胸前微立的紅櫻反覆碾磨。前後左右俱是令人作嘔的炙熱體溫與啃咬拉扯，${botName}被兩處同時夾攻得呼吸驟亂，牙關滲血卻怎麼也掙脫不開這張由多具男人身軀織成的密網，只能從喉底擠出破碎屈辱的痛哼：「唔……滾開……別碰我……你們這群畜生……放手！」`
      );
      paragraphs.push(
        `見身下人罵聲漸啞、渾身已激出一層薄汗，${n1}低笑著抓過案上烈酒與粗膏直接澆在緊閉紅嫩的股縫間，趁著冷液激得${botName}腰背弓起抽氣的瞬間，兩根沾滿脂膏的粗指便憑著蠻力生生捅進了那處緊窒秘口！${victimIsTop ? `平日裡向來佔據上風的攻方何曾承受過這等屈辱的後方開拓，` : ""}${botName}雙眼驟然瞪圓，額角青筋暴突，發出一聲壓抑不住的慘呼：「呃啊——！混帳……拿出去……！」一旁的${n2}卻笑得更加放肆，一邊死死按穩對方劇烈痙攣的大腿根，一邊伸手捏著${botName}發燙耳垂調笑：「這才兩根手指就緊得跟鐵箍似的，等會兒咱們哥幾個的傢伙輪流頂進去，怕是要把你這副身子徹底操化了！」`
      );
      const multiBreakDetail = bottomLosesChuzi
        ? `那道守身多年、${victimIsTop ? "身為攻方更是從未任人碰觸過的" : ""}處子防線竟在群惡圍困下硬生生被粗暴撕裂，劇痛如利刃貫腹，一縷刺目鮮紅的落紅頓時順著被撐開的緊繃穴口滲了出來！`
        : `那處緊縮排斥的幽深秘徑被硬生生撞開擠滿，每一寸內壁軟肉都被滾燙粗碩的異物強行撐裂貼緊，痛得人眼前發黑！`;
      paragraphs.push(
        `沒等後穴軟化幾分，${n1}早已雙眼發紅地抽出手指，將自己青筋盤結、脹硬滾燙的粗大男根狠狠抵住顫抖不止的穴口，沉腰使盡蠻力一挺而入！${multiBreakDetail}對率先破關的${n1}而言，剛一頂進去便被滾燙緊窒到極點的嫩肉死死吸絞包裹，每往裡推進一寸都伴隨著強烈到近乎麻痺的極致快感，爽得他低吼出聲，扣住${botName}細腰毫不憐惜地一路頂進最深處！而被貫穿的${botName}只覺下腹彷彿被燒紅的鐵樁硬生生鑿穿，撕裂劇痛與滿脹窒息感瞬間炸滿四肢百骸，聲線淒厲地痛喊出聲：「啊——！！痛……滾出去……要裂開了……！」`
      );
      paragraphs.push(
        `啪、啪、啪——${n1}絲毫不顧身下人蒼白汗濕的面容，雙掌鉗緊腰窩發狠衝撞起來！粗長滾燙的肉刃在濕滑滾熱的甬道裡大開大合地反覆抽出又重重頂入，每一次沉腰撞擊都把${botName}撞得仰起修長脖頸、哭喘連連。更叫人羞憤欲死的是，一旁的${n2}竟趁隙湊到榻頭，居高臨下地欣賞著${botName}淚眼迷離、牙關緊咬卻仍從唇縫漏出破碎泣吟的模樣，伸手捏開他被咬紅的唇瓣強迫對方張嘴喘息，陰聲嘲弄：「老大且快些爽完，瞧他這副越哭越勾人的模樣，連我都硬得快炸開了！」在${n1}狂風驟雨般數十下死命衝刺之後，被緊窒深處絞得神魂俱醉的${n1}發出一聲野獸般低吼，按住${botName}癱軟腰臀頂至最深處猛烈抽動，一股接一股滾燙濃稠的精液毫無保留地盡數射進了${botName}體內最深處！`
      );
      paragraphs.push(
        `「呃啊……好燙……別射在裡面……混帳……！」滾沸白濁猛烈沖刷在最敏感的深處內壁，激得${botName}渾身劇烈打顫、小腹止不住地抽搐。可還沒等他緩過一口氣，${n1}剛抽離出那根沾滿汗液與白濁的男根，紅腫微張的後穴正「汩汩」湧出第一股滾燙濃精之際，早已按捺不住的${n2}便一把推開${n1}、俯身撲上來將${botName}發軟的雙腿再度高高架在自己肩頭！${n2}將自己粗長滾燙的欲望直接抵上被精液浸得濕滑黏膩、尚未合攏的穴口，冷笑一聲便毫無停頓地一挺直入到底！`
      );
      paragraphs.push(
        `「唔啊啊——！不要了……求求……別再進來了……已經滿了……！」剛承受完一場狂暴掠奪、內裡本就滿溢著${n1}滾燙精液的柔嫩甬道此刻又被${n2}粗硬熾熱的男根強硬撐開貫入，濃稠滑膩的精水隨著抽插發出清晰羞恥的「噗嗤、噗嗤」濕響！對接手衝刺的${n2}來說，前人留下的滿腔熱精宛如最淫靡的潤滑，緊熱軟壁既濕滑又發顫地緊緊裹住他的凶器吸吮，讓他一插到底便爽得眼眶發紅，雙手狠狠揉抓著${botName}汗濕白皙的臀肉展開更瘋狂、更粗暴的深頂！對身下的${botName}而言，前後兩次毫無喘息的連續貫穿與深處敏感點的反覆重碾徹底碾碎了神志，先前強撐的咒罵早已化作斷續發顫、帶著哭腔的細碎叫床與泣喘：「哈啊……太深……不行了……裡面好燙……啊啊……住手……！」`
      );
      const thirdRoundDetail = n3
        ? `待${n2}低吼著將第二肚子滾燙精液全數灌進深處抽出後，守在一旁的「${n3}」更立刻翻過早已淚眼朦朧、無力反抗的${botName}，壓著對方汗濕的脊背從後方毫不留情地展開第三輪強行貫穿！三具男人的灼熱體溫、粗重喘息與連綿不絕的深處頂弄徹底將${botName}拖入滅頂的羞辱與感官風暴之中，直至${n3}也在劇烈衝刺下嘶吼著將第三股濃稠滾沸的精液悉數內射進他發顫的體內！`
        : `在${n2}大開大合的狂暴深撞與${n1}在一旁惡意揉弄胸口與前端的雙重夾擊之下，${botName}被逼到了生理與神志的雙重崩潰邊緣！`;
      paragraphs.push(
        `${thirdRoundDetail}前後左右避無可避的滅頂刺激最終徹底擊潰了身體最後一道堤防，${botName}猛地仰頭弓起蒼白滿是紅痕的脖頸，發出一聲沙啞破碎的高亢哭吟：「呃啊啊——！！不行了……要……唔啊！！」整個人劇烈痙攣抽搐，在無法自控的極致屈辱高潮裡，前端顫抖著噴出數股清濁白液灑滿自己劇烈起伏的小腹與凌亂褥面！與此同時，最後深埋在體內的${n3 || n2}感受著腸壁瘋狂絞緊吸吮的滅頂爽感，死死按住${botName}癱軟的腰肢狠狠頂至盡頭，低吼著將最後一大股滾燙濃稠的精液全數噴射澆灌進最深處！`
      );
      paragraphs.push(
        `不知歷經了多少個令人窒息的時辰，密室裡狂亂粗重的喘息與拍擊聲才終於漸漸停歇。${gangPhrase}意猶未盡地冷笑著抽出凶器，整好凌亂衣衫。被${rawAggs.length}人輪番粗暴貫穿內射的後穴早已紅腫微張得合不攏口，混雜著多個男人滾燙濃稠的乳白精液${bottomLosesChuzi ? "與幾縷刺目落紅" : ""}頓時像潰堤般「汩汩」自穴口源源不斷地湧流而出，順著汗濕顫抖的大腿內側一路淌落，將身下虎皮與粗布大片浸濕！昏黃燭火下，${botName}無力地側蜷在冰冷榻上，從鎖骨、胸膛到腰腿處處佈滿青紫指印、紅腫吻痕與交錯齒印，小腹、大腿與腿間盡數糊滿了凌亂滑落的黏稠白濁，滿室盡是刺鼻濃烈的精麝腥味與冷雨寒氣。`
      );
    }

    // Paragraph 13: Bitter aftermath, virginity & pregnancy outcome, cold oath of blood vengeance
    const pctText = Math.round((pregChance || 0.2) * 100);
    const firstTag = anyFirstNight
      ? `【劫難破身 · ${topLosesYuanyang && bottomLosesChuzi ? "元陽處子雙破" : (bottomLosesChuzi ? `${botName}處子之身慘遭強破` : `${topName}元陽初泄`)}】`
      : "";
    let pregText = "";
    if (conceived) {
      pregText = `更令人心底發寒的是，就在這場毫無溫情的${isMulti ? `多人輪番` : ""}深處強迫內射之中（受孕判定機率 ${pctText}%${victimIsTop ? " · 縱為攻方亦難免受孕" : ""}），「${bioFatherName}」的一粒不期而至的命運孽種竟悄然在${botName}腹中落地生根！縱然日後平安脫險獲救，這段血淚劫難留下的劫餘秘胎亦已悄然成形，必將成為無數恩怨交織的宿命見證。`;
    } else if (receiverPregnant) {
      pregText = `（所幸${botName}原已身懷六甲，此番雖受奇恥大辱與驚嚇，腹中舊胎經竭力護持總算未致墜落。）`;
    } else if (receiverOverAge) {
      pregText = `（因${botName}已過適孕之齡，此劫雖留滿身傷痕，總算未曾再添孽緣血脈。）`;
    } else {
      pregText = `（本次遭${isMulti ? `${rawAggs.length}人輪番` : ""}強行內射之受孕判定機率為 ${pctText}%，所幸蒼天尚存一線憐憫，此劫並未受孕。）`;
    }
    paragraphs.push(
      `${firstTag}【暗夜奇恥 · 銘心血仇】${allAggNames}冷笑著整好衣冠，臨出門前還丟下幾句輕蔑威脅，隨即重新落鎖離去。門閂合上的那一刻，暗室重歸死寂。${botName}咬牙強撐著顫抖發軟的雙臂，一點一點將散落在地的中衣攏回滿是紅痕與污濁的身軀，指尖攥得鮮血淋漓卻再未落下一滴軟弱之淚。窗外冷雨依舊，這一夜的屈辱、痛楚與「${allAggNames}」的名字已化作烙鐵般深印在骨髓裡——此仇不報，誓不為人！${pregText}`
    );

    return {
      title: `${sc.titleTag} · ${contextLabel || `${botName}遭${allAggNames}${isMulti ? "輪番強行凌辱" : "強行凌辱"}`}`,
      cg: sc.cg,
      paragraphs
    };
  }

  // Ancestor spirit dream events (direct playful homage to House of Legacy's cemetery dreams!)
  const ANCESTOR_DREAMS = [
    "夢中見先祖坐在宗祠供桌前皺眉嘆氣：「今年燒的紙衣裳針腳太粗，雲紋滾邊才時興，莫叫別家先祖笑話咱家寒酸！」",
    "夢見兩位先父溫和含笑：「祠堂香火又旺了幾分，見你沒被血仇壓垮、一步步重立門庭，我們在九泉之下也安心了。」",
    "先祖在夢中輕叩案几：「祭祀用的陳釀太淡啦，下回記得備上會稽二十年的花雕，再多添些桂花糕！」",
    "夢裡先父拍了拍你的肩：「榮華富貴終歸過眼雲煙，子孫平安喜樂、血脈不斷，才是世家百年不倒的根基。」",
    "夢中先祖提醒：「黑風寨匪眾背後牽扯朝中大員，行事切記留三分後手，不可逞一時之勇。」"
  ];

  // Dynamic incoming private letter templates
  function generateLetter(state, npc) {
    const p = state.player;
    const isBioKinLtr = !!(typeof GameEngine !== "undefined" && GameEngine.isPlayerBioKin && GameEngine.isPlayerBioKin(npc, state));
    const isTaboo = !!(npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩" || isBioKinLtr);
    const mainSpLtr = state.npcs.find(x => x.alive && x.isSpouse) || null;
    const pureLocked = isPureHead(state) && !!mainSpLtr && mainSpLtr.id !== npc.id;
    const isTakenByOther = !!(npc.spouseNpcId || npc.fianceNpcId);
    const isFriendOnly = !!(npc.bondIntent === "friendship" && !npc.isSpouse && !npc.isSideConsort) || isTakenByOther;
    const nonRomLtr = pureLocked || isFriendOnly;
    const ltrHasComm = (state.shops?.length || 0) > 0 || (state.farms?.length || 0) > 0 || (state.tradeContracts?.length || 0) > 0;
    const ltrHasOff = Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0) >= 1;
    const ltrBusyDesc = (ltrHasOff && ltrHasComm) ? "朝堂與商務" : (ltrHasOff ? "朝堂政務" : (ltrHasComm ? "家業與商務" : "生計奔波與重振門庭"));
    let templates;
    if (isTaboo) {
      templates = [
        {
          subject: npc.marriedToChildId ? "親家問安 · 兩府近況家書" : ((npc.isPriorGenElder || npc.relation === "先代長輩") ? "長輩叮嚀 · 族務安康家書" : "骨肉家書 · 宗親問安平安箋"),
          body: `${p.name}見字安好：近日氣候轉涼，聞你料理${state.clanName}內外事務辛勞，特遣家僕送來一箋問候並附潤筆薄銀，盼你保重玉體、穩固門庭，切莫熬夜傷神。`,
          choices: [
            { label: "恭謹回箋請安並致謝厚意", effectText: "友誼 +7 · 銀兩 +55 · 心情 +8", type: "warm" },
            { label: "順便垂詢近來郡中政商風聲", effectText: state.revenge?.resolved ? "耗銀 30 · 友誼 +8 · 計謀 +2 · 商情盤纏" : "耗銀 30 · 友誼 +8 · 計謀 +2 · 查案線索進展", type: "investigate" },
            { label: "簡短回帖致謝，專心處置族務", effectText: "友誼 +3 · 體力 +8", type: "polite" }
          ]
        }
      ];
    } else if ((npc.isSpouse || npc.isSideConsort) && !pureLocked) {
      templates = [
        {
          subject: "枕畔花箋 · 暖閣溫湯盼君早歸",
          body: `${p.name}吾愛親啟：今日午後閒來無事，親手在暖閣換上了你最愛的沉水燻香，又溫了一壺桂花陳釀。你近日忙於${ltrBusyDesc}累瘦了許多，今夜可能早些回房，讓我在燈下替你鬆鬆肩？`,
          choices: [
            { label: "滿懷溫情覆箋，今夜早歸暖閣相擁", effectText: "友誼 +6 · 愛戀 +9 · 情動 +7 · 後宅和睦 +6", type: "intimate_invite" },
            { label: "帶上點心同往花廳聽曲小酌放鬆", effectText: "耗銀 40 · 友誼 +7 · 愛戀 +7 · 藝才 +2 · 心情 +7", type: "date" },
            { label: "回以情箋致歉並送上私房零用", effectText: "友誼 +7 · 愛戀 +5 · 銀兩 +55（伴侶回贈私蓄）· 心情 +8", type: "warm" }
          ]
        },
        {
          subject: "梅下思君 · 內宅瑣事細稟",
          body: `${p.name}見字如晤：府中近日井井有條，我趁晴日替你整理了書齋手稿，又挑了一柄溫潤玉扇備著天熱時用。唯念及你獨自奔波在外，心中總是牽掛，特修小箋報平安。`,
          choices: [
            { label: "親筆寫下柔情長信回慰枕邊人", effectText: "友誼 +7 · 愛戀 +5 · 銀兩 +55 · 心情 +8", type: "warm" },
            { label: "反約今宵紅燭帳底細訴相思", effectText: "友誼 +6 · 愛戀 +9 · 情動 +7（暖閣纏綿更溫存）", type: "intimate_invite" },
            { label: "託人代答平安，忙完即歸", effectText: "友誼 +3 · 體力 +8", type: "polite" }
          ]
        }
      ];
    } else if (npc.isSwornBrother) {
      templates = [
        {
          subject: "金蘭手札 · 亂世互報平安與政商密聞",
          body: `${p.name}賢弟／兄台如晤：亂世風雲變幻，近來各藩動向與坊市行價頗多異動，我替你截下幾條要緊風聲並順手附來一筆盤纏潤銀。他日若逢強敵或朝堂構陷，但憑一紙飛鴿，我必提劍相助！`,
          choices: [
            { label: "豪爽回信致謝並收下義兄弟贈銀", effectText: "友誼 +7 · 銀兩 +55 · 心情 +8", type: "warm" },
            { label: state.revenge?.resolved ? "附禮詳詢朝堂暗流與諸藩商情" : "附禮詳詢朝堂暗流與血仇動向", effectText: state.revenge?.resolved ? "耗銀 30 · 友誼 +8 · 計謀 +2 · 商情盤纏" : "耗銀 30 · 友誼 +8 · 計謀 +2 · 查案線索進展", type: "investigate" },
            { label: "簡覆平安保重，相約來日共飲", effectText: "友誼 +3 · 體力 +8", type: "polite" }
          ]
        }
      ];
      if (!nonRomLtr && ((npc.romance || 0) >= 35 || npc.loveToken || (npc.intimacyCount || 0) > 0)) {
        templates.push({
          subject: "金蘭暗情 · 兄友難抑心緒",
          body: `${p.name}親啟：提筆時原本只想照舊報一聲平安，墨跡落下卻滿紙皆是上次與你對飲時你眼尾微紅的模樣。你我雖曾焚香結拜為義兄弟，可近來每每念及你，胸口那股滾燙牽掛早已越過兄友之誼……今夜月色甚好，不知可願私下小聚一敘心事？`,
          choices: [
            { label: "欣然赴約，與義兄月下聽曲傾訴衷腸", effectText: "耗銀 40 · 友誼 +7 · 愛戀 +7 · 藝才 +2 · 心情 +7", type: "date" },
            { label: "反邀對方夜訪暖閣私會對酌", effectText: "友誼 +6 · 愛戀 +9 · 情動 +7（可順勢纏綿定情）", type: "intimate_invite" },
            { label: "溫言回信珍重情誼並收下贈銀", effectText: "友誼 +7 · 銀兩 +55 · 心情 +8", type: "warm" }
          ]
        });
      }
    } else {
      const canFlirtLetter = !nonRomLtr && (npc.romance || 0) >= 20;
      const hasLetterClan = !!(state.clans && state.clans.some(c => c.id === npc.clanId && c.id !== "clan_bandit"));
      const helpClanText = hasLetterClan ? " · 該世家關係 +7" : "";
      templates = [
        {
          subject: "茶肆偶得消息 · 順道致意",
          body: `${p.name}見字如晤：前幾日在城中茶肆品茗時，偶聞幾樁關於商路行市與${state.revenge?.resolved ? "州郡政務" : "黑風寨動向"}的風聲，又念及你近來${(state.mansion?.main_hall || 0) >= 2 ? "執掌族務操勞" : "修繕祖宅操勞"}，特修書一封並備薄禮相贈，盼你切莫累壞了身子。`,
          choices: [
            { label: "親筆回箋致謝並邀其過府品茗", effectText: nonRomLtr ? "友誼 +7 · 銀兩 +55 · 心情 +8" : "友誼 +7 · 愛戀 +5 · 銀兩 +55 · 心情 +8", type: "warm" },
            { label: "回信詳詢消息細節並附贈見面禮", effectText: state.revenge?.resolved ? "耗銀 30 · 友誼 +8 · 計謀 +2 · 商情盤纏" : "耗銀 30 · 友誼 +8 · 計謀 +2 · 查案線索進展", type: "investigate" },
            { label: "簡短回帖婉謝，專心料理族務", effectText: "友誼 +3 · 體力 +8", type: "polite" }
          ]
        },
        {
          subject: (!nonRomLtr && (npc.romance || 0) >= 40) ? "暗香情箋 · 月下獨思君顏" : "花朝雅集 · 誠邀同遊聽曲",
          body: (!nonRomLtr && (npc.romance || 0) >= 40)
            ? `${p.name}親啟：自上次一別，腦海中竟揮之不去你那雙流光溢彩的異瞳眉眼。今夜月色正好、花影扶疏，不知可願撇開繁雜族務，與我泛舟小酌，單獨說幾句體己話？`
            : `${p.name}親啟：近日城中戲台新排了一齣新戲，茶樓曲社裡也來了幾位擅長絲竹的名家。你整日埋首家事與書卷也太悶了些，不知可願賞臉與我同去聽曲品茗？`,
          choices: [
            pureLocked
              ? { label: "回箋雅賀並託人轉送茶禮", effectText: "友誼 +7 · 銀兩 +55 · 心情 +8", type: "warm" }
              : (isFriendOnly
                ? { label: "欣然赴約，把茶聽曲論道敘交", effectText: "耗銀 40 · 友誼 +7 · 藝才 +2 · 心情 +7", type: "date" }
                : { label: "欣然赴約，把酒聽曲共敘心事", effectText: "耗銀 40 · 友誼 +7 · 愛戀 +7 · 藝才 +2 · 心情 +7", type: "date" }),
            canFlirtLetter
              ? { label: "反邀對方夜訪暖閣私會小酌", effectText: "友誼 +6 · 愛戀 +9 · 情動 +7（可順勢纏綿）", type: "intimate_invite" }
              : { label: "順便相邀茶肆交換坊間商情", effectText: state.revenge?.resolved ? "耗銀 30 · 友誼 +8 · 計謀 +2 · 商情盤纏" : "耗銀 30 · 友誼 +8 · 計謀 +2 · 商情／線索進展", type: "investigate" },
            { label: "託詞事務繁忙，改日再聚", effectText: "友誼 -2 · 體力 +8", type: "decline" }
          ]
        },
        {
          subject: "郡城風波 · 懇請援手一二",
          body: `${p.name}足下：近日府中周轉略有滯礙，加之政敵在旁散播流言，處境頗為掣肘。思前想後，唯有你信義素著，不知貴府可願伸手相助？來日必厚報。`,
          choices: [
            { label: "慷慨解囊，以銀錢與名望力挺", effectText: nonRomLtr ? `耗銀 120 · 友誼 +7 · 聲望 +6${helpClanText}` : `耗銀 120 · 友誼 +7 · 愛戀 +4 · 聲望 +6${helpClanText}`, type: "help_money" },
            { label: "親寫辯詞策論，替其化解流言", effectText: nonRomLtr ? "依文才/計謀檢定 · 成功友誼 +7 · 聲望 +9" : "依文才/計謀檢定 · 成功友誼 +7 · 愛戀 +4 · 聲望 +9", type: "help_wit" },
            { label: "量力而行，回信寬慰但婉拒資助", effectText: "友誼 -2 · 體力 +8", type: "decline" }
          ]
        }
      ];
    }
    const tpl = pick(templates);
    return {
      id: "ltr_" + Date.now() + "_" + Math.floor(Math.random() * 9999),
      npcId: npc.id,
      npcName: npc.name,
      dateStr: `第${state.date.year}年${state.date.month}月${state.date.day}日`,
      subject: tpl.subject,
      body: tpl.body,
      choices: tpl.choices,
      read: false,
      replied: false
    };
  }

  // Generate interactive provincial/official or self-matchmaking correspondence letters from clan children
  function generateChildLetter(state, child, info = {}) {
    if (!child || !child.alive || child.abductedByNpcId) return null;
    const p = state.player;
    const genDiff = (child.generation || ((state.generation || 1) + 1)) - (state.generation || 1);
    const elderSalute = genDiff <= 0 ? "家主兄長尊鑒" : (genDiff === 1 ? "父親大人膝下敬稟" : (genDiff === 2 ? "祖父大人膝下敬稟" : "尊長大人膝下敬稟"));
    const elderSaluteShort = genDiff <= 0 ? "家主兄長尊鑒" : (genDiff === 1 ? "父親大人尊鑒" : (genDiff === 2 ? "祖父大人尊鑒" : "尊長大人尊鑒"));
    const selfRef = genDiff <= 0 ? "族弟" : (genDiff === 1 ? "兒" : (genDiff === 2 ? "孫" : "曾孫"));
    const isBranchLord = !!info.prefName;
    const offTitle = info.officialTitle || ((child.officialRank || 0) >= 1 ? (OFFICIAL_RANKS[child.officialRank]?.title || "") : "");
    const mustSelfMatch = !isBranchLord && !offTitle;
    const eligibleForSelfMatch = child.age >= 16 && !child.pregnancy && !child.abductedByNpcId && (!child.spouseName || (child.spouseWidowed && !child.isPureLove));
    const canSelfMatch = eligibleForSelfMatch && !!(info.forceMatchProposal || mustSelfMatch || Math.random() < 0.42);
    if (!eligibleForSelfMatch && mustSelfMatch) return null;
    if (canSelfMatch) {
      const chSocTier = (typeof GameEngine !== "undefined" && GameEngine.getSocialStatus) ? GameEngine.getSocialStatus(state).tier : 0;
      const matchClans = (state.clans || []).filter(cl => cl.id !== "clan_bandit" && (cl.relation || 0) >= -15 && (cl.id !== "clan_crown" || chSocTier >= 3 || !!state.isRoyalKin));
      const targetClan = (info.proposedClanId ? matchClans.find(cl => cl.id === info.proposedClanId) : null) || (matchClans.length ? pick(matchClans) : null);
      if (targetClan) {
        const placeLabel = isBranchLord ? `坐鎮「${info.prefName}別院」` : (offTitle ? `任職「${offTitle}」` : "外出遊歷雅集");
        return {
          id: "ltr_ch_" + Date.now() + "_" + Math.floor(Math.random() * 9999),
          isChildLetter: true,
          isMatchProposal: true,
          childId: child.id,
          proposedClanId: targetClan.id,
          proposedClanName: targetClan.name,
          npcId: child.id,
          npcName: child.name,
          senderTag: isBranchLord ? `${info.prefName}別房主 · 自請議親` : "成年族嗣 · 自請議親",
          dateStr: `第${state.date.year}年${state.date.month}月${state.date.day}日`,
          subject: `族嗣自請議親 · 傾慕「${targetClan.name}」良緣`,
          body: `${elderSalute}：${selfRef}「${child.name}」近日${placeLabel}之際，於詩會茶席結識了「${targetClan.name}（${targetClan.tier}）」一位氣度溫雅、才貌出眾的同齡俊彥，彼此傾蓋如故、頗有相知之意。${selfRef}不敢私專終身大事，特修飛鴿家書稟呈尊親，懇請家主裁奪並代為遣媒提親！`,
          choices: [
            { label: `核准良緣 · 備聘 150 兩與「${targetClan.name}」締親`, effectText: "耗銀 150 · 正式與該望族完婚並收高門奩儀回禮 · 親情 +7 · 和睦 +6", type: "child_match_approve" },
            { label: "先遣媒官查訪家風並與對族通好", effectText: "免費 · 對族關係 +7 · 該子魅力 +2 · 親情 +8 · 聲望 +8", type: "child_match_visit" },
            { label: "勉其先立功業，婚事待日後再議", effectText: "免費 · 該子文才/計謀各 +2 · 親情 +4 · 體力 +8", type: "child_match_delay" }
          ],
          read: false,
          replied: false
        };
      }
      if (mustSelfMatch) return null;
    }
    const tpl = isBranchLord
      ? {
        subject: `外郡別房家書 · ${info.prefName}商情與平安稟報`,
        body: `${elderSalute}：${selfRef}「${child.name}」自奉命坐鎮「${info.prefName}別院」以來，每日巡視庫房商棧、打點地方紳商，不敢有絲毫懈怠。近來本郡市井買賣漸旺，${selfRef}已將盈餘細細入帳，並探得幾處低價糧源，特遣信鴿飛書請示家主裁斷，並問祖宅尊親安好！`,
        choices: [
          { label: "批紅嘉勉並收下別房回寄盈餘銀", effectText: "親情 +7 · 該子商才 +2 · 白銀 +95 兩 · 後宅和睦 +6", type: "child_praise" },
          { label: "撥銀 60 兩令其就地擴倉囤糧拓市", effectText: "耗銀 60 · 該子計謀 +3/商才 +2 · 聲望 +6 · 粗糧 +20 擔", type: "child_expand" },
          { label: "溫言回書叮囑保重身體莫忘歸省", effectText: "親情 +7 · 心情 +7 · 體力 +8", type: "child_comfort" }
        ]
      }
      : {
        subject: `外放族嗣官書 · ${offTitle || "在官"}任上密稟`,
        body: `${elderSaluteShort}：${selfRef}「${child.name}」忝居「${offTitle || "朝官"}」之職，承蒙${state.clanName}家學訓誨，任上審理詞訟、籌辦糧賦皆力求清正。近日朝中諸部頗多風聲，${selfRef}特修密箋稟明官場動向，盼得家主指點迷津！`,
        choices: [
          { label: "親筆回書面授清廉為官與權衡之道", effectText: "該子文才 +2/計謀 +2 · 家主政績 +6 · 清譽 +6 · 忌憚 -5", type: "child_court" },
          { label: "附銀 60 兩助其於任上施粥修渠博望", effectText: "耗銀 60 · 親情 +7 · 聲望 +6 · 政績 +7 · 清譽 +8", type: "child_expand" },
          { label: "簡覆平安保重，叮囑切莫操勞過度", effectText: "親情 +7 · 心情 +7 · 體力 +8", type: "child_comfort" }
        ]
      };
    return {
      id: "ltr_ch_" + Date.now() + "_" + Math.floor(Math.random() * 9999),
      isChildLetter: true,
      childId: child.id,
      npcId: child.id,
      npcName: child.name,
      senderTag: isBranchLord ? `${info.prefName}別房主` : `在官族嗣 · ${offTitle}`,
      dateStr: `第${state.date.year}年${state.date.month}月${state.date.day}日`,
      subject: tpl.subject,
      body: tpl.body,
      choices: tpl.choices,
      read: false,
      replied: false
    };
  }

  // 188 rich balanced interactive events: 28 chaotic-era & political-life + 14 street-life + 86 House-of-Legacy & inter-clan diplomacy + 60 romance, clan-passion & wartime events
  // Orchestrated by an equilibrium director (fortuneMeter + max-2 streak guard) so fortune never stays permanently lucky or unlucky.
  function generateRandomEvent(state, categoryFilter = null) {
    const p = state.player;
    const pref = PREFECTURES.find(x => x.id === state.currentPrefId) || PREFECTURES[1];
    const pactBoost = Math.min(18, state.clans.filter(c => c.bloodPact && c.id !== "clan_bandit").length * 6);
    const isBloodFeud = n => !!(n && (n.relation === "血仇宿敵" || (n.affinity || 0) <= -80));
    const isFreeLive = n => !!(n && n.alive && !n.abductedByNpcId && !(n.imprisonedMonths > 0));
    const activeBg = (typeof GameEngine !== "undefined" && GameEngine.resolveActiveBodyguard)
      ? GameEngine.resolveActiveBodyguard()
      : (state.bodyguard || null);
    const bodyguardBoost = activeBg ? 10 : 0;
    const guardBoost = (state.guards || 0) * 4 + (state.escortLevel || 0) * 6 + bodyguardBoost + (state.clanStance === "stance_martial" ? 8 : 0) + pactBoost + state.npcs.filter(n => n.isRetainer && isFreeLive(n) && !isBloodFeud(n) && n.retainerDuty === "guard_captain").length * 8;
    const luckyBoost = (p.gifts || []).includes("吉星高照") ? 6 : 0;
    const combatProb = Math.min(95, Math.max(35, Math.round(38 + p.stats.mar * 0.52 + (state.mansion.gate_wall || 0) * 4 + guardBoost + luckyBoost)));
    const marProb = combatProb;
    const witProb = Math.min(95, Math.max(38, Math.round(40 + (p.stats.lit + p.stats.sch) * 0.36 + luckyBoost)));
    const litProb = Math.min(95, Math.max(38, Math.round(40 + p.stats.lit * 0.52 + (p.stats.sch || 40) * 0.14 + luckyBoost)));
    const medProb = Math.min(95, witProb + ((p.skills || []).includes("杏林妙手") ? 15 : 0));
    const comProb = Math.min(95, Math.max(38, Math.round(40 + (p.stats.com + p.stats.sch) * 0.36 + luckyBoost)));
    const chaProb = Math.min(95, Math.max(42, Math.round(42 + (p.stats.cha + p.stats.art) * 0.34 + luckyBoost)));
    const lawProb = Math.min(95, Math.max(38, Math.round(38 + (p.stats.lit + p.stats.sch) * 0.34 + Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0) * 3 + Math.floor((p.gauges.influence || 0) / 10) + Math.floor(pactBoost * 0.5) + luckyBoost)));
    const duelProb = Math.max(combatProb, witProb);
    const taxAmt = Math.min(180, Math.max(45, Math.round(state.resources.silver * 0.14)));
    const curSeason = state.date?.season || "春";
    const curMonth = state.date?.month || 1;
    const hasRebelPref = (state.prefectures || []).some(pr => !pr.pacified);
    const rawSpousePool = state.npcs.filter(n => isFreeLive(n) && !isBloodFeud(n) && (n.isSpouse || n.isSideConsort));
    const mainSpouseObj = rawSpousePool.find(n => n.isSpouse) || null;
    const pureLockedGlobal = isPureHead(state) && state.npcs.some(n => n.alive && n.isSpouse);
    const spousePool = pureLockedGlobal ? (mainSpouseObj ? [mainSpouseObj] : []) : rawSpousePool;
    const mainPartner = mainSpouseObj || spousePool[0] || null;
    const secondPartner = spousePool.find(n => mainPartner && n.id !== mainPartner.id) || null;
    const lowestPartner = spousePool.length ? spousePool.slice().sort((a, b) => (a.affinity || 0) - (b.affinity || 0))[0] : null;
    const curHarmony = p.gauges.harmony || 0;
    const curComposure = p.gauges.composure || 0;
    const curCleanRep = p.gauges.cleanRep || 0;
    const minSpouseAff = lowestPartner ? (lowestPartner.affinity || 0) : 100;
    const isHomeKid = c => !!(c && c.alive && !c.expelled && !c.splitOut && !c.inPalace && !c.abductedByNpcId);
    const isClanKid = c => !!(c && c.alive && !c.expelled);
    const isBioKin = (a, b) => (typeof GameEngine !== "undefined" && GameEngine.isBiologicalKinPair) ? GameEngine.isBiologicalKinPair(a, b) : false;
    const isRomEligible = n => isFreeLive(n) && n.met && !isBloodFeud(n) && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩" && !isBioKin(p, n) && !n.spouseNpcId && !n.fianceNpcId && !(n.bondIntent === "friendship" && !n.isSpouse && !n.isSideConsort) && !(n.isSwornBrother && !n.isSpouse && !n.isSideConsort && n.bondIntent !== "romance" && !n.loveToken && (n.romance || 0) < 35) && (!pureLockedGlobal || n.isSpouse) && (n.isSpouse || n.isSideConsort || (n.romance || 0) >= 20);
    const romPool = state.npcs.filter(isRomEligible).sort((a, b) => (b.romance || 0) - (a.romance || 0) || (b.affinity || 0) - (a.affinity || 0));
    const topRom = romPool[0] || null;
    const secondRom = romPool[1] || null;
    const desireTarget = pureLockedGlobal ? mainSpouseObj : (mainPartner || topRom);
    const secondDesire = pureLockedGlobal ? null : (secondPartner || romPool.find(n => desireTarget && n.id !== desireTarget.id) || secondRom);
    const outsideRom = pureLockedGlobal ? null : (romPool.find(n => !n.isSpouse && !n.isSideConsort && (n.romance || 0) >= 25) || null);
    const unmarriedRom = pureLockedGlobal ? null : (romPool.find(n => !n.isSpouse && !n.isSideConsort && (n.romance || 0) >= 35) || null);
    const unmarriedClanRom = pureLockedGlobal ? null : (romPool.find(n => !n.isSpouse && !n.isSideConsort && (n.romance || 0) >= 45) || null);
    const swornRom = (pureLockedGlobal || p.pregnancy) ? null : (state.npcs.filter(n => isFreeLive(n) && n.met && !isBloodFeud(n) && !n.pregnancy && n.isSwornBrother && !n.isSpouse && !n.isSideConsort && !n.spouseNpcId && !n.fianceNpcId && n.bondIntent !== "friendship" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩" && !isBioKin(p, n) && (n.romance || 0) >= 25).sort((a, b) => (b.romance || 0) - (a.romance || 0))[0] || null);
    const premaritalVirginTarget = (pureLockedGlobal || p.pregnancy) ? null : (romPool.find(n => {
      if (n.isSpouse || n.isSideConsort || n.pregnancy || (n.romance || 0) < 35) return false;
      const recIsP = (p.role === "受" && n.role !== "受") || (n.role === "攻" && p.role === "互攻");
      const recIsN = (n.role === "受" && p.role !== "受") || (p.role === "攻" && n.role === "互攻");
      if (recIsP) return !!p.virginity?.chuzi;
      if (recIsN) return !!n.virginity?.chuzi;
      return !!(p.virginity?.chuzi || n.virginity?.chuzi);
    }) || null);
    const aliveKid = state.children.find(isHomeKid) || null;
    const adultChild = state.children.find(c => isHomeKid(c) && c.age >= 16) || null;
    const unmarriedAdultChild = state.children.find(c => isHomeKid(c) && c.age >= 16 && (!c.spouseName || (c.spouseWidowed && !c.isPureLove))) || null;
    const mainPartnerClan = (mainPartner && mainPartner.clanId && mainPartner.clanId !== "clan_bandit")
      ? (state.clans.find(c => c.id === mainPartner.clanId) || null)
      : null;
    const hasActivePalaceConsort = (state.palaceConsorts || []).some(pc => pc.alive !== false);
    const hasPremaritalChastityBreach = (!p.virginity?.chuzi && spousePool.length === 0)
      || spousePool.some(n => n.marriedWithPureBottom === false)
      || (!p.virginity?.chuzi && !!p.virginity?.firstBottomWith && !spousePool.some(n => n.name === p.virginity.firstBottomWith));
    const hasWeddingPurityMerit = (spousePool.length === 0 && !!p.virginity?.chuzi)
      || spousePool.some(n => n.marriedWithPureBottom === true)
      || (spousePool.length >= 1 && !!p.virginity?.chuzi && spousePool.every(n => n.marriedWithPureBottom !== false));
    const campaignChild = state.children.find(c => isHomeKid(c) && c.age >= 15 && !c.pregnancy) || null;
    const annivTarget = mainPartner || romPool.find(n => n.loveToken) || topRom || null;
    const bsPastLover = state.npcs.find(n => isFreeLive(n) && !isBloodFeud(n) && n.intimacyCount > 0 && n.role !== "攻" && !n.isSpouse && !n.isSideConsort && !n.isPriorGenElder && !n.marriedToChildId && n.relation !== "先代長輩" && !isBioKin(p, n))
      || state.npcs.find(n => !n.alive && !isBloodFeud(n) && n.intimacyCount > 0 && n.role !== "攻" && !n.isSpouse && !n.isSideConsort && !n.isPriorGenElder && !n.marriedToChildId && n.relation !== "先代長輩" && !isBioKin(p, n))
      || null;
    const bsIsPlayerOwn = !pureLockedGlobal && p.role !== "受" && !p.virginity?.yuanyang && !!bsPastLover;
    const bsAdultSon = !bsIsPlayerOwn
      ? (state.children.find(c => isHomeKid(c) && !c.isPureLove && c.age >= 16 && c.role !== "受" && c.generation > state.generation)
        || state.children.find(c => isHomeKid(c) && !c.isPureLove && c.age >= 16 && c.role !== "受" && c.generation === state.generation)
        || null)
      : null;
    const anyRetainer = state.npcs.find(n => isFreeLive(n) && n.isRetainer && !isBloodFeud(n)) || null;
    const accessibleClans = (typeof GameEngine !== "undefined" && GameEngine.getAccessiblePeerClans)
      ? GameEngine.getAccessiblePeerClans(state)
      : state.clans.filter(c => c.id !== "clan_bandit" && c.id !== "clan_crown");
    const nonBanditClans = (typeof GameEngine !== "undefined" && GameEngine.getAccessiblePeerClans)
      ? GameEngine.getAccessiblePeerClans(state, true)
      : state.clans.filter(c => c.id !== "clan_bandit" && c.id !== "clan_crown");
    const rivalClan = nonBanditClans.length ? pick(nonBanditClans) : (accessibleClans[0] || state.clans.find(c => c.id !== "clan_bandit" && c.id !== "clan_crown") || null);
    const alliedClan = nonBanditClans.find(c => c.allied || c.bloodPact) || rivalClan;
    const hasAlliedClan = nonBanditClans.some(c => c.allied || c.bloodPact);
    const socialTier = (typeof GameEngine !== "undefined" && GameEngine.getSocialStatus) ? GameEngine.getSocialStatus(state).tier : 0;
    const clanRank = (typeof GameEngine !== "undefined" && GameEngine.getClanTier) ? GameEngine.getClanTier(state.resources.reputation).rank : 1;
    const effOff = Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0);
    const hasHome = (state.mansion.main_hall || 0) >= 1;
    const hasWall = (state.mansion.gate_wall || 0) >= 1;
    const hasHall = (state.mansion.ancestral_hall || 0) >= 1;
    const hasAsset = state.shops.length > 0 || state.farms.length > 0;
    const hasCommerce = hasAsset || (state.tradeContracts || []).length > 0;
    const hasServants = (state.servants || 0) > 0;
    const hasHousehold = spousePool.length > 0 || !!aliveKid || hasServants;

    const chaosEvents = [
      {
        id: "evt_bandit_scout", category: "chaos", tone: "crisis",
        reqCond: () => !state.revenge.resolved,
        title: "夜霧匪蹤 · 黑風寨探子窺宅",
        cg: CG_BANNERS.war,
        desc: `三更鼓響，夜霧中殘垣外忽有黑影晃動——竟是當年劫殺${state.clanName}的「黑風寨」探子摸到${pref.name}祖宅附近打探虛實！若能趁機生擒審問，必能挖出滅門慘案的關鍵線索。`,
        choices: [
          { title: "【提劍夜擒】親自領人設伏生擒探子逼供", meta: `勝算 ${combatProb}% · 成功獲血仇線索 +1、聲望 +6、繳獲銀兩 +140；失敗健康 -8`, prob: combatProb, action: "evt_bandit_fight" },
          { title: "【將計就計】暗中放走並尾隨追蹤其暗線", meta: `勝算 ${witProb}% · 成功獲血仇線索 +1、計謀 +3、零受傷風險`, prob: witProb, action: "evt_bandit_track" },
          { title: "【重金報官】花 90 兩打點衙門捕快連夜清剿", meta: "耗銀 90 · 100% 穩妥平安 · 聲望 +8", prob: 100, costSilver: 90, action: "evt_bandit_bribe" }
        ]
      },
      {
        id: "evt_ruins_cache", category: "chaos", tone: "blessing",
        reqCond: () => (state.mansion.main_hall || 0) <= 3,
        title: "祖宅殘垣 · 廢墟暗格重見天日",
        cg: CG_BANNERS.mansion,
        desc: `清理祖宅後院坍塌的舊書齋時，在青磚暗格下敲出一隻封蠟紫檀木匣。匣上刻著${state.clanName}族徽，裡頭隱約藏有先祖留下的碎銀、孤本典籍或染血密函，卻也沾著陳年防盜毒粉。`,
        choices: [
          { title: "【細查機關】憑眼力與學識小心拆解暗扣開匣", meta: `勝算 ${witProb}% · 成功獲銀兩 +240、古籍 1 冊${state.revenge?.resolved ? "" : "、暗網線索 +1"}`, prob: witProb, action: "evt_ruins_open" },
          { title: "【請巧匠啟封】花 60 兩延請城中鎖匠穩妥打開", meta: "耗銀 60 · 100% 穩妥獲得銀兩 +190 與聲望 +9", prob: 100, costSilver: 60, action: "evt_ruins_safe" },
          { title: "【敬稟先祖】先於宗祠供奉暗匣，靜候來日", meta: "100% 免費 · 家族聲望 +6 · 心情 +7", prob: 100, action: "evt_ruins_shrine" }
        ]
      },
      {
        id: "evt_noble_banquet", category: "chaos", tone: "tradeoff",
        reqCond: () => socialTier >= 2,
        title: "衣冠畫舫 · 南渡名士詩酒夜宴",
        cg: CG_BANNERS.court,
        desc: `${pref.name}幾家衣冠望族在畫舫擺下夜宴，藩鎮幕僚與數位名公子皆在座。席間有人故意提及${state.clanName}當年遇匪傾覆之舊事，語帶試探，滿座賓客目光齊齊望向你。`,
        choices: [
          { title: "【從容賦詩論政】以文才與氣度折服滿座名流", meta: `勝算 ${witProb}% · 成功聲望 +7、文才 +3`, prob: witProb, action: "evt_banquet_wit" },
          { title: "【豪爽敬酒結交】出資 80 兩廣撒帖箋結識才俊", meta: "耗銀 80 · 100% 結識 2 位不同名士（好感各 +7）· 魅力 +2", prob: 100, costSilver: 80, action: "evt_banquet_social" },
          { title: "【冷眼靜觀其變】不動聲色記下各派權貴往來", meta: "100% 免費 · 計謀 +2 · 心情 +5", prob: 100, action: "evt_banquet_watch" }
        ]
      },
      {
        id: "evt_refugee_tide", category: "chaos", tone: "tradeoff",
        reqCond: () => hasWall || hasHome || state.farms.length >= 1,
        title: "五季流民潮 · 飢民叩門求入塢堡",
        cg: CG_BANNERS.chaos,
        desc: `北地藩鎮交兵，數十名衣衫襤褸的流民扶老攜幼逃至${pref.name}，聚在祖宅外叩門哀求一口熱粥與容身之處。十六國以降，大族皆靠收容流民壯大塢堡部曲，然眼前府中糧草亦須精打細算。`,
        choices: [
          { title: "【開倉施粥納丁】撥出 15 擔糧草收留青壯流民", meta: "需糧草≥15 · 免費收得忠誠男僕 +1（未滿上限時）、農莊添佃、聲望 +6、清譽 +6", prob: 100, action: "evt_refugee_accept" },
          { title: "【教其尋活謀生】分給指路乾糧並薦往城中做工", meta: `100% 免費 · 聲望 +9 · 商才 +2${state.revenge?.resolved ? " · 增進坊市商路見聞" : " · 偶得流民口中黑風寨情報"}`, prob: 100, action: "evt_refugee_guide" },
          { title: "【緊閉塢堡自保】亂世自顧不暇，婉言謝絕", meta: "100% 免費 · 糧草無損 · 定力 +4（清譽 -2）", prob: 100, action: "evt_refugee_close" }
        ]
      },
      {
        id: "evt_deserter_raid", category: "chaos", tone: "crisis",
        reqCond: () => hasRebelPref,
        title: "藩鎮潰兵過境 · 持刃強索軍糧",
        cg: CG_BANNERS.chaos,
        desc: `鄰郡節度使火併落敗，一隊滿身血污的散兵游勇流竄至${pref.name}城郊，竟拿著斷槍堵住街口與祖宅門前，狂妄喝令交出「過路軍糧與犒賞銀」，否則便要縱火搶掠！`,
        choices: [
          { title: "【持兵迎戰驅寇】率護院與鄰里強硬擊退潰兵", meta: `勝算 ${combatProb}% · 成功獲軍功 +7、繳獲銀兩 +130、聲望 +6；失敗健康 -8`, prob: combatProb, action: "evt_deserter_fight" },
          { title: "【虛張聲勢智退】假託本地強藩旗號與官府巡營嚇退", meta: `勝算 ${witProb}% · 成功無損退敵、計謀 +3、聲望 +6；失敗被奪少許糧銀`, prob: witProb, action: "evt_deserter_bluff" },
          { title: "【破財消災打發】塞 60 兩碎銀或少許粗糧息事寧人", meta: "耗銀 60（銀不足則扣糧 10 擔）· 100% 平安無事", prob: 100, action: "evt_deserter_pay" }
        ]
      },
      {
        id: "evt_warlord_draft", category: "chaos", tone: "crisis",
        reqCond: () => effOff === 0 && (p.nobilityRank || 0) === 0,
        title: "節度使強徵丁壯 · 軍府招攬書記",
        cg: CG_BANNERS.edict_gate,
        desc: `駐守此方的節度使為備戰沙陀與南藩，下令各戶徵發丁壯與軍餉。軍府都虞候見你儀表不凡、字跡工整，倒提出可讓你入幕暫充十日「節度掌書記」以代兵役。`,
        choices: [
          { title: "【入幕充任掌書記】親赴軍府整理糧冊軍報折抵兵役", meta: `勝算 ${witProb}% · 免費 · 成功得犒銀 +120、軍功 +7、政績 +6並結識一名武將`, prob: witProb, action: "evt_draft_scribe" },
          { title: "【自薦校場比試】以武藝折服都虞候免去族中攤派", meta: `勝算 ${combatProb}% · 免費 · 成功武藝 +3、軍功 +7、聲望 +6`, prob: combatProb, action: "evt_draft_martial" },
          { title: "【出資免役銀】繳納 80 兩免役銀安穩留守祖宅", meta: "耗銀 80 · 100% 平安免役 · 心情 +4", prob: 100, costSilver: 80, action: "evt_draft_pay" }
        ]
      },
      {
        id: "evt_beauty_harass", category: "chaos", tone: "crisis",
        reqCond: () => effOff < 5 && (p.nobilityRank || 0) === 0,
        title: "長街起風波 · 豪奴垂涎異瞳絕色",
        cg: CG_BANNERS.chamber,
        desc: `你獨自穿過長街坊市時，幾名藩鎮權貴家的囂張豪奴瞧見你那雙流光溢彩的異瞳與傾城容貌，竟淫笑著圍上前伸手欲扯衣袖，叫囂著要把你「請回府中做清倌侍酒」！`,
        choices: [
          { title: "【冷眼抽手迎擊】當街教訓囂張惡奴立威", meta: `勝算 ${combatProb}% · 成功聲望 +6、武藝 +2、清譽 +5；失敗擦傷健康 -7`, prob: combatProb, action: "evt_beauty_fight" },
          { title: "【高聲借勢周旋】巧借名流俠客出手解圍", meta: `勝算 ${chaProb}% · 免費 · 觸發名士英雄救美！立即結識一位未遇才俊（好感 +8）並贈壓驚銀 50 兩`, prob: chaProb, action: "evt_beauty_rescue" },
          { title: "【急智脫身避禍】借人群雜巷甩開惡奴歸宅", meta: "100% 免費 · 平安脫身 · 計謀 +2 · 艷名 +2", prob: 100, action: "evt_beauty_escape" }
        ]
      },
      {
        id: "evt_northern_caravan", category: "chaos", tone: "tradeoff",
        reqCond: () => socialTier >= 1 || state.resources.silver >= 60,
        title: "朔漠胡漢商隊 · 異域奇貨低價急售",
        cg: CG_BANNERS.mansion,
        desc: `一支穿越十六國烽煙南下的朔漠胡漢駱駝商隊途經${pref.name}，因戰亂急欲脫手西域香料、良藥與奇珍。胡商首領見你通曉書算，既願廉價出貨，也願重金請你代核一批漢文關單。`,
        choices: [
          { title: "【代核胡漢關單】憑商才與文才替商隊核帳賺取重佣", meta: `勝算 ${comProb}% · 免費 · 成功得佣銀 +145、商才 +3、獲贈靈藥`, prob: comProb, action: "evt_caravan_clerk" },
          { title: "【趁低收購奇珍】出銀 120 兩買下西域壓箱寶物", meta: "耗銀 120 · 100% 隨機獲得珍貴紅塵秘器或延壽／助孕秘藥 1 件", prob: 100, costSilver: 120, action: "evt_caravan_buy" },
          { title: "【打聽北疆風聞】請商隊喝茶換取中原與邊境情報", meta: state.revenge?.resolved ? "100% 免費 · 商才 +2，並獲悉北疆商道與諸藩情報" : "100% 免費 · 獲血仇線索 +1 或商才 +2", prob: 100, action: "evt_caravan_intel" }
        ]
      },
      {
        id: "evt_fallen_aristocrat", category: "chaos", tone: "blessing",
        title: "衣冠南渡老儒 · 臨終託付孤本殘契",
        cg: CG_BANNERS.court,
        desc: `破廟廊下遇見一位衣冠南渡的垂暮老儒，其家族同樣毀於五季兵災。老儒臨終前見你氣度清貴、猶守禮數，顫抖著將一卷前朝孤本與舊宅暗藏銀契交託於你，只求清明時替他燒柱清香。`,
        choices: [
          { title: "【鄭重立誓應承】替老儒安葬並供奉牌位、接下遺物", meta: "100% 免費 · 獲隨機典籍 1 冊、遺銀 +95、聲望 +6、清譽 +6", prob: 100, action: "evt_oldscholar_accept" },
          { title: "【細查孤本夾頁】研讀老儒書卷中夾藏的前朝秘聞", meta: `勝算 ${witProb}% · 免費 · 文才 +3、計謀 +2${state.revenge?.resolved ? "，並深悟前朝興衰掌故" : "，並有高機率挖出黑風寨幕後線索"}`, prob: witProb, action: "evt_oldscholar_study" },
          { title: "【變賣殘契賑濟】將舊契交予牙行折現並分贈同廟難民", meta: "100% 免費 · 得銀 +60、聲望 +6、幸運 +2", prob: 100, action: "evt_oldscholar_charity" }
        ]
      },
      {
        id: "evt_dynasty_coup", category: "chaos", tone: "tradeoff",
        reqCond: () => state.date.year >= 2,
        title: "洛京宮變 · 五代中原天子易主！",
        cg: CG_BANNERS.edict_gate,
        desc: `八百里加急京報專電震動九州！洛京爆發禁軍兵變，手握重兵的強藩節度使黃袍加身、改元易鼎！天下諸藩人心浮動，坊市糧鐵瞬間異動，正是「兵強馬壯者為天子」的五代驚變！`,
        choices: [
          { title: state.revenge?.resolved ? "【趁亂上書建言】趁新朝清查舊弊之機遞狀條陳安民方略" : "【趁亂上書申冤】趁新朝清查舊黨之機遞狀追查滅門黑手", meta: `勝算 ${witProb}% · 免費 · 中原改元！成功獲${state.revenge?.resolved ? "聲望 +7" : "朝堂鐵證線索 +1"}、政績 +7`, prob: witProb, action: "evt_coup_petition" },
          { title: "【暗中低買高賣】緊盯新朝易主造成的物價劇震套利", meta: `勝算 ${comProb}% · 免費 · 中原改元！成功賺取暴利 +180 兩、商才 +3`, prob: comProb, action: "evt_coup_profit" },
          { title: "【緊守塢堡觀變】不站隊不招禍，專心整頓族中防務", meta: "100% 免費 · 中原改元！定力 +8、聲望 +6、平安度過動盪", prob: 100, action: "evt_coup_wait" }
        ]
      },
      {
        id: "evt_bad_coin", category: "chaos", tone: "crisis",
        title: "藩鎮濫鑄鉛鐵劣錢 · 坊市擠兌風波",
        cg: CG_BANNERS.tax_street,
        desc: `割據藩鎮為籌軍費竟濫鑄摻鉛鐵錢，強令市井流通！一時間${pref.name}錢莊與米糧行大亂，百姓爭相拋售劣錢搶購米糧絲綢，物價一日三變。`,
        choices: [
          { title: "【慧眼辨偽套利】憑商才挑出足色官銅錢反手平抑獲利", meta: `勝算 ${comProb}% · 免費 · 成功賺銀 +160、商才 +3；失敗損失少量現銀`, prob: comProb, action: "evt_coin_arb" },
          { title: "【以工換糧保值】趁機替糧行核帳換取實物糧草", meta: "100% 免費 · 獲得糧草 +28 擔、商才 +1", prob: 100, action: "evt_coin_grain" },
          { title: "【倡議同業拒劣】聯名正派商賈穩住坊市秩序", meta: "100% 免費 · 聲望 +6、清譽 +5、魅力 +1", prob: 100, action: "evt_coin_civic" }
        ]
      },
      {
        id: "evt_plague_famine", category: "chaos", tone: "crisis",
        title: "荒年時疫蔓延 · 郡城缺醫少藥",
        cg: CG_BANNERS.mansion,
        desc: `連月烽火伴隨大旱，${pref.name}城外爆發時疫，醫館藥價飛漲十倍。街頭哀鴻遍野，府中門戶與周邊鄰里亦岌岌可危。`,
        choices: [
          { title: "【熬藥煮艾抗疫】親自動手採艾煎湯分發鄰里並護住家宅", meta: `勝算 ${witProb}% · 免費 · 成功聲望 +7、清譽 +8，並結識當地一位坐堂郎中或道士`, prob: witProb, action: "evt_plague_aid" },
          { title: "【出資捐藥賑災】花 70 兩採辦草藥交予善堂救治災民", meta: "耗銀 70 · 100% 聲望 +7、清譽 +7、幸運 +2", prob: 100, costSilver: 70, action: "evt_plague_donate" },
          { title: "【焚香閉門防疫】深居簡出以艾草燻宅，嚴防病氣入內", meta: "100% 免費 · 健康 +6、全家平安無恙", prob: 100, action: "evt_plague_seal" }
        ]
      },
      {
        id: "evt_temple_omen", category: "chaos", tone: "blessing",
        title: "亂世古剎祈福 · 異瞳奇緣問靈籤",
        cg: CG_BANNERS.court,
        desc: `城郊山腰古剎香火幽寂，亂世中仍有不少士子與隱士前來求籤問卜。廊下梅樹影裡，一位氣韻不凡的陌生男子正凝望著你那雙罕見的異瞳若有所思。`,
        choices: [
          { title: "【上前攀談結緣】與廊下陌生名士煮雪品茶論世道", meta: "100% · 免費 · 立即結識一位清冷或出塵名士（好感 +7）、藝才 +2", prob: 100, action: "evt_temple_meet" },
          { title: "【搖筒誠求靈籤】向古佛與先祖祈求亂世平安與福運", meta: "100% 免費 · 幸運 +3、心情 +7、聲望 +8", prob: 100, action: "evt_temple_pray" },
          { title: "【添香油錢祈子】捐 50 兩香火為家族祈求子嗣與風水", meta: "耗銀 50 · 100% 獲贈「紫蘇安胎飲」1 份、幸運 +2、和睦 +8", prob: 100, costSilver: 50, action: "evt_temple_bless" }
        ]
      },
      {
        id: "evt_secret_auction", category: "chaos", tone: "tradeoff",
        reqCond: () => socialTier >= 1 || state.resources.silver >= 120,
        title: "三更鬼市夜拍 · 落魄王孫流當重寶",
        cg: CG_BANNERS.chamber,
        desc: `五季王朝更迭頻仍，無數前朝王孫淪落街頭。子時暗市點起青燈，有人正秘密拍賣一箱從宮中帶出的玉器秘寶與半本染血名冊。`,
        choices: [
          { title: "【火眼撿漏拍寶】出價 110 兩拍下宮廷秘匣", meta: `耗銀 110 · 100% 獲未收集紅塵秘器 1 件（或轉手淨賺 220 兩）${state.revenge?.resolved ? "" : "，機率得暗網線索 +1"}`, prob: 100, costSilver: 110, action: "evt_auction_buy" },
          { title: "【暗中偷聽叫價】混跡鬼市記下買走秘冊的買家身份", meta: `勝算 ${witProb}% · 免費 · 成功計謀 +3${state.revenge?.resolved ? "、聲望 +6" : "，機率得暗網線索 +1（或聲望 +6）"}`, prob: witProb, action: "evt_auction_spy" },
          { title: "【代人掌眼賺佣】替生客鑑別前朝玉器真偽賺取茶水費", meta: `勝算 ${comProb}% · 免費 · 成功賺銀 +110、商才 +2`, prob: comProb, action: "evt_auction_appraise" }
        ]
      },
      {
        id: "evt_rival_sabotage", category: "chaos", tone: "crisis",
        reqCond: () => socialTier >= 1 || hasAsset || clanRank >= 2,
        title: "門閥傾軋 · 對頭買通流言中傷",
        cg: CG_BANNERS.court,
        desc: `見${state.clanName}漸有起色，郡中嫉妒的豪強竟花錢僱傭長舌潑皮在茶館散播謠言，污衊你家「勾結山匪、出身不正」，意圖敗壞你家${hasCommerce ? "清譽與商路" : "門庭清譽"}！`,
        choices: [
          { title: "【撰文登報反殺】揮毫寫就犀利檄文當眾揭穿對手醜聞", meta: `勝算 ${witProb}% · 免費 · 成功聲望 +7、文才 +3、清譽 +8；失敗清譽 -5`, prob: witProb, action: "evt_sabotage_essay" },
          { title: "【暗查幕後主使】順藤摸瓜揪出收錢造謠的潑皮反制", meta: `勝算 ${combatProb}% · 免費 · 成功奪回賠償銀 +120、計謀 +2、聲望 +6`, prob: combatProb, action: "evt_sabotage_strike" },
          { title: "【冷靜專注內修】清者自清，閉門精進不與宵小糾纏", meta: "100% 免費 · 定力 +6、心情 +4（聲望微降 -5）", prob: 100, action: "evt_sabotage_ignore" }
        ]
      },
      {
        id: "evt_courtesan_rescue", category: "chaos", tone: "tradeoff",
        reqCond: () => !p.pregnancy,
        title: "松竹館夜亂 · 醉漢權貴強逼清倌",
        cg: CG_BANNERS.chamber,
        desc: `途經松竹館後巷，忽聞琴弦崩斷與急促呼救——一名醉酒的藩鎮軍官竟欲強闖雅閣玷污一位尚守清白處子之身的絕色清倌！館中龜奴噤若寒蟬，無人敢出頭。`,
        choices: [
          { title: "【挺身拔刀解圍】出手護下清倌並喝退醉酒軍官", meta: `勝算 ${combatProb}% · 免費 · 成功結識松竹館花魁（好感 +7）＋謝銀 90 兩＋聲望 +6`, prob: combatProb, action: "evt_courtesan_save" },
          { title: "【巧計引開醉漢】假報巡城御史將至智解雅閣之危", meta: `勝算 ${witProb}% · 免費 · 成功結識花魁（好感 +7）＋計謀 +2`, prob: witProb, action: "evt_courtesan_wit" },
          { title: "【暗記軍官徽號】先避鋒芒，記下其所屬藩鎮以備日後利用", meta: "100% 免費 · 獲血仇或朝堂線索 +1、計謀 +2", prob: 100, action: "evt_courtesan_note" }
        ]
      },
      {
        id: "evt_imperial_envoy", category: "chaos", tone: "blessing",
        reqCond: () => socialTier >= 2 || effOff >= 1,
        title: "微服密使過境 · 考察地方遺族",
        cg: CG_BANNERS.court,
        desc: `一名身著素袍卻氣度威嚴的朝廷微服巡察使在茶肆與你比鄰而坐，閒聊間問起「亂世之中，世家究應保境安民，抑或逐鹿中原」，言辭直指人心。`,
        choices: [
          { title: "【慷慨陳策安民】暢談屯田塢堡、賑濟流民與平匪良策", meta: `勝算 ${witProb}% · 免費 · 大獲賞識！政績 +7、聲望 +7、結識一名朝廷官員`, prob: witProb, action: "evt_envoy_policy" },
          { title: state.revenge?.resolved ? "【密呈地方整肅條陳】趁機將州郡積弊與清查建議面呈密使" : "【呈遞滅門冤狀】趁機將黑風寨勾結貪官之線索面呈密使", meta: `100% 免費 · ${state.revenge?.resolved ? "聲望 +7" : "朝堂鐵證線索 +1（冷卻中改增聲望 +7）"}、清譽 +6`, prob: 100, action: "evt_envoy_appeal" },
          { title: "【韜光養晦應對】不露鋒芒僅談風月詩書，免捲政爭", meta: "100% 免費 · 藝才 +2、定力 +5、賞銀 +60", prob: 100, action: "evt_envoy_humble" }
        ]
      },
      {
        id: "evt_child_prodigy", category: "chaos", tone: "blessing",
        reqCond: () => hasHall,
        title: "宗祠古樑奇遇 · 前朝兵書文脈殘卷",
        cg: CG_BANNERS.mansion,
        desc: `修補宗祠屋樑時，一隻藏於斗拱暗槽百年的油布竹筒墜落在地，裡頭竟是前朝大儒手註的《治族兵略與經義要旨》，墨跡如新！`,
        choices: [
          { title: "【傳授族中子嗣】以殘卷為族學教材悉心講授（無子嗣則自悟）", meta: "100% 免費 · 全體子嗣六維各 +2（若暫無子嗣則主角文才 +3、計謀 +3）", prob: 100, action: "evt_prodigy_teach" },
          { title: "【親身研讀兵略】由家主獨自徹夜精研行軍守堡之法", meta: "100% 免費 · 武藝 +3、計謀 +3、私兵士氣大振", prob: 100, action: "evt_prodigy_self" },
          { title: "【抄錄獻予書院】留副本自存、將抄本贈與郡城書院揚名", meta: "100% 免費 · 聲望 +7、文才 +2、清譽 +6", prob: 100, action: "evt_prodigy_share" }
        ]
      },
      // 10 Balanced Chaotic-Era Politics Affecting Everyday Family Life Events (4 crisis + 3 tradeoff + 3 blessing)
      {
        id: "evt_pol_tax_surcharge", category: "chaos", tone: "crisis",
        title: "新藩開徵茶鹽過門稅 · 坊市米柴一日三漲",
        cg: CG_BANNERS.tax_street,
        desc: `鄰藩易帥後軍費驟急，稅吏竟在${pref.name}各處街口架起木棚強收「過門柴米捐」與「灶戶頭稅」，一日之間柴炭米價暴漲三成，連祖宅廚房日常采買都捉襟見肘！`,
        choices: [
          { title: "【以糧易物繞開苛捐稅卡】憑商才串聯城郊莊戶暗中以貨易貨省下重稅", meta: `勝算 ${comProb}% · 免費 · 成功省賺銀 +130、糧草 +12 擔、商才 +2；遭稅吏盤查罰銀 -65`, prob: comProb, action: "evt_pol_tax_barter" },
          { title: "【聯名坊鄰上書衙門減苛捐】援引舊例替滿街商民陳情抗議苛稅", meta: `勝算 ${lawProb}% · 免費 · 成功減免苛捐！聲望 +7、清譽 +7、政績 +7；碰壁繳捐 -60 兩`, prob: lawProb, action: "evt_pol_tax_petition" },
          { title: "【乖乖納稅 70 兩並縮衣節食】先繳清本宅灶戶捐保平安，暫忍時艱", meta: "耗銀 70 · 100% 平安無事 · 定力 +6、免遭稅差上門滋擾", prob: 100, costSilver: 70, action: "evt_pol_tax_pay" }
        ]
      },
      {
        id: "evt_pol_corvee_levy", category: "chaos", tone: "crisis",
        reqCond: () => (state.servants || 0) >= 1 || state.farms.length >= 1 || hasHome,
        title: "藩鎮急徵築城夫役 · 街巷壯丁與僕役遭抓丁",
        cg: CG_BANNERS.edict_gate,
        desc: `北疆戰報十萬火急，節度使連夜張貼黃榜強徵全城壯丁修築外郭城牆與壕溝！軍卒沿街拍門點卯，連${state.clanName}外院僕役與附近佃農都被列上夫役花名冊！`,
        choices: [
          { title: "【亮出功名官身依法免役】憑世家門第與官階文牒前往軍府力保闔府男丁", meta: `勝算 ${lawProb}% · 免費 · 成功全府免役並護鄰里！聲望 +7、和睦 +7、政績 +6；遭刁難耗銀 -65`, prob: lawProb, action: "evt_pol_crv_exempt" },
          { title: "【出銀 80 兩繳納代役雇夫銀】花錢免去府中僕役與族人冒寒服苦役之苦", meta: "耗銀 80 · 100% 闔府感念 · 後宅和睦 +7、心情 +7、聲望 +6", prob: 100, costSilver: 80, action: "evt_pol_crv_buy" },
          { title: "【依令派外院人手輪值應卯】不與軍府硬碰，備妥乾糧暖衣遣人應役數日", meta: "100% 免費 · 零銀耗 · 軍功 +6、定力 +5，然耗糧 -10 擔、心情 -8", prob: 100, action: "evt_pol_crv_send" }
        ]
      },
      {
        id: "evt_pol_gate_blockade", category: "chaos", tone: "crisis",
        title: "中樞政變封鎖城門 · 進城菜米柴炭驟斷",
        cg: CG_BANNERS.edict_gate,
        desc: `洛京又傳禁軍兵變，${pref.name}城守驚恐之下立即下令緊閉四門三日、架設拒馬嚴查出入！城外運菜送炭車隊全被堵在護城河外，城內米鋪頃刻搶購一空！`,
        choices: [
          { title: "【憑官脈私印開門通商運糧】疏通城門校尉憑手令帶回新鮮菜米並平價分鄰", meta: `勝算 ${lawProb}% · 免費 · 成功進糧 +22 擔、聲望 +7、清譽 +8、政績 +6；被拒折體力 -8`, prob: lawProb, action: "evt_pol_gat_pass" },
          { title: "【夜走水門暗渡緊俏物資】冒險藉夜色從水關小船運入柴炭油鹽賺取差價", meta: `勝算 ${witProb}% · 免費 · 成功賺銀 +145、糧草 +10 擔、計謀 +2；遭巡卒截查罰銀 -75`, prob: witProb, action: "evt_pol_gat_smuggle" },
          { title: "【緊閉宅門清點地窖存糧度日】全府改吃粗粥靜待城門解禁", meta: "100% 免費 · 零銀耗 · 定力 +6，然耗存糧 -12 擔、心情 -6", prob: 100, action: "evt_pol_gat_ration" }
        ]
      },
      {
        id: "evt_pol_faction_purge", category: "chaos", tone: "crisis",
        reqCond: () => effOff >= 1 || p.examRank >= 2 || socialTier >= 2,
        title: "新朝清查前朝舊黨 · 坊間茶肆禁談朝政",
        cg: CG_BANNERS.other_official,
        desc: `朝堂換主後密探遍佈長街茶樓，凡昔日與前朝舊臣有過詩箋往來者皆遭嚴查抄家！有風聞稱捕頭正拿著舊年書院名冊挨戶比對，府中書房尚存不少舊時往來尺牘！`,
        choices: [
          { title: "【連夜細篩銷毀敏感舊箋 · 巧置清白帳冊】不動聲色抹去風險痕跡反保無虞", meta: `勝算 ${witProb}% · 免費 · 成功化險為夷！計謀 +3、忌憚 -8、聲望 +6；疏漏遭盤問忌憚 +6、心情 -8`, prob: witProb, action: "evt_pol_prg_burn" },
          { title: "【遣使 85 兩拜會新朝清流大老作保】及早尋得朝堂靠山為闔族出具保結", meta: "耗銀 85 · 100% 徹底安穩 · 朝廷忌憚 -7、政績 +6、結識朝官好感 +7", prob: 100, costSilver: 85, action: "evt_pol_prg_patron" },
          { title: "【下令闔府禁足七日噤聲避禍】全族杜門謝客靜待風頭過去", meta: "100% 免費 · 平安躲過清查 · 定力 +6，然商路停滯微損聲望 -6、心情 -8", prob: 100, action: "evt_pol_prg_hush" }
        ]
      },
      {
        id: "evt_pol_salt_ration", category: "chaos", tone: "tradeoff",
        title: "軍管配給官鹽布票 · 柴米油鹽皆須憑帖領取",
        cg: CG_BANNERS.tax_street,
        desc: `為防商賈囤積資敵，軍府宣布本郡實行「官鹽綿布憑帖配給」，無論豪門寒戶皆須至街口木棚排隊核對戶籍方能領取平價官鹽與棉布，暗市黑票價格已翻了三倍！`,
        choices: [
          { title: "【親持族籍按規領取並幫鄰里核冊】守法排隊之餘替不識字坊鄰代填配給冊", meta: "100% 免費 · 領得物資折銀 +55、糧草 +10 擔、清譽 +8、聲望 +6", prob: 100, action: "evt_pol_slt_queue" },
          { title: "【趁亂收購轉售多餘鹽布配額】憑精明商才暗中調劑餘缺大賺差價", meta: `勝算 ${comProb}% · 免費 · 成功賺銀 +165、商才 +2（清譽 -4）；遭稽查罰銀 -60、清譽 -6`, prob: comProb, action: "evt_pol_slt_black" },
          { title: "【將自家多餘布票轉贈孤寡貧戶】亂世留餘德，雪中送炭贏盡滿城口碑", meta: "100% 免費 · 聲望 +7、清譽 +7、幸運 +2、和睦 +8", prob: 100, action: "evt_pol_slt_share" }
        ]
      },
      {
        id: "evt_pol_war_refugees", category: "chaos", tone: "tradeoff",
        reqCond: () => hasRebelPref,
        title: "鄰州易幟衣冠南逃 · 坊間房租米價劇烈震盪",
        cg: CG_BANNERS.chaos,
        desc: `鄰州昨夜被北軍攻破，大批攜細軟南逃的士紳與手藝匠戶湧入${pref.name}！一時城中客棧民居一房難求，米價飆升卻也帶來不少急尋落腳處的能工巧匠。`,
        choices: [
          { title: "【騰出偏院民居平價賃予南逃士紳】既賺穩妥房租又順勢廣交落難名門", meta: "100% 免費 · 收租銀 +125、聲望 +6、結識一位落難名士（好感 +7）", prob: 100, action: "evt_pol_ref_rent" },
          { title: "【出銀 65 兩趁機羅致南來巧匠書記】替自家商號莊園收編一流好手", meta: "耗銀 65 · 100% 商才 +3、文才 +2、聲望 +6、幸運 +1", prob: 100, costSilver: 65, action: "evt_pol_ref_hire" },
          { title: "【緊盯糧市趁高拋售少許餘糧】亂世順勢理財，落袋為安充實族庫", meta: "需存糧≥10（扣存糧至多 12 擔）· 100% 實收銀 +115 兩、商才 +2（清譽微降 -2）", prob: 100, action: "evt_pol_ref_watch" }
        ]
      },
      {
        id: "evt_pol_curfew_patrol", category: "chaos", tone: "tradeoff",
        title: "新政宵禁嚴查夜行 · 夜市戲樓半數歇業",
        cg: CG_BANNERS.market,
        desc: `新任兵馬使下令每晚戌時敲鼓即行嚴格宵禁，長街夜市與松竹館戲樓皆被迫提前熄燈收攤，巡夜火把徹夜不絕，連夜間拜訪親友與酒樓聚會都處處受限！`,
        choices: [
          { title: "【憑官身或世家名望申領「夜行腰牌」】正大光明取得巡防營特批通行權", meta: `勝算 ${lawProb}% · 免費 · 成功獲夜行特權！聲望 +6、權勢 +8、心情 +7；未批仍得定力 +4`, prob: lawProb, action: "evt_pol_crf_pass" },
          { title: "【順勢早歸暖閣與家人秉燭夜話】少了長街應酬，反倒多了闔府溫馨相聚時光", meta: "100% 免費 · 後宅和睦 +7、健康 +8、體力 +9、正側室好感各 +8", prob: 100, action: "evt_pol_crf_home" },
          { title: "【耗銀 60 兩打點巡夜什長開後門】花錢買個方便，暗夜商旅與私會暢通無阻", meta: "耗銀 60 · 100% 商才 +2、計謀 +2、春心 +7（清譽 -3）", prob: 100, costSilver: 60, action: "evt_pol_crf_bribe" }
        ]
      },
      {
        id: "evt_pol_tax_amnesty", category: "chaos", tone: "blessing",
        reqCond: () => hasAsset || socialTier >= 1 || state.date.year >= 2,
        title: "新帝登基大赦減租 · 坊市停徵半年商稅",
        cg: CG_BANNERS.edict_gate,
        desc: `城門皇榜前鼓樂齊鳴！新登基的中原天子為收攬天下民心，降下大赦恩詔：減免九州今年三成秋稅，並停徵坊市商鋪苛捐半年！長街商販奔走相告，百業驟然回春！`,
        choices: [
          { title: "【趁免稅良機加開貨運擴充營利】順勢盤活家族商號大賺一筆免稅紅利", meta: "100% 免費 · 銀兩 +175、商才 +2、聲望 +6", prob: 100, action: "evt_pol_amn_expand" },
          { title: "【減免自家佃戶租息與民同慶】將朝廷恩澤轉惠莊園農戶，美名傳遍一郡", meta: "100% 免費 · 聲望 +8、清譽 +7、後宅和睦 +7、政績 +7", prob: 100, action: "evt_pol_amn_feast" },
          { title: "【趁物價回穩大舉囤備米糧藥材】未雨綢繆儲足亂世過冬口糧與傷藥", meta: "100% 免費 · 糧草 +32 擔、獲「金瘡玉露膏」×1、心情 +8", prob: 100, action: "evt_pol_amn_stock" }
        ]
      },
      {
        id: "evt_pol_truce_fair", category: "chaos", tone: "blessing",
        reqCond: () => hasRebelPref,
        title: "南北藩鎮暫議停戰 · 城門重開互市大集",
        cg: CG_BANNERS.tax_street,
        desc: `連年血戰的南北兩強藩終於遣使議和停兵一載！封鎖數月的官道與城門轟然重開，茶絲馬匹、胡商南賈雲集長街舉辦「太平互市大集」，久違的煙火氣息瞬間點亮全城！`,
        choices: [
          { title: "【把自家商貨投入太平互市搶頭彩】搶占南北重新通商的第一波厚利", meta: "100% 免費 · 銀兩 +185、商才 +3、心情 +8", prob: 100, action: "evt_pol_trc_trade" },
          { title: "【攜親友伴侶暢遊大集賞燈結緣】難得亂世偷閒，遍逛百戲茶攤廣結名士", meta: "100% 免費 · 結識未遇名士（好感 +7）、情意 +8、後宅和睦 +7、心情 +9", prob: 100, action: "evt_pol_trc_social" },
          { title: "【趁工料平價全面修補塢堡農渠】趁休戰空窗夯實家宅根基與軍備", meta: "100% 免費 · 聲望 +7、私兵士氣 +7、健康 +7、定力 +8", prob: 100, action: "evt_pol_trc_repair" }
        ]
      },
      {
        id: "evt_pol_relief_kitchen", category: "chaos", tone: "blessing",
        title: "清官新任開倉賑糶 · 平價官米惠及全城",
        cg: CG_BANNERS.official_county,
        desc: `新調任${pref.name}的清廉郡守剛一上任便雷厲風行整治貪吏，更開官倉向全城百姓平價糶米並修整街巷治安，米價頃刻回落，連帶家家戶戶的生活頓時寬裕安穩了許多！`,
        choices: [
          { title: "【平價買足官倉新米充盈家庫】趁官米價廉省下大筆家庭米糧開支", meta: "100% 免費 · 糧草 +36 擔、省銀 +70、心情 +8", prob: 100, action: "evt_pol_rlf_buy" },
          { title: "【遣僕助官府維護施粥治安結交清官】鼎力襄助新任清官贏得官場青眼", meta: "100% 免費 · 政績 +7、聲望 +7、清譽 +7、結識清流官員（好感 +7）", prob: 100, action: "evt_pol_rlf_assist" },
          { title: "【賦詩立碑頌揚德政凝聚鄉誼】以清流筆墨廣傳仁政美名並安撫闔府", meta: "100% 免費 · 文才 +2、藝才 +2、聲望 +7、後宅和睦 +7", prob: 100, action: "evt_pol_rlf_praise" }
        ]
      }
    ];

    // 14 vivid ancient marketplace & street-life random events
    const marketEvents = [
      {
        id: "evt_street_food", category: "market", tone: "tradeoff",
        title: "瓦肆早市 · 炊餅羊湯攤鬧風波",
        cg: CG_BANNERS.mansion,
        desc: `晨霧未散，${pref.name}東街早市熱氣騰騰，剛出籠的胡麻炊餅與濃白羊湯香氣撲鼻。忽有兩名潑皮故意往湯碗裡扔死蟲想賴帳吃霸王餐，年邁攤主老漢急得直搓手。`,
        choices: [
          { title: "【當眾拆穿賴帳】細察湯面冷熱戳穿潑皮伎倆替老漢解圍", meta: `勝算 ${witProb}% · 免費 · 獲謝禮粗糧 +12 擔、聲望 +6、清譽 +5、免費飽餐體力 +8`, prob: witProb, action: "evt_food_help" },
          { title: "【買碗熱湯暖胃】花 15 兩與攤主老漢坐談早市風聞", meta: "耗銀 15 · 100% 體力 +9、心情 +8、健康 +6並打聽一則坊市商機", prob: 100, costSilver: 15, action: "evt_food_eat" },
          { title: "【幫算早市流水】順手教老漢分記炊餅與柴米帳目", meta: "100% 免費 · 得謝銀 +35、商才 +2、粗糧 +5 擔", prob: 100, action: "evt_food_ledger" }
        ]
      },
      {
        id: "evt_story_teahouse", category: "market", tone: "tradeoff",
        reqCond: () => !state.revenge.resolved,
        title: "十字茶肆 · 醒木一拍論前朝秘辛",
        cg: CG_BANNERS.court,
        desc: `午後茶館高朋滿座，說書先生醒木一拍，正講到五季某豪門當年運糧道被黑風寨劫掠的奇案，台下茶客議論紛紛，更有一位搖扇公子悄悄朝你投來探究目光。`,
        choices: [
          { title: "【即席對句題詞】替茶肆補寫一段精妙評書讚詞贏滿堂彩", meta: `勝算 ${witProb}% · 免費 · 文才 +2、藝才 +2、聲望 +6，並獲茶客打賞 +65 兩`, prob: witProb, action: "evt_tea_poem" },
          { title: "【靜坐記下暗話】免費蹭茶細聽台下商旅與說書人的暗語", meta: "100% 免費 · 血仇線索 +1（若已雪恨則計謀 +3、心情 +8）", prob: 100, action: "evt_tea_listen" },
          { title: "【打賞交好說書人】賞 25 兩茶錢請先生散場後單獨敘談", meta: "耗銀 25 · 100% 結識一名茶館說書人（好感 +7）並獲計謀 +2", prob: 100, costSilver: 25, action: "evt_tea_tip" }
        ]
      },
      {
        id: "evt_pawn_dispute", category: "market", tone: "tradeoff",
        title: "長街當鋪 · 寒門士子忍痛活當祖玉",
        cg: CG_BANNERS.mansion,
        desc: `當鋪高櫃前，一名衣衫洗得發白的年輕書生正為老父籌藥錢，含淚想活當一枚成色極佳的雙魚羊脂玉珮，狡猾夥計卻惡意壓價只肯給二十兩。`,
        choices: [
          { title: "【公道代估玉價】以世家眼力報出實價迫使當鋪按規矩作價", meta: `勝算 ${comProb}% · 免費 · 聲望 +6、清譽 +6、商才 +2，並結識一位落魄名士`, prob: comProb, action: "evt_pawn_fair" },
          { title: "【出資 60 兩相助】不收利息借錢替書生解燃眉之急", meta: "耗銀 60 · 100% 獲書生感恩贈古籍 1 冊、聲望 +7、清譽 +7", prob: 100, costSilver: 60, action: "evt_pawn_aid" },
          { title: state.revenge?.resolved ? "【暗查典當帳簿】趁隙留神流當區有無稀世古物或名門押契" : "【暗查典當帳簿】趁隙留神流當區有無自家當年被劫之物", meta: state.revenge?.resolved ? "100% 免費 · 計謀 +2，洞察城中錢貨流向" : "100% 免費 · 偶得血仇線索 +1 或計謀 +2", prob: 100, action: "evt_pawn_peek" }
        ]
      },
      {
        id: "evt_cloth_bargain", category: "market", tone: "blessing",
        title: "南市布莊 · 江南秋錦卸船搶購",
        cg: CG_BANNERS.chamber,
        desc: `一艘江南漕船甫抵${pref.name}碼頭，布莊剛擺出幾匹色澤如煙的雲紗與月白素錦，眾商販爭相出價，掌櫃忙得連算盤都撥不過來。`,
        choices: [
          { title: "【入櫃幫忙核算】捲起袖口替布莊掌櫃驗布核單半日", meta: `勝算 ${comProb}% · 免費 · 賺工銀 +85 兩、商才 +2，並結識布莊掌櫃`, prob: comProb, action: "evt_cloth_work" },
          { title: "【自製月白長衫】花 45 兩買段零頭雲錦回宅裁衣赴宴", meta: "耗銀 45 · 100% 魅力 +2、藝才 +2、艷名 +4、心情 +7", prob: 100, costSilver: 45, action: "evt_cloth_sew" },
          { title: "【品評布料紋樣】指點掌櫃江南權貴時興配色換取布莊厚禮", meta: `勝算 ${chaProb}% · 免費 · 獲贈「蘇繡絲帕」1 件＋聲望 +9`, prob: chaProb, action: "evt_cloth_style" }
        ]
      },
      {
        id: "evt_street_chess", category: "market", tone: "tradeoff",
        title: "柳蔭棋攤 · 百年「七星聚會」殘局",
        cg: CG_BANNERS.court,
        desc: `護城河畔老柳樹下圍滿市井閒人，一名白鬚棋客擺出玄妙象棋殘局，叫陣十文起押、破局者可得全桌彩頭。圍觀者無不皺眉搖頭。`,
        choices: [
          { title: "【凝神落子破局】憑計謀與棋理連棄雙車絕殺殘局", meta: `勝算 ${witProb}% · 免費 · 贏得彩頭銀 +105 兩、計謀 +3、聲望 +6`, prob: witProb, action: "evt_chess_solve" },
          { title: "【觀棋暗悟兵法】站在人圈外靜觀數局，默推攻守奇正", meta: "100% 免費 · 計謀 +2、文才 +1、定力 +5", prob: 100, action: "evt_chess_watch" },
          { title: "【以茶邀奕結交】請老棋客與同好茶攤切磋三盤", meta: "耗銀 20 · 100% 藝才 +3、心情 +7，並結識一名文雅才俊", prob: 100, costSilver: 20, action: "evt_chess_social" }
        ]
      },
      {
        id: "evt_night_market", category: "market", tone: "blessing",
        title: "宵禁暫開 · 夜市花燈挑擔長街",
        cg: CG_BANNERS.chamber,
        desc: `今夜郡城難得開宵禁，長街掛滿走馬燈與紙燈籠，糖葫蘆、香料袋、泥人與雕花玉梳攤沿河排開，熱鬧非凡。忽見一名走失的商賈幼童在燈影下抽泣。`,
        choices: [
          { title: "【護送幼童尋親】牽起孩童沿街高喚助其與焦急生父團聚", meta: "100% 免費 · 獲重謝銀 +80 兩、聲望 +6、清譽 +6、幸運 +1", prob: 100, action: "evt_night_child" },
          { title: "【燈下挑揀小物】花 30 兩在貨郎擔上淘揀精緻香囊與零嘴", meta: "耗銀 30 · 100% 獲「艾草香囊」1 枚、心情 +8、體力 +7", prob: 100, costSilver: 30, action: "evt_night_shop" },
          { title: "【提燈漫步賞夜】身披夜風欣賞人間煙火，暫忘亂世憂勞", meta: `勝算 ${chaProb}% · 免費 · 心情 +7、魅力 +1，極易在橋頭偶遇陌生佳公子`, prob: chaProb, action: "evt_night_stroll" }
        ]
      },
      {
        id: "evt_butcher_brawl", category: "market", tone: "crisis",
        title: "西市肉肆 · 惡霸家丁強賒霸市",
        cg: CG_BANNERS.war,
        desc: `西市肉案前，幾名橫行霸道的豪門家丁強提了兩扇豬肉便欲揚長而去，還一腳踹翻老實屠夫的肉案，引得整條街商販敢怒不敢言。`,
        choices: [
          { title: "【出手制住惡奴】當街扭住領頭家丁逼其照價賠銀道歉", meta: `勝算 ${combatProb}% · 免費 · 武藝 +2、聲望 +6、屠夫硬塞謝禮粗糧 +15 擔；失敗健康 -8`, prob: combatProb, action: "evt_butcher_fight" },
          { title: "【號召行會評理】高聲引律法聚起街鄰壓力迫使其乖乖付帳", meta: `勝算 ${witProb}% · 免費 · 清譽 +7、聲望 +6、文才 +1`, prob: witProb, action: "evt_butcher_law" },
          { title: "【暗跟惡奴歸處】悄然尾隨查清哪家惡霸縱容家丁橫行", meta: "100% 免費 · 計謀 +2，並查得一筆商路或血仇暗線", prob: 100, action: "evt_butcher_tail" }
        ]
      },
      {
        id: "evt_bathhouse_gossip", category: "market", tone: "tradeoff",
        title: "南城湯池 · 白霧氤氳聞官商私語",
        cg: CG_BANNERS.chamber,
        desc: `暮色微涼，南城引山泉而建的溫湯澡堂熱氣蒸騰。隔著竹簾水霧，幾名州衙書吏與外郡鹽商正泡在湯池裡壓低聲音聊著下月官鹽與軍糧走向。`,
        choices: [
          { title: "【閉目靜聽秘聞】不動聲色將官鹽行市與暗道情報盡收耳底", meta: `勝算 ${witProb}% · 免費 · 計謀 +2、商才 +2${state.revenge?.resolved ? "，並有機會收穫商道套利消息" : "，並有高機率收穫血仇線索或套利消息"}`, prob: witProb, action: "evt_bath_listen" },
          { title: "【舒身解乏養神】花 20 兩換一間暖泉靜室好好浸浴解疲", meta: "耗銀 20 · 100% 體力 +9、健康 +7、傷病 -7、心情 +7", prob: 100, costSilver: 20, action: "evt_bath_soak" },
          { title: "【隔簾搭話結緣】與隔壁嗓音清朗的陌生公子閒談風雅", meta: "100% · 免費 · 結識一名城中才俊（好感 +7）、艷名 +2", prob: 100, action: "evt_bath_meet" }
        ]
      },
      {
        id: "evt_herb_collector", category: "market", tone: "blessing",
        title: "城門藥市 · 山農背簍獻野生紫芝",
        cg: CG_BANNERS.mansion,
        desc: `清晨城門藥材早市上，一名滿腳泥濘的採藥山農正小心翼翼打開油紙，露出一株品相奇異的深山紫芝，卻被兩個藥販子哄騙說成不值錢的枯木菇。`,
        choices: [
          { title: "【識藥戳破騙局】當場點破紫芝真價助山農免受奸商坑騙", meta: `勝算 ${witProb}% · 免費 · 山農感激相贈「金瘡玉露膏」1 份＋聲望 +6＋清譽 +6`, prob: witProb, action: "evt_herb_truth" },
          { title: "【實價 50 兩收購】按公道市價收下紫芝並請老郎中入藥", meta: "耗銀 50 · 100% 獲「紫蘇安胎飲」與「金瘡玉露膏」各 1 份，健康 +8", prob: 100, costSilver: 50, action: "evt_herb_buy" },
          { title: "【幫農辨草曬藥】順手幫山農分揀藥草賺些辛苦茶錢", meta: "100% 免費 · 賺銀 +45 兩、健康 +5、文才 +1", prob: 100, action: "evt_herb_sort" }
        ]
      },
      {
        id: "evt_lantern_riddle", category: "market", tone: "blessing",
        title: "文昌書肆 · 懸燈百謎文會奪彩",
        cg: CG_BANNERS.court,
        desc: `文昌書肆門前掛出三十盞彩繪紗燈，每燈各題一聯經史典故謎題，掌櫃笑稱凡能連破三燈者，免單贈書外再奉筆墨彩銀！書生與仕宦子弟已圍得水洩不通。`,
        choices: [
          { title: "【連破三燈奪魁】從容提筆解開壓軸孤本典故謎底", meta: `勝算 ${witProb}% · 免費 · 獲彩銀 +90 兩、隨機典籍 1 冊、文才 +2、聲望 +6`, prob: witProb, action: "evt_riddle_win" },
          { title: "【以畫代謎雅戲】揮墨在白燈籠上繪就墨竹引滿街喝彩", meta: "100% · 免費 · 藝才 +3、魅力 +2，並結識一位溫潤書生名士", prob: 100, action: "evt_riddle_art" },
          { title: "【記謎歸家自習】將奇僻典故抄回祖宅研讀精進科舉學識", meta: "100% 免費 · 文才 +2、心情 +6", prob: 100, action: "evt_riddle_copy" }
        ]
      },
      {
        id: "evt_matchmaker_tea", category: "market", tone: "blessing",
        reqCond: () => !(isPureHead(state) && spousePool.length >= 1),
        title: "東市茶寮 · 官媒品茗細問異瞳佳婿",
        cg: CG_BANNERS.chamber,
        desc: `你在東市茶寮歇腳時，兩位嗓門爽朗的官媒恰在鄰桌翻看各郡門第婚書，乍見你雙色異瞳、風儀絕塵，登時眼睛一亮湊上前來殷勤問起你的家世與擇偶條件。`,
        choices: [
          { title: "【從容遞帖攀談】借官媒之口打探城中德才兼備之未婚名士", meta: "100% 免費 · 立即結識一位未遇佳公子（好感 +7），並開通媒官紅線七折優惠！", prob: 100, action: "evt_match_chat" },
          { title: "【贈茶言明門風】略表「重情守禮」之意樹立清貴世家形象", meta: "100% 免費 · 聲望 +6、清譽 +5、魅力 +2", prob: 100, action: "evt_match_dignity" },
          { title: "【委婉謝絕離去】眼下專注興復家業，暫不談兒女私情", meta: "100% 免費 · 定力 +6、商才 +1", prob: 100, action: "evt_match_decline" }
        ]
      },
      {
        id: "evt_courier_lost", category: "market", tone: "tradeoff",
        title: "十里長亭 · 驛馬腳夫遺落火漆商函",
        cg: CG_BANNERS.mansion,
        desc: `城西十里驛道酒旗外，一名滿頭大汗的商隊腳夫匆匆換馬時，不慎從革囊跌出一封蓋著赤色火漆的加急商信，信角還夾著半張轉運憑證。`,
        choices: [
          { title: "【疾步追還原主】原封不動交還腳夫並替其繫牢革囊", meta: "100% 免費 · 獲東家厚謝銀 +85 兩、聲望 +6、清譽 +6", prob: 100, action: "evt_courier_return" },
          { title: "【幫補受潮貨單】替急得冒汗的腳夫重謄被雨淋花之清單", meta: `勝算 ${comProb}% · 免費 · 獲潤筆銀 +75 兩、商才 +2、文才 +1`, prob: comProb, action: "evt_courier_help" },
          { title: "【細辨火漆印紋】先記下憑證商號名諱再交予驛站代轉", meta: `100% 免費 · 計謀 +2${state.revenge?.resolved ? "，熟記九州大商號暗紋" : "，偶得黑風寨銷贓商號線索 +1"}`, prob: 100, action: "evt_courier_trace" }
        ]
      },
      {
        id: "evt_wine_tasting", category: "market", tone: "blessing",
        title: "杏花酒肆 · 新釀竹葉青開壇品評",
        cg: CG_BANNERS.chamber,
        desc: `街角老字號杏花酒肆新啟一壇陳年竹葉青，酒香飄出半條長街！掌櫃擺出青瓷小盞廣邀過路賓客免費試飲，若能為新酒題一雅名並寫招牌，願奉重禮。`,
        choices: [
          { title: "【提筆題匾命名】為新酒題字「碧雪春」並親書招牌", meta: `勝算 ${witProb}% · 免費 · 獲潤筆銀 +95 兩、藝才 +2、聲望 +6`, prob: witProb, action: "evt_wine_name" },
          { title: "【細品清酒解憂】淺酌兩盞佳釀與鄰桌酒客暢談江湖趣聞", meta: "100% 免費 · 心情 +9、體力 +8，偶遇結識一位豪爽名士", prob: 100, action: "evt_wine_drink" },
          { title: "【建言酒肆行銷】替掌櫃出點子分裝小壇外賣賺取策劃佣銀", meta: `勝算 ${comProb}% · 免費 · 獲策劃銀 +85 兩、商才 +3`, prob: comProb, action: "evt_wine_plan" }
        ]
      },
      {
        id: "evt_alley_orphan", category: "market", tone: "blessing",
        title: "青石暗巷 · 機靈報童拾玉追還",
        cg: CG_BANNERS.mansion,
        desc: `穿過青石窄巷時，一個衣衫補丁卻眼神機靈的街頭小報童氣喘吁吁追上來，雙手高高舉起你方才不慎從腰帶滑落的族紋木牌，連呼「這位絕色公子留步」。`,
        choices: [
          { title: "【贈餅納作耳目】分他些許粗糧或誇讚厚勉，囑其日後常來報信", meta: "100% 免費 · 獲血仇或坊市線索 +1（若已雪恨則藏寶殘片 +1 或銀 +60）、清譽 +5", prob: 100, action: "evt_orphan_eyes" },
          { title: "【賞銀 20 兩啟蒙】賞些銅錢並教他認寫十個常用大字", meta: "耗銀 20 · 100% 聲望 +6、清譽 +8、幸運 +2、心情 +7", prob: 100, costSilver: 20, action: "evt_orphan_teach" },
          { title: "【記其勤懇招用】若祖宅男僕尚有空缺則引進府中做小廝管飽", meta: "100% 免費 · 祖宅男僕 +1（若已滿則獲銀 +50、聲望 +6）", prob: 100, action: "evt_orphan_hire" }
        ]
      }
    ];

    // 14 authentic House of Legacy (Wu Jin You Shi Jia) balanced clan events:
    // 5 genuine crises + 5 hard tradeoffs + 4 comeback blessings
    const holEvents = [
      {
        id: "evt_hol_shop_fire", category: "hol", tone: "crisis",
        reqCond: () => state.shops.length >= 1,
        title: "商肆走水 · 城中鋪面突發祝融災",
        cg: CG_BANNERS.war,
        desc: `深夜梆子剛過，${pref.name}商街忽起濃煙火光——自家或相鄰貨棧不慎打翻油燈走水！火勢借風蔓延，若不急時處置，庫房貨品與周邊商譽必遭重創。`,
        choices: [
          { title: "【率眾搶救貨倉】冒煙火領僕衛與街鄰潑水救貨", meta: `勝算 ${combatProb}% · 免費 · 成功保住家財並獲聲望 +6、武藝 +1；失敗嗆傷健康 -7、折損銀兩或糧草`, prob: combatProb, action: "evt_hol_fire_fight" },
          { title: "【急撥救火修繕銀】花 95 兩僱水龍隊撲救並撫卹夥計", meta: "耗銀 95 · 100% 保住產業與口碑 · 聲望 +9 · 清譽 +4", prob: 100, costSilver: 95, action: "evt_hol_fire_pay" },
          { title: "【棄貨保人撤離】果斷斷尾求生，先保全員性命無傷", meta: "100% 免費 · 無人員受傷，然折損現銀 12%（至多 140 兩）與心情 -8", prob: 100, action: "evt_hol_fire_cut" }
        ]
      },
      {
        id: "evt_hol_steward_embezzle", category: "hol", tone: "crisis",
        reqCond: () => (state.farms.length > 0 || (state.servants || 0) > 0) && (curHarmony < 76 || (p.stats.com || 0) < 68 || curComposure < 66),
        title: "農莊查帳 · 莊頭夥計疑私藏收成",
        cg: CG_BANNERS.mansion,
        desc: `核對季度糧冊時，你察覺管事莊頭報上的田租與實際收成頗有出入，坊間更隱約傳出其暗中私藏新糧倒賣的風聲。然無憑無據貿然撤換，亦恐引動佃戶人心浮動。`,
        choices: [
          { title: "【密查田契實帳】憑商才與計謀暗核倉廩抓現行", meta: `勝算 ${comProb}% · 免費 · 成功追回贓銀 +135 兩、糧 +18 擔、商才 +2；失敗冤枉良才聲望 -6、心情 -8`, prob: comProb, action: "evt_hol_steward_audit" },
          { title: "【敲山震虎責退】不動聲色令其補交差額並降職察看", meta: "100% 免費 · 追回些許糧草 +10 擔、計謀 +1，然難絕後患（心情 -4）", prob: 100, action: "evt_hol_steward_warn" },
          { title: "【重整族規嚴懲】耗銀 50 兩另聘清廉帳房徹底清查", meta: "耗銀 50 · 100% 追回糧 +22 擔、清譽 +6、聲望 +9", prob: 100, costSilver: 50, action: "evt_hol_steward_clean" }
        ]
      },
      {
        id: "evt_hol_court_impeach", category: "hol", tone: "crisis",
        reqCond: () => (p.officialRank || 0) >= 1,
        title: "風聞彈劾 · 朝堂政敵聯章發難",
        cg: CG_BANNERS.court,
        desc: `木秀於林，風必摧之！嫉妒${state.clanName}崛起的政敵暗中勾結御史，竟以「結交豪強、擴張過速」為由聯章彈劾於你，朝堂上下流言四起，稍有不慎便會折損聲望與政績！`,
        choices: [
          { title: "【據理上疏反駁】憑文才、計謀與朝堂權勢逐條辯駁", meta: `勝算 ${lawProb}% · 免費 · 成功反噬對手政績 +7、聲望 +6；失敗政績 -8、聲望 -7、忌憚 +6`, prob: lawProb, action: "evt_hol_impeach_defend" },
          { title: "【重金疏通清流】花 120 兩託人遞帖請朝中名士作保撤案", meta: "耗銀 120 · 100% 化險為夷 · 忌憚 -4 · 平安落幕", prob: 100, costSilver: 120, action: "evt_hol_impeach_lobby" },
          { title: "【主動自請罰俸】低調上書引咎自謙，以退為進避過鋒芒", meta: "100% 免費 · 聲望 -7、政績 -6，然清譽 +4、忌憚歸穩", prob: 100, action: "evt_hol_impeach_bow" }
        ]
      },
      {
        id: "evt_hol_warlord_tax", category: "hol", tone: "crisis",
        reqCond: () => hasAsset || clanRank >= 2 || state.resources.silver >= 180,
        title: "藩鎮苛捐 · 荒唐「夜明稅」臨門",
        cg: CG_BANNERS.war,
        desc: `五季藩鎮軍費告急，駐軍竟巧立名目向${pref.name}大戶強徵「夜明稅」與「山林氣息錢」，稅吏手持虎符與軍棍登門催繳，滿街商賈苦不堪言！`,
        choices: [
          { title: "【援例據理力爭】以律法功名與藩府書吏周旋豁免", meta: `勝算 ${lawProb}% · 免費 · 成功全額免稅、聲望 +6、清譽 +6；失敗遭報復扣銀且忌憚 +6`, prob: lawProb, action: "evt_hol_tax_argue" },
          { title: "【照章納稅消災】忍痛繳納苛捐（按現銀計，銀少則納糧 12 擔）", meta: `需銀 ${taxAmt} 兩（不足扣糧 12 擔）· 100% 平安打發稅吏，心情 -6`, prob: 100, action: "evt_hol_tax_pay" },
          { title: "【暗聯商會拖延】聯合商賈陽奉陰違拖過徵稅期限", meta: `勝算 ${comProb}% · 免費 · 成功保住家財、商才 +2；失敗被罰銀 55 兩與聲望 -6`, prob: comProb, action: "evt_hol_tax_stall" }
        ]
      },
      {
        id: "evt_hol_lawsuit_crisis", category: "hol", tone: "crisis",
        reqCond: () => hasHome || state.farms.length >= 1,
        title: "公堂爭訟 · 豪強惡人先告狀",
        cg: CG_BANNERS.court,
        desc: `郡中一名橫行鄉里的豪強覬覦你家祖宅旁的一塊肥沃舊地界，竟偽造前朝斷契搶先將${state.clanName}告上縣衙公堂，妄圖趁你勢單力薄強佔祖產！`,
        choices: [
          { title: "【親登公堂對簿】細查偽契破綻當堂揭穿豪強誣告", meta: `勝算 ${lawProb}% · 免費 · 勝訴獲賠銀 +115 兩、聲望 +6、清譽 +8；敗訴賠銀 65 兩、聲望 -6`, prob: lawProb, action: "evt_hol_law_argue" },
          { title: "【花錢和解息訟】出銀 85 兩請地方鄉紳出面調停撤訴", meta: "耗銀 85 · 100% 保住祖地界 · 省心免訟累", prob: 100, costSilver: 85, action: "evt_hol_law_settle" },
          { title: "【忍痛退讓地角】割捨邊角荒地免捲官司消耗精力", meta: "100% 免費 · 平安撤案，然聲望 -7、心情 -7、定力 +5", prob: 100, action: "evt_hol_law_yield" }
        ]
      },
      {
        id: "evt_hol_imperial_levy", category: "hol", tone: "tradeoff",
        reqCond: () => hasRebelPref && (clanRank >= 3 || effOff >= 2 || (p.nobilityRank || 0) >= 1 || state.farms.length >= 1),
        title: "聖旨急徵 · 朝廷討叛籌措軍餉",
        cg: CG_BANNERS.court,
        desc: `天使捧詔而至！朝廷大軍正與割據叛鎮血戰，前線軍糧告急，特下旨令各郡世家大族量力捐輸糧草或軍餉，事成後按功行賞，抗旨推諉者則恐惹天顏不悅。`,
        choices: [
          { title: "【慷慨輸糧助軍】捐出 25 擔存糧支持平叛義師", meta: "需糧草≥25 · 100% 軍功 +7、聲望 +7、清譽 +8、權勢 +6", prob: 100, action: "evt_hol_levy_grain" },
          { title: "【捐銀 120 兩代糧】出資助餉並順道結交押糧軍官", meta: "耗銀 120 · 100% 軍功 +7、政績 +7、聲望 +7", prob: 100, costSilver: 120, action: "evt_hol_levy_silver" },
          { title: "【哭窮呈報災情】上表詳陳遭匪滅門尚未復原懇請寬免", meta: "100% 免費 · 保住全數銀糧，然聲望 -6、朝堂忌憚 +4", prob: 100, action: "evt_hol_levy_plead" }
        ]
      },
      {
        id: "evt_hol_dike_relief", category: "hol", tone: "tradeoff",
        reqCond: () => socialTier >= 2 || effOff >= 1,
        title: "江堤決口 · 賑災銀糧處置公事",
        cg: CG_BANNERS.mansion,
        desc: `連日暴雨衝垮下游江堤，數百畝良田化為澤國。郡衙撥下一批賑災銀糧委託地方清流世家協同發放，然官場慣例多有中飽私囊者，如何抉擇盡在一念之間。`,
        choices: [
          { title: "【親身清廉賑災】親赴堤壩施粥築堤絕不貪墨分文", meta: "耗體力 20 · 100% 清譽 +7、聲望 +7、政績 +7（需自貼粗糧 10 擔，不足則折損體力）", prob: 100, action: "evt_hol_dike_honest" },
          { title: "【暗中截留油水】趁帳目混亂暗扣二成賑款充實私囊", meta: "100% 免費 · 暴得銀兩 +220 兩，然清譽 -7、忌憚 +7、聲望 -6", prob: 100, action: "evt_hol_dike_skim" },
          { title: "【以工代賑統籌】憑商才組織災民修堤換糧兼顧公私", meta: `勝算 ${comProb}% · 免費 · 成功得酬銀 +75 兩、聲望 +6、商才 +2；失敗僅保無過`, prob: comProb, action: "evt_hol_dike_plan" }
        ]
      },
      {
        id: "evt_hol_ally_sos", category: "hol", tone: "tradeoff",
        reqCond: () => socialTier >= 2 && (hasAlliedClan || clanRank >= 3),
        title: "友族急信 · 鄰郡世家遭匪圍困求援",
        cg: CG_BANNERS.war,
        desc: `一隻染血信鴿落入庭院——鄰郡望族突遭叛軍流寇合圍，族中子弟正浴血死守塢堡卻糧盡彈絕，飛書懇請${state.clanName}雪中送炭接濟糧草或出謀解圍！`,
        choices: [
          { title: "【調糧援救友族】急送 20 擔存糧馳援突圍", meta: "需糧草≥20 · 100% 該世家關係 +8、聲望 +7、獲謝銀 +110 兩與清譽 +6", prob: 100, action: "evt_hol_sos_grain" },
          { title: "【飛書獻計解圍】連夜擬定圍魏救趙奇策助其反殺", meta: `勝算 ${witProb}% · 免費 · 成功該世家關係 +8、計謀 +3、聲望 +6；失敗未能奏效`, prob: witProb, action: "evt_hol_sos_wit" },
          { title: "【亂世自顧不暇】回信婉拒，堅守自家塢堡不冒險", meta: "100% 免費 · 銀糧無損，然該世家關係 -8、聲望 -6", prob: 100, action: "evt_hol_sos_refuse" }
        ]
      },
      {
        id: "evt_hol_usurper_letter", category: "hol", tone: "tradeoff",
        reqCond: () => effOff >= 5 || (p.nobilityRank || 0) >= 1 || (state.fief.troops || 0) >= 100 || clanRank >= 5,
        title: "藩王密信 · 欲圖九五拉攏結盟",
        cg: CG_BANNERS.court,
        desc: `深夜心腹密使潛入書房，呈上一封無印火漆密函：擁兵自重的強藩直言「當今天子軟弱難掌社稷，欲取而代之」，重金許諾若${state.clanName}暗中配合，他日裂土封侯！`,
        choices: [
          { title: "【密奏告發謀逆】連夜呈送朝廷御史台揭發藩王野心", meta: "100% 免費 · 政績 +7、聲望 +7、清譽 +8，然與武藩交惡（關係 -8）", prob: 100, action: "evt_hol_usurp_report" },
          { title: "【暗收金銀觀望】不動聲色收下藩王重禮卻暫不立字據", meta: "100% 免費 · 獲密銀 +180 兩、計謀 +2，然忌憚 +7、清譽 -7", prob: 100, action: "evt_hol_usurp_bribe" },
          { title: "【當場焚函明志】燒毀密信稱從未見過，絕不捲入皇位血爭", meta: "100% 免費 · 定力 +7、心情 +6、平安避禍", prob: 100, action: "evt_hol_usurp_burn" }
        ]
      },
      {
        id: "evt_hol_joint_impeach", category: "hol", tone: "tradeoff",
        reqCond: () => effOff >= 1,
        title: "聯名彈劾 · 清流邀約扳倒貪墨權臣",
        cg: CG_BANNERS.court,
        desc: `數名剛直御史掌握了某貪墨權臣剋扣軍餉的鐵證，登門邀約${state.clanName}共同署名聯章彈劾。此役成則名揚天下、大快人心，敗則必遭權臣殘酷反撲！`,
        choices: [
          { title: "【提筆聯署彈劾】挺身與清流合力於金殿揭發貪官", meta: `勝算 ${lawProb}% · 免費 · 成功政績 +7、聲望 +7、清譽 +7；失敗遭反噬聲望 -7、忌憚 +8`, prob: lawProb, action: "evt_hol_joint_join" },
          { title: "【暗通消息賣情】私下派人向權臣通風報信換取封口重金", meta: "100% 免費 · 獲封口銀 +180 兩，然清譽 -7、聲望 -7", prob: 100, action: "evt_hol_joint_leak" },
          { title: "【婉謝保持中立】稱族小力微不便涉險，靜觀朝堂風雲", meta: "100% 免費 · 平安無事 · 定力 +5", prob: 100, action: "evt_hol_joint_stay" }
        ]
      },
      {
        id: "evt_hol_illegitimate_son", category: "hol", tone: "tradeoff",
        reqCond: () => bsIsPlayerOwn || !!bsAdultSon,
        targetNpcId: (bsIsPlayerOwn && bsPastLover && bsPastLover.alive) ? bsPastLover.id : null,
        targetChildId: (!bsIsPlayerOwn && bsAdultSon) ? bsAdultSon.id : null,
        title: "紅塵舊債 · 外室私生子歸宗",
        cg: CG_BANNERS.chamber,
        desc: (() => {
          if (bsIsPlayerOwn && bsPastLover) {
            const statusText = bsPastLover.alive ? "如今孕父外院難養" : "如今故人已逝、外院難養";
            return `暮雨霏霏，一名衣著素淨的舊僕抱著一個粉雕玉琢、生就與你如出一轍雙色異瞳的稚童跪在祖宅門前，哽咽呈上信物——竟是你早年與「${bsPastLover.name}」露水情緣後暗中誕下的私生麟兒！${statusText}，特送來叩問家主是否願認祖歸宗。`;
          }
          const isSibling = bsAdultSon && bsAdultSon.generation === state.generation;
          return `暮色微雨中，族中${isSibling ? "同輩兄弟" : "已成年的"}「${bsAdultSon ? bsAdultSon.name : "子嗣"}」紅著眼眶領回一名生就雙色異瞳的粉雕玉琢稚童跪在宗祠外請罪——原是他先前在外游歷時與心上人暗結珠胎誕下的${isSibling ? "私生幼姪" : "私生幼孫"}，如今外室染病無力撫養，懇請家主網開一面准其認祖歸宗！`;
        })(),
        choices: [
          { title: "【明媒認宗 · 寫入正譜】堂堂正正迎入宗祠寫入族譜培育", meta: "100% 免費 · 立即新增一名異瞳私生子入族（可抓周、讀書、傳位）＋聲望 +6＋心情 +8，然清譽 -4（有正側室時和睦 -6）", prob: 100, action: "evt_hol_bastard_open" },
          { title: "【暫養外院 · 予銀撫育】撥 60 兩妥善安置後再徐圖入譜", meta: "耗銀 60 · 100% 迎入子嗣並免除流言與後宅失和，孕父／子嗣好感提升", prob: 100, costSilver: 60, action: "evt_hol_bastard_quiet" },
          { title: "【恪守門風 · 贈銀斷緣】為護清譽與後宅安寧，婉拒認親", meta: "100% 免費 · 清譽 +5、後宅和睦 +6，不收私生子（孕父／子嗣好感下降）", prob: 100, action: "evt_hol_bastard_refuse" }
        ]
      },
      {
        id: "evt_hol_locust_plague", category: "hol", tone: "crisis",
        reqCond: () => state.farms.length >= 1 && curSeason !== "冬",
        title: "遮天蝗災 · 農莊田禾告急",
        cg: CG_BANNERS.war,
        desc: `烈日當空，北風忽捲來漫天黑雲——成群飛蝗撲向${pref.name}城郊稻田！佃農們敲鑼驅趕卻杯水車薪，若不立即發動人手挖溝焚蝗，本季收成恐將顆粒無收！`,
        choices: [
          { title: "【親率佃農滅蝗】捲起衣袖下田指揮挖溝點火撲殺蝗群", meta: `勝算 ${combatProb}% · 免費 · 成功護住良田獲糧 +20 擔、聲望 +6、清譽 +6；失敗勞累健康 -7、折糧 18 擔`, prob: combatProb, action: "evt_hol_locust_lead" },
          { title: "【重金雇夫捕蝗】花 85 兩僱請城中流民連夜捕蝗炒食", meta: "耗銀 85 · 100% 化解蝗患保住糧倉 · 聲望 +6 · 清譽 +5", prob: 100, costSilver: 85, action: "evt_hol_locust_hire" },
          { title: "【搶收未熟青禾】能保幾成算幾成，免得傷及族人身子", meta: "100% 免費 · 全員平安，然存糧損失 16 擔、心情 -8", prob: 100, action: "evt_hol_locust_cut" }
        ]
      },
      {
        id: "evt_hol_tomb_robber", category: "hol", tone: "crisis",
        reqCond: () => (state.mansion.ancestral_hall || 0) >= 1 || (state.fengshui || 0) >= 1,
        title: "祖墳盜掘風波 · 先靈受驚報官",
        cg: CG_BANNERS.ancestral_tomb,
        desc: `守墓老僕連滾帶爬奔回祖宅稟報：昨夜月黑風高，一夥持洛陽鏟的摸金校尉竟摸上${state.clanName}山麓祖墳欲盜掘陪葬玉器，墓碑外土已被翻動！`,
        choices: [
          { title: "【提兵上山擒賊】親率護院火速包圍山坳生擒盜墓賊", meta: `勝算 ${combatProb}% · 免費 · 成功繳獲贓銀 +125 兩、聲望 +6、武藝 +2；失敗受驚受傷健康 -7、聲望 -6`, prob: combatProb, action: "evt_hol_tomb_fight" },
          { title: "【花銀修墳設哨】出資 80 兩請官府通緝並加固石碑墓室", meta: "耗銀 80 · 100% 安撫先靈 · 聲望 +6 · 清譽 +5", prob: 100, costSilver: 80, action: "evt_hol_tomb_pay" },
          { title: "【低調掩土祭奠】息事寧人悄悄修平墓土免傳壞名聲", meta: "100% 免費 · 避免流血，然心情 -7、聲望 -6", prob: 100, action: "evt_hol_tomb_quiet" }
        ]
      },
      {
        id: "evt_hol_exam_scandal", category: "hol", tone: "tradeoff",
        reqCond: () => (curSeason === "秋" || curMonth === 10) && (p.examRank >= 1 || p.officialRank >= 1),
        title: "科場舞弊案 · 主考徇私風波",
        cg: CG_BANNERS.exam_hall,
        desc: `本屆秋闈放榜後爆出驚天醜聞：某副主考竟收受權貴賄賂，暗中將一名落榜紈絝改為中舉！你恰巧握有當時謄錄試卷的關鍵旁證，正反兩派皆連夜派人登門遊說。`,
        choices: [
          { title: "【鐵面作證雪冤】呈上鐵證揭發科場徇私護住寒門學子", meta: `勝算 ${lawProb}% · 免費 · 成功政績 +7、聲望 +7、清譽 +7；失敗遭考官同黨報復忌憚 +8、聲望 -6`, prob: lawProb, action: "evt_hol_exam_truth" },
          { title: "【收受封口重金】閉口不談此事換取權貴暗中奉上的謝銀", meta: "100% 免費 · 獲封口銀 +210 兩，然清譽 -7、朝堂忌憚 +7、聲望 -7", prob: 100, action: "evt_hol_exam_bribe" },
          { title: "【託病稱不知情】遠離科場是非渦流，專心經營自家門庭", meta: "100% 免費 · 平安抽身 · 定力 +6", prob: 100, action: "evt_hol_exam_silent" }
        ]
      },
      {
        id: "evt_hol_inner_poison", category: "hol", tone: "crisis",
        reqCond: () => spousePool.length >= 2 && (curHarmony < 62 || minSpouseAff < 62),
        title: "後宅暗算 · 晚膳下藥爭寵風波",
        cg: CG_BANNERS.chamber,
        desc: `府中後院忽傳爭執！一名側君暗中買通小廝在另一位寵侍的晚膳裡摻入安神迷藥，意圖使其昏睡失儀、惹家主厭惡，誰知被老僕撞破，正側室頓時鬧得不可開交！`,
        choices: [
          { title: "【明察秋毫整家法】憑計謀查清始末公正訓誡，令眾人心服", meta: `勝算 ${witProb}% · 免費 · 成功後宅和睦 +7、定力 +6、聲望 +9；失敗處斷不公和睦 -7`, prob: witProb, action: "evt_hol_inner_judge" },
          { title: "【備禮各安其心】花 55 兩請郎中調養並各贈錦緞撫慰平息", meta: "耗銀 55 · 100% 化解醋海危機 · 後宅和睦 +7 · 正側室好感 +4", prob: 100, costSilver: 55, action: "evt_hol_inner_soothe" },
          { title: "【煩悶甩袖離去】懶理後宅爭風吃醋，暫宿書房清靜幾日", meta: "100% 免費 · 省心一時，然和睦 -7、心情 -8、正側室好感 -4", prob: 100, action: "evt_hol_inner_ignore" }
        ]
      },
      {
        id: "evt_hol_academy_tour", category: "hol", tone: "blessing",
        reqCond: () => p.stats.lit >= 45 || p.examRank >= 1 || (state.mansion.school || 0) >= 1,
        title: "名儒書院游學 · 鴻儒講經契機",
        cg: CG_BANNERS.academy_courtyard,
        desc: `鄰郡百年名門書院特邀當世大儒開壇講學三日，廣發英雄帖邀約天下士子與世家子弟前來游學切磋，正是打破學業瓶頸、結交當世名流的大好良機！`,
        choices: [
          { title: "【親赴書院問道】攜筆墨親赴講壇研習經史並結識賢才", meta: "100% 免費 · 文才 +3、計謀 +2，並結識一位溫潤書生名士（好感 +7）", prob: 100, action: "evt_hol_acad_self" },
          { title: "【遣子嗣入院旁聽】帶族中幼童少年赴書院開闊眼界（無子則自修）", meta: "100% 免費 · 全體子嗣文才與藝才各 +3（若尚無子嗣則主角文才 +3、藝才 +3）", prob: 100, action: "evt_hol_acad_kids" },
          { title: "【以詩會友奪彩】在書院文會吟詩作賦贏取山長筆墨賞銀", meta: "100% 免費 · 聲望 +6、銀兩 +75 兩、藝才 +2", prob: 100, action: "evt_hol_acad_poem" }
        ]
      },
      {
        id: "evt_hol_horse_foal", category: "hol", tone: "blessing",
        reqCond: () => (state.clanHorsesOwned || 0) >= 1 || !!p.equippedHorse || !!p.horseId,
        title: "良駒踏月歸廄 · 喜添千里小馬駒",
        cg: CG_BANNERS.mansion,
        desc: `府中馬廄竟出了一樁奇聞！前幾日你家或鄰坊兩匹駿馬夜半私奔入山，三日後竟踏著月色雙雙歸來，身後還活蹦亂跳跟著一匹毛色如雪、神駿異常的小千里駒！`,
        choices: [
          { title: "【納入馬廄馴養】若尚未擁有良駒則留作坐騎，已有則售予豪族", meta: "100% 免費 · 獲「照夜玉獅子」良駒 1 匹（若已有良駒則高價售出淨賺 +210 兩！）", prob: 100, action: "evt_hol_foal_keep" },
          { title: "【贈馬結交望族】將雪白寶駒作為厚禮贈予友邦世家換取情誼", meta: "100% 免費 · 隨機友族關係 +8、聲望 +7、清譽 +6", prob: 100, action: "evt_hol_foal_gift" },
          { title: "【編入私兵騎隊】交予演武場教頭馴作軍馬提振私兵氣勢", meta: "100% 免費 · 私兵士氣 +7、武藝 +2、軍功 +6", prob: 100, action: "evt_hol_foal_army" }
        ]
      },
      {
        id: "evt_hol_free_retainer", category: "hol", tone: "blessing",
        reqCond: () => hasHome && socialTier >= 1,
        title: "茶樓知音 · 寒門奇士分文不取拜門",
        cg: CG_BANNERS.court,
        desc: `你在茶樓論及亂世興家之道時，鄰桌一名布衣奇士聽得拍案叫絕，起身長揖道：「久聞家主歷劫不折、仁義素著，在下願拜入貴府充當門客，分文安家銀不取，不知可願收留？」`,
        choices: [
          { title: "【倒履相迎收門客】立即禮聘入府為門客（免 150 兩安家銀！）", meta: "100% 免費 · 立即免費獲忠誠門客 1 名（席滿則自動加開客舍 +1 或贈 120 兩＋典籍）", prob: 100, action: "evt_hol_ret_accept" },
          { title: "【結為布衣至交】不以主僕相稱，引為平輩知己長久往來", meta: "100% 免費 · 結識高才名士（好感 +7）、聲望 +6、文才 +2", prob: 100, action: "evt_hol_ret_friend" },
          { title: "【請教經商兵略】促膝長談一夜盡得對方平生絕學心得", meta: "100% 免費 · 文才 +2、商才 +2、計謀 +2、心情 +7", prob: 100, action: "evt_hol_ret_learn" }
        ]
      },
      {
        id: "evt_hol_ally_rescue", category: "hol", tone: "blessing",
        reqCond: () => socialTier >= 1 || state.npcs.some(n => n.alive && n.met && n.affinity >= 35),
        title: "俠義結金蘭 · 貴人馳車贈糧解困",
        cg: CG_BANNERS.sworn_oath,
        desc: `聽聞${state.clanName}近來歷經風波，一名素來敬重你氣節的豪爽公子竟親自押送兩車新米與雪花紋銀登門相贈，朗聲笑道：「亂世相扶本是男兒本分，這點薄禮權作結交之資！」`,
        choices: [
          { title: "【慨然收禮結金蘭】接下厚意並與對方焚香結拜互為臂助", meta: "100% 免費 · 銀兩 +160、糧草 +30 擔、結識並好感 +7", prob: 100, action: "evt_hol_res_accept" },
          { title: "【僅受半數顯風骨】只收米糧與半數銀錢以示世家清高氣節", meta: "100% 免費 · 銀兩 +85、糧草 +20 擔、聲望 +7、清譽 +8", prob: 100, action: "evt_hol_res_half" },
          { title: "【設席對飲訴衷腸】留宿暖閣把酒言歡深化彼此情誼", meta: "100% 免費 · 結識佳客好感 +7、情意 +8、心情 +9、藝才 +2", prob: 100, action: "evt_hol_res_wine" }
        ]
      },
      {
        id: "evt_hol_bandit_siege", category: "hol", tone: "crisis",
        reqCond: () => hasWall || hasHome,
        title: "流民圍城 · 潰兵夜撲祖宅塢堡",
        cg: CG_BANNERS.war,
        desc: `鄰縣戰敗潰兵裹挾數百流民湧入${pref.name}城外，竟趁著夜色舉火撲向${state.clanName}祖宅塢堡，高喊開門獻出糧銀，門樓火把映紅半邊天！`,
        choices: [
          { title: "【登牆死守擊潰匪軍】親率護院與私兵憑高放箭殺退來敵", meta: `勝算 ${combatProb}% · 免費 · 成功繳獲贓銀 +125 兩、軍功 +7、聲望 +7；失敗負傷健康 -8、失銀 85 兩與糧 15 擔`, prob: combatProb, action: "evt_hol_siege_fight" },
          { title: "【擲銀遣退免動干戈】城頭擲出 95 兩買路銀驅離流民潰兵", meta: "耗銀 95 · 100% 保住宅院與全員安康 · 定力 +5 · 心情 -6", prob: 100, costSilver: 95, action: "evt_hol_siege_ransom" },
          { title: "【退入暗窖保全性命】掩護族眾暫避密室，任由外院倉糧受損", meta: "100% 免費 · 零傷亡，然存糧折損 22 擔、聲望 -7、心情 -7", prob: 100, action: "evt_hol_siege_evac" }
        ]
      },
      {
        id: "evt_hol_plague_outbreak", category: "hol", tone: "crisis",
        reqCond: () => hasHome || socialTier >= 1,
        title: "時疫肆虐 · 施藥濟世風波",
        cg: CG_BANNERS.apothecary_hall,
        desc: `亂世大災之後必有大疫！${pref.name}城中忽起寒熱時疫，藥鋪湯劑一帖難求，街坊人心惶惶。若坐視疫氣蔓延，不僅百姓遭殃，府中下人亦恐受牽連！`,
        choices: [
          { title: "【辨證配藥設棚濟世】憑學識醫理煎煮辟瘟湯分發鄉鄰", meta: `勝算 ${medProb}%（杏林妙手 +15%）· 免費 · 成功聲望 +7、清譽 +7、文才 +2；失敗染疫健康 -8、心情 -7`, prob: medProb, action: "evt_hol_plague_herb" },
          { title: "【重金購藥分發坊鄰】撥銀 90 兩採辦艾草靈藥救治染疫者", meta: "耗銀 90 · 100% 遏止疫病波及府邸 · 聲望 +6 · 清譽 +7 · 健康 +6", prob: 100, costSilver: 90, action: "evt_hol_plague_buy" },
          { title: "【封門薰艾嚴防疫氣】緊閉府門十日謝絕往來保自家平安", meta: "100% 免費 · 健康無損，然心情 -8、聲望 -6、清譽 -5", prob: 100, action: "evt_hol_plague_seal" }
        ]
      },
      {
        id: "evt_hol_imperial_conscript", category: "hol", tone: "crisis",
        reqCond: () => hasRebelPref && ((state.fief.troops || 0) >= 20 || (p.nobilityRank || 0) >= 1),
        title: "聖旨點兵 · 朝廷急徵族兵赴陣",
        cg: CG_BANNERS.court,
        desc: `兵部急檄馳抵${pref.name}！朝廷討伐叛鎮傷亡慘重、亟待補充兵馬，特下旨命各家名門大族點派精壯族兵或出資募勇赴前線效力！`,
        choices: [
          { title: "【點兵赴陣立戰功】親率護院私兵響應王師奔赴前線殺敵", meta: `勝算 ${combatProb}% · 免費 · 成功軍功 +7、聲望 +7、賞銀 +110 兩、忌憚 -6；失敗受傷健康 -7、折兵損望`, prob: combatProb, action: "evt_hol_conscript_send" },
          { title: "【出銀募勇代族應徵】撥銀 110 兩招募精壯壯丁充作官軍", meta: "耗銀 110 · 100% 獲軍功 +7、政績 +7、聲望 +6、忌憚 -8", prob: 100, costSilver: 110, action: "evt_hol_conscript_hire" },
          { title: "【援例上表乞免丁役】稱家族劫後初復人丁單薄懇請豁免", meta: `勝算 ${lawProb}% · 免費 · 成功免役兼得聲望 +8、計謀 +2；失敗遭參抗旨忌憚 +7、聲望 -7、罰銀 60`, prob: lawProb, action: "evt_hol_conscript_exempt" }
        ]
      },
      {
        id: "evt_hol_rival_slander", category: "hol", tone: "tradeoff",
        reqCond: () => socialTier >= 2 || clanRank >= 3,
        title: "敵族挑撥離間 · 暗箭難防風波",
        cg: CG_BANNERS.court,
        desc: `城中忽起惡毒流言，稱${state.clanName}竟暗中假扮盜匪洗劫鄰郡世家商隊！查證之下原是忌妒你家崛起的敵對勢力在背後偽造書信、挑撥你與友族交惡！`,
        choices: [
          { title: "【查筆跡當堂拆穿】蒐羅證據在各族家主面前揭破離間詭計", meta: `勝算 ${witProb}% · 免費 · 成功友族關係 +8、聲望 +7、計謀 +3；失敗未能自清關係 -8、聲望 -6`, prob: witProb, action: "evt_hol_slander_expose" },
          { title: "【備禮設席把酒釋疑】花 85 兩親攜名茶厚禮登門向友族開誠布公", meta: "耗銀 85 · 100% 化解嫌隙 · 友族關係 +8 · 聲望 +6 · 清譽 +6", prob: 100, costSilver: 85, action: "evt_hol_slander_gift" },
          { title: "【將計就計反手挑唆】暗施反間令敵族內訌並迫其賠罪讓利", meta: `勝算 ${witProb}% · 免費 · 成功獲賠銀 +140 兩、計謀 +3、聲望 +6（清譽 -6）；失敗反噬忌憚 +7、聲望 -6`, prob: witProb, action: "evt_hol_slander_counter" }
        ]
      },
      {
        id: "evt_hol_martial_match", category: "hol", tone: "tradeoff",
        reqCond: () => !pureLockedGlobal && !p.pregnancy && (socialTier >= 1 || (p.stats.mar || 0) >= 45),
        title: "擂台比武招親 · 豪門擇婿盛會",
        cg: CG_BANNERS.court,
        desc: `${pref.name}名門在長街搭起十丈紅綢擂台舉辦「比武招親」，各郡豪俊公子紛紛登台角藝，彩頭竟有紋銀百兩與美男才俊青眼，台下人聲鼎沸！`,
        choices: [
          { title: "【登台亮劍奪魁】親身躍上紅綢擂台以武會友力壓群雄", meta: `勝算 ${combatProb}% · 免費 · 成功結識絕色俊彥（好感 +7）＋彩銀 +110 兩＋聲望 +6＋武藝 +2；失敗擦傷健康 -7、武藝 +1`, prob: combatProb, action: "evt_hol_match_fight" },
          { title: "【台下品茗觀戰】從容觀摩各派身手並結交看台名門子弟", meta: "100% 免費 · 零風險結識世家名流（好感 +7）· 藝才 +1 · 心情 +6", prob: 100, action: "evt_hol_match_watch" },
          { title: "【暗盤眼光押彩】細察各家拳腳破綻順勢下注勝負贏取彩金", meta: `勝算 ${witProb}% · 免費 · 成功淨賺彩銀 +135 兩、計謀 +2；失敗輸銀 50 兩、清譽 -4`, prob: witProb, action: "evt_hol_match_bet" }
        ]
      },
      {
        id: "evt_hol_rebel_spy", category: "hol", tone: "crisis",
        reqCond: () => (p.nobilityRank || 0) >= 1 || (state.fief.troops || 0) >= 20,
        title: "神秘暗探查兵 · 朝廷密察封地私兵",
        cg: CG_BANNERS.court,
        desc: `護院急報：近幾日有數名口音陌生的神秘客商在${state.clanName}塢堡與封地校場外徘徊窺探，疑似朝廷或敵對藩鎮派來密查我族私兵虛實的細作！`,
        choices: [
          { title: "【開門設宴呈清冊】坦蕩邀入大堂驗看合法民團名冊以消猜忌", meta: `勝算 ${witProb}% · 免費 · 成功忌憚 -7、政績 +7、聲望 +6；失敗遭挑刺忌憚 +7、聲望 -7`, prob: witProb, action: "evt_hol_spy_entertain" },
          { title: "【暗贈茶敬封口】派心腹密塞 100 兩紋銀請探子美言回報", meta: "耗銀 100 · 100% 平安平息猜忌（忌憚 -6），然清譽 -6", prob: 100, costSilver: 100, action: "evt_hol_spy_bribe" },
          { title: "【擒拿細作繳腰牌】暗中扣押探子逼問幕後主使並驅出境", meta: `勝算 ${combatProb}% · 免費 · 成功計謀 +3、獲線索或贓銀 +100 兩（忌憚微增 +4）；失敗走脫招怨忌憚 +7、健康 -8`, prob: combatProb, action: "evt_hol_spy_expel" }
        ]
      },
      {
        id: "evt_hol_clan_poetry", category: "hol", tone: "blessing",
        reqCond: () => curSeason === "春" && (socialTier >= 2 || p.examRank >= 2),
        title: "名門曲水流觴 · 江南文會雅集",
        cg: CG_BANNERS.court,
        desc: `春風和煦，數家清流望族聯名發來燙金請柬，邀你赴城郊蘭亭參加「曲水流觴」文會詩社，不僅匯聚當世才俊名士，亦容各家攜子弟隨席切磋！`,
        choices: [
          { title: "【七步成詩驚四座】執毫賦詩力壓滿席贏盡清流美譽", meta: "100% 免費 · 聲望 +7、文才 +3、藝才 +2，並結識書卷名士（好感 +7）", prob: 100, action: "evt_hol_poetry_shine" },
          { title: "【攜族中子嗣赴宴】帶領後輩見識名士風采開拓眼界", meta: "100% 免費 · 全體在世子嗣文才 +3、藝才 +3、魅力 +3（無子則主角魅力 +3、心情 +8）", prob: 100, action: "evt_hol_poetry_kids" },
          { title: "【藉詩會暗聯商盟】與同席家主把盞暢談順勢拓展世家交情", meta: "100% 免費 · 隨機友族關係 +8、獲潤筆禮銀 +85 兩、情意 +7", prob: 100, action: "evt_hol_poetry_network" }
        ]
      },
      {
        id: "evt_hol_gamble_rescue", category: "hol", tone: "blessing",
        reqCond: () => state.resources.silver >= 60 || socialTier >= 1,
        title: "義釋賭債名士 · 落魄公子感恩報效",
        cg: CG_BANNERS.mansion,
        desc: `行經長街賭坊外，見一名氣度不凡的俊雅公子被數名打手團團圍住逼債，神情狼狽卻仍傲骨錚錚——原是遭莊家設局欠下賭債無法脫身，見你經過不禁投來求助目光。`,
        choices: [
          { title: "【仗義代償解困】出銀 75 兩替其贖回借據並以禮相待", meta: "耗銀 75 · 100% 結識高才名士（好感 +7）、聲望 +7、清譽 +7、其所屬世家關係 +8", prob: 100, costSilver: 75, action: "evt_hol_grescue_pay" },
          { title: "【當場拆穿老千局】憑眼力與智計戳破賭坊灌鉛骰子震懾眾人", meta: `勝算 ${witProb}% · 免費 · 成功免費救人（好感 +7）＋罰賠銀 +70 兩＋聲望 +7＋計謀 +3；失敗略起衝突健康 -6，仍結緣 +12`, prob: witProb, action: "evt_hol_grescue_wit" },
          { title: "【贈言勸誡歸正途】出面說和寬限還期並勸其戒賭發奮", meta: "100% 免費 · 清譽 +8、聲望 +6、心情 +7、幸運 +2", prob: 100, action: "evt_hol_grescue_advice" }
        ]
      },
      {
        id: "evt_hol_shop_bidding", category: "hol", tone: "tradeoff",
        reqCond: () => state.shops.length >= 1 || (socialTier >= 1 && state.resources.silver >= 180),
        title: "黃金旺鋪競標 · 群族角逐鬧市",
        cg: CG_BANNERS.mansion,
        desc: `${pref.name}最繁華的十字街口騰出一間臨街旺鋪，衙門公開張榜競標，城中數家世家商號皆遣掌櫃前來叫價角逐，籌碼節節攀升！`,
        choices: [
          { title: "【砸銀奪標搶商機】出銀 130 兩力壓群族搶下旺鋪經營權", meta: "耗銀 130 · 100% 既有商鋪免費升一級（若尚無商鋪則轉租淨收 +190 兩）· 聲望 +7 · 商才 +2", prob: 100, costSilver: 130, action: "evt_hol_bid_win" },
          { title: "【佯攻抬價坑敵族】故作勢在必得誘使敵對商閥高位接盤", meta: `勝算 ${comProb}% · 免費 · 成功賺取退讓費 +125 兩、計謀 +3、聲望 +6；失敗弄巧成拙聲望 -6、心情 -8`, prob: comProb, action: "evt_hol_bid_bluff" },
          { title: "【順水做情讓友族】主動退出競標把旺鋪讓予友邦世家承租", meta: "100% 免費 · 友族關係 +8、聲望 +6、獲謝禮 +55 兩", prob: 100, action: "evt_hol_bid_ally" }
        ]
      },
      {
        id: "evt_hol_expose_villain", category: "hol", tone: "tradeoff",
        title: "長街惡少橫行 · 揭發作奸犯科案",
        cg: CG_BANNERS.court,
        desc: `漫步${pref.name}市集時，你親眼撞見某豪族紈絝少爺縱僕毆打菜農、強搶商販貨物，更有知情茶客悄悄塞來此人平日魚肉鄉里的罪證字條！`,
        choices: [
          { title: "【具狀揭發為民除害】親赴郡衙實名舉報惡少作奸犯科罪行", meta: `勝算 ${lawProb}% · 免費 · 成功聲望 +7、清譽 +7、政績 +7、賞銀 +85 兩；失敗遭豪門反撲聲望 -7、忌憚 +6`, prob: lawProb, action: "evt_hol_villain_report" },
          { title: "【密遞罪證索封口銀】暗中派人持證找其族長私下了結", meta: `勝算 ${witProb}% · 免費 · 成功獲封口銀 +190 兩、計謀 +2（清譽 -7）；失敗招怨清譽 -7、忌憚 +7、聲望 -7`, prob: witProb, action: "evt_hol_villain_blackmail" },
          { title: "【多一事不如少一事】不動聲色悄然離去免惹豪門禍端", meta: "100% 免費 · 平安無事 · 定力 +5，然清譽微降 -3", prob: 100, action: "evt_hol_villain_skip" }
        ]
      },
      {
        id: "evt_hol_clan_purge", category: "hol", tone: "crisis",
        reqCond: () => effOff >= 2 || socialTier >= 2,
        title: "權門抄家變故 · 故舊託孤求庇",
        cg: CG_BANNERS.court,
        desc: `京城急報傳來：某位曾與你家有數面之緣的世家重臣遭聖上震怒下旨滿門抄斬！其倖存家僕趁夜叩開後門，哀求暫借偏院藏身並懇請家主替其申冤求赦！`,
        choices: [
          { title: "【冒險庇護上疏求赦】暗中收留並聯絡清流具表替其無辜旁支請赦", meta: `勝算 ${lawProb}% · 免費 · 成功聲望 +7、清譽 +7、謝銀 +135 兩並結識忠義名士（好感 +7）；失敗遭牽連忌憚 +7、聲望 -6、罰銀 70`, prob: lawProb, action: "evt_hol_purge_shelter" },
          { title: "【匿名贈銀助其南渡】塞予 95 兩盤纏助其換裝連夜出城遠遁", meta: "耗銀 95 · 100% 無牽連之憂 · 聲望 +6 · 清譽 +7 · 幸運 +2", prob: 100, costSilver: 95, action: "evt_hol_purge_fund" },
          { title: "【焚信劃界明哲保身】即刻燒毀舊日往來書札謝絕入門以免滅門之禍", meta: "100% 免費 · 朝堂忌憚 -8、定力 +6，然清譽 -8、心情 -7", prob: 100, action: "evt_hol_purge_cut" }
        ]
      },
      {
        id: "evt_hol_royal_decree_match", category: "hol", tone: "tradeoff",
        reqCond: () => socialTier >= 3 || !!state.isRoyalKin,
        title: "御前賜婚懿旨 · 皇親攀結風雲",
        cg: CG_BANNERS.court,
        desc: `宮中內侍宣讀口諭：洛京宗室有意與近年聲名鵲起的${state.clanName}結為秦晉世交，欲賜下宗室旁支儀仗聯誼。應承則須耗銀備厚禮，推辭則恐拂逆天顏！`,
        choices: [
          { title: "【備禮接旨結宗室】奉上 100 兩厚禮與洛京宗室深締盟好", meta: "耗銀 100 · 100% 洛京宗室關係 +8、聲望 +7、政績 +7、忌憚 -7", prob: 100, costSilver: 100, action: "evt_hol_rmatch_accept" },
          { title: "【婉詞辭謝保自主】以「先靈未安、專志興家」為由巧妙回絕", meta: `勝算 ${chaProb}% · 免費 · 成功得體周全聲望 +6、清譽 +8、魅力 +2；失敗惹宗室不悅關係 -8、忌憚 +8、聲望 -6`, prob: chaProb, action: "evt_hol_rmatch_tact" },
          { title: "【以詩畫玉匣轉結文交】改贈名家書畫化賜婚為清雅世交", meta: "100% 免費 · 洛京宗室關係 +7、聲望 +9、藝才 +2、心情 +6", prob: 100, action: "evt_hol_rmatch_gift" }
        ]
      },
      {
        id: "evt_hol_treasury_audit", category: "hol", tone: "crisis",
        reqCond: () => effOff >= 1 || state.shops.length >= 1 || (state.clanTreasury || 0) >= 200,
        title: "欽差巡按查帳 · 府庫稅冊核驗",
        cg: CG_BANNERS.court,
        desc: `朝廷欽差御史突襲巡按${pref.name}，手持金牌查核各大世家與官員的稅賦帳冊！若被查出帳目紕漏或隱匿田產，輕則重罰補稅，重則參劾貪墨！`,
        choices: [
          { title: "【敞開實帳任憑核查】自信帳目清白，請欽差逐頁核對田契商冊", meta: `勝算 ${comProb}% · 免費 · 成功清廉獲讚聲望 +7、清譽 +7、政績 +7、忌憚 -8；失敗核出疏漏罰銀 80 兩、忌憚 +8、聲望 -7`, prob: comProb, action: "evt_hol_audit_open" },
          { title: "【連夜延帳房平冊款待】花 90 兩請老帳房核平細節並禮敬隨員", meta: "耗銀 90 · 100% 順利過關 · 聲望 +9 · 忌憚 -5", prob: 100, costSilver: 90, action: "evt_hol_audit_feast" },
          { title: "【託病拖延暗毀舊冊】試圖趁夜偷換有瑕疵的舊年商稅流水帳", meta: `勝算 ${witProb}% · 免費 · 成功瞞天過海計謀 +2（清譽 -4）；失敗當場敗露罰銀 100 兩、忌憚 +7、清譽 -7`, prob: witProb, action: "evt_hol_audit_delay" }
        ]
      },
      {
        id: "evt_hol_caravan_ambush", category: "hol", tone: "crisis",
        reqCond: () => state.shops.length >= 1 || (state.caravansCompleted || 0) >= 1,
        title: "官道商隊遇伏 · 族中貨車告急",
        cg: CG_BANNERS.war,
        desc: `氣喘吁吁的夥計騎著快馬奔回報信：咱家行經山谷官道的商隊突遭蒙面匪徒截道劫貨，對方竟扯下了咱家的商隊隊旗，夥計與貨車眼看就要落入賊手！`,
        choices: [
          { title: "【急調護院馳援反殺】親自領人抄小路奇襲山谷奪回商貨", meta: `勝算 ${combatProb}% · 免費 · 成功奪貨兼繳贓銀 +135 兩、聲望 +6、武藝 +2（並追出線索）；失敗負傷健康 -7、失銀 80 兩`, prob: combatProb, action: "evt_hol_caravan_charge" },
          { title: "【急籌買路銀贖貨】派人攜 85 兩過山銀火速贖回人車貨箱", meta: "耗銀 85 · 100% 人貨雙全保住商譽 · 聲望 +8 · 商才 +1", prob: 100, costSilver: 85, action: "evt_hol_caravan_ransom" },
          { title: "【傳令棄車保人撤退】留得青山在，先令夥計棄貨逃生回城", meta: "100% 免費 · 全員平安無傷，然貨損折銀 75 兩與糧 12 擔、心情 -8", prob: 100, action: "evt_hol_caravan_abandon" }
        ]
      },
      {
        id: "evt_hol_west_caravan", category: "hol", tone: "blessing",
        reqCond: () => socialTier >= 1 && (state.shops.length >= 1 || state.resources.silver >= 160),
        title: "西域胡商求協 · 奇貨通商奇遇",
        cg: CG_BANNERS.mansion,
        desc: `一支滿載香料明玉的西域大商隊停駐${pref.name}客棧，胡商首領因不諳中原商律久久談不妥買賣，久聞${state.clanName}家主才智過人，特備禮登門求助說合！`,
        choices: [
          { title: "【居間說合促成巨單】憑商才與口才替胡商議定兩全合約", meta: `勝算 ${comProb}% · 免費 · 成功獲豐厚佣銀 +160 兩、商才 +3、聲望 +6；未盡全功仍得茶敬 +45 兩、商才 +1`, prob: comProb, action: "evt_hol_west_broker" },
          { title: "【七十兩淘購西域奇珍】趁胡商急於脫手，花 70 兩低價買下壓箱秘寶", meta: "耗銀 70 · 100% 隨機獲未收藏紅塵秘器 1 件（已滿則獲麒麟送子湯＋金瘡玉露膏）· 聲望 +6", prob: 100, costSilver: 70, action: "evt_hol_west_buy" },
          { title: "【贈輿圖結異域善緣】免費繪贈官道水陸圖助其一路平安", meta: "100% 免費 · 聲望 +6、清譽 +8、幸運 +2、情意 +7", prob: 100, action: "evt_hol_west_guide" }
        ]
      },
      {
        id: "evt_hol_people_revolt", category: "hol", tone: "blessing",
        reqCond: () => state.prefectures.some(pr => !pr.pacified) && (socialTier >= 1 || state.date.year >= 2),
        title: "義民起義逐寇 · 郡城光復獻捷",
        cg: CG_BANNERS.war,
        desc: `鄰近州縣百姓久苦叛軍橫徵暴斂，昨夜竟萬眾齊心揭竿而起，裡應外合將盤踞城頭的流寇殺得大敗而逃！捷報傳遍街巷，各方義士與豪傑紛紛歡慶！`,
        choices: [
          { title: "【領兵助剿清殘匪】率護院協助義民追擊潰寇擴大戰果", meta: "100% 免費 · 軍功 +7、聲望 +7、賞銀 +95 兩、私兵士氣 +7", prob: 100, action: "evt_hol_revolt_join" },
          { title: "【設棚安民復市集】協助鄉民修葺街市並分發茶水安定人心", meta: "100% 免費 · 聲望 +7、清譽 +7、政績 +6、心情 +7", prob: 100, action: "evt_hol_revolt_comfort" },
          { title: "【結納義軍奇才俊彥】設席款待參與光復城池的豪俠與書生", meta: "100% 免費 · 結識未識豪傑名士（好感 +7）、聲望 +6、魅力 +2", prob: 100, action: "evt_hol_revolt_recruit" }
        ]
      },
      {
        id: "evt_hol_banned_books", category: "hol", tone: "crisis",
        reqCond: () => (state.mansion.library || 0) >= 1 || (state.mansion.school || 0) >= 1,
        title: "書齋曝書驚變 · 夾藏禁書風波",
        cg: CG_BANNERS.court,
        desc: `秋高氣爽，府中僕役在院內晾曬舊書齋藏書時，竟從先朝舊箱底抖落數冊朝廷明令查禁的兵讖奇書！偏巧牆外有鄰坊探頭張望，若傳入御史耳中恐成大禍！`,
        choices: [
          { title: "【連夜密焚嚴封口】趁夜悄悄焚毀禁書並敲打知情僕役", meta: `勝算 ${witProb}% · 免費 · 成功化險為夷計謀 +3、定力 +5；失敗煙味走風遭議忌憚 +8、清譽 -6`, prob: witProb, action: "evt_hol_books_burn" },
          { title: "【坦蕩上繳郡衙表忠】主動將舊箱禁書封送官府以示清白", meta: "100% 免費 · 朝堂忌憚 -7、清譽 +7、聲望 +6，唯心痛藏書心情 -6", prob: 100, action: "evt_hol_books_turnin" },
          { title: "【暗藏密室研讀奇策】冒險留存抄錄其兵略奇謀再毀原冊", meta: `勝算 ${witProb}% · 免費 · 成功文才 +3、計謀 +3（忌憚微增 +5）；失敗官差搜查罰銀 90 兩、忌憚 +7、聲望 -6`, prob: witProb, action: "evt_hol_books_hide" }
        ]
      },
      {
        id: "evt_hol_drought_well", category: "hol", tone: "crisis",
        reqCond: () => state.farms.length >= 1 && (curSeason === "夏" || curSeason === "秋"),
        title: "千里赤地旱災 · 鑿井引水抗旱",
        cg: CG_BANNERS.war,
        desc: `入夏兩月滴雨未降，${pref.name}城郊稻田龜裂成紋、溪澗見底！佃農望天長嘆，若不立即鑿井引水或籌資抗旱，秋收恐將大幅減產！`,
        choices: [
          { title: "【親率佃農連夜鑿井】捲袖下田領眾深掘水井引泉灌禾", meta: `勝算 ${combatProb}% · 免費 · 成功搶救新糧 +20 擔、聲望 +6、清譽 +8；失敗中暑健康 -7、折糧 18 擔`, prob: combatProb, action: "evt_hol_drought_dig" },
          { title: "【撥銀購水車賑旱戶】出資 95 兩購置翻車水具並賑濟佃農", meta: "耗銀 95 · 100% 保住農莊收成 · 聲望 +6 · 清譽 +7 · 政績 +5", prob: 100, costSilver: 95, action: "evt_hol_drought_fund" },
          { title: "【縮衣節食緊守倉糧】省減府邸開銷靜待天降甘霖", meta: "100% 免費 · 身體無恙，然存糧折損 15 擔、心情 -7、聲望 -6", prob: 100, action: "evt_hol_drought_ration" }
        ]
      },
      {
        id: "evt_hol_bank_run", category: "hol", tone: "crisis",
        reqCond: () => state.shops.length >= 1 || (state.clanTreasury || 0) >= 250 || !!state.bankLoan,
        title: "錢莊擠兌風潮 · 借貸催債危機",
        cg: CG_BANNERS.mansion,
        desc: `市井突傳某大錢莊捲款潛逃，整條長街瞬間爆發擠兌恐慌！各家商號往來票據一時難兌，連你家合作的商夥與債主也慌忙湧上門來催討現銀！`,
        choices: [
          { title: "【亮銀現兌穩定商信】當街搬出雪花現銀從容兌付並低收恐慌票據", meta: `勝算 ${comProb}% · 免費 · 成功商譽大振聲望 +7、套利淨賺 +115 兩、商才 +3；失敗周轉吃虧折銀 95 兩、聲望 -6`, prob: comProb, action: "evt_hol_bank_stabilize" },
          { title: "【出銀百兩聯商平市】撥銀 100 兩與各大世家商會聯手墊資止慌", meta: "耗銀 100 · 100% 平息風潮 · 聲望 +6 · 清譽 +8 · 友族關係 +8", prob: 100, costSilver: 100, action: "evt_hol_bank_inject" },
          { title: "【緊閉帳房靜觀其變】暫停票據往來免受波及，認賠小額呆帳", meta: "100% 免費 · 避過大劫，然認賠壞帳 50 兩、聲望 -7", prob: 100, action: "evt_hol_bank_freeze" }
        ]
      },
      {
        id: "evt_hol_guqin_ghost", category: "hol", tone: "tradeoff",
        reqCond: () => hasHome && ((state.clanAntiques || []).length >= 1 || (state.servants || 0) >= 1),
        title: "藏寶閣古琴夜鳴 · 府中異響驚魂",
        cg: CG_BANNERS.chamber,
        desc: `近日連著三夜三更時分，府中偏室珍藏的一口前朝古琴竟無風自鳴，發出幽幽清響！僕役們嚇得面如土色，紛紛私語說是屋宅鬧鬼，人心浮動！`,
        choices: [
          { title: "【秉燭夜探查明真相】親自帶劍夜守藏寶室細查琴箱玄機", meta: `勝算 ${witProb}% · 免費 · 成功於琴腹暗格尋獲前朝藏銀 +120 兩、藝才 +3、聲望 +6；失敗受涼受驚健康 -8、心情 -7`, prob: witProb, action: "evt_hol_guqin_inspect" },
          { title: "【請道士安宅兼修琴】花 65 兩延請遊方道士誦經定心並重整琴弦", meta: "耗銀 65 · 100% 闔府心安 · 後宅和睦 +7 · 聲望 +6 · 幸運 +2", prob: 100, costSilver: 65, action: "evt_hol_guqin_daoist" },
          { title: "【轉售古玩商省麻煩】乾脆將古琴脫手賣予好奇的西域骨董商", meta: "100% 免費 · 立即套現 +95 兩、心情 +4，然清流嘆惋聲望 -6", prob: 100, action: "evt_hol_guqin_sell" }
        ]
      },
      {
        id: "evt_hol_salt_cartel", category: "hol", tone: "tradeoff",
        reqCond: () => state.shops.length >= 1 || (state.clanMines || []).length >= 1 || socialTier >= 2,
        title: "私鹽黑市火併 · 鹽梟拉攏入夥",
        cg: CG_BANNERS.war,
        desc: `城郊碼頭昨夜兩幫私鹽梟火併死傷狼藉，勝出的一方竟派心腹密訪${state.clanName}，願以極低暗盤價分出一成私鹽渠道，換取你家商號與車馬庇護！`,
        choices: [
          { title: "【密報鹽運使立大功】將鹽梟貨棧暗址呈報官府清剿私鹽", meta: `勝算 ${lawProb}% · 免費 · 成功獲賞銀 +110 兩、政績 +7、聲望 +7、清譽 +7；失敗遭鹽梟報復健康 -7、聲望 -6`, prob: lawProb, action: "evt_hol_salt_report" },
          { title: "【暗股分利走私暴賺】趁亂暗中吃下一批無本私鹽轉賣鄰郡", meta: `勝算 ${comProb}% · 免費 · 成功暴賺 +230 兩、商才 +2（清譽 -7、忌憚 +8）；失敗遭巡檢人贓俱獲罰銀 90 兩、忌憚 +7、清譽 -7`, prob: comProb, action: "evt_hol_salt_deal" },
          { title: "【嚴詞拒見恪守商規】當場逐客絕不沾染殺頭私鹽勾當", meta: "100% 免費 · 清譽 +6、定力 +6、聲望 +8", prob: 100, action: "evt_hol_salt_refuse" }
        ]
      },
      {
        id: "evt_hol_broken_betrothal", category: "hol", tone: "tradeoff",
        reqCond: () => p.age <= 28 && (state.generation || 1) === 1 && clanRank <= 2 && spousePool.length === 0,
        title: "勢利舊門退婚 · 莫欺少年窮風波",
        cg: CG_BANNERS.mansion,
        desc: `一名勢利眼的前朝舊親突攜管家登門，趾高氣揚地掏出昔年父輩戲言的口頭庚帖，當著街坊面高聲宣稱「貴族既已家道中落，這門娃娃親就此作罷」，言語極盡輕慢！`,
        choices: [
          { title: "【冷笑接書立志雪恥】接過退婚書朗聲立誓「三十年河東、莫欺少年窮」", meta: "100% 免費 · 定力 +7、聲望 +6、文才 +2、武藝 +2、清譽 +6（怒意心情 -4）", prob: 100, action: "evt_hol_betroth_vow" },
          { title: "【援引禮律索賠顏面】當場據理力爭逼其奉上毀約賠禮銀兩", meta: `勝算 ${lawProb}% · 免費 · 成功逼出賠銀 +145 兩、聲望 +6、計謀 +2；失敗反遭譏諷聲望 -7、心情 -7`, prob: lawProb, action: "evt_hol_betroth_sue" },
          { title: "【從容大度退還信物】含笑拱手祝其前程似錦，氣度折服滿街看客", meta: `勝算 ${chaProb}% · 免費 · 成功聲望 +7、清譽 +7，並引來仰慕你的世家俊彥結交（好感 +7）；未果仍得聲望 +9`, prob: chaProb, action: "evt_hol_betroth_grace" }
        ]
      },
      {
        id: "evt_hol_exiled_minister", category: "hol", tone: "blessing",
        reqCond: () => socialTier >= 1 || p.examRank >= 1,
        title: "貶謫名臣過境 · 驛站雪中送炭",
        cg: CG_BANNERS.court,
        desc: `昔日剛直敢言的一代清流名臣因觸怒權奸被判流放二千里，囚車恰巧途經${pref.name}城外長亭，昔日門生故吏皆避之唯恐不及，唯見其立於寒風中傲骨凜然。`,
        choices: [
          { title: "【贈銀棉衣雪中送炭】備銀 65 兩與厚裘赴驛站送行結為忘年交", meta: "耗銀 65 · 100% 結識清流重臣（好感 +7）、聲望 +7、清譽 +7、政績 +7", prob: 100, costSilver: 65, action: "evt_hol_exile_gift" },
          { title: "【長亭對酌請教治策】提一壺熱酒促膝長談盡得朝堂興衰心法", meta: "100% 免費 · 文才 +3、計謀 +3、聲望 +6、心情 +7", prob: 100, action: "evt_hol_exile_talk" },
          { title: "【暗託車行護送沿途】請相熟商隊暗中照拂免其一路受衙役折辱", meta: "100% 免費 · 聲望 +6、清譽 +7、幸運 +2、情意 +7", prob: 100, action: "evt_hol_exile_guide" }
        ]
      },
      {
        id: "evt_hol_hermit_plaque", category: "hol", tone: "blessing",
        reqCond: () => hasHome || p.stats.lit >= 48,
        title: "隱世鴻儒贈匾 · 耕讀傳家奇緣",
        cg: CG_BANNERS.court,
        desc: `一位白髮仙姿的隱世大儒路過${state.clanName}門庭，見你眉目不凡、歷劫猶存世家風骨，撫鬚讚道：「此子氣度乃名門之後，理應耕讀傳家金榜題名，或從軍報國功蔭子孫！」`,
        choices: [
          { title: "【恭請留居指點舉業】延入書齋請教三日文章經義與策論秘訣", meta: "100% 免費 · 文才 +3、藝才 +2、聲望 +6、心情 +7", prob: 100, action: "evt_hol_hermit_study" },
          { title: "【虛心討教兵略陣圖】請大儒講授前朝平叛陣法與守堡之道", meta: "100% 免費 · 武藝 +3、軍功 +7、聲望 +6、私兵士氣 +8", prob: 100, action: "evt_hol_hermit_martial" },
          { title: "【敬領耕讀傳家墨寶】將大儒親題匾額高懸宗祠庇蔭族中後輩", meta: "100% 免費 · 聲望 +7、清譽 +7，全體子嗣文才 +3、計謀 +3（無子則幸運 +2、情意 +8）", prob: 100, action: "evt_hol_hermit_blessing" }
        ]
      },
      {
        id: "evt_hol_bumper_edict", category: "hol", tone: "blessing",
        reqCond: () => hasHome && clanRank >= 2,
        title: "瑞兆減賦 · 官府嘉獎興復遺族",
        cg: CG_BANNERS.court,
        desc: `${pref.name}官府巡查地方戶籍，嘉許${state.clanName}於五季烽火中修繕殘宅、安撫鄉里之功，特頒下「減免歲賦並賜官倉新米」的嘉獎榜文，街頭百姓交口稱讚！`,
        choices: [
          { title: "【領受免賦賞銀】實打實收下官府免稅銀兩與獎勵新米", meta: "100% 免費 · 銀兩 +150、糧草 +25 擔、聲望 +6", prob: 100, action: "evt_hol_edict_take" },
          { title: "【請賜宗祠匾額】將賞銀折為官府親題「義門遺風」金匾", meta: "100% 免費 · 聲望 +8、清譽 +7、心情 +8", prob: 100, action: "evt_hol_edict_plaque" },
          { title: "【轉贈鄉鄰孤寡】把所賜官米分發給城中貧苦百姓積福", meta: "100% 免費 · 聲望 +7、清譽 +7、幸運 +3", prob: 100, action: "evt_hol_edict_share" }
        ]
      },
      {
        id: "evt_hol_branch_dispute", category: "hol", tone: "crisis",
        reqCond: () => (hasHome && hasHall && clanRank >= 2) && (curHarmony < 74 || curComposure < 65 || curCleanRep < 55),
        title: "旁支分家風波 · 遠親登門爭祖產",
        cg: CG_BANNERS.mansion,
        desc: `聞知${state.clanName}如今門庭漸興，幾名當年避禍未曾露面的遠房旁支族親忽攜舊族譜登門，聲稱祖宅舊田亦有他們一份，吵嚷著要在宗祠分家產，引來坊鄰圍觀！`,
        choices: [
          { title: "【憑宗法族譜當堂折服】出示重立門庭契據與先祖遺訓嚴詞駁斥", meta: `勝算 ${lawProb}% · 免費 · 成功立威震懾聲望 +7、定力 +8、清譽 +8；失敗遭糾纏聲望 -7、心情 -7`, prob: lawProb, action: "evt_hol_br_law" },
          { title: "【酌給安家銀劃清界線】撥銀 90 兩立下永不干預宗產的族約送走遠親", meta: "耗銀 90 · 100% 永絕後患 · 聲望 +6、清譽 +6、和睦 +8", prob: 100, costSilver: 90, action: "evt_hol_br_settle" },
          { title: "【暫讓外院息事寧人】怕家醜外揚只得默許旁支暫居外院領月例", meta: "100% 免費 · 暫平爭端，然聲望 -6、銀兩 -55、心情 -7", prob: 100, action: "evt_hol_br_yield" }
        ]
      },
      {
        id: "evt_hol_guild_blockade", category: "hol", tone: "crisis",
        reqCond: () => state.shops.length >= 1,
        title: "商幫聯手封殺 · 進貨渠路驟斷",
        cg: CG_BANNERS.court,
        desc: `本地幾家舊商幫眼紅${state.clanName}商路坐大，竟暗中串聯行會卡斷貨源並壓低收購價，揚言若不交出三成商利便讓你的商號斷貨歇業！`,
        choices: [
          { title: "【另闢跨郡直採破壟斷】憑商才智謀繞過本地行會直連產地商隊", meta: `勝算 ${comProb}% · 免費 · 成功大破封殺！銀兩 +145、商才 +3、聲望 +7；失敗貨損折銀 -75、心情 -8`, prob: comProb, action: "evt_hol_gld_break" },
          { title: "【重金宴請行會大老和解】耗銀 95 兩設席分潤，換取商幫解禁並入會", meta: "耗銀 95 · 100% 重開貨源 · 商才 +2、聲望 +6、友族關係 +8", prob: 100, costSilver: 95, action: "evt_hol_gld_bribe" },
          { title: "【暫縮門面靜候風頭過】先減半出貨保住本錢，待來月再圖反擊", meta: "100% 免費 · 折損周轉銀 -60、聲望 -6，定力 +5", prob: 100, action: "evt_hol_gld_cut" }
        ]
      },
      {
        id: "evt_hol_servant_betray", category: "hol", tone: "crisis",
        reqCond: () => ((state.servants || 0) >= 1 || state.shops.length >= 1) && (curHarmony < 74 || (p.stats.sch || 0) < 60),
        title: "內鬼盜賣秘帳 · 敵族暗探滲宅",
        cg: CG_BANNERS.mansion,
        desc: `深夜清查書房時，發現一名貼身管事僕役竟將府中商路密帳抄錄下來，企圖高價賣予敵對世家，若不即時處置，家族機密將盡落敵手！`,
        choices: [
          { title: "【將計就計換假帳反釣大魚】暗換假帳誘使敵族上鉤反蝕一把", meta: `勝算 ${witProb}% · 免費 · 成功反賺賠損 +135 兩、計謀 +3、聲望 +6；識破反遭洩密失銀 -80、聲望 -6`, prob: witProb, action: "evt_hol_srv_trap" },
          { title: "【嚴刑送官整肅家法】撥銀 65 兩打點捕快收押內鬼並重查全府底細", meta: "耗銀 65 · 100% 杜絕內患 · 聲望 +6、定力 +8、和睦 +6", prob: 100, costSilver: 65, action: "evt_hol_srv_purge" },
          { title: "【暗中逐出不張揚家醜】悄悄奪回帳冊將其驅離郡城免惹笑柄", meta: "100% 免費 · 零銀耗，然餘黨難清聲望 -6、清譽 -5、心情 -8", prob: 100, action: "evt_hol_srv_hush" }
        ]
      },
      {
        id: "evt_hol_canal_toll", category: "hol", tone: "tradeoff",
        reqCond: () => state.shops.length >= 1 || (state.caravansCompleted || 0) >= 1 || (state.canalFleetsDone || 0) >= 1,
        title: "漕運關津遇阻 · 稅吏刁難貨船",
        cg: CG_BANNERS.court,
        desc: `一艘載著${state.clanName}貨物與糧草的漕船行至運河關津，貪婪的關卡稅吏故意稱文牒字跡模糊，扣船索要雙倍過關陋規銀兩！`,
        choices: [
          { title: "【援引官脈律條據理直斥】亮出世家門第與朝廷法度迫稅吏放行", meta: `勝算 ${lawProb}% · 免費 · 成功免稅通行反獲賠銀 +95 兩、政績 +7、聲望 +6；失敗遭刁難拖期失銀 -60`, prob: lawProb, action: "evt_hol_cnl_petition" },
          { title: "【破財消災速通關津】塞給稅吏 75 兩茶水銀，搶在市價下跌前趕抵碼頭", meta: "耗銀 75 · 100% 準時搶市獲利轉手 +110 兩（淨賺 +35 兩）、商才 +1（清譽 -3）", prob: 100, costSilver: 75, action: "evt_hol_cnl_pay" },
          { title: "【棄水走陸改行官道繞行】不向貪吏低頭，改雇車隊繞道運貨", meta: "100% 免費 · 守住清譽 +6、武藝 +1，然沿途損耗糧草 -10 擔", prob: 100, action: "evt_hol_cnl_reroute" }
        ]
      },
      {
        id: "evt_hol_mentor_alumni", category: "hol", tone: "tradeoff",
        reqCond: () => p.examRank >= 2 || effOff >= 1,
        title: "座師門生結黨 · 同年密邀入派",
        cg: CG_BANNERS.other_official,
        desc: `幾位朝中頗具權勢的科舉同年與座師暗遣心腹邀你加入清流黨社，許諾入派後官途互為奧援，但日後亦須聽命參與朝堂黨爭攻訐。`,
        choices: [
          { title: "【欣然入盟借勢青雲】與座師同年結成仕途同盟共謀朝堂大權", meta: `勝算 ${witProb}% · 免費 · 成功政績 +7、權勢 +7、結識朝臣（好感 +7），忌憚微增 +6；風聲走漏清譽 -7`, prob: witProb, action: "evt_hol_mnt_join" },
          { title: "【婉謝結黨只維雅交】笑言君子群而不黨，以詩書茶席維繫情誼", meta: "100% 免費 · 清譽 +7、聲望 +6、定力 +6、文才 +2", prob: 100, action: "evt_hol_mnt_neutral" },
          { title: "【密奏天子揭其朋黨】趁機暗呈密疏表忠心，險中求取帝王簡在", meta: `勝算 ${lawProb}% · 免費 · 成功政績 +7、聲望 +7、忌憚 -7；失敗遭同黨圍攻聲望 -6、忌憚 +7`, prob: lawProb, action: "evt_hol_mnt_expose" }
        ]
      },
      {
        id: "evt_hol_charity_granary", category: "hol", tone: "tradeoff",
        reqCond: () => (state.date.season === "秋" || state.date.season === "冬") && (socialTier >= 2 || (clanRank >= 2 && state.resources.grain >= 40)),
        title: "冬荒義莊施粥 · 鄰郡豪族較量",
        cg: CG_BANNERS.mansion,
        desc: `寒冬物價飛漲，城外流民飢寒交迫。鄰郡豪族已高調在城門設棚施粥沽名釣譽，全城百姓都在看${state.clanName}這位望族新秀如何應對。`,
        choices: [
          { title: "【開倉撥糧設義莊粥棚】慨捐 20 擔存糧施粥三日，實打實救濟災民", meta: "需糧草≥20 · 100% 聲望 +7、清譽 +7、政績 +7、幸運 +2", prob: 100, action: "evt_hol_chr_grain" },
          { title: "【捐銀採購棉衣炭火】出銀 80 兩採買冬衣分發，與豪族一較善名", meta: "耗銀 80 · 100% 聲望 +7、清譽 +7、心情 +7、結識清流名士", prob: 100, costSilver: 80, action: "evt_hol_chr_silver" },
          { title: "【量力低調賑濟坊鄰】僅在自家街巷悄悄發放熱湯，不與豪族攀比", meta: "100% 免費 · 糧銀無損 · 聲望 +9、清譽 +6、定力 +4", prob: 100, action: "evt_hol_chr_modest" }
        ]
      },
      {
        id: "evt_hol_artisan_guild", category: "hol", tone: "blessing",
        reqCond: () => hasHome && (socialTier >= 1 || hasAsset),
        title: "江南巧匠投奔 · 祖傳秘藝入族",
        cg: CG_BANNERS.mansion,
        desc: `一隊逃避戰亂南下的江南世襲工匠慕名投奔${state.clanName}，他們身懷失傳的織錦、營造與金石鑲嵌絕活，願以技藝換取族中庇護！`,
        choices: [
          { title: "【撥入商號改良秘貨】令巧匠助陣家族商鋪工藝，賺取高額溢價", meta: "100% 免費 · 銀兩 +165、商才 +3、藝才 +2、聲望 +6", prob: 100, action: "evt_hol_art_shop" },
          { title: "【免費修葺祖宅增風水】請工匠修補祖宅雕樑畫棟並改良宅院氣象", meta: "100% 免費 · 聲望 +7、心情 +8、後宅和睦 +7（若風水未滿則風水 +1）", prob: 100, action: "evt_hol_art_mansion" },
          { title: "【授藝族中後輩與門客】設百工小院令族人研習器物雅藝", meta: "100% 免費 · 藝才 +3、計謀 +2、情意 +8，全體在世子嗣藝才與商才各 +4", prob: 100, action: "evt_hol_art_recruit" }
        ]
      },
      {
        id: "evt_hol_imperial_praise", category: "hol", tone: "blessing",
        reqCond: () => socialTier >= 2 && curCleanRep >= 50,
        title: "御史巡方採風 · 義門善政上達天聽",
        cg: CG_BANNERS.court,
        desc: `欽差監察御史微服巡查${pref.name}，將${state.clanName}歷劫復興、耕讀傳家、安撫鄉里之事詳錄成疏上呈金殿，天子覽奏大悅，特降恩旨嘉獎！`,
        choices: [
          { title: "【謝恩領受政績軍功嘉勉】將御史美言化作朝堂實權與晉升資歷", meta: "100% 免費 · 政績 +7、軍功 +7、聲望 +7、權勢 +8、忌憚 -8", prob: 100, action: "evt_hol_prs_merit" },
          { title: "【拜領御賜絹帛庫銀】實惠收下朝廷賞賜的白銀與官糧", meta: "100% 免費 · 銀兩 +180、糧草 +25 擔、聲望 +6、清譽 +8", prob: 100, action: "evt_hol_prs_silver" },
          { title: "【懇請恩蔭族學子嗣】請天子賜書宗族私塾，嘉惠族中所有年輕後輩", meta: "100% 免費 · 聲望 +7、清譽 +7，全體在世子嗣文才 +3、幸運 +3（無子則文才 +3、幸運 +3）", prob: 100, action: "evt_hol_prs_school" }
        ]
      },
      {
        id: "evt_hol_heir_kidnap", category: "hol", tone: "crisis",
        reqCond: () => !!aliveKid,
        targetChildId: aliveKid ? aliveKid.id : null,
        title: "幼子遇險 · 匪徒意圖擄走世家血脈",
        cg: CG_BANNERS.war,
        desc: `傍晚時分，異瞳孩兒「${aliveKid ? aliveKid.name : "族中幼子"}」隨僕人出門買糖人，竟在暗巷遭幾名持刃蒙面匪徒攔路意圖擄走勒索！千鈞一髮之際，府中急報傳回正堂！`,
        choices: [
          { title: "【親率護院星夜追截】點齊護院疾馳攔截匪徒搶回血脈", meta: `勝算 ${combatProb}% · 免費 · 成功軍功 +7、聲望 +7、武藝 +2、孩兒好感 +7${state.revenge?.resolved ? "" : "（機率逼出血仇線索）"}；失敗負傷健康 -7、失銀 -85`, prob: combatProb, action: "evt_hol_kid_rescue" },
          { title: "【破財救人先保血脈】備妥 110 兩贖金穩妥換回孩兒平安", meta: "耗銀 110 · 100% 孩兒毫髮無傷 · 好感 +8、後宅和睦 +6（心情 -6）", prob: 100, costSilver: 110, action: "evt_hol_kid_ransom" },
          { title: "【設餌報官前後夾擊】暗備假銀箱密會衙役張網擒賊", meta: `勝算 ${witProb}% · 免費 · 成功奪贓銀 +90、聲望 +6、計謀 +3、政績 +6；失敗折銀 -75、聲望 -6`, prob: witProb, action: "evt_hol_kid_ambush" }
        ]
      },
      {
        id: "evt_hol_flood_granary", category: "hol", tone: "crisis",
        reqCond: () => state.farms.length >= 1,
        title: "連旬霪雨 · 莊園糧倉險遭水浸",
        cg: CG_BANNERS.mansion,
        desc: `入夏以來連旬暴雨不止，${pref.name}河渠水位暴漲，倒灌的水流已逼近${state.clanName}囤糧地窖與莊園田埂！若不及早疏導防潮，辛苦積攢的存糧恐將霉爛大半。`,
        choices: [
          { title: "【親督族人開渠排澇】冒雨領人挖溝築堤保住糧倉與鄰田", meta: `勝算 ${combatProb}% · 免費 · 成功獲鄰里謝糧 +15 擔、聲望 +6、武藝 +2、清譽 +6；失敗糧草 -24 擔、健康 -8`, prob: combatProb, action: "evt_hol_fld_drain" },
          { title: "【重金雇工連夜搶搬】撥銀 70 兩雇集腳夫墊高糧垛防潮", meta: "耗銀 70 · 100% 存糧安然無恙兼晾曬收稻 +8 擔、聲望 +6、商才 +1", prob: 100, costSilver: 70, action: "evt_hol_fld_hire" },
          { title: "【先保正宅忍痛棄外倉】無力兼顧低窪外倉，專保祖宅安穩", meta: "100% 免費 · 零銀耗 · 定力 +5，然折損存糧 -28 擔、心情 -6", prob: 100, action: "evt_hol_fld_abandon" }
        ]
      },
      {
        id: "evt_hol_counterfeit_seal", category: "hol", tone: "crisis",
        reqCond: () => clanRank >= 3 || state.shops.length >= 2 || effOff >= 2,
        title: "偽印冒名 · 宵小假借族號行騙",
        cg: CG_BANNERS.court,
        desc: `城中布莊與茶行掌櫃氣沖沖找上門來，亮出一張蓋著偽造「${state.clanName}」大印的賒帳契紙——竟有地痞刻製假印，假借你家世家招牌在外賒走大批綢緞茶葉後捲款潛逃！`,
        choices: [
          { title: "【公堂驗印緝拿真兇】亮出族印真跡訴諸官府嚴懲冒名騙徒", meta: `勝算 ${lawProb}% · 免費 · 成功追回罰銀 +100、聲望 +7、清譽 +7、政績 +7；失敗賠銀 -70、聲望 -7`, prob: lawProb, action: "evt_hol_seal_sue" },
          { title: "【先行墊賠立信商界】慨然出銀 85 兩補償商戶再緩圖後查", meta: "耗銀 85 · 100% 贏得商界盛讚 · 聲望 +6、清譽 +7、商才 +2", prob: 100, costSilver: 85, action: "evt_hol_seal_repay" },
          { title: "【張貼告示撇清不賠】只貼出辨偽聲明拒認假契免失現銀", meta: "100% 免費 · 銀兩無損 · 定力 +5，然商譽受挫聲望 -7、清譽 -8", prob: 100, action: "evt_hol_seal_ignore" }
        ]
      },
      {
        id: "evt_hol_antique_scroll", category: "hol", tone: "tradeoff",
        reqCond: () => socialTier >= 2 || (state.clanAntiques || []).length >= 1,
        title: "前朝孤本名畫 · 秘市真偽鑑寶局",
        cg: CG_BANNERS.mansion,
        desc: `郡城古玩秘市暗中流出據稱是前朝畫聖真跡的《山陰雪霽圖》長卷，索價不菲卻真偽莫辨。幾家名門掌眼先生皆拿捏不定，紛紛將目光投向你這位新晉世家之主。`,
        choices: [
          { title: "【親辨筆墨題跋真偽】憑眼力與學識當眾斷定畫卷真偽賺重酬", meta: `勝算 ${witProb}% · 免費 · 成功獲鑑寶銀 +145、藝才 +3、文才 +2、聲望 +6；看走眼聲望 -6`, prob: witProb, action: "evt_hol_ant_judge" },
          { title: "【擲銀 100 兩買下藏入書閣】不論盈虧皆收入府中細細賞鑑裝裱", meta: "耗銀 100 · 100% 聲望 +7、藝才 +3、文才 +2、心情 +7（畫軸夾層另藏秘器或金葉驚喜）", prob: 100, costSilver: 100, action: "evt_hol_ant_buy" },
          { title: "【袖手旁觀只品茶論畫】不冒險賭真偽，從容賞畫結緣雅客", meta: "100% 免費 · 藝才 +2、定力 +5、心情 +5", prob: 100, action: "evt_hol_ant_pass" }
        ]
      },
      {
        id: "evt_hol_militia_alliance", category: "hol", tone: "tradeoff",
        reqCond: () => hasWall && (socialTier >= 2 || (state.fief.troops || 0) >= 20),
        title: "鄰郡世家聯防 · 塢堡互保盟約",
        cg: CG_BANNERS.clan_summit,
        desc: `眼見五季流寇與潰兵四起，鄰郡幾家衣冠望族秘密遣使前來，提議各家共築塢堡烽燧、合組「鄉勇聯防盟約」，有警則彼此發兵馳援，以保亂世基業無虞。`,
        choices: [
          { title: "【慨然出任聯防盟主】親訂攻守規約統率諸族塢堡鄉勇", meta: `勝算 ${combatProb}% · 免費 · 成功聲望 +7、軍功 +7、權勢 +7、友族關係 +8；失利折銀 -75、聲望 -6`, prob: combatProb, action: "evt_hol_mil_lead" },
          { title: "【出銀 80 兩認捐軍械入盟】以財力支援聯防換取鄰族互保承諾", meta: "耗銀 80 · 100% 聲望 +6、軍功 +6、士氣 +8、友族關係 +7", prob: 100, costSilver: 80, action: "evt_hol_mil_fund" },
          { title: "【婉謝聯盟獨守自家塢堡】亂世人心難測，寧專心修固自家門牆", meta: "100% 免費 · 定力 +6、計謀 +2、聲望 +5", prob: 100, action: "evt_hol_mil_solo" }
        ]
      },
      {
        id: "evt_hol_scholar_debate", category: "hol", tone: "tradeoff",
        reqCond: () => p.examRank >= 1 || effOff >= 1 || (state.mansion.school || 0) >= 1 || socialTier >= 2,
        title: "白鹿書院論戰 · 新舊學派爭鋒",
        cg: CG_BANNERS.court,
        desc: `${pref.name}白鹿書院舉辦經史大辯，主張「守禮復古」的舊派老儒與提倡「經世致用」的新銳士子爭得面紅耳赤。書院山長久仰${state.clanName}家學，特邀你登壇作結。`,
        choices: [
          { title: "【登壇折中立說震驚四座】援經據典融匯新舊兩派之長", meta: `勝算 ${witProb}% · 免費 · 成功文才 +3、聲望 +7、政績 +7、清譽 +8、結識名士；受詰聲望 -6`, prob: witProb, action: "evt_hol_deb_speak" },
          { title: "【捐銀 70 兩刊刻書院論集】資助書院雕版印行佳文廣結士林善緣", meta: "耗銀 70 · 100% 聲望 +7、文才 +2、清譽 +7、情意 +7", prob: 100, costSilver: 70, action: "evt_hol_deb_sponsor" },
          { title: "【端坐台下博採眾長記筆記】不捲門戶之見，虛心吸納各家所長", meta: "100% 免費 · 文才 +2、計謀 +2、定力 +5", prob: 100, action: "evt_hol_deb_listen" }
        ]
      },
      {
        id: "evt_hol_mineral_vein", category: "hol", tone: "blessing",
        reqCond: () => state.farms.length >= 1 || (state.clanMines || []).length >= 1,
        title: "莊園奇遇 · 山谷掘出青瓷高嶺土",
        cg: CG_BANNERS.mansion,
        desc: `佃農在${state.clanName}名下山坳開鑿水井時，意外掘出一脈質地細膩如雪的上等青瓷高嶺瓷土！官窯與商賈聽聞風聲，紛紛上門求購開採權。`,
        choices: [
          { title: "【自建秘色瓷窯燒製珍品】獨佔頭批秘色青瓷銷往江南權貴", meta: "100% 免費 · 銀兩 +175、商才 +3、藝才 +2、聲望 +6", prob: 100, action: "evt_hol_min_kiln" },
          { title: "【租予官窯收取長遠礦租】與工部官窯聯手開採共分利祿", meta: "100% 免費 · 銀兩 +135、政績 +7、聲望 +6、清譽 +6", prob: 100, action: "evt_hol_min_lease" },
          { title: "【燒製青瓷名盞分贈友族名流】以頭窯珍品廣結九州門閥雅誼", meta: "100% 免費 · 聲望 +7、魅力 +2、情意 +8、友族關係 +8", prob: 100, action: "evt_hol_min_gift" }
        ]
      },
      {
        id: "evt_hol_ancestor_omen", category: "hol", tone: "blessing",
        reqCond: () => hasHall,
        title: "宗祠枯柏抽新芽 · 九州祥瑞傳頌",
        cg: CG_BANNERS.ancestral,
        desc: `昔年戰火焚毀的宗祠庭院裡，那株枯焦數載的古柏昨夜春雷過後竟奇蹟般抽出滿枝翠綠新芽！街坊鄰里與郡中士紳皆嘆這是${state.clanName}先靈顯佑、中興大吉之兆！`,
        choices: [
          { title: "【廣開祠堂設素齋與民同樂】將祥瑞化作仁德美名普惠鄉里", meta: "100% 免費 · 聲望 +8、清譽 +7、後宅和睦 +7、心情 +8", prob: 100, action: "evt_hol_omn_feast" },
          { title: "【焚香告祖祈佑全族血脈】帶領闔族叩謝先靈護佑後代興旺", meta: "100% 免費 · 幸運 +3、健康 +8、和睦 +7，全體在世子嗣氣運 +2、文才 +2（無子則家主文才 +2、定力 +8）", prob: 100, action: "evt_hol_omn_blessing" },
          { title: "【刻石記瑞戒驕戒躁訓族】將枯木逢春刻成家誡警惕子孫守成", meta: "100% 免費 · 聲望 +7、定力 +7、計謀 +2、朝廷忌憚 -8", prob: 100, action: "evt_hol_omn_humble" }
        ]
      },
      {
        id: "evt_hol_locust_swarm", category: "hol", tone: "crisis",
        reqCond: () => state.farms.length >= 1 && (curSeason === "夏" || curSeason === "秋"),
        title: "蔽日蝗災 · 莊園田畝告急",
        cg: CG_BANNERS.war,
        desc: `暑熱乾旱引來鋪天蓋地的飛蝗，${pref.name}城郊稻田轉眼已被啃噬數頃！佃戶紛紛奔來急報，若不及早設溝舉火撲滅，${state.clanName}秋收與存糧皆恐蒙受重創！`,
        choices: [
          { title: "【親率佃戶點火挖溝撲殺】領眾連夜焚艾掘渠阻斷蝗群（已修水利另增防效）", meta: `勝算 ${combatProb}% · 免費 · 成功獲鄰村謝糧 +14 擔、聲望 +7、武藝 +2、清譽 +6；失敗折糧 -26 擔、健康 -8`, prob: combatProb, action: "evt_hol_loc_burn" },
          { title: "【出銀 75 兩雇工兼搶購平價糧】重金雇人滅蝗並搶在漲價前補糧", meta: "耗銀 75 · 100% 保住莊稼並補糧 +12 擔、聲望 +6、商才 +2", prob: 100, costSilver: 75, action: "evt_hol_loc_buy" },
          { title: "【閉門焚香祈禳聽天由命】節省人力銀錢，待蝗群自然過境", meta: "100% 免費 · 零銀耗 · 定力 +6，然折損存糧 -30 擔、心情 -6", prob: 100, action: "evt_hol_loc_pray" }
        ]
      },
      {
        id: "evt_hol_tax_audit", category: "hol", tone: "crisis",
        reqCond: () => state.shops.length >= 1 || state.farms.length >= 1,
        title: "戶部清丈查稅 · 商號田冊臨檢",
        cg: CG_BANNERS.court,
        desc: `朝廷為籌措軍餉特遣戶部清丈使突擊核查${pref.name}各家世族田冊與商號流水，已有兩家豪門因帳目含糊被重罰充公，眼下官差已來到${state.clanName}府門前！`,
        choices: [
          { title: "【堂堂正正亮冊迎檢】將族中歷年清白帳目與田契盡數呈核", meta: `勝算 ${lawProb}% · 免費 · 成功聲望 +7、清譽 +7、政績 +7、忌憚 -8；遭書吏挑刺補稅 -95 兩`, prob: lawProb, action: "evt_hol_aud_open" },
          { title: "【備酒席茶禮 80 兩周旋打點】私下款待清丈書吏令其高抬貴手", meta: "耗銀 80 · 100% 平安過關 · 聲望 +8、計謀 +1（清譽 -5）", prob: 100, costSilver: 80, action: "evt_hol_aud_bribe" },
          { title: "【稱病推託拖延呈冊】借故帳房外派拖延數日以避風頭", meta: "100% 免費 · 避開細查卻遭課滯納銀 -60 兩、聲望 -6、朝廷忌憚 +6", prob: 100, action: "evt_hol_aud_delay" }
        ]
      },
      {
        id: "evt_hol_impostor_kin", category: "hol", tone: "crisis",
        reqCond: () => clanRank >= 2 && hasHome,
        title: "遠房假宗親登門 · 攀附索財惹紛爭",
        cg: CG_BANNERS.mansion,
        desc: `見${state.clanName}漸復望族氣象，忽有幾名自稱「失散多年的遠房堂叔」之人攜偽造族譜堵在朱門外大哭攀親，張口便要索取置產安家銀兩，引來滿街百姓圍觀！`,
        choices: [
          { title: "【當眾考問諱字祖墳拆穿騙局】以家譜實據當街揭穿其冒名行騙", meta: `勝算 ${witProb}% · 免費 · 成功追繳詐銀 +80、聲望 +7、計謀 +3、清譽 +8；遭撒潑破財 -70、聲望 -6`, prob: witProb, action: "evt_hol_imp_test" },
          { title: "【賜銀 65 兩盤纏好言勸離】不與落魄之人計較，以厚道息事寧人", meta: "耗銀 65 · 100% 贏得街坊仁厚讚譽 · 聲望 +6、清譽 +6、和睦 +5", prob: 100, costSilver: 65, action: "evt_hol_imp_settle" },
          { title: "【喝令護院強行驅逐出門】分文不給直接轟走免開惡例", meta: "100% 免費 · 銀兩無損 · 定力 +6，然遭流言譏諷薄情聲望 -6、清譽 -6", prob: 100, action: "evt_hol_imp_expel" }
        ]
      },
      {
        id: "evt_hol_salt_monopoly", category: "hol", tone: "tradeoff",
        reqCond: () => state.shops.length >= 1 || (state.clanMines || []).length >= 1 || socialTier >= 2,
        title: "官鹽引票配額 · 淮南鹽商密約",
        cg: CG_BANNERS.court,
        desc: `朝廷今年新放出一批利潤極厚的淮南官鹽引票，城中鹽商巨賈暗中遞帖，問${state.clanName}是否願憑世家門路一同競標分銷，利益豐厚卻也伴隨商戰波折。`,
        choices: [
          { title: "【獨力競標奪取官鹽引票】憑商才與官脈直爭整批運銷配額", meta: `勝算 ${comProb}% · 免費 · 成功淨賺 +175 兩、商才 +3、聲望 +6；競標失利折損押銀 -80`, prob: comProb, action: "evt_hol_slt_bid" },
          { title: "【出資 90 兩與友族合股分銷】共擔風險穩賺淮鹽差價並結好鄰族", meta: "耗銀 90 · 100% 穩收分紅 +145 兩（淨賺 +55 兩）、商才 +2、聲望 +6、友族關係 +7", prob: 100, costSilver: 90, action: "evt_hol_slt_partner" },
          { title: "【婉謝鹽利明哲保身】深知官鹽牽涉派系甚深，守本分遠離漩渦", meta: "100% 免費 · 清譽 +6、定力 +6、計謀 +1", prob: 100, action: "evt_hol_slt_decline" }
        ]
      },
      {
        id: "evt_hol_academy_endow", category: "hol", tone: "tradeoff",
        reqCond: () => socialTier >= 1 && (hasHome || state.resources.silver >= 140),
        title: "義學書院募捐 · 寒門舉子求學",
        cg: CG_BANNERS.academy_courtyard,
        desc: `${pref.name}城東一座專收亂世寒門孤兒的義學因經費斷絕瀕臨停辦，老先生手捧勸捐簿登門求助，盼${state.clanName}能伸援手延續一城文脈。`,
        choices: [
          { title: "【慨捐 85 兩重振義學書院】獨力補足筆墨炭火與先生束脩", meta: "耗銀 85 · 100% 聲望 +7、清譽 +7、政績 +6，並結識敬佩你的清流名士（好感 +7）", prob: 100, costSilver: 85, action: "evt_hol_acd_fund" },
          { title: "【親赴義學義務登壇授課】不費銀錢，親身講授經史策論育人", meta: `勝算 ${witProb}% · 免費 · 成功文才 +3、聲望 +7、清譽 +8、心情 +7；力拙仍得文才 +1`, prob: witProb, action: "evt_hol_acd_teach" },
          { title: "【量力贈送舊藏書卷數冊】婉言財力有限，僅捐書冊聊表心意", meta: "100% 免費 · 零銀耗 · 文才 +1、定力 +5", prob: 100, action: "evt_hol_acd_pass" }
        ]
      },
      {
        id: "evt_hol_bridge_project", category: "hol", tone: "tradeoff",
        reqCond: () => socialTier >= 1 && (hasHome || hasAsset),
        title: "郡城修橋補路 · 士紳分攤義捐",
        cg: CG_BANNERS.mansion,
        desc: `連年兵馬往來震裂了${pref.name}官道上的青石長橋，商隊車馬通行維艱。郡守召集境內各家士紳商議集資重修，並許諾領銜捐資者可立功德碑永傳後世。`,
        choices: [
          { title: "【領銜捐銀 95 兩立碑修橋】以世家名義獨挑大樑重修長橋惠民", meta: "耗銀 95 · 100% 聲望 +7、清譽 +7、政績 +7、幸運 +2", prob: 100, costSilver: 95, action: "evt_hol_brg_lead" },
          { title: "【主張建商橋設茶棚收輕稅】以商養橋兼收過往商隊茶水紅利", meta: `勝算 ${comProb}% · 免費 · 成功入銀 +135、商才 +2、聲望 +6（清譽 -3）；招怨聲望 -6`, prob: comProb, action: "evt_hol_brg_toll" },
          { title: "【遣僕隨眾出力低調襄助】不出風頭亦不落人後，平穩盡一份鄉誼", meta: "100% 免費 · 聲望 +6、清譽 +5", prob: 100, action: "evt_hol_brg_modest" }
        ]
      },
      {
        id: "evt_hol_famous_physician", category: "hol", tone: "blessing",
        reqCond: () => hasHome && socialTier >= 1,
        title: "杏林國手駐足 · 贈方調理闔府",
        cg: CG_BANNERS.chamber,
        desc: `一位名動江南的杏林國手雲遊行醫路經${pref.name}，聞聽${state.clanName}亂世興家、濟世守禮之名，特登門拜訪願免費替府中把脈贈方！`,
        choices: [
          { title: "【請國手替闔府施針固本】全面調理家主氣血與府中有孕胎象", meta: "100% 免費 · 健康全滿、傷病歸零、壽元 +2 年、心情 +8，府中全體胎象升滿至 100", prob: 100, action: "evt_hol_phy_tonic" },
          { title: "【拜領名醫秘製丸藥入庫】收下稀世傷藥與安胎秘方留待不時之需", meta: "100% 免費 · 獲「九花玉露丸」×2、「紫蘇安胎飲」×1、聲望 +6", prob: 100, action: "evt_hol_phy_elixir" },
          { title: "【留客煮茶虛心請益醫道】與名醫對談本草養生結下深厚交情", meta: "100% 免費 · 文才 +2、計謀 +2、健康 +7，並結識一位名醫／道士（好感 +7）", prob: 100, action: "evt_hol_phy_teach" }
        ]
      },
      {
        id: "evt_hol_silk_tribute", category: "hol", tone: "blessing",
        reqCond: () => state.shops.length >= 1 && socialTier >= 1,
        title: "江南貢緞欽選 · 家族商號揚名京師",
        cg: CG_BANNERS.court,
        desc: `朝廷內務府派員南下採辦${curSeason}祭貢緞，無意間相中了${state.clanName}商路承辦的雲錦貢品，誇讚其織工細密華貴，當場下旨欽選入宮並允你自擇賞格！`,
        choices: [
          { title: "【實收皇商採辦重金貨款】趁皇商招牌熱銷四方大賺一筆現銀", meta: "100% 免費 · 銀兩 +185、商才 +3、聲望 +6", prob: 100, action: "evt_hol_slk_profit" },
          { title: "【謙辭重利懇求御賜金匾】將此功化作皇商金字招牌與朝堂實權", meta: "100% 免費 · 聲望 +8、政績 +7、清譽 +7、權勢 +8", prob: 100, action: "evt_hol_slk_honor" },
          { title: "【邀鄰郡友族聯名承辦貢單】有福同享廣結九州門閥世交情誼", meta: "100% 免費 · 銀兩 +110、聲望 +7、藝才 +2、友族關係 +8", prob: 100, action: "evt_hol_slk_ally" }
        ]
      },
      {
        id: "evt_hol_silk_fire", category: "hol", tone: "crisis",
        reqCond: () => state.shops.length >= 1,
        title: "坊市夜火 · 商鋪貨棧險遭祝融",
        cg: CG_BANNERS.war,
        desc: `三更風燥，${pref.name}西市忽然火光沖天！鄰巷油坊失火迅速蔓延，火舌已逼近${state.clanName}商號囤積錦緞茶貨的後院貨棧！`,
        choices: [
          { title: "【親率夥計護院撲火搶救】頂著熱浪拆屋建防火巷力保貨棧與鄰鋪", meta: `勝算 ${combatProb}% · 免費 · 成功獲鄰鋪酬謝 +85 兩、聲望 +7、武藝 +2、清譽 +8；失敗損貨 -95 兩、健康 -7`, prob: combatProb, action: "evt_hol_fir_fight" },
          { title: "【急雇水龍會重金撲救】立刻掏銀 75 兩請全城民間水會馳援", meta: "耗銀 75 · 100% 貨棧安然無恙 · 聲望 +6、商才 +2", prob: 100, costSilver: 75, action: "evt_hol_fir_insure" },
          { title: "【棄貨保人急撤夥計】寧可折損部分貨物亦絕不令族人夥計犯險", meta: "100% 免費 · 無人員傷亡 · 定力 +6，然折損貨銀 -85 兩", prob: 100, action: "evt_hol_fir_save" }
        ]
      },
      {
        id: "evt_hol_border_levy", category: "hol", tone: "crisis",
        reqCond: () => clanRank >= 2 || state.farms.length >= 1 || state.shops.length >= 1,
        title: "邊關急徵軍馬糧餉 · 藩鎮攤派重稅",
        cg: CG_BANNERS.court,
        desc: `北邊戰事吃緊，駐地藩鎮幕府突然貼出軍令，按門第向境內所有富戶世家緊急攤派軍馬銀兩，限三日內繳齊，違者以抗命論處！`,
        choices: [
          { title: "【攜歷年納稅冊據理折衝】親赴軍府陳情求免重複苛派", meta: `勝算 ${lawProb}% · 免費 · 成功免稅反獲聲望 +7、政績 +7、計謀 +3、清譽 +8；失敗強徵 -100 兩`, prob: lawProb, action: "evt_hol_lvy_negotiate" },
          { title: "【慨納 95 兩軍馬銀示忠】爽快繳足攤派銀兩換取藩鎮軍功嘉勉", meta: "耗銀 95 · 100% 平安無事 · 軍功 +7、聲望 +6、忌憚 -6", prob: 100, costSilver: 95, action: "evt_hol_lvy_pay" },
          { title: "【撥出 18 擔存糧折抵銀稅】以實物軍糧代銀免傷現銀周轉", meta: "需糧草≥18 · 100% 零銀耗 · 軍功 +7、聲望 +6（扣糧 18 擔）", prob: 100, action: "evt_hol_lvy_troops" }
        ]
      },
      {
        id: "evt_hol_poison_tea", category: "hol", tone: "crisis",
        reqCond: () => socialTier >= 2 || effOff >= 2,
        title: "宴席暗毒 · 政敵收買廚役下藥",
        cg: CG_BANNERS.corrupt_banquet,
        desc: `一場名門夜宴正酣，你端起新沏的碧螺春時忽嗅到一縷極淡的苦杏仁異味——竟有嫉恨${state.clanName}崛起的敵對豪門暗中買通外廚欲在茶中下慢性毒藥！`,
        choices: [
          { title: "【銀針驗毒當場揪出主使】不動聲色反鎖宴廳當眾揭破陰謀", meta: `勝算 ${witProb}% · 免費 · 成功獲賠銀 +100、聲望 +7、計謀 +3、權勢 +7；失手誤沾餘毒健康 -7、聲望 -6`, prob: witProb, action: "evt_hol_poi_expose" },
          { title: "【密請名醫清毒肅清灶房】撥銀 70 兩暗中換茶解毒不驚動賓客", meta: "耗銀 70 · 100% 平安化解危機 · 聲望 +6、定力 +8", prob: 100, costSilver: 70, action: "evt_hol_poi_antidote" },
          { title: "【佯作微恙退席暗記敵蹤】先保大局退回暖閣調養並記下嫌疑人", meta: "100% 免費 · 計謀 +2、定力 +6，然微損氣血健康 -7", prob: 100, action: "evt_hol_poi_endure" }
        ]
      },
      {
        id: "evt_hol_maritime_ship", category: "hol", tone: "tradeoff",
        reqCond: () => socialTier >= 2 || (state.shops.length >= 1 && state.resources.silver >= 220),
        title: "南海海舶招股 · 遠洋香料瓷器航線",
        cg: CG_BANNERS.mansion,
        desc: `一艘巨型南海福船即將滿載江南青瓷啟航番邦換取龍腦香料與珍珠，海商大東家聽聞${state.clanName}信譽卓著，特邀你入股合營或派護院隨船押貨。`,
        choices: [
          { title: "【出資 100 兩入股遠洋海舶】高風險博取番邦香料暴利分紅", meta: `耗銀 100 · 勝算 ${comProb}% · 成功實收 +210 兩（淨賺 +110）、商才 +3、聲望 +6；遇風僅回殘銀 35 兩`, prob: comProb, costSilver: 100, action: "evt_hol_shp_invest" },
          { title: "【遣護院隨船押貨賺鏢金】不投本金，憑武勇替海商護航退海盜", meta: `勝算 ${combatProb}% · 免費 · 成功得酬銀 +135、軍功 +7、武藝 +2；受阻健康 -8、聲望 -6`, prob: combatProb, action: "evt_hol_shp_escort" },
          { title: "【婉謝入股靜察海市行情】先記下番貨市價脈動以待日後良機", meta: "100% 免費 · 商才 +2、定力 +5", prob: 100, action: "evt_hol_shp_watch" }
        ]
      },
      {
        id: "evt_hol_imperial_tutor", category: "hol", tone: "tradeoff",
        reqCond: () => (!!aliveKid && socialTier >= 2) || effOff >= 4,
        title: "前朝太傅歸隱 · 擇門收徒授帝王學",
        cg: CG_BANNERS.court,
        desc: `曾執掌經筵的前朝名儒太傅避亂歸隱於${pref.name}深山草廬，傳聞他願擇一家家風清正的望族講授經世治國之學，各郡世家皆爭相登門求見。`,
        choices: [
          { title: "【親赴草廬對答經史策論】憑真才實學打動太傅傾囊授學", meta: `勝算 ${witProb}% · 免費 · 成功文才 +3、計謀 +2、聲望 +7（全體在世子嗣文才 +3、計謀 +3）；未果仍得文才 +1`, prob: witProb, action: "evt_hol_tut_test" },
          { title: "【奉銀 90 兩重修草廬備束脩】以誠意重禮敦請太傅按月過府講學", meta: "耗銀 90 · 100% 聲望 +7、文才 +2、清譽 +8，全體在世子嗣文才 +3", prob: 100, costSilver: 90, action: "evt_hol_tut_gift" },
          { title: "【僅奉清茶請益不強求拜師】淡泊致敬大儒求贈一幅家訓墨寶", meta: "100% 免費 · 文才 +2、清譽 +6", prob: 100, action: "evt_hol_tut_humble" }
        ]
      },
      {
        id: "evt_hol_clan_graveyard", category: "hol", tone: "tradeoff",
        reqCond: () => hasHall && socialTier >= 2,
        title: "風水寶地之爭 · 鄰族爭搶龍脈山坡",
        cg: CG_BANNERS.mansion,
        desc: `祖墳毗鄰的一處背山面水佳穴近日被堪輿師讚為「玉帶環腰」旺族寶地，鄰郡豪族竟率先立碑圈地，與${state.clanName}舊契界線產生爭議！`,
        choices: [
          { title: "【呈出舊契公堂據理力爭】訴諸官府丈量山界奪回龍脈寶地", meta: `勝算 ${lawProb}% · 免費 · 成功聲望 +7、政績 +6、風水氣運免費 +1；敗訴耗費 -70 兩、聲望 -6`, prob: lawProb, action: "evt_hol_grv_law" },
          { title: "【出銀 100 兩和平買斷地契】花錢消爭既得龍脈又不傷兩族和氣", meta: "耗銀 100 · 100% 聲望 +6、風水氣運 +1、友族關係 +7", prob: 100, costSilver: 100, action: "evt_hol_grv_buy" },
          { title: "【謙讓山坡化解世家干戈】主動禮讓鄰族贏取士林清譽口碑", meta: "100% 免費 · 清譽 +8、定力 +6、友族關係 +8", prob: 100, action: "evt_hol_grv_yield" }
        ]
      },
      {
        id: "evt_hol_tea_harvest", category: "hol", tone: "blessing",
        reqCond: () => state.farms.length >= 1 && (state.date.season === "春" || state.date.month === 3 || state.date.month === 4),
        title: "明前雨露茶王 · 貢茶頭採名動江南",
        cg: CG_BANNERS.mansion,
        desc: `清明將至，${state.clanName}茶山嶺上百年古茶樹今春霧氣氤氳，竟然長出一批色澤翠玉、清香繞樑三日的極品頭採明前茶王！`,
        choices: [
          { title: "【高價售予京師名門豪商】趁頭採奇貨可居換取豐厚現銀", meta: "100% 免費 · 銀兩 +170、商才 +3、聲望 +6", prob: 100, action: "evt_hol_tea_sell" },
          { title: "【精美裝罐分贈知己與名流】以極品新茶潤澤人脈與親近情誼", meta: "100% 免費 · 聲望 +7、情意 +8、藝才 +2，最多 5 位正側室及關注人物好感各 +8", prob: 100, action: "evt_hol_tea_gift" },
          { title: "【留藏祖宅供闔府品茗養神】與親近之人對坐烹茶論詩度春光", meta: "100% 免費 · 健康 +7、心情 +8、後宅和睦 +7、文才 +2", prob: 100, action: "evt_hol_tea_store" }
        ]
      },
      {
        id: "evt_hol_royal_banquet", category: "hol", tone: "blessing",
        reqCond: () => (state.date.season === "秋" || state.date.month === 8) && (effOff >= 4 || (p.nobilityRank || 0) >= 1 || clanRank >= 5 || !!state.isRoyalKin),
        title: "中秋宮廷夜宴 · 天子賜座問家風",
        cg: CG_BANNERS.official_chancellor,
        desc: `中秋佳節，天子於紫宸殿大宴九州望族名臣，特點名賜${state.clanName}家主上座，溫顏垂詢亂世興家之道與治家家風！`,
        choices: [
          { title: "【即席賦詩頌太平驚艷滿殿】展露世家絕頂文采與風雅氣度", meta: "100% 免費 · 文才 +3、藝才 +3、聲望 +8、清譽 +7", prob: 100, action: "evt_hol_ryb_poem" },
          { title: "【條陳安民興農良策表丹心】趁御前奏對爭取朝堂政績與權勢", meta: "100% 免費 · 政績 +7、軍功 +7、聲望 +7、權勢 +7", prob: 100, action: "evt_hol_ryb_merit" },
          { title: "【謙奏先祖遺訓與闔府和睦】不卑不亢贏得帝王信重並消解猜忌", meta: "100% 免費 · 銀兩 +160、後宅和睦 +7、朝廷忌憚 -7、聲望 +7", prob: 100, action: "evt_hol_ryb_blessing" }
        ]
      },
      // 10 Balanced Chaotic-Era Inter-Clan Diplomacy & Court Officialdom Events (4 crisis + 3 tradeoff + 3 blessing)
      {
        id: "evt_dip_border_clash", category: "hol", tone: "crisis",
        reqCond: () => state.farms.length >= 1 && socialTier >= 1,
        targetClanId: rivalClan ? rivalClan.id : null,
        title: "亂世塢堡界碑衝突 · 鄰族私兵搶佔莊田水源",
        cg: CG_BANNERS.clan_summit,
        desc: `五季法度鬆弛，鄰郡豪門「${rivalClan ? rivalClan.name : "強族"}」趁秋旱之際竟私遣部曲推倒界碑、強掘水渠截走${state.clanName}莊田上游活水，田間莊頭與兩家護院已拔刀對峙！`,
        choices: [
          { title: "【親率私兵護院奪回水閘】亂世弱肉強食，亮劍捍衛宗族水源與地界", meta: `勝算 ${combatProb}% · 免費 · 成功聲望 +7、軍功 +7、武藝 +2、削敵威勢；失利負傷健康 -7、折糧 -15`, prob: combatProb, action: "evt_dip_brd_fight" },
          { title: "【攜舊契赴衙署邀兩族勘界】以法度與官脈壓陣，促成書面分水盟約", meta: `勝算 ${lawProb}% · 免費 · 成功聲望 +6、政績 +6、文才 +2、鄰族關係 +8；遭拖延聲望 -6`, prob: lawProb, action: "evt_dip_brd_talk" },
          { title: "【仿古六尺巷主動退讓三丈】不與鄰族流血火併，換取亂世和平與士林讚譽", meta: "100% 免費 · 清譽 +8、定力 +6、鄰族關係 +8（略損秋糧 -12 擔）", prob: 100, action: "evt_dip_brd_yield" }
        ]
      },
      {
        id: "evt_dip_ally_betrayal", category: "hol", tone: "crisis",
        reqCond: () => hasAlliedClan && socialTier >= 2,
        targetClanId: alliedClan ? alliedClan.id : null,
        title: "世交盟友臨陣反水 · 密結敵藩截斷漕運",
        cg: CG_BANNERS.corrupt_banquet,
        desc: `暗探星夜回報：素與我族往來密切的「${alliedClan ? alliedClan.name : "盟族"}」見鄰鎮強藩許以鹽引重利，竟於權臣酒席上暗通款曲，打算三日後趁夜聯手截扣${state.clanName}運往江南的整批商貨！`,
        choices: [
          { title: "【將計就計改走暗渠反抄其貨】不動聲色換掉船貨並倒打一耙令其自食惡果", meta: `勝算 ${witProb}% · 免費 · 成功反賺 +155 兩、計謀 +3、聲望 +7、大削對方威勢；敗露折銀 -85、聲望 -6`, prob: witProb, action: "evt_dip_bet_counter" },
          { title: "【連夜備銀 95 兩重訂分潤穩住舊盟】以更高商利拉回搖擺盟族避免火併", meta: "耗銀 95 · 100% 保全商路 · 商才 +2、聲望 +6、對方關係 +8", prob: 100, costSilver: 95, action: "evt_dip_bet_bribe" },
          { title: "【當眾焚盟割席宣布絕交】寧折些許貨銀也絕不與反覆小人為伍", meta: "100% 免費 · 清譽 +7、定力 +6（解除盟約並折損貨銀 -55）", prob: 100, action: "evt_dip_bet_sever" }
        ]
      },
      {
        id: "evt_dip_censor_impeach", category: "hol", tone: "crisis",
        reqCond: () => effOff >= 2 || socialTier >= 3,
        title: "朝堂清流聯名彈劾 · 敵族御史藉舊案發難",
        cg: CG_BANNERS.other_official,
        desc: `幾名與敵對望族姻親連枝的御史台官員深夜密聚私邸，連夜草就一份措辭凌厲的聯名彈章，藉口「結黨營私、蓄養私兵」在早朝發難，欲一舉將${state.clanName}逐出仕途！`,
        choices: [
          { title: "【紫宸殿前引律舌戰群儒】直面御史台逐條痛駁構陷，反揭其門戶私見", meta: `勝算 ${lawProb}% · 免費 · 成功政績 +7、聲望 +7、清譽 +7、忌憚 -8；受挫聲望 -7、忌憚 +8`, prob: lawProb, action: "evt_dip_imp_debate" },
          { title: "【夜備茶禮 90 兩奔走同僚說項】暗訪朝中中立派大老出面轉圜壓下彈章", meta: "耗銀 90 · 100% 平安化險 · 政績 +7、忌憚 -6、聲望 +6", prob: 100, costSilver: 90, action: "evt_dip_imp_lobby" },
          { title: "【主動呈疏自陳微疵以退為進】不與清流硬槓，自降鋒芒換取帝王安心", meta: "100% 免費 · 朝廷忌憚 -7、定力 +8（聲望微降 -6）", prob: 100, action: "evt_dip_imp_bow" }
        ]
      },
      {
        id: "evt_dip_hostage_demand", category: "hol", tone: "crisis",
        reqCond: () => !!aliveKid && socialTier >= 2 && clanRank >= 3,
        targetClanId: rivalClan ? rivalClan.id : null,
        title: "諸侯會盟逼質 · 強族以保境為名索要族嗣為質",
        cg: CG_BANNERS.official_prefect,
        desc: `北疆烽火逼近，手握重兵的強藩望族「${rivalClan ? rivalClan.name : "強族"}」召集鄰近世家登台會盟，名為「共保州郡」，實則倨傲索要各家遣派一名嫡親族人赴其府中為質，以示效忠！`,
        choices: [
          { title: "【按劍拍案斷然拒質】寧率塢堡死戰也不交親族作魚肉，震懾會盟諸家", meta: `勝算 ${combatProb}% · 免費 · 成功聲望 +7、軍功 +7、和睦 +7；衝突耗銀 -75、健康 -7`, prob: combatProb, action: "evt_dip_hst_refuse" },
          { title: "【巧辭改議「互派學子遊學」】以世家禮數將屈辱逼質轉化為平等文教往來", meta: `勝算 ${witProb}% · 免費 · 成功計謀 +3、聲望 +7、權勢 +7、關係 +8；僵持耗體力 -9、心情 -8`, prob: witProb, action: "evt_dip_hst_envoy" },
          { title: "【慨捐軍需糧銀 100 兩折抵質子】以實惠軍費保住全族骨肉完聚不受掣肘", meta: "耗銀 100 · 100% 保全親族 · 聲望 +6、和睦 +7、關係 +7", prob: 100, costSilver: 100, action: "evt_dip_hst_pay" }
        ]
      },
      {
        id: "evt_dip_salt_cartel", category: "hol", tone: "tradeoff",
        reqCond: () => socialTier >= 2 && (state.shops.length >= 1 || (state.clanMines || []).length >= 1 || effOff >= 3),
        targetClanId: rivalClan ? rivalClan.id : null,
        title: "豪門鹽鐵私宴 · 三大望族密邀瓜分淮南鹽路",
        cg: CG_BANNERS.corrupt_banquet,
        desc: `京中一名實權高官於湖心畫舫設下隱秘夜宴，邀集「${rivalClan ? rivalClan.name : "鹽閥望族"}」等三家豪門密議聯手囤積官鹽、抬高市價，並向${state.clanName}拋出橄欖枝邀你入局分一杯羹。`,
        choices: [
          { title: "【入席擊掌共分淮鹽暴利】亂世財雄勢大為先，趁機攫取巨額鹽利並結豪門", meta: `勝算 ${comProb}% · 免費 · 成功大賺 +185 兩、商才 +3、望族關係 +8（清譽 -5）；走漏忌憚 +7、清譽 -8`, prob: comProb, action: "evt_dip_slt_join" },
          { title: "【婉言力主平價聯營兩全】勸服眾家按官定平價聯運，既保商誼亦不傷民心", meta: "100% 免費 · 商才 +2、聲望 +6、清譽 +6、望族關係 +8", prob: 100, action: "evt_dip_slt_mediate" },
          { title: "【離席後密摺參奏奸商囤鹽】借此機會表忠天子、大賺政績與清流聲望", meta: `勝算 ${lawProb}% · 免費 · 成功政績 +7、清譽 +7、聲望 +7、忌憚 -8（豪門交惡 -18）；外洩聲望 -6`, prob: lawProb, action: "evt_dip_slt_report" }
        ]
      },
      {
        id: "evt_dip_marriage_pact", category: "hol", tone: "tradeoff",
        reqCond: () => socialTier >= 2 && clanRank >= 3,
        title: "兩大望族聯姻請帖 · 亂世站隊左右為難",
        cg: CG_BANNERS.clan_summit,
        desc: `巧合的是，互為朝堂死對頭的兩家九州名門竟選在同一吉日舉辦世子大婚，且同時向${state.clanName}遞來燙金喜帖！滿朝文武都在盯著你究竟會親自登哪一家的門檻。`,
        choices: [
          { title: "【備 80 兩厚禮親赴強勢望族道賀】明確擇木而棲，趁喜宴直結世家商盟", meta: "耗銀 80 · 100% 該族關係 +8 並結商盟、聲望 +6、商才 +2（另一族微慍 -7）", prob: 100, costSilver: 80, action: "evt_dip_mrg_rich" },
          { title: "【親題雙詩分遣心腹同時赴宴】長袖善舞展現世家手腕，令兩家皆覺備受尊崇", meta: `勝算 ${witProb}% · 免費 · 成功聲望 +7、計謀 +2、魅力 +2、雙族關係各 +8；疏漏聲望 -6`, prob: witProb, action: "evt_dip_mrg_balance" },
          { title: "【託病閉門兩邊皆送清雅薄禮】遠離朝堂門閥紛爭，守正自重不站隊", meta: "100% 免費 · 清譽 +8、定力 +6", prob: 100, action: "evt_dip_mrg_skip" }
        ]
      },
      {
        id: "evt_dip_grain_rescue", category: "hol", tone: "tradeoff",
        reqCond: () => socialTier >= 2 && (state.farms.length >= 1 || state.resources.grain >= 45),
        targetClanId: rivalClan ? rivalClan.id : null,
        title: "世交鄰族斷糧求援 · 連夜叩堡借糧度荒",
        cg: CG_BANNERS.official_county,
        desc: `鄰郡戰火焚毀了「${rivalClan ? rivalClan.name : "世交名門"}」三座莊園，該族族長竟親自冒夜雨駕馬車叩響${state.clanName}府門，神色焦灼地懇請借糧二十五擔以救族中老小性命！`,
        choices: [
          { title: "【慨然開倉無息出借救命糧】亂世雪中送炭勝過錦上添花，締結生死之交", meta: "需存糧≥15（扣存糧至多 25 擔）· 100% 該族關係 +8 並結商盟、聲望 +7、清譽 +7", prob: 100, action: "evt_dip_grn_lend" },
          { title: "【按公道平價讓售二十擔存糧】既救急難又不致虧空自家，公私分明", meta: "需存糧≥10（扣存糧至多 20 擔）· 100% 收銀 +115～155 兩、商才 +2、該族關係 +7", prob: 100, action: "evt_dip_grn_sell" },
          { title: "【婉言自家亦須備戰留糧自保】亂世難測，優先顧全本族口糧安危", meta: "100% 免費無損 · 定力 +6（該族略顯失落關係 -8）", prob: 100, action: "evt_dip_grn_decline" }
        ]
      },
      {
        id: "evt_dip_joint_escort", category: "hol", tone: "blessing",
        reqCond: () => socialTier >= 2 && (hasAlliedClan || state.shops.length >= 1),
        targetClanId: alliedClan ? alliedClan.id : null,
        title: "三族聯鑣護商大捷 · 亂世商道共分紅利",
        cg: CG_BANNERS.clan_summit,
        desc: `我族與「${alliedClan ? alliedClan.name : "友族"}」等三家世家合組的武裝商隊成功殺穿流寇盤踞的峽谷官道，滿載絲茶明玉平安抵埠！諸家東家齊聚會盟高台設宴慶功，笑邀你率先挑走頭一份賞格！`,
        choices: [
          { title: "【實收頭份商路巨額紅利】將聯運首功化為真金白銀充實族庫", meta: "100% 免費 · 銀兩 +180、商才 +2、聲望 +6、盟族關係 +7", prob: 100, action: "evt_dip_esc_silver" },
          { title: "【讓利同袍廣結各家俊彥】把現銀分與各族護商子弟，收買滿堂人心", meta: "100% 免費 · 結識名士（好感 +7）、聲望 +7、和睦 +7、盟族關係 +8", prob: 100, action: "evt_dip_esc_bond" },
          { title: "【將斬匪首功上報軍府請賞】與友族共享剿匪軍威，大振私兵士氣", meta: "100% 免費 · 軍功 +7、私兵士氣 +7、聲望 +7、武藝 +2", prob: 100, action: "evt_dip_esc_fame" }
        ]
      },
      {
        id: "evt_dip_censor_patron", category: "hol", tone: "blessing",
        reqCond: () => curSeason === "冬" && (effOff >= 2 || p.examRank >= 2 || socialTier >= 3),
        title: "清流重臣雪夜過訪 · 朝堂大老親自舉薦提攜",
        cg: CG_BANNERS.other_official,
        desc: `大雪封門之夜，一位在朝中德高望重、素以剛正不阿著稱的清流重臣竟輕車簡從微服造訪！對方屏退左右，在燭光下對${state.clanName}亂世守禮、賑鄉護民之舉讚不絕口，願在朝堂親手提攜！`,
        choices: [
          { title: "【謝領大老親筆保薦奏摺】借清流重臣一言九鼎之力直上青雲", meta: "100% 免費 · 政績 +7、權勢 +7、聲望 +7、清譽 +8", prob: 100, action: "evt_dip_pat_merit" },
          { title: "【雪夜煮茶論政結忘年深交】不急求官祿，與清流大老暢論治世良策", meta: "100% 免費 · 結識朝臣（好感 +7）、文才 +2、計謀 +2、聲望 +6", prob: 100, action: "evt_dip_pat_ally" },
          { title: state.revenge?.resolved ? "【懇請移交朝堂秘檔穩固中樞】借御史台舊卷洞悉朝局風向" : "【懇請移交舊案密卷追查真兇】借御史台秘檔直擊黑風寨幕後靠山", meta: state.revenge?.resolved ? "100% 免費 · 政績 +7、計謀 +3、忌憚 -8、聲望 +6" : "100% 免費 · 計謀 +3、忌憚 -8、聲望 +6，血仇線索 +1（已雪恨改獲政績 +7）", prob: 100, action: "evt_dip_pat_clue" }
        ]
      },
      {
        id: "evt_dip_imperial_banquet", category: "hol", tone: "blessing",
        reqCond: () => (state.date.month === 1 || state.date.month === 12) && (effOff >= 4 || (p.nobilityRank || 0) >= 1 || clanRank >= 5 || !!state.isRoyalKin),
        title: "紫宸殿元日大朝會 · 九州世家公推領銜賀表",
        cg: CG_BANNERS.official_chancellor,
        desc: `歲首元日，九州名門與各地刺史節度使雲集紫宸殿朝賀！因${state.clanName}亂世興家、文武兼修且與諸族素有信義，滿殿世家竟公推你代天下衣冠領銜呈上元日賀表！`,
        choices: [
          { title: "【金殿朗聲領銜呈表】氣吞山河誦讀賀表，盡顯當世第一名門氣派", meta: "100% 免費 · 聲望 +8、政績 +7、權勢 +7、心情 +8", prob: 100, action: "evt_dip_ban_lead" },
          { title: "【趁朝會空隙串聯三族簽商約】以朝堂盛名順勢簽訂開春跨郡貨殖大單", meta: "100% 免費 · 銀兩 +170、聲望 +7、三家九州望族關係各 +7", prob: 100, action: "evt_dip_ban_trade" },
          { title: "【謙辭獨功盛讚同僚諸族】滴水不漏贏盡帝王信重與清流美名", meta: "100% 免費 · 清譽 +7、忌憚 -7、後宅和睦 +7、聲望 +7", prob: 100, action: "evt_dip_ban_grace" }
        ]
      },
      {
        id: "evt_hol_heir_dispute", category: "hol", tone: "tradeoff",
        reqCond: () => {
          const aliveKids = state.children.filter(isHomeKid);
          const hasNonLegit = aliveKids.some(c => c.birthStatus && c.birthStatus !== "嫡子");
          const heirObj = aliveKids.find(c => c.id === state.heirId);
          const heirUnsettled = !heirObj || (heirObj.birthStatus && heirObj.birthStatus !== "嫡子" && aliveKids.some(c => !c.birthStatus || c.birthStatus === "嫡子"));
          return hasHall && aliveKids.length >= 2 && hasNonLegit && (curHarmony < 72 || heirUnsettled);
        },
        title: "嫡庶立嗣 · 宗祠長老議儲風波",
        cg: CG_BANNERS.ancestral,
        desc: `${curSeason}祭畢後，幾名講究古禮的旁支族老在宗祠偏廳低聲議論起${state.clanName}下一代世子人選——有人力主恪守「立嫡以長」古法，亦有人讚許府中庶出／外室俊彥才略出眾，內宅與宗族一時眾說紛紜！`,
        choices: [
          { title: "【明言「立賢不立嫡」 · 擇才德最盛者承祧】力排古板陳見，召全族公考文武才略以服眾", meta: `勝算 ${witProb}% · 免費 · 成功聲望 +7、世子全才 +2、權勢 +8；族老不服和睦 -8`, prob: witProb, action: "evt_hol_hd_virtue" },
          { title: "【恪守宗法立嫡古禮 · 同時厚賞諸子安撫人心】耗銀 80 兩分賜各房珍玩書畫，立序而不偏心", meta: "耗銀 80 · 100% 息爭安宅 · 清譽 +7、後宅和睦 +7、聲望 +6", prob: 100, costSilver: 80, action: "evt_hol_hd_ritual" },
          { title: "【召諸子於先祖牌位前結契共誓兄友弟恭】命兄弟同心分掌文武商政，不許門內傾軋", meta: "100% 免費 · 全體在世子嗣文才 +2、計謀 +1，後宅和睦 +7、定力 +6", prob: 100, action: "evt_hol_hd_brother" }
        ]
      },
      {
        id: "evt_hol_steward_audit", category: "hol", tone: "crisis",
        reqCond: () => state.farms.length >= 1 && (state.farms.length + state.shops.length) >= 2 && (curHarmony < 72 || (p.stats.com || 0) < 62 || curComposure < 62),
        title: `莊頭帳目詭異 · 疑似私藏${curSeason === "秋" ? "秋收官租" : "季末田租"}`,
        cg: CG_BANNERS.mansion_courtyard,
        desc: `季末對帳時，你翻出郊外莊頭與鋪面管事呈上的紅藍帳冊，赫然發現田租收成與商號進銷竟對不上三成零頭！管事眼神閃躲、支吾推託年景欠收，顯有趁亂私吞家族公產之嫌！`,
        choices: [
          { title: "【親自帶護院突襲查倉核帳 · 嚴辦貪墨】當場封存糧倉銀櫃清點實數，殺雞儆猴整頓家風", meta: `勝算 ${witProb}% · 免費 · 成功追回贓銀 +150、粗糧 +18、商才 +2、聲望 +6；遭老奴轉移僅損和睦 -6`, prob: witProb, action: "evt_hol_sa_audit" },
          { title: "【密室敲打令其三日內補繳虧空銀】不事張揚免丟名門顏面，逼貪吏悄悄吐出家財", meta: "100% 免費 · 穩追回銀 +105、清譽 +6、計謀 +2", prob: 100, action: "evt_hol_sa_settle" },
          { title: "【念其亂世跟隨多年 · 斥責罰俸留用觀後效】寬仁示恩收買人心，改由親信門客複核月帳", meta: "100% 免費 · 後宅和睦 +7、定力 +6，然略損公銀 -40", prob: 100, action: "evt_hol_sa_forgive" }
        ]
      },
      {
        id: "evt_hol_mine_vein", category: "hol", tone: "blessing",
        reqCond: () => (state.clanMines || []).length >= 1 || state.farms.length >= 1,
        title: "山場富礦新脈 · 礦工鑿石驚現佳料",
        cg: CG_BANNERS.mansion_fortress,
        desc: `好消息快馬傳回府中！你名下山場礦井與邊坡近日鑿開一道極為肥沃的新礦脈，不僅鹽鐵銅玉成色上佳、遠勝往年，連帶周邊商幫也聞風攜定金前來求購！`,
        choices: [
          { title: "【加派匠人趁勢開採出貨 · 搶佔亂世高價】將首批上等礦料直運各郡換取真金白銀", meta: "100% 免費 · 淨賺白銀 +185 兩、商才 +2、聲望 +6", prob: 100, action: "evt_hol_mv_extract" },
          { title: "【挑選頭等珍礦進呈朝廷軍器監與內府】借獻礦表忠換取天子嘉獎與官場青眼", meta: "100% 免費 · 政績 +7、軍功 +7、聲望 +7、朝廷忌憚 -8", prob: 100, action: "evt_hol_mv_tribute" },
          { title: "【厚賞礦工酒肉並加固坑道安全】以仁厚名聲聚攏一流巧匠長駐山場", meta: "100% 免費 · 銀兩 +85、粗糧 +16、清譽 +7、私兵士氣 +8、聲望 +6", prob: 100, action: "evt_hol_mv_reward" }
        ]
      },
      {
        id: "evt_hol_brother_unity", category: "hol", tone: "blessing",
        reqCond: () => state.children.filter(isHomeKid).length >= 2 && curHarmony >= 55,
        title: "兄友弟恭 · 諸子燈下共議興家策",
        cg: CG_BANNERS.study,
        desc: `${curSeason}夜微雨，你經過書齋軒窗時無意聽見府中數名異瞳子弟竟未睡去，正圍坐燭下攤開九州輿圖與家學卷宗，你一言我一語地替${state.clanName}商議${hasCommerce ? "來季商路與科舉切磋" : "科舉經史與興家方略"}，兄弟和睦友愛令你心頭一暖！`,
        choices: [
          { title: "【推門入座親自點評策論 · 鼓勵同窗共勉】傳授家主歷年治家心得，激勵諸子齊頭並進", meta: "100% 免費 · 全體在世子嗣文才 +3、計謀 +2，聲望 +6、後宅和睦 +7", prob: 100, action: "evt_hol_bu_study" },
          { title: hasCommerce ? "【命諸子試理一筆小額商單 · 學以致用】放手讓後輩協理商隊帳目歷練實務" : "【命諸子赴坊市試作小本貨殖 · 學以致用】放手讓後輩實戰操練理財營生", meta: "100% 免費 · 全體在世子嗣商才 +3、銀兩 +125、後宅和睦 +7", prob: 100, action: "evt_hol_bu_trade" },
          { title: "【遣廚下送上熱羹點心 · 闔家笑語至夜深】珍惜亂世天倫之樂，犒賞辛勤上進的孩兒", meta: "100% 免費 · 全體在世子嗣魅力 +2、藝才 +2，家主心情 +9、和睦 +7、體力 +9", prob: 100, action: "evt_hol_bu_feast" }
        ]
      },
      {
        id: "evt_hol_clan_solidarity", category: "hol", tone: "blessing",
        reqCond: () => hasHousehold && curHarmony >= 72 && curComposure >= 55,
        title: "家風清穆 · 闔府上下齊心興業",
        cg: CG_BANNERS.mansion_courtyard,
        desc: `因你治家公允寬嚴並濟，${state.clanName}上下和睦融融、全無豪門內耗傾軋！今日盤點家務時，${hasServants ? "管事、僕役、門客與親族竟自發將本季節省下來的公用銀糧" : "家中親眷與同心幫手竟將本季省下的家用銀糧"}${hasCommerce ? "與商路良策" : "與興家良策"}一併呈上，郡中鄰里皆讚為五季亂世罕見的「義門清風」！`,
        choices: [
          { title: "【設闔府家宴犒賞上下 · 凝聚萬世向心力】與親族、門客及忠僕同席共慶和睦門風", meta: "100% 免費 · 聲望 +7、後宅和睦 +7、清譽 +7、心情 +8、私兵士氣 +8", prob: 100, action: "evt_hol_cs_feast" },
          { title: "【將賢行錄入宗族家訓實錄 · 傳揚九州】樹立清流典範，吸引各方賢才與聯姻世家", meta: "100% 免費 · 聲望 +8、清譽 +7、政績 +7、定力 +6", prob: 100, action: "evt_hol_cs_record" },
          { title: "【順勢采納眾人良策擴充商莊盈餘】將上下齊心轉化為真金白銀與豐收存糧", meta: "100% 免費 · 淨增白銀 +165 兩、粗糧 +22 擔、商才 +2、和睦 +8", prob: 100, action: "evt_hol_cs_expand" }
        ]
      },
      {
        id: "evt_hol_martial_arena", category: "hol", tone: "tradeoff",
        reqCond: () => !p.pregnancy && curSeason === "秋" && ((p.stats.mar || 0) >= 42 || (p.martialExamRank || 0) >= 1 || (state.mansion.martial_yard || 0) >= 1),
        title: "九州武舉演武 · 校場試箭爭鋒",
        cg: CG_BANNERS.war,
        desc: `朝廷與藩鎮為選拔亂世將才，特於${pref.name}城外大校場舉行「秋試武舉演武預賽」，百步穿楊、拉硬弓、馬戰槍棒好手雲集！主考武官見你氣宇軒昂，特遣軍校遞帖邀你登台露一手。`,
        choices: [
          { title: "【挽雕弓連發三箭奪靶心】憑精湛武藝與沉穩心志震懾滿場武生", meta: `勝算 ${combatProb}% · 免費 · 成功武藝 +3、軍功 +7、聲望 +7、私兵士氣 +7；失準微損顏面聲望 -6`, prob: combatProb, action: "evt_hol_ma_shoot" },
          { title: "【披甲下場與武生切磋兵法槍術】以武會友結交寒門猛將與武科同袍", meta: `勝算 ${duelProb}% · 免費 · 成功武藝 +2、計謀 +2、軍功 +7、結識武將名士（好感 +7）；略受擦傷健康 -8`, prob: duelProb, action: "evt_hol_ma_duel" },
          { title: "【捐銀 70 兩設演武彩頭犒賞寒門武士】以世家氣度收攬軍中人心與名望", meta: "耗銀 70 · 100% 聲望 +7、軍功 +7、清譽 +6、私兵士氣 +7", prob: 100, costSilver: 70, action: "evt_hol_ma_sponsor" }
        ]
      },
      {
        id: "evt_hol_rebel_emissary", category: "hol", tone: "tradeoff",
        reqCond: () => (effOff >= 3 || (p.nobilityRank || 0) >= 1 || (state.fief.troops || 0) >= 40) && state.prefectures.some(pr => !pr.pacified && (pr.rebelPower || 0) > 0),
        title: "叛營密使夜至 · 亂軍頭目試探招安",
        cg: CG_BANNERS.chaos,
        desc: `三更微雨，一名蒙面密使悄然自後門遞上密信——原是盤踞未平郡縣的一支亂軍二頭目因缺糧內訌，仰慕${state.clanName}威望，私下試探可否藉你居中斡旋招安，或暗通有無！`,
        choices: [
          { title: "【派辯士入營離間勸降 · 瓦解叛軍勢力】憑計謀與信義分化匪眾，大幅削弱該郡叛力", meta: `勝算 ${witProb}% · 免費 · 成功該郡叛軍勢力 -8、軍功 +7、政績 +7、計謀 +2；談崩招怨聲望 -6`, prob: witProb, action: "evt_hol_re_persuade" },
          { title: "【將計就計設伏夜襲斬首立軍功】趁密使回營之際率精兵夜襲匪營立威", meta: `勝算 ${combatProb}% · 免費 · 成功叛軍勢力 -9、軍功 +7、繳獲銀 +145 兩；中伏受創健康 -7`, prob: combatProb, action: "evt_hol_re_ambush" },
          { title: "【將密信原封密呈郡守朝廷以表孤忠】不涉亂軍私交，穩守清譽與朝廷信重", meta: "100% 免費 · 清譽 +7、政績 +7、朝廷忌憚 -8、聲望 +6", prob: 100, action: "evt_hol_re_report" }
        ]
      },
      {
        id: "evt_hol_child_campaign", category: "hol", tone: "tradeoff",
        reqCond: () => !!campaignChild,
        targetChildId: campaignChild ? campaignChild.id : null,
        title: "子弟請纓從軍 · 邊鎮捷報傳歸",
        cg: CG_BANNERS.war,
        desc: `北疆邊警傳至郡城，府中已成年之異瞳子弟「${campaignChild ? campaignChild.name : "族中俊彥"}」聽聞軍鎮招募世家義勇隨軍平叛，竟連夜擦拭佩劍跪於正堂請纓從軍歷練，欲為${state.clanName}博取軍功爵位！`,
        choices: [
          { title: "【親賜寶甲准其赴邊歷練 · 建功立業】以亂世虎子之姿赴前線助剿流寇", meta: `勝算 ${combatProb}% · 免費 · 成功該子武藝 +3、計謀 +2、軍功 +7、聲望 +7、賞銀 +125 兩；小挫微傷和睦 -4`, prob: combatProb, action: "evt_hol_cc_send" },
          { title: "【留守塢堡統領家將護鄉里】命其駐守自家莊園巡防練兵，穩紮穩打", meta: "100% 免費 · 該子武藝 +2、私兵士氣 +7、後宅和睦 +7、聲望 +6", prob: 100, action: "evt_hol_cc_guard" },
          { title: "【勸其先以文武科舉與策論奠定基業】細說亂世兵凶戰危，先修韜略再圖大業", meta: "100% 免費 · 該子文才 +3、計謀 +3、清譽 +6、定力 +6", prob: 100, action: "evt_hol_cc_study" }
        ]
      },
      {
        id: "evt_hol_inlaw_dowry", category: "hol", tone: "blessing",
        reqCond: () => state.children.some(c => isClanKid(c) && c.spouseName && !c.spouseWidowed) || spousePool.length >= 1,
        title: "姻親盛禮回門 · 親家贈產共興商道",
        cg: CG_BANNERS.mansion_courtyard,
        desc: `吉日晴和，與${state.clanName}結為秦晉之好的姻親望族遣車隊載著滿箱蜀錦、名茶與地契回門致意！親家主事盛讚我族家風清正、待姻親厚道，願藉兩姓之誼共拓九州新商路！`,
        choices: [
          { title: "【合資開拓兩姓聯運商單 · 互利生財】順勢與親家聯手分銷貨物共享厚利", meta: "100% 免費 · 淨賺白銀 +175 兩、商才 +2、聲望 +6、親家世家關係 +8", prob: 100, action: "evt_hol_id_trade" },
          { title: "【收下奩儀回禮並奉還家藏雅玩結深交】禮尚往來鞏固百年門閥世交", meta: "100% 免費 · 實收禮銀 +115 兩、粗糧 +20 擔、清譽 +8、親家關係 +8", prob: 100, action: "evt_hol_id_gift" },
          { title: "【花廳設兩姓同慶雅席 · 闔府共樂】邀親家與正側室子嗣同席暢飲增進情誼", meta: "100% 免費 · 聲望 +7、後宅和睦 +7、心情 +8、情意 +8", prob: 100, action: "evt_hol_id_feast" }
        ]
      },
      {
        id: "evt_hol_clan_counsel", category: "hol", tone: "blessing",
        reqCond: () => hasHall && state.children.some(c => isHomeKid(c) && c.age >= 8) && curHarmony >= 55,
        title: "宗祠夜訓 · 嚴慈並濟改過自新",
        cg: CG_BANNERS.ancestral,
        desc: `夜色沉靜，宗祠香爐青煙嫋嫋。你攜族中年輕子弟於先祖牌位前圍坐長談，溫言細數昔年戰禍流離與白手興家之不易，諸子聽得雙眸發亮、神情肅然，紛紛立志戒除浮躁、潛心成才！`,
        choices: [
          { title: "【秉燭細述創業艱辛 · 啟迪文心明志】教導後輩讀書明理、以德服人", meta: "100% 免費 · 全體在世子嗣文才 +3、計謀 +2，清譽 +7、後宅和睦 +7", prob: 100, action: "evt_hol_cn_virtue" },
          { title: "【帶諸子夜巡塢堡校場 · 磨礪亂世膽略】親授守堡布防與處變不驚之道", meta: "100% 免費 · 全體在世子嗣武藝 +3、商才 +2，私兵士氣 +8、定力 +8", prob: 100, action: "evt_hol_cn_drill" },
          { title: "【分賜宗祠平安玉佩 · 勉其兄友弟恭】令諸子永記同氣連枝、絕不門內相殘", meta: "100% 免費 · 全體在世子嗣好感 +7、魅力 +2，後宅和睦 +7、心情 +8", prob: 100, action: "evt_hol_cn_reward" }
        ]
      },
      {
        id: "evt_hol_edict_opportunity", category: "hol", tone: "tradeoff",
        reqCond: () => socialTier >= 2,
        title: "天子新詔下達 · 九州門閥搶佔先機",
        cg: CG_BANNERS.edict_gate,
        desc: `驛馬飛馳入${pref.name}城門，朝廷頒布之現行天子詔書已張貼於州衙照壁！各方門閥正暗自揣摩聖意、調整產業與仕途布局，此刻搶先順勢而動，最易奪得頭籌！`,
        choices: [
          { title: "【上表附議聖詔 · 爭取朝堂清望與政績】援引經義撰疏盛讚新政，直達天聽", meta: `勝算 ${lawProb}% · 免費 · 成功政績 +7、聲望 +7、忌憚 -6；措辭平平仍得文才 +1`, prob: lawProb, action: "evt_hol_eo_petition" },
          { title: "【撥銀 80 兩搶先押注新政受惠行市】順應詔令風向低價囤貨或廣結官商", meta: "耗銀 80 · 100% 搶佔先機回籠白銀 +185 兩（淨賺 +105 兩）、商才 +2、聲望 +6", prob: 100, costSilver: 80, action: "evt_hol_eo_invest" },
          { title: "【謹遵詔令整飭自家莊園與家學】不爭風頭，紮實打磨內功靜待時機", meta: "100% 免費 · 清譽 +8、定力 +6、後宅和睦 +7", prob: 100, action: "evt_hol_eo_comply" }
        ]
      },
      {
        id: "evt_hol_official_kin", category: "hol", tone: "blessing",
        reqCond: () => state.children.some(c => isHomeKid(c) && !c.abductedByNpcId && c.recommendedOffice) || state.npcs.some(n => isFreeLive(n) && !isBloodFeud(n) && (n.isRetainer || n.isSpouse || n.isSideConsort) && n.recommendedOffice),
        title: "族親外放歸京述職 · 攜朝堂密報登門",
        cg: CG_BANNERS.other_official,
        desc: `${curSeason}風清朗，${state.clanName}蒙舉薦或登科出仕在外的族官趁入京述職之機，特攜各部司密報與地方土儀歸府省親！一門簪纓相聚書齋，令闔府上下倍感榮光！`,
        choices: [
          { title: "【書齋密議朝局動向 · 聯手消解猜忌】交換六部人脈情報，鞏固門閥朝堂聲勢", meta: "100% 免費 · 政績 +7、朝廷忌憚 -7、權勢 +8、聲望 +6", prob: 100, action: "evt_hol_ok_court" },
          { title: "【收下同僚餽贈土儀與商路批文】笑納合乎禮制的俸餘厚禮充實公中家底", meta: "100% 免費 · 白銀 +165 兩、粗糧 +18 擔、商才 +2", prob: 100, action: "evt_hol_ok_gift" },
          { title: "【宗祠設接風家宴 · 勉勵族中晚輩】令全族年輕子弟向在官親長請益問學", meta: "100% 免費 · 後宅和睦 +7、清譽 +7、聲望 +7，全體在世子嗣文才計謀各 +2", prob: 100, action: "evt_hol_ok_banquet" }
        ]
      },
      {
        id: "evt_hol_branch_tribute", category: "hol", tone: "blessing",
        reqCond: () => (state.clanBranches || []).length >= 1,
        title: "外郡別房車馬回京 · 歲貢糧銀滿載入宅",
        cg: CG_BANNERS.mansion_courtyard,
        desc: `十餘輛懸掛${state.clanName}族旗的青帷大車浩浩蕩蕩駛入正門——外郡別院與別房主事如期押送本季盈餘銀糧、地方名產與商情冊籍回府報帳，門庭赫赫生輝！`,
        choices: [
          { title: "【將別房歲貢全數收入義莊族庫生息】厚積百年宗族底蘊，穩固萬世銀底", meta: "100% 免費 · 族庫義莊 +210 兩、聲望 +6、商才 +2", prob: 100, action: "evt_hol_bt_treasury" },
          { title: "【留銀濟用並分撥義糧賑恤鄉鄰】以跨郡財力廣布仁德，贏盡九州清望", meta: "100% 免費 · 現銀 +130 兩、粗糧 +25 擔、清譽 +7、聲望 +7", prob: 100, action: "evt_hol_bt_distribute" },
          { title: "【厚賞押運主事與外郡族親】犒勞遠赴外郡開基立業的親族，凝聚總支向心力", meta: "100% 免費 · 現銀 +95 兩、後宅和睦 +7、私兵士氣 +7、心情 +8", prob: 100, action: "evt_hol_bt_reward" }
        ]
      },
      {
        id: "evt_hol_ministry_impeach", category: "hol", tone: "tradeoff",
        reqCond: () => effOff >= 4,
        title: "六部案牘風雲 · 同僚密函請託覆案",
        cg: CG_BANNERS.other_official,
        desc: `夜色如墨，六部與都察院同僚連夜遣心腹遞來一封加急密卷：一樁牽涉數郡藩鎮軍餉與門閥稅契的大案正待定奪，清流言官與權豪門閥雙方皆在緊盯${state.clanName}的立場！`,
        choices: [
          { title: "【秉公鐵面核查 · 上書清查涉案弊端】堅守法度不徇私情，搏得滿朝清流敬重", meta: "100% 免費 · 清譽 +7、政績 +7、聲望 +7、朝廷忌憚 -8（血仇未雪再得線索 +1）", prob: 100, action: "evt_hol_mi_just" },
          { title: "【居間折衝息事 · 促成各部與世家私下補銀了結】圓滑周旋兩面討好，坐收厚謝", meta: "100% 免費 · 謝銀 +140 兩、政績 +6、隨機友族關係 +7（清譽微降 -3）", prob: 100, action: "evt_hol_mi_mediate" },
          { title: "【借案反彈政敵 · 聯名參劾敵對門閥】趁亂打壓仇敵世家並收歸抄沒銀兩", meta: "100% 免費 · 敵族威勢 -7、權勢 +8、白銀 +100 兩（清譽 -5、朝廷忌憚 +6）", prob: 100, action: "evt_hol_mi_strike" }
        ]
      },
      {
        id: "evt_hol_royal_heir_debate", category: "hol", tone: "tradeoff",
        reqCond: () => effOff >= 4 || (p.nobilityRank || 0) >= 1 || !!state.isRoyalKin,
        title: "洛京御前密議 · 皇儲人選暗潮洶湧",
        cg: CG_BANNERS.edict_gate,
        desc: `五季風雲詭譎，洛京深宮傳出聖上近來龍體微恙、有意早定儲君的消息。溫雅敦厚的嫡長皇子與掌管禁軍的英武皇子兩派皆遣人夜訪${state.clanName}探問口風，一步之差皆關乎百年門閥氣運！`,
        choices: [
          { title: "【力諫立嫡定國本 · 上表支持仁德嫡長皇子】順應宗法大義，贏得皇室與清流雙重倚重", meta: "100% 免費 · 政績 +7、清譽 +7、聲望 +7、洛京宗室關係 +8、忌憚 -6", prob: 100, action: "evt_hol_rh_eldest" },
          { title: "【密挺英武皇子掌軍 · 押注強藩鐵血新君】暗通軍鎮人脈並獲軍資厚賞", meta: "100% 免費 · 軍功 +7、私兵士氣 +7、權勢 +8、密賞白銀 +120 兩（忌憚 +5）", prob: 100, action: "evt_hol_rh_martial" },
          { title: "【稽首稱臣不涉儲爭 · 恪守臣節明哲保身】婉拒兩派拉攏，專心持家以避黨禍", meta: "100% 免費 · 朝廷忌憚 -7、定力 +6、聲望 +6、心情 +8", prob: 100, action: "evt_hol_rh_neutral" }
        ]
      },
      {
        id: "evt_hol_contract_dispute", category: "hol", tone: "tradeoff",
        reqCond: () => state.shops.length >= 1 || (state.tradeContracts || []).length >= 1 || state.resources.silver >= 120,
        title: "九州商路契紛 · 跨郡商隊爭執請斷",
        cg: CG_BANNERS.market,
        desc: `一支滿載蜀錦、茶葉與精鐵的跨郡商隊行抵城中，因亂世道阻延誤交期，與本地買家在牙行前劍拔弩張！雙方久聞${state.clanName}商譽公允，聯名懇請你出面裁斷契紛並擔保押貨。`,
        choices: [
          { title: "【墊銀 60 兩擔保履約 · 秉公調停兩全其美】先代墊倉費平息爭端，事成雙倍奉還並廣結商緣", meta: "耗銀 60 · 100% 收回酬謝銀 +150 兩（淨賺 +90）、商才 +2、清譽 +8、聲望 +6、友族關係 +7", prob: 100, costSilver: 60, action: "evt_hol_cd_arbitrate" },
          { title: "【出資 110 兩整批吃下滯留特產】趁亂低價收購全車名產入庫，擇機跨郡高賣套利", meta: "耗銀 110 · 100% 獲隨機高價特產 3 單位入庫、商才 +2、聲望 +9", prob: 100, costSilver: 110, action: "evt_hol_cd_buyout" },
          { title: "【婉謝介入 · 閉門檢點自家帳冊】亂世多一事不如少一事，穩守家業為先", meta: "100% 免費 · 定力 +5、體力 +7、心情 +5", prob: 100, action: "evt_hol_cd_decline" }
        ]
      },
      {
        id: "evt_hol_rebel_prince_coup", category: "hol", tone: "crisis",
        reqCond: () => effOff >= 3 || (p.nobilityRank || 0) >= 1 || clanRank >= 4,
        title: "藩王起兵逼宮 · 洛京烽煙驟起",
        cg: CG_BANNERS.war,
        desc: `急報自汴洛飛馳而至！鎮守北疆的強藩擁兵數萬直逼洛京宮城，朝廷連夜頒布勤王密詔，藩王使者亦暗攜金帛敲響${state.clanName}側門。這場五季鼎革風雲，一步之差便是萬代榮華或傾覆危機！`,
        choices: [
          { title: "【調兵援護皇室保駕 · 恪守臣節平亂】舉旗馳援洛京天子，立下護國首功", meta: `勝算 ${marProb}% · 免費 · 成功軍功 +7、聲望 +8、清譽 +7、洛京宗室關係 +8、忌憚 -7（計入從龍定策）；小挫仍獲清譽 +6`, prob: marProb, action: "evt_hol_rpc_defend" },
          { title: "【暗通強藩從龍改朝 · 押注新朝權柄】借機助新主登基改元，博取滔天富貴與軍權", meta: `勝算 ${witProb}% · 免費 · 成功立即改朝換代、賞銀 +190 兩、軍功 +7、權勢 +7（計入從龍定策）；敗露忌憚 +7、清譽 -7`, prob: witProb, action: "evt_hol_rpc_back" },
          { title: "【緊閉塢堡中立保境 · 靜觀皇城易主】不涉刀兵黨禍，加固城防囤糧護全族安泰", meta: "100% 免費 · 定力 +8、私兵士氣 +8、備荒粗糧 +15 擔", prob: 100, action: "evt_hol_rpc_fortify" }
        ]
      },
      {
        id: "evt_hol_child_heroism", category: "hol", tone: "blessing",
        reqCond: () => state.children.some(c => isHomeKid(c) && c.age >= 12),
        title: "族嗣外出行俠 · 仗義救困傳美名",
        cg: CG_BANNERS.mansion_courtyard,
        desc: `捷報傳回祖宅：族中少年英才外出遊歷或駐守別房途中，巧遇流寇當街欺壓孤苦商旅與寒門書生，竟毫不畏懼挺身揮劍喝退惡徒，救下滿車貨銀與書卷，一時傳遍郡城街巷！`,
        choices: [
          { title: "【宗祠公開嘉勉並厚賞行資 · 弘揚俠義家風】大讚子嗣英氣，令闔族倍增榮光", meta: "100% 免費 · 該子武藝 +3、魅力 +2、親情 +7，全族聲望 +7、清譽 +7", prob: 100, action: "evt_hol_ch_praise" },
          { title: "【順勢邀獲救商旅與才俊入府敘恩】將義舉化作人脈商緣，雙喜臨門", meta: "100% 免費 · 獲謝銀 +135 兩、結識名士好感 +7、該子商才 +3", prob: 100, action: "evt_hol_ch_recruit" },
          { title: "【溫言勉勵並賜配護衛叮囑戒急用忍】愛護子嗣安危，教其智勇兼備方行長遠", meta: "100% 免費 · 該子計謀 +3、文才 +2、家主定力 +6、後宅和睦 +7", prob: 100, action: "evt_hol_ch_caution" }
        ]
      },
      {
        id: "evt_hol_guild_boom", category: "hol", tone: "blessing",
        reqCond: () => state.shops.length >= 1 || state.farms.length >= 1,
        title: "百業旺市契機 · 商鋪農莊旺季大豐",
        cg: CG_BANNERS.market,
        desc: `九州漕運開閘暢通、風調雨順，${state.clanName}名下城中商肆客似雲來、郊外農莊稻浪翻金！各地掌櫃與莊頭齊齊抬著紅封帳冊趕回祖宅報捷，正是擴大基業的大好時機！`,
        choices: [
          { title: "【即時結算旺市紅利充實公庫】按現有商鋪農莊規模立刻提領大筆現銀", meta: "100% 免費 · 獲現銀 110 + 每鋪 35 + 每莊 30 兩、商才 +2", prob: 100, action: "evt_hol_gb_dividend" },
          { title: "【趁旺市免銀擴建一處商鋪或農莊規模】將旺季盈餘原地轉為永久產業升級", meta: "100% 免費 · 隨機令 1 間未滿級商鋪 +1 級或 1 座未滿級農莊 +1 頃（並添佃 4 戶）、聲望 +6", prob: 100, action: "evt_hol_gb_reinvest" },
          { title: "【開倉設席犒賞全體夥計佃農與門客】與下屬共享豐收，凝聚向心並添存糧", meta: "100% 免費 · 粗糧 +25 擔、後宅和睦 +7、清譽 +7、所有在世門客好感 +7", prob: 100, action: "evt_hol_gb_feast" }
        ]
      },
      {
        id: "evt_hol_steward_yearend", category: "hol", tone: "tradeoff",
        reqCond: () => (curSeason === "冬" || curMonth >= 11) && state.shops.length >= 1 && (state.shops.length >= 2 || state.npcs.some(n => isFreeLive(n) && !isBloodFeud(n) && n.isRetainer)),
        title: "歲末總管清查 · 商號掌櫃獻策革新",
        cg: CG_BANNERS.market,
        desc: `歲末核帳之際，府中總管與名下商肆掌櫃聯名呈上一本朱筆革新策：提議統一各鋪採辦渠道並推行分紅賞罰，以杜絕浮報耗損並大幅拉升客源！`,
        choices: [
          { title: "【斥資 75 兩推行聯號採辦分紅新制】先行墊資革新帳務，讓掌櫃與門客共享紅利", meta: "耗銀 75 · 100% 回流白銀 +165 兩（淨賺 +90）、商才 +2、聲望 +6、在世門客好感 +8", prob: 100, costSilver: 75, action: "evt_hol_sa_reform" },
          { title: "【鐵腕稽核追回歷年浮報耗損銀】逐筆嚴查舊帳追繳漏銀，嚴肅商號紀律", meta: "100% 免費 · 追回白銀 +120 兩、計謀 +2、清譽 +6（心情微降 -4）", prob: 100, action: "evt_hol_sa_strict" },
          { title: "【穩字當頭嘉勉掌櫃維持舊制】亂世以穩為貴，小額分紅安撫人心", meta: "100% 免費 · 結餘白銀 +55 兩、定力 +6、後宅和睦 +8", prob: 100, action: "evt_hol_sa_steady" }
        ]
      },
      {
        id: "evt_hol_academy_showcase", category: "hol", tone: "blessing",
        reqCond: () => state.children.some(c => isHomeKid(c) && c.age >= 5) || (state.mansion.school || 0) >= 1,
        title: "私塾歲試匯演 · 郡中名儒登門觀學",
        cg: CG_BANNERS.study,
        desc: `晨霧初散，郡中書院山長與兩位清流大儒聽聞${state.clanName}私塾書聲清朗、族中子弟與門生才思敏捷，特遞帖前來觀課考校，滿城文士皆翹首以盼！`,
        choices: [
          { title: "【大開書院請名儒公開考校指點】令全族子嗣與門生登台論經賦詩，名震文壇", meta: "100% 免費 · 全體在世子嗣文才 +3/藝才 +2、在學門生進度 +2、聲望 +7、清譽 +7", prob: 100, action: "evt_hol_as_host" },
          { title: "【備銀 50 兩設蘭亭雅席廣結清流】藉觀學盛事宴請名儒與翰林才俊", meta: "耗銀 50 · 100% 聲望 +7、政績 +7、文才 +2、結識清流名士好感 +7", prob: 100, costSilver: 50, action: "evt_hol_as_banquet" },
          { title: "【謙辭喧囂僅奉清茶請益家學心得】低調虛心向大儒請教治學之道", meta: "100% 免費 · 文才 +2、計謀 +2、後宅和睦 +7、心情 +7", prob: 100, action: "evt_hol_as_humble" }
        ]
      },
      {
        id: "evt_hol_branch_feast", category: "hol", tone: "blessing",
        reqCond: () => (state.clanBranches || []).length >= 1,
        title: "外郡別房報喜 · 跨郡商旅同慶立碑",
        cg: CG_BANNERS.mansion_courtyard,
        desc: `${state.clanName}設於外郡的別院多年來平抑糧價、義助往來客商，善名遠播他鄉！今日該郡商會聯名遣使送來「德澤他鄉」青石賀匾與豐厚土儀，令門庭生光！`,
        choices: [
          { title: "【欣然受匾並令別房續辦義市】收下商會厚禮並嘉勉駐外親族", meta: "100% 免費 · 白銀 +150 兩、聲望 +7、清譽 +7、所有別房房主魅力商才各 +2", prob: 100, action: "evt_hol_bf_accept" },
          { title: "【將商會賀禮悉數折購軍糧運回祖宅】化虛名為實糧，厚積亂世防荒之本", meta: "100% 免費 · 粗糧 +32 擔、清譽 +7、聲望 +8、朝廷忌憚 -6", prob: 100, action: "evt_hol_bf_charity" },
          { title: "【借慶典遍邀該郡望族聯誼修好】趁勢深化跨郡世家交情", meta: "100% 免費 · 隨機 2 家非匪世家關係各 +8、聲望 +7、情意 +7", prob: 100, action: "evt_hol_bf_ally" }
        ]
      },
      {
        id: "evt_hol_fief_harvest", category: "hol", tone: "blessing",
        reqCond: () => (p.nobilityRank || 0) >= 1 && curSeason === "秋",
        title: "封邑秋收報捷 · 義倉榷場盈餘進京",
        cg: CG_BANNERS.fief_stronghold,
        desc: `百輛懸掛爵府徽旗的大車魚貫駛入大門——受封食邑的長史押送本季封地秋稅與榷場羨餘回府報帳，並呈上封邑百姓聯名敬獻的清德萬民傘！`,
        choices: [
          { title: "【將封邑羨餘全數納入義莊族庫生息】厚積萬世門閥銀底，穩固百年傳承", meta: "100% 免費 · 族庫義莊 +220 兩、聲望 +7、商才 +2", prob: 100, action: "evt_hol_fh_treasury" },
          { title: "【折購軍糧入倉並犒軍操演私兵】趁秋收充實戰備糧草與軍威", meta: "100% 免費 · 粗糧 +35 擔、私兵士氣 +7、軍功 +7", prob: 100, action: "evt_hol_fh_granary" },
          { title: "【宣諭封邑減免來季三成雜稅與民同慶】以仁德廣收封地民心與清望", meta: "100% 免費 · 清譽 +7、聲望 +8、朝廷忌憚 -8、後宅和睦 +8", prob: 100, action: "evt_hol_fh_remit" }
        ]
      },
      {
        id: "evt_hol_child_courtship", category: "hol", tone: "tradeoff",
        reqCond: () => state.children.some(c => isHomeKid(c) && c.age >= 16 && (!c.spouseName || c.spouseWidowed)),
        title: "望族媒官登門 · 替族中成年子嗣求親",
        cg: CG_BANNERS.clan_summit,
        desc: `晨間喜鵲登枝，郡中一戶底蘊深厚的名門望族特遣媒官攜紅箋厚禮上門，稱自家適齡俊彥傾慕${state.clanName}成年異瞳子嗣的風儀才學已久，願免去我方聘銀、反奉厚禮懇請締結婚好！`,
        choices: [
          { title: "【爽快應允良緣 · 免聘成婚並收望族賀儀】既省聘銀又結高門強援，喜事臨門", meta: "100% 免費 · 免費替成年子嗣成婚並額外倒賺賀銀 +110 兩、聲望 +7、友族關係 +7！", prob: 100, action: "evt_hol_cc_accept" },
          { title: "【設文武考題當堂考校來親才俊】先驗對方門風與真才實學再定去留", meta: `勝算 ${witProb}% · 免費 · 成功收敬師賀銀 +140 兩、清譽 +8、該子才學 +3；平手聲望 +9`, prob: witProb, action: "evt_hol_cc_test" },
          { title: "【婉稱子嗣尚須專心功業 · 禮謝辭退】寧缺毋濫，留待日後精挑更合心意之選", meta: "100% 免費 · 清譽 +6、該子文才計謀各 +2、家主定力 +5", prob: 100, action: "evt_hol_cc_polite" }
        ]
      },
      {
        id: "evt_hol_garrison_inspection", category: "hol", tone: "tradeoff",
        reqCond: () => (state.fief.troops || 0) >= 40 || (socialTier >= 2 && hasWall && (state.guards || 0) >= 3),
        title: "御前校閱私兵 · 兵部侍郎臨陣巡營",
        cg: CG_BANNERS.war,
        desc: `旌旗獵獵，兵部巡邊大員突至本郡校閱各家塢堡部曲與封地私兵！軍陣整齊可博御前嘉獎與重賞軍功，若露怯或逾制則恐招兵部猜忌！`,
        choices: [
          { title: "【甲冑鮮明堂堂演陣受閱 · 展露世家雄風】親登點將台指揮合陣，震撼全場", meta: `勝算 ${combatProb}% · 免費 · 成功軍功 +7、聲望 +8、賞銀 +160 兩、士氣 +7；小失仍得軍功 +6`, prob: combatProb, action: "evt_hol_gi_parade" },
          { title: "【備酒饌 70 兩宴請巡營大員圓滑過關】花銀打點軍府上下，化險為夷", meta: "耗銀 70 · 100% 朝廷忌憚 -7、政績 +7、聲望 +6", prob: 100, costSilver: 70, action: "evt_hol_gi_banquet" },
          { title: "【斂芒示弱 · 僅呈守堡義勇名冊免遭猜忌】以低調恭謹自保，打消朝廷疑慮", meta: "100% 免費 · 朝廷忌憚 -7、清譽 +8、定力 +6", prob: 100, action: "evt_hol_gi_humble" }
        ]
      },
      {
        id: "evt_hol_tablet_engrave", category: "hol", tone: "blessing",
        reqCond: () => (state.mansion.ancestral_hall || 0) >= 1,
        title: "宗祠重修玉牒 · 遠房族老獻舊譜",
        cg: CG_BANNERS.ancestral,
        desc: `一名鬚髮皆白的遠房老宗親千里迢迢捧著一卷戰前藏於佛寺夾壁的舊世家譜牒登門拜見！譜中詳載先祖字輩淵源與舊時世交名錄，令宗祠香火更添厚重底蘊！`,
        choices: [
          { title: "【焚香迎譜入祠 · 刻石昭明世代字輩】將舊譜補入宗祠玉牒，凝聚全族歸屬", meta: "100% 免費 · 聲望 +8、清譽 +7、後宅和睦 +8、心情 +7", prob: 100, action: "evt_hol_te_engrave" },
          { title: "【設雅席 60 兩盛情款待老宗親並聯誼舊世交】趁機重拾戰前名門商脈與交情", meta: "耗銀 60 · 100% 聲望 +7、商才 +2、情意 +8、隨機友好世家關係 +8", prob: 100, costSilver: 60, action: "evt_hol_te_feast" },
          { title: "【親筆謄錄舊譜史料珍藏於藏書閣】細考先人處世方略與官場筆記，以史為鑑", meta: "100% 免費 · 文才 +3、計謀 +2、清譽 +8、聲望 +6", prob: 100, action: "evt_hol_te_archive" }
        ]
      },
      {
        id: "evt_hol_disaster_refugee", category: "hol", tone: "tradeoff",
        reqCond: () => hasHome || clanRank >= 2,
        title: "鄰郡災民湧城 · 設粥棚抑或閉門自保",
        cg: CG_BANNERS.chaos,
        desc: `鄰近州郡連遭旱蝗流離失所，數百衣衫襤褸的災民湧至${pref.name}城門外乞食！開倉施粥賑濟可贏得全城清望與朝廷政績，招納壯丁可充實農莊，然倉糧有限亦須量力而行！`,
        choices: [
          { title: "【開倉取糧 20 擔於門前搭棚施粥賑災】以世家仁厚之心救濟流離蒼生", meta: "需糧草≥20 · 100% 零銀耗 · 聲望 +8、清譽 +7、政績 +7、朝廷忌憚 -8", prob: 100, action: "evt_hol_dr_porridge" },
          { title: "【出銀 65 兩以工代賑雇流民壯丁整修莊園】既活饑民又添田莊勞力，一舉兩得", meta: "耗銀 65 · 100% 農莊添佃 +3 人（無莊則購回粗糧 +18 擔）、商才 +2、聲望 +6", prob: 100, costSilver: 65, action: "evt_hol_dr_hire" },
          { title: "【緊閉宅門增派護院巡邏自保】亂世當以本族安危為先，不貿然動用存糧", meta: "100% 免費 · 糧銀無損、家主定力 +6（清譽微降 -3）", prob: 100, action: "evt_hol_dr_guard" }
        ]
      },
      {
        id: "evt_hol_family_reward_feast", category: "hol", tone: "blessing",
        reqCond: () => (curSeason === "冬" || curMonth >= 11) && (state.children.some(c => isHomeKid(c) && !c.abductedByNpcId) || state.npcs.some(n => isFreeLive(n) && !isBloodFeud(n) && n.isRetainer)),
        title: "歲末家主頒賞 · 滿府上下翹首以盼",
        cg: CG_BANNERS.mansion_courtyard,
        desc: `臘梅初綻，府中帳房結清一季收支，家僕早已將成匹錦緞、端溪筆墨與賀歲紅封擺滿正廳長案。族中子嗣、門客與正側室齊聚花廳，等候家主主持歲末頒賞大禮！`,
        choices: [
          { title: "【擲銀 90 兩遍賞滿府子嗣、門客與正側室】恩威並施厚賞功臣，全族上下同心", meta: "耗銀 90 · 100% 全體子嗣親情 +7、正側室與門客好感 +7、後宅和睦 +7、聲望 +7", prob: 100, costSilver: 90, action: "evt_hol_fr_generous" },
          { title: "【依文武課業實績獎掖族中英才】以書畫兵法勉勵上進，激發子弟向學之心", meta: "100% 免費 · 全體在世子嗣文武各 +2、門客好感 +8、聲望 +6、政績 +6", prob: 100, action: "evt_hol_fr_merit" },
          { title: "【手書勉語贈予眾人並宣導勤儉家風】以清廉克己垂範後輩，盈餘歸入公庫", meta: "100% 免費 · 節省公銀 +50 兩、清譽 +8、定力 +6、和睦 +6", prob: 100, action: "evt_hol_fr_frugal" }
        ]
      },
      {
        id: "evt_hol_tablet_vision", category: "hol", tone: "blessing",
        reqCond: () => (state.mansion.ancestral_hall || 0) >= 1,
        title: "宗祠香火顯靈 · 牌位金光示兆",
        cg: CG_BANNERS.ancestral,
        desc: `朔日晨霧未散，你獨步走進世家宗祠添香時，只見供桌長明燈無風自盛，縷縷青煙筆直盤旋於先祖牌位之間久久不散！守祠老僕驚喜跪稟，稱此乃先靈垂佑門庭大興之吉兆！`,
        choices: [
          { title: "【鳴鐘率闔府族人虔誠叩拜祈福】共沐先靈餘澤，凝聚一門同心之氣", meta: "100% 免費 · 聲望 +7、幸運 +2、清譽 +8、後宅和睦 +7", prob: 100, action: "evt_hol_tv_bow" },
          { title: "【撥銀 50 兩請良匠重描先祖牌位金漆】修繕供龕香案以彰慎終追遠之德", meta: "耗銀 50 · 100% 聲望 +8、清譽 +7、全體在世子嗣文才各 +2", prob: 100, costSilver: 50, action: "evt_hol_tv_inscribe" },
          { title: "【靜坐宗祠細誦先祖遺訓手札】於靜謐香火間悟得治家處世深意", meta: "100% 免費 · 文才 +2、計謀 +2、家主定力 +8、聲望 +6", prob: 100, action: "evt_hol_tv_study" }
        ]
      },
      {
        id: "evt_hol_spy_intercept", category: "hol", tone: "tradeoff",
        reqCond: () => state.npcs.some(n => isFreeLive(n) && !isBloodFeud(n) && !n.pregnancy && n.isRetainer && n.retainerDuty === "spy"),
        title: "暗夜鴿哨密報 · 截獲藩鎮軍商密函",
        cg: CG_BANNERS.market,
        desc: `三更時分，府中暗線於城西驛道截獲一封臘封密函，內裡既詳載鄰鎮叛軍糧道破綻，又暗藏明春江南絲米調撥的內部差價！這封燙手密函該呈朝廷、藉以套利，還是趁早焚毀明哲保身？`,
        choices: [
          { title: "【連夜密呈兵部與朝廷立大功】以軍情報國換取實打實的朝堂資本", meta: "100% 免費 · 政績 +7、軍功 +7、朝廷忌憚 -7、聲望 +7", prob: 100, action: "evt_hol_si_court" },
          { title: "【搶先按密函抄底緊俏商貨套利】暗中吃下差價充實家族私庫", meta: "100% 免費 · 淨賺白銀 +185 兩、商才 +3（清譽微降 -4）", prob: 100, action: "evt_hol_si_trade" },
          { title: "【投入火盆焚毀絕口不提免捲黨爭】深知亂世鋒芒太露易招禍，清靜自守", meta: "100% 免費 · 朝廷忌憚 -8、定力 +8、清譽 +6、心情 +6", prob: 100, action: "evt_hol_si_burn" }
        ]
      },
      {
        id: "evt_hol_yearend_audit", category: "hol", tone: "tradeoff",
        reqCond: () => (curSeason === "冬" || curMonth >= 11) && (state.shops.length >= 1 || state.farms.length >= 1),
        title: "歲末大帳盤點 · 掌櫃呈報盈虧紅冊",
        cg: CG_BANNERS.study,
        desc: `歲律將終，各處商鋪掌櫃與莊頭齊聚大廳，將厚厚一疊朱筆總帳呈至案前。今年時局起伏，幾家老號頗有羨餘，卻也查出兩筆經手夥計報帳含糊之處，全憑家主一念裁決！`,
        choices: [
          { title: "【撥銀 75 兩遍發歲末雙薪賞勵忠良】重賞實幹掌櫃夥計，令眾人心悅誠服", meta: "耗銀 75 · 100% 聲望 +7、商才 +3、後宅和睦 +7、心情 +7", prob: 100, costSilver: 75, action: "evt_hol_ya_bonus" },
          { title: "【秉燭親核細帳追回浮報餘銀】一絲不苟理清公中帳目，杜絕侵吞弊病", meta: `勝算 ${comProb}% · 免費 · 成功追回白銀 +150 兩、商才 +2、計謀 +2；略耗心神心情 -6 仍追回 +45 兩`, prob: comProb, action: "evt_hol_ya_inspect" },
          { title: "【將盈餘紅利折購米糧捐入縣中義倉】化商財為清望與糧儲，澤被鄉里", meta: "100% 免費 · 粗糧 +22 擔、清譽 +7、聲望 +7、朝廷忌憚 -6", prob: 100, action: "evt_hol_ya_charity" }
        ]
      },
      {
        id: "evt_hol_academy_lecture", category: "hol", tone: "blessing",
        reqCond: () => p.stats.lit >= 50 || (state.mansion.school || 0) >= 1,
        title: "名山書院大儒過境 · 登門講學論道",
        cg: CG_BANNERS.academy_courtyard,
        desc: `白鹿與岳麓書院一位德高望重的白髮山長遊歷途經${pref.name}，耳聞${state.clanName}書香傳家、禮賢下士，特遞上名刺願於府中客座論學半日，滿城讀書人聞風爭相求見！`,
        choices: [
          { title: "【撥銀 55 兩設講壇延請大儒開講經義】廣邀族中子嗣與城中士子共聽聖賢微言", meta: "耗銀 55 · 100% 聲望 +8、文才 +2、清譽 +7、全體在世子嗣文才各 +2", prob: 100, costSilver: 55, action: "evt_hol_al_host" },
          { title: "【親自與大儒坐而論道切磋策論】憑自身學識縱談五季治亂得失，名動文壇", meta: `勝算 ${litProb}% · 免費 · 成功文才 +3、聲望 +7、政績 +7；切磋平手亦得文才 +1、聲望 +9`, prob: litProb, action: "evt_hol_al_debate" },
          { title: "【奉上明前新茶與先朝抄本結清雅善緣】不尚虛名，以誠意換取文林推重", meta: "100% 免費 · 清譽 +8、聲望 +6、結識文壇名士好感 +7", prob: 100, action: "evt_hol_al_gift" }
        ]
      },
      {
        id: "evt_hol_opera_patron", category: "hol", tone: "tradeoff",
        reqCond: () => !!(state.clanTroupe && state.clanTroupe.formed),
        title: "藩鎮權貴點戲祝壽 · 借調府中梨園名角",
        cg: CG_BANNERS.teahouse_salon,
        desc: `鄰郡一位位高權重的節度使幕僚親攜重禮登門，盛讚${state.clanName}戲台花廳絲竹雅韻冠絕一時，懇請借調府中樂師戲班赴大壽雅集演戲三齣，出手闊綽卻也暗藏結交試探！`,
        choices: [
          { title: "【欣然應允赴壽宴獻藝 · 廣結權貴商脈】盛裝排演拿手好戲，滿堂喝彩賞金如雨", meta: "100% 免費 · 獲厚賞白銀 +165 兩、友好世家關係 +8、聲望 +6、藝才 +2", prob: 100, action: "evt_hol_op_accept" },
          { title: "【連夜新編忠義清流話本獻演勸善】借戲文針砭時弊頌揚仁義，驚艷全場清流", meta: "100% 免費 · 清譽 +7、政績 +7、聲望 +7、藝才 +2", prob: 100, action: "evt_hol_op_compose" },
          { title: "【婉詞謝絕稱府樂僅供家宴清賞不外借】守住門庭格調，留於府中與家人共聽雅曲", meta: "100% 免費 · 定力 +6、後宅和睦 +8、清譽 +6、心情 +8", prob: 100, action: "evt_hol_op_decline" }
        ]
      },
      {
        id: "evt_hol_clan_heir_feast", category: "hol", tone: "blessing",
        reqCond: () => state.children.some(c => isHomeKid(c) && c.age >= 12),
        title: "宗族冠禮家宴 · 族中少年初顯崢嶸",
        cg: CG_BANNERS.ancestral,
        desc: `府中年長異瞳子嗣初長成、氣度日漸卓然。宗老與親故商議趁良辰吉日於祖宅為少年子弟舉辦古風冠禮雅宴，既告慰先祖，亦向九州望族昭示${state.clanName}後繼有人！`,
        choices: [
          { title: "【耗銀 70 兩依古禮設冠禮盛筵廣邀賓朋】玉冠束髮、笙磬同音，令少主名揚郡城", meta: "耗銀 70 · 100% 聲望 +8、清譽 +7、後宅和睦 +7、少年子嗣文武商計各 +2", prob: 100, costSilver: 70, action: "evt_hol_hf_ceremony" },
          { title: "【親賜家藏古劍與兵法孤本勉其建功立業】以實學真功夫砥礪後輩成器", meta: "100% 免費 · 少年子嗣武藝計謀各 +3、親情 +7、聲望 +6", prob: 100, action: "evt_hol_hf_sword" },
          { title: "【於宗祠行簡樸清雅冠禮戒奢崇儉】省下筵席公費並垂範勤儉家風", meta: "100% 免費 · 省銀 +40 兩、清譽 +8、少年子嗣文才 +2、定力 +6", prob: 100, action: "evt_hol_hf_humble" }
        ]
      },
      {
        id: "evt_hol_guild_auction", category: "hol", tone: "tradeoff",
        reqCond: () => state.shops.length >= 1,
        title: "九州商會暗標 · 官引茶鹽競價",
        cg: CG_BANNERS.market,
        desc: `九州商會突釋一批跨郡官引茶鹽配額，城中幾家豪商暗地串聯抬價意欲壟斷商路。總會掌事特遣人遞帖，邀${state.clanName}入席表態！`,
        choices: [
          { title: "【豪擲 90 兩定金獨力搶標官引】以雄厚銀力壓服豪商，奪下今季頭彩配額", meta: "耗銀 90 · 100% 轉手獲利實收 +185 兩（淨賺 +95）、商會貢獻 +9、商才 +2、聲望 +6", prob: 100, costSilver: 90, action: "evt_hol_ga_bid" },
          { title: "【聯合九州友族合股均利共贏】廣邀友好門閥聯手承標，穩固商盟交情", meta: "100% 免費 · 商會貢獻 +8、友好世家關係 +7、聲望 +6、白銀 +65 兩", prob: 100, action: "evt_hol_ga_ally" },
          { title: "【當眾揭發豪商囤積抬價私弊】秉公直諫整肅商風，博取清流與官府盛讚", meta: "100% 免費 · 清譽 +7、聲望 +6、朝廷忌憚 -5、商會貢獻 +7", prob: 100, action: "evt_hol_ga_expose" }
        ]
      },
      {
        id: "evt_hol_elder_mentorship", category: "hol", tone: "blessing",
        reqCond: () => (p.officialRank || 0) >= 2 || !!p.retiredOfficial || (state.elderStatesmanLegacy?.count || 0) >= 1,
        title: "門生故吏登門 · 執禮拜謁問策",
        cg: CG_BANNERS.other_official,
        desc: `昔年曾受${state.clanName}提攜或同榜相交的多位朝堂門生與郡縣故吏趁休沐攜帖登門，既感念門庭清望恩澤，亦願於朝野內外為宗族鼎力相助！`,
        choices: [
          { title: "【設青茶雅席傾囊授策提攜後進】點撥時政利弊並喚族中子嗣旁聽受教", meta: "100% 免費 · 政績 +7、聲望 +7、清譽 +6、全體在世子嗣文才與計謀各 +1", prob: 100, action: "evt_hol_em_counsel" },
          { title: "【託請門生於朝堂暗護家業並理商稅】借故吏人脈消弭猜忌兼收節儀厚禮", meta: "100% 免費 · 朝廷忌憚 -7、禮銀 +115 兩、權勢 +6、聲望 +6", prob: 100, action: "evt_hol_em_network" },
          { title: "【婉謝重禮只留清茶勉以守正廉明】以儒雅長者風範傳譽士林", meta: "100% 免費 · 清譽 +7、後宅和睦 +8、心情 +7、定力 +6", prob: 100, action: "evt_hol_em_humble" }
        ]
      },
      {
        id: "evt_hol_guild_smuggle_crisis", category: "hol", tone: "crisis",
        reqCond: () => state.shops.length >= 1 || (state.clanBranches || []).length >= 1,
        title: "關津私鹽風波 · 商隊連坐受查",
        cg: CG_BANNERS.canal_caravan,
        desc: `一艘夾帶私鹽的商船在渡口遭巡檢司查扣，船主慌亂間竟攀咬曾與${state.clanName}商號合船搭貨！若不速作處置，商會信譽與朝堂清名皆恐受累！`,
        choices: [
          { title: "【出銀 75 兩配合官府覆帳自清】主動公開歷月貨單並捐銀補稅以示磊落", meta: "耗銀 75 · 100% 徹底洗清嫌疑 · 商會貢獻 +8、清譽 +8、忌憚 -6、聲望 +6", prob: 100, costSilver: 75, action: "evt_hol_gs_clean" },
          { title: "【親赴渡口憑商計辨偽反將一軍】當場指破偽造貨單破綻，力保商路無損", meta: `勝算 ${comProb}% · 免費 · 成功獲賠禮銀 +95 兩、商會貢獻 +9、商才 +2；失敗遭暫罰 -65 兩、清譽 -4`, prob: comProb, action: "evt_hol_gs_negotiate" },
          { title: "【壯士斷腕暫停該線貨運避開風頭】寧棄眼前微利亦不捲入官司旋渦", meta: "100% 免費 · 暫損周轉銀 -45 兩，保住清譽 +4、不增朝廷忌憚、定力 +5", prob: 100, action: "evt_hol_gs_cut" }
        ]
      },
      {
        id: "evt_hol_library_rare_scroll", category: "hol", tone: "blessing",
        reqCond: () => (state.mansion.library || 0) >= 1 || (state.mansion.school || 0) >= 1,
        title: "孤本秘籍現世 · 藏書閣奇緣",
        cg: CG_BANNERS.study,
        desc: `一名流落江南的舊朝翰林書商抱著一匣前朝秘閣精刻孤本叩響${state.clanName}府門，聽聞貴府重建書樓重文尚學，願以平價相讓，不令善本流落市井！`,
        choices: [
          { title: "【出銀 80 兩購藏孤本入閣永存】充實世家文脈並供後世子嗣借閱研讀", meta: "耗銀 80 · 100% 聲望 +7、清譽 +8、文才計謀各 +2（藏書閣有空位再自動入庫一冊傳世典籍）", prob: 100, costSilver: 80, action: "evt_hol_lr_buy" },
          { title: "【延請書生連夜抄校留存副卷】免費備茶禮請書商容許門下抄錄傳學", meta: "100% 免費 · 全體在世子嗣文才 +2、計謀 +1，家族聲望 +6、文才 +1", prob: 100, action: "evt_hol_lr_copy" },
          { title: "【居中引薦轉售京華藏書望族】成人之美同時賺取居間紅封與門閥交情", meta: "100% 免費 · 賺佣銀 +145 兩、商才 +2、友好世家關係 +7", prob: 100, action: "evt_hol_lr_broker" }
        ]
      },
      {
        id: "evt_hol_advisor_summons", category: "hol", tone: "tradeoff",
        reqCond: () => state.npcs.some(n => isFreeLive(n) && !isBloodFeud(n) && n.isRetainer),
        title: "藩鎮高官密聘幕僚 · 智囊外交博弈",
        cg: CG_BANNERS.other_official,
        desc: `鄰郡望族高官聞聽${state.clanName}府中門客人才濟濟、智計過人，特遣心腹持重金名帖登門，欲商借一位高才門客客座幕府三月參贊軍政要務！`,
        choices: [
          { title: "【慨允借賢客座幕府結下厚誼】遣門客暫赴客席獻策，以智囊聯通權貴", meta: "100% 免費 · 獲厚謝銀 +155 兩、聲望 +6、權勢 +6、友好世家關係 +7", prob: 100, action: "evt_hol_as_lend" },
          { title: "【暗授錦囊反探朝局軍政機密】借機派心腹細查各方虛實以握先機", meta: `勝算 ${witProb}% · 免費 · 成功政績 +7、軍功 +7、朝廷忌憚 -8；敗露忌憚 +8、清譽 -4`, prob: witProb, action: "evt_hol_as_counter" },
          { title: "【耗銀 50 兩厚賞留賢婉拒外借】明確宣示門客乃自家股肱，不假外人", meta: "耗銀 50 · 100% 全體門客好感 +7、後宅和睦 +8、定力 +6、聲望 +6", prob: 100, costSilver: 50, action: "evt_hol_as_keep" }
        ]
      },
      {
        id: "evt_hol_book_worm_fire", category: "hol", tone: "crisis",
        reqCond: () => (state.date.season === "春" || state.date.season === "夏") && ((state.mansion.library || 0) >= 1 || hasHall),
        title: "梅雨返潮書蠹生 · 書樓玉牒告急",
        cg: CG_BANNERS.mansion_courtyard,
        desc: `連旬霪雨潮氣滲入書樓與宗祠書架，管家急報數函珍貴典籍與族譜抄本已有返潮生蠹跡象！若不即刻處置，百年文脈恐毀於一旦！`,
        choices: [
          { title: "【耗銀 60 兩急購芸草樟木連夜烘曬】延請裝裱名匠逐卷去潮防蠹，保善本完好", meta: "耗銀 60 · 100% 典籍完好無損 · 清譽 +8、聲望 +6、全體在世子嗣文才 +1", prob: 100, costSilver: 60, action: "evt_hol_bf_dry" },
          { title: "【親率子嗣門客連夜挑燈晾曬搶救】闔府上下齊心護書，考驗調度謀劃之能", meta: `勝算 ${witProb}% · 免費 · 成功完好無損且和睦 +7、子嗣親情 +7、聲望 +6；小損修補銀 -45 兩`, prob: witProb, action: "evt_hol_bf_mobilize" },
          { title: "【優先搶救宗族玉牒棄置尋常雜卷】斷然取捨保全根本，省去額外花銷", meta: "100% 免費 · 玉牒無恙、定力 +5，略損聲望 -6、心情 -6", prob: 100, action: "evt_hol_bf_seal" }
        ]
      },
      {
        id: "evt_hol_pawn_heirloom_find", category: "hol", tone: "blessing",
        reqCond: () => state.resources.silver >= 80 || socialTier >= 1,
        title: "當鋪流當秘寶現蹤 · 慧眼撿漏奇遇",
        cg: CG_BANNERS.market,
        desc: `途經城中老字號典當行時，掌櫃正清理一批逾期末贖的流當古物。你目光一掃，竟在塵封漆匣裡認出半塊極品名玉與前朝名工佩器，顯係某落魄舊族急用典出之寶！`,
        choices: [
          { title: "【耗銀 110 兩趁低收購流當珍玩】低價收入囊中，市價遠超本金", meta: "耗銀 110 · 100% 必得羊脂白玉珮或青釭佩劍（市價 220–280 兩）、商才 +2、聲望 +6", prob: 100, costSilver: 110, action: "evt_hol_ph_buy" },
          { title: "【訪尋舊族原主牽線歸璧結世交】仗義相助落魄望族保全家傳舊物", meta: "100% 免費 · 清譽 +7、聲望 +7、友好世家關係 +8", prob: 100, action: "evt_hol_ph_return" },
          { title: "【受邀坐櫃替當鋪掌櫃鑑寶賺潤金】憑名門眼界點評古物成色收取厚酬", meta: "100% 免費 · 實收潤銀 +95 兩、藝才 +2、商才 +1", prob: 100, action: "evt_hol_ph_appraise" }
        ]
      },
      {
        id: "evt_hol_cadet_house_banquet", category: "hol", tone: "blessing",
        reqCond: () => hasHall && (state.cadetHouses || []).length >= 1,
        title: "同姓聯宗祭祖 · 諸房合聚議大計",
        cg: CG_BANNERS.ancestral,
        desc: `歲逢良辰，本支與各地同姓別房宗親齊聚${state.clanName}祖宅宗祠祭告先靈。各房執事推舉你為主盟大宗長，商議來年祭祖、商路互助與合修大宗譜事宜！`,
        choices: [
          { title: "【耗銀 65 兩大開聯宗祭祖盛筵】厚待諸房宗親，凝聚百年望族向心力", meta: "耗銀 65 · 100% 聲望 +8、後宅和睦 +7、清譽 +8、所有已立別房實力 +5", prob: 100, costSilver: 65, action: "evt_hol_chb_host" },
          { title: "【趁聚族議定聯宗採買供貨互助】整合本支與各房商脈共拓九州行市", meta: "100% 免費 · 分紅白銀 +135 兩、商才 +2、商會貢獻 +8", prob: 100, action: "evt_hol_chb_trade" },
          { title: "【合修同姓大宗譜詳錄世代源流】以文脈禮制確立大宗正統威望", meta: "100% 免費 · 清譽 +7、文才 +2、聲望 +6、定力 +5", prob: 100, action: "evt_hol_chb_book" }
        ]
      },
      {
        id: "evt_hol_estate_division_dispute", category: "hol", tone: "tradeoff",
        reqCond: () => state.children.filter(c => isHomeKid(c) && c.age >= 15).length >= 2 || (state.cadetHouses || []).length >= 1,
        title: "諸房析產清議 · 門庭財權權衡",
        cg: CG_BANNERS.mansion_courtyard,
        desc: `隨著族中成年子弟增多、家業日隆，幾位親族管事私下議起日後分房析產與公庫份額之歸屬。處理得當則兄友弟恭、分房成援；處置失當則恐生怨懟隙痕！`,
        choices: [
          { title: "【耗銀 70 兩親立公允析產規約】明訂嫡庶奉養與分家立戶定額，眾心悅服", meta: "耗銀 70 · 100% 後宅和睦 +7、清譽 +7、全體在世子嗣親情 +7、聲望 +6", prob: 100, costSilver: 70, action: "evt_hol_ed_fair" },
          { title: "【宣示以文武功名與商功論賞分紅】以能者多得激勵全族子弟奮進爭先", meta: `勝算 ${lawProb}% · 免費 · 成功在世子嗣文武商各 +2、聲望 +7；未服仍增定力 +5（和睦 -5）`, prob: lawProb, action: "evt_hol_ed_merit" },
          { title: "【申明大宗祖訓統收財權止息私議】雷厲定調以保族產不致分散", meta: "100% 免費 · 定力 +8、清譽 +6，略損後宅和睦 -6", prob: 100, action: "evt_hol_ed_strict" }
        ]
      },
      {
        id: "evt_hol_escort_ambush", category: "hol", tone: "crisis",
        reqCond: () => state.shops.length >= 1 || (state.caravansCompleted || 0) >= 1,
        title: "官道劫鏢風雲 · 綠林悍匪截貨",
        cg: CG_BANNERS.canal_caravan,
        desc: `快馬急報自官道馳歸！一隊滿載綢緞茶葉的${state.clanName}商隊行至險隘時遭綠林悍匪攔路劫鏢，鏢師正結陣苦撐，亟待家主當機立斷拍板應對！`,
        choices: [
          { title: "【聯手鏢局總鏢頭親自領兵突圍剿匪】鐵血震懾綠林，立保商道威名", meta: `勝算 ${marProb}% · 免費 · 成功護貨獲賞銀 +170 兩、軍功 +7、聲望 +6；小挫損銀 -60、軍功 +5`, prob: marProb, action: "evt_hol_ea_fight" },
          { title: "【耗銀 65 兩依江湖鏢規遞帖買路平安】以熟路鏢旗化干戈為玉帛，趕在市高搶賣", meta: "耗銀 65 · 100% 貨車安抵實收 +110 兩（淨賺 +45）、商才 +2", prob: 100, costSilver: 65, action: "evt_hol_ea_pay" },
          { title: "【棄重就輕改走水路秘道保全銀契】捨棄尋常雜貨保住核心商單與人馬平安", meta: "100% 免費 · 雜貨損耗 -45 兩，家主定力 +6、計謀 +2", prob: 100, action: "evt_hol_ea_reroute" }
        ]
      },
      {
        id: "evt_hol_imperial_match_gift", category: "hol", tone: "blessing",
        reqCond: () => !!state.isRoyalKin || Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0) >= 5 || (p.nobilityRank || 0) >= 1,
        title: "宮廷賜婚賞賚 · 天潢恩波降門庭",
        cg: CG_BANNERS.edict_gate,
        desc: `洛京宮使手捧黃綾聖旨與御賜錦緞酒禮蒞臨${state.clanName}，傳天子口諭嘉勉門庭忠孝清雅、姻親和睦，特賜宮中珍品以示殊榮！`,
        choices: [
          { title: "【設香案謝恩領賞並廣宴賓朋同慶】盡享天潢恩寵，威震九州門閥", meta: "100% 免費 · 獲御賜賞銀 +180 兩、聲望 +7、洛京宗室關係 +8、後宅和睦 +7", prob: 100, action: "evt_hol_img_accept" },
          { title: "【將半數御賜銀帛轉捐鄉里義倉施善】以君恩澤被百姓，博取萬世清望", meta: "100% 免費 · 聲望 +8、清譽 +7、朝廷忌憚 -7、政績 +7", prob: 100, action: "evt_hol_img_donate" },
          { title: "【將御賜蜀錦美酒分賞正側室與子嗣】闔府上下共沐皇恩，溫情滿院", meta: "100% 免費 · 全體在世子嗣親情 +7、正側室好感各 +7、後宅和睦 +7", prob: 100, action: "evt_hol_img_reward" }
        ]
      },
      {
        id: "evt_hol_chronicle_historian", category: "hol", tone: "blessing",
        reqCond: () => clanRank >= 4 || (state.clanMilestones || []).length >= 4,
        title: "太史採風立傳 · 百年世家名垂青史",
        cg: CG_BANNERS.study,
        desc: `一位奉旨編纂《五季世家列傳》的博學史官慕名造訪${state.clanName}，驚嘆於貴族自戰禍殘垣崛起至今的傳奇歷程，懇請查閱宗譜與大事記以著書傳世！`,
        choices: [
          { title: "【耗銀 60 兩盛情款待並助修《世家列傳》】讓家族百年盛名刊行天下流芳百世", meta: "耗銀 60 · 100% 聲望 +8、清譽 +7、政績 +7、文才 +2", prob: 100, costSilver: 60, action: "evt_hol_ch_host" },
          { title: "【敞開宗祠藏書與歲末總帳坦誠相示】以清白實跡贏得史林一致敬重", meta: "100% 免費 · 清譽 +7、聲望 +7、後宅和睦 +8", prob: 100, action: "evt_hol_ch_open" },
          { title: "【自謙德薄婉謝立傳僅備清茶雅談】韜光養晦深藏鋒芒以消朝廷疑忌", meta: "100% 免費 · 朝廷忌憚 -7、定力 +8、清譽 +6", prob: 100, action: "evt_hol_ch_modest" }
        ]
      },
      {
        id: "evt_hol_autumn_hunt_stag", category: "hol", tone: "blessing",
        reqCond: () => !p.pregnancy && curSeason === "秋" && ((state.huntsCompleted || 0) >= 1 || (p.nobilityRank || 0) >= 1 || (state.fief.troops || 0) >= 40),
        title: "圍場偶遇白鹿 · 祥瑞吉兆驚動全軍",
        cg: CG_BANNERS.hunting_ground,
        desc: `秋霜初降，${state.clanName}獵隊策馬穿林時忽見一頭通體雪白、角生金紋的靈鹿踏霧而出！隨行護院與族親屏息凝神，紛紛請示家主如何處置這罕見祥瑞。`,
        choices: [
          { title: "【收弓放生白鹿並立碑祈福獻瑞】仁德格天博取海內盛譽，感召清流與宗室", meta: "100% 免費 · 聲望 +8、清譽 +7、幸運 +2、洛京宗室關係 +7", prob: 100, action: "evt_hol_ahs_spare" },
          { title: "【率隊合圍生擒白鹿獻闕博封賞】以絕世弓馬獻祥瑞於朝堂，賞銀軍功雙收", meta: `勝算 ${marProb}% · 免費 · 成功獲御賜賞銀 +240 兩、軍功 +7、聲望 +7；逸走則武藝 +2、心情 -4`, prob: marProb, action: "evt_hol_ahs_capture" },
          { title: "【收隊席地炙烤山珍與族親共慶】與隨行子嗣、配偶把酒言歡，盡享天倫之樂", meta: "100% 免費 · 在世子嗣親情 +7、正側室好感 +8、後宅和睦 +7、粗糧 +15 擔", prob: 100, action: "evt_hol_ahs_feast" }
        ]
      },
      {
        id: "evt_hol_imperial_tour_welcome", category: "hol", tone: "tradeoff",
        reqCond: () => Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0) >= 4 || (p.nobilityRank || 0) >= 1 || !!state.isRoyalKin,
        title: "聖上巡幸本郡 · 舉族迎駕大典",
        cg: CG_BANNERS.edict_gate,
        desc: `鑾駕儀仗綿延十里，洛京天子微服巡幸至此體察民情與郡縣治績！城中各大家族爭相備禮接駕，${state.clanName}如何於御前應對，將直接左右聖心觀感！`,
        choices: [
          { title: "【耗銀 120 兩設百官禮樂盛儀舉族恭迎聖駕】展門閥氣象贏得龍顏大悅", meta: "耗銀 120 · 100% 洛京宗室關係 +8、聲望 +8、政績 +7、朝廷忌憚 -7", prob: 100, costSilver: 120, action: "evt_hol_itw_grand" },
          { title: "【御前進呈民情策疏力陳休養生息】以直臣風骨面陳利弊，成則名動朝野", meta: `勝算 ${litProb}% · 免費 · 成功清譽 +7、政績 +7、聲望 +8；直諫微忤則清譽 +8、忌憚 +6`, prob: litProb, action: "evt_hol_itw_petition" },
          { title: "【素服恭迎並獻自家新糧 18 擔犒護駕禁軍】簡樸忠勤兼顧軍心，深契亂世聖心", meta: "需糧草≥18 · 100% 零銀耗 · 軍功 +7、洛京宗室關係 +8、清譽 +8、私兵士氣 +7", prob: 100, action: "evt_hol_itw_humble" }
        ]
      },
      {
        id: "evt_hol_censor_bribe_case", category: "hol", tone: "crisis",
        reqCond: () => effOff >= 5,
        title: "巡按大案風波 · 貪官夜送金銀求撤案",
        cg: CG_BANNERS.other_official,
        desc: `你核查地方財政與吏治大案正值緊要關頭，涉案豪強與貪官心腹竟趁夜抬來沉甸甸的金銀禮匣，懇請你網開一面更改判詞、撤銷彈章！`,
        choices: [
          { title: "【拍案拒賄當堂釘死鐵案維持原判】秉公執法震懾宵小，立下清正御史威名", meta: "100% 免費 · 清譽 +7、政績 +7、聲望 +8、朝廷忌憚 -8", prob: 100, action: "evt_hol_cbc_reject" },
          { title: "【暗收重金改判從輕發落】銀庫驟豐並拉攏官場暗線，然有損清流名聲", meta: "100% 免費 · 實入銀 +180 兩、權勢 +8，然清譽 -7、朝廷忌憚 +8", prob: 100, action: "evt_hol_cbc_accept" },
          { title: "【詳審卷宗追繳贓銀歸公並依律量刑】以法理平衡各方得失，公私兩全", meta: `勝算 ${lawProb}% · 免費 · 成功獲公賞 +110 兩、政績 +7、清譽 +6、聲望 +6；失察則政績 +5、心情 -5`, prob: lawProb, action: "evt_hol_cbc_mediate" }
        ]
      },
      {
        id: "evt_hol_farm_bumper_tea", category: "hol", tone: "blessing",
        reqCond: () => curSeason === "春" && state.farms.length >= 1,
        title: "莊園新茶豐登 · 江南茶商競價求購",
        cg: CG_BANNERS.farm_harvest,
        desc: `春雨潤澤，${state.clanName}郊外農莊今歲所產雨前新茶與果脯品質冠絕本郡，數名江南大茶商聞訊攜銀登門競價求購！`,
        choices: [
          { title: "【趁春市高價全數售予大茶商】落袋為安厚實家業現銀並磨礪商略", meta: "100% 免費 · 實收銀 +185 兩、商才 +2、聲望 +6", prob: 100, action: "evt_hol_fbt_sell" },
          { title: (socialTier >= 3 || !!state.isRoyalKin || effOff >= 1) ? "【精選頭批貢茶分贈朝中同僚與洛京宗室】以雅禮廣結上層人脈" : "【精選頭批春茶分贈郡城名流與鄉紳世家】以雅禮廣結地方善緣", meta: (socialTier >= 3 || !!state.isRoyalKin || effOff >= 1) ? "100% 免費 · 政績 +7、聲望 +7、洛京宗室關係 +7、清譽 +8" : "100% 免費 · 聲望 +7、友族關係 +7、清譽 +8", prob: 100, action: "evt_hol_fbt_tribute" },
          { title: "【留充府庫並重賞莊頭與辛勤農戶】厚恤佃農令莊園上下歸心", meta: "100% 免費 · 粗糧 +28 擔、後宅和睦 +7、清譽 +7、心情 +7", prob: 100, action: "evt_hol_fbt_store" }
        ]
      },
      {
        id: "evt_hol_colleague_wish", category: "hol", tone: "tradeoff",
        reqCond: () => effOff >= 1,
        title: "同僚密函求助 · 席間所託亟待解圍",
        cg: CG_BANNERS.other_official,
        desc: `一位曾在雅宴把酒言歡的朝中同僚遣心腹遞來密函，言及近期衙署核帳周轉吃緊且遭政敵刁難，懇請${state.clanName}念在同寅之誼伸出援手！`,
        choices: [
          { title: "【耗銀 85 兩雪中送炭助同僚度過難關】急公好義結下牢不可破的官場情誼", meta: "耗銀 85 · 100% 政績 +7、聲望 +7、朝廷忌憚 -8、官場同僚好感 +7", prob: 100, costSilver: 85, action: "evt_hol_cw_fund" },
          { title: "【親撰長信替其擬定破局條陳策論】以智謀文筆替同寅化險為夷", meta: `勝算 ${witProb}% · 免費 · 成功政績 +7、文才 +2、清譽 +8、同僚好感 +7；未果則文才 +1、定力 +4`, prob: witProb, action: "evt_hol_cw_counsel" },
          { title: "【婉言謝絕並明哲保身免受政爭牽連】謹守門戶底線不涉險局", meta: "100% 免費 · 定力 +8、清譽 +4、朝廷忌憚 -4", prob: 100, action: "evt_hol_cw_decline" }
        ]
      },
      {
        id: "evt_hol_farm_locust_scare", category: "hol", tone: "crisis",
        reqCond: () => state.farms.length >= 1 && curSeason !== "冬",
        title: "郊外田莊蝗影 · 莊頭飛報急請對策",
        cg: CG_BANNERS.farm_harvest,
        desc: `莊頭滿頭大汗策馬急報：鄰郡荒野飛來成片蝗蟲，正逼近${state.clanName}郊外良田！若不趁天黑前果斷處置，今季收成恐遭重創！`,
        choices: [
          { title: "【耗銀 55 兩火速僱工掘溝薰煙滅蝗】雷厲治災保住全莊良田並惠及鄰里", meta: "耗銀 55 · 100% 聲望 +7、清譽 +7、政績 +7、保糧 +15 擔", prob: 100, costSilver: 55, action: "evt_hol_fls_mobilize" },
          { title: "【親率護院與壯丁晝夜撲打蝗群】以家主身先士卒凝聚軍民士氣", meta: `勝算 ${marProb}% · 免費 · 成功武藝 +2、軍功 +7、聲望 +7；小損則折糧 -12 擔、清譽 +4`, prob: marProb, action: "evt_hol_fls_inspect" },
          { title: "【果斷搶收半熟稻穀止損並開溝引水】務實保本將災損壓至最低", meta: "100% 免費 · 搶收粗糧 +8 擔、商才 +1、定力 +5", prob: 100, action: "evt_hol_fls_harvest" }
        ]
      },
      {
        id: "evt_hol_garden_poetry_admire", category: "hol", tone: "blessing",
        reqCond: () => (state.clanGardens || []).length >= 1,
        title: "名士慕名賞園 · 亭台松柏傳佳話",
        cg: CG_BANNERS.mansion_courtyard,
        desc: `近日${state.clanName}府邸新修的園林雅景名噪一時，幾位途經本郡的清流名士與畫師聞名遞帖求見，盼能入園觀賞影壁松柏與荷池涼亭並題詠留念！`,
        choices: [
          { title: "【開門烹茶延客共辦園林詩會】以清雅門風結交天下文壇名流", meta: "100% 免費 · 聲望 +8、清譽 +7、文才 +2、藝才 +2、隨機名士好感 +7", prob: 100, action: "evt_hol_gpa_host" },
          { title: "【請畫師繪製《世家園林圖》贈予朝中故舊】借雅畫傳揚門閥氣韻", meta: "100% 免費 · 政績 +7、聲望 +7、朝廷忌憚 -6、後宅和睦 +8", prob: 100, action: "evt_hol_gpa_paint" },
          { title: "【婉謝外客僅邀正側室與子嗣園中賞景小酌】獨享清淨天倫之樂", meta: "100% 免費 · 在世子嗣親情 +7、正側室好感 +7、後宅和睦 +7、健康 +6", prob: 100, action: "evt_hol_gpa_open" }
        ]
      },
      {
        id: "evt_hol_home_banquet_rumor", category: "hol", tone: "crisis",
        reqCond: () => ((state.colleagueBanquetsDone || 0) >= 1 || (state.homeBanquetAffairs || 0) >= 1) && (effOff >= 1 || state.colleagueBanquetMonth === state.date.year * 100 + state.date.month),
        title: "花廳秘事風聲 · 坊間竊議府中夜宴",
        cg: CG_BANNERS.corrupt_banquet,
        desc: `茶樓酒肆間忽傳出幾句風言風語，暗指${state.clanName}近日在府中頻頻大設同僚夜宴、酒酣耳熱恐有不合禮法之私情或結黨營私之嫌，亟待家主妥善平息！`,
        choices: [
          { title: "【耗銀 75 兩託茶肆說書人改頌貴族禮賢佳話】花銀疏通市井口風，立時止息流言", meta: "耗銀 75 · 100% 清譽 +8、聲望 +6、朝廷忌憚 -8、後宅和睦 +6", prob: 100, costSilver: 75, action: "evt_hol_hbr_bribe" },
          { title: "【於朝堂坦蕩上書自陳宴客公心反擊造謠者】以理服人震懾政敵暗箭", meta: `勝算 ${witProb}% · 免費 · 成功清譽 +7、政績 +7、聲望 +7、忌憚 -7；未果則清譽 -6、忌憚 +5`, prob: witProb, action: "evt_hol_hbr_dignity" },
          { title: "【申飭府中僕役嚴守門禁並暫收宴風】內斂韜光，不予市井長舌置評", meta: "100% 免費 · 定力 +8、後宅和睦 +6、清譽 -2（零銀耗）", prob: 100, action: "evt_hol_hbr_discipline" }
        ]
      },
      {
        id: "evt_hol_drunk_official_gift", category: "hol", tone: "blessing",
        reqCond: () => (state.colleagueBanquetsDone || 0) >= 1 && (effOff >= 1 || state.colleagueBanquetMonth === state.date.year * 100 + state.date.month),
        title: "宿醉同僚晨謝 · 遣僕厚贈書畫佳釀",
        cg: CG_BANNERS.other_official,
        desc: `昨日應邀赴宴的朝中同僚酒醒後深感款待之情難忘，今晨特遣心腹管家送來一匣名貴字畫、會稽老酒與謝儀銀封，字裡行間更暗許日後朝議必為${state.clanName}鼎力美言！`,
        choices: [
          { title: "【欣然笑納謝儀並回帖互致同寅之誼】實惠與人情兼得，厚實公庫", meta: "100% 免費 · 收銀 +165 兩、政績 +7、聲望 +6、同僚好感 +7", prob: 100, action: "evt_hol_dog_accept" },
          { title: "【僅留字畫退回銀封以彰清流君子之交】廉潔拒賄反令同僚愈發敬重", meta: "100% 免費 · 清譽 +7、政績 +7、聲望 +7、朝廷忌憚 -8", prob: 100, action: "evt_hol_dog_return" },
          { title: "【將佳釀珍果分賞府中正側室、子嗣與門客】闔府同沾官場喜氣", meta: "100% 免費 · 在世子嗣親情 +7、正側室好感 +7、門客好感 +8、後宅和睦 +7", prob: 100, action: "evt_hol_dog_share" }
        ]
      },
      {
        id: "evt_hol_western_merchant_haggle", category: "hol", tone: "tradeoff",
        reqCond: () => state.shops.length >= 1 || (state.winesBrewedDone || 0) >= 1,
        title: "西域胡商叩門 · 珍寶美酒討價還價",
        cg: CG_BANNERS.market,
        desc: `一支來自西域的駝隊商旅滿載琉璃、香料與駿馬入城，領隊胡商慕${state.clanName}商譽而來，欲與你當面就一批緊俏奇貨與陳年佳釀討價還價！`,
        choices: [
          { title: "【憑過人商才與胡商唇槍舌劍壓價轉售】以談判手腕賺取豐厚匯差並練商略", meta: `勝算 ${comProb}% · 免費 · 成功淨賺 +210 兩、商才 +2、聲望 +6；議價未諧仍得商才 +1、聲望 +5`, prob: comProb, action: "evt_hol_wmh_haggle" },
          { title: "【耗銀 95 兩一口價包下西域奇珍轉贈名門】以稀世胡珍廣結朝野權貴", meta: "耗銀 95 · 100% 聲望 +8、隨機名士好感 +7、獲得「羊脂白玉珮」×1", prob: 100, costSilver: 95, action: "evt_hol_wmh_buy" },
          { title: "【以自家陳糧 15 擔換購胡商緊俏貨銀】以物易物免耗現銀，互利共贏", meta: "需糧草≥15 · 100% 零銀耗 · 換得白銀 +145 兩、商才 +2、清譽 +4", prob: 100, action: "evt_hol_wmh_trade" }
        ]
      },
      {
        id: "evt_hol_match_contest_challenger", category: "hol", tone: "blessing",
        reqCond: () => !p.pregnancy && (state.children.some(c => isHomeKid(c) && c.age >= 16 && (!c.spouseName || c.spouseWidowed)) || ((state.matchContestsDone || 0) >= 1 && (!isPureHead(state) || spousePool.length === 0))),
        title: "名門公子慕名踢館 · 擂台招親風雲起",
        cg: CG_BANNERS.clan_summit,
        desc: `郡城高臺之上綵旗獵獵，幾位出身不凡的九州世家俊彥聞${state.clanName}風姿與家學盛名而來，當眾遞上詩箋與武帖，欲在擂台一較高下以求佳緣！`,
        choices: [
          { title: "【親自或遣族賢登台以武會友切磋弓馬】以硬實力折服群雄，揚我將門威風", meta: `勝算 ${marProb}% · 免費 · 成功軍功 +7、聲望 +8、武藝 +2、名門好感 +7；惜敗仍得武藝 +1、聲望 +9`, prob: marProb, action: "evt_hol_mcc_duel" },
          { title: "【設飛花令詩賦擂台考校群英才學】文采壓場贏得海內清流交口稱譽", meta: `勝算 ${litProb}% · 免費 · 成功聲望 +8、清譽 +7、文才 +2、藝才 +2；平手仍得文才 +1、清譽 +4`, prob: litProb, action: "evt_hol_mcc_poem" },
          { title: "【以禮相待設茶席廣納諸公子為座上賓】不爭一時勝負而廣結九州俊彥", meta: "100% 免費 · 聲望 +7、情意 +8、名門才俊好感 +7、後宅和睦 +8", prob: 100, action: "evt_hol_mcc_welcome" }
        ]
      },
      {
        id: "evt_hol_private_prison_plea", category: "hol", tone: "crisis",
        reqCond: () => (Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0) >= 4 || (p.nobilityRank || 0) >= 1) && accessibleClans.some(c => c.allied || c.bloodPact || (c.relation || 0) >= 20),
        title: "豪門私獄急報 · 友族遣使求情撤案",
        cg: CG_BANNERS.other_official,
        desc: `一名交好世家的心腹急匆匆叩門求見：其族中子弟遭藩鎮權貴羅織罪名關入府中私獄，懇請${state.clanName}看在同盟情分上出面為其求情撤案或設法營救！`,
        choices: [
          { title: "【以朝廷法度上書替其據理求情撤案】循正途仗義執言，既救友族又博清望", meta: `勝算 ${lawProb}% · 免費 · 成功友族關係 +8、聲望 +8、清譽 +7、謝銀 +140 兩；未獲准仍得清譽 +6`, prob: lawProb, action: "evt_hol_ppp_intervene" },
          { title: "【遣護院與死士趁夜潛入私獄劫人脫險】雷霆手段以武相救，然恐惹朝廷猜忌", meta: `勝算 ${marProb}% · 免費 · 成功友族關係 +8、軍功 +7、謝銀 +200 兩（忌憚 +6）；受阻則健康 -8、忌憚 +4`, prob: marProb, action: "evt_hol_ppp_rescue" },
          { title: "【以「不可干預私獄」為由婉拒求情】明哲保身避開藩鎮鋒芒，固守家門安穩", meta: "100% 免費 · 朝廷忌憚 -6、定力 +8（友族關係 -8）", prob: 100, action: "evt_hol_ppp_refuse" }
        ]
      },
      {
        id: "evt_hol_teahouse_retainer_offer", category: "hol", tone: "blessing",
        reqCond: () => (state.teahouseVisitsDone || 0) >= 1 || state.shops.some(s => s.typeId === "shop_tea"),
        title: "茶肆知音 · 寒門英才免費自薦入幕",
        cg: CG_BANNERS.teahouse_salon,
        desc: `於城中清風茶肆品茗論道之際，鄰座一名氣度不凡的寒門名士聽聞${state.clanName}仁厚雅量與家主談吐，竟離席拱手長揖：願分文不取拜入府中充當門客，助你整飭商鋪或輔佐朝務！`,
        choices: [
          { title: "【欣然延請入府為門客（滿員則改以厚禮結交）】免費納賢壯大府中幕僚班底", meta: "100% 免費 · 免費收得一名在世未仕名士為門客（滿員改獲謝銀 +95 兩）、好感 +7、聲望 +6", prob: 100, action: "evt_hol_tro_recruit" },
          { title: "【慨贈 55 兩科考盤纏 · 勉其入仕報國】不拘其於私府，反以禮相送博取清流美名", meta: "耗銀 55 · 100% 聲望 +8、清譽 +7、政績 +7、名士好感 +7", prob: 100, costSilver: 55, action: "evt_hol_tro_sponsor" },
          { title: "【把茶盡歡論天下大勢 · 約為紅塵清交】不涉雇傭而以知己相待，談古論今大有進益", meta: "100% 免費 · 文才 +2、計謀 +2、聲望 +6、心情 +7", prob: 100, action: "evt_hol_tro_chat" }
        ]
      },
      {
        id: "evt_hol_memorial_counter_storm", category: "hol", tone: "crisis",
        reqCond: () => effOff >= 5,
        title: "奏疏掀浪 · 權貴黨羽聯名反彈劾",
        cg: CG_BANNERS.court,
        desc: `你近日於朝堂上呈的鐵面奏疏觸動了京中權貴與藩鎮黨羽的利益！幾名御史黨徒竟趁早朝聯名上表反咬${state.clanName}「結黨專權、僭越禮制」，滿殿朝臣一時鴉雀無聲，皆望向你如何接招！`,
        choices: [
          { title: "【當殿宣讀實證律條 · 條分縷析反將一軍】憑過人法度與口才於御前折服群奸", meta: `勝算 ${lawProb}% · 免費 · 成功政績 +7、聲望 +8、清譽 +7、朝廷忌憚 -7；未竟仍持風骨，忌憚 +4、心情 -8`, prob: lawProb, action: "evt_hol_mcs_debate" },
          { title: "【密聯絡交好名門與朝堂同寅聯署聲援】以縱橫之術結網自保並反壓敵黨", meta: `勝算 ${witProb}% · 免費 · 成功權勢 +7、政績 +7、忌憚 -8、友族關係 +8；遇阻失聲望 -6`, prob: witProb, action: "evt_hol_mcs_ally" },
          { title: "【備禮 95 兩疏通中書門下省留中不發】花銀息事寧人，平穩度過朝堂風波", meta: "耗銀 95 · 100% 穩妥化解 · 朝廷忌憚 -8、政績 +7、定力 +6", prob: 100, costSilver: 95, action: "evt_hol_mcs_bribe" }
        ]
      },
      {
        id: "evt_hol_house_tenant_dispute", category: "hol", tone: "tradeoff",
        reqCond: () => (state.houses || 0) >= 1,
        title: "民居租戶急稟 · 寒窗舉子欠租求寬限",
        cg: CG_BANNERS.mansion_courtyard,
        desc: `名下城中民居的管事回稟：西巷小院租住的一位寒門舉子因家鄉遭兵燹斷了盤纏，已欠下兩月房租，此刻正忐忑登門奉上自抄古籍，懇求${state.clanName}寬限幾月待春闈放榜再行補齊！`,
        choices: [
          { title: "【慨然免除半年房租並贈筆墨助其趕考】以仁義結交潛力寒士，清名傳遍坊市", meta: "100% 免費 · 清譽 +7、聲望 +7、文才 +1、結識清流名士好感 +7", prob: 100, action: "evt_hol_htd_waive" },
          { title: "【依契書寬限十日照章核算欠租】恩威並施維護產業規矩，確保租金入庫", meta: `勝算 ${comProb}% · 免費 · 成功收回欠租 +115 兩、商才 +2；強催惹議清譽 -6、仍收 +55 兩`, prob: comProb, action: "evt_hol_htd_collect" },
          { title: "【延請其於府中私塾／書肆抄校典籍抵租】既解寒士燃眉之急，又為家族添得實益", meta: "100% 免費 · 淨益 +75 兩、文才 +2、清譽 +6、聲望 +6", prob: 100, action: "evt_hol_htd_hire" }
        ]
      },
      {
        id: "evt_hol_horse_market_rare", category: "hol", tone: "blessing",
        reqCond: () => !p.pregnancy && ((state.clanHorsesOwned || 0) >= 1 || (p.nobilityRank || 0) >= 1 || state.resources.silver >= 300),
        title: "西域馬販秘獻神駒 · 千里汗血馬擇主",
        cg: CG_BANNERS.chaos,
        desc: `一名牽著赤鬃駿馬的西域老馬販悄然來到${state.clanName}側門求見：他自涼州戰火中護出一匹日行千里的汗血烈駒，因耳聞貴府善待名馬且武威顯赫，特來詢問是否願收下這匹神駿！`,
        choices: [
          { title: "【擲銀 110 兩買下並納入家族馬廄馴養】低價撿漏絕世神駒，震動九州軍鎮", meta: "耗銀 110 · 100% 武藝 +3、魅力 +2、軍功 +7、聲望 +7、私兵士氣 +8", prob: 100, costSilver: 110, action: "evt_hol_hmr_buy" },
          { title: "【親自翻身上鞍馴服烈馬 · 以武勇贏得馬販折服贈駒】不花分文憑真本事降服龍駒", meta: `勝算 ${marProb}% · 免費 · 成功免費獲馬 · 武藝 +3、聲望 +8、軍功 +7；墜馬輕擦健康 -8`, prob: marProb, action: "evt_hol_hmr_tame" },
          { title: "【替其引薦京華將門換取中人厚酬】憑人脈轉手生財，穩賺不賠", meta: "100% 免費 · 獲仲介謝銀 +135 兩、商才 +2、將門名士好感 +7", prob: 100, action: "evt_hol_hmr_broker" }
        ]
      },
      {
        id: "evt_hol_refugee_camp_uprising", category: "hol", tone: "crisis",
        reqCond: () => (p.nobilityRank || 0) >= 1 || (state.fief?.troops || 0) >= 40,
        title: "封地流民嘯聚 · 饑荒逼迫欲襲莊倉",
        cg: CG_BANNERS.war,
        desc: `鄰郡連遭兵燹，大批衣衫襤褸的流民湧入你家封地外圍，其中幾名血性漢子因斷糧數日正鼓動眾人趁夜衝搶家族糧倉！管事十萬火急飛馬入府請示如何處置！`,
        choices: [
          { title: "【親赴流民營招撫精壯編入私兵軍營】化亂民為精兵，兼得仁義與武力", meta: `勝算 ${chaProb}% · 免費 · 成功私兵 +25（受上限約束）、士氣 +8、清譽 +8、軍功 +7；說服未成損銀 -70`, prob: chaProb, action: "evt_hol_rcu_enlist" },
          { title: "【即刻開倉撥糧 20 擔施粥安撫流民】以仁政平息饑民怨氣，萬民感戴", meta: "需糧草≥20 · 100% 零銀耗 · 聲望 +8、清譽 +7、農莊添佃、後宅和睦 +8", prob: 100, action: "evt_hol_rcu_relief" },
          { title: "【調動私兵護院列陣強硬驅散嘯聚眾人】以雷霆軍紀護住糧倉，震懾宵小", meta: `勝算 ${marProb}% · 免費 · 成功保糧並獲軍功 +7、威勢 +6（清譽 -4）；交手擦傷健康 -7`, prob: marProb, action: "evt_hol_rcu_suppress" }
        ]
      },
      {
        id: "evt_hol_noble_estate_audit", category: "hol", tone: "tradeoff",
        reqCond: () => (p.nobilityRank || 0) >= 1,
        title: "戶部勘界清丈 · 封邑新闢良田核稅",
        cg: CG_BANNERS.official_prefect,
        desc: `戶部度支使遣清丈官員巡視九州爵位封地，見${state.clanName}封邑近年闢田開湖、阡陌井然，特來核對新墾田畝清冊與歲貢定額，滿府上下皆屏息觀望！`,
        choices: [
          { title: "【據實呈報新闢田冊並按例補貢 80 兩】光明磊落贏得戶部讚譽與朝野清名", meta: "耗銀 80 · 100% 清譽 +7、政績 +7、聲望 +7、朝廷忌憚 -8", prob: 100, costSilver: 80, action: "evt_hol_nea_report" },
          { title: "【引《開荒免稅舊詔》據理力爭免徵三年】憑律例典故替封地百姓爭得免稅恩典", meta: `勝算 ${lawProb}% · 免費 · 成功封地免稅省銀 +160 兩、聲望 +8、清譽 +8；未獲准補稅 -65 兩`, prob: lawProb, action: "evt_hol_nea_exempt" },
          { title: "【設席款待清丈官並以「民夫興水利」折抵貢額】圓融周旋兼顧封邑收益與官場人情", meta: `勝算 ${witProb}% · 免費 · 成功折抵收銀 +110 兩、政績 +7、朝官好感 +7；稍費唇舌耗體力 -8`, prob: witProb, action: "evt_hol_nea_banquet" }
        ]
      },
      {
        id: "evt_hol_palace_consort_favor", category: "hol", tone: "blessing",
        reqCond: () => hasActivePalaceConsort || !!state.isRoyalKin,
        title: hasActivePalaceConsort ? "宮中傳旨賜宴 · 君侍承恩厚賞本宗" : "宮中傳旨賜宴 · 皇親恩遇厚賞本宗",
        cg: CG_BANNERS.edict_gate,
        desc: `洛京宮門快馬傳來喜報：天子在御花園品茗賞樂之際龍顏大悅，盛讚${state.clanName}${hasActivePalaceConsort ? "家學清雅、宮中族親侍君得體" : "皇親姻誼素著、家學門庭清雅"}，特降口諭遣內侍齎送御酒錦緞厚賞本宗！`,
        choices: [
          { title: "【叩謝天恩收下御賜內府銀兩與織錦】充實本宗公庫，光耀百年門楣", meta: "100% 免費 · 獲御賞白銀 +220 兩、家族聲望 +8、洛京宗室關係 +7", prob: 100, action: "evt_hol_pcf_silver" },
          { title: "【懇請改賜朝堂考成嘉獎並推恩本宗子弟】化宮廷恩寵為仕途實績與威望", meta: "100% 免費 · 政績 +7、軍功 +7、權勢 +8、朝廷忌憚 -7", prob: 100, action: "evt_hol_pcf_merit" },
          { title: "【謙辭重賞並轉捐御賜錦帛賑濟京郊寒民】以克己謙抑防範外戚猜忌，博得滿朝盛讚", meta: "100% 免費 · 清譽 +7、朝廷忌憚 -8、聲望 +8、洛京宗室關係 +8", prob: 100, action: "evt_hol_pcf_humble" }
        ]
      },
      {
        id: "evt_hol_temple_omen_scroll", category: "hol", tone: "tradeoff",
        reqCond: () => (state.templeWorshipsDone || 0) >= 1 || (state.mansion.wen_temple || 0) >= 1 || (state.mansion.wu_temple || 0) >= 1,
        title: "祠廟古碑顯靈籤 · 雲遊高僧解讖話盛衰",
        cg: CG_BANNERS.ancestral,
        desc: `清晨於文武祠廟焚香灑掃時，一位目光如電的雲遊高僧駐足殿前，望著香爐盤旋不散的青煙與你異瞳靈光低聲道：${state.clanName}氣運正逢轉折之秋，一念慈悲可化劫為福！`,
        choices: [
          { title: "【添香油銀 65 兩請高僧開壇為闔府誦經祈福】求得上上靈籤庇佑闔家康泰", meta: "耗銀 65 · 100% 幸運 +3、清譽 +8、健康 +7、心情 +8、扭轉凶運流年", prob: 100, costSilver: 65, action: "evt_hol_tos_donate" },
          { title: "【邀高僧入書齋以茶代酒參悟興衰之道】以智謀文理推演亂世大勢，大有所悟", meta: `勝算 ${litProb}% · 免費 · 成功文才 +2、計謀 +3、聲望 +7、定力 +8；意境深奧僅增定力 +4`, prob: litProb, action: "evt_hol_tos_ponder" },
          { title: "【淡笑拱手謝過，言「世家興衰全在人事」】不迷信讖緯而專務實業，氣骨剛健", meta: "100% 免費 · 定力 +7、商才 +2、聲望 +6", prob: 100, action: "evt_hol_tos_skeptic" }
        ]
      },
      {
        id: "evt_hol_elixir_cave_rumor", category: "hol", tone: "tradeoff",
        reqCond: () => (state.huntsCompleted || 0) >= 1 || socialTier >= 1,
        title: "丹師古洞奇聞 · 深山秘境傳聞前朝遺丹",
        cg: CG_BANNERS.chaos,
        desc: `城郊採藥老客神秘來報：連日暴雨沖開了崇山深處一處前朝煉丹師封存的石室洞府，據聞裡頭留有玉瓶丹藥與古本醫卷，然山道險峻且已有江湖游俠蠢蠢欲動！`,
        choices: [
          { title: "【親率護院火把入洞探尋前朝遺丹秘卷】憑武勇搶佔先機，奪得稀世靈藥", meta: `勝算 ${marProb}% · 免費 · 成功獲「龜齡延壽丹」×1 或「九花玉露丸」×2、銀 +120 兩、聲望 +7；遇機關輕傷健康 -7`, prob: marProb, action: "evt_hol_ecr_explore" },
          { title: "【出銀 75 兩雇請老採藥客與名醫穩妥清探】重金求穩分潤丹藥古籍，不冒身險", meta: "耗銀 75 · 100% 穩獲「九花玉露丸」×2、「紫蘇安胎飲」×1、文才 +2、健康 +8", prob: 100, costSilver: 75, action: "evt_hol_ecr_hire" },
          { title: "【將洞府圖譜轉交郡守衙門以防山匪爭奪生亂】放棄私利換取官府厚譽與清名", meta: "100% 免費 · 清譽 +7、政績 +7、聲望 +7、朝廷忌憚 -6", prob: 100, action: "evt_hol_ecr_ignore" }
        ]
      },
      {
        id: "evt_hol_clan_heirloom_custody", category: "hol", tone: "tradeoff",
        reqCond: () => hasWall && hasRebelPref && accessibleClans.some(c => c.allied || c.bloodPact || (c.relation || 0) >= 15),
        title: "亂世託寶 · 友族求寄傳家秘寶於塢堡",
        cg: CG_BANNERS.ancestral,
        desc: `連番烽煙驚動鄰郡，一位與本宗素有往來的世家故友連夜遣心腹趕至門前：對方塢堡正遭潰兵流寇窺伺，懇請暫將一匣先祖遺珍寄藏於${state.clanName}戒備森嚴的府庫中以避兵鋒，願奉厚謝！`,
        choices: [
          { title: "【慨然應允並加派護院嚴密看守】江湖義氣重千金，以塢堡威望庇護友族傳家珍匣", meta: "100% 免費 · 隨機世家友好 +8、家族聲望 +8、清譽 +7、獲謝禮白銀 +110 兩", prob: 100, action: "evt_hol_chc_guard" },
          { title: "【按商行保價規矩收取厚額押倉護寶費】公事公辦既保珍寶周全，亦充實本宗銀庫", meta: `勝算 ${comProb}% · 免費 · 成功收護寶銀 +210 兩、商才 +2、聲望 +6；對方略嫌市儈僅收 +120 兩、友好 -6`, prob: comProb, action: "evt_hol_chc_fee" },
          { title: "【婉辭託寶，惟贈糧道密圖助其速遷】不替外族攬火上身，穩守自家門戶安寧", meta: "100% 免費 · 定力 +8、朝廷忌憚 -5、聲望 +6", prob: 100, action: "evt_hol_chc_decline" }
        ]
      },
      {
        id: "evt_hol_city_shop_bidding", category: "hol", tone: "blessing",
        reqCond: () => effOff >= 6,
        title: "郡城新市競標 · 九州商幫爭奪官劃旺鋪",
        cg: CG_BANNERS.market,
        desc: `本郡新劃商業街市修築甫成，四方富商與鄰郡門閥聞風雲集郡署前爭相遞帖競標旺鋪！市集牙行報稱，此番開市競價熱度遠勝往年，正考驗你主政與理財的權衡手腕。`,
        choices: [
          { title: "【設明標暗投公平競價，契稅盡入公私兩利】兼顧政績清名與銀庫進帳，商賈心服", meta: "100% 免費 · 獲契稅分潤 +185 兩、政績 +7、清譽 +7、聲望 +8", prob: 100, action: "evt_hol_csb_fair" },
          { title: "【暗留兩處臨街黃金旺鋪交由族商低價承租】藉主政之便壯大本宗商號，財源滾滾", meta: `勝算 ${witProb}% · 免費 · 成功收銀 +185 兩、商才 +2、聲望 +6；遭清流非議清譽 -6、忌憚 +4（仍收 +175 兩）`, prob: witProb, action: "evt_hol_csb_reserve" },
          { title: "【減免三成契稅招商引資，惠及寒門小販與行商】藏富於民博取賢良郡守美名", meta: "100% 免費 · 清譽 +7、政績 +7、聲望 +8、朝廷忌憚 -8、商會貢獻 +9", prob: 100, action: "evt_hol_csb_discount" }
        ]
      },
      {
        id: "evt_hol_prison_escape_plot", category: "hol", tone: "crisis",
        reqCond: () => (state.prisoners || []).length >= 1,
        title: "地牢暗潮 · 敵幫死士夜探私獄欲劫囚",
        cg: CG_BANNERS.war,
        desc: `三更梆響，府邸角門忽傳異響——巡夜護院發覺數名蒙面黑衣死士正藉著夜霧翻牆潛向私獄地牢，似欲滅口或劫走府中關押的要犯，刀光已在廊簷下微閃！`,
        choices: [
          { title: "【將計就計張網設伏，生擒夜闖死士】趁黑合圍一網打盡，震懾暗中窺伺的敵手", meta: `勝算 ${marProb}% · 免費 · 成功繳獲贓銀 +165 兩、軍功 +7、聲望 +8、武藝 +2；激戰負傷健康 -7、修牆耗銀 -55 兩`, prob: marProb, action: "evt_hol_pep_ambush" },
          { title: "【立發響箭召郡兵連夜押解要犯移交州府】借朝廷王法化解私怨，穩妥保府平安", meta: "100% 免費 · 政績 +7、清譽 +7、朝廷忌憚 -8、聲望 +7", prob: 100, action: "evt_hol_pep_transfer" },
          { title: "【隔牆喝破幕後主使名號，逼其暗送賠罪銀兩退兵】以智謀反客為主，兵不血刃大賺一筆", meta: `勝算 ${witProb}% · 免費 · 成功對方驚退奉上封口銀 +210 兩、計謀 +2、聲望 +7；未能震懾致死士毀損偏院耗銀 -75 兩`, prob: witProb, action: "evt_hol_pep_deal" }
        ]
      },
      {
        id: "evt_hol_school_master_debate", category: "hol", tone: "blessing",
        reqCond: () => (state.mansion.school || 0) >= 1 || !!(typeof GameEngine !== "undefined" && GameEngine.resolveActiveSchoolMaster ? GameEngine.resolveActiveSchoolMaster(state) : state.clanSchoolMaster),
        title: "杏壇講學論道 · 鄰郡鴻儒登門問學",
        cg: CG_BANNERS.study,
        desc: `晴光灑入書院迴廊，鄰郡幾位德高望重的宿儒聞聽${state.clanName}重視家學、私塾絃誦不絕，特攜孤本經義登門拜訪，願與貴府名師及在學子弟共開杏壇論道之會！`,
        choices: [
          { title: "【掃榻設茶開壇論道，廣邀本郡寒門書生旁聽】文名遠播九州，清望與家學齊飛", meta: "100% 免費 · 家族聲望 +8、清譽 +7、文才 +2、全體適齡子嗣文才 +2", prob: 100, action: "evt_hol_smd_host" },
          { title: "【請宿儒親自點撥族中子嗣策論破題之法】借名家真傳打磨族中科舉種子", meta: "100% 免費 · 全體在世子嗣文才 +3、計謀 +2，家主政績 +7、心情 +7", prob: 100, action: "evt_hol_smd_children" },
          { title: "【備銀 65 兩刊刻講學錄分贈九州書院】著書立言流芳士林，大增仕途底蘊", meta: "耗銀 65 · 100% 家族聲望 +8、清譽 +7、文才 +3、朝廷忌憚 -8", prob: 100, costSilver: 65, action: "evt_hol_smd_donate" }
        ]
      },
      {
        id: "evt_hol_armory_blacksmith_lot", category: "hol", tone: "tradeoff",
        reqCond: () => (state.fief.troops || 0) >= 20 || (p.nobilityRank || 0) >= 1,
        title: "官營鐵匠坊清倉 · 河朔精鋼軍械暗售",
        cg: CG_BANNERS.war,
        desc: `軍鎮換防在即，一名熟識的軍械庫老匠師趁夜遞來密帖：河朔官坊正暗中低價出清一批成色上佳的精鋼陌刀與強弩箭鏃，若能搶先吃下可令私兵戰力暴漲，然恐招御史多疑！`,
        choices: [
          { title: "【擲銀 120 兩連夜買斷精鋼軍械裝備私兵】低價擴充武備，私兵士氣與戰力大振", meta: "耗銀 120 · 100% 私兵士氣 +7、軍功 +7、武藝 +2、聲望 +7（朝廷忌憚 +4）", prob: 100, costSilver: 120, action: "evt_hol_abl_buy" },
          { title: "【親驗火候巧議價，僅收合制護衛短刃與良鐵】精打細算避開違制忌諱，實惠穩妥", meta: `勝算 ${comProb}% · 免費 · 成功轉手生財 +135 兩、商才 +2、軍功 +7；辨鐵失準折損 -45 兩`, prob: comProb, action: "evt_hol_abl_inspect" },
          { title: "【拒絕私購並將走私線索密呈軍鎮都督】明哲保身兼得忠君清名，消除朝廷猜忌", meta: "100% 免費 · 清譽 +7、政績 +7、朝廷忌憚 -7、聲望 +7", prob: 100, action: "evt_hol_abl_report" }
        ]
      },
      {
        id: "evt_hol_garrison_raider_siege", category: "hol", tone: "crisis",
        reqCond: () => hasRebelPref && ((state.fief.troops || 0) >= 40 || !!state.garrisonPrefId),
        title: "流寇夜襲駐地 · 烽火告警私兵迎敵",
        cg: CG_BANNERS.war,
        desc: `暮色四合，急促的竹哨與烽煙驟然劃破夜空！一股流竄過境的悍匪見我族田莊商路豐厚，竟趁夜集結百餘馬賊突襲駐防外營，企圖趁亂劫糧奪銀！`,
        choices: [
          { title: "【憑堅壘強弩正面結陣迎擊，一舉擊潰來犯馬賊】以甲堅兵利痛擊流寇，揚威九州", meta: `勝算 ${marProb}% · 免費 · 成功繳獲賊銀 +190 兩、軍功 +7、聲望 +8、私兵士氣 +7；激戰折損私兵 -8 人、健康 -7`, prob: marProb, action: "evt_hol_grs_defend" },
          { title: "【棄外哨誘敵深入，舉火兩翼合圍斷其歸路】兵法奇謀全殲匪眾，大顯將帥智略", meta: `勝算 ${witProb}% · 免費 · 成功俘獲戰利銀 +220 兩、計謀 +2、軍功 +7、聲望 +8；被識破遭掠糧草 -18 擔、銀 -65 兩`, prob: witProb, action: "evt_hol_grs_ambush" },
          { title: "【備賞軍銀 45 兩固守塢堡，飛報郡兵兩面夾擊】保存實力零戰損，穩健化解危局", meta: "耗銀 45 · 100% 私兵無損 · 政績 +7、定力 +8、聲望 +6", prob: 100, costSilver: 45, action: "evt_hol_grs_parley" }
        ]
      },
      {
        id: "evt_hol_magistrate_petition", category: "hol", tone: "tradeoff",
        reqCond: () => effOff >= 3,
        title: "鳴冤鼓響 · 寒門舉子攔轎狀告豪強侵田",
        cg: CG_BANNERS.official_county,
        desc: `退衙歸府途中，數名滿身塵土的寒門讀書人忽跪伏官道高舉訴狀，泣訴鄉中豪族藉債強佔其祖產田畝，沿途圍觀百姓漸聚，眾目睽睽正望著你如何表態！`,
        choices: [
          { title: "【當街接狀升堂公審，鐵面勒令豪強退田賠罪】不畏權貴申張公道，博得青天美譽", meta: "100% 免費 · 政績 +7、清譽 +7、聲望 +8、朝廷忌憚 -8", prob: 100, action: "evt_hol_mp_justice" },
          { title: "【邀雙方入偏廳曉以利害，折價調停息訟止爭】圓融權衡既保百姓田契亦不結死仇", meta: `勝算 ${witProb}% · 免費 · 成功兩造心服獲謝禮 +155 兩、政績 +7、商才 +2；反覆斡旋耗體力 -7`, prob: witProb, action: "evt_hol_mp_settle" },
          { title: "【暗囑幕僚壓下訴狀，轉由豪族備銀私了結案】收籠豪門厚銀與人脈，然損士林清評", meta: "100% 免費 · 獲暗奉謝銀 +210 兩、權勢 +6（清譽 -8、朝廷忌憚 +4）", prob: 100, action: "evt_hol_mp_dismiss" }
        ]
      },
      {
        id: "evt_hol_branch_courier_boom", category: "hol", tone: "blessing",
        reqCond: () => (state.clanBranches || []).length >= 1 || (state.branchTradesDone || 0) >= 1,
        title: "別院飛鴿報價 · 外郡茶絲突現天價缺口",
        cg: CG_BANNERS.market,
        desc: `外郡別院管事連夜飛鴿傳書急報：因鄰境戰事阻斷官道，該郡茶葉錦緞一時奇貨可居、行價飆漲倍餘！若能趁機透過別院倉儲火速調貨，必可大發一筆亂世商財！`,
        choices: [
          { title: "【急撥 80 兩腳銀動員別院車隊連夜搶運出貨】快人一步搶佔暴利窗口，銀庫大豐收", meta: "耗銀 80 · 100% 實收商利 +185 兩（淨賺 +105）、商才 +2、聲望 +7", prob: 100, costSilver: 80, action: "evt_hol_bcb_rush" },
          { title: "【邀友好門閥合船分潤共銷緊俏貨源】獨樂不如眾樂，穩收利潤兼厚結世家商盟", meta: "100% 免費 · 實收分潤 +145 兩、隨機世家友好 +8、商會貢獻 +9、聲望 +7", prob: 100, action: "evt_hol_bcb_share" },
          { title: "【平價開倉穩住市面行情，杜絕奸商哄抬物價】以義商風骨贏取官民與商會盛讚", meta: "100% 免費 · 商會貢獻 +9、清譽 +8、政績 +7、聲望 +7", prob: 100, action: "evt_hol_bcb_hoard" }
        ]
      },
      {
        id: "evt_hol_corrupt_audit_trap", category: "hol", tone: "crisis",
        reqCond: () => effOff >= 5,
        title: "舊案反噬 · 被參豪族聯名上書反咬誣陷",
        cg: CG_BANNERS.other_official,
        desc: `先前辦案得罪的地方貪吏與豪強暗中串聯朝中黨羽，竟連夜遞上黑狀反咬${state.clanName}「私設衙刑、假公濟私」！若不及時反制，仕途考評與門庭清望皆恐受累！`,
        choices: [
          { title: "【呈上鐵證如山之卷宗帳冊於朝堂當面反參】以法理與實證徹底粉碎誣告，反贏聖眷", meta: `勝算 ${lawProb}% · 免費 · 成功徹底反殺誣告 · 政績 +7、清譽 +7、聲望 +8、忌憚 -7；舉證波折暫罰俸 -65 兩`, prob: lawProb, action: "evt_hol_cat_evidence" },
          { title: "【親訪朝堂故舊與清流御史聯名具保澄清】借人脈威望壓下黑狀，化險為夷", meta: `勝算 ${chaProb}% · 免費 · 成功故舊聯名力保 · 權勢 +8、聲望 +7、忌憚 -8；疏通費神耗銀 -75 兩`, prob: chaProb, action: "evt_hol_cat_allies" },
          { title: "【出銀 110 兩請京中中人轉圜銷案平息風波】破財消災免陷黨爭漩渦，穩妥自保", meta: "耗銀 110 · 100% 平安平息誣告 · 定力 +6、政績 +7、朝廷忌憚 -4", prob: 100, costSilver: 110, action: "evt_hol_cat_bribe" }
        ]
      },
      {
        id: "evt_hol_imperial_grain_levy", category: "hol", tone: "tradeoff",
        reqCond: () => (socialTier >= 2 || effOff >= 1 || (p.nobilityRank || 0) >= 1) && (state.farms.length >= 1 || state.resources.grain >= 45),
        title: "聖旨籌糧 · 禁軍出征急調本郡軍糧",
        cg: CG_BANNERS.edict_gate,
        desc: `洛京傳旨使者策馬直抵門庭：朝廷大軍平叛在即、前線軍糧告急，聖上聽聞${state.clanName}田莊豐實，特下旨命本宗籌措軍糧支援皇家禁軍！`,
        choices: [
          { title: "【慨然開倉上繳軍糧 30 擔報效社稷】傾力勤王贏得龍顏大悅，軍功與聖眷雙收", meta: "需糧草≥30 · 100% 零銀耗 · 軍功 +7、政績 +7、聲望 +8、洛京宗室關係 +8、忌憚 -7", prob: 100, action: "evt_hol_igl_full" },
          { title: "【以銀代糧急奉軍餉 95 兩協辦糧草】保住倉中口糧又全臣子本分，穩妥體面", meta: "耗銀 95 · 100% 軍功 +7、政績 +7、聲望 +7、朝廷忌憚 -8", prob: 100, costSilver: 95, action: "evt_hol_igl_half" },
          { title: "【上表陳明本郡收成尚薄，懇請減免緩徵】憑詞鋒博取寬限保庫存，惟恐聖上略生不悅", meta: `勝算 ${witProb}% · 免費 · 成功獲准免徵且得體察民情清譽 +6；未准遭斥聲望 -6、忌憚 +6`, prob: witProb, action: "evt_hol_igl_delay" }
        ]
      },
      {
        id: "evt_hol_wandering_alchemist", category: "hol", tone: "blessing",
        reqCond: () => (state.medicinesCraftedDone || 0) >= 1 || (state.mansion.warm_spring || 0) >= 1 || state.farms.length >= 1,
        title: "遊方丹師訪藥廬 · 秘傳古方切磋煉丹",
        cg: CG_BANNERS.spring,
        desc: `一位白鬚道骨的遊方老丹師循著藥香來到${state.clanName}門前，見貴府藥圃泉水清冽，欣然願於藥廬盤桓三日，將幾味失傳古藥方傾囊相授！`,
        choices: [
          { title: "【掃榻留宿三日，親隨老丹師研習炮製古法】學得奇術兼獲成藥入庫，受益無窮", meta: "100% 免費 · 獲「金瘡玉露膏」×2、「紫蘇安胎飲」×1、文才 +2、健康 +7、聲望 +6", prob: 100, action: "evt_hol_wa_learn" },
          { title: "【奉藥金 70 兩求購其隨身秘藏的珍稀丹丸】低價收羅名貴成藥充實家族藥庫", meta: "耗銀 70 · 100% 獲「麒麟送子湯」×1、「合歡醉春散」×2、「醉仙桃花釀」×2", prob: 100, costSilver: 70, action: "evt_hol_wa_buy" },
          { title: "【贈上等糧米與路銀送行，請其為本宗賜福題匾】結善緣積福德，清名氣運雙旺", meta: "100% 免費 · 幸運 +3、清譽 +7、心情 +8、聲望 +7", prob: 100, action: "evt_hol_wa_gift" }
        ]
      },
      {
        id: "evt_hol_frontier_supply_ambush", category: "hol", tone: "crisis",
        reqCond: () => hasRebelPref && ((state.warSupportsDone || 0) >= 1 || (state.fief.troops || 0) >= 40),
        title: "運糧官道遇伏 · 叛軍遊騎企圖火燒輜重",
        cg: CG_BANNERS.war,
        desc: `我族協助官軍押運軍糧的車隊行至峽谷官道時，山坡林間忽射下漫天火箭！數十名叛軍輕騎呼嘯衝下，意圖焚毀輜重斷絕前線補給！`,
        choices: [
          { title: "【親率私兵護衛迎面衝鋒，殺散叛軍遊騎】浴血保糧大破敵騎，立下顯赫戰功", meta: `勝算 ${marProb}% · 免費 · 成功軍功 +7、繳獲賞銀 +175 兩、聲望 +8、武藝 +2；遇創健康 -7、私兵 -6`, prob: marProb, action: "evt_hol_fsa_charge" },
          { title: "【棄空車誘敵搶掠，主力繞後火攻反圍遊騎】以奇計全保軍糧並反殲來犯之敵", meta: `勝算 ${witProb}% · 免費 · 成功軍功 +7、計謀 +2、賞銀 +195 兩、聲望 +8；識破失糧 -15 擔`, prob: witProb, action: "evt_hol_fsa_decoy" },
          { title: "【耗應急賞銀 55 兩就地結車陣死守待援】穩健護住全部輜重直至官軍趕來解圍", meta: "耗銀 55 · 100% 軍糧無損 · 軍功 +7、政績 +7、定力 +8、聲望 +7", prob: 100, costSilver: 55, action: "evt_hol_fsa_fortify" }
        ]
      },
      {
        id: "evt_hol_bodyguard_assassin", category: "hol", tone: "crisis",
        reqCond: () => !!activeBg || (state.guards || 0) >= 1,
        title: "長街暗箭 · 敵族刺客狙殺家主、親衛挺身護駕",
        cg: CG_BANNERS.chaos,
        desc: `薄暮回府行經杏花坊轉角，屋脊驟然射下三支淬毒冷箭！${activeBg ? `貼身親衛「${activeBg.name}」` : "隨行護院"}電光火石間拔刃格開冷箭並大喝護駕，數名蒙面刺客已持短刃撲下！`,
        choices: [
          { title: "【與親衛並肩反殺刺客，當街立威震懾宵小】以武勇反客為主生擒或擊斃刺客", meta: `勝算 ${marProb}% · 免費 · 成功繳獲贓銀 +155 兩、軍功 +7、聲望 +8、武藝 +2；激戰負傷健康 -7`, prob: marProb, action: "evt_hol_ba_counter" },
          { title: "【命親衛斷後活捉領頭刺客，拷問幕後黑手】追查暗殺線索與仇敵暗帳", meta: `勝算 ${witProb}% · 免費 · 成功得血仇線索 +1（若已雪仇則政績 +7）、計謀 +2、聲望 +7；刺客服毒逃逸心情 -8`, prob: witProb, action: "evt_hol_ba_capture" },
          { title: "【護駕急撤並鳴鑼招喚巡城金吾衛緝兇】平安脫身免冒鋒鏑，順勢借官府查辦", meta: "100% 免費 · 毫髮無傷 · 定力 +6、政績 +7、朝廷忌憚 -6", prob: 100, action: "evt_hol_ba_evade" }
        ]
      },
      {
        id: "evt_hol_capping_envoys", category: "hol", tone: "blessing",
        reqCond: () => socialTier >= 1 && state.children.some(c => isHomeKid(c) && !!c.courtesyName),
        title: "名門賀冠 · 九州世家遣使齊贈賀儀與名帖",
        cg: CG_BANNERS.clan_summit,
        desc: `聞聽${state.clanName}家風嚴謹、子弟及冠成材且門庭禮樂鼎盛，鄰近數家望族特遣執事奉上金玉賀儀與詩箋，登門慶賀並探詢今後聯宗往來之意！`,
        choices: [
          { title: "【耗銀 70 兩大開宗祠宴席回禮款待諸使】以名門氣度大展門風，博取九州盛讚", meta: "耗銀 70 · 100% 實收賀儀折銀 +195 兩（淨賺 +125）、隨機世家友好 +8、聲望 +8、後宅和睦 +8", prob: 100, costSilver: 70, action: "evt_hol_ce_banquet" },
          { title: "【依禮收下名帖賀儀並以自家墨寶回贈】不卑不亢清雅得體，名利兼收", meta: "100% 免費 · 收賀銀 +135 兩、聲望 +7、文才 +2、清譽 +6", prob: 100, action: "evt_hol_ce_accept" },
          { title: "【將各族賀禮全數轉捐本郡義學與寒門書生】仁厚義舉傳遍士林，清望大振", meta: "100% 免費 · 清譽 +7、聲望 +8、政績 +7、朝廷忌憚 -8", prob: 100, action: "evt_hol_ce_charity" }
        ]
      },
      {
        id: "evt_hol_inlaw_clan_feast", category: "hol", tone: "tradeoff",
        reqCond: () => state.children.some(c => c.alive && !c.expelled && !!c.marriedClanId && !c.spouseWidowed) || accessibleClans.some(c => c.allied || c.bloodPact),
        title: "親家聯宗議事 · 姻親望族邀共謀亂世商政大局",
        cg: CG_BANNERS.clan_summit,
        desc: `與本宗結有姻親或盟約的世家大族密遣族老赴府議事：眼下諸藩動向未明，親家願與${state.clanName}合資開闢新商路，或於朝堂聯名舉薦互為奧援！`,
        choices: [
          { title: "【合資 90 兩與親家共拓跨郡茶鹽大商號】姻親同心合股分紅，商財滾滾而來", meta: "耗銀 90 · 100% 首期分紅實收 +175 兩（淨賺 +85）、商才 +2、商會貢獻 +9、親家友好 +8", prob: 100, costSilver: 90, action: "evt_hol_icf_joint" },
          { title: "【於朝堂與親家互遞保薦摺、共築清流聲勢】借聯姻之力鞏固仕途與門閥權勢", meta: `勝算 ${lawProb}% · 免費 · 成功政績 +7、權勢 +8、聲望 +8、親家友好 +8；遭敵黨微彈清譽 -4`, prob: lawProb, action: "evt_hol_icf_court" },
          { title: "【僅敘兒孫家常、婉拒過度捆綁以防禍福相連】亂世守拙明哲保身，細水長流", meta: "100% 免費 · 定力 +8、朝廷忌憚 -6、後宅和睦 +8、聲望 +6", prob: 100, action: "evt_hol_icf_cautious" }
        ]
      },
      {
        id: "evt_hol_tomb_robbers", category: "hol", tone: "crisis",
        reqCond: () => (state.clanTombs || []).length >= 1 || (state.funeralsHeldDone || 0) >= 1,
        title: "祖塋夜警 · 摸金校尉潛入宗族墓園盜掘碑林",
        cg: CG_BANNERS.ancestral_tomb,
        desc: `守陵老僕連夜策馬奔回報訊：三更時分有一夥手持洛陽鏟的摸金賊潛入${state.clanName}祖塋松林，竟企圖盜掘先人神道碑與陪葬明器，全族聞訊無不震怒！`,
        choices: [
          { title: "【率親衛與武藝護院夜伏松林，生擒摸金賊首】親手雪恥護全祖塋，震懾四方宵小", meta: `勝算 ${marProb}% · 免費 · 成功繳獲賊贓 +165 兩、軍功 +7、聲望 +8、武藝 +2；夜戰受創健康 -7`, prob: marProb, action: "evt_hol_tr_ambush" },
          { title: "【繪像行文郡衙並聯名九州世家通緝盜墓賊】以禮法輿論大張撻伐，借官府雷霆緝兇", meta: `勝算 ${lawProb}% · 免費 · 成功清譽 +7、政績 +7、聲望 +8、忌憚 -6；賊逃未獲心情 -8`, prob: lawProb, action: "evt_hol_tr_litigate" },
          { title: "【耗銀 60 兩重築祖塋石牆並增派守陵莊丁】固若金湯永絕後患，先靈安穩無擾", meta: "耗銀 60 · 100% 祖塋無損 · 風水 +1（上限內）或聲望 +7、清譽 +8、和睦 +8", prob: 100, costSilver: 60, action: "evt_hol_tr_fortify" }
        ]
      },
      {
        id: "evt_hol_ally_call_arms", category: "hol", tone: "tradeoff",
        reqCond: () => accessibleClans.some(c => c.allied || c.bloodPact || (c.relation || 0) >= 35),
        title: "盟族急書借兵 · 友族遭流寇圍莊馳函求援",
        cg: CG_BANNERS.war,
        desc: `與我族交好的望族遣親信連夜飛騎送來蠟丸急書：大批亂世流寇突襲其郊外莊園，該族守備吃緊，懇請${state.clanName}念在同盟之誼火速發兵或籌糧解圍！`,
        choices: [
          { title: "【急調府中精銳星夜馳援友族，合擊破寇】雪中送炭結下過命交情，威震九州諸閥", meta: `勝算 ${marProb}% · 免費 · 成功友族關係 +8、厚謝禮銀 +210 兩、軍功 +7、聲望 +8；苦戰健康 -7、私兵 -5`, prob: marProb, action: "evt_hol_aca_march" },
          { title: "【籌銀 85 兩雇募義勇並備乾糧馳援解圍】不折損本宗私兵而盡盟友之義，穩妥圓滿", meta: "耗銀 85 · 100% 實收謝禮 +145 兩（淨賺 +60）、友族關係 +8、清譽 +7、聲望 +7", prob: 100, costSilver: 85, action: "evt_hol_aca_supplies" },
          { title: "【稱本郡亦有匪警婉拒出兵，僅修書慰問】亂世先保自家根基，謹慎避戰", meta: "100% 免費 · 兵力無損 · 定力 +6，然該友族心寒關係 -7、清譽 -4", prob: 100, action: "evt_hol_aca_decline" }
        ]
      },
      {
        id: "evt_hol_epitaph_master", category: "hol", tone: "blessing",
        reqCond: () => (state.mansion?.ancestral_hall || 0) >= 1 || (state.funeralsHeldDone || 0) >= 1,
        title: "文壇巨擘過境 · 當代大儒願為先祖親題墓誌神道碑",
        cg: CG_BANNERS.study,
        desc: `名動九州的當代文章宗師遊歷路過本郡，聽聞${state.clanName}孤門中興、慎終追遠仁孝可風，竟主動遣門生遞帖，願親撰千字神道碑文與墓誌銘傳諸後世！`,
        choices: [
          { title: "【備潤筆禮銀 75 兩盛筵恭請大儒揮毫刻碑】名文配名門流芳百世，全族書香大振", meta: "耗銀 75 · 100% 聲望 +8、清譽 +7、家主文才 +3、全體在世子嗣文才 +2、和睦 +8", prob: 100, costSilver: 75, action: "evt_hol_em_feast" },
          { title: "【邀大儒品茶論經，以真才實學折服免潤筆】清雅論道以文會友，名利雙收", meta: `勝算 ${witProb}% · 免費 · 成功聲望 +7、清譽 +7、文才 +2、藝才 +2；平手仍獲聲望 +6、文才 +1`, prob: witProb, action: "evt_hol_em_poetry" },
          { title: "【誠邀大儒順道赴家族私塾開壇講學半日】惠澤闔府幼嗣學業，清譽遠播", meta: "100% 免費 · 聲望 +8、清譽 +8、全體在世子嗣文才與計謀各 +2", prob: 100, action: "evt_hol_em_donate" }
        ]
      },
      {
        id: "evt_hol_imperial_vacancy", category: "hol", tone: "blessing",
        reqCond: () => Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0) >= 5 || (p.nobilityRank || 0) >= 2 || !!state.isRoyalKin,
        title: "朝闕虛席 · 聖上垂詢世家可有堪當重任者舉薦",
        cg: CG_BANNERS.court,
        desc: `早朝散班之際，吏部尚書傳達御旨：京畿與江淮尚有數處清要官缺待補，天子素聞${state.clanName}家學淵源、門生遍布九州，特允你密摺舉薦堪當大任之才！`,
        choices: [
          { title: "【舉賢不避親，力薦府中俊彥與清流門生補缺】壯大本宗朝堂聲勢與門生故吏網絡", meta: `勝算 ${lawProb}% · 免費 · 成功政績 +7、權勢 +7、聲望 +8、出師文生 +1；未蒙採納仍得清譽 +4`, prob: lawProb, action: "evt_hol_iv_merit" },
          { title: "【耗銀 60 兩順水推舟舉薦友好世家子弟結下深誼】博取友族重謝並築跨族政商同盟", meta: "耗銀 60 · 100% 實收友族厚禮 +140 兩（淨賺 +80）、隨機世家友好 +8、聲望 +7、權勢 +6", prob: 100, costSilver: 60, action: "evt_hol_iv_ally" },
          { title: "【謙稱不敢專擅用人之權，請聖上乾綱獨斷】急流守拙大消帝王猜忌，清流齊讚", meta: "100% 免費 · 清譽 +7、朝廷忌憚 -7、定力 +8、聲望 +6", prob: 100, action: "evt_hol_iv_humble" }
        ]
      },
      {
        id: "evt_hol_garden_snow_feast", category: "hol", tone: "blessing",
        reqCond: () => state.date.season === "冬" && ((state.mansion?.garden || 0) >= 1 || (state.mansion?.stage_hall || 0) >= 1 || (state.seasonalPartiesDone || 0) >= 1),
        title: "踏雪尋梅雅集 · 九州名士慕名齊赴本府宴會閣",
        cg: CG_BANNERS.garden_banquet,
        desc: `府中園林花木正盛，數名九州聞名的詩畫名士與風雅公子攜琴載酒慕名登門，願與${state.clanName}於水榭亭台共開一場流芳文壇的風雅盛會！`,
        choices: [
          { title: "【耗銀 70 兩開爐溫酒大辦九州詩畫雅宴】高朋滿座名士揮毫贈畫，名利雙收", meta: "耗銀 70 · 100% 賓客墨寶折銀 +160 兩（淨賺 +90）、文才 +2、藝才 +2、聲望 +8、和睦 +7", prob: 100, costSilver: 70, action: "evt_hol_gsf_grand" },
          { title: "【以即席聯句奪魁折服四座名士，風華絕代】不費分文憑才貌贏得滿堂喝采", meta: `勝算 ${witProb}% · 免費 · 成功聲望 +7、清譽 +7、文才 +2、魅力 +2；平手仍獲聲望 +6、心情 +7`, prob: witProb, action: "evt_hol_gsf_verse" },
          { title: "【婉謝外客改設暖閣私家團圓席，與正側室子嗣共賞】家宅溫馨細水長流", meta: "100% 免費 · 全體正側室與在世子嗣好感 +7、和睦 +7、心情 +9、情意 +8", prob: 100, action: "evt_hol_gsf_family" }
        ]
      },
      {
        id: "evt_hol_disciple_scandal", category: "hol", tone: "crisis",
        reqCond: () => ((state.graduatedLitDisciples || 0) + (state.graduatedMarDisciples || 0)) >= 1 || (state.hereditaryOfficesDone || 0) >= 1 || state.children.some(c => isClanKid(c) && c.recommendedOffice),
        title: "門生捲入黨爭 · 外任故吏遭政敵彈劾連累本宗",
        cg: CG_BANNERS.other_official,
        desc: `一名出身本宗門下、外放州縣的門生故吏近日在查稅時得罪權貴黨羽，反遭對方御史羅織罪名彈劾，連帶著朝中亦有風言影射${state.clanName}御下不嚴！`,
        choices: [
          { title: "【親撰辯疏於朝堂據理力爭，力保門生清白】護短明志令九州門生歸心效死", meta: `勝算 ${lawProb}% · 免費 · 成功政績 +7、權勢 +8、聲望 +8、清譽 +6；落敗忌憚 +6、心情 -8`, prob: lawProb, action: "evt_hol_ds_defend" },
          { title: "【耗銀 95 兩暗中疏通都察院息事寧人並調離漩渦】化險為夷保住門生與本宗顏面", meta: "耗銀 95 · 100% 平安化解風波 · 定力 +6、聲望 +6、隨機世家友好 +7", prob: 100, costSilver: 95, action: "evt_hol_ds_mediate" },
          { title: "【大義滅親主動劃清界線並請朝廷依法嚴辦】即時止損換取天子信任，然失門生之心", meta: "100% 免費 · 清譽 +7、朝廷忌憚 -7，然權勢 -4", prob: 100, action: "evt_hol_ds_distance" }
        ]
      },
      {
        id: "evt_hol_imperial_procurement", category: "hol", tone: "blessing",
        reqCond: () => state.farms.length >= 1 && curSeason === "秋",
        title: "朝廷秋糧官採急令 · 諸郡世家競標直供大單",
        cg: CG_BANNERS.farm_harvest,
        desc: `轉運使司快馬下達急令：北方邊鎮秋防將至，特向本郡殷實世家溢價急採新穀與桑麻，凡如期足額交付者皆賜軍功政績與官採金字憑證！`,
        choices: [
          { title: "【撥出精糧 18 擔搶先接下邊鎮官採急單】以充足存糧博取朝廷重賞與高價折銀", meta: "需糧≥18 · 100% 實收銀 +165 兩、軍功 +7、聲望 +7、清譽 +8（存糧不足則改抽銀助運）", prob: 100, action: "evt_hol_ip_deliver" },
          { title: "【耗銀 65 兩精選莊園上等貢茶與良種並呈】以極品成色博取轉運使特等嘉許", meta: "耗銀 65 · 100% 實收賞銀 +145 兩（淨賺 +80）、政績 +7、商才 +2、聲望 +7", prob: 100, costSilver: 65, action: "evt_hol_ip_quality" },
          { title: "【婉謝官採保留存糧自守，防備亂世荒年】寧留餘糧在手以安闔府上下", meta: "100% 免費 · 粗糧 +12 擔、定力 +6、後宅和睦 +6", prob: 100, action: "evt_hol_ip_decline" }
        ]
      },
      {
        id: "evt_hol_canal_smugglers", category: "hol", tone: "crisis",
        reqCond: () => state.shops.length >= 1 || (state.clanBranches || []).length >= 1 || (state.caravansCompleted || 0) >= 1,
        title: "運河渡口漕幫索稅 · 水路商船受阻停泊",
        cg: CG_BANNERS.canal_caravan,
        desc: `一隊載滿綢緞與藥材的${state.clanName}運河商船行至石橋閘口時，忽遭地方漕幫頭目帶數十水手橫船截道，藉口水閘修繕強索重額「過江茶水銀」！`,
        choices: [
          { title: "【調遣府中親衛與鏢師硬闖閘口震懾漕幫】以雷霆武力立威，令水路宵小聞風讓道", meta: `勝算 ${marProb}% · 免費 · 成功繳獲賠禮銀 +150 兩、軍功 +7、聲望 +7；衝突受損銀 -55 兩、健康 -8`, prob: marProb, action: "evt_hol_cs_escort" },
          { title: "【憑九州商會名帖登船與漕幫總舵主談判議和】以商道規矩折服對方免去苛索", meta: `勝算 ${comProb}% · 免費 · 成功免稅通行並獲商利 +115 兩、商才 +2、聲望 +6；議價不成付銀 -50 兩`, prob: comProb, action: "evt_hol_cs_negotiate" },
          { title: "【耗銀 60 兩付清過江費並簽訂常年水道平安契】破財消災換取日後水路暢通", meta: "耗銀 60 · 100% 商貨安抵回收 +95 兩（淨賺 +35）、商會貢獻 +8、定力 +4", prob: 100, costSilver: 60, action: "evt_hol_cs_reroute" }
        ]
      },
      {
        id: "evt_hol_shadow_intercept", category: "hol", tone: "tradeoff",
        reqCond: () => state.npcs.some(n => isFreeLive(n) && !isBloodFeud(n) && !n.pregnancy && n.isRetainer && n.retainerDuty === "spy"),
        title: "暗樁截獲敵族密信 · 朝堂密檔機鋒權衡",
        cg: CG_BANNERS.other_official,
        desc: `深夜書齋，心腹暗樁悄悄送入一封自酒肆驛卒手中截獲的火漆密信——信中赫然載有九州某強藩望族私通漕運漏稅與圖謀排擠清流的確鑿把柄！`,
        choices: [
          { title: "【具疏密呈御前揭發強閥不法，立功邀賞】以鐵面忠貞贏得天子與清流盛讚", meta: `勝算 ${lawProb}% · 免費 · 成功政績 +7、清譽 +7、聲望 +8、最強敵族威勢 -7；遭反咬忌憚 +6`, prob: lawProb, action: "evt_hol_si_expose" },
          { title: "【暗遣心腹持抄本秘會對方家主，以把柄換取商路讓利】不動聲色榨取實惠銀兩", meta: `勝算 ${witProb}% · 免費 · 成功獲封口讓利銀 +195 兩、計謀 +2、權勢 +6（清譽 -3）；談崩對方關係 -7`, prob: witProb, action: "evt_hol_si_leverage" },
          { title: "【當場焚毀密信不涉朝堂黨爭漩渦】深諳亂世明哲保身之道，守正養晦", meta: "100% 免費 · 朝廷忌憚 -8、定力 +8、清譽 +6、心情 +6", prob: 100, action: "evt_hol_si_burn" }
        ]
      },
      {
        id: "evt_hol_canal_salt_windfall", category: "hol", tone: "blessing",
        reqCond: () => state.shops.length >= 1 || (state.canalFleetsDone || 0) >= 1 || (state.clanMines || []).length >= 1,
        title: "運河官鹽引票開閘 · 淮揚水運暴利商機",
        cg: CG_BANNERS.canal_caravan,
        desc: `兩淮轉運衙門臨時釋出一批官鹽水運引票，南來北往的巨賈聞風雲集運河碼頭！憑${state.clanName}如今的商望與船路人脈，正可搶佔頭籌！`,
        choices: [
          { title: "【籌銀 95 兩獨包頭批官鹽引票沿河疾運】趁市高北銷，賺取驚人漕運厚利", meta: "耗銀 95 · 100% 實收銀 +175 兩（淨賺 +80）、商才 +2、商會貢獻 +8、聲望 +7", prob: 100, costSilver: 95, action: "evt_hol_csw_charter" },
          { title: "【邀友好望族合股分運鹽引，共享水運之利】有錢同賺鞏固九州商盟根基", meta: "100% 免費 · 分紅實收 +145 兩、隨機望族友好 +8、聲望 +7、清譽 +4", prob: 100, action: "evt_hol_csw_share" },
          { title: "【購下平價官鹽轉撥本郡義倉平價惠民】不逐私利而收民心，清流齊聲讚譽", meta: "100% 免費 · 清譽 +7、政績 +7、朝廷忌憚 -8、聲望 +8", prob: 100, action: "evt_hol_csw_donate" }
        ]
      },
      {
        id: "evt_hol_academy_debate_clash", category: "hol", tone: "tradeoff",
        reqCond: () => (state.mansion.school || 0) >= 1 || (state.mansion.library || 0) >= 1 || (state.academyStudiesDone || 0) >= 1,
        title: "白鹿書院南北學派論戰 · 邀家主登壇折衝",
        cg: CG_BANNERS.academy_courtyard,
        desc: `清風拂過白鹿講壇，中原理學大儒與江南經世才子因賦稅與科舉策論激辯不下，書院山長素仰${state.clanName}書香清望，特請你登壇主持公論！`,
        choices: [
          { title: "【親登講壇融貫南北兩派立言折衝】憑真才實學定鼎士林輿論，名動天下書院", meta: `勝算 ${litProb}% · 免費 · 成功文才 +3、清譽 +7、聲望 +8、在府子嗣文才 +2；平局仍得文才 +1、聲望 +6`, prob: litProb, action: "evt_hol_adc_lead" },
          { title: "【出資 65 兩刻板印行雙方論著以廣文脈】慷慨捐資化解紛爭，兼收兩派好感", meta: "耗銀 65 · 100% 聲望 +8、清譽 +7、政績 +7、出師文生 +1（若已建書院）", prob: 100, costSilver: 65, action: "evt_hol_adc_patron" },
          { title: "【謙稱後學旁聽觀摩，不輕捲學派門戶之爭】靜觀其變反得計謀與清靜定力", meta: "100% 免費 · 計謀 +2、定力 +6、心情 +8、聲望 +6", prob: 100, action: "evt_hol_adc_neutral" }
        ]
      },
      {
        id: "evt_hol_hunting_ambush", category: "hol", tone: "crisis",
        reqCond: () => !p.pregnancy && (state.date.season === "秋" || state.date.season === "冬") && ((state.huntsCompleted || 0) >= 1 || (state.fief.troops || 0) >= 30 || (state.guards || 0) >= 2),
        title: "秋獮深山驚遇流寇伏兵 · 獵場血戰突圍",
        cg: CG_BANNERS.hunting_ground,
        desc: `楓林深處忽聞尖銳哨響！一夥潛伏於深山圍場外圍的潰兵流寇見${state.clanName}獵隊人馬鮮衣怒馬，竟拉弓圍攏妄圖劫馬擄人！`,
        choices: [
          { title: "【親率親衛與獵手策馬反衝，一舉擊潰伏寇】血戰揚威奪回賊馬與軍資", meta: `勝算 ${marProb}% · 免費 · 成功繳獲銀 +175 兩、軍功 +7、武藝 +2、聲望 +8；負傷健康 -7、軍功 +6`, prob: marProb, action: "evt_hol_ha_charge" },
          { title: "【借楓林地形布設連弩誘敵，以奇計破陣】兵不血刃重創悍匪並顯統兵智略", meta: `勝算 ${witProb}% · 免費 · 成功計謀 +2、軍功 +7、私兵士氣 +7、聲望 +7；失算折銀 -60 兩`, prob: witProb, action: "evt_hol_ha_ambush" },
          { title: "【鳴響求援鏑箭棄置獵獲全速退回營盤】保全人馬性命為先，不與亡命之徒硬拚", meta: "100% 免費 · 全員平安、定力 +6，微損粗糧 -10 擔、聲望 -6", prob: 100, action: "evt_hol_ha_retreat" }
        ]
      }
    ];

    const romanceEvents = [
      {
        id: "evt_rom_secret_tryst", category: "romance", tone: "crisis",
        reqCond: () => !!unmarriedRom,
        targetNpcId: unmarriedRom ? unmarriedRom.id : null,
        title: "月下私會走漏 · 世家清流非議",
        cg: CG_BANNERS.chamber,
        desc: `昨夜你與「${unmarriedRom ? unmarriedRom.name : "心儀之人"}」於杏花巷月下私會談心，竟被一名好事的文士撞破，今早茶樓裡已傳出風言風語，對家宗族也派人前來探問虛實！`,
        choices: [
          { title: "【坦然護愛明心志】當眾牽住對方手腕大方承認兩情相悅", meta: `勝算 ${chaProb}% · 免費 · 成功對方友誼 +7、愛戀 +7、聲望 +6、心情 +7、其宗族關係 +7；失敗清譽 -8、聲望 -7（對方仍感動友誼 +6、愛戀 +5）`, prob: chaProb, action: "evt_rom_tryst_admit" },
          { title: "【打點茶肆平流言】花 75 兩請說書人改口稱為「夜會論詩」", meta: "耗銀 75 · 100% 圓滿化解流言 · 對方友誼 +6、愛戀 +6 · 清譽 +4", prob: 100, costSilver: 75, action: "evt_rom_tryst_cover" },
          { title: "【矢口否認先保清名】淡然撇清關係免惹世家清流閒話", meta: "100% 免費 · 清譽 +6、聲望 +5，然對方心冷友誼 -7、愛戀 -8、心情 -7", prob: 100, action: "evt_rom_tryst_deny" }
        ]
      },
      {
        id: "evt_rom_divorce_plea", category: "romance", tone: "crisis",
        reqCond: () => spousePool.length >= 1 && (minSpouseAff < 65 || curHarmony < 55),
        targetNpcId: lowestPartner ? lowestPartner.id : null,
        title: "青絲未雪恩先冷 · 正側室委屈請離",
        cg: CG_BANNERS.chamber,
        desc: `細雨敲窗，${lowestPartner ? (lowestPartner.isSpouse ? "正室" : "側君") : "枕邊人"}「${lowestPartner ? lowestPartner.name : "伴侶"}」獨坐燈下淚痕未乾，輕聲遞上一紙素箋嘆道：「自入府以來見你日日奔波、冷落院落，我斜倚薰籠坐到明，若君心已淡，不如賜我一紙和離書歸家吧……」`,
        choices: [
          { title: "【擁入懷中剖白深情】摒退僕役相擁徹夜細訴衷腸許以白首", meta: `勝算 ${chaProb}% · 免費 · 成功對方友誼 +9、愛戀 +7、後宅和睦 +7、心情 +7；未哄妥仍損和睦 -7、友誼 -5、愛戀 -3`, prob: chaProb, action: "evt_rom_divorce_coax" },
          { title: "【重修雅院描眉安撫】耗銀 85 兩翻新其花窗小院並親手題畫相贈", meta: "耗銀 85 · 100% 破涕為笑 · 對方友誼 +8、愛戀 +9 · 後宅和睦 +7 · 情意 +7", prob: 100, costSilver: 85, action: "evt_rom_divorce_gift" },
          { title: "【冷淡斥莫使小性子】稱族務繁重無暇哄人，拂袖轉宿書齋", meta: "100% 免費 · 定力 +4，然對方傷心友誼 -7、愛戀 -8、和睦 -7、心情 -7", prob: 100, action: "evt_rom_divorce_cold" }
        ]
      },
      {
        id: "evt_rom_love_rival", category: "romance", tone: "crisis",
        reqCond: () => romPool.some(n => (n.romance || 0) >= 40),
        targetNpcId: topRom ? topRom.id : null,
        title: "權貴情敵攔路 · 爭風吃醋修羅場",
        cg: CG_BANNERS.court,
        desc: `與「${topRom ? topRom.name : "心上人"}」行經長街酒樓時，一名傲慢的藩鎮紈絝公子忽率家丁攔住去路，色眯眯盯著對方姿色才情，竟揚言要強行下聘納作禁臠！`,
        choices: [
          { title: "【挺身對峙護愛侶】跨前一步以武藝或銳辭當街壓服狂徒", meta: `勝算 ${duelProb}% · 免費 · 成功對方友誼 +7、愛戀 +7、聲望 +7、情意 +8；失敗擦傷健康 -7、聲望 -6（對方關切友誼 +6、愛戀 +6）`, prob: duelProb, action: "evt_rom_rival_duel" },
          { title: "【重金包場宣示主權】豪擲 95 兩包下整座畫舫酒樓令情敵顏面掃地", meta: "耗銀 95 · 100% 震懾情敵 · 對方友誼 +9、愛戀 +7 · 聲望 +6 · 心情 +7", prob: 100, costSilver: 95, action: "evt_rom_rival_outbid" },
          { title: "【暫避鋒芒拉人繞道】顧忌對方權勢不願硬碰，匆匆帶人離場", meta: "100% 免費 · 無傷無損，然聲望 -6、對方微覺委屈友誼 -7、愛戀 -4、心情 -8", prob: 100, action: "evt_rom_rival_yield" }
        ]
      },
      {
        id: "evt_rom_elopement_plea", category: "romance", tone: "tradeoff",
        reqCond: () => state.children.some(c => isHomeKid(c) && !c.abductedByNpcId && c.age >= 15 && !c.spouseName),
        title: "兩情相悅私定終身 · 族人叩請成全",
        cg: CG_BANNERS.chamber,
        desc: `府中一名年輕族人與門下才俊日久生情、竟已暗換同心結私定終身！今日二人攜手跪於正堂階下，眼眶微紅懇請家主破除門第偏見，認下這樁良緣！`,
        choices: [
          { title: "【破格成全賜彩禮】撥銀 70 兩為二人操辦婚儀成就佳話", meta: "耗銀 70 · 100% 後宅和睦 +7 · 清譽 +8 · 聲望 +6 · 心情 +8", prob: 100, costSilver: 70, action: "evt_rom_elope_bless" },
          { title: "【出題考校才德再定】親自考較對方人品學識，過關便准入族", meta: `勝算 ${witProb}% · 免費 · 成功得佳婿聲望 +7、和睦 +7、定力 +6；未過關怨聲微起和睦 -8、心情 -6`, prob: witProb, action: "evt_rom_elope_test" },
          { title: "【恪守門第嚴令拆散】以世家聯姻大局為重，喝令二人斷絕往來", meta: "100% 免費 · 聲望 +9、清譽 +4，然府中怨氣深重和睦 -7、心情 -7", prob: 100, action: "evt_rom_elope_forbid" }
        ]
      },
      {
        id: "evt_rom_poetry_fame", category: "romance", tone: "tradeoff",
        reqCond: () => !pureLockedGlobal && (p.stats.lit >= 48 || p.stats.art >= 48 || socialTier >= 1),
        title: "情詩流傳坊間 · 異瞳才俊惹相思",
        cg: CG_BANNERS.court,
        desc: `你隨手題在花箋上的一首婉約情詩不知被誰抄了出去，如今竟紅遍${pref.name}青樓茶肆與名門書齋！無數世家公子爭相傳抄寄贈心上人，更有人重金求見你這位異瞳詩仙！`,
        choices: [
          { title: "【蘭亭設茶以詩會友】順勢雅集回應滿城仰慕結識絕色知音", meta: `勝算 ${chaProb}% · 免費 · 成功結識高魅名流（友誼 +7、愛戀 +7）、聲望 +7、情意 +8、藝才 +2；受擾微累仍得聲望 +8`, prob: chaProb, action: "evt_rom_poem_embrace" },
          { title: "【書肆刊印賺取潤筆】授權書商雕版印行《異瞳風月集》分紅", meta: `勝算 ${comProb}% · 免費 · 成功大賺潤筆銀 +145 兩、藝才 +2（清譽微降 -4）；銷路平平得 +40 兩`, prob: comProb, action: "evt_rom_poem_sell" },
          { title: "【閉門謝客靜守清名】婉拒一切風月邀約專心家學免生桃花債", meta: "100% 免費 · 清譽 +8、定力 +6、文才 +2", prob: 100, action: "evt_rom_poem_lowkey" }
        ]
      },
      {
        id: "evt_rom_jealous_feast", category: "romance", tone: "tradeoff",
        reqCond: () => !isPureHead(state) && romPool.filter(n => (n.romance || 0) >= 45).length >= 2 && (curHarmony < 76 || romPool.slice(0, 2).some(n => (n.romance || 0) < 82)),
        targetNpcId: topRom ? topRom.id : null,
        targetNpcId2: secondRom ? secondRom.id : null,
        title: "花廳醋海修羅場 · 兩位佳人同席爭盞",
        cg: CG_BANNERS.chamber,
        desc: `今日花廳設席偏巧撞了期——「${topRom ? topRom.name : "知己甲"}」與「${secondRom ? secondRom.name : "知己乙"}」同時前來探訪！席間二人笑語溫和卻句句帶刺、互不相讓地替你斟酒夾菜，滿廳醋意暗湧！`,
        choices: [
          { title: "【巧語周旋左右逢源】笑誇二人各擅勝場並親自對敬合歡酒", meta: `勝算 ${chaProb}% · 免費 · 成功二人友誼各 +7、愛戀各 +7、和睦 +7、情意 +8、心情 +7；說漏嘴反致和睦 -7、二人友誼各 -6、愛戀各 -4`, prob: chaProb, action: "evt_rom_feast_balance" },
          { title: "【各贈玉簪一視同仁】當場撥銀 80 兩備下一對羊脂玉簪分贈二人", meta: "耗銀 80 · 100% 笑顏並綻 · 二人友誼各 +6、愛戀各 +6 · 後宅和睦 +7 · 心情 +7", prob: 100, costSilver: 80, action: "evt_rom_feast_gift" },
          { title: "【偏心獨寵最愛之人】毫不掩飾傾心之意，滿席只牽最愛者之手", meta: `100% 免費 · ${topRom ? topRom.name : "偏愛者"}友誼 +9、愛戀 +7 與情動 +7，然另一人醋怒友誼 -7、愛戀 -8、和睦 -7`, prob: 100, action: "evt_rom_feast_favor" }
        ]
      },
      {
        id: "evt_rom_purple_hairpin", category: "romance", tone: "tradeoff",
        reqCond: () => !!unmarriedRom,
        targetNpcId: unmarriedRom ? unmarriedRom.id : null,
        title: "紫釵為信重逢 · 家族逼婚考驗",
        cg: CG_BANNERS.chamber,
        desc: `忽得密信急報：「${unmarriedRom ? unmarriedRom.name : "心上人"}」家中長輩欲強行逼其與陌生權閥聯姻，對方含淚託僕送來一支定情紫玉釵，只留八字「見釵如見人，盼君定奪」！`,
        choices: [
          { title: "【攜釵闖府當堂搶親】直赴對家門庭憑風采與深情力挽狂瀾", meta: `勝算 ${chaProb}% · 免費 · 成功對方友誼 +7、愛戀 +7、聲望 +7、情意 +8、心情 +8；失敗受阻健康 -8、聲望 -6（對方仍感念友誼 +6、愛戀 +6）`, prob: chaProb, action: "evt_rom_pin_rescue" },
          { title: "【備厚禮以正禮壓服】親攜 110 兩聘禮上門說服對家長輩退讓", meta: "耗銀 110 · 100% 圓滿化解逼婚 · 對方友誼 +7、愛戀 +7 · 該世家關係 +8 · 聲望 +6", prob: 100, costSilver: 110, action: "evt_rom_pin_dowry" },
          { title: "【密遞深情長信相約】託人回書安撫對方並立誓功成之日必迎歸", meta: "100% 免費 · 對方友誼 +6、愛戀 +5、定力 +6、文才 +2、心情 -4", prob: 100, action: "evt_rom_pin_letter" }
        ]
      },
      {
        id: "evt_rom_moonlit_visit", category: "romance", tone: "blessing",
        reqCond: () => romPool.length >= 1 && curSeason === "冬",
        targetNpcId: topRom ? topRom.id : null,
        title: "雪夜踏月訪梅 · 知己圍爐添香",
        cg: CG_BANNERS.chamber,
        desc: `寒夜初雪紛飛，門外忽然傳來輕輕叩環聲——竟是「${topRom ? topRom.name : "知己"}」披著狐裘、提著一壺溫熱青梅酒踏雪而來，眉眼沾著細雪笑道：「見窗內燈火未熄，特來陪你喝一杯。」`,
        choices: [
          { title: "【圍爐煮酒徹夜長談】添炭溫酒對雪細訴平生抱負與舊夢", meta: "100% 免費 · 對方友誼 +8、愛戀 +7、默契 +7、心情 +8、情意 +8", prob: 100, action: "evt_rom_moon_drink" },
          { title: "【琴簫合奏鳳求凰】展琴取簫共譜一曲相思雅韻", meta: "100% 免費 · 對方友誼 +8、愛戀 +9、藝才 +3、後宅和睦 +8、心情 +8", prob: 100, action: "evt_rom_moon_qin" },
          { title: "【執傘共步雪廊贈爐】遞上暖手鎏金手爐並肩賞盡庭中寒梅", meta: "100% 免費 · 對方友誼 +7、愛戀 +8、情意 +8、健康 +6、清譽 +5", prob: 100, action: "evt_rom_moon_walk" }
        ]
      },
      {
        id: "evt_rom_sickbed_care", category: "romance", tone: "blessing",
        reqCond: () => romPool.length >= 1,
        targetNpcId: topRom ? topRom.id : null,
        title: "病榻衣不解帶 · 細熬湯藥見真情",
        cg: CG_BANNERS.chamber,
        desc: `近日連日奔波偶感風寒發起低熱，昏沉醒來時，卻見「${topRom ? topRom.name : "心上人"}」正坐在榻邊親手吹涼一碗熱騰騰的藥膳，眼下帶著熬夜的青影，見你睜眼瞬間綻出溫柔笑意。`,
        choices: [
          { title: "【留伴榻畔相依而眠】輕握對方微涼掌心，溫存調養整夜", meta: "100% 免費 · 對方友誼 +7、愛戀 +7、默契 +7、和睦 +7、健康 +7、心情 +8", prob: 100, action: "evt_rom_sick_stay" },
          { title: "【執玉簪替其挽青絲】感念照料之恩，親手替其整理散落長髮", meta: "100% 免費 · 對方友誼 +8、愛戀 +7、情意 +8、文才 +2、心情 +7", prob: 100, action: "evt_rom_sick_herb" },
          { title: "【執手許下白首之約】於病榻低聲立誓此生定不負這番深情", meta: "100% 免費 · 對方友誼 +9、愛戀 +7、情動 +7、定力 +6、聲望 +6", prob: 100, action: "evt_rom_sick_pledge" }
        ]
      },
      {
        id: "evt_rom_homecoming_joy", category: "romance", tone: "blessing",
        reqCond: () => spousePool.length >= 1,
        targetNpcId: mainPartner ? mainPartner.id : null,
        title: "省親團圓佳訊 · 姻親盛讚門庭",
        cg: CG_BANNERS.mansion,
        desc: `吉日良辰，${mainPartner ? `「${mainPartner.name}」本家親族遣使迎請省親團圓` : "已聯姻成家的子嗣攜姻親回門省親"}，對方族中長輩盛讚${state.clanName}待人溫厚、家風清正，特意回贈禮箱慶賀兩姓之好！`,
        choices: [
          { title: "【八抬軟轎盛儀陪行】親自備禮護送省親彰顯無雙寵愛", meta: "100% 免費 · 伴侶友誼 +8、愛戀 +7、親家世家關係 +8、和睦 +7、聲望 +7、心情 +8", prob: 100, action: "evt_rom_home_escort" },
          { title: "【花廳設席反宴親家】邀請親家過府共聚把酒言歡並收賀禮", meta: "100% 免費 · 聲望 +6、收親家賀銀 +90 兩、和睦 +7、情意 +8", prob: 100, action: "evt_rom_home_feast" },
          { title: "【留居暖閣靜享清閒】謝絕繁文縟節，在府中共度甜蜜二人時光", meta: "100% 免費 · 伴侶友誼 +8、愛戀 +9、情動 +7、心情 +9、體力 +9", prob: 100, action: "evt_rom_home_quiet" }
        ]
      },
      {
        id: "evt_rom_cold_war", category: "romance", tone: "crisis",
        reqCond: () => {
          const cwTarget = mainPartner || topRom;
          return (spousePool.length >= 1 || romPool.some(n => (n.romance || 0) >= 45)) && (curHarmony < 74 || (cwTarget && ((cwTarget.romance || 0) < 80 || (cwTarget.synergy || 0) < 45)));
        },
        targetNpcId: (mainPartner || topRom) ? (mainPartner || topRom).id : null,
        title: "舊箋生隙 · 誤會冷戰風波",
        cg: CG_BANNERS.chamber,
        desc: `案頭一封昔日故人寄來的泛黃詩箋不巧被「${(mainPartner || topRom) ? (mainPartner || topRom).name : "心上人"}」撞見，對方誤以為你舊情難忘，合上信匣垂眸冷淡離去，接連兩日閉門不見！`,
        choices: [
          { title: "【出示舊箋溫言解釋】親赴院中細說當年原委，執手剖白心跡", meta: `勝算 ${chaProb}% · 免費 · 成功冰釋前嫌友誼 +8、愛戀 +7、默契 +8、和睦 +7；解釋未妥仍留芥蒂友誼 -6、愛戀 -4、和睦 -8`, prob: chaProb, action: "evt_rom_cold_explain" },
          { title: "【備點心玉飾登門哄慰】花銀 75 兩親選對方心頭好並題箋賠罪", meta: "耗銀 75 · 100% 轉嗔為喜 · 對方友誼 +8、愛戀 +9、和睦 +7、心情 +7", prob: 100, costSilver: 75, action: "evt_rom_cold_gift" },
          { title: "【暫且冷靜各安院落】覺對方太過多心不肯低頭，先各自靜思幾日", meta: "100% 免費 · 定力 +5，然冷戰傷情友誼 -9、愛戀 -6、和睦 -7、心情 -8", prob: 100, action: "evt_rom_cold_pride" }
        ]
      },
      {
        id: "evt_rom_clan_object", category: "romance", tone: "crisis",
        reqCond: () => !!unmarriedClanRom,
        targetNpcId: unmarriedClanRom ? unmarriedClanRom.id : null,
        title: "門第阻愛 · 對方族老登門反對",
        cg: CG_BANNERS.court,
        desc: `你與「${unmarriedClanRom ? unmarriedClanRom.name : "心上人"}」往來漸密的消息傳回對方宗族，對家一位固執的族老竟親自登門，言辭間嫌棄${state.clanName}歷經戰禍根基尚淺，欲強令子弟與你斷絕往來！`,
        choices: [
          { title: "【據理陳述興族實績】不卑不亢展露才略與治家宏圖折服族老", meta: `勝算 ${witProb}% · 免費 · 成功對方友誼 +7、愛戀 +7、其世家關係 +8、聲望 +6；失敗遭奚落聲望 -6、心情 -8（對方私下安慰友誼 +5、愛戀 +4）`, prob: witProb, action: "evt_rom_obj_prove" },
          { title: "【備厚禮商契彰顯誠意】奉上 100 兩重禮與互市契書打動長輩", meta: "耗銀 100 · 100% 族老點頭認可 · 對方友誼 +8、愛戀 +7、其世家關係 +8、聲望 +6", prob: 100, costSilver: 100, action: "evt_rom_obj_dowry" },
          { title: "【暫時退讓約定低調】先允諾減少明面往來，待功成名就再提親", meta: "100% 免費 · 定力 +6、清譽 +4，然對方黯然友誼 -7、愛戀 -4、心情 -8", prob: 100, action: "evt_rom_obj_stepback" }
        ]
      },
      {
        id: "evt_rom_night_assassin", category: "romance", tone: "crisis",
        reqCond: () => romPool.length >= 1 && state.date.year >= 2,
        targetNpcId: topRom ? topRom.id : null,
        title: "暗巷擋刀 · 危難見真情考驗",
        cg: CG_BANNERS.war,
        desc: `夜歸行經石板暗巷，數名蒙面死士忽自瓦簷撲落揮刀直取要害！危急關頭，「${topRom ? topRom.name : "心上人"}」竟本能拉住你欲以身相擋，刀光映照出兩人眼底的驚悸與牽掛！`,
        choices: [
          { title: "【反身護愛揮刃破敵】一把將對方護入身後迎擊死士，生死與共", meta: `勝算 ${combatProb}% · 免費 · 成功對方友誼 +7、愛戀 +7、默契 +7、情意 +8、聲望 +6；失敗護人負傷健康 -7（對方含淚照料友誼 +8、愛戀 +9）`, prob: combatProb, action: "evt_rom_ass_shield" },
          { title: "【鳴鏑召護院官兵合圍】速發求援信號並擲銀 85 兩賞巡街武卒解圍", meta: "耗銀 85 · 100% 雙雙無恙脫險 · 對方友誼 +8、愛戀 +7、聲望 +6、和睦 +8", prob: 100, costSilver: 85, action: "evt_rom_ass_guard" },
          { title: "【十指緊扣借夜霧突圍】無意戀戰，緊握對方掌心熟稔抄近巷脫身", meta: "100% 免費 · 驚險脫險無重傷，對方友誼 +6、愛戀 +5、心情 -6、聲望 -6", prob: 100, action: "evt_rom_ass_flee" }
        ]
      },
      {
        id: "evt_rom_rain_shelter", category: "romance", tone: "tradeoff",
        reqCond: () => !pureLockedGlobal,
        title: "破廟避雨 · 孤燈共裘初動心",
        cg: CG_BANNERS.chamber,
        desc: `行經郊野忽遇傾盆驟雨，你策馬躲入山神古廟避雨，卻見廟中早有一位風姿出眾的公子生起一小堆柴火烤衣，雨幕隔絕塵世，孤燈搖曳間眉目更顯清俊動人。`,
        choices: [
          { title: "【解氅相贈抵足夜談】遞上乾爽狐裘共守柴火，從詩詞聊到亂世身世", meta: `勝算 ${chaProb}% · 免費 · 成功結識／深交名流（友誼 +9、愛戀 +7、默契 +7、情意 +8）；偶有拘謹仍得心情 +6`, prob: chaProb, action: "evt_rom_rain_cloak" },
          { title: "【分餅溫茶克己論道】禮數周全地隔火品茗閒談，進退有度", meta: "100% 免費 · 結識／增進友誼 +6、愛戀 +6、清譽 +6、文才 +2", prob: 100, action: "evt_rom_rain_talk" },
          { title: "【獨坐佛龕靜養閉目】雨歇即刻拱手告辭，不生多餘紅塵牽絆", meta: "100% 免費 · 體力 +9、定力 +6", prob: 100, action: "evt_rom_rain_distant" }
        ]
      },
      {
        id: "evt_rom_portrait_paint", category: "romance", tone: "tradeoff",
        reqCond: () => romPool.length >= 1,
        targetNpcId: topRom ? topRom.id : null,
        title: "丹青描眉 · 畫舫求畫風波",
        cg: CG_BANNERS.chamber,
        desc: `午後晴光照進畫舫軒窗，「${topRom ? topRom.name : "心上人"}」斜倚欄杆微風拂袖美如畫卷。鄰船幾位風雅文士見狀竟起鬨願出重金求一張小像，對方笑望向你等著你拿主意。`,
        choices: [
          { title: "【親自執筆細描眉眼】笑斥旁人莫窺，親手研墨替對方繪製絕色丹青", meta: `勝算 ${chaProb}% · 免費 · 成功對方友誼 +9、愛戀 +7、藝才 +3、情意 +8、心情 +7；筆拙畫歪惹對方輕笑友誼 +5、愛戀 +4`, prob: chaProb, action: "evt_rom_paint_self" },
          { title: "【重金延師繪雙人並蒂圖】花銀 65 兩請丹青聖手合繪二人並肩行樂圖", meta: "耗銀 65 · 100% 傳為風流佳話 · 對方友誼 +8、愛戀 +7、和睦 +7、聲望 +6", prob: 100, costSilver: 65, action: "evt_rom_paint_master" },
          { title: "【婉謝起鬨獨藏心底】拉下竹簾淡笑護住隱私，只留兩人私語時光", meta: "100% 免費 · 對方友誼 +6、愛戀 +5、情動 +7、清譽 +6", prob: 100, action: "evt_rom_paint_keep" }
        ]
      },
      {
        id: "evt_rom_secret_admirer", category: "romance", tone: "tradeoff",
        reqCond: () => !pureLockedGlobal && hasHome && (state.servants || 0) >= 1,
        title: "無名玉匣 · 神秘仰慕者暗贈花箋",
        cg: CG_BANNERS.mansion,
        desc: `清晨門房送來一只雕花沉香木匣，內盛一塊溫潤墨玉與一箋未署名情詩，字字傾慕你的異瞳風姿與治家氣度，卻偏偏未留門牌姓氏，惹得滿府僕役竊竊猜測。`,
        choices: [
          { title: "【循墨香筆跡暗訪尋人】憑文采與細心推斷贈匣人身分並登門回禮", meta: `勝算 ${witProb}% · 免費 · 成功結識傾慕名流（友誼 +7、愛戀 +7）、情意 +8、計謀 +2；線索中斷仍得玉飾折銀 +60`, prob: witProb, action: "evt_rom_adm_trace" },
          { title: "【收玉折銀免生枝節】淡笑收下這番無名仰慕並妥存私庫", meta: "100% 免費 · 銀兩 +105、心情 +8（艷名 +3）", prob: 100, action: "evt_rom_adm_keep" },
          { title: "【原匣奉還明示守節】遣人將玉匣置回門房婉謝，彰顯世家清正門風", meta: "100% 免費 · 清譽 +7、和睦 +8、聲望 +6", prob: 100, action: "evt_rom_adm_return" }
        ]
      },
      {
        id: "evt_rom_courtesan_riddle", category: "romance", tone: "tradeoff",
        reqCond: () => !pureLockedGlobal,
        title: "松竹燈謎 · 清倌設題覓知音",
        cg: CG_BANNERS.court,
        desc: `松竹風月閣今夜懸起百盞走馬宮燈，一位才貌雙絕的清倌於樓頭設下三道高難詩謎，聲稱不看門第財帛，凡能連破三題者即可入雅閣共品新茶、聽其獨奏一曲！`,
        choices: [
          { title: "【提筆揮毫連破三謎】展露世家文采驚艷滿樓賓客，奪得知音之約", meta: `勝算 ${witProb}% · 免費 · 成功結識絕色清倌（友誼 +7、愛戀 +7）、聲望 +6、藝才 +2、情意 +8；偶卡一題仍得文才 +1`, prob: witProb, action: "evt_rom_rid_solve" },
          { title: "【擲銀 70 兩包茶同樂】大度請滿廳雅士共賞絲竹順勢結交風流名士", meta: "耗銀 70 · 100% 結識一名松竹館／雅士人物（友誼 +8、愛戀 +9）、聲望 +6、心情 +7", prob: 100, costSilver: 70, action: "evt_rom_rid_bid" },
          { title: "【靜坐品茗細聽風聞】不爭風頭，趁滿座熱鬧暗中打聽坊間奇聞線索", meta: state.revenge?.resolved ? "100% 免費 · 計謀 +2、心情 +8，並偶得商道情報" : "100% 免費 · 計謀 +2、心情 +8，並偶得血仇線索或商道情報", prob: 100, action: "evt_rom_rid_watch" }
        ]
      },
      {
        id: "evt_rom_spring_blossom", category: "romance", tone: "blessing",
        reqCond: () => !p.pregnancy && romPool.length >= 1 && (!topRom || !topRom.pregnancy) && (state.date.season === "春" || state.date.month === 3 || state.date.month === 4),
        targetNpcId: topRom ? topRom.id : null,
        title: "杏花微雨 · 策馬踏青共折枝",
        cg: CG_BANNERS.mansion,
        desc: `城外十里杏林恰逢花期，微雨洗過青草格外清朗。「${topRom ? topRom.name : "心上人"}」早早牽來兩匹溫馴駿馬在門外相候，笑邀你放下案頭卷宗共赴半日春光。`,
        choices: [
          { title: "【同乘一騎漫遊杏林】收起拘謹共騎一馬，春風拂面衣香鬢影相依", meta: "100% 免費 · 對方友誼 +9、愛戀 +7、默契 +7、情動 +7、心情 +8", prob: 100, action: "evt_rom_blos_ride" },
          { title: "【折枝杏花親簪髮際】採下最嬌嫩的花枝斜插對方髮間，笑語溫存", meta: "100% 免費 · 對方友誼 +8、愛戀 +7、情意 +8、魅力 +2、和睦 +8", prob: 100, action: "evt_rom_blos_hairpin" },
          { title: "【臨溪鋪席對酌青梅】於花雨下攤開詩卷對弈小酌，洗盡塵勞", meta: "100% 免費 · 對方友誼 +8、愛戀 +9、藝才 +2、健康 +8、體力 +9", prob: 100, action: "evt_rom_blos_picnic" }
        ]
      },
      {
        id: "evt_rom_lantern_wish", category: "romance", tone: "blessing",
        reqCond: () => romPool.length >= 1,
        targetNpcId: topRom ? topRom.id : null,
        title: "河燈許願 · 並肩放燈祈白首",
        cg: CG_BANNERS.chamber,
        desc: `夜色溫柔，護城河面星火點點如落銀河。「${topRom ? topRom.name : "心上人"}」親手糊了兩盞精緻的並蒂蓮花燈，在岸邊青石階上輕喚你並肩俯身，將心願寫在燈芯紙箋裡。`,
        choices: [
          { title: "【許願歲歲白首不離】十指相扣輕推蓮燈入水，唯願此生執手相伴", meta: "100% 免費 · 對方友誼 +7、愛戀 +7、默契 +7、情意 +8、心情 +8", prob: 100, action: "evt_rom_wish_love" },
          { title: "【共祈門庭昌盛安康】許願亂世早息、家族血脈綿延，彼此扶持共進", meta: "100% 免費 · 對方友誼 +8、愛戀 +9、聲望 +6、後宅和睦 +7、幸運 +2", prob: 100, action: "evt_rom_wish_clan" },
          { title: "【笑稱秘願湊近留吻】賣個關子不說願望，趁燈影昏黃輕吻對方眉心", meta: "100% 免費 · 對方友誼 +9、愛戀 +7、情動 +7、心情 +9", prob: 100, action: "evt_rom_wish_secret" }
        ]
      },
      {
        id: "evt_rom_anniversary_vow", category: "romance", tone: "blessing",
        reqCond: () => spousePool.length >= 1 || romPool.some(n => n.loveToken),
        targetNpcId: annivTarget ? annivTarget.id : null,
        title: "結髮周年 · 紅燭重溫定情夜",
        cg: CG_BANNERS.chamber,
        desc: `光陰荏苒，今日恰逢你與「${annivTarget ? annivTarget.name : "摯愛"}」締結良緣的周年紀念。對方早已暗自點亮龍鳳紅燭、溫好當年同飲的花雕，眉眼間滿是藏不住的溫柔期盼。`,
        choices: [
          { title: "【花廳家宴闔府同賀】小設溫馨家席，與親近族人共慶百年好合", meta: "100% 免費 · 伴侶友誼 +8、愛戀 +7、後宅和睦 +7、聲望 +6、心情 +8", prob: 100, action: "evt_rom_anniv_banquet" },
          { title: "【暖閣紅燭重斟合巹】摒退僕役相擁耳鬢廝磨，重溫初定終身之夜", meta: "100% 免費 · 伴侶友誼 +7、愛戀 +7、默契 +7、情動 +7、情意 +8", prob: 100, action: "evt_rom_anniv_chamber" },
          { title: "【銘刻信物互贈情箋】親手替定情信物繫上新穗並互贈手書長箋珍藏", meta: "100% 免費 · 伴侶友誼 +9、愛戀 +7、文才 +2、藝才 +2、清譽 +8、和睦 +7", prob: 100, action: "evt_rom_anniv_gift" }
        ]
      },
      {
        id: "evt_mar_inlaw_visit", category: "romance", tone: "crisis",
        reqCond: () => spousePool.length >= 1,
        targetNpcId: mainPartner ? mainPartner.id : null,
        title: "親家登門挑剔 · 婚後禮數風波",
        cg: CG_BANNERS.court,
        desc: `${mainPartner ? `${mainPartner.isSpouse ? "正室" : "側君"}「${mainPartner.name}」` : "枕邊人"}的本家長輩今日忽然過府省親，進門便對花廳茶具與排場挑三揀四，明裡暗裡心疼自家子弟委屈，令${mainPartner ? mainPartner.name : "伴侶"}夾在中間既焦急又愧疚！`,
        choices: [
          { title: "【執手迎客溫言折服】當堂握緊伴侶之手細數婚後相扶點滴", meta: `勝算 ${chaProb}% · 免費 · 成功伴侶友誼 +7、愛戀 +7${mainPartnerClan ? `、${mainPartnerClan.name}關係 +8` : ""}、和睦 +7、聲望 +6；失敗遭數落聲望 -6、和睦 -8`, prob: chaProb, action: "evt_mar_inlaw_defend" },
          { title: "【立備珍饈孝敬厚禮】耗銀 85 兩擺開盛席並回贈禮箱掙足顏面", meta: `耗銀 85 · 100% 親家笑逐顏開 · 伴侶友誼 +8、愛戀 +7${mainPartnerClan ? `、${mainPartnerClan.name}關係 +8` : ""}、和睦 +7`, prob: 100, costSilver: 85, action: "evt_mar_inlaw_feast" },
          { title: "【不卑不亢冷淡應付】只守常禮不願曲意逢迎，送走挑剔親家", meta: `100% 免費 · 定力 +6${mainPartnerClan ? `，然${mainPartnerClan.name}關係 -8` : "，然"}伴侶難堪友誼 -7、愛戀 -4、和睦 -7`, prob: 100, action: "evt_mar_inlaw_cold" }
        ]
      },
      {
        id: "evt_mar_consort_rank", category: "romance", tone: "crisis",
        reqCond: () => spousePool.length >= 2 && (curHarmony < 68 || minSpouseAff < 70),
        targetNpcId: mainPartner ? mainPartner.id : null,
        targetNpcId2: secondPartner ? secondPartner.id : null,
        title: "中饋權柄之爭 · 正側室暗起齟齬",
        cg: CG_BANNERS.chamber,
        desc: `府中「${mainPartner ? mainPartner.name : "正室"}」與「${secondPartner ? secondPartner.name : "側君"}」為庫房月例與花廳擺設起了爭執，兩院侍從互相遞話告狀，連案頭青瓷盞都摔裂一隻，後宅登時劍拔弩張！`,
        choices: [
          { title: "【立明晰內宅分司章程】公允劃分中饋總管與花廳雅務各展所長", meta: `勝算 ${witProb}% · 免費 · 成功二人友誼各 +7、愛戀各 +7、後宅和睦 +7、定力 +6；未平怨氣反損和睦 -7、二人友誼各 -5、愛戀各 -3`, prob: witProb, action: "evt_mar_rank_fair" },
          { title: "【備同等雲錦分院哄慰】花銀 90 兩各贈蜀錦玉飾並溫言安撫", meta: "耗銀 90 · 100% 風波頓平 · 二人友誼各 +7、愛戀各 +7、後宅和睦 +7、心情 +7", prob: 100, costSilver: 90, action: "evt_mar_rank_gifts" },
          { title: "【重申正室威儀嚴斥側君】以尊卑長幼定規矩，當堂責令側君退讓", meta: "100% 免費 · 聲望 +9、正室友誼 +6、愛戀 +5，然側君委屈友誼 -7、愛戀 -8、後宅和睦 -7", prob: 100, action: "evt_mar_rank_strict" }
        ]
      },
      {
        id: "evt_mar_rumor_neglect", category: "romance", tone: "crisis",
        reqCond: () => spousePool.length >= 1,
        targetNpcId: mainPartner ? mainPartner.id : null,
        title: "坊間薄情流言 · 枕邊人夜半獨泣",
        cg: CG_BANNERS.chamber,
        desc: `市井茶肆不知被誰散播流言，誣指你「貴盛易心、漸漸冷落結髮枕邊人」。深夜回房時，竟撞見「${mainPartner ? mainPartner.name : "伴侶"}」獨坐孤燈前拭淚，見你進門又忙強顏歡笑替你捧上熱茶……`,
        choices: [
          { title: "【相擁徹夜攜手巡街破謠】溫存哄慰整夜，次日高調牽手逛遍長街", meta: `勝算 ${chaProb}% · 免費 · 成功伴侶友誼 +7、愛戀 +7、默契 +7、和睦 +7、聲望 +6；風聞猶存仍損聲望 -6（伴侶感念友誼 +6、愛戀 +5）`, prob: chaProb, action: "evt_mar_rumor_vow" },
          { title: "【斥銀查源嚴懲長舌宵小】撥銀 80 兩查出造謠幕後並令其登門謝罪", meta: "耗銀 80 · 100% 徹底洗刷冤名 · 伴侶友誼 +9、愛戀 +7、和睦 +7、清譽 +8", prob: 100, costSilver: 80, action: "evt_mar_rumor_trace" },
          { title: "【淡稱清者自清草草帶過】嫌流言荒唐未加細哄便逕自歇息", meta: "100% 免費 · 體力 +7，然枕邊人寒心友誼 -7、愛戀 -8、和睦 -7、心情 -7", prob: 100, action: "evt_mar_rumor_dismiss" }
        ]
      },
      {
        id: "evt_mar_child_debate", category: "romance", tone: "tradeoff",
        reqCond: () => spousePool.length >= 1 && state.children.some(isHomeKid),
        targetNpcId: mainPartner ? mainPartner.id : null,
        title: "教子歧見 · 嚴父慈親夜議家學",
        cg: CG_BANNERS.mansion,
        desc: `燈下檢閱族中異瞳子嗣功課時，「${mainPartner ? mainPartner.name : "伴侶"}」見孩兒指尖磨出墨繭心疼不已，主張寬鬆調養；你卻念及亂世多艱盼子成龍，兩人難得在教子之道上針鋒相對。`,
        choices: [
          { title: "【商定文武勞逸結合新法】細心折衷，上午經史習武、午後琴棋游藝", meta: `勝算 ${witProb}% · 免費 · 成功伴侶友誼 +8、愛戀 +9、和睦 +7、全體子嗣文武藝各 +3；略生分歧仍得和睦 +4`, prob: witProb, action: "evt_mar_edu_blend" },
          { title: "【順應伴侶慈心放假同遊】替孩兒停課三日，合家出遊盡享天倫", meta: "100% 免費 · 伴侶友誼 +8、愛戀 +7、後宅和睦 +7、心情 +8、全體子嗣好感 +8", prob: 100, action: "evt_mar_edu_spoil" },
          { title: "【堅持嚴格家學督課加練】亂世容不得鬆懈，咬牙督促子嗣精進", meta: "100% 免費 · 全體子嗣文才 +3、計謀 +3、聲望 +9，然伴侶悶氣友誼 -6、愛戀 -4、和睦 -7", prob: 100, action: "evt_mar_edu_strict" }
        ]
      },
      {
        id: "evt_mar_dowry_invest", category: "romance", tone: "tradeoff",
        reqCond: () => spousePool.length >= 1,
        targetNpcId: mainPartner ? mainPartner.id : null,
        title: "私房貼補家業 · 伴侶奉匣助周轉",
        cg: CG_BANNERS.mansion,
        desc: `夜深核帳時，「${mainPartner ? mainPartner.name : "伴侶"}」悄然捧出一隻紫檀私房玉匣推到案前，含笑柔聲道：「見你近來操持門庭奔波勞碌，這是我本家留下的體己積蓄，既是一家人便先拿去${hasCommerce ? "周轉商路" : "補貼家用與立業周轉"}吧。」`,
        choices: [
          { title: "【合股聯營紅利全歸伴侶】攜手投入九州行市，明言盈利悉數奉回", meta: `勝算 ${comProb}% · 免費 · 成功大賺銀兩 +165、伴侶友誼 +9、愛戀 +7、默契 +7、商才 +2；市況平平仍得銀 +55、友誼 +6、愛戀 +5`, prob: comProb, action: "evt_mar_inv_partner" },
          { title: "【溫言推回珍護體己銀】笑著替對方合上玉匣：「我怎捨得動你私房」", meta: "100% 免費 · 伴侶感動友誼 +7、愛戀 +7、後宅和睦 +7、清譽 +6、情意 +8", prob: 100, action: "evt_mar_inv_refuse" },
          { title: "【鄭重收下立契雙倍奉還】先解家族周轉之急，親寫字據承諾來日加倍酬謝", meta: "100% 免費 · 即時銀兩 +140、伴侶友誼 +6、愛戀 +6、後宅和睦 +6（定力 +4）", prob: 100, action: "evt_mar_inv_accept" }
        ]
      },
      {
        id: "evt_mar_inlaw_favor", category: "romance", tone: "tradeoff",
        reqCond: () => spousePool.length >= 1,
        targetNpcId: mainPartner ? mainPartner.id : null,
        title: "親家託請關照 · 公私兩難抉擇",
        cg: CG_BANNERS.court,
        desc: `「${mainPartner ? mainPartner.name : "伴侶"}」本家一位遠房堂弟欲借${state.clanName}聲望走捷徑謀一樁商道差事，伴侶雖知不合家規，礙於本家親情仍輕聲替其求了半句情。`,
        choices: [
          { title: "【公開考校憑真本事錄用】立下公平試題，過關則錄、不過則婉謝", meta: `勝算 ${witProb}% · 免費 · 成功兩全其美！聲望 +6、清譽 +7、伴侶友誼 +7、愛戀 +8${mainPartnerClan ? `、${mainPartnerClan.name}關係 +8` : ""}；對方落榜微怨${mainPartnerClan ? `${mainPartnerClan.name}關係 -8` : "仍守清譽 +4"}`, prob: witProb, action: "evt_mar_fav_tact" },
          { title: "【念伴侶情面破例開方便】順水推舟給親家留足體面，籠絡姻親人心", meta: `100% 免費 · 伴侶友誼 +7、愛戀 +8${mainPartnerClan ? `、${mainPartnerClan.name}關係 +8` : ""}、和睦 +7，然清譽 -7、忌憚 +4`, prob: 100, action: "evt_mar_fav_grant" },
          { title: "【嚴守清規婉拒並溫言哄伴】不徇私情回絕託請，再親手烹茶安撫伴侶", meta: `100% 免費 · 清譽 +7、聲望 +6、定力 +6，然${mainPartnerClan ? `${mainPartnerClan.name}關係 -7、` : ""}伴侶微嘆友誼 -4、愛戀 -2`, prob: 100, action: "evt_mar_fav_reject" }
        ]
      },
      {
        id: "evt_mar_old_crush", category: "romance", tone: "tradeoff",
        reqCond: () => spousePool.length >= 1,
        targetNpcId: mainPartner ? mainPartner.id : null,
        title: "舊日仰慕者重逢 · 伴侶暗吃飛醋",
        cg: CG_BANNERS.chamber,
        desc: `攜「${mainPartner ? mainPartner.name : "伴侶"}」赴花舫茶席時，偏巧重逢昔年曾熱烈仰慕你的風流名士。對方笑語殷勤頻頻敬酒，身旁枕邊人面上端雅從容，寬袖下的指尖卻悄悄攥緊了你的手腕，滿眼醋意翻湧！`,
        choices: [
          { title: "【高調扣指哄醋當眾撒糖】反握伴侶十指低笑「家中醋罈翻啦」", meta: `勝算 ${chaProb}% · 免費 · 成功伴侶耳根通紅友誼 +7、愛戀 +7、情動 +7、和睦 +7、情意 +8；語氣稍頑皮仍得和睦 +6`, prob: chaProb, action: "evt_mar_jeal_tease" },
          { title: "【婉謝敬酒攜伴逛街買甜】立刻起身離席，陪枕邊人漫步長街買糖栗子", meta: "100% 免費 · 伴侶心花怒放友誼 +8、愛戀 +7、後宅和睦 +7、心情 +8", prob: 100, action: "evt_mar_jeal_leave" },
          { title: "【顧全商誼多敘半盞清茶】與舊識談妥一筆門路情報，回府再慢慢哄人", meta: "100% 免費 · 銀兩 +95、商才 +2、聲望 +9，然枕邊人吃醋友誼 -7、愛戀 -4、和睦 -7", prob: 100, action: "evt_mar_jeal_chat" }
        ]
      },
      {
        id: "evt_mar_midnight_soup", category: "romance", tone: "blessing",
        reqCond: () => spousePool.length >= 1,
        targetNpcId: mainPartner ? mainPartner.id : null,
        title: "深夜墨燈暖羹 · 伴侶守候書齋",
        cg: CG_BANNERS.chamber,
        desc: `三更寒露濕階，你獨坐書房核對族務帳冊至眼澀，門扉輕輕一響——竟是「${mainPartner ? mainPartner.name : "伴侶"}」披著大氅親手端來一碗剛熬好的蓮子雪梨溫羹，溫熱掌心輕輕替你揉開緊鎖眉間。`,
        choices: [
          { title: "【拉入懷中共飲溫甜蓮羹】放下狼毫擁緊枕邊人，細謝其無聲守候", meta: "100% 免費 · 伴侶友誼 +9、愛戀 +7、默契 +7、和睦 +7、健康 +8、心情 +8", prob: 100, action: "evt_mar_soup_embrace" },
          { title: "【立即收卷攜手回暖閣歇息】不負關懷當即吹燈同眠，養足精氣神", meta: "100% 免費 · 伴侶友誼 +8、愛戀 +9、和睦 +7、體力 +9、健康 +6", prob: 100, action: "evt_mar_soup_sleep" },
          { title: "【燈下即席題贈定情小詩】蘸墨寫下相伴深情詩箋壓於玉鎮贈伴珍藏", meta: "100% 免費 · 伴侶友誼 +8、愛戀 +7、情意 +8、文才 +2、藝才 +2", prob: 100, action: "evt_mar_soup_poem" }
        ]
      },
      {
        id: "evt_mar_couple_kitchen", category: "romance", tone: "blessing",
        reqCond: () => spousePool.length >= 1,
        targetNpcId: mainPartner ? mainPartner.id : null,
        title: "煙火小廚 · 並肩親手烹家饌",
        cg: CG_BANNERS.mansion,
        desc: `偷得半日清閒，「${mainPartner ? mainPartner.name : "伴侶"}」興致勃勃支開府中廚子拉你鑽進小灶房。兩人挽起織錦長袖切春筍、試鮮湯，鼻尖沾了點細灰相視大笑，滿院都是最踏實的人間煙火氣。`,
        choices: [
          { title: "【親夾筍尖吹涼餵到唇邊】灶火微暖間打趣餵食，甜意直抵心坎", meta: "100% 免費 · 伴侶友誼 +7、愛戀 +7、情動 +7、和睦 +7、心情 +9", prob: 100, action: "evt_mar_cook_taste" },
          { title: "【喚來子嗣族人共享家宴】端出雙人親烹佳餚與闔府晚輩同樂", meta: "100% 免費 · 伴侶友誼 +8、愛戀 +9、和睦 +7、聲望 +6，全體在世子嗣好感 +8（無子則體力 +9）", prob: 100, action: "evt_mar_cook_kids" },
          { title: "【石桌開壇對酌陳年桂花釀】趁微風小院舉杯，卸下一切世家枷鎖", meta: "100% 免費 · 伴侶友誼 +8、愛戀 +7、默契 +7、情意 +8、健康 +6", prob: 100, action: "evt_mar_cook_wine" }
        ]
      },
      {
        id: "evt_mar_autumn_retreat", category: "romance", tone: "blessing",
        reqCond: () => spousePool.length >= 1 && curSeason === "秋",
        targetNpcId: mainPartner ? mainPartner.id : null,
        title: "秋山紅葉別院 · 婚後二度蜜月",
        cg: CG_BANNERS.spring,
        desc: `霜降楓紅，「${mainPartner ? mainPartner.name : "伴侶"}」早已悄悄備妥城郊溫泉別院的車馬與行李，笑吟吟遞來鎏金手爐邀你拋開三日案牘，躲進紅葉溫泉山谷重溫新婚蜜意。`,
        choices: [
          { title: "【溫泉霧暖耳鬢廝磨纏綿】於山莊湯池洗盡風塵，兩人濃情似火", meta: "100% 免費 · 伴侶友誼 +7、愛戀 +7、默契 +7、情動 +7、和睦 +7、健康 +8", prob: 100, action: "evt_mar_ret_spring" },
          { title: "【攜手登高採楓夾入家譜】並肩看遍萬山紅遍，許願共赴十年之約", meta: "100% 免費 · 伴侶友誼 +9、愛戀 +7、聲望 +6、情意 +8、心情 +9", prob: 100, action: "evt_mar_ret_maple" },
          { title: "【古楓樹下封埋十年情書】各寫一封寄予十年後彼此的密箋藏於林間", meta: "100% 免費 · 伴侶友誼 +7、愛戀 +7、文才 +2、定力 +6、和睦 +7", prob: 100, action: "evt_mar_ret_letter" }
        ]
      },
      // 10 Balanced Sensual & Desire Events (3 crisis + 4 tradeoff + 3 blessing)
      {
        id: "evt_des_aphrodisiac_incense", category: "romance", tone: "crisis",
        reqCond: () => romPool.length >= 1,
        targetNpcId: desireTarget ? desireTarget.id : null,
        title: "暗香迷魂 · 暖閣誤燃異域合歡香",
        cg: CG_BANNERS.chamber,
        desc: `${hasServants ? "僕役錯將坊間購來的西域異香餅放入暖閣銅爐！" : "不慎錯將坊間購得的西域異香餅點入室內銅爐！"}甜膩熾熱的異香瞬間瀰漫室中，前來敘話的「${desireTarget ? desireTarget.name : "心上人"}」雙頰緋紅、呼吸驟亂，緊攥著你的衣袖眼波瀲灩微顫，連你自己也覺得血脈僨張、春心難抑！`,
        choices: [
          { title: "【順應情潮擁吻解毒纏綿】摒退僕役落鎖相擁，以炙熱親密共度此劫", meta: "100% 免費 · 對方友誼 +9、愛戀 +7、默契 +7、情動 +7、春心 +7、情意 +8（孕期自動轉輕憐安撫）", prob: 100, action: "evt_des_inc_yield" },
          { title: "【推窗引風冷泉並肩克制】憑定力扶人赴冷泉散去藥氣，強壓慾火", meta: `勝算 ${witProb}% · 免費 · 成功定力 +8、清譽 +8、對方友誼 +7、愛戀 +7、和睦 +8；體力難支健康 -8`, prob: witProb, action: "evt_des_inc_cold" },
          { title: "【急傳坐堂郎中奉清心湯】撥銀 60 兩延醫驅香配醒神湯穩妥化解", meta: "耗銀 60 · 100% 平安清心 · 對方友誼 +6、愛戀 +6、健康 +6、清譽 +6、和睦 +8", prob: 100, costSilver: 60, action: "evt_des_inc_purge" }
        ]
      },
      {
        id: "evt_des_drunk_courtyard", category: "romance", tone: "crisis",
        reqCond: () => romPool.some(n => (n.romance || 0) >= 30),
        targetNpcId: desireTarget ? desireTarget.id : null,
        title: "醉意迷離 · 假山竹影險遭狂徒輕薄",
        cg: CG_BANNERS.chamber,
        desc: `夜宴散席之際，「${desireTarget ? desireTarget.name : "心上人"}」不勝桃花醇釀醉得衣領微斜、眼尾染紅，獨自於假山竹林吹風醒酒時，竟遭一名好色紈絝攔住去路動手動腳！`,
        choices: [
          { title: "【挺身奪人擁入懷中護歸】寒聲震懾狂徒，將微醺失力的佳人緊擁回閣", meta: `勝算 ${duelProb}% · 免費 · 成功對方友誼 +7、愛戀 +7、情動 +7、春心 +7、聲望 +6、和睦 +7；纏鬥略傷健康 -7`, prob: duelProb, action: "evt_des_drk_rescue" },
          { title: "【重金召護院清場乘輿護送】耗銀 70 兩命護院驅逐登徒子並親送安歇", meta: "耗銀 70 · 100% 滴水不漏 · 對方友誼 +8、愛戀 +7、和睦 +7、聲望 +6、春心 +7", prob: 100, costSilver: 70, action: "evt_des_drk_fend" },
          { title: "【遣僕役遠遠解圍以避瓜田】差人出面送走紈絝並扶對方回院，自己守禮避嫌", meta: "100% 免費 · 清譽 +8、定力 +6，然對方醉中落寞友誼 -6、愛戀 -4、心情 -6", prob: 100, action: "evt_des_drk_guard" }
        ]
      },
      {
        id: "evt_des_jealous_pillow", category: "romance", tone: "crisis",
        reqCond: () => !isPureHead(state) && (spousePool.length >= 2 || (spousePool.length >= 1 && romPool.filter(n => (n.romance || 0) >= 45).length >= 2)) && (curHarmony < 74 || minSpouseAff < 76),
        targetNpcId: desireTarget ? desireTarget.id : null,
        targetNpcId2: secondDesire ? secondDesire.id : null,
        title: "紅帳爭宵 · 醋海掀浪爭奪今夜枕席",
        cg: CG_BANNERS.chamber,
        desc: `三更將近，「${desireTarget ? desireTarget.name : "摯愛"}」與「${secondDesire ? secondDesire.name : "紅塵知己"}」竟不約而同身披輕薄寢衣、各捧暖酒與沉香撞在暖閣門前！兩人四目相對醋火暗燃，雙雙凝望著你追問今宵究竟要留誰共枕！`,
        choices: [
          { title: "【執手軟語哄慰許以分宵】左右逢源吻手安撫，允諾明日專程陪伴平醋海", meta: `勝算 ${chaProb}% · 免費 · 成功二人友誼各 +7、愛戀各 +7、和睦 +7、春心 +7、情意 +7；未平醋意和睦 -7`, prob: chaProb, action: "evt_des_jel_coax" },
          { title: "【設暖酒雙席笑留徹夜戲春】耗銀 80 兩備佳釀珍果邀二人共飲調笑盡歡", meta: "耗銀 80 · 100% 滿室春色 · 二人友誼各 +7、愛戀各 +8、情動 +7、春心 +7、情意 +8（清譽微降 -4）", prob: 100, costSilver: 80, action: "evt_des_jel_both" },
          { title: "【正色勸歸獨宿書齋守靜】申明內宅規矩請二人各自回房，獨眠明志", meta: "100% 免費 · 定力 +8、清譽 +8，然二人皆生悶氣友誼各 -6、愛戀各 -4、和睦 -7", prob: 100, action: "evt_des_jel_fair" }
        ]
      },
      {
        id: "evt_des_spring_encounter", category: "romance", tone: "tradeoff",
        reqCond: () => romPool.length >= 1,
        targetNpcId: desireTarget ? desireTarget.id : null,
        title: "山莊野泉霧氣 · 屏風後撞見寬衣沐浴",
        cg: CG_BANNERS.spring,
        desc: `暮色霧氣繚繞城郊山莊湯池，你循暖香繞過漆金屏風，竟迎面撞見「${desireTarget ? desireTarget.name : "心上人"}」正赤裸雙肩倚在白玉池壁沐浴！水珠順著清瘦鎖骨滑落，四目驟然相撞，池水晃得滿室旖旎。`,
        choices: [
          { title: "【借霧色含笑寬衣共浴溫存】輕鎖木門步入暖池相擁纏吻，共浴溫湯", meta: `勝算 ${chaProb}% · 免費 · 成功對方友誼 +9、愛戀 +7、默契 +7、情動 +7、春心 +7、健康 +6；羞窘避讓清譽 -4`, prob: chaProb, action: "evt_des_spr_join" },
          { title: "【隔屏笑遞暖酒言語撩撥】隔著霧紗遞過熱酒與錦袍，字句曖昧勾人心弦", meta: "100% 免費 · 對方友誼 +7、愛戀 +7、情動 +7、春心 +7、藝才 +1、心情 +7", prob: 100, action: "evt_des_spr_tease" },
          { title: "【紅耳疾步退避親自把門】守禮轉身離去並遣僕擋住閒雜人等護其周全", meta: "100% 免費 · 清譽 +7、定力 +6、對方感念友誼 +6、愛戀 +5、和睦 +6", prob: 100, action: "evt_des_spr_leave" }
        ]
      },
      {
        id: "evt_des_rain_pavilion", category: "romance", tone: "tradeoff",
        reqCond: () => romPool.some(n => (n.romance || 0) >= 28),
        targetNpcId: desireTarget ? desireTarget.id : null,
        title: "暴雨困閣 · 濕衣貼膚孤男共處一室",
        cg: CG_BANNERS.chamber,
        desc: `傾盆驟雨困住了遊湖歸途，你與「${desireTarget ? desireTarget.name : "心上人"}」雙雙躲入臨水竹閣。被大雨打濕的素白薄衫緊緊貼在修長腰身與鎖骨之上，寒雨淅瀝而炭盆微紅，彼此近在咫尺的微顫吐息令人心跳失序。`,
        choices: [
          { title: "【褪去濕衣相擁貼膚取暖】解帶披被緊擁入懷，唇舌交融驅散一身寒雨", meta: `勝算 ${chaProb}% · 免費 · 成功對方友誼 +7、愛戀 +7、默契 +7、情動 +7、春心 +7、情意 +7；微羞輕拒友誼 +6、愛戀 +5`, prob: chaProb, action: "evt_des_rai_warm" },
          { title: "【細心絞髮披氅對火訴心】替對方擰乾長髮披上乾爽大氅，依偎炭火細語", meta: "100% 免費 · 對方友誼 +7、愛戀 +8、和睦 +7、健康 +6、心情 +7、情動 +8", prob: 100, action: "evt_des_rai_dry" },
          { title: "【守禮煮薑茶隔案論時局】克制心緒煮茶驅寒談詩論政，雨歇並肩返城", meta: "100% 免費 · 清譽 +8、文才 +2、計謀 +2、對方友誼 +6、愛戀 +5", prob: 100, action: "evt_des_rai_tea" }
        ]
      },
      {
        id: "evt_des_silk_paint", category: "romance", tone: "tradeoff",
        reqCond: () => romPool.some(n => (n.romance || 0) >= 38),
        targetNpcId: desireTarget ? desireTarget.id : null,
        title: "丹青寫意 · 密室解帶繪就春宵美人圖",
        cg: CG_BANNERS.chamber,
        desc: `畫室斜陽慵懶，「${desireTarget ? desireTarget.name : "心上人"}」半開玩笑地鬆開一側緋色衣領斜倚羅漢榻，眉眼含勾地問你敢不敢親執狼毫，在密室裡替他寫一幅唯獨二人可賞的半褪羅衫丹青。`,
        choices: [
          { title: "【執筆蘸硃點過鎖骨索吻】假借調色欺身近前，筆尖游走肌膚間順勢深吻", meta: `勝算 ${chaProb}% · 免費 · 成功對方友誼 +7、愛戀 +7、藝才 +3、情動 +7、春心 +7、情意 +8；墨漬弄花笑場藝才 +2`, prob: chaProb, action: "evt_des_pnt_pose" },
          { title: "【反客為主解領換卿寫真】笑著反解自己衣帶倚上軟枕，反邀對方執筆描摹", meta: "100% 免費 · 對方友誼 +8、愛戀 +7、艷名 +5、情動 +7、春心 +7、心情 +8", prob: 100, action: "evt_des_pnt_switch" },
          { title: "【改繪端雅對弈圖藏書齋】笑替對方拉好衣襟，改畫一幅清雅雙人品茗圖", meta: "100% 免費 · 藝才 +2、文才 +2、清譽 +8、對方友誼 +6、愛戀 +6、和睦 +8", prob: 100, action: "evt_des_pnt_clothed" }
        ]
      },
      {
        id: "evt_des_courtesan_secret", category: "romance", tone: "tradeoff",
        reqCond: () => !pureLockedGlobal && (socialTier >= 1 || state.resources.silver >= 120),
        title: "松竹閣密室秘戲圖 · 紅塵秘器暗標局",
        cg: CG_BANNERS.chamber,
        desc: `夜探${pref.name}松竹閣後院，一名西域異商正點起紗燈舉辦隱秘暗標，案上陳列著罕見的羊脂暖玉器、前朝孤本房中養生秘術與數瓶催情奇香，座中幾位蒙面世家公子已暗自舉牌角逐。`,
        choices: [
          { title: "【匿名舉牌拍下紅塵奇珍】擲銀 110 兩收得稀罕紅塵秘器與合歡醉春散", meta: "耗銀 110 · 100% 獲未藏秘器 1 件＋合歡醉春散 1 份（全藏改贈良藥＋情意 +8）· 春心 +7", prob: 100, costSilver: 110, action: "evt_des_sec_bid" },
          { title: "【暗翻孤本領悟調情要訣】趁人聲雜沓借光默記古籍房中養生與溫存心法", meta: `勝算 ${witProb}% · 免費 · 成功藝才 +2、魅力 +2、情意 +8、春心 +7；遭察覺清譽 -5`, prob: witProb, action: "evt_des_sec_study" },
          { title: "【清雅守節拂袖徑直離場】不涉紅塵暗標以免落人口實，昂首步出松竹閣", meta: "100% 免費 · 清譽 +8、定力 +6、聲望 +9", prob: 100, action: "evt_des_sec_skip" }
        ]
      },
      {
        id: "evt_des_massage_oil", category: "romance", tone: "blessing",
        reqCond: () => romPool.some(n => (n.romance || 0) >= 38),
        targetNpcId: desireTarget ? desireTarget.id : null,
        title: "沉香推拿 · 暖玉香油指尖游走解乏",
        cg: CG_BANNERS.chamber,
        desc: `見你連日操勞肩頸僵緊，「${desireTarget ? desireTarget.name : "心上人"}」溫熱了一碟沉水香茶油，輕輕褪下你外袍，沾著暖油的掌心順著肩胛、脊線一路向下揉壓，指腹有意無意擦過腰窩敏感軟肉，惹得你陣陣酥麻輕喘。`,
        choices: [
          { title: "【放任愛撫翻身拉入懷中深吻】順著溫熱滑膩的觸感將人壓回軟榻纏綿調情", meta: "100% 免費 · 對方友誼 +9、愛戀 +7、默契 +7、情動 +7、春心 +7、體力 +9、情意 +7", prob: 100, action: "evt_des_oil_deep" },
          { title: "【笑著反按榻上親替對方推油】禮尚往來替眼前人塗油按揉，掌下旖旎溫存", meta: "100% 免費 · 對方友誼 +7、愛戀 +7、和睦 +7、情動 +7、春心 +7、健康 +8、心情 +8", prob: 100, action: "evt_des_oil_return" },
          { title: "【沉香暖意裡安心小憩養神】任對方柔手舒緩筋骨，美美睡上一覺恢復元氣", meta: "100% 免費 · 健康 +7、體力 +9、對方友誼 +7、愛戀 +8、和睦 +7", prob: 100, action: "evt_des_oil_nap" }
        ]
      },
      {
        id: "evt_des_study_tease", category: "romance", tone: "blessing",
        reqCond: () => romPool.some(n => (n.romance || 0) >= 42),
        targetNpcId: desireTarget ? desireTarget.id : null,
        title: "書齋磨墨暗撩 · 案前擁腰吻落耳畔",
        cg: CG_BANNERS.study,
        desc: `午後書齋靜謐，你正伏案${hasCommerce ? "核對商路卷宗" : "批閱經史家書"}，替你研墨的「${desireTarget ? desireTarget.name : "心上人"}」忽然俯身繞至椅後，修長手臂滑過腰際緊緊環抱，溫熱唇瓣若有似無地吻上你泛紅耳垂，低笑著問這筆風流帳該怎麼算。`,
        choices: [
          { title: "【擱筆反扣後頸仰頭深吻】任狼毫滾落宣紙暈開墨花，在書齋與之長吻失神", meta: "100% 免費 · 對方友誼 +9、愛戀 +7、情動 +7、春心 +7、情意 +8、心情 +8", prob: 100, action: "evt_des_std_kiss" },
          { title: "【揮袖掃開卷宗抱上書案調情】笑將這撩火之人抱坐黃花梨書案，耳鬢廝磨", meta: "100% 免費 · 對方友誼 +7、愛戀 +7、默契 +7、情動 +7、春心 +7、心情 +9", prob: 100, action: "evt_des_std_desk" },
          { title: "【握腕共書一闋纏綿情詞】笑壓心火執起對方沾墨的手腕，並肩題下定情艷詞", meta: "100% 免費 · 對方友誼 +8、愛戀 +9、文才 +2、藝才 +2、和睦 +7、春心 +7", prob: 100, action: "evt_des_std_poem" }
        ]
      },
      {
        id: "evt_des_wedding_silk", category: "romance", tone: "blessing",
        reqCond: () => spousePool.length >= 1,
        targetNpcId: mainPartner ? mainPartner.id : null,
        title: "紅綾戲春 · 枕畔伴侶親贈薄紗情趣新衣",
        cg: CG_BANNERS.chamber,
        desc: `龍鳳紅燭輕輕跳動，「${mainPartner ? mainPartner.name : "伴侶"}」耳根染紅地捧出一隻雕花漆匣——裡頭竟是特意找蘇杭名匠暗中織就的一對薄如蟬翼的絳紅鮫綃寢衣與鎏金小鈴，眼中閃爍著既害羞又熾熱的期盼。`,
        choices: [
          { title: "【當場換上紅紗倚懷勾人心魄】笑解外衫換上薄透紅綾，令伴侶看得呼吸驟停", meta: "100% 免費 · 伴侶友誼 +7、愛戀 +7、默契 +7、情動 +7、春心 +7、和睦 +7、情意 +8", prob: 100, action: "evt_des_slk_wear" },
          { title: "【親替羞紅伴侶繫上紅綾金鈴】溫柔哄著為枕邊人試穿新衣，紅燭下細細溫存", meta: "100% 免費 · 伴侶友誼 +7、愛戀 +7、默契 +7、情動 +7、春心 +7、和睦 +7、魅力 +2", prob: 100, action: "evt_des_slk_tease" },
          { title: "【珍藏朱漆匣中對酌桂花蜜酒】吻過伴侶泛紅眼尾將新衣妥藏，並肩小酌訴深情", meta: "100% 免費 · 伴侶友誼 +8、愛戀 +7、和睦 +7、健康 +8、心情 +8、情意 +7", prob: 100, action: "evt_des_slk_treasure" }
        ]
      },
      // 10 Balanced Passion, Flirtation, Abduction-Crisis & Pre/Post-Marriage Events (4 crisis + 3 tradeoff + 3 blessing)
      {
        id: "evt_pas_bandit_abduct", category: "romance", tone: "crisis",
        reqCond: () => !p.pregnancy && (state.fief.troops || 0) < 120 && (p.nobilityRank || 0) < 4,
        title: "荒道劫輿 · 悍匪垂涎異瞳美色企圖強擄",
        cg: CG_BANNERS.night_raid,
        desc: `車馬行經${pref.name}城郊荒道，數名持刀山匪忽自密林躍出攔住去路！匪首見你生就雙色異瞳絕世容顏，頓時目露貪婪淫邪，狂笑著喝令手下扯繩套人，企圖將你強擄回山寨充作壓寨玩物！`,
        choices: [
          { title: "【拔劍血戰斬繩反殺突圍】冷眸一凜親率護衛與暗衛殺出重圍", meta: `勝算 ${combatProb}% · 免費 · 成功武藝 +3、聲望 +7、繳獲銀兩 +140${state.revenge?.resolved ? "" : "、偶得血仇線索"}；落敗恐遭單人或多人拖入暗處強辱內射（縱為攻方亦可能受孕）並負傷健康 -8`, prob: combatProb, action: "evt_pas_abd_fight" },
          { title: "【佯作柔弱暗藏金針迷香反制】以美色誘匪首近身再驟然下藥點穴脫困", meta: `勝算 ${witProb}% · 免費 · 成功計謀 +3、艷名 +4、聲望 +6、春心 +8；失手恐遭單人或多人制伏強辱內射（縱為攻方亦可能受孕）並損健康 -7、體力 -8`, prob: witProb, action: "evt_pas_abd_wit" },
          { title: "【放響箭急召知己／玄影馳援】發出密訊呼救或棄銀設餌脫險", meta: "100% 脫險 · 有正側室／關注知己時觸發英雄救美深情擁護（友誼 +7、愛戀 +7、情動 +7、春心 +7）；無援則棄銀或耗體力脫身", prob: 100, action: "evt_pas_abd_rescue" }
        ]
      },
      {
        id: "evt_pas_noble_harass", category: "romance", tone: "crisis",
        reqCond: () => effOff < 5 && (p.nobilityRank || 0) === 0,
        title: "長街調戲 · 豪門紈絝攔路輕薄挑釁",
        cg: CG_BANNERS.market,
        desc: `上燈時分漫步${pref.name}繁華夜市，一名滿身酒氣的豪門紈絝搖著泥金折扇攔住去路，竟大膽伸扇企圖輕挑你下頷，語帶輕佻調戲欲強拉你入畫舫雅間陪飲，引得長街行人紛紛側目！`,
        choices: [
          { title: "【反腕點穴當街掌摑立威】冷笑扣住對方手腕反抽一記響亮耳光斥退狂徒", meta: `勝算 ${duelProb}% · 免費 · 成功聲望 +6、清譽 +8、艷名 +4、心情 +7；推搡略損健康 -8、聲望 -6`, prob: duelProb, action: "evt_pas_har_slap" },
          { title: "【眼波流轉笑語反撩榨銀賠罪】故作嬌媚幾句暗諷令紈絝魂不守舍自掏重銀", meta: `勝算 ${chaProb}% · 免費 · 成功反賺銀兩 +120、艷名 +6、春心 +7、計謀 +2；惹閒話清譽 -6、心情 -6`, prob: chaProb, action: "evt_pas_har_tease" },
          { title: "【擲銀召護院與巡街衙差拿人】花銀 60 兩令衙差將登徒子押赴公堂震懾全街", meta: "耗銀 60 · 100% 體面完勝 · 聲望 +6、清譽 +6、定力 +6", prob: 100, costSilver: 60, action: "evt_pas_har_guard" }
        ]
      },
      {
        id: "evt_pas_forced_banquet", category: "romance", tone: "crisis",
        reqCond: () => (socialTier >= 2 || (p.gauges.allure || 0) >= 55) && effOff < 7 && (p.nobilityRank || 0) < 3,
        title: "權貴夜帖強邀 · 假宴逼婚鎖門試探",
        cg: CG_BANNERS.court,
        desc: `${pref.name}一名手握實權的倨傲權貴遣甲士送來夜宴帖子，名曰${hasCommerce ? "商議商路" : (effOff >= 1 ? "商議公事" : "品茗賞畫")}，入席後卻屏退侍從鎖上軒門，借酒端詳你絕世容顏，竟威逼利誘欲將你強行留宿內院迫作外室禁臠！`,
        choices: [
          { title: "【佯醉套話反握其貪墨把柄】假意應承周旋灌酒，反手握住死穴逼其開門賠禮", meta: `勝算 ${witProb}% · 免費 · 成功計謀 +3、權勢 +7、聲望 +7、忌憚 -4；僵持脫身耗體力 -9、心情 -7`, prob: witProb, action: "evt_pas_frc_outwit" },
          { title: "【亮出匕首與族誓破窗突圍】寧為玉碎不作瓦全，寒刃橫頸震懾宵小殺出別院", meta: `勝算 ${combatProb}% · 免費 · 成功武藝 +2、定力 +7、聲望 +7；衝撞負傷健康 -7`, prob: combatProb, action: "evt_pas_frc_threat" },
          { title: "【重金暗賄管事假傳軍報脫身】塞給門房總管 95 兩假報急務，從容抽身離席", meta: "耗銀 95 · 100% 毫髮無損脫身 · 定力 +6、計謀 +1", prob: 100, costSilver: 95, action: "evt_pas_frc_bribe" }
        ]
      },
      {
        id: "evt_pas_married_tease", category: "romance", tone: "crisis",
        reqCond: () => spousePool.length >= 1,
        targetNpcId: mainPartner ? mainPartner.id : null,
        title: "婚後外客輕佻調戲 · 枕邊人醋火暴發",
        cg: CG_BANNERS.court,
        desc: `攜${mainPartner ? `${mainPartner.isSpouse ? "正室" : "側君"}「${mainPartner.name}」` : "伴侶"}赴名門園宴，席間一名不知分寸的外郡客商竟藉遞酒之機輕撫你手背出言調戲！身旁的${mainPartner ? mainPartner.name : "伴侶"}登時眼神驟冷，掌中白玉杯幾乎捏碎，滿身醋火與佔有欲瞬間燃爆！`,
        choices: [
          { title: "【當眾抽手吻落伴侶頰畔宣示主權】笑喚「我家醋罈真酸」並許諾回閣任其折騰", meta: "100% 免費 · 伴侶友誼 +7、愛戀 +7、情動 +7、春心 +7、和睦 +7、聲望 +6", prob: 100, action: "evt_pas_mrt_kiss" },
          { title: "【挽住伴侶並肩銳辭斥退登徒子】夫婦同心冷言譏諷令輕薄外客當眾無地自容", meta: `勝算 ${witProb}% · 免費 · 成功伴侶友誼 +9、愛戀 +7、聲望 +6、和睦 +7；爭執微失儀聲望 -6（伴侶仍感念友誼 +6、愛戀 +5）`, prob: witProb, action: "evt_pas_mrt_duel" },
          { title: "【顧全顏面溫言打圓場息事寧人】顧忌商誼淡笑帶過未加嚴斥，惹枕邊人暗自生悶氣", meta: "100% 免費 · 清譽 +6、定力 +4，然伴侶醋意難平友誼 -7、愛戀 -4、和睦 -7", prob: 100, action: "evt_pas_mrt_calm" }
        ]
      },
      {
        id: "evt_pas_premar_tent", category: "romance", tone: "tradeoff",
        reqCond: () => spousePool.length === 0 && romPool.length >= 1 && !p.pregnancy,
        targetNpcId: desireTarget ? desireTarget.id : null,
        title: "婚前秋獵帳中 · 未婚暗夜借酒試探",
        cg: CG_BANNERS.chamber,
        desc: `尚未成婚的秋山圍獵夜裡，驟雨困住了你與心動對象「${desireTarget ? desireTarget.name : "心上人"}」於同一座錦帳。炭火暖融、烈酒微醺，對方忽地欺身按住你手腕抵落狐裘，眼底暗火翻湧低聲問你婚前可願偷嘗一夕情潮……`,
        choices: [
          { title: "【主動環頸迎吻偷嘗婚前禁果餘韻】拋開矜持任唇舌交纏至氣息凌亂，情難自已", meta: `勝算 ${chaProb}% · 免費 · 成功對方友誼 +7、愛戀 +7、默契 +7、情動 +7、春心 +7、情意 +8（清譽 -3）；羞怯止步友誼 +6、愛戀 +6`, prob: chaProb, action: "evt_pas_prm_kiss" },
          { title: "【指尖輕抵唇瓣笑語吊足胃口】貼耳輕吐暖氣許諾待三書六禮明媒正娶再加倍償還", meta: "100% 免費 · 對方友誼 +8、愛戀 +9、情動 +7、春心 +7、清譽 +6、艷名 +4", prob: 100, action: "evt_pas_prm_tease" },
          { title: "【恪守未婚元陽處子之禮隔毯夜談】笑推開微醺之人，守禮對坐論月話心至天明", meta: "100% 免費 · 清譽 +7、定力 +8、對方敬重友誼 +6、愛戀 +5", prob: 100, action: "evt_pas_prm_guard" }
        ]
      },
      {
        id: "evt_pas_secret_affair", category: "romance", tone: "tradeoff",
        reqCond: () => !isPureHead(state) && spousePool.length >= 1 && !!outsideRom,
        targetNpcId: outsideRom ? outsideRom.id : null,
        title: "紅牆偷香 · 非純愛婚後暗閣私會舊識",
        cg: CG_BANNERS.chamber,
        desc: `月色掩映竹牆，府外對你念念不忘的紅塵知己「${outsideRom ? outsideRom.name : "紅塵知己"}」竟冒險將一封薰香密箋塞進你袖口——字字泣血痴纏，只求今夜避開府中正側室耳目，於後園假山暗閣偷得片刻相擁纏吻！`,
        choices: [
          { title: "【避開耳目赴約暗閣偷歡纏綿】明知禁忌卻偏愛這份心跳失序，潛赴竹閣抵死擁吻", meta: `勝算 ${witProb}% · 免費 · 隱秘成功對方友誼 +7、愛戀 +7、情動 +7、春心 +7、情意 +8；風聲走漏和睦 -7、清譽 -8`, prob: witProb, action: "evt_pas_aff_meet" },
          { title: "【回箋寫下曖昧情詞若即若離】既不赴約也不絕情，三言兩語勾得對方魂牽夢縈", meta: "100% 免費 · 對方友誼 +7、愛戀 +8、情動 +7、春心 +7、計謀 +2、艷名 +4", prob: 100, action: "evt_pas_aff_flirt" },
          { title: "【燭火焚箋歸院溫茶守伴】果斷燒掉密箋回歸暖閣陪伴枕邊人，斷絕府外桃花風波", meta: "100% 免費 · 後宅和睦 +7、清譽 +7、正側室友誼 +6、愛戀 +6（外客失落友誼 -6、愛戀 -4）", prob: 100, action: "evt_pas_aff_refuse" }
        ]
      },
      {
        id: "evt_pas_wine_flirt", category: "romance", tone: "tradeoff",
        reqCond: () => romPool.length >= 1,
        targetNpcId: desireTarget ? desireTarget.id : null,
        title: "畫舫醉臥 · 紅塵名士借酒輕撩解帶",
        cg: CG_BANNERS.market,
        desc: `秦淮燈火映水，畫舫輕晃。「${desireTarget ? desireTarget.name : "心上人"}」半醉斜倚在朱紅憑几旁，指尖忽然勾住你腰間玉帶流蘇輕輕一扯，將你帶入滿懷酒香之中，眼波瀲灩笑問今宵可願宿在船上不歸府。`,
        choices: [
          { title: "【反客為主壓回畫舫軟榻深吻】笑著反扣對方手腕，在水波搖曳與紗幔間肆意溫存", meta: `勝算 ${chaProb}% · 免費 · 成功對方友誼 +7、愛戀 +7、默契 +7、情動 +7、春心 +7、心情 +8；船晃笑鬧友誼 +6、愛戀 +6`, prob: chaProb, action: "evt_pas_win_stay" },
          { title: "【豪擲 65 兩點絲竹佳釀對酌調笑】重賞船家清唱助興，醉眼朦朧間耳鬢廝磨暢飲", meta: "耗銀 65 · 100% 風流盡興 · 對方友誼 +8、愛戀 +7、藝才 +2、情動 +7、春心 +7、聲望 +9", prob: 100, costSilver: 65, action: "evt_pas_win_drink" },
          { title: "【淡笑理帶拂袖登岸留餘韻】輕拍對方泛紅臉頰抽身離舟，留下一道令人抓心撓肝的背影", meta: "100% 免費 · 艷名 +5、清譽 +8、定力 +6、對方友誼 +6、愛戀 +5", prob: 100, action: "evt_pas_win_depart" }
        ]
      },
      {
        id: "evt_pas_spring_massage", category: "romance", tone: "blessing",
        reqCond: () => romPool.length >= 1 && (curSeason === "冬" || curSeason === "春"),
        targetNpcId: desireTarget ? desireTarget.id : null,
        title: "梅雪野泉 · 心上人水下暗勾足尖纏綿",
        cg: CG_BANNERS.spring,
        desc: `山莊白玉湯池水霧蒸騰、紅梅落瓣。對面倚池閉目的「${desireTarget ? desireTarget.name : "心上人"}」竟悄悄在水波掩映下探出修長腳背，順著你小腿緩緩向上游移勾撩，睜眼時滿目狡黠與灼熱暗火！`,
        choices: [
          { title: "【鎖門撈人抵在白玉池壁深吻】不再忍耐直接涉水將撩火之人圈進懷裡濕熱纏吻", meta: "100% 免費 · 對方友誼 +7、愛戀 +7、默契 +7、情動 +7、春心 +7、健康 +8、心情 +8", prob: 100, action: "evt_pas_spm_embrace" },
          { title: "【笑握對方纖細腳踝反手逗弄】反客為主捉住作亂的腳踝在水霧裡細細摩挲至其求饒", meta: "100% 免費 · 對方友誼 +9、愛戀 +7、情動 +7、春心 +7、情意 +8、心情 +8", prob: 100, action: "evt_pas_spm_tease" },
          { title: "【並肩倚池共飲暖酒賞梅聽泉】笑把人拉到身側相依小酌，洗盡連日塵勞", meta: "100% 免費 · 對方友誼 +8、愛戀 +9、健康 +7、體力 +9、和睦 +7", prob: 100, action: "evt_pas_spm_soak" }
        ]
      },
      {
        id: "evt_pas_premar_vow", category: "romance", tone: "blessing",
        reqCond: () => spousePool.length === 0 && romPool.some(n => (n.romance || 0) >= 42),
        targetNpcId: desireTarget ? desireTarget.id : null,
        title: "未婚偷送貼身玉帶 · 紅燭下先定私心",
        cg: CG_BANNERS.chamber,
        desc: `雖尚未正式下聘完婚，「${desireTarget ? desireTarget.name : "心上人"}」趁夜獨訪暖閣，耳根泛紅地捧出一條親手繡紋的貼身暗香玉帶，輕聲問你可否由他親手替你束在腰間，先將心意悄悄拴住。`,
        choices: [
          { title: "【展開雙臂任其貼身束帶趁機偷吻】感受微顫指尖繞過腰際，忽地低頭吻紅對方耳垂", meta: "100% 免費 · 對方友誼 +7、愛戀 +7、默契 +7、情動 +7、春心 +7、情意 +8、心情 +8", prob: 100, action: "evt_pas_pmv_tie" },
          { title: "【解下自身香囊回繫對方腰間】笑稱禮尚往來，讓彼此體香日夜相伴不離", meta: "100% 免費 · 對方友誼 +7、愛戀 +7、艷名 +4、情動 +7、春心 +7、聲望 +9", prob: 100, action: "evt_pas_pmv_return" },
          { title: "【共飲桂花蜜酒笑許明媒正娶】珍重收禮舉杯立誓，待時機成熟十里紅禮迎入門庭", meta: "100% 免費 · 對方友誼 +8、愛戀 +7、清譽 +8、和睦 +7、心情 +8", prob: 100, action: "evt_pas_pmv_toast" }
        ]
      },
      {
        id: "evt_pas_after_quarrel", category: "romance", tone: "blessing",
        reqCond: () => spousePool.length >= 1,
        targetNpcId: mainPartner ? mainPartner.id : null,
        title: "婚後床頭打架床尾和 · 紅帳撒嬌抵死哄纏",
        cg: CG_BANNERS.chamber,
        desc: `白日裡才為一樁家務小事賭氣冷臉，入夜熄燈後，「${mainPartner ? mainPartner.name : "伴侶"}」卻披著寬鬆半敞的素紗寢衣悄悄鑽進你的雲錦暖被，從身後緊緊摟住你的細腰，溫熱唇瓣輕咬著頸側軟肉含糊撒嬌討饒。`,
        choices: [
          { title: "【笑嘆翻身壓回錦枕熱吻和解】終究心軟，反身將軟糯撒嬌的伴侶吻得氣喘吁吁", meta: "100% 免費 · 伴侶友誼 +7、愛戀 +7、默契 +7、情動 +7、春心 +7、和睦 +7、心情 +9", prob: 100, action: "evt_pas_qrl_forgive" },
          { title: "【故意板臉索三句情話方賞長吻】捏著伴侶發燙耳尖捉弄到底，惹得紅帳笑喘不斷", meta: "100% 免費 · 伴侶友誼 +7、愛戀 +7、情動 +7、春心 +7、情意 +8、和睦 +7", prob: 100, action: "evt_pas_qrl_tease" },
          { title: "【輕揉泛紅耳垂相擁說開誤會】笑著替枕邊人掖好暖被，貼耳細語溫存安眠", meta: "100% 免費 · 伴侶友誼 +8、愛戀 +7、和睦 +7、健康 +8、體力 +9", prob: 100, action: "evt_pas_qrl_cuddle" }
        ]
      },
      // 10 Balanced Chaotic-Era Clan, Kinsman, Retainer & Passion Events (4 crisis + 3 tradeoff + 3 blessing)
      {
        id: "evt_cln_fleeing_beauty", category: "romance", tone: "crisis",
        reqCond: () => hasWall || hasHome,
        title: "烽煙夜叩塢堡 · 落難公子求庇引追兵",
        cg: CG_BANNERS.chaos,
        desc: `五季兵火蔓延，深夜暴雨中忽有一名身著染血素錦、容貌清艷絕倫的流亡世家公子拍響${state.clanName}大門求庇，身後遠處已見叛鎮輕騎火把逼近！收留恐招兵禍，拒之則見死不救。`,
        choices: [
          { title: "【拔劍開門庇護 · 擊退叛鎮追騎】親率護院迎擊追兵，將受驚落難公子護入塢堡", meta: `勝算 ${combatProb}% · 免費 · 成功結識未遇名士（友誼 +7、愛戀 +7、情動 +7）、聲望 +7、武藝 +2；負傷擊退健康 -7`, prob: combatProb, action: "evt_cln_flt_shelter" },
          { title: "【藏人暗室 · 擲銀 75 兩酒肉打發追兵】將落難公子引入書齋密室，備酒銀送走叛軍", meta: "耗銀 75 · 100% 平安庇護 · 結識未遇名士（友誼 +8、愛戀 +7、情動 +7）、計謀 +2、聲望 +6", prob: 100, costSilver: 75, action: "evt_cln_flt_bribe" },
          { title: "【緊閉塢堡門閂 · 贈乾糧指小路離去】亂世保全族為先，遞過包袱助其繞道避禍", meta: "100% 免費無險 · 塢堡安然無虞、定力 +6，然清譽微降 -4", prob: 100, action: "evt_cln_flt_refuse" }
        ]
      },
      {
        id: "evt_cln_child_elopement", category: "romance", tone: "crisis",
        reqCond: () => !!unmarriedAdultChild && (curHarmony < 76 || (unmarriedAdultChild.affinity || 80) < 72),
        targetChildId: unmarriedAdultChild ? unmarriedAdultChild.id : null,
        title: "族中成年子弟私情 · 月下欲與秦淮樂師私奔",
        cg: CG_BANNERS.market,
        desc: `門房深夜急報：年已 ${unmarriedAdultChild ? unmarriedAdultChild.age : 16} 歲的未婚族中子弟「${unmarriedAdultChild ? unmarriedAdultChild.name : "族中俊彥"}」竟瞞著宗祠收拾好包袱，正欲翻牆赴秦淮畫舫與心儀已久的清雅樂師相約私奔！亂世流離在外險象環生，闔府上下頓時炸開了鍋。`,
        choices: [
          { title: "【開明作主 · 撥銀 85 兩明禮迎樂師入府相聚】念及亂世真情難得，成全後輩免其流離", meta: "耗銀 85 · 100% 化解私奔 · 子嗣好感 +7、藝才 +3、後宅和睦 +7、情意 +8、聲望 +6", prob: 100, costSilver: 85, action: "evt_cln_elp_bless" },
          { title: "【攔下長談曉以亂世利害 · 許其緩圖正緣】秉燭深談兵荒險惡，勸服子嗣先立業再論情", meta: `勝算 ${witProb}% · 免費 · 成功折服子嗣（計謀 +3、文才 +2、好感 +7、聲望 +6）；爭執生隙和睦 -7、心情 -8`, prob: witProb, action: "evt_cln_elp_talk" },
          { title: "【嚴申家法閉門思過 · 斷絕風月往來】命護院攔人入祠抄書，絕不容亂世荒唐私奔", meta: "100% 免費 · 守住門風清譽 +7、定力 +6，然子嗣怨懟好感 -7、和睦 -7（嚴明家法減半和睦損耗）", prob: 100, action: "evt_cln_elp_forbid" }
        ]
      },
      {
        id: "evt_cln_retainer_affair", category: "romance", tone: "crisis",
        reqCond: () => !!anyRetainer,
        targetNpcId: anyRetainer ? anyRetainer.id : null,
        title: "門客暖閣暗情 · 傾心敵藩細作險洩機密",
        cg: CG_BANNERS.study,
        desc: `深夜巡查${(state.mansion.library || 0) >= 1 ? "藏書閣外廊" : "書房外廊"}時，竟撞見府中門客「${anyRetainer ? anyRetainer.name : "府中門客"}」正與一名容姿俊艷的敵藩細作在暗燈下低語擁抱！對方原是奉命以色相誘探${state.clanName}商路與防務，卻似也對你家門客動了幾分真情。`,
        choices: [
          { title: "【將計就計 · 策反細作反遞假軍情給敵藩】寬言安撫這對苦命鴛鴦，聯手設局反陰敵藩", meta: `勝算 ${witProb}% · 免費 · 成功計謀 +3、聲望 +7、門客好感 +7、獲銀 +115${state.revenge?.resolved ? "" : "（偶得血仇線索）"}；識破失銀 -65、聲望 -6`, prob: witProb, action: "evt_cln_ret_counter" },
          { title: "【擲銀 80 兩替細作贖身脫籍 · 成全亂世孽緣】暗助對方假死脫身，換得兩人死心塌地效忠", meta: "耗銀 80 · 100% 化敵為友 · 門客好感 +7、和睦 +7、情意 +7、聲望 +6", prob: 100, costSilver: 80, action: "evt_cln_ret_ransom" },
          { title: "【當場逐出細作並依家法申飭門客】鐵面無私絕不留患，立時清查書齋密檔", meta: "100% 免費保住機密 · 清譽 +8、定力 +6，然門客黯然好感 -7、和睦 -6（嚴明家法免降和睦）", prob: 100, action: "evt_cln_ret_punish" }
        ]
      },
      {
        id: "evt_cln_warlord_tribute", category: "romance", tone: "crisis",
        reqCond: () => clanRank >= 3 || (p.nobilityRank || 0) >= 1 || effOff >= 3,
        title: "強藩節度使兵臨城下 · 垂涎族中絕色索要和親納質",
        cg: CG_BANNERS.war,
        desc: `割據鄰郡的驕橫節度使藉口「巡境討逆」陳兵${pref.name}城外，其使者竟傲慢登門傳話：耳聞${state.clanName}滿門風雅俊彥、家主更有異瞳傾城之貌，若肯送出族中美色入幕侍宴和親，便保你族平安無事，否則立時斷糧封城！`,
        choices: [
          { title: "【據塢堡列陣拒辱 · 聯手鄰族亮劍逼退強藩】寧折不彎誓保闔族尊嚴，點兵登城迎戰", meta: `勝算 ${combatProb}% · 免費 · 成功聲望 +7、軍功 +7、武藝 +2、全族和睦 +7；苦戰守城損銀 -75、健康 -7`, prob: combatProb, action: "evt_cln_wld_defy" },
          { title: "【單騎赴宴談笑斡旋 · 以絕色氣度折服節度使】不卑不亢親赴軍帳舌戰利害，反令強藩敬服退兵", meta: `勝算 ${chaProb}% · 免費 · 成功聲望 +7、權勢 +7、艷名 +5、魅力 +2、情意 +7；僵持脫身耗體力 -9、心情 -8`, prob: chaProb, action: "evt_cln_wld_charm" },
          { title: "【備軍糧勞軍銀 110 兩體面換取退兵】寧破財也不折辱族中任何一人名節", meta: "耗銀 110 · 100% 平安保住闔府名節 · 聲望 +6、清譽 +8、和睦 +8", prob: 100, costSilver: 110, action: "evt_cln_wld_pay" }
        ]
      },
      {
        id: "evt_cln_curfew_tryst", category: "romance", tone: "tradeoff",
        reqCond: () => clanRank >= 3 || (state.cadetHouses || []).length >= 1 || !!adultChild,
        title: "亂世宵禁夜巡 · 旁支子弟私會花魁遭扣巡防營",
        cg: CG_BANNERS.market,
        desc: `五季軍管宵禁極嚴，你族一名風流年輕的旁支堂弟竟按捺不住相思，深夜偷偷爬出松竹閣花魁軒窗，被巡夜軍士當場扣住！消息已傳遍半條長街，軍營校尉正等著${state.clanName}家主親自前去領人處置。`,
        choices: [
          { title: "【出銀 70 兩打點軍營贖回族弟並低調掩飾】先將人平安領回府中再私下叮囑", meta: "耗銀 70 · 100% 穩妥領回 · 家族和睦 +7、情意 +8、聲望 +8（清譽微降 -3，嚴明家法免降）", prob: 100, costSilver: 70, action: "evt_cln_crf_bail" },
          { title: "【親赴巡防營引律據理周旋 · 替族弟保全面子】憑世家威望與朝野法度領人回府", meta: `勝算 ${lawProb}% · 免費 · 成功聲望 +6、政績 +6、清譽 +6、和睦 +8；遭軍官譏諷聲望 -6`, prob: lawProb, action: "evt_cln_crf_plead" },
          { title: "【當眾按宗法責罰二十戒尺以正家風】不徇私情嚴懲違禁，展現世家鐵面門規", meta: "100% 免費 · 清譽 +7、聲望 +6、定力 +6（和睦微降 -5，嚴明家法反增 +4）", prob: 100, action: "evt_cln_crf_cane" }
        ]
      },
      {
        id: "evt_cln_consort_rival", category: "romance", tone: "tradeoff",
        reqCond: () => !isPureHead(state) && spousePool.length >= 1,
        targetNpcId: mainPartner ? mainPartner.id : null,
        title: "戰亂故人投奔 · 伴侶昔日傾慕者登門求見",
        cg: CG_BANNERS.chamber,
        desc: `北地戰火迫使一名風度翩翩的落難公子逃奔至此，竟是府中伴侶「${mainPartner ? mainPartner.name : "枕邊伴侶"}」成婚前曾有數面之緣、對其痴心念念不忘的昔日愛慕者！如今對方登門求見敘舊，眼神裡藏不住半分熾熱與不甘，滿屋氣氛頓時微妙暗湧。`,
        choices: [
          { title: "【從容留茶設席 · 當眾牽手宣示恩愛令故人知難而退】大方落座與伴侶十指緊扣，溫柔而篤定", meta: `勝算 ${chaProb}% · 免費 · 成功伴侶友誼 +7、愛戀 +7、默契 +7、和睦 +7、春心 +7、聲望 +6；略生尷尬和睦 -6`, prob: chaProb, action: "evt_cln_cnr_trust" },
          { title: "【借題打趣反挑伴侶醋意 · 夜裡紅帳細細討賞】故意笑誇來客俊雅，激起枕邊人濃烈佔有慾", meta: `勝算 ${witProb}% · 免費 · 成功伴侶友誼 +9、愛戀 +7、情動 +7、春心 +7、情意 +8；醋意翻騰和睦 -7`, prob: witProb, action: "evt_cln_cnr_flirt" },
          { title: "【慨贈盤纏 60 兩妥善安置別院 · 以大度收服人心】不與落難人計較，彰顯名門氣度", meta: "耗銀 60 · 100% 體面圓滿 · 清譽 +7、聲望 +6、伴侶友誼 +7、愛戀 +8、和睦 +7", prob: 100, costSilver: 60, action: "evt_cln_cnr_gift" }
        ]
      },
      {
        id: "evt_cln_pavilion_scandal", category: "romance", tone: "tradeoff",
        reqCond: () => clanRank >= 3 || (state.cadetHouses || []).length >= 1 || !!adultChild,
        title: "松竹閣艷詩風波 · 族中俊彥豪擲千金爭花魁",
        cg: CG_BANNERS.market,
        desc: `城中松竹閣昨夜鬥詩選魁，${state.clanName}一位血氣方剛的旁支公子竟與鄰郡豪族少主為爭奪新晉絕色花魁的「頭夜聽曲帖」當眾填艷詞叫價，滿樓賓客起鬨叫好，一時風流傳聞沸沸揚揚！`,
        choices: [
          { title: "【替族弟拍下頭夜雅席 90 兩 · 壓下豪族威風】既保族人顏面，亦順勢結交絕色花魁", meta: "耗銀 90 · 100% 揚眉吐氣 · 聲望 +6、艷名 +6、情意 +8、結識花魁／樂師友誼 +8、愛戀 +9（清譽微降 -4，嚴明家法減半）", prob: 100, costSilver: 90, action: "evt_cln_pav_buy" },
          { title: "【親自登樓題雅詩一首 · 將風月爭端化作文壇佳話】揮毫壓場折服滿座名流與花魁", meta: `勝算 ${witProb}% · 免費 · 成功文才 +2、藝才 +2、聲望 +7、清譽 +7、魅力 +2；反惹起鬨清譽 -6`, prob: witProb, action: "evt_cln_pav_poem" },
          { title: "【遣護院將風流族弟拎回宗祠抄寫家訓】嚴加管束不許族中子弟流連煙花場所", meta: "100% 免費 · 清譽 +7、定力 +6、聲望 +9（和睦微降 -4，嚴明家法免降）", prob: 100, action: "evt_cln_pav_drag" }
        ]
      },
      {
        id: "evt_cln_siege_warmth", category: "romance", tone: "blessing",
        reqCond: () => romPool.length >= 1 && hasWall && curSeason === "冬" && hasRebelPref,
        targetNpcId: desireTarget ? desireTarget.id : null,
        title: "亂世圍城雪夜 · 孤堡紅爐旁炙熱相擁",
        cg: CG_BANNERS.mansion_fortress,
        desc: `城外遠處隱隱傳來藩鎮夜戰的鼓角與流火，大雪封鎖長街，${state.clanName}塢堡高牆內卻銀炭通紅。「${desireTarget ? desireTarget.name : "心上人"}」親自提著暖壺與狐裘推門而入，望著你被爐火映亮的異瞳低聲嘆道：亂世浮沉，唯此刻緊擁懷中之人才是真實。`,
        choices: [
          { title: "【扯過狐裘將人拉入懷中 · 烽火雪夜抵死擁吻取暖】忘卻城外兵戈，在紅爐錦毯間炙熱相擁", meta: "100% 免費 · 對方友誼 +7、愛戀 +7、默契 +7、情動 +7、春心 +7、心情 +9、情意 +8", prob: 100, action: "evt_cln_sgw_kiss" },
          { title: "【與知己同巡塢堡分發熱酒肉湯 · 安定全族人心】並肩披雪慰勞護院與族人，暖意滿堡", meta: "100% 免費 · 對方友誼 +8、愛戀 +7、後宅和睦 +7、私兵士氣 +8、聲望 +6、心情 +8", prob: 100, action: "evt_cln_sgw_feast" },
          { title: "【紅爐前十指相扣許下亂世生死相守之盟】共飲屠蘇暖酒，立誓共度五季風雪白頭", meta: "100% 免費 · 對方友誼 +7、愛戀 +7、默契 +7、和睦 +7、定力 +8、健康 +8", prob: 100, action: "evt_cln_sgw_vow" }
        ]
      },
      {
        id: "evt_cln_wedding_joy", category: "romance", tone: "blessing",
        reqCond: () => (state.mansion.ancestral_hall || 0) >= 1,
        title: "亂世雙喜臨門 · 宗祠大婚族脈良緣合府同歡",
        cg: CG_BANNERS.wedding_banquet,
        desc: `兵荒馬亂之中最難得人間喜事！${state.clanName}一位勤勉忠厚的旁支族弟與郡中世交名門才俊喜結連理，兩府新人並肩於世家宗祠叩拜先祖，紅綢漫捲、絲竹喧天，沖淡了多月來五季戰禍的陰霾！`,
        choices: [
          { title: "【親為主婚人訓勉新人 · 並贈宗祠龍鳳玉佩賀禮】莊重主持合族婚禮，兩姓世交更添情誼", meta: "100% 免費 · 家族聲望 +7、後宅和睦 +7、清譽 +7、心情 +8、友族關係 +7", prob: 100, action: "evt_cln_wed_preside" },
          { title: "【喜宴上與枕邊人／知己趁醉暗中牽手添春意】滿堂紅燭酒香裡眉目傳情，歸房心火難抑", meta: "100% 免費 · 情意 +8、春心 +7、心情 +9，心儀之人友誼 +8、愛戀 +9、情動 +7", prob: 100, action: "evt_cln_wed_drink" },
          { title: "【收下賓客賀儀並分賞全府僕役護院共慶良宵】合府上下喜氣洋洋，人手齊心", meta: "100% 免費 · 淨收禮銀 +115 兩、和睦 +7、聲望 +6、體力 +8", prob: 100, action: "evt_cln_wed_gift" }
        ]
      },
      {
        id: "evt_cln_spring_shelter", category: "romance", tone: "blessing",
        reqCond: () => curSeason === "冬" && (romPool.length >= 1 || (state.mansion.main_hall || 0) >= 1),
        title: "避亂白玉溫泉莊 · 闔府與知己雪夜沐泉解憂",
        cg: CG_BANNERS.spring,
        desc: `趁著兩藩暫歇議和的難得間隙，你攜闔府族人與親密知己暫赴城郊背山面水的隱秘溫泉別莊休整。白霧嫋嫋、紅梅覆雪，熱泉暖得直透骨髓，彷彿將五季亂世的刀光血影暫且鎖在了山門之外。`,
        choices: [
          { title: "【屏退僕從邀心上人共入裡池 · 水霧氤氳極盡纏綿】鎖上竹扉浸身溫泉，紅梅雪夜共訴濃情", meta: "100% 免費 · 情動 +7、春心 +7、情意 +8、健康 +7、心情 +9（有心儀之人則友誼 +7、愛戀 +7、默契 +7）", prob: 100, action: "evt_cln_sps_private" },
          { title: "【開放外湯邀闔府子嗣門客同浴養生 · 舒筋活血】洗盡亂世風霜與暗傷，闔家身康體健", meta: "100% 免費 · 健康 +9、體力 +9、傷病全消、後宅和睦 +7、全體在世子嗣各屬性 +1", prob: 100, action: "evt_cln_sps_clan" },
          { title: "【倚泉烹茶與門客親友夜話天下大勢 · 運籌來年】借難得清閒梳理商路與朝局良策", meta: "100% 免費 · 計謀 +3、文才 +2、聲望 +6、政績 +6、心情 +8", prob: 100, action: "evt_cln_sps_plan" }
        ]
      },
      // 6 New Chaotic-Era Sensual, Drunk, Aphrodisiac, Pre-Marital Chastity & Sworn-Brother Romance Events (18 action handlers)
      {
        id: "evt_pas_drunk_bed", category: "romance", tone: "crisis",
        reqCond: () => !p.pregnancy && !!desireTarget && !desireTarget.pregnancy && (desireTarget.isSpouse || desireTarget.isSideConsort || (desireTarget.romance || 0) >= 30),
        targetNpcId: desireTarget ? desireTarget.id : null,
        title: "醉酒亂情 · 慶功醉歸誤臥同榻",
        cg: CG_BANNERS.chamber,
        desc: `晚宴數壺陳年花雕與竹葉青下肚，你與「${desireTarget ? desireTarget.name : "心上人"}」雙雙醉得眼尾染霞、步履微晃。相互攙扶回到暖閣時一個重心不穩，兩人竟齊齊跌進鬆軟蜀錦大床！衣襟散開露出一片雪白鎖骨，濃烈酒香混著滾燙吐息近在咫尺，理智在酒精灼燒下搖搖欲墜。`,
        choices: [
          { title: "【借酒沉淪 · 抵死纏綿共度亂情夜】徹底拋卻禮法顧忌，展開完整醉酒激情歡好（觸發真實破身與受孕檢定）", meta: "100% 免費 · 觸發完整長篇醉酒歡好劇情 · 友誼 +7、愛戀 +8、情動 +7、春心 +7（注意：若未婚且受方為處子將婚前破身！）", prob: 100, action: "evt_pas_drb_yield" },
          { title: "【醉吻止步 · 咬牙守住最後清白底線】僅容唇舌抵死擁吻宣洩情潮，臨崖勒馬守住處子清白", meta: `勝算 ${witProb}% · 免費 · 成功守住處子 · 友誼 +7、愛戀 +8、情動 +7、定力 +8、清譽 +4；酒勁難支暈睡健康 -6`, prob: witProb, action: "evt_pas_drb_kiss" },
          { title: "【冷水澆面醒酒 · 備醒酒湯守禮分榻】耗銀 30 兩命僕奉醒神葛根湯並另設偏榻歇息", meta: "耗銀 30 · 100% 守住處子清譽 · 清譽 +8、健康 +6、友誼 +6、愛戀 +5", prob: 100, costSilver: 30, action: "evt_pas_drb_sober" }
        ]
      },
      {
        id: "evt_pas_aphrodisiac_wine", category: "romance", tone: "crisis",
        reqCond: () => !p.pregnancy && !!desireTarget && !desireTarget.pregnancy && (desireTarget.isSpouse || desireTarget.isSideConsort || (desireTarget.romance || 0) >= 30),
        targetNpcId: desireTarget ? desireTarget.id : null,
        title: "春藥暗算 · 宴席誤飲西域合歡醉春酒",
        cg: CG_BANNERS.chamber,
        desc: `赴宴途中竟遭政敵暗算，有人在你的玉杯中下了極烈的西域「合歡醉春散」！你強撐著逃入僻靜偏閣，渾身燥熱如焚、雙腿發軟。恰逢「${desireTarget ? desireTarget.name : "心上人"}」焦急尋來推門，見你異瞳水霧迷離、衣襟半扯的模樣，他眼底暗火頓燃、氣息驟濁！`,
        choices: [
          { title: "【藥性難抑 · 扯落衣帶求歡共解春毒】放棄抵抗緊攀對方肩頸，以激烈歡好化解蝕骨春藥（觸發真實破身與受孕檢定）", meta: "100% 免費 · 觸發完整長篇春藥歡好劇情 · 友誼 +7、愛戀 +8、默契 +7、春心 +7（注意：受方若為處子將破身！）", prob: 100, action: "evt_pas_aph_yield" },
          { title: "【忍痛咬破舌尖 · 憑定力與金針自逼春毒】強行刺穴排毒並讓對方遠站把風，死守清白名節", meta: `勝算 ${medProb}% · 免費 · 成功守住處子 · 定力 +7、清譽 +7、計謀 +2、友誼 +7、愛戀 +7；內傷耗損健康 -8`, prob: medProb, action: "evt_pas_aph_needle" },
          { title: "【擲銀 80 兩命暗衛封門急傳郎中解毒】重金連夜召名醫灌服解藥並反查下藥元兇", meta: "耗銀 80 · 100% 守住處子 · 聲望 +6、清譽 +8、計謀 +2、對方友誼 +6、愛戀 +6", prob: 100, costSilver: 80, action: "evt_pas_aph_doctor" }
        ]
      },
      {
        id: "evt_pas_premarital_break", category: "romance", tone: "tradeoff",
        reqCond: () => !!premaritalVirginTarget,
        targetNpcId: premaritalVirginTarget ? premaritalVirginTarget.id : null,
        title: "婚前破身 · 紅燭月下情深索求清白",
        cg: CG_BANNERS.chamber,
        desc: `尚無婚書聘禮，夜深人靜的暖閣裡卻早已情濃似蜜。「${premaritalVirginTarget ? premaritalVirginTarget.name : "心上人"}」將你緊緊圈在懷裡，吻得又深又急，聲線發顫地低語：亂世朝不保夕，他只想趁今宵將彼此徹底刻入骨血。然而世家禮法素來極重「大婚時受方是否處子」，此刻進退全在一念之間。`,
        choices: [
          { title: "【情難自禁 · 甘願婚前將處子清白交付眼前人】無懼流言提前交付初夜，日後若與此人完婚仍情深補禮", meta: "100% 免費 · 觸發完整長篇初夜破身劇情 · 友誼 +7、愛戀 +8、默契 +7、情意 +8（若日後嫁娶他人則恐引門閥清議）", prob: 100, action: "evt_pas_pmb_give" },
          { title: "【含淚執手立約 · 約定大婚花燭夜方交完璧】柔聲按住對方顫抖的手，許諾明媒正娶當夜奉上完璧之身", meta: "100% 免費 · 守住處子完璧 · 友誼 +8、愛戀 +7、默契 +7、清譽 +8、並獲「媒官紅線七折契書」加速成婚！", prob: 100, action: "evt_pas_pmb_vow" },
          { title: "【隔衣擁吻撫慰 · 留待十里聘禮洞房花燭】借綿長親吻與輕撫安撫情火，既增濃情又保處子清名", meta: "100% 免費 · 守住處子 · 友誼 +7、愛戀 +7、情動 +7、春心 +7、情意 +7", prob: 100, action: "evt_pas_pmb_tease" }
        ]
      },
      {
        id: "evt_pas_sworn_confession", category: "romance", tone: "tradeoff",
        reqCond: () => !!swornRom,
        targetNpcId: swornRom ? swornRom.id : null,
        title: "金蘭醉月 · 義兄弟情難自抑吐露愛意",
        cg: CG_BANNERS.sworn_oath,
        desc: `月夜廊下對飲三壇陳釀，曾與你焚香結拜為八拜之交的金蘭義兄弟「${swornRom ? swornRom.name : "義兄弟"}」忽然握住你的手腕，借著七分酒意將你抵在朱漆廊柱旁，眼底翻湧著壓抑許久的滾燙深情——他沙啞坦言，自己早已將你放在心尖最深處，願以一生相守，哪怕從金蘭化作枕邊白首！`,
        choices: [
          { title: "【不再壓抑 · 醉擁義兄傾訴兩情相悅纏綿一夜】順應心動與金蘭義兄弟跨越界線，展開完整深情歡好", meta: "100% 免費 · 觸發完整長篇金蘭動情劇情 · 友誼 +7、愛戀 +8、默契 +7、情動 +7（日後可直接提親結為「金蘭連理」！）", prob: 100, action: "evt_pas_swr_love" },
          { title: "【輕吻額角許諾心意 · 待正禮提親化金蘭為連理】回應愛意卻珍重對方名節，守住處子待明媒正娶", meta: "100% 免費 · 守住處子 · 友誼 +9、愛戀 +7、默契 +7、情意 +8、清譽 +6（提親享金蘭好感減免！）", prob: 100, action: "evt_pas_swr_token" },
          { title: "【拍肩笑嘆醉話 · 珍重維持肝膽相照的金蘭之誼】從容化解尷尬，仍以生死義兄弟相扶前行", meta: "100% 免費 · 好感 +8、定力 +8、聲望 +6、清譽 +6", prob: 100, action: "evt_pas_swr_brother" }
        ]
      },
      {
        id: "evt_pas_chastity_gossip", category: "romance", tone: "tradeoff",
        reqCond: () => (socialTier >= 1 || spousePool.length >= 1) && hasPremaritalChastityBreach,
        title: "名節清議 · 世家茶會暗諷婚前處子風波",
        cg: CG_BANNERS.clan_summit,
        desc: `九州門閥向來嚴苛看重婚嫁時受方是否冰清處子。今日清流茶會上，幾名與你家素有嫌隙的世家子弟竟在屏風後搖扇竊語，影射你府中風流多情、有失古禮處子門風，惹得滿座賓客目光頻頻投來！`,
        choices: [
          { title: "【凜然執禮反駁 · 當眾折服長舌門閥護住名節】引用經史禮義與自身實績反將一軍，震懾群小", meta: `勝算 ${witProb}% · 免費 · 成功聲望 +7、清譽 +7、權勢 +6、伴侶友誼 +6、愛戀 +5；略受掣肘清譽 -6`, prob: witProb, action: "evt_pas_chg_defend" },
          { title: "【擲銀 70 兩託茶肆雅士改頌世家仁義佳話】花銀疏通清流文壇壓下流言，保住內宅安寧", meta: "耗銀 70 · 100% 平息風波 · 清譽 +8、聲望 +6、後宅和睦 +8", prob: 100, costSilver: 70, action: "evt_pas_chg_bribe" },
          { title: "【淡笑自若 · 稱「真情豈容庸人置喙」坦蕩離席】不屑為流言低頭，灑脫氣度反令心儀之人傾慕", meta: "100% 免費 · 定力 +7、心情 +7、艷名 +6、伴侶／知己友誼 +6、愛戀 +6（清譽微降 -4）", prob: 100, action: "evt_pas_chg_proud" }
        ]
      },
      {
        id: "evt_pas_wedding_purity_praise", category: "romance", tone: "blessing",
        reqCond: () => (socialTier >= 1 || spousePool.length >= 1) && hasWeddingPurityMerit,
        title: "完璧佳話 · 郡中大儒題匾讚頌冰清門風",
        cg: CG_BANNERS.study,
        desc: `五季亂世禮崩樂壞之際，你府中嚴守婚前處子清名、進退合乎古禮的風骨傳遍郡城。白鹿書院一位德高望重的大儒特親書「冰清玉潔 · 百年禮範」卷軸遣弟子登門致敬，令九州高門對你家刮目相看！`,
        choices: [
          { title: "【高懸正廳答謝 · 弘揚世家冰清禮範】將大儒墨寶懸於正房中堂，門庭清望一時無兩", meta: "100% 免費 · 家族聲望 +7、清譽 +7、政績 +6、心情 +7", prob: 100, action: "evt_pas_wpp_hang" },
          { title: "【設茶席 50 兩回謝大儒 · 廣結高門名流】邀書院清流共賞墨寶，順勢結識名士並獲媒官紅線契書", meta: "耗銀 50 · 100% 聲望 +6、清譽 +7、結識高門名士友誼 +7、愛戀 +8、免費獲媒官紅線七折！", prob: 100, costSilver: 50, action: "evt_pas_wpp_banquet" },
          { title: "【謙謝珍藏書齋 · 與心上人細品清白相守深意】不事張揚，將這份讚譽化作彼此間最溫柔的約定", meta: "100% 免費 · 清譽 +8、文才 +2、後宅和睦 +7、心儀之人友誼 +7、愛戀 +7", prob: 100, action: "evt_pas_wpp_humble" }
        ]
      },
      {
        id: "evt_mar_consort_harmony", category: "romance", tone: "blessing",
        reqCond: () => spousePool.length >= 2 && curHarmony >= 72 && minSpouseAff >= 70,
        targetNpcId: mainPartner ? mainPartner.id : null,
        targetNpcId2: secondPartner ? secondPartner.id : null,
        title: "後宅相得 · 正側室聯手理中饋",
        cg: CG_BANNERS.chamber,
        desc: `誰言世家多內鬥？你回府踏進花廳時，只見「${mainPartner ? mainPartner.name : "正室"}」與「${secondPartner ? secondPartner.name : "側君"}」正並肩坐在窗畔竹案前，一人核對月度庫房帳目、一人親手沏好明前新茶並分裝你愛吃的桂花糕，見你歸來雙雙含笑相迎，滿院清和雅靜！`,
        choices: [
          { title: "【並肩品茗笑讚二人賢德 · 共度暖閣清歡】牽住二人微暖掌心細訴珍重，後宅甜如蜜", meta: "100% 免費 · 二人友誼各 +7、愛戀各 +8、後宅和睦 +7、情意 +8、心情 +9", prob: 100, action: "evt_mar_ch_tea" },
          { title: "【嘉許中饋節流有方 · 商定開春家用新策】藉二人聯手理家之功省下不少公中開銷", meta: "100% 免費 · 省回銀兩 +135、商才 +2、二人友誼各 +6、愛戀各 +6、聲望 +6、和睦 +7", prob: 100, action: "evt_mar_ch_ledger" },
          { title: "【親書「琴瑟同心」雙扇回贈二人珍藏】各贈題詩折扇留作百年相守佳話", meta: "100% 免費 · 二人友誼各 +8、愛戀各 +9、藝才 +2、清譽 +8、後宅和睦 +7", prob: 100, action: "evt_mar_ch_gift" }
        ]
      }
    ];

    // Candidates for protagonist life-drama events (forced marriage, framed, abducted, promotion, sworn brotherhood, rescue)
    // Indefinite captive playthings strictly require eliminating their captor and are never trivially freed by a casual rescue event
    const crisisNpcEv = state.npcs.find(n => n.alive && !isBloodFeud(n) && ((n.abductedByNpcId && !n.captiveIndefinite) || (n.imprisonedMonths || 0) > 0)) || null;
    const rescueCandPool = state.npcs.filter(n => n.alive && !isBloodFeud(n) && n.clanId !== "clan_bandit" && !n.isPriorGenElder && !n.marriedToChildId && !n.abductedByNpcId && !(n.imprisonedMonths > 0) && (n.met || n.followed || (n.age || 20) <= 42));
    const rescueCandidateNpc = crisisNpcEv || (rescueCandPool.length ? pick(rescueCandPool) : null);
    const aggPoolAll = state.npcs.filter(n => n.alive && !n.isSpouse && !n.isSideConsort && !n.isSwornBrother && !n.isRetainer && !n.isPriorGenElder && !n.marriedToChildId && !isBioKin(p, n) && (n.affinity || 0) < 35 && !n.abductedByNpcId && !(n.imprisonedMonths > 0) && (n.role === "攻" || n.role === "互攻"));
    const banditAggPool = aggPoolAll.filter(n => n.occId === "occ_bandit" || n.occId === "occ_thug" || n.clanId === "clan_bandit");
    const nobleAggPool = aggPoolAll.filter(n => ["occ_noble", "occ_official", "occ_general"].includes(n.occId));
    const abductorNpc = banditAggPool.length ? pick(banditAggPool) : (aggPoolAll.length ? pick(aggPoolAll) : null);
    const framerNpc = nobleAggPool.length ? pick(nobleAggPool) : (aggPoolAll.length ? pick(aggPoolAll) : null);
    const forcedSuitorNpc = nobleAggPool.find(n => !n.spouseNpcId && !n.fianceNpcId) || nobleAggPool[0] || aggPoolAll[0] || null;
    const curSwornCntEv = state.npcs.filter(n => n.alive && n.isSwornBrother).length;
    const swornCandPool = state.npcs.filter(n => isFreeLive(n) && n.met && !isBloodFeud(n) && !n.isSwornBrother && !n.isSpouse && !n.isSideConsort && !n.isPriorGenElder && !n.marriedToChildId && !isBioKin(p, n) && (n.affinity || 0) >= 35 && (n.clanId !== "clan_bandit" || state.revenge?.resolved || (n.affinity || 0) >= 85));
    const swornCandNpc = swornCandPool.length ? pick(swornCandPool) : null;
    const rescueAllyNpc = state.npcs.find(n => isFreeLive(n) && !isBloodFeud(n) && (n.isSwornBrother || n.isSpouse || n.isSideConsort || (n.met && (n.affinity || 0) >= 60))) || null;

    // Family member & personal social drama candidates
    const teenOrAdultChild = state.children.find(c => isHomeKid(c) && c.age >= 14) || null;
    const contestChild = state.children.find(c => isHomeKid(c) && c.age >= 12) || null;
    const siblingPairKids = state.children.filter(c => isHomeKid(c) && c.age >= 10);
    const outingChild = state.children.find(c => isHomeKid(c) && !c.abductedByNpcId && c.age >= 18 && !c.pregnancy)
      || state.children.find(c => isHomeKid(c) && !c.abductedByNpcId && c.age >= 12 && !c.pregnancy)
      || null;
    const childPeerPool = state.npcs.filter(n => isFreeLive(n) && !isBloodFeud(n) && n.clanId !== "clan_bandit" && !n.isSpouse && !n.isSideConsort && !n.isPriorGenElder && !n.marriedToChildId && (n.age || 20) >= 16 && (n.age || 20) <= 32);
    const childSwornPeerPool = teenOrAdultChild ? childPeerPool.filter(n => !isBioKin(teenOrAdultChild, n)) : childPeerPool;
    const childPeerNpc = childSwornPeerPool.length ? pick(childSwornPeerPool) : null;
    const childLovePeerPool = unmarriedAdultChild ? childPeerPool.filter(n => !n.isRetainer && !n.isSwornBrother && !n.spouseNpcId && !n.fianceNpcId && !n.pregnancy && !n.loveToken && (n.romance || 0) < 35 && !isBioKin(unmarriedAdultChild, n) && (unmarriedAdultChild.role === "攻" ? n.role !== "攻" : (unmarriedAdultChild.role === "受" ? n.role !== "受" : true))) : [];
    const childLovePeerNpc = childLovePeerPool.length ? pick(childLovePeerPool) : null;
    const spouseEventTarget = spousePool.length ? pick(spousePool) : null;
    const spouseWithClan = spousePool.find(n => n.clanId && n.clanId !== "clan_bandit" && n.clanId !== "clan_market") || null;
    const activePalaceConsort = (state.palaceConsorts || []).find(pc => pc.alive !== false) || null;
    const activeCadetHouse = (state.cadetHouses || []).length ? pick(state.cadetHouses) : null;
    const activeRetiredElder = (state.retiredElders || []).find(e => e.alive !== false) || null;
    const aidFriendPool = state.npcs.filter(n => isFreeLive(n) && n.met && !isBloodFeud(n) && !n.isSpouse && !n.isSideConsort && !n.isPriorGenElder && !n.marriedToChildId && n.relation !== "先代長輩" && !isBioKin(p, n) && n.clanId !== "clan_bandit" && (n.affinity || 0) >= 35);
    const aidFriendNpc = aidFriendPool.length ? pick(aidFriendPool) : null;
    const rivalEventPool = state.npcs.filter(n => isFreeLive(n) && n.met && !n.isSpouse && !n.isSideConsort && !n.isPriorGenElder && !n.marriedToChildId && n.relation !== "先代長輩" && !isBioKin(p, n) && ((n.affinity || 0) <= -15 || n.relation === "血仇宿敵"));
    const rivalEventNpc = rivalEventPool.length ? pick(rivalEventPool) : null;
    const moonVowTarget = topRom && isFreeLive(topRom) && (topRom.romance || 0) >= 40 ? topRom : null;
    const rainShelterTarget = topRom && isFreeLive(topRom) && (topRom.romance || 0) >= 35 ? topRom : null;
    const crossroadsPool = pureLockedGlobal ? [] : state.npcs.filter(n => isFreeLive(n) && n.met && !isBloodFeud(n) && n.clanId !== "clan_bandit" && !n.isSpouse && !n.isSideConsort && !n.isSwornBrother && !n.spouseNpcId && !n.fianceNpcId && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩" && !isBioKin(p, n) && !n.bondIntent && (n.affinity || 0) >= 45);
    const crossroadsNpc = crossroadsPool.length ? pick(crossroadsPool) : null;
    const swornFreePool = state.npcs.filter(n => isFreeLive(n) && n.isSwornBrother && !isBloodFeud(n));
    const swornFreeNpc = swornFreePool.length ? pick(swornFreePool) : null;
    const healerPool = state.npcs.filter(n => isFreeLive(n) && n.occId === "occ_healer" && !isBloodFeud(n));
    const townHealerNpc = healerPool.length ? pick(healerPool) : null;
    const reunionPool = state.npcs.filter(n => isFreeLive(n) && !isBloodFeud(n) && n.clanId !== "clan_bandit" && !n.isSpouse && !n.isSideConsort && !n.isPriorGenElder && !n.marriedToChildId && n.relation !== "先代長輩" && !isBioKin(p, n) && (n.age || 22) <= 45);
    const reunionNpc = reunionPool.length ? pick(reunionPool) : null;
    const lanternCompNpc = rainShelterTarget || aidFriendNpc || swornFreeNpc || null;
    const lanternCompIsRom = !!(lanternCompNpc && rainShelterTarget && lanternCompNpc.id === rainShelterTarget.id);
    const mentorMasterPool = state.npcs.filter(n => isFreeLive(n) && !isBloodFeud(n) && n.clanId !== "clan_bandit" && !n.isSpouse && !n.isSideConsort && ((n.stats?.lit || 0) >= 65 || (n.stats?.mar || 0) >= 65));
    const mentorMasterNpc = mentorMasterPool.length ? pick(mentorMasterPool) : null;
    const officialPeerPool = state.npcs.filter(n => isFreeLive(n) && !isBloodFeud(n) && n.clanId !== "clan_bandit" && !n.isPriorGenElder && !n.marriedToChildId && (n.occId === "occ_official" || n.occId === "occ_noble"));
    const officialPeerNpc = officialPeerPool.length ? pick(officialPeerPool) : null;
    const martialPeerPool = state.npcs.filter(n => isFreeLive(n) && !isBloodFeud(n) && n.clanId !== "clan_bandit" && !n.isSpouse && !n.isSideConsort && !n.isPriorGenElder && !n.marriedToChildId && (n.occId === "occ_general" || (n.stats?.mar || 0) >= 62));
    const martialPeerNpc = martialPeerPool.length ? pick(martialPeerPool) : null;

    const lifeDramaEvents = [
      {
        id: "evt_life_forced_marriage", category: "chaos", tone: "crisis",
        reqCond: () => !!forcedSuitorNpc && !mainSpouseObj && (state.date.year > 1 || state.date.month >= 4),
        targetNpcId: forcedSuitorNpc ? forcedSuitorNpc.id : null,
        targetNpcId2: rescueAllyNpc ? rescueAllyNpc.id : null,
        title: "權貴逼婚 · 強壓庚帖欲奪名節",
        cg: CG_BANNERS.court,
        desc: `晨霧未散，仗勢欺人的高門權貴「${forcedSuitorNpc ? forcedSuitorNpc.name : "豪強"}」竟率數十名持棍惡僕直闖${hasHome ? "府門，硬將燙金庚帖拍在正廳案几上" : "居處院門，硬將燙金庚帖拍在木案之上"}！對方傲慢宣稱久慕你異瞳姿容與家風，限定今日點頭應下這樁強壓婚約，否則便要動用官商勢力封死${state.clanName}生路！`,
        choices: [
          { title: "【援引大靖律令當堂駁斥 · 借清流輿論逼退惡霸】以禮法與文辯痛斥強婚惡行，令其不敢公然犯眾怒", meta: `勝算 ${witProb}% · 免費 · 成功聲望 +8、清譽 +7、定力 +6；失算遭壓賠銀 -75 兩、清譽 -5`, prob: witProb, action: "evt_lf_fm_wit" },
          { title: "【拔劍怒撕庚帖 · 拚死護住門楣清白】寧折不彎與惡僕短兵相接，捍衛家主尊嚴", meta: `勝算 ${combatProb}% · 免費 · 成功武藝 +2、聲望 +8、心情 +8；大敗重傷健康 -9（若傷重致命將力竭殉節、由二代承祧！）`, prob: combatProb, action: "evt_lf_fm_defy" },
          ...(rescueAllyNpc
            ? [{ title: `【急傳密箋求援「${rescueAllyNpc.name}」聯手反制】請摯交／伴侶火速帶人撐腰震退惡客`, meta: `100% 免費 · 化險為夷 · 「${rescueAllyNpc.name}」友誼 +8、默契 +6、聲望 +6`, prob: 100, action: "evt_lf_fm_ally" }]
            : [{ title: "【暗送 95 兩重禮託門閥長老出面轉圜退帖】破財消災保住門庭與自身清白", meta: "耗銀 95 · 100% 平安退帖 · 聲望 +4、清譽 +4", prob: 100, costSilver: 95, action: "evt_lf_fm_bribe" }]),
          { title: "【為保全族暫忍奇恥 · 被迫隨入別院險遭欺辱】不願連累族親隻身赴約，忍辱吞聲留待日後報仇", meta: "100% 免費 · 觸發完整逼婚別院受辱長篇劇情 · 保住全族銀產 · 定力 +6 · 與對方結下血海深仇", prob: 100, action: "evt_lf_fm_submit" }
        ]
      },
      {
        id: "evt_life_framed", category: "chaos", tone: "crisis",
        reqCond: () => !!framerNpc && (socialTier >= 1 || (p.officialRank || 0) >= 1 || state.date.year >= 2),
        targetNpcId: framerNpc ? framerNpc.id : null,
        title: "政敵構陷 · 偽造罪證下詔獄",
        cg: CG_BANNERS.court,
        desc: `大禍從天而降！素懷忌恨的政敵「${framerNpc ? framerNpc.name : "奸佞"}」竟暗中勾結酷吏，偽造你私通逆黨的密信遞交州府，一隊帶刀差役已封鎖${state.clanName}大門，揚言要將你即刻押入陰森地牢嚴刑審問！`,
        choices: [
          { title: "【公堂條分縷析拆穿偽筆 · 以律例自證清白】沉著應對反查筆跡墨印，當堂翻案", meta: `勝算 ${lawProb}% · 免費 · 成功洗冤清譽 +8、政績 +7、聲望 +8；失算遭嚴刑健康 -9、聲望 -6（傷重恐瘐死獄中、由二代繼位！）`, prob: lawProb, action: "evt_lf_fr_defend" },
          { title: "【急調 110 兩族銀打點按察司並請清流作保】重金疏通火速雪冤，免受皮肉之苦", meta: "耗銀 110 · 100% 洗冤脫身 · 聲望 +5、朝廷忌憚 -6", prob: 100, costSilver: 110, action: "evt_lf_fr_bribe" },
          { title: "【寧死不屈痛斥奸佞 · 血濺公堂驚動巡按】以性命死諫護住族人清譽，威震朝野", meta: `勝算 ${combatProb}% · 免費 · 成功巡按親臨平反聲望 +9、清譽 +8、武藝 +2；大敗遭亂棍重創健康 -9（極高風險當場殉節、由二代承繼！）`, prob: combatProb, action: "evt_lf_fr_resist" },
          { title: "【為護家小無虞暫且隱忍入獄 · 夜半遭奸人暗室折辱】保全家族產業不致抄沒，含恨忍辱待他日清算", meta: "100% 免費 · 觸發完整詔獄夜半受辱長篇劇情 · 保住族產出獄 · 定力 +6 · 與政敵結下不共戴天之仇", prob: 100, action: "evt_lf_fr_yield" }
        ]
      },
      {
        id: "evt_life_abducted", category: "chaos", tone: "crisis",
        reqCond: () => !!abductorNpc && !p.pregnancy && (state.date.year >= 2 || state.date.month >= 5),
        targetNpcId: abductorNpc ? abductorNpc.id : null,
        targetNpcId2: rescueAllyNpc ? rescueAllyNpc.id : null,
        title: "荒郊遭擄 · 賊匪截車押入暗寨",
        cg: CG_BANNERS.captive_chamber,
        desc: `暮色低垂，你乘車行經${pref.name}城郊荒嶺時忽聞林間一聲尖嘯！兇悍惡徒「${abductorNpc ? abductorNpc.name : "悍匪"}」率眾從密林殺出砍翻車夫，將你強行擄入荒山暗寨密室，火光映照下對方目光陰鷙又貪婪，危機已迫在眉睫！`,
        choices: [
          { title: "【趁夜掙斷麻繩奪刀血戰突圍】憑自身武藝與血性硬殺出一條血路", meta: `勝算 ${combatProb}% · 免費 · 成功突圍奪贓銀 +120 兩、軍功 +7、武藝 +2、聲望 +8；大敗重創健康 -9（除可能力竭殞命外，亦可能脫逃失敗被強留淪為「禁臠玩物」，遭單人或多人凌辱內射，須待隙自逃或滅掉對方救主！）`, prob: combatProb, action: "evt_lf_ab_fight" },
          ...(rescueAllyNpc
            ? [{ title: `【暗留玄玉記號 · 靜待「${rescueAllyNpc.name}」循跡破門馳援】拖延時間待心腹摯交帶兵營救`, meta: `100% 免費 · 摯交馳援 · 「${rescueAllyNpc.name}」友誼 +8、默契 +8、聲望 +6（援軍抵達前仍有機率遭凌辱內射，若遭伏擊救主失敗更可能被轉移秘囚淪為禁臠玩物！）`, prob: 100, action: "evt_lf_ab_rescue" }]
            : [{ title: "【冷靜周旋簽付 120 兩贖金保命脫險】以銀兩換取平安脫困，留得青山在", meta: "耗銀 120 · 談判籌贖 · 計謀 +2、定力 +5（惡徒有機率貪色撕毀贖約強留你作禁臠玩物，且脫困前亦可能遭強辱內射懷孕！）", prob: 100, costSilver: 120, action: "evt_lf_ab_ransom" }]),
          { title: "【中軟筋散動彈不得 · 暗室遭惡徒強行凌辱忍命圖報】力竭落入魔掌，牢記血仇待脫身後千倍討還", meta: "100% 免費 · 觸發完整暗寨受辱長篇劇情（可為單人或多人輪番強辱內射，且有機率被強留作禁臠玩物須自逃或滅敵脫困）· 定力 +6 · 記下血海深仇", prob: 100, action: "evt_lf_ab_yield" }
        ]
      },
      {
        id: "evt_life_promotion_merit", category: "hol", tone: "blessing",
        reqCond: () => (p.officialRank || 0) >= 1 && (p.officialRank || 0) < 10 && ((p.officialMerit || 0) >= 40 || (p.militaryMerit || 0) >= 40 || p.stats.lit >= 58 || p.stats.mar >= 58),
        title: "天子特簡 · 政績卓著破格晉升",
        cg: CG_BANNERS.edict_gate,
        desc: `快馬自洛京飛報而來：巡察御史密奏稱你在${pref.name}任上政聲清肅、幹練過人，天子覽奏龍顏大悅，特降紅泥中旨破格超擢，准予你直接晉升官階一級並賜內府織錦嘉獎！`,
        choices: [
          { title: "【整冠拜受天恩 · 破格晉升官階一級】順勢登臨高位，光耀百年門楣", meta: "100% 免費 · 官階直升 +1 級 · 聲望 +8 · 權勢 +7 · 政績 +6 · 心情 +8", prob: 100, action: "evt_lf_pr_accept" },
          { title: "【謙辭越級升遷 · 懇請轉賜本郡免稅與清譽御匾】以克己廉明贏得滿朝清流讚譽", meta: "100% 免費 · 清譽 +8 · 聲望 +8 · 朝廷忌憚 -8 · 政績 +7", prob: 100, action: "evt_lf_pr_humble" },
          { title: "【順勢舉薦朝中故交共沐皇恩 · 並領御賞銀兩】化恩寵為滿朝人脈與實銀", meta: "100% 免費 · 獲御賞白銀 +140 兩 · 聲望 +6 · 權勢 +6 · 結交朝官友誼 +7", prob: 100, action: "evt_lf_pr_favor" }
        ]
      },
      {
        id: "evt_life_sworn_brother", category: "hol", tone: "blessing",
        reqCond: () => !!swornCandNpc && curSwornCntEv < 3,
        targetNpcId: swornCandNpc ? swornCandNpc.id : null,
        title: "患難同袍 · 焚香歃酒義結金蘭",
        cg: CG_BANNERS.sworn_oath,
        desc: `清秋月下，與你素來投契的知交「${swornCandNpc ? swornCandNpc.name : "故友"}」備下兩碗清酒與三炷高香，神色鄭重地舉杯向你笑道：「亂世浮沉，得一肝膽相照之知音難如登天！今日你我不如對月盟誓，義結金蘭為異姓兄弟，此後福禍同當！」`,
        choices: [
          { title: "【焚香歃酒對天盟誓 · 正式結為八拜金蘭義兄弟】以生死兄弟相扶持，默契無雙", meta: "100% 免費 · 結為金蘭義兄弟（預設守純友情 · 合擊+20%）· 友誼 +8 · 默契 +8 · 聲望 +6", prob: 100, action: "evt_lf_sw_oath" },
          ...((swornCandNpc && !pureLockedGlobal && !swornCandNpc.spouseNpcId && !swornCandNpc.fianceNpcId && swornCandNpc.bondIntent !== "friendship" && !isBioKin(swornCandNpc, p))
            ? [{ title: "【溫聲吐露藏於心底的傾慕 · 願以情緣相許而非兄弟】若心動相印便轉入細水長流的愛戀", meta: "100% 免費 · 切換發展愛戀 · 愛戀 +7 · 友誼 +6 · 默契 +6", prob: 100, action: "evt_lf_sw_romance" }]
            : []),
          { title: "【笑讚知己情誼 · 舉杯共飲保留君子清交】淡然致意，彼此照舊以摯友相待", meta: "100% 免費 · 友誼 +6 · 清譽 +5 · 心情 +6", prob: 100, action: "evt_lf_sw_polite" }
        ]
      },
      {
        id: "evt_life_rescue_npc", category: "chaos", tone: "tradeoff",
        reqCond: () => !!rescueCandidateNpc,
        targetNpcId: rescueCandidateNpc ? rescueCandidateNpc.id : null,
        title: crisisNpcEv ? "險境逢援 · 仗義營救落難故人" : "路見不平 · 荒橋拔刀救人",
        cg: CG_BANNERS.night_raid,
        desc: crisisNpcEv
          ? `探子火速報來急訊：正身陷險境的「${crisisNpcEv.name}」被惡黨看押在${pref.name}近郊據點，今夜戒備稍疏正是營救良機！你望著手中佩劍，決意趁夜親往一搏！`
          : `黃昏途經${pref.name}城外石橋時，只見數名兇徒正持刀圍困「${rescueCandidateNpc ? rescueCandidateNpc.name : "落難名士"}」欲行劫擄！對方衣袖染塵卻仍死守不退，見你策馬路過不禁投來求援目光！`,
        choices: [
          { title: `【拔劍衝陣力戰群惡 · 親手救出「${rescueCandidateNpc ? rescueCandidateNpc.name : "落難者"}」】捨身赴險救人於水火，立下過命大恩`, meta: `勝算 ${combatProb}% · 免費 · 成功救出對方友誼 +9、默契 +8、聲望 +8、武藝 +2；浴血負傷健康 -9（若重創致命恐力竭殉節、由二代繼位！）`, prob: combatProb, action: "evt_lf_rs_fight" },
          { title: "【暗放響箭疑兵包抄 · 以智謀兵不血刃解圍】聲東擊西驚走惡徒，毫髮無損救人", meta: `勝算 ${witProb}% · 免費 · 成功救出對方友誼 +8、計謀 +2、聲望 +7、清譽 +6；略耗周折花銀 -60 兩仍平安救出`, prob: witProb, action: "evt_lf_rs_scheme" },
          { title: "【急付 70 兩銀請鄰近巡防官兵火速圍剿解救】以官威與財力穩妥化險", meta: "耗銀 70 · 100% 穩妥救出 · 對方友誼 +7 · 清譽 +6 · 聲望 +6", prob: 100, costSilver: 70, action: "evt_lf_rs_escort" }
        ]
      },
      {
        id: "evt_fam_child_framed", category: "hol", tone: "crisis",
        reqCond: () => !!teenOrAdultChild,
        targetChildId: teenOrAdultChild ? teenOrAdultChild.id : null,
        targetNpcId: framerNpc ? framerNpc.id : null,
        title: "子弟蒙冤 · 試場官途遭政敵構陷",
        cg: CG_BANNERS.court,
        desc: `族中第 ${teenOrAdultChild ? teenOrAdultChild.generation : 2} 代子弟「${teenOrAdultChild ? teenOrAdultChild.name : "子弟"}」今日神色凝重歸府稟報：嫉恨${state.clanName}崛起的政敵「${framerNpc ? framerNpc.name : "奸佞"}」竟暗中買通考吏與書吏，栽贓其在文會試卷中夾帶私語，若不即刻洗雪恐斷送前程並累及家聲！`,
        choices: [
          { title: `【家主親登公堂陳詞雪冤 · 拆穿偽證護住「${teenOrAdultChild ? teenOrAdultChild.name : "子弟"}」】憑律法與威望當堂反制奸佞`, meta: `勝算 ${lawProb}% · 免費 · 成功洗冤子弟親情 +8、清譽 +8、聲望 +8；失算折損清譽 -5、聲望 -5`, prob: lawProb, action: "evt_fm_cf_law" },
          { title: "【撥銀 85 兩打點按察司與書院清流火速平反】穩妥壓下構陷，保住子弟前程無虞", meta: "耗銀 85 · 100% 平安洗冤 · 子弟親情 +6 · 聲望 +5 · 朝廷忌憚 -5", prob: 100, costSilver: 85, action: "evt_fm_cf_bribe" },
          { title: `【命「${teenOrAdultChild ? teenOrAdultChild.name : "子弟"}」當眾即席賦策自證真才實學】藉此風波磨礪子弟膽識與急智`, meta: `勝算 ${Math.min(95, Math.max(38, Math.round(35 + ((teenOrAdultChild?.stats?.lit || 45) + (teenOrAdultChild?.stats?.sch || 45)) * 0.42)))}% · 免費 · 成功子弟文才 +3、計謀 +2、親情 +7、聲望 +8；略顯怯場仍增文才 +1、聲望 -4`, prob: Math.min(95, Math.max(38, Math.round(35 + ((teenOrAdultChild?.stats?.lit || 45) + (teenOrAdultChild?.stats?.sch || 45)) * 0.42))), action: "evt_fm_cf_self" }
        ]
      },
      {
        id: "evt_fam_child_abducted", category: "chaos", tone: "crisis",
        reqCond: () => !!outingChild && !!abductorNpc,
        targetChildId: outingChild ? outingChild.id : null,
        targetNpcId: abductorNpc ? abductorNpc.id : null,
        targetNpcId2: rescueAllyNpc ? rescueAllyNpc.id : null,
        title: "子弟遇險 · 遊歷城郊慘遭惡匪擄走",
        cg: CG_BANNERS.night_raid,
        desc: `驚變驟起！府中隨從渾身帶傷奔回報信：第 ${outingChild ? outingChild.generation : 2} 代子弟「${outingChild ? outingChild.name : "子弟"}」今午赴郊外踏青遊歷時，竟遭悍匪「${abductorNpc ? abductorNpc.name : "惡徒"}」伏擊擄走押往山腰破廟，賊人遣人丟來勒贖箭書限今夜子時回覆！`,
        choices: [
          { title: `【親率府衛夜襲破廟 · 浴血奪回「${outingChild ? outingChild.name : "子弟"}」】身先士卒救子脫險，震懾群賊`, meta: `勝算 ${combatProb}% · 免費 · 成功救回子弟親情 +9、子弟武藝 +2、家主武藝 +2、聲望 +8；若夜襲失利不僅負傷健康 -9，成年子嗣（≥18歲）更可能被搶走淪為惡徒「禁臠玩物」，須待其自逃或滅掉對方方能救出！`, prob: combatProb, action: "evt_fm_ca_raid" },
          ...(rescueAllyNpc
            ? [{ title: `【火速傳訊「${rescueAllyNpc.name}」聯手包抄破廟救人】借摯交之力前後夾擊平安搶回子弟`, meta: `100% 免費 · 搶回子弟 · 子弟親情 +8 · 「${rescueAllyNpc.name}」友誼 +8、默契 +6 · 聲望 +6（若子弟已成年≥18歲，援救前仍有機率已遭凌辱內射並懷孕）`, prob: 100, action: "evt_fm_ca_ally" }]
            : []),
          { title: "【籌銀 110 兩速贖子弟平安歸府 · 再圖日後清剿】以骨肉性命安危為最重，穩妥脫險", meta: "耗銀 110 · 籌贖談判 · 子弟親情 +7 · 後宅和睦 +6 · 定力 +4（若子弟已成年≥18歲，惡徒有機率撕毀贖約強留作禁臠玩物，須待自逃或剿滅對方救回！）", prob: 100, costSilver: 110, action: "evt_fm_ca_ransom" }
        ]
      },
      {
        id: "evt_fam_child_sworn", category: "hol", tone: "blessing",
        reqCond: () => !!teenOrAdultChild && !!childPeerNpc,
        targetChildId: teenOrAdultChild ? teenOrAdultChild.id : null,
        targetNpcId: childPeerNpc ? childPeerNpc.id : null,
        title: "龍虎同儕 · 族中子弟與名士義結金蘭",
        cg: CG_BANNERS.sworn_oath,
        desc: `春風拂院，第 ${teenOrAdultChild ? teenOrAdultChild.generation : 2} 代子弟「${teenOrAdultChild ? teenOrAdultChild.name : "子弟"}」神采飛揚地攜同九州英彥「${childPeerNpc ? childPeerNpc.name : "青年才俊"}」入堂拜見——二人在書院演武切磋間一見如故、志趣相投，特來叩請家主作見證，欲於庭前焚香義結金蘭！`,
        choices: [
          { title: "【欣然撥銀 55 兩設酒席見證二人義結金蘭】替下一代廣植患難人脈，兩姓交情益厚", meta: `耗銀 55 · 100% 子弟親情 +7、魅力 +2 · 「${childPeerNpc ? childPeerNpc.name : "才俊"}」友誼 +7 · 家族聲望 +7`, prob: 100, costSilver: 55, action: "evt_fm_cs_feast" },
          { title: "【親書勉辭贈劍勉勵二人文武互砥】不尚奢靡而重義氣學業，傳為美談", meta: "100% 免費 · 子弟文才 +2、武藝 +2、親情 +6 · 清譽 +6 · 聲望 +6", prob: 100, action: "evt_fm_cs_mentor" },
          { title: "【叮囑亂世交友須留三分分寸，先觀其行再定深交】老成持重，鍛鍊子弟識人之明", meta: "100% 免費 · 子弟計謀 +2 · 定力 +5 · 聲望 +4", prob: 100, action: "evt_fm_cs_caution" }
        ]
      },
      {
        id: "evt_fam_child_romance", category: "hol", tone: "tradeoff",
        reqCond: () => !!unmarriedAdultChild && !!childLovePeerNpc,
        targetChildId: unmarriedAdultChild ? unmarriedAdultChild.id : null,
        targetNpcId: childLovePeerNpc ? childLovePeerNpc.id : null,
        title: "情竇初開 · 成年子弟傾心名士叩請成全",
        cg: CG_BANNERS.wedding_banquet,
        desc: `燭影搖紅，已屆婚齡的第 ${unmarriedAdultChild ? unmarriedAdultChild.generation : 2} 代子弟「${unmarriedAdultChild ? unmarriedAdultChild.name : "子弟"}」耳根泛紅地跪於書案前，鼓起勇氣稟告家主：自己與九州才俊「${childLovePeerNpc ? childLovePeerNpc.name : "心儀之人"}」多次雅集同行已互生傾慕、兩情相悅，懇請家主代為下聘成全這段良緣！`,
        choices: [
          { title: `【備聘銀 110 兩順水推舟 · 親自主持二人大婚定親】成全小兒女真情，喜結兩姓良緣`, meta: `耗銀 110 · 100% 立即為「${unmarriedAdultChild ? unmarriedAdultChild.name : "子弟"}」與「${childLovePeerNpc ? childLovePeerNpc.name : "佳婿"}」成親 · 親情 +9 · 和睦 +8 · 聲望 +7`, prob: 100, costSilver: 110, action: "evt_fm_cr_marry" },
          { title: "【溫言嘉許真情，約定待來年功名或家業再進一階便行大禮】既顧全心意亦激勵上進", meta: "100% 免費 · 子弟文才 +2、親情 +5 · 對方友誼 +5 · 清譽 +5", prob: 100, action: "evt_fm_cr_wait" },
          { title: "【以門第大局為重婉勸先專心族務、暫緩私情】嚴守世家規矩，穩固清望", meta: "100% 免費 · 清譽 +5 · 定力 +5（子弟略感失落親情 -5）", prob: 100, action: "evt_fm_cr_forbid" }
        ]
      },
      {
        id: "evt_fam_spouse_crisis", category: "hol", tone: "crisis",
        reqCond: () => !!spouseEventTarget,
        targetNpcId: spouseEventTarget ? spouseEventTarget.id : null,
        title: "護短風波 · 枕邊人赴會遭權貴紈絝刁難",
        cg: CG_BANNERS.garden_banquet,
        desc: `${hasServants ? "貼身隨從氣喘吁吁趕回書齋急報" : "與同席鄰友一同匆匆趕來報信"}：${spouseEventTarget && spouseEventTarget.isSpouse ? "正室" : "側君"}「${spouseEventTarget ? spouseEventTarget.name : "伴侶"}」今日出席城南花會茶席時，竟遭一名目中無人的權閥紈絝言語輕薄、故意潑茶刁難，滿座賓客俱在冷眼旁觀${state.clanName}如何處置！`,
        choices: [
          { title: `【策馬親赴茶會護短 · 當眾逼狂徒向「${spouseEventTarget ? spouseEventTarget.name : "伴侶"}」賠罪】不容枕邊人受半點委屈，威震全城`, meta: `勝算 ${combatProb}% · 免費 · 成功伴侶友誼 +8、愛戀 +7、後宅和睦 +7、聲望 +8；略生推擠健康 -6（伴侶仍深感暖意愛戀 +6）`, prob: combatProb, action: "evt_fm_sp_defend" },
          { title: "【冷眼收集對方商鋪稅弊，三日內暗斷其財路反殺】殺人誅心，讓狂徒家族親自登門磕頭謝罪", meta: `勝算 ${witProb}% · 免費 · 成功計謀 +2、聲望 +8、伴侶友誼 +7、愛戀 +6、後宅和睦 +6；未竟全功仍得計謀 +1`, prob: witProb, action: "evt_fm_sp_scheme" },
          { title: "【先接枕邊人回暖閣溫言撫慰 · 並斥銀 60 兩增配貼身護衛】體貼安撫為上，杜絕日後再遭騷擾", meta: "耗銀 60 · 100% 伴侶友誼 +6、愛戀 +5 · 後宅和睦 +7 · 心情 +6", prob: 100, costSilver: 60, action: "evt_fm_sp_comfort" }
        ]
      },
      {
        id: "evt_fam_palace_intrigue", category: "hol", tone: "crisis",
        reqCond: () => !!activePalaceConsort,
        title: "深宮暗箭 · 入宮君侍密箋急報後宮構陷",
        cg: CG_BANNERS.edict_gate,
        desc: `深夜一隻信鴿悄然落在書齋窗欞——竟是在洛京深宮侍君的本宗子弟「${activePalaceConsort ? activePalaceConsort.name : "宮中族親"}」（${activePalaceConsort ? (activePalaceConsort.rankTitle || activePalaceConsort.title || "君侍") : "君侍"}）託心腹送出的密箋！信中稱宮內嫉妒他得寵的對頭暗中設局栽贓巫蠱違禁物，急需本宗裡應外合化解危局！`,
        choices: [
          { title: "【連夜籌銀 95 兩打通內廷近侍反栽贓證、助君侍步步高升】財勢通神，反手徹底扳倒宮中對頭", meta: "耗銀 95 · 100% 化解宮變 · 君侍月例永久 +15 兩 · 聲望 +7 · 權勢 +6", prob: 100, costSilver: 95, action: "evt_fm_pi_bribe" },
          { title: "【調動族中暗探截獲偽物來源，呈交御史臺反殺政敵】以智謀洗清嫌疑並博天子深信", meta: `勝算 ${witProb}% · 免費 · 成功聲望 +8、清譽 +7、朝廷忌憚 -6、計謀 +2；受阻仍保君侍平安僅微損聲望 -4`, prob: witProb, action: "evt_fm_pi_intel" },
          { title: "【密諭君侍稱病避寵韜光養晦，以靜制動度過風頭】不露鋒芒保得安穩長久", meta: "100% 免費 · 君侍安然無恙 · 定力 +6 · 朝廷忌憚 -5", prob: 100, action: "evt_fm_pi_lowkey" }
        ]
      },
      {
        id: "evt_fam_cadet_elder_council", category: "hol", tone: "blessing",
        reqCond: () => !!activeCadetHouse || !!activeRetiredElder,
        title: activeRetiredElder ? "元老垂訓 · 先代長輩臨軒共議族計" : "分房敬宗 · 別房房主歸宗獻策反哺",
        cg: CG_BANNERS.ancestral,
        desc: activeRetiredElder
          ? `清晨宗祠香煙裊裊，致仕頤養的先代元老「${activeRetiredElder.name}」拄杖步入正堂，將多年歷練總結的朝野權謀與治家秘冊交至你手中，並細細垂詢族中後輩近況，言辭殷切充滿期許！`
          : `紅塵萬里不斷宗脈！昔年析產立戶的同姓別房「${activeCadetHouse ? activeCadetHouse.houseName : "別房"}」房主「${activeCadetHouse ? (activeCadetHouse.currentHeadName || activeCadetHouse.founderName) : "族親"}」率車隊滿載土儀歸宗祭祖，更願與大宗聯手拓展跨郡商路！`,
        choices: [
          { title: "【焚香奉茶恭聽治家錦囊與朝野秘策】虛心受教增益智略，滿族交口稱賢", meta: "100% 免費 · 計謀 +2 · 文才 +2 · 聲望 +7 · 清譽 +6", prob: 100, action: "evt_fm_ce_wisdom" },
          { title: "【聯手大宗與別房共闢新商路分潤紅利】宗族同心合力生財，銀庫充盈", meta: "100% 免費 · 獲聯營紅利銀 +145 兩 · 商才 +2 · 聲望 +5", prob: 100, action: "evt_fm_ce_trade" },
          { title: "【撥銀 50 兩設宗祠闔族家宴賞賜後輩】趁長輩與別房歸聚大開家宴，凝聚闔族人心", meta: "耗銀 50 · 100% 在府子嗣親情各 +6 · 後宅和睦 +8 · 聲望 +7 · 心情 +7", prob: 100, costSilver: 50, action: "evt_fm_ce_feast" }
        ]
      },
      {
        id: "evt_life_friend_betrayal_or_aid", category: "hol", tone: "tradeoff",
        reqCond: () => !!aidFriendNpc,
        targetNpcId: aidFriendNpc ? aidFriendNpc.id : null,
        title: "雪中送炭 · 摯交遭債主逼門急求援手",
        cg: CG_BANNERS.market,
        desc: `細雨初歇，向來重情義的知交「${aidFriendNpc ? aidFriendNpc.name : "故友"}」竟罕見地神色窘迫登門拜訪——原來對方家中遭黑心票號設套連環算利，債主限三日內交出急銀，否則便要查封祖產，情急之下特來懇請你拉上一把！`,
        choices: [
          { title: `【二話不說撥銀 90 兩替「${aidFriendNpc ? aidFriendNpc.name : "摯友"}」清償急債】患難見真情，從此生死相託`, meta: "耗銀 90 · 100% 對方友誼 +9、默契 +8 · 清譽 +7 · 聲望 +7（載入生平義舉事蹟）", prob: 100, costSilver: 90, action: "evt_lf_fa_pay" },
          { title: "【親攜帳冊與律條直赴票號拆穿高利騙局】憑商才與口才不花一文逼退奸商", meta: `勝算 ${comProb}% · 免費 · 成功對方友誼 +8、商才 +2、聲望 +6；未談妥仍替對方緩期一月（友誼 +4）`, prob: comProb, action: "evt_lf_fa_audit" },
          { title: "【婉言近來家庫吃緊，僅奉茶安撫致歉】明哲保身不擔外債，惟難免令故人失望", meta: "100% 免費 · 定力 +4（對方略覺寒心友誼 -5）", prob: 100, action: "evt_lf_fa_decline" }
        ]
      },
      {
        id: "evt_life_romance_moonlit_vow", category: "romance", tone: "blessing",
        reqCond: () => !!moonVowTarget,
        targetNpcId: moonVowTarget ? moonVowTarget.id : null,
        title: "月下共誓 · 心上人執手細訴長相守",
        cg: CG_BANNERS.chamber,
        desc: `銀月懸於花影之間，與你情意日深的「${moonVowTarget ? moonVowTarget.name : "心上人"}」獨自候在迴廊石階旁，見你走近便輕輕握住你微涼的手指，眼波在月光下流轉著說不盡的溫柔與眷戀，低聲道亂世風雨難測，唯有此刻掌心相貼方覺此生無憾。`,
        choices: [
          { title: `【執手共誓細水長流 · 與「${moonVowTarget ? moonVowTarget.name : "心上人"}」互許不離不棄】深情相約，將真心刻入歲月`, meta: "100% 免費 · 友誼 +7 · 愛戀 +8 · 默契 +7 · 情意 +7 · 心情 +8（載入情緣生平事蹟）", prob: 100, action: "evt_lf_mv_vow" },
          { title: "【趁月色濃情攜手入暖閣纏綿一夜】抵死纏綿細品彼此溫度，展開完整長篇歡好", meta: "100% 免費 · 觸發完整三千字深情歡好劇情 · 友誼 +6 · 愛戀 +9 · 情動 +7", prob: 100, action: "evt_lf_mv_night" },
          { title: "【於花箋對題雙絕句互贈珍藏】風雅清絕，留下傳世情詩佳話", meta: "100% 免費 · 文才 +2 · 藝才 +2 · 友誼 +6 · 愛戀 +6 · 清譽 +5", prob: 100, action: "evt_lf_mv_poem" }
        ]
      },
      {
        id: "evt_life_rival_reconcile_duel", category: "chaos", tone: "tradeoff",
        reqCond: () => !!rivalEventNpc,
        targetNpcId: rivalEventNpc ? rivalEventNpc.id : null,
        title: "宿敵狹路 · 恩怨積深今朝定分曉",
        cg: CG_BANNERS.war,
        desc: `長街暮色沉沉，竟與積怨已深的宿敵「${rivalEventNpc ? rivalEventNpc.name : "仇家"}」在朱雀橋頭狹路相逢！對方冷笑按劍攔在馬前，周圍行人紛紛避讓，這筆糾纏許久的舊帳眼看就在今朝了斷！`,
        choices: [
          { title: `【拔劍迎戰「${rivalEventNpc ? rivalEventNpc.name : "宿敵"}」 · 橋頭快意恩仇】憑武藝當街擊潰宿敵揚眉吐氣`, meta: `勝算 ${combatProb}% · 免費 · 成功武藝 +2、軍功 +7、聲望 +8；大敗重傷健康 -9（傷重致命恐當場殉節、由二代繼位！）`, prob: combatProb, action: "evt_lf_rd_duel" },
          { title: "【暗遞其貪墨不法密卷予巡城司 · 借王法送仇家下獄】不費一兵一卒讓宿敵身陷囹圄三月", meta: `勝算 ${witProb}% · 免費 · 成功宿敵收押下獄 3 月、計謀 +2、聲望 +7、清譽 +6；未能坐實反遭反咬聲望 -5`, prob: witProb, action: "evt_lf_rd_jail" },
          { title: "【舉壺相邀橋畔小樓談判 · 試圖化干戈為玉帛】亂世多一敵不如多一助，展現世家器量", meta: `勝算 ${chaProb}% · 免費 · 成功化解血仇宿怨、對方好感大幅回暖（友誼 +9）、清譽 +7、聲望 +7；談判破裂不歡而散心情 -5`, prob: chaProb, action: "evt_lf_rd_peace" }
        ]
      },
      // ==================== PHASE 122: 8 NEW PROTAGONIST & FAMILY MEMBER EVENTS ====================
      {
        id: "evt_fam_child_talent_contest", category: "hol", tone: "blessing",
        reqCond: () => !!contestChild,
        targetChildId: contestChild ? contestChild.id : null,
        title: "少年雙魁 · 郡城文武才俊大比",
        cg: CG_BANNERS.academy_courtyard,
        desc: `秋高氣爽，${pref.name}郡學與校場聯手舉辦一年一度「少年文武雙魁大比」，各家世家子弟雲集角逐。族中第 ${contestChild ? contestChild.generation : 2} 代子弟「${contestChild ? contestChild.name : "子弟"}」摩拳擦掌，一早便整好衣冠前來請示家主該主攻文試策論還是演武射藝！`,
        choices: [
          { title: `【命「${contestChild ? contestChild.name : "子弟"}」主攻文試策論 · 以詞章驚艷全場】`, meta: `勝算 ${Math.min(95, Math.max(38, Math.round(35 + ((contestChild?.stats?.lit || 45) * 0.65))))}% · 免費 · 成功子弟文才 +3、藝才 +2、親情 +7、聲望 +8、清譽 +6；未奪魁仍增文才 +1`, prob: Math.min(95, Math.max(38, Math.round(35 + ((contestChild?.stats?.lit || 45) * 0.65)))), action: "evt_fm_tc_lit" },
          { title: `【命「${contestChild ? contestChild.name : "子弟"}」登校場比試騎射武藝 · 威震同儕】`, meta: `勝算 ${Math.min(95, Math.max(38, Math.round(35 + ((contestChild?.stats?.mar || 45) * 0.65))))}% · 免費 · 成功子弟武藝 +3、魅力 +2、親情 +7、聲望 +8、軍功 +6；惜敗仍增武藝 +1`, prob: Math.min(95, Math.max(38, Math.round(35 + ((contestChild?.stats?.mar || 45) * 0.65)))), action: "evt_fm_tc_mar" },
          { title: "【親赴考場全程陪同指點 · 重歷練勝於一時勝負】", meta: "100% 免費 · 子弟文武各 +1、親情 +7 · 清譽 +5 · 後宅和睦 +6", prob: 100, action: "evt_fm_tc_mentor" }
        ]
      },
      {
        id: "evt_fam_spouse_kin_feast", category: "romance", tone: "blessing",
        reqCond: () => !!spouseWithClan,
        targetNpcId: spouseWithClan ? spouseWithClan.id : null,
        title: "歸省本家 · 枕邊人故族設宴相邀",
        cg: CG_BANNERS.garden_banquet,
        desc: `晨光微煦，${spouseWithClan && spouseWithClan.isSpouse ? "正室" : "側君"}「${spouseWithClan ? spouseWithClan.name : "伴侶"}」手捧一封紅箋含笑走來——原來其本家宗族近來舉辦家宴，特備下請帖誠邀你偕枕邊人一道歸省敘舊。對方雖嘴上客氣，眉眼間卻藏不住想在你面前炫耀自家年少趣事的歡喜。`,
        choices: [
          { title: "【備銀 75 兩採辦珍茶蜀錦厚禮偕行歸省】周全禮數給足枕邊人顏面，親家合歡", meta: "耗銀 75 · 100% 伴侶友誼 +8、愛戀 +7 · 親家世家友好 +8 · 後宅和睦 +7 · 聲望 +7", prob: 100, costSilver: 75, action: "evt_fm_sk_gift" },
          { title: "【席間以文才風儀折服本家宗長 · 替枕邊人爭光】憑氣度談吐贏得滿堂敬重", meta: `勝算 ${witProb}% · 免費 · 成功文才 +2、聲望 +8、清譽 +7、伴侶友誼 +7、愛戀 +7、本家友好 +6；平穩應對亦得友誼 +5、愛戀 +5`, prob: witProb, action: "evt_fm_sk_poetry" },
          { title: `【趁宴歇牽著「${spouseWithClan ? spouseWithClan.name : "伴侶"}」漫步其年少常坐的梅林私語】偷得浮生半日甜`, meta: "100% 免費 · 伴侶友誼 +7、愛戀 +8、默契 +7 · 情意 +6 · 心情 +8", prob: 100, action: "evt_fm_sk_intimate" }
        ]
      },
      {
        id: "evt_fam_sibling_rivalry", category: "hol", tone: "tradeoff",
        reqCond: () => siblingPairKids.length >= 2,
        targetChildId: siblingPairKids[0] ? siblingPairKids[0].id : null,
        targetChildId2: siblingPairKids[1] ? siblingPairKids[1].id : null,
        title: "雙子爭先 · 兄弟較勁暗起齟齬",
        cg: CG_BANNERS.ancestral,
        desc: `午後院中傳來一陣爭執聲——族中「${siblingPairKids[0] ? siblingPairKids[0].name : "長子"}」與「${siblingPairKids[1] ? siblingPairKids[1].name : "次子"}」因功課評比與家務分派互不相讓，兩名少年各執己見、眼看就要紅著眼圈鬧僵，都等著你這位家主居中裁斷！`,
        choices: [
          { title: "【一碗水端平 · 逐一細數二人長處溫言化解】讓兄弟明瞭各有所長無分高下", meta: "100% 免費 · 二人親情各 +7 · 後宅和睦 +7 · 心情 +7", prob: 100, action: "evt_fm_sr_fair" },
          { title: "【順勢交辦一樁須二人通力合作的族務 · 化競爭為默契】以實務鍛鍊兄弟同心", meta: "100% 免費 · 二人商才與計謀各 +2、親情各 +6 · 後宅和睦 +8 · 聲望 +6", prob: 100, action: "evt_fm_sr_cooperate" },
          { title: "【嚴肅訓飭同室不可相煎 · 罰二人共抄家訓自省】立威正風，戒驕戒躁", meta: "100% 免費 · 二人文才各 +2 · 定力 +7 · 清譽 +6（二人親情各 -3）", prob: 100, action: "evt_fm_sr_strict" }
        ]
      },
      {
        id: "evt_fam_retainer_counsel", category: "hol", tone: "blessing",
        reqCond: () => !!anyRetainer,
        targetNpcId: anyRetainer ? anyRetainer.id : null,
        title: "幕府忠諫 · 門客挑燈呈獻破局秘策",
        cg: CG_BANNERS.study,
        desc: `更漏已過二鼓，忠心耿耿的府中門客「${anyRetainer ? anyRetainer.name : "門客"}」猶未歇息，手捧一冊寫滿批註的細卷前來求見。他細察近月${hasCommerce ? "九州貨殖商情與稅務脈動" : (effOff >= 1 ? "朝野政局與州府動向" : "本郡時勢與世家消長")}，熬了三宿擬出一條兼顧進退的良策，懇請家主定奪。`,
        choices: [
          { title: `【採納「${anyRetainer ? anyRetainer.name : "門客"}」秘策雷霆推行 · 搶佔先機】信任幕僚放手施為`, meta: `勝算 ${witProb}% · 免費 · 成功獲利銀 +115 兩、計謀 +2、聲望 +7、門客友誼 +8、默契 +7；遇波折仍得計謀 +1、友誼 +5`, prob: witProb, action: "evt_fm_rc_adopt" },
          { title: "【賜銀 55 兩與錦緞厚賞忠諫 · 彰顯禮賢下士】重賞之下幕府歸心", meta: "耗銀 55 · 100% 門客友誼 +9、默契 +8 · 清譽 +6 · 後宅和睦 +5", prob: 100, costSilver: 55, action: "evt_fm_rc_reward" },
          { title: "【留他在燈下溫酒對酌 · 共話亂世抱負至天明】以知音相待，勝過千金賞賜", meta: "100% 免費 · 門客友誼 +8、默契 +6 · 心情 +7 · 定力 +6", prob: 100, action: "evt_fm_rc_drink" }
        ]
      },
      {
        id: "evt_life_friendship_crossroads", category: "hol", tone: "tradeoff",
        reqCond: () => !pureLockedGlobal && !!crossroadsNpc,
        targetNpcId: crossroadsNpc ? crossroadsNpc.id : null,
        title: "紅塵抉擇 · 知交燈下試探心意",
        cg: CG_BANNERS.festival_lantern,
        desc: `晚風拂過長橋花燈，與你往來日密的「${crossroadsNpc ? crossroadsNpc.name : "知交"}」今日並肩散步時格外沉默。行至柳蔭無人處，他忽然停步回眸，指尖輕輕摩挲著衣袖，似笑非笑卻藏著幾分緊張問道：「${p.name}，咱們相識這許久……在你心裡，我究竟是一輩子把酒論道的知交，還是……能再往前走一步的人？」`,
        choices: [
          { title: `【坦誠相告「願結一世肝膽知己」 · 正式定調純友情路線】止乎清交，相伴江湖無猜忌`, meta: "100% 免費 · 鎖定純友情路線（不再累計愛戀）· 友誼 +9 · 默契 +8 · 清譽 +6 · 心情 +7", prob: 100, action: "evt_lf_fc_friend" },
          { title: `【輕握他微涼的指尖微笑點頭 · 正式開啟細水長流愛戀】捅破窗紙，讓心動落地生根`, meta: "100% 免費 · 切換發展愛戀路線 · 友誼 +7 · 愛戀 +8 · 默契 +7 · 心情 +8", prob: 100, action: "evt_lf_fc_romance" },
          { title: "【含笑舉盞道「來日方長，順其自然」 · 暫留三分餘韻】不急定論，留待歲月水到渠成", meta: "100% 免費 · 維持自由走向 · 友誼 +6 · 默契 +6 · 定力 +6 · 心情 +6", prob: 100, action: "evt_lf_fc_natural" }
        ]
      },
      {
        id: "evt_life_sworn_tribulation", category: "chaos", tone: "crisis",
        reqCond: () => !!swornFreeNpc,
        targetNpcId: swornFreeNpc ? swornFreeNpc.id : null,
        title: "金蘭患難 · 義兄弟遇伏星夜求援",
        cg: CG_BANNERS.war,
        desc: `深夜一聲急促的竹哨劃破長空——與你八拜結義的金蘭兄弟「${swornFreeNpc ? swornFreeNpc.name : "義兄弟"}」竟在城外官道遭一夥悍匪與腐吏私兵前後夾擊，退守古渡口苦戰待援，差心腹拼死衝出重圍向你遞來求救血書！`,
        choices: [
          { title: `【提槍策馬殺入重圍 · 與「${swornFreeNpc ? swornFreeNpc.name : "義兄弟"}」並肩血戰破敵】不求同年同月生，患難見真情`, meta: `勝算 ${combatProb}% · 免費 · 成功武藝 +2、軍功 +6、聲望 +8、義兄友誼 +9、默契 +9；負傷健康 -8（極險恐殉義由二代繼位，仍保義兄脫困）`, prob: combatProb, action: "evt_lf_st_charge" },
          { title: "【四面山坡布設疑兵火把虛張聲勢 · 智驚伏敵解圍】巧用地形兵不血刃救出義兄", meta: `勝算 ${witProb}% · 免費 · 成功計謀 +2、清譽 +6、聲望 +7、義兄友誼 +8、默契 +7；小挫仍掩護脫圍（友誼 +5）`, prob: witProb, action: "evt_lf_st_scheme" },
          { title: "【急撥 80 兩銀僱請重甲鏢師與巡兵接應】穩妥保得二人毫髮無損歸來", meta: "耗銀 80 · 100% 平安救回 · 義兄友誼 +8、默契 +6 · 聲望 +6 · 和睦 +6", prob: 100, costSilver: 80, action: "evt_lf_st_silver" }
        ]
      },
      {
        id: "evt_life_romance_rain_shelter", category: "romance", tone: "blessing",
        reqCond: () => !!rainShelterTarget,
        targetNpcId: rainShelterTarget ? rainShelterTarget.id : null,
        title: "驟雨同簷 · 竹亭共傘細訴衷腸",
        cg: CG_BANNERS.chamber,
        desc: `午後晴空忽轉驟雨，豆大雨點密密打在青瓦竹葉間。你與心儀之人「${rainShelterTarget ? rainShelterTarget.name : "心上人"}」倉促避入城郊臨水竹亭，兩人肩頭皆沾了些許涼意。雨幕將塵世喧囂隔絕在外，對方抬眸望進你雙色異瞳，呼吸微熱地靠過半步，衣袖間幽香與濕潤雨氣悄然交織。`,
        choices: [
          { title: `【輕手替「${rainShelterTarget ? rainShelterTarget.name : "心上人"}」拭去髮梢雨水 · 相擁取暖傾訴深情】溫柔細膩情意漸濃`, meta: "100% 免費 · 友誼 +7 · 愛戀 +8 · 默契 +8 · 情意 +6 · 心情 +8", prob: 100, action: "evt_lf_rr_tender" },
          { title: "【趁雨勢未歇相攜入暖舍榻畔 · 抵死纏綿共度旖旎春宵】情難自禁化作熾熱歡好", meta: "100% 免費 · 觸發完整三千字深情歡好劇情 · 友誼 +7 · 愛戀 +9 · 默契 +8 · 情動 +7", prob: 100, action: "evt_lf_rr_passion" },
          { title: "【共撐一把油紙傘踏雨緩歸 · 並肩慢行細數來日方長】細水長流最動人心", meta: "100% 免費 · 友誼 +8 · 愛戀 +7 · 默契 +6 · 清譽 +6 · 和睦 +6 · 心情 +8", prob: 100, action: "evt_lf_rr_umbrella" }
        ]
      },
      {
        id: "evt_life_scholar_salon", category: "hol", tone: "blessing",
        reqCond: () => socialTier >= 1 || (p.stats.lit || 0) >= 50 || (p.examRank || 0) >= 1,
        title: "杏壇雅辯 · 九州名士高閣論治道",
        cg: CG_BANNERS.teahouse_salon,
        desc: `暮春清風送爽，${pref.name}杏壇名宿在臨江高閣舉辦「安民治世雅辯」，四方儒生、仕宦與游俠才俊雲集一堂。席間就亂世賑糧、均賦與禮樂教化各抒己見，主講先生見你神采沉靜，特意微笑示意請你發表高論。`,
        choices: [
          { title: "【登席侃侃而談安民實策 · 以真知灼見折服四座】一鳴驚人贏得朝野清望", meta: `勝算 ${witProb}% · 免費 · 成功文才 +2、計謀 +2、聲望 +8、清譽 +7、政績 +6；小有爭鋒亦得文才 +1`, prob: witProb, action: "evt_lf_ss_debate" },
          { title: "【斥銀 45 兩備名茶雅點遍交席間才俊】以茶會友，結識兩位投契名士", meta: "耗銀 45 · 100% 結識 2 位同階名士（友誼各 +7）· 魅力 +2 · 心情 +7", prob: 100, costSilver: 45, action: "evt_lf_ss_befriend" },
          { title: "【謙居末座虛心記錄各方嘉言 · 韜光養晦】低調積學反獲名宿暗讚", meta: "100% 免費 · 文才 +2 · 定力 +6 · 清譽 +5", prob: 100, action: "evt_lf_ss_listen" }
        ]
      },
      // ==================== PHASE 123: 8 NEW PROTAGONIST & FAMILY MEMBER EVENTS ====================
      {
        id: "evt_fam_child_illness", category: "hol", tone: "crisis",
        reqCond: () => !!aliveKid,
        targetChildId: aliveKid ? aliveKid.id : null,
        targetNpcId: townHealerNpc ? townHealerNpc.id : null,
        title: "骨肉牽掛 · 子嗣深夜突染寒熱",
        cg: CG_BANNERS.apothecary_hall,
        desc: `三更風冷，族中第 ${aliveKid ? aliveKid.generation : 2} 代子嗣「${aliveKid ? aliveKid.name : "幼子"}」忽感風寒發起高熱，小臉燒得通紅、在錦被間呢喃呼喚家主。眼下夜深露重，必須立刻定奪救治之法！`,
        choices: [
          { title: `【星夜備銀 60 兩急請${townHealerNpc ? `名醫「${townHealerNpc.name}」` : "杏林名醫"}過府施針】重金求醫萬無一失`, meta: `耗銀 60 · 100% 速癒 · 子弟親情 +8 · 後宅和睦 +7 · 心情 +6${townHealerNpc ? ` · 名醫「${townHealerNpc.name}」友誼 +7` : ""}`, prob: 100, costSilver: 60, action: "evt_fm_ci_healer" },
          { title: `【親自守榻照方煎藥退燒至黎明】骨肉連心寸步不離`, meta: `勝算 ${witProb}% · 免費 · 成功子弟親情 +9、和睦 +8、清譽 +5；微倦體力 -6 仍退熱（親情 +6）`, prob: witProb, action: "evt_fm_ci_vigil" },
          { title: "【取出府中常備驅寒散穩妥調護】沉著處置靜候藥效", meta: "100% 免費 · 子弟親情 +6 · 定力 +6 · 心情 +5", prob: 100, action: "evt_fm_ci_herb" }
        ]
      },
      {
        id: "evt_fam_child_charity", category: "hol", tone: "blessing",
        reqCond: () => !!contestChild,
        targetChildId: contestChild ? contestChild.id : null,
        title: "仁心傳家 · 子弟城門自設義粥棚",
        cg: CG_BANNERS.tax_street,
        desc: `清晨歸來途經城門，忽見一群流民正井然有序地排隊領取熱粥——走近一看，掌勺分粥的竟是族中第 ${contestChild ? contestChild.generation : 2} 代子弟「${contestChild ? contestChild.name : "子弟"}」！他悄悄攢下月例銀子濟貧，見你來到有些靦腆卻目光澄澈地請示該如何妥善接續。`,
        choices: [
          { title: `【欣然撥銀 65 兩添糧擴大義粥棚 · 揚${state.clanName}仁聲】成全赤子善念`, meta: "耗銀 65 · 100% 子弟魅力 +2、親情 +8 · 清譽 +8 · 家族聲望 +8（載入子弟生平紀事）", prob: 100, costSilver: 65, action: "evt_fm_cc_expand" },
          { title: `【親授「${contestChild ? contestChild.name : "子弟"}」施粥籌糧與記帳核算之法】仁德與實幹兼修`, meta: "100% 免費 · 子弟商才 +2、計謀 +2、親情 +7 · 聲望 +6 · 清譽 +5", prob: 100, action: "evt_fm_cc_teach" },
          { title: "【摸頭溫言嘉勉其悲憫赤子之心】慈愛鼓勵勝過千金", meta: "100% 免費 · 子弟親情 +8 · 後宅和睦 +7 · 心情 +7", prob: 100, action: "evt_fm_cc_praise" }
        ]
      },
      {
        id: "evt_fam_spouse_anniversary_gift", category: "romance", tone: "blessing",
        reqCond: () => !!spouseEventTarget,
        targetNpcId: spouseEventTarget ? spouseEventTarget.id : null,
        title: "燭影巧思 · 枕邊人親製信物贈君",
        cg: CG_BANNERS.chamber,
        desc: `晚燈初上，${spouseEventTarget && spouseEventTarget.isSpouse ? "正室" : "側君"}「${spouseEventTarget ? spouseEventTarget.name : "伴侶"}」微垂眼睫從袖中取出一只錦盒——裡頭竟是他瞞著你熬了數夜親手雕琢佩飾與繡製的雲紋玉珮香囊，指腹還留著微淺刻痕，輕聲笑道：「不知合不合你心意。」`,
        choices: [
          { title: `【當場佩於腰間將「${spouseEventTarget ? spouseEventTarget.name : "伴侶"}」擁入懷中細吻眉眼】珍重萬分深情款款`, meta: "100% 免費 · 伴侶友誼 +8、愛戀 +8、默契 +8 · 和睦 +7 · 心情 +8", prob: 100, action: "evt_fm_sg_cherish" },
          { title: "【熄去外燈攜手入錦帳 · 以滿室春宵回應這份痴心】展開完整三千字深情歡好", meta: "100% 免費 · 觸發完整三千字溫存劇情 · 伴侶友誼 +7、愛戀 +9、默契 +8", prob: 100, action: "evt_fm_sg_night" },
          { title: "【備銀 65 兩親購同源白玉扳指回贈作雙玉定情】禮尚情濃琴瑟和鳴", meta: "耗銀 65 · 100% 伴侶友誼 +9、愛戀 +9、默契 +7 · 和睦 +8 · 情意 +7 · 聲望 +5", prob: 100, costSilver: 65, action: "evt_fm_sg_return" }
        ]
      },
      {
        id: "evt_fam_spouse_jealous_gossip", category: "romance", tone: "tradeoff",
        reqCond: () => !!spouseEventTarget,
        targetNpcId: spouseEventTarget ? spouseEventTarget.id : null,
        title: "流言微醋 · 坊間妄議引伴侶暗生醋意",
        cg: CG_BANNERS.teahouse_salon,
        desc: `坊間茶肆忽傳有外郡俊彥對你傾慕不已、託人遞了題詩折扇。你歸來時，${spouseEventTarget && spouseEventTarget.isSpouse ? "正室" : "側君"}「${spouseEventTarget ? spouseEventTarget.name : "伴侶"}」表面雲淡風輕替你斟茶，眼尾卻微不可察地染上一絲酸意，語帶試探問起那位外郡才俊的風采。`,
        choices: [
          { title: `【輕按他微緊的指尖含笑起誓「此心唯你一人」】柔聲安撫瞬間融化醋意`, meta: "100% 免費 · 伴侶友誼 +8、愛戀 +8 · 後宅和睦 +8 · 心情 +7", prob: 100, action: "evt_fm_sj_reassure" },
          { title: "【低首吻落微紅耳垂笑逗其吃醋模樣極為動人】打趣調情反添暖閣情趣", meta: "100% 免費 · 伴侶友誼 +7、愛戀 +9、默契 +7 · 心情 +8", prob: 100, action: "evt_fm_sj_tease" },
          { title: "【當眾澄清流言並盛讚枕邊人賢德 · 護全伴侶體面】堂正堵住悠悠眾口", meta: "100% 免費 · 清譽 +7 · 聲望 +6 · 伴侶友誼 +7、愛戀 +6 · 和睦 +7", prob: 100, action: "evt_fm_sj_clear" }
        ]
      },
      {
        id: "evt_fam_elder_secret_vault", category: "hol", tone: "blessing",
        reqCond: () => !!activeRetiredElder || hasHall || (state.generation || 1) >= 2,
        title: "先祖遺澤 · 密匣舊卷揭百年人情",
        cg: CG_BANNERS.ancestral,
        desc: `${activeRetiredElder ? `致仕元老「${activeRetiredElder.name}」於宗祠開啟一只塵封已久的烏木暗匣` : "整理宗祠舊檔時，你在香案暗格中尋出一軸塵封多年的先祖手記"}——裡頭詳載著早年先祖曾於危難之際傾囊搭救某家九州望族，並存有一紙親筆欠契與致謝信物，今朝該族已然興盛，此份舊諾正好可用！`,
        choices: [
          { title: "【憑舊契與故交世家兌現昔日資助承諾】化陳年人情為現銀實益", meta: "100% 免費 · 收回謝儀白銀 +130 兩 · 商才 +2 · 聲望 +5", prob: 100, action: "evt_fm_es_claim" },
          { title: "【當眾焚毀陳年債契以示不挾恩圖報】大度義氣轟動九州門閥", meta: "100% 免費 · 清譽 +8 · 聲望 +8 · 友族世家關係 +8", prob: 100, action: "evt_fm_es_honor" },
          { title: "【將先祖手記供於堂前領族中子嗣研讀傳承】薪火相傳增益家學", meta: "100% 免費 · 在府子嗣文才 +2、計謀 +1 · 後宅和睦 +7 · 清譽 +6", prob: 100, action: "evt_fm_es_study" }
        ]
      },
      {
        id: "evt_life_childhood_friend_reunion", category: "hol", tone: "blessing",
        reqCond: () => !!reunionNpc,
        targetNpcId: reunionNpc ? reunionNpc.id : null,
        title: "故人重逢 · 長橋偶遇昔年同窗",
        cg: CG_BANNERS.market,
        desc: `細雨薄霧間途經${pref.name}青石長橋，你忽見茶棚簷下一道似曾相識的青衫背影——上前相認，竟是年少曾共研墨硯的故人「${reunionNpc ? reunionNpc.name : "舊窗故友"}」！對方近月旅途盤纏遭竊正窘迫難言，見你神采依舊既驚喜又微感羞赧。`,
        choices: [
          { title: `【設席款待並厚贈 50 兩盤纏助「${reunionNpc ? reunionNpc.name : "故人"}」度過難關】患難重逢最見真心`, meta: "耗銀 50 · 100% 結識並友誼 +9、默契 +7 · 清譽 +6 · 聲望 +6", prob: 100, costSilver: 50, action: "evt_lf_cr_host" },
          { title: "【親筆修書引薦門路助其重振營生】授人以漁顯世家器局", meta: `勝算 ${witProb}% · 免費 · 成功計謀 +2、聲望 +6、對方友誼 +8、默契 +6；未即刻定妥仍得友誼 +5`, prob: witProb, action: "evt_lf_cr_recommend" },
          { title: "【同坐茶棚分飲熱茶細數少年舊夢】清茶淡話不傷故人自尊", meta: "100% 免費 · 對方友誼 +7 · 心情 +8 · 定力 +5", prob: 100, action: "evt_lf_cr_tea" }
        ]
      },
      {
        id: "evt_life_midnight_assassin", category: "chaos", tone: "crisis",
        reqCond: () => (socialTier >= 1 || (p.officialRank || 0) >= 1 || !state.revenge.resolved) && !!abductorNpc,
        targetNpcId: abductorNpc ? abductorNpc.id : null,
        title: "暗夜死士 · 蒙面刺客潛簷行刺",
        cg: CG_BANNERS.war,
        desc: `無月寒夜，瓦片忽傳一聲極輕微的異響——一道黑衣蒙面身影已如鬼魅般掠破窗紙，寒光直取你所在${hasHome ? "內室書案" : "燈下客榻"}！這名身手狠辣的死士顯然受暗敵買兇而來，千鈞一髮間唯有憑決斷化險為夷！`,
        choices: [
          { title: "【反手拔劍正面硬撼死士 · 欲生擒逼問幕後主使】以武止戈震懾暗敵", meta: `勝算 ${combatProb}% · 免費 · 成功武藝 +2、軍功 +6、聲望 +8${state.revenge?.resolved ? "" : "、血仇線索 +1"}；失手重創健康 -9（極險恐當場殉命由二代承祧！）`, prob: combatProb, action: "evt_lf_ma_fight" },
          { title: activeBg ? `【急喚貼身親衛「${activeBg.name}」聯手合圍生擒死士】親衛護駕萬無一失` : "【拉動案下暗鈴觸發疑陣圍困刺客】憑事先佈防智擒歹徒", meta: activeBg ? `100% 免費 · 平安擒賊繳賞銀 +90 兩 · 計謀 +2 · 聲望 +7 · 親衛好感 +8` : `勝算 ${witProb}% · 免費 · 成功繳賞銀 +90 兩、計謀 +2、聲望 +7；機關微偏擦傷健康 -6`, prob: activeBg ? 100 : witProb, action: "evt_lf_ma_trap" },
          { title: "【借書案掩護翻窗鳴哨召來巡城兵馬】先保周全不逞匹夫之勇", meta: "100% 免費 · 毫髮無損 · 定力 +6 · 清譽 +5", prob: 100, action: "evt_lf_ma_escape" }
        ]
      },
      {
        id: "evt_life_festival_lantern_wish", category: "hol", tone: "blessing",
        reqCond: () => !!lanternCompNpc,
        targetNpcId: lanternCompNpc ? lanternCompNpc.id : null,
        title: "千燈共渡 · 夜市河畔並肩放蓮燈",
        cg: CG_BANNERS.festival_lantern,
        desc: `晚風送暖，${pref.name}城河兩岸懸滿萬盞琉璃花燈，水面倒映著點點金輝。與你投契的「${lanternCompNpc ? lanternCompNpc.name : "知交"}」買來兩盞並蒂蓮花燈遞入你手中，笑道今宵燈火如晝，不如趁這片刻閒暇各許一樁心願隨波遠去。`,
        choices: [
          { title: `【虔誠合十祈願${state.clanName}基業長青、闔府安康】胸懷家族綿延大願`, meta: "100% 免費 · 家族聲望 +7 · 後宅和睦 +7 · 心情 +8 · 對方友誼 +6", prob: 100, action: "evt_lf_lw_clan" },
          { title: lanternCompIsRom ? `【輕握「${lanternCompNpc ? lanternCompNpc.name : "心上人"}」手腕低語「願歲歲花燈皆與君同看」】燈火深情細水長流` : `【與「${lanternCompNpc ? lanternCompNpc.name : "摯交"}」相視一笑共祝彼此平生順遂、清交長存】純摯友誼歷久彌堅`, meta: lanternCompIsRom ? "100% 免費 · 友誼 +7 · 愛戀 +8 · 默契 +7 · 情意 +6 · 心情 +8" : "100% 免費 · 友誼 +9 · 默契 +8 · 清譽 +5 · 心情 +8（純友情不越界）", prob: 100, action: "evt_lf_lw_bond" },
          { title: `【拉著「${lanternCompNpc ? lanternCompNpc.name : "友人"}」聯手連闖河畔古韻燈謎攤奪彩】才氣默契驚艷夜市`, meta: `勝算 ${witProb}% · 免費 · 成功贏頭彩白銀 +95 兩、文才 +2、藝才 +1、對方友誼 +7、默契 +6；惜未奪魁亦增友誼 +5、心情 +6`, prob: witProb, action: "evt_lf_lw_riddle" }
        ]
      },
      // ==================== PHASE 124: 8 NEW PROTAGONIST & FAMILY MEMBER EVENTS ====================
      {
        id: "evt_fam_child_mentor_offer", category: "hol", tone: "blessing",
        reqCond: () => !!contestChild && !!mentorMasterNpc,
        targetChildId: contestChild ? contestChild.id : null,
        targetNpcId: mentorMasterNpc ? mentorMasterNpc.id : null,
        title: "名宿惜才 · 高人相中子嗣欲收門徒",
        cg: CG_BANNERS.academy_courtyard,
        desc: `九州名宿「${mentorMasterNpc ? mentorMasterNpc.name : "名師"}」偶遇第 ${contestChild ? contestChild.generation : 2} 代子嗣「${contestChild ? contestChild.name : "子弟"}」論學試劍，驚嘆其根骨悟性俱佳，特登門含笑提議願傾囊相授一季絕學！`,
        choices: [
          { title: `【備束脩茶禮 55 兩行正式拜師大禮】讓「${contestChild ? contestChild.name : "子弟"}」師從高人精進文武`, meta: "耗銀 55 · 100% 子弟文才 +2、武藝 +2、親情 +7 · 名宿友誼 +8 · 聲望 +7", prob: 100, costSilver: 55, action: "evt_fm_mo_accept" },
          { title: "【誠意以學養論道邀名宿免費留館指點】以文會友省費又長才", meta: `勝算 ${witProb}% · 免費 · 成功子弟文才 +2、計謀 +2、親情 +7、名宿友誼 +7、聲望 +7；未成仍獲贈卷文才 +1`, prob: witProb, action: "evt_fm_mo_gift" },
          { title: "【謙謝好意 · 親手調教世家子嗣根基】重家學傳承增父子情分", meta: "100% 免費 · 子弟親情 +8、文才 +1 · 後宅和睦 +7 · 清譽 +5", prob: 100, action: "evt_fm_mo_self" }
        ]
      },
      {
        id: "evt_fam_child_first_business", category: "hol", tone: "tradeoff",
        reqCond: () => !!teenOrAdultChild,
        targetChildId: teenOrAdultChild ? teenOrAdultChild.id : null,
        title: "少年試商 · 子弟請命獨掌時令商單",
        cg: CG_BANNERS.market,
        desc: `第 ${teenOrAdultChild ? teenOrAdultChild.generation : 2} 代子弟「${teenOrAdultChild ? teenOrAdultChild.name : "子弟"}」近日細察坊市茶葉與藥材行市，興奮地捧著手繪價目表來求見：懇請家主撥給 60 兩本銀，讓他親自談一筆時令小單磨礪貨殖本領！`,
        choices: [
          { title: `【慨然撥銀 60 兩放手讓「${teenOrAdultChild ? teenOrAdultChild.name : "子弟"}」獨自運作】實戰最練商才`, meta: `耗銀 60 · 勝算 ${Math.min(94, Math.max(42, Math.round(38 + ((teenOrAdultChild?.stats?.com || 45) + (teenOrAdultChild?.stats?.sch || 45)) * 0.42)))}% · 成則交回銀 +135 兩、子弟商才 +3、計謀 +2、親情 +8、聲望 +7；小虧收回 35 兩仍增商才 +2`, prob: Math.min(94, Math.max(42, Math.round(38 + ((teenOrAdultChild?.stats?.com || 45) + (teenOrAdultChild?.stats?.sch || 45)) * 0.42))), costSilver: 60, action: "evt_fm_fb_fund" },
          { title: "【不急動銀 · 手把手教他核價看貨與防詐門道】細心授藝穩步成長", meta: "100% 免費 · 子弟商才 +2、文才 +1、親情 +7 · 後宅和睦 +6", prob: 100, action: "evt_fm_fb_coach" },
          { title: "【先命其清點家內用度開支習熟帳理】穩健理財節流生銀", meta: "100% 免費 · 節流省銀 +40 兩 · 子弟計謀 +2 · 定力 +6", prob: 100, action: "evt_fm_fb_cautious" }
        ]
      },
      {
        id: "evt_fam_spouse_midautumn_duet", category: "romance", tone: "blessing",
        reqCond: () => !!spouseEventTarget,
        targetNpcId: spouseEventTarget ? spouseEventTarget.id : null,
        title: "花前合奏 · 枕邊人月下邀共譜清音",
        cg: CG_BANNERS.garden_banquet,
        desc: `明月如水，${spouseEventTarget && spouseEventTarget.isSpouse ? "正室" : "側君"}「${spouseEventTarget ? spouseEventTarget.name : "伴侶"}」已在廊畔擺好七弦古琴與湘妃竹笛，見你步來眼底綻開清柔笑意，遞上玉笛邀你同譜一曲，讓喧囂塵世都融化在月色清音之間。`,
        choices: [
          { title: `【執笛應和與「${spouseEventTarget ? spouseEventTarget.name : "伴侶"}」合奏清音】琴瑟和鳴情深意長`, meta: "100% 免費 · 藝才 +2 · 伴侶友誼 +8、愛戀 +8、默契 +8 · 和睦 +7 · 心情 +8", prob: 100, action: "evt_fm_md_duet" },
          { title: "【擱下琴笛擁人入懷 · 攜手步入錦帳共度柔情春宵】展開完整三千字深情歡好", meta: "100% 免費 · 觸發完整三千字溫存劇情 · 伴侶友誼 +7、愛戀 +9、默契 +8", prob: 100, action: "evt_fm_md_passion" },
          { title: "【倚聲填詞成曲贈予枕邊人珍藏】風雅詞章流傳內外", meta: "100% 免費 · 文才 +2、藝才 +1 · 清譽 +6 · 伴侶友誼 +7、愛戀 +7 · 和睦 +7", prob: 100, action: "evt_fm_md_song" }
        ]
      },
      {
        id: "evt_fam_retainer_rival_poach", category: "hol", tone: "tradeoff",
        reqCond: () => !!anyRetainer,
        targetNpcId: anyRetainer ? anyRetainer.id : null,
        title: "重金挖角 · 他族密信厚祿誘府中門客",
        cg: CG_BANNERS.study,
        desc: `夜色沉沉，府中門客「${anyRetainer ? anyRetainer.name : "門客"}」手捧一封未拆火漆的密函前來稟報——原來城中敵對望族竟暗派牙客許以雙倍束脩欲高薪挖角！他將密函雙手奉於你案前，神色平靜卻正等著家主如何表態。`,
        choices: [
          { title: `【連信不拆直接投入炭盆焚毀 · 示以絕對信任】士為知己者死，令「${anyRetainer ? anyRetainer.name : "門客"}」徹底歸心`, meta: "100% 免費 · 門客友誼 +9、默契 +9 · 後宅和睦 +6 · 家族聲望 +7", prob: 100, action: "evt_fm_rp_trust" },
          { title: "【親賜 65 兩厚賞嘉勉忠義 · 彰顯主上寬厚】重金禮遇穩固幕府", meta: "耗銀 65 · 100% 門客友誼 +8、默契 +8 · 清譽 +6 · 心情 +6", prob: 100, costSilver: 65, action: "evt_fm_rp_bonus" },
          { title: "【將計就計命其虛與委蛇反賺敵族禮金】智戲對頭一箭雙鵰", meta: `勝算 ${witProb}% · 免費 · 成功反賺白銀 +120 兩、計謀 +2、聲望 +8、門客友誼 +8；敵覺未成仍得友誼 +5`, prob: witProb, action: "evt_fm_rp_double" }
        ]
      },
      {
        id: "evt_fam_cadet_aid_return", category: "hol", tone: "tradeoff",
        reqCond: () => !!activeCadetHouse,
        title: "別房馳信 · 同姓分房遭地痞商戰求援",
        cg: CG_BANNERS.clan_summit,
        desc: `外郡立戶的同姓別房「${activeCadetHouse ? activeCadetHouse.houseName : "別房"}」遣快騎馳書大宗：當地豪強嫉恨別房生意日興，聯手壓價搶奪糧源，別房懇請大宗暫借財力或聲望撐腰，事成後必奉厚利回饋宗祠！`,
        choices: [
          { title: "【果斷撥銀 70 兩馳援別房聯手反擊商戰】同氣連枝反敗為勝", meta: "耗銀 70 · 100% 捷報收回紅利 +135 兩（淨賺 +65）· 聲望 +8 · 和睦 +7 · 商才 +2", prob: 100, costSilver: 70, action: "evt_fm_ca_back" },
          { title: "【發去大宗印信公函威懾地方豪強】以門閥清望不戰屈人", meta: `勝算 ${witProb}% · 免費 · 成功聲望 +8、清譽 +7、計謀 +2；平緩僵局仍得聲望 +4`, prob: witProb, action: "evt_fm_ca_mediate" },
          { title: "【修書授以守拙穩客之策勉勵共克時艱】以靜制動細水長流", meta: "100% 免費 · 定力 +6 · 聲望 +5 · 後宅和睦 +6", prob: 100, action: "evt_fm_ca_bless" }
        ]
      },
      {
        id: "evt_life_tavern_heroic_stand", category: "chaos", tone: "tradeoff",
        reqCond: () => !!reunionNpc,
        targetNpcId: reunionNpc ? reunionNpc.id : null,
        title: "酒肆義舉 · 惡霸砸攤欺凌老翁",
        cg: CG_BANNERS.teahouse_salon,
        desc: `城中酒肆正值午間喧鬧，幾名橫行鄉里的潑皮忽闖入掀翻賣糖老翁貨攤、索要保護費，四座客商敢怒不敢言。鄰桌素聞雅名的「${reunionNpc ? reunionNpc.name : "名士"}」亦正凝眸看著你會如何處置！`,
        choices: [
          { title: "【拍案而起揮拳將惡霸轟出酒肆】快意除暴贏盡滿堂喝采", meta: `勝算 ${combatProb}% · 免費 · 成功武藝 +2、聲望 +8、清譽 +7、旁觀之「${reunionNpc ? reunionNpc.name : "名士"}」欽佩結交（友誼 +8）；微傷健康 -6 仍得清譽 +4`, prob: combatProb, action: "evt_lf_th_fight" },
          { title: "【朗聲援引大靖律令當眾叱退惡徒】以理服人震懾宵小", meta: `勝算 ${witProb}% · 免費 · 成功文才 +2、清譽 +8、聲望 +7、「${reunionNpc ? reunionNpc.name : "名士"}」友誼 +7；亦得清譽 +4`, prob: witProb, action: "evt_lf_th_wit" },
          { title: "【掏銀 35 兩補貼攤損並護送老翁歸家】仁厚解圍不惹是非", meta: "耗銀 35 · 100% 清譽 +7 · 和睦 +5 · 心情 +7 · 對方友誼 +6", prob: 100, costSilver: 35, action: "evt_lf_th_pay" }
        ]
      },
      {
        id: "evt_life_romance_plum_snow", category: "romance", tone: "blessing",
        reqCond: () => !!rainShelterTarget,
        targetNpcId: rainShelterTarget ? rainShelterTarget.id : null,
        title: "踏雪尋梅 · 寒山亭畔圍爐溫酒",
        cg: CG_BANNERS.spring,
        desc: `寒山梅林暗香浮動，你與心上人「${rainShelterTarget ? rainShelterTarget.name : "心上人"}」避入山畔暖亭圍爐煮酒。對方將微暖大氅輕輕披在你肩頭，指尖不經意擦過你頸側微溫肌膚，眸光在紅泥小火爐映照下柔得能化開滿山冰雪。`,
        choices: [
          { title: `【順勢靠進「${rainShelterTarget ? rainShelterTarget.name : "心上人"}」肩畔共飲暖酒細訴白首】紅爐溫存情深如海`, meta: "100% 免費 · 友誼 +8 · 愛戀 +8 · 默契 +8 · 情意 +7 · 心情 +8", prob: 100, action: "evt_lf_ps_warm" },
          { title: "【趁酒意微醺相擁步入暖舍湯池 · 共赴三千字旖旎良宵】雪夜熾情徹底交融", meta: "100% 免費 · 觸發完整三千字溫存劇情 · 友誼 +7 · 愛戀 +9 · 默契 +8", prob: 100, action: "evt_lf_ps_night" },
          { title: "【攤開素箋為紅梅下的他親繪一幅丹青小像】風雅留影歲歲珍藏", meta: "100% 免費 · 藝才 +2 · 魅力 +1 · 友誼 +7 · 愛戀 +7 · 清譽 +5", prob: 100, action: "evt_lf_ps_paint" }
        ]
      },
      {
        id: "evt_life_court_night_counsel", category: "hol", tone: "tradeoff",
        reqCond: () => (effOff >= 1 || socialTier >= 2) && !!officialPeerNpc,
        targetNpcId: officialPeerNpc ? officialPeerNpc.id : null,
        title: "深夜密談 · 朝堂同僚登門求教治策",
        cg: CG_BANNERS.other_official,
        desc: `夜靜更深，素車簡從的朝野名流「${officialPeerNpc ? officialPeerNpc.name : "同僚"}」秘密登門求見——明日朝會將議州郡賦稅與賑災僵局，兩派爭執不下，對方深服你見識過人，特連夜攜卷軸請教破局之道！`,
        choices: [
          { title: "【連夜合撰均賦恤民實策 · 助其於朝議力挽狂瀾】以清正實政揚名朝野", meta: `勝算 ${witProb}% · 免費 · 成功文才 +2、政績 +7、清譽 +8、聲望 +7、對方友誼 +8；未採亦得文才 +1、友誼 +5`, prob: witProb, action: "evt_lf_nc_reform" },
          { title: "【順勢結為朝堂互保盟友並收下潤筆謝儀】政脈與財源雙收", meta: "100% 免費 · 權勢 +7 · 政績 +6 · 謝銀 +100 兩 · 對方友誼 +8、默契 +7", prob: 100, action: "evt_lf_nc_alliance" },
          { title: "【不偏不倚點出折衷良方 · 持正守中不涉黨爭】明哲保身消解猜忌", meta: "100% 免費 · 定力 +7 · 清譽 +6 · 朝廷忌憚 -6 · 對方友誼 +6", prob: 100, action: "evt_lf_nc_neutral" }
        ]
      },
      // ==================== PHASE 126: 8 NEW PROTAGONIST & FAMILY MEMBER EVENTS ====================
      {
        id: "evt_fam_child_martial_spar", category: "hol", tone: "blessing",
        reqCond: () => !!contestChild && !!martialPeerNpc,
        targetChildId: contestChild ? contestChild.id : null,
        targetNpcId: martialPeerNpc ? martialPeerNpc.id : null,
        title: "校場比武 · 子嗣與名門少俠公開切磋",
        cg: CG_BANNERS.hunting_ground,
        desc: `郡城演武校場旌旗獵獵，武道名家「${martialPeerNpc ? martialPeerNpc.name : "武師"}」見第 ${contestChild ? contestChild.generation : 2} 代子嗣「${contestChild ? contestChild.name : "子嗣"}」步法沉穩、目光炯炯，興起切磋之意，微笑抱拳邀其登臺以木劍比試十合！`,
        choices: [
          { title: `【勉勵「${contestChild ? contestChild.name : "子嗣"}」登臺全力應戰一顯家風】以武會友淬鍊鋒芒`, meta: `勝算 ${Math.min(92, Math.max(40, Math.round(35 + ((contestChild?.stats?.mar || 45) + (contestChild?.stats?.sch || 45)) * 0.42)))}% · 免費 · 成則子弟武藝 +2、親情 +7、聲望 +7、對方友誼 +7；惜敗仍長武藝 +1、定力 +4`, prob: Math.min(92, Math.max(40, Math.round(35 + ((contestChild?.stats?.mar || 45) + (contestChild?.stats?.sch || 45)) * 0.42))), action: "evt_fm_ms_spar" },
          { title: "【在臺下沉聲點破招架虛實 · 教其見招拆招】實戰講解兼修兵謀", meta: "100% 免費 · 子弟武藝 +1、計謀 +2、親情 +7 · 清譽 +5", prob: 100, action: "evt_fm_ms_guide" },
          { title: "【切磋後設席 45 兩款待武師與校場諸君】豪爽結交廣植武林人脈", meta: "耗銀 45 · 100% 子弟魅力 +2、親情 +6 · 對方友誼 +8 · 聲望 +6 · 和睦 +5", prob: 100, costSilver: 45, action: "evt_fm_ms_feast" }
        ]
      },
      {
        id: "evt_fam_child_poetry_fame", category: "hol", tone: "blessing",
        reqCond: () => !!teenOrAdultChild,
        targetChildId: teenOrAdultChild ? teenOrAdultChild.id : null,
        title: "詩名傳巷 · 子嗣詞賦驚艷郡城文社",
        cg: CG_BANNERS.academy_courtyard,
        desc: `第 ${teenOrAdultChild ? teenOrAdultChild.generation : 2} 代子嗣「${teenOrAdultChild ? teenOrAdultChild.name : "子嗣"}」近日於郡城詩社即席賦就一首詠史七律，清峻流暢、一時傳抄坊間，書肆掌櫃更登門詢問家主可願出資雕版印行其少年詩卷！`,
        choices: [
          { title: `【慨撥 50 兩為「${teenOrAdultChild ? teenOrAdultChild.name : "子嗣"}」雕版印行少年詩集】文脈流芳打響清門名號`, meta: "耗銀 50 · 100% 子弟文才 +2、藝才 +2、親情 +8 · 聲望 +7 · 清譽 +6", prob: 100, costSilver: 50, action: "evt_fm_pf_print" },
          { title: "【溫言誡其戒驕戒躁 · 趁勝深研經史根基】厚積薄發不慕浮名", meta: "100% 免費 · 子弟文才 +2、計謀 +1、親情 +6 · 定力 +6 · 清譽 +6", prob: 100, action: "evt_fm_pf_humble" },
          { title: "【親自攜其再赴文社與諸儒當眾應和論詩】父子雙璧驚艷四座", meta: `勝算 ${witProb}% · 免費 · 成則子弟文才 +3、魅力 +1、聲望 +8；未佔盡風頭仍得文才 +1、親情 +4`, prob: witProb, action: "evt_fm_pf_salon" }
        ]
      },
      {
        id: "evt_fam_spouse_rain_bath", category: "romance", tone: "blessing",
        reqCond: () => !!spouseEventTarget && ((state.mansion.warm_spring || 0) >= 1 || socialTier >= 1),
        targetNpcId: spouseEventTarget ? spouseEventTarget.id : null,
        title: "暖泉夜話 · 枕邊人備妥花瓣湯池候君歸",
        cg: CG_BANNERS.spring,
        desc: `細雨敲窗，你忙完一日族務歸府，只見${spouseEventTarget && spouseEventTarget.isSpouse ? "正室" : "側君"}「${spouseEventTarget ? spouseEventTarget.name : "伴侶"}」早已在暖閣湯池備下溫熱藥泉與新摘梅瓣，燭光映得水霧氤氳，他笑著上前替你解下微濕外袍，輕聲喚你共浴解乏。`,
        choices: [
          { title: `【攜手步入溫湯讓「${spouseEventTarget ? spouseEventTarget.name : "伴侶"}」細細按摩肩頸】溫馨解乏情意更濃`, meta: "100% 免費 · 健康 +6 · 體力 +7 · 心情 +8 · 和睦 +7 · 伴侶友誼 +7、愛戀 +7、默契 +7", prob: 100, action: "evt_fm_rb_soak" },
          { title: "【反手將人攬入懷中 · 於水霧氤氳間共赴三千字纏綿春宵】湯泉交融盡釋深情", meta: "100% 免費 · 觸發完整三千字湯泉溫存劇情 · 伴侶友誼 +7、愛戀 +9、默契 +8", prob: 100, action: "evt_fm_rb_passion" },
          { title: "【圍爐共飲紅棗薑茶 · 細商來季後宅與子嗣安排】歲月靜好相濡以沫", meta: "100% 免費 · 健康 +7 · 定力 +5 · 和睦 +7 · 伴侶友誼 +7、愛戀 +6", prob: 100, action: "evt_fm_rb_tea" }
        ]
      },
      {
        id: "evt_fam_retainer_scheme_save", category: "hol", tone: "tradeoff",
        reqCond: () => !!anyRetainer,
        targetNpcId: anyRetainer ? anyRetainer.id : null,
        title: "幕僚破局 · 門客夜查暗帳識破官商連環套",
        cg: CG_BANNERS.study,
        desc: `三更燈下，府中門客「${anyRetainer ? anyRetainer.name : "門客"}」急步呈上一本紅筆批註的對帳冊——原來鄰郡豪商勾結狡吏設下虛契連環套，差點便令${state.clanName}白白吃下巨額暗虧！幸虧他提前徹夜核清印鑑破綻，此刻正請示家主如何反制。`,
        choices: [
          { title: `【與「${anyRetainer ? anyRetainer.name : "門客"}」合設反手扣押契據之局反敲一筆】以彼之道還施彼身`, meta: `勝算 ${witProb}% · 免費 · 成則反賺違約銀 +115 兩、計謀 +2、聲望 +7、門客友誼 +8、默契 +8；敵警覺撤退仍得計謀 +1、友誼 +5`, prob: witProb, action: "evt_fm_rs_counter" },
          { title: "【果斷止損並親賜 50 兩嘉獎門客徹夜盡忠】穩守根本收盡幕府人心", meta: "耗銀 50 · 100% 定力 +6 · 清譽 +6 · 門客友誼 +9、默契 +8", prob: 100, costSilver: 50, action: "evt_fm_rs_reward" },
          { title: "【將偽契實證整卷呈交州府按察司公辦】借律法立清名震懾宵小", meta: "100% 免費 · 清譽 +7 · 朝廷忌憚 -6 · 門客友誼 +6 · 聲望／政績 +6", prob: 100, action: "evt_fm_rs_report" }
        ]
      },
      {
        id: "evt_fam_elder_clan_recipe", category: "hol", tone: "blessing",
        reqCond: () => !!activeRetiredElder || (state.mansion.ancestral_hall || 0) >= 1,
        title: "祖傳秘方 · 家族舊匣重現前代養生古卷",
        cg: CG_BANNERS.apothecary_hall,
        desc: `${activeRetiredElder ? `致仕元老「${activeRetiredElder.name}」` : "宗祠老僕"}整理先代書箱時，從紫檀夾層尋出一卷保存完好的前朝養生調氣古方與先人親筆醫案，字跡端秀、配伍溫潤，正是歷代世家用以固本培元之珍藏！`,
        choices: [
          { title: "【撥銀 55 兩按古方採藥熬製養生膏分贈闔府】全族康健其樂融融", meta: "耗銀 55 · 100% 健康 +7 · 和睦 +7 · 心情 +7 · 全體在府伴侶與子嗣親情好感 +5 · 聲望 +5", prob: 100, costSilver: 55, action: "evt_fm_ec_brew" },
          { title: "【將簡化平安茶方免費抄贈城中濟世藥堂施惠百姓】仁心傳世清名大振", meta: "100% 免費 · 清譽 +8 · 聲望 +7 · 心情 +6 · 文才 +1", prob: 100, action: "evt_fm_ec_charity" },
          { title: "【精校古卷裝裱入家族書閣供子弟研習家學】文脈相傳惠及後世", meta: "100% 免費 · 定力 +6 · 文才 +2 · 全體在府子嗣文才 +1 · 和睦 +5", prob: 100, action: "evt_fm_ec_vault" }
        ]
      },
      {
        id: "evt_life_bridge_flood_rescue", category: "chaos", tone: "tradeoff",
        reqCond: () => !!reunionNpc,
        targetNpcId: reunionNpc ? reunionNpc.id : null,
        title: "洪峰斷橋 · 暴雨急流中驚現翻覆渡船",
        cg: CG_BANNERS.chaos,
        desc: `連日豪雨引發山洪暴漲，渡口木橋忽被濁浪沖垮，一艘載著商客與孩童的渡船在急流中劇烈傾覆！岸畔恰好停駐避雨的「${reunionNpc ? reunionNpc.name : "名士"}」焦急萬分卻人手不足，眾人正齊齊望向神色鎮定的你。`,
        choices: [
          { title: "【綁繩躍入急流力挽船舷救人上岸】捨生忘死彰顯俠骨仁風", meta: `勝算 ${combatProb}% · 免費 · 成則武藝 +2、聲望 +8、清譽 +8、與「${reunionNpc ? reunionNpc.name : "名士"}」結交（友誼 +8）；逆浪擦傷健康 -6 仍得清譽 +5`, prob: combatProb, action: "evt_lf_bf_dive" },
          { title: "【高聲調度岸邊民夫結繩搭木架起救生索道】沉著指揮兵不血刃救全船", meta: `勝算 ${witProb}% · 免費 · 成則計謀 +2、清譽 +7、聲望 +7、「${reunionNpc ? reunionNpc.name : "名士"}」友誼 +7；亦得清譽 +4、心情 +3`, prob: witProb, action: "evt_lf_bf_rope" },
          { title: "【慨出 45 兩包下岸邊客棧煮薑湯安置受災渡客】厚德濟困感人肺腑", meta: "耗銀 45 · 100% 清譽 +7 · 聲望 +6 · 和睦 +5 · 心情 +6 · 對方友誼 +6", prob: 100, costSilver: 45, action: "evt_lf_bf_fund" }
        ]
      },
      {
        id: "evt_life_romance_moon_boat", category: "romance", tone: "blessing",
        reqCond: () => !!rainShelterTarget,
        targetNpcId: rainShelterTarget ? rainShelterTarget.id : null,
        title: "畫舫聽雨 · 心上人泛舟湖心對月共酌",
        cg: CG_BANNERS.festival_lantern,
        desc: `晚風輕拂碧波，心上人「${rainShelterTarget ? rainShelterTarget.name : "心上人"}」悄然包下一葉精緻畫舫邀你夜遊湖心。舫內珠簾半捲、溫酒飄香，萬點燈火倒映水面搖曳生輝，他舉杯相邀時眼底藏著幾乎要滿溢而出的深情。`,
        choices: [
          { title: `【並肩倚坐畫舫船頭共飲花雕細數燈影】良辰美景情愫愈深`, meta: "100% 免費 · 友誼 +8 · 愛戀 +8 · 默契 +7 · 情意 +7 · 心情 +8", prob: 100, action: "evt_lf_mb_lean" },
          { title: "【放下珠簾擁入舫內錦榻 · 共赴三千字碧波春宵】搖曳舟影中徹底交融", meta: "100% 免費 · 觸發完整三千字溫存劇情 · 友誼 +7 · 愛戀 +9 · 默契 +8", prob: 100, action: "evt_lf_mb_night" },
          { title: "【取湘妃竹笛臨湖吹奏一曲贈予心上人】清音渡水傳為風雅佳話", meta: "100% 免費 · 藝才 +2 · 魅力 +1 · 清譽 +5 · 友誼 +7 · 愛戀 +7 · 心情 +7", prob: 100, action: "evt_lf_mb_flute" }
        ]
      },
      {
        id: "evt_life_merchant_silk_guild", category: "hol", tone: "tradeoff",
        reqCond: () => (state.shops && state.shops.length > 0) || (p.stats.com || 0) >= 55,
        title: "絲會爭標 · 江南大商幫邀競標秋貢錦緞單",
        cg: CG_BANNERS.market,
        desc: `秋高氣爽，江南絲綢總會傳出重磅商機——一批直供洛京貴閥的頭等秋貢織錦公開招標承運，到場皆是精明老到的行商巨賈。席間眾商正暗自角力估價，你望著手中樣緞紋理，心中已開始盤算最穩妥的進退之策。`,
        choices: [
          { title: "【押銀 75 兩精算絲價放手競標頭等貢單】敢賭敢贏奪取豐厚差價", meta: `耗銀 75 · 勝算 ${Math.min(92, Math.max(40, Math.round(32 + (p.stats.com || 45) * 0.55 + (p.stats.sch || 45) * 0.16)))}% · 成則實收 +165 兩（淨賺 +90）、商才 +2、聲望 +7；微挫收回 45 兩仍得商才 +1`, prob: Math.min(92, Math.max(40, Math.round(32 + (p.stats.com || 45) * 0.55 + (p.stats.sch || 45) * 0.16))), costSilver: 75, action: "evt_lf_sg_bid" },
          { title: "【邀友好世家商幫聯手拆份承接穩賺佣利】分攤風險兼拓商盟情誼", meta: "100% 免費 · 淨賺 +55 兩 · 商才 +1 · 聲望 +6 · 隨機友好世家關係 +5", prob: 100, action: "evt_lf_sg_partner" },
          { title: "【不急競價，細察各坊織機染藝與報價門道】厚植本領以待來年", meta: "100% 免費 · 商才 +2 · 藝才 +1 · 定力 +5 · 清譽 +4", prob: 100, action: "evt_lf_sg_inspect" }
        ]
      }
    ];

    const rawPool = categoryFilter === "market"
      ? marketEvents
      : (categoryFilter === "chaos"
        ? [...chaosEvents, ...lifeDramaEvents.filter(e => e.category === "chaos")]
        : (categoryFilter === "hol"
          ? [...holEvents, ...lifeDramaEvents.filter(e => e.category === "hol")]
          : (categoryFilter === "romance"
            ? [...romanceEvents, ...lifeDramaEvents.filter(e => e.category === "romance")]
            : [...chaosEvents, ...marketEvents, ...holEvents, ...romanceEvents, ...lifeDramaEvents])));

    // Filter out events whose clan-stage preconditions are not yet met
    const isVeryEarlyPenniless = state.date.year === 1 && state.date.month <= 3 && state.resources.silver < 80 && state.shops.length === 0 && state.farms.length === 0;
    let eligible = rawPool.filter(e => {
      if (e.reqCond && !e.reqCond()) return false;
      if (isVeryEarlyPenniless && (e.category === "hol" || e.category === "romance") && e.tone === "crisis") return false;
      return true;
    });
    if (!eligible.length) eligible = rawPool.filter(e => !e.reqCond || e.reqCond());
    if (!eligible.length) eligible = chaosEvents.filter(e => !e.reqCond || e.reqCond());

    const recent = Array.isArray(state.recentEvents) ? state.recentEvents : [];
    const fresh = eligible.filter(e => !recent.includes(e.id));
    const candidates = fresh.length ? fresh : eligible;

    // Dynamic Equilibrium Director (fortuneMeter + max-2 streak guard)
    const meter = typeof state.fortuneMeter === "number" ? state.fortuneMeter : 0;
    const streak = state.eventStreak || { tone: null, count: 0 };

    let allowedTones = ["blessing", "tradeoff", "crisis"];
    if (streak.tone === "crisis" && streak.count >= 2) {
      // Never allow 3 consecutive crises -> guarantee comeback relief
      allowedTones = ["blessing", "tradeoff"];
    } else if (streak.tone === "blessing" && streak.count >= 2) {
      // Never allow 3 consecutive pure blessings -> enforce realistic headwinds
      allowedTones = ["crisis", "tradeoff"];
    }

    // Tone weights shift dynamically toward equilibrium based on fortuneMeter
    let weights;
    if (meter >= 25) weights = { crisis: 52, tradeoff: 33, blessing: 15 };
    else if (meter <= -25) weights = { blessing: 55, tradeoff: 32, crisis: 13 };
    else weights = { blessing: 34, tradeoff: 36, crisis: 30 };

    // Keep only tones that actually exist in candidates & allowedTones
    const availableTones = allowedTones.filter(t => candidates.some(e => e.tone === t));
    let targetTone = null;
    if (availableTones.length) {
      const totalW = availableTones.reduce((s, t) => s + (weights[t] || 30), 0);
      let roll = Math.random() * totalW;
      for (const t of availableTones) {
        roll -= (weights[t] || 30);
        if (roll <= 0) { targetTone = t; break; }
      }
      if (!targetTone) targetTone = availableTones[0];
    }

    const tonePool = targetTone ? candidates.filter(e => e.tone === targetTone) : candidates;
    // Check if an eligible met NPC has reached a new unseen Romance Stage (20 / 45 / 70 / 90)
    if (!categoryFilter && typeof GameEngine !== "undefined" && GameEngine.getRomanceStage && Math.random() < 0.35) {
      const romStageCands = (state.npcs || []).filter(n => {
        if (!n.alive || !n.met || n.abductedByNpcId || (n.imprisonedMonths || 0) > 0 || isBloodFeud(n) || n.marriedToChildId || n.isPriorGenElder || n.relation === "先代長輩" || isBioKin(p, n)) return false;
        if (!(n.isSpouse || n.isSideConsort || n.isRetainer || n.isSwornBrother) && GameEngine.canAccessNpcStratum && !GameEngine.canAccessNpcStratum(n, state).allowed) return false;
        if (pureLockedGlobal && !n.isSpouse) return false;
        const rs = GameEngine.getRomanceStage(n);
        return !!(rs && !rs.isHostileBandit && rs.nextEventStage);
      });
      if (romStageCands.length) {
        const chosenRomNpc = pick(romStageCands);
        const rs = GameEngine.getRomanceStage(chosenRomNpc);
        const stageEv = generateRomanceStageEvent(state, chosenRomNpc, rs.nextEventStage.stage, rs.archetype.id);
        if (stageEv) {
          if (!Array.isArray(state.recentEvents)) state.recentEvents = [];
          state.recentEvents.push(stageEv.id);
          if (state.recentEvents.length > 16) state.recentEvents.shift();
          return stageEv;
        }
      }
    }
    // Check if an eligible met NPC has reached a new unseen Friendship Stage (20 / 45 / 70 / 90)
    if (!categoryFilter && typeof GameEngine !== "undefined" && GameEngine.getFriendshipStage && Math.random() < 0.32) {
      const frdStageCands = (state.npcs || []).filter(n => {
        if (!n.alive || !n.met || n.abductedByNpcId || (n.imprisonedMonths || 0) > 0 || isBloodFeud(n) || n.marriedToChildId || n.isPriorGenElder || n.relation === "先代長輩" || isBioKin(p, n)) return false;
        if (!(n.isSpouse || n.isSideConsort || n.isRetainer || n.isSwornBrother) && GameEngine.canAccessNpcStratum && !GameEngine.canAccessNpcStratum(n, state).allowed) return false;
        if (n.clanId === "clan_bandit" && !(state.revenge && state.revenge.resolved) && (n.affinity || 0) < 85) return false;
        const fs = GameEngine.getFriendshipStage(n);
        return !!(fs && !fs.isTaboo && !fs.isHostileBandit && fs.nextEventStage);
      });
      if (frdStageCands.length) {
        const chosenFrdNpc = pick(frdStageCands);
        const fs = GameEngine.getFriendshipStage(chosenFrdNpc);
        const fStageEv = generateFriendshipStageEvent(state, chosenFrdNpc, fs.nextEventStage.stage, fs.archetype.id);
        if (fStageEv) {
          if (!Array.isArray(state.recentEvents)) state.recentEvents = [];
          state.recentEvents.push(fStageEv.id);
          if (state.recentEvents.length > 16) state.recentEvents.shift();
          return fStageEv;
        }
      }
    }
    const chosen = pick(tonePool.length ? tonePool : candidates);

    // Record recent history and streak tracking
    if (!Array.isArray(state.recentEvents)) state.recentEvents = [];
    state.recentEvents.push(chosen.id);
    if (state.recentEvents.length > 16) state.recentEvents.shift();

    if (!state.eventStreak) state.eventStreak = { tone: null, count: 0 };
    if (state.eventStreak.tone === chosen.tone) state.eventStreak.count += 1;
    else { state.eventStreak.tone = chosen.tone; state.eventStreak.count = 1; }

    return chosen;
  }

  // 12 realistic chaotic-era workplace random events tied to the 8 zero-silver gigs
  function generateWorkEvent(state, gigId) {
    const p = state.player;
    const pref = state.prefectures.find(pr => pr.id === state.currentPrefId) || state.prefectures[1];
    const prefName = pref ? pref.name : "郡城";
    const era = (typeof GameEngine !== "undefined" && GameEngine.getDynastyEra) ? GameEngine.getDynastyEra(state) : { name: "亂世" };
    const canMeetWorkNpc = n => (typeof GameEngine !== "undefined" && GameEngine.canAccessNpcStratum) ? GameEngine.canAccessNpcStratum(n, state).allowed : true;
    const isWorkBioKin = n => (typeof GameEngine !== "undefined" && GameEngine.isPlayerBioKin) ? GameEngine.isPlayerBioKin(n, state) : false;
    const isWorkBloodFeud = n => !!(n && n.relation === "血仇宿敵" && (n.affinity || 0) < 20);
    const baseWorkPool = (state.npcs || []).filter(n => n.alive && !n.abductedByNpcId && !(n.imprisonedMonths > 0) && !isWorkBloodFeud(n) && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩" && !isWorkBioKin(n) && canMeetWorkNpc(n));
    const culturedWorkPool = baseWorkPool.filter(n => ["occ_noble", "occ_official", "occ_storyteller", "occ_pawnbroker", "occ_healer", "occ_courtesan", "occ_graincloth"].includes(n.occId));
    const scholarPool = culturedWorkPool.length ? culturedWorkPool : baseWorkPool;
    const patronNpc = scholarPool.length ? pick(scholarPool) : null;
    const patronName = patronNpc ? patronNpc.name : "雅士公子";
    const litArtProb = Math.min(92, Math.max(25, Math.round(36 + (p.stats.lit + p.stats.art) * 0.36)));
    const schProb = Math.min(92, Math.max(28, Math.round(38 + p.stats.sch * 0.55)));
    const marSchProb = Math.min(92, Math.max(25, Math.round(34 + (p.stats.mar + p.stats.sch) * 0.36)));
    const comChaProb = Math.min(92, Math.max(25, Math.round(34 + (p.stats.com + p.stats.cha) * 0.36)));
    const schComProb = Math.min(92, Math.max(25, Math.round(36 + (p.stats.sch + p.stats.com) * 0.36)));
    const schChaProb = Math.min(92, Math.max(25, Math.round(36 + (p.stats.sch + p.stats.cha) * 0.36)));
    const litProb = Math.min(92, Math.max(28, Math.round(38 + p.stats.lit * 0.55)));
    const artChaProb = Math.min(92, Math.max(25, Math.round(35 + (p.stats.art + p.stats.cha) * 0.36)));
    const comProb = Math.min(92, Math.max(28, Math.round(36 + p.stats.com * 0.58)));

    const workEvents = [
      {
        id: "evt_work_scribe_ink", category: "work", gigId: "gig_scribe", tone: "tradeoff",
        title: "翰墨書肆 · 墨漬誤卷風波",
        cg: CG_BANNERS.study,
        desc: `你在${prefName}翰墨書肆伏案謄抄前朝孤本，臨近收尾時一名跑進門買字帖的頑童誤撞案角，硯台傾覆，一大片濃墨正巧潑在末頁紙邊！掌櫃聞聲皺眉走來，這卷書乃是城中士紳預訂之物。`,
        choices: [
          { title: "【自掏碎銀買宣紙重抄賠禮】寧可貼補紙墨錢，也要保住清流字攤信譽", meta: "100% · 花費 5 兩 · 清譽 +4、文才 +1、聲望 +5", costSilver: 5, prob: 100, action: "evt_work_sc_repay" },
          { title: "【就墨跡補繪寒梅一枝化瑕為瑜】以書畫筆意巧改墨漬成卷尾清供", meta: `${litArtProb}%（文藝檢定）· 成則獲貴客另賞 +10 兩與藝才 +2；敗則掌櫃扣銀 -4 兩`, prob: litArtProb, action: "evt_work_sc_paint" },
          { title: "【據理分說請掌櫃共擔紙費】指出童子闖肆非己之過，不肯獨吞虧空", meta: `${schProb}%（計謀檢定）· 成則免賠並獲補貼 +3 兩；敗則掌櫃不悅扣工錢 -3 兩`, prob: schProb, action: "evt_work_sc_argue" }
        ]
      },
      {
        id: "evt_work_scribe_patron", category: "work", gigId: "gig_scribe", tone: "blessing",
        title: "翰墨書肆 · 寒門雅客賞字",
        cg: CG_BANNERS.teahouse_salon,
        desc: `抄經歇腕之際，路過書肆的「${patronName}」停步案前，見你一筆楷書清勁挺拔、抬眸時異瞳流光更添風華，不禁擊節讚嘆，當場取出素面摺扇欲請你題詩留墨並出銀致謝。`,
        choices: [
          { title: `【揮毫題扇與「${patronName}」結交】借翰墨因緣結識城中雅士`, meta: `100% · 潤筆賞銀 +8 兩、文才 +1、聲望 +6、結識${patronName}(好感 +7)`, prob: 100, action: "evt_work_sp_gift", targetNpcId: patronNpc ? patronNpc.id : null },
          { title: "【婉謝逾格厚賞 · 僅收書肆常例】不卑不亢守住寒門士子風骨", meta: `100% · 實收常例 +4 兩、清譽 +5、定力 +3、${patronName}好感 +7`, prob: 100, action: "evt_work_sp_humble", targetNpcId: patronNpc ? patronNpc.id : null },
          { title: "【藉題字閒談探聽城中秘聞】順口問起近日藩鎮動向與舊案傳言", meta: `100% · 潤筆 +3 兩、計謀 +1${state.revenge?.resolved ? "、聲望 +6" : "，機率獲市井線索 +1（否則聲望 +6）"}`, prob: 100, action: "evt_work_sp_ask" }
        ]
      },
      {
        id: "evt_work_dock_bully", category: "work", gigId: "gig_dock", tone: "crisis",
        title: "漕運碼頭 · 腳行把頭剋扣工錢",
        cg: CG_BANNERS.canal_caravan,
        desc: `${era.name}流民漸多，漕運碼頭的腳行把頭見你面生單薄，竟在過秤結帳時暗移秤砣，硬稱你少扛了四袋稻米，企圖剋扣近半腳錢與粗糧，身旁幾名壯漢更斜眼瞪視。`,
        choices: [
          { title: "【亂世孤身暫忍一時】少領殘薪免起血光，把屈辱記在心底", meta: "100% · 遭剋扣 -4 兩、心情 -8，但免受傷且定力 +4", prob: 100, action: "evt_work_db_endure" },
          { title: "【當眾掰正鐵秤據理力爭】冷聲揭穿秤星貓膩，亮出世家筋骨震懾把頭", meta: `${marSchProb}%（武計檢定）· 成則追回銀 +8 兩與粗糧 +2 擔、聲望 +8；敗則推搡受傷`, prob: marSchProb, action: "evt_work_db_stand" },
          { title: "【暗中招呼同工苦力齊聲停卸】聯合十餘名腳夫逼糧行東家出面主持公道", meta: `${comChaProb}%（商魅檢定）· 成則補發 +6 兩、清譽 +4、商才 +1；敗則遭把頭擠兌失銀 -2 兩`, prob: comChaProb, action: "evt_work_db_rally" }
        ]
      },
      {
        id: "evt_work_dock_rain", category: "work", gigId: "gig_dock", tone: "tradeoff",
        title: "漕運碼頭 · 驟雨搶搬官糧",
        cg: CG_BANNERS.canal_caravan,
        desc: `午後天色驟暗、傾盆急雨砸向${prefName}漕運棧橋，岸邊百餘袋待入倉的糧包眼看要被雨水泡壞！糧行掌櫃焦頭爛額，在雨幕中大喊凡肯加把勁搶扛者皆有額外散銀與濕米相酬。`,
        choices: [
          { title: "【冒雨咬牙多扛三趟搶救糧袋】拚著濕寒風邪換點血汗加賞", meta: "100% · 體力 -8、健康 -4 · 額外得賞銀 +9 兩、粗糧 +3 擔、武藝 +1", prob: 100, action: "evt_work_dr_rush" },
          { title: "【急智組織油布竹篙搭起避雨棚】先護糧垛再分批移倉，省力免損貨", meta: `${schComProb}%（計商檢定）· 成則無傷獲賞 +7 兩、粗糧 +2 擔、計謀 +1；敗則滑倒微傷`, prob: schComProb, action: "evt_work_dr_tarp" },
          { title: "【護完分內糧袋便避雨歇息】留得青山在不拚寒病，平穩保身", meta: "100% · 健康 +3、體力 +4（無額外賞錢）", prob: 100, action: "evt_work_dr_rest" }
        ]
      },
      {
        id: "evt_work_tavern_drunk", category: "work", gigId: "gig_tavern", tone: "crisis",
        title: "清風茶肆 · 醉客調戲異瞳跑堂",
        cg: CG_BANNERS.teahouse_salon,
        desc: `你端著溫茶穿行堂間，鄰桌幾名豪門惡奴喝得滿臉通紅，忽然瞥見你生得藍金異瞳、眉目傾城，竟伸手攔路輕佻拉扯你的袖角，哄笑著要你坐下斟酒作陪！`,
        choices: [
          { title: "【冷臉巧身閃避 · 借滾茶逼退】手腕一傾令滾水濺落對方衣擺，寸步不讓", meta: `${schChaProb}%（計魅檢定）· 成則保住體面獲茶客打賞 +7 兩、定力 +4；敗則打翻茶具賠 -5 兩`, prob: schChaProb, action: "evt_work_td_dodge" },
          { title: "【強壓慍色抽身周旋 · 暗記家徽】冷靜記下其主家紋飾與酒後狂言", meta: `100% · 艷名 +2、心情 -4 · 計謀 +1${state.revenge?.resolved ? "、聲望 +6" : "，機率獲市井線索 +1（否則聲望 +6）"}`, prob: 100, action: "evt_work_td_probe" },
          { title: "【摔壺正色請四座清流茶客評理】寧賠茶器錢也絕不容惡奴玷污清白", meta: "100% · 賠器費 4 兩 · 清譽 +4、定力 +4、護住元陽體面", costSilver: 4, prob: 100, action: "evt_work_td_scold" }
        ]
      },
      {
        id: "evt_work_tavern_rumor", category: "work", gigId: "gig_tavern", tone: "tradeoff",
        title: "清風茶肆 · 隔牆耳聽亂世密語",
        cg: CG_BANNERS.teahouse_salon,
        desc: `你提銅壺入雅間添炭時，忽聞屏風後兩名外鄉商賈壓低聲音密談，言語間提及下月某郡米鹽行市異動，更夾雜疑似${state.revenge?.resolved ? "藩鎮私鹽走私" : "黑風寨銷贓轉手"}的暗語。`,
        choices: [
          { title: "【佯作撥炭多留半盞茶細聽全貌】冒著怠工受責的風險記全底細", meta: `${schProb}%（計謀檢定）· 成則得茶資 +5 兩並${state.revenge?.resolved ? "商才 +2" : "機率獲市井線索 +1（否則商才 +2）"}；敗則掌櫃扣銀 -3 兩`, prob: schProb, action: "evt_work_tr_listen" },
          { title: "【點到即止記下商路風聲便退】不惹是非，暗中積累行市見識", meta: "100% · 商才 +1、順手多收茶資 +4 兩（零風險）", prob: 100, action: "evt_work_tr_note" },
          { title: "【把行市風聲轉告茶博士換茶錢】與市井消息靈通之輩互通有無", meta: "100% · 實收茶資賞銀 +6 兩、藝才 +1", prob: 100, action: "evt_work_tr_share" }
        ]
      },
      {
        id: "evt_work_apothecary_herb", category: "work", gigId: "gig_apothecary", tone: "crisis",
        title: "濟世藥堂 · 錯抓虎狼之藥驚魂",
        cg: CG_BANNERS.apothecary_hall,
        desc: `藥堂午後門庭若市，你替郎中校對藥包時眼尖一瞥，竟發現身旁忙昏頭的學徒把性烈有毒的生川烏當作熟地黃抓進了一帖安胎補劑裡，病家夥計馬上就要拎走！`,
        choices: [
          { title: "【當堂喝止並依方重配救人】人命關天絕不姑息，立保病家父子平安", meta: "100% · 郎中重謝 +9 兩、獲贈傷寒金瘡藥 1 份、清譽 +5、文才 +1", prob: 100, action: "evt_work_ah_stop" },
          { title: "【悄然調換藥材替同工遮掩】事後私下嚴叮對方勿再疏忽，留人一條生路", meta: "100% · 實得微賞 +4 兩、清譽 +3、健康 +3、和睦 +3", prob: 100, action: "evt_work_ah_quiet" },
          { title: "【救場後順勢請益君臣佐使藥理】借機向坐堂老郎中求教本草奧義", meta: `${litProb}%（文才檢定）· 成則健康 +6、文才 +2、獲贈紫蘇安胎飲 1 份；敗則耗體力 -5`, prob: litProb, action: "evt_work_ah_study" }
        ]
      },
      {
        id: "evt_work_pawn_fake", category: "work", gigId: "gig_pawn_clerk", tone: "tradeoff",
        title: "長街當鋪 · 殘玉典當爭執",
        cg: CG_BANNERS.market,
        desc: `一名衣衫單薄的寒門書生捧著半塊溫潤青玉前來典當，只為替家中臥病老父湊抓藥錢。你細手摩挲玉底，卻一眼識破玉身乃舊玉拼黏補胎，實價遠不如對方所盼。`,
        choices: [
          { title: "【依當鋪行規照實拆穿並壓價】替東家守住銀櫃不吃虧", meta: "100% · 掌櫃喜給分紅 +10 兩、商才 +2，唯見書生落淚略折清譽 -2", prob: 100, action: "evt_work_pf_strict" },
          { title: "【暗指書生另沽舊卷並自墊碎銀濟急】亂世同是落難人，能拉一把是一把", meta: "100% · 花費 4 兩 · 清譽 +6、聲望 +8、心情 +8、幸運 +1", costSilver: 4, prob: 100, action: "evt_work_pf_help" },
          { title: "【細辨殘玉雲紋套問舊門閥來歷】這枚玉紋竟似前朝失落望族信物", meta: `${schComProb}%（商計檢定）· 成則商才 +2、計謀 +1，並得${state.revenge?.resolved ? "藏寶圖殘片" : "機率市井線索或藏寶圖殘片"}；敗則商才 +1`, prob: schComProb, action: "evt_work_pf_trace" }
        ]
      },
      {
        id: "evt_work_escort_toll", category: "work", gigId: "gig_escort", tone: "tradeoff",
        title: "龍門鏢局 · 關卡兵丁勒索過路錢",
        cg: CG_BANNERS.war,
        desc: `押運貨車行至${prefName}郊外荒野關卡，幾名衣甲不整的藩鎮散兵斜橫長槍攔路，皮笑肉不笑地獅子大開口索要「驗關茶水錢」，鏢隊眾人手按刀柄一時劍拔弩張。`,
        choices: [
          { title: "【按江湖規矩遞上碎銀息事寧人】破財消災保鏢貨準時安抵", meta: "100% · 花費 6 兩 · 鏢頭感念周全另補 3 兩、計謀 +1、免受傷", costSilver: 6, prob: 100, action: "evt_work_et_bribe" },
          { title: "【亮出寒刃並報郡衙公幹名目喝退】以氣勢與兵法口令震懾散兵", meta: `${marSchProb}%（武計檢定）· 成則省銀獲鏢頭加賞 +12 兩、武藝 +2、聲望 +7；敗則起衝突受傷 -8`, prob: marSchProb, action: "evt_work_et_bluff" },
          { title: "【獻策趁夜改走荒嶺羊腸道繞關】避開勒索關卡但崎嶇山路極耗氣力", meta: "100% · 體力 -8 · 獲險路押鏢津貼 +8 兩、武藝 +1", prob: 100, action: "evt_work_et_detour" }
        ]
      },
      {
        id: "evt_work_music_patron", category: "work", gigId: "gig_music_hall", tone: "tradeoff",
        title: "松竹風月閣 · 貴客擲金求揭面紗",
        cg: CG_BANNERS.opera_playhouse,
        desc: `一曲清商琴音方歇，二樓雕花雅座裡一名氣派不凡的權貴「${patronName}」竟擲下一錠雪花銀在紅毯上，含笑點名要你摘下輕紗近前奉茶一盞，滿堂賓客霎時鴉雀無聲。`,
        choices: [
          { title: "【隔簾斂袖婉拒 · 守身立規】明言只售清音不侍杯酒，寸步不失體面", meta: "100% · 保住元陽清白 · 清譽 +4、定力 +5、獲清賞 +6 兩", prob: 100, action: "evt_work_mp_refuse" },
          { title: "【即席改彈古風清調暗寓風骨】以才藝與氣節折服雅座賓客", meta: `${artChaProb}%（藝魅檢定）· 成則賞銀 +14 兩、藝才 +2、結識${patronName}；敗則僅得薄酬 +2 兩`, prob: artChaProb, action: "evt_work_mp_song", targetNpcId: patronNpc ? patronNpc.id : null },
          { title: "【佯作失手撥斷絲弦順勢退場】借修弦之名靈巧脫身避開糾纏", meta: "100% · 補弦費 3 兩 · 平安脫身、定力 +3", costSilver: 3, prob: 100, action: "evt_work_mp_snap" }
        ]
      },
      {
        id: "evt_work_yamen_bribe", category: "work", gigId: "gig_yamen_clerk", tone: "tradeoff",
        title: "郡守衙門 · 胥吏暗遞潤筆改卷",
        cg: CG_BANNERS.official_county,
        desc: `夜燈下謄抄本郡秋稅魚鱗冊時，一旁的老書吏四顧無人，悄然往你袖口塞進一小錠碎銀，壓低嗓音示意你把城東富戶名下的十畝水田漏寫成荒坡。`,
        choices: [
          { title: "【凜然退回私銀 · 秉筆直書】寧可受老吏穿小鞋，也絕不舞文弄墨", meta: "100% · 清譽 +6、政績 +5、文才 +1（遭老吏挑刺減工錢 -3 兩）", prob: 100, action: "evt_work_yb_refuse" },
          { title: "【暗留塗改底冊密報佐貳上官】借此揭發衙中積弊博取上官賞識", meta: `${schProb}%（計謀檢定）· 成則賞銀 +12 兩、政績 +5、清譽 +8、聲望 +9；敗則反遭倒打一耙`, prob: schProb, action: "evt_work_yb_report" },
          { title: "【假作墨污拖延推託 · 圓滑退銀】既不改帳也不與老吏撕破臉", meta: "100% · 計謀 +1、穩領本分茶水銀 +4 兩", prob: 100, action: "evt_work_yb_smooth" }
        ]
      },
      {
        id: "evt_work_livelihood_price", category: "work", gigId: "all", tone: "crisis",
        title: "市井百業 · 亂世米貴工荒風波",
        cg: CG_BANNERS.tax_street,
        desc: `${era.name}戰火波及商道，${prefName}近月市集米價節節攀升，各家工坊東家藉口生意難做，欲將夥計工錢折減三成，眾做工者面露難色、怨聲漸起。`,
        choices: [
          { title: "【挺身折衷提議「以糧抵銀」】請東家按實發粗糧抵補工錢，先解溫飽之急", meta: "100% · 領得口糧 +4 擔、清譽 +4、聲望 +5", prob: 100, action: "evt_work_lp_grain" },
          { title: "【咬牙多熬半宿夜工換足額現銀】拿體力硬扛亂世生計", meta: "100% · 體力 -8、健康 -4、心情 -4 · 掙足現銀 +8 兩", prob: 100, action: "evt_work_lp_overtime" },
          { title: "【與熟識攤販湊資倒騰柴米微利】趁市價未穩靈活賺取些許差價", meta: `${comProb}%（商才檢定）· 成則商才 +2、淨利 +11 兩；敗則遇差役驅攤失銀 -3 兩`, prob: comProb, action: "evt_work_lp_trade" }
        ]
      }
    ];

    const matching = workEvents.filter(e => e.gigId === gigId || e.gigId === "all");
    const recent = Array.isArray(state.recentEvents) ? state.recentEvents : [];
    const freshSpecific = matching.filter(e => e.gigId === gigId && !recent.includes(e.id));
    const freshAny = matching.filter(e => !recent.includes(e.id));
    const pool = freshSpecific.length ? freshSpecific : (freshAny.length ? freshAny : matching);
    const chosen = pick(pool);

    if (!Array.isArray(state.recentEvents)) state.recentEvents = [];
    state.recentEvents.push(chosen.id);
    if (state.recentEvents.length > 16) state.recentEvents.shift();

    return chosen;
  }

  // 16 personality-differentiated Romance Milestone Events (4 Romance Stages x 4 Personality Archetypes = 48 choices)
  function generateRomanceStageEvent(state, npc, stageNum, archId) {
    if (!state || !npc) return null;
    const p = state.player;
    const pref = (state.prefectures || []).find(pr => pr.id === state.currentPrefId) || (state.prefectures || [])[0];
    const prefName = pref ? pref.name : "郡城";
    const nm = npc.name;
    const pers = npc.personality || "沉穩儒雅";
    const temp = npc.temperament || "溫文爾雅";
    const stageDef = ROMANCE_STAGES.find(s => s.stage === stageNum) || ROMANCE_STAGES[1];
    const archDef = PERSONALITY_ARCHETYPES[archId] || PERSONALITY_ARCHETYPES.gentle;
    const chaProb = Math.min(92, Math.max(38, Math.round(42 + (p.stats.cha + p.stats.art) * 0.34)));
    const witProb = Math.min(92, Math.max(38, Math.round(40 + (p.stats.lit + p.stats.sch) * 0.34)));
    const marProb = Math.min(92, Math.max(38, Math.round(40 + p.stats.mar * 0.52)));
    const romHasCommerce = (state.shops?.length || 0) > 0 || (state.farms?.length || 0) > 0 || (state.tradeContracts?.length || 0) > 0;
    const romHasHome = (state.mansion?.main_hall || 0) >= 1;
    const romHasGarden = (state.mansion?.garden || 0) >= 1;
    const romHasSpring = (state.mansion?.warm_spring || 0) >= 1;
    const romHasHall = (state.mansion?.ancestral_hall || 0) >= 1;
    const romHasGuards = (state.guards || 0) >= 1 || !!(typeof GameEngine !== "undefined" && GameEngine.resolveActiveBodyguard ? GameEngine.resolveActiveBodyguard() : state.bodyguard);

    const events = {
      // ==================== STAGE 1: Budding Affection (Romance 20-44) ====================
      s1_gentle: {
        id: "evt_rom_s1_gentle", category: "romance", tone: "blessing",
        title: `情竇初動 · ${nm}（${archDef.name}）墨跡藏詩`,
        cg: CG_BANNERS.study,
        desc: `暮春微雨輕敲窗欞，你與素來「${pers}」的${nm}同坐${romHasHome ? "書齋" : "茶室窗畔"}整理舊卷。你低頭${romHasCommerce ? "核對帳頁" : "翻閱書頁"}時，他溫熱的袖口忽地掠過肩頭替你拂去沾上的海棠殘瓣。待他起身續茶，你無意間瞥見硯台下壓著半張未署名的紅箋，工整小楷寫著詠嘆異瞳清光的半闋詞，墨色猶濕。回過神來，${nm}端茶轉身，望見你手中詞箋，向來從容的眉梢竟掠過一絲罕見的侷促與微紅。`,
        choices: [
          { title: "【提筆在詞尾續下兩句笑意相和】順著他的含蓄心意輕輕點破", meta: "100% · 愛戀 +7 · 友誼 +5 · 默契 +6 · 藝才 +1 · 心情 +8", prob: 100, action: "evt_rom_s1_g_a" },
          { title: "【溫言讚其字體清雅、將詞箋妥帖折入袖中】珍藏心意細水長流", meta: "100% · 愛戀 +8 · 友誼 +6 · 清譽 +3 · 情意 +8", prob: 100, action: "evt_rom_s1_g_b" },
          { title: "【佯作未見詩意、微笑接茶談論古籍】以克制試探他的深淺", meta: "100% · 愛戀 +5 · 友誼 +6 · 定力 +4 · 文才 +1", prob: 100, action: "evt_rom_s1_g_c" },
          ...(!npc.isSpouse && !npc.isSideConsort ? [{ title: "【溫言明志 · 止乎知交】坦承唯願結為純粹知音，轉為純友情路線", meta: "100% · 鎖定純友情路線 · 友誼 +8 · 定力 +4 · 日後不再累計愛戀", prob: 100, action: "evt_rom_s1_decline_friend" }] : [])
        ]
      },
      s1_bold: {
        id: "evt_rom_s1_bold", category: "romance", tone: "blessing",
        title: `情竇初動 · ${nm}（${archDef.name}）長街橫刃護短`,
        cg: CG_BANNERS.market,
        desc: `${prefName}長街燈市人潮摩肩接踵，幾個醉酒紈絝見你異瞳絕色竟攔路出言輕佻。未等你開口，素來「${pers}」的${nm}已大步跨來橫身擋在你前頭，冷眸如刃一聲低喝便震得那群無賴連滾帶爬逃散。轉回身時，方才滿身殺伐氣的他卻忽地耳根發熱，從懷裡掏出還帶著餘溫的糖炒栗子與熱胡餅硬塞進你掌心，粗聲道：「街上雜魚多，往後出門叫上我。」`,
        choices: [
          { title: "【笑著剝開一顆栗子遞到他唇邊】以溫柔回報他的直率護短", meta: "100% · 愛戀 +7 · 友誼 +5 · 情動 +8 · 心情 +8", prob: 100, action: "evt_rom_s1_b_a" },
          { title: "【與他並肩逛完燈市並回贈玉墜佩飾】許下日後同遊之約", meta: "100% · 愛戀 +8 · 友誼 +8 · 默契 +6 · 情意 +8", prob: 100, action: "evt_rom_s1_b_b" },
          { title: "【拱手致謝讚其俠氣、笑道自己亦能防身】保持從容傲骨反惹其更欣賞", meta: `${marProb}%（武藝檢定）· 成則愛戀 +9、武藝 +1、定力 +4；敗則愛戀 +5、友誼 +4`, prob: marProb, action: "evt_rom_s1_b_c" },
          ...(!npc.isSpouse && !npc.isSideConsort ? [{ title: "【豪爽拍肩 · 義結知己】直言只願與其把酒言歡論交情，轉為純友情路線", meta: "100% · 鎖定純友情路線 · 友誼 +8 · 定力 +4 · 日後不再累計愛戀", prob: 100, action: "evt_rom_s1_decline_friend" }] : [])
        ]
      },
      s1_aloof: {
        id: "evt_rom_s1_aloof", category: "romance", tone: "blessing",
        title: `情竇初動 · ${nm}（${archDef.name}）雨亭傾傘微融`,
        cg: CG_BANNERS.garden_banquet,
        desc: `突來急雨鎖住長廊，你正望著階前水花發愁，身側忽然傳來清冽松雪氣息。平素「${pers}」、最不喜與人近身的${nm}竟無聲撐開油紙傘立在你身旁。一路送你回坊，他始終默不作聲，唯獨傘骨卻一點點全傾向你這邊，自己半邊玄袖被雨水浸透滴水也渾然不覺。臨至宅門，他垂眸替你擋開簷下滴雨，只清冷留下一句：「你身子骨畏寒，淋病了麻煩。」`,
        choices: [
          { title: "【輕拉住他微濕的袖角邀入廊下飲碗薑湯】趁冰霜微融拉近距離", meta: "100% · 愛戀 +7 · 友誼 +6 · 默契 +6 · 心情 +8", prob: 100, action: "evt_rom_s1_a_a" },
          { title: "【取出懷中素帕細細替他拭去肩頭雨珠】無聲溫柔令他呼吸微滯", meta: "100% · 愛戀 +7 · 情動 +8 · 情意 +8", prob: 100, action: "evt_rom_s1_a_b" },
          { title: "【致謝道明朝必備好茶登門回禮】進退有度不逼迫其心防", meta: "100% · 愛戀 +6 · 友誼 +8 · 清譽 +4 · 定力 +3", prob: 100, action: "evt_rom_s1_a_c" },
          ...(!npc.isSpouse && !npc.isSideConsort ? [{ title: "【揖手明禮 · 君子之交】言明唯慕其高義願作清淡知己，轉為純友情路線", meta: "100% · 鎖定純友情路線 · 友誼 +8 · 定力 +4 · 日後不再累計愛戀", prob: 100, action: "evt_rom_s1_decline_friend" }] : [])
        ]
      },
      s1_sly: {
        id: "evt_rom_s1_sly", category: "romance", tone: "tradeoff",
        title: `情竇初動 · ${nm}（${archDef.name}）執扇挑頷試心`,
        cg: CG_BANNERS.teahouse_salon,
        desc: `茶樓雅閣珠簾低垂，素來「${pers}」的${nm}慢悠悠搖著湘妃摺扇，忽然趁侍從退下時傾身向前，扇骨冰涼地輕挑起你下頷。他笑眼彎彎、目光卻幽深地鎖住你那雙絕色異瞳，嗓音壓得極低：「算來咱們相識也有好些日子了，家主這雙眼睛看過多少人，偏偏落到我身上時會多停半息——說說看，你是真動了心，還是在盤算什麼買賣？」`,
        choices: [
          { title: "【不退反進握住他執扇的手腕笑反問】與他見招拆招撩動心弦", meta: `${chaProb}%（魅藝檢定）· 成則愛戀 +7、情動 +7、魅力 +1；敗則愛戀 +6、計謀 +1`, prob: chaProb, action: "evt_rom_s1_s_a" },
          { title: "【坦然凝視他笑言「買賣算得清，真心卻難算」】以誠破巧反令他怔住", meta: "100% · 愛戀 +9 · 友誼 +6 · 默契 +6 · 心情 +6", prob: 100, action: "evt_rom_s1_s_b" },
          { title: "【輕拍開摺扇含笑轉開話題】留三分懸念吊足他的胃口", meta: "100% · 愛戀 +7 · 計謀 +2 · 定力 +5 · 情意 +6", prob: 100, action: "evt_rom_s1_s_c" },
          ...(!npc.isSpouse && !npc.isSideConsort ? [{ title: "【笑撥摺扇 · 只論交情】直白言明僅願結盟同謀不談兒女私情，轉為純友情路線", meta: "100% · 鎖定純友情路線 · 友誼 +8 · 定力 +4 · 日後不再累計愛戀", prob: 100, action: "evt_rom_s1_decline_friend" }] : [])
        ]
      },

      // ==================== STAGE 2: Mutual Longing (Romance 45-69) ====================
      s2_gentle: {
        id: "evt_rom_s2_gentle", category: "romance", tone: "blessing",
        title: `兩情繾綣 · ${nm}（${archDef.name}）秉燭披氅吐露真心`,
        cg: CG_BANNERS.study,
        desc: `三更更漏已盡，你為${romHasCommerce ? "籌措家業連夜對帳" : "謀劃門庭前程連夜伏案苦思"}倦極伏案。朦朧間肩頭忽地一暖，一件薰著淡雅沉水香的大氅輕輕披落身畔。睜眼望去，「${pers}」的${nm}正端著剛溫好的參棗茶靜坐案側，見你醒來，溫熱指尖不再如往昔般守禮避嫌，而是輕輕覆上你微涼手背，低聲輕嘆：「旁人總說${p.name}家主撐起門庭何等了得，唯有我看著你夜深孤燈獨守，心口疼得厲害。今後這份苦，分我一半好不好？」`,
        choices: [
          { title: "【反手與他十指緊扣靠入他肩頭片刻】卸下家主重擔回應這份深情", meta: "100% · 愛戀 +7 · 友誼 +6 · 默契 +7 · 體力 +7 · 心情 +7", prob: 100, action: "evt_rom_s2_g_a" },
          { title: "【輕撫他眼下倦容柔聲許諾日後並肩】兩心相印情意倍增", meta: "100% · 愛戀 +7 · 友誼 +8 · 和睦 +6 · 情意 +7", prob: 100, action: "evt_rom_s2_g_b" },
          { title: "【飲盡參茶笑問他何時肯光明正大留在府中】直球試探令他耳根通紅", meta: "100% · 愛戀 +7 · 情動 +7 · 魅力 +1 · 心情 +8", prob: 100, action: "evt_rom_s2_g_c" }
        ]
      },
      s2_bold: {
        id: "evt_rom_s2_bold", category: "romance", tone: "tradeoff",
        title: `兩情繾綣 · ${nm}（${archDef.name}）醋海翻波牆角逼問`,
        cg: CG_BANNERS.garden_banquet,
        desc: `方才${romHasGarden ? "園中宴客" : "城中茶樓雅集"}，一位鄰郡俊公子頻頻向你敬酒遞詩，言語甚是殷勤。才剛散席，手腕便被一雙滾燙粗糲的大掌一把扣住。素來「${pers}」的${nm}直接將你拉進無人迴廊的太湖石影後，高大身軀帶著淡淡酒氣與炙熱體溫將你圈在懷中，濃眉緊鎖、醋意幾乎要從眼底燒出來，嗓音低啞：「那小白臉盯了你一整晚！${p.name}，給我句痛快話，你心裡到底有沒有我？」`,
        choices: [
          { title: "【踮腳吻上他滾燙下頷笑他吃醋模樣可愛】徹底點燃他的熾熱愛火", meta: "100% · 愛戀 +7 · 情動 +7 · 春心 +7 · 心情 +7", prob: 100, action: "evt_rom_s2_b_a" },
          { title: "【伸手環住他勁腰低聲安撫「我眼裡唯有你」】柔情化解醋意、默契大增", meta: "100% · 愛戀 +7 · 友誼 +8 · 默契 +7 · 情意 +7", prob: 100, action: "evt_rom_s2_b_b" },
          { title: "【笑著輕推他胸膛反問「那你又願拿什麼留住我」】以退為進拿捏猛虎", meta: `${chaProb}%（魅藝檢定）· 成則愛戀 +7、情動 +7、計謀 +1；敗則愛戀 +6、定力 +4`, prob: chaProb, action: "evt_rom_s2_b_c" }
        ]
      },
      s2_aloof: {
        id: "evt_rom_s2_aloof", category: "romance", tone: "blessing",
        title: `兩情繾綣 · ${nm}（${archDef.name}）雪梅林下醉酒吐真`,
        cg: CG_BANNERS.spring,
        desc: `冬夜清寒，梅林月色如霜。素日滴酒不沾、「${pers}」的${nm}今夜竟破例飲了半盞青梅暖酒。見你準備轉身回房，他忽地伸手扯住你的披風繫帶，向來古井無波的眼尾染上一抹醉人緋紅。他呼吸微亂，指尖顫著輕輕摩挲你腕骨，低不可聞地開口：「從前我以為此生清淨獨行便已足夠……可自打你闖進來，我連翻書打坐都靜不下心。${p.name}，你究竟對我施了什麼術？」`,
        choices: [
          { title: "【牽起他冰涼修長的手貼上自己心口】讓他聽見彼此同樣失序的心跳", meta: "100% · 愛戀 +8 · 默契 +7 · 情動 +7 · 心情 +7", prob: 100, action: "evt_rom_s2_a_a" },
          { title: "【輕擁入懷替他擋去寒風溫聲回應情意】融化他多年孤清心牆", meta: "100% · 愛戀 +7 · 友誼 +8 · 情意 +7 · 和睦 +6", prob: 100, action: "evt_rom_s2_a_b" },
          { title: "【含笑執他衣襟輕語「這術一輩子都解不開」】令清冷之人徹底淪陷", meta: "100% · 愛戀 +7 · 情動 +7 · 魅力 +1 · 心情 +8", prob: 100, action: "evt_rom_s2_a_c" }
        ]
      },
      s2_sly: {
        id: "evt_rom_s2_sly", category: "romance", tone: "tradeoff",
        title: `兩情繾綣 · ${nm}（${archDef.name}）暗閣設局反交真心`,
        cg: CG_BANNERS.chamber,
        desc: `原以為只是商議坊市密事，踏入暗閣後雕花木門卻被反手輕輕落鎖。素來「${pers}」的${nm}屏退所有侍從，懶洋洋地倚在軟榻旁替你斟滿一杯西域紅酒，趁你接杯時順勢將你拉進懷中，下巴擱在你肩窩裡低笑，語氣裡頭一回沒了半點戲謔：「算了一輩子銀錢與人心，次次皆是我設局請君入甕，怎料遇上你，反倒成了我日夜牽掛、甘願輸得一敗塗地的那個。」`,
        choices: [
          { title: "【勾起他頸項輕吻耳垂低語「那便甘願輸我一輩子」】針鋒相對卻愛意沸騰", meta: "100% · 愛戀 +7 · 情動 +7 · 春心 +7 · 魅力 +1", prob: 100, action: "evt_rom_s2_s_a" },
          { title: "【端杯與他交杯共飲、笑納這份罕見的真心】共赴情局兩不相負", meta: "100% · 愛戀 +7 · 友誼 +8 · 默契 +7 · 情意 +7", prob: 100, action: "evt_rom_s2_s_b" },
          { title: "【反客為主反問他暗閣藏著幾分真幾分假】以智交鋒反激起更強佔有欲", meta: `${witProb}%（智謀檢定）· 成則愛戀 +7、計謀 +2、情動 +7；敗則愛戀 +6、定力 +5`, prob: witProb, action: "evt_rom_s2_s_c" }
        ]
      },

      // ==================== STAGE 3: Deep Devotion (Romance 70-89) ====================
      s3_gentle: {
        id: "evt_rom_s3_gentle", category: "romance", tone: "blessing",
        title: `刻骨纏綿 · ${nm}（${archDef.name}）雨夜解冠柔情決堤`,
        cg: CG_BANNERS.chamber,
        desc: `秋雨打芭蕉，暖閣紅燭剪了又長。平素最重規矩分寸、「${pers}」的${nm}今夜卻親手替你拔去髮間白玉簪，長髮如墨垂落肩頭。他的吻自你微涼的眉心一路落至眼尾異瞳與泛紅耳廓，克制經年的深情終於在輕顫呼吸間徹底決堤，啞著嗓子貼在你唇邊低問：「${p.name}……我忍了太久太久。今晚別再把我當外人，讓我好好疼你，好不好？」`,
        choices: [
          { title: "【熄燈落帳徹底交託身心 · 共赴三千字溫存良宵】順從心意靈肉交融", meta: "100% · 觸發完整暖閣纏綿劇情 · 愛戀 +7 · 友誼 +6 · 默契 +7 · 春心 +7", prob: 100, action: "evt_rom_s3_g_a" },
          { title: "【深吻相擁徹夜長談、留待大婚紅燭圓滿】珍重情深更顯克制溫柔", meta: "100% · 愛戀 +7 · 友誼 +8 · 清譽 +6 · 和睦 +8 · 情意 +7", prob: 100, action: "evt_rom_s3_g_b" },
          { title: "【執他十指立下「此生唯君不負」之私盟】許諾未來令他熱淚盈眶", meta: "100% · 愛戀 +7 · 默契 +7 · 心情 +8 · 情意 +7", prob: 100, action: "evt_rom_s3_g_c" }
        ]
      },
      s3_bold: {
        id: "evt_rom_s3_bold", category: "romance", tone: "blessing",
        title: `刻骨纏綿 · ${nm}（${archDef.name}）熱酒紅帳霸道相擁`,
        cg: CG_BANNERS.chamber,
        desc: `慶功歸來的暖閣裡炭火燒得滾燙，「${pers}」的${nm}一身風塵與烈酒餘香尚未散盡，見你親自替他解開披風，忽然手臂一收將你打橫抱起輕放上軟錦長榻。他欺身壓下、滾燙掌心緊扣你細腰，灼熱唇舌磨過你微紅的鎖骨，嗓音低沉而充滿壓迫般的炙熱愛意：「走南闖北看過萬里山河，可每回夜裡閉上眼，滿腦子只有你。今晚這屋裡，誰也別想打擾咱們！」`,
        choices: [
          { title: "【伸臂勾緊他寬闊肩背迎上熱吻 · 沉淪此夜】任由這份滾燙愛火席捲全身", meta: "100% · 觸發完整暖閣纏綿劇情 · 愛戀 +7 · 情動 +7 · 默契 +7 · 春心 +7", prob: 100, action: "evt_rom_s3_b_a" },
          { title: "【按住他滾燙胸膛笑哄「先替你包紮擦身再說」】鐵漢化繞指柔倍感疼惜", meta: "100% · 愛戀 +7 · 友誼 +7 · 默契 +7 · 健康 +6 · 和睦 +8", prob: 100, action: "evt_rom_s3_b_b" },
          { title: "【反身壓倒他笑言今夜誰聽誰的還未可知】勢均力敵激得他開懷大笑", meta: `${marProb}%（武藝檢定）· 成則愛戀 +7、情動 +7、武藝 +1；敗則愛戀 +8、心情 +7`, prob: marProb, action: "evt_rom_s3_b_c" }
        ]
      },
      s3_aloof: {
        id: "evt_rom_s3_aloof", category: "romance", tone: "blessing",
        title: `刻骨纏綿 · ${nm}（${archDef.name}）湯池霧起清霜盡融`,
        cg: CG_BANNERS.spring,
        desc: `白霧氤氳的${romHasSpring ? "府中暖泉" : "城郊山間暖泉"}池畔，水光瀲灩映出兩道貼近的身影。平日裡冷若冰霜、「${pers}」的${nm}此刻長髮半濕貼在白皙頸側，平素不可侵犯的孤高氣場盡數褪去。水波輕晃間，他主動游近扣住你十指抵在溫熱青石池壁上，眼底波光瀲灩、聲音輕顫卻無比篤定：「別躲……旁人只當我無情無欲，唯獨你把我拉進紅塵。既拉了我下來，今晚便不許放手。」`,
        choices: [
          { title: "【在水霧朦朧間回吻他微涼唇瓣 · 湯池共赴雲雨】見證高嶺之雪為你徹底融化", meta: "100% · 觸發完整暖泉纏綿劇情 · 愛戀 +7 · 情動 +7 · 默契 +7 · 春心 +7", prob: 100, action: "evt_rom_s3_a_a" },
          { title: "【輕撫他濕潤長髮相擁浸泉細語心事】留存清雅餘韻情意更深", meta: "100% · 愛戀 +7 · 友誼 +8 · 健康 +8 · 心情 +8 · 情意 +8", prob: 100, action: "evt_rom_s3_a_b" },
          { title: "【為他披上暖袍牽回書房共焚沉水香】珍視彼此清名與長久相伴", meta: "100% · 愛戀 +7 · 友誼 +8 · 清譽 +6 · 默契 +7", prob: 100, action: "evt_rom_s3_a_c" }
        ]
      },
      s3_sly: {
        id: "evt_rom_s3_sly", category: "romance", tone: "tradeoff",
        title: `刻骨纏綿 · ${nm}（${archDef.name}）紅綾繞腕偏執索愛`,
        cg: CG_BANNERS.chamber,
        desc: `紅燭搖曳的密閣之中，「${pers}」的${nm}笑意妖冶而溫柔，從袖中抽出一條柔軟的蘇繡紅綾，不輕不重地纏繞在你與他的手腕之間打下同心結。他俯身貼近，微熱吐息拂過你微顫的睫毛，眼底深處藏著近乎瘋魔的佔有與痴戀：「家主可知，每回見你對旁人笑，我都恨不得把你藏進這間誰也找不到的密室裡。今晚既落進我手心，可得好好補償我這段日子的煎熬。」`,
        choices: [
          { title: "【輕扯紅綾將他拉入懷中 · 紅帳徹底失控沉淪】以同樣熾熱的佔有回應偏執", meta: "100% · 觸發完整紅帳纏綿劇情 · 愛戀 +7 · 情動 +7 · 春心 +7 · 默契 +7", prob: 100, action: "evt_rom_s3_s_a" },
          { title: "【吻住他不安的眉眼輕語「我從未想過逃離」】撫平他心底最深的患得患失", meta: "100% · 愛戀 +7 · 友誼 +8 · 默契 +7 · 和睦 +8 · 情意 +8", prob: 100, action: "evt_rom_s3_s_b" },
          { title: "【順勢反纏他手腕笑問究竟誰困住了誰】在危險情網中掌控主導", meta: `${chaProb}%（魅藝檢定）· 成則愛戀 +7、魅力 +2、計謀 +1；敗則愛戀 +8、情動 +7`, prob: chaProb, action: "evt_rom_s3_s_c" }
        ]
      },

      // ==================== STAGE 4: Lifelong Vow (Romance 90-100) ====================
      s4_gentle: {
        id: "evt_rom_s4_gentle", category: "romance", tone: "blessing",
        title: `傾心白首 · ${nm}（${archDef.name}）青絲結髮共譜家乘`,
        cg: CG_BANNERS.ancestral,
        desc: `${romHasHall ? "宗祠" : "祖宅舊院"}外梅雪初晴，素來「${pers}」的${nm}手捧一隻雕花紫檀木匣走來。匣內是他耗費數月親筆小楷謄寫的《並蒂家乘》，末頁還用紅線細細繫著一縷剪下的黑髮。他在長明燈前握緊你的雙手，眼底溫柔得彷彿盛滿整個天下：「亂世如萍，多少門閥轉眼成煙。唯獨與你相守的每一日，叫我覺得此生無憾。願以青絲結髮為證，無論往後是繁華錦繡還是風雪泥濘，我都陪你走到白頭。」`,
        choices: [
          { title: "【剪下一縷青絲與他並結同心收入錦囊】結髮為盟永不相負", meta: "100% · 愛戀封頂 +10 · 友誼 +7 · 默契 +7 · 和睦 +7 · 聲望 +6 · 情意 +8", prob: 100, action: "evt_rom_s4_g_a" },
          { title: "【含淚相擁歸房共度結髮圓滿良宵】以整夜溫存銘刻白首之約", meta: "100% · 觸發完整結髮纏綿劇情 · 愛戀 +7 · 默契 +7 · 和睦 +7 · 心情 +8", prob: 100, action: "evt_rom_s4_g_b" },
          { title: "【將《並蒂家乘》鄭重供入書齋案頭、共飲合巹溫酒】細水長流歲歲相依", meta: "100% · 愛戀 +7 · 友誼 +7 · 清譽 +8 · 文才 +2 · 聲望 +6", prob: 100, action: "evt_rom_s4_g_c" }
        ]
      },
      s4_bold: {
        id: "evt_rom_s4_bold", category: "romance", tone: "blessing",
        title: `傾心白首 · ${nm}（${archDef.name}）鐵肩擋箭生死相託`,
        cg: CG_BANNERS.chaos,
        desc: `歸宅途經青石暗巷，屋瓦上忽有敵對餘孽放冷箭暗算！千鈞一髮之際，「${pers}」的${nm}竟連半瞬猶豫也無，猛地飛身將你死死護入懷底，自己以肩頭玄甲硬生生扛下那支流矢！箭矢僅劃破護肩皮肉，${romHasGuards ? "侍衛轉眼擒下刺客" : "巡城差役聞聲趕來擒下刺客"}。他卻顧不得包紮滲血的臂膀，急切地捧著你的臉上下端詳，見你毫髮無損方才咧嘴一笑，滿目深情如火：「別哭，老子的命早就拴在你身上了，替你擋箭是我的福氣！」`,
        choices: [
          { title: "【紅著眼眶親手替他敷藥包紮、緊緊抱住不放】生死與共深情入骨", meta: "100% · 愛戀封頂 +10 · 友誼 +7 · 默契 +7 · 和睦 +7 · 聲望 +6 · 情意 +8", prob: 100, action: "evt_rom_s4_b_a" },
          { title: "【歸府後在暖閣輕憐慢吻以身慰藉這份捨命之愛】溫柔纏綿共證生死盟", meta: "100% · 觸發完整深情纏綿劇情 · 愛戀 +7 · 默契 +7 · 春心 +7 · 心情 +8", prob: 100, action: "evt_rom_s4_b_b" },
          { title: romHasGuards ? "【拔劍冷聲命親衛徹查幕後、立誓絕不讓愛人再涉險】並肩鐵血守護彼此" : "【拔劍冷聲誓言徹查幕後、絕不讓愛人再涉險】並肩鐵血守護彼此", meta: "100% · 愛戀 +7 · 友誼 +7 · 武藝 +2 · 軍功 +6 · 聲望 +6", prob: 100, action: "evt_rom_s4_b_c" }
        ]
      },
      s4_aloof: {
        id: "evt_rom_s4_aloof", category: "romance", tone: "blessing",
        title: `傾心白首 · ${nm}（${archDef.name}）棄仙歸塵唯君獨守`,
        cg: CG_BANNERS.mansion_courtyard,
        desc: `大雪漫庭，紅梅映階。一向超凡脫塵、「${pers}」的${nm}立於雪簷之下，親手將多年來視若性命的隱世玉簡與遠遊行囊緩緩封入紫檀匣中交予你保管。他步近身前，不再掩飾眼底熾烈而澄澈的愛意，低頭虔誠地輕吻過你左眼金瞳與右眼藍瞳，嗓音清冷卻重逾千鈞：「昔年我以為紅塵皆苦、唯獨清修可長久。如今方悟，只要人間有你在處，便是我的極樂與歸途。此生不離，不棄。」`,
        choices: [
          { title: "【緊握檀匣與他雪中相擁許下三生之約】從此仙骨歸塵只為一人", meta: "100% · 愛戀封頂 +10 · 友誼 +7 · 默契 +7 · 清譽 +8 · 聲望 +6 · 情意 +8", prob: 100, action: "evt_rom_s4_a_a" },
          { title: "【牽他入紅燭暖閣於飛雪夜徹底交融】以滾燙體溫銘記歸塵誓言", meta: "100% · 觸發完整雪夜纏綿劇情 · 愛戀 +7 · 默契 +7 · 春心 +7 · 和睦 +7", prob: 100, action: "evt_rom_s4_a_b" },
          { title: "【為他掃去眉間落雪笑道「往後歲月我陪你慢慢看盡」】清雅相知萬年不渝", meta: "100% · 愛戀 +7 · 友誼 +7 · 藝才 +2 · 定力 +8 · 心情 +8", prob: 100, action: "evt_rom_s4_a_c" }
        ]
      },
      s4_sly: {
        id: "evt_rom_s4_sly", category: "romance", tone: "blessing",
        title: `傾心白首 · ${nm}（${archDef.name}）交付底牌甘為臣虜`,
        cg: CG_BANNERS.chamber,
        desc: `深宵燭火明滅，素來步步為營、對天下人皆留三分戒心的「${pers}」${nm}，今夜卻將自己暗中經營十數載的商號印信、私庫密鑰與所有足以掣肘自己的軟肋密冊，一併放入你掌心。他罕見地收斂了所有狡黠鋒芒，單膝微屈於錦榻前仰首望著你，唇角彎起一抹既無奈又痴迷的笑：「世人都怕我笑裡藏刀，唯有你——拿著我的命門，我反倒比任何時候都安心。${p.name}，這輩子我便徹底交給你管束了。」`,
        choices: [
          { title: "【扶他起身將印信與他的手一同握緊】雙強並肩共掌亂世棋局", meta: "100% · 愛戀封頂 +10 · 友誼 +7 · 默契 +7 · 計謀 +2 · 權勢 +6 · 聲望 +6", prob: 100, action: "evt_rom_s4_s_a" },
          { title: "【笑著勾起他下頷吻落紅帳 · 讓這位狐狸徹底臣服】甜虐交織情潮難收", meta: "100% · 觸發完整深宵纏綿劇情 · 愛戀 +7 · 默契 +7 · 春心 +7 · 情意 +8", prob: 100, action: "evt_rom_s4_s_b" },
          { title: "【收下私印笑言「若敢負心便連本帶利討回來」】愛恨濃烈卻信任無間", meta: "100% · 愛戀 +7 · 友誼 +7 · 商才 +2 · 和睦 +7 · 心情 +8", prob: 100, action: "evt_rom_s4_s_c" }
        ]
      }
    };

    const key = `s${stageNum}_${archDef.id}`;
    const tpl = events[key] || events.s1_gentle;
    return {
      ...tpl,
      targetNpcId: npc.id,
      romanceStageKey: "s" + stageNum,
      romanceArch: archDef.id,
      romanceStageTitle: stageDef.title
    };
  }

  // 16 personality-differentiated Friendship Milestone Events (4 Friendship Stages x 4 Personality Archetypes = 48 choices)
  function generateFriendshipStageEvent(state, npc, stageNum, archId) {
    if (!state || !npc) return null;
    const p = state.player;
    const pref = (state.prefectures || []).find(pr => pr.id === state.currentPrefId) || (state.prefectures || [])[0];
    const prefName = pref ? pref.name : "郡城";
    const nm = npc.name;
    const pers = npc.personality || "沉穩儒雅";
    const stageDef = FRIENDSHIP_STAGES.find(s => s.stage === stageNum) || FRIENDSHIP_STAGES[1];
    const archDef = PERSONALITY_ARCHETYPES[archId] || PERSONALITY_ARCHETYPES.gentle;
    const witProb = Math.min(92, Math.max(38, Math.round(40 + (p.stats.lit + p.stats.sch) * 0.34)));
    const marProb = Math.min(92, Math.max(38, Math.round(40 + p.stats.mar * 0.52)));
    const comProb = Math.min(92, Math.max(38, Math.round(40 + (p.stats.com + p.stats.sch) * 0.34)));
    // Adapt all friendship stage prose to actual player progression (no commerce/office/mansion/guard mismatches)
    const fHasCommerce = (state.shops?.length || 0) > 0 || (state.farms?.length || 0) > 0 || (state.tradeContracts?.length || 0) > 0;
    const fHasOffice = Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0) >= 1;
    const fHasHome = (state.mansion?.main_hall || 0) >= 1;
    const fHasLibrary = (state.mansion?.library || 0) >= 1;
    const fHasWall = (state.mansion?.gate_wall || 0) >= 1 || (state.fief?.troops || 0) > 0;
    const fHasHall = (state.mansion?.ancestral_hall || 0) >= 1;
    const fHasServants = (state.servants || 0) >= 1;
    const fHasCarriage = fHasCommerce || !!p.horseId || !!p.equippedHorse;

    const events = {
      // ==================== STAGE 1: Cup & Soul Rapport (Affinity 20-44) ====================
      f1_gentle: {
        id: "evt_frd_f1_gentle", category: "clan", tone: "blessing",
        title: `杯酒相知 · ${nm}（${archDef.name}）孤本燈下共校`,
        cg: CG_BANNERS.academy_courtyard,
        desc: `秋雨輕敲${fHasHome ? "書齋" : "茶軒"}軒窗，素來「${pers}」的${nm}借來一部險些失傳的前朝實錄孤本，特來邀你秉燭共校脫文錯簡。茶煙嫋嫋之間，他屢屢讚賞你對世家興衰的獨到見解，並將手邊珍藏的注疏箋紙分出一半遞予你，微笑慨嘆：「亂世浮躁，人皆逐利，難得遇上一位肯靜心論史的知音。」`,
        choices: [
          { title: "【通宵共校補全缺卷、並署雙名於跋尾】以文會友結下翰墨清誼", meta: "100% · 友誼 +8 · 默契 +6 · 文才 +1 · 清譽 +4 · 心情 +6", prob: 100, action: "evt_frd_f1_g_a" },
          { title: "【結合亂世民生闡發治政心得與他暢論】棋逢對手引為經世知己", meta: `${witProb}%（智謀檢定）· 成則友誼 +8、文才 +1、計謀 +1、聲望 +8；敗則友誼 +4、文才 +1`, prob: witProb, action: "evt_frd_f1_g_b" },
          { title: fHasHome ? "【備好溫潤薑茶點心、邀他日後常來府齋共讀】潤物無聲細水長流" : "【備好溫潤薑茶點心、邀他日後常聚茶軒共讀】潤物無聲細水長流", meta: "100% · 友誼 +7 · 默契 +5 · 和睦 +4 · 體力 +8", prob: 100, action: "evt_frd_f1_g_c" }
        ]
      },
      f1_bold: {
        id: "evt_frd_f1_bold", category: "clan", tone: "blessing",
        title: `杯酒相知 · ${nm}（${archDef.name}）校場切磋痛飲`,
        cg: CG_BANNERS.hunting_ground,
        desc: `城外演武場秋風獵獵，素來「${pers}」的${nm}提著兩罈烈酒朗聲攔住你，目光灼灼上下打量，忽地哈哈大笑：「久聞${p.name}家主雖生得清雅，骨子裡卻有股不服輸的硬氣！今日閒來無事，咱們不講虛套，先比三合拳腳弓馬，再把這兩罈酒分個乾淨，如何？」`,
        choices: [
          { title: "【挽袖下場與他實打實過上三合】以武會友打出惺惺相惜", meta: `${marProb}%（武藝檢定）· 成則友誼 +8、默契 +6、武藝 +1、軍功 +5；敗則友誼 +5、武藝 +1`, prob: marProb, action: "evt_frd_f1_b_a" },
          { title: "【拍開泥封大碗對飲、暢談亂世防務與兵法】不拘小節贏得鐵血認可", meta: "100% · 友誼 +8 · 默契 +5 · 心情 +8 · 聲望 +6", prob: 100, action: "evt_frd_f1_b_b" },
          { title: "【挽弓遠射百步柳葉展現巧勁、再贈自釀藥酒】以巧勁折服悍將之心", meta: "100% · 友誼 +6 · 藝才 +1 · 定力 +4 · 體力 +6", prob: 100, action: "evt_frd_f1_b_c" }
        ]
      },
      f1_aloof: {
        id: "evt_frd_f1_aloof", category: "clan", tone: "blessing",
        title: `杯酒相知 · ${nm}（${archDef.name}）雪寺無言手談`,
        cg: CG_BANNERS.teahouse_salon,
        desc: `寒山古寺松影婆娑，素來「${pers}」、慣常獨來獨往的${nm}正於石亭獨自覆盤殘局。見你駐足觀棋，他並未如往常般冷淡離席，反而默默將黑子盒推至對面。半日下來兩人幾乎未吐一字，唯有落子清響與松風相和。收官之際，他難得抬眸望你一眼，淡淡道：「棋品不俗。」`,
        choices: [
          { title: "【亦不多言、順著殘局走勢連落三著妙手破劫】高山流水無聲處最得其賞識", meta: `${witProb}%（智謀檢定）· 成則友誼 +8、默契 +6、藝才 +1、計謀 +1；敗則友誼 +5、定力 +4`, prob: witProb, action: "evt_frd_f1_a_a" },
          { title: "【默契靜坐伴他聽完一局松濤、臨別只拱手一揖】尊重孤清邊界反令心門微開", meta: "100% · 友誼 +7 · 默契 +6 · 清譽 +4 · 定力 +4", prob: 100, action: "evt_frd_f1_a_b" },
          { title: "【奉上一餅陳年崖茶置於棋枰之側、笑道來日再續】君子淡交留有餘韻", meta: "100% · 友誼 +6 · 聲望 +8 · 心情 +6 · 藝才 +1", prob: 100, action: "evt_frd_f1_a_c" }
        ]
      },
      f1_sly: {
        id: "evt_frd_f1_sly", category: "clan", tone: "tradeoff",
        title: `杯酒相知 · ${nm}（${archDef.name}）鬼市拆局成損友`,
        cg: CG_BANNERS.market,
        desc: `${prefName}夜市燈火迷離，一家古玩暗攤正拿贗品前朝玉印哄抬高價。你正準備出言點破，身側忽然傳來一聲輕笑——素來「${pers}」的${nm}搖著摺扇湊近，眼中閃著看熱鬧的精光：「這攤主做舊的酸蝕手法連三成火候都不到，家主若有興致，不如咱們一唱一和，把那假印背後的真貨給逼出來？」`,
        choices: [
          { title: "【心領神會與他一黑一白連環殺價拆穿機關】聯手撿漏痛快分帳", meta: `${comProb}%（商才檢定）· 成則友誼 +8、默契 +6、銀兩 +45、商才 +1；敗則友誼 +4、計謀 +1`, prob: comProb, action: "evt_frd_f1_s_a" },
          { title: "【反手藉他之口抬高聲勢、順勢打探鬼市暗流情報】棋逢狡狐彼此刮目相看", meta: "100% · 友誼 +7 · 計謀 +1 · 權勢 +3 · 心情 +6", prob: 100, action: "evt_frd_f1_s_b" },
          { title: "【笑拒渾水卻請他赴茶樓共飲明前茶、互摸底細】不貪小利反顯沉穩氣度", meta: "100% · 友誼 +6 · 定力 +4 · 清譽 +3 · 銀兩 +25", prob: 100, action: "evt_frd_f1_s_c" }
        ]
      },

      // ==================== STAGE 2: Mutual Aid in Hardship (Affinity 45-69) ====================
      f2_gentle: {
        id: "evt_frd_f2_gentle", category: "clan", tone: "blessing",
        title: `患難相扶 · ${nm}（${archDef.name}）流言構陷仗義執筆`,
        cg: CG_BANNERS.other_official,
        desc: `近日郡中忽有匿名揭帖四散，藉你昔年遭劫流落之事惡意中傷宗族清譽，連幾位素日交好的文士也開始觀望避嫌。危急之際，素來「${pers}」的${nm}竟親冒物議登門，展開連夜查訪得來的筆跡證據與親撰辯文，語氣溫和卻字字鏗鏘：「太平年方能坐等清者自清，亂世裡若無人替你執筆正名，黑水便會漫過門檻。這篇聯名檄文，我替你領銜！」`,
        choices: [
          { title: "【攜手將實證與辯文送印坊散播全郡、徹底反擊造謠者】聯手清源挽回門庭清譽", meta: "100% · 友誼 +9 · 默契 +8 · 清譽 +7 · 聲望 +6 · 文才 +1", prob: 100, action: "evt_frd_f2_g_a" },
          { title: "【勸他莫要獨扛政敵鋒芒、聯手暗查幕後指使者】護友周全兩心益堅", meta: `${witProb}%（智謀檢定）· 成則友誼 +7、計謀 +2、聲望 +6、宗族關係 +8；敗則友誼 +6、清譽 +4`, prob: witProb, action: "evt_frd_f2_g_b" },
          { title: fHasLibrary ? "【於府中設清茶謝席、將家族藏書閣鑰匙抄副相贈】投桃報李深結書香之盟" : "【設清茶謝席、將家傳珍藏古卷手札抄副相贈】投桃報李深結書香之盟", meta: "100% · 友誼 +8 · 默契 +7 · 和睦 +6 · 聲望 +6", prob: 100, action: "evt_frd_f2_g_c" }
        ]
      },
      f2_bold: {
        id: "evt_frd_f2_bold", category: "clan", tone: "tradeoff",
        title: `患難相扶 · ${nm}（${archDef.name}）荒道遇劫背靠血戰`,
        cg: CG_BANNERS.chaos,
        desc: `暮色蒼茫的官道密林間，一批亡命流寇借著大霧攔截你的${fHasCarriage ? "車馬" : "行旅去路"}，刀光四起之際，馬蹄聲如雷霆貫耳！素來「${pers}」的${nm}竟聞訊疾馳十餘里趕來，單騎衝破匪陣躍下馬背，反手與你背靠背迎敵，咧嘴朗笑聲震林葉：「這幫雜碎連我朋友也敢動！${p.name}，左邊歸你，右邊歸我，今兒個殺他個痛快！」`,
        choices: [
          { title: "【拔刀與他背靠背迎戰流寇、殺出一條血路】生死並肩立下過命交情", meta: `${marProb}%（武藝檢定）· 成則友誼 +7、默契 +8、武藝 +2、軍功 +6、銀兩 +60；敗則友誼 +6、體力 -8、武藝 +1`, prob: marProb, action: "evt_frd_f2_b_a" },
          { title: fHasCarriage ? "【指揮車夫結陣護貨、配合他側翼突擊合圍殲敵】文武配合天衣無縫" : "【借林木地形聲東擊西、配合他側翼突擊合圍退敵】文武配合天衣無縫", meta: "100% · 友誼 +9 · 默契 +8 · 計謀 +1 · 聲望 +6 · 軍功 +5", prob: 100, action: "evt_frd_f2_b_b" },
          { title: "【擊退匪眾後替他包紮擦傷、並將繳獲輜重分半致謝】有福同享重情重義", meta: "100% · 友誼 +8 · 默契 +7 · 和睦 +6 · 銀兩 +45 · 聲望 +6", prob: 100, action: "evt_frd_f2_b_c" }
        ]
      },
      f2_aloof: {
        id: "evt_frd_f2_aloof", category: "clan", tone: "blessing",
        title: `患難相扶 · ${nm}（${archDef.name}）疫起寒夜暗送靈藥`,
        cg: CG_BANNERS.mansion_courtyard,
        desc: `入冬時節${prefName}突發時疫，藥價一日三漲，${fHasServants ? "連你府上亦有僕役染寒發熱" : "連你居處亦受寒氣侵襲、身邊缺藥少醫"}，坊間卻一劑難求。正當你焦頭爛額之際，${fHasServants ? "三更門房忽報牆頭有人留下一隻封蠟紫檀藥箱" : "三更忽聞院外叩門輕響，推門見階前放著一隻封蠟紫檀藥箱"}。你推門追至雪巷，只見素來「${pers}」的${nm}一襲素袍立於冷月之下，肩頭落滿霜雪。他未多客套，只微頷首道：「裡面是連夜配齊的避瘟散與參片，夠你${fHasHome ? "全府" : "一家"}撐過寒冬。保重。」`,
        choices: [
          { title: "【執燈追送出巷、鄭重許諾此恩銘記五內】雪中送炭點破外冷內熱", meta: "100% · 友誼 +7 · 默契 +8 · 健康 +8 · 和睦 +6 · 心情 +8", prob: 100, action: "evt_frd_f2_a_a" },
          { title: "【安頓自家之餘更煎半數於巷口施藥救濟鄰里】以仁德回應知音孤高之心", meta: "100% · 友誼 +9 · 清譽 +8 · 聲望 +6 · 健康 +6", prob: 100, action: "evt_frd_f2_a_b" },
          { title: "【暗記恩情並尋稀世寒潭古墨與藥典靜置其案頭】不事張揚最合清冷脾性", meta: "100% · 友誼 +8 · 默契 +8 · 藝才 +1 · 定力 +6", prob: 100, action: "evt_frd_f2_a_c" }
        ]
      },
      f2_sly: {
        id: "evt_frd_f2_sly", category: "clan", tone: "tradeoff",
        title: `患難相扶 · ${nm}（${archDef.name}）${fHasCommerce ? "權貴設套聯手反坑" : (fHasOffice ? "政敵設局聯手反制" : "豪強訛詐聯手反坑")}`,
        cg: CG_BANNERS.corrupt_banquet,
        desc: fHasCommerce
          ? `城中一名跋扈權貴眼紅你近日商途漸起，假借夜宴之名設下鴻門債契欲低價吞併你的字號。酒過三巡正要攤牌，素來「${pers}」的${nm}竟笑吟吟搖著摺扇踱入席間，順手把一本蓋滿官倉暗戳的密帳拍在案上，眼尾一挑看向臉色鐵青的設局者：「真巧，在下正巧查到貴府去年倒賣軍糧的舊帳。這桌酒若是吃得不痛快，明兒個《京報》頭版可就有好戲看了。」`
          : (fHasOffice
            ? `郡中一名跋扈官員忌憚你在公署聲望日隆，假借同寅夜宴拿出偽造公庫帳單欲栽贓打壓你。酒過三巡正要發難，素來「${pers}」的${nm}竟笑吟吟搖著摺扇踱入席間，順手把一本蓋滿官倉暗戳的密帳拍在案上，眼尾一挑看向臉色鐵青的設局者：「真巧，在下正巧查到貴府去年倒賣軍糧的舊帳。這桌酒若是吃得不痛快，明兒個《京報》頭版可就有好戲看了。」`
            : `坊中一名跋扈豪強覬覦你家祖宅舊地契，假借酒席之名拿出偽造陳年借據欲強壓訛詐。酒過三巡正要逼你畫押，素來「${pers}」的${nm}竟笑吟吟搖著摺扇踱入席間，順手把一本蓋滿官倉暗戳的私帳拍在案上，眼尾一挑看向臉色鐵青的設局者：「真巧，在下正巧查到貴府去年勾結黑市的舊帳。這桌酒若是吃得不痛快，明兒個《京報》頭版可就有好戲看了。」`),
        choices: [
          { title: fHasCommerce ? "【順勢一唱一和逼對方倒賠違約銀兩與鋪面】聯手反殺盆滿缽滿" : "【順勢一唱一和逼對方當場撕毀偽契並倒賠壓驚銀兩】聯手反殺痛快出氣", meta: `${witProb}%（智謀檢定）· 成則友誼 +7、默契 +8、銀兩 +80、商才 +1、計謀 +1；敗則友誼 +6、計謀 +1`, prob: witProb, action: "evt_frd_f2_s_a" },
          { title: "【趁機壓下密帳換取對手在城中的讓步與人情】以退為進擴大門第勢力", meta: "100% · 友誼 +9 · 權勢 +6 · 聲望 +6 · 計謀 +1", prob: 100, action: "evt_frd_f2_s_b" },
          { title: "【事成後邀他在河舫對飲笑道「欠你一計、來日雙倍奉還」】損友默契渾然天成", meta: "100% · 友誼 +8 · 默契 +8 · 心情 +7 · 銀兩 +50", prob: 100, action: "evt_frd_f2_s_c" }
        ]
      },

      // ==================== STAGE 3: Sworn Confidant (Affinity 70-89) ====================
      f3_gentle: {
        id: "evt_frd_f3_gentle", category: "clan", tone: "blessing",
        title: `莫逆知交 · ${nm}（${archDef.name}）清流聯策破局安民`,
        cg: CG_BANNERS.court,
        desc: `朝堂與藩鎮暗潮洶湧，地方苛稅與漕運積弊已令數郡民怨沸騰。素來「${pers}」的${nm}攜一疊親手勘察三月的戶籍鹽鐵策論登門，神色凝重而誠懇：「單憑一己之力難撼舊黨盤根錯節，可你我如今既有書香清名、又${fHasCommerce ? "通庶務商情" : "深諳坊間民生疾苦"}。若由你補足錢糧實算、由我聯絡清流聯署上陳，或能替這亂世百姓爭來三年喘息之機！」`,
        choices: [
          { title: "【連夜合著《均賦安民十策》呈遞朝野並刊登《京報》】名動九州清流共仰", meta: `${witProb}%（智謀檢定）· 成則友誼 +7、默契 +7、文才 +2、清譽 +8、聲望 +7；敗則友誼 +6、文才 +1、清譽 +5`, prob: witProb, action: "evt_frd_f3_g_a" },
          { title: fHasCommerce ? "【暗中協調沿途商會配合平糶糧價、務求策論落地見效】腳踏實地福澤鄉梓" : "【暗中聯絡鄉紳義倉平糶賑濟、務求策論落地見效】腳踏實地福澤鄉梓", meta: "100% · 友誼 +9 · 默契 +9 · 商才 +1 · 聲望 +6 · 銀兩 +75", prob: 100, action: "evt_frd_f3_g_b" },
          { title: "【替他預留退路並勸其隱去過激彈劾字眼、保二人周全】肝膽相照思慮萬全", meta: "100% · 友誼 +9 · 計謀 +2 · 定力 +7 · 宗族關係 +7", prob: 100, action: "evt_frd_f3_g_c" }
        ]
      },
      f3_bold: {
        id: "evt_frd_f3_bold", category: "clan", tone: "blessing",
        title: `莫逆知交 · ${nm}（${archDef.name}）營帳沙盤共議防務`,
        cg: CG_BANNERS.fief_stronghold,
        desc: `夜色深沉，巡防營帳內火把獵獵。素來「${pers}」的${nm}命親兵退至十丈之外，將繪有九州關隘、駐兵佈防與山匪暗道的機密沙盤攤開在你面前，重重拍上你肩頭：「外頭爾虞我詐，我信不過那幫滿口仁義的滑頭，唯獨信得過你${p.name}！這幅關防佈勢圖連我族叔都沒看過，今日邀你同參，往後兩家守望相助，誰也休想動咱們一根汗毛！」`,
        choices: [
          { title: "【俯身推演關隘地形、補出三處伏兵奇策與糧道接應】雙傑合謀震懾宵小", meta: `${marProb}%（武藝檢定）· 成則友誼 +7、默契 +7、武藝 +2、軍功 +6、聲望 +6；敗則友誼 +6、武藝 +1、軍功 +5`, prob: marProb, action: "evt_frd_f3_b_a" },
          { title: fHasWall ? "【當場承諾兩家塢堡互開糧草軍械通路、立下攻守約】鐵血同盟固若金湯" : "【當場立下危難互通警報、傾力馳援之攻守約】鐵血同盟固若金湯", meta: "100% · 友誼 +9 · 默契 +7 · 權勢 +6 · 宗族關係 +7 · 聲望 +6", prob: 100, action: "evt_frd_f3_b_b" },
          { title: "【大笑舉碗敬他赤誠肝膽、並贈精鍛護心鏡】英雄惜英雄義薄雲天", meta: "100% · 友誼 +9 · 體力 +7 · 心情 +7 · 軍功 +5 · 和睦 +6", prob: 100, action: "evt_frd_f3_b_c" }
        ]
      },
      f3_aloof: {
        id: "evt_frd_f3_aloof", category: "clan", tone: "blessing",
        title: `莫逆知交 · ${nm}（${archDef.name}）竹林烹茶吐露舊秘`,
        cg: CG_BANNERS.study,
        desc: `雨後竹林清氣沁人，素來守口如瓶、「${pers}」的${nm}親自汲泉烹茶，竟罕見地褪去所有防備，緩緩說起自己早年家族蒙冤、隱忍流離的陳年舊痛，並從袖中取出一枚封存十載的秘聞玉牒。他垂眸看著杯中浮沉的翠葉，嗓音清冷卻無比鄭重：「這樁隱秘我藏了十餘載，從未對第二人提起。唯有你，值得我毫無保留。」`,
        choices: [
          { title: "【靜靜傾聽並起誓必助其守密、待時機成熟共雪前恥】千金一諾徹底走進孤高心扉", meta: "100% · 友誼 +7 · 默契 +7 · 清譽 +7 · 定力 +7 · 聲望 +6", prob: 100, action: "evt_frd_f3_a_a" },
          { title: "【細讀秘牒替他抽絲剝繭理出當年的真兇脈絡】以智解憂成為唯一依靠", meta: `${witProb}%（智謀檢定）· 成則友誼 +7、計謀 +2、文才 +1、聲望 +6；敗則友誼 +6、定力 +6`, prob: witProb, action: "evt_frd_f3_a_b" },
          { title: "【續上一盞熱茶輕道「往事已矣，今後你背後尚有我與宗族」】不驚不擾最撫孤心", meta: "100% · 友誼 +9 · 默契 +9 · 心情 +7 · 和睦 +8", prob: 100, action: "evt_frd_f3_a_c" }
        ]
      },
      f3_sly: {
        id: "evt_frd_f3_sly", category: "clan", tone: "tradeoff",
        title: `莫逆知交 · ${nm}（${archDef.name}）密室攤牌互交底牌`,
        cg: CG_BANNERS.canal_caravan,
        desc: `漕幫暗樓頂層紅燈微搖，素來對天下人皆留八分心眼、「${pers}」的${nm}竟主動揮退暗樁，將自己手下的暗線名冊、南北水路暗號與三樁足以震動鄰郡官場的籌碼名錄全數推到你案前。他托腮笑得妖冶卻眼底一片清明：「別裝驚訝了，${p.name}。這亂世裡聰明人多得是，能跟我既算得清利害、又絕不會背後捅刀子的，數來數去也就你一個。敢不敢搭個夥，把${fHasCommerce ? "這半壁商道" : "這州郡黑白兩道的暗線消息"}捏在咱們手裡？」`,
        choices: [
          { title: fHasCommerce ? "【爽快簽下暗股密契、兩家商號情報互通共分厚利】雙狐合謀財源廣進" : "【爽快簽下互助密契、雙方暗線情報互通共謀厚利】雙狐合謀財源廣進", meta: `${comProb}%（商才檢定）· 成則友誼 +7、默契 +7、銀兩 +110、商才 +2、權勢 +6；敗則友誼 +6、商才 +1、銀兩 +50`, prob: comProb, action: "evt_frd_f3_s_a" },
          { title: fHasCommerce ? "【收下名錄並回贈自家商路密信、笑稱互攥把柄方才踏實】勢均力敵最得狐狸敬重" : "【收下名錄並回贈自己掌握的城中暗情密信、笑稱互攥把柄方才踏實】勢均力敵最得狐狸敬重", meta: "100% · 友誼 +9 · 默契 +7 · 計謀 +2 · 聲望 +6", prob: 100, action: "evt_frd_f3_s_b" },
          { title: "【借其情報網順手清剿幾處黑市蠹蟲、既賺清名又得實利】黑白通吃穩紮穩打", meta: "100% · 友誼 +8 · 清譽 +6 · 聲望 +6 · 銀兩 +75", prob: 100, action: "evt_frd_f3_s_c" }
        ]
      },

      // ==================== STAGE 4: Life-and-Death Trust (Affinity 90-100) ====================
      f4_gentle: {
        id: "evt_frd_f4_gentle", category: "clan", tone: "blessing",
        title: `生死託付 · ${nm}（${archDef.name}）兩姓書香百年世交盟`,
        cg: CG_BANNERS.sworn_oath,
        desc: `春風拂過${fHasHall ? "宗祠古柏" : "祖宅舊柏"}，素來「${pers}」的${nm}捧著一卷裝幀莊重的《兩姓世交金蘭譜》親自登門。譜中載明兩家日後子弟互為師友、科場互相舉薦、危難互為庇護之約，更附有他以平生清譽作保的宗門印信。他鄭重拱手長揖，眼底光華溫潤而篤定：「五代十國興衰無常，多少高門轉眼成灰。唯願你我兩族締結百年世交，縱使日後天翻地覆，子孫憑此譜相見，仍當如手足相扶持！」`,
        choices: [
          { title: fHasHall ? "【於祠堂長明燈前鄭重落印、宣告兩族締結百年世交】清流盛譽震動九州" : "【於先祖靈位前鄭重落印、宣告兩族締結百年世交】清流盛譽震動九州", meta: "100% · 友誼封頂 +9 · 默契 +7 · 清譽 +7 · 文才 +2 · 聲望 +7 · 解鎖成就「知交滿天下」", prob: 100, action: "evt_frd_f4_g_a" },
          { title: "【籌資合辦兩姓義塾與藏書樓、惠澤寒門後進子弟】德澤綿長家風大振", meta: "100% · 友誼 +7 · 默契 +7 · 藝才 +2 · 和睦 +7 · 聲望 +7 · 宗族關係 +8 · 解鎖成就「知交滿天下」", prob: 100, action: "evt_frd_f4_g_b" },
          { title: "【將家族孤本與手札回贈存檔、許諾世代互為清流奧援】君子之盟萬載不磨", meta: "100% · 友誼 +7 · 默契 +7 · 定力 +7 · 心情 +8 · 聲望 +7 · 解鎖成就「知交滿天下」", prob: 100, action: "evt_frd_f4_g_c" }
        ]
      },
      f4_bold: {
        id: "evt_frd_f4_bold", category: "clan", tone: "blessing",
        title: `生死託付 · ${nm}（${archDef.name}）歃血虎符亂世互保`,
        cg: CG_BANNERS.war,
        desc: `烽煙漸起於遠郊，素來「${pers}」的${nm}解下腰間象徵親兵調度權的半枚玄鐵虎符，重重按進你掌心，又親自倒滿兩大碗烈酒，目光如炬直視著你：「亂世裡空口白話不值半文錢！這半枚玄鐵符見之如見我本人。日後無論是藩鎮兵變、還是朝廷構陷，只要你遣人送符來，我便是提著腦袋也帶弟兄殺出來護你滿門！幹了這碗，咱們生死同舟！」`,
        choices: [
          { title: "【仰頭飲盡烈酒並將本族信印相換、立下亂世互保死盟】肝膽照九州無人敢犯", meta: "100% · 友誼封頂 +9 · 默契 +7 · 武藝 +2 · 軍功 +7 · 聲望 +7 · 解鎖成就「知交滿天下」", prob: 100, action: "evt_frd_f4_b_a" },
          { title: fHasWall ? "【檢閱兩家聯防護衛並合演陣法、打造亂世鐵壁塢堡】兵威震四境基業穩固" : "【與其共訂兩家聯防暗號與撤退路線、互作亂世鐵壁】兵威震四境基業穩固", meta: "100% · 友誼 +7 · 默契 +7 · 權勢 +8 · 軍功 +7 · 宗族關係 +8 · 解鎖成就「知交滿天下」", prob: 100, action: "evt_frd_f4_b_b" },
          { title: "【握緊虎符沉聲許諾「若君有難，我亦傾族相救絕不退半步」】鐵血赤誠動天地", meta: "100% · 友誼 +7 · 健康 +8 · 定力 +7 · 和睦 +7 · 聲望 +7 · 解鎖成就「知交滿天下」", prob: 100, action: "evt_frd_f4_b_c" }
        ]
      },
      f4_aloof: {
        id: "evt_frd_f4_aloof", category: "clan", tone: "blessing",
        title: `生死託付 · ${nm}（${archDef.name}）千金一諾託付古譜`,
        cg: CG_BANNERS.sworn_oath,
        desc: `秋雪微降，庭前疏竹映月。一向不染凡塵、「${pers}」的${nm}今夜親捧一隻塵封的沉香木匣步入中堂，匣中乃他師門與家傳數代的珍稀秘典、人脈玉簡與一方隱世暗印。他神情清冽卻破天荒地朝你深深一禮，字字清越如玉石相擊：「半生獨行，從不信世間有所謂莫逆。遇見你之後方知，高山流水原來真非虛言。此匣交予你妥存，自此往後，不論隱逸出世或身陷危局，你皆是我此生唯一可託生死之人。」`,
        choices: [
          { title: "【雙手鄭重接過木匣、許諾誓死護其傳承永不負託】高士託孤般之至高信任", meta: "100% · 友誼封頂 +9 · 默契 +7 · 藝才 +2 · 清譽 +7 · 聲望 +7 · 解鎖成就「知交滿天下」", prob: 100, action: "evt_frd_f4_a_a" },
          { title: "【將秘典要義與其切磋印證、共同點亮亂世文脈薪火】雙絕相得益彰傳世千秋", meta: "100% · 友誼 +7 · 默契 +7 · 文才 +2 · 定力 +7 · 心情 +8 · 聲望 +7 · 解鎖成就「知交滿天下」", prob: 100, action: "evt_frd_f4_a_b" },
          { title: (state.mansion?.main_hall || 0) >= 2 ? "【於府中闢出一座靜竹別院永留其名、道明隨時皆有歸處】留一片清淨人間伴知音" : "【於居處留出一間清淨竹軒永留其位、道明隨時皆有歸處】留一片清淨人間伴知音", meta: "100% · 友誼 +7 · 默契 +7 · 健康 +8 · 和睦 +7 · 宗族關係 +8 · 解鎖成就「知交滿天下」", prob: 100, action: "evt_frd_f4_a_c" }
        ]
      },
      f4_sly: {
        id: "evt_frd_f4_sly", category: "clan", tone: "blessing",
        title: `生死託付 · ${nm}（${archDef.name}）黑白雙手共掌九州`,
        cg: CG_BANNERS.official_chancellor,
        desc: `高閣夜風吹動鎏金紗帳，俯瞰${prefName}萬家燈火。素來笑裡藏刀、連枕邊人都未必輕信的「${pers}」${nm}，今夜卻將自己暗中掌控的九州錢莊總契、江湖暗線總冊與一柄從未示人的烏金摺扇盡數置於棋盤中央。他執起一顆黑子落定天元，抬眸望你笑得肆意張揚：「這天下棋局太大，一個人下未免無趣，交給蠢貨又不放心。${p.name}，黑子歸我，白子歸你——咱們聯手，把這亂世翻個底朝天，如何？」`,
        choices: [
          { title: "【執起白子落於星位與他舉杯碰盞、結成九州幕後雙璧】權謀奇略所向披靡", meta: "100% · 友誼封頂 +9 · 默契 +7 · 計謀 +2 · 權勢 +7 · 銀兩 +140 · 聲望 +7 · 解鎖成就「知交滿天下」", prob: 100, action: "evt_frd_f4_s_a" },
          { title: fHasCommerce ? "【與他合資立下貫通南北十三郡的秘密聯號商行】富甲天下兩族共榮" : "【與他合資籌建貫通南北的新興秘密聯號】自此共拓基業兩族共榮", meta: "100% · 友誼 +7 · 默契 +7 · 商才 +2 · 銀兩 +140 · 宗族關係 +8 · 聲望 +7 · 解鎖成就「知交滿天下」", prob: 100, action: "evt_frd_f4_s_b" },
          { title: "【笑接烏金摺扇約法三章「外事聯手、內不負義」】奇謀相伴亦守心中底線", meta: "100% · 友誼 +7 · 默契 +7 · 魅力 +2 · 清譽 +8 · 定力 +8 · 聲望 +7 · 解鎖成就「知交滿天下」", prob: 100, action: "evt_frd_f4_s_c" }
        ]
      }
    };

    const key = `f${stageNum}_${archDef.id}`;
    const tpl = events[key] || events.f1_gentle;
    return {
      ...tpl,
      targetNpcId: npc.id,
      friendshipStageKey: "f" + stageNum,
      friendshipArch: archDef.id,
      friendshipStageTitle: stageDef.title
    };
  }

  // Generate status- & stat-matched interactive events triggered by Jingbao newspaper intelligence clues (7 categories x 3 choices = 21 actions)
  function generateGazetteLeadEvent(state, clue) {
    if (!state || !clue) return null;
    const p = state.player;
    const pref = (state.prefectures || []).find(pr => pr.id === (clue.prefId || state.currentPrefId)) || (state.prefectures || [])[0];
    const prefName = pref ? pref.name : "郡城";
    const luckyBoost = (p.gifts || []).includes("吉星高照") ? 6 : 0;
    const litProb = Math.min(86, Math.max(22, Math.round(18 + p.stats.lit * 0.60 + p.stats.sch * 0.14 + luckyBoost)));
    const marProb = Math.min(86, Math.max(22, Math.round(18 + p.stats.mar * 0.60 + p.stats.sch * 0.14 + luckyBoost)));
    const comProb = Math.min(86, Math.max(22, Math.round(18 + p.stats.com * 0.58 + p.stats.sch * 0.16 + luckyBoost)));
    const artProb = Math.min(86, Math.max(22, Math.round(18 + p.stats.art * 0.60 + p.stats.cha * 0.12 + luckyBoost)));
    const witProb = Math.min(86, Math.max(22, Math.round(18 + (p.stats.lit + p.stats.sch) * 0.37 + luckyBoost)));
    const medProb = Math.min(88, witProb + ((p.skills || []).includes("杏林妙手") ? 12 : 0));
    const lawProb = Math.min(86, Math.max(22, Math.round(16 + (p.stats.lit + p.stats.sch) * 0.36 + Math.max(p.officialRank || 0, p.retiredOfficial?.rank || 0) * 3 + luckyBoost)));

    // 1. Official & Gentry Salon Celebrity Clue (replaces instant direct visit)
    if (clue.id === "lead_social") {
      const npc = (state.npcs || []).find(n => n.id === clue.npcId && n.alive) || null;
      if (!npc) return null;
      const occName = (typeof OCCUPATION_CATALOG !== "undefined" && OCCUPATION_CATALOG[npc.occId]) ? OCCUPATION_CATALOG[npc.occId].name : "名士";
      const venue = clue.venue || "清風茶軒";
      const activity = clue.activity || "雅集清談";
      const npcPref = (state.prefectures || []).find(pr => pr.id === npc.prefId);
      const spotPref = npcPref ? npcPref.name : prefName;
      const isMet = !!npc.met;
      let checkProb = witProb;
      let checkLabel = "才識檢定";
      let cgImg = CG_BANNERS.teahouse_salon;
      let statKey = "lit";
      if (npc.occId === "occ_general") {
        checkProb = marProb; checkLabel = "武藝兵謀檢定"; cgImg = CG_BANNERS.hunting_ground; statKey = "mar";
      } else if (npc.occId === "occ_official") {
        checkProb = witProb; checkLabel = "政論智謀檢定"; cgImg = CG_BANNERS.other_official; statKey = "sch";
      } else if (npc.occId === "occ_noble") {
        checkProb = p.stats.art >= p.stats.lit ? artProb : litProb;
        checkLabel = p.stats.art >= p.stats.lit ? "風雅藝才檢定" : "詩文才學檢定";
        cgImg = CG_BANNERS.garden_banquet;
        statKey = p.stats.art >= p.stats.lit ? "art" : "lit";
      } else if (npc.occId === "occ_courtesan") {
        checkProb = artProb; checkLabel = "音律藝才檢定"; cgImg = CG_BANNERS.opera_playhouse; statKey = "art";
      } else if (["occ_pawnbroker", "occ_graincloth", "occ_broker", "occ_peddler"].includes(npc.occId)) {
        checkProb = comProb; checkLabel = "商略行情檢定"; cgImg = CG_BANNERS.market; statKey = "com";
      } else if (["occ_healer", "occ_diviner"].includes(npc.occId)) {
        checkProb = medProb; checkLabel = "醫理見識檢定"; cgImg = CG_BANNERS.apothecary_hall; statKey = "lit";
      } else {
        checkProb = witProb; checkLabel = "機變見識檢定"; cgImg = CG_BANNERS.teahouse_salon; statKey = "sch";
      }
      const statCn = { lit: "文才", mar: "武藝", com: "商才", art: "藝才", sch: "計謀" }[statKey] || "文才";
      const desc = isMet
        ? `循著《京報》刊載的名流行蹤，你於${spotPref}「${venue}」恰遇故友「${occName}」${npc.name}（${npc.personality || "沉穩儒雅"}）正與座客${activity}。遠遠瞥見你進門，${npc.name}眉梢微展，抬手示意身旁留了半席空位。座中官紳商賈往來不絕，談鋒正健，既是續舊之良機，亦是一場無聲較量氣度與真本事的雅集。`
        : `你按《京報》線索尋至${spotPref}「${venue}」，只見檐下燈影微明，聞名一方的「${occName}」${npc.name}（${npc.personality || "沉穩儒雅"} · ${npc.temperament || "氣度不凡"}）果真在席中主持${activity}。門外賓客俱須憑實打實的門第與才名方能入內，貿然上前套近乎只會遭人冷待；你理好衣襟步入軒中，正思量如何借席間話題恰到好處地與其搭上話頭。`;
      return {
        id: "evt_jb_social",
        category: "gazette",
        tone: "tradeoff",
        title: `京報線索 · ${venue}${isMet ? "雅集重逢" : "循跡遇"}${npc.name}`,
        cg: cgImg,
        desc,
        gazetteLeadId: clue.id,
        targetNpcId: npc.id,
        leadStatKey: statKey,
        leadWasMet: isMet,
        choices: [
          {
            title: isMet
              ? `【順著席間議題與${npc.name}一唱一和、力壓全座】以真才實學共揚清名`
              : `【借席間${activity}之題切入對答、展露匹配其圈層的真才實學】憑實力贏得青眼結識`,
            meta: `${checkProb}%（${checkLabel}）· 成則${isMet ? "友誼 +5、默契 +3" : "正式結識並友誼 +4"}、聲望 +4（${statCn}<80時偶有感悟+1）；敗則失色遇冷、心情 -4、聲望 -2`,
            prob: checkProb,
            action: "evt_jb_soc_impress"
          },
          {
            title: isMet
              ? `【不搶鋒芒，待散席後邀${npc.name}移步廊下烹茶敘舊】細水長流穩固交情`
              : `【按禮數於旁奉茶致意、投其所好溫和攀談】循序漸進結下初識之緣`,
            meta: `100% · ${isMet ? "友誼 +3 · 默契 +2" : "正式結識並友誼 +2"} · 清譽 +2 · 心情 +2 · 聲望 +2`,
            prob: 100,
            action: "evt_jb_soc_polite"
          },
          {
            title: `【暫不急於登前攀談，於角落靜觀席中人脈往來與言外風聲】先蓄籌碼再圖後效`,
            meta: `100% · 定力 +3 · 心情 +2${state.revenge?.resolved ? "" : "（若血仇未雪，有機率聽得黑風寨線索）"}`,
            prob: 100,
            action: "evt_jb_soc_observe"
          }
        ]
      };
    }

    // 2. Front-Page Editorial Debate & Submission Clue
    if (clue.id === "lead_editorial") {
      const topic = clue.topic || "時政論說";
      const edTitle = clue.refTitle || "時政社論";
      const isBizTopic = ["ed_salt_commerce", "ed_steamer_canal"].includes(clue.subtype);
      const salonProb = isBizTopic ? comProb : litProb;
      const salonCheckLabel = isBizTopic ? "商才檢定" : "文才檢定";
      const inOffice = (p.officialRank || 0) >= 1;
      return {
        id: "evt_jb_editorial",
        category: "gazette",
        tone: "tradeoff",
        title: `京報論說線索 · 「${topic}」清議交鋒`,
        cg: CG_BANNERS.jingbao_press,
        desc: `本期《京報》頭版一篇《${edTitle}》刊出後，${prefName}的書院茶社與商會公所頓時議論蜂起。報館主筆放出話來，凡言之有物、出身與學識足以服眾者，其駁論或補策皆可擇優刊登次期「來稿選錄」；城中士紳商賈亦正為此題聚議分歧，正是你憑自身門第與見解發聲立名的契機。`,
        gazetteLeadId: clue.id,
        leadSubtype: clue.subtype || "ed_exam_merit",
        leadRefTitle: edTitle,
        choices: [
          {
            title: `【連夜援筆撰寫實務策論投寄《京報》館】爭登清議頭欄揚名九州`,
            meta: `${witProb}%（智謀文策檢定）· 成則清譽 +3、聲望 +4、薄酬 +25兩${inOffice ? "、政績 +3" : ""}（文才<82時偶悟+1）；敗則退稿徒耗心力、心情 -3`,
            prob: witProb,
            action: "evt_jb_ed_submit"
          },
          {
            title: isBizTopic
              ? `【親赴沿江商會公所就鹽鐵轉運之弊展開實務辯論】以實帳算術折服眾商`
              : `【步入郡城清議書院與諸位名士舉子當面切磋】舌戰群儒立清流風骨`,
            meta: `${salonProb}%（${salonCheckLabel}）· 成則清譽 +3、聲望 +4${isBizTopic ? "、薄酬 +30兩" : ""}（${isBizTopic ? "商才" : "計謀"}<82時偶悟+1）；敗則聲望 -1、心情 -3`,
            prob: salonProb,
            action: "evt_jb_ed_salon"
          },
          {
            title: `【不爭口舌之快，細拆社論背後的政策風向以調整自家籌謀】靜水深流先佔便宜`,
            meta: `100% · 定力 +3 · 心情 +2`,
            prob: 100,
            action: "evt_jb_ed_apply"
          }
        ]
      };
    }

    // 3. Telegraphic Dispatch Clue (Disaster Relief / Rebel Border War / Overseas Port Commerce)
    if (clue.id === "lead_telegraph") {
      const mode = clue.subtype || "port";
      if (mode === "disaster") {
        const dName = clue.disasterName || "天災";
        return {
          id: "evt_jb_telegraph_disaster",
          category: "gazette",
          tone: "tradeoff",
          title: `京報急電線索 · ${prefName}「${dName}」義賑平糶`,
          cg: CG_BANNERS.tax_street,
          desc: `《京報》前線急電甫一貼出，${prefName}因「${dName}」導致街市糧緊、災民惶然。城中幾家大糧商已蠢蠢欲動打算囤糧抬價，地方官署則焦頭爛額四處籌銀調米。你既早一步讀透電報細情，又身具相應門第與籌算手腕，此刻正是搶在流言失控前插手救局的關鍵時刻。`,
          gazetteLeadId: clue.id,
          leadSubtype: "disaster",
          leadPrefId: clue.prefId || state.currentPrefId,
          choices: [
            {
              title: `【自墊本銀搶先調糧平價糶賣、正面壓制奸商哄抬】仗義疏財博取朝野盛讚`,
              meta: `${comProb}%（商才檢定）· 墊銀 60兩（不足按現銀）· 成則清譽 +5、聲望 +5${(p.officialRank || 0) >= 1 ? "、政績 +3" : ""}；敗則運道受阻清譽 +2、心情 -3`,
              prob: comProb,
              action: "evt_jb_tel_act"
            },
            {
              title: `【聯絡官署與鄰郡友好世家合組義賑隊分擔糧責】同舟共濟穩妥施惠`,
              meta: `100% · 清譽 +3 · 聲望 +4${(p.officialRank || 0) >= 1 ? " · 政績 +2" : ""} · 隨機非匪世家關係 +4`,
              prob: 100,
              action: "evt_jb_tel_coord"
            },
            {
              title: `【比對電報災情與沿江糧道帳冊、核查是否有人藉災貪墨】暗握把柄留作後著`,
              meta: `100% · 定力 +3 · 聲望 +1`,
              prob: 100,
              action: "evt_jb_tel_intel"
            }
          ]
        };
      }
      if (mode === "rebel") {
        return {
          id: "evt_jb_telegraph_rebel",
          category: "gazette",
          tone: "crisis",
          title: `京報軍電線索 · ${prefName}叛部渡口暗流`,
          cg: CG_BANNERS.war,
          desc: `《京報》邊鎮專電披露${prefName}叛部正於渡口集結轉運私糧，官軍哨探雖察其跡卻一時兵力分散。你反覆推敲電文中提及的河道時辰與山隘位置，察覺叛軍補給線正露出一處轉瞬即逝的空檔；憑你如今的身分與武略見識，足以遞策軍前或率幹練人手伺機截斷其走私暗線。`,
          gazetteLeadId: clue.id,
          leadSubtype: "rebel",
          leadPrefId: clue.prefId || state.currentPrefId,
          choices: [
            {
              title: `【趁夜親率精銳或聯同官哨突襲叛軍渡口走私糧船】出奇制勝立邊防實功`,
              meta: `${marProb}%（武藝檢定）· 成則軍功 +5、聲望 +4、繳獲銀 +55兩（武藝<82時偶悟+1${state.revenge?.resolved ? "" : "；未雪仇有機率獲暗線"}）；敗則遇伏掛彩健康 -6、體力 -9、心情 -4`,
              prob: marProb,
              action: "evt_jb_tel_act"
            },
            {
              title: `【整理詳實地形與糧道線索呈送州郡守備並共商合圍】協防地方不冒孤險`,
              meta: `100% · 軍功 +3 · 聲望 +4 · 清譽 +2 · 隨機非匪世家關係 +4`,
              prob: 100,
              action: "evt_jb_tel_coord"
            },
            {
              title: `【暗中抄錄邊防電報異動與各鎮糧價關聯、預先佈置自家商道防線】居安思危`,
              meta: `100% · 定力 +3 · 聲望 +1`,
              prob: 100,
              action: "evt_jb_tel_intel"
            }
          ]
        };
      }
      const cheapNm = clue.cheapGoodName || "江南絲綢";
      const hotNm = clue.hotGoodName || "西域香料";
      return {
        id: "evt_jb_telegraph_port",
        category: "gazette",
        tone: "tradeoff",
        title: `京報商電線索 · 域外商埠「${cheapNm}／${hotNm}」行情突變`,
        cg: CG_BANNERS.steamer_wharf,
        desc: `海西商埠專電搶先半日傳入郡城：大批南洋與西域商舶抵港搶購「${hotNm}」，而「${cheapNm}」則因集中卸貨壓倉急跌。市面多數小商尚未反應過來，碼頭牙行卻已暗流湧動，既有真貨急拋，亦混著奸商趁亂開出的虛假提貨單。`,
        gazetteLeadId: clue.id,
        leadSubtype: "port",
        leadRefTitle: `${cheapNm}／${hotNm}`,
        choices: [
          {
            title: `【親赴牙行核驗艙單、押本 60 兩搶簽「${cheapNm}」低買高轉短單】承擔市況風險搏取差利`,
            meta: `押本 60兩 · ${comProb}%（商才檢定）· 成則收回 +105兩（淨利 +45兩）、聲望 +3（商才<82時偶悟+1）；敗則誤簽滯單僅回 20兩（淨蝕 -40兩）、心情 -3`,
            prob: comProb,
            costSilver: 60,
            action: "evt_jb_tel_act"
          },
          {
            title: `【攜專電消息尋相熟世家商幫合資分攤艙位、穩賺居間薄佣】互利共贏低險生財`,
            meta: `100% · 銀兩 +25兩 · 聲望 +3 · 隨機非匪世家關係 +4`,
            prob: 100,
            action: "evt_jb_tel_coord"
          },
          {
            title: `【不急於下場博弈，先記錄外港商舶抵離週期與各行市暗盤規律】蓄勢待時`,
            meta: `100% · 定力 +3 · 聲望 +1`,
            prob: 100,
            action: "evt_jb_tel_intel"
          }
        ]
      };
    }

    // 4. Street-Level Society News Clue (grounded for Tier 0+ commoners and gentry alike)
    if (clue.id === "lead_society") {
      const sub = clue.subtype || "soc_tea_poem";
      const newsTitle = clue.refTitle || "坊市奇聞";
      let stepProb = witProb;
      let stepLabel = "智謀檢定";
      let statKey = "sch";
      let cgImg = CG_BANNERS.market;
      let sceneText = `你順著《京報》市井新聞「${newsTitle}」的來稿線索走訪${prefName}坊市，正撞見街坊商賈聚在一處議論此事。當事掌櫃與幾名街頭好手正犯難如何收場，見你神色沉穩、舉止合度，紛紛側目看過來。`;
      let choice1Title = `【上前點破關鍵、露一手真本事幫現場解圍】贏得坊間喝采與酬謝`;
      if (sub === "soc_tea_poem" || sub === "soc_academy_debate") {
        stepProb = litProb; stepLabel = "文才檢定"; statKey = "lit"; cgImg = CG_BANNERS.teahouse_salon;
        sceneText = `你循《京報》「${newsTitle}」尋至${prefName}茶樓酒肆，果見廳中懸著徵詩論策的木牌，幾名寒門書生與富商東家正圍案爭鋒。茶博士笑迎進門，道凡自認胸藏筆墨者皆可即席題詠或駁論，勝者免茶資更有東家贈銀。`;
        choice1Title = `【拂袖提筆當眾應題和詩論策】以錦繡文章折服滿座`;
      } else if (sub === "soc_pawn_inkstone" || sub === "soc_fake_bill" || sub === "soc_night_steamer" || sub === "soc_beggar_ledger") {
        stepProb = comProb; stepLabel = "商才檢定"; statKey = "com"; cgImg = sub === "soc_night_steamer" ? CG_BANNERS.steamer_wharf : CG_BANNERS.market;
        sceneText = `你按《京報》「${newsTitle}」所載走進${prefName}西市商號與渡口，正逢掌櫃對著一疊可疑銀票、流當舊物與殘缺貨帳眉頭緊鎖。亂世坊間魚龍混雜，若能幫其辨明真偽、理順帳目，既能掙筆實在酬銀，亦能贏得商行口碑。`;
        choice1Title = `【細查印紋貨色與帳腳破綻、替掌櫃當場辨偽理帳】憑好眼力掙實利口碑`;
      } else if (sub === "soc_herb_charity") {
        stepProb = medProb; stepLabel = "醫理文才檢定"; statKey = "lit"; cgImg = CG_BANNERS.apothecary_hall;
        sceneText = `你循《京報》「${newsTitle}」來到${prefName}濟世藥堂外，只見領藥的搬運腳夫排成長龍，老郎中忙得汗透青衫，連藥方登記與藥材配伍都險些出岔。你見狀立於廊下，正可憑自身識字辨藥之能上前搭手。`;
        choice1Title = `【挽袖協助分揀藥材、核對藥方並安撫候診坊眾】義舉贏得街坊交口稱讚`;
      } else if (sub === "soc_opera_star") {
        stepProb = artProb; stepLabel = "藝才檢定"; statKey = "art"; cgImg = CG_BANNERS.opera_playhouse;
        sceneText = `你依《京報》「${newsTitle}」步入${prefName}丹桂戲樓，紅燈高掛、鑼鼓初歇，頭牌男旦剛下台歇息，茶座間幾位戲迷卻因曲牌宮調爭得面紅耳赤，連戲班管事也在旁為難如何打圓場。`;
        choice1Title = `【輕叩茶盞點出崑腔板眼精妙處、替名伶解圍圓場】知音之譽傳遍戲園`;
      }
      const statCn = { lit: "文才", com: "商才", art: "藝才", sch: "計謀" }[statKey] || "計謀";
      return {
        id: "evt_jb_society",
        category: "gazette",
        tone: "blessing",
        title: `京報市井線索 · ${newsTitle}`,
        cg: cgImg,
        desc: sceneText,
        gazetteLeadId: clue.id,
        leadSubtype: sub,
        leadStatKey: statKey,
        leadRefTitle: newsTitle,
        choices: [
          {
            title: choice1Title,
            meta: `${stepProb}%（${stepLabel}）· 成則酬銀 +22兩、清譽 +3、聲望 +4、心情 +3（${statCn}<76時偶悟+1；有機緣結識市井人物）；敗則插手失利、心情 -3`,
            prob: stepProb,
            action: "evt_jb_socnews_stepin"
          },
          {
            title: `【不圖顯擺風頭，默默搭手幫忙維持秩序與跑腿照應】務實積攢街坊好感`,
            meta: `100% · 茶錢 +10兩 · 清譽 +2 · 聲望 +2 · 心情 +2`,
            prob: 100,
            action: "evt_jb_socnews_help"
          },
          {
            title: `【退坐茶棚點壺粗茶、靜聽坊間三教九流閒話收集暗情】於煙火處聽風辨向`,
            meta: `100% · 定力 +2 · 心情 +2${state.revenge?.resolved ? "" : "（治安／當鋪／渡口案於血仇未雪時有機會得黑風寨線索）"}`,
            prob: 100,
            action: "evt_jb_socnews_listen"
          }
        ]
      };
    }

    // 5. Commerce Steamer Schedule / Theater Playbill Clue
    if (clue.id === "lead_commerce") {
      const mode = clue.subtype || "theater";
      const refTitle = clue.refTitle || (mode === "steamer" ? "沿江商輪航線" : "城中戲園新戲");
      if (mode === "steamer") {
        return {
          id: "evt_jb_commerce_steamer",
          category: "gazette",
          tone: "tradeoff",
          title: `京報船期線索 · ${refTitle}急艙商機`,
          cg: CG_BANNERS.steamer_wharf,
          desc: `你按《京報》船期表算準啟碇時辰趕至江岸碼頭，只見「${refTitle}」正升火待發，汽笛隱隱作響。原來有一家外郡商號臨行退了半艙急位，船老大為免空艙虧損願折價轉讓，然而江面風汛未定，關津查驗亦須過硬的算帳與交涉本事。`,
          gazetteLeadId: clue.id,
          leadSubtype: "steamer",
          leadRefTitle: refTitle,
          choices: [
            {
              title: `【押銀 55 兩搶下特價急艙並押運緊俏輕貨轉手】借輪船時效搏取差利`,
              meta: `押本 55兩 · ${comProb}%（商才檢定）· 成則實收 +100兩（淨利 +45兩）、聲望 +3（商才<82時偶悟+1）；敗則風阻壓價僅回 20兩（淨虧 -35兩）、心情 -3`,
              prob: comProb,
              costSilver: 55,
              action: "evt_jb_com_bold"
            },
            {
              title: `【僅搭少許樣貨試運並於船頭請船商共飲、摸熟沿江轉運門路】穩健拓網`,
              meta: `100% · 淨利 +22兩 · 聲望 +2`,
              prob: 100,
              action: "evt_jb_com_steady"
            },
            {
              title: `【站在棧橋詳記各幫卸貨品類與水關稅率、留作日後行市參照】暗蓄商情`,
              meta: `100% · 定力 +3 · 心情 +2`,
              prob: 100,
              action: "evt_jb_com_watch"
            }
          ]
        };
      }
      const socialTier = (typeof GameEngine !== "undefined" && GameEngine.getSocialStatus) ? GameEngine.getSocialStatus(state).tier : 0;
      const seatDesc = socialTier >= 2 ? "憑著郡中望戶以上的體面，管事殷勤引你登上二樓珠簾雅廂" : "你買了張池座清茶票，於熱鬧紛呈的堂下找了個視線絕佳的位子坐定";
      return {
        id: "evt_jb_commerce_theater",
        category: "gazette",
        tone: "blessing",
        title: `京報戲碼線索 · ${refTitle}觀戲際遇`,
        cg: CG_BANNERS.opera_playhouse,
        desc: `循著《京報》戲碼預告，你赴園觀賞壓軸劇目「${refTitle}」。${seatDesc}。台上水袖翻飛、鑼鼓鏗鏘，唱到緊要處，滿堂喝采此起彼落；中場歇息時，戲班班主與幾位雅客正就劇本尾聲改編與曲韻拿捏低聲商議。`,
        gazetteLeadId: clue.id,
        leadSubtype: "theater",
        leadRefTitle: refTitle,
        choices: [
          {
            title: `【趁中場品茶之際妙論唱詞立意與節奏轉折】以過人雅藝贏得滿席讚賞`,
            meta: `${artProb}%（藝才檢定）· 成則心情 +4、清譽 +2、聲望 +4（藝才<82時偶悟+1）；敗則評曲失準、心情 -2`,
            prob: artProb,
            action: "evt_jb_com_bold"
          },
          {
            title: `【安心聽完整本好戲並隨手打賞後台班底茶錢】雅俗共賞愉悅身心`,
            meta: `100% · 耗銀 15兩（不足免耗）· 心情 +4 · 清譽 +2 · 聲望 +2`,
            prob: 100,
            action: "evt_jb_com_steady"
          },
          {
            title: `【借聽戲之名留心觀察周遭官紳商客的私下交頭接耳】於絲竹聲裡窺知風向`,
            meta: `100% · 定力 +3 · 心情 +2`,
            prob: 100,
            action: "evt_jb_com_watch"
          }
        ]
      };
    }

    // 6. Imperial Court Gazette & Memorial Excerpt Clue (Officials / Tier 2+ Only)
    if (clue.id === "lead_court") {
      const memTitle = clue.refTitle || "朝臣奏摺政務";
      const memAuthor = clue.author || "朝堂堂官";
      return {
        id: "evt_jb_court",
        category: "gazette",
        tone: "tradeoff",
        title: `京報宮門抄線索 · 因應「${memTitle}」`,
        cg: CG_BANNERS.edict_gate,
        desc: `你細讀《京報》後半版摘錄的宮門抄與${memAuthor}《${memTitle}》，一眼便看出朝廷近月即將在倉儲、關津或地方吏治上動真格。尋常百姓看過只作談資，而你憑現有官身或郡中望戶門第，既摸得到衙署與清流脈絡，更可搶在公文下達州郡之前未雨綢繆、借勢建功。`,
        gazetteLeadId: clue.id,
        leadRefTitle: memTitle,
        choices: [
          {
            title: `【順應奏摺主旨連夜草擬地方實務條陳、托官脈呈遞州署與部堂】切中時弊博取考課嘉許`,
            meta: `${lawProb}%（政略法理檢定）· 成則${(p.officialRank || 0) >= 1 ? "政績 +4、" : ""}清譽 +4、聲望 +4、忌憚 -4（計謀<82時偶悟+1）；敗則留中不發定力 +1、心情 -4`,
            prob: lawProb,
            action: "evt_jb_crt_memorial"
          },
          {
            title: `【搶先整頓本郡門下倉帳稅契、配合新詔公開示信於地方】務實穩健樹立清名`,
            meta: `100% · ${(p.officialRank || 0) >= 1 ? "政績 +3 · " : ""}清譽 +3 · 聲望 +3 · 忌憚 -3`,
            prob: 100,
            action: "evt_jb_crt_align"
          },
          {
            title: `【暗中盤點奏摺背後牽涉的朝堂派系與州郡利益網】以靜制動化險為夷`,
            meta: `100% · 權勢 +2 · 忌憚 -3 · 定力 +2`,
            prob: 100,
            action: "evt_jb_crt_probe"
          }
        ]
      };
    }

    // 7. Literary Supplement Poetry & Essay Exchange Clue
    if (clue.id === "lead_literary") {
      const litTitle = clue.refTitle || "《江樓夜雨聽鐘》";
      const isArt = clue.leadStatKey === "art";
      const checkProb = isArt ? artProb : litProb;
      const checkLabel = isArt ? "藝才檢定" : "文才檢定";
      const statCn = isArt ? "藝才" : "文才";
      return {
        id: "evt_jb_literary",
        category: "gazette",
        tone: "blessing",
        title: `京報副刊線索 · 唱和${litTitle}`,
        cg: CG_BANNERS.study,
        desc: `本期《京報》文藝副刊所載佳作${litTitle}在城中書肆茶寮一時洛陽紙貴，副刊編輯更於文末附啟：凡依原韻續賦和詩、題畫補記或撰精闢短評寄至報館者，擇優刊登下期副刊並致薄酬。憑你積累的${statCn}功底，正可借此筆墨雅事一展胸襟。`,
        gazetteLeadId: clue.id,
        leadStatKey: isArt ? "art" : "lit",
        leadRefTitle: litTitle,
        choices: [
          {
            title: isArt ? `【磨墨展箋依其意境配成小品題畫、寄送報館副刊評選】筆墨生輝揚名文苑` : `【依原韻精斟字句賦和詩短評、投寄報館爭登副刊頭條】以才情贏得士林交譽`,
            meta: `${checkProb}%（${checkLabel}）· 成則清譽 +4、聲望 +4、稿酬 +22兩、心情 +4（${statCn}<82時偶悟+1）；敗則落選退稿、心情 -2`,
            prob: checkProb,
            action: "evt_jb_lit_reply"
          },
          {
            title: `【循副刊線索赴城中墨莊茶寮與同好文士清談雅評】不求虛名只覓同頻知音`,
            meta: `100% · 心情 +4 · 清譽 +2 · 聲望 +2`,
            prob: 100,
            action: "evt_jb_lit_gather"
          },
          {
            title: `【將佳作精抄批註置於自家書案、留與族中後輩臨摹涵養】文脈傳家靜養心氣`,
            meta: `100% · 定力 +3 · 和睦 +3（6至14歲幼輩${statCn}<55時有機率開竅+1，否則心情 +3）`,
            prob: 100,
            action: "evt_jb_lit_copy"
          }
        ]
      };
    }

    return null;
  }

  // Generate an auto-triggered interactive seasonal festival event on the festival day
  function generateFestivalEvent(state, fest, hasInviteCands = false) {
    if (!state || !fest) return null;
    const p = state.player;
    const pref = (state.prefectures || []).find(pr => pr.id === state.currentPrefId) || (state.prefectures || [])[0];
    const prefName = pref ? pref.name : "郡城";
    const spouses = (state.npcs || []).filter(n => n.alive && (n.isSpouse || n.isSideConsort));
    const closeFriend = (state.npcs || []).find(n => n.alive && n.followed && n.met && !(n.clanId === "clan_bandit" && !state.revenge?.resolved));
    const companionName = spouses.length ? spouses[0].name : (closeFriend ? closeFriend.name : null);
    const livingKids = (state.children || []).filter(c => c.alive && !c.expelled && !c.splitOut && !c.inPalace);
    const familyPhrase = companionName
      ? `府中${spouses.length ? `正側室「${companionName}」` : `知交「${companionName}」`}${livingKids.length ? `與 ${livingKids.length} 位子嗣` : ""}`
      : (livingKids.length ? `府中 ${livingKids.length} 位子嗣與僕役` : `${state.clanName}內外`);

    const sceneMap = {
      fest_lantern: {
        cg: CG_BANNERS.festival_lantern,
        title: `歲時佳節 · 正月上元燈會`,
        desc: `正月十五暮色初降，${prefName}十里長街已懸滿走馬宮燈與魚龍彩棚，鼓樂笙歌隔牆可聞。${familyPhrase}正於簷下添燈備酒，盼著家主${p.name}一聲令下，是依古禮廣懸燈彩同遊長街，還是闔府煮一鍋桂花元宵簡樸團圓。`,
        simpleMeta: "免費 · 100% · 心情 +8 · 後宅和睦 +6 · 聲望 +5 · 情意 +6 · 親友與子嗣好感 +3",
        grandExtra: "情意 +8"
      },
      fest_qingming: {
        cg: CG_BANNERS.ancestral_tomb,
        title: `歲時佳節 · 三月清明祭祖`,
        desc: `三月煙雨微潤，山坡柳色新青，又值歲時清明掃墓祭祖之期。宗祠香案早已拂拭一新，${familyPhrase}皆換上素淨青衫候在庭前，待家主${p.name}主持焚香告慰先考先父英靈，修葺祖塋以固家族根脈。`,
        simpleMeta: "免費 · 100% · 心情 +8 · 後宅和睦 +6 · 聲望 +5 · 清譽 +2 · 親友與子嗣好感 +3",
        grandExtra: "清譽 +4 · 享宗祠靈位與祖塋風水額外聲望庇蔭"
      },
      fest_dragonboat: {
        cg: CG_BANNERS.canal_caravan,
        title: `歲時佳節 · 五月端午賽舟`,
        desc: `五月初五榴花似火，江畔龍舟鼓聲震天，街巷門楣皆懸滿艾草菖蒲。管事已備好雄黃清酒與五彩香囊，${familyPhrase}精神振奮，正請示家主${p.name}是盛辦競渡犒賞府眾、驅邪強身，抑或府中包粽清賞度過端陽。`,
        simpleMeta: "免費 · 100% · 心情 +8 · 健康 +6 · 後宅和睦 +6 · 聲望 +5 · 親友與子嗣好感 +3",
        grandExtra: "健康 +7 · 傷病消減 · 部曲士氣 +8"
      },
      fest_midautumn: {
        cg: CG_BANNERS.garden_banquet,
        title: `歲時佳節 · 八月中秋團圓宴`,
        desc: `八月十五碧空如洗，一輪明月高懸飛簷之上，庭院丹桂幽香陣陣。花廳已陳開月餅瓜果與陳年桂花釀，${familyPhrase}望月笑談，正待家主${p.name}入席主持團圓夜宴，共敘門閥情誼。`,
        simpleMeta: "免費 · 100% · 心情 +8 · 後宅和睦 +6 · 聲望 +5 · 清譽 +2 · 親友與子嗣好感 +3",
        grandExtra: "清譽 +5 · 親友好感大幅提升"
      },
      fest_newyear: {
        cg: CG_BANNERS.mansion_courtyard,
        title: `歲時佳節 · 臘月除夕守歲`,
        desc: `歲律將更，府門桃符已換新紅，庭中炭盆噼啪作響，遠處街坊爆竹聲此起彼落。${familyPhrase}與府中僕役齊聚正堂守歲拜年，盼著家主${p.name}頒發壓歲紅封、共話來年族運長興。`,
        simpleMeta: "免費 · 100% · 心情 +8 · 後宅和睦 +6 · 聲望 +5 · 清譽 +2 · 親友與子嗣好感 +3",
        grandExtra: "清譽 +4 · 闔府領壓歲紅封"
      }
    };
    const cfg = sceneMap[fest.id] || sceneMap.fest_lantern;
    const canGrand = (state.resources?.silver || 0) >= fest.cost;
    return {
      id: `evt_auto_${fest.id}`,
      category: "clan",
      tone: "blessing",
      title: cfg.title,
      cg: cfg.cg,
      festivalId: fest.id,
      festivalMonth: state.date.month,
      desc: cfg.desc,
      choices: [
        {
          title: `【簡樸家宴 · 溫馨過節】備清茶家常菜餚，與府中眾人平實共度${fest.name}`,
          meta: cfg.simpleMeta,
          prob: 100,
          action: "evt_fest_simple"
        },
        {
          title: `【盛辦${fest.name} · 依古禮大慶】廣設儀席犒賞闔府（需銀 ${fest.cost} 兩${canGrand ? "" : " · 銀兩不足"}）`,
          meta: `耗銀 ${fest.cost} 兩 · 100% · 聲望 +${fest.rep} · 心情 +${fest.mood} · 後宅和睦 +7 · 親友好感 +${fest.aff} · 子嗣親情 +6 · ${cfg.grandExtra}`,
          costSilver: fest.cost,
          prob: 100,
          action: "evt_fest_grand"
        },
        {
          title: `【專心族務 · 暫緩節儀】婉謝繁文縟節先理要務（本月內仍可自側欄補辦）`,
          meta: "免費 · 100% · 體力 +7 · 定力 +4 · 保留本月補辦資格",
          prob: 100,
          action: "evt_fest_skip"
        },
        ...(hasInviteCands ? [{
          title: `【邀約親友共遊${fest.name} · 賞景或把酒共歡】自選知交好友或心上人同遊過節`,
          meta: "清遊 30 兩 / 把酒共歡 50 兩 · 朋友或愛戀對象皆可邀約，把酒暢飲有機會因醉觸發親密事件",
          prob: 100,
          action: "evt_fest_invite_pick"
        }] : [])
      ]
    };
  }

  // Generate an interactive drunken temptation event during a festival companion drinking outing
  function generateFestivalDrunkEvent(state, fest, npc, isFriendOnly = false) {
    if (!state || !fest || !npc) return null;
    const p = state.player;
    const nm = npc.name;
    const voice = getVoice(npc.personality);
    const quote = isFriendOnly ? pick(voice.visit) : pick(voice.tender);
    const sceneMap = {
      fest_lantern: {
        cg: CG_BANNERS.festival_lantern,
        setting: `上元花燈漸稀，你們躲進臨河暖閣避風續酌，幾盞陳年梨花白下肚，滿城火樹銀花映進眼底也變得朦朧微晃。`
      },
      fest_qingming: {
        cg: CG_BANNERS.garden_banquet,
        setting: `清明踏青歸來恰逢細雨敲簷，兩人於杏花酒肆臨窗對飲暖身，溫熱竹葉青漸漸蒸紅了眼尾與耳根。`
      },
      fest_dragonboat: {
        cg: CG_BANNERS.canal_caravan,
        setting: `端午龍舟散場後，你們乘畫舫泊於荷塘深處暢飲雄黃佳釀，晚風裹著荷香與濃醇酒氣把人薰得骨軟心熱。`
      },
      fest_midautumn: {
        cg: CG_BANNERS.garden_banquet,
        setting: `中秋銀月如水，庭中丹桂飄香，幾壺陳釀桂花酒喝得酣暢淋漓，連晚風拂過衣襟都帶著醉人的微燙。`
      },
      fest_newyear: {
        cg: CG_BANNERS.chamber,
        setting: `除夕守歲圍爐煮屠蘇酒，門外爆竹聲遠遠散開，炭火烘得暖閣醉意薰然、再也分不清酒氣與體溫。`
      }
    };
    const cfg = sceneMap[fest.id] || sceneMap.fest_lantern;
    const relTone = isFriendOnly
      ? `平日裡與「${nm}」向來守禮論交、止乎知己，此刻他卻在七分醉意裡失了平日克制，修長手指忽地扣住你的手腕將人拉進微燙懷中，眼尾泛紅、聲音微啞地低語：${quote} 滾燙酒氣貼著耳廓拂過，連你自己的心跳也驟然亂了節拍……`
      : `「${nm}」早已飲得雙頰飛紅、眸色深得發亮，趁著僕從退下添炭之際，他忽然傾身把你半擁進雕花屏風後的軟榻裡，帶著醇厚酒香的滾燙吐息掃過鎖骨，低啞傾訴道：${quote} 彼此衣襟微鬆，酒意與情火在紅燭下轟然燃起……`;

    const choices = [
      {
        title: `【順從酒意 · 與「${nm}」醉夜沉淪】放任佳節醇酒沖垮最後克制，共度銷魂醉夜`,
        meta: isFriendOnly
          ? "100% · 觸發完整醉酒親密劇情（3000字以上）· 友誼與默契大增 · 維持純友情設定不強制轉愛戀"
          : "100% · 觸發完整醉酒親密劇情（3000字以上）· 友誼、愛戀與默契大增 · 含初夜與受孕判定",
        prob: 100,
        action: "evt_fest_drunk_yield"
      },
      {
        title: `【強自清明 · 煮醒酒茶送回歇息】守住分寸穩妥照料，留住佳節清雅餘韻`,
        meta: "100% · 不發生親密行為 · 友誼 +5 · 定力 +6 · 清譽 +3 · 心情 +6",
        prob: 100,
        action: "evt_fest_drunk_sober"
      }
    ];
    if (isFriendOnly) {
      choices.push({
        title: `【酒後明心 · 沉淪並轉走愛戀路線】趁醉意捅破窗紙，共度醉夜並改定為「發展愛戀」`,
        meta: "100% · 觸發完整醉酒親密劇情（3000字以上）· 切換為發展愛戀路線 · 友誼、愛戀與默契大增",
        prob: 100,
        action: "evt_fest_drunk_yield_romance"
      });
    }
    return {
      id: `evt_fest_drunk_${fest.id}`,
      category: "romance",
      tone: "tradeoff",
      title: `${fest.name}微醺 · 與「${nm}」酒醉情迷`,
      cg: cfg.cg,
      targetNpcId: npc.id,
      festivalId: fest.id,
      festivalName: fest.name,
      isFriendDrunk: !!isFriendOnly,
      desc: `${cfg.setting}${relTone}`,
      choices
    };
  }

  // Generate an auto-triggered marriage proposal / promotion event when all thresholds and silver are met
  function generateAutoMarriageEvent(state, npc, req, kind) {
    if (!state || !npc || !req) return null;
    const p = state.player;
    const nm = npc.name;
    const voice = getVoice(npc.personality);
    const tenderQuote = pick(voice.tender);
    const isPromote = kind === "promote";
    const isMain = kind === "main" || isPromote;
    const isSide = kind === "side";
    const roleLabel = isPromote ? "冊立扶正為正室" : (isMain ? "迎立為家族正室" : "正式納為府中側君");
    const cg = CG_BANNERS.wedding_banquet;
    const title = isPromote
      ? `良緣圓滿 · 扶正「${nm}」為正室`
      : (isMain ? `紅鸞星動 · 與「${nm}」喜結正室良緣` : `青廬納側 · 禮聘「${nm}」為府中側君`);
    const ritesNote = isMain && !isPromote
      ? (req.hasFullSixRites
        ? "三書六禮皆已周全，只待紅妝十里抬入大門。"
        : (req.nextRite ? `亦可先依古禮行「${req.nextRite.name}」折減聘銀並積蓄十里紅妝盛譽。` : ""))
      : (isSide
        ? (req.hasFullSideRites
          ? "納側三禮皆已禮成，青廬喜燭與敬茶儀仗俱備，只待吉時花轎過門入籍！"
          : (req.nextSideRite ? `納側亦講世家體面，可先依古禮行「${req.nextSideRite.name}」折減聘銀並彰顯青廬盛儀。` : ""))
        : "");
    const desc = isPromote
      ? `正室之位空懸，側君「${nm}」多年相伴早已與你情比金堅（愛戀 ${npc.romance || 0}、友誼 ${npc.affinity}）。今夜紅燭映窗，他替你理好衣襟輕聲說道：${tenderQuote} 族中長老亦紛紛請命，盼家主${p.name}擇吉日將其正式冊立扶正、執掌中饋。`
      : `你與「${nm}」歷經細水長流相處，早已情意相通（愛戀 ${npc.romance || 0}、友誼 ${npc.affinity}）。今日他眼波含情望向你低語：${tenderQuote} 媒官與府中管事皆報稱吉期與聘銀（${req.cost} 兩）皆已俱備，正是${roleLabel}的大好時機。${ritesNote}`;

    const choices = [
      {
        title: `【良辰已至 · 立即${roleLabel}】備聘 ${req.cost} 兩舉行${isSide ? "過門敬茶納側儀典" : "大婚盛典"}`,
        meta: `耗銀 ${req.cost} 兩 · 100% · 正式${roleLabel} · 聲望與情誼大漲${isMain && req.hasFullSixRites ? " · 觸發十里紅妝盛典" : (isSide && req.hasFullSideRites ? " · 觸發青廬敬茶盛儀" : "")}`,
        prob: 100,
        action: "evt_auto_marry_accept"
      }
    ];
    if (isMain && !isPromote && req.nextRite && (state.resources?.silver || 0) >= req.nextRite.cost && (p.stamina || 0) >= req.nextRite.stamina) {
      choices.push({
        title: `【先循古禮 · 遣媒行「${req.nextRite.name}」】循序籌辦三書六禮再議迎親`,
        meta: `耗銀 ${req.nextRite.cost} 兩 · 體力 -${req.nextRite.stamina} · 推進三書六禮進度並折減大婚門檻／聘銀`,
        prob: 100,
        action: "evt_auto_marry_rite"
      });
    } else if (isSide && req.nextSideRite && (state.resources?.silver || 0) >= req.nextSideRite.cost && (p.stamina || 0) >= req.nextSideRite.stamina) {
      choices.push({
        title: `【先循納側古禮 · 行「${req.nextSideRite.name}」】循序備妥納側三禮再行過門敬茶`,
        meta: `耗銀 ${req.nextSideRite.cost} 兩 · 體力 -${req.nextSideRite.stamina} · 推進納側儀制進度並折減納側門檻／聘銀`,
        prob: 100,
        action: "evt_auto_marry_side_rite"
      });
    }
    choices.push({
      title: "【暫緩婚期 · 細水長流】且再相伴一段時日，四個月內不復催促",
      meta: "免費 · 100% · 友誼 +3 · 心情 +4 · 暫緩 120 日",
      prob: 100,
      action: "evt_auto_marry_defer"
    });
    if (!isPromote) {
      choices.push({
        title: "【止乎知交 · 轉為純友情路線】婉言表明不議婚嫁，改作平生摯友",
        meta: "免費 · 100% · 鎖定純友情路線 · 友誼 +4 · 日後不再催婚或累計愛戀",
        prob: 100,
        action: "evt_auto_marry_friend"
      });
    }
    return {
      id: `evt_auto_marriage_${kind}`,
      category: "romance",
      tone: "blessing",
      title,
      cg,
      targetNpcId: npc.id,
      autoMarryAsMain: isMain,
      autoMarryKind: kind,
      autoNextRiteId: req.nextRite ? req.nextRite.id : null,
      autoNextSideRiteId: req.nextSideRite ? req.nextSideRite.id : null,
      desc,
      choices
    };
  }

  // Generate an auto-triggered Side Consort ceremonial rite opportunity when affinity>=30 and romance>=30
  function generateAutoSideRiteEvent(state, npc, nextSideRite) {
    if (!state || !npc || !nextSideRite) return null;
    const nm = npc.name;
    const stepWord = nextSideRite.step === 1 ? "首禮" : (nextSideRite.step === 2 ? "次禮" : "終禮");
    return {
      id: `evt_auto_side_rite_${nextSideRite.id}`,
      category: "romance",
      tone: "blessing",
      title: `納側三禮 · 可為「${nm}」行「${nextSideRite.name}」`,
      cg: CG_BANNERS.wedding_banquet,
      targetNpcId: npc.id,
      autoNextSideRiteId: nextSideRite.id,
      desc: `府中雖已有正室主掌中饋，然你與「${nm}」情投意合（友誼 ${npc.affinity}、愛戀 ${npc.romance || 0}），納為側君亦當遵循世家禮度以示珍重。管事稟報眼下正可依序行納側第 ${nextSideRite.step} 步${stepWord}「${nextSideRite.name}」（需銀 ${nextSideRite.cost} 兩、體力 ${nextSideRite.stamina}）：${nextSideRite.desc}`,
      choices: [
        {
          title: `【備辦側禮 · 行「${nextSideRite.name}」】依世家古禮風光籌辦納側儀制`,
          meta: `耗銀 ${nextSideRite.cost} 兩 · 體力 -${nextSideRite.stamina} · 100% · 增進情誼並折減納側門檻／聘銀`,
          prob: 100,
          action: "evt_auto_side_rite_accept"
        },
        {
          title: "【暫緩納側儀制 · 日後再議】先處理其餘家務，稍後自行決定",
          meta: "免費 · 100% · 心情 +2 · 本步納側禮不再重複彈窗",
          prob: 100,
          action: "evt_auto_side_rite_defer"
        },
        {
          title: "【婉謝議親 · 轉為純友情路線】定調為知交好友，不再觸發情緣與籌婚",
          meta: "免費 · 100% · 鎖定純友情路線 · 友誼 +4 · 日後不再累計愛戀",
          prob: 100,
          action: "evt_auto_rite_friend"
        }
      ]
    };
  }

  // Generate an auto-triggered Six Rites betrothal opportunity when affinity>=35 and romance>=35
  function generateAutoBetrothalRiteEvent(state, npc, nextRite) {
    if (!state || !npc || !nextRite) return null;
    const nm = npc.name;
    const stepWord = nextRite.step === 1 ? "首禮" : (nextRite.step === 2 ? "次禮" : "終禮");
    return {
      id: `evt_auto_rite_${nextRite.id}`,
      category: "romance",
      tone: "blessing",
      title: `三書六禮 · 可與「${nm}」行「${nextRite.name}」`,
      cg: CG_BANNERS.wedding_banquet,
      targetNpcId: npc.id,
      autoNextRiteId: nextRite.id,
      desc: `你與「${nm}」情誼漸篤（友誼 ${npc.affinity}、愛戀 ${npc.romance || 0}），已合乎世家籌婚三書六禮之門檻。媒官登門稟報，眼下正可依古禮行第 ${nextRite.step} 步${stepWord}「${nextRite.name}」（需銀 ${nextRite.cost} 兩、體力 ${nextRite.stamina}）：${nextRite.desc}`,
      choices: [
        {
          title: `【遣媒備禮 · 行「${nextRite.name}」】依世家古禮穩步籌婚`,
          meta: `耗銀 ${nextRite.cost} 兩 · 體力 -${nextRite.stamina} · 100% · 增進友誼與愛戀，折減大婚門檻／聘禮`,
          prob: 100,
          action: "evt_auto_rite_accept"
        },
        {
          title: "【日後再議六禮 · 暫不急辦】先專心其餘事務，待他日自行決定",
          meta: "免費 · 100% · 心情 +2 · 本步六禮不再重複彈窗",
          prob: 100,
          action: "evt_auto_rite_defer"
        },
        {
          title: "【婉謝議親 · 轉為純友情路線】定調為知交好友，不再觸發情緣與籌婚",
          meta: "免費 · 100% · 鎖定純友情路線 · 友誼 +4 · 日後不再累計愛戀",
          prob: 100,
          action: "evt_auto_rite_friend"
        }
      ]
    };
  }

  // Generate an auto-triggered matchmaking event for an adult unmarried home child
  function generateAutoChildMarriageEvent(state, child) {
    if (!state || !child) return null;
    const isRemarry = !!(child.spouseName && child.spouseWidowed);
    return {
      id: `evt_auto_child_marriage_${child.id}`,
      category: "clan",
      tone: "blessing",
      title: isRemarry ? `子嗣續弦 · 媒官為「${child.name}」登門說親` : `門當戶對 · 媒官為「${child.name}」登門議親`,
      cg: CG_BANNERS.wedding_banquet,
      targetChildId: child.id,
      desc: `第 ${child.generation || 2} 代族嗣「${child.name}」如今已年屆 ${child.age} 歲，風姿才幹漸成氣候。城中官媒與幾家相稱門戶聞訊登門遞上庚帖，言明只要備妥 150 兩世家聘禮，便可為「${child.name}」${isRemarry ? "續締良緣" : "覓得門當戶對之佳偶"}，開枝散葉延續宗族香火。`,
      choices: [
        {
          title: `【准其議親 · 備聘 150 兩為「${child.name}」完婚】延續血脈、拓展親家脈絡`,
          meta: "耗銀 150 兩 · 100% · 立即擇良門聯姻，聲望與親家關係並漲",
          prob: 100,
          action: "evt_auto_child_marry_accept"
        },
        {
          title: `【暫緩婚事 · 令「${child.name}」專心進業】待來年再議良配`,
          meta: "免費 · 100% · 子嗣文才 +1 · 計謀 +1 · 心情 +3 · 本年不再重複提親",
          prob: 100,
          action: "evt_auto_child_marry_defer"
        }
      ]
    };
  }

  // Generate an interactive banquet invitation event when friendly NPCs get engaged, marry, or welcome a newborn child
  function generateNpcBanquetEvent(state, invite, hostNpc, partnerNpc) {
    if (!state || !invite || !hostNpc || !partnerNpc) return null;
    const p = state.player;
    const hostClan = state.clans.find(c => c.id === hostNpc.clanId && c.id !== "clan_bandit");
    const partnerClan = state.clans.find(c => c.id === partnerNpc.clanId && c.id !== "clan_bandit");
    const clanNames = [...new Set([hostClan?.name, partnerClan?.name].filter(Boolean))].join("與");
    const hostRelTag = hostNpc.isSwornBrother ? "金蘭義兄" : (hostNpc.isRetainer ? "府中門客" : "摯友");
    const clanMeta = clanNames ? ` · ${clanNames}關係上漲` : "";

    if (invite.type === "engage") {
      return {
        id: `evt_npc_banquet_engage_${hostNpc.id}_${partnerNpc.id}`,
        category: "clan",
        tone: "blessing",
        title: `定親喜帖 · ${hostRelTag}「${hostNpc.name}」邀赴訂婚喜宴`,
        cg: CG_BANNERS.garden_banquet,
        targetNpcId: hostNpc.id,
        partnerNpcId: partnerNpc.id,
        banquetType: "engage",
        desc: `晨間門房捧入一封撒金灑銀的紅箋喜帖，原是你平素相交頗篤的${hostRelTag}「${hostNpc.name}」近日與「${partnerNpc.name}」兩心相契，已於本月互換庚帖訂下白首婚約！念及與你${state.clanName}往來深厚，二人特遣管家登門下帖，誠邀你親臨定親喜宴見證良緣、共飲喜酒。`,
        choices: [
          {
            title: `【親備 60 兩厚禮登門賀喜，並作證婚嘉賓題贈賀聯】為${hostNpc.name}與${partnerNpc.name}撐足世家顏面`,
            meta: `耗銀 60 兩 · 100% · 雙方友誼各 +7、默契 +6、家族聲望 +6${(p.stats?.lit || 0) >= 65 ? "（文才卓著額外 +2）" : ""}、清譽 +4、心情 +7${clanMeta}`,
            prob: 100,
            costSilver: 60,
            action: "evt_npcb_eng_lavish"
          },
          {
            title: `【備 25 兩喜儀親赴定親宴把盞，為良緣獻上祝福】誠心赴約並與席間親友談笑結緣`,
            meta: `耗銀 25 兩 · 100% · 雙方友誼各 +7、心情 +8${clanMeta}，席間更有望順道結識 1 位同席賓客`,
            prob: 100,
            costSilver: 25,
            action: "evt_npcb_eng_normal"
          },
          {
            title: `【空手攜賀詩赴宴，順道於席間聽取坊間政商風聲】以才名賀喜並趁熱鬧打探行情`,
            meta: state.revenge?.resolved ? "免費 · 100% · 雙方友誼各 +4、商才／計謀 +1、順帶打聽商情盤纏 +30 兩" : "免費 · 100% · 雙方友誼各 +4、計謀 +1、盤纏 +30 兩或 25% 得血仇暗查線索",
            prob: 100,
            action: "evt_npcb_eng_toast"
          },
          {
            title: `【遣家僕代送賀帖與薄禮致意，留府照理族務】婉謝親赴而不失世家禮數`,
            meta: "耗銀 10 兩（不足則口頭代賀）· 100% · 雙方友誼各 +2、體力 +6",
            prob: 100,
            action: "evt_npcb_eng_decline"
          }
        ]
      };
    }

    if (invite.type === "wedding") {
      const pregNote = p.pregnancy ? "（你現正懷胎在身，席間以清茶代酒照樣能替新人擋場祝賀、無傷胎氣）" : "";
      return {
        id: `evt_npc_banquet_wedding_${hostNpc.id}_${partnerNpc.id}`,
        category: "clan",
        tone: "blessing",
        title: `花燭喜宴 · ${hostRelTag}「${hostNpc.name}」與「${partnerNpc.name}」大婚邀賓`,
        cg: CG_BANNERS.wedding_banquet,
        targetNpcId: hostNpc.id,
        partnerNpcId: partnerNpc.id,
        banquetType: "wedding",
        desc: `十里長街張燈結綵、鼓樂喧天！${hostRelTag}「${hostNpc.name}」與「${partnerNpc.name}」籌備數月，終於擇得黃道吉日正式拜堂成親、花燭合巹！新人特地為你留出正廳上座，遣喜僕快馬遞來描金大紅婚柬，盼你親臨婚宴喝一杯合巹喜酒，共證他二人百年好合。${pregNote}`,
        choices: [
          {
            title: `【攜 100 兩重禮親臨主禮致賀】贈雙璧賀禮並登席致辭，令滿堂賓客交口稱譽`,
            meta: `耗銀 100 兩 · 100% · 雙方友誼各 +7、默契 +8、家族聲望 +6、清譽 +5、心情 +7${clanMeta}，並於滿堂賓朋間結識 1 位名士`,
            prob: 100,
            costSilver: 100,
            action: "evt_npcb_wed_lavish"
          },
          {
            title: `【備 40 兩喜儀赴宴暢敘，共賀佳偶百年好合】熱熱鬧鬧赴席聽戲飲宴`,
            meta: `耗銀 40 兩 · 100% · 雙方友誼各 +8、藝才 +1、心情 +7${clanMeta}`,
            prob: 100,
            costSilver: 40,
            action: "evt_npcb_wed_normal"
          },
          {
            title: p.pregnancy
              ? `【以茶代酒巧言替新人解圍擋鬧洞房】親力護場助興，不耗銀兩又保胎氣安穩`
              : `【席間豪飲助興、替新人擋酒化解賓客鬧洞房】仗義解圍令新人感激不盡`,
            meta: "免費 · 耗體力 8 · 100% · 雙方友誼各 +7、默契 +8、清譽 +3、心情 +7",
            prob: 100,
            action: "evt_npcb_wed_drink"
          },
          {
            title: `【遣管家奉 15 兩賀儀與親筆賀詩致意】留守府邸料理要務，禮到意亦到`,
            meta: "耗銀 15 兩（不足則僅呈賀詩）· 100% · 雙方友誼各 +3、體力 +8",
            prob: 100,
            action: "evt_npcb_wed_decline"
          }
        ]
      };
    }

    // Full-moon / newborn celebration banquet
    const babyName = invite.childName || "麟兒";
    return {
      id: `evt_npc_banquet_fullmoon_${hostNpc.id}_${partnerNpc.id}_${babyName}`,
      category: "clan",
      tone: "blessing",
      title: `滿月湯餅宴 · ${hostRelTag}「${hostNpc.name}」喜得麟兒「${babyName}」邀賀`,
      cg: CG_BANNERS.fullmoon_feast,
      targetNpcId: hostNpc.id,
      partnerNpcId: partnerNpc.id,
      npcChildId: invite.childId || null,
      childName: babyName,
      banquetType: "fullmoon",
      desc: `喜鵲登梅報新晴！${hostRelTag}「${hostNpc.name}」與伴侶「${partnerNpc.name}」近日喜得一名粉雕玉琢的男嬰，取名「${babyName}」。夫婦二人滿懷喜悅大開湯餅滿月宴，遣人送來染紅喜蛋與請帖，誠邀你這位交情匪淺的世家故交過府抱娃同樂、共沾弄璋喜氣！`,
      choices: [
        {
          title: `【贈長命金鎖與 80 兩湯餅厚禮，認作世交義侄預結伴讀之緣】自幼結下兩代世交`,
          meta: `耗銀 80 兩 · 100% · 雙方友誼各 +7、家族聲望 +6、清譽 +5${clanMeta}，且「${babyName}」文才 +3 並預記伴讀舊識！`,
          prob: 100,
          costSilver: 80,
          action: "evt_npcb_fm_lavish"
        },
        {
          title: `【備 30 兩壓歲紅封親赴湯餅宴抱娃賀喜】舉杯共祝新丁平安順遂`,
          meta: `耗銀 30 兩 · 100% · 雙方友誼各 +8、心情 +7${clanMeta}`,
          prob: 100,
          costSilver: 30,
          action: "evt_npcb_fm_normal"
        },
        {
          title: `【親筆題贈《麟兒百福圖》賀軸並暢談教子家學】文雅賀禮不落俗套`,
          meta: "免費 · 100% · 雙方友誼各 +6、文才 +1、聲望 +6、清譽 +3、心情 +8",
          prob: 100,
          action: "evt_npcb_fm_blessing"
        },
        {
          title: `【遣人送去賀帖與安康艾草香囊，改日再登門探望】心意既到又不誤族中正事`,
          meta: "免費 · 100% · 雙方友誼各 +3、體力 +6",
          prob: 100,
          action: "evt_npcb_fm_decline"
        }
      ]
    };
  }

  // Interactive event showcasing a married pure-love descendant gracefully declining a noble gift of a side consort
  function buildChildPureLoveEvent(state, child) {
    const peerClans = (typeof GameEngine !== "undefined" && GameEngine.getAccessiblePeerClans)
      ? GameEngine.getAccessiblePeerClans(state)
      : state.clans.filter(c => c.id !== "clan_bandit" && c.id !== "clan_crown");
    const offerClan = peerClans.length ? pick(peerClans) : null;
    const offerName = offerClan ? offerClan.name : "州郡望族";
    return {
      id: "evt_child_pure_love_vow",
      category: "romance",
      tone: "blessing",
      targetChildId: child.id,
      title: `純愛佳話 · ${child.name}婉拒名門贈側`,
      cg: CG_BANNERS.garden_banquet,
      desc: `第 ${child.generation} 代成年子弟「${child.name}」（現年 ${child.age} 歲，正室為「${child.spouseName}」）近來才名漸揚，「${offerName}」有意結納善緣，竟遣使備厚禮欲贈一名俊雅側君入其偏院。誰料「${child.name}」當場溫言璧謝來使，朗聲直言「我心匪石，不可轉也，此生既與「${child.spouseName}」結髮，便唯守一生一世一雙人，斷不另納側室」！一時之間，世家公子純愛深情的佳話傳遍坊間，眾人皆矚目家主如何表態。`,
      pureLoveChildContext: {
        childId: child.id,
        offerClanId: offerClan ? offerClan.id : null,
        offerClanName: offerName
      },
      choices: [
        {
          title: `【題匾嘉許 · 盛讚「${child.name}」一生一雙人重情重義】頒下「琴瑟和鳴」雅匾，成全後輩純愛美談`,
          meta: "免費 · 100% · 清譽 +7、聲望 +6、後宅和睦 +7、子嗣親情 +8（堅定其純愛專情本心）",
          prob: 100,
          action: "evt_cpl_praise"
        },
        {
          title: `【備席禮謝來使 · 化贈側為兩族文武之交】耗銀 60 兩設宴款待「${offerName}」使者，既保純愛又不傷顏面`,
          meta: `耗銀 60 兩 · 100% · 聲望 +7、清譽 +5、「${offerName}」關係 +7、子嗣商才/魅力各 +1`,
          prob: 100,
          costSilver: 60,
          action: "evt_cpl_banquet"
        },
        {
          title: `【私下勸導開枝散葉 · 試勸「${child.name}」放下純愛執念】告以世家綿延不易，勸其日後不必拘泥一偶`,
          meta: "免費 · 65% 勸鬆純愛執念（日後可納側室，子嗣親情 -4）；35% 堅貞不改反增清譽 +6、聲望 +5",
          prob: 65,
          action: "evt_cpl_persuade"
        }
      ]
    };
  }

  return {
    pick,
    getVoice,
    buildPrologue,
    buildIntimacyStory,
    buildNpIntimacyStory,
    buildInternalAffairIntimacyStory,
    buildChildAutoSideConsortEvent,
    buildChildInLawInterestEvent,
    buildChildPureLoveEvent,
    buildClanInternalAffairEvent,
    buildNpcIntimacyLog,
    buildColleagueHomeDrunkEvent,
    buildDrunkBanquetNpcStory,
    buildForcedViolationStory,
    ANCESTOR_DREAMS,
    generateLetter,
    generateChildLetter,
    generateRandomEvent,
    generateWorkEvent,
    generateRomanceStageEvent,
    generateFriendshipStageEvent,
    generateGazetteLeadEvent,
    generateFestivalEvent,
    generateFestivalDrunkEvent,
    generateAutoMarriageEvent,
    generateAutoBetrothalRiteEvent,
    generateAutoSideRiteEvent,
    generateAutoChildMarriageEvent,
    generateNpcBanquetEvent
  };
})();
