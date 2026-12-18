import { safeStorageGet, safeStorageSet, christmasCount, purchaseLabel } from './logic.js';
import { getVehicle, getPaint } from './palette.js';

// Keep the opening, the letter and its four-character postcard title together.
// No invented mileage, trips, telemetry or dates, even on the one-tap path.
export const WISHES = [
  ['圣诞快乐！', '这棵树，送给你。', '圣诞快乐',
    '大家都把礼物放在圣诞树下。我想了好久，决定把自己变成一棵圣诞树。',
    '等树顶那颗星亮起来，记得许愿呀。'],
  ['听，圣诞铃响了！', '猜猜我在哪儿？', '铃儿叮当',
    '听见两声清脆的铃响了吗？顺着声音找一找，圣诞树旁边，那辆冲你眨眼睛的车就是我。',
    '圣诞快乐，终于等到你啦！'],
  ['圣诞树顶的星星，', '留给你许愿。', '圣诞星愿',
    '我问圣诞老人，树顶那颗星能许几个愿？他说，给你一个，给我一个。',
    '我把我的也给你。你可以再许一个了。'],
  ['你的圣诞礼物，', '藏在夜空里。', '圣诞烟花',
    '我找不到能装下整片夜空的礼物盒，只好请圣诞老人帮忙，把彩带一条条系在烟花上。',
    '轻点夜空，拆开我送你的圣诞礼物吧。'],
  ['这个圣诞，', '换我当雪橇。', '雪橇出发',
    '圣诞老人的雪橇靠驯鹿拉，我有四个轮子。今晚咱们都负责送礼物。',
    '我负责把最珍贵的你，平平安安送到家。'],
  ['圣诞老人来过了，', '他托我带句话。', '圣诞口信',
    '圣诞老人趴在我的车窗边说：「那个总给别人挑礼物的人，别忘了拆树下那份写着自己名字的礼物。」',
    '说的就是你。快去拆礼物吧！'],
  ['圣诞夜的车灯，', '会说一句悄悄话。', '圣诞灯语',
    '我练了好久，终于学会用车灯说「圣诞快乐」。闪一下是「圣诞」，再闪一下是「快乐」。',
    '轻轻碰一下我的车灯，我再说一遍。'],
  ['圣诞歌响了，', '这句你来唱！', '圣诞欢歌',
    '圣诞歌一唱到「叮叮当」，我就想让雨刷跟着打拍子。你看，车窗外的雪花也跳起来了。',
    '这场圣诞音乐会，唱跑调也有掌声。'],
  ['下一站，圣诞树下。', '给你留了第一排。', '圣诞树下',
    '我在圣诞树下给你找了个好位置。坐在车里，透过前挡风玻璃，刚好能看见整棵树从下往上亮起来。',
    '最上面那盏灯亮时，我们一起说圣诞快乐。'],
  ['圣诞袜挂好了吗？', '我也想挂一只。', '袜里惊喜',
    '要是车也能挂圣诞袜，我就把它挂在后视镜上。袜子不用太大，装得下一张小纸条就好。',
    '纸条上写着「明年圣诞，还和你一起过」。'],
  ['圣诞夜下雪了，', '来车窗上画棵树。', '窗上圣诞',
    '车窗蒙上了薄薄一层雾。你画圣诞树，我来找一盏街灯，刚好落在你画的树尖上。',
    '瞧，我们俩合画的圣诞卡，亮了。'],
  ['圣诞彩灯亮了，', '我也想加入。', '彩灯初上',
    '松树披上了金色的小灯，橱窗挂满了红色的星星。我往旁边一停，车身也映出了一整条圣诞长街。',
    '你看，今晚我穿了件会发光的圣诞毛衣。'],
  ['圣诞夜，想见谁？', '咱们去接吧。', '圣诞相聚',
    '要是圣诞晚餐还空着一个座位，就给那个人打个电话吧。你说「我们来接你」，我在楼下亮着灯等。',
    '愿你想念的人，今晚就坐在身旁。'],
  ['圣诞晚餐快好了，', '我们回家吧。', '圣诞团圆',
    '我最喜欢圣诞夜的最后一小段路。拐个弯，就能看见窗边的圣诞树，和有人特意为你留的一盏灯。',
    '快上楼吧，替我也说一声圣诞快乐。'],
  ['圣诞帽借我戴戴？', '就戴一小会儿。', '红帽合影',
    '停车拍圣诞合照时，记得给我也留个位置。红帽子要是太小，歪歪地搁在车顶上就很好看。',
    '来，看镜头。三、二、一，圣诞快乐！'],
  ['圣诞树下有封信，', '是我写给你的。', '圣诞来信',
    '我请雪花替我写信，可它一落到纸上就化了。最后还是找圣诞老人借了支笔，写下了最想说的那句话。',
    '谢谢你在那么多辆车里选中了我。圣诞快乐！'],
  ['圣诞夜的雪人，', '也想搭个便车。', '雪人来访',
    '那个小雪人戴着红围巾，站在圣诞树下往我这边瞧。我正想请他上车，才想起车里开着暖风呢。',
    '咱们下车陪他过一会儿圣诞吧。'],
  ['搭座圣诞小屋吧，', '给我留个车库。', '姜饼小屋',
    '要是用姜饼搭一座圣诞小屋，记得给我也搭个小车库。屋顶撒满糖霜，门口停一辆巧克力做的我。',
    '愿你这个圣诞，连雪花都是甜的。'],
  ['圣诞夜的后备厢，', '还装得下一个愿望。', '满载圣诞',
    '礼物盒、大花环、给家人的圣诞卡，都放好啦。我还特意留了一个空位，给你一直没说出口的愿望。',
    '这回，先替自己许个圣诞愿望吧。'],
  ['圣诞钟声响了，', '快找找驯鹿！', '圣诞钟声',
    '听说圣诞钟声响到最后一下，驯鹿就会从屋顶飞过。你看左边的天空，我帮你盯着右边。',
    '要是先看见了，我就闪两下车灯。'],
  ['看那颗圣诞彩球，', '里面有我们俩！', '彩球倒影',
    '凑近那颗金色的圣诞彩球看看。里面有一辆圆滚滚的我，旁边还有一个笑弯了眼睛的你。',
    '这张小小的圣诞合影，我可要好好收藏。'],
  ['圣诞老人问我，', '最想要什么礼物。', '圣诞心愿',
    '我想要一张圣诞卡，画着一条落了雪的小路。路的这头是我，那头是你，正拿着车钥匙朝我走来。',
    '能和你一起过圣诞，我就很开心了。'],
  ['听，圣诞驯鹿来了！', '铃声越来越近了。', '驯鹿铃声',
    '叮，送你一颗树顶的星。叮，送你一场圣诞雪。最后一声轻一点，免得惊动屋顶上那只小驯鹿。',
    '叮，愿你今晚做个有雪橇的好梦。'],
  ['明年圣诞节，', '还一起过好吗？', '圣诞之约',
    '等明年街角又摆起圣诞树，我还想和你一起听这首歌。到时候，我们再来看看，今年许的愿实现了几个。',
    '先说好，明年圣诞，我还来接你。'],
];

