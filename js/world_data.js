// World data catalog inspired by House of Legacy (Wu Jin You Shi Jia)
// Adapted for an all-male ancient Chinese aristocratic clan legacy RPG.
// Includes 4 casual + 5 official/marshal/princely-robe heterochromatic beauty protagonists, 11 heterochromatic child growth portraits,
// 9 non-heterochromatic NPC-descendant child portraits, 105 distinct multi-age / multi-hairstyle /
// multi-temperament adult NPC portraits, 41 painterly scene CG banners (incl. mansion, officialdom, farm, banquet, tomb, canal, academy, hunt, teahouse, fief, Jingbao press, opera playhouse, steamer wharf, exam hall, apothecary, lantern festival, wedding banquet, sworn oath, full-moon feast, captive chamber, secret pavilion, night raid & NP silk chamber),
// and 16 interactive occupations.

const ATTRIBUTE_TIERS = {
  lit: ["胸無點墨", "才學平平", "博學之士", "當世大儒"],
  mar: ["刀劍不通", "武藝不顯", "武藝超群", "萬夫莫敵"],
  com: ["不善經商", "略通商道", "精於貨殖", "鴻商之才"],
  art: ["五音不全", "略曉琴技", "精於絲竹", "當世樂聖"],
  sch: ["計絀方匱", "智謀平平", "足智多謀", "神機妙算"],
  cha: ["容貌不佳", "貌不驚人", "天生麗質", "風華絕代"],
  luc: ["時運不濟", "運勢平平", "時亨運泰", "吉星高照"],
  rep: ["聲名狼藉", "嶄露頭角", "名聲卓著", "名滿天下"]
};

// 4 Peerless Male Beauty Protagonists (all heterochromatic + delicate eyeshadow)
const FOUNDER_PORTRAITS = [
  { id: "founder_1", name: "傾城玉簪·金藍異瞳美人", subtitle: "琥珀金×藍寶異瞳 · 緋紅眼尾眼影 · 素白雲錦", src: "assets/portrait_founder_1.jpg" },
  { id: "founder_2", name: "幽蘭墨韻·紫翠異瞳美人", subtitle: "紫羅蘭×碧玉異瞳 · 桃絳眼影淚痣 · 墨青華服", src: "assets/portrait_founder_2.jpg" },
  { id: "founder_3", name: "霜雪絕色·銀金異瞳美人", subtitle: "冰銀藍×赤金異瞳 · 淺朱眼影 · 素雪銀絲長髮", src: "assets/portrait_founder_3.jpg" },
  { id: "founder_4", name: "穠麗桃華·赤紫異瞳美人", subtitle: "赤琥珀×薰紫異瞳 · 胭脂眼影 · 絳紅織金錦袍", src: "assets/portrait_founder_4.jpg" }
];

// 5 Heterochromatic Male Beauty Protagonist Portraits in Official, Marshal & Princely Robes
const PROTAGONIST_OFFICIAL_PORTRAITS = [
  { id: "off_county", minRank: 1, name: "青綠縣令 · 金藍異瞳官服", subtitle: "正九品至正七品 · 青綠雲紋官袍 · 銀玉髮簪", src: "assets/portrait_founder_official_county.jpg" },
  { id: "off_prefect", minRank: 4, name: "緋金郡守 · 紫翠異瞳官袍", subtitle: "正六品至正五品 · 緋紅織金官服 · 白玉玲瓏冠", src: "assets/portrait_founder_official_prefect.jpg" },
  { id: "off_chancellor", minRank: 7, name: "紫金宰相 · 銀金異瞳朝服", subtitle: "從四品至正一品 · 紫金仙鶴朝服 · 金玉冠冕", src: "assets/portrait_founder_official_chancellor.jpg" },
  { id: "off_general", minMartialExam: 4, minMilitaryMerit: 250, minNobility: 2, name: "驃騎元帥 · 藍金異瞳戎裝", subtitle: "武進士／開國子以上／軍功滿二百五 · 銀龍玄甲 · 緋紅戰袍", src: "assets/portrait_founder_general.jpg" },
  { id: "off_prince", minRank: 11, minNobility: 4, allowRoyalKin: true, name: "王公蟒袍 · 金紫異瞳華服", subtitle: "忠武侯以上／皇親／從一品 · 緋金蟒袍玉冠 · 執白玉如意", src: "assets/portrait_founder_prince.jpg" }
];

// 11 Heterochromatic Child Portraits across Toddler (0-5), Child (6-11), and Teen (12+) stages
const CHILD_PORTRAITS = {
  toddler: [
    { id: "child_1", label: "幼兒 · 金藍異瞳幼童", src: "assets/child_1.jpg" },
    { id: "child_2", label: "幼兒 · 紫金異瞳雙髻童", src: "assets/child_2.jpg" },
    { id: "child_7", label: "幼兒 · 金翠異瞳長命鎖童", src: "assets/child_7.jpg" }
  ],
  young: [
    { id: "child_3", label: "小童 · 翠金異瞳書童", src: "assets/child_3.jpg" },
    { id: "child_4", label: "小童 · 銀赤異瞳少主", src: "assets/child_4.jpg" },
    { id: "child_8", label: "小童 · 琥珀藍寶青衫郎", src: "assets/child_8.jpg" }
  ],
  teen: [
    { id: "child_5", label: "少年 · 藍金異瞳美少年", src: "assets/child_5.jpg" },
    { id: "child_6", label: "少年 · 銀金異瞳高馬尾少年", src: "assets/child_6.jpg" },
    { id: "child_9", label: "少年 · 紫藍異瞳霜梅公子", src: "assets/child_9.jpg" },
    { id: "child_10", label: "少年 · 翠金異瞳緋金英少", src: "assets/child_10.jpg" },
    { id: "child_11", label: "少年 · 金紫異瞳執卷書生", src: "assets/child_11.jpg" }
  ]
};

// 9 Non-Heterochromatic NPC-Descendant & Town Child Portraits across Toddler, Young, and Teen stages
const NPC_CHILD_PORTRAITS = {
  toddler: [
    { id: "npc_child_1", label: "名門幼童 · 雙髻紅繩長命鎖", src: "assets/npc_child_1.jpg" },
    { id: "npc_child_2", label: "醫門稚童 · 藥囊麻衫小童", src: "assets/npc_child_2.jpg" },
    { id: "npc_child_8", label: "商門幼童 · 金繩雙髻算盤童", src: "assets/npc_child_8.jpg" }
  ],
  young: [
    { id: "npc_child_3", label: "將門小郎 · 紅繩馬尾木劍童", src: "assets/npc_child_3.jpg" },
    { id: "npc_child_4", label: "書香小童 · 玉環竹葉青衫郎", src: "assets/npc_child_4.jpg" },
    { id: "npc_child_9", label: "杏林小童 · 青巾採藥竹籃郎", src: "assets/npc_child_9.jpg" }
  ],
  teen: [
    { id: "npc_child_5", label: "閥閱少年 · 銀冠素袍清冷子", src: "assets/npc_child_5.jpg" },
    { id: "npc_child_6", label: "鏢局少年 · 側辮青衫開朗郎", src: "assets/npc_child_6.jpg" },
    { id: "npc_child_7", label: "坊市少年 · 雀斑竹笛說書徒", src: "assets/npc_child_7.jpg" }
  ]
};

// 15 Temperament definitions grouped into 4 classic temperament families
const TEMPERAMENT_GROUPS = [
  {
    group: "溫潤與書卷氣",
    items: [
      { id: "溫文爾雅、儒雅大方", desc: "態度溫和、有涵養，重在內在分寸。" },
      { id: "風度翩翩、從容不迫", desc: "舉止優雅、不慌不忙，偏重外在儀態。" },
      { id: "芝蘭玉樹、面如冠玉", desc: "面容白皙俊秀、帶書卷氣，適合年輕公子或文人。" },
      { id: "相貌堂堂、一表人才", desc: "端正大方、整體條件出眾，日常與正式場合皆宜。" }
    ]
  },
  {
    group: "剛毅與威武感",
    items: [
      { id: "器宇軒昂、雄姿英發", desc: "儀表雄偉、氣勢十足，自帶英武之氣。" },
      { id: "劍眉星眸、虎背熊腰", desc: "五官銳利有神、體格魁梧強壯。" },
      { id: "川渟岳峙、沉穩內斂", desc: "深沉穩重、定力極強，予人安全感或壓迫感。" },
      { id: "不怒自威、殺伐果斷", desc: "平時不發火亦自有威嚴，擅掌大局與軍武。" }
    ]
  },
  {
    group: "清冷與出塵系",
    items: [
      { id: "仙風道骨、超凡脫俗", desc: "具修道、隱士或高人氣場，不染塵俗。" },
      { id: "玉樹臨風、長身玉立", desc: "身形挺拔、姿態瀟灑清俊。" },
      { id: "冷若冰霜、孤高自許", desc: "疏離冷淡、氣場強硬，令人難以輕易親近。" }
    ]
  },
  {
    group: "邪魅、陰柔與複雜氣質",
    items: [
      { id: "風流倜儻、玩世不恭", desc: "灑脫不羈、帶點輕佻散漫，正邪難測。" },
      { id: "斯文敗類、衣冠禽獸", desc: "表面溫文有禮、內裡陰險薄情，城府極深。" },
      { id: "陰柔俊美、妖冶邪魅", desc: "五官偏陰柔絕色、眼神帶算計與危險魅力。" },
      { id: "城府深沉、笑裡藏刀", desc: "表面客氣和煦、內心算計重重，深不可測。" }
    ]
  }
];

// 105 Distinct NPC Portrait entries spanning all 13 hairstyles, diverse ages (19-52), bone structures & all 15 temperaments
const NPC_PORTRAIT_CATALOG = [
  { id: "npc_01", src: "assets/npc_01.jpg", hairstyle: "束髮", group: "溫潤與書卷氣", temperament: "溫文爾雅、儒雅大方", beauty: "俊秀公子" },
  { id: "npc_02", src: "assets/npc_02.jpg", hairstyle: "幞頭", group: "溫潤與書卷氣", temperament: "溫文爾雅、儒雅大方", beauty: "端方官員" },
  { id: "npc_03", src: "assets/npc_03.jpg", hairstyle: "半披髮", group: "溫潤與書卷氣", temperament: "風度翩翩、從容不迫", beauty: "風雅帥哥" },
  { id: "npc_04", src: "assets/npc_04.jpg", hairstyle: "平髻", group: "溫潤與書卷氣", temperament: "風度翩翩、從容不迫", beauty: "溫潤名士" },
  { id: "npc_05", src: "assets/npc_05.jpg", hairstyle: "半束垂髮", group: "溫潤與書卷氣", temperament: "芝蘭玉樹、面如冠玉", beauty: "清秀大美人" },
  { id: "npc_06", src: "assets/npc_06.jpg", hairstyle: "丸子束髮半散髮", group: "溫潤與書卷氣", temperament: "芝蘭玉樹、面如冠玉", beauty: "書卷大美人" },
  { id: "npc_07", src: "assets/npc_07.jpg", hairstyle: "束髮", group: "溫潤與書卷氣", temperament: "相貌堂堂、一表人才", beauty: "英俊帥哥" },
  { id: "npc_08", src: "assets/npc_08.jpg", hairstyle: "幞頭", group: "溫潤與書卷氣", temperament: "相貌堂堂、一表人才", beauty: "清正大帥哥" },
  { id: "npc_09", src: "assets/npc_09.jpg", hairstyle: "腦後扁束髮", group: "溫潤與書卷氣", temperament: "溫文爾雅、儒雅大方", beauty: "溫潤醫者" },
  { id: "npc_10", src: "assets/npc_10.jpg", hairstyle: "平髻", group: "溫潤與書卷氣", temperament: "風度翩翩、從容不迫", beauty: "俊雅商賈" },
  { id: "npc_11", src: "assets/npc_11.jpg", hairstyle: "披髮", group: "溫潤與書卷氣", temperament: "芝蘭玉樹、面如冠玉", beauty: "雅緻大美人" },
  { id: "npc_12", src: "assets/npc_12.jpg", hairstyle: "偏椎髻", group: "溫潤與書卷氣", temperament: "相貌堂堂、一表人才", beauty: "朗俊才子" },
  { id: "npc_13", src: "assets/npc_13.jpg", hairstyle: "半束垂髮", group: "溫潤與書卷氣", temperament: "風度翩翩、從容不迫", beauty: "儒雅玄師" },

  { id: "npc_14", src: "assets/npc_14.jpg", hairstyle: "馬尾束髮", group: "剛毅與威武感", temperament: "器宇軒昂、雄姿英發", beauty: "英武大帥哥" },
  { id: "npc_15", src: "assets/npc_15.jpg", hairstyle: "束髮", group: "剛毅與威武感", temperament: "器宇軒昂、雄姿英發", beauty: "威武將帥" },
  { id: "npc_16", src: "assets/npc_16.jpg", hairstyle: "馬尾束髮", group: "剛毅與威武感", temperament: "劍眉星眸、虎背熊腰", beauty: "硬朗大帥哥" },
  { id: "npc_17", src: "assets/npc_17.jpg", hairstyle: "短髮長辮", group: "剛毅與威武感", temperament: "劍眉星眸、虎背熊腰", beauty: "魁梧戰將" },
  { id: "npc_18", src: "assets/npc_18.jpg", hairstyle: "腦後扁束髮", group: "剛毅與威武感", temperament: "川渟岳峙、沉穩內斂", beauty: "沉穩帥哥" },
  { id: "npc_19", src: "assets/npc_19.jpg", hairstyle: "幞頭", group: "剛毅與威武感", temperament: "川渟岳峙、沉穩內斂", beauty: "威嚴權臣" },
  { id: "npc_20", src: "assets/npc_20.jpg", hairstyle: "束髮", group: "剛毅與威武感", temperament: "不怒自威、殺伐果斷", beauty: "霸氣大帥哥" },
  { id: "npc_21", src: "assets/npc_21.jpg", hairstyle: "辮束髮", group: "剛毅與威武感", temperament: "不怒自威、殺伐果斷", beauty: "冷峻梟雄" },
  { id: "npc_22", src: "assets/npc_22.jpg", hairstyle: "短髮長辮", group: "剛毅與威武感", temperament: "器宇軒昂、雄姿英發", beauty: "精悍帥哥" },
  { id: "npc_23", src: "assets/npc_23.jpg", hairstyle: "偏椎髻", group: "剛毅與威武感", temperament: "劍眉星眸、虎背熊腰", beauty: "豪邁綠林" },
  { id: "npc_24", src: "assets/npc_24.jpg", hairstyle: "平髻", group: "剛毅與威武感", temperament: "川渟岳峙、沉穩內斂", beauty: "沉厚大帥哥" },
  { id: "npc_25", src: "assets/npc_25.jpg", hairstyle: "半披髮", group: "剛毅與威武感", temperament: "不怒自威、殺伐果斷", beauty: "凌厲少帥" },

  { id: "npc_26", src: "assets/npc_26.jpg", hairstyle: "披髮", group: "清冷與出塵系", temperament: "仙風道骨、超凡脫俗", beauty: "出塵大美人" },
  { id: "npc_27", src: "assets/npc_27.jpg", hairstyle: "丸子束髮半散髮", group: "清冷與出塵系", temperament: "仙風道骨、超凡脫俗", beauty: "仙姿道者" },
  { id: "npc_28", src: "assets/npc_28.jpg", hairstyle: "後髻清冷風", group: "清冷與出塵系", temperament: "玉樹臨風、長身玉立", beauty: "清冷大美人" },
  { id: "npc_29", src: "assets/npc_29.jpg", hairstyle: "半束垂髮", group: "清冷與出塵系", temperament: "玉樹臨風、長身玉立", beauty: "清俊美男" },
  { id: "npc_30", src: "assets/npc_30.jpg", hairstyle: "後髻清冷風", group: "清冷與出塵系", temperament: "冷若冰霜、孤高自許", beauty: "霜雪大美人" },
  { id: "npc_31", src: "assets/npc_31.jpg", hairstyle: "束髮", group: "清冷與出塵系", temperament: "冷若冰霜、孤高自許", beauty: "孤傲帥哥" },
  { id: "npc_32", src: "assets/npc_32.jpg", hairstyle: "腦後扁束髮", group: "清冷與出塵系", temperament: "仙風道骨、超凡脫俗", beauty: "隱世高人" },
  { id: "npc_33", src: "assets/npc_33.jpg", hairstyle: "辮束髮", group: "清冷與出塵系", temperament: "玉樹臨風、長身玉立", beauty: "清冷名醫" },
  { id: "npc_34", src: "assets/npc_34.jpg", hairstyle: "披髮", group: "清冷與出塵系", temperament: "冷若冰霜、孤高自許", beauty: "絕塵貴冑美人" },
  { id: "npc_35", src: "assets/npc_35.jpg", hairstyle: "馬尾束髮", group: "清冷與出塵系", temperament: "冷若冰霜、孤高自許", beauty: "冷峻劍客" },
  { id: "npc_36", src: "assets/npc_36.jpg", hairstyle: "偏椎髻", group: "清冷與出塵系", temperament: "仙風道骨、超凡脫俗", beauty: "清幽玄士" },
  { id: "npc_37", src: "assets/npc_37.jpg", hairstyle: "半披髮", group: "清冷與出塵系", temperament: "玉樹臨風、長身玉立", beauty: "雅韻樂師美人" },

  { id: "npc_38", src: "assets/npc_38.jpg", hairstyle: "半披髮", group: "邪魅、陰柔與複雜氣質", temperament: "風流倜儻、玩世不恭", beauty: "風流大帥哥" },
  { id: "npc_39", src: "assets/npc_39.jpg", hairstyle: "短髮長辮", group: "邪魅、陰柔與複雜氣質", temperament: "風流倜儻、玩世不恭", beauty: "不羈浪子" },
  { id: "npc_40", src: "assets/npc_40.jpg", hairstyle: "束髮", group: "邪魅、陰柔與複雜氣質", temperament: "斯文敗類、衣冠禽獸", beauty: "腹黑大帥哥" },
  { id: "npc_41", src: "assets/npc_41.jpg", hairstyle: "幞頭", group: "邪魅、陰柔與複雜氣質", temperament: "斯文敗類、衣冠禽獸", beauty: "陰狠權官" },
  { id: "npc_42", src: "assets/npc_42.jpg", hairstyle: "披髮", group: "邪魅、陰柔與複雜氣質", temperament: "陰柔俊美、妖冶邪魅", beauty: "妖冶絕世美人" },
  { id: "npc_43", src: "assets/npc_43.jpg", hairstyle: "丸子束髮半散髮", group: "邪魅、陰柔與複雜氣質", temperament: "陰柔俊美、妖冶邪魅", beauty: "傾國魅惑美人" },
  { id: "npc_44", src: "assets/npc_44.jpg", hairstyle: "後髻清冷風", group: "邪魅、陰柔與複雜氣質", temperament: "城府深沉、笑裡藏刀", beauty: "深沉美男策士" },
  { id: "npc_45", src: "assets/npc_45.jpg", hairstyle: "平髻", group: "邪魅、陰柔與複雜氣質", temperament: "城府深沉、笑裡藏刀", beauty: "笑面權貴" },
  { id: "npc_46", src: "assets/npc_46.jpg", hairstyle: "辮束髮", group: "邪魅、陰柔與複雜氣質", temperament: "陰柔俊美、妖冶邪魅", beauty: "松竹絕色花魁" },
  { id: "npc_47", src: "assets/npc_47.jpg", hairstyle: "偏椎髻", group: "邪魅、陰柔與複雜氣質", temperament: "風流倜儻、玩世不恭", beauty: "狡黠俊莊家" },
  { id: "npc_48", src: "assets/npc_48.jpg", hairstyle: "半束垂髮", group: "邪魅、陰柔與複雜氣質", temperament: "城府深沉、笑裡藏刀", beauty: "巧舌美媒官" },
  { id: "npc_49", src: "assets/npc_49.jpg", hairstyle: "腦後扁束髮", group: "邪魅、陰柔與複雜氣質", temperament: "城府深沉、笑裡藏刀", beauty: "邪魅黑風軍師" },
  { id: "npc_50", src: "assets/npc_50.jpg", hairstyle: "披髮", group: "邪魅、陰柔與複雜氣質", temperament: "風流倜儻、玩世不恭", beauty: "落魄神秘俊客" },
  { id: "npc_51", src: "assets/npc_51.jpg", hairstyle: "幞頭", group: "溫潤與書卷氣", temperament: "溫文爾雅、儒雅大方", beauty: "翰林清流學士" },
  { id: "npc_52", src: "assets/npc_52.jpg", hairstyle: "馬尾束髮", group: "剛毅與威武感", temperament: "劍眉星眸、虎背熊腰", beauty: "邊關鐵血將軍" },
  { id: "npc_53", src: "assets/npc_53.jpg", hairstyle: "後髻清冷風", group: "清冷與出塵系", temperament: "仙風道骨、超凡脫俗", beauty: "終南隱世道醫" },
  { id: "npc_54", src: "assets/npc_54.jpg", hairstyle: "偏椎髻", group: "邪魅、陰柔與複雜氣質", temperament: "城府深沉、笑裡藏刀", beauty: "陰鷙朝堂權臣" },
  { id: "npc_55", src: "assets/npc_55.jpg", hairstyle: "平髻", group: "溫潤與書卷氣", temperament: "風度翩翩、從容不迫", beauty: "江南巨賈當家" },
  { id: "npc_56", src: "assets/npc_56.jpg", hairstyle: "丸子束髮半散髮", group: "邪魅、陰柔與複雜氣質", temperament: "陰柔俊美、妖冶邪魅", beauty: "松竹絕色樂師" },
  { id: "npc_57", src: "assets/npc_57.jpg", hairstyle: "短髮長辮", group: "邪魅、陰柔與複雜氣質", temperament: "風流倜儻、玩世不恭", beauty: "黑市金算莊家" },
  { id: "npc_58", src: "assets/npc_58.jpg", hairstyle: "辮束髮", group: "剛毅與威武感", temperament: "器宇軒昂、雄姿英發", beauty: "江湖鏢局總頭" },
  { id: "npc_59", src: "assets/npc_59.jpg", hairstyle: "半披髮", group: "清冷與出塵系", temperament: "冷若冰霜、孤高自許", beauty: "落魄前朝王孫" },
  { id: "npc_60", src: "assets/npc_60.jpg", hairstyle: "腦後扁束髮", group: "剛毅與威武感", temperament: "川渟岳峙、沉穩內斂", beauty: "九州堪輿奇人" },
  { id: "npc_61", src: "assets/npc_61.jpg", hairstyle: "辮束髮", group: "剛毅與威武感", temperament: "器宇軒昂、雄姿英發", beauty: "朔漠胡商首領" },
  { id: "npc_62", src: "assets/npc_62.jpg", hairstyle: "披髮", group: "清冷與出塵系", temperament: "芝蘭玉樹、面如冠玉", beauty: "江南病弱美人" },
  { id: "npc_63", src: "assets/npc_63.jpg", hairstyle: "馬尾束髮", group: "剛毅與威武感", temperament: "不怒自威、殺伐果斷", beauty: "獨眼黑風悍匪" },
  { id: "npc_64", src: "assets/npc_64.jpg", hairstyle: "平髻", group: "清冷與出塵系", temperament: "仙風道骨、超凡脫俗", beauty: "古剎禁慾武僧" },
  { id: "npc_65", src: "assets/npc_65.jpg", hairstyle: "幞頭", group: "邪魅、陰柔與複雜氣質", temperament: "城府深沉、笑裡藏刀", beauty: "精明老練掌櫃" },
  { id: "npc_66", src: "assets/npc_66.jpg", hairstyle: "披髮", group: "清冷與出塵系", temperament: "玉樹臨風、長身玉立", beauty: "蒙眼撫琴樂師" },
  { id: "npc_67", src: "assets/npc_67.jpg", hairstyle: "短髮長辮", group: "邪魅、陰柔與複雜氣質", temperament: "陰柔俊美、妖冶邪魅", beauty: "苗疆銀飾毒醫" },
  { id: "npc_68", src: "assets/npc_68.jpg", hairstyle: "偏椎髻", group: "邪魅、陰柔與複雜氣質", temperament: "風流倜儻、玩世不恭", beauty: "紅扇風流媒官" },
  { id: "npc_69", src: "assets/npc_69.jpg", hairstyle: "幞頭", group: "剛毅與威武感", temperament: "不怒自威、殺伐果斷", beauty: "緋袍鐵面判官" },
  { id: "npc_70", src: "assets/npc_70.jpg", hairstyle: "腦後扁束髮", group: "剛毅與威武感", temperament: "劍眉星眸、虎背熊腰", beauty: "玄鐵鍛造宗師" },
  { id: "npc_71", src: "assets/npc_71.jpg", hairstyle: "丸子束髮半散髮", group: "溫潤與書卷氣", temperament: "風度翩翩、從容不迫", beauty: "落拓山水畫師" },
  { id: "npc_72", src: "assets/npc_72.jpg", hairstyle: "束髮", group: "邪魅、陰柔與複雜氣質", temperament: "斯文敗類、衣冠禽獸", beauty: "錦衣暗探統領" },
  { id: "npc_73", src: "assets/npc_73.jpg", hairstyle: "平髻", group: "溫潤與書卷氣", temperament: "相貌堂堂、一表人才", beauty: "豪爽酒樓東家" },
  { id: "npc_74", src: "assets/npc_74.jpg", hairstyle: "半披髮", group: "剛毅與威武感", temperament: "川渟岳峙、沉穩內斂", beauty: "丐幫隱世宗師" },
  { id: "npc_75", src: "assets/npc_75.jpg", hairstyle: "束髮", group: "邪魅、陰柔與複雜氣質", temperament: "風流倜儻、玩世不恭", beauty: "京華驕矜王孫" },
  { id: "npc_76", src: "assets/npc_76.jpg", hairstyle: "幞頭", group: "溫潤與書卷氣", temperament: "溫文爾雅、儒雅大方", beauty: "當朝銀鬚老相" },
  { id: "npc_77", src: "assets/npc_77.jpg", hairstyle: "馬尾束髮", group: "剛毅與威武感", temperament: "器宇軒昂、雄姿英發", beauty: "長街桀驁混混" },
  { id: "npc_78", src: "assets/npc_78.jpg", hairstyle: "平髻", group: "邪魅、陰柔與複雜氣質", temperament: "城府深沉、笑裡藏刀", beauty: "牙行精明經紀" },
  { id: "npc_79", src: "assets/npc_79.jpg", hairstyle: "偏椎髻", group: "溫潤與書卷氣", temperament: "相貌堂堂、一表人才", beauty: "山野機靈貨郎" },
  { id: "npc_80", src: "assets/npc_80.jpg", hairstyle: "半束垂髮", group: "邪魅、陰柔與複雜氣質", temperament: "斯文敗類、衣冠禽獸", beauty: "豪賭坊大莊家" },
  { id: "npc_81", src: "assets/npc_81.jpg", hairstyle: "辮束髮", group: "剛毅與威武感", temperament: "不怒自威、殺伐果斷", beauty: "蒼山鐵血首領" },
  { id: "npc_82", src: "assets/npc_82.jpg", hairstyle: "丸子束髮半散髮", group: "溫潤與書卷氣", temperament: "風度翩翩、從容不迫", beauty: "南海海舶少東" },
  { id: "npc_83", src: "assets/npc_83.jpg", hairstyle: "短髮長辮", group: "邪魅、陰柔與複雜氣質", temperament: "風流倜儻、玩世不恭", beauty: "京華風月媒官" },
  { id: "npc_84", src: "assets/npc_84.jpg", hairstyle: "馬尾束髮", group: "清冷與出塵系", temperament: "冷若冰霜、孤高自許", beauty: "黑風夜刃暗探" },
  { id: "npc_85", src: "assets/npc_85.jpg", hairstyle: "披髮", group: "邪魅、陰柔與複雜氣質", temperament: "陰柔俊美、妖冶邪魅", beauty: "秦淮名伶花旦" },
  { id: "npc_86", src: "assets/npc_86.jpg", hairstyle: "幞頭", group: "清冷與出塵系", temperament: "冷若冰霜、孤高自許", beauty: "鐵面清流御史" },
  { id: "npc_87", src: "assets/npc_87.jpg", hairstyle: "半束垂髮", group: "溫潤與書卷氣", temperament: "芝蘭玉樹、面如冠玉", beauty: "翰林青年修撰" },
  { id: "npc_88", src: "assets/npc_88.jpg", hairstyle: "束髮", group: "溫潤與書卷氣", temperament: "風度翩翩、從容不迫", beauty: "禮部風雅侍郎" },
  { id: "npc_89", src: "assets/npc_89.jpg", hairstyle: "辮束髮", group: "剛毅與威武感", temperament: "不怒自威、殺伐果斷", beauty: "刑部鐵面郎中" },
  { id: "npc_90", src: "assets/npc_90.jpg", hairstyle: "平髻", group: "邪魅、陰柔與複雜氣質", temperament: "城府深沉、笑裡藏刀", beauty: "戶部笑面權臣" },
  { id: "npc_91", src: "assets/npc_91.jpg", hairstyle: "馬尾束髮", group: "剛毅與威武感", temperament: "器宇軒昂、雄姿英發", beauty: "樞密院英武副使" },
  { id: "npc_92", src: "assets/npc_92.jpg", hairstyle: "平髻", group: "溫潤與書卷氣", temperament: "風度翩翩、從容不迫", beauty: "九州商會大掌櫃" },
  { id: "npc_93", src: "assets/npc_93.jpg", hairstyle: "後髻清冷風", group: "清冷與出塵系", temperament: "仙風道骨、超凡脫俗", beauty: "書院銀鬢大山長" },
  { id: "npc_94", src: "assets/npc_94.jpg", hairstyle: "辮束髮", group: "剛毅與威武感", temperament: "不怒自威、殺伐果斷", beauty: "邊鎮玄甲驃騎將" },
  { id: "npc_95", src: "assets/npc_95.jpg", hairstyle: "半束垂髮", group: "清冷與出塵系", temperament: "仙風道骨、超凡脫俗", beauty: "藥王谷出塵醫聖" },
  { id: "npc_96", src: "assets/npc_96.jpg", hairstyle: "披髮", group: "溫潤與書卷氣", temperament: "芝蘭玉樹、面如冠玉", beauty: "金陵書畫鑑藏雅士" },
  { id: "npc_97", src: "assets/npc_97.jpg", hairstyle: "短髮長辮", group: "剛毅與威武感", temperament: "器宇軒昂、雄姿英發", beauty: "塞外馬場鹽商東家" },
  { id: "npc_98", src: "assets/npc_98.jpg", hairstyle: "束髮", group: "溫潤與書卷氣", temperament: "相貌堂堂、一表人才", beauty: "江南酒肆御廚俊才" },
  { id: "npc_99", src: "assets/npc_99.jpg", hairstyle: "束髮", group: "剛毅與威武感", temperament: "川渟岳峙、沉穩內斂", beauty: "銀鬢老練典當東家" },
  { id: "npc_100", src: "assets/npc_100.jpg", hairstyle: "披髮", group: "溫潤與書卷氣", temperament: "芝蘭玉樹、面如冠玉", beauty: "丁香雅韻調香名士" },
  { id: "npc_101", src: "assets/npc_101.jpg", hairstyle: "短髮長辮", group: "剛毅與威武感", temperament: "劍眉星眸、虎背熊腰", beauty: "滄桑疤面江湖刀客" },
  { id: "npc_102", src: "assets/npc_102.jpg", hairstyle: "馬尾束髮", group: "清冷與出塵系", temperament: "冷若冰霜、孤高自許", beauty: "玄衣銀紋暗衛統領" },
  { id: "npc_103", src: "assets/npc_103.jpg", hairstyle: "束髮", group: "溫潤與書卷氣", temperament: "溫文爾雅、儒雅大方", beauty: "黛青錦袍御史清流" },
  { id: "npc_104", src: "assets/npc_104.jpg", hairstyle: "半披髮", group: "剛毅與威武感", temperament: "不怒自威、殺伐果斷", beauty: "玄裘銅甲山寨梟雄" },
  { id: "npc_105", src: "assets/npc_105.jpg", hairstyle: "半束垂髮", group: "清冷與出塵系", temperament: "仙風道骨、超凡脫俗", beauty: "天青竹影濟世藥仙" }
];

