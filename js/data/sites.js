// 「更多网站」界面的网站配置。
// 新增网站：对应分类的 sites 数组加一条记录，并把截图放到 assets/sites/。
// + 三语语言包各加 ui.moreSites.siteN.name。
// name 走语言包；url（前往）与 source（来源）是数据，不入语言包。
// recommend: true 时显示推荐标识。
const matchSites = [
  {
    img: 'assets/sites/site1.webp',
    nameKey: 'ui.moreSites.site1.name',
    recommend: true,
    url: 'https://website.homeworkkun.top',
    source: 'https://website.homeworkkun.top',
  },
  {
    img: 'assets/sites/site_match_2.png',
    nameKey: 'ui.moreSites.site_match_2.name',
    recommend: true,
    url: 'https://website.homeworkkun.top/WIKI/%E8%AE%A1%E7%AE%97%E5%99%A8',
    source: 'https://website.homeworkkun.top',
  },
  {
    img: 'assets/sites/site_match_3.png',
    nameKey: 'ui.moreSites.site_match_3.name',
    recommend: true,
    url: 'https://hitbox.nor7on.com',
    source: 'https://www.tiktok.com/@longing4ida/photo/7711877878891220255',
  },
  {
    img: 'assets/sites/site7.webp',
    nameKey: 'ui.moreSites.site7.name',
    recommend: true,
    url: 'https://www.bilibili.com/toy/dwrgqyxz/index.html',
    source: 'https://www.bilibili.com/video/BV1QFW36LEqp',
  },
  {
    img: 'assets/sites/site8.png',
    nameKey: 'ui.moreSites.site8.name',
    recommend: true,
    url: 'https://cage-arena.app.workbuddy.host',
    source: 'https://www.bilibili.com/video/BV1jUaD6sE25',
  },
  {
    img: 'assets/sites/site_match_11.webp',
    nameKey: 'ui.moreSites.site_match_11.name',
    url: 'https://mimaji.ok.kimi.link',
    source: 'https://v.douyin.com/YHVQ5T_W8Hc',
  },
  {
    img: 'assets/sites/site_match_12.png',
    nameKey: 'ui.moreSites.site_match_12.name',
    url: 'https://idvmap.funnytools.top',
    source: 'https://www.bilibili.com/video/BV1tfth63EoK',
  },
  {
    img: 'assets/sites/site_match_13.png',
    nameKey: 'ui.moreSites.site_match_13.name',
    url: 'https://okwgit.github.io/Okw-IdentityV-tools',
    source: 'https://xhslink.cn/o/3cBUz2mbnpn',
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
    id: 'banpick',
    titleKey: 'ui.moreSites.category.banpick.title',
    noteKey: 'ui.moreSites.note',
    sites: [
      {
        img: 'assets/sites/site6.webp',
        nameKey: 'ui.moreSites.site6.name',
        recommend: true,
        url: 'https://ban.guojam.xyz',
        source: 'https://www.bilibili.com/video/BV166GP6yE1v',
      },
      {
        img: 'assets/sites/site_banpick_5.png',
        nameKey: 'ui.moreSites.site_banpick_5.name',
        url: 'https://idv-ban-team-1hn4.zai.site',
        source: 'https://xhslink.cn/o/3zfoui8fM2g',
      },
      {
        img: 'assets/sites/site_banpick_1.png',
        nameKey: 'ui.moreSites.site_banpick_1.name',
        url: 'https://www.bilibili.com/video/BV1E5z7B5EoL',
        source: 'https://www.bilibili.com/video/BV1E5z7B5EoL',
      },
      {
        img: 'assets/sites/site_banpick_4.jpg',
        nameKey: 'ui.moreSites.site_banpick_4.name',
        url: 'https://www.doubao.com/building/render/a20f2f6c55600?a=',
        source: 'https://www.bilibili.com/video/BV1bsnv6vE1X',
      },
      {
        img: 'assets/sites/site_banpick_6.png',
        nameKey: 'ui.moreSites.site_banpick_6.name',
        url: 'https://v.douyin.com/6MyK-l0diH4',
        source: 'https://v.douyin.com/6MyK-l0diH4',
      },
      {
        img: 'assets/sites/site_banpick_7.png',
        nameKey: 'ui.moreSites.site_banpick_7.name',
        url: 'https://v.douyin.com/4sY1hV1yLdI',
        source: 'https://v.douyin.com/4sY1hV1yLdI',
      },
    ],
  },
  {
    id: 'competition',
    titleKey: 'ui.moreSites.category.competition.title',
    noteKey: 'ui.moreSites.note',
    sites: [
      {
        img: 'assets/sites/site_competition_1.png',
        nameKey: 'ui.moreSites.site_competition_1.name',
        recommend: true,
        url: 'https://website.homeworkkun.top/%E8%B5%9B%E4%BA%8B%E6%95%B0%E6%8D%AE%E5%B1%95%E7%A4%BA/2.0/',
        source: 'https://website.homeworkkun.top',
      },
      {
        img: 'assets/sites/site_competition_2.png',
        nameKey: 'ui.moreSites.site_competition_2.name',
        recommend: true,
        url: 'https://www.xiaohongshu.com/s/poster?bgimg=https%3A%2F%2Fsns-redskillhub-s1.xhscdn.com%2Fred_app_image%2F1040g4m83287qlhkgmc5g5o8ntngg90ap19jmp60%3Fsign%3D4af38272e861348296c6e4fbb42c88d5%26t%3D6cefadcb&xhsshare=&appuid=6117ede10000000001008159&apptime=1796110922&deeplink=xhsdiscover%3A%2F%2FminiTool%2F6b028de10eddc300154dc3c0%3Fsource%3Dh5%26page_key%3D28%26xhsMpScreenMode%3Dfull%26share_id%3D9a52f174c7034ed2bb3bbcdea2801871%26share_channel%3Dcopy_link',
        source: 'https://xhslink.cn/o/4seX5koQzNd',
      },
      {
        img: 'assets/sites/site_competition_4.png',
        nameKey: 'ui.moreSites.site_competition_4.name',
        url: 'https://gitee.com/not_clever_syl/id5-bp-helper',
        source: 'https://www.bilibili.com/video/BV16v4s6zEAQ',
      },
      {
        img: 'assets/sites/site_competition_5.jpg',
        nameKey: 'ui.moreSites.site_competition_5.name',
        url: 'https://xhslink.cn/o/2smVvYJ8vun',
        source: 'https://xhslink.cn/o/2smVvYJ8vun',
      },
      {
        img: 'assets/sites/site_competition_11.png',
        nameKey: 'ui.moreSites.site_competition_11.name',
        recommend: true,
        url: 'https://487isagentleman.app.workbuddy.link/?sharecode=A3BP2VVX6W',
        source: 'https://space.bilibili.com/400556700',
      },
      {
        img: 'assets/sites/site_competition_12.jpg',
        nameKey: 'ui.moreSites.site_competition_12.name',
        recommend: true,
        url: 'https://www.bilibili.com/video/BV1GR4B6PEg6',
        source: 'https://www.bilibili.com/video/BV1GR4B6PEg6',
      },
    ],
  },
  {
    id: 'entertainment',
    titleKey: 'ui.moreSites.category.entertainment.title',
    noteKey: 'ui.moreSites.note',
    sites: [
      {
        img: 'assets/sites/site_entertainment_1.jpg',
        nameKey: 'ui.moreSites.site_entertainment_1.name',
        recommend: true,
        url: 'https://www.bilibili.com/video/BV1sDGEz5E9g',
        source: 'https://www.bilibili.com/video/BV1sDGEz5E9g',
      },
      {
        img: 'assets/sites/site3.webp',
        nameKey: 'ui.moreSites.site3.name',
        recommend: true,
        url: 'https://idv.ethan0ne.com',
        source: 'https://www.bilibili.com/video/BV1YCctzDEGb',
      },
      {
        img: 'assets/sites/site_entertainment_3.jpg',
        nameKey: 'ui.moreSites.site_entertainment_3.name',
        recommend: true,
        url: 'skin.moonset.top',
        source: 'https://xhslink.cn/o/1dmku06LAXm',
      },
      {
        img: 'assets/sites/site_entertainment_4.jpg',
        nameKey: 'ui.moreSites.site_entertainment_4.name',
        url: 'https://4mjn51dag8kt5.doubao.link/app/app_17jj7f6ejem',
        source: 'https://v.douyin.com/BY6SadnAAsM',
      },
      {
        img: 'assets/sites/site_entertainment_6.jpg',
        nameKey: 'ui.moreSites.site_entertainment_6.name',
        url: 'https://xhslink.cn/o/12y4StwsJWV',
        source: 'https://xhslink.cn/o/12y4StwsJWV',
      },  
      {
        img: 'assets/sites/site_entertainment_7.png',
        nameKey: 'ui.moreSites.site_entertainment_7.name',
        url: 'https://www.xiaohongshu.com/s/poster?bgimg=https%3A%2F%2Fsns-redskillhub-s1.xhscdn.com%2Fred_app_image%2F1040g4m83287qlhkgmc305o8ntngg90ap43vmedo%3Fsign%3Ddcadc4a1aa6b016dd49f05bf5abe8ee9%26t%3D6cefb01f&xhsshare=&appuid=6117ede10000000001008159&apptime=1796111518&deeplink=xhsdiscover%3A%2F%2FminiTool%2F6a86e6bbb7bd4900156a3cdb%3Fsource%3Dh5%26page_key%3D28%26xhsMpScreenMode%3Dfull%26share_id%3Da47d08e22ac44bfd9e5de01c9e85734c%26share_channel%3Dcopy_link',
        source: 'https://xhslink.cn/o/9sphbZ7pvg2',
      },
      {
        img: 'assets/sites/site_entertainment_11.jpg',
        nameKey: 'ui.moreSites.site_entertainment_11.name',
        url: 'https://www.bilibili.com/toy/dwrgdraw',
        source: 'https://www.bilibili.com/video/BV1YxhU6BEei',
      },
      {
        img: 'assets/sites/site_entertainment_12.jpg',
        nameKey: 'ui.moreSites.site_entertainment_12.name',
        url: 'https://www.bilibili.com/toy/dwrgck',
        source: 'https://www.bilibili.com/video/BV18T1MzzEoY',
      },
      {
        img: 'assets/sites/site_entertainment_13.jpg',
        nameKey: 'ui.moreSites.site_entertainment_13.name',
        url: 'https://xhslink.cn/o/10kIL0MdZhR',
        source: 'https://xhslink.cn/o/10kIL0MdZhR',
      },
      {
        img: 'assets/sites/site_entertainment_14.jpg',
        nameKey: 'ui.moreSites.site_entertainment_14.name',
        url: 'https://xhslink.cn/o/5syrmsgIvbb',
        source: 'https://xhslink.cn/o/5syrmsgIvbb',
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
