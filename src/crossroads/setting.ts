export type Site = 'motel' | 'yard' | 'wash' | 'radio' | 'diner' | 'station'
export type Point = { x: number; z: number }
export type Place = Point & { id: Site; title: string; sign: string; owner: string; clue: string; detail: string }
export const places: Place[] = [
  {
    id: 'motel',
    title: '日落旅馆',
    sign: 'SUNSET',
    owner: '前台露丝',
    x: -9,
    z: -6.6,
    clue: '13 号房的留言',
    detail: '总机有一条没听完的录音。有人用一整晚的房费，买走了十分钟的沉默。',
  },
  {
    id: 'yard',
    title: '西街废车场',
    sign: 'SALVAGE',
    owner: '工头班尼',
    x: 9.4,
    z: -8.3,
    clue: '蓝色复写联',
    detail: '手写的车牌号没问题。签字那一栏，纸上却有两个人的笔迹。',
  },
  {
    id: 'wash',
    title: '蓝浪洗车行',
    sign: 'BLUE WAVE',
    owner: '收银员米娅',
    x: 20.6,
    z: 6.9,
    clue: '卡在滚筒里的胶卷',
    detail: '冲洗过的胶片边缘有一道坏点，最后一格刚好拍到了街对面。',
  },
  {
    id: 'radio',
    title: 'KABQ 电台',
    sign: 'KABQ',
    owner: '夜班主播埃利斯',
    x: -19.6,
    z: 7.6,
    clue: '没播完的电话',
    detail: '那人报了门牌号，随后是一长串投币的响声。有人替他挂断了电话。',
  },
  {
    id: 'diner',
    title: '流星餐厅',
    sign: 'COMET',
    owner: '店主朵拉',
    x: -7.9,
    z: 7.4,
    clue: '两杯咖啡的账单',
    detail: '一个人付了两份钱。第二杯咖啡早就凉了，对面的椅子却还没推回去。',
  },
  {
    id: 'station',
    title: '66 号加油站',
    sign: 'GAS · 66',
    owner: '修车工尼科',
    x: 8.2,
    z: 7.8,
    clue: '被人调快的时钟',
    detail: '加油泵的时钟比墙上快了七分钟。把两张收据叠起来，正好能对上。',
  },
]
export function place(id: Site) {
  return places.find((p) => p.id === id)!
}
export const isSite = (s: unknown): s is Site => places.some((p) => p.id === s)