const NPC_PORTRAIT_MAP = Object.fromEntries(NPC_PORTRAIT_CATALOG.map(p => [p.id, p.src]));

// 16 Occupations covering Nobility/Officials + all 4 newly requested ancient livelihood categories
const OCCUPATION_CATALOG = {
  // Noble & Official Core
  occ_noble: { id: "occ_noble", name: "世家公子", category: "世家朝堂", desc: "門閥望族子弟，可結交聯姻、共赴雅宴與互助門庭。" },
  occ_official: { id: "occ_official", name: "朝廷官員", category: "世家朝堂", desc: "身居朝堂或郡縣衙門，掌政令舉薦與朝堂彈劾。" },
  occ_general: { id: "occ_general", name: "軍中武將", category: "世家朝堂", desc: "領兵駐守邊關與郡縣，擅長平叛剿匪與武藝切磋。" },
  // 1. Trade & Supplies
  occ_peddler: { id: "occ_peddler", name: "貨郎／雜貨鋪老闆", category: "交易與物資", desc: "販售平價日常消耗品、低階禮品與基礎藥材，前期提升好感與心情極佳。" },
  occ_pawnbroker: { id: "occ_pawnbroker", name: "當鋪掌櫃", category: "交易與物資", desc: "可典當家產換現救急，亦能低價淘購落魄世家流出的珍稀古玩或秘籍。" },
  occ_broker: { id: "occ_broker", name: "牙人／牙行掌櫃", category: "交易與物資", desc: "負責買賣僕役、男侍、護院與田產商鋪仲介，直接擴充家族人手與產業。" },
  occ_graincloth: { id: "occ_graincloth", name: "米糧行／布莊掌櫃", category: "交易與物資", desc: "受天災戰亂影響物價劇烈波動，可打聽內幕並低買高賣囤積居奇。" },
  // 2. Intelligence & Social
  occ_storyteller: { id: "occ_storyteller", name: "酒樓小二／茶館說書人", category: "情報與社交", desc: "市井八卦集散地，花少銀即可打探朝廷動向、他族秘辛或血仇奇遇線索。" },
  occ_matchmaker: { id: "occ_matchmaker", name: "媒官／男媒人", category: "情報與社交", desc: "專職牽線搭橋，提供各門第適婚名流名單，並大幅減免提親門檻與聘禮。" },
  occ_beggar: { id: "occ_beggar", name: "乞丐／流浪漢", category: "情報與社交", desc: "施捨碎銀或糧草後常得意外情報、藏寶圖碎片，甚至觸發隱世高人傳功奇遇。" },
  // 3. Medical & Divination
  occ_healer: { id: "occ_healer", name: "坐堂郎中／遊方道士", category: "醫療與命理", desc: "醫治疑難傷病、延年益壽，並販售提升受孕機率與安胎補氣之秘方丹藥。" },
  occ_diviner: { id: "occ_diviner", name: "算命先生／風水師", category: "醫療與命理", desc: "為新生兒批命開竅、測算家族運勢，或勘察祖墳宅邸風水永久增加氣運。" },
  // 4. Entertainment & Risk
  occ_gambler: { id: "occ_gambler", name: "賭坊莊家", category: "娛樂與風險", desc: "提供押大小博弈以小博大，但須警惕心志不堅染上賭癮、耗損清譽與家財。" },
  occ_courtesan: { id: "occ_courtesan", name: "青樓花魁／樂師", category: "娛樂與風險", desc: "松竹館絕色清倌與樂師，可聽曲宴飲結交權貴，好感達標更可為其贖身迎入府中。" },
  occ_thug: { id: "occ_thug", name: "地痞無賴／山賊眼線", category: "娛樂與風險", desc: "常於街頭挑釁勒索，考驗武藝、智謀與處事手腕，亦可收買反查黑風寨線索。" },
  occ_bandit: { id: "occ_bandit", name: "山賊／黑風悍匪", category: "娛樂與風險", desc: "盤踞險關山林的亂匪頭目與軍師，與徐氏滅門血案牽扯極深。" }
};

// Specialized abilities rolled randomly for both protagonist and all NPCs
const TALENT_SKILLS = {
  "文章錦繡": { desc: "文才修習 +22%，科舉應試勝算 +6%", stats: { lit: 6 } },
  "劍術通玄": { desc: "武藝修習 +22%，平叛與決鬥戰力 +7", stats: { mar: 6 } },
  "算無遺策": { desc: "商才修習 +22%，商鋪與農莊收益 +15%", stats: { com: 6 } },
  "杏林妙手": { desc: "擅長醫理，每月自然恢復健康 +3，安胎調養效果倍增", stats: { lit: 3, sch: 3 } },
  "絲竹雅音": { desc: "藝才修習 +22%，雅宴與結交談心好感 +20%", stats: { art: 6 } },
  "縱橫捭闔": { desc: "計謀修習 +22%，朝堂策論交鋒戰力 +7", stats: { sch: 6 } },
  "丹青妙筆": { desc: "筆下山水傳神，魅力 +6，外出結交極易獲名流賞識", stats: { art: 4, cha: 5 } },
  "御馬善射": { desc: "跨郡行旅耗時減半，領兵作戰與私兵齊射更強", stats: { mar: 4, luc: 3 } },
  "察言觀色": { desc: "外交走訪、暗探查案與公署理政效率提升，交際好感增幅 +15%", stats: { sch: 4, cha: 4 } },
  "治田能手": { desc: "擅理農桑水利，農莊招佃加速、佃租與糧產 +22%", stats: { com: 5 } },
  "權謀機變": { desc: "辦理衙門差事冒險勝算 +8%，政績進境 +15%", stats: { sch: 5, lit: 3 } },
  "溫香調理": { desc: "精於薰香與暖閣調情，歡好默契 +20%，後宅和睦度更穩", stats: { cha: 5, art: 3 } }
};

const INNATE_GIFTS = {
  "文魁轉世": { desc: "天生文星入命，文才進境 +25%，科舉勝算 +8%", effect: { litGrow: 0.25, examBonus: 8 } },
  "武聖轉世": { desc: "筋骨奇佳，武藝進境 +25%，沙場戰力 +7", effect: { marGrow: 0.25, combatBonus: 12 } },
  "商聖轉世": { desc: "生具貨殖奇才，商鋪與行市獲利 +15%", effect: { comGrow: 0.25, profitBonus: 0.15 } },
  "琴仙轉世": { desc: "風雅絕塵，藝才進境 +25%，宴席與雅集好感 +20%", effect: { artGrow: 0.25, socialBonus: 0.2 } },
  "神機妙算": { desc: "智計過人，暗探查案、商道籌算與策論交鋒優勢顯著", effect: { schGrow: 0.25, clueBonus: 0.2 } },
  "奇骨貫頂": { desc: "天生官相，仕途晉升政績加快 20%", effect: { meritBonus: 0.2 } },
  "貴人之相": { desc: "氣度華貴，每月家族聲望自然增長 +3", effect: { repBonus: 3 } },
  "體有異香": { desc: "肌膚自帶清幽暗香，魅力 +6，極易引動他人愛慕", effect: { chaBonus: 6, romanceBonus: 0.2 } },
  "聲如鶯啼": { desc: "語聲清越婉轉，歡好與談心時好感倍增", effect: { romanceBonus: 0.25 } },
  "巧舌如簧": { desc: "擅辭令辯駁，朝堂策論與世家說項勝算 +10%", effect: { debateBonus: 10 } },
  "多子福澤": { desc: "體質溫潤易孕，作為被內射方時懷孕率額外 +5% 且安胎更穩", effect: { pregBonus: 0.05 } },
  "龜年鶴壽": { desc: "氣血綿長，壽元上限額外增加 15 年", effect: { lifespanBonus: 15 } },
  "吉星高照": { desc: "逢凶化吉，幸運 +8，各項機率檢定更易如願", effect: { lucBonus: 8 } },
  "玉樹臨風": { desc: "丰神俊朗，魅力 +8，結交世家名士事半功倍", effect: { chaBonus: 8 } }
};

const INNATE_FLAWS = {
  "體弱多病": { desc: "幼年受寒體質偏弱，初始健康較低，每月健康恢復 -2，然清瘦惹人憐愛", healthPenalty: 14 },
  "匪傷舊疾": { desc: "戰禍逃難留下刀箭舊傷，開局帶有傷病且每月體力恢復略減", injuryStart: 18 },
  "不善言辭": { desc: "性情木訥寡言，初識登門拜訪好感略減 2 點，熟識後誠摯動人", socialPenalty: 2 },
  "揮金如土": { desc: "仍留昔日世家奢靡習慣，每月府邸用度增加 15%，社交魅力略升", upkeepMult: 0.15 },
  "生性多疑": { desc: "歷經變故難以輕信他人，計謀 +5，但初識階段好感增長稍慢", schBonus: 5, socialPenalty: 1 },
  "命犯桃花": { desc: "極易捲入紅塵糾葛與後宅醋海風波，主動來信與私會邀約大增", dramaMult: 0.35 },
  "天生反骨": { desc: "桀驁不馴，易遭朝堂清流忌憚，然戰力與膽識額外提升", combatBonus: 8, wantedStart: 10 },
  "愛財如命": { desc: "對黃白之物分毫必較，清譽微降，然商道獲利額外 +10%", profitBonus: 0.10 },
  "痴心偏執": { desc: "獨佔欲偏強，易因多情引動醋意，對深愛之人情意更為熾烈", dramaMult: 0.25 },
  "畏寒心悸": { desc: "冬日氣血易滯，寒冬月份健康與心情微降，亟需暖閣湯池調養", winterPenalty: 4 },
  "氣血偏寒": { desc: "脈象偏涼，作為受孕方時孕期胎象需勤服安胎藥靜養", fetalFragile: true },
  "剛烈易怒": { desc: "性如烈火易與同僚起爭執，武藝進境 +10%，心情波動較大", marGrow: 0.10 },
  "貪戀美色": { desc: "流連風月場所心情大增，也易生爭風吃醋之事", moodBonus: 4 }
};

const TRAIT_CATALOG = Object.assign({}, TALENT_SKILLS, INNATE_GIFTS, INNATE_FLAWS, {
  "忍辱負重": { desc: "歷經滅門之痛而心志堅毅，逆境中查案與修習更專注" },
  "春風得意": { desc: "近期喜事臨門，心情持續回升", temp: true },
  "痛心入骨": { desc: "痛失摯愛或親族，心境沉重", temp: true }
});

const CG_BANNERS = {
  mansion: "assets/cg_ruined_mansion.jpg",
  mansion_courtyard: "assets/cg_mansion_courtyard.jpg",
  mansion_fortress: "assets/cg_mansion_fortress.jpg",
  mansion_palace: "assets/cg_mansion_palace.jpg",
  court: "assets/cg_imperial_court.jpg",
  chamber: "assets/cg_warm_chamber.jpg",
  war: "assets/cg_war_bandit.jpg",
  market: "assets/cg_market_night.jpg",
  spring: "assets/cg_hot_spring.jpg",
  ancestral: "assets/cg_ancestral_hall.jpg",
  study: "assets/cg_study_library.jpg",
  chaos: "assets/cg_chaotic_road.jpg",
  official_county: "assets/cg_official_county.jpg",
  official_prefect: "assets/cg_official_prefect.jpg",
  official_chancellor: "assets/cg_official_chancellor.jpg",
  other_official: "assets/cg_other_official_study.jpg",
  corrupt_banquet: "assets/cg_corrupt_official_banquet.jpg",
  clan_summit: "assets/cg_clan_summit.jpg",
  tax_street: "assets/cg_chaotic_tax_street.jpg",
  edict_gate: "assets/cg_imperial_edict_gate.jpg",
  farm_harvest: "assets/cg_farm_harvest.jpg",
  garden_banquet: "assets/cg_garden_banquet.jpg",
  ancestral_tomb: "assets/cg_ancestral_tomb.jpg",
  canal_caravan: "assets/cg_canal_caravan.jpg",
  academy_courtyard: "assets/cg_academy_courtyard.jpg",
  hunting_ground: "assets/cg_hunting_ground.jpg",
  teahouse_salon: "assets/cg_teahouse_salon.jpg",
  fief_stronghold: "assets/cg_fief_stronghold.jpg",
  jingbao_press: "assets/cg_jingbao_press.jpg",
  opera_playhouse: "assets/cg_opera_playhouse.jpg",
  steamer_wharf: "assets/cg_steamer_wharf.jpg",
  exam_hall: "assets/cg_exam_hall.jpg",
  apothecary_hall: "assets/cg_apothecary_hall.jpg",
  festival_lantern: "assets/cg_festival_lantern.jpg",
  wedding_banquet: "assets/cg_wedding_banquet.jpg",
  sworn_oath: "assets/cg_sworn_oath.jpg",
  fullmoon_feast: "assets/cg_fullmoon_feast.jpg",
  captive_chamber: "assets/cg_captive_chamber.jpg",
  secret_pavilion: "assets/cg_secret_pavilion.jpg",
  night_raid: "assets/cg_night_raid.jpg",
  np_chamber: "assets/cg_np_silk_chamber.jpg"
};

// Chaotic-era clan household stances switchable once per month
const CLAN_STANCES = [
  { id: "stance_open", name: "門庭若市 · 廣結風流", desc: "廣交九州名流與商賈，拜訪、雅約與歡好情意增幅 +10%，紅塵交遊暢行無阻。" },
  { id: "stance_martial", name: "塢堡戒嚴 · 枕戈待旦", desc: "亂世閉堡巡防，流寇夜劫機率減半，戰陣與遇劫突圍勝算 +8%、月增私兵士氣 +4（心情微降 -2）。" },
  { id: "stance_strict", name: "嚴明家法 · 清流守禮", desc: "整肅門風家規，每月額外增清譽 +3、後宅和睦 +4，科舉勝算 +6%，減輕族中風波損耗。" }
];

const PREFECTURES = [
  {
    id: "pref_capital", name: "洛京", subtitle: "五季殘都 · 中原更迭",
    counties: ["洛陽左廂", "洛陽右廂", "朱雀坊", "西市", "國子監"],
    x: 455, y: 185, status: "朝廷治下", rebelPower: 0, banditLevel: 1,
    specialty: "玉器", landmark: "太學文廟", agri: 74, comm: 94, sec: 84,
    neighbors: ["pref_sanchuan", "pref_taiyuan", "pref_chenliu"],
    desc: "五季亂世中原殘都，數十年數易其主，六部衙門與各方節度使駐京探馬雲集，權謀殺機四伏。"
  },
  {
    id: "pref_nanjun", name: "南郡", subtitle: "荊南要衝 · 諸藩必爭",
    counties: ["江陵", "襄樊", "宜城", "臨沮", "夷陵", "華容"],
    x: 450, y: 315, status: "匪患肆虐", rebelPower: 42, banditLevel: 4,
    specialty: "茶葉", landmark: "武侯遺祠", agri: 74, comm: 68, sec: 40,
    neighbors: ["pref_sanchuan", "pref_shu", "pref_changsha", "pref_danyang"],
    desc: "夾在南北強藩之間的荊襄咽喉，亂軍過境、流民成群，黑風寨流寇與潰兵頻頻劫掠商道。"
  },
  {
    id: "pref_sanchuan", name: "三川郡", subtitle: "汴洛腹地 · 梁晉古戰場",
    counties: ["汴州", "滎陽", "原武", "陽武", "新鄭", "宜陽"],
    x: 445, y: 245, status: "朝廷治下", rebelPower: 22, banditLevel: 2,
    specialty: "精鐵", landmark: "老君山", agri: 78, comm: 76, sec: 66,
    neighbors: ["pref_capital", "pref_chenliu", "pref_nanjun", "pref_taiyuan"],
    desc: "汴洛爭鋒的兵家必爭之地，節度使藩鎮林立、大軍常年對峙，乃武將以軍功封侯拜將之所。"
  },
  {
    id: "pref_chenliu", name: "陳留郡", subtitle: "衣冠舊族 · 塢堡名邦",
    counties: ["長垣", "濟陽", "成武", "襄邑", "寧陵", "封丘"],
    x: 545, y: 240, status: "朝廷治下", rebelPower: 18, banditLevel: 2,
    specialty: "古籍", landmark: "陳留書院", agri: 82, comm: 80, sec: 74,
    neighbors: ["pref_capital", "pref_sanchuan", "pref_guangling", "pref_danyang"],
    desc: "自永嘉亂世延續至今的百年清流門閥聚居地，各家皆築塢堡私兵以護典籍文脈。"
  },
  {
    id: "pref_danyang", name: "丹陽郡", subtitle: "衣冠南渡 · 江南文藩",
    counties: ["秣陵", "建康", "江寧", "江乘", "溧陽", "永世"],
    x: 635, y: 310, status: "朝廷治下", rebelPower: 10, banditLevel: 1,
    specialty: "絲綢", landmark: "秦淮畫舫", agri: 84, comm: 92, sec: 84,
    neighbors: ["pref_chenliu", "pref_guangling", "pref_kuaiji", "pref_nanjun", "pref_changsha"],
    desc: "衣冠南渡後的偏安金粉都會，北地士族避禍匯聚於此，秦淮畫舫與松竹館夜夜笙歌。"
  },
  {
    id: "pref_guangling", name: "廣陵郡", subtitle: "淮南鹽藩 · 漕運鉅富",
    counties: ["江都", "平安", "射陽", "海陵"],
    x: 690, y: 255, status: "朝廷治下", rebelPower: 14, banditLevel: 2,
    specialty: "官鹽", landmark: "瘦西湖", agri: 76, comm: 95, sec: 78,
    neighbors: ["pref_chenliu", "pref_danyang", "pref_kuaiji"],
    desc: "淮南強藩控制下的南北漕運樞紐，鹽鐵錢莊遍布長街，南北商隊與細作絡繹不絕。"
  },
  {
    id: "pref_kuaiji", name: "會稽郡", subtitle: "吳越清嘉 · 醫文避世",
    counties: ["山陰", "曲阿", "松江", "餘暨"],
    x: 720, y: 355, status: "朝廷治下", rebelPower: 14, banditLevel: 2,
    specialty: "名酒", landmark: "西湖雷峰塔", agri: 80, comm: 86, sec: 82,
    neighbors: ["pref_danyang", "pref_guangling", "pref_changsha", "pref_nanhai"],
    desc: "吳越偏安之地，蘭亭曲水、保境安民，眾多避禍南渡的名醫與隱士高人隱居於此。"
  },
  {
    id: "pref_changsha", name: "長沙郡", subtitle: "瀟湘楚藩 · 匪巢隱伏",
    counties: ["湘縣", "零陵", "益陽", "衡山", "廬陵", "桂陽"],
    x: 540, y: 380, status: "叛軍割據", rebelPower: 68, banditLevel: 5,
    specialty: "藥材", landmark: "岳麓書院", agri: 72, comm: 66, sec: 34,
    neighbors: ["pref_nanjun", "pref_danyang", "pref_kuaiji", "pref_nanhai", "pref_yizhou"],
    desc: "湘楚割據之地，藩鎮濫鑄鉛鐵劣錢民不聊生，深山更藏匿當年血洗世家車隊的黑風匪首。"
  },
  {
    id: "pref_taiyuan", name: "太原郡", subtitle: "河東晉鎮 · 胡漢鐵騎",
    counties: ["晉陽", "大陵", "九原", "石城", "陽曲", "盂縣"],
    x: 425, y: 115, status: "匪患肆虐", rebelPower: 55, banditLevel: 4,
    specialty: "精鐵", landmark: "蒙山大佛", agri: 62, comm: 64, sec: 55,
    neighbors: ["pref_capital", "pref_sanchuan"],
    desc: "五代河東雄藩與北疆胡漢雜居重鎮，沙陀鐵騎與玄甲精兵橫行朔漠，崇尚武力與軍功。"
  },
  {
    id: "pref_shu", name: "蜀郡", subtitle: "天府蜀藩 · 群山割據",
    counties: ["成都", "邛崍", "郫縣", "什邡", "綿竹", "新都"],
    x: 270, y: 315, status: "朝廷治下", rebelPower: 22, banditLevel: 2,
    specialty: "絲綢", landmark: "錦官武侯祠", agri: 90, comm: 82, sec: 76,
    neighbors: ["pref_nanjun", "pref_yizhou", "pref_yunnan"],
    desc: "四塞險固的天府之國，中原板蕩而蜀中獨安，錦繡織造與茶馬互市冠絕西南。"
  },
  {
    id: "pref_yizhou", name: "益州郡", subtitle: "西南強部 · 奇藥瘴林",
    counties: ["滇池", "連然", "谷昌", "南安", "勝休"],
    x: 295, y: 415, status: "叛軍割據", rebelPower: 62, banditLevel: 4,
    specialty: "藥材", landmark: "五華樓", agri: 66, comm: 60, sec: 38,
    neighbors: ["pref_shu", "pref_yunnan", "pref_changsha", "pref_nanhai"],
    desc: "十六國以降西南豪酋與流亡漢民雜居之地，奇藥秘毒與割據武裝暗中角力。"
  },
  {
    id: "pref_nanhai", name: "南海郡", subtitle: "嶺南漢藩 · 海舶珠玉",
    counties: ["番禺", "四會", "陽山", "龍川", "揭嶺", "羅陽"],
    x: 590, y: 460, status: "朝廷治下", rebelPower: 20, banditLevel: 2,
    specialty: "玉器", landmark: "南海天后宮", agri: 74, comm: 90, sec: 74,
    neighbors: ["pref_changsha", "pref_kuaiji", "pref_yizhou"],
    desc: "嶺南割據海藩，番舶胡商雲集、明珠異香堆積如山，偏隅海貿利厚無雙。"
  },
  {
    id: "pref_yunnan", name: "雲南郡", subtitle: "蒼山南詔 · 邊陲異邦",
    counties: ["葉榆", "永寧", "遂久", "雲平", "弄棟"],
    x: 175, y: 445, status: "叛軍割據", rebelPower: 75, banditLevel: 5,
    specialty: "玉器", landmark: "洱海風月閣", agri: 60, comm: 55, sec: 32,
    neighbors: ["pref_shu", "pref_yizhou"],
    desc: "山高皇帝遠的西南邊陲異邦勢力，流寇與割據部族盤踞，唯有強軍方能平定。"
  }
];

const RIVAL_CLANS = [
  { id: "clan_crown", name: "洛京殘淵宗室", tier: "衰微皇族", prefId: "pref_capital", relation: 0, power: 100, specialty: "皇權禁軍" },
  { id: "clan_danyang", name: "丹陽南渡鍾氏", tier: "衣冠名門", prefId: "pref_danyang", relation: 0, power: 88, specialty: "清流禮學" },
  { id: "clan_chenliu", name: "陳留塢堡袁氏", tier: "四世閥閱", prefId: "pref_chenliu", relation: 0, power: 92, specialty: "塢堡部曲" },
  { id: "clan_kuaiji", name: "會稽吳越神裡氏", tier: "百年名門", prefId: "pref_kuaiji", relation: 0, power: 85, specialty: "醫文保境" },
  { id: "clan_guangling", name: "廣陵淮南李氏", tier: "鹽鐵商閥", prefId: "pref_guangling", relation: 0, power: 86, specialty: "漕運錢莊" },
  { id: "clan_taiyuan", name: "太原河東鎮北門", tier: "藩鎮強軍", prefId: "pref_taiyuan", relation: 0, power: 88, specialty: "胡漢鐵騎" },
  { id: "clan_sanchuan", name: "三川汴梁將門", tier: "節度武閥", prefId: "pref_sanchuan", relation: 0, power: 76, specialty: "平叛軍功" },
  { id: "clan_shu", name: "蜀郡天府青衣門", tier: "巴蜀望族", prefId: "pref_shu", relation: 0, power: 72, specialty: "藏書工巧" },
  { id: "clan_nanjun", name: "南郡荊襄舊門", tier: "地方塢堡", prefId: "pref_nanjun", relation: 0, power: 62, specialty: "江漢茶商" },
  { id: "clan_changsha", name: "長沙楚藩雅門", tier: "藩鎮名流", prefId: "pref_changsha", relation: 0, power: 66, specialty: "情報雅集" },
  { id: "clan_yizhou", name: "益州山林清脈", tier: "寒門隱士", prefId: "pref_yizhou", relation: 0, power: 54, specialty: "奇藥音律" },
  { id: "clan_nanhai", name: "南海舶商醫門", tier: "嶺南鉅富", prefId: "pref_nanhai", relation: 0, power: 68, specialty: "海貿藥膳" },
  { id: "clan_market", name: "九州坊市行會", tier: "市井百業", prefId: "pref_danyang", relation: 0, power: 74, specialty: "商賈百工" },
  { id: "clan_blackmarket", name: "鬼市玄梟暗堂", tier: "江湖暗勢", prefId: "pref_nanjun", relation: -5, power: 78, specialty: "黑市私鹽" },
  { id: "clan_bandit", name: "黑風寨與亂鎮匪軍", tier: "血仇亂匪", prefId: "pref_changsha", relation: -90, power: 82, specialty: "劫掠割據" }
];

