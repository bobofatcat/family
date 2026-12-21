// Dynamic Traditional Chinese narrative corpus engine.
// Generates layered prose blending environment, inner monologue, personality-specific dialogue,
// emotional progression, intimate encounters (with 15% internal-ejaculation conception lore),
// ancestor dreams, letters, and family chronicles.

const NarrativeEngine = (() => {
  // Helper to pick deterministic or random element
  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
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
  // pregnant gentle intimacy, love-token & soulmate resonance, enemies-to-lovers tension, role reversal, relics, and 15% conception lore.
  function buildIntimacyStory({ state, npc, playerActsAs, sceneKey, relic, usedAphrodisiac, usedFertility, pregChance, conceived, receiverIsPlayer, receiverPregnant, receiverOverAge, firstTimeInfo, enemyTension, roleOverride }) {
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

    const sceneMap = {
      chamber: {
        title: anyFirstNight ? "紅燭初夜 · 元陽處子初合" : "紅燭暖閣 · 帳底溫存",
        open: `暖閣裡早早燃起龍鳳紅燭與沉水薰香，重重緋色紗帳垂落下來，隔絕了門外一切政事紛擾。${envDesc}`,
        mood: "溫柔綿密"
      },
      spring: {
        title: anyFirstNight ? "霧鎖湯池 · 碧水破身初夜" : "霧鎖湯池 · 水月纏綿",
        open: `後院暖玉湯池蒸騰著氤氳白霧，溫熱泉水漫過肩頭，水面飄著幾瓣紅梅與淡淡藥香。${envDesc}`,
        mood: "濕熱旖旎"
      },
      drunk: {
        title: anyFirstNight ? "醉酒初夜 · 亂情破元陽" : "醉酒微醺 · 情難自禁",
        open: `幾壺陳年桃花釀下肚，兩人眼尾皆染上醉人的緋紅，酒氣混著體溫在狹小雅室裡發酵，平日的禮數與顧忌頃刻土崩瓦解。${envDesc}`,
        mood: "熾烈粗重"
      },
      aphrodisiac: {
        title: anyFirstNight ? "春風醉香 · 蝕骨初夜" : "春風醉香 · 蝕骨銷魂",
        open: `合歡醉春散的甜膩異香化入血脈，渾身彷彿燃起無明暗火，肌膚相觸的一瞬便激起無法按捺的渴求與戰慄。${envDesc}`,
        mood: "狂熱失控"
      },
      wedding: {
        title: anyFirstNight ? "花燭洞房 · 落紅初夜定終身" : "花燭洞房 · 永結同心",
        open: `合巹酒尚留餘溫，喜燭爆開一朵明亮燈花，雲錦紅被鋪滿雕花大床，滿室皆是喜慶而令人心跳失序的暖香。${envDesc}`,
        mood: "深情莊重"
      }
    };

    const sc = sceneMap[sceneKey] || sceneMap.chamber;
    const paragraphs = [];

    // Paragraph 1: Environment & Emotional Prelude (with enemy tension, soulmate, loveToken, pregnancy & role-override awareness)
    paragraphs.push(sc.open);
    const tokenPrelude = npc.loveToken ? `解衣之際，兩人貼身珍藏的定情信物「${npc.loveToken}」在紅燭光暈下輕輕碰響，無聲訴說著早已相許的深情。` : "";
    if (enemyTension) {
      paragraphs.push(
        `血海深仇猶在眼前，${p.name}與身為黑風匪眾的${npc.name}本應刀劍相向，此刻卻在暗夜紅燭下呼吸交纏。恨意、不甘與說不清道不明的致命吸引在胸臆間劇烈衝撞，指尖扣進對方肩胛幾乎發白，唇舌相接時既似撕咬折磨，又似在絕望深淵裡彼此糾纏沉淪。`
      );
    } else if (isSoulmate) {
      paragraphs.push(
        `${tokenPrelude}一路走過亂世霜雪，${p.name}與${npc.name}早成靈魂相契、生死相許的知己良伴。${npc.isSpouse ? "既是明媒正娶、共掌中饋的正室，" : (npc.isSideConsort ? "既是深情相伴的府中側君，" : "")}燭影搖紅之間，只消一個眼波流轉便懂彼此心意。${pick(voice.tender)}一句低語落入耳畔，心頭滾燙酸軟，只願將懷中人揉進骨血裡再無分離。`
      );
    } else if (npc.affinity >= 85) {
      paragraphs.push(
        `${tokenPrelude}歷經亂世風雨與無數日夜相伴，${p.name}與${npc.name}之間早已無須多餘試探。燭影晃動間，彼此注視的目光裡滿是失而復得的珍視與藏不住的滾燙眷戀。${pick(voice.tender)}一句低語落入耳膜，心底長年壓抑的孤寂與重擔悄然融化，只剩下緊貼彼此汲取溫度的渴望。`
      );
    } else {
      paragraphs.push(
        `${tokenPrelude}雖仍各自背負世家重擔與未解隱憂，此刻四目相對，空氣中卻浮動著難以言喻的曖昧張力。${p.name}心頭微顫，想起滅門逃難以來孤身掙扎的寒夜，而眼前人溫熱的掌心與近在咫尺的呼吸，竟讓人忍不住卸下所有防備，任憑情愫在靜夜裡悄然失控。`
      );
    }

    if (receiverPregnant) {
      paragraphs.push(
        `念及${bottomName}如今腹中正孕育著${state.clanName}的新生血脈，${topName}眉眼間平添了十倍珍重與憐惜，特意在身後墊上厚軟的蜀錦靠枕，並將帳中爐火撥得更暖幾分，俯身輕吻著對方微微泛紅的眼尾低聲保證定會放慢節奏、小心避開小腹。`
      );
    }

    if (roleOverride) {
      paragraphs.push(
        `兩人平日皆有固守的攻受本位，今夜卻因情深意重或藥香難耐甘願破例反轉。${bottomName}眼底閃過一絲驚詫與羞惱，終究在對方滾燙的吻與低聲哄慰下緩緩鬆開防線，咬著唇任由${topName}俯身將自己徹底壓入錦被深處。`
      );
    }

    // Paragraph 2: Foreplay, Touch, Virginity Prelude & Optional Relic
    const relicLine = relic
      ? `案頭備好的「${relic.name}」派上了用場——${topName}指尖蘸取溫熱香露，借著這件紅塵秘器沿著${bottomName}敏感的鎖骨、腰窩與大腿內側細細描摹撩撥，冰涼與溫熱交替的奇異刺激立時激起一陣難以自抑的輕顫。`
      : `${topName}溫熱微粗糙的指腹緩緩滑開衣襟，順著${bottomName}修長脖頸與鎖骨一路向下摩挲，炙熱的吻細細密密落在耳垂、胸口與微顫的小腹之上，每一寸肌膚相貼都泛起灼人的紅潮。`;

    const virginForeplay = ft.bottomLosesChuzi
      ? `${bottomName}至今仍守著冰清玉潔的處子之身，從未容旁人觸碰過分毫私密處。當${topName}溫熱指節沾滿玉露香油輕抵那道生澀緊閉的幽口時，${bottomName}登時倒抽一口涼氣，整具身子綳得如拉滿的弓弦，耳根與眼尾瞬間燒得通紅，連指尖都在錦被上微微發抖。${topName}見狀心疼又愛極，俯身吻去他唇邊細碎的抽氣，極盡耐心地一指接一指緩慢開拓安撫。`
      : "";

    const intensityLine = (sceneKey === "aphrodisiac" || sceneKey === "drunk")
      ? `酒意與藥力翻湧得極快，呼吸驟然變得粗重滾燙。${topName}半帶強勢地扣住${bottomName}手腕壓在錦枕之上，急切而深重地撬開唇齒纏吻，津液交融間發出令人面紅耳赤的細微水聲，連空氣都被攪得熾熱黏稠。`
      : `兩人的吻由淺入深，溫熱氣息交纏難分。${topName}掌心順著薄汗浸潤的背脊一路撫慰，指尖沾染香油探入緊窒溫熱的後庭細細開拓按揉，耐心尋到體內那處令對方渾身發軟的敏感一點輕輕打轉。`;

    paragraphs.push(`${relicLine}${virginForeplay}${intensityLine}`);

    // Paragraph 3: Penetration Sensation, Virginity Breaking & Dialogue
    const npcDialog = topIsPlayer ? pick(voice.bottomSpeak) : pick(voice.topSpeak);
    const penOpen = ft.bottomLosesChuzi
      ? `待到未經人事的緊緻入口漸漸軟化濕潤，${topName}分開${bottomName}微微發顫的修長雙腿，將滾燙昂揚抵住那道守候多年的處子關隘，輕吻著對方汗濕的額角緩緩沉腰破開生澀窄道。剎那間一陣細微撕裂般的酸脹刺痛襲來，${bottomName}忍不住仰起修長脖頸低呼出聲，眼角滲出晶瑩淚珠，素白中衣與身下錦帕間悄然暈開幾點殷紅落紅，見證著純潔處子之身徹底交付予眼前人。`
      : `待到軟肉微微張合、濕熱難耐之際，${topName}分開${bottomName}修長雙腿，將灼熱昂揚抵在緊緻入口處，伴隨著一聲壓抑不住的低喘緩緩破開緊窒濕軟的壁壘、一寸寸深埋進去。`;

    const yuanyangNote = ft.topLosesYuanyang
      ? `這是${topName}此生頭一回破開守持多年的純粹元陽，甫一徹底沒入那方濕熱緊窄的溫柔鄉，極致銷魂的包裹與吸附便如電流般直衝天靈，令向來克制自持的${topName}也不禁呼吸驟亂、雙臂鐵箍般緊緊環住懷中人微顫的腰身；`
      : `對${topName}而言，甫一進入便被層層疊疊的滾燙軟肉緊密吸附絞纏，每推進半分都能感受到體內細密的搏動與毫無保留的接納，酸麻酥爽直竄脊髓，逼得額角青筋微跳、低哼出聲；`;

    const bottomSens = ft.bottomLosesChuzi
      ? `而初承雨露的${bottomName}只覺初時的緊澀微痛很快化作排山倒海的滾燙脹滿，隨著對方溫柔而深入的研磨擦過體內敏感軟肉，陌生又滅頂的戰慄快感驟然席捲四肢百骸，腳趾蜷縮著抓緊錦被，汗珠順著緋紅臉頰與鎖骨滑落。`
      : `而身下的${bottomName}只覺一股滾燙硬實的脹滿感徹底撐開深處，既帶著微微發脹的酸楚，又在頂端精準擦過體內敏感軟肉的剎那炸開滅頂般的戰慄快感，腳趾不由自主蜷縮起來，汗珠順著緋紅臉頰與鎖骨滑入錦被。`;

    paragraphs.push(`${penOpen}${yuanyangNote}${bottomSens}${npc.name}眼尾浸著水光，聲音微顫破碎地溢出口中：${npcDialog}`);

    // Paragraph 4: Rhythm, Escalation, Vocalizations & Sweat
    const thrustTempo = receiverPregnant
      ? `因顧及${bottomName}身懷六甲，${topName}刻意放緩了律動，從身後溫柔環抱著懷中人避開微微隆起的小腹，改以深緩綿長、恰到好處的輕頂與細密研磨撩撥深處，掌心始終穩穩護在對方腰側與肩頭。`
      : ((sceneKey === "aphrodisiac" || sceneKey === "drunk")
        ? `理智徹底沉入情慾浪潮，${topName}雙手緊扣住${bottomName}纖韌的腰肢，大開大合地沉腰猛烈抽送，每一次深頂都結結實實撞在最深處的紅心之上，床榻隨著急促而沉重的拍擊聲微微作響。`
        : `兩人十指緊扣，隨著漸急的節奏起落沉浮。${topName}俯身吻去${bottomName}眼角滾落的生理淚水，腰胯穩而深地反覆研磨頂弄，每一次撤出又重重沒入都帶出濕潤黏膩的聲響，將彼此的體溫與心跳徹底揉成一體。`);

    paragraphs.push(
      `${thrustTempo}錦帳內滿是交錯凌亂的急促喘息與壓不住的浪吟，「嗯啊……慢些……太深了……啊嗯……」破碎嬌軟的呻吟斷續灑落枕邊，${bottomName}雙臂緊緊攀住對方汗濕的肩背，指甲無意識在結實脊背劃出淡紅痕跡，連連被頂得眼底失神、口中只剩無力又動情的低泣與喚名。`
    );

    // Paragraph 5: Mutual Climax, Internal Ejaculation & Yuanyang Climax
    const climaxYuanyang = ft.topLosesYuanyang
      ? `這陣致命的絞吸徹底擊潰了${topName}最後一絲防線——守持多年的純粹元陽在此刻如決堤熔金般轟然迸發！${topName}喉間滾出低沉沙啞的悶哼，緊擁著懷中顫抖不止的軀體重重頂到最深處，滾燙濃稠的初泄元陽隨著猛烈脈動盡數傾瀉灌注進溫熱花穴最深處，一波接一波填滿腹腔。`
      : `這陣致命的絞吸徹底擊潰了${topName}最後一絲自持——${topName}喉間滾出低沉沙啞的悶哼，緊擁著懷中顫抖不止的軀體重重頂到最深處，灼熱濃稠的精液隨著猛烈脈動盡數傾瀉灌注進溫熱花穴最深處，一波接一波填滿腹腔。`;

    const redMarkDetail = ft.bottomLosesChuzi
      ? `微微合不攏的紅腫穴口沿著大腿內側緩緩溢出幾縷溫熱濁白與淡淡粉紅落紅，與滿身未乾的薄汗、散落錦被上的濃精交織成一幅香艷旖旎、刻骨銘心的初夜春色。`
      : `微微合不攏的紅腫穴口沿著大腿內側緩緩溢出幾縷溫熱濁白，與滿身未乾的薄汗、散落錦被上的濃精交織成一幅香艷靡麗、令帳中春色久久不散的畫面。`;

    paragraphs.push(
      `情潮終於攀至無可挽回的頂峰。${bottomName}渾身劇烈弓起，在一聲拔高而綿長的泣吟裡率先抵達高潮，前端抖動著噴灑出清白熱液沾染彼此小腹，後穴更因極致快感一陣陣不受控地痙攣緊絞。${climaxYuanyang}許久之後，劇烈起伏的胸膛才漸漸平復。待${topName}戀戀不捨緩緩退開時，${redMarkDetail}`
    );

    // Paragraph 6: Aftercare, First-Night Milestone & 15% Internal Conception Feedback
    const pctText = Math.round(pregChance * 100);
    const firstNightTag = anyFirstNight
      ? `【初夜締結 · ${ft.topLosesYuanyang && ft.bottomLosesChuzi ? "元陽處子雙交" : (ft.bottomLosesChuzi ? `${bottomName}初破處子` : `${topName}初泄元陽`)}】此番珍貴初夜令兩人羈絆深植骨血，額外獲好感 +15、默契 +12。`
      : "";
    if (conceived) {
      const targetWho = receiverIsPlayer ? `${p.name}（你自己）` : `${npc.name}`;
      paragraphs.push(
        `${firstNightTag}【溫存餘韻 · 喜結珠胎】事後${topName}細心取來溫熱錦帕替${bottomName}拭淨身上汗水與殘液，將人擁進懷裡輕拍哄睡。就在這場深情內射之中（本次受孕機率 ${pctText}%${usedFertility ? "，已服麒麟送子湯加持" : ""}${anyFirstNight ? "，元陽初合先天胎象 +10" : ""}），溫熱血脈悄然在${targetWho}腹中落地生根——一段嶄新的世家血脈已然孕育！`
      );
    } else if (receiverPregnant) {
      paragraphs.push(
        `${firstNightTag}【孕期溫存 · 安胎護脈】餘韻未散，${topName}早早端來溫水與軟帕細細替${bottomName}擦拭乾淨，再拉過雲錦暖被將人緊緊擁入懷中，溫熱的掌心輕柔覆上對方微隆的小腹感受細微胎動，低聲說著孩兒降生後的種種期許。（${sceneKey === "drunk" ? "孕期微醺略顯勞累，胎象 -4，建議日後改擇暖閣靜溫存" : "輕憐蜜愛安神護脈，胎象 +2"}。）`
      );
    } else if (receiverOverAge) {
      paragraphs.push(
        `${firstNightTag}【溫存餘韻 · 攜手相守】燭淚堆成紅珊瑚，兩人相擁在雲錦被中細訴半生風雨，歲月沉澱下的愛意比年少時更顯深長。（${bottomName}已過適孕之齡，兩人純享魚水溫存之樂。）`
      );
    } else {
      paragraphs.push(
        `${firstNightTag}【溫存餘韻】燭淚堆成紅珊瑚，兩人赤裸相擁在雲錦被中低聲說著體己話，細細清理過後相偎入眠。（本次被內射方為${bottomName}，受孕判定機率 ${pctText}%，暫未受孕。）`
      );
    }

    return {
      title: `${receiverPregnant && !anyFirstNight ? "孕期溫存 · 輕憐蜜愛" : sc.title} · ${p.name} × ${npc.name}`,
      cg: CG_BANNERS.chamber,
      paragraphs
    };
  }

  // NPC-to-NPC brief atmospheric romance/intimacy world chronicle vignette
  function buildNpcIntimacyLog(topNpc, bottomNpc, conceived) {
    const scenes = [
      `暖閣紅燭搖曳，${topNpc.name}在醉意微醺間將${bottomNpc.name}擁入錦帳，兩人耳鬢廝磨、低喘交織至夜深，情難自禁深處內射結合。`,
      `細雨落滿青瓦，${topNpc.name}於後院湯池霧氣中緊擁${bottomNpc.name}溫存纏綿，水聲與細碎呻吟相和，終在一片熾熱高潮中水乳交融。`,
      `秋夜桂香入懷，${topNpc.name}與${bottomNpc.name}對酌敘舊後情動難抑，紅帳之內相擁抵死纏綿，直鬧到三更方歇。`
    ];
    let text = pick(scenes);
    if (conceived) {
      text += `數日後醫官診出喜脈，${bottomNpc.name}竟已暗結珠胎，令兩家驚喜萬分！`;
    }
    return text;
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
    const isTaboo = !!(npc.marriedToChildId || npc.isPriorGenElder || npc.relation === "先代長輩");
    let templates;
    if (isTaboo) {
      templates = [
        {
          subject: npc.marriedToChildId ? "親家問安 · 兩府近況家書" : "長輩叮嚀 · 族務安康家書",
          body: `${p.name}見字安好：近日氣候轉涼，聞你料理${state.clanName}內外事務辛勞，特遣家僕送來一箋問候並附潤筆薄銀，盼你保重玉體、穩固門庭，切莫熬夜傷神。`,
          choices: [
            { label: "恭謹回箋請安並致謝厚意", effectText: "好感 +10 · 銀兩 +60 · 心情 +8", type: "warm" },
            { label: "順便垂詢近來郡中政商風聲", effectText: "耗銀 30 · 好感 +10 · 計謀 +2 · 查案線索進展", type: "investigate" },
            { label: "簡短回帖致謝，專心處置族務", effectText: "好感 +3 · 體力 +8", type: "polite" }
          ]
        }
      ];
    } else if (npc.isSpouse || npc.isSideConsort) {
      templates = [
        {
          subject: "枕畔花箋 · 暖閣溫湯盼君早歸",
          body: `${p.name}吾愛親啟：今日午後閒來無事，親手在暖閣換上了你最愛的沉水燻香，又溫了一壺桂花陳釀。你近日忙於朝堂與商務累瘦了許多，今夜可能早些回房，讓我在燈下替你鬆鬆肩？`,
          choices: [
            { label: "滿懷溫情覆箋，今夜早歸暖閣相擁", effectText: "好感 +10 · 情動大增 · 雙人情誼更深", type: "intimate_invite" },
            { label: "帶上點心同往花廳聽曲小酌放鬆", effectText: "耗銀 40 · 好感 +12 · 藝才 +2 · 心情 +12", type: "date" },
            { label: "回以情箋致歉並送上私房零用", effectText: "好感 +10 · 銀兩 +60（伴侶回贈私蓄）· 心情 +8", type: "warm" }
          ]
        },
        {
          subject: "梅下思君 · 內宅瑣事細稟",
          body: `${p.name}見字如晤：府中近日井井有條，我趁晴日替你整理了書齋手稿，又挑了一柄溫潤玉扇備著天熱時用。唯念及你獨自奔波在外，心中總是牽掛，特修小箋報平安。`,
          choices: [
            { label: "親筆寫下柔情長信回慰枕邊人", effectText: "好感 +10 · 銀兩 +60 · 心情 +8", type: "warm" },
            { label: "反約今宵紅燭帳底細訴相思", effectText: "好感 +10 · 情動 +18（暖閣纏綿更溫存）", type: "intimate_invite" },
            { label: "託人代答平安，忙完即歸", effectText: "好感 +3 · 體力 +8", type: "polite" }
          ]
        }
      ];
    } else {
      templates = [
        {
          subject: "茶肆偶得消息 · 順道致意",
          body: `${p.name}見字如晤：前幾日在城中茶肆品茗時，偶聞幾樁關於商路行市與黑風寨動向的風聲，又念及你近來修繕祖宅操勞，特修書一封並備薄禮相贈，盼你切莫累壞了身子。`,
          choices: [
            { label: "親筆回箋致謝並邀其過府品茗", effectText: "好感 +10 · 銀兩 +60 · 心情 +8", type: "warm" },
            { label: "回信詳詢消息細節並附贈見面禮", effectText: "耗銀 30 · 好感 +10 · 計謀 +2 · 查案線索進展", type: "investigate" },
            { label: "簡短回帖婉謝，專心料理族務", effectText: "好感 +3 · 體力 +8", type: "polite" }
          ]
        },
        {
          subject: npc.affinity >= 60 ? "暗香情箋 · 月下獨思君顏" : "花朝雅集 · 誠邀同遊松竹館",
          body: npc.affinity >= 60
            ? `${p.name}親啟：自上次一別，腦海中竟揮之不去你那雙流光溢彩的異瞳眉眼。今夜月色正好、花影扶疏，不知可願撇開繁雜族務，與我泛舟小酌，單獨說幾句體己話？`
            : `${p.name}親啟：近日城中戲台新排了一齣《牡丹亭》，松竹館裡也來了幾位擅長絲竹的名家。你整日埋首家事與書卷也太悶了些，不知可願賞臉與我同去聽曲小酌？`,
          choices: [
            { label: "欣然赴約，把酒聽曲共敘心事", effectText: "耗銀 40 · 好感 +12 · 藝才 +2 · 心情 +12", type: "date" },
            { label: "反邀對方夜訪暖閣私會小酌", effectText: "好感 +10 · 情動大幅上升（可順勢纏綿）", type: "intimate_invite" },
            { label: "託詞事務繁忙，改日再聚", effectText: "好感 -2 · 體力 +8", type: "decline" }
          ]
        },
        {
          subject: "郡城風波 · 懇請援手一二",
          body: `${p.name}足下：近日府中周轉略有滯礙，加之政敵在旁散播流言，處境頗為掣肘。思前想後，唯有你信義素著，不知貴府可願伸手相助？來日必厚報。`,
          choices: [
            { label: "慷慨解囊，以銀錢與名望力挺", effectText: "耗銀 120 · 好感 +18 · 家族聲望 +25 · 該世家關係 +12", type: "help_money" },
            { label: "親寫辯詞策論，替其化解流言", effectText: "依文才/計謀檢定 · 成功好感 +16 · 聲望 +18", type: "help_wit" },
            { label: "量力而行，回信寬慰但婉拒資助", effectText: "好感 -2 · 無損失", type: "decline" }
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

  // 122 rich balanced interactive events: 18 chaotic-era + 14 street-life + 60 House-of-Legacy + 30 romance events (incl. 10 post-marriage)
  // Orchestrated by an equilibrium director (fortuneMeter + max-2 streak guard) so fortune never stays permanently lucky or unlucky.
  function generateRandomEvent(state, categoryFilter = null) {
    const p = state.player;
    const pref = PREFECTURES.find(x => x.id === state.currentPrefId) || PREFECTURES[1];
    const guardBoost = (state.guards || 0) * 4 + state.npcs.filter(n => n.isRetainer && n.alive && n.retainerDuty === "guard_captain").length * 8;
    const luckyBoost = (p.gifts || []).includes("吉星高照") ? 6 : 0;
    const combatProb = Math.min(95, Math.max(35, Math.round(38 + p.stats.mar * 0.52 + (state.mansion.gate_wall || 0) * 4 + guardBoost + luckyBoost)));
    const witProb = Math.min(95, Math.max(38, Math.round(40 + (p.stats.lit + p.stats.sch) * 0.36 + luckyBoost)));
    const medProb = Math.min(95, witProb + ((p.skills || []).includes("杏林妙手") ? 15 : 0));
    const comProb = Math.min(95, Math.max(38, Math.round(40 + (p.stats.com + p.stats.sch) * 0.36 + luckyBoost)));
    const chaProb = Math.min(95, Math.max(42, Math.round(42 + (p.stats.cha + p.stats.art) * 0.34 + luckyBoost)));
    const lawProb = Math.min(95, Math.max(38, Math.round(38 + (p.stats.lit + p.stats.sch) * 0.34 + p.officialRank * 3 + Math.floor((p.gauges.influence || 0) / 10) + luckyBoost)));
    const duelProb = Math.max(combatProb, witProb);
    const taxAmt = Math.min(180, Math.max(45, Math.round(state.resources.silver * 0.14)));
    const isRomEligible = n => n.alive && n.met && n.clanId !== "clan_bandit" && !n.marriedToChildId && !n.isPriorGenElder && n.relation !== "先代長輩";
    const romPool = state.npcs.filter(isRomEligible).sort((a, b) => b.affinity - a.affinity);
    const topRom = romPool[0] || null;
    const secondRom = romPool[1] || null;
    const spousePool = state.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort));
    const mainPartner = spousePool[0] || null;
    const secondPartner = spousePool[1] || null;
    const aliveKid = state.children.find(c => c.alive) || null;

    const chaosEvents = [
      {
        id: "evt_bandit_scout", category: "chaos", tone: "crisis",
        title: "夜霧匪蹤 · 黑風寨探子窺宅",
        cg: CG_BANNERS.war,
        desc: `三更鼓響，夜霧中殘垣外忽有黑影晃動——竟是當年劫殺${state.clanName}的「黑風寨」探子摸到${pref.name}祖宅附近打探虛實！若能趁機生擒審問，必能挖出滅門慘案的關鍵線索。`,
        choices: [
          { title: "【提劍夜擒】親自領人設伏生擒探子逼供", meta: `勝算 ${combatProb}% · 成功獲血仇線索 +1、聲望 +35、繳獲銀兩 +140；失敗健康 -14`, prob: combatProb, action: "evt_bandit_fight" },
          { title: "【將計就計】暗中放走並尾隨追蹤其暗線", meta: `勝算 ${witProb}% · 成功獲血仇線索 +1、計謀 +3、零受傷風險`, prob: witProb, action: "evt_bandit_track" },
          { title: "【重金報官】花 90 兩打點衙門捕快連夜清剿", meta: "耗銀 90 · 100% 穩妥平安 · 聲望 +15", prob: 100, costSilver: 90, action: "evt_bandit_bribe" }
        ]
      },
      {
        id: "evt_ruins_cache", category: "chaos", tone: "blessing",
        title: "祖宅殘垣 · 廢墟暗格重見天日",
        cg: CG_BANNERS.mansion,
        desc: `清理祖宅後院坍塌的舊書齋時，在青磚暗格下敲出一隻封蠟紫檀木匣。匣上刻著${state.clanName}族徽，裡頭隱約藏有先祖留下的碎銀、孤本典籍或染血密函，卻也沾著陳年防盜毒粉。`,
        choices: [
          { title: "【細查機關】憑眼力與學識小心拆解暗扣開匣", meta: `勝算 ${witProb}% · 成功獲銀兩 +240、古籍 1 冊、血仇線索 +1`, prob: witProb, action: "evt_ruins_open" },
          { title: "【請巧匠啟封】花 60 兩延請城中鎖匠穩妥打開", meta: "耗銀 60 · 100% 穩妥獲得銀兩 +190 與聲望 +20", prob: 100, costSilver: 60, action: "evt_ruins_safe" },
          { title: "【敬稟先祖】先於宗祠供奉暗匣，靜候來日", meta: "100% 免費 · 家族聲望 +25 · 心情 +10", prob: 100, action: "evt_ruins_shrine" }
        ]
      },
      {
        id: "evt_noble_banquet", category: "chaos", tone: "tradeoff",
        title: "衣冠畫舫 · 南渡名士詩酒夜宴",
        cg: CG_BANNERS.court,
        desc: `${pref.name}幾家衣冠望族在畫舫擺下夜宴，藩鎮幕僚與數位名公子皆在座。席間有人故意提及${state.clanName}當年遇匪傾覆之舊事，語帶試探，滿座賓客目光齊齊望向你。`,
        choices: [
          { title: "【從容賦詩論政】以文才與氣度折服滿座名流", meta: `勝算 ${witProb}% · 成功聲望 +55、文才 +3`, prob: witProb, action: "evt_banquet_wit" },
          { title: "【豪爽敬酒結交】出資 80 兩廣撒帖箋結識才俊", meta: "耗銀 80 · 100% 結識 2 位不同名士（好感各 +10）· 魅力 +2", prob: 100, costSilver: 80, action: "evt_banquet_social" },
          { title: "【冷眼靜觀其變】不動聲色記下各派權貴往來", meta: "100% 免費 · 計謀 +2 · 心情 +5", prob: 100, action: "evt_banquet_watch" }
        ]
      },
      {
        id: "evt_refugee_tide", category: "chaos", tone: "tradeoff",
        title: "五季流民潮 · 飢民叩門求入塢堡",
        cg: CG_BANNERS.mansion,
        desc: `北地藩鎮交兵，數十名衣衫襤褸的流民扶老攜幼逃至${pref.name}，聚在祖宅外叩門哀求一口熱粥與容身之處。十六國以降，大族皆靠收容流民壯大塢堡部曲，然眼前府中糧草亦須精打細算。`,
        choices: [
          { title: "【開倉施粥納丁】撥出 15 擔糧草收留青壯流民", meta: "需糧草≥15 · 免費收得忠誠男僕 +1（未滿上限時）、農莊添佃、聲望 +45、清譽 +6", prob: 100, action: "evt_refugee_accept" },
          { title: "【教其尋活謀生】分給指路乾糧並薦往城中做工", meta: "100% 免費 · 聲望 +20 · 商才 +2 · 偶得流民口中黑風寨情報", prob: 100, action: "evt_refugee_guide" },
          { title: "【緊閉塢堡自保】亂世自顧不暇，婉言謝絕", meta: "100% 免費 · 糧草無損 · 定力 +4（清譽 -2）", prob: 100, action: "evt_refugee_close" }
        ]
      },
      {
        id: "evt_deserter_raid", category: "chaos", tone: "crisis",
        title: "藩鎮潰兵過境 · 持刃強索軍糧",
        cg: CG_BANNERS.war,
        desc: `鄰郡節度使火併落敗，一隊滿身血污的散兵游勇流竄至${pref.name}城郊，竟拿著斷槍堵住街口與祖宅門前，狂妄喝令交出「過路軍糧與犒賞銀」，否則便要縱火搶掠！`,
        choices: [
          { title: "【持兵迎戰驅寇】率護院與鄰里強硬擊退潰兵", meta: `勝算 ${combatProb}% · 成功獲軍功 +35、繳獲銀兩 +130、聲望 +40；失敗健康 -15`, prob: combatProb, action: "evt_deserter_fight" },
          { title: "【虛張聲勢智退】假託本地強藩旗號與官府巡營嚇退", meta: `勝算 ${witProb}% · 成功無損退敵、計謀 +3、聲望 +25；失敗被奪少許糧銀`, prob: witProb, action: "evt_deserter_bluff" },
          { title: "【破財消災打發】塞 60 兩碎銀或少許粗糧息事寧人", meta: "耗銀 60（銀不足則扣糧 10 擔）· 100% 平安無事", prob: 100, action: "evt_deserter_pay" }
        ]
      },
      {
        id: "evt_warlord_draft", category: "chaos", tone: "crisis",
        title: "節度使強徵丁壯 · 軍府招攬書記",
        cg: CG_BANNERS.court,
        desc: `駐守此方的節度使為備戰沙陀與南藩，下令各戶徵發丁壯與軍餉。軍府都虞候見你儀表不凡、字跡工整，倒提出可讓你入幕暫充十日「節度掌書記」以代兵役。`,
        choices: [
          { title: "【入幕充任掌書記】親赴軍府整理糧冊軍報折抵兵役", meta: `勝算 ${witProb}% · 100% 免費 · 成功得犒銀 +120、軍功 +30、政績 +25並結識一名武將`, prob: witProb, action: "evt_draft_scribe" },
          { title: "【自薦校場比試】以武藝折服都虞候免去族中攤派", meta: `勝算 ${combatProb}% · 免費 · 成功武藝 +3、軍功 +40、聲望 +35`, prob: combatProb, action: "evt_draft_martial" },
          { title: "【出資免役銀】繳納 80 兩免役銀安穩留守祖宅", meta: "耗銀 80 · 100% 平安免役 · 心情 +4", prob: 100, costSilver: 80, action: "evt_draft_pay" }
        ]
      },
      {
        id: "evt_beauty_harass", category: "chaos", tone: "crisis",
        title: "長街起風波 · 豪奴垂涎異瞳絕色",
        cg: CG_BANNERS.chamber,
        desc: `你獨自穿過長街坊市時，幾名藩鎮權貴家的囂張豪奴瞧見你那雙流光溢彩的異瞳與傾城容貌，竟淫笑著圍上前伸手欲扯衣袖，叫囂著要把你「請回府中做清倌侍酒」！`,
        choices: [
          { title: "【冷眼抽手迎擊】當街教訓囂張惡奴立威", meta: `勝算 ${combatProb}% · 成功聲望 +35、武藝 +2、清譽 +5；失敗擦傷健康 -10`, prob: combatProb, action: "evt_beauty_fight" },
          { title: "【高聲借勢周旋】巧借名流俠客出手解圍", meta: `勝算 ${chaProb}% · 免費 · 觸發名士英雄救美！立即結識一位未遇才俊（好感 +18）並贈壓驚銀 50 兩`, prob: chaProb, action: "evt_beauty_rescue" },
          { title: "【急智脫身避禍】借人群雜巷甩開惡奴歸宅", meta: "100% 免費 · 平安脫身 · 計謀 +2 · 艷名 +2", prob: 100, action: "evt_beauty_escape" }
        ]
      },
      {
        id: "evt_northern_caravan", category: "chaos", tone: "tradeoff",
        title: "朔漠胡漢商隊 · 異域奇貨低價急售",
        cg: CG_BANNERS.mansion,
        desc: `一支穿越十六國烽煙南下的朔漠胡漢駱駝商隊途經${pref.name}，因戰亂急欲脫手西域香料、良藥與奇珍。胡商首領見你通曉書算，既願廉價出貨，也願重金請你代核一批漢文關單。`,
        choices: [
          { title: "【代核胡漢關單】憑商才與文才替商隊核帳賺取重佣", meta: `勝算 ${comProb}% · 100% 免費 · 成功得佣銀 +145、商才 +3、獲贈靈藥`, prob: comProb, action: "evt_caravan_clerk" },
          { title: "【趁低收購奇珍】出銀 120 兩買下西域壓箱寶物", meta: "耗銀 120 · 100% 隨機獲得珍貴紅塵秘器或延壽／助孕秘藥 1 件", prob: 100, costSilver: 120, action: "evt_caravan_buy" },
          { title: "【打聽北疆風聞】請商隊喝茶換取中原與匪幫情報", meta: "100% 免費 · 獲血仇線索 +1 或商才 +2", prob: 100, action: "evt_caravan_intel" }
        ]
      },
      {
        id: "evt_fallen_aristocrat", category: "chaos", tone: "blessing",
        title: "衣冠南渡老儒 · 臨終託付孤本殘契",
        cg: CG_BANNERS.court,
        desc: `破廟廊下遇見一位衣冠南渡的垂暮老儒，其家族同樣毀於五季兵災。老儒臨終前見你氣度清貴、猶守禮數，顫抖著將一卷前朝孤本與舊宅暗藏銀契交託於你，只求清明時替他燒柱清香。`,
        choices: [
          { title: "【鄭重立誓應承】替老儒安葬並供奉牌位、接下遺物", meta: "100% 免費 · 獲隨機典籍 1 冊、遺銀 +95、聲望 +30、清譽 +6", prob: 100, action: "evt_oldscholar_accept" },
          { title: "【細查孤本夾頁】研讀老儒書卷中夾藏的前朝秘聞", meta: `勝算 ${witProb}% · 免費 · 文才 +3、計謀 +2，並有高機率挖出黑風寨幕後線索`, prob: witProb, action: "evt_oldscholar_study" },
          { title: "【變賣殘契賑濟】將舊契交予牙行折現並分贈同廟難民", meta: "100% 免費 · 得銀 +60、聲望 +40、幸運 +2", prob: 100, action: "evt_oldscholar_charity" }
        ]
      },
      {
        id: "evt_dynasty_coup", category: "chaos", tone: "tradeoff",
        title: "洛京宮變 · 五代中原天子易主！",
        cg: CG_BANNERS.court,
        desc: `八百里加急邸報震動九州！洛京爆發禁軍兵變，手握重兵的強藩節度使黃袍加身、改元易鼎！天下諸藩人心浮動，坊市糧鐵瞬間異動，正是「兵強馬壯者為天子」的五代驚變！`,
        choices: [
          { title: "【趁亂上書申冤】趁新朝清查舊黨之機遞狀追查滅門黑手", meta: `勝算 ${witProb}% · 免費 · 中原改元！成功獲血仇線索 +2、政績 +30`, prob: witProb, action: "evt_coup_petition" },
          { title: "【暗中低買高賣】緊盯新朝易主造成的物價劇震套利", meta: `勝算 ${comProb}% · 免費 · 中原改元！成功賺取暴利 +180 兩、商才 +3`, prob: comProb, action: "evt_coup_profit" },
          { title: "【緊守塢堡觀變】不站隊不招禍，專心整頓族中防務", meta: "100% 免費 · 中原改元！定力 +8、聲望 +25、平安度過動盪", prob: 100, action: "evt_coup_wait" }
        ]
      },
      {
        id: "evt_bad_coin", category: "chaos", tone: "crisis",
        title: "藩鎮濫鑄鉛鐵劣錢 · 坊市擠兌風波",
        cg: CG_BANNERS.mansion,
        desc: `割據藩鎮為籌軍費竟濫鑄摻鉛鐵錢，強令市井流通！一時間${pref.name}錢莊與米糧行大亂，百姓爭相拋售劣錢搶購米糧絲綢，物價一日三變。`,
        choices: [
          { title: "【慧眼辨偽套利】憑商才挑出足色官銅錢反手平抑獲利", meta: `勝算 ${comProb}% · 免費 · 成功賺銀 +160、商才 +3；失敗損失少量現銀`, prob: comProb, action: "evt_coin_arb" },
          { title: "【以工換糧保值】趁機替糧行核帳換取實物糧草", meta: "100% 免費 · 獲得糧草 +28 擔、商才 +1", prob: 100, action: "evt_coin_grain" },
          { title: "【倡議同業拒劣】聯名正派商賈穩住坊市秩序", meta: "100% 免費 · 聲望 +35、清譽 +5、魅力 +1", prob: 100, action: "evt_coin_civic" }
        ]
      },
      {
        id: "evt_plague_famine", category: "chaos", tone: "crisis",
        title: "荒年時疫蔓延 · 郡城缺醫少藥",
        cg: CG_BANNERS.mansion,
        desc: `連月烽火伴隨大旱，${pref.name}城外爆發時疫，醫館藥價飛漲十倍。街頭哀鴻遍野，府中門戶與周邊鄰里亦岌岌可危。`,
        choices: [
          { title: "【熬藥煮艾抗疫】親自動手採艾煎湯分發鄰里並護住家宅", meta: `勝算 ${witProb}% · 免費 · 成功聲望 +50、清譽 +8，並結識當地一位坐堂郎中或道士`, prob: witProb, action: "evt_plague_aid" },
          { title: "【出資捐藥賑災】花 70 兩採辦草藥交予善堂救治災民", meta: "耗銀 70 · 100% 聲望 +70、清譽 +10、幸運 +2", prob: 100, costSilver: 70, action: "evt_plague_donate" },
          { title: "【焚香閉門防疫】深居簡出以艾草燻宅，嚴防病氣入內", meta: "100% 免費 · 健康 +6、全家平安無恙", prob: 100, action: "evt_plague_seal" }
        ]
      },
      {
        id: "evt_temple_omen", category: "chaos", tone: "blessing",
        title: "亂世古剎祈福 · 異瞳奇緣問靈籤",
        cg: CG_BANNERS.court,
        desc: `城郊山腰古剎香火幽寂，亂世中仍有不少士子與隱士前來求籤問卜。廊下梅樹影裡，一位氣韻不凡的陌生男子正凝望著你那雙罕見的異瞳若有所思。`,
        choices: [
          { title: "【上前攀談結緣】與廊下陌生名士煮雪品茶論世道", meta: `勝算 ${chaProb}% · 免費 · 立即結識一位清冷或出塵名士（好感 +16）、藝才 +2`, prob: chaProb, action: "evt_temple_meet" },
          { title: "【搖筒誠求靈籤】向古佛與先祖祈求亂世平安與福運", meta: "100% 免費 · 幸運 +3、心情 +12、聲望 +15", prob: 100, action: "evt_temple_pray" },
          { title: "【添香油錢祈子】捐 50 兩香火為家族祈求子嗣與風水", meta: "耗銀 50 · 100% 獲贈「紫蘇安胎飲」1 份、幸運 +2、和睦 +8", prob: 100, costSilver: 50, action: "evt_temple_bless" }
        ]
      },
      {
        id: "evt_secret_auction", category: "chaos", tone: "tradeoff",
        title: "三更鬼市夜拍 · 落魄王孫流當重寶",
        cg: CG_BANNERS.chamber,
        desc: `五季王朝更迭頻仍，無數前朝王孫淪落街頭。子時暗市點起青燈，有人正秘密拍賣一箱從宮中帶出的玉器秘寶與半本染血名冊。`,
        choices: [
          { title: "【火眼撿漏拍寶】出價 110 兩拍下宮廷秘匣", meta: "耗銀 110 · 100% 獲未收集紅塵秘器 1 件（或轉手淨賺 220 兩）＋血仇線索 +1", prob: 100, costSilver: 110, action: "evt_auction_buy" },
          { title: "【暗中偷聽叫價】混跡鬼市記下買走染血名冊的買家身份", meta: `勝算 ${witProb}% · 免費 · 成功獲血仇線索 +1、計謀 +3`, prob: witProb, action: "evt_auction_spy" },
          { title: "【代人掌眼賺佣】替生客鑑別前朝玉器真偽賺取茶水費", meta: `勝算 ${comProb}% · 免費 · 成功賺銀 +110、商才 +2`, prob: comProb, action: "evt_auction_appraise" }
        ]
      },
      {
        id: "evt_rival_sabotage", category: "chaos", tone: "crisis",
        title: "門閥傾軋 · 對頭買通流言中傷",
        cg: CG_BANNERS.court,
        desc: `見${state.clanName}漸有起色，郡中嫉妒的豪強竟花錢僱傭長舌潑皮在茶館散播謠言，污衊你家「勾結山匪、出身不正」，意圖敗壞你家清譽與商路！`,
        choices: [
          { title: "【撰文登報反殺】揮毫寫就犀利檄文當眾揭穿對手醜聞", meta: `勝算 ${witProb}% · 免費 · 成功聲望 +55、文才 +3、清譽 +8；失敗清譽 -5`, prob: witProb, action: "evt_sabotage_essay" },
          { title: "【暗查幕後主使】順藤摸瓜揪出收錢造謠的潑皮反制", meta: `勝算 ${combatProb}% · 免費 · 成功奪回賠償銀 +120、計謀 +2、聲望 +35`, prob: combatProb, action: "evt_sabotage_strike" },
          { title: "【冷靜專注內修】清者自清，閉門精進不與宵小糾纏", meta: "100% 免費 · 定力 +6、心情 +4（聲望微降 -5）", prob: 100, action: "evt_sabotage_ignore" }
        ]
      },
      {
        id: "evt_courtesan_rescue", category: "chaos", tone: "tradeoff",
        title: "松竹館夜亂 · 醉漢權貴強逼清倌",
        cg: CG_BANNERS.chamber,
        desc: `途經松竹館後巷，忽聞琴弦崩斷與急促呼救——一名醉酒的藩鎮軍官竟欲強闖雅閣玷污一位尚守清白處子之身的絕色清倌！館中龜奴噤若寒蟬，無人敢出頭。`,
        choices: [
          { title: "【挺身拔刀解圍】出手護下清倌並喝退醉酒軍官", meta: `勝算 ${combatProb}% · 免費 · 成功結識松竹館花魁（好感 +22）＋謝銀 90 兩＋聲望 +30`, prob: combatProb, action: "evt_courtesan_save" },
          { title: "【巧計引開醉漢】假報巡城御史將至智解雅閣之危", meta: `勝算 ${witProb}% · 免費 · 成功結識花魁（好感 +18）＋計謀 +2`, prob: witProb, action: "evt_courtesan_wit" },
          { title: "【暗記軍官徽號】先避鋒芒，記下其所屬藩鎮以備日後利用", meta: "100% 免費 · 獲血仇或朝堂線索 +1、計謀 +2", prob: 100, action: "evt_courtesan_note" }
        ]
      },
      {
        id: "evt_imperial_envoy", category: "chaos", tone: "blessing",
        title: "微服密使過境 · 考察地方遺族",
        cg: CG_BANNERS.court,
        desc: `一名身著素袍卻氣度威嚴的朝廷微服巡察使在茶肆與你比鄰而坐，閒聊間問起「亂世之中，世家究應保境安民，抑或逐鹿中原」，言辭直指人心。`,
        choices: [
          { title: "【慷慨陳策安民】暢談屯田塢堡、賑濟流民與平匪良策", meta: `勝算 ${witProb}% · 免費 · 大獲賞識！政績 +45、聲望 +50、結識一名朝廷官員`, prob: witProb, action: "evt_envoy_policy" },
          { title: "【呈遞滅門冤狀】趁機將黑風寨勾結貪官之線索面呈密使", meta: "100% 免費 · 血仇線索 +2、清譽 +6", prob: 100, action: "evt_envoy_appeal" },
          { title: "【韜光養晦應對】不露鋒芒僅談風月詩書，免捲政爭", meta: "100% 免費 · 藝才 +2、定力 +5、賞銀 +60", prob: 100, action: "evt_envoy_humble" }
        ]
      },
      {
        id: "evt_child_prodigy", category: "chaos", tone: "blessing",
        title: "宗祠古樑奇遇 · 前朝兵書文脈殘卷",
        cg: CG_BANNERS.mansion,
        desc: `修補宗祠屋樑時，一隻藏於斗拱暗槽百年的油布竹筒墜落在地，裡頭竟是前朝大儒手註的《治族兵略與經義要旨》，墨跡如新！`,
        choices: [
          { title: "【傳授族中子嗣】以殘卷為族學教材悉心講授（無子嗣則自悟）", meta: "100% 免費 · 全體子嗣六維各 +4（若暫無子嗣則主角文才 +3、計謀 +3）", prob: 100, action: "evt_prodigy_teach" },
          { title: "【親身研讀兵略】由家主獨自徹夜精研行軍守堡之法", meta: "100% 免費 · 武藝 +3、計謀 +3、私兵士氣大振", prob: 100, action: "evt_prodigy_self" },
          { title: "【抄錄獻予書院】留副本自存、將抄本贈與郡城書院揚名", meta: "100% 免費 · 聲望 +60、文才 +2、清譽 +6", prob: 100, action: "evt_prodigy_share" }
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
          { title: "【當眾拆穿賴帳】細察湯面冷熱戳穿潑皮伎倆替老漢解圍", meta: `勝算 ${witProb}% · 免費 · 獲謝禮粗糧 +12 擔、聲望 +25、清譽 +5、免費飽餐體力 +15`, prob: witProb, action: "evt_food_help" },
          { title: "【買碗熱湯暖胃】花 15 兩與攤主老漢坐談早市風聞", meta: "耗銀 15 · 100% 體力 +25、心情 +14、健康 +6並打聽一則坊市商機", prob: 100, costSilver: 15, action: "evt_food_eat" },
          { title: "【幫算早市流水】順手教老漢分記炊餅與柴米帳目", meta: "100% 免費 · 得謝銀 +35、商才 +2、粗糧 +5 擔", prob: 100, action: "evt_food_ledger" }
        ]
      },
      {
        id: "evt_story_teahouse", category: "market", tone: "tradeoff",
        title: "十字茶肆 · 醒木一拍論前朝秘辛",
        cg: CG_BANNERS.court,
        desc: `午後茶館高朋滿座，說書先生醒木一拍，正講到五季某豪門當年運糧道被黑風寨劫掠的奇案，台下茶客議論紛紛，更有一位搖扇公子悄悄朝你投來探究目光。`,
        choices: [
          { title: "【即席對句題詞】替茶肆補寫一段精妙評書讚詞贏滿堂彩", meta: `勝算 ${witProb}% · 免費 · 文才 +2、藝才 +2、聲望 +35，並獲茶客打賞 +65 兩`, prob: witProb, action: "evt_tea_poem" },
          { title: "【靜坐記下暗話】免費蹭茶細聽台下商旅與說書人的暗語", meta: "100% 免費 · 血仇線索 +1（若已雪恨則計謀 +3、心情 +8）", prob: 100, action: "evt_tea_listen" },
          { title: "【打賞交好說書人】賞 25 兩茶錢請先生散場後單獨敘談", meta: "耗銀 25 · 100% 結識一名茶館說書人（好感 +16）並獲計謀 +2", prob: 100, costSilver: 25, action: "evt_tea_tip" }
        ]
      },
      {
        id: "evt_pawn_dispute", category: "market", tone: "tradeoff",
        title: "長街當鋪 · 寒門士子忍痛活當祖玉",
        cg: CG_BANNERS.mansion,
        desc: `當鋪高櫃前，一名衣衫洗得發白的年輕書生正為老父籌藥錢，含淚想活當一枚成色極佳的雙魚羊脂玉珮，狡猾夥計卻惡意壓價只肯給二十兩。`,
        choices: [
          { title: "【公道代估玉價】以世家眼力報出實價迫使當鋪按規矩作價", meta: `勝算 ${comProb}% · 免費 · 聲望 +30、清譽 +6、商才 +2，並結識一位落魄名士`, prob: comProb, action: "evt_pawn_fair" },
          { title: "【出資 60 兩相助】不收利息借錢替書生解燃眉之急", meta: "耗銀 60 · 100% 獲書生感恩贈古籍 1 冊、聲望 +50、清譽 +10", prob: 100, costSilver: 60, action: "evt_pawn_aid" },
          { title: "【暗查典當帳簿】趁隙留神流當區有無自家當年被劫之物", meta: "100% 免費 · 偶得血仇線索 +1 或計謀 +2", prob: 100, action: "evt_pawn_peek" }
        ]
      },
      {
        id: "evt_cloth_bargain", category: "market", tone: "blessing",
        title: "南市布莊 · 江南秋錦卸船搶購",
        cg: CG_BANNERS.chamber,
        desc: `一艘江南漕船甫抵${pref.name}碼頭，布莊剛擺出幾匹色澤如煙的雲紗與月白素錦，眾商販爭相出價，掌櫃忙得連算盤都撥不過來。`,
        choices: [
          { title: "【入櫃幫忙核算】捲起袖口替布莊掌櫃驗布核單半日", meta: `勝算 ${comProb}% · 免費 · 賺工銀 +85 兩、商才 +2，並結識布莊掌櫃`, prob: comProb, action: "evt_cloth_work" },
          { title: "【自製月白長衫】花 45 兩買段零頭雲錦回宅裁衣赴宴", meta: "耗銀 45 · 100% 魅力 +2、藝才 +2、艷名 +4、心情 +10", prob: 100, costSilver: 45, action: "evt_cloth_sew" },
          { title: "【品評布料紋樣】指點掌櫃江南權貴時興配色換取布莊厚禮", meta: `勝算 ${chaProb}% · 免費 · 獲贈「蘇繡絲帕」1 件＋聲望 +20`, prob: chaProb, action: "evt_cloth_style" }
        ]
      },
      {
        id: "evt_street_chess", category: "market", tone: "tradeoff",
        title: "柳蔭棋攤 · 百年「七星聚會」殘局",
        cg: CG_BANNERS.court,
        desc: `護城河畔老柳樹下圍滿市井閒人，一名白鬚棋客擺出玄妙象棋殘局，叫陣十文起押、破局者可得全桌彩頭。圍觀者無不皺眉搖頭。`,
        choices: [
          { title: "【凝神落子破局】憑計謀與棋理連棄雙車絕殺殘局", meta: `勝算 ${witProb}% · 免費 · 贏得彩頭銀 +105 兩、計謀 +3、聲望 +25`, prob: witProb, action: "evt_chess_solve" },
          { title: "【觀棋暗悟兵法】站在人圈外靜觀數局，默推攻守奇正", meta: "100% 免費 · 計謀 +2、文才 +1、定力 +5", prob: 100, action: "evt_chess_watch" },
          { title: "【以茶邀奕結交】請老棋客與同好茶攤切磋三盤", meta: "耗銀 20 · 100% 藝才 +3、心情 +12，並結識一名文雅才俊", prob: 100, costSilver: 20, action: "evt_chess_social" }
        ]
      },
      {
        id: "evt_night_market", category: "market", tone: "blessing",
        title: "宵禁暫開 · 夜市花燈挑擔長街",
        cg: CG_BANNERS.chamber,
        desc: `今夜郡城難得開宵禁，長街掛滿走馬燈與紙燈籠，糖葫蘆、香料袋、泥人與雕花玉梳攤沿河排開，熱鬧非凡。忽見一名走失的商賈幼童在燈影下抽泣。`,
        choices: [
          { title: "【護送幼童尋親】牽起孩童沿街高喚助其與焦急生父團聚", meta: "100% 免費 · 獲重謝銀 +80 兩、聲望 +35、清譽 +6、幸運 +1", prob: 100, action: "evt_night_child" },
          { title: "【燈下挑揀小物】花 30 兩在貨郎擔上淘揀精緻香囊與零嘴", meta: "耗銀 30 · 100% 獲「艾草香囊」1 枚、心情 +15、體力 +10", prob: 100, costSilver: 30, action: "evt_night_shop" },
          { title: "【提燈漫步賞夜】身披夜風欣賞人間煙火，暫忘亂世憂勞", meta: `勝算 ${chaProb}% · 免費 · 心情 +12、魅力 +1，極易在橋頭偶遇陌生佳公子`, prob: chaProb, action: "evt_night_stroll" }
        ]
      },
      {
        id: "evt_butcher_brawl", category: "market", tone: "crisis",
        title: "西市肉肆 · 惡霸家丁強賒霸市",
        cg: CG_BANNERS.war,
        desc: `西市肉案前，幾名橫行霸道的豪門家丁強提了兩扇豬肉便欲揚長而去，還一腳踹翻老實屠夫的肉案，引得整條街商販敢怒不敢言。`,
        choices: [
          { title: "【出手制住惡奴】當街扭住領頭家丁逼其照價賠銀道歉", meta: `勝算 ${combatProb}% · 免費 · 武藝 +2、聲望 +40、屠夫硬塞謝禮粗糧 +15 擔；失敗健康 -8`, prob: combatProb, action: "evt_butcher_fight" },
          { title: "【號召行會評理】高聲引律法聚起街鄰壓力迫使其乖乖付帳", meta: `勝算 ${witProb}% · 免費 · 清譽 +7、聲望 +35、文才 +1`, prob: witProb, action: "evt_butcher_law" },
          { title: "【暗跟惡奴歸處】悄然尾隨查清哪家惡霸縱容家丁橫行", meta: "100% 免費 · 計謀 +2，並查得一筆商路或血仇暗線", prob: 100, action: "evt_butcher_tail" }
        ]
      },
      {
        id: "evt_bathhouse_gossip", category: "market", tone: "tradeoff",
        title: "南城湯池 · 白霧氤氳聞官商私語",
        cg: CG_BANNERS.chamber,
        desc: `冬寒春峭，南城引山泉而建的溫湯澡堂熱氣蒸騰。隔著竹簾水霧，幾名州衙書吏與外郡鹽商正泡在湯池裡壓低聲音聊著下月官鹽與軍糧走向。`,
        choices: [
          { title: "【閉目靜聽秘聞】不動聲色將官鹽行市與暗道情報盡收耳底", meta: `勝算 ${witProb}% · 免費 · 計謀 +2、商才 +2，並有高機率收穫血仇線索或套利消息`, prob: witProb, action: "evt_bath_listen" },
          { title: "【舒身解乏養神】花 20 兩換一間暖泉靜室好好浸浴解疲", meta: "耗銀 20 · 100% 體力 +35、健康 +12、傷病 -10、心情 +12", prob: 100, costSilver: 20, action: "evt_bath_soak" },
          { title: "【隔簾搭話結緣】與隔壁嗓音清朗的陌生公子閒談風雅", meta: `勝算 ${chaProb}% · 免費 · 結識一名城中才俊（好感 +14）、艷名 +2`, prob: chaProb, action: "evt_bath_meet" }
        ]
      },
      {
        id: "evt_herb_collector", category: "market", tone: "blessing",
        title: "城門藥市 · 山農背簍獻野生紫芝",
        cg: CG_BANNERS.mansion,
        desc: `清晨城門藥材早市上，一名滿腳泥濘的採藥山農正小心翼翼打開油紙，露出一株品相奇異的深山紫芝，卻被兩個藥販子哄騙說成不值錢的枯木菇。`,
        choices: [
          { title: "【識藥戳破騙局】當場點破紫芝真價助山農免受奸商坑騙", meta: `勝算 ${witProb}% · 免費 · 山農感激相贈「金瘡玉露膏」1 份＋聲望 +30＋清譽 +6`, prob: witProb, action: "evt_herb_truth" },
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
          { title: "【連破三燈奪魁】從容提筆解開壓軸孤本典故謎底", meta: `勝算 ${witProb}% · 免費 · 獲彩銀 +90 兩、隨機典籍 1 冊、文才 +2、聲望 +35`, prob: witProb, action: "evt_riddle_win" },
          { title: "【以畫代謎雅戲】揮墨在白燈籠上繪就墨竹引滿街喝彩", meta: `勝算 ${chaProb}% · 免費 · 藝才 +3、魅力 +2，並結識一位溫潤書生名士`, prob: chaProb, action: "evt_riddle_art" },
          { title: "【記謎歸家自習】將奇僻典故抄回祖宅研讀精進科舉學識", meta: "100% 免費 · 文才 +2、心情 +6", prob: 100, action: "evt_riddle_copy" }
        ]
      },
      {
        id: "evt_matchmaker_tea", category: "market", tone: "blessing",
        title: "東市茶寮 · 官媒品茗細問異瞳佳婿",
        cg: CG_BANNERS.chamber,
        desc: `你在東市茶寮歇腳時，兩位嗓門爽朗的官媒恰在鄰桌翻看各郡門第婚書，乍見你雙色異瞳、風儀絕塵，登時眼睛一亮湊上前來殷勤問起你的家世與擇偶條件。`,
        choices: [
          { title: "【從容遞帖攀談】借官媒之口打探城中德才兼備之未婚名士", meta: "100% 免費 · 立即結識一位未遇佳公子（好感 +14），並開通媒官紅線七折優惠！", prob: 100, action: "evt_match_chat" },
          { title: "【贈茶言明門風】略表「重情守禮」之意樹立清貴世家形象", meta: "100% 免費 · 聲望 +25、清譽 +5、魅力 +2", prob: 100, action: "evt_match_dignity" },
          { title: "【委婉謝絕離去】眼下專注興復家業，暫不談兒女私情", meta: "100% 免費 · 定力 +6、商才 +1", prob: 100, action: "evt_match_decline" }
        ]
      },
      {
        id: "evt_courier_lost", category: "market", tone: "tradeoff",
        title: "十里長亭 · 驛馬腳夫遺落火漆商函",
        cg: CG_BANNERS.mansion,
        desc: `城西十里驛道酒旗外，一名滿頭大汗的商隊腳夫匆匆換馬時，不慎從革囊跌出一封蓋著赤色火漆的加急商信，信角還夾著半張轉運憑證。`,
        choices: [
          { title: "【疾步追還原主】原封不動交還腳夫並替其繫牢革囊", meta: "100% 免費 · 獲東家厚謝銀 +85 兩、聲望 +30、清譽 +6", prob: 100, action: "evt_courier_return" },
          { title: "【幫補受潮貨單】替急得冒汗的腳夫重謄被雨淋花之清單", meta: `勝算 ${comProb}% · 免費 · 獲潤筆銀 +75 兩、商才 +2、文才 +1`, prob: comProb, action: "evt_courier_help" },
          { title: "【細辨火漆印紋】先記下憑證商號名諱再交予驛站代轉", meta: "100% 免費 · 計謀 +2，偶得黑風寨銷贓商號線索 +1", prob: 100, action: "evt_courier_trace" }
        ]
      },
      {
        id: "evt_wine_tasting", category: "market", tone: "blessing",
        title: "杏花酒肆 · 新釀竹葉青開壇品評",
        cg: CG_BANNERS.chamber,
        desc: `街角老字號杏花酒肆新啟一壇陳年竹葉青，酒香飄出半條長街！掌櫃擺出青瓷小盞廣邀過路賓客免費試飲，若能為新酒題一雅名並寫招牌，願奉重禮。`,
        choices: [
          { title: "【提筆題匾命名】為新酒題字「碧雪春」並親書招牌", meta: `勝算 ${witProb}% · 免費 · 獲潤筆銀 +95 兩、藝才 +2、聲望 +30`, prob: witProb, action: "evt_wine_name" },
          { title: "【細品清酒解憂】淺酌兩盞佳釀與鄰桌酒客暢談江湖趣聞", meta: "100% 免費 · 心情 +18、體力 +15，偶遇結識一位豪爽名士", prob: 100, action: "evt_wine_drink" },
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
          { title: "【賞銀 20 兩啟蒙】賞些銅錢並教他認寫十個常用大字", meta: "耗銀 20 · 100% 聲望 +40、清譽 +8、幸運 +2、心情 +12", prob: 100, costSilver: 20, action: "evt_orphan_teach" },
          { title: "【記其勤懇招用】若祖宅男僕尚有空缺則引進府中做小廝管飽", meta: "100% 免費 · 祖宅男僕 +1（若已滿則獲銀 +50、聲望 +25）", prob: 100, action: "evt_orphan_hire" }
        ]
      }
    ];

    // 14 authentic House of Legacy (Wu Jin You Shi Jia) balanced clan events:
    // 5 genuine crises + 5 hard tradeoffs + 4 comeback blessings
    const holEvents = [
      {
        id: "evt_hol_shop_fire", category: "hol", tone: "crisis",
        reqCond: () => state.shops.length > 0 || state.resources.silver >= 100,
        title: "商肆走水 · 城中鋪面突發祝融災",
        cg: CG_BANNERS.war,
        desc: `深夜梆子剛過，${pref.name}商街忽起濃煙火光——自家或相鄰貨棧不慎打翻油燈走水！火勢借風蔓延，若不急時處置，庫房貨品與周邊商譽必遭重創。`,
        choices: [
          { title: "【率眾搶救貨倉】冒煙火領僕衛與街鄰潑水救貨", meta: `勝算 ${combatProb}% · 免費 · 成功保住家財並獲聲望 +30、武藝 +1；失敗嗆傷健康 -12、折損銀兩或糧草`, prob: combatProb, action: "evt_hol_fire_fight" },
          { title: "【急撥救火修繕銀】花 95 兩僱水龍隊撲救並撫卹夥計", meta: "耗銀 95 · 100% 保住產業與口碑 · 聲望 +20 · 清譽 +4", prob: 100, costSilver: 95, action: "evt_hol_fire_pay" },
          { title: "【棄貨保人撤離】果斷斷尾求生，先保全員性命無傷", meta: "100% 免費 · 無人員受傷，然折損現銀 12%（至多 140 兩）與心情 -8", prob: 100, action: "evt_hol_fire_cut" }
        ]
      },
      {
        id: "evt_hol_steward_embezzle", category: "hol", tone: "crisis",
        reqCond: () => state.farms.length > 0 || (state.servants || 0) > 0,
        title: "農莊查帳 · 莊頭夥計疑私藏收成",
        cg: CG_BANNERS.mansion,
        desc: `核對季度糧冊時，你察覺管事莊頭報上的田租與實際收成頗有出入，坊間更隱約傳出其暗中私藏新糧倒賣的風聲。然無憑無據貿然撤換，亦恐引動佃戶人心浮動。`,
        choices: [
          { title: "【密查田契實帳】憑商才與計謀暗核倉廩抓現行", meta: `勝算 ${comProb}% · 免費 · 成功追回贓銀 +135 兩、糧 +18 擔、商才 +2；失敗冤枉良才聲望 -15、心情 -8`, prob: comProb, action: "evt_hol_steward_audit" },
          { title: "【敲山震虎責退】不動聲色令其補交差額並降職察看", meta: "100% 免費 · 追回些許糧草 +10 擔、計謀 +1，然難絕後患（心情 -4）", prob: 100, action: "evt_hol_steward_warn" },
          { title: "【重整族規嚴懲】耗銀 50 兩另聘清廉帳房徹底清查", meta: "耗銀 50 · 100% 追回糧 +22 擔、清譽 +6、聲望 +20", prob: 100, costSilver: 50, action: "evt_hol_steward_clean" }
        ]
      },
      {
        id: "evt_hol_court_impeach", category: "hol", tone: "crisis",
        reqCond: () => p.officialRank >= 1 || state.resources.reputation >= 350,
        title: "風聞彈劾 · 朝堂政敵聯章發難",
        cg: CG_BANNERS.court,
        desc: `木秀於林，風必摧之！嫉妒${state.clanName}崛起的政敵暗中勾結御史，竟以「結交豪強、擴張過速」為由聯章彈劾於你，朝堂上下流言四起，稍有不慎便會折損聲望與政績！`,
        choices: [
          { title: "【據理上疏反駁】憑文才、計謀與朝堂權勢逐條辯駁", meta: `勝算 ${lawProb}% · 免費 · 成功反噬對手政績 +50、聲望 +45；失敗政績 -35、聲望 -30、忌憚 +6`, prob: lawProb, action: "evt_hol_impeach_defend" },
          { title: "【重金疏通清流】花 120 兩託人遞帖請朝中名士作保撤案", meta: "耗銀 120 · 100% 化險為夷 · 忌憚 -4 · 平安落幕", prob: 100, costSilver: 120, action: "evt_hol_impeach_lobby" },
          { title: "【主動自請罰俸】低調上書引咎自謙，以退為進避過鋒芒", meta: "100% 免費 · 聲望 -22、政績 -20，然清譽 +4、忌憚歸穩", prob: 100, action: "evt_hol_impeach_bow" }
        ]
      },
      {
        id: "evt_hol_warlord_tax", category: "hol", tone: "crisis",
        title: "藩鎮苛捐 · 荒唐「夜明稅」臨門",
        cg: CG_BANNERS.war,
        desc: `五季藩鎮軍費告急，駐軍竟巧立名目向${pref.name}大戶強徵「夜明稅」與「山林氣息錢」，稅吏手持虎符與軍棍登門催繳，滿街商賈苦不堪言！`,
        choices: [
          { title: "【援例據理力爭】以律法功名與藩府書吏周旋豁免", meta: `勝算 ${lawProb}% · 免費 · 成功全額免稅、聲望 +40、清譽 +6；失敗遭報復扣銀且忌憚 +6`, prob: lawProb, action: "evt_hol_tax_argue" },
          { title: "【照章納稅消災】忍痛繳納苛捐（按現銀計，銀少則納糧 12 擔）", meta: `需銀 ${taxAmt} 兩（不足扣糧 12 擔）· 100% 平安打發稅吏，心情 -6`, prob: 100, action: "evt_hol_tax_pay" },
          { title: "【暗聯商會拖延】聯合商賈陽奉陰違拖過徵稅期限", meta: `勝算 ${comProb}% · 免費 · 成功保住家財、商才 +2；失敗被罰銀 55 兩與聲望 -15`, prob: comProb, action: "evt_hol_tax_stall" }
        ]
      },
      {
        id: "evt_hol_lawsuit_crisis", category: "hol", tone: "crisis",
        title: "公堂爭訟 · 豪強惡人先告狀",
        cg: CG_BANNERS.court,
        desc: `郡中一名橫行鄉里的豪強覬覦你家祖宅旁的一塊肥沃舊地界，竟偽造前朝斷契搶先將${state.clanName}告上縣衙公堂，妄圖趁你勢單力薄強佔祖產！`,
        choices: [
          { title: "【親登公堂對簿】細查偽契破綻當堂揭穿豪強誣告", meta: `勝算 ${lawProb}% · 免費 · 勝訴獲賠銀 +115 兩、聲望 +45、清譽 +8；敗訴賠銀 65 兩、聲望 -25`, prob: lawProb, action: "evt_hol_law_argue" },
          { title: "【花錢和解息訟】出銀 85 兩請地方鄉紳出面調停撤訴", meta: "耗銀 85 · 100% 保住祖地界 · 省心免訟累", prob: 100, costSilver: 85, action: "evt_hol_law_settle" },
          { title: "【忍痛退讓地角】割捨邊角荒地免捲官司消耗精力", meta: "100% 免費 · 平安撤案，然聲望 -22、心情 -10、定力 +5", prob: 100, action: "evt_hol_law_yield" }
        ]
      },
      {
        id: "evt_hol_imperial_levy", category: "hol", tone: "tradeoff",
        title: "聖旨急徵 · 朝廷討叛籌措軍餉",
        cg: CG_BANNERS.court,
        desc: `天使捧詔而至！朝廷大軍正與割據叛鎮血戰，前線軍糧告急，特下旨令各郡世家大族量力捐輸糧草或軍餉，事成後按功行賞，抗旨推諉者則恐惹天顏不悅。`,
        choices: [
          { title: "【慷慨輸糧助軍】捐出 25 擔存糧支持平叛義師", meta: "需糧草≥25 · 100% 軍功 +65、聲望 +70、清譽 +8、權勢 +6", prob: 100, action: "evt_hol_levy_grain" },
          { title: "【捐銀 120 兩代糧】出資助餉並順道結交押糧軍官", meta: "耗銀 120 · 100% 軍功 +55、政績 +35、聲望 +55", prob: 100, costSilver: 120, action: "evt_hol_levy_silver" },
          { title: "【哭窮呈報災情】上表詳陳遭匪滅門尚未復原懇請寬免", meta: "100% 免費 · 保住全數銀糧，然聲望 -18、朝堂忌憚 +4", prob: 100, action: "evt_hol_levy_plead" }
        ]
      },
      {
        id: "evt_hol_dike_relief", category: "hol", tone: "tradeoff",
        title: "江堤決口 · 賑災銀糧處置公事",
        cg: CG_BANNERS.mansion,
        desc: `連日暴雨衝垮下游江堤，數百畝良田化為澤國。郡衙撥下一批賑災銀糧委託地方清流世家協同發放，然官場慣例多有中飽私囊者，如何抉擇盡在一念之間。`,
        choices: [
          { title: "【親身清廉賑災】親赴堤壩施粥築堤絕不貪墨分文", meta: "耗體力 20 · 100% 清譽 +12、聲望 +70、政績 +50（需自貼粗糧 10 擔，不足則折損體力）", prob: 100, action: "evt_hol_dike_honest" },
          { title: "【暗中截留油水】趁帳目混亂暗扣二成賑款充實私囊", meta: "100% 免費 · 暴得銀兩 +220 兩，然清譽 -15、忌憚 +10、聲望 -25", prob: 100, action: "evt_hol_dike_skim" },
          { title: "【以工代賑統籌】憑商才組織災民修堤換糧兼顧公私", meta: `勝算 ${comProb}% · 免費 · 成功得酬銀 +75 兩、聲望 +40、商才 +2；失敗僅保無過`, prob: comProb, action: "evt_hol_dike_plan" }
        ]
      },
      {
        id: "evt_hol_ally_sos", category: "hol", tone: "tradeoff",
        title: "友族急信 · 鄰郡世家遭匪圍困求援",
        cg: CG_BANNERS.war,
        desc: `一隻染血信鴿落入庭院——鄰郡望族突遭叛軍流寇合圍，族中子弟正浴血死守塢堡卻糧盡彈絕，飛書懇請${state.clanName}雪中送炭接濟糧草或出謀解圍！`,
        choices: [
          { title: "【調糧援救友族】急送 20 擔存糧馳援突圍", meta: "需糧草≥20 · 100% 該世家關係 +35、聲望 +55、獲謝銀 +110 兩與清譽 +6", prob: 100, action: "evt_hol_sos_grain" },
          { title: "【飛書獻計解圍】連夜擬定圍魏救趙奇策助其反殺", meta: `勝算 ${witProb}% · 免費 · 成功該世家關係 +24、計謀 +3、聲望 +35；失敗未能奏效`, prob: witProb, action: "evt_hol_sos_wit" },
          { title: "【亂世自顧不暇】回信婉拒，堅守自家塢堡不冒險", meta: "100% 免費 · 銀糧無損，然該世家關係 -18、聲望 -10", prob: 100, action: "evt_hol_sos_refuse" }
        ]
      },
      {
        id: "evt_hol_usurper_letter", category: "hol", tone: "tradeoff",
        title: "藩王密信 · 欲圖九五拉攏結盟",
        cg: CG_BANNERS.court,
        desc: `深夜心腹密使潛入書房，呈上一封無印火漆密函：擁兵自重的強藩直言「當今天子軟弱難掌社稷，欲取而代之」，重金許諾若${state.clanName}暗中配合，他日裂土封侯！`,
        choices: [
          { title: "【密奏告發謀逆】連夜呈送朝廷御史台揭發藩王野心", meta: "100% 免費 · 政績 +60、聲望 +50、清譽 +8，然與武藩交惡（關係 -25）", prob: 100, action: "evt_hol_usurp_report" },
          { title: "【暗收金銀觀望】不動聲色收下藩王重禮卻暫不立字據", meta: "100% 免費 · 獲密銀 +260 兩、計謀 +2，然忌憚 +12、清譽 -10", prob: 100, action: "evt_hol_usurp_bribe" },
          { title: "【當場焚函明志】燒毀密信稱從未見過，絕不捲入皇位血爭", meta: "100% 免費 · 定力 +10、心情 +6、平安避禍", prob: 100, action: "evt_hol_usurp_burn" }
        ]
      },
      {
        id: "evt_hol_joint_impeach", category: "hol", tone: "tradeoff",
        reqCond: () => p.officialRank >= 1 || state.resources.reputation >= 350,
        title: "聯名彈劾 · 清流邀約扳倒貪墨權臣",
        cg: CG_BANNERS.court,
        desc: `數名剛直御史掌握了某貪墨權臣剋扣軍餉的鐵證，登門邀約${state.clanName}共同署名聯章彈劾。此役成則名揚天下、大快人心，敗則必遭權臣殘酷反撲！`,
        choices: [
          { title: "【提筆聯署彈劾】挺身與清流合力於金殿揭發貪官", meta: `勝算 ${lawProb}% · 免費 · 成功政績 +65、聲望 +65、清譽 +10；失敗遭反噬聲望 -30、忌憚 +8`, prob: lawProb, action: "evt_hol_joint_join" },
          { title: "【暗通消息賣情】私下派人向權臣通風報信換取封口重金", meta: "100% 免費 · 獲封口銀 +180 兩，然清譽 -12、聲望 -20", prob: 100, action: "evt_hol_joint_leak" },
          { title: "【婉謝保持中立】稱族小力微不便涉險，靜觀朝堂風雲", meta: "100% 免費 · 平安無事 · 定力 +5", prob: 100, action: "evt_hol_joint_stay" }
        ]
      },
      {
        id: "evt_hol_illegitimate_son", category: "hol", tone: "tradeoff",
        reqCond: () => (!p.virginity?.yuanyang && state.npcs.some(n => n.intimacyCount > 0 && !n.isSpouse && !n.isSideConsort)) || state.children.some(c => c.alive && c.age >= 16),
        title: "紅塵舊債 · 外室私生子歸宗",
        cg: CG_BANNERS.chamber,
        desc: (() => {
          const pastLover = state.npcs.find(n => n.alive && n.intimacyCount > 0 && !n.isSpouse && !n.isSideConsort)
            || state.npcs.find(n => n.intimacyCount > 0 && !n.isSpouse && !n.isSideConsort);
          if (!p.virginity?.yuanyang && pastLover) {
            const statusText = pastLover.alive ? "如今孕父外院難養" : "如今故人已逝、外院難養";
            return `暮雨霏霏，一名衣著素淨的舊僕抱著一個粉雕玉琢、生就與你如出一轍雙色異瞳的稚童跪在祖宅門前，哽咽呈上信物——竟是你早年與「${pastLover.name}」露水情緣後暗中誕下的私生麟兒！${statusText}，特送來叩問家主是否願認祖歸宗。`;
          }
          const adultSon = state.children.find(c => c.alive && c.age >= 16 && c.generation > state.generation)
            || state.children.find(c => c.alive && c.age >= 16);
          const isSibling = adultSon && adultSon.generation <= state.generation;
          return `暮色微雨中，族中${isSibling ? "同輩兄弟" : "已成年的"}「${adultSon ? adultSon.name : "子嗣"}」紅著眼眶領回一名生就雙色異瞳的粉雕玉琢稚童跪在宗祠外請罪——原是他先前在外游歷時與心上人暗結珠胎誕下的${isSibling ? "私生幼姪" : "私生幼孫"}，如今外室染病無力撫養，懇請家主網開一面准其認祖歸宗！`;
        })(),
        choices: [
          { title: "【明媒認宗 · 寫入正譜】堂堂正正迎入宗祠寫入族譜培育", meta: "100% 免費 · 立即新增一名異瞳私生子入族（可抓周、讀書、傳位）＋聲望 +25＋心情 +16，然清譽 -4（有正側室時和睦 -6）", prob: 100, action: "evt_hol_bastard_open" },
          { title: "【暫養外院 · 予銀撫育】撥 60 兩妥善安置後再徐圖入譜", meta: "耗銀 60 · 100% 迎入子嗣並免除流言與後宅失和，孕父／子嗣好感提升", prob: 100, costSilver: 60, action: "evt_hol_bastard_quiet" },
          { title: "【恪守門風 · 贈銀斷緣】為護清譽與後宅安寧，婉拒認親", meta: "100% 免費 · 清譽 +5、後宅和睦 +6，不收私生子（孕父／子嗣好感下降）", prob: 100, action: "evt_hol_bastard_refuse" }
        ]
      },
      {
        id: "evt_hol_locust_plague", category: "hol", tone: "crisis",
        reqCond: () => state.farms.length > 0 || state.date.year >= 2,
        title: "遮天蝗災 · 農莊田禾告急",
        cg: CG_BANNERS.war,
        desc: `烈日當空，北風忽捲來漫天黑雲——成群飛蝗撲向${pref.name}城郊稻田！佃農們敲鑼驅趕卻杯水車薪，若不立即發動人手挖溝焚蝗，本季收成恐將顆粒無收！`,
        choices: [
          { title: "【親率佃農滅蝗】捲起衣袖下田指揮挖溝點火撲殺蝗群", meta: `勝算 ${combatProb}% · 免費 · 成功護住良田獲糧 +20 擔、聲望 +40、清譽 +6；失敗勞累健康 -10、折糧 18 擔`, prob: combatProb, action: "evt_hol_locust_lead" },
          { title: "【重金雇夫捕蝗】花 85 兩僱請城中流民連夜捕蝗炒食", meta: "耗銀 85 · 100% 化解蝗患保住糧倉 · 聲望 +30 · 清譽 +5", prob: 100, costSilver: 85, action: "evt_hol_locust_hire" },
          { title: "【搶收未熟青禾】能保幾成算幾成，免得傷及族人身子", meta: "100% 免費 · 全員平安，然存糧損失 16 擔、心情 -8", prob: 100, action: "evt_hol_locust_cut" }
        ]
      },
      {
        id: "evt_hol_tomb_robber", category: "hol", tone: "crisis",
        reqCond: () => (state.mansion.ancestral_hall || 0) >= 1 || (state.fengshui || 0) >= 1,
        title: "祖墳盜掘風波 · 先靈受驚報官",
        cg: CG_BANNERS.war,
        desc: `守墓老僕連滾帶爬奔回祖宅稟報：昨夜月黑風高，一夥持洛陽鏟的摸金校尉竟摸上${state.clanName}山麓祖墳欲盜掘陪葬玉器，墓碑外土已被翻動！`,
        choices: [
          { title: "【提兵上山擒賊】親率護院火速包圍山坳生擒盜墓賊", meta: `勝算 ${combatProb}% · 免費 · 成功繳獲贓銀 +125 兩、聲望 +45、武藝 +2；失敗受驚受傷健康 -12、聲望 -15`, prob: combatProb, action: "evt_hol_tomb_fight" },
          { title: "【花銀修墳設哨】出資 80 兩請官府通緝並加固石碑墓室", meta: "耗銀 80 · 100% 安撫先靈 · 聲望 +25 · 清譽 +5", prob: 100, costSilver: 80, action: "evt_hol_tomb_pay" },
          { title: "【低調掩土祭奠】息事寧人悄悄修平墓土免傳壞名聲", meta: "100% 免費 · 避免流血，然心情 -12、聲望 -18", prob: 100, action: "evt_hol_tomb_quiet" }
        ]
      },
      {
        id: "evt_hol_exam_scandal", category: "hol", tone: "tradeoff",
        reqCond: () => p.examRank >= 1 || p.officialRank >= 1,
        title: "科場舞弊案 · 主考徇私風波",
        cg: CG_BANNERS.court,
        desc: `本屆秋闈放榜後爆出驚天醜聞：某副主考竟收受權貴賄賂，暗中將一名落榜紈絝改為中舉！你恰巧握有當時謄錄試卷的關鍵旁證，正反兩派皆連夜派人登門遊說。`,
        choices: [
          { title: "【鐵面作證雪冤】呈上鐵證揭發科場徇私護住寒門學子", meta: `勝算 ${lawProb}% · 免費 · 成功政績 +55、聲望 +50、清譽 +10；失敗遭考官同黨報復忌憚 +8、聲望 -18`, prob: lawProb, action: "evt_hol_exam_truth" },
          { title: "【收受封口重金】閉口不談此事換取權貴暗中奉上的謝銀", meta: "100% 免費 · 獲封口銀 +210 兩，然清譽 -14、朝堂忌憚 +10、聲望 -22", prob: 100, action: "evt_hol_exam_bribe" },
          { title: "【託病稱不知情】遠離科場是非渦流，專心經營自家門庭", meta: "100% 免費 · 平安抽身 · 定力 +6", prob: 100, action: "evt_hol_exam_silent" }
        ]
      },
      {
        id: "evt_hol_inner_poison", category: "hol", tone: "crisis",
        reqCond: () => state.npcs.filter(n => n.alive && (n.isSpouse || n.isSideConsort)).length >= 2,
        title: "後宅暗算 · 晚膳下藥爭寵風波",
        cg: CG_BANNERS.chamber,
        desc: `府中後院忽傳爭執！一名側君暗中買通小廝在另一位寵侍的晚膳裡摻入安神迷藥，意圖使其昏睡失儀、惹家主厭惡，誰知被老僕撞破，正側室頓時鬧得不可開交！`,
        choices: [
          { title: "【明察秋毫整家法】憑計謀查清始末公正訓誡，令眾人心服", meta: `勝算 ${witProb}% · 免費 · 成功後宅和睦 +14、定力 +6、聲望 +20；失敗處斷不公和睦 -12`, prob: witProb, action: "evt_hol_inner_judge" },
          { title: "【備禮各安其心】花 55 兩請郎中調養並各贈錦緞撫慰平息", meta: "耗銀 55 · 100% 化解醋海危機 · 後宅和睦 +12 · 正側室好感 +4", prob: 100, costSilver: 55, action: "evt_hol_inner_soothe" },
          { title: "【煩悶甩袖離去】懶理後宅爭風吃醋，暫宿書房清靜幾日", meta: "100% 免費 · 省心一時，然和睦 -14、心情 -8、正側室好感 -4", prob: 100, action: "evt_hol_inner_ignore" }
        ]
      },
      {
        id: "evt_hol_academy_tour", category: "hol", tone: "blessing",
        title: "名儒書院游學 · 鴻儒講經契機",
        cg: CG_BANNERS.court,
        desc: `鄰郡百年名門書院特邀當世大儒開壇講學三日，廣發英雄帖邀約天下士子與世家子弟前來游學切磋，正是打破學業瓶頸、結交當世名流的大好良機！`,
        choices: [
          { title: "【親赴書院問道】攜筆墨親赴講壇研習經史並結識賢才", meta: "100% 免費 · 文才 +4、計謀 +2，並結識一位溫潤書生名士（好感 +16）", prob: 100, action: "evt_hol_acad_self" },
          { title: "【遣子嗣入院旁聽】帶族中幼童少年赴書院開闊眼界（無子則自修）", meta: "100% 免費 · 全體子嗣文才與藝才各 +5（若尚無子嗣則主角文才 +3、藝才 +3）", prob: 100, action: "evt_hol_acad_kids" },
          { title: "【以詩會友奪彩】在書院文會吟詩作賦贏取山長筆墨賞銀", meta: "100% 免費 · 聲望 +45、銀兩 +75 兩、藝才 +2", prob: 100, action: "evt_hol_acad_poem" }
        ]
      },
      {
        id: "evt_hol_horse_foal", category: "hol", tone: "blessing",
        title: "良駒踏月歸廄 · 喜添千里小馬駒",
        cg: CG_BANNERS.mansion,
        desc: `府中馬廄竟出了一樁奇聞！前幾日你家或鄰坊兩匹駿馬夜半私奔入山，三日後竟踏著月色雙雙歸來，身後還活蹦亂跳跟著一匹毛色如雪、神駿異常的小千里駒！`,
        choices: [
          { title: "【納入馬廄馴養】若尚未擁有良駒則留作坐騎，已有則售予豪族", meta: "100% 免費 · 獲「照夜玉獅子」良駒 1 匹（若已有良駒則高價售出淨賺 +210 兩！）", prob: 100, action: "evt_hol_foal_keep" },
          { title: "【贈馬結交望族】將雪白寶駒作為厚禮贈予友邦世家換取情誼", meta: "100% 免費 · 隨機友族關係 +30、聲望 +50、清譽 +6", prob: 100, action: "evt_hol_foal_gift" },
          { title: "【編入私兵騎隊】交予演武場教頭馴作軍馬提振私兵氣勢", meta: "100% 免費 · 私兵士氣 +15、武藝 +2、軍功 +25", prob: 100, action: "evt_hol_foal_army" }
        ]
      },
      {
        id: "evt_hol_free_retainer", category: "hol", tone: "blessing",
        title: "茶樓知音 · 寒門奇士分文不取拜門",
        cg: CG_BANNERS.court,
        desc: `你在茶樓論及亂世興家之道時，鄰桌一名布衣奇士聽得拍案叫絕，起身長揖道：「久聞家主歷劫不折、仁義素著，在下願拜入貴府充當門客，分文安家銀不取，不知可願收留？」`,
        choices: [
          { title: "【倒履相迎收門客】立即禮聘入府為門客（免 150 兩安家銀！）", meta: "100% 免費 · 立即免費獲忠誠門客 1 名（席滿則自動加開客舍 +1 或贈 120 兩＋典籍）", prob: 100, action: "evt_hol_ret_accept" },
          { title: "【結為布衣至交】不以主僕相稱，引為平輩知己長久往來", meta: "100% 免費 · 結識高才名士（好感 +24）、聲望 +35、文才 +2", prob: 100, action: "evt_hol_ret_friend" },
          { title: "【請教經商兵略】促膝長談一夜盡得對方平生絕學心得", meta: "100% 免費 · 文才 +2、商才 +2、計謀 +2、心情 +12", prob: 100, action: "evt_hol_ret_learn" }
        ]
      },
      {
        id: "evt_hol_ally_rescue", category: "hol", tone: "blessing",
        title: "俠義結金蘭 · 貴人馳車贈糧解困",
        cg: CG_BANNERS.mansion,
        desc: `聽聞${state.clanName}近來歷經風波，一名素來敬重你氣節的豪爽公子竟親自押送兩車新米與雪花紋銀登門相贈，朗聲笑道：「亂世相扶本是男兒本分，這點薄禮權作結交之資！」`,
        choices: [
          { title: "【慨然收禮結金蘭】接下厚意並與對方焚香結拜互為臂助", meta: "100% 免費 · 銀兩 +160、糧草 +30 擔、結識並好感 +20", prob: 100, action: "evt_hol_res_accept" },
          { title: "【僅受半數顯風骨】只收米糧與半數銀錢以示世家清高氣節", meta: "100% 免費 · 銀兩 +85、糧草 +20 擔、聲望 +50、清譽 +8", prob: 100, action: "evt_hol_res_half" },
          { title: "【設席對飲訴衷腸】留宿暖閣把酒言歡深化彼此情誼", meta: "100% 免費 · 結識佳客好感 +22、情意 +15、心情 +18、藝才 +2", prob: 100, action: "evt_hol_res_wine" }
        ]
      },
      {
        id: "evt_hol_bandit_siege", category: "hol", tone: "crisis",
        reqCond: () => state.date.year >= 2,
        title: "流民圍城 · 潰兵夜撲祖宅塢堡",
        cg: CG_BANNERS.war,
        desc: `鄰縣戰敗潰兵裹挾數百流民湧入${pref.name}城外，竟趁著夜色舉火撲向${state.clanName}祖宅塢堡，高喊開門獻出糧銀，門樓火把映紅半邊天！`,
        choices: [
          { title: "【登牆死守擊潰匪軍】親率護院與私兵憑高放箭殺退來敵", meta: `勝算 ${combatProb}% · 免費 · 成功繳獲贓銀 +125 兩、軍功 +45、聲望 +55；失敗負傷健康 -14、失銀 85 兩與糧 15 擔`, prob: combatProb, action: "evt_hol_siege_fight" },
          { title: "【擲銀遣退免動干戈】城頭擲出 95 兩買路銀驅離流民潰兵", meta: "耗銀 95 · 100% 保住宅院與全員安康 · 定力 +5 · 心情 -6", prob: 100, costSilver: 95, action: "evt_hol_siege_ransom" },
          { title: "【退入暗窖保全性命】掩護族眾暫避密室，任由外院倉糧受損", meta: "100% 免費 · 零傷亡，然存糧折損 22 擔、聲望 -20、心情 -10", prob: 100, action: "evt_hol_siege_evac" }
        ]
      },
      {
        id: "evt_hol_plague_outbreak", category: "hol", tone: "crisis",
        reqCond: () => state.date.year >= 2,
        title: "時疫肆虐 · 施藥濟世風波",
        cg: CG_BANNERS.war,
        desc: `亂世大災之後必有大疫！${pref.name}城中忽起寒熱時疫，藥鋪湯劑一帖難求，街坊人心惶惶。若坐視疫氣蔓延，不僅百姓遭殃，府中下人亦恐受牽連！`,
        choices: [
          { title: "【辨證配藥設棚濟世】憑學識醫理煎煮辟瘟湯分發鄉鄰", meta: `勝算 ${medProb}%（杏林妙手 +15%）· 免費 · 成功聲望 +60、清譽 +12、文才 +2；失敗染疫健康 -14、心情 -10`, prob: medProb, action: "evt_hol_plague_herb" },
          { title: "【重金購藥分發坊鄰】撥銀 90 兩採辦艾草靈藥救治染疫者", meta: "耗銀 90 · 100% 遏止疫病波及府邸 · 聲望 +45 · 清譽 +10 · 健康 +6", prob: 100, costSilver: 90, action: "evt_hol_plague_buy" },
          { title: "【封門薰艾嚴防疫氣】緊閉府門十日謝絕往來保自家平安", meta: "100% 免費 · 健康無損，然心情 -8、聲望 -15、清譽 -5", prob: 100, action: "evt_hol_plague_seal" }
        ]
      },
      {
        id: "evt_hol_imperial_conscript", category: "hol", tone: "crisis",
        reqCond: () => state.date.year >= 2 && (state.fief.troops >= 20 || p.nobilityRank >= 1 || state.resources.reputation >= 200),
        title: "聖旨點兵 · 朝廷急徵族兵赴陣",
        cg: CG_BANNERS.court,
        desc: `兵部急檄馳抵${pref.name}！朝廷討伐叛鎮傷亡慘重、亟待補充兵馬，特下旨命各家名門大族點派精壯族兵或出資募勇赴前線效力！`,
        choices: [
          { title: "【點兵赴陣立戰功】親率護院私兵響應王師奔赴前線殺敵", meta: `勝算 ${combatProb}% · 免費 · 成功軍功 +65、聲望 +50、賞銀 +110 兩、忌憚 -6；失敗受傷健康 -10、折兵損望`, prob: combatProb, action: "evt_hol_conscript_send" },
          { title: "【出銀募勇代族應徵】撥銀 110 兩招募精壯壯丁充作官軍", meta: "耗銀 110 · 100% 獲軍功 +45、政績 +40、聲望 +35、忌憚 -8", prob: 100, costSilver: 110, action: "evt_hol_conscript_hire" },
          { title: "【援例上表乞免丁役】稱家族劫後初復人丁單薄懇請豁免", meta: `勝算 ${lawProb}% · 免費 · 成功免役兼得聲望 +15、計謀 +2；失敗遭參抗旨忌憚 +12、聲望 -28、罰銀 60`, prob: lawProb, action: "evt_hol_conscript_exempt" }
        ]
      },
      {
        id: "evt_hol_rival_slander", category: "hol", tone: "tradeoff",
        reqCond: () => state.date.year >= 2,
        title: "敵族挑撥離間 · 暗箭難防風波",
        cg: CG_BANNERS.court,
        desc: `城中忽起惡毒流言，稱${state.clanName}竟暗中假扮盜匪洗劫鄰郡世家商隊！查證之下原是忌妒你家崛起的敵對勢力在背後偽造書信、挑撥你與友族交惡！`,
        choices: [
          { title: "【查筆跡當堂拆穿】蒐羅證據在各族家主面前揭破離間詭計", meta: `勝算 ${witProb}% · 免費 · 成功友族關係 +35、聲望 +55、計謀 +3；失敗未能自清關係 -20、聲望 -18`, prob: witProb, action: "evt_hol_slander_expose" },
          { title: "【備禮設席把酒釋疑】花 85 兩親攜名茶厚禮登門向友族開誠布公", meta: "耗銀 85 · 100% 化解嫌隙 · 友族關係 +28 · 聲望 +30 · 清譽 +6", prob: 100, costSilver: 85, action: "evt_hol_slander_gift" },
          { title: "【將計就計反手挑唆】暗施反間令敵族內訌並迫其賠罪讓利", meta: `勝算 ${witProb}% · 免費 · 成功獲賠銀 +140 兩、計謀 +3、聲望 +25（清譽 -6）；失敗反噬忌憚 +10、聲望 -25`, prob: witProb, action: "evt_hol_slander_counter" }
        ]
      },
      {
        id: "evt_hol_martial_match", category: "hol", tone: "tradeoff",
        title: "擂台比武招親 · 豪門擇婿盛會",
        cg: CG_BANNERS.court,
        desc: `${pref.name}名門在長街搭起十丈紅綢擂台舉辦「比武招親」，各郡豪俊公子紛紛登台角藝，彩頭竟有紋銀百兩與美男才俊青眼，台下人聲鼎沸！`,
        choices: [
          { title: "【登台亮劍奪魁】親身躍上紅綢擂台以武會友力壓群雄", meta: `勝算 ${combatProb}% · 免費 · 成功結識絕色俊彥（好感 +28）＋彩銀 +110 兩＋聲望 +45＋武藝 +2；失敗擦傷健康 -10、武藝 +1`, prob: combatProb, action: "evt_hol_match_fight" },
          { title: "【台下品茗觀戰】從容觀摩各派身手並結交看台名門子弟", meta: "100% 免費 · 零風險結識世家名流（好感 +14）· 藝才 +1 · 心情 +6", prob: 100, action: "evt_hol_match_watch" },
          { title: "【暗盤眼光押彩】細察各家拳腳破綻順勢下注勝負贏取彩金", meta: `勝算 ${witProb}% · 免費 · 成功淨賺彩銀 +135 兩、計謀 +2；失敗輸銀 50 兩、清譽 -4`, prob: witProb, action: "evt_hol_match_bet" }
        ]
      },
      {
        id: "evt_hol_rebel_spy", category: "hol", tone: "crisis",
        reqCond: () => p.nobilityRank >= 1 || state.fief.troops >= 40 || state.resources.reputation >= 350,
        title: "神秘暗探查兵 · 朝廷密察封地私兵",
        cg: CG_BANNERS.court,
        desc: `護院急報：近幾日有數名口音陌生的神秘客商在${state.clanName}塢堡與封地校場外徘徊窺探，疑似朝廷或敵對藩鎮派來密查我族私兵虛實的細作！`,
        choices: [
          { title: "【開門設宴呈清冊】坦蕩邀入大堂驗看合法民團名冊以消猜忌", meta: `勝算 ${witProb}% · 免費 · 成功忌憚 -10、政績 +35、聲望 +30；失敗遭挑刺忌憚 +10、聲望 -20`, prob: witProb, action: "evt_hol_spy_entertain" },
          { title: "【暗贈茶敬封口】派心腹密塞 100 兩紋銀請探子美言回報", meta: "耗銀 100 · 100% 平安平息猜忌（忌憚 -6），然清譽 -6", prob: 100, costSilver: 100, action: "evt_hol_spy_bribe" },
          { title: "【擒拿細作繳腰牌】暗中扣押探子逼問幕後主使並驅出境", meta: `勝算 ${combatProb}% · 免費 · 成功計謀 +3、獲線索或贓銀 +100 兩（忌憚微增 +4）；失敗走脫招怨忌憚 +15、健康 -8`, prob: combatProb, action: "evt_hol_spy_expel" }
        ]
      },
      {
        id: "evt_hol_clan_poetry", category: "hol", tone: "blessing",
        title: "名門曲水流觴 · 江南文會雅集",
        cg: CG_BANNERS.court,
        desc: `春風和煦，數家清流望族聯名發來燙金請柬，邀你赴城郊蘭亭參加「曲水流觴」文會詩社，不僅匯聚當世才俊名士，亦容各家攜子弟隨席切磋！`,
        choices: [
          { title: "【七步成詩驚四座】執毫賦詩力壓滿席贏盡清流美譽", meta: "100% 免費 · 聲望 +50、文才 +3、藝才 +2，並結識書卷名士（好感 +20）", prob: 100, action: "evt_hol_poetry_shine" },
          { title: "【攜族中子嗣赴宴】帶領後輩見識名士風采開拓眼界", meta: "100% 免費 · 全體在世子嗣文才 +4、藝才 +4、魅力 +3（無子則主角魅力 +3、心情 +15）", prob: 100, action: "evt_hol_poetry_kids" },
          { title: "【藉詩會暗聯商盟】與同席家主把盞暢談順勢拓展世家交情", meta: "100% 免費 · 隨機友族關係 +22、獲潤筆禮銀 +85 兩、情意 +12", prob: 100, action: "evt_hol_poetry_network" }
        ]
      },
      {
        id: "evt_hol_gamble_rescue", category: "hol", tone: "blessing",
        title: "義釋賭債名士 · 落魄公子感恩報效",
        cg: CG_BANNERS.mansion,
        desc: `行經長街賭坊外，見一名氣度不凡的俊雅公子被數名打手團團圍住逼債，神情狼狽卻仍傲骨錚錚——原是遭莊家設局欠下賭債無法脫身，見你經過不禁投來求助目光。`,
        choices: [
          { title: "【仗義代償解困】出銀 75 兩替其贖回借據並以禮相待", meta: "耗銀 75 · 100% 結識高才名士（好感 +30）、聲望 +55、清譽 +10、其所屬世家關係 +20", prob: 100, costSilver: 75, action: "evt_hol_grescue_pay" },
          { title: "【當場拆穿老千局】憑眼力與智計戳破賭坊灌鉛骰子震懾眾人", meta: `勝算 ${witProb}% · 免費 · 成功免費救人（好感 +26）＋罰賠銀 +70 兩＋聲望 +50＋計謀 +3；失敗略起衝突健康 -6，仍結緣 +12`, prob: witProb, action: "evt_hol_grescue_wit" },
          { title: "【贈言勸誡歸正途】出面說和寬限還期並勸其戒賭發奮", meta: "100% 免費 · 清譽 +8、聲望 +25、心情 +10、幸運 +2", prob: 100, action: "evt_hol_grescue_advice" }
        ]
      },
      {
        id: "evt_hol_shop_bidding", category: "hol", tone: "tradeoff",
        reqCond: () => state.date.year >= 2 || state.resources.silver >= 120,
        title: "黃金旺鋪競標 · 群族角逐鬧市",
        cg: CG_BANNERS.mansion,
        desc: `${pref.name}最繁華的十字街口騰出一間臨街旺鋪，衙門公開張榜競標，城中數家世家商號皆遣掌櫃前來叫價角逐，籌碼節節攀升！`,
        choices: [
          { title: "【砸銀奪標搶商機】出銀 130 兩力壓群族搶下旺鋪經營權", meta: "耗銀 130 · 100% 既有商鋪免費升一級（若尚無商鋪則轉租淨收 +190 兩）· 聲望 +55 · 商才 +2", prob: 100, costSilver: 130, action: "evt_hol_bid_win" },
          { title: "【佯攻抬價坑敵族】故作勢在必得誘使敵對商閥高位接盤", meta: `勝算 ${comProb}% · 免費 · 成功賺取退讓費 +125 兩、計謀 +3、聲望 +25；失敗弄巧成拙聲望 -15、心情 -8`, prob: comProb, action: "evt_hol_bid_bluff" },
          { title: "【順水做情讓友族】主動退出競標把旺鋪讓予友邦世家承租", meta: "100% 免費 · 友族關係 +28、聲望 +30、獲謝禮 +55 兩", prob: 100, action: "evt_hol_bid_ally" }
        ]
      },
      {
        id: "evt_hol_expose_villain", category: "hol", tone: "tradeoff",
        title: "長街惡少橫行 · 揭發作奸犯科案",
        cg: CG_BANNERS.court,
        desc: `漫步${pref.name}市集時，你親眼撞見某豪族紈絝少爺縱僕毆打菜農、強搶商販貨物，更有知情茶客悄悄塞來此人平日魚肉鄉里的罪證字條！`,
        choices: [
          { title: "【具狀揭發為民除害】親赴郡衙實名舉報惡少作奸犯科罪行", meta: `勝算 ${lawProb}% · 免費 · 成功聲望 +55、清譽 +12、政績 +45、賞銀 +85 兩；失敗遭豪門反撲聲望 -20、忌憚 +6`, prob: lawProb, action: "evt_hol_villain_report" },
          { title: "【密遞罪證索封口銀】暗中派人持證找其族長私下了結", meta: `勝算 ${witProb}% · 免費 · 成功獲封口銀 +190 兩、計謀 +2（清譽 -10）；失敗招怨清譽 -14、忌憚 +10、聲望 -22`, prob: witProb, action: "evt_hol_villain_blackmail" },
          { title: "【多一事不如少一事】不動聲色悄然離去免惹豪門禍端", meta: "100% 免費 · 平安無事 · 定力 +5，然清譽微降 -3", prob: 100, action: "evt_hol_villain_skip" }
        ]
      },
      {
        id: "evt_hol_clan_purge", category: "hol", tone: "crisis",
        reqCond: () => state.date.year >= 2 && (p.officialRank >= 1 || state.resources.reputation >= 200),
        title: "權門抄家變故 · 故舊託孤求庇",
        cg: CG_BANNERS.court,
        desc: `京城急報傳來：某位曾與你家有數面之緣的世家重臣遭聖上震怒下旨滿門抄斬！其倖存家僕趁夜叩開後門，哀求暫借偏院藏身並懇請家主替其申冤求赦！`,
        choices: [
          { title: "【冒險庇護上疏求赦】暗中收留並聯絡清流具表替其無辜旁支請赦", meta: `勝算 ${lawProb}% · 免費 · 成功聲望 +65、清譽 +12、謝銀 +135 兩並結識忠義名士（好感 +30）；失敗遭牽連忌憚 +14、聲望 -25、罰銀 70`, prob: lawProb, action: "evt_hol_purge_shelter" },
          { title: "【匿名贈銀助其南渡】塞予 95 兩盤纏助其換裝連夜出城遠遁", meta: "耗銀 95 · 100% 無牽連之憂 · 聲望 +45 · 清譽 +10 · 幸運 +2", prob: 100, costSilver: 95, action: "evt_hol_purge_fund" },
          { title: "【焚信劃界明哲保身】即刻燒毀舊日往來書札謝絕入門以免滅門之禍", meta: "100% 免費 · 朝堂忌憚 -8、定力 +6，然清譽 -8、心情 -10", prob: 100, action: "evt_hol_purge_cut" }
        ]
      },
      {
        id: "evt_hol_royal_decree_match", category: "hol", tone: "tradeoff",
        reqCond: () => state.resources.reputation >= 250 || p.officialRank >= 2,
        title: "御前賜婚懿旨 · 皇親攀結風雲",
        cg: CG_BANNERS.court,
        desc: `宮中內侍宣讀口諭：洛京宗室有意與近年聲名鵲起的${state.clanName}結為秦晉世交，欲賜下宗室旁支儀仗聯誼。應承則須耗銀備厚禮，推辭則恐拂逆天顏！`,
        choices: [
          { title: "【備禮接旨結宗室】奉上 100 兩厚禮與洛京宗室深締盟好", meta: "耗銀 100 · 100% 洛京宗室關係 +35、聲望 +65、政績 +40、忌憚 -10", prob: 100, costSilver: 100, action: "evt_hol_rmatch_accept" },
          { title: "【婉詞辭謝保自主】以「先靈未安、專志興家」為由巧妙回絕", meta: `勝算 ${chaProb}% · 免費 · 成功得體周全聲望 +35、清譽 +8、魅力 +2；失敗惹宗室不悅關係 -20、忌憚 +8、聲望 -15`, prob: chaProb, action: "evt_hol_rmatch_tact" },
          { title: "【以詩畫玉匣轉結文交】改贈名家書畫化賜婚為清雅世交", meta: "100% 免費 · 洛京宗室關係 +10、聲望 +20、藝才 +2、心情 +6", prob: 100, action: "evt_hol_rmatch_gift" }
        ]
      },
      {
        id: "evt_hol_treasury_audit", category: "hol", tone: "crisis",
        reqCond: () => state.date.year >= 2 && (p.officialRank >= 1 || state.shops.length > 0 || state.resources.silver >= 300),
        title: "欽差巡按查帳 · 府庫稅冊核驗",
        cg: CG_BANNERS.court,
        desc: `朝廷欽差御史突襲巡按${pref.name}，手持金牌查核各大世家與官員的稅賦帳冊！若被查出帳目紕漏或隱匿田產，輕則重罰補稅，重則參劾貪墨！`,
        choices: [
          { title: "【敞開實帳任憑核查】自信帳目清白，請欽差逐頁核對田契商冊", meta: `勝算 ${comProb}% · 免費 · 成功清廉獲讚聲望 +50、清譽 +10、政績 +45、忌憚 -8；失敗核出疏漏罰銀 80 兩、忌憚 +8、聲望 -20`, prob: comProb, action: "evt_hol_audit_open" },
          { title: "【連夜延帳房平冊款待】花 90 兩請老帳房核平細節並禮敬隨員", meta: "耗銀 90 · 100% 順利過關 · 聲望 +20 · 忌憚 -5", prob: 100, costSilver: 90, action: "evt_hol_audit_feast" },
          { title: "【託病拖延暗毀舊冊】試圖趁夜偷換有瑕疵的舊年商稅流水帳", meta: `勝算 ${witProb}% · 免費 · 成功瞞天過海計謀 +2（清譽 -4）；失敗當場敗露罰銀 100 兩、忌憚 +15、清譽 -12`, prob: witProb, action: "evt_hol_audit_delay" }
        ]
      },
      {
        id: "evt_hol_caravan_ambush", category: "hol", tone: "crisis",
        reqCond: () => state.date.year >= 2 || state.shops.length > 0,
        title: "官道商隊遇伏 · 族中貨車告急",
        cg: CG_BANNERS.war,
        desc: `氣喘吁吁的夥計騎著快馬奔回報信：咱家行經山谷官道的商隊突遭蒙面匪徒截道劫貨，對方竟扯下了咱家的商隊隊旗，夥計與貨車眼看就要落入賊手！`,
        choices: [
          { title: "【急調護院馳援反殺】親自領人抄小路奇襲山谷奪回商貨", meta: `勝算 ${combatProb}% · 免費 · 成功奪貨兼繳贓銀 +135 兩、聲望 +45、武藝 +2（並追出線索）；失敗負傷健康 -12、失銀 80 兩`, prob: combatProb, action: "evt_hol_caravan_charge" },
          { title: "【急籌買路銀贖貨】派人攜 85 兩過山銀火速贖回人車貨箱", meta: "耗銀 85 · 100% 人貨雙全保住商譽 · 聲望 +15 · 商才 +1", prob: 100, costSilver: 85, action: "evt_hol_caravan_ransom" },
          { title: "【傳令棄車保人撤退】留得青山在，先令夥計棄貨逃生回城", meta: "100% 免費 · 全員平安無傷，然貨損折銀 75 兩與糧 12 擔、心情 -8", prob: 100, action: "evt_hol_caravan_abandon" }
        ]
      },
      {
        id: "evt_hol_west_caravan", category: "hol", tone: "blessing",
        title: "西域胡商求協 · 奇貨通商奇遇",
        cg: CG_BANNERS.mansion,
        desc: `一支滿載香料明玉的西域大商隊停駐${pref.name}客棧，胡商首領因不諳中原商律久久談不妥買賣，久聞${state.clanName}家主才智過人，特備禮登門求助說合！`,
        choices: [
          { title: "【居間說合促成巨單】憑商才與口才替胡商議定兩全合約", meta: `勝算 ${comProb}% · 免費 · 成功獲豐厚佣銀 +160 兩、商才 +3、聲望 +40；未盡全功仍得茶敬 +45 兩、商才 +1`, prob: comProb, action: "evt_hol_west_broker" },
          { title: "【七十兩淘購西域奇珍】趁胡商急於脫手，花 70 兩低價買下壓箱秘寶", meta: "耗銀 70 · 100% 隨機獲未收藏紅塵秘器 1 件（已滿則獲麒麟送子湯＋金瘡玉露膏）· 聲望 +35", prob: 100, costSilver: 70, action: "evt_hol_west_buy" },
          { title: "【贈輿圖結異域善緣】免費繪贈官道水陸圖助其一路平安", meta: "100% 免費 · 聲望 +35、清譽 +8、幸運 +2、情意 +12", prob: 100, action: "evt_hol_west_guide" }
        ]
      },
      {
        id: "evt_hol_people_revolt", category: "hol", tone: "blessing",
        title: "義民起義逐寇 · 郡城光復獻捷",
        cg: CG_BANNERS.war,
        desc: `鄰近州縣百姓久苦叛軍橫徵暴斂，昨夜竟萬眾齊心揭竿而起，裡應外合將盤踞城頭的流寇殺得大敗而逃！捷報傳遍街巷，各方義士與豪傑紛紛歡慶！`,
        choices: [
          { title: "【領兵助剿清殘匪】率護院協助義民追擊潰寇擴大戰果", meta: "100% 免費 · 軍功 +55、聲望 +50、賞銀 +95 兩、私兵士氣 +10", prob: 100, action: "evt_hol_revolt_join" },
          { title: "【設棚安民復市集】協助鄉民修葺街市並分發茶水安定人心", meta: "100% 免費 · 聲望 +60、清譽 +12、政績 +25、心情 +12", prob: 100, action: "evt_hol_revolt_comfort" },
          { title: "【結納義軍奇才俊彥】設席款待參與光復城池的豪俠與書生", meta: "100% 免費 · 結識未識豪傑名士（好感 +24）、聲望 +25、魅力 +2", prob: 100, action: "evt_hol_revolt_recruit" }
        ]
      },
      {
        id: "evt_hol_banned_books", category: "hol", tone: "crisis",
        reqCond: () => (state.mansion.school || 0) >= 1 || p.stats.lit >= 50 || state.date.year >= 2,
        title: "書齋曝書驚變 · 夾藏禁書風波",
        cg: CG_BANNERS.court,
        desc: `秋高氣爽，府中僕役在院內晾曬舊書齋藏書時，竟從先朝舊箱底抖落數冊朝廷明令查禁的兵讖奇書！偏巧牆外有鄰坊探頭張望，若傳入御史耳中恐成大禍！`,
        choices: [
          { title: "【連夜密焚嚴封口】趁夜悄悄焚毀禁書並敲打知情僕役", meta: `勝算 ${witProb}% · 免費 · 成功化險為夷計謀 +3、定力 +5；失敗煙味走風遭議忌憚 +8、清譽 -6`, prob: witProb, action: "evt_hol_books_burn" },
          { title: "【坦蕩上繳郡衙表忠】主動將舊箱禁書封送官府以示清白", meta: "100% 免費 · 朝堂忌憚 -10、清譽 +10、聲望 +30，唯心痛藏書心情 -6", prob: 100, action: "evt_hol_books_turnin" },
          { title: "【暗藏密室研讀奇策】冒險留存抄錄其兵略奇謀再毀原冊", meta: `勝算 ${witProb}% · 免費 · 成功文才 +3、計謀 +4（忌憚微增 +5）；失敗官差搜查罰銀 90 兩、忌憚 +15、聲望 -25`, prob: witProb, action: "evt_hol_books_hide" }
        ]
      },
      {
        id: "evt_hol_drought_well", category: "hol", tone: "crisis",
        reqCond: () => state.date.year >= 2 || state.farms.length > 0,
        title: "千里赤地旱災 · 鑿井引水抗旱",
        cg: CG_BANNERS.war,
        desc: `入夏兩月滴雨未降，${pref.name}城郊稻田龜裂成紋、溪澗見底！佃農望天長嘆，若不立即鑿井引水或籌資抗旱，秋收恐將大幅減產！`,
        choices: [
          { title: "【親率佃農連夜鑿井】捲袖下田領眾深掘水井引泉灌禾", meta: `勝算 ${combatProb}% · 免費 · 成功搶救新糧 +20 擔、聲望 +45、清譽 +8；失敗中暑健康 -10、折糧 18 擔`, prob: combatProb, action: "evt_hol_drought_dig" },
          { title: "【撥銀購水車賑旱戶】出資 95 兩購置翻車水具並賑濟佃農", meta: "耗銀 95 · 100% 保住農莊收成 · 聲望 +40 · 清譽 +10 · 政績 +15", prob: 100, costSilver: 95, action: "evt_hol_drought_fund" },
          { title: "【縮衣節食緊守倉糧】省減府邸開銷靜待天降甘霖", meta: "100% 免費 · 身體無恙，然存糧折損 15 擔、心情 -10、聲望 -12", prob: 100, action: "evt_hol_drought_ration" }
        ]
      },
      {
        id: "evt_hol_bank_run", category: "hol", tone: "crisis",
        reqCond: () => state.date.year >= 2 && (state.shops.length > 0 || state.resources.silver >= 300 || (state.clanTreasury || 0) >= 200),
        title: "錢莊擠兌風潮 · 借貸催債危機",
        cg: CG_BANNERS.mansion,
        desc: `市井突傳某大錢莊捲款潛逃，整條長街瞬間爆發擠兌恐慌！各家商號往來票據一時難兌，連你家合作的商夥與債主也慌忙湧上門來催討現銀！`,
        choices: [
          { title: "【亮銀現兌穩定商信】當街搬出雪花現銀從容兌付並低收恐慌票據", meta: `勝算 ${comProb}% · 免費 · 成功商譽大振聲望 +55、套利淨賺 +115 兩、商才 +3；失敗周轉吃虧折銀 95 兩、聲望 -18`, prob: comProb, action: "evt_hol_bank_stabilize" },
          { title: "【出銀百兩聯商平市】撥銀 100 兩與各大世家商會聯手墊資止慌", meta: "耗銀 100 · 100% 平息風潮 · 聲望 +45 · 清譽 +8 · 友族關係 +20", prob: 100, costSilver: 100, action: "evt_hol_bank_inject" },
          { title: "【緊閉帳房靜觀其變】暫停票據往來免受波及，認賠小額呆帳", meta: "100% 免費 · 避過大劫，然認賠壞帳 50 兩、聲望 -22", prob: 100, action: "evt_hol_bank_freeze" }
        ]
      },
      {
        id: "evt_hol_guqin_ghost", category: "hol", tone: "tradeoff",
        title: "藏寶閣古琴夜鳴 · 府中異響驚魂",
        cg: CG_BANNERS.chamber,
        desc: `近日連著三夜三更時分，府中偏室珍藏的一口前朝古琴竟無風自鳴，發出幽幽清響！僕役們嚇得面如土色，紛紛私語說是屋宅鬧鬼，人心浮動！`,
        choices: [
          { title: "【秉燭夜探查明真相】親自帶劍夜守藏寶室細查琴箱玄機", meta: `勝算 ${witProb}% · 免費 · 成功於琴腹暗格尋獲前朝藏銀 +120 兩、藝才 +3、聲望 +35；失敗受涼受驚健康 -8、心情 -10`, prob: witProb, action: "evt_hol_guqin_inspect" },
          { title: "【請道士安宅兼修琴】花 65 兩延請遊方道士誦經定心並重整琴弦", meta: "耗銀 65 · 100% 闔府心安 · 後宅和睦 +10 · 聲望 +25 · 幸運 +2", prob: 100, costSilver: 65, action: "evt_hol_guqin_daoist" },
          { title: "【轉售古玩商省麻煩】乾脆將古琴脫手賣予好奇的西域骨董商", meta: "100% 免費 · 立即套現 +95 兩、心情 +4，然清流嘆惋聲望 -12", prob: 100, action: "evt_hol_guqin_sell" }
        ]
      },
      {
        id: "evt_hol_salt_cartel", category: "hol", tone: "tradeoff",
        reqCond: () => state.date.year >= 2,
        title: "私鹽黑市火併 · 鹽梟拉攏入夥",
        cg: CG_BANNERS.war,
        desc: `城郊碼頭昨夜兩幫私鹽梟火併死傷狼藉，勝出的一方竟派心腹密訪${state.clanName}，願以極低暗盤價分出一成私鹽渠道，換取你家商號與車馬庇護！`,
        choices: [
          { title: "【密報鹽運使立大功】將鹽梟貨棧暗址呈報官府清剿私鹽", meta: `勝算 ${lawProb}% · 免費 · 成功獲賞銀 +110 兩、政績 +45、聲望 +55、清譽 +10；失敗遭鹽梟報復健康 -10、聲望 -15`, prob: lawProb, action: "evt_hol_salt_report" },
          { title: "【暗股分利走私暴賺】趁亂暗中吃下一批無本私鹽轉賣鄰郡", meta: `勝算 ${comProb}% · 免費 · 成功暴賺 +230 兩、商才 +2（清譽 -12、忌憚 +8）；失敗遭巡檢人贓俱獲罰銀 90 兩、忌憚 +14、清譽 -14`, prob: comProb, action: "evt_hol_salt_deal" },
          { title: "【嚴詞拒見恪守商規】當場逐客絕不沾染殺頭私鹽勾當", meta: "100% 免費 · 清譽 +6、定力 +6、聲望 +15", prob: 100, action: "evt_hol_salt_refuse" }
        ]
      },
      {
        id: "evt_hol_broken_betrothal", category: "hol", tone: "tradeoff",
        title: "勢利舊門退婚 · 莫欺少年窮風波",
        cg: CG_BANNERS.mansion,
        desc: `一名勢利眼的前朝舊親突攜管家登門，趾高氣揚地掏出昔年父輩戲言的口頭庚帖，當著街坊面高聲宣稱「貴族既已家道中落，這門娃娃親就此作罷」，言語極盡輕慢！`,
        choices: [
          { title: "【冷笑接書立志雪恥】接過退婚書朗聲立誓「三十年河東、莫欺少年窮」", meta: "100% 免費 · 定力 +12、聲望 +40、文才 +2、武藝 +2、清譽 +6（怒意心情 -4）", prob: 100, action: "evt_hol_betroth_vow" },
          { title: "【援引禮律索賠顏面】當場據理力爭逼其奉上毀約賠禮銀兩", meta: `勝算 ${lawProb}% · 免費 · 成功逼出賠銀 +145 兩、聲望 +35、計謀 +2；失敗反遭譏諷聲望 -20、心情 -12`, prob: lawProb, action: "evt_hol_betroth_sue" },
          { title: "【從容大度退還信物】含笑拱手祝其前程似錦，氣度折服滿街看客", meta: `勝算 ${chaProb}% · 免費 · 成功聲望 +55、清譽 +10，並引來仰慕你的世家俊彥結交（好感 +22）；未果仍得聲望 +20`, prob: chaProb, action: "evt_hol_betroth_grace" }
        ]
      },
      {
        id: "evt_hol_exiled_minister", category: "hol", tone: "blessing",
        title: "貶謫名臣過境 · 驛站雪中送炭",
        cg: CG_BANNERS.court,
        desc: `昔日剛直敢言的一代清流名臣因觸怒權奸被判流放二千里，囚車恰巧途經${pref.name}城外長亭，昔日門生故吏皆避之唯恐不及，唯見其立於寒風中傲骨凜然。`,
        choices: [
          { title: "【贈銀棉衣雪中送炭】備銀 65 兩與厚裘赴驛站送行結為忘年交", meta: "耗銀 65 · 100% 結識清流重臣（好感 +30）、聲望 +60、清譽 +12、政績 +35", prob: 100, costSilver: 65, action: "evt_hol_exile_gift" },
          { title: "【長亭對酌請教治策】提一壺熱酒促膝長談盡得朝堂興衰心法", meta: "100% 免費 · 文才 +3、計謀 +3、聲望 +35、心情 +10", prob: 100, action: "evt_hol_exile_talk" },
          { title: "【暗託車行護送沿途】請相熟商隊暗中照拂免其一路受衙役折辱", meta: "100% 免費 · 聲望 +40、清譽 +10、幸運 +2、情意 +12", prob: 100, action: "evt_hol_exile_guide" }
        ]
      },
      {
        id: "evt_hol_hermit_plaque", category: "hol", tone: "blessing",
        title: "隱世鴻儒贈匾 · 耕讀傳家奇緣",
        cg: CG_BANNERS.court,
        desc: `一位白髮仙姿的隱世大儒路過${state.clanName}門庭，見你眉目不凡、歷劫猶存世家風骨，撫鬚讚道：「此子氣度乃名門之後，理應耕讀傳家金榜題名，或從軍報國功蔭子孫！」`,
        choices: [
          { title: "【恭請留居指點舉業】延入書齋請教三日文章經義與策論秘訣", meta: "100% 免費 · 文才 +4、藝才 +2、聲望 +45、心情 +12", prob: 100, action: "evt_hol_hermit_study" },
          { title: "【虛心討教兵略陣圖】請大儒講授前朝平叛陣法與守堡之道", meta: "100% 免費 · 武藝 +4、軍功 +35、聲望 +35、私兵士氣 +8", prob: 100, action: "evt_hol_hermit_martial" },
          { title: "【敬領耕讀傳家墨寶】將大儒親題匾額高懸宗祠庇蔭族中後輩", meta: "100% 免費 · 聲望 +55、清譽 +10，全體子嗣文才 +4、計謀 +3（無子則幸運 +2、情意 +15）", prob: 100, action: "evt_hol_hermit_blessing" }
        ]
      },
      {
        id: "evt_hol_bumper_edict", category: "hol", tone: "blessing",
        title: "瑞兆減賦 · 官府嘉獎興復遺族",
        cg: CG_BANNERS.court,
        desc: `${pref.name}官府巡查地方戶籍，嘉許${state.clanName}於五季烽火中修繕殘宅、安撫鄉里之功，特頒下「減免歲賦並賜官倉新米」的嘉獎榜文，街頭百姓交口稱讚！`,
        choices: [
          { title: "【領受免賦賞銀】實打實收下官府免稅銀兩與獎勵新米", meta: "100% 免費 · 銀兩 +150、糧草 +25 擔、聲望 +35", prob: 100, action: "evt_hol_edict_take" },
          { title: "【請賜宗祠匾額】將賞銀折為官府親題「義門遺風」金匾", meta: "100% 免費 · 聲望 +75、清譽 +10、心情 +14", prob: 100, action: "evt_hol_edict_plaque" },
          { title: "【轉贈鄉鄰孤寡】把所賜官米分發給城中貧苦百姓積福", meta: "100% 免費 · 聲望 +55、清譽 +12、幸運 +3", prob: 100, action: "evt_hol_edict_share" }
        ]
      },
      {
        id: "evt_hol_branch_dispute", category: "hol", tone: "crisis",
        reqCond: () => state.date.year >= 2,
        title: "旁支分家風波 · 遠親登門爭祖產",
        cg: CG_BANNERS.mansion,
        desc: `聞知${state.clanName}如今門庭漸興，幾名當年避禍未曾露面的遠房旁支族親忽攜舊族譜登門，聲稱祖宅舊田亦有他們一份，吵嚷著要在宗祠分家產，引來坊鄰圍觀！`,
        choices: [
          { title: "【憑宗法族譜當堂折服】出示重立門庭契據與先祖遺訓嚴詞駁斥", meta: `勝算 ${lawProb}% · 免費 · 成功立威震懾聲望 +55、定力 +8、清譽 +8；失敗遭糾纏聲望 -20、心情 -10`, prob: lawProb, action: "evt_hol_br_law" },
          { title: "【酌給安家銀劃清界線】撥銀 90 兩立下永不干預宗產的族約送走遠親", meta: "耗銀 90 · 100% 永絕後患 · 聲望 +30、清譽 +6、和睦 +8", prob: 100, costSilver: 90, action: "evt_hol_br_settle" },
          { title: "【暫讓外院息事寧人】怕家醜外揚只得默許旁支暫居外院領月例", meta: "100% 免費 · 暫平爭端，然聲望 -18、銀兩 -55、心情 -10", prob: 100, action: "evt_hol_br_yield" }
        ]
      },
      {
        id: "evt_hol_guild_blockade", category: "hol", tone: "crisis",
        reqCond: () => state.shops.length > 0 || state.date.year >= 2,
        title: "商幫聯手封殺 · 進貨渠路驟斷",
        cg: CG_BANNERS.court,
        desc: `本地幾家舊商幫眼紅${state.clanName}商路坐大，竟暗中串聯行會卡斷貨源並壓低收購價，揚言若不交出三成商利便讓你的商號斷貨歇業！`,
        choices: [
          { title: "【另闢跨郡直採破壟斷】憑商才智謀繞過本地行會直連產地商隊", meta: `勝算 ${comProb}% · 免費 · 成功大破封殺！銀兩 +145、商才 +3、聲望 +50；失敗貨損折銀 -75、心情 -8`, prob: comProb, action: "evt_hol_gld_break" },
          { title: "【重金宴請行會大老和解】耗銀 95 兩設席分潤，換取商幫解禁並入會", meta: "耗銀 95 · 100% 重開貨源 · 商才 +2、聲望 +25、友族關係 +15", prob: 100, costSilver: 95, action: "evt_hol_gld_bribe" },
          { title: "【暫縮門面靜候風頭過】先減半出貨保住本錢，待來月再圖反擊", meta: "100% 免費 · 折損周轉銀 -60、聲望 -15，定力 +5", prob: 100, action: "evt_hol_gld_cut" }
        ]
      },
      {
        id: "evt_hol_servant_betray", category: "hol", tone: "crisis",
        reqCond: () => (state.servants || 0) >= 1 || state.shops.length > 0 || state.date.year >= 2,
        title: "內鬼盜賣秘帳 · 敵族暗探滲宅",
        cg: CG_BANNERS.mansion,
        desc: `深夜清查書房時，發現一名貼身管事僕役竟將府中商路密帳抄錄下來，企圖高價賣予敵對世家，若不即時處置，家族機密將盡落敵手！`,
        choices: [
          { title: "【將計就計換假帳反釣大魚】暗換假帳誘使敵族上鉤反蝕一把", meta: `勝算 ${witProb}% · 免費 · 成功反賺賠損 +135 兩、計謀 +3、聲望 +45；識破反遭洩密失銀 -80、聲望 -18`, prob: witProb, action: "evt_hol_srv_trap" },
          { title: "【嚴刑送官整肅家法】撥銀 65 兩打點捕快收押內鬼並重查全府底細", meta: "耗銀 65 · 100% 杜絕內患 · 聲望 +35、定力 +8、和睦 +6", prob: 100, costSilver: 65, action: "evt_hol_srv_purge" },
          { title: "【暗中逐出不張揚家醜】悄悄奪回帳冊將其驅離郡城免惹笑柄", meta: "100% 免費 · 零銀耗，然餘黨難清聲望 -15、清譽 -5、心情 -8", prob: 100, action: "evt_hol_srv_hush" }
        ]
      },
      {
        id: "evt_hol_canal_toll", category: "hol", tone: "tradeoff",
        reqCond: () => state.date.year >= 2 || state.resources.silver >= 120,
        title: "漕運關津遇阻 · 稅吏刁難貨船",
        cg: CG_BANNERS.court,
        desc: `一艘載著${state.clanName}貨物與糧草的漕船行至運河關津，貪婪的關卡稅吏故意稱文牒字跡模糊，扣船索要雙倍過關陋規銀兩！`,
        choices: [
          { title: "【援引官脈律條據理直斥】亮出世家門第與朝廷法度迫稅吏放行", meta: `勝算 ${lawProb}% · 免費 · 成功免稅通行反獲賠銀 +95 兩、政績 +30、聲望 +40；失敗遭刁難拖期失銀 -60`, prob: lawProb, action: "evt_hol_cnl_petition" },
          { title: "【破財消災速通關津】塞給稅吏 75 兩茶水銀，搶在市價下跌前趕抵碼頭", meta: "耗銀 75 · 100% 準時搶市獲利轉手 +110 兩（淨賺 +35 兩）、商才 +1（清譽 -3）", prob: 100, costSilver: 75, action: "evt_hol_cnl_pay" },
          { title: "【棄水走陸改行官道繞行】不向貪吏低頭，改雇車隊繞道運貨", meta: "100% 免費 · 守住清譽 +6、武藝 +1，然沿途損耗糧草 -10 擔", prob: 100, action: "evt_hol_cnl_reroute" }
        ]
      },
      {
        id: "evt_hol_mentor_alumni", category: "hol", tone: "tradeoff",
        reqCond: () => p.examRank >= 1 || p.officialRank >= 1 || state.date.year >= 2,
        title: "座師門生結黨 · 同年密邀入派",
        cg: CG_BANNERS.court,
        desc: `幾位朝中頗具權勢的科舉同年與座師暗遣心腹邀你加入清流黨社，許諾入派後官途互為奧援，但日後亦須聽命參與朝堂黨爭攻訐。`,
        choices: [
          { title: "【欣然入盟借勢青雲】與座師同年結成仕途同盟共謀朝堂大權", meta: `勝算 ${witProb}% · 免費 · 成功政績 +60、權勢 +12、結識朝臣（好感 +20），忌憚微增 +6；風聲走漏清譽 -10`, prob: witProb, action: "evt_hol_mnt_join" },
          { title: "【婉謝結黨只維雅交】笑言君子群而不黨，以詩書茶席維繫情誼", meta: "100% 免費 · 清譽 +10、聲望 +35、定力 +6、文才 +2", prob: 100, action: "evt_hol_mnt_neutral" },
          { title: "【密奏天子揭其朋黨】趁機暗呈密疏表忠心，險中求取帝王簡在", meta: `勝算 ${lawProb}% · 免費 · 成功政績 +85、聲望 +55、忌憚 -10；失敗遭同黨圍攻聲望 -25、忌憚 +10`, prob: lawProb, action: "evt_hol_mnt_expose" }
        ]
      },
      {
        id: "evt_hol_charity_granary", category: "hol", tone: "tradeoff",
        title: "冬荒義莊施粥 · 鄰郡豪族較量",
        cg: CG_BANNERS.mansion,
        desc: `寒冬物價飛漲，城外流民飢寒交迫。鄰郡豪族已高調在城門設棚施粥沽名釣譽，全城百姓都在看${state.clanName}這位望族新秀如何應對。`,
        choices: [
          { title: "【開倉撥糧設義莊粥棚】慨捐 20 擔存糧施粥三日，實打實救濟災民", meta: "需糧草≥20 · 100% 聲望 +70、清譽 +14、政績 +30、幸運 +2", prob: 100, action: "evt_hol_chr_grain" },
          { title: "【捐銀採購棉衣炭火】出銀 80 兩採買冬衣分發，與豪族一較善名", meta: "耗銀 80 · 100% 聲望 +60、清譽 +10、心情 +12、結識清流名士", prob: 100, costSilver: 80, action: "evt_hol_chr_silver" },
          { title: "【量力低調賑濟坊鄰】僅在自家街巷悄悄發放熱湯，不與豪族攀比", meta: "100% 免費 · 糧銀無損 · 聲望 +20、清譽 +6、定力 +4", prob: 100, action: "evt_hol_chr_modest" }
        ]
      },
      {
        id: "evt_hol_artisan_guild", category: "hol", tone: "blessing",
        title: "江南巧匠投奔 · 祖傳秘藝入族",
        cg: CG_BANNERS.mansion,
        desc: `一隊逃避戰亂南下的江南世襲工匠慕名投奔${state.clanName}，他們身懷失傳的織錦、營造與金石鑲嵌絕活，願以技藝換取族中庇護！`,
        choices: [
          { title: "【撥入商號改良秘貨】令巧匠助陣家族商鋪工藝，賺取高額溢價", meta: "100% 免費 · 銀兩 +165、商才 +3、藝才 +2、聲望 +35", prob: 100, action: "evt_hol_art_shop" },
          { title: "【免費修葺祖宅增風水】請工匠修補祖宅雕樑畫棟並改良宅院氣象", meta: "100% 免費 · 聲望 +55、心情 +14、後宅和睦 +10（若風水未滿則風水 +1）", prob: 100, action: "evt_hol_art_mansion" },
          { title: "【授藝族中後輩與門客】設百工小院令族人研習器物雅藝", meta: "100% 免費 · 藝才 +3、計謀 +2、情意 +14，全體在世子嗣藝才與商才各 +4", prob: 100, action: "evt_hol_art_recruit" }
        ]
      },
      {
        id: "evt_hol_imperial_praise", category: "hol", tone: "blessing",
        reqCond: () => state.resources.reputation >= 200 || state.date.year >= 2,
        title: "御史巡方採風 · 義門善政上達天聽",
        cg: CG_BANNERS.court,
        desc: `欽差監察御史微服巡查${pref.name}，將${state.clanName}歷劫復興、耕讀傳家、安撫鄉里之事詳錄成疏上呈金殿，天子覽奏大悅，特降恩旨嘉獎！`,
        choices: [
          { title: "【謝恩領受政績軍功嘉勉】將御史美言化作朝堂實權與晉升資歷", meta: "100% 免費 · 政績 +65、軍功 +35、聲望 +60、權勢 +8、忌憚 -8", prob: 100, action: "evt_hol_prs_merit" },
          { title: "【拜領御賜絹帛庫銀】實惠收下朝廷賞賜的白銀與官糧", meta: "100% 免費 · 銀兩 +180、糧草 +25 擔、聲望 +45、清譽 +8", prob: 100, action: "evt_hol_prs_silver" },
          { title: "【懇請恩蔭族學子嗣】請天子賜書宗族私塾，嘉惠族中所有年輕後輩", meta: "100% 免費 · 聲望 +70、清譽 +12，全體在世子嗣文才 +5、幸運 +3（無子則文才 +3、幸運 +3）", prob: 100, action: "evt_hol_prs_school" }
        ]
      },
      {
        id: "evt_hol_heir_kidnap", category: "hol", tone: "crisis",
        reqCond: () => state.children.some(c => c.alive),
        title: "幼子遇險 · 匪徒意圖擄走世家血脈",
        cg: CG_BANNERS.war,
        desc: `傍晚時分，異瞳孩兒「${aliveKid ? aliveKid.name : "族中幼子"}」隨僕人出門買糖人，竟在暗巷遭幾名持刃蒙面匪徒攔路意圖擄走勒索！千鈞一髮之際，府中急報傳回正堂！`,
        choices: [
          { title: "【親率護院星夜追截】點齊護院疾馳攔截匪徒搶回血脈", meta: `勝算 ${combatProb}% · 免費 · 成功軍功 +40、聲望 +50、武藝 +2、孩兒好感 +12（機率逼出血仇線索）；失敗負傷健康 -12、失銀 -85`, prob: combatProb, action: "evt_hol_kid_rescue" },
          { title: "【破財救人先保血脈】備妥 110 兩贖金穩妥換回孩兒平安", meta: "耗銀 110 · 100% 孩兒毫髮無傷 · 好感 +8、後宅和睦 +6（心情 -6）", prob: 100, costSilver: 110, action: "evt_hol_kid_ransom" },
          { title: "【設餌報官前後夾擊】暗備假銀箱密會衙役張網擒賊", meta: `勝算 ${witProb}% · 免費 · 成功奪贓銀 +90、聲望 +45、計謀 +3、政績 +25；失敗折銀 -75、聲望 -15`, prob: witProb, action: "evt_hol_kid_ambush" }
        ]
      },
      {
        id: "evt_hol_flood_granary", category: "hol", tone: "crisis",
        reqCond: () => state.resources.grain >= 40 || state.farms.length > 0 || state.date.year >= 2,
        title: "連旬霪雨 · 莊園糧倉險遭水浸",
        cg: CG_BANNERS.mansion,
        desc: `入夏以來連旬暴雨不止，${pref.name}河渠水位暴漲，倒灌的水流已逼近${state.clanName}囤糧地窖與莊園田埂！若不及早疏導防潮，辛苦積攢的存糧恐將霉爛大半。`,
        choices: [
          { title: "【親督族人開渠排澇】冒雨領人挖溝築堤保住糧倉與鄰田", meta: `勝算 ${combatProb}% · 免費 · 成功獲鄰里謝糧 +15 擔、聲望 +45、武藝 +2、清譽 +6；失敗糧草 -24 擔、健康 -8`, prob: combatProb, action: "evt_hol_fld_drain" },
          { title: "【重金雇工連夜搶搬】撥銀 70 兩雇集腳夫墊高糧垛防潮", meta: "耗銀 70 · 100% 存糧安然無恙兼晾曬收稻 +8 擔、聲望 +25、商才 +1", prob: 100, costSilver: 70, action: "evt_hol_fld_hire" },
          { title: "【先保正宅忍痛棄外倉】無力兼顧低窪外倉，專保祖宅安穩", meta: "100% 免費 · 零銀耗 · 定力 +5，然折損存糧 -28 擔、心情 -6", prob: 100, action: "evt_hol_fld_abandon" }
        ]
      },
      {
        id: "evt_hol_counterfeit_seal", category: "hol", tone: "crisis",
        reqCond: () => state.date.year >= 2 || state.resources.reputation >= 180,
        title: "偽印冒名 · 宵小假借族號行騙",
        cg: CG_BANNERS.court,
        desc: `城中布莊與茶行掌櫃氣沖沖找上門來，亮出一張蓋著偽造「${state.clanName}」大印的賒帳契紙——竟有地痞刻製假印，假借你家世家招牌在外賒走大批綢緞茶葉後捲款潛逃！`,
        choices: [
          { title: "【公堂驗印緝拿真兇】亮出族印真跡訴諸官府嚴懲冒名騙徒", meta: `勝算 ${lawProb}% · 免費 · 成功追回罰銀 +100、聲望 +55、清譽 +10、政績 +30；失敗賠銀 -70、聲望 -22`, prob: lawProb, action: "evt_hol_seal_sue" },
          { title: "【先行墊賠立信商界】慨然出銀 85 兩補償商戶再緩圖後查", meta: "耗銀 85 · 100% 贏得商界盛讚 · 聲望 +45、清譽 +12、商才 +2", prob: 100, costSilver: 85, action: "evt_hol_seal_repay" },
          { title: "【張貼告示撇清不賠】只貼出辨偽聲明拒認假契免失現銀", meta: "100% 免費 · 銀兩無損 · 定力 +5，然商譽受挫聲望 -20、清譽 -8", prob: 100, action: "evt_hol_seal_ignore" }
        ]
      },
      {
        id: "evt_hol_antique_scroll", category: "hol", tone: "tradeoff",
        title: "前朝孤本名畫 · 秘市真偽鑑寶局",
        cg: CG_BANNERS.mansion,
        desc: `郡城古玩秘市暗中流出據稱是前朝畫聖真跡的《山陰雪霽圖》長卷，索價不菲卻真偽莫辨。幾家名門掌眼先生皆拿捏不定，紛紛將目光投向你這位新晉世家之主。`,
        choices: [
          { title: "【親辨筆墨題跋真偽】憑眼力與學識當眾斷定畫卷真偽賺重酬", meta: `勝算 ${witProb}% · 免費 · 成功獲鑑寶銀 +145、藝才 +3、文才 +2、聲望 +35；看走眼聲望 -15`, prob: witProb, action: "evt_hol_ant_judge" },
          { title: "【擲銀 100 兩買下藏入書閣】不論盈虧皆收入府中細細賞鑑裝裱", meta: "耗銀 100 · 100% 聲望 +50、藝才 +3、文才 +2、心情 +12（畫軸夾層另藏秘器或金葉驚喜）", prob: 100, costSilver: 100, action: "evt_hol_ant_buy" },
          { title: "【袖手旁觀只品茶論畫】不冒險賭真偽，從容賞畫結緣雅客", meta: "100% 免費 · 藝才 +2、定力 +5、心情 +5", prob: 100, action: "evt_hol_ant_pass" }
        ]
      },
      {
        id: "evt_hol_militia_alliance", category: "hol", tone: "tradeoff",
        reqCond: () => state.date.year >= 2,
        title: "鄰郡世家聯防 · 塢堡互保盟約",
        cg: CG_BANNERS.war,
        desc: `眼見五季流寇與潰兵四起，鄰郡幾家衣冠望族秘密遣使前來，提議各家共築塢堡烽燧、合組「鄉勇聯防盟約」，有警則彼此發兵馳援，以保亂世基業無虞。`,
        choices: [
          { title: "【慨然出任聯防盟主】親訂攻守規約統率諸族塢堡鄉勇", meta: `勝算 ${combatProb}% · 免費 · 成功聲望 +60、軍功 +45、權勢 +10、友族關係 +16；失利折銀 -75、聲望 -15`, prob: combatProb, action: "evt_hol_mil_lead" },
          { title: "【出銀 80 兩認捐軍械入盟】以財力支援聯防換取鄰族互保承諾", meta: "耗銀 80 · 100% 聲望 +40、軍功 +25、士氣 +8、友族關係 +12", prob: 100, costSilver: 80, action: "evt_hol_mil_fund" },
          { title: "【婉謝聯盟獨守自家塢堡】亂世人心難測，寧專心修固自家門牆", meta: "100% 免費 · 定力 +6、計謀 +2、聲望 +10", prob: 100, action: "evt_hol_mil_solo" }
        ]
      },
      {
        id: "evt_hol_scholar_debate", category: "hol", tone: "tradeoff",
        title: "白鹿書院論戰 · 新舊學派爭鋒",
        cg: CG_BANNERS.court,
        desc: `${pref.name}白鹿書院舉辦經史大辯，主張「守禮復古」的舊派老儒與提倡「經世致用」的新銳士子爭得面紅耳赤。書院山長久仰${state.clanName}家學，特邀你登壇作結。`,
        choices: [
          { title: "【登壇折中立說震驚四座】援經據典融匯新舊兩派之長", meta: `勝算 ${witProb}% · 免費 · 成功文才 +3、聲望 +55、政績 +35、清譽 +8、結識名士；受詰聲望 -15`, prob: witProb, action: "evt_hol_deb_speak" },
          { title: "【捐銀 70 兩刊刻書院論集】資助書院雕版印行佳文廣結士林善緣", meta: "耗銀 70 · 100% 聲望 +50、文才 +2、清譽 +10、情意 +10", prob: 100, costSilver: 70, action: "evt_hol_deb_sponsor" },
          { title: "【端坐台下博採眾長記筆記】不捲門戶之見，虛心吸納各家所長", meta: "100% 免費 · 文才 +2、計謀 +2、定力 +5", prob: 100, action: "evt_hol_deb_listen" }
        ]
      },
      {
        id: "evt_hol_mineral_vein", category: "hol", tone: "blessing",
        reqCond: () => state.farms.length > 0 || state.date.year >= 2,
        title: "莊園奇遇 · 山谷掘出青瓷高嶺土",
        cg: CG_BANNERS.mansion,
        desc: `佃農在${state.clanName}名下山坳開鑿水井時，意外掘出一脈質地細膩如雪的上等青瓷高嶺瓷土！官窯與商賈聽聞風聲，紛紛上門求購開採權。`,
        choices: [
          { title: "【自建秘色瓷窯燒製珍品】獨佔頭批秘色青瓷銷往江南權貴", meta: "100% 免費 · 銀兩 +175、商才 +3、藝才 +2、聲望 +40", prob: 100, action: "evt_hol_min_kiln" },
          { title: "【租予官窯收取長遠礦租】與工部官窯聯手開採共分利祿", meta: "100% 免費 · 銀兩 +135、政績 +35、聲望 +45、清譽 +6", prob: 100, action: "evt_hol_min_lease" },
          { title: "【燒製青瓷名盞分贈友族名流】以頭窯珍品廣結九州門閥雅誼", meta: "100% 免費 · 聲望 +65、魅力 +2、情意 +16、友族關係 +14", prob: 100, action: "evt_hol_min_gift" }
        ]
      },
      {
        id: "evt_hol_ancestor_omen", category: "hol", tone: "blessing",
        reqCond: () => (state.mansion.ancestral_hall || 0) >= 1 || state.date.year >= 2,
        title: "宗祠枯柏抽新芽 · 九州祥瑞傳頌",
        cg: CG_BANNERS.court,
        desc: `昔年戰火焚毀的宗祠庭院裡，那株枯焦數載的古柏昨夜春雷過後竟奇蹟般抽出滿枝翠綠新芽！街坊鄰里與郡中士紳皆嘆這是${state.clanName}先靈顯佑、中興大吉之兆！`,
        choices: [
          { title: "【廣開祠堂設素齋與民同樂】將祥瑞化作仁德美名普惠鄉里", meta: "100% 免費 · 聲望 +75、清譽 +10、後宅和睦 +10、心情 +14", prob: 100, action: "evt_hol_omn_feast" },
          { title: "【焚香告祖祈佑全族血脈】帶領闔族叩謝先靈護佑後代興旺", meta: "100% 免費 · 幸運 +3、健康 +8、和睦 +12，全體在世子嗣氣運 +4、文才 +3（無子則家主文才 +2、定力 +8）", prob: 100, action: "evt_hol_omn_blessing" },
          { title: "【刻石記瑞戒驕戒躁訓族】將枯木逢春刻成家誡警惕子孫守成", meta: "100% 免費 · 聲望 +50、定力 +10、計謀 +2、朝廷忌憚 -8", prob: 100, action: "evt_hol_omn_humble" }
        ]
      }
    ];

    const romanceEvents = [
      {
        id: "evt_rom_secret_tryst", category: "romance", tone: "crisis",
        reqCond: () => romPool.some(n => n.affinity >= 40),
        title: "月下私會走漏 · 世家清流非議",
        cg: CG_BANNERS.chamber,
        desc: `昨夜你與「${topRom ? topRom.name : "心儀之人"}」於杏花巷月下私會談心，竟被一名好事的文士撞破，今早茶樓裡已傳出風言風語，對家宗族也派人前來探問虛實！`,
        choices: [
          { title: "【坦然護愛明心志】當眾牽住對方手腕大方承認兩情相悅", meta: `勝算 ${chaProb}% · 免費 · 成功對方好感 +24、聲望 +35、心情 +12、其宗族關係 +10；失敗清譽 -8、聲望 -20（對方仍感動 +10）`, prob: chaProb, action: "evt_rom_tryst_admit" },
          { title: "【打點茶肆平流言】花 75 兩請說書人改口稱為「夜會論詩」", meta: "耗銀 75 · 100% 圓滿化解流言 · 對方好感 +12 · 清譽 +4", prob: 100, costSilver: 75, action: "evt_rom_tryst_cover" },
          { title: "【矢口否認先保清名】淡然撇清關係免惹世家清流閒話", meta: "100% 免費 · 清譽 +6、聲望 +10，然對方心冷好感 -20、心情 -10", prob: 100, action: "evt_rom_tryst_deny" }
        ]
      },
      {
        id: "evt_rom_divorce_plea", category: "romance", tone: "crisis",
        reqCond: () => spousePool.length >= 1,
        title: "青絲未雪恩先冷 · 正側室委屈請離",
        cg: CG_BANNERS.chamber,
        desc: `細雨敲窗，${mainPartner ? (mainPartner.isSpouse ? "正室" : "側君") : "枕邊人"}「${mainPartner ? mainPartner.name : "伴侶"}」獨坐燈下淚痕未乾，輕聲遞上一紙素箋嘆道：「自入府以來見你日日奔波、冷落院落，我斜倚薰籠坐到明，若君心已淡，不如賜我一紙和離書歸家吧……」`,
        choices: [
          { title: "【擁入懷中剖白深情】摒退僕役相擁徹夜細訴衷腸許以白首", meta: `勝算 ${chaProb}% · 免費 · 成功對方好感 +22、後宅和睦 +16、心情 +12；未哄妥仍損和睦 -10、好感 -6`, prob: chaProb, action: "evt_rom_divorce_coax" },
          { title: "【重修雅院描眉安撫】耗銀 85 兩翻新其花窗小院並親手題畫相贈", meta: "耗銀 85 · 100% 破涕為笑 · 對方好感 +18 · 後宅和睦 +15 · 情意 +10", prob: 100, costSilver: 85, action: "evt_rom_divorce_gift" },
          { title: "【冷淡斥莫使小性子】稱族務繁重無暇哄人，拂袖轉宿書齋", meta: "100% 免費 · 定力 +4，然對方傷心好感 -18、和睦 -16、心情 -10", prob: 100, action: "evt_rom_divorce_cold" }
        ]
      },
      {
        id: "evt_rom_love_rival", category: "romance", tone: "crisis",
        reqCond: () => romPool.some(n => n.affinity >= 45),
        title: "權貴情敵攔路 · 爭風吃醋修羅場",
        cg: CG_BANNERS.court,
        desc: `與「${topRom ? topRom.name : "心上人"}」行經長街酒樓時，一名傲慢的藩鎮紈絝公子忽率家丁攔住去路，色眯眯盯著對方姿色才情，竟揚言要強行下聘納作禁臠！`,
        choices: [
          { title: "【挺身對峙護愛侶】跨前一步以武藝或銳辭當街壓服狂徒", meta: `勝算 ${duelProb}% · 免費 · 成功對方好感 +26、聲望 +50、情意 +15；失敗擦傷健康 -10、聲望 -15（對方關切 +12）`, prob: duelProb, action: "evt_rom_rival_duel" },
          { title: "【重金包場宣示主權】豪擲 95 兩包下整座畫舫酒樓令情敵顏面掃地", meta: "耗銀 95 · 100% 震懾情敵 · 對方好感 +22 · 聲望 +35 · 心情 +12", prob: 100, costSilver: 95, action: "evt_rom_rival_outbid" },
          { title: "【暫避鋒芒拉人繞道】顧忌對方權勢不願硬碰，匆匆帶人離場", meta: "100% 免費 · 無傷無損，然聲望 -15、對方微覺委屈好感 -10、心情 -8", prob: 100, action: "evt_rom_rival_yield" }
        ]
      },
      {
        id: "evt_rom_elopement_plea", category: "romance", tone: "tradeoff",
        reqCond: () => state.children.some(c => c.alive && c.age >= 15 && !c.spouseName) || state.date.year >= 2,
        title: "兩情相悅私定終身 · 族人叩請成全",
        cg: CG_BANNERS.chamber,
        desc: `府中一名年輕族人與門下才俊日久生情、竟已暗換同心結私定終身！今日二人攜手跪於正堂階下，眼眶微紅懇請家主破除門第偏見，認下這樁良緣！`,
        choices: [
          { title: "【破格成全賜彩禮】撥銀 70 兩為二人操辦婚儀成就佳話", meta: "耗銀 70 · 100% 後宅和睦 +14 · 清譽 +8 · 聲望 +45 · 心情 +14", prob: 100, costSilver: 70, action: "evt_rom_elope_bless" },
          { title: "【出題考校才德再定】親自考較對方人品學識，過關便准入族", meta: `勝算 ${witProb}% · 免費 · 成功得佳婿聲望 +50、和睦 +10、定力 +6；未過關怨聲微起和睦 -8、心情 -6`, prob: witProb, action: "evt_rom_elope_test" },
          { title: "【恪守門第嚴令拆散】以世家聯姻大局為重，喝令二人斷絕往來", meta: "100% 免費 · 聲望 +20、清譽 +4，然府中怨氣深重和睦 -14、心情 -10", prob: 100, action: "evt_rom_elope_forbid" }
        ]
      },
      {
        id: "evt_rom_poetry_fame", category: "romance", tone: "tradeoff",
        title: "情詩流傳坊間 · 異瞳才俊惹相思",
        cg: CG_BANNERS.court,
        desc: `你隨手題在花箋上的一首婉約情詩不知被誰抄了出去，如今竟紅遍${pref.name}青樓茶肆與名門書齋！無數世家公子爭相傳抄寄贈心上人，更有人重金求見你這位異瞳詩仙！`,
        choices: [
          { title: "【蘭亭設茶以詩會友】順勢雅集回應滿城仰慕結識絕色知音", meta: `勝算 ${chaProb}% · 免費 · 成功結識高魅名流（好感 +24）、聲望 +50、情意 +18、藝才 +2；受擾微累仍得聲望 +15`, prob: chaProb, action: "evt_rom_poem_embrace" },
          { title: "【書肆刊印賺取潤筆】授權書商雕版印行《異瞳風月集》分紅", meta: `勝算 ${comProb}% · 免費 · 成功大賺潤筆銀 +145 兩、藝才 +2（清譽微降 -4）；銷路平平得 +40 兩`, prob: comProb, action: "evt_rom_poem_sell" },
          { title: "【閉門謝客靜守清名】婉拒一切風月邀約專心家學免生桃花債", meta: "100% 免費 · 清譽 +8、定力 +6、文才 +2", prob: 100, action: "evt_rom_poem_lowkey" }
        ]
      },
      {
        id: "evt_rom_jealous_feast", category: "romance", tone: "tradeoff",
        reqCond: () => romPool.filter(n => n.affinity >= 50).length >= 2,
        title: "花廳醋海修羅場 · 兩位佳人同席爭盞",
        cg: CG_BANNERS.chamber,
        desc: `今日花廳設席偏巧撞了期——「${topRom ? topRom.name : "知己甲"}」與「${secondRom ? secondRom.name : "知己乙"}」同時前來探訪！席間二人笑語溫和卻句句帶刺、互不相讓地替你斟酒夾菜，滿廳醋意暗湧！`,
        choices: [
          { title: "【巧語周旋左右逢源】笑誇二人各擅勝場並親自對敬合歡酒", meta: `勝算 ${chaProb}% · 免費 · 成功二人好感各 +14、和睦 +14、情意 +14、心情 +12；說漏嘴反致和睦 -14、二人好感各 -8`, prob: chaProb, action: "evt_rom_feast_balance" },
          { title: "【各贈玉簪一視同仁】當場撥銀 80 兩備下一對羊脂玉簪分贈二人", meta: "耗銀 80 · 100% 笑顏並綻 · 二人好感各 +12 · 後宅和睦 +12 · 心情 +10", prob: 100, costSilver: 80, action: "evt_rom_feast_gift" },
          { title: "【偏心獨寵最愛之人】毫不掩飾傾心之意，滿席只牽最愛者之手", meta: `100% 免費 · ${topRom ? topRom.name : "偏愛者"}好感 +22 與情動 +15，然另一人醋怒好感 -18、和睦 -12`, prob: 100, action: "evt_rom_feast_favor" }
        ]
      },
      {
        id: "evt_rom_purple_hairpin", category: "romance", tone: "tradeoff",
        reqCond: () => romPool.some(n => n.affinity >= 35),
        title: "紫釵為信重逢 · 家族逼婚考驗",
        cg: CG_BANNERS.chamber,
        desc: `忽得密信急報：「${topRom ? topRom.name : "心上人"}」家中長輩欲強行逼其與陌生權閥聯姻，對方含淚託僕送來一支定情紫玉釵，只留八字「見釵如見人，盼君定奪」！`,
        choices: [
          { title: "【攜釵闖府當堂搶親】直赴對家門庭憑風采與深情力挽狂瀾", meta: `勝算 ${chaProb}% · 免費 · 成功對方好感 +30、聲望 +55、情意 +20、心情 +16；失敗受阻健康 -8、聲望 -18（對方仍感念 +12）`, prob: chaProb, action: "evt_rom_pin_rescue" },
          { title: "【備厚禮以正禮壓服】親攜 110 兩聘禮上門說服對家長輩退讓", meta: "耗銀 110 · 100% 圓滿化解逼婚 · 對方好感 +24 · 該世家關係 +25 · 聲望 +40", prob: 100, costSilver: 110, action: "evt_rom_pin_dowry" },
          { title: "【密遞深情長信相約】託人回書安撫對方並立誓功成之日必迎歸", meta: "100% 免費 · 對方好感 +10、定力 +6、文才 +2、心情 -4", prob: 100, action: "evt_rom_pin_letter" }
        ]
      },
      {
        id: "evt_rom_moonlit_visit", category: "romance", tone: "blessing",
        reqCond: () => romPool.length >= 1,
        title: "雪夜踏月訪梅 · 知己圍爐添香",
        cg: CG_BANNERS.chamber,
        desc: `寒夜初雪紛飛，門外忽然傳來輕輕叩環聲——竟是「${topRom ? topRom.name : "知己"}」披著狐裘、提著一壺溫熱青梅酒踏雪而來，眉眼沾著細雪笑道：「見窗內燈火未熄，特來陪你喝一杯。」`,
        choices: [
          { title: "【圍爐煮酒徹夜長談】添炭溫酒對雪細訴平生抱負與舊夢", meta: "100% 免費 · 對方好感 +20、默契 +10、心情 +16、情意 +14", prob: 100, action: "evt_rom_moon_drink" },
          { title: "【琴簫合奏鳳求凰】展琴取簫共譜一曲相思雅韻", meta: "100% 免費 · 對方好感 +18、藝才 +3、後宅和睦 +8、心情 +14", prob: 100, action: "evt_rom_moon_qin" },
          { title: "【執傘共步雪廊贈爐】遞上暖手鎏金手爐並肩賞盡庭中寒梅", meta: "100% 免費 · 對方好感 +16、情意 +16、健康 +6、清譽 +5", prob: 100, action: "evt_rom_moon_walk" }
        ]
      },
      {
        id: "evt_rom_sickbed_care", category: "romance", tone: "blessing",
        reqCond: () => romPool.length >= 1,
        title: "病榻衣不解帶 · 細熬湯藥見真情",
        cg: CG_BANNERS.chamber,
        desc: `近日連日奔波偶感風寒發起低熱，昏沉醒來時，卻見「${topRom ? topRom.name : "心上人"}」正坐在榻邊親手吹涼一碗熱騰騰的藥膳，眼下帶著熬夜的青影，見你睜眼瞬間綻出溫柔笑意。`,
        choices: [
          { title: "【留伴榻畔相依而眠】輕握對方微涼掌心，溫存調養整夜", meta: "100% 免費 · 對方好感 +24、默契 +12、和睦 +10、健康 +10、心情 +14", prob: 100, action: "evt_rom_sick_stay" },
          { title: "【執玉簪替其挽青絲】感念照料之恩，親手替其整理散落長髮", meta: "100% 免費 · 對方好感 +20、情意 +18、文才 +2、心情 +12", prob: 100, action: "evt_rom_sick_herb" },
          { title: "【執手許下白首之約】於病榻低聲立誓此生定不負這番深情", meta: "100% 免費 · 對方好感 +22、情動 +14、定力 +6、聲望 +25", prob: 100, action: "evt_rom_sick_pledge" }
        ]
      },
      {
        id: "evt_rom_homecoming_joy", category: "romance", tone: "blessing",
        reqCond: () => spousePool.length >= 1 || state.children.some(c => c.alive && c.spouseName),
        title: "省親團圓佳訊 · 姻親盛讚門庭",
        cg: CG_BANNERS.mansion,
        desc: `吉日良辰，${mainPartner ? `「${mainPartner.name}」本家親族遣使迎請省親團圓` : "已聯姻成家的子嗣攜姻親回門省親"}，對方族中長輩盛讚${state.clanName}待人溫厚、家風清正，特意回贈禮箱慶賀兩姓之好！`,
        choices: [
          { title: "【八抬軟轎盛儀陪行】親自備禮護送省親彰顯無雙寵愛", meta: "100% 免費 · 伴侶好感 +20、親家世家關係 +28、和睦 +12、聲望 +50、心情 +16", prob: 100, action: "evt_rom_home_escort" },
          { title: "【花廳設席反宴親家】邀請親家過府共聚把酒言歡並收賀禮", meta: "100% 免費 · 聲望 +45、收親家賀銀 +90 兩、和睦 +10、情意 +14", prob: 100, action: "evt_rom_home_feast" },
          { title: "【留居暖閣靜享清閒】謝絕繁文縟節，在府中共度甜蜜二人時光", meta: "100% 免費 · 伴侶好感 +18、情動 +15、心情 +18、體力 +25", prob: 100, action: "evt_rom_home_quiet" }
        ]
      },
      {
        id: "evt_rom_cold_war", category: "romance", tone: "crisis",
        reqCond: () => spousePool.length >= 1 || romPool.some(n => n.affinity >= 55),
        title: "舊箋生隙 · 誤會冷戰風波",
        cg: CG_BANNERS.chamber,
        desc: `案頭一封昔日故人寄來的泛黃詩箋不巧被「${(mainPartner || topRom) ? (mainPartner || topRom).name : "心上人"}」撞見，對方誤以為你舊情難忘，合上信匣垂眸冷淡離去，接連兩日閉門不見！`,
        choices: [
          { title: "【出示舊箋溫言解釋】親赴院中細說當年原委，執手剖白心跡", meta: `勝算 ${chaProb}% · 免費 · 成功冰釋前嫌好感 +20、默契 +8、和睦 +12；解釋未妥仍留芥蒂好感 -8、和睦 -8`, prob: chaProb, action: "evt_rom_cold_explain" },
          { title: "【備點心玉飾登門哄慰】花銀 75 兩親選對方心頭好並題箋賠罪", meta: "耗銀 75 · 100% 轉嗔為喜 · 對方好感 +18、和睦 +14、心情 +10", prob: 100, costSilver: 75, action: "evt_rom_cold_gift" },
          { title: "【暫且冷靜各安院落】覺對方太過多心不肯低頭，先各自靜思幾日", meta: "100% 免費 · 定力 +5，然冷戰傷情好感 -14、和睦 -12、心情 -8", prob: 100, action: "evt_rom_cold_pride" }
        ]
      },
      {
        id: "evt_rom_clan_object", category: "romance", tone: "crisis",
        reqCond: () => romPool.some(n => !n.isSpouse && !n.isSideConsort && n.affinity >= 50),
        title: "門第阻愛 · 對方族老登門反對",
        cg: CG_BANNERS.court,
        desc: `你與「${topRom ? topRom.name : "心上人"}」往來漸密的消息傳回對方宗族，對家一位固執的族老竟親自登門，言辭間嫌棄${state.clanName}歷經戰禍根基尚淺，欲強令子弟與你斷絕往來！`,
        choices: [
          { title: "【據理陳述興族實績】不卑不亢展露才略與治家宏圖折服族老", meta: `勝算 ${witProb}% · 免費 · 成功對方好感 +24、其世家關係 +24、聲望 +45；失敗遭奚落聲望 -18、心情 -8（對方私下安慰 +8）`, prob: witProb, action: "evt_rom_obj_prove" },
          { title: "【備厚禮商契彰顯誠意】奉上 100 兩重禮與互市契書打動長輩", meta: "耗銀 100 · 100% 族老點頭認可 · 對方好感 +20、其世家關係 +28、聲望 +35", prob: 100, costSilver: 100, action: "evt_rom_obj_dowry" },
          { title: "【暫時退讓約定低調】先允諾減少明面往來，待功成名就再提親", meta: "100% 免費 · 定力 +6、清譽 +4，然對方黯然好感 -10、心情 -8", prob: 100, action: "evt_rom_obj_stepback" }
        ]
      },
      {
        id: "evt_rom_night_assassin", category: "romance", tone: "crisis",
        reqCond: () => romPool.length >= 1 && state.date.year >= 2,
        title: "暗巷擋刀 · 危難見真情考驗",
        cg: CG_BANNERS.war,
        desc: `夜歸行經石板暗巷，數名蒙面死士忽自瓦簷撲落揮刀直取要害！危急關頭，「${topRom ? topRom.name : "心上人"}」竟本能拉住你欲以身相擋，刀光映照出兩人眼底的驚悸與牽掛！`,
        choices: [
          { title: "【反身護愛揮刃破敵】一把將對方護入身後迎擊死士，生死與共", meta: `勝算 ${combatProb}% · 免費 · 成功對方好感 +30、默契 +15、情意 +20、聲望 +45；失敗護人負傷健康 -12（對方含淚照料好感 +18）`, prob: combatProb, action: "evt_rom_ass_shield" },
          { title: "【鳴鏑召護院官兵合圍】速發求援信號並擲銀 85 兩賞巡街武卒解圍", meta: "耗銀 85 · 100% 雙雙無恙脫險 · 對方好感 +20、聲望 +25、和睦 +8", prob: 100, costSilver: 85, action: "evt_rom_ass_guard" },
          { title: "【十指緊扣借夜霧突圍】無意戀戰，緊握對方掌心熟稔抄近巷脫身", meta: "100% 免費 · 驚險脫險無重傷，對方好感 +10、心情 -6、聲望 -10", prob: 100, action: "evt_rom_ass_flee" }
        ]
      },
      {
        id: "evt_rom_rain_shelter", category: "romance", tone: "tradeoff",
        title: "破廟避雨 · 孤燈共裘初動心",
        cg: CG_BANNERS.chamber,
        desc: `行經郊野忽遇傾盆驟雨，你策馬躲入山神古廟避雨，卻見廟中早有一位風姿出眾的公子生起一小堆柴火烤衣，雨幕隔絕塵世，孤燈搖曳間眉目更顯清俊動人。`,
        choices: [
          { title: "【解氅相贈抵足夜談】遞上乾爽狐裘共守柴火，從詩詞聊到亂世身世", meta: `勝算 ${chaProb}% · 免費 · 成功結識／深交名流（好感 +22、默契 +10、情意 +14）；偶有拘謹仍得心情 +6`, prob: chaProb, action: "evt_rom_rain_cloak" },
          { title: "【分餅溫茶克己論道】禮數周全地隔火品茗閒談，進退有度", meta: "100% 免費 · 結識／增進好感 +12、清譽 +6、文才 +2", prob: 100, action: "evt_rom_rain_talk" },
          { title: "【獨坐佛龕靜養閉目】雨歇即刻拱手告辭，不生多餘紅塵牽絆", meta: "100% 免費 · 體力 +18、定力 +6", prob: 100, action: "evt_rom_rain_distant" }
        ]
      },
      {
        id: "evt_rom_portrait_paint", category: "romance", tone: "tradeoff",
        reqCond: () => romPool.length >= 1,
        title: "丹青描眉 · 畫舫求畫風波",
        cg: CG_BANNERS.chamber,
        desc: `午後晴光照進畫舫軒窗，「${topRom ? topRom.name : "心上人"}」斜倚欄杆微風拂袖美如畫卷。鄰船幾位風雅文士見狀竟起鬨願出重金求一張小像，對方笑望向你等著你拿主意。`,
        choices: [
          { title: "【親自執筆細描眉眼】笑斥旁人莫窺，親手研墨替對方繪製絕色丹青", meta: `勝算 ${chaProb}% · 免費 · 成功對方好感 +22、藝才 +3、情意 +16、心情 +12；筆拙畫歪惹對方輕笑好感 +8`, prob: chaProb, action: "evt_rom_paint_self" },
          { title: "【重金延師繪雙人並蒂圖】花銀 65 兩請丹青聖手合繪二人並肩行樂圖", meta: "耗銀 65 · 100% 傳為風流佳話 · 對方好感 +20、和睦 +10、聲望 +30", prob: 100, costSilver: 65, action: "evt_rom_paint_master" },
          { title: "【婉謝起鬨獨藏心底】拉下竹簾淡笑護住隱私，只留兩人私語時光", meta: "100% 免費 · 對方好感 +10、情動 +10、清譽 +6", prob: 100, action: "evt_rom_paint_keep" }
        ]
      },
      {
        id: "evt_rom_secret_admirer", category: "romance", tone: "tradeoff",
        title: "無名玉匣 · 神秘仰慕者暗贈花箋",
        cg: CG_BANNERS.mansion,
        desc: `清晨門房送來一只雕花沉香木匣，內盛一塊溫潤墨玉與一箋未署名情詩，字字傾慕你的異瞳風姿與治家氣度，卻偏偏未留門牌姓氏，惹得滿府僕役竊竊猜測。`,
        choices: [
          { title: "【循墨香筆跡暗訪尋人】憑文采與細心推斷贈匣人身分並登門回禮", meta: `勝算 ${witProb}% · 免費 · 成功結識傾慕名流（好感 +24）、情意 +16、計謀 +2；線索中斷仍得玉飾折銀 +60`, prob: witProb, action: "evt_rom_adm_trace" },
          { title: "【收玉折銀免生枝節】淡笑收下這番無名仰慕並妥存私庫", meta: "100% 免費 · 銀兩 +105、心情 +8（艷名 +3）", prob: 100, action: "evt_rom_adm_keep" },
          { title: "【原匣奉還明示守節】遣人將玉匣置回門房婉謝，彰顯世家清正門風", meta: "100% 免費 · 清譽 +10、和睦 +8、聲望 +25", prob: 100, action: "evt_rom_adm_return" }
        ]
      },
      {
        id: "evt_rom_courtesan_riddle", category: "romance", tone: "tradeoff",
        title: "松竹燈謎 · 清倌設題覓知音",
        cg: CG_BANNERS.court,
        desc: `松竹風月閣今夜懸起百盞走馬宮燈，一位才貌雙絕的清倌於樓頭設下三道高難詩謎，聲稱不看門第財帛，凡能連破三題者即可入雅閣共品新茶、聽其獨奏一曲！`,
        choices: [
          { title: "【提筆揮毫連破三謎】展露世家文采驚艷滿樓賓客，奪得知音之約", meta: `勝算 ${witProb}% · 免費 · 成功結識絕色清倌（好感 +26）、聲望 +45、藝才 +2、情意 +15；偶卡一題仍得文才 +1`, prob: witProb, action: "evt_rom_rid_solve" },
          { title: "【擲銀 70 兩包茶同樂】大度請滿廳雅士共賞絲竹順勢結交風流名士", meta: "耗銀 70 · 100% 結識一名松竹館／雅士人物（好感 +18）、聲望 +35、心情 +12", prob: 100, costSilver: 70, action: "evt_rom_rid_bid" },
          { title: "【靜坐品茗細聽風聞】不爭風頭，趁滿座熱鬧暗中打聽坊間奇聞線索", meta: "100% 免費 · 計謀 +2、心情 +8，並偶得血仇線索或商道情報", prob: 100, action: "evt_rom_rid_watch" }
        ]
      },
      {
        id: "evt_rom_spring_blossom", category: "romance", tone: "blessing",
        reqCond: () => romPool.length >= 1,
        title: "杏花微雨 · 策馬踏青共折枝",
        cg: CG_BANNERS.mansion,
        desc: `城外十里杏林恰逢花期，微雨洗過青草格外清朗。「${topRom ? topRom.name : "心上人"}」早早牽來兩匹溫馴駿馬在門外相候，笑邀你放下案頭卷宗共赴半日春光。`,
        choices: [
          { title: "【同乘一騎漫遊杏林】收起拘謹共騎一馬，春風拂面衣香鬢影相依", meta: "100% 免費 · 對方好感 +22、默契 +12、情動 +12、心情 +16", prob: 100, action: "evt_rom_blos_ride" },
          { title: "【折枝杏花親簪髮際】採下最嬌嫩的花枝斜插對方髮間，笑語溫存", meta: "100% 免費 · 對方好感 +20、情意 +18、魅力 +2、和睦 +8", prob: 100, action: "evt_rom_blos_hairpin" },
          { title: "【臨溪鋪席對酌青梅】於花雨下攤開詩卷對弈小酌，洗盡塵勞", meta: "100% 免費 · 對方好感 +18、藝才 +2、健康 +8、體力 +20", prob: 100, action: "evt_rom_blos_picnic" }
        ]
      },
      {
        id: "evt_rom_lantern_wish", category: "romance", tone: "blessing",
        reqCond: () => romPool.length >= 1,
        title: "河燈許願 · 並肩放燈祈白首",
        cg: CG_BANNERS.chamber,
        desc: `夜色溫柔，護城河面星火點點如落銀河。「${topRom ? topRom.name : "心上人"}」親手糊了兩盞精緻的並蒂蓮花燈，在岸邊青石階上輕喚你並肩俯身，將心願寫在燈芯紙箋裡。`,
        choices: [
          { title: "【許願歲歲白首不離】十指相扣輕推蓮燈入水，唯願此生執手相伴", meta: "100% 免費 · 對方好感 +24、默契 +10、情意 +16、心情 +16", prob: 100, action: "evt_rom_wish_love" },
          { title: "【共祈門庭昌盛安康】許願亂世早息、家族血脈綿延，彼此扶持共進", meta: "100% 免費 · 對方好感 +18、聲望 +40、後宅和睦 +10、幸運 +2", prob: 100, action: "evt_rom_wish_clan" },
          { title: "【笑稱秘願湊近留吻】賣個關子不說願望，趁燈影昏黃輕吻對方眉心", meta: "100% 免費 · 對方好感 +22、情動 +18、心情 +18", prob: 100, action: "evt_rom_wish_secret" }
        ]
      },
      {
        id: "evt_rom_anniversary_vow", category: "romance", tone: "blessing",
        reqCond: () => spousePool.length >= 1 || romPool.some(n => n.loveToken),
        title: "結髮周年 · 紅燭重溫定情夜",
        cg: CG_BANNERS.chamber,
        desc: `光陰荏苒，今日恰逢你與「${(mainPartner || romPool.find(n => n.loveToken) || topRom) ? (mainPartner || romPool.find(n => n.loveToken) || topRom).name : "摯愛"}」締結良緣的周年紀念。對方早已暗自點亮龍鳳紅燭、溫好當年同飲的花雕，眉眼間滿是藏不住的溫柔期盼。`,
        choices: [
          { title: "【花廳家宴闔府同賀】小設溫馨家席，與親近族人共慶百年好合", meta: "100% 免費 · 伴侶好感 +20、後宅和睦 +16、聲望 +45、心情 +16", prob: 100, action: "evt_rom_anniv_banquet" },
          { title: "【暖閣紅燭重斟合巹】摒退僕役相擁耳鬢廝磨，重溫初定終身之夜", meta: "100% 免費 · 伴侶好感 +26、默契 +14、情動 +18、情意 +16", prob: 100, action: "evt_rom_anniv_chamber" },
          { title: "【銘刻信物互贈情箋】親手替定情信物繫上新穗並互贈手書長箋珍藏", meta: "100% 免費 · 伴侶好感 +22、文才 +2、藝才 +2、清譽 +8、和睦 +12", prob: 100, action: "evt_rom_anniv_gift" }
        ]
      },
      {
        id: "evt_mar_inlaw_visit", category: "romance", tone: "crisis",
        reqCond: () => spousePool.length >= 1,
        title: "親家登門挑剔 · 婚後禮數風波",
        cg: CG_BANNERS.court,
        desc: `${mainPartner ? `${mainPartner.isSpouse ? "正室" : "側君"}「${mainPartner.name}」` : "枕邊人"}的本家長輩今日忽然過府省親，進門便對花廳茶具與排場挑三揀四，明裡暗裡心疼自家子弟委屈，令${mainPartner ? mainPartner.name : "伴侶"}夾在中間既焦急又愧疚！`,
        choices: [
          { title: "【執手迎客溫言折服】當堂握緊伴侶之手細數婚後相扶點滴", meta: `勝算 ${chaProb}% · 免費 · 成功伴侶好感 +24、親家世家關係 +25、和睦 +14、聲望 +35；失敗遭數落聲望 -15、和睦 -8`, prob: chaProb, action: "evt_mar_inlaw_defend" },
          { title: "【立備珍饈孝敬厚禮】耗銀 85 兩擺開盛席並回贈禮箱掙足顏面", meta: "耗銀 85 · 100% 親家笑逐顏開 · 伴侶好感 +20、親家關係 +28、和睦 +14", prob: 100, costSilver: 85, action: "evt_mar_inlaw_feast" },
          { title: "【不卑不亢冷淡應付】只守常禮不願曲意逢迎，送走挑剔親家", meta: "100% 免費 · 定力 +6，然親家關係 -15、伴侶難堪好感 -10、和睦 -12", prob: 100, action: "evt_mar_inlaw_cold" }
        ]
      },
      {
        id: "evt_mar_consort_rank", category: "romance", tone: "crisis",
        reqCond: () => spousePool.length >= 2,
        title: "中饋權柄之爭 · 正側室暗起齟齬",
        cg: CG_BANNERS.chamber,
        desc: `府中「${mainPartner ? mainPartner.name : "正室"}」與「${secondPartner ? secondPartner.name : "側君"}」為庫房月例與花廳擺設起了爭執，兩院侍從互相遞話告狀，連案頭青瓷盞都摔裂一隻，後宅登時劍拔弩張！`,
        choices: [
          { title: "【立明晰內宅分司章程】公允劃分中饋總管與花廳雅務各展所長", meta: `勝算 ${witProb}% · 免費 · 成功二人好感各 +14、後宅和睦 +18、定力 +6；未平怨氣反損和睦 -14、二人好感各 -6`, prob: witProb, action: "evt_mar_rank_fair" },
          { title: "【備同等雲錦分院哄慰】花銀 90 兩各贈蜀錦玉飾並溫言安撫", meta: "耗銀 90 · 100% 風波頓平 · 二人好感各 +14、後宅和睦 +16、心情 +10", prob: 100, costSilver: 90, action: "evt_mar_rank_gifts" },
          { title: "【重申正室威儀嚴斥側君】以尊卑長幼定規矩，當堂責令側君退讓", meta: "100% 免費 · 聲望 +20、正室好感 +10，然側君委屈好感 -20、後宅和睦 -14", prob: 100, action: "evt_mar_rank_strict" }
        ]
      },
      {
        id: "evt_mar_rumor_neglect", category: "romance", tone: "crisis",
        reqCond: () => spousePool.length >= 1,
        title: "坊間薄情流言 · 枕邊人夜半獨泣",
        cg: CG_BANNERS.chamber,
        desc: `市井茶肆不知被誰散播流言，誣指你「貴盛易心、漸漸冷落結髮枕邊人」。深夜回房時，竟撞見「${mainPartner ? mainPartner.name : "伴侶"}」獨坐孤燈前拭淚，見你進門又忙強顏歡笑替你捧上熱茶……`,
        choices: [
          { title: "【相擁徹夜攜手巡街破謠】溫存哄慰整夜，次日高調牽手逛遍長街", meta: `勝算 ${chaProb}% · 免費 · 成功伴侶好感 +26、默契 +12、和睦 +18、聲望 +35；風聞猶存仍損聲望 -12（伴侶感念 +10）`, prob: chaProb, action: "evt_mar_rumor_vow" },
          { title: "【斥銀查源嚴懲長舌宵小】撥銀 80 兩查出造謠幕後並令其登門謝罪", meta: "耗銀 80 · 100% 徹底洗刷冤名 · 伴侶好感 +22、和睦 +16、清譽 +8", prob: 100, costSilver: 80, action: "evt_mar_rumor_trace" },
          { title: "【淡稱清者自清草草帶過】嫌流言荒唐未加細哄便逕自歇息", meta: "100% 免費 · 體力 +10，然枕邊人寒心好感 -18、和睦 -16、心情 -10", prob: 100, action: "evt_mar_rumor_dismiss" }
        ]
      },
      {
        id: "evt_mar_child_debate", category: "romance", tone: "tradeoff",
        reqCond: () => spousePool.length >= 1 && state.children.some(c => c.alive),
        title: "教子歧見 · 嚴父慈親夜議家學",
        cg: CG_BANNERS.mansion,
        desc: `燈下檢閱族中異瞳子嗣功課時，「${mainPartner ? mainPartner.name : "伴侶"}」見孩兒指尖磨出墨繭心疼不已，主張寬鬆調養；你卻念及亂世多艱盼子成龍，兩人難得在教子之道上針鋒相對。`,
        choices: [
          { title: "【商定文武勞逸結合新法】細心折衷，上午經史習武、午後琴棋游藝", meta: `勝算 ${witProb}% · 免費 · 成功伴侶好感 +18、和睦 +14、全體子嗣文武藝各 +3；略生分歧仍得和睦 +4`, prob: witProb, action: "evt_mar_edu_blend" },
          { title: "【順應伴侶慈心放假同遊】替孩兒停課三日，合家出遊盡享天倫", meta: "100% 免費 · 伴侶好感 +20、後宅和睦 +16、心情 +14、全體子嗣好感 +8", prob: 100, action: "evt_mar_edu_spoil" },
          { title: "【堅持嚴格家學督課加練】亂世容不得鬆懈，咬牙督促子嗣精進", meta: "100% 免費 · 全體子嗣文才 +4、計謀 +3、聲望 +20，然伴侶悶氣好感 -8、和睦 -10", prob: 100, action: "evt_mar_edu_strict" }
        ]
      },
      {
        id: "evt_mar_dowry_invest", category: "romance", tone: "tradeoff",
        reqCond: () => spousePool.length >= 1,
        title: "私房貼補家業 · 伴侶奉匣助周轉",
        cg: CG_BANNERS.mansion,
        desc: `夜深核帳時，「${mainPartner ? mainPartner.name : "伴侶"}」悄然捧出一隻紫檀私房玉匣推到案前，含笑柔聲道：「見你近來操持門庭奔波勞碌，這是我本家留下的體己積蓄，既是一家人便先拿去周轉商路吧。」`,
        choices: [
          { title: "【合股聯營紅利全歸伴侶】攜手投入九州行市，明言盈利悉數奉回", meta: `勝算 ${comProb}% · 免費 · 成功大賺銀兩 +165、伴侶好感 +22、默契 +12、商才 +2；市況平平仍得銀 +55、好感 +10`, prob: comProb, action: "evt_mar_inv_partner" },
          { title: "【溫言推回珍護體己銀】笑著替對方合上玉匣：「我怎捨得動你私房」", meta: "100% 免費 · 伴侶感動好感 +24、後宅和睦 +14、清譽 +6、情意 +14", prob: 100, action: "evt_mar_inv_refuse" },
          { title: "【鄭重收下立契雙倍奉還】先解家族周轉之急，親寫字據承諾來日加倍酬謝", meta: "100% 免費 · 即時銀兩 +140、伴侶好感 +12、後宅和睦 +6（定力 +4）", prob: 100, action: "evt_mar_inv_accept" }
        ]
      },
      {
        id: "evt_mar_inlaw_favor", category: "romance", tone: "tradeoff",
        reqCond: () => spousePool.length >= 1,
        title: "親家託請關照 · 公私兩難抉擇",
        cg: CG_BANNERS.court,
        desc: `「${mainPartner ? mainPartner.name : "伴侶"}」本家一位遠房堂弟欲借${state.clanName}聲望走捷徑謀一樁商道差事，伴侶雖知不合家規，礙於本家親情仍輕聲替其求了半句情。`,
        choices: [
          { title: "【公開考校憑真本事錄用】立下公平試題，過關則錄、不過則婉謝", meta: `勝算 ${witProb}% · 免費 · 成功兩全其美！聲望 +45、清譽 +10、伴侶好感 +16、親家關係 +18；對方落榜微怨親家 -8`, prob: witProb, action: "evt_mar_fav_tact" },
          { title: "【念伴侶情面破例開方便】順水推舟給親家留足體面，籠絡姻親人心", meta: "100% 免費 · 伴侶好感 +16、親家世家關係 +28、和睦 +10，然清譽 -10、忌憚 +4", prob: 100, action: "evt_mar_fav_grant" },
          { title: "【嚴守清規婉拒並溫言哄伴】不徇私情回絕託請，再親手烹茶安撫伴侶", meta: "100% 免費 · 清譽 +12、聲望 +30、定力 +6，然親家關係 -10、伴侶微嘆好感 -4", prob: 100, action: "evt_mar_fav_reject" }
        ]
      },
      {
        id: "evt_mar_old_crush", category: "romance", tone: "tradeoff",
        reqCond: () => spousePool.length >= 1,
        title: "舊日仰慕者重逢 · 伴侶暗吃飛醋",
        cg: CG_BANNERS.chamber,
        desc: `攜「${mainPartner ? mainPartner.name : "伴侶"}」赴花舫茶席時，偏巧重逢昔年曾熱烈仰慕你的風流名士。對方笑語殷勤頻頻敬酒，身旁枕邊人面上端雅從容，寬袖下的指尖卻悄悄攥緊了你的手腕，滿眼醋意翻湧！`,
        choices: [
          { title: "【高調扣指哄醋當眾撒糖】反握伴侶十指低笑「家中醋罈翻啦」", meta: `勝算 ${chaProb}% · 免費 · 成功伴侶耳根通紅好感 +26、情動 +16、和睦 +14、情意 +14；語氣稍頑皮仍得和睦 +6`, prob: chaProb, action: "evt_mar_jeal_tease" },
          { title: "【婉謝敬酒攜伴逛街買甜】立刻起身離席，陪枕邊人漫步長街買糖栗子", meta: "100% 免費 · 伴侶心花怒放好感 +20、後宅和睦 +16、心情 +14", prob: 100, action: "evt_mar_jeal_leave" },
          { title: "【顧全商誼多敘半盞清茶】與舊識談妥一筆門路情報，回府再慢慢哄人", meta: "100% 免費 · 銀兩 +95、商才 +2、聲望 +20，然枕邊人吃醋好感 -10、和睦 -10", prob: 100, action: "evt_mar_jeal_chat" }
        ]
      },
      {
        id: "evt_mar_midnight_soup", category: "romance", tone: "blessing",
        reqCond: () => spousePool.length >= 1,
        title: "深夜墨燈暖羹 · 伴侶守候書齋",
        cg: CG_BANNERS.chamber,
        desc: `三更寒露濕階，你獨坐書房核對族務帳冊至眼澀，門扉輕輕一響——竟是「${mainPartner ? mainPartner.name : "伴侶"}」披著大氅親手端來一碗剛熬好的蓮子雪梨溫羹，溫熱掌心輕輕替你揉開緊鎖眉間。`,
        choices: [
          { title: "【拉入懷中共飲溫甜蓮羹】放下狼毫擁緊枕邊人，細謝其無聲守候", meta: "100% 免費 · 伴侶好感 +22、默契 +12、和睦 +14、健康 +8、心情 +16", prob: 100, action: "evt_mar_soup_embrace" },
          { title: "【立即收卷攜手回暖閣歇息】不負關懷當即吹燈同眠，養足精氣神", meta: "100% 免費 · 伴侶好感 +18、和睦 +12、體力 +28、健康 +6", prob: 100, action: "evt_mar_soup_sleep" },
          { title: "【燈下即席題贈定情小詩】蘸墨寫下相伴深情詩箋壓於玉鎮贈伴珍藏", meta: "100% 免費 · 伴侶好感 +20、情意 +18、文才 +2、藝才 +2", prob: 100, action: "evt_mar_soup_poem" }
        ]
      },
      {
        id: "evt_mar_couple_kitchen", category: "romance", tone: "blessing",
        reqCond: () => spousePool.length >= 1,
        title: "煙火小廚 · 並肩親手烹家饌",
        cg: CG_BANNERS.mansion,
        desc: `偷得半日清閒，「${mainPartner ? mainPartner.name : "伴侶"}」興致勃勃支開府中廚子拉你鑽進小灶房。兩人挽起織錦長袖切春筍、試鮮湯，鼻尖沾了點細灰相視大笑，滿院都是最踏實的人間煙火氣。`,
        choices: [
          { title: "【親夾筍尖吹涼餵到唇邊】灶火微暖間打趣餵食，甜意直抵心坎", meta: "100% 免費 · 伴侶好感 +24、情動 +14、和睦 +16、心情 +18", prob: 100, action: "evt_mar_cook_taste" },
          { title: "【喚來子嗣族人共享家宴】端出雙人親烹佳餚與闔府晚輩同樂", meta: "100% 免費 · 伴侶好感 +18、和睦 +18、聲望 +25，全體在世子嗣好感 +8（無子則體力 +20）", prob: 100, action: "evt_mar_cook_kids" },
          { title: "【石桌開壇對酌陳年桂花釀】趁微風小院舉杯，卸下一切世家枷鎖", meta: "100% 免費 · 伴侶好感 +20、默契 +12、情意 +16、健康 +6", prob: 100, action: "evt_mar_cook_wine" }
        ]
      },
      {
        id: "evt_mar_autumn_retreat", category: "romance", tone: "blessing",
        reqCond: () => spousePool.length >= 1,
        title: "秋山紅葉別院 · 婚後二度蜜月",
        cg: CG_BANNERS.chamber,
        desc: `霜降楓紅，「${mainPartner ? mainPartner.name : "伴侶"}」早已悄悄備妥城郊溫泉別院的車馬與行李，笑吟吟遞來鎏金手爐邀你拋開三日案牘，躲進紅葉溫泉山谷重溫新婚蜜意。`,
        choices: [
          { title: "【溫泉霧暖耳鬢廝磨纏綿】於山莊湯池洗盡風塵，兩人濃情似火", meta: "100% 免費 · 伴侶好感 +26、默契 +14、情動 +18、和睦 +14、健康 +8", prob: 100, action: "evt_mar_ret_spring" },
          { title: "【攜手登高採楓夾入家譜】並肩看遍萬山紅遍，許願共赴十年之約", meta: "100% 免費 · 伴侶好感 +22、聲望 +35、情意 +18、心情 +18", prob: 100, action: "evt_mar_ret_maple" },
          { title: "【古楓樹下封埋十年情書】各寫一封寄予十年後彼此的密箋藏於林間", meta: "100% 免費 · 伴侶好感 +24、文才 +2、定力 +6、和睦 +16", prob: 100, action: "evt_mar_ret_letter" }
        ]
      }
    ];

    const rawPool = categoryFilter === "market"
      ? marketEvents
      : (categoryFilter === "chaos"
        ? chaosEvents
        : (categoryFilter === "hol"
          ? holEvents
          : (categoryFilter === "romance" ? romanceEvents : [...chaosEvents, ...marketEvents, ...holEvents, ...romanceEvents])));

    // Filter out events whose clan-stage preconditions are not yet met
    const isVeryEarlyPenniless = state.date.year === 1 && state.date.month <= 3 && state.resources.silver < 80 && state.shops.length === 0 && state.farms.length === 0;
    let eligible = rawPool.filter(e => {
      if (e.reqCond && !e.reqCond()) return false;
      if (isVeryEarlyPenniless && (e.category === "hol" || e.category === "romance") && e.tone === "crisis") return false;
      return true;
    });
    if (!eligible.length) eligible = rawPool;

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

  return {
    pick,
    getVoice,
    buildPrologue,
    buildIntimacyStory,
    buildNpcIntimacyLog,
    ANCESTOR_DREAMS,
    generateLetter,
    generateRandomEvent
  };
})();