export type Era = 'salvage' | 'mask' | 'coordinates'
export type Episode = {
  id: Era
  tag: string
  title: string
  hook: string
  site: Site
  original: string
  clock: string
  target: string
  witness: string
  witnessJob: string
  voice: string
  source: string
  risk: string
  bad: string
  good: string
  clue: string
  proof: string
  after: string
  reveal: string
  changed: string
}
export const episodes: Episode[] = [
  {
    id: 'salvage',
    tag: '第三季 · 旧房车',
    title: '最后一辆房车',
    site: 'yard',
    target: '那辆房车',
    clock: '2009 年 · 西街',
    hook: '一辆旧房车将在日落前被压成铁皮。车里的答录机上，有一通打给你的电话。',
    original: '房车在废车场被销毁，缉毒局失去了追查这间流动实验室的实物线索。',
    witness: '莉娅',
    witnessJob: '废车场的新调度员',
    voice: '“车里还有声音。第三遍了，每次都在找你。”',
    source: '莉娅把沾着机油的话筒递过来。电话里先是风声，接着有人低声报出了你的身份。',
    risk: '废车场会按原单开机',
    bad: '房车进了压碎机',
    good: '房车被单独封存',
    clue: '一张被改过时间的报废单',
    proof: '报废单的签收时间',
    after: '压碎机停了。第二天早上，调查组拿到了一辆完整的房车。',
    reveal: '房车牵出的证词上了本地早间新闻。',
    changed: '调查提前转向这辆房车的来历。',
  },
  {
    id: 'mask',
    tag: '第一季 · 荒漠',
    title: '失物招领',
    site: 'station',
    target: '学校的领用册',
    clock: '2008 年 · 九月',
    hook: '荒漠里捡到的防毒面具，侧面印着一所高中的校名。今晚会有个无辜的人替别人背锅。',
    original: '面具把调查引到了高中。学校的清洁工被当成嫌疑人，真正的源头仍藏在校园里。',
    witness: '艾达',
    witnessJob: '替学校运送器材的司机',
    voice: '“别把钥匙给他们。他那天根本就没来上班。”',
    source: '她从工具箱底翻出一张代班表。签名被雨水洇开，只剩下两道发蓝的横线。',
    risk: '校方会交出错页的领用册',
    bad: '错页的领用册被当作证据',
    good: '学校封存了原始领用册',
    clue: '器材室的代班表',
    proof: '面具借出时留下的签名',
    after: '校方取出了未涂改的原件。清洁工留住了工作，调查换了方向。',
    reveal: '一份互相矛盾的借用记录被公开，质询追到了管理层。',
    changed: '追查没有停在清洁工身上。',
  },
  {
    id: 'coordinates',
    tag: '第五季 · 归途',
    title: '最后一组坐标',
    site: 'motel',
    target: '地图的复写件',
    clock: '2010 年 · 夏末',
    hook: '一串沙漠坐标写在退房单背面。两个互不认识的车队，正在赶往同一片荒地。',
    original: '荒地里的交易演变成一场致命冲突。大部分埋金被带走，真相很久以后才浮出地面。',
    witness: '马特',
    witnessJob: '给旅馆送洗床单的工人',
    voice: '“地图上的叉是我画的。我以为他们只想找一条近路。”',
    source: '马特的手在抖。油印地图留下一层浅紫色的轮廓，刚好盖住两条土路的交点。',
    risk: '第二支车队会拿到复写件',
    bad: '第二支车队取走了坐标',
    good: '复写件被留在城里',
    clue: '地图边缘的一串里程数',
    proof: '两个车队的出发记录',
    after: '第二辆车没有出城。那条通往荒地的路在天黑前一直是空的。',
    reveal: '电台公开了两份互相冲突的报案时间，荒原上多了一队救援车。',
    changed: '两支车队再也没能在同一时刻赶到。',
  },
]
export const episode = (id: Era) => episodes.find((e) => e.id === id)!
export type Talent = 'people' | 'field' | 'press' | 'street'
export type Identity = { job: string; aim: string; talent: Talent; tint: number }
export const talents: Record<Talent, { name: string; effect: string }> = {
  field: { name: '勘察', effect: '第一次搜索能同时核实两条线索' },
  people: { name: '交涉', effect: '初次交谈就能赢得证人的信任' },
  press: { name: '传播', effect: '在任意地点都能把证据送上电台' },
  street: { name: '周旋', effect: '第一次拖延能多争取十二分钟' },
}
export const roles: Identity[] = [
  { job: '拖车司机', aim: '保住证物，让它别在今天消失', talent: 'street', tint: 0 },
  { job: '调查记者', aim: '把两份独立证据交给全城的听众', talent: 'press', tint: 1 },
  { job: '急诊护士', aim: '不管代价如何，先把证人送到安全的地方', talent: 'people', tint: 2 },
  { job: '保险调查员', aim: '查明谁在说谎，保住原始证据', talent: 'field', tint: 3 },
]
export const palette = ['#e78824', '#236f87', '#bd4632', '#487854', '#755791', '#e3ddbd']
export const clock = (left: number) => {
  const m = 18 * 60 + 10 - left
  return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0')
}
export const duration = 50
export const details: Record<Site, string> = {
  yard: '保住实物需要一份旁证，或一位愿意开口的证人。',
  radio: '拿到两份线索，就能把它们送上晚间新闻。',
  motel: '先听完证人的话，再安排安全的去处。',
  station: '车流和收据能替一个人证明他到过哪里。',
  diner: '这里能找到联系人，也能谈条件争取时间。',
  wash: '监控仍在运作。门口的收银员记得每一辆车。',
}