const NPC_ORIGINS = [
  { id: "npc_ori_1", name: "劫後遺孤 · 祖祠密匣遺印", tier: "亂世遺孤", desc: "家族遭匪截殺那夜懷揣半枚家主玄玉印逃出生天，矢志重興門庭。" },
  { id: "npc_ori_2", name: "劫後遺孤 · 忠僕捨命護孤", tier: "亂世遺孤", desc: "亂匪圍剿車隊時得府中老僕血戰護送突圍，隨身留有殘缺田契。" },
  { id: "npc_ori_3", name: "劫後遺孤 · 染血密信殘頁", tier: "亂世遺孤", desc: "自滅門廢墟中拾得半封染血密信，暗中追查朝堂勾結山匪之真兇。" },
  { id: "npc_ori_4", name: "劫後遺孤 · 邊軍故人搭救", tier: "亂世遺孤", desc: "逃難重傷倒臥官道之際被路過邊軍救起，從此亦文亦武。" },
  { id: "npc_ori_5", name: "劫後遺孤 · 書院山長暗庇", tier: "亂世遺孤", desc: "家難後藏身名門書院抄書度日，練就一手驚艷郡城的文章字畫。" },
  { id: "npc_ori_6", name: "劫後遺孤 · 傾城孤雪公子", tier: "亂世遺孤", desc: "家道中落卻生得眉目如畫、氣韻脫俗，令各地望族爭相結交。" },
  { id: "npc_ori_7", name: "劫後遺孤 · 枯井藏身餘生", tier: "亂世遺孤", desc: "火光沖天之夜蜷縮荒村枯井倖存，養成極深城府與隱忍心志。" },
  { id: "npc_ori_8", name: "劫後遺孤 · 典玉籌銀度日", tier: "亂世遺孤", desc: "典當先父遺留羊脂玉珮籌銀經商，立誓他日十倍贖回祖產。" },
  { id: "npc_ori_9", name: "劫後遺孤 · 杏林醫館養傷", tier: "亂世遺孤", desc: "逃亡身中匪箭被游方名醫救回，養傷數月習得安胎與岐黃之術。" },
  { id: "npc_ori_10", name: "劫後遺孤 · 流亡商隊記帳", tier: "亂世遺孤", desc: "化名隨南北商隊記帳熬過兩年寒冬，遍識九州行市與三教九流。" },
  { id: "npc_ori_11", name: "劫後遺孤 · 寒山古寺暫棲", tier: "亂世遺孤", desc: "戰禍後於古寺抄經練劍避禍，養出清冷出塵之氣度。" },
  { id: "npc_ori_12", name: "劫後遺孤 · 松竹館中聽風", tier: "亂世遺孤", desc: "流離失所時憑絕妙琴藝在松竹館謀生，暗中聽盡權貴秘聞。" },
  { id: "npc_ori_13", name: "劫後遺孤 · 殘劍埋骨立誓", tier: "亂世遺孤", desc: "親手掩埋雙親遺骸並佩染血殘劍行走亂世，見匪必誅。" },
  { id: "npc_ori_14", name: "劫後遺孤 · 赤手空拳起家", tier: "亂世遺孤", desc: "行囊被亂匪洗劫一空，全憑自身機變於亂世中掙出一片天地。" },
  { id: "npc_ori_15", name: "劫後遺孤 · 祖宅典押欠契", tier: "亂世遺孤", desc: "遭惡霸偽造借據霸占祖田，為贖回祖產日夜籌謀。" },
  { id: "npc_ori_16", name: "劫後遺孤 · 匪刀遺傷未癒", tier: "亂世遺孤", desc: "背負替親人擋刀留下的長疤，外冷內軟，格外渴望真誠歸宿。" },
  { id: "npc_ori_17", name: "劫後遺孤 · 黑風餘孽盯梢", tier: "亂世遺孤", desc: "因知曉匪幫秘辛屢遭細作窺探，長年如履薄冰。" },
  { id: "npc_ori_18", name: "劫後遺孤 · 通敵誣名蒙塵", tier: "亂世遺孤", desc: "遭政敵反咬通敵滅門，一心考取功名或握兵權洗刷家族污名。" },
  { id: "npc_ori_19", name: "劫後遺孤 · 荒年寒冬孤影", tier: "亂世遺孤", desc: "大雪荒年獨自撐起破落小院，深諳世態炎涼。" },
  { id: "npc_ori_20", name: "劫後遺孤 · 權貴暗中掣肘", tier: "亂世遺孤", desc: "身處京城權貴視線之下步步為營，暗中等待翻盤良機。" },
  { id: "npc_ori_21", name: "百年門閥 · 嫡系宗子", tier: "名門貴冑", desc: "生於鐘鳴鼎食之家，自幼受名師教誨，舉止雍容。" },
  { id: "npc_ori_22", name: "天潢貴冑 · 宗室王孫", tier: "皇族宗親", desc: "流淌皇室血脈，自小熟悉朝堂禮制與宮廷權衡。" },
  { id: "npc_ori_23", name: "將門虎子 · 沙場少帥", tier: "軍功將門", desc: "世代鎮守邊關，少年披甲上陣，威名遠播軍中。" },
  { id: "npc_ori_24", name: "江南鉅富 · 商閥少東", tier: "鉅富商賈", desc: "掌管鹽茶漕運與錢莊票號，出手闊綽、精明通達。" },
  { id: "npc_ori_25", name: "市井百業 · 掌櫃奇人", tier: "市井百業", desc: "長於長街瓦肆茶樓當鋪間，洞悉世情冷暖與天下行市。" },
  { id: "npc_ori_26", name: "江湖暗影 · 綠林梟雄", tier: "江湖勢力", desc: "游走官匪與暗市之間，不拘禮法、快意恩仇。" }
];

const CLAN_TIERS = [
  { rank: 1, title: "沒落孤脈", repReq: 0, maxShops: 2, maxFarms: 1, maxRetainers: 2, perk: "祖宅殘垣初立，百廢待興" },
  { rank: 2, title: "寒門立戶", repReq: 60, maxShops: 4, maxFarms: 2, maxRetainers: 4, perk: "商鋪利潤 +5%，鄉試保舉無礙" },
  { rank: 3, title: "縣中大戶", repReq: 170, maxShops: 6, maxFarms: 3, maxRetainers: 6, perk: "可辦季度宴席，佃農投奔加速" },
  { rank: 4, title: "一郡望族", repReq: 380, maxShops: 9, maxFarms: 4, maxRetainers: 9, perk: "商鋪利潤 +10%，可組建家族私兵" },
  { rank: 5, title: "江南名門", repReq: 750, maxShops: 12, maxFarms: 6, maxRetainers: 12, perk: "聯姻門檻降低，朝堂聲望倍增" },
  { rank: 6, title: "朝堂清流", repReq: 1400, maxShops: 16, maxFarms: 8, maxRetainers: 16, perk: "官員舉薦與彈劾勝算 +12%" },
  { rank: 7, title: "柱國閥閱", repReq: 2400, maxShops: 20, maxFarms: 10, maxRetainers: 20, perk: "可獲封地爵位，歲入大幅增長" },
  { rank: 8, title: "四世封王", repReq: 4000, maxShops: 25, maxFarms: 12, maxRetainers: 25, perk: "門閥勢傾朝野，可議立儲君" },
  { rank: 9, title: "萬世帝族", repReq: 6500, maxShops: 30, maxFarms: 15, maxRetainers: 30, perk: "問鼎九五，開創千秋門閥盛世" }
];

// Four realistic ancient Chinese social strata governing NPC encounters, teahouse access, diplomacy, and status-gated events
const SOCIAL_STRATA = [
  {
    tier: 0, title: "布衣遺孤", badge: "市井平民",
    reqDesc: "開局白身，身無功名與田產商號",
    accessDesc: "僅能結交市井百業（貨郎、掌櫃、牙人、說書人、郎中、樂師、乞丐等），高門世家與朝廷命官皆閉門拒帖。"
  },
  {
    tier: 1, title: "寒門士商", badge: "初立門戶",
    reqDesc: "文武秀才以上、入仕授官、或達「寒門立戶」(60聲望)並修宅／置產",
    accessDesc: "解鎖茶肆雅閣、結交基層微官武弁與同為遺孤之寒微世家子弟，並可與一般地方世家修好。"
  },
  {
    tier: 2, title: "郡中望戶", badge: "縣望名士",
    reqDesc: "文武舉人以上、官居七品縣令以上、受封爵位、或達「縣中大戶」(170聲望)",
    accessDesc: "解鎖天字花廳、平等往來各郡世家公子、中階朝官與武將，並可締結商盟與歃血會盟。"
  },
  {
    tier: 3, title: "閥閱公卿", badge: "朝堂名門",
    reqDesc: "文武進士、正五品郡守以上、開國子以上、達「一郡望族」(380聲望)或皇親",
    accessDesc: "門第通天，可拜會一品公卿重臣並與「洛京殘淵宗室」平起平坐共議朝政。"
  }
];

const EXAM_RANKS = [
  { level: 0, title: "白身", litReq: 0, examMonths: [], minGapMonths: 0, scheduleLabel: "無", seasonTag: "白身", bonus: "未取功名" },
  { level: 1, title: "秀才", litReq: 32, examMonths: [2, 3], minGapMonths: 0, scheduleLabel: "每年 2–3 月（春季童試）", seasonTag: "春季童試", bonus: "免除丁稅，可赴秋闈鄉試" },
  { level: 2, title: "舉人", litReq: 52, examMonths: [8], minGapMonths: 5, scheduleLabel: "每年 8 月（仲秋秋闈 · 距前試滿 5 月）", seasonTag: "八月秋闈", bonus: "具入仕資格，第一名稱「解元」" },
  { level: 3, title: "貢士", litReq: 70, examMonths: [2], minGapMonths: 5, scheduleLabel: "每年 2 月（京師春闈 · 距中舉滿 5 月）", seasonTag: "二月春闈", bonus: "入京殿試資格，第一名稱「會元」" },
  { level: 4, title: "進士", litReq: 84, examMonths: [4], minGapMonths: 2, scheduleLabel: "每年 4 月（孟夏殿試 · 距會試滿 2 月）", seasonTag: "四月殿試", bonus: "金榜題名，直授朝官，前三甲為狀元、榜眼、探花" }
];

// Parallel Martial Imperial Exam ladder inspired by House of Legacy Wu Ke exams (staggered lunar exam calendar)
const MARTIAL_EXAM_RANKS = [
  { level: 0, title: "白身", marReq: 0, examMonths: [], minGapMonths: 0, scheduleLabel: "無", seasonTag: "白身", bonus: "未取武科功名" },
  { level: 1, title: "武秀才", marReq: 34, examMonths: [3, 4], minGapMonths: 0, scheduleLabel: "每年 3–4 月（春末武童試）", seasonTag: "春末武童", bonus: "校場揚名，沙場戰力 +2，可赴十月武鄉試" },
  { level: 2, title: "武舉人", marReq: 54, examMonths: [10], minGapMonths: 5, scheduleLabel: "每年 10 月（孟冬武鄉試 · 距前試滿 5 月）", seasonTag: "十月武鄉", bonus: "獲授武職入仕資格、軍功 +7，沙場戰力 +4" },
  { level: 3, title: "武貢士", marReq: 72, examMonths: [3], minGapMonths: 5, scheduleLabel: "每年 3 月（兵部武會試 · 距武舉滿 5 月）", seasonTag: "三月武會", bonus: "入京校場武殿試資格、軍功 +8，沙場戰力 +6" },
  { level: 4, title: "武進士", marReq: 86, examMonths: [5], minGapMonths: 2, scheduleLabel: "每年 5 月（孟夏武殿試 · 距武會滿 2 月）", seasonTag: "五月武殿", bonus: "金榜武魁直授郡尉／郡丞、軍功 +9，沙場戰力永久 +7" }
];

const OFFICIAL_RANKS = [
  { rank: 0, title: "布衣白身", pin: "無品", salary: 0, meritReq: 0, desc: "未入官場，專心興家或準備科舉從軍。" },
  { rank: 1, title: "縣尉", pin: "正九品", salary: 35, meritReq: 0, desc: "掌一縣捕盜巡查，初入仕途。" },
  { rank: 2, title: "縣丞", pin: "正八品", salary: 60, meritReq: 20, desc: "佐理縣政錢糧，初具地方影響。" },
  { rank: 3, title: "縣令", pin: "正七品", salary: 100, meritReq: 50, desc: "一縣父母官，商鋪稅賦減免 10%。" },
  { rank: 4, title: "郡尉", pin: "正六品", salary: 160, meritReq: 95, desc: "掌一郡兵防與剿匪調遣。" },
  { rank: 5, title: "郡丞", pin: "從五品", salary: 240, meritReq: 155, desc: "總理郡中賦稅倉儲與學政。" },
  { rank: 6, title: "郡守", pin: "正五品", salary: 360, meritReq: 240, desc: "主政一郡，可頒行郡政令並修繕郡城。" },
  { rank: 7, title: "監察御史", pin: "從四品", salary: 500, meritReq: 350, desc: "入京任職，可彈劾權貴、平反冤案。" },
  { rank: 8, title: "六部郎中", pin: "正四品", salary: 680, meritReq: 500, desc: "掌管中央部司實務，權傾一時。" },
  { rank: 9, title: "六部侍郎", pin: "正三品", salary: 920, meritReq: 700, desc: "朝廷重臣，可保舉族人與門客出仕。" },
  { rank: 10, title: "六部尚書", pin: "正二品", salary: 1300, meritReq: 980, desc: "部院之首，左右朝堂財政與軍政。" },
  { rank: 11, title: "內閣大學士", pin: "從一品", salary: 1850, meritReq: 1350, desc: "參贊機務，位極人臣。" },
  { rank: 12, title: "當朝宰相", pin: "正一品", salary: 2600, meritReq: 1880, desc: "一人之下萬人之上，執掌天下大政。" }
];

const NOBILITY_TITLES = [
  { rank: 0, title: "無爵", fiefIncome: 0, troopsCap: 0, meritReq: 0 },
  { rank: 1, title: "開國男", fiefIncome: 120, troopsCap: 150, meritReq: 38 },
  { rank: 2, title: "開國子", fiefIncome: 240, troopsCap: 300, meritReq: 100 },
  { rank: 3, title: "鎮軍伯", fiefIncome: 450, troopsCap: 600, meritReq: 210 },
  { rank: 4, title: "忠武侯", fiefIncome: 820, troopsCap: 1200, meritReq: 400 },
  { rank: 5, title: "護國公", fiefIncome: 1450, troopsCap: 2500, meritReq: 720 },
  { rank: 6, title: "攝政郡王", fiefIncome: 2500, troopsCap: 5000, meritReq: 1250 }
];

const DESTINY_MODES = [
  {
    id: "standard", name: "標準世家", subtitle: "均衡體驗 · 門閥興衰",
    desc: "標準收支、朝堂考評與亂匪威脅，親密關係被內射方基礎懷孕率 15%，後代子嗣亦有機率天生純愛專情（不受限於純愛模式），細水流長經營百年門閥。"
  },
  {
    id: "shura", name: "亂世修羅", subtitle: "高危亂局 · 厚賞軍功",
    desc: "叛軍劫掠與朝堂彈劾難度 +25%，開局糧銀更緊俏，平叛軍功、查案回報與科舉聲望額外 +40%；族中後代亦有機率天生純愛專情。"
  },
  {
    id: "pure_love", name: "一生一世一雙人", subtitle: "純愛專情 · 並肩白頭",
    desc: "僅限立一位正室、關閉納側與外室，與道侶雙人歡好、好感增幅與助陣加成大幅提升 60%，情深不負。"
  },
  {
    id: "harem", name: "風流門閥", subtitle: "紅塵萬花 · 醋海生波",
    desc: "廣納正室、側君與知己，好感提升 +20%，宴席私會與修羅場爭風吃醋事件頻率加倍；族中後代仍有機率天生純愛專情，枝繁葉茂。"
  }
];

const MANSION_BUILDINGS = [
  { id: "main_hall", name: "正房主宅", ruinedName: "破敗正房（斷樑漏雨）", maxLv: 10, baseCost: 180, startLv: 0, effect: "提升每月健康心情恢復，並決定可僱男僕上限（3 + 等級×2）", category: "居住" },
  { id: "ancestral_hall", name: "世家宗祠", ruinedName: "傾頹宗祠（牌位蒙塵）", maxLv: 10, baseCost: 220, startLv: 0, effect: "供奉先祖牌位，每月自然增加家族聲望與氣運，亦可跪香戒除賭癮", category: "宗族" },
  { id: "gate_wall", name: "塢堡圍牆", ruinedName: "殘垣破門（無險可守）", maxLv: 10, baseCost: 150, startLv: 0, effect: "亂世世家立身之本，抵禦潰兵流寇劫掠，並決定護院上限（3 + 等級×2）", category: "防禦" },
  { id: "garden", name: "園林庭院", ruinedName: "荒草破院（枯木水潭）", maxLv: 10, baseCost: 160, startLv: 0, effect: "栽植桂花、梧桐與石榴樹（多子多福），提升環境值與全族心情", category: "環境" },
  { id: "library", name: "藏書閣", ruinedName: "焚毀書樓（尚待重建）", maxLv: 10, baseCost: 260, startLv: 0, effect: "每日提升文才與計謀修習進境，族人自動借閱典籍", category: "學藝" },
  { id: "school", name: "家族私塾", ruinedName: "空置偏院（未設私塾）", maxLv: 10, baseCost: 240, startLv: 0, effect: "延請名師教導子嗣，子弟成長屬性大幅提高", category: "學藝" },
  { id: "martial_yard", name: "演武場", ruinedName: "荒廢校場（未修葺）", maxLv: 10, baseCost: 220, startLv: 0, effect: "每日提升武藝修習速度與私兵戰力", category: "軍武" },
  { id: "warm_spring", name: "暖閣湯池", ruinedName: "寒井舊舍（未闢湯池）", maxLv: 10, baseCost: 300, startLv: 0, effect: "紅燭溫湯之所，大幅提升歡好默契、孕夫安胎與後宅和睦度", category: "情韻" },
  { id: "stage_hall", name: "戲台花廳", ruinedName: "傾圮戲台（未重建）", maxLv: 10, baseCost: 280, startLv: 0, effect: "可邀各郡世家賞燈、賞菊、聽戲品茗，加速擴展人脈", category: "社交" },
  { id: "wen_temple", name: "文廟書祠", ruinedName: "未立文廟", maxLv: 5, baseCost: 420, startLv: 0, effect: "全族成員文才修習與科舉勝算永久加成", category: "加成" },
  { id: "wu_temple", name: "武聖祠堂", ruinedName: "未立武廟", maxLv: 5, baseCost: 420, startLv: 0, effect: "全族成員武藝與戰場生還率永久加成", category: "加成" },
  { id: "wealth_temple", name: "財神商祠", ruinedName: "未立財神廟", maxLv: 5, baseCost: 420, startLv: 0, effect: "全族商才、商鋪利潤與農莊佃租永久加成", category: "加成" }
];

const SHOP_TYPES = [
  { id: "shop_grocery", name: "雜貨鋪", cost: 240, baseProfit: 34, stat: "com", desc: "經營油鹽百貨，本小利穩且每月順帶補貼府邸糧食（每階 +4 擔），最宜白手起家。" },
  { id: "shop_grain", name: "糧肉鋪", cost: 320, baseProfit: 46, stat: "com", desc: "經營米糧肉食，亂世剛需且可自供府邸糧草。" },
  { id: "shop_cloth", name: "錦繡布行", cost: 420, baseProfit: 62, stat: "com", desc: "經營蘇杭錦緞布匹，遇江南旺季獲利豐厚。" },
  { id: "shop_tea", name: "清風茶肆", cost: 480, baseProfit: 72, stat: "art", desc: "世家公子品茗議事之所，每月順帶打探一條血仇或政局消息。" },
  { id: "shop_book", name: "翰墨書肆", cost: 520, baseProfit: 76, stat: "lit", desc: "刻印話本典籍，提升本郡學風與家族聲望。" },
  { id: "shop_perfume", name: "玉露香粉店", cost: 580, baseProfit: 88, stat: "cha", desc: "專售名貴熏香與脂粉香油，世家名流趨之若鶩。" },
  { id: "shop_smith", name: "玄鐵鐵匠鋪", cost: 650, baseProfit: 96, stat: "mar", desc: "鍛造兵甲器械，戰時利潤暴漲並支援私兵裝備。" },
  { id: "shop_jewelry", name: "琳瑯珠寶行", cost: 880, baseProfit: 132, stat: "cha", desc: "專營名玉金簪，高門聘禮必備，利潤極高且每月額外增聲望與情意。" },
  { id: "shop_bamboo", name: "松竹館", cost: 960, baseProfit: 152, stat: "art", desc: "風雅瓦肆聽曲飲宴之所，財源滾滾且人脈廣博，偶有風月際遇。" },
  { id: "shop_bank", name: "通匯錢莊", cost: 1350, baseProfit: 220, stat: "sch", desc: "執掌匯兌借貸，需聲望達「縣中大戶」方能開設，月入千金。" }
];

// Cross-shop merchant guild synergy bonuses inspired by ancient Jiangnan & Shanxi merchant clans
const SHOP_SYNERGIES = [
  { id: "syn_silk_tea", name: "絲茶聯運商幫", reqText: "錦繡布行 ＋ 清風茶肆", reqAll: ["shop_cloth", "shop_tea"], profitBonus: 0.08, repBonus: 3, grainBonus: 0, affBonus: 0, troopDiscount: 0, desc: "全商鋪月利 +8% · 每月額外聲望 +3" },
  { id: "syn_grain_bank", name: "糧匯互保錢號", reqText: "糧肉鋪 ＋ 通匯錢莊", reqAll: ["shop_grain", "shop_bank"], profitBonus: 0.10, repBonus: 0, grainBonus: 10, affBonus: 0, troopDiscount: 0, desc: "全商鋪月利 +10% · 每月額外存糧 +10 擔" },
  { id: "syn_book_perfume", name: "雅韻風月文市", reqText: "翰墨書肆 ＋ 玉露香粉店／松竹館", reqAll: ["shop_book"], reqAny: ["shop_perfume", "shop_bamboo"], profitBonus: 0.08, repBonus: 0, grainBonus: 0, affBonus: 4, troopDiscount: 0, desc: "全商鋪月利 +8% · 每月額外情意 +4" },
  { id: "syn_smith_grain", name: "軍需鐵糧補給", reqText: "玄鐵鐵匠鋪 ＋ 糧肉鋪", reqAll: ["shop_smith", "shop_grain"], profitBonus: 0.08, repBonus: 0, grainBonus: 0, affBonus: 0, troopDiscount: 0.15, desc: "全商鋪月利 +8% · 私兵護院月餉 -15%" },
  { id: "syn_jade_silk", name: "錦玉華服商號", reqText: "錦繡布行 ＋ 琳瑯珠寶行", reqAll: ["shop_cloth", "shop_jewelry"], profitBonus: 0.08, repBonus: 4, grainBonus: 0, affBonus: 3, troopDiscount: 0, desc: "全商鋪月利 +8% · 每月額外聲望 +4 · 情意 +3" }
];

// Ceremonial generational epithets inscribed in the Clan Hall of Ancestors (once per head)
const HEAD_EPITHETS = [
  { id: "ep_revive", name: "中興之主", desc: "歷劫重振門庭，百廢俱興再造世家基業" },
  { id: "ep_scholar", name: "文曲柱國", desc: "耕讀傳家、青衿折桂，以清流文章立朝" },
  { id: "ep_merchant", name: "陶朱商聖", desc: "聯營商幫、富甲九州，積厚萬代義莊家底" },
  { id: "ep_martial", name: "鐵血平藩", desc: "練兵築塢、平叛雪仇，威震亂世諸鎮" }
];

const TRADE_GOODS = [
  { id: "good_tea", name: "雲霧名茶", specialtyKey: "茶葉", basePrice: 42, volatility: 0.35, unit: "箱" },
  { id: "good_silk", name: "蜀錦蘇繡", specialtyKey: "絲綢", basePrice: 78, volatility: 0.38, unit: "匹" },
  { id: "good_iron", name: "太原精鐵", specialtyKey: "精鐵", basePrice: 64, volatility: 0.42, unit: "錠" },
  { id: "good_book", name: "宋刻古籍", specialtyKey: "古籍", basePrice: 95, volatility: 0.30, unit: "函" },
  { id: "good_herb", name: "滇南靈藥", specialtyKey: "藥材", basePrice: 56, volatility: 0.40, unit: "包" },
  { id: "good_wine", name: "會稽陳釀", specialtyKey: "名酒", basePrice: 48, volatility: 0.32, unit: "罈" },
  { id: "good_jade", name: "南海明玉", specialtyKey: "玉器", basePrice: 135, volatility: 0.45, unit: "方" },
  { id: "good_salt", name: "廣陵官鹽", specialtyKey: "官鹽", basePrice: 88, volatility: 0.36, unit: "引" }
];

const PREFECTURE_DECREES = [
  { id: "dec_kencao", name: "墾草令", desc: "鼓勵開墾荒田，農莊糧食與佃租收益 +25%，商稅微降。" },
  { id: "dec_qingmiao", name: "青苗法", desc: "春貸秋還賑濟農戶，民心大增，每月政績 +5。" },
  { id: "dec_shiyi", name: "市易法", desc: "官府調劑百貨有無，城中商鋪利潤 +20%，行市波動更利套利。" },
  { id: "dec_moyi", name: "募役法", desc: "以銀代役減輕民怨，本郡安全與治安大幅上升。" },
  { id: "dec_taiyang", name: "胎養令", desc: "凡本郡男子懷胎孕育者，官府賜胎養穀並免丁稅，全族孕夫安胎穩固、懷孕率 +3%。" }
];

const CLAN_DOCTRINES = [
  { id: "doc_scholar", name: "詩書傳家", desc: "全族文才修習 +20%，科舉入仕勝算額外 +8%。" },
  { id: "doc_martial", name: "忠武立門", desc: "全族武藝修習 +20%，平叛剿匪戰力 +8%。" },
  { id: "doc_commerce", name: "貨殖興邦", desc: "商鋪利潤與農莊佃租永久 +18%，行市手續費全免。" },
  { id: "doc_romance", name: "深情不負", desc: "所有人物好感增幅 +20%，後宅和睦度極易維持。" },
  { id: "doc_bloodline", name: "枝繁葉茂", desc: "子嗣天資下限提高，族人壽元 +8 年，孕期更為平順。" },
  { id: "doc_vengeance", name: "枕戈待旦", desc: "查訪血仇線索效率 +30%，計謀修習與朝堂論辯勝算 +10%。" }
];

// Classical Chinese Clan Endowment (Yizhuang) monthly charter policies funded by clanTreasury (>= 300 silver)
const CLAN_STIPEND_POLICIES = [
  { id: "stipend_frugal", name: "節儉積蓄 · 閉門生息", reqTreasury: 0, keepInterest: 1.0, desc: "族庫義莊月息 100% 留存滾存，穩積萬世銀底。" },
  { id: "stipend_scholars", name: "義莊資學 · 科舉膏火", reqTreasury: 300, keepInterest: 0.65, desc: "需族庫≥300兩 · 撥三成半月息資助族學膏火：在世子嗣每月文才+1/計謀+1，全族科舉勝算 +5%。" },
  { id: "stipend_relief", name: "宗族義賑 · 仁德廣布", reqTreasury: 300, keepInterest: 0.60, desc: "需族庫≥300兩 · 撥四成月息施糧濟貧：每月聲望+6/清譽+3/和睦+4，亂匪夜劫風險再降 25%。" },
  { id: "stipend_war", name: "塢堡練軍 · 義勇賞格", reqTreasury: 300, keepInterest: 0.60, desc: "需族庫≥300兩 · 撥四成月息犒賞義勇：每月私兵士氣+5/軍功+5，沙場戰力永久 +8。" }
];

// Multi-generation Clan Ancestral Classics authored by accomplished heads (stat >= 80)
const CLAN_CLASSICS = [
  { id: "cls_lit", name: "《世家經義註》", stat: "lit", statLabel: "文才", cost: 150, desc: "世代傳承之經史註解，全族科舉勝算永久 +5%，新生兒文才底蘊 +5。" },
  { id: "cls_mar", name: "《塢堡兵略譜》", stat: "mar", statLabel: "武藝", cost: 150, desc: "亂世守堡與騎射兵書，沙場戰力永久 +8，新生兒武藝底蘊 +5。" },
  { id: "cls_com", name: "《九州貨殖志》", stat: "com", statLabel: "商才", cost: 150, desc: "詳錄十三郡商路秘訣，商鋪與農莊收益永久 +6%，新生兒商才底蘊 +5。" },
  { id: "cls_art", name: "《異瞳雅樂譜》", stat: "art", statLabel: "藝才", cost: 150, desc: "流傳九州之琴譜風雅，人物好感增幅永久 +8%，新生兒藝才底蘊 +5。" },
  { id: "cls_sch", name: "《門閥權衡策》", stat: "sch", statLabel: "計謀", cost: 150, desc: "朝堂制衡與合縱秘策，策論交鋒戰力永久 +8，新生兒計謀底蘊 +5。" }
];

