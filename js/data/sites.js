// 「更多网站」界面的网站配置。
// 新增网站：对应分类的 sites 数组加一条记录，并把截图放到 assets/sites/。
// + 三语语言包各加 ui.moreSites.siteN.name。
// name 走语言包；url（前往）与 source（来源）是数据，不入语言包。
const matchSites = [
  {
    img: 'assets/sites/site1.webp',
    nameKey: 'ui.moreSites.site1.name',
    url: 'https://website.homeworkkun.top',
    source: 'https://website.homeworkkun.top/WIKI/%E8%AE%A1%E7%AE%97%E5%99%A8',
  },
  {
    img: 'assets/sites/site7.webp',
    nameKey: 'ui.moreSites.site7.name',
    url: 'https://www.bilibili.com/toy/dwrgqyxz/index.html',
    source: 'https://www.bilibili.com/video/BV1QFW36LEqp',
  },
  {
    img: 'assets/sites/site8.webp',
    nameKey: 'ui.moreSites.site8.name',
    url: 'https://cage-arena.app.workbuddy.host',
    source: 'https://www.bilibili.com/video/BV1jUaD6sE25',
  },
  {
    img: 'assets/sites/site4.webp',
    nameKey: 'ui.moreSites.site4.name',
    url: 'https://idvmap.funnytools.top',
    source: 'https://www.bilibili.com/video/BV1tfth63EoK',
  },
  {
    img: 'assets/sites/site5.webp',
    nameKey: 'ui.moreSites.site5.name',
    url: 'https://mimaji.ok.kimi.link',
    source: 'https://v.douyin.com/YHVQ5T_W8Hc',
  },
  {
    img: 'assets/sites/site6.webp',
    nameKey: 'ui.moreSites.site6.name',
    url: 'https://ban.guojam.xyz',
    source: 'https://www.bilibili.com/video/BV166GP6yE1v',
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
        url: 'https://pkuidv.com',
        source: 'https://space.bilibili.com/449052844',
      },
      {
        img: 'assets/sites/site_pil2.png',
        nameKey: 'ui.moreSites.site_pil2.name',
        url: 'https://pkuidv.com/lottery',
        source: 'https://pkuidv.com/lottery',
      },
      {
        img: 'assets/sites/site_pil3.png',
        nameKey: 'ui.moreSites.site_pil3.name',
        url: 'https://ivlforecast.cn',
        source: 'https://ivlforecast.cn',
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
    sites: [
      {
        img: 'assets/sites/site2.webp',
        nameKey: 'ui.moreSites.site2.name',
        url: 'https://www.bilibili.com/toy/dwrgdraw',
        source: 'https://www.bilibili.com/video/BV1YxhU6BEei',
      },
      {
        img: 'assets/sites/site3.webp',
        nameKey: 'ui.moreSites.site3.name',
        url: 'https://idv.ethan0ne.com',
        source: 'https://www.bilibili.com/video/BV1YCctzDEGb',
      },
    ],
  },
  {
    id: 'notes',
    titleKey: 'ui.moreSites.category.notes.title',
    noteKey: 'ui.moreSites.note',
    sites: [],
  },
];
