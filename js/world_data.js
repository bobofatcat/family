// World data catalog inspired by House of Legacy (Wu Jin You Shi Jia)
// Adapted for an all-male ancient Chinese aristocratic clan legacy RPG.
// Includes 4 heterochromatic beauty protagonists, 5 heterochromatic child growth portraits,
// 7 non-heterochromatic NPC-descendant child portraits, 85 distinct multi-age / multi-hairstyle /
// multi-temperament adult NPC portraits, 6 painterly scene CG banners, and 16 interactive occupations.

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

// 5 Heterochromatic Child Portraits across Toddler (0-5), Child (6-11), and Teen (12+) stages
const CHILD_PORTRAITS = {
  toddler: [
    { id: "child_1", label: "幼兒 · 金藍異瞳幼童", src: "assets/child_1.jpg" },
    { id: "child_2", label: "幼兒 · 紫金異瞳雙髻童", src: "assets/child_2.jpg" }
  ],
  young: [
    { id: "child_3", label: "小童 · 翠金異瞳書童", src: "assets/child_3.jpg" },
    { id: "child_4", label: "小童 · 銀赤異瞳少主", src: "assets/child_4.jpg" }
  ],
  teen: [
    { id: "child_5", label: "少年 · 藍金異瞳美少年", src: "assets/child_5.jpg" }
  ]
};

// 7 Non-Heterochromatic NPC-Descendant & Town Child Portraits across Toddler, Young, and Teen stages
const NPC_CHILD_PORTRAITS = {
  toddler: [
    { id: "npc_child_1", label: "名門幼童 · 雙髻紅繩長命鎖", src: "assets/npc_child_1.jpg" },
    { id: "npc_child_2", label: "醫門稚童 · 藥囊麻衫小童", src: "assets/npc_child_2.jpg" }
  ],
  young: [
    { id: "npc_child_3", label: "將門小郎 · 紅繩馬尾木劍童", src: "assets/npc_child_3.jpg" },
    { id: "npc_child_4", label: "書香小童 · 玉環竹葉青衫郎", src: "assets/npc_child_4.jpg" }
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

// 85 Distinct NPC Portrait entries spanning all 13 hairstyles, diverse ages (19-52), bone structures & all 15 temperaments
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
  { id: "npc_85", src: "assets/npc_85.jpg", hairstyle: "披髮", group: "邪魅、陰柔與複雜氣質", temperament: "陰柔俊美、妖冶邪魅", beauty: "秦淮名伶花旦" }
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
  "劍術通玄": { desc: "武藝修習 +22%，平叛與決鬥戰力 +10", stats: { mar: 6 } },
  "算無遺策": { desc: "商才修習 +22%，商鋪與農莊收益 +15%", stats: { com: 6 } },
  "杏林妙手": { desc: "擅長醫理，每月自然恢復健康 +3，安胎調養效果倍增", stats: { lit: 3, sch: 3 } },
  "絲竹雅音": { desc: "藝才修習 +22%，雅宴與結交談心好感 +20%", stats: { art: 6 } },
  "縱橫捭闔": { desc: "計謀修習 +22%，朝堂策論交鋒戰力 +12", stats: { sch: 6 } },
  "丹青妙筆": { desc: "筆下山水傳神，魅力 +6，外出結交極易獲名流賞識", stats: { art: 4, cha: 5 } },
  "御馬善射": { desc: "跨郡行旅耗時減半，領兵作戰與私兵齊射更強", stats: { mar: 4, luc: 3 } },
  "察言觀色": { desc: "暗查血仇線索效率 +25%，交際好感增幅 +15%", stats: { sch: 4, cha: 4 } },
  "治田能手": { desc: "擅理農桑水利，農莊招佃加速、佃租與糧產 +22%", stats: { com: 5 } },
  "權謀機變": { desc: "辦理衙門差事冒險勝算 +8%，政績進境 +15%", stats: { sch: 5, lit: 3 } },
  "溫香調理": { desc: "精於薰香與暖閣調情，歡好默契 +20%，後宅和睦度更穩", stats: { cha: 5, art: 3 } }
};

const INNATE_GIFTS = {
  "文魁轉世": { desc: "天生文星入命，文才進境 +25%，科舉勝算 +8%", effect: { litGrow: 0.25, examBonus: 8 } },
  "武聖轉世": { desc: "筋骨奇佳，武藝進境 +25%，沙場戰力 +12", effect: { marGrow: 0.25, combatBonus: 12 } },
  "商聖轉世": { desc: "生具貨殖奇才，商鋪與行市獲利 +15%", effect: { comGrow: 0.25, profitBonus: 0.15 } },
  "琴仙轉世": { desc: "風雅絕塵，藝才進境 +25%，宴席與雅集好感 +20%", effect: { artGrow: 0.25, socialBonus: 0.2 } },
  "神機妙算": { desc: "智計過人，暗查血仇與策論交鋒優勢顯著", effect: { schGrow: 0.25, clueBonus: 0.2 } },
  "奇骨貫頂": { desc: "天生官相，仕途晉升政績加快 20%", effect: { meritBonus: 0.2 } },
  "貴人之相": { desc: "氣度華貴，每月家族聲望自然增長 +4", effect: { repBonus: 4 } },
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
  court: "assets/cg_imperial_court.jpg",
  chamber: "assets/cg_warm_chamber.jpg",
  war: "assets/cg_war_bandit.jpg",
  market: "assets/cg_market_night.jpg",
  spring: "assets/cg_hot_spring.jpg"
};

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
  { rank: 2, title: "寒門立戶", repReq: 120, maxShops: 4, maxFarms: 2, maxRetainers: 4, perk: "商鋪利潤 +5%，鄉試保舉無礙" },
  { rank: 3, title: "縣中大戶", repReq: 350, maxShops: 6, maxFarms: 3, maxRetainers: 6, perk: "可辦季度宴席，佃農投奔加速" },
  { rank: 4, title: "一郡望族", repReq: 800, maxShops: 9, maxFarms: 4, maxRetainers: 9, perk: "商鋪利潤 +10%，可組建家族私兵" },
  { rank: 5, title: "江南名門", repReq: 1600, maxShops: 12, maxFarms: 6, maxRetainers: 12, perk: "聯姻門檻降低，朝堂聲望倍增" },
  { rank: 6, title: "朝堂清流", repReq: 3000, maxShops: 16, maxFarms: 8, maxRetainers: 16, perk: "官員舉薦與彈劾勝算 +12%" },
  { rank: 7, title: "柱國閥閱", repReq: 5200, maxShops: 20, maxFarms: 10, maxRetainers: 20, perk: "可獲封地爵位，歲入大幅增長" },
  { rank: 8, title: "四世封王", repReq: 8500, maxShops: 25, maxFarms: 12, maxRetainers: 25, perk: "門閥勢傾朝野，可議立儲君" },
  { rank: 9, title: "萬世帝族", repReq: 14000, maxShops: 30, maxFarms: 15, maxRetainers: 30, perk: "問鼎九五，開創千秋門閥盛世" }
];