const ITEM_CATALOG = [
  { id: "book_analects", name: "《四書集註》", type: "book", price: 90, stat: "lit", value: 6, desc: "科舉必讀經義典籍，研讀可增文才 +6。" },
  { id: "book_artofwar", name: "《孫吳兵略》", type: "book", price: 110, stat: "mar", value: 6, desc: "古代行軍布陣兵書，研讀可增武藝 +6。" },
  { id: "book_merchant", name: "《陶朱貨殖錄》", type: "book", price: 110, stat: "com", value: 6, desc: "商聖遺篇，記盡囤積居奇之法，研讀增商才 +6。" },
  { id: "book_music", name: "《廣陵琴譜》", type: "book", price: 100, stat: "art", value: 6, desc: "名家手抄古譜，研讀可增藝才 +6。" },
  { id: "book_intrigue", name: "《縱橫策論》", type: "book", price: 130, stat: "sch", value: 7, desc: "朝堂權謀與游說秘本，研讀可增計謀 +7。" },
  { id: "book_opera", name: "《牡丹亭秘本》", type: "book", price: 85, stat: "cha", value: 5, desc: "風雅戲曲話本，研讀增魅力 +5，亦極受世家公子喜愛。" },
  { id: "med_heal", name: "金瘡玉露膏", type: "medicine", price: 75, health: 9, desc: "名醫配製傷藥，立即恢復健康 +9、消除傷病。" },
  { id: "med_fetus", name: "紫蘇安胎飲", type: "medicine", price: 120, fetalCare: 9, desc: "太醫院安胎良方，服後令有孕之人胎象大穩、健康 +8、心情 +7。" },
  { id: "med_fertility", name: "麒麟送子湯", type: "medicine", price: 240, fertilityBoost: 0.25, desc: "溫陽固本奇藥，歡好前服用可令當次被內射方受孕率額外 +25%（疊加至 40%）。" },
  { id: "med_contraceptive", name: "玉露避子湯", type: "medicine", price: 85, contraceptive: true, desc: "名醫秘配清涼草藥湯，歡好時服用可令當次受孕機率降至 0%，最宜防範婚前或外室意外受孕。" },
  { id: "med_aphrodisiac", name: "合歡醉春散", type: "medicine", price: 180, aphrodisiac: true, desc: "西域傳入的催情異香，歡好時觸發熾烈忘情劇情，好感與情動大幅激增。" },
  { id: "med_longevity", name: "龜齡延壽丹", type: "medicine", price: 680, lifespan: 8, desc: "珍稀養生大藥，服用後壽元上限 +8 年、健康全滿。" },
  { id: "med_mood", name: "醉仙桃花釀", type: "medicine", price: 65, mood: 9, stamina: 9, desc: "會稽佳釀，獨飲或對酌皆宜，心情 +9、體力 +9。" },
  { id: "gift_sachet", name: "艾草香囊", type: "gift", price: 42, affinity: 6, desc: "貨郎攤上常見的精巧香囊，物美價廉，前期贈人增友誼 +6。" },
  { id: "gift_silk", name: "蘇繡絲帕", type: "gift", price: 85, affinity: 8, desc: "江南名工蘇繡冰絲方帕，暗繡蘭草雲紋，贈予心儀之人增友誼 +8 與愛戀。" },
  { id: "gift_fan", name: "湘妃竹折扇", type: "gift", price: 110, affinity: 7, desc: "名家題詩折扇，贈予文人雅士極易博得歡心。" },
  { id: "gift_jade", name: "羊脂白玉珮", type: "gift", price: 220, affinity: 7, desc: "溫潤無瑕的古玉，贈予心儀之人好感大增。" },
  { id: "gift_sword", name: "青釭佩劍", type: "gift", price: 280, affinity: 8, combat: 7, desc: "寒光凜冽的寶劍，既可自佩增戰力，也可贈予武將結交。" },
  { id: "gift_horse", name: "照夜玉獅子", type: "horse", price: 460, affinity: 8, combat: 9, desc: "日行千里的西域駿馬，大幅縮短跨郡行旅耗時並提升戰力。" },
  // Intimate Relics (12 collectible romance artifacts)
  { id: "relic_oil", name: "沉水香玉露油", type: "relic", price: 220, charmBonus: 8, desc: "以南海沉香與茶油秘製，溫熱潤滑，令歡好纏綿倍添旖旎。" },
  { id: "relic_ribbon", name: "鮫綃紅綾帶", type: "relic", price: 260, charmBonus: 7, desc: "柔滑勝雪的紅綃絲帶，輕纏腕間便令帳中情趣橫生。" },
  { id: "relic_incense", name: "暖玉合歡爐", type: "relic", price: 320, charmBonus: 7, desc: "點燃時滿室暖香氤氳，驅散冬寒，令雙方情動難抑。" },
  { id: "relic_bell", name: "鎏金玉踝鈴", type: "relic", price: 280, charmBonus: 7, desc: "步履與輾轉間發出細碎清鳴，撩撥心弦。" },
  { id: "relic_jade_rod", name: "羊脂暖玉勢", type: "relic", price: 360, charmBonus: 8, desc: "溫水浸潤後觸手生溫的雕花暖玉器，為帳中添無盡感官刺激。" },
  { id: "relic_brush", name: "狼毫點絳筆", type: "relic", price: 240, charmBonus: 9, desc: "蘸取花露於肌膚鎖骨描畫詩句，風流雅致又惹人戰慄。" },
  { id: "relic_winecup", name: "雙鸞合巹杯", type: "relic", price: 300, charmBonus: 7, desc: "交杯共飲佳釀，最宜花燭之夜或定情之時。" },
  { id: "relic_mirror", name: "菱花鎏金鏡", type: "relic", price: 340, charmBonus: 7, desc: "映照帳中相擁剪影，令羞赧與沉溺交織難分。" },
  { id: "relic_feather", name: "孔雀翠羽拂", type: "relic", price: 250, charmBonus: 9, desc: "輕掃耳際腰窩，激起陣陣細密酥麻與輕喘。" },
  { id: "relic_chain", name: "銀絲鏤空鐲", type: "relic", price: 380, charmBonus: 8, desc: "細緻銀鏈相連的腕鐲，觸膚微涼，專為偏執深情之人預備。" },
  { id: "relic_beads", name: "暖玉連心珠", type: "relic", price: 420, charmBonus: 8, desc: "串以金絲的溫潤玉珠，考驗定力與情慾極限。" },
  { id: "relic_brocade", name: "雲錦鴛鴦被", type: "relic", price: 480, charmBonus: 8, desc: "蜀錦織就的雙人錦被，令每一次溫存皆如新婚燕爾。" }
];

const REVENGE_ACTS = [
  {
    act: 1, title: "第一卷 · 廢墟殘牌", clueReq: 1, tierHint: "市井外圍線索（1–4條）：打工、說書、茶肆、市井奇遇偶有所獲（至少隔 3 月）",
    summary: "在殘破祖宅的瓦礫與茶肆流言中，你發現當年截殺車隊的「黑風寨」匪徒身佩軍中制式短弩，絕非尋常流寇。",
    rewardRep: 7, rewardSilver: 90
  },
  {
    act: 2, title: "第二卷 · 鬼童蹤跡", clueReq: 3, tierHint: "市井外圍線索（1–4條）：拼湊市井目擊與匪幫運贓風聲，查明當夜領隊匪首",
    summary: "順著暗市線索查出當夜帶隊劫殺的頭目正是盤踞山林的「鬼童丸」，他手裡竟握有你族當年的地契與半塊兵符。",
    rewardRep: 8, rewardSilver: 140
  },
  {
    act: 3, title: "第三卷 · 湘楚軍師", clueReq: 6, tierHint: "暗網深查線索（5–9條）：市井流言已難觸及核心，須憑暗探密諜、私獄審訊、別房密網、鬼市或買通匪線追查（至少隔 2 月）",
    summary: "逼問匪眾後得知真正調度截殺路線的幕後軍師乃長沙黑風寨的「茶朔洵」，此人與京中權貴密信往來長達五年。",
    rewardRep: 9, rewardSilver: 200
  },
  {
    act: 4, title: "第四卷 · 朝堂密卷", clueReq: 10, tierHint: "朝堂高階鐵證（10–14條）：須藉刑部覆審、御史巡按、朝堂密案事件，或家族達四階且暗探計謀≥75／塢堡圍牆Lv.3+私獄深審取得",
    summary: "結合大理寺舊檔與暗市帳冊，真相昭然若揭：當年你族掌握了朝中貪墨軍餉與勾結叛軍的鐵證，才遭借匪之手滅門封口。",
    rewardRep: 9, rewardSilver: 260
  },
  {
    act: 5, title: "終卷 · 血債血償", clueReq: 15, tierHint: "終戰昭雪（15條）：集滿 10 條鐵證後親率義師擊破長沙黑風總寨方可昭雪滿門",
    summary: "平定黑風匪巢、於金殿呈上血證昭雪滿門！先祖牌位重入太廟配享，家族沉冤得雪，世家威名響徹九州。",
    rewardRep: 9, rewardSilver: 320
  }
];

const ACHIEVEMENTS = [
  { id: "ach_repair1", name: "遮風蔽雨", desc: "首次修復祖宅正房與宗祠" },
  { id: "ach_first_work", name: "白手營生", desc: "身無分文起步，於亂世市井靠雙手掙得第一桶工錢" },
  { id: "ach_fortress", name: "亂世塢堡", desc: "將塢堡圍牆修築至 Lv.3 以上並招滿三名護院，固若金湯" },
  { id: "ach_first_shop", name: "初涉貨殖", desc: "購置家族第一間城中商鋪" },
  { id: "ach_shop_guild", name: "商幫聯號", desc: "湊成任一組跨業商號聯營商幫，縱橫九州商道" },
  { id: "ach_first_farm", name: "良田千頃", desc: "購置農莊並招滿 20 名佃農設立莊頭" },
  { id: "ach_farm_waterworks", name: "興修水利", desc: "為家族郊外莊園興修水利渠堰，旱澇保收澤被鄉里" },
  { id: "ach_xiucai", name: "青衿折桂", desc: "通過童試取得秀才功名" },
  { id: "ach_jinshi", name: "金榜題名", desc: "殿試高中進士或奪得狀元" },
  { id: "ach_governor", name: "主政一方", desc: "官至郡守並頒布郡政令" },
  { id: "ach_chancellor", name: "一人之下", desc: "官拜當朝宰相，權傾朝野" },
  { id: "ach_duke", name: "裂土封侯", desc: "憑軍功獲封爵位並統率私兵" },
  { id: "ach_first_love", name: "傾心相許", desc: "與心儀之人結為正室或定情" },
  { id: "ach_first_night", name: "初試雲雨", desc: "締結珍貴初夜，破開處子之身或初泄元陽" },
  { id: "ach_first_preg", name: "喜脈初現", desc: "觸發首次男子受孕事件" },
  { id: "ach_first_child", name: "香火重續", desc: "誕下家族新一代血脈子嗣" },
  { id: "ach_zhuazhou", name: "抓周承志", desc: "為族中幼子舉辦周歲抓周大禮" },
  { id: "ach_clan_trial", name: "家學大比", desc: "舉辦年度宗族文武大比，拔擢族中俊彥並凝聚家風" },
  { id: "ach_grand_sacrifice", name: "宗祠大祭", desc: "舉辦三牲花雕宗祠大祭告慰先靈，凝聚全族氣運" },
  { id: "ach_clan_classic", name: "著書傳世", desc: "由宗族名賢撰寫並珍藏第一部世代傳承的鎮族家學典籍" },
  { id: "ach_love_token", name: "定情信物", desc: "與心儀之人互換定情信物，兩情相悅永結同心" },
  { id: "ach_soulmate", name: "靈魂知己", desc: "與心儀之人好感達 85 且默契達 50 以上，結成生死相許之知己" },
  { id: "ach_golden_marriage", name: "琴瑟和鳴", desc: "與正室或側君相守滿一載以上，且好感達 85、後宅和睦達 75 以上" },
  { id: "ach_rain_dew", name: "雨露均霑", desc: "成婚後克盡家主月房之儀，於暖閣溫存正室、側君或正側全行護持後宅和睦" },
  { id: "ach_clan_endowment", name: "義莊千秋", desc: "於宗族義莊族庫積銀達 500 兩以上並啟用資學、義賑或練軍章程，惠澤萬代" },
  { id: "ach_imperial_merit", name: "京察卓異", desc: "任官期間於三年朝廷京察大計獲評「上上考 · 卓異嘉獎」，清望震動朝野" },
  { id: "ach_clan_heirloom", name: "鎮族傳家寶", desc: "於世家宗祠鍛造或收錄首件世代傳承之鎮族傳家寶，基業永固" },
  { id: "ach_silk_caravan", name: "駝鈴九州", desc: "於亂世派遣家族商隊完成跨郡商道押運滿三次，貨殖富通南北" },
  { id: "ach_court_faction", name: "朝堂縱橫", desc: "於五季亂世朝堂擇定清流、軍勳或商閥派系並推動首次派系運作" },
  { id: "ach_clan_disciples", name: "桃李滿門", desc: "開辦宗族書院招收門生並培育首名門生出師立業，門生故吏遍天下" },
  { id: "ach_imperial_pillar", name: "擎天柱國", desc: "於五季亂世捐糧賑畿、輸餉助邊或撥兵勤王滿二次，功在社稷名垂青史" },
  { id: "ach_clan_branches", name: "遍佈九州", desc: "於九州已平定外郡設立至少二座世家別院據點，商脈與聲威輻射四方" },
  { id: "ach_sworn_brothers", name: "義結金蘭", desc: "於亂世香案焚香歃酒，與肝膽相照之九州名士結為金蘭異姓兄弟" },
  { id: "ach_antique_patron", name: "博物名門", desc: "於九州古玩雅集收藏至少三件前朝傳世書畫古玩，清流雅望冠絕一時" },
  { id: "ach_clan_assembly", name: "宗族大議", desc: "於祖宅正房親自主持年度宗族大議，統籌全族文教、帳目、內宅與軍備" },
  { id: "ach_longevity_tonic", name: "杏林延年", desc: "於宗族秘藥養生館煉製延壽或養生秘方滿二次，守護家主與摯愛長生安康" },
  { id: "ach_fief_estate", name: "封邑千秋", desc: "受封爵位後興建封地義倉、榷場、武備庫或官學累計達四級，造就萬世封疆基業" },
  { id: "ach_grand_tournament", name: "冠絕九州", desc: "親赴九州清流詩畫大典或演武論劍盛會力壓群雄奪得魁首，威名遠播" },
  { id: "ach_clan_brand", name: "百年老字號", desc: "於世家秘坊研製獨門傳世名品特銷或進貢滿三批，創下九州百年金字招牌" },
  { id: "ach_child_grand_tour", name: "萬里游學", desc: "遣送族中年滿十二歲子嗣出外游學歷練滿二次，磨礪一代世家英才" },
  { id: "ach_imperial_plaques", name: "御匾高懸", desc: "獲朝廷勅賜並高懸至少二塊金字御匾於世家門楣，名留青史光耀百代" },
  { id: "ach_sworn_marriage", name: "金蘭連理", desc: "與昔日焚香結拜之金蘭義兄弟日久生情、正式提親成婚，八拜之交終成白首連理" },
  { id: "ach_virgin_wedding", name: "完璧良緣", desc: "受方恪守冰清處子之身明媒完婚，於大婚花燭夜交付清白，為九州門閥傳為美談" },
  { id: "ach_legitimate_heir", name: "嫡脈正統", desc: "誕下正室所出異瞳嫡子，或於世家宗祠為庶出／外室子行記嫡歸宗大禮，光大正統宗譜" },
  { id: "ach_six_rites_wedding", name: "三書六禮", desc: "依足「納采問名、納吉納徵、請期親迎」世家六禮儀制完成十里紅妝盛大婚禮" },
  { id: "ach_ancestral_tomb", name: "松柏承蔭", desc: "於世家祖陵墓園修築至少二處永恆碑林、松柏或牌位閣，慎終追遠庇蔭百代子孫" },
  { id: "ach_clan_mines", name: "山澤之利", desc: "於九州勘察並領取至少二處山場鹽鐵銅玉礦脈，穩固亂世世家萬世財源與軍需" },
  { id: "ach_martial_jinshi", name: "武舉登科", desc: "於亂世武科校場連克強敵，高中武進士或奪得武狀元名揚軍鎮" },
  { id: "ach_rebel_intrigue", name: "縱橫捭闔", desc: "於五季烽火中施展離間、勸降或驅虎吞狼等叛軍陰謀外交滿二次（或成功不戰勸降一郡叛軍）" },
  { id: "ach_child_general", name: "將門虎子", desc: "培育族中異瞳子嗣高中武進士，或派遣成年子弟從軍征戰建功滿二次" },
  { id: "ach_clan_discipline", name: "治家有方", desc: "於世家宗祠循序教誨管束子嗣（累計二次或成功革除性格缺陷）且維繫後宅和睦 ≥ 70" },
  { id: "ach_clan_ministers", name: "滿門公卿", desc: "同時有至少二名族人／門客入仕在官，或任一族官於朝堂考評升至從四品監察御史以上" },
  { id: "ach_branch_lords", name: "分房鎮州", desc: "委派族中成年子弟出任外郡別房房主坐鎮九州，構建跨郡門閥支脈" },
  { id: "ach_six_ministries", name: "部院權衡", desc: "官入六部（正四品六部郎中以上）並親自主持六部實權政務批示滿二次，執掌天下銓選財賦兵刑" },
  { id: "ach_royal_kin", name: "天潢皇親", desc: "與「洛京殘淵宗室」聯姻結親或歃血會盟並獲冊封「皇親家族」，或參與御前立儲議政／奏請御旨賜婚滿二次" },
  { id: "ach_trade_contract", name: "九州契主", desc: "與友好世家簽訂並履約滿期至少一份跨年特產供貨合約，或同時執掌二份跨郡供貨長約" },
  { id: "ach_kingmaker", name: "從龍定策", desc: "於五季易鼎或藩鎮逼宮風雲中，憑儲君押注建下從龍定策之功，或保駕護君／從龍改朝成功" },
  { id: "ach_provincial_network", name: "藩屏九州", desc: "委派別房房主坐鎮外郡並頒行別房軍政密令滿二次，或於單次整頓中一鍵集體擴建至少二處產業" },
  { id: "ach_family_correspondence", name: "鴻雁家書", desc: "批覆來自外郡別房房主或在官族嗣之飛鴿家書滿二封，尺素傳情維繫跨郡血脈" },
  { id: "ach_steward_master", name: "大總管治家", desc: "運籌全族高效治家：使用一鍵集體督課、一鍵補派商鋪掌櫃或一鍵統修府邸建築累計滿二次" },
  { id: "ach_self_match", name: "良緣自薦", desc: "於飛鴿家書中核准成年子嗣自薦之世家良緣成全美事，或累計批覆族嗣家書滿三封" },
  { id: "ach_generation_poem", name: "玉牒排輩", desc: "於世家宗譜訂立世代傳承之宗族字輩詩並刻入玉牒，昭明長幼輩分與門庭法度" },
  { id: "ach_disaster_relief", name: "救災活民", desc: "於五季亂世親自主持撥銀或開倉放糧平息九州郡邑天災滿二次，澤被蒼生清望永流" },
  { id: "ach_ancestral_tablets", name: "牌位入祠", desc: "於世家宗祠親手製作並供奉先人靈位，慎終追遠永受陰德與聲望庇蔭" },
  { id: "ach_spy_network", name: "耳目遍九州", desc: "委任暗探密諜門客並親批調遣暗探密令累計滿三次，坐鎮深宅而洞悉天下風雲" },
  { id: "ach_famous_academy", name: "名山求學", desc: "率本人或族嗣親赴白鹿、岳麓、浣花等九州名山書院拜師進修滿二次，博采天下學脈" },
  { id: "ach_opera_troupe", name: "梨園清韻", desc: "於戲台花廳組建世家私家梨園戲班並排演傳世話本開戲滿二次，絲竹清歌傳譽九州" },
  { id: "ach_retired_statesman", name: "功成身退", desc: "官居要職上表告老致仕榮歸，留得門生故吏與太上老家主遺澤庇蔭後世子孫" },
  { id: "ach_guild_chairman", name: "九州商魁", desc: "派駐非在官族人或門客承接九州商會任務並登頂九州商會會長，執掌特產關稅與行市定價權" },
  { id: "ach_clan_library", name: "萬卷藏書", desc: "修築府邸藏書閣並入閣珍藏至少三部傳世典籍，啟用族嗣自動借閱以文脈傳家" },
  { id: "ach_retainer_advisor", name: "運籌幕府", desc: "舉薦高計謀家族門客出任九州望族或皇室幕僚，以智囊外交合縱連橫" },
  { id: "ach_pawn_master", name: "典當周轉", desc: "於城中當鋪實物典當珍品換現並於限期內贖回，或成功操作典當周轉累計滿二次" },
  { id: "ach_cadet_branch", name: "分房立戶", desc: "為成年非世子族嗣撥銀析產自立同姓別房門戶，開枝散葉形成聯宗世交外援" },
  { id: "ach_escort_master", name: "威震鏢局", desc: "透過鏢局保價或委派高武藝族嗣、門客隨行押運跨郡商隊並圓滿凱旋累計滿二次" },
  { id: "ach_imperial_decree_match", name: "御賜良緣", desc: "以皇親或高官勳爵之尊上表奏請天子下旨為族中成年子嗣賜婚九州望族，天潢作媒光耀門庭" },
  { id: "ach_grand_hunt", name: "秋獮射鵰", desc: "率領族中子弟、配偶或門客赴圍場狩獵騎射累計滿二次，弓馬傳家並滿載山珍入庫" },
  { id: "ach_censor_inspector", name: "巡按清風", desc: "以重臣身份或藉族官脈絡奉旨巡按九州郡縣、清查財政與吏治累計滿二次，威震官場" },
  { id: "ach_bumper_harvest", name: "五穀豐登", desc: "為家族郊外農莊細調三業配比並施用季節一鍵肥田累計滿二次，倉廩豐實惠澤鄉里" },
  { id: "ach_court_fellowship", name: "朝堂同寅", desc: "每月設席宴請朝中官員同僚、滿足席間所需並厚結官場同寅累計滿二次，滿朝皆故舊" },
  { id: "ach_home_banquet_affair", name: "醉臥花廳", desc: "於府中花廳設家宴款待朝堂同僚，酒酣耳熱間觸發並經歷一段刻骨銘心的醉夜秘情" },
  { id: "ach_mansion_garden", name: "園林勝境", desc: "於世家府邸修築至少三處園林雅景（影壁、牌坊、涼亭、銀杏、松柏或荷池），清雅環境澤被闔府" },
  { id: "ach_match_contest", name: "擂台招親", desc: "為家主本人或成年子弟舉辦世家比文／比武招親大會，以才武擇良緣並震動九州門閥" },
  { id: "ach_master_brewer", name: "蘭陵美酒", desc: "於世家私家釀酒坊釀造陳年黃酒、紅曲酒或菊花酒並與西域酒商議價或留窖犒賞累計滿二次" },
  { id: "ach_imperial_memorial", name: "鐵面奏疏", desc: "於朝堂上呈御前奏摺請兵收復失郡或彈劾敵對世家累計滿二次，威震洛京朝野" },
  { id: "ach_teahouse_salon", name: "清茶結客", desc: "於城中茶肆雅座品茗交遊、廣結市井商賈與世家名士累計滿三次，坐擁九州人脈" },
  { id: "ach_famous_steeds", name: "駿馬千金", desc: "於九州騾馬市為家主、子嗣或門客伴侶購置至少二匹名駒入廄馴養，威震獵場與軍陣" },
  { id: "ach_fief_reclaim", name: "開疆闢土", desc: "於爵位封邑徵調民夫夷山闢田、開湖植林或收編流民入營累計滿二次，經營鐵桶基業" },
  { id: "ach_imperial_selection", name: "椒房承恩", desc: "舉薦族中絕色俊彥子嗣赴洛京參與皇家君侍選秀並獲封宮廷位分，從此與天家深結殊榮" },
  { id: "ach_temple_blessing", name: "香火鼎盛", desc: "於府邸或郡城文廟、武廟及財神廟虔誠上香禮拜求籤累計滿三次，神明庇佑文武財運亨通" },
  { id: "ach_governor_builder", name: "良牧興城", desc: "主政本郡期間營建民生民房、招標商鋪或修繕城防公署累計滿二次，百廢俱興、本郡商鋪繁榮日盛" },
  { id: "ach_private_prison", name: "鐵牢問獄", desc: "於府中私獄地牢緝拿敵族細作、山匪眼線或勒索地痞並審訊、索贖或移交法辦累計滿二次，威懾宵小" },
  { id: "ach_school_master", name: "杏壇名師", desc: "於家族私塾延聘大儒名師或高才族親任主講先生並主持族學講席累計滿二次，書香武風代代相傳" },
  { id: "ach_iron_army", name: "甲堅兵利", desc: "強化私兵軍械甲冑累計達三階並佈署九州私兵駐防大營，精兵強將拱衛門庭與封邑" },
  { id: "ach_just_magistrate", name: "青天明鏡", desc: "奉命親審州郡官場吏治大案並完成裁斷結案累計滿二次，明斷是非威震官場" },
  { id: "ach_trade_network", name: "貨通九州", desc: "透過外郡別院遠程聯鎖調撥跨郡特產貨殖累計滿三次，足不出戶盡攬九州商利" },
  { id: "ach_war_patron", name: "勤王護國", desc: "於亂世籌措軍糧、捐輸軍餉或遣私兵協防叛亂州郡累計滿二次，忠義威望震動洛京" },
  { id: "ach_clan_apothecary", name: "岐黃丹房", desc: "於世家藥廬開爐自煉常備傷藥、安胎飲或秘方丹藥累計滿二次，自給自足惠澤全族" },
  { id: "ach_grand_rites", name: "冠禮壽典", desc: "於宗祠為成年子嗣舉辦加冠定字大禮或為家主設整壽賀壽大典累計滿二次，禮樂傳家名動九州" },
  { id: "ach_personal_guard", name: "貼身親衛", desc: "委任武藝超群（≥65）之忠心門客、伴侶或成年子嗣出任家主貼身親衛並備妥府中護衛，亂世護駕無虞" },
  { id: "ach_ancestral_funeral", name: "慎終追遠", desc: "為故去先祖或辭世族人操辦宗族治喪歸葬與神道墓誌碑刻大典，仁孝傳家威望遠播" },
  { id: "ach_ally_coalition", name: "合縱聯軍", desc: "憑九州商盟或歃血盟約持虎符向友好世家借兵協戰或聯軍平叛累計滿二次，合縱連橫威震藩鎮" },
  { id: "ach_hereditary_patron", name: "恩蔭門生", desc: "憑高官爵位奏請聖上為成年子嗣「恩蔭補官」免試入仕，或調動出師門生故吏奧援朝商軍務累計滿二次" },
  { id: "ach_seasonal_banquets", name: "四季雅集", desc: "於府邸宴會閣舉辦賞花宴、賞荷詩會、重陽賞菊雅集或闔府團圓家宴累計滿三次，風雅名震九州" },
  { id: "ach_farm_procurement", name: "農政巨擘", desc: "憑名下郊外農莊承辦朝廷軍糧與江南織造等直供採辦大單累計滿二次，倉廩雄厚聞名朝野" },
  { id: "ach_shadow_intel", name: "耳目通天", desc: "依託暗探情報總司掌握九州動向並執行季節暗樁反制密令累計滿二次，運籌帷幄決勝千里" },
  { id: "ach_canal_tycoon", name: "漕運巨擘", desc: "於九州大運河籌組官鹽、綢緞或軍糧包船水運船隊並順利回航累計滿二次，水陸貨殖冠絕天下" },
  { id: "ach_cultural_patron", name: "風雅宗師", desc: "主持世家古玩書畫雅鑒、珍玩拍賣或名山清茗論道會累計滿二次，雅望清名傳誦九州士林" },
  { id: "ach_child_jinshi", name: "一門進士", desc: "族中子嗣考取進士金榜題名，成就世家一門簪纓盛景" },
  { id: "ach_branch_out", name: "開枝散葉", desc: "為族中成年子嗣操辦外娶聯姻，廣開世家支脈" },
  { id: "ach_branch_adopt", name: "過繼承祧", desc: "於宗祠過繼旁系支脈俊彥子弟承續世家香火" },
  { id: "ach_study_companion", name: "世家伴讀", desc: "邀約九州他族或市井非異瞳幼裔入府伴讀切磋，廣結世家下代香火情誼" },
  { id: "ach_secret_tryst", name: "暗香密約", desc: "避開世俗耳目與心動之人赴紅塵密約，留下刻骨銘心的私密情緣" },
  { id: "ach_allure_shield", name: "玄影護駕", desc: "訓練貼身玄影暗衛隨行護駕，於亂世中守護家主免遭強擄與宵小輕薄" },
  { id: "ach_grand_estate", name: "鐘鳴鼎食", desc: "將破敗祖宅自斷壁殘垣逐步擴建至「柱國華府」之氣象，光耀百年門庭" },
  { id: "ach_treasury", name: "義莊厚積", desc: "宗族族庫義莊存銀突破一千兩，亂世基業穩固" },
  { id: "ach_many_officials", name: "一門簪纓", desc: "保舉族中成年子嗣或門客出仕為官，成就一門多官盛景" },
  { id: "ach_clan_ally", name: "合縱連橫", desc: "透過門閥外交與九州名門締結商盟互市" },
  { id: "ach_blood_pact", name: "歃血會盟", desc: "於亂世與九州名門締結「歃血守望盟約」，休戚與共抵禦諸藩烽煙" },
  { id: "ach_retainer_team", name: "門客滿堂", desc: "延攬並委任三名以上家族門客各司其職" },
  { id: "ach_gen2", name: "薪火相傳", desc: "完成世代交替，由第二代家主接掌宗族" },
  { id: "ach_gen3", name: "三世簪纓", desc: "家族延續至第三代以上" },
  { id: "ach_gen5", name: "五世其昌", desc: "家族薪火綿延傳承至第五代以上，枝繁葉茂屹立亂世" },
  { id: "ach_gen10", name: "十代巨族", desc: "家族歷經十代以上家主承續不絕，成就名副其實的百年門閥" },
  { id: "ach_gen15", name: "十五世望族", desc: "家族跨越多朝綿延十五代以上仍巍然長存，鑄就萬世世家史詩" },
  { id: "ach_revenge", name: "血債血償", desc: "查明滅門真相並昭雪血仇" },
  { id: "ach_wealth10k", name: "富甲一郡", desc: "家族現銀突破一萬兩" },
  { id: "ach_relics6", name: "風月琳瑯", desc: "收藏六件以上紅塵秘器" },
  { id: "ach_banquet", name: "高朋滿座", desc: "在府邸戲台花廳舉辦世家雅宴" },
  { id: "ach_friendship_bond", name: "知交滿天下", desc: "與任一位性格名流完成「生死託付（友誼 90）」專屬友誼階段事件，肝膽相照" },
  { id: "ach_emperor", name: "問鼎九州", desc: "家族晉升為「萬世帝族」" }
];

