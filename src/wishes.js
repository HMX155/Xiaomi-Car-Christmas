import { safeStorageGet, safeStorageSet, christmasCount, purchaseLabel } from './logic.js';
import { getVehicle, getPaint } from './palette.js';

// Keep the opening, the letter and its four-character postcard title together.
// No invented mileage, trips, telemetry or dates, even on the one-tap path.
export const WISHES = [
  ['今晚不赶路，', '陪你看场雪。', '岁岁安好', '导航先歇一会儿吧。你看，雪落在我的引擎盖上，刚好够写下你的名字。', '等你看够了，我们再慢慢回家。'],
  ['我把灯打开了，', '等你上车。', '一路有光', '如果今天有点难，就把那首喜欢的歌再放一遍。车停好了，歌还可以听完。', '愿你总有几分钟，安安静静属于自己。'],
  ['今晚的星星，', '都给你留着。', '得偿所愿', '圣诞老人问我想要什么。我说，想让握着方向盘的那双手，明年多拆几份喜欢的礼物。', '这封信，算我送你的第一份。'],
  ['今天辛苦了，', '换我陪你。', '日日欢喜', '关上车门，先把肩膀放松一点。外面的事可以等一等，我把这片落雪留给你。', '愿你被好好照顾，也记得疼爱自己。'],
  ['下次出发，', '去看海吧。', '奔赴山海', '想找个晴天，和你一路开到海边。车窗降下一半，让风把歌吹得跑了调。', '愿你惦记了很久的远方，终于有了出发日期。'],
  ['这一程，', '有你真好。', '平安喜乐', '我的世界从一把车钥匙开始。你坐进来的那一刻，我才知道，原来路可以通往那么多地方。', '谢谢你把我开回家。圣诞快乐。'],
  ['雪落得很慢，', '我们也慢一点。', '从容自在', '有些路适合开慢一点。比如路边的树挂满了灯，比如副驾的人刚好讲到故事最精彩的地方。', '愿你有时间，把喜欢的风景看完。'],
  ['新的一年，', '多些顺路的好运。', '一路顺风', '希望你出门时碰上的第一个灯是绿的，拐进小巷有热腾腾的早餐，回家还有个刚好空出的车位。', '再多一点好运，留给明天。'],
  ['我想送你，', '一个晴朗的早晨。', '万事胜意', '等雪停了，天刚蒙蒙亮，我们去找一家最早开门的早餐店吧。你喝口热的，我晒晒太阳。', '愿寻常的日子里，也总有小小的盼头。'],
  ['别急着下车，', '听完这首歌。', '自在如风', '要是你想多坐一会儿，我就把这里变成只坐得下几个人的音乐厅。你唱主角，雨刷打拍子。', '愿你每次出发，都能哼着喜欢的歌。'],
  ['这场烟花，', '请你坐第一排。', '心想事成', '我没有口袋，藏不住圣诞礼物。只好借用整片夜空，把想说的话都放进一场烟花里。', '抬头的那一刻，愿你刚好在笑。'],
  ['前方到站，', '今晚的好心情。', '好事发生', '有个地方，地图上怎么也搜不到。那里没有催促的消息，只有你、我和一整条会发光的街。', '今晚，咱们就停在这里吧。'],
  ['下一站，', '去见想见的人。', '常常相见', '副驾驶的位置，我替你留好了。想见谁就约个时间，哪怕只是一块儿去吃碗面。', '愿每一句改天见，都能定下日子。'],
  ['灯火亮了，', '我们回家吧。', '平安到家', '我很喜欢听你说「回家」。短短两个字，就给整座城市里那么多条路，选好了方向。', '愿你出门有好天气，回家有一盏灯。'],
  ['愿你的明天，', '比今天轻松。', '冬日安暖', '圣诞夜给自己放个小假吧。先别想明天还有多少事，给今晚留一杯热饮的时间。', '你可以晚一点再做那个很厉害的大人。'],
  ['把车窗摇下来，', '接一片雪吧。', '所遇皆甜', '小时候遇见下雪，总想伸手接一片。今天也试试吧，我把最亮的那一片照给你看。', '愿你长大以后，依然会为一场雪开心。'],
  ['这次听你的，', '想去哪就去哪。', '随心而行', '哪天没有安排，我们就挑一条没走过的路。也许拐过下个路口，就能遇到一片漂亮的晚霞。', '愿你偶尔绕个远路，也能满载而归。'],
  ['愿你的车窗，', '装满好风景。', '山河可期', '春天去看花，夏天去吹海风，秋天找一条铺满银杏的小路。到了冬天，我们再一起看雪。', '四季都留了座位，等你出发。'],
  ['今晚有件事，', '想当面谢谢你。', '一路相伴', '谢谢你在那么多种颜色、那么多辆车里选中了我。以后在人群里认出我，记得朝我挥挥手。', '我会用两下灯光，跟你打招呼。'],
  ['许一个愿吧，', '我替你保密。', '如愿以偿', '把那个还没说出口的小愿望，悄悄放进手套箱吧。等它实现的那天，记得带我一起去庆祝。', '第一首庆祝的歌，交给你来选。'],
  ['转过这个弯，', '有星光等你。', '前路明亮', '夜路上，我的车灯一次只照亮前面一小段。可只要我们往前走，下一段就会亮起来。', '看不清远处的时候，先走好眼前这一段。'],
  ['给自己一点掌声，', '你走了好远。', '未来可期', '偶尔也回头看看吧。也许今天握在手里的这把钥匙，就是从前的你期待了很久的礼物。', '替从前的你，夸夸现在的自己。'],
  ['今晚的星光，', '借你一半。', '美梦成真', '等你上楼，我就和路灯一起值夜班。天亮之前，烦恼都留在停车场，别带进梦里。', '睡个好觉吧，明早见。'],
  ['愿下一个路口，', '刚好是绿灯。', '顺遂如意', '碰上红灯也没关系，正好有时间看看街角那棵挂满灯的圣诞树。说不定还有人朝你挥手。', '愿赶路的日子里，也有意外的惊喜。'],
];

const KEY = 'xiaomi-snow-wishes-v1';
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