const EXAM_RANKS = [
  { level: 0, title: "白身", litReq: 0, bonus: "未取功名" },
  { level: 1, title: "秀才", litReq: 32, bonus: "免除丁稅，可赴鄉試" },
  { level: 2, title: "舉人", litReq: 52, bonus: "具入仕資格，第一名稱「解元」" },
  { level: 3, title: "貢士", litReq: 70, bonus: "入京殿試資格，第一名稱「會元」" },
  { level: 4, title: "進士", litReq: 84, bonus: "金榜題名，直授朝官，前三甲為狀元、榜眼、探花" }
];

const OFFICIAL_RANKS = [
  { rank: 0, title: "布衣白身", pin: "無品", salary: 0, meritReq: 0, desc: "未入官場，專心興家或準備科舉從軍。" },
  { rank: 1, title: "縣尉", pin: "正九品", salary: 35, meritReq: 0, desc: "掌一縣捕盜巡查，初入仕途。" },
  { rank: 2, title: "縣丞", pin: "正八品", salary: 60, meritReq: 80, desc: "佐理縣政錢糧，初具地方影響。" },
  { rank: 3, title: "縣令", pin: "正七品", salary: 100, meritReq: 200, desc: "一縣父母官，商鋪稅賦減免 10%。" },
  { rank: 4, title: "郡尉", pin: "正六品", salary: 160, meritReq: 380, desc: "掌一郡兵防與剿匪調遣。" },
  { rank: 5, title: "郡丞", pin: "從五品", salary: 240, meritReq: 620, desc: "總理郡中賦稅倉儲與學政。" },
  { rank: 6, title: "郡守", pin: "正五品", salary: 360, meritReq: 950, desc: "主政一郡，可頒行郡政令並修繕郡城。" },
  { rank: 7, title: "監察御史", pin: "從四品", salary: 500, meritReq: 1400, desc: "入京任職，可彈劾權貴、平反冤案。" },
  { rank: 8, title: "六部郎中", pin: "正四品", salary: 680, meritReq: 2000, desc: "掌管中央部司實務，權傾一時。" },
  { rank: 9, title: "六部侍郎", pin: "正三品", salary: 920, meritReq: 2800, desc: "朝廷重臣，可保舉族人與門客出仕。" },
  { rank: 10, title: "六部尚書", pin: "正二品", salary: 1300, meritReq: 3900, desc: "部院之首，左右朝堂財政與軍政。" },
  { rank: 11, title: "內閣大學士", pin: "從一品", salary: 1850, meritReq: 5400, desc: "參贊機務，位極人臣。" },
  { rank: 12, title: "當朝宰相", pin: "正一品", salary: 2600, meritReq: 7500, desc: "一人之下萬人之上，執掌天下大政。" }
];