const ENDINGS = [
  { id: "end_dynasty", name: "萬世帝族 · 乾坤獨斷", cond: "家族晉升萬世帝族並昭雪滅門血仇" },
  { id: "end_chancellor", name: "一門三宰相 · 柱國名門", cond: "官至正一品宰相且子嗣滿堂" },
  { id: "end_prince", name: "四世兩封王 · 鐵血世家", cond: "封郡王爵位、手握重兵平定亂世" },
  { id: "end_pure_love", name: "一生一雙人 · 歲月靜好", cond: "僅守一人白頭偕老，兒孫承歡膝下" },
  { id: "end_harem", name: "紅塵醉夢 · 滿園春色", cond: "正側室及知己五人以上且後宅和睦" },
  { id: "end_merchant", name: "陶朱再現 · 富可敵國", cond: "資產商鋪遍布九州，富甲天下" },
  { id: "end_revenge_lone", name: "孤刃雪恨 · 隱逸江湖", cond: "手刃血仇後功成身退，浪跡山河" },
  { id: "end_ten_generations", name: "十代長青 · 百年門閥", cond: "家族薪火連綿傳承滿十代以上且血脈猶存，歷經數朝易鼎巍然不倒" },
  { id: "end_extinct", name: "香火斷絕 · 世家凋零", cond: "家主身故時宗族無成年繼承人" }
];

// Annual realm trends affecting grain yields, market prices, imperial exams, and military merit
const WORLD_TRENDS = [
  { id: "trend_harvest", name: "風調雨順 · 豐年", desc: "九州五穀豐登，農莊糧產與佃租 +25%，米糧行價趨穩。", farmMult: 1.25, shopMult: 1.05, examBonus: 0, meritMult: 1.0, priceBias: { good_tea: 0.92, good_wine: 0.92 } },
  { id: "trend_drought", name: "大旱糧荒 · 物價騰貴", desc: "北地乾旱導致糧食與藥材奇缺，農莊收成 -20%，然屯糧與醫藥行市大漲！", farmMult: 0.80, shopMult: 0.95, examBonus: 0, meritMult: 1.0, priceBias: { good_herb: 1.32, good_salt: 1.25 } },
  { id: "trend_exam", name: "天子開恩科 · 文風鼎盛", desc: "朝廷特開恩科廣納賢才，本年科舉錄取勝算 +10%，古籍與書肆利潤大增。", farmMult: 1.0, shopMult: 1.12, examBonus: 10, meritMult: 1.0, priceBias: { good_book: 1.30, good_tea: 1.15 } },
  { id: "trend_war", name: "邊關告警 · 軍功重賞", desc: "朔漠與亂匪紛起，平叛軍功與戰陣繳獲 +25%，太原精鐵價格飆升。", farmMult: 0.95, shopMult: 1.0, examBonus: 0, meritMult: 1.25, priceBias: { good_iron: 1.38, good_herb: 1.18 } },
  { id: "trend_trade", name: "海舶通商 · 百業興旺", desc: "漕運與南海商路暢通無阻，城中商鋪月利 +20%，絲綢明玉銷路極旺。", farmMult: 1.05, shopMult: 1.20, examBonus: 0, meritMult: 1.0, priceBias: { good_silk: 1.26, good_jade: 1.28 } },
  { id: "trend_snow", name: "瑞雪兆豐 · 宗族祥瑞", desc: "寒冬瑞雪壓疫，全族每月聲望與和睦度額外提升，酒肆與香粉行市走高。", farmMult: 1.10, shopMult: 1.08, examBonus: 4, meritMult: 1.05, priceBias: { good_wine: 1.24, good_silk: 1.14 } }
];

// Seasonal traditional Chinese clan festivals (auto-triggered on festival day, also available manually)
const SEASONAL_FESTIVALS = {
  1: { id: "fest_lantern", day: 15, name: "上元燈會", cost: 80, desc: "火樹銀花夜，攜心儀之人或族人賞花燈猜燈謎，增進情緣與聲望。", rep: 6, mood: 8, aff: 8 },
  3: { id: "fest_qingming", day: 18, name: "清明祭祖", cost: 60, desc: "修葺祖墳、焚香告慰先考先父英靈，穩固家族風水與後宅和睦。", rep: 6, mood: 7, aff: 4 },
  5: { id: "fest_dragonboat", day: 5, name: "端午賽舟", cost: 75, desc: "江岸競渡、懸艾草佩香囊，驅除瘴癘傷病並提振族中武風。", rep: 6, mood: 7, aff: 6 },
  8: { id: "fest_midautumn", day: 15, name: "中秋團圓宴", cost: 110, desc: "明月當空共品桂花釀，犒賞正室側君、門客與子嗣，合族融融。", rep: 6, mood: 9, aff: 7 },
  12: { id: "fest_newyear", day: 28, name: "除夕守歲派歲銀", cost: 130, desc: "歲末給全府僕役、門客與子嗣發放壓歲紅封，祈願來年門庭更盛。", rep: 6, mood: 8, aff: 8 }
};

// First-birthday ceremony (Zhuazhou) items for young clan children (age 1-5)
const ZHUAZHOU_ITEMS = [
  { id: "zz_brush", name: "紫毫玉筆", stat: "lit", bonus: 8, desc: "抓中玉筆，預示來日文思泉湧、科舉登科（文才 +8）。" },
  { id: "zz_sword", name: "桃木長劍", stat: "mar", bonus: 8, desc: "抓中木劍，預示來日武略超群、封侯拜將（武藝 +8）。" },
  { id: "zz_abacus", name: "翡翠算盤", stat: "com", bonus: 8, desc: "抓中算盤，預示來日善理貨殖、富甲一方（商才 +8）。" },
  { id: "zz_flute", name: "白玉長簫", stat: "art", bonus: 8, desc: "抓中長簫，預示來日風雅絕塵、藝貫九州（藝才 +8）。" },
  { id: "zz_tally", name: "玄鐵兵符", stat: "sch", bonus: 8, desc: "抓中兵符，預示來日神機妙算、運籌帷幄（計謀 +8）。" },
  { id: "zz_sachet", name: "紅燭香囊", stat: "cha", bonus: 6, lucBonus: 5, desc: "抓中香囊，預示來日風華絕代、貴人桃花不絕（魅力 +6、幸運 +5）。" }
];

// Clan school directed education tracks for children (age 5-17)
const CHILD_EDUCATE_TRACKS = [
  { id: "trk_lit", name: "科舉文脈", stat: "lit", secStat: "sch", cost: 60, desc: "延請大儒講授經史策論，主升文才與計謀。" },
  { id: "trk_mar", name: "將門武脈", stat: "mar", secStat: "luc", cost: 60, desc: "於演武場習劍騎射，主升武藝與氣運膽識。" },
  { id: "trk_com", name: "商賈財脈", stat: "com", secStat: "sch", cost: 60, desc: "隨商號掌櫃核查行市帳冊，主升商才與計謀。" },
  { id: "trk_art", name: "琴棋雅韻", stat: "art", secStat: "cha", cost: 60, desc: "修習古琴丹青與禮儀風度，主升藝才與魅力。" },
  { id: "trk_sch", name: "權謀暗脈", stat: "sch", secStat: "lit", cost: 60, desc: "研習縱橫官場與世家制衡之術，主升計謀與文才。" }
];

// Functional retainer duties so recruited retainers deliver real strategic value
const RETAINER_DUTIES = {
  none: { id: "none", name: "閒居候命", desc: "暫未分派實職，僅日常隨侍。" },
  steward_shop: { id: "steward_shop", name: "商號總管", desc: "督理家族商鋪與農莊帳目，每月提升全體產業利潤（依商才加成）。" },
  tutor: { id: "tutor", name: "族學西席", desc: "坐鎮家族私塾授課，每月助益全體幼童少年成長並加速家主讀書。" },
  spy: { id: "spy", name: "暗探密諜", desc: "遊走茶肆暗市，每月有高機率自動探得血仇線索或商道情報。" },
  guard_captain: { id: "guard_captain", name: "護院教頭", desc: "操練府邸護院與私兵，沙場對決戰力永久大幅加成並抵禦匪探。" }
};

// Five Dynasties & Sixteen Kingdoms rotating political regimes with tangible everyday clan & market impact
const DYNASTY_ERAS = [
  { id: "era_liang", name: "後梁紛爭", subtitle: "五季初亂 · 十六藩鎮割據", desc: "大淵崩解，中原藩鎮稱帝、四方諸侯林立，胡漢交鋒十室九空。", salaryMult: 1.0, shopMult: 1.0, examBonus: 0, meritMult: 1.05, raidMult: 1.05, upkeepMult: 1.0, grainPriceMult: 1.08, effectText: "米糧微漲 +8% · 政績 +5% · 盜匪略增" },
  { id: "era_jin", name: "河東晉興", subtitle: "沙陀鐵騎南下 · 汴洛易主", desc: "太原鐵騎越過太行，中原兵戈四起，北方士族紛紛攜族南渡。", salaryMult: 0.95, shopMult: 0.94, examBonus: 0, meritMult: 1.18, raidMult: 1.18, upkeepMult: 1.06, grainPriceMult: 1.16, effectText: "戰時米糧 +16% · 商鋪 -6% · 官俸 -5% · 軍政 +18%" },
  { id: "era_han", name: "漢周更迭", subtitle: "兵強馬壯者為天子", desc: "天子如走馬燈般更替，唯有築牢塢堡、廣積糧草與私兵之世家方能長存。", salaryMult: 0.90, shopMult: 1.02, examBonus: 0, meritMult: 1.22, raidMult: 1.12, upkeepMult: 1.08, grainPriceMult: 1.12, effectText: "易代官俸 -10% · 宅防費 +8% · 軍政升遷 +22%" },
  { id: "era_nantang", name: "衣冠南渡", subtitle: "南北對峙 · 江南偏安", desc: "北地烽火未歇而江南文風鼎盛，丹陽、廣陵與蜀郡商路繁華。", salaryMult: 1.05, shopMult: 1.12, examBonus: 6, meritMult: 0.96, raidMult: 0.85, upkeepMult: 0.96, grainPriceMult: 0.94, effectText: "江南商鋪 +12% · 科舉 +6% · 官俸 +5% · 米糧趨穩" },
  { id: "era_wuhu", name: "胡漢爭雄", subtitle: "朔漠南侵 · 十六國烽煙", desc: "邊關軍情十萬火急，節度使重賞軍功，草莽英雄與舊族並起。", salaryMult: 0.92, shopMult: 0.92, examBonus: -2, meritMult: 1.25, raidMult: 1.25, upkeepMult: 1.10, grainPriceMult: 1.22, effectText: "烽煙米糧 +22% · 商鋪 -8% · 軍政 +25% · 匪警大增" }
];

// 4 Romantic Outing Spots for slow-burn emotional cultivation (once per month per NPC)
const ROMANTIC_DATE_SPOTS = [
  { id: "date_boat", name: "秦淮畫舫 · 泛舟夜話", cost: 35, stamina: 7, aff: 9, syn: 8, mood: 7, stat: "art", statGain: 1, desc: "明月照江波，於畫舫絲竹間並肩小酌訴心曲（友誼/愛戀漸增、默契+8、藝才+1）。" },
  { id: "date_flower", name: "曲院賞梅 · 執手對弈", cost: 20, stamina: 7, aff: 8, syn: 6, mood: 7, harmony: 6, stat: "lit", statGain: 1, desc: "疏影暗香下棋枰相對，溫雅閒適最增內宅和睦（友誼/愛戀漸增、文才+1、和睦+6）。" },
  { id: "date_lantern", name: "長街燈市 · 並肩看花燈", cost: 25, stamina: 7, aff: 8, syn: 6, mood: 8, affPts: 8, stat: "cha", statGain: 1, desc: "繁燈如晝人潮熙攘，暗中十指相扣添情意（友誼/愛戀漸增、情意+8、魅力+1）。" },
  { id: "date_spring", name: "山莊暖泉 · 雲霧談心", cost: 50, stamina: 7, aff: 7, syn: 8, mood: 8, desire: 7, health: 6, harmony: 8, desc: "碧水氤氳洗盡塵勞，貼耳細語情意翻湧（友誼/愛戀深增、情動+7、默契+8、健康+6）。" }
];

// Personalized love keepsakes matched to NPC temperament families
const LOVE_TOKENS_BY_GROUP = {
  "溫潤與書卷氣": "羊脂並蒂玉珮",
  "剛毅與威武感": "青釭雙穗劍繐",
  "清冷與出塵系": "霜雪玉簪同心結",
  "邪魅、陰柔與複雜氣質": "沉水紅綃並蒂囊"
};

// 4 Post-Marriage Daily/Monthly Rituals exclusive to living Spouses & Side Consorts
const MARRIED_LIFE_ACTIONS = [
  { id: "mact_pillow_talk", name: "枕畔夜話 · 紅燭交心", cost: 0, stamina: 8, aff: 8, syn: 7, harmony: 8, mood: 7, stat: "sch", statGain: 1, desc: "倚枕細訴朝堂政事與心底牽掛，心意相通（友誼/愛戀漸增、默契+7、和睦+8、心情+7、計謀+1）。" },
  { id: "mact_co_manage", name: "共理中饋 · 墨韻添香", cost: 0, stamina: 7, aff: 7, syn: 6, harmony: 8, mood: 6, silverGain: 35, stat: "com", statGain: 1, desc: "與枕邊人同核府邸帳冊並理順產業，省費得銀+35兩（伴侶商才≥75額外+35兩，友誼/愛戀漸增、和睦+8）。" },
  { id: "mact_brow_paint", name: "描眉束髮 · 暖閣溫情", cost: 0, stamina: 8, aff: 9, syn: 7, harmony: 7, desire: 7, affPts: 8, mood: 7, stat: "art", statGain: 1, desc: "晨起親手為伴侶束冠簪髮、理袖添香，溫存滿室（友誼/愛戀漸增、情動+7、和睦+7、情意+8、藝才+1）。" },
  { id: "mact_family_meal", name: "合家小膳 · 闔府團圓", cost: 30, stamina: 8, aff: 8, syn: 6, harmony: 7, mood: 8, health: 5, familyKids: true, desc: "備家常溫馨小菜與伴侶及府中異瞳子嗣同敘天倫（友誼/愛戀漸增、和睦+7、健康+5，在府子嗣好感+6、文藝+1）。" }
];

// 8 Zero-Silver Workplaces calibrated to realistic ancient chaotic-era livelihood wages with interactive workplace events
const WORK_GIGS = [
  {
    id: "gig_scribe", name: "書肆抄經代書", place: "翰墨書肆",
    stat: "lit", secStat: "art", stamina: 9, basePay: 5, grainReward: 0,
    risk: 0, heavyForPregnant: false, occMatch: ["occ_storyteller", "occ_pawnbroker", "occ_healer", "occ_noble"],
    clueChance: 0.03, allureGain: 0, cleanRepDelta: 1,
    desc: "替書肆抄錄經史、代街坊寫家書訴狀。亂世潤筆微薄但清淨穩當，依文才結薪並增文才 +1（易遇墨漬賠書或雅客賞字事件）。"
  },
  {
    id: "gig_dock", name: "碼頭糧行扛包", place: "漕運碼頭",
    stat: "mar", secStat: "com", stamina: 9, basePay: 4, grainReward: 3,
    risk: 0, heavyForPregnant: true, occMatch: ["occ_graincloth", "occ_peddler"],
    clueChance: 0.02, allureGain: 0, cleanRepDelta: 1,
    desc: "於漕運碼頭卸船扛糧包，掙的是血汗腳錢但管飯並發粗糧 3 擔，可解燃眉斷糧之急並練武藝 +1（孕期忌行，偶遇把頭剋扣或驟雨搶糧）。"
  },
  {
    id: "gig_tavern", name: "酒樓茶肆跑堂說書", place: "清風茶肆",
    stat: "art", secStat: "cha", stamina: 9, basePay: 5, grainReward: 1,
    risk: 0, heavyForPregnant: false, occMatch: ["occ_storyteller", "occ_beggar"],
    clueChance: 0.06, allureGain: 1, cleanRepDelta: 0,
    desc: "端茶遞水兼說段前朝逸聞，工錢雖薄但包餐餘糧 1 擔，並偶可於茶客隻言片語間聽聞市井外圍風聲（偶遇醉漢挑釁或隔牆密語）。"
  },
  {
    id: "gig_apothecary", name: "藥鋪碾藥學徒", place: "濟世藥堂",
    stat: "lit", secStat: "sch", stamina: 9, basePay: 5, grainReward: 0,
    risk: 0, heavyForPregnant: false, occMatch: ["occ_healer", "occ_diviner"],
    clueChance: 0.02, allureGain: 0, cleanRepDelta: 1,
    desc: "替坐堂郎中炮製草藥、謄寫藥方。學徒月錢微薄但能順帶調理氣血（健康 +3），偶獲掌櫃贈藥或遇錯藥驚魂。"
  },
  {
    id: "gig_pawn_clerk", name: "牙行當鋪鑑寶幫工", place: "長街當鋪",
    stat: "com", secStat: "sch", stamina: 9, basePay: 7, grainReward: 0,
    risk: 0, heavyForPregnant: false, occMatch: ["occ_pawnbroker", "occ_broker"],
    clueChance: 0.04, allureGain: 0, cleanRepDelta: 0,
    desc: "替當鋪與牙行估價典當器物、核對房田契紙。薪資略勝苦力、商才 +1，偶遇贗玉典當爭執或撿漏藏寶圖殘片。"
  },
  {
    id: "gig_escort", name: "亂世鏢局護商押運", place: "龍門鏢局",
    stat: "mar", secStat: "sch", stamina: 9, basePay: 14, grainReward: 2,
    risk: 0.30, heavyForPregnant: true, occMatch: ["occ_general", "occ_thug", "occ_bandit"],
    clueChance: 0.06, allureGain: 0, cleanRepDelta: 1,
    desc: "五代官道多匪，走鏢拿命換錢故酬銀最高！勝算依武藝與計謀檢定，安抵得酬＋武藝 +2＋聲望 +4；遇伏敗退將受傷並僅得微薄撫卹（孕期忌行）。"
  },
  {
    id: "gig_music_hall", name: "松竹館清音伴奏獻藝", place: "松竹風月閣",
    stat: "art", secStat: "cha", stamina: 9, basePay: 11, grainReward: 0,
    risk: 0, heavyForPregnant: false, occMatch: ["occ_courtesan", "occ_gambler", "occ_storyteller", "occ_noble"],
    clueChance: 0.04, allureGain: 3, cleanRepDelta: -2,
    desc: "憑異瞳姿色與琴藝戴紗伴奏清唱（賣藝守身、堅守元陽處子）。纏頭賞銀較尋常工坊優渥且艷名漸起，唯易引權貴滋擾並微損清譽 -2。"
  },
  {
    id: "gig_yamen_clerk", name: "藩鎮幕府刀筆書吏", place: "郡守衙門",
    stat: "lit", secStat: "sch", stamina: 9, basePay: 10, grainReward: 0,
    risk: 0, heavyForPregnant: false, reqLit: 40, occMatch: ["occ_broker", "occ_storyteller", "occ_official", "occ_general"],
    clueChance: 0.05, allureGain: 0, cleanRepDelta: 2,
    desc: "須文才達 40 或具秀才功名方可應聘。替節度使與郡衙起草公文軍報，工薪體面兼得政績 +8、清譽 +2，偶遇胥吏徇私誘惑。"
  }
];

// 4 Permanent Multi-Generation Clan Heirlooms housed in the Ancestral Hall (Lv.2+)
const CLAN_HEIRLOOMS = [
  {
    id: "hl_jade_seal",
    name: "傳世玄玉家主印",
    cost: 450,
    reqText: "家族聲望達 500 以上",
    desc: "墨玉精雕盤龍族印，永鎮宗祠：每月固定聲望 +5、清譽 +2，且與九州各世家外交修好與會盟成效 +20%。"
  },
  {
    id: "hl_inkstone",
    name: "端溪龍尾傳家硯",
    cost: 420,
    reqText: "家主文才 ≥ 70 或藏書閣 Lv.2+",
    desc: "前朝名匠端溪古硯，書香傳家：全族科舉高中勝算永久 +5%、家主攻讀經史進度 +15%，每逢新年全體在世子嗣文才 +1。"
  },
  {
    id: "hl_abacus",
    name: "紫檀黃金如意算盤",
    cost: 420,
    reqText: "家主商才 ≥ 70 或名下商鋪 ≥ 2 間",
    desc: "百年老紫檀嵌金珠算盤，貨殖興家：全體商鋪與農莊月利永久 +8%，九州貨殖行市進貨單價永久 -5%。"
  },
  {
    id: "hl_blade",
    name: "鎮宅玄鐵龍淵劍",
    cost: 480,
    reqText: "家主武藝 ≥ 70 或私兵達 100 人",
    desc: "百煉玄鐵龍紋重劍，鎮宅辟匪：沙場與切磋戰力永久 +7、私兵士氣每月 +3，並令未設防祖宅遭亂匪夜劫機率 -25%。"
  }
];

// 4 Chaotic-Era Cross-Prefecture Clan Caravan Trade Routes (monthly dispatch)
const CARAVAN_ROUTES = [
  {
    id: "route_canal", name: "江南漕運絲茶線", path: "丹陽 ⇄ 廣陵",
    capital: 120, minReturn: 175, maxReturn: 225, baseSafe: 76,
    repGain: 8, comGain: 1, meritGain: 0, grainBonus: 0, treasureChance: 0,
    desc: "沿江南運河往來丹陽與廣陵，水路安穩、本小利穩，最宜初興世家穩定生財。"
  },
  {
    id: "route_shu", name: "蜀道錦藥古棧線", path: "蜀郡 ⇄ 南郡",
    capital: 220, minReturn: 335, maxReturn: 420, baseSafe: 66,
    repGain: 6, comGain: 2, meritGain: 0, grainBonus: 12, treasureChance: 0.12,
    desc: "翻越巴蜀棧道販運蜀錦與滇南靈藥，獲利豐厚並順帶購回粗糧 +12 擔。"
  },
  {
    id: "route_north", name: "河東精鐵軍需線", path: "太原 ⇄ 三川",
    capital: 320, minReturn: 510, maxReturn: 640, baseSafe: 56,
    repGain: 7, comGain: 2, meritGain: 6, grainBonus: 6, treasureChance: 0.18,
    desc: "深入河東藩鎮押運精鐵軍械與草料，風險頗高然厚利兼得軍功 +6（宜備護院暗衛）。"
  },
  {
    id: "route_sea", name: "南海海舶明玉線", path: "南海 ⇄ 會稽",
    capital: 420, minReturn: 690, maxReturn: 880, baseSafe: 50,
    repGain: 7, comGain: 2, meritGain: 0, grainBonus: 0, treasureChance: 0.35,
    desc: "結伴海舶南下番禺販運明珠翡翠與異香，暴利驚人，更有高機率淘回藏寶殘片或稀世秘器！"
  }
];

// Imperial Court Factions for chaotic Five Dynasties political maneuvering
const COURT_FACTIONS = [
  {
    id: "fac_none", name: "孤臣中立 · 不黨不偏",
    perk: "維持清譽 ≥ 50 時每月朝廷忌憚額外多降 -1（共 -3/月），免受黨爭牽連。",
    actionName: null, actionDesc: ""
  },
  {
    id: "fac_qingliu", name: "清流文官派 · 翰林御史集團",
    perk: "每月清譽 +3、全族科舉勝算 +4%、朝堂策論戰力 +8。",
    actionName: "聯名清議舉薦 (40兩 · 7體力)",
    actionDesc: "聯絡翰林與言官同僚互相舉譽：政績 +7、聲望 +6、清譽 +4、朝廷忌憚 -5。"
  },
  {
    id: "fac_junzhen", name: "藩鎮軍勳派 · 節度將門集團",
    perk: "每月私兵士氣 +4、沙場戰力 +7、平叛軍功 +15%。",
    actionName: "軍鎮互保演兵 (40兩 · 7體力)",
    actionDesc: "與邊關節度將門合營協防：軍功 +8、私兵士氣 +8、軍糧 +15 擔。"
  },
  {
    id: "fac_shangfa", name: "漕運商閥派 · 戶部鹽鐵集團",
    perk: "全體商鋪與農莊月利 +8%、行市出貨市稅減半（若未全免）。",
    actionName: "批領鹽引官票 (40兩 · 7體力)",
    actionDesc: "藉戶部鹽鐵人脈批領官鹽專引套現：實賺白銀 +95～140 兩、商才 +2（忌憚微增 +2）。"
  }
];

// Annual Imperial Court Contributions (chaotic-era grain relief, war chest, or troop deployment)
const IMPERIAL_TRIBUTES = [
  {
    id: "trib_grain", name: "開倉輸糧 · 賑濟京畿",
    costLabel: "存糧 60 擔 · 8 體力",
    desc: "於亂世荒年捐出六十擔存糧解京畿民困：聲望 +8、清譽 +7、政績 +7、朝廷忌憚 -7。"
  },
  {
    id: "trib_silver", name: "捐輸軍餉 · 勤王助邊",
    costLabel: "白銀 380 兩 · 8 體力",
    desc: "慷慨捐銀三百八十兩充作朔邊軍餉：軍功 +7、聲望 +7、權勢 +8、朝廷忌憚 -7。"
  },
  {
    id: "trib_troops", name: "撥遣義勇 · 戍邊勤王",
    costLabel: "撥出私兵 40 名（需現有≥60） · 8 體力",
    desc: "抽調四十名精銳私兵北上勤王協防：軍功 +7、聲望 +8、權勢 +7、朝廷忌憚 -7。"
  }
];

// 6 Multi-Generation Clan Antiques & Masterpieces collected at monthly auctions
const CLAN_ANTIQUES = [
  {
    id: "ant_lanting", name: "《蘭亭序唐摹本》", cost: 280, category: "法帖",
    desc: "貞觀御府雙鉤廓填墨寶，懸於書齋：家主攻讀經史進度 +10%、每月聲望 +2。"
  },
  {
    id: "ant_bronze", name: "《商周青銅四羊方尊》", cost: 320, category: "禮器",
    desc: "古樸厚重之三代禮器，陳設宗祠正廳：每月聲望 +2、清譽 +1。"
  },
  {
    id: "ant_qin", name: "《焦尾古琴 · 冰絃》", cost: 260, category: "名琴",
    desc: "桐木焚餘名琴，音韻清越絕塵：家主琴棋書畫進度 +12%、每月情意 +3。"
  },
  {
    id: "ant_scroll", name: "《江山千里青綠圖》", cost: 340, category: "名畫",
    desc: "石青石綠設色長卷，觀之忘憂：每月心情 +2、後宅和睦 +2、聲望 +2。"
  },
  {
    id: "ant_sword", name: "《前朝錯金越王古劍》", cost: 360, category: "古兵",
    desc: "千年不鏽之錯金銘文青銅古劍：沙場戰力永久 +6、每月私兵士氣 +2。"
  },
  {
    id: "ant_jade", name: "《漢代雙龍白玉璧》", cost: 380, category: "古玉",
    desc: "和田羊脂玉雕穀紋雙龍璧，鎮宅生財：全體商鋪與農莊月利 +4%、每月聲望 +2。"
  }
];

