// 「更多网站」界面的网站配置。
// 新增网站：对应分类的 sites 数组加一条记录，并把截图放到 assets/sites/。
// + 三语语言包各加 ui.moreSites.siteN.name / ui.moreSites.siteN.message。
// name/message 走语言包；url（前往）与 source（来源）是数据，不入语言包。
const matchSites = [
  {
    img: 'assets/sites/site1.webp',
    nameKey: 'ui.moreSites.site1.name',
    msgKey: 'ui.moreSites.site1.message',
    url: 'https://website.homeworkkun.top',
    source: 'https://website.homeworkkun.top/WIKI/%E8%AE%A1%E7%AE%97%E5%99%A8',
  },
  {
    img: 'assets/sites/site2.webp',
    nameKey: 'ui.moreSites.site2.name',
    msgKey: 'ui.moreSites.site2.message',
    url: 'https://www.bilibili.com/toy/dwrgdraw',
    source: 'https://www.bilibili.com/video/BV1YxhU6BEei',
  },
  {
    img: 'assets/sites/site3.webp',
    nameKey: 'ui.moreSites.site3.name',
    msgKey: 'ui.moreSites.site3.message',
    url: 'https://idv.ethan0ne.com',
    source: 'https://www.bilibili.com/video/BV1YCctzDEGb',
  },
  {
    img: 'assets/sites/site4.webp',
    nameKey: 'ui.moreSites.site4.name',
    msgKey: 'ui.moreSites.site4.message',
    url: 'https://idvmap.funnytools.top',
    source: 'https://www.bilibili.com/video/BV1tfth63EoK',
  },
  {
    img: 'assets/sites/site5.webp',
    nameKey: 'ui.moreSites.site5.name',
    msgKey: 'ui.moreSites.site5.message',
    url: 'https://mimaji.ok.kimi.link',
    source: 'https://v.douyin.com/YHVQ5T_W8Hc',
  },
  {
    img: 'assets/sites/site6.webp',
    nameKey: 'ui.moreSites.site6.name',
    msgKey: 'ui.moreSites.site6.message',
    url: 'https://ban.guojam.xyz',
    source: 'https://www.bilibili.com/video/BV166GP6yE1v',
  },
  {
    img: 'assets/sites/site7.webp',
    nameKey: 'ui.moreSites.site7.name',
    msgKey: 'ui.moreSites.site7.message',
    url: 'https://www.bilibili.com/toy/dwrgqyxz/index.html',
    source: 'https://www.bilibili.com/video/BV1QFW36LEqp',
  },
  {
    img: 'assets/sites/site8.webp',
    nameKey: 'ui.moreSites.site8.name',
    msgKey: 'ui.moreSites.site8.message',
    url: 'https://cage-arena.app.workbuddy.host',
    source: 'https://www.bilibili.com/video/BV1jUaD6sE25',
  },
];

export const MORE_SITE_CATEGORIES = [
  {
    id: 'pil',
    titleKey: 'ui.moreSites.category.pil.title',
    noteKey: 'ui.moreSites.category.pil.note',
    sites: [
      {
        img: 'assets/sites/site_pil1.jpg',
        nameKey: 'ui.moreSites.site_pil1.name',
        msgKey: 'ui.moreSites.site_pil1.message',
        url: 'https://pkuidv.com',
        source: 'https://space.bilibili.com/449052844',
      },
      {
        img: 'assets/sites/site_pil2.png',
        nameKey: 'ui.moreSites.site_pil2.name',
        msgKey: 'ui.moreSites.site_pil2.message',
        url: 'https://pkuidv.com/lottery',
        source: 'https://space.bilibili.com/449052844',
      },
    ],
  },
  {
    id: 'match',
    titleKey: 'ui.moreSites.category.match.title',
    noteKey: 'ui.moreSites.note',
    sites: matchSites,
  },
  {
    id: 'entertainment',
    titleKey: 'ui.moreSites.category.entertainment.title',
    noteKey: 'ui.moreSites.note',
    sites: [],
  },
  {
    id: 'notes',
    titleKey: 'ui.moreSites.category.notes.title',
    noteKey: 'ui.moreSites.note',
    sites: [],
  },
];
