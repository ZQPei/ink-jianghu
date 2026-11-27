// 墨韵江湖 — 主线剧情、悬赏委托、随机江湖奇遇与成就碑

export const ORIGINS = [
  {
    id: "scholar",
    name: "书香门第",
    tag: "悟性出众",
    desc: "自幼熟读诗书，参悟武学事半功倍。",
    stats: { str: 14, agi: 16, con: 15, int: 25 },
    bonusSkill: { literacy: 12 },
    silver: 60,
  },
  {
    id: "hunter",
    name: "山野猎户",
    tag: "身法矫健",
    desc: "常年翻山越岭，闪避轻功与出手速度俱佳。",
    stats: { str: 17, agi: 24, con: 16, int: 13 },
    bonusSkill: { basic_qinggong: 8, basic_hidden: 6 },
    silver: 45,
  },
  {
    id: "smith",
    name: "铁匠学徒",
    tag: "臂力惊人",
    desc: "自小抡锤打铁，外功爆发刚猛无比。",
    stats: { str: 25, agi: 14, con: 19, int: 12 },
    bonusSkill: { basic_blade: 8, basic_unarmed: 6 },
    silver: 55,
  },
  {
    id: "orphan",
    name: "寒门孤儿",
    tag: "根骨奇佳",
    desc: "历经风霜却筋骨异于常人，气血浑厚、初始自带金创药与古玉线索。",
    stats: { str: 17, agi: 17, con: 23, int: 15 },
    bonusSkill: { basic_neigong: 8 },
    silver: 40,
    bonusItems: { jinchuang: 2 },
  },
];

// 6 幕主线《玄冥暗潮》
export const MAIN_QUEST_STEPS = [
  {
    step: 0,
    title: "第一幕 · 药堂失窃",
    goal: "前往「回春药堂」与平大夫交谈，了解古方失窃案的来龙去脉。",
    hint: "平安镇西侧的回春药堂，可在地图上直接点击相邻地点前往。",
  },
  {
    step: 1,
    title: "第二幕 · 竹林截信",
    goal: "前往「西郊竹林」击败「黑衣流寇」，夺回线索「玄冥密信」。",
    hint: "先在振威武馆练好基本功或买件武器防身，再从回春药堂往西进入西郊竹林。",
  },
  {
    step: 2,
    title: "第三幕 · 拜师扬帆",
    goal: "持密信回报「镇公所」沈镇长，随后出平安南门闯荡九州江湖（拜入五大门派之一，或以散人身份战力达到「江湖好手」）。",
    hint: "南门驿口可切换至「九州江湖」地图。五大门派皆有掌门可直接拜师。",
  },
  {
    step: 3,
    title: "第四幕 · 论剑扬名",
    goal: "前往「华岳论剑台」登台论剑，至少打通天榜第 2 重试炼，证明江湖实力。",
    hint: "在门派师父处请教高阶武学、打坐增进内力、配置好丹药与神兵后再登台。",
  },
  {
    step: 4,
    title: "第五幕 · 闯关夺令",
    goal: "北上「黑风崖 · 玄冥殿」，击败殿前「玄冥左右使」，夺取「玄冥铁令」。",
    hint: "玄冥左右使擅长寒毒掌法，记得备好大还丹与碧磷解毒丸。",
  },
  {
    step: 5,
    title: "终幕 · 决战玄冥",
    goal: "凭玄冥铁令直面玄冥殿主「夜无痕」，粉碎毒乱武林的阴谋！",
    hint: "建议综合战力达到「名动一方」或以上，合理利用绝招冷却与运功架招应对 Boss 爆发。",
  },
  {
    step: 6,
    title: "江湖不老 · 传奇续篇",
    goal: "你已击败夜无痕、名震九州！可继续收集隐藏绝学、登顶华岳论剑第 5 重，成为真正的武林神话。",
    hint: "不妨去西郊竹林寻独孤醉翁，或在论剑台向扫地老僧请教。",
  },
];