// 4 Annual Clan Assembly Agendas presided over by the Family Head (once per year)
const CLAN_ASSEMBLY_AGENDAS = [
  {
    id: "asm_scholars", name: "興學考課 · 督課子嗣與門生",
    desc: "全體在世子嗣文才 +3、計謀 +2，在學門生修業進度 +3，家主文才 +2、聲望 +7。"
  },
  {
    id: "asm_audit", name: "清查帳目 · 整頓商鋪與農莊",
    desc: "嚴核外帳追回漏銀（120 兩＋每間商鋪 35 兩＋每座農莊 30 兩）、商才 +2、清譽 +4、政績 +6。"
  },
  {
    id: "asm_harmony", name: "家法聯歡 · 慰勞內宅與門客",
    desc: "正側室、門客與金蘭義兄弟好感各 +8、後宅和睦 +8、心情 +8、情意 +7。"
  },
  {
    id: "asm_defense", name: "整軍備荒 · 固守塢堡與私兵",
    desc: "合族籌備亂世戰備粗糧 +28 擔、私兵士氣 +7、軍功 +7、武藝 +2、聲望 +7。"
  }
];

// 4 Aristocratic Clan Apothecary Tonics (monthly brew; requires warm_spring Lv.1, shop_perfume, or main_hall Lv.2)
const CLAN_TONICS = [
  {
    id: "tonic_longevity", name: "千年參茸延壽膏", cost: 280, grainCost: 8, stamina: 7, supportsTarget: true,
    desc: "擇定家主本人、在世正側室或金蘭義兄弟進補：壽元上限永久 +5 歲（每人至多服 2 次，上限 +10 歲），並大補氣血與情誼。"
  },
  {
    id: "tonic_fetal", name: "玉露保脈安胎散", cost: 120, grainCost: 5, stamina: 7, supportsTarget: false,
    desc: "煉製兩瓶紫蘇安胎飲入庫，並即時為全府所有有孕之人（含家主與伴侶）穩固胎象 +8%、後宅和睦 +6。"
  },
  {
    id: "tonic_beauty", name: "九花駐春玉露丸", cost: 160, grainCost: 4, stamina: 7, supportsTarget: false,
    desc: "以九味靈花配蜜煉丸：家主健康 +8、盡祛傷病、心情 +8、魅力 +2、艷名 +4。"
  },
  {
    id: "tonic_marrow", name: "易筋洗髓固元湯", cost: 180, grainCost: 6, stamina: 7, supportsTarget: false,
    desc: "以虎骨靈芝熬煮藥湯浴身：家主體力直復 100、健康 +8、傷病歸零、武藝 +2、定力 +6。"
  }
];

// 4 Permanent Multi-Generation Fief Domain Estates (Lv.0-3 each; requires nobilityRank >= 1)
const FIEF_BUILDINGS = [
  {
    id: "fief_granary", name: "封邑常平義倉", baseCost: 220, maxLv: 3,
    desc: "每級每月穩產粗糧 +14 擔、家族聲望 +2，荒年旱災守住萬世糧本。"
  },
  {
    id: "fief_market", name: "封邑官督榷場", baseCost: 260, maxLv: 3,
    desc: "每級封地月入固定 +75 兩（受封地稅率加乘），跨郡商隊護商勝算每級 +3%。"
  },
  {
    id: "fief_armory", name: "封邑講武武備庫", baseCost: 280, maxLv: 3,
    desc: "每級私兵上限 +80 人、沙場決戰戰力 +4、每月私兵士氣 +2。"
  },
  {
    id: "fief_academy", name: "封邑文昌官學", baseCost: 240, maxLv: 3,
    desc: "每級每月政績 +5、聲望 +3、清譽 +1，全族科舉高中勝算每級 +1%。"
  }
];

// 2 Annual Nine-Provinces Grand Tournaments (Literary Salon & Martial Assembly; once per year)
const GRAND_TOURNAMENTS = [
  {
    id: "tour_literary", name: "九州清流詩畫大典", cost: 60, stamina: 8,
    desc: "會聚九州文壇泰斗與翰林名士，較量文才、藝才與魅力（藏書典籍、傳家硯、蘭亭序與古琴皆有加分）；奪魁賞銀 180 兩、聲望 +7、清譽 +8 並結交名流！"
  },
  {
    id: "tour_martial", name: "九州演武論劍盛會", cost: 60, stamina: 8,
    desc: "邀集十三郡藩鎮將門與豪傑比武論兵，較量武藝、計謀與神兵寶馬（兵法典籍、龍淵劍與越王古劍皆有加分）；奪魁賞銀 180 兩、聲望 +7、軍功 +7 並結交將門！"
  }
];

// 4 Clan Signature Craftsmanship Goods (monthly production; sell for premium silver or tribute to Imperial Court)
const CLAN_CRAFTS = [
  {
    id: "craft_tea", name: "雀舌御貢明前茶", cost: 80, grainCost: 6, stamina: 7,
    reqShop: "shop_tea", reqText: "需名下清風茶肆或郊外農莊", stat: "com",
    desc: "採擷江南頭春嫩芽炭火細焙，名門品茗首選（商才與清風茶肆等級決定特銷厚利）。"
  },
  {
    id: "craft_silk", name: "流光織金雲霞錦", cost: 110, grainCost: 4, stamina: 7,
    reqShop: "shop_cloth", reqText: "需名下錦繡布行或琳瑯珠寶行", stat: "art",
    desc: "以寸錦寸金古法織就流光雲紋錦緞，京華貴冑爭相重金求購（藝才與錦繡布行等級加乘）。"
  },
  {
    id: "craft_ink", name: "端溪松煙貢御墨", cost: 90, grainCost: 4, stamina: 7,
    reqShop: "shop_book", reqText: "需名下翰墨書肆或府邸藏書閣 Lv.1", stat: "lit",
    desc: "採千年老松煙配龍腦冰片搗製，墨色如漆入紙生香（文才與翰墨書肆等級加乘）。"
  },
  {
    id: "craft_wine", name: "百花玉露宮廷釀", cost: 100, grainCost: 10, stamina: 7,
    reqShop: "shop_perfume", reqText: "需名下玉露香粉店、松竹館或郊外農莊", stat: "cha",
    desc: "以精穀百花封壇窖藏，開壇十里飄香，無論豪宴特銷或呈貢御前皆極得聖心（魅力與香粉店等級加乘）。"
  }
];

// 4 Annual Clan Child Grand Tour / Apprenticeship Tracks (age >= 12, including grown heirs; once per year per child)
const CHILD_GRAND_TOURS = [
  {
    id: "ctour_academy", name: "名院游學", cost: 70, stamina: 7,
    desc: "赴嶽麓與白鹿洞名儒講院聽講切磋：子嗣文才 +3、藝才 +2、家族聲望 +6。"
  },
  {
    id: "ctour_border", name: "邊鎮歷練", cost: 70, stamina: 7,
    desc: "赴朔邊節度大營觀陣習武：子嗣武藝 +3、計謀 +2、家族軍功 +6。"
  },
  {
    id: "ctour_guild", name: "漕運商歷", cost: 70, stamina: 7,
    desc: "隨江南大商幫歷練貨殖採辦：子嗣商才 +3、計謀 +2，並替家族帶回紅利 +110 兩（淨賺 +40 兩）。"
  },
  {
    id: "ctour_court", name: "京華雅集", cost: 70, stamina: 7,
    desc: "赴洛京與金陵名門雅集廣結善緣：子嗣魅力 +2、藝才 +2、幸運 +2，隨機友族關係 +7、家族聲望 +7。"
  }
];

// 6 Permanent Multi-Generation Imperial Commemorative Plaques hung over the Clan Gate
const IMPERIAL_PLAQUES = [
  {
    id: "plaque_virtue", name: "「仁德傳家」御匾", cost: 180,
    reqText: "家主清譽 ≥ 75 且完成至少 1 次朝廷捐輸",
    desc: "天子嘉許仁善門風：每月永久聲望 +4、清譽 +2、朝廷忌憚額外 -1。"
  },
  {
    id: "plaque_scholar", name: "「書香簪纓」御匾", cost: 220,
    reqText: "家主官階達從五品 (Lv.5+) 或族中子嗣考中會試以上",
    desc: "翰林清望冠蓋海內：全族科舉高中勝算永久 +3%、每月政績 +5。"
  },
  {
    id: "plaque_martial", name: "「忠勇柱國」御匾", cost: 240,
    reqText: "家主封爵達開國縣子 (Lv.2+) 或已昭雪滅門血仇",
    desc: "御筆褒揚忠勇武德：沙場決戰戰力永久 +8、每月私兵士氣 +3、軍功 +5。"
  },
  {
    id: "plaque_commerce", name: "「陶朱遺風」御匾", cost: 220,
    reqText: "名下商鋪 ≥ 4 間或跨郡商隊凱旋 ≥ 2 次",
    desc: "金字勅匾譽滿商途：全體商鋪與農莊月利永久 +5%、每月聲望 +3。"
  },
  {
    id: "plaque_harmony", name: "「芝蘭玉樹」御匾", cost: 180,
    reqText: "在世子嗣 ≥ 3 人且後宅和睦 ≥ 80",
    desc: "天子賜匾讚頌家風清睦：每月後宅和睦 +4、心情 +3、情意 +4。"
  },
  {
    id: "plaque_legacy", name: "「萬世門閥」御匾", cost: 300,
    reqText: "家族位階達 6 階（名門望族）或已傳承至第 2 代以上",
    desc: "金龍御匾鎮守門庭百代：每月聲望 +6、權勢 +2，光耀天下九州！"
  }
];

// 3 Sequential Aristocratic Betrothal Rites (Three Letters & Six Etiquettes before formal wedding)
const BETROTHAL_RITES = [
  {
    id: "rite_nacai", step: 1, name: "納采問名 · 備雁合庚", cost: 60, stamina: 8, reqAff: 45, reqRite: null,
    affDiscount: 4, silverCredit: 0,
    desc: "遣媒攜雁禮交換雙方生辰八字庚帖：友誼 +6、愛戀 +8、對方宗族關係 +7、清譽 +4，並降此人提親門檻 -4。"
  },
  {
    id: "rite_naji", step: 2, name: "納吉納徵 · 下定玉璧", cost: 120, stamina: 8, reqAff: 45, reqRite: "rite_nacai",
    affDiscount: 6, silverCredit: 80,
    desc: "卜得吉兆並送去羊脂玉璧與蜀錦作大定：友誼 +8、愛戀 +7、默契 +8、聲望 +6、宗族關係 +7，累計降提親門檻 -10 並折抵大婚聘禮 80 兩！"
  },
  {
    id: "rite_qingqi", step: 3, name: "請期親迎 · 擇吉頒帖", cost: 90, stamina: 8, reqAff: 45, reqRite: "rite_naji",
    affDiscount: 0, silverCredit: 0,
    desc: "擇定黃道吉日並發放合巹大婚請柬：友誼 +6、愛戀 +7、和睦 +7、聲望 +6，且成親當日觸發「十里紅妝盛典」（額外聲望 +7、清譽 +7、親家關係 +8）！"
  }
];

// Sequential 3-step Side Consort induction ceremony (distinct from main spouse Six Rites)
const SIDE_CONSORT_RITES = [
  {
    id: "side_rite_post", step: 1, name: "遞送側帖 · 備禮問安", cost: 40, stamina: 6, reqAff: 30, reqRite: null,
    affDiscount: 4, silverCredit: 0,
    desc: "遣管事攜錦緞雙雁遞送納側婚帖，並向正室與雙方門戶稟明禮數：友誼 +5、愛戀 +6、清譽 +3、宗族關係 +6，降納側門檻 -4。"
  },
  {
    id: "side_rite_gifts", step: 2, name: "彩緞納徵 · 賜玉定名", cost: 70, stamina: 6, reqAff: 30, reqRite: "side_rite_post",
    affDiscount: 5, silverCredit: 50,
    desc: "送去雲錦彩緞、白玉佩環與名分文牒正式下定側席：友誼 +6、愛戀 +8、默契 +6、聲望 +8、宗族關係 +8，累計降納側門檻 -9 並折抵納側聘禮 50 兩！"
  },
  {
    id: "side_rite_tea", step: 3, name: "青廬敬茶 · 擇吉過門", cost: 55, stamina: 6, reqAff: 30, reqRite: "side_rite_gifts",
    affDiscount: 0, silverCredit: 0,
    desc: "擇吉日佈置偏院紅燭並備妥過門敬茶見禮儀仗：友誼 +5、愛戀 +8、後宅和睦 +7、聲望 +9，且納側當日觸發「青廬納側 · 敬茶過門盛儀」（額外聲望 +6、清譽 +6、和睦 +7、親家關係 +6，若有正室更增正室好感 +5）！"
  }
];

// 4 Permanent Multi-Generation Ancestral Cemetery & Memorial Monuments (inspired by House of Legacy cemetery & tablets)
const ANCESTRAL_TOMBS = [
  {
    id: "tomb_stele", name: "先祖神道碑林", cost: 160, stamina: 7,
    desc: "刻石銘記罹難先祖與歷代族人功業：每月永久聲望 +3、清譽 +2，且每多一座宗祠故去牌位額外月增聲望 +1（上限 +6）！"
  },
  {
    id: "tomb_cypress", name: "千歲松柏祖陵", cost: 220, stamina: 7,
    desc: "於龍脈吉地植松護陵、納氣聚福：每月永久後宅和睦 +3、心情 +3，且全族孕期每日胎象額外穩固 +0.15！"
  },
  {
    id: "tomb_tablet_hall", name: "紫檀功德牌位閣", cost: 280, stamina: 7,
    desc: "另闢紫檀飛簷專閣供奉歷代宗親牌位：全族科舉高中勝算永久 +3%、每月政績 +5！"
  },
  {
    id: "tomb_guardian", name: "守陵宗親義廬", cost: 240, stamina: 7,
    desc: "撥置守陵田廬派忠僕世守先塋：沙場戰力永久 +5、每月私兵士氣 +3，並令祖宅遭亂匪夜劫機率 -15%！"
  }
];

// 4 Permanent Multi-Generation Clan Mountain Mines & Salt Pans (inspired by House of Legacy mine exploration)
const CLAN_MINES = [
  {
    id: "mine_salt", name: "河東解池鹽場", cost: 420, stamina: 8, baseProfit: 85, repMonthly: 4,
    meritMonthly: 0, combatBonus: 0, affMonthly: 0,
    desc: "亂世硬通貨官鹽重地：每月穩產淨銀 +85 兩（受商才與財神廟加成）、聲望 +4！"
  },
  {
    id: "mine_iron", name: "太原赤鐵礦山", cost: 460, stamina: 8, baseProfit: 75, repMonthly: 2,
    meritMonthly: 12, combatBonus: 6, affMonthly: 0,
    desc: "鑄甲造兵之根本：每月穩產淨銀 +75 兩、軍功 +5、聲望 +2，沙場決戰戰力永久 +6！"
  },
  {
    id: "mine_copper", name: "丹陽青銅鑄錢礦", cost: 520, stamina: 8, baseProfit: 105, repMonthly: 3,
    meritMonthly: 0, combatBonus: 0, affMonthly: 0,
    desc: "江南鑄錢銅料富脈：每月穩產淨銀 +105 兩（受商才與財神廟加成）、聲望 +3！"
  },
  {
    id: "mine_jade", name: "藍田暖玉深脈", cost: 640, stamina: 8, baseProfit: 115, repMonthly: 7,
    meritMonthly: 0, combatBonus: 0, affMonthly: 5,
    desc: "貢御羊脂美玉名礦：每月穩產淨銀 +115 兩、聲望 +7、情意 +5，高門爭相求購！"
  }
];

// Moneyhouse (Qianzhuang) loan credit limits scaled by clan tier (inspired by House of Legacy bank loans)
const BANK_LOAN_CAPS = [0, 300, 500, 800, 1200, 1600, 2200, 2800, 3400, 4200];

// Controllable personality flaws eligible for reform via ancestral hall counseling or strict discipline
const REFORMABLE_FLAWS = ["揮金如土", "生性多疑", "愛財如命", "痴心偏執", "剛烈易怒", "貪戀美色", "不善言辭"];

// 6 Realm-wide Imperial Edicts rotated every 2 years (inspired by House of Legacy court edicts)
const IMPERIAL_EDICTS = [
  {
    id: "edict_grace_exam", name: "天子開恩科詔", shortEffect: "文武科舉勝算 +8% · 政績 +15%",
    examBonus: 8, martialExamBonus: 8, meritMult: 1.15, fiefMult: 1.0, farmMult: 1.0, shopMult: 1.0, upkeepMult: 1.0, troopCostMult: 1.0, hereditaryFief: false,
    desc: "陛下下詔特開恩科廣求賢才：全族文試與武試勝算額外 +8%，朝堂與衙門差事政績 +15%！"
  },
  {
    id: "edict_hereditary_fief", name: "恩准藩地世襲詔", shortEffect: "傳位爵位免降階 · 封地月入 +20%",
    examBonus: 0, martialExamBonus: 0, meritMult: 1.0, fiefMult: 1.20, farmMult: 1.0, shopMult: 1.0, upkeepMult: 1.0, troopCostMult: 1.0, hereditaryFief: true,
    desc: "天子念功臣世守疆土之勞，頒詔恩准爵位可由子嗣全額世襲不降階，且封地月入 +20%！"
  },
  {
    id: "edict_tax_remission", name: "仁政免農賦詔", shortEffect: "農莊佃租糧產 +25% · 府邸維護 -15%",
    examBonus: 0, martialExamBonus: 0, meritMult: 1.0, fiefMult: 1.0, farmMult: 1.25, shopMult: 1.0, upkeepMult: 0.85, troopCostMult: 1.0, hereditaryFief: false,
    desc: "朝廷輕徭薄賦與民休息：全郡農莊佃租與糧產 +25%，府邸日常維護開銷 -15%！"
  },
  {
    id: "edict_martial_levy", name: "崇武尚功詔", shortEffect: "武科勝算 +10% · 軍功 +25% · 兵餉 -20%",
    examBonus: 0, martialExamBonus: 10, meritMult: 1.0, milMeritMult: 1.25, fiefMult: 1.0, farmMult: 1.0, shopMult: 1.0, upkeepMult: 1.0, troopCostMult: 0.80, hereditaryFief: false,
    desc: "邊鎮烽煙未息，聖上重賞武勇：全族武科勝算 +10%、平叛與從軍軍功 +25%、私兵月餉 -20%！"
  },
  {
    id: "edict_trade_charter", name: "通商弛禁詔", shortEffect: "商鋪與礦脈月利 +18% · 商隊淨利 +20%",
    examBonus: 0, martialExamBonus: 0, meritMult: 1.0, fiefMult: 1.0, farmMult: 1.0, shopMult: 1.18, caravanMult: 1.20, upkeepMult: 1.0, troopCostMult: 1.0, hereditaryFief: false,
    desc: "朝廷重開九州關津通商互市：商鋪與山場礦脈月利 +18%，跨郡商隊押運淨利 +20%！"
  },
  {
    id: "edict_strict_censor", name: "御史肅貪詔", shortEffect: "清譽≥65月聲望+5/忌憚-2 · 商利微緊-8%",
    examBonus: 2, martialExamBonus: 0, meritMult: 1.10, fiefMult: 1.0, farmMult: 1.0, shopMult: 0.92, upkeepMult: 1.0, troopCostMult: 1.0, hereditaryFief: false, censorBonus: true,
    desc: "都察院奉旨嚴整吏治：清譽達 65 以上之清流門閥每月額外增聲望 +5、消忌 -2、政績 +10%，然市井查稅稍緊（商利 -8%）！"
  }
];

// 4 Six-Ministries Annual Real-Power Directives (unlocked at officialRank >= 8; +25% Minister bonus at officialRank >= 10)
const MINISTRY_DIRECTIVES = [
  {
    id: "min_personnel", ministry: "吏部 · 銓選任免",
    desc: "掌天下文官考課與空缺補授，可擇「唯才是舉」拔擢清流並助族官晉升，或「廣植門生」結黨收禮擴張權勢。",
    optA: { id: "merit", label: "唯才是舉 · 拔擢清流", summary: "清譽+8 · 政績+7 · 聲望+7 · 隨機在官族親晉升一階" },
    optB: { id: "patronage", label: "廣植門生 · 結黨布子", summary: "謝禮+160兩 · 權勢+7 · 友族關係+8（清譽-4 · 忌憚+6）" }
  },
  {
    id: "min_revenue", ministry: "戶部 · 九州核賦",
    desc: "總領各郡錢糧稅賦攤派，可擇「奏免苛賦」與民休息博取萬世清望，或「嚴徵攤派」截留羨餘充盈銀糧。",
    optA: { id: "remit", label: "奏免苛賦 · 休養生息", summary: "聲望+8 · 清譽+7 · 政績+6 · 忌憚-8 · 和睦+5" },
    optB: { id: "levy", label: "嚴徵攤派 · 充盈府庫", summary: "白銀+170兩 · 粗糧+22擔 · 權勢+6（清譽-6 · 忌憚+6）" }
  },
  {
    id: "min_war", ministry: "兵部 · 調兵征討",
    desc: "節制天下禁軍與邊鎮兵馬，可擇「調遣禁軍」直接重創九州最強叛鎮，或「移撥軍械」強化自家封邑軍備。",
    optA: { id: "campaign", label: "調遣禁軍 · 討伐叛鎮", summary: "最強叛郡叛力-18 · 軍功+7 · 聲望+7 · 士氣+8" },
    optB: { id: "garrison", label: "移撥軍械 · 固守封疆", summary: "粗糧+28擔 · 私兵士氣+7 · 軍功+6（忌憚+4）" }
  },
  {
    id: "min_justice", ministry: "刑部 · 覆審大案",
    desc: "掌天下刑名覆審與朝堂彈章，可擇「明鏡平反」清流昭雪並追查血仇，或「抄沒政敵」重創敵對世家。",
    optA: { id: "impartial", label: "明鏡高懸 · 鐵面平反", summary: "清譽+7 · 政績+7 · 聲望+7 · 忌憚-7 · 血仇線索+1" },
    optB: { id: "suppress", label: "嚴辦政敵 · 抄沒權豪", summary: "敵族威勢-7 · 充公+130兩 · 權勢+8（清譽-4 · 忌憚+5）" }
  }
];

// Royal Succession candidates backed via Royal Court Diplomacy (inspired by House of Legacy royal politics)
const ROYAL_HEIR_CANDIDATES = [
  { id: "heir_eldest", name: "仁德嫡長皇子", desc: "清流擁戴、守禮重文：政績 +7、清譽 +8、洛京宗室關係 +8、忌憚 -8、聲望 +7。" },
  { id: "heir_martial", name: "英武藩鎮皇子", desc: "禁軍推重、銳意平藩：軍功 +7、私兵士氣 +7、權勢 +8、洛京宗室關係 +7、聲望 +7。" }
];

// Cross-year Specialty Trade Supply Contract rules with friendly Nine-Provinces clans
const TRADE_CONTRACT_CONFIG = {
  deposit: 140,
  durationMonths: 12,
  maxActive: 2,
  minRelation: 25,
  maturityBonus: 120,
  maturityRep: 12,
  maturityRel: 8
};

// 3 Annual Strategic Orders executed across all staffed Outer-Prefecture Branch Estates
const BRANCH_LORD_ORDERS = [
  {
    id: "order_trade", name: "外郡商路拓銷",
    desc: "令所有坐鎮外郡之別房房主聯手批售名產：每處房主別院賺回紅利 +75 兩（上限 240）、聲望 +8（上限 20），家主商才 +1、各房主商才 +2！"
  },
  {
    id: "order_charity", name: "別房施粥廣善",
    desc: "令外郡別房於當地開倉施粥修橋：每處房主別院增聲望 +6（上限 24）、清譽 +5、和睦 +4、消忌 -4，各房主文才與魅力各 +2！"
  },
  {
    id: "order_intel", name: "外郡密網查案",
    desc: "令各郡別房暗中串聯商隊與官府探聽情報：每處房主別院增政績 +5（上限 34）、軍功 +5（上限 32），血仇未雪再得線索 +1，各房主計謀 +2！"
  }
];

// 4 Classical Clan Generation Poem Presets (16 unique chars each to support 16+ consecutive generations; preserves ALLOWED_CHARACTER_NAMES)
const CLAN_GENERATION_POEMS = [
  { id: "poem_scholar", name: "清貴書香字輩", chars: "承景宣明德澤昭遠崇禮興仁萬世昌榮", desc: "十六代書香門第雅頌字輩，世代以承先啟後、崇禮興仁、萬世昌榮為念。" },
  { id: "poem_martial", name: "將門勳貴字輩", chars: "定安靖遠威武興邦鎮國雄圖百代昭彰", desc: "十六代開國勳戚將門字輩，世代以定安亂世、鎮國雄圖、百代昭彰為志。" },
  { id: "poem_grace", name: "詩禮簪纓字輩", chars: "清和雅正瑞慶綿長文華煥彩書香永傳", desc: "十六代高門清流簪纓字輩，世代以清和雅正、文華煥彩、書香永傳為訓。" },
  { id: "poem_sovereign", name: "萬世門閥字輩", chars: "玄啟鴻圖嘉世永昌乾坤拱衛千秋隆泰", desc: "十六代百年巨族王佐字輩，世代以玄啟鴻圖、乾坤拱衛、千秋隆泰為願。" }
];

// 4 Prefecture Calamity Types inspired by House of Legacy governance disaster relief
const PREFECTURE_DISASTERS = [
  { id: "dis_drought", name: "赤地大旱", shortTag: "旱災", silverCost: 110, grainCost: 30, desc: "連月無雨禾苗焦枯，米價騰貴；須速撥銀鑿井或開倉放糧安民，否則別院月入減四成、祖宅農產減收。" },
  { id: "dis_flood", name: "江河潰堤", shortTag: "洪災", silverCost: 110, grainCost: 30, desc: "秋汛暴漲沖毀堤堰與渡口商道；撥銀搶修堤防或開倉賑民即可平息災情並大獲清望與政績。" },
  { id: "dis_locust", name: "飛蝗蔽日", shortTag: "蝗災", silverCost: 110, grainCost: 30, desc: "蝗群過境啃噬田疇，佃農惶恐；及時賑濟捕蝗可保住封地與別院生計，更獲朝廷嘉許消忌。" },
  { id: "dis_plague", name: "時疫肆虐", shortTag: "瘟疫", silverCost: 110, grainCost: 30, desc: "亂世流民夾帶時疫入城，街市蕭條；撥銀延醫施藥或施糧濟民可迅速平疫，贏得萬世仁聲。" }
];

// 6 Famous Nine-Provinces Academies for annual master apprenticeship (House of Legacy famous academies)
const FAMOUS_ACADEMIES = [
  { id: "acad_bailu", name: "白鹿書院", prefId: "pref_danyang", prefName: "丹陽郡", mainStat: "lit", secStat: "sch", mainGain: 2, secGain: 1, cost: 75, rep: 8, desc: "江南名儒講學聖地，專精經史策論（文才 +2、計謀 +1、聲望 +8）。" },
  { id: "acad_yuelu", name: "岳麓書院", prefId: "pref_changsha", prefName: "長沙郡", mainStat: "sch", secStat: "mar", mainGain: 2, secGain: 1, cost: 75, rep: 8, desc: "湖湘實學兼修兵略，歷練權變韜略（計謀 +2、武藝 +1、聲望 +8）。" },
  { id: "acad_huanhua", name: "浣花書院", prefId: "pref_shu", prefName: "蜀郡", mainStat: "art", secStat: "cha", mainGain: 2, secGain: 1, cost: 75, rep: 8, desc: "巴蜀詩畫絲竹雅壇，陶冶絕代風華（藝才 +2、魅力 +1、聲望 +8）。" },
  { id: "acad_tianyi", name: "天一書院", prefId: "pref_kuaiji", prefName: "會稽郡", mainStat: "com", secStat: "lit", mainGain: 2, secGain: 1, cost: 75, rep: 8, desc: "浙東藏書與計然貨殖學派，深研商道算學（商才 +2、文才 +1、聲望 +8）。" },
  { id: "acad_qinglian", name: "青蓮書院", prefId: "pref_capital", prefName: "洛京", mainStat: "lit", secStat: "cha", mainGain: 2, secGain: 2, cost: 85, rep: 6, cleanRep: 4, desc: "京華清流禮樂學宮，兼增清譽與雅望（文才 +2、魅力 +2、清譽 +4、聲望 +6）。" },
  { id: "acad_yunlin", name: "雲林武院", prefId: "pref_taiyuan", prefName: "太原郡", mainStat: "mar", secStat: "com", mainGain: 2, secGain: 1, cost: 85, rep: 6, merit: 20, desc: "河東將門騎射軍略學堂，磨礪戰陣英氣（武藝 +2、商才 +1、軍功 +6、聲望 +6）。" }
];