const NOBILITY_TITLES = [
  { rank: 0, title: "無爵", fiefIncome: 0, troopsCap: 0, meritReq: 0 },
  { rank: 1, title: "開國男", fiefIncome: 120, troopsCap: 150, meritReq: 150 },
  { rank: 2, title: "開國子", fiefIncome: 240, troopsCap: 300, meritReq: 400 },
  { rank: 3, title: "鎮軍伯", fiefIncome: 450, troopsCap: 600, meritReq: 850 },
  { rank: 4, title: "忠武侯", fiefIncome: 820, troopsCap: 1200, meritReq: 1600 },
  { rank: 5, title: "護國公", fiefIncome: 1450, troopsCap: 2500, meritReq: 2900 },
  { rank: 6, title: "攝政郡王", fiefIncome: 2500, troopsCap: 5000, meritReq: 5000 }
];

const DESTINY_MODES = [
  {
    id: "standard", name: "標準世家", subtitle: "均衡體驗 · 門閥興衰",
    desc: "標準收支、朝堂考評與亂匪威脅，親密關係被內射方基礎懷孕率 15%，細水流長經營百年門閥。"
  },
  {
    id: "shura", name: "亂世修羅", subtitle: "高危亂局 · 厚賞軍功",
    desc: "叛軍劫掠與朝堂彈劾難度 +25%，開局糧銀更緊俏，但平叛軍功、查案回報與科舉聲望額外 +40%。"
  },
  {
    id: "pure_love", name: "一生一世一雙人", subtitle: "純愛專情 · 並肩白頭",
    desc: "僅限立一位正室、關閉納側與外室，與道侶雙人歡好、好感增幅與助陣加成大幅提升 60%，情深不負。"
  },
  {
    id: "harem", name: "風流門閥", subtitle: "紅塵萬花 · 醋海生波",
    desc: "廣納正室、側君與知己，好感提升 +20%，宴席私會與修羅場爭風吃醋事件頻率加倍，枝繁葉茂。"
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
  { id: "shop_grocery", name: "雜貨鋪", cost: 240, baseProfit: 34, stat: "com", desc: "經營油鹽百貨，本小利穩，最宜白手起家。" },
  { id: "shop_grain", name: "糧肉鋪", cost: 320, baseProfit: 46, stat: "com", desc: "經營米糧肉食，亂世剛需且可自供府邸糧草。" },
  { id: "shop_cloth", name: "錦繡布行", cost: 420, baseProfit: 62, stat: "com", desc: "經營蘇杭錦緞布匹，遇江南旺季獲利豐厚。" },
  { id: "shop_tea", name: "清風茶肆", cost: 480, baseProfit: 72, stat: "art", desc: "世家公子品茗議事之所，每月順帶打探一條血仇或政局消息。" },
  { id: "shop_book", name: "翰墨書肆", cost: 520, baseProfit: 76, stat: "lit", desc: "刻印話本典籍，提升本郡學風與家族聲望。" },
  { id: "shop_perfume", name: "玉露香粉店", cost: 580, baseProfit: 88, stat: "cha", desc: "專售名貴熏香與脂粉香油，世家名流趨之若鶩。" },
  { id: "shop_smith", name: "玄鐵鐵匠鋪", cost: 650, baseProfit: 96, stat: "mar", desc: "鍛造兵甲器械，戰時利潤暴漲並支援私兵裝備。" },
  { id: "shop_jewelry", name: "琳瑯珠寶行", cost: 880, baseProfit: 132, stat: "cha", desc: "專營名玉金簪，高門聘禮必備，利潤極高。" },
  { id: "shop_bamboo", name: "松竹館", cost: 960, baseProfit: 152, stat: "art", desc: "風雅瓦肆聽曲飲宴之所，財源滾滾且人脈廣博，偶有風月際遇。" },
  { id: "shop_bank", name: "通匯錢莊", cost: 1350, baseProfit: 220, stat: "sch", desc: "執掌匯兌借貸，需聲望達「縣中大戶」方能開設，月入千金。" }
];

// Cross-shop merchant guild synergy bonuses inspired by ancient Jiangnan & Shanxi merchant clans
const SHOP_SYNERGIES = [
  { id: "syn_silk_tea", name: "絲茶聯運商幫", reqText: "錦繡布行 ＋ 清風茶肆", reqAll: ["shop_cloth", "shop_tea"], profitBonus: 0.08, repBonus: 6, grainBonus: 0, affBonus: 0, troopDiscount: 0, desc: "全商鋪月利 +8% · 每月額外聲望 +6" },
  { id: "syn_grain_bank", name: "糧匯互保錢號", reqText: "糧肉鋪 ＋ 通匯錢莊", reqAll: ["shop_grain", "shop_bank"], profitBonus: 0.10, repBonus: 0, grainBonus: 10, affBonus: 0, troopDiscount: 0, desc: "全商鋪月利 +10% · 每月額外存糧 +10 擔" },
  { id: "syn_book_perfume", name: "雅韻風月文市", reqText: "翰墨書肆 ＋ 玉露香粉店／松竹館", reqAll: ["shop_book"], reqAny: ["shop_perfume", "shop_bamboo"], profitBonus: 0.08, repBonus: 0, grainBonus: 0, affBonus: 4, troopDiscount: 0, desc: "全商鋪月利 +8% · 每月額外情意 +4" },
  { id: "syn_smith_grain", name: "軍需鐵糧補給", reqText: "玄鐵鐵匠鋪 ＋ 糧肉鋪", reqAll: ["shop_smith", "shop_grain"], profitBonus: 0.08, repBonus: 0, grainBonus: 0, affBonus: 0, troopDiscount: 0.15, desc: "全商鋪月利 +8% · 私兵護院月餉 -15%" }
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
  { id: "dec_qingmiao", name: "青苗法", desc: "春貸秋還賑濟農戶，民心大增，每月政績 +18。" },
  { id: "dec_shiyi", name: "市易法", desc: "官府調劑百貨有無，城中商鋪利潤 +20%，行市波動更利套利。" },
  { id: "dec_moyi", name: "募役法", desc: "以銀代役減輕民怨，本郡安全與治安大幅上升。" },
  { id: "dec_taiyang", name: "胎養令", desc: "凡本郡男子懷胎孕育者，官府賜胎養穀並免丁稅，全族孕夫安胎穩固、懷孕率 +3%。" }
];

const CLAN_DOCTRINES = [
  { id: "doc_scholar", name: "詩書傳家", desc: "全族文才修習 +20%，科舉入仕勝算額外 +8%。" },
  { id: "doc_martial", name: "忠武立門", desc: "全族武藝修習 +20%，平叛剿匪戰力 +15%。" },
  { id: "doc_commerce", name: "貨殖興邦", desc: "商鋪利潤與農莊佃租永久 +18%，行市手續費全免。" },
  { id: "doc_romance", name: "深情不負", desc: "所有人物好感增幅 +20%，後宅和睦度極易維持。" },
  { id: "doc_bloodline", name: "枝繁葉茂", desc: "子嗣天資下限提高，族人壽元 +8 年，孕期更為平順。" },
  { id: "doc_vengeance", name: "枕戈待旦", desc: "查訪血仇線索效率 +30%，計謀修習與朝堂論辯勝算 +10%。" }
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
  { id: "med_heal", name: "金瘡玉露膏", type: "medicine", price: 75, health: 28, desc: "名醫配製傷藥，立即恢復健康 +28、消除傷病。" },
  { id: "med_fetus", name: "紫蘇安胎飲", type: "medicine", price: 120, fetalCare: 30, desc: "太醫院安胎良方，服後令有孕之人胎象大穩、健康 +15、心情 +10。" },
  { id: "med_fertility", name: "麒麟送子湯", type: "medicine", price: 240, fertilityBoost: 0.25, desc: "溫陽固本奇藥，歡好前服用可令當次被內射方受孕率額外 +25%（疊加至 40%）。" },
  { id: "med_aphrodisiac", name: "合歡醉春散", type: "medicine", price: 180, aphrodisiac: true, desc: "西域傳入的催情異香，歡好時觸發熾烈忘情劇情，好感與情動大幅激增。" },
  { id: "med_longevity", name: "龜齡延壽丹", type: "medicine", price: 680, lifespan: 12, desc: "珍稀養生大藥，服用後壽元上限 +12 年、健康全滿。" },
  { id: "med_mood", name: "醉仙桃花釀", type: "medicine", price: 65, mood: 22, stamina: 25, desc: "會稽佳釀，獨飲或對酌皆宜，心情 +22、體力 +25。" },
  { id: "gift_sachet", name: "艾草香囊", type: "gift", price: 42, affinity: 8, desc: "貨郎攤上常見的精巧香囊，物美價廉，前期贈人增好感 +8。" },
  { id: "gift_fan", name: "湘妃竹折扇", type: "gift", price: 110, affinity: 14, desc: "名家題詩折扇，贈予文人雅士極易博得歡心。" },
  { id: "gift_jade", name: "羊脂白玉珮", type: "gift", price: 220, affinity: 24, desc: "溫潤無瑕的古玉，贈予心儀之人好感大增。" },
  { id: "gift_sword", name: "青釭佩劍", type: "gift", price: 280, affinity: 26, combat: 12, desc: "寒光凜冽的寶劍，既可自佩增戰力，也可贈予武將結交。" },
  { id: "gift_horse", name: "照夜玉獅子", type: "horse", price: 460, affinity: 32, combat: 18, desc: "日行千里的西域駿馬，大幅縮短跨郡行旅耗時並提升戰力。" },
  // Intimate Relics (12 collectible romance artifacts)
  { id: "relic_oil", name: "沉水香玉露油", type: "relic", price: 220, charmBonus: 8, desc: "以南海沉香與茶油秘製，溫熱潤滑，令歡好纏綿倍添旖旎。" },
  { id: "relic_ribbon", name: "鮫綃紅綾帶", type: "relic", price: 260, charmBonus: 10, desc: "柔滑勝雪的紅綃絲帶，輕纏腕間便令帳中情趣橫生。" },
  { id: "relic_incense", name: "暖玉合歡爐", type: "relic", price: 320, charmBonus: 12, desc: "點燃時滿室暖香氤氳，驅散冬寒，令雙方情動難抑。" },
  { id: "relic_bell", name: "鎏金玉踝鈴", type: "relic", price: 280, charmBonus: 10, desc: "步履與輾轉間發出細碎清鳴，撩撥心弦。" },
  { id: "relic_jade_rod", name: "羊脂暖玉勢", type: "relic", price: 360, charmBonus: 14, desc: "溫水浸潤後觸手生溫的雕花暖玉器，為帳中添無盡感官刺激。" },
  { id: "relic_brush", name: "狼毫點絳筆", type: "relic", price: 240, charmBonus: 9, desc: "蘸取花露於肌膚鎖骨描畫詩句，風流雅致又惹人戰慄。" },
  { id: "relic_winecup", name: "雙鸞合巹杯", type: "relic", price: 300, charmBonus: 11, desc: "交杯共飲佳釀，最宜花燭之夜或定情之時。" },
  { id: "relic_mirror", name: "菱花鎏金鏡", type: "relic", price: 340, charmBonus: 12, desc: "映照帳中相擁剪影，令羞赧與沉溺交織難分。" },
  { id: "relic_feather", name: "孔雀翠羽拂", type: "relic", price: 250, charmBonus: 9, desc: "輕掃耳際腰窩，激起陣陣細密酥麻與輕喘。" },
  { id: "relic_chain", name: "銀絲鏤空鐲", type: "relic", price: 380, charmBonus: 13, desc: "細緻銀鏈相連的腕鐲，觸膚微涼，專為偏執深情之人預備。" },
  { id: "relic_beads", name: "暖玉連心珠", type: "relic", price: 420, charmBonus: 15, desc: "串以金絲的溫潤玉珠，考驗定力與情慾極限。" },
  { id: "relic_brocade", name: "雲錦鴛鴦被", type: "relic", price: 480, charmBonus: 16, desc: "蜀錦織就的雙人錦被，令每一次溫存皆如新婚燕爾。" }
];

const REVENGE_ACTS = [
  {
    act: 1, title: "第一卷 · 廢墟殘牌", clueReq: 1,
    summary: "在殘破祖宅的瓦礫與茶肆流言中，你發現當年截殺車隊的「黑風寨」匪徒身佩軍中制式短弩，絕非尋常流寇。",
    rewardRep: 60, rewardSilver: 200
  },
  {
    act: 2, title: "第二卷 · 鬼童蹤跡", clueReq: 3,
    summary: "順著暗市線索查出當夜帶隊劫殺的頭目正是盤踞山林的「鬼童丸」，他手裡竟握有你族當年的地契與半塊兵符。",
    rewardRep: 120, rewardSilver: 380
  },
  {
    act: 3, title: "第三卷 · 湘楚軍師", clueReq: 6,
    summary: "逼問匪眾後得知真正調度截殺路線的幕後軍師乃長沙黑風寨的「茶朔洵」，此人與京中權貴密信往來長達五年。",
    rewardRep: 220, rewardSilver: 600
  },
  {
    act: 4, title: "第四卷 · 朝堂密卷", clueReq: 10,
    summary: "結合大理寺舊檔與暗市帳冊，真相昭然若揭：當年你族掌握了朝中貪墨軍餉與勾結叛軍的鐵證，才遭借匪之手滅門封口。",
    rewardRep: 380, rewardSilver: 1000
  },
  {
    act: 5, title: "終卷 · 血債血償", clueReq: 15,
    summary: "平定黑風匪巢、於金殿呈上血證昭雪滿門！先祖牌位重入太廟配享，家族沉冤得雪，世家威名響徹九州。",
    rewardRep: 800, rewardSilver: 2500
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
  { id: "ach_child_jinshi", name: "一門進士", desc: "族中子嗣考取進士金榜題名，成就世家一門簪纓盛景" },
  { id: "ach_branch_out", name: "開枝散葉", desc: "為族中成年子嗣操辦外娶聯姻，廣開世家支脈" },
  { id: "ach_branch_adopt", name: "過繼承祧", desc: "於宗祠過繼旁系支脈俊彥子弟承續世家香火" },
  { id: "ach_study_companion", name: "世家伴讀", desc: "邀約九州他族或市井非異瞳幼裔入府伴讀切磋，廣結世家下代香火情誼" },
  { id: "ach_secret_tryst", name: "暗香密約", desc: "避開世俗耳目與心動之人赴紅塵密約，留下刻骨銘心的私密情緣" },
  { id: "ach_allure_shield", name: "玄影護駕", desc: "訓練貼身玄影暗衛隨行護駕，於亂世中守護家主免遭強擄與宵小輕薄" },
  { id: "ach_treasury", name: "義莊厚積", desc: "宗族族庫義莊存銀突破一千兩，亂世基業穩固" },
  { id: "ach_many_officials", name: "一門簪纓", desc: "保舉族中成年子嗣或門客出仕為官，成就一門多官盛景" },
  { id: "ach_clan_ally", name: "合縱連橫", desc: "透過門閥外交與九州名門締結商盟互市" },
  { id: "ach_retainer_team", name: "門客滿堂", desc: "延攬並委任三名以上家族門客各司其職" },
  { id: "ach_gen2", name: "薪火相傳", desc: "完成世代交替，由第二代家主接掌宗族" },
  { id: "ach_gen3", name: "三世簪纓", desc: "家族延續至第三代以上" },
  { id: "ach_revenge", name: "血債血償", desc: "查明滅門真相並昭雪血仇" },
  { id: "ach_wealth10k", name: "富甲一郡", desc: "家族現銀突破一萬兩" },
  { id: "ach_relics6", name: "風月琳瑯", desc: "收藏六件以上紅塵秘器" },
  { id: "ach_banquet", name: "高朋滿座", desc: "在府邸戲台花廳舉辦世家雅宴" },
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

// Seasonal traditional Chinese clan festivals (interactive once per festival month)
const SEASONAL_FESTIVALS = {
  1: { id: "fest_lantern", name: "上元燈會", cost: 80, desc: "火樹銀花夜，攜心儀之人或族人賞花燈猜燈謎，增進情緣與聲望。", rep: 35, mood: 15, aff: 8 },
  3: { id: "fest_qingming", name: "清明祭祖", cost: 60, desc: "修葺祖墳、焚香告慰先考先父英靈，穩固家族風水與後宅和睦。", rep: 45, mood: 10, aff: 4 },
  5: { id: "fest_dragonboat", name: "端午賽舟", cost: 75, desc: "江岸競渡、懸艾草佩香囊，驅除瘴癘傷病並提振族中武風。", rep: 35, mood: 12, aff: 6 },
  8: { id: "fest_midautumn", name: "中秋團圓宴", cost: 110, desc: "明月當空共品桂花釀，犒賞正室側君、門客與子嗣，合族融融。", rep: 50, mood: 18, aff: 10 },
  12: { id: "fest_newyear", name: "除夕守歲派歲銀", cost: 130, desc: "歲末給全府僕役、門客與子嗣發放壓歲紅封，祈願來年門庭更盛。", rep: 60, mood: 20, aff: 10 }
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

// Five Dynasties & Sixteen Kingdoms style rotating era banners
const DYNASTY_ERAS = [
  { id: "era_liang", name: "後梁紛爭", subtitle: "五季初亂 · 十六藩鎮割據", desc: "大淵崩解，中原藩鎮稱帝、四方諸侯林立，胡漢交鋒十室九空。" },
  { id: "era_jin", name: "河東晉興", subtitle: "沙陀鐵騎南下 · 汴洛易主", desc: "太原鐵騎越過太行，中原兵戈四起，北方士族紛紛攜族南渡。" },
  { id: "era_han", name: "漢周更迭", subtitle: "兵強馬壯者為天子", desc: "天子如走馬燈般更替，唯有築牢塢堡、廣積糧草與私兵之世家方能長存。" },
  { id: "era_nantang", name: "衣冠南渡", subtitle: "南北對峙 · 江南偏安", desc: "北地烽火未歇而江南文風鼎盛，丹陽、廣陵與蜀郡商路繁華。" },
  { id: "era_wuhu", name: "胡漢爭雄", subtitle: "朔漠南侵 · 十六國烽煙", desc: "邊關軍情十萬火急，節度使重賞軍功，草莽英雄與舊族並起。" }
];

// 4 Romantic Outing Spots for slow-burn emotional cultivation (once per month per NPC)
const ROMANTIC_DATE_SPOTS = [
  { id: "date_boat", name: "秦淮畫舫 · 泛舟夜話", cost: 35, stamina: 10, aff: 14, syn: 8, mood: 12, stat: "art", statGain: 1, desc: "明月照江波，於畫舫絲竹間並肩小酌訴心曲（好感+14、默契+8、藝才+1）。" },
  { id: "date_flower", name: "曲院賞梅 · 執手對弈", cost: 20, stamina: 10, aff: 12, syn: 6, mood: 10, harmony: 6, stat: "lit", statGain: 1, desc: "疏影暗香下棋枰相對，溫雅閒適最增內宅和睦（好感+12、文才+1、和睦+6）。" },
  { id: "date_lantern", name: "長街燈市 · 並肩看花燈", cost: 25, stamina: 10, aff: 13, syn: 6, mood: 14, affPts: 8, stat: "cha", statGain: 1, desc: "繁燈如晝人潮熙攘，暗中十指相扣添情意（好感+13、情意+8、魅力+1）。" },
  { id: "date_spring", name: "山莊暖泉 · 雲霧談心", cost: 50, stamina: 12, aff: 16, syn: 10, mood: 14, desire: 14, health: 6, harmony: 8, desc: "碧水氤氳洗盡塵勞，貼耳細語情意翻湧（好感+16、情動+14、默契+10、健康+6）。" }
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
  { id: "mact_pillow_talk", name: "枕畔夜話 · 紅燭交心", cost: 0, stamina: 8, aff: 12, syn: 10, harmony: 8, mood: 12, stat: "sch", statGain: 1, desc: "倚枕細訴朝堂政事與心底牽掛，心意相通（好感+12、默契+10、和睦+8、心情+12、計謀+1）。" },
  { id: "mact_co_manage", name: "共理中饋 · 墨韻添香", cost: 0, stamina: 10, aff: 10, syn: 8, harmony: 8, mood: 6, silverGain: 45, stat: "com", statGain: 1, desc: "與枕邊人同核府邸帳冊並理順產業，省費得銀+45兩（伴侶商才≥75額外+35兩，好感+10、和睦+8）。" },
  { id: "mact_brow_paint", name: "描眉束髮 · 暖閣溫情", cost: 0, stamina: 8, aff: 14, syn: 8, harmony: 10, desire: 14, affPts: 10, mood: 12, stat: "art", statGain: 1, desc: "晨起親手為伴侶束冠簪髮、理袖添香，溫存滿室（好感+14、情動+14、和睦+10、情意+10、藝才+1）。" },
  { id: "mact_family_meal", name: "合家小膳 · 闔府團圓", cost: 30, stamina: 8, aff: 12, syn: 6, harmony: 14, mood: 14, health: 5, familyKids: true, desc: "備家常溫馨小菜與伴侶及府中異瞳子嗣同敘天倫（好感+12、和睦+14、健康+5，全體子嗣好感+6、文藝+1）。" }
];

// 8 Zero-Silver Workplaces for penniless protagonist survival & early accumulation in chaotic times
const WORK_GIGS = [
  {
    id: "gig_scribe", name: "書肆抄經代書", place: "翰墨書肆",
    stat: "lit", secStat: "art", stamina: 15, basePay: 22, grainReward: 0,
    risk: 0, heavyForPregnant: false, occMatch: ["occ_noble", "occ_official"],
    clueChance: 0.08, allureGain: 0, cleanRepDelta: 2,
    desc: "替書肆抄錄經史孤本、代鄉鄰寫家書訴狀。體面清淨、零風險，依文才結薪並增文才 +1。"
  },
  {
    id: "gig_dock", name: "碼頭糧行扛包", place: "漕運碼頭",
    stat: "mar", secStat: "com", stamina: 22, basePay: 26, grainReward: 6,
    risk: 0, heavyForPregnant: true, occMatch: ["occ_graincloth", "occ_peddler"],
    clueChance: 0.06, allureGain: 1, cleanRepDelta: 1,
    desc: "於亂世碼頭卸貨扛糧包，雖耗氣力卻管飽兼發粗糧 6 擔！極適合防斷糧並磨鍊武藝 +1（孕期忌行）。"
  },
  {
    id: "gig_tavern", name: "酒樓茶肆跑堂說書", place: "清風茶肆",
    stat: "art", secStat: "cha", stamina: 16, basePay: 24, grainReward: 2,
    risk: 0, heavyForPregnant: false, occMatch: ["occ_storyteller", "occ_beggar"],
    clueChance: 0.24, allureGain: 1, cleanRepDelta: 0,
    desc: "端茶跑堂兼說段前朝逸聞，食客打賞豐厚，且最易偷聽藩鎮軍情與黑風寨血仇線索（24% 得線索）！"
  },
  {
    id: "gig_apothecary", name: "藥鋪碾藥學徒", place: "濟世藥堂",
    stat: "lit", secStat: "sch", stamina: 16, basePay: 24, grainReward: 0,
    risk: 0, heavyForPregnant: false, occMatch: ["occ_healer", "occ_diviner"],
    clueChance: 0.06, allureGain: 0, cleanRepDelta: 2,
    desc: "替坐堂郎中炮製草藥、謄寫藥方。做工同時調理氣血（健康 +4），有機率獲贈傷藥或安胎藥！"
  },
  {
    id: "gig_pawn_clerk", name: "牙行當鋪鑑寶幫工", place: "長街當鋪",
    stat: "com", secStat: "sch", stamina: 18, basePay: 30, grainReward: 0,
    risk: 0, heavyForPregnant: false, occMatch: ["occ_pawnbroker", "occ_broker"],
    clueChance: 0.10, allureGain: 0, cleanRepDelta: 0,
    desc: "替當鋪與牙行估價典當器物、核對房田契紙。商才 +2，偶有機緣撿漏藏寶圖殘片！"
  },
  {
    id: "gig_escort", name: "亂世鏢局護商押運", place: "龍門鏢局",
    stat: "mar", secStat: "sch", stamina: 24, basePay: 48, grainReward: 3,
    risk: 0.30, heavyForPregnant: true, occMatch: ["occ_general", "occ_thug", "occ_bandit"],
    clueChance: 0.22, allureGain: 0, cleanRepDelta: 2,
    desc: "五代亂世官道多匪，押鏢高薪厚賞！勝算依武藝與計謀檢定，成功得重酬＋武藝 +2＋聲望 +12；遇伏敗退將受傷（孕期忌行）。"
  },
  {
    id: "gig_music_hall", name: "松竹館清音伴奏獻藝", place: "松竹風月閣",
    stat: "art", secStat: "cha", stamina: 18, basePay: 42, grainReward: 0,
    risk: 0, heavyForPregnant: false, occMatch: ["occ_courtesan", "occ_noble", "occ_gambler"],
    clueChance: 0.14, allureGain: 4, cleanRepDelta: -2,
    desc: "憑異瞳絕色與琴藝戴紗伴奏清唱（賣藝不賣身、堅守元陽處子！）。纏頭賞銀最豐厚，艷名大漲且極易引權貴與花魁重金結交，唯清譽微降 -2。"
  },
  {
    id: "gig_yamen_clerk", name: "藩鎮幕府刀筆書吏", place: "郡守衙門",
    stat: "lit", secStat: "sch", stamina: 20, basePay: 38, grainReward: 0,
    risk: 0, heavyForPregnant: false, reqLit: 40, occMatch: ["occ_official", "occ_general"],
    clueChance: 0.16, allureGain: 0, cleanRepDelta: 3,
    desc: "須文才達 40 或具秀才功名方可應聘。替節度使與郡衙起草公文軍報，工錢優渥兼得政績 +12、清譽 +3！"
  }
];