// 悬赏榜可重复接取的经典跑环/押镖/缉盗委托
export const BOUNTY_TEMPLATES = [
  {
    id: "deliver_herbs",
    name: "药堂急送",
    type: "visit",
    targetLocation: "pharmacy",
    targetNpc: "doctor_ping",
    desc: "替沈镇长把公文与药材批条送到「回春药堂」，面交平大夫。",
    rewardSilver: 36,
    rewardPotency: 42,
    rewardKarma: 3,
    minPower: 0,
  },
  {
    id: "clear_bamboo",
    name: "清剿竹林探子",
    type: "kill",
    targetNpc: "bandit_scout",
    needCount: 1,
    desc: "前往「西郊竹林」击败 1 名黑衣流寇，保障药农安全。",
    rewardSilver: 58,
    rewardPotency: 72,
    rewardKarma: 6,
    minPower: 520,
  },
  {
    id: "escort_south_road",
    name: "押镖江南驿道",
    type: "visit",
    targetLocation: "south_road",
    targetNpc: "travel_merchant",
    desc: "护送一批绸缎与银票出南门至「江南驿道」，交予胡商巴图签收。",
    rewardSilver: 78,
    rewardPotency: 88,
    rewardKarma: 5,
    minPower: 620,
  },
  {
    id: "hunt_highway",
    name: "缉拿绿林悍匪",
    type: "kill",
    targetNpc: "highway_robber",
    needCount: 1,
    desc: "在「江南驿道」剪除 1 名绿林悍匪，还官道商旅太平。",
    rewardSilver: 118,
    rewardPotency: 145,
    rewardKarma: 10,
    minPower: 860,
  },
  {
    id: "hunt_xuedao",
    name: "阻截血刀先锋",
    type: "kill",
    targetNpc: "xuedao_raider",
    needCount: 1,
    desc: "前往「血刀寨」外围击退 1 名血刀恶僧，震慑群魔。",
    rewardSilver: 155,
    rewardPotency: 195,
    rewardKarma: 12,
    minPower: 1150,
  },
];

// 随机江湖奇遇（移动或探幽时概率触发，带多分支选择）
export const RANDOM_EVENTS = [
  {
    id: "lost_purse",
    title: "拾金不昧",
    regions: ["town", "jianghu"],
    text: "你在路旁青石缝中拾到一个鼓囊囊的绣花荷包，里面约有三十两碎银，不远处一名老药农正焦急地四下寻觅。",
    choices: [
      {
        label: "追上去原物奉还",
        effect: { karma: 10, potency: 35, silver: 10 },
        result: "老药农感激涕零，硬塞给你十两谢礼，并指点了一处吐纳静心窍门（正气 +10，潜能 +35，银两 +10）。",
      },
      {
        label: "悄悄收入囊中",
        effect: { karma: -12, silver: 35 },
        result: "你不动声色将银两揣入怀中，脚步轻快地离开（银两 +35，正气 -12）。",
      },
    ],
  },
  {
    id: "broken_stele",
    title: "古碑残剑痕",
    regions: ["town", "jianghu"],
    text: "荒草丛中露出一截断碑，碑面三道凌厉剑痕入石三分，历经风雨仍隐隐透着凌云剑意。",
    choices: [
      {
        label: "凝神参悟剑痕（消耗 15 精力）",
        cost: { energy: 15 },
        effect: { potency: 75, exp: 40 },
        result: "你反复比划碑上运劲走向，忽觉胸中灵台一明，武学见解大进（潜能 +75，实战经验 +40）。",
      },
      {
        label: "拓下纹路留待日后",
        effect: { potency: 25, silver: 15 },
        result: "你记下轮廓顺手搜到碑下几枚前人遗落的铜钱（潜能 +25，银两 +15）。",
      },
    ],
  },
  {
    id: "mysterious_monk",
    title: "云游道人赠丹",
    regions: ["jianghu"],
    text: "道旁松荫下一名云游道人含笑打量你，抚须叹道：「小友眉宇清正、筋骨不凡，贫道这有两份机缘，择一受之吧。」",
    choices: [
      {
        label: "讨教行气心法",
        effect: { potency: 95, maxMpBonus: 12 },
        result: "道人轻点你膻中穴，一股暖流贯通奇经八脉（最大内力永久 +12，潜能 +95）。",
      },
      {
        label: "拜谢求取灵药",
        effect: { item: "dahuan_pill", itemQty: 1, silver: 20 },
        result: "道人解下葫芦倒出一粒香气扑鼻的「大还丹」赠你，飘然远去。",
      },
    ],
  },
  {
    id: "ambush_merchant",
    title: "官道救商",
    regions: ["jianghu"],
    text: "前方转角尘土飞扬，几名蒙面山贼正围住一架江南药商马车！商队伙计节节败退。",
    choices: [
      {
        label: "拔刀相助击退贼人（消耗 20 气血）",
        cost: { hp: 20 },
        effect: { karma: 15, silver: 85, potency: 70, item: "jinchuang", itemQty: 1 },
        result: "你纵身掠入战团，三两下惊退贼众。药商大喜过望，重金酬谢并奉上一瓶金创药！",
      },
      {
        label: "绕道而行不惹麻烦",
        effect: { karma: -4, energy: 10 },
        result: "你悄然从林间小径绕过是非之地，省下几分体力。",
      },
    ],
  },
  {
    id: "teahouse_chess",
    title: "茶寮残局",
    regions: ["town", "jianghu"],
    text: "路边茶寮摆着一盘「珍珑残局」，摆摊老叟笑眯眯道：「十两银子一局，解开便赠你百两心得！」",
    choices: [
      {
        label: "出 10 两银子落子破局",
        cost: { silver: 10 },
        checkStat: { stat: "int", threshold: 18 },
        successEffect: { silver: 55, potency: 90, exp: 30 },
        successResult: "你凝思片刻，妙手弃子争先，竟将死局盘活！老叟抚掌大笑，如约奉上彩头与武学心得！",
        failEffect: { potency: 35 },
        failResult: "苦思半晌终究差了一手，老叟虽收了茶资，仍指点了你几句变化之道（潜能 +35）。",
      },
      {
        label: "旁观片刻便走",
        effect: { potency: 15 },
        result: "你在一旁静观棋势，也略有所得（潜能 +15）。",
      },
    ],
  },
  {
    id: "ancient_chest",
    title: "山洞秘匣",
    regions: ["jianghu"],
    text: "你避雨钻进一处藤蔓遮蔽的岩洞，石壁缝里竟嵌着一只锈迹斑斑的玄铁小匣。",
    choices: [
      {
        label: "运劲强行震开（消耗 15 内力）",
        cost: { mp: 15 },
        effect: { silver: 110, potency: 60, item: "ningqi_pill", itemQty: 1 },
        result: "内劲透入锁芯咔哒一响！匣中藏着一叠银票与一瓶保存完好的「凝气散」。",
      },
      {
        label: "细察机关巧解",
        effect: { potency: 85, item: "antidote", itemQty: 1 },
        result: "你避开匣底暗针，安然取出碧磷解毒丸，顺带悟出几分机括巧劲（潜能 +85）。",
      },
    ],
  },
  {
    id: "herb_meadow",
    title: "幽谷灵草",
    regions: ["town", "jianghu"],
    text: "林间晨雾未散，一株叶片泛着淡金脉络的百年何首乌静静长在崖缝之中。",
    choices: [
      {
        label: "就地服食炼化",
        effect: { maxHpBonus: 18, hpHeal: 999 },
        result: "灵草入口微苦回甘，一股醇厚药力化入四肢百骸（最大气血永久 +18，气血全满）！",
      },
      {
        label: "小心采下卖给药商",
        effect: { silver: 75, potency: 25 },
        result: "你完整保留根须卖得好价钱（银两 +75，潜能 +25）。",
      },
    ],
  },
];