const KEY = 'xiaomi-christmas-wishes-v2';
let history;
export function nextWish() {
  if (!history) {
    try { history = JSON.parse(safeStorageGet(KEY)); } catch { /* use an empty deck */ }
    history = Array.isArray(history) ? history.filter(i => Number.isInteger(i) && WISHES[i]) : [];
  }
  // Start a new deck without repeating the final card of the last one.
  const seen = new Set(history);
  let pool = WISHES.map((_, i) => i).filter(i => !seen.has(i));
  if (!pool.length) {
    pool = WISHES.map((_, i) => i).filter(i => i !== history.at(-1));
    history = [];
  }
  const index = pool[Math.floor(Math.random() * pool.length)];
  history.push(index);
  safeStorageSet(KEY, JSON.stringify(history));
  const [opening, closing, stars, message, signoff] = WISHES[index];
  return { index, opening, closing, stars, message, signoff };
}

export function letterFor(profile, wish, now) {
  const model = getVehicle(profile.modelId).name;
  const paint = getPaint(profile.paintId, profile.modelId).name;
  const count = profile.year ? christmasCount(profile.year, now) : null;
  return {
    ...wish, model, paint, year: now.getFullYear(),
    recipient: profile.nickname ? `亲爱的${profile.nickname}，` : '亲爱的主人，',
    memory: count ? `${purchaseLabel(profile.year, profile.month, 'dot')}  ·  我们的第 ${count} 个圣诞节` : '圣诞星愿夜  ·  一封来自爱车的信',
    signature: `你的${paint} ${model}`,
  };
}