// 4 Classical Play Scripts staged by the Clan's Private Opera Troupe (House of Legacy Stage Hall & Troupe)
const CLAN_OPERA_SCRIPTS = [
  { id: "script_hero", name: "《平亂忠義傳》", cost: 45, desc: "鐵馬金戈軍鎮熱血戲本：軍功 +6、私兵士氣 +8、聲望 +7、豪俠賞銀 +90 兩。" },
  { id: "script_romance", name: "《畫舫紅梅記》", cost: 45, desc: "風雅情緣絲竹戲本：全體正側室與關注知己好感 +6、情意 +8、後宅和睦 +7、聲望 +7。" },
  { id: "script_scholar", name: "《寒門狀元錄》", cost: 45, desc: "清流科舉勵志戲本：政績 +7、清譽 +6、全體在世子嗣文才各 +1、聲望 +8。" },
  { id: "script_merchant", name: "《絲路萬金行》", cost: 45, desc: "市井貨殖名商戲本：戲票與名門打賞實收 +155 兩、商才 +2、友好世家關係 +8、聲望 +6。" }
];

// 3 Imperial Court Retirement Honor Tiers & Elder Statesman Multi-Generation Legacy (House of Legacy Resign/Retire)
const RETIREMENT_HONORS = [
  { minRank: 3, maxRank: 5, title: "致仕榮歸 · 鄉賢名宿", examBonus: 3, promoBonus: 4, desc: "月領致仕半俸、即清朝廷忌憚並免受三年京察下考，永久為後世子嗣增文科勝算 +3%、升官機率 +4%。" },
  { minRank: 6, maxRank: 8, title: "致仕太傅 · 門生遍州", examBonus: 5, promoBonus: 7, desc: "月領致仕半俸、即清朝廷忌憚並免受御史彈劾，永久為後世子嗣增文科勝算 +5%、升官機率 +7%。" },
  { minRank: 9, maxRank: 12, title: "一品致仕 · 柱國元老", examBonus: 8, promoBonus: 10, desc: "月領致仕半俸、門生故吏滿天下，永久為後世子嗣增文科勝算 +8%、升官機率 +10%，萬世門庭蒙蔭。" }
];

// 4 Nine-Provinces Merchant Guild Ranks (House of Legacy Chamber of Commerce Representative & Chairman System)
const MERCHANT_GUILD_RANKS = [
  { id: "guild_guest", minContrib: 0, title: "商會客席", shopBonus: 0, buyDiscount: 0, feeWaiver: false, canPriceOrder: false, desc: "已派駐族中代表入席商會，可承接季度商會任務累積貢獻。" },
  { id: "guild_director", minContrib: 35, title: "商會理事", shopBonus: 0.04, buyDiscount: 0, feeWaiver: false, canPriceOrder: false, desc: "名下所有商鋪月利永久 +4%。" },
  { id: "guild_vice", minContrib: 85, title: "商會副會長", shopBonus: 0.08, buyDiscount: 0.03, feeWaiver: false, canPriceOrder: false, desc: "名下商鋪月利 +8%、九州行市進貨享額外 -3% 折扣。" },
  { id: "guild_chairman", minContrib: 150, title: "九州商會會長", shopBonus: 0.12, buyDiscount: 0.06, feeWaiver: true, canPriceOrder: true, desc: "商鋪月利 +12%、行市進貨 -6%、全境出貨免 5% 市稅，並解鎖每季「特產漲價令」行市定價權！" }
];

// 4 Seasonal Nine-Provinces Merchant Guild Commissions (requires non-official stationed representative)
const MERCHANT_GUILD_TASKS = [
  { id: "guild_silk_supply", name: "籌辦九州綢緞官採", costSilver: 110, costGrain: 0, stamina: 7, contrib: 28, desc: "墊銀 110 兩統籌官採綢緞交付：完工實收回籠 +165 兩、商會貢獻 +9（依代表商才加成）、聲望 +6。" },
  { id: "guild_grain_escort", name: "平抑鄰郡災市糧價", costSilver: 0, costGrain: 25, stamina: 7, contrib: 32, desc: "撥糧 25 擔平價輸運穩市：獲商會補貼 +125 兩、商會貢獻 +9、清譽 +6、聲望 +7。" },
  { id: "guild_tea_auction", name: "主辦名茶珍寶鑑賣會", costSilver: 40, costGrain: 0, stamina: 7, reqShop: true, contrib: 26, desc: "憑自家商鋪承辦商會鑑賣雅會（耗銀 40 兩）：抽佣實收 +145 兩、商會貢獻 +9、商才 +2、聲望 +6。" },
  { id: "guild_route_pact", name: "聯名疏通水陸關津", costSilver: 90, costGrain: 0, stamina: 7, contrib: 30, desc: "耗銀 90 兩聯名各家疏通水陸關隘：獲商會貢獻 +9、友好世家關係 +7、聲望 +7、清譽 +4。" }
];

// Pawnshop item pawning & redemption parameters (House of Legacy Pawnshop system)
const PAWNSHOP_CONFIG = {
  loanRatio: 0.72,
  redeemRatio: 0.85,
  termMonths: 6,
  maxActive: 5,
  minItemPrice: 60
};

// Same-surname Cadet Branch House endowment & mutual aid configuration (Clan Estate Division)
const CADET_HOUSE_CONFIG = {
  endowmentSilver: 320,
  stamina: 8,
  minAge: 18,
  maxHouses: 6,
  monthlyRepPerHouse: 3
};

// Caravan Escort Agency & Armed Escort parameters (House of Legacy Escort Agency)
const ESCORT_AGENCY_CONFIG = {
  fee: 55,
  safeBonus: 15,
  insuredRecoverRate: 0.95
};

// Seasonal Clan Hunting Grounds (House of Legacy Clan Hunting & Game Harvest)
const CLAN_HUNT_GROUNDS = [
  {
    id: "hunt_suburb",
    name: "近郊松林獵場",
    reqText: "免費入場 · 推薦武藝 40+",
    costSilver: 0,
    stamina: 8,
    difficulty: 45,
    minSilver: 75,
    maxSilver: 120,
    minGrain: 14,
    maxGrain: 24,
    marGain: 2,
    meritGain: 5,
    repGain: 6,
    moraleGain: 5,
    rareChance: 0.12,
    desc: "於本郡松林丘陵縱馬校射，獵獲野鹿山雉以補家用糧肉，最宜帶領族嗣門客初習弓馬。"
  },
  {
    id: "hunt_mountain",
    name: "深山圍場大獵",
    reqText: "需護院≥2 或受封爵位 · 籌備 45 兩",
    costSilver: 45,
    stamina: 9,
    difficulty: 68,
    minSilver: 165,
    maxSilver: 245,
    minGrain: 24,
    maxGrain: 38,
    marGain: 2,
    meritGain: 6,
    repGain: 6,
    moraleGain: 8,
    rareChance: 0.28,
    desc: "深入崇山圍場合圍猛虎紫貂，獵皮藥材售銀豐厚，且有機會拾得藏寶圖殘片或靈藥。"
  },
  {
    id: "hunt_royal",
    name: "皇家南苑秋獮",
    reqText: "需五品以上(含致仕)／封爵／皇親 · 備禮 90 兩",
    costSilver: 90,
    stamina: 9,
    difficulty: 82,
    minSilver: 260,
    maxSilver: 360,
    minGrain: 28,
    maxGrain: 44,
    marGain: 2,
    meritGain: 7,
    repGain: 7,
    moraleGain: 10,
    rareChance: 0.45,
    desc: "隨洛京天子與宗室王孫於皇家南苑較射奪彩，拔得頭籌即獲御賜厚賞與宗室盛讚。"
  }
];

// Farm Three-Track Allocation Modes (House of Legacy Planting / Livestock / Handicrafts)
const FARM_FOCUS_MODES = [
  { id: "grain", name: "水田種植", rentMult: 0.90, grainMult: 1.35, desc: "偏重稻麥耕作，粗糧 +35% · 佃租 -10%" },
  { id: "livestock", name: "桑漁養殖", rentMult: 1.10, grainMult: 1.05, desc: "魚塘桑蠶並舉，佃租 +10% · 粗糧 +5%" },
  { id: "craft", name: "茶果手工", rentMult: 1.40, grainMult: 0.72, desc: "精製名茶手工，佃租 +40% · 粗糧 -28%" }
];

// Monthly Court Colleague Banquet Tiers (House of Legacy Official Colleague Hospitality)
const COLLEAGUE_BANQUET_STYLES = [
  { id: "tea_poetry", name: "清茶論政 · 詩賦酬唱", costSilver: 0, stamina: 7, affGain: 8, meritGain: 5, repGain: 6, cleanRepGain: 4, influenceGain: 0, wantedRelief: 2, clanRelGain: 4, desc: "免費 · 清雅論政增友誼 +8、政績 +5、聲望 +6、清譽 +4、文才 +1" },
  { id: "fine_wine", name: "錦席佳釀 · 備禮解需", costSilver: 65, stamina: 7, affGain: 7, meritGain: 6, repGain: 6, cleanRepGain: 2, influenceGain: 3, wantedRelief: 5, clanRelGain: 7, desc: "65兩 · 滿足同僚所需：友誼 +7、政績 +6、聲望 +6、忌憚 -5" },
  { id: "secret_pact", name: "密室厚結 · 官場奧援", costSilver: 120, stamina: 7, affGain: 8, meritGain: 7, repGain: 6, cleanRepGain: 0, influenceGain: 8, wantedRelief: 8, clanRelGain: 8, desc: "120兩 · 厚結朝堂奧援：友誼 +8、政績 +7、聲望 +6、權勢 +8、忌憚 -8" }
];

// Mansion Decorative Gardens & Environment Score Items (House of Legacy Environment System)
const MANSION_GARDENS = [
  { id: "gdn_screen_wall", name: "琉璃影壁照牆", cost: 140, envScore: 2, repMonthly: 2, cleanMonthly: 0, moodMonthly: 2, healthMonthly: 0, harmonyMonthly: 1, affMonthly: 0, lifespanBonus: 0, desc: "環境值 +2 · 藏風聚氣遮蔽內宅，每月聲望 +2、心情 +2、和睦 +1" },
  { id: "gdn_archway", name: "貞孝世家牌坊", cost: 220, envScore: 2, repMonthly: 4, cleanMonthly: 1, moodMonthly: 0, healthMonthly: 0, harmonyMonthly: 1, affMonthly: 0, lifespanBonus: 0, desc: "環境值 +2 · 巍峨石坊彰顯門第，每月聲望 +4、清譽 +1、和睦 +1" },
  { id: "gdn_pavilion", name: "曲水四角涼亭", cost: 200, envScore: 2, repMonthly: 2, cleanMonthly: 0, moodMonthly: 6, healthMonthly: 1, harmonyMonthly: 3, affMonthly: 1, lifespanBonus: 0, desc: "環境值 +2 · 曲水環亭賞月品茗，每月心情 +6、和睦 +3、情意 +1、聲望 +2" },
  { id: "gdn_ginkgo", name: "百年古銀杏林", cost: 260, envScore: 3, repMonthly: 2, cleanMonthly: 0, moodMonthly: 3, healthMonthly: 3, harmonyMonthly: 2, affMonthly: 0, lifespanBonus: 3, desc: "環境值 +3 · 金葉滿庭寓意長壽，家主與在世族人壽元 +3、每月健康 +3、聲望 +2" },
  { id: "gdn_pine_cypress", name: "青松翠柏傲雪苑", cost: 240, envScore: 3, repMonthly: 2, cleanMonthly: 1, moodMonthly: 2, healthMonthly: 2, harmonyMonthly: 2, affMonthly: 0, lifespanBonus: 2, desc: "環境值 +3 · 歲寒松柏氣節長青，家主壽元 +2、每月清譽 +1、健康 +2、聲望 +2" },
  { id: "gdn_lotus_pond", name: "白玉荷花雅池", cost: 300, envScore: 4, repMonthly: 3, cleanMonthly: 0, moodMonthly: 5, healthMonthly: 3, harmonyMonthly: 4, affMonthly: 4, lifespanBonus: 0, desc: "環境值 +4 · 碧荷映月怡神養情，每月情意 +4、和睦 +4、健康 +3、聲望 +3" }
];

// Clan Private Brewery Vintages & Western Merchant Haggle Trade (House of Legacy Brewery & Haggle)
const CLAN_BREWS = [
  { id: "brew_yellow", name: "會稽陳年黃酒", grainCost: 12, silverCost: 30, baseValue: 115, stamina: 7, desc: "以糯稻曲水慢釀，外銷議價可衝 155–180 兩，或留窖備佳釀令下回同僚宴請好感+4、政績+5並回體力 +9！" },
  { id: "brew_red", name: "丹陽琥珀紅曲酒", grainCost: 18, silverCost: 55, baseValue: 185, stamina: 7, desc: "紅曲入釀色如琥珀，外銷議價可衝 250–285 兩，或留窖溫補健康 +7、體力 +9、正側室好感各 +6！" },
  { id: "brew_chrysanthemum", name: "重陽延壽菊花酒", grainCost: 24, silverCost: 85, baseValue: 265, stamina: 8, desc: "秋菊配陳糟古法精釀，外銷議價可衝 355–410 兩，或留窖自飲增聲望 +8、清譽 +6、家主壽元 +1（每代限 3 次）！" }
];

// City Teahouse Salon Seating Tiers (House of Legacy Teahouse Social Networking — gated by protagonist social stratum)
const TEAHOUSE_SEATS = [
  {
    id: "seat_street", name: "市井散座 · 販夫走卒茶棚", minSocialTier: 0, cost: 15, teaShopFree: true, stamina: 8, affGain: 7, moodGain: 10, repGain: 4,
    occPool: ["occ_peddler", "occ_pawnbroker", "occ_broker", "occ_graincloth", "occ_storyteller", "occ_beggar", "occ_matchmaker"],
    desc: "布衣平民即可入座（名下有清風茶肆則免費）：結交市井行當奇人友誼 +7、心情 +7、聲望 +4，並有機會探獲血仇線索或商情！"
  },
  {
    id: "seat_scholar", name: "雅閣清茶 · 寒門舉子清流座", minSocialTier: 1, cost: 45, teaShopFree: true, stamina: 8, affGain: 7, moodGain: 12, repGain: 8,
    occPool: ["occ_healer", "occ_diviner", "occ_courtesan", "occ_official", "occ_storyteller"],
    desc: "須達第 1 階「寒門士商」（秀才／入仕／寒門立戶置產）：結交清流雅士友誼 +7、文才 +1、清譽 +4、聲望 +8，並有機會遇英才願免費拜入府中為門客！"
  },
  {
    id: "seat_noble", name: "天字花廳 · 世家公子名流席", minSocialTier: 2, cost: 90, teaShopFree: false, stamina: 7, affGain: 8, moodGain: 14, repGain: 6,
    occPool: ["occ_noble", "occ_official", "occ_general"],
    desc: "須達第 2 階「郡中望戶」（舉人／七品官／封爵／縣中大戶）：結交世家公子與朝堂命官友誼 +8、聲望 +6、所屬世家關係 +7、心情 +8！"
  }
];

// Residential Rental Policies for Clan-Owned City Houses (House of Legacy House Leasing)
const HOUSE_RENT_POLICIES = [
  { id: "rent_low", name: "惠民薄租", silverPerHouse: 18, cleanMonthly: 2, desc: "每處民居月收租 18 兩，寬待寒士租戶令每月清譽額外 +2。" },
  { id: "rent_std", name: "市價平租", silverPerHouse: 26, cleanMonthly: 0, desc: "每處民居按市道月收租 26 兩，收支穩健不損門風。" },
  { id: "rent_high", name: "豪宅高租", silverPerHouse: 38, cleanMonthly: -1, desc: "每處民居精裝高價出租月收 38 兩，但每月清譽微降 -1。" }
];

// Clan Stables & Nine-Provinces Horse Market Thoroughbreds (House of Legacy Stables & Horse Gifting)
const CLAN_HORSES = [
  { id: "horse_chitu", name: "胭脂汗血寶駒", cost: 140, marGain: 3, chaGain: 2, lucGain: 0, schGain: 0, repGain: 6, desc: "西域赤鬃汗血馬，贈予家主、子嗣或門客伴侶永久增武藝 +3、魅力 +2、聲望 +6，並加持圍獵、從軍與押鏢勝算！" },
  { id: "horse_wuzhui", name: "烏騅鐵騎戰馬", cost: 180, marGain: 5, chaGain: 0, lucGain: 0, schGain: 2, repGain: 8, desc: "通體墨黑鐵蹄如雷的沙場駿騎，永久增武藝 +5、計謀 +2、聲望 +8，武試、從軍與沙場決戰如虎添翼！" },
  { id: "horse_dilu", name: "的盧青驄駿馬", cost: 220, marGain: 4, chaGain: 0, lucGain: 4, schGain: 0, repGain: 6, desc: "躍檀溪絕世名馬，永久增武藝 +4、氣運 +4、聲望 +6，遠遊、押鏢與亂世行旅化險為夷！" },
  { id: "horse_jueying", name: "絕影千里龍駒", cost: 320, marGain: 6, chaGain: 3, lucGain: 3, schGain: 0, repGain: 6, desc: "踏雪無痕之傳世龍駒，永久增武藝 +6、魅力 +3、氣運 +3、全族聲望 +6，冠絕九州馬廄！" }
];

// Annual Fief Corvee Land Reclamation & Refugee Army Conscription Projects (House of Legacy Fief Governance)
const FIEF_PROJECTS = [
  { id: "fproj_level_land", name: "徵調民夫夷山闢田", cost: 75, stamina: 7, desc: "於封邑徵調民夫平山墾荒：永久提升封邑月入 +35 兩、名下所有農莊各添佃戶 +3 戶、聲望 +6！" },
  { id: "fproj_dig_lake", name: "開鑿翠湖植林養地", cost: 85, stamina: 7, desc: "於封邑挖湖引水並栽種松竹林場：永久提升環境值 +2、清譽 +6、心情 +8、入倉粗糧 +22 擔、聲望 +6！" },
  { id: "fproj_recruit_refugees", name: "搜尋流民收編入營", cost: 45, stamina: 7, desc: "安撫封地流民並收編精壯 25–45 人免費補充私兵軍營（滿編則轉為士氣 +7、軍功 +7）、清譽 +6、聲望 +6！" }
];

// All-Male Imperial Palace Consort Selection Ranks (House of Legacy Royal Selection)
const IMPERIAL_SELECTION_RANKS = [
  { id: "sel_tier1", minScore: 92, title: "一甲 · 玉階貴君", monthlySilver: 95, monthlyRep: 10, wantedRelief: 2, crownRel: 16, initRep: 24, influence: 12, desc: "姿容絕世、藝才冠絕京華，直入椒房宮苑榮封玉階貴君，每月恩賞 95 兩、聲望 +6 並立享皇親資格！" },
  { id: "sel_tier2", minScore: 76, title: "二甲 · 蘭臺承恩郎", monthlySilver: 60, monthlyRep: 6, wantedRelief: 1, crownRel: 12, initRep: 18, influence: 8, desc: "風華秀逸、詩畫皆精，蒙聖上親點為蘭臺承恩郎，每月恩賞 60 兩、聲望 +6 並消忌 -1！" },
  { id: "sel_tier3", minScore: 60, title: "三甲 · 御前清譽侍讀", monthlySilver: 35, monthlyRep: 4, wantedRelief: 1, crownRel: 10, initRep: 14, influence: 4, desc: "氣度清雅入選御前伴讀侍君，每月恩賞 35 兩、聲望 +4 並穩固與洛京宗室情誼！" }
];

// Seasonal Clan Mansion & City Temple Worship Shrines (House of Legacy Wen / Wu / Wealth Shrines)
const TEMPLE_SHRINES = [
  { id: "shrine_wen", name: "文昌夫子廟上香", reqBld: "wen_temple", ownCost: 25, cityCost: 55, stamina: 8, desc: "祭拜孔聖文昌（府中建文廟僅 25 兩）：家主與在學子嗣文才 +2、清譽 +5，並獲本年文科「文曲吉籤」高中勝算 +5%！" },
  { id: "shrine_wu", name: "關帝武聖廟上香", reqBld: "wu_temple", ownCost: 25, cityCost: 55, stamina: 8, desc: "祭拜武聖關帝（府中建武廟僅 25 兩）：家主與在府少年以上子嗣武藝 +2、私兵士氣 +8、軍功 +6、健康 +8，並獲本年武科「忠勇吉籤」高中勝算 +5%！" },
  { id: "shrine_wealth", name: "趙公明財神廟上香", reqBld: null, ownCost: 45, cityCost: 45, stamina: 8, desc: "備三牲金箔焚香求財籤（45 兩）：商才 +2、幸運 +2、化解凶運流年，並即刻應驗財運吉籤收穫商利 +75–135 兩！" }
];

// Governor Prefecture Civic Construction & Shop Zoning Projects (House of Legacy Governor Mechanics)
const PREFECTURE_CIVIC_PROJECTS = [
  { id: "civic_housing", name: "官府營建民生民房", cost: 85, stamina: 7, desc: "以郡守之名於城郊營建磚瓦民宅安頓流民（85 兩）：本郡繁榮度 +1（永久加成本郡商鋪收益 +4%）、政績 +7、清譽 +7、聲望 +7，且名下農莊佃戶各 +3！" },
  { id: "civic_zoning", name: "規劃商鋪招標拍賣", cost: 65, stamina: 7, desc: "於郡城通衢劃定新市坊公開招標旺鋪（65 兩）：收回競標契稅 +185–265 兩、政績 +7、聲望 +6、隨機世家友好 +7，並推升本郡繁榮度 +1！" },
  { id: "civic_repair", name: "一鍵修繕城防公署", cost: 75, stamina: 7, desc: "督工修葺郡署城垣、義倉與溝渠（75 兩）：即時平息本郡天災流禍（若有）、軍功 +7、政績 +7、清譽 +8、朝廷忌憚 -8，並推升本郡繁榮度 +1！" }
];

// Hired Clan School Headmasters for Private Clan Academy (House of Legacy Private School Tutors)
const CLAN_SCHOOL_MASTERS = [
  { id: "master_confucian", name: "國子監致仕大儒", focus: "lit", cost: 90, examBonus: 5, desc: "精研經史策論（聘銀 90 兩）：在學子嗣每月自動文才 +2、督課額外 +2，並令全族子嗣文試勝算 +5%！" },
  { id: "master_strategist", name: "兵法韜略老教頭", focus: "mar", cost: 90, examBonus: 5, desc: "精通弓馬兵陣（聘銀 90 兩）：在學子嗣每月自動武藝 +2、督課額外 +2，並令全族子嗣武試勝算 +5%！" },
  { id: "master_polymath", name: "江南博學通儒", focus: "all", cost: 115, examBonus: 4, desc: "文武商藝兼通（聘銀 115 兩）：在學子嗣每月自動文武商藝各 +1、督課額外 +2，文武雙試勝算各 +4%！" }
];

// Private Army Armament & Equipment Upgrades (House of Legacy Private Army Strengthening)
const TROOP_ARMAMENTS = [
  { id: "arm_weapons", name: "精鋼陌刀長槍", baseCost: 160, maxLv: 3, powerPerLv: 6, desc: "鍛造百煉精鋼長兵（每階 +6 沙場實戰戰力，強化私兵正陣攻堅破敵之力）。" },
  { id: "arm_armor", name: "明光鐵甲盾陣", baseCost: 180, maxLv: 3, powerPerLv: 4, dmgReducePerLv: 0.12, desc: "配備明光重甲與拒馬大盾（每階 +4 戰力並減免 12% 沙場敗退傷損，極善守城防禦）。" },
  { id: "arm_bows", name: "神臂強弩羽箭", baseCost: 170, maxLv: 3, powerPerLv: 5, desc: "列裝連發神臂強弩（每階 +5 沙場戰力，並令演武操兵與平叛壓制威勢大增）。" },
  { id: "arm_mounts", name: "玄甲重騎戰馬", baseCost: 210, maxLv: 3, powerPerLv: 5, meritBonusPerLv: 0.10, desc: "編組重裝玄甲具裝騎兵（每階 +5 戰力並令沙場凱旋軍功額外 +10%，追亡逐北所向披靡）。" }
];

// Quarterly Official Governance Adjudication Cases (House of Legacy Governance Cases)
const GOVERNANCE_CASES = [
  { id: "case_public_field", title: "公田清丈強奪案", accused: "郡署田曹佐吏", desc: "推行公田清丈之際勾結地方豪強強奪寒門良田，數十農戶聯名赴衙鳴冤求作主！" },
  { id: "case_exam_fund", title: "寒門賓興挪用案", accused: "縣學司庫書吏", desc: "私自挪用朝廷撥付資助寒門舉子赴京應試之賓興銀兩，致使十數貧士無力上路！" },
  { id: "case_dyke_flood", title: "毀堤淹田購地案", accused: "河防巡堤小吏", desc: "暗通囤田商賈私鑿支流堤壩釀成水患，再乘農戶流離低價強買良田牟取暴利！" },
  { id: "case_post_road", title: "官道修繕截留案", accused: "驛傳承辦佐官", desc: "擅自截留修繕官道驛站之公款中飽私囊，致使往來商旅與軍報快馬寸步難行！" },
  { id: "case_salt_clash", title: "關津私鹽火併案", accused: "渡口巡檢校尉", desc: "暗中收賄庇護私鹽販幫爭奪碼頭航道，引發兩幫器械火併並波及無辜渡客！" },
  { id: "case_granary_fraud", title: "常平義倉虛報案", accused: "倉曹掌簿典史", desc: "串通糧行豪商虛報義倉存糧帳冊、暗換陳米牟利，一旦歲饑勢必釀成大禍！" }
];

// Clan Apothecary Self-Crafted Practical Medicine Recipes (House of Legacy Medicine & Herbalism)
const APOTHECARY_RECIPES = [
  { id: "rx_heal", name: "自煉金瘡玉露膏", itemId: "med_heal", qty: 2, silverCost: 40, grainCost: 5, stamina: 8, desc: "採摘藥圃活血奇草熬製（40兩 · 5擔糧）：穩定入庫「金瘡玉露膏」×2、健康 +6、聲望 +6（具杏林妙手者額外多得 ×1）！" },
  { id: "rx_fetus", name: "自煎紫蘇安胎飲", itemId: "med_fetus", qty: 2, silverCost: 45, grainCost: 6, stamina: 8, desc: "配製太醫院安胎古方（45兩 · 6擔糧）：穩定入庫「紫蘇安胎飲」×2、後宅和睦 +5、聲望 +6（杏林妙手額外多得 ×1）！" },
  { id: "rx_fertility", name: "秘配麒麟送子湯", itemId: "med_fertility", qty: 1, silverCost: 65, grainCost: 6, stamina: 7, desc: "以鹿茸溫陽秘藥慢火煎煮（65兩 · 6擔糧）：入庫「麒麟送子湯」×1、情意 +7、聲望 +6（杏林妙手額外多得 ×1）！" },
  { id: "rx_aphrodisiac", name: "暗製合歡醉春散", itemId: "med_aphrodisiac", qty: 2, silverCost: 55, grainCost: 4, stamina: 8, desc: "以西域異花秘製紅燭薰香（55兩 · 4擔糧）：入庫「合歡醉春散」×2、情意 +7、春心 +6（杏林妙手額外多得 ×1）！" }
];

// Classical two-character courtesy names bestowed during Clan Capping Ceremonies (age >= 16)
const COURTESY_NAMES = ["子淵", "明遠", "景行", "清晏", "玄度", "懷瑾", "長卿", "仲舒", "承業", "安世", "伯玉", "知微"];

// Three Clan Funeral & Epitaph Burial Tiers for deceased non-expelled ancestors (House of Legacy Tomb Burial & Rites)
const FUNERAL_TIERS = [
  { id: "fun_humble", name: "素車薄葬 · 廉儉歸塋", cost: 40, stamina: 8, rep: 6, cleanRep: 8, harmony: 8, condolenceMin: 30, condolenceMax: 55, wantedRelief: 0, relBonus: 0, desc: "恪守薄葬清風，宗親扶柩歸塋並刻簡明墓誌：收親朋賻儀 30–55 兩、聲望 +6、清譽 +8、和睦 +8，且永享月聲望 +1！" },
  { id: "fun_grand", name: "高門禮葬 · 設壇受弔", cost: 110, stamina: 7, rep: 7, cleanRep: 7, harmony: 7, condolenceMin: 120, condolenceMax: 190, wantedRelief: 0, relBonus: 8, desc: "依公卿禮制搭設素棚受九州世家弔唁並請名士撰寫墓誌銘：實收賻銀 120–190 兩（每多一家友好世家 +10 兩）、聲望 +7、清譽 +7、和睦 +7、友好世家關係 +8！" },
  { id: "fun_imperial", name: "國士哀榮 · 神道刻碑", cost: 220, stamina: 8, rep: 8, cleanRep: 8, harmony: 7, condolenceMin: 240, condolenceMax: 340, wantedRelief: 8, relBonus: 7, reqRankOrTier: true, desc: "須族階達縣中大戶(3階)、官居五品(含致仕)、封爵或皇親：立石翁仲神道碑受百官名流齊弔，實收賻儀 240–340 兩+、聲望 +8、清譽 +8、和睦 +7、忌憚 -8、友好世家關係 +7！" }
];