// 江湖成就碑
export const ACHIEVEMENTS = [
  { id: "first_win", name: "初试锋芒", desc: "赢得首场江湖战斗或切磋", check: (s) => s.stats.wins >= 1 },
  { id: "join_sect", name: "名门弟子", desc: "拜入九州五大门派之一", check: (s) => s.sect !== "none" },
  { id: "scholar_30", name: "饱读诗书", desc: "「读书识字」达到 30 级", check: (s) => (s.skills.literacy || 0) >= 30 },
  { id: "wealthy", name: "腰缠万贯", desc: "随身携带银两达到 500 两", check: (s) => s.silver >= 500 },
  { id: "secret_manual", name: "绝世奇缘", desc: "领悟任意一门隐藏绝学（独孤残剑或易筋真经）", check: (s) => Boolean(s.skills.dugu_sword || s.skills.yijin_neigong) },
  { id: "arena_3", name: "华岳扬名", desc: "通关华岳论剑台第 3 重试炼", check: (s) => s.arenaTier >= 3 },
  { id: "arena_5", name: "天下第一", desc: "登顶华岳论剑台第 5 重天榜", check: (s) => s.arenaTier >= 5 },
  { id: "beat_boss", name: "力挽狂澜", desc: "击败黑风崖玄冥殿主「夜无痕」", check: (s) => s.flags.boss_defeated },
];

export const RANDOM_NAMES = [
  "沈青崖", "林听雪", "顾沉舟", "苏墨白", "叶知秋",
  "陆惊鸿", "谢无尘", "温如玉", "楚云飞", "江疏影",
  "秦照夜", "白轻舟", "洛长风", "许凌霜", "宋清欢",
];