// Four Seasonal Mansion Parties & Clan Family Feasts (House of Legacy Banquet Pavilion)
const SEASONAL_PARTIES = [
  { id: "party_blossom", name: "春園賞花宴", season: "春", cost: 75, stamina: 7, rep: 6, desc: "曲水流觴賞海棠桃花：藝才 +1、情意 +8、心情 +8、和睦 +7、聲望 +6，並結交兩位名士（春季應景額外聲望 +5、好感 +4）！" },
  { id: "party_lotus", name: "夏夜賞荷詩會", season: "夏", cost: 75, stamina: 7, rep: 7, desc: "碧水荷風吟詩論道：文才 +1、清譽 +8、心情 +8、聲望 +7，全體在府子嗣文才 +1（夏季應景額外聲望 +5、清譽 +4）！" },
  { id: "party_chrysanthemum", name: "重陽賞菊雅集", season: "秋", cost: 85, stamina: 7, rep: 7, desc: "登高飲菊花酒聯宗會友：健康 +7、和睦 +7、聲望 +7、隨機友好世家關係 +8（秋季應景額外聲望 +5、世家關係 +6）！" },
  { id: "party_family_feast", name: "闔府團圓家宴", season: "冬", cost: 90, stamina: 7, rep: 7, desc: "暖鍋紅爐犒賞闔府：全體正側室、金蘭義兄弟、門客與在府子嗣好感親情 +7、和睦 +7、心情 +8、聲望 +7（冬季應景額外健康 +8、聲望 +5）！" }
];

// Four Seasonal Imperial & Guild Farm Procurement Contracts (House of Legacy Estate Supply & Army Grain Procurement)
const FARM_PROCUREMENT_ORDERS = [
  { id: "proc_army_grain", name: "邊鎮軍糧急單", matchFocus: "grain", grainCost: 20, silverCost: 0, stamina: 7, baseSilver: 135, rep: 6, cleanRep: 6, milMerit: 7, offMerit: 0, desc: "交付 20 擔精糧直運邊關軍倉：實收軍餉折銀 +135 兩（名下有「水田種植」農莊溢價 +25% 達 169 兩）、軍功 +7、聲望 +6、清譽 +6！" },
  { id: "proc_silk_mulberry", name: "江南織造桑麻單", matchFocus: "livestock", grainCost: 12, silverCost: 25, stamina: 7, baseSilver: 160, rep: 6, cleanRep: 2, milMerit: 0, offMerit: 5, desc: "交付 12 擔糧草與 25 兩採辦鮮繭桑麻直供織造局：實收貨銀 +160 兩（有「桑漁養殖」農莊 +25% 達 200 兩）、商才 +2、聲望 +6、商會貢獻 +7！" },
  { id: "proc_imperial_tea", name: "京華貢茶鮮果單", matchFocus: "craft", grainCost: 10, silverCost: 30, stamina: 7, baseSilver: 190, rep: 6, cleanRep: 4, milMerit: 0, offMerit: 7, desc: "交付 10 擔糧與 30 兩包辦名茶鮮果直呈洛京：實收御賜折銀 +190 兩（有「茶果手工」農莊 +25% 達 238 兩）、政績 +7、藝才 +1、聲望 +6！" },
  { id: "proc_famine_seed", name: "州郡義倉良種單", matchFocus: "grain", grainCost: 15, silverCost: 0, stamina: 7, baseSilver: 110, rep: 7, cleanRep: 7, milMerit: 0, offMerit: 7, wantedRelief: 5, desc: "交付 15 擔上等稻麥良種賑濟州郡春耕：實收官府補貼 +110 兩（有「水田種植」農莊 +25% 達 138 兩）、清譽 +7、政績 +7、忌憚 -5、聲望 +7！" }
];

// Three Seasonal Clan Spy Counter-Operations unlocked by the Intelligence Forecast Board
const SPY_COUNTER_OPS = [
  { id: "sop_intercept_trade", name: "截胡敵族商機", cost: 40, stamina: 7, desc: "依暗樁情報搶先截獲鄰郡特產大單（40兩 · 7體力）：實收回銀 +150–195 兩、商才 +2、計謀 +1、聲望 +6！" },
  { id: "sop_guard_estates", name: "暗護族產預警", cost: 45, stamina: 7, desc: "提前佈防阻斷宵小與政敵羅織暗算（45兩 · 7體力）：朝廷忌憚 -7、家主定力 +8、清譽 +6、私兵士氣 +6、聲望 +6！" },
  { id: "sop_counter_rival", name: "反制強閥謀算", cost: 55, stamina: 7, desc: "針對預警榜首非同盟強閥拆招反擊（55兩 · 7體力）：削弱其威勢 -7（若九州盡盟則改清剿黑市獲銀 +120）、政績 +7、計謀 +2、聲望 +6！" }
];

// Three Seasonal Grand Canal Barge Fleet Charters (House of Legacy Waterway Salt/Silk/Grain Logistics)
const CANAL_FLEET_ROUTES = [
  { id: "canal_salt", name: "淮揚官鹽漕運船隊", costSilver: 140, costGrain: 0, stamina: 7, minReturn: 235, maxReturn: 295, rep: 6, comGain: 2, bonusDesc: "持有「淮揚官鹽池」礦脈時水運利潤再 +20%", desc: "籌銀 140 兩包船直運淮揚官鹽北上：安抵實收 235–295 兩（淨利 95–155 兩+）、商才 +2、聲望 +6！" },
  { id: "canal_silk", name: "江南綢緞北上貢船", costSilver: 180, costGrain: 0, stamina: 7, minReturn: 300, maxReturn: 365, rep: 6, offMerit: 7, bonusDesc: "商會達理事以上或擁有綢緞錦繡莊時利潤再 +20%", desc: "籌銀 180 兩滿載蘇杭錦緞沿大運河北上進京：實收 300–365 兩（淨利 120–185 兩+）、政績 +7、聲望 +6！" },
  { id: "canal_grain", name: "荊襄軍糧水運總幫", costSilver: 40, costGrain: 25, stamina: 7, minReturn: 195, maxReturn: 245, rep: 7, milMerit: 7, cleanRep: 8, bonusDesc: "坐擁至少 1 處外郡別院接應時利潤再 +20%", desc: "撥糧 25 擔並備船費 40 兩沿江直運軍鎮大倉：實收回銀 195–245 兩+、軍功 +7、清譽 +8、聲望 +7！" }
];

// Three Seasonal Aristocratic Antique Appraisal & Literary Tea Salons
const APPRAISAL_SALONS = [
  { id: "app_calligraphy", name: "蘭亭古畫鑑藏雅集", costSilver: 55, stamina: 7, desc: "設案品評歷代法帖名畫（55兩 · 7體力）：文才 +2、藝才 +2、清譽 +8、聲望 +6（每多 1 件藏品再 +2）、隨機望族友好 +7！" },
  { id: "app_auction", name: "九州珍玩名流鑑賣會", costSilver: 75, stamina: 7, desc: "邀九州藏家赴府鑑寶拍賣抽佣（75兩 · 7體力）：實收潤銀 +170–225 兩（每多 1 件藏品再 +18 兩）、商才 +2、聲望 +6，並結識兩位名流好感 +7！" },
  { id: "app_tea_debate", name: "名山清茗論道茶會", costSilver: 50, stamina: 7, desc: "煮雪烹茶與清流大儒論道（50兩 · 7體力）：計謀 +2、心情 +8、忌憚 -8、政績 +7、聲望 +6，且全體在府學齡子嗣文才與藝才各 +1！" }
];

// ==================== JINGBAO COMPREHENSIVE NEWSPAPER CORPORA ====================

// Monthly cap on Jingbao intelligence clue events triggered or actively tracked
const JINGBAO_LEAD_MONTHLY_CAP = 1;

// Front-page lead editorials covering politics, diplomacy, and social reform
const JINGBAO_EDITORIALS = [
  {
    id: "ed_telegraph_reform",
    topic: "時政革新",
    title: "論速設州郡電報驛線以通軍政商情",
    body: "近歲九州戰雲未歇，邊報每因山川阻隔延誤旬日，致使糧價劇震而救災遲緩。本館以為，宜仿沿江商埠舊例，官民合股架設州郡電報快線，上可達天聽以安軍心，下可明市價以抑奸商囤積，實乃亂世自強之要圖。",
    minTier: 2,
    statAny: [{ key: "lit", min: 74 }, { key: "sch", min: 74 }],
    leadHook: "報館與士林正就「官民合辦電報驛線」徵集望族策論，須具郡中望戶以上門第且文策造詣深厚者方有資格投書或赴席。"
  },
  {
    id: "ed_salt_commerce",
    topic: "商政時評",
    title: "論放寬鹽鐵商幫轉運以蘇民困",
    body: "國庫空虛固當籌餉，然重關疊稅徒使小商歇業、米鹽騰貴。觀廣陵會稽諸郡，凡許世家商會與官倉互保聯運者，市面皆穩而賦入反增。與其竭澤而漁，莫若輕關疏流，令百貨暢行而四民安業。",
    minTier: 2,
    statAny: [{ key: "com", min: 68 }, { key: "sch", min: 68 }],
    requireAssetOrSilver: 260,
    leadHook: "沿江商會正據此社論聯名擬議鹽鐵互保章程，須具郡中望戶門第、深諳商略且有商鋪或相當資力者方可入席建言。"
  },
  {
    id: "ed_diplomacy_envoy",
    topic: "邦交策論",
    title: "論諸藩會盟通使與域外互市利弊",
    body: "五季分崩，列鎮擁兵自重，外邦商舶亦頻叩江海關津。若一味閉關自守，則孤立無援；若漫無章法割利求和，則喪權失體。唯有修明內政、整飭水陸商道，於平等互市之中廣結善鄰，方能進退裕如。",
    minTier: 2,
    statAny: [{ key: "lit", min: 74 }, { key: "sch", min: 74 }],
    leadHook: "郡城清議壇正辯諸藩通使與外港互市之得失，須具郡望門第與老辣見識者方能登壇論辯或撰策投報。"
  },
  {
    id: "ed_exam_merit",
    topic: "社會革新",
    title: "論科舉兼重實學算術以拔寒門英才",
    body: "昔日取士偏重章句詞賦，及至臨民治水、籌算倉儲，往往束手無策。近聞朝野清議皆倡於童試鄉試增策問水利、鹽政與律法實務，使寒門真才憑真本事立身，破除膏粱壟斷之弊。",
    minTier: 1,
    allowExamScholar: true,
    statAny: [{ key: "lit", min: 64 }],
    leadHook: "報館特闢「實學徵論」專欄，須已立門戶（或具秀才以上功名）且文才紮實者方可投書清議或赴書院共議。"
  },
  {
    id: "ed_steamer_canal",
    topic: "交通興利",
    title: "論沿江輪船與大運河漕幫並興之策",
    body: "大江南北商貨日繁，舊式木帆每受風汛阻滯，而新式官督商辦輪船晝夜兼程，三日可抵千里。若能劃分幹線與支河航路，令輪船運急貨、漕船載重糧，既免船工失業之虞，又開九州富庶之局。",
    minTier: 1,
    statAny: [{ key: "com", min: 66 }],
    requireAssetOrSilver: 220,
    leadHook: "漕幫與商輪局將於碼頭茶樓協商分線章程，須初立門戶、精曉貨殖且備商鋪或資本者方可參與議論。"
  },
  {
    id: "ed_relief_granary",
    topic: "民生社論",
    title: "論整頓常平義倉並倡紳商義賑之風",
    body: "歲有豐歉，亂世尤甚。近日數郡傳聞旱蝗，市井米價一日三漲。本館呼籲各州郡官署公開倉儲帳冊，更望城中大戶與商號踴躍設棚施粥、平價糶糧，凡義舉者本報必登名表揚，以勵清風。",
    minTier: 1,
    statAny: [{ key: "lit", min: 62 }, { key: "com", min: 62 }],
    requireGrainOrSilver: 160,
    leadHook: "坊間義倉籌備會正邀已立門戶、懂帳理且確有糧銀儲備之士紳共議平糶章程，絕非空談可預。"
  }
];

// Grounded street-level society & municipal news stories (all-male world) with realistic clue hooks
const JINGBAO_SOCIETY_NEWS = [
  { id: "soc_tea_poem", tag: "巷議民生", title: "城南茶肆書生辨詩折服豪商", body: "昨日城南水畔茶樓聚眾鬥詩，一名布衣書生以三首詠亂世流民之七律令滿座動容，連原本傲慢的富商東家亦起立敬茶，當場解囊贈銀助其赴試，傳為街頭佳話。", statAny: [{ key: "lit", min: 60 }], leadHook: "茶肆東家興致未減，數日內續設詩擂，須具紮實詩文底子方敢登台應試。" },
  { id: "soc_pawn_inkstone", tag: "坊市奇聞", title: "當鋪老掌櫃慧眼識破贗品古硯", body: "西市老字號當鋪日前來了一名自稱前朝遺老之客，兜售所謂御賜端溪名硯，卻被老掌櫃一眼點出落款刀工破綻。本報特此提醒諸位藏家，亂世流當珍玩宜細辨真偽。", statAny: [{ key: "com", min: 58 }, { key: "sch", min: 58 }], leadHook: "西市當鋪近來常有亂世流當舊物待鑑，須眼力老道、深諳行情者方能受邀掌眼。" },
  { id: "soc_herb_charity", tag: "醫道善行", title: "濟世藥堂連夜施藥平息秋燥時疾", body: "入季以來碼頭搬運腳夫多染風熱咳嗽，城西老郎中聯同兩名年輕學徒連夜熬製清肺草湯免費施予三百餘碗，街坊聯名送去「仁心妙手」木匾一面。", statAny: [{ key: "lit", min: 56 }, { key: "sch", min: 56 }], skillBypass: "杏林妙手", leadHook: "藥堂施藥人手吃緊，正尋通曉文理藥性（或具杏林妙手）之人搭手理方記帳。" },
  { id: "soc_opera_star", tag: "戲園趣聞", title: "丹桂戲樓頭牌清衣一曲《長安雪》滿堂彩", body: "昨晚丹桂戲樓夜場座無虛席，頭牌男旦水袖翻飛、唱腔清越，樓上雅座諸位名流爭擲香囊與賞銀，散場後長街燈火直到二更方歇。", statAny: [{ key: "art", min: 58 }], leadHook: "丹桂戲樓尚有加演場次，唯音律詞牌造詣深厚者方能於戲迷論曲間說得上話。" },
  { id: "soc_night_steamer", tag: "商埠雜記", title: "碼頭輪船新開夜航引來滿岸看客", body: "廣陵渡口近來試開掛燈夜航商輪，汽笛聲響徹江面，兩岸茶棚小販與書生紛至沓來觀奇，連帶渡口宵夜餛飩攤一夜多賣出二百碗。", statAny: [{ key: "com", min: 58 }, { key: "sch", min: 58 }], leadHook: "碼頭夜航初試牽動短途急貨帳務，須久歷商市、精於籌算者方能看出門道。" },
  { id: "soc_fake_bill", tag: "治安警訊", title: "巡防營破獲偽造銀票案提醒坊市核印", body: "郡城巡防兵丁昨夜於城北客棧查獲一夥私刻錢莊印信之徒。各商號掌櫃與百姓收兌大額銀票時，務必對光查驗暗紋防偽，切莫貪快吃虧。", statAny: [{ key: "sch", min: 60 }, { key: "com", min: 58 }], leadHook: "坊間仍有零星假票暗流未清，唯思慮縝密、識得錢莊暗記之人方敢代商鋪核票查印。" },
  { id: "soc_academy_debate", tag: "文壇軼事", title: "書院學子於酒樓辯論鹽鐵策論至夜半", body: "數名準備赴考之寒門舉子昨夜在青雲酒樓圍爐夜話，就均田與商稅爭得面紅耳赤，掌櫃聽得入神竟免去整桌溫酒之資，笑言「預祝諸君早登金榜」。", statAny: [{ key: "lit", min: 60 }], leadHook: "舉子們相約旬內再聚青雲酒樓續論時務，須經史策論功底紮實者方能入席切磋。" },
  { id: "soc_beggar_ledger", tag: "市井暖聞", title: "寒夜老乞丐歸還遺落帳冊獲布莊留用", body: "布莊夥計日前趕路不慎遺落年終總帳，幸得街角老乞丐原封拾還並守候兩個時辰。布莊東家感激其義，不僅贈以棉袍十兩，更破例收其入庫房照看門戶。", statAny: [{ key: "com", min: 56 }, { key: "sch", min: 56 }], leadHook: "布莊東家正招募精熟算盤帳目之人協助清點換季存布，非粗通字墨者所能勝任。" }
];

// Steamer / river-shipping timetable definitions
const JINGBAO_STEAMER_ROUTES = [
  { id: "stm_guangling", vessel: "「江晏號」商辦輪船", route: "廣陵 ⇄ 丹陽 ⇄ 會稽", departDays: "每月初三、十三、廿三辰時啟碇", fare: "客票 12 兩 · 貨艙每百斤 4 兩", duration: "順水 2 日 / 逆水 3 日", cargoHint: "宜運江南綢緞、名茶與官鹽" },
  { id: "stm_luojing", vessel: "「通濟號」官督快輪", route: "洛京津渡 ⇄ 廣陵 ⇄ 開封", departDays: "每月初五、十五、廿五巳時啟碇", fare: "客票 18 兩 · 官商急件當日發電報關", duration: "直航 3 日", cargoHint: "直達京華行市，書畫珍玩最俏" },
  { id: "stm_changsha", vessel: "「湘雲號」長江貨輪", route: "長沙 ⇄ 南郡 ⇄ 蜀郡峽口", departDays: "每月初八、十八、廿八卯時啟碇", fare: "客票 15 兩 · 糧袋特惠 3 兩", duration: "平水 4 日", cargoHint: "巴蜀蜀錦與湖湘稻米大宗往來" },
  { id: "stm_taiyuan", vessel: "「靖北號」漕河聯運船", route: "陳留 ⇄ 太原渡口 ⇄ 北疆商埠", departDays: "每月初六、廿一午時啟碇", fare: "客票 16 兩 · 鐵器藥材專艙", duration: "水陸聯運 4 日", cargoHint: "河東精鐵、邊馬皮毛與軍糧急運" }
];

// City playhouse opera & drama schedule listings
const JINGBAO_THEATER_PLAYS = [
  { venue: "天樂茶園", showTime: "午場申時 · 夜場戌時", play: "《平亂忠義傳》全本武戲", lead: "京城名武生領銜 · 鑼鼓刀馬絕技", ticket: "池座 2 兩 · 樓上官座 12 兩" },
  { venue: "丹桂戲樓", showTime: "夜場酉時三刻開鑼", play: "《畫舫紅梅記》新編崑腔", lead: "江南頭牌清衣名伶 · 絲竹壓軸", ticket: "散座 3 兩 · 珠簾雅廂 18 兩" },
  { venue: "松竹水榭", showTime: "晚場戌時初點燈", play: "《寒門狀元錄》連臺文戲", lead: "清流名角串演 · 科舉折桂佳話", ticket: "水榭茶座 4 兩 · 包廂 20 兩" },
  { venue: "廣和戲園", showTime: "午場未時 · 連演三日", play: "《絲路萬金行》市井喜劇", lead: "名丑名生對戲 · 商幫奇譚妙趣橫生", ticket: "正廳 2 兩 · 頭等茶桌 10 兩" },
  { venue: "慶昇平戲院", showTime: "夜場戌時開演", play: "《朔風鐵騎歌》邊關大戲", lead: "河東老班底獻藝 · 氣吞萬里如虎", ticket: "散座 2 兩 · 二樓包廂 15 兩" }
];

// Commercial classified advertisements in Jingbao
const JINGBAO_CLASSIFIED_ADS = [
  { shop: "同春堂百年老藥鋪", category: "醫藥養生", copy: "精製金瘡玉露膏、紫蘇安胎飲與四時避瘴香丸，童叟無欺，持本報剪角購藥贈煎藥瓷罐一隻！" },
  { shop: "錦雲蘇杭綢緞總莊", category: "布匹成衣", copy: "新到湖絲暗花素緞、雲紋官袍料子與秋冬季玄狐皮領，批發零售一律平價，承接各大世家定製。" },
  { shop: "通匯銀號九州總櫃", category: "匯兌錢莊", copy: "專辦九州異地銀票通兌、商幫短期周轉借貸與典當寄押，手續簡明、信譽昭著，憑官印或房契即日放款。" },
  { shop: "翰林墨莊古籍刻坊", category: "書畫文房", copy: "精刻歷科狀元策論選編、經史善本與徽墨端硯，寒門舉子憑童生文憑購書一概八折，助君金榜題名！" },
  { shop: "醉仙釀酒總坊", category: "名酒茗茶", copy: "窖藏十年狀元紅、西域葡萄美酒與雨前龍井新茶到店，設宴款待同僚親朋皆宜，滿十壇免費送貨上門。" },
  { shop: "聚寶齋古玩鑑藏行", category: "珠寶古玩", copy: "高價收購前朝法帖、羊脂白玉珮與青銅古鼎，兼請名師代客掌眼鑑定真偽，絕不洩漏藏家姓氏。" }
];

// Literary supplement pieces (poetry, essays, anecdotes)
const JINGBAO_LITERARY_PIECES = [
  {
    id: "lit_rain_lantern",
    genre: "七言律詩",
    title: "《江樓夜雨聽鐘》",
    authorTag: "江南布衣詞客 寄稿",
    content: "孤燈斜照舊青衫，十里江聲咽暮帆。亂世功名如夢過，寒窗筆墨向誰緘。梅花未肯隨塵老，竹影偏宜帶雪銜。莫道浮生無定處，一壺春酒共長談。",
    commentary: "主筆評：起句清峭，尾聯於亂世蒼涼中別具溫柔襟懷，讀之令人胸臆一暢。",
    stat: "lit"
  },
  {
    id: "lit_teahouse_notes",
    genre: "市井筆記",
    title: "《茶煙錄 · 記老茶師烹雪》",
    authorTag: "會稽聽雨生 撰",
    content: "予嘗於大雪之晨過水畔茶寮，見白髮茶師取梅梢新雪入陶壺，以橄欖炭微火慢炙。茶湯初沸如蟹眼，清香竟壓過滿街炭煙。師笑謂予曰：「世道愈急，煮茶愈不可急。心火不躁，方能品出苦盡回甘。」予深以為然，歸而誌之。",
    commentary: "主筆評：借烹茶喻處世定力，寥寥百字而禪意盎然，最宜奔忙之人細品。",
    stat: "art"
  },
  {
    id: "lit_frontier_song",
    genre: "樂府古風",
    title: "《河東行 · 贈戍邊諸君》",
    authorTag: "太原舊客 賦",
    content: "朔風捲沙吹鐵甲，殘月低懸古塞樓。千里電報飛羽急，一樽濁酒解離愁。男兒立志扶傾廈，豈為封侯浪白頭。願得長河清晏日，歸來策馬看春秋。",
    commentary: "主筆評：蒼勁豪邁，兼得邊塞氣象與世家家國情懷，與近日戰事專電互為映照。",
    stat: "lit"
  },
  {
    id: "lit_plum_ink",
    genre: "風雅小品",
    title: "《寒梅點墨記》",
    authorTag: "洛京散人 錄",
    content: "冬夜試新墨，忽有一枝紅梅映窗，花影恰落宣紙正中。遂不復落字，順其影勢淡墨勾勒數筆，點以硃砂。翌晨懸於素壁，客來皆問此畫師出何門，予指窗外殘雪笑而不答。蓋人間至美，往往生於不期而遇。",
    commentary: "主筆評：筆致空靈雋永，深得文人畫「無意成佳」之妙趣。",
    stat: "art"
  },
  {
    id: "lit_lantern_ci",
    genre: "詞作 · 臨江仙",
    title: "《元夕長街偶見》",
    authorTag: "廣陵客 題",
    content: "火樹銀花連碧水，輕車暗度長橋。玉壺光轉夜迢迢。衣香人影裡，一笑破寒宵。莫問明朝風浪起，且將心事輕描。雙星微映畫欄高。紅塵千丈遠，此夜最難消。",
    commentary: "主筆評：清麗流轉而不流於俗豔，恰合江南燈市良夜光景。",
    stat: "art"
  }
];

// ==================== DUAL AFFINITY: FRIENDSHIP & ROMANCE STAGES ====================

// 5 Friendship bond stages governing camaraderie milestones and personality-specific events
const FRIENDSHIP_STAGES = [
  { stage: 0, id: "frd_s0", minAffinity: 0, title: "點頭之交", pillClass: "", desc: "初識寒暄，彼此尚止於禮節往來，未曾交心。" },
  { stage: 1, id: "frd_s1", minAffinity: 20, title: "杯酒相知", pillClass: "pill-cyan", desc: "志趣漸合，已能於茶煙酒肆間暢談時局與平生志向。" },
  { stage: 2, id: "frd_s2", minAffinity: 45, title: "患難相扶", pillClass: "pill-jade", desc: "亂世見真章，危急關頭願為彼此出頭解圍、互為奧援。" },
  { stage: 3, id: "frd_s3", minAffinity: 70, title: "莫逆知交", pillClass: "pill-gold", desc: "傾蓋如故、相知甚深，足以託付隱秘底牌與朝商重事。" },
  { stage: 4, id: "frd_s4", minAffinity: 90, title: "生死託付", pillClass: "pill-plum", desc: "肝膽相照、義重如山，願在五季亂世裡兩族互保、生死與共。" }
];

// 5 Romance devotion stages governing romantic milestones and personality-specific events
const ROMANCE_STAGES = [
  { stage: 0, id: "rom_s0", minRomance: 0, title: "未萌情愫", pillClass: "", desc: "彼此尚止於點頭之交或純粹友誼，情絲未動。" },
  { stage: 1, id: "rom_s1", minRomance: 20, title: "情竇初動", pillClass: "pill-cyan", desc: "目光漸為你停留，言談舉止間已藏著試探與不自覺的偏愛。" },
  { stage: 2, id: "rom_s2", minRomance: 45, title: "兩情繾綣", pillClass: "pill-gold", desc: "情意漸深難以掩飾，醋意、掛念與心照不宣的親近呼之欲出。" },
  { stage: 3, id: "rom_s3", minRomance: 70, title: "刻骨纏綿", pillClass: "pill-plum", desc: "矜持與防線盡數為你崩解，甘願深陷紅塵情網、靈肉交融。" },
  { stage: 4, id: "rom_s4", minRomance: 90, title: "傾心白首", pillClass: "pill-crimson", desc: "生死相許、此志不渝，願將餘生與所有軟肋盡數託付予你。" }
];

// 4 Core Personality Archetypes driving distinct friendship and romance milestone events
const PERSONALITY_ARCHETYPES = {
  gentle: {
    id: "gentle",
    name: "溫潤書卷型",
    pillClass: "pill-jade",
    desc: "含蓄體貼、細節深情，於筆墨茶煙與無聲守候中一步步淪陷。",
    friendDesc: "重諾守信、潤物無聲，與之相交如沐春風，危難時能以筆鋒清譽為你力挽狂瀾。"
  },
  bold: {
    id: "bold",
    name: "剛毅威武型",
    pillClass: "pill-gold",
    desc: "直率熾熱、護短霸道，愛憎分明且願以血肉之軀為你擋盡風雨。",
    friendDesc: "豪爽仗義、快意恩仇，一碗烈酒便能交心，沙場荒道皆敢與你背靠背殺出血路。"
  },
  aloof: {
    id: "aloof",
    name: "清冷出塵型",
    pillClass: "pill-cyan",
    desc: "外冷內熱、克制自持，一旦破冰動心便反差極強、甘為你跌落紅塵。",
    friendDesc: "君子之交淡如水，平日疏離寡言，然一旦認定為知音便千金一諾、暗中護持不求回報。"
  },
  sly: {
    id: "sly",
    name: "邪魅腹黑型",
    pillClass: "pill-plum",
    desc: "步步試探、挑逗攻心、獨佔欲深，算盡天下卻唯獨向你交出底牌。",
    friendDesc: "棋逢對手、亦師亦友，最愛與你合謀拆局反坑權貴，表面損友嘴毒實則最靠得住。"
  }
};
