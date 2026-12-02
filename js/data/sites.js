// 「更多网站」界面的网站配置。
// 新增网站：对应分类的 sites 数组加一条记录，并把截图放到 assets/sites/。
// + 三语语言包各加 ui.moreSites.siteN.name。
// name 走语言包；url（前往）与 source（来源）是数据，不入语言包。
// recommend: true 时显示推荐标识。

const defaultSiteUrl = 'https://www.bilibili.com/toy/pil-tactical-friend';
export const DEFAULT_SITE = {
  img: 'assets/sites/site_default.webp',
  nameKey: 'ui.moreSites.site_default.name',
  url: defaultSiteUrl,
  source: defaultSiteUrl,
};

export const MORE_SITE_CATEGORIES = [
  {
    id: 'pil',
    titleKey: 'ui.moreSites.category.pil.title',
    labelKey: 'ui.moreSites.category.pil.label',
    noteKey: 'ui.moreSites.category.pil.note',
    sites: [
      {
        img: 'assets/sites/site_pil1.webp',
        nameKey: 'ui.moreSites.site_pil1.name',
        recommend: true,
        url: 'https://pkuidv.com',
        source: 'https://space.bilibili.com/449052844',
      },
      {
        img: 'assets/sites/site_pil2.webp',
        nameKey: 'ui.moreSites.site_pil2.name',
        recommend: true,
        url: 'https://pkuidv.com/tactical-friend/3d',
        source: 'https://pkuidv.com',
      },
      {
        img: 'assets/sites/site_pil4.webp',
        nameKey: 'ui.moreSites.site_pil4.name',
        recommend: true,
        url: 'https://ivlforecast.cn',
        source: 'https://ivlforecast.cn',
      },
      {
        img: 'assets/sites/site_pil3.webp',
        nameKey: 'ui.moreSites.site_pil3.name',
        recommend: true,
        url: 'https://pkuidv.com/lottery',
        source: 'https://pkuidv.com',
      },
    ],
  },
  {
    id: 'data',
    titleKey: 'ui.moreSites.category.data.title',
    sites: [
      {
        img: 'assets/sites/site_data_1.webp',
        nameKey: 'ui.moreSites.site_data_1.name',
        recommend: true,
        url: 'https://website.homeworkkun.top',
        source: 'https://website.homeworkkun.top',
      },
      {
        img: 'assets/sites/site_data_2.webp',
        nameKey: 'ui.moreSites.site_data_2.name',
        recommend: true,
        url: 'https://website.homeworkkun.top/WIKI/%E8%A7%92%E8%89%B2%E6%95%B0%E6%8D%AE%E5%B1%95%E7%A4%BA',
        source: 'https://website.homeworkkun.top',
      },
      {
        img: 'assets/sites/site_data_3.webp',
        nameKey: 'ui.moreSites.site_data_3.name',
        recommend: true,
        url: 'https://website.homeworkkun.top/%E8%83%9C%E7%8E%87%E6%95%B0%E6%8D%AE',
        source: 'https://website.homeworkkun.top',
      },
      {
        img: 'assets/sites/site_data_6.webp',
        nameKey: 'ui.moreSites.site_data_6.name',
        recommend: true,
        url: 'https://website.homeworkkun.top/WIKI/%E8%AE%A1%E7%AE%97%E5%99%A8',
        source: 'https://website.homeworkkun.top',
      },
      {
        img: 'assets/sites/site_data_7.webp',
        nameKey: 'ui.moreSites.site_data_7.name',
        recommend: true,
        url: 'https://hitbox.nor7on.com',
        source: 'https://www.tiktok.com/@longing4ida/photo/7711877878891220255',
      },
      {
        img: 'assets/sites/site_data_10.webp',
        nameKey: 'ui.moreSites.site_data_10.name',
        url: 'https://website.homeworkkun.top/WIKI/%E5%9C%B0%E5%9B%BE',
        source: 'https://website.homeworkkun.top',
      },
    ],
  },
    {
    id: 'competition',
    titleKey: 'ui.moreSites.category.competition.title',
    sites: [
      {
        img: 'assets/sites/site_competition_1.webp',
        nameKey: 'ui.moreSites.site_competition_1.name',
        recommend: true,
        url: 'https://website.homeworkkun.top/%E8%B5%9B%E4%BA%8B%E6%95%B0%E6%8D%AE%E5%B1%95%E7%A4%BA/2.0/',
        source: 'https://website.homeworkkun.top',
      },
      {
        img: 'assets/sites/site_competition_2.webp',
        nameKey: 'ui.moreSites.site_competition_2.name',
        recommend: true,
        url: 'https://www.xiaohongshu.com/s/poster?bgimg=https%3A%2F%2Fsns-redskillhub-s1.xhscdn.com%2Fred_app_image%2F1040g4m83287qlhkgmc5g5o8ntngg90ap19jmp60%3Fsign%3D4af38272e861348296c6e4fbb42c88d5%26t%3D6cefadcb&xhsshare=&appuid=6117ede10000000001008159&apptime=1796110922&deeplink=xhsdiscover%3A%2F%2FminiTool%2F6b028de10eddc300154dc3c0%3Fsource%3Dh5%26page_key%3D28%26xhsMpScreenMode%3Dfull%26share_id%3D9a52f174c7034ed2bb3bbcdea2801871%26share_channel%3Dcopy_link',
        source: 'https://xhslink.cn/o/4seX5koQzNd',
      },
      {
        img: 'assets/sites/site_competition_4.webp',
        nameKey: 'ui.moreSites.site_competition_4.name',
        url: 'https://gitee.com/not_clever_syl/id5-bp-helper',
        source: 'https://www.bilibili.com/video/BV16v4s6zEAQ',
      },
      {
        img: 'assets/sites/site_competition_5.webp',
        nameKey: 'ui.moreSites.site_competition_5.name',
        url: 'https://xhslink.cn/o/2smVvYJ8vun',
        source: 'https://xhslink.cn/o/2smVvYJ8vun',
      },
      {
        img: 'assets/sites/site_competition_11.webp',
        nameKey: 'ui.moreSites.site_competition_11.name',
        url: 'https://487isagentleman.app.workbuddy.link/?sharecode=A3BP2VVX6W',
        source: 'https://space.bilibili.com/400556700',
      },
      {
        img: 'assets/sites/site_competition_12.webp',
        nameKey: 'ui.moreSites.site_competition_12.name',
        url: 'https://www.bilibili.com/video/BV1GR4B6PEg6',
        source: 'https://www.bilibili.com/video/BV1GR4B6PEg6',
      },
    ],
  },
  {
    id: 'match',
    titleKey: 'ui.moreSites.category.match.title',
    sites: [
      {
        img: 'assets/sites/site_match_3.webp',
        nameKey: 'ui.moreSites.site_match_3.name',
        recommend: true,
        url: 'https://cage-arena.app.workbuddy.host',
        source: 'https://www.bilibili.com/video/BV1jUaD6sE25',
      },
      {
        img: 'assets/sites/site_match_6.webp',
        nameKey: 'ui.moreSites.site_match_6.name',
        recommend: true,
        url: 'https://www.bilibili.com/toy/dwrgqyxz/index.html',
        source: 'https://www.bilibili.com/video/BV1QFW36LEqp',
      },
      {
        img: 'assets/sites/site_match_7.webp',
        nameKey: 'ui.moreSites.site_match_7.name',
        url: 'https://v.douyin.com/0ZDexamgRcQ',
        source: 'https://v.douyin.com/0ZDexamgRcQ',
      },
      {
        img: 'assets/sites/site_match_11.webp',
        nameKey: 'ui.moreSites.site_match_11.name',
        url: 'https://mimaji.ok.kimi.link',
        source: 'https://v.douyin.com/YHVQ5T_W8Hc',
      },
      {
        img: 'assets/sites/site_match_12.webp',
        nameKey: 'ui.moreSites.site_match_12.name',
        url: 'https://idvmap.funnytools.top',
        source: 'https://www.bilibili.com/video/BV1tfth63EoK',
      },
      {
        img: 'assets/sites/site_match_13.webp',
        nameKey: 'ui.moreSites.site_match_13.name',
        url: 'https://okwgit.github.io/Okw-IdentityV-tools',
        source: 'https://xhslink.cn/o/3cBUz2mbnpn',
      },
      {
        img: 'assets/sites/site_match_16.webp',
        nameKey: 'ui.moreSites.site_match_16.name',
        url: 'https://xhslink.cn/o/7SHPHz4nS0U',
        source: 'https://xhslink.cn/o/7SHPHz4nS0U',
      },
      {
        img: 'assets/sites/site_match_21.webp',
        nameKey: 'ui.moreSites.site_match_21.name',
        url: 'https://xhslink.cn/o/4BFP3utf1Jr',
        source: 'https://xhslink.cn/o/4BFP3utf1Jr',
      },
      {
        img: 'assets/sites/site_match_31.webp',
        nameKey: 'ui.moreSites.site_match_31.name',
        url: 'https://idv.ethan0ne.com/tools/copycat-notes',
        source: 'https://idv.ethan0ne.com',
      }, 
    ],
  },
  {
    id: 'banpick',
    titleKey: 'ui.moreSites.category.banpick.title',
    labelKey: 'ui.moreSites.category.banpick.label',
    noteKey: 'ui.moreSites.category.banpick.note',
    sites: [
      {
        img: 'assets/sites/site_banpick_1.webp',
        nameKey: 'ui.moreSites.site_banpick_1.name',
        url: 'https://www.bilibili.com/video/BV1E5z7B5EoL',
        source: 'https://www.bilibili.com/video/BV1E5z7B5EoL',
      },
      {
        img: 'assets/sites/site_banpick_3.webp',
        nameKey: 'ui.moreSites.site_banpick_3.name',
        recommend: true,
        url: 'https://ban.guojam.xyz',
        source: 'https://www.bilibili.com/video/BV166GP6yE1v',
      },
      {
        img: 'assets/sites/site_banpick_4.webp',
        nameKey: 'ui.moreSites.site_banpick_4.name',
        url: 'https://www.doubao.com/building/render/a20f2f6c55600?a=',
        source: 'https://www.bilibili.com/video/BV1bsnv6vE1X',
      },
      {
        img: 'assets/sites/site_banpick_5.webp',
        nameKey: 'ui.moreSites.site_banpick_5.name',
        url: 'https://idv-ban-team-1hn4.zai.site',
        source: 'https://xhslink.cn/o/3zfoui8fM2g',
      },
      // {
      //   img: 'assets/sites/site_banpick_6.webp',
      //   nameKey: 'ui.moreSites.site_banpick_6.name',
      //   url: 'https://v.douyin.com/6MyK-l0diH4',
      //   source: 'https://v.douyin.com/6MyK-l0diH4',
      // },
      {
        img: 'assets/sites/site_banpick_7.webp',
        nameKey: 'ui.moreSites.site_banpick_7.name',
        url: 'https://v.douyin.com/4sY1hV1yLdI',
        source: 'https://v.douyin.com/4sY1hV1yLdI',
      },
      {
        img: 'assets/sites/site_banpick_8.webp',
        nameKey: 'ui.moreSites.site_banpick_8.name',
        url: 'https://www.bilibili.com/video/BV1q5yyz2Enz',
        source: 'https://www.bilibili.com/video/BV1q5yyz2Enz',
      },
      {
        img: 'assets/sites/site_banpick_9.webp',
        nameKey: 'ui.moreSites.site_banpick_9.name',
        url: 'https://v.douyin.com/SEL6Q0HKn3Y',
        source: 'https://v.douyin.com/SEL6Q0HKn3Y',
      },
    ],
  },
    {
    id: 'resource',
    titleKey: 'ui.moreSites.category.resource.title',
    sites: [
      {
        img: 'assets/sites/site_resource_1.webp',
        nameKey: 'ui.moreSites.site_resource_1.name',
        recommend: true,
        url: 'https://www.bilibili.com/video/BV1sDGEz5E9g',
        source: 'https://www.bilibili.com/video/BV1sDGEz5E9g',
      },
      {
        img: 'assets/sites/site_resource_2.webp',
        nameKey: 'ui.moreSites.site_resource_2.name',
        recommend: true,
        url: 'https://idv.ethan0ne.com',
        source: 'https://www.bilibili.com/video/BV1YCctzDEGb',
      },
      {
        img: 'assets/sites/site_resource_3.webp',
        nameKey: 'ui.moreSites.site_resource_3.name',
        recommend: true,
        url: 'https://skin.moonset.top',
        source: 'https://xhslink.cn/o/1dmku06LAXm',
      },
      {
        img: 'assets/sites/site_resource_6.webp',
        nameKey: 'ui.moreSites.site_resource_6.name',
        url: 'https://idvmusic.homeworkkun.top',
        source: 'https://website.homeworkkun.top',
      },
      {
        img: 'assets/sites/site_resource_7.webp',
        nameKey: 'ui.moreSites.site_resource_7.name',
        url: 'https://website.homeworkkun.top/WIKI/%E6%97%B6%E8%A3%85%E7%A8%80%E6%9C%89%E5%BA%A6',
        source: 'https://website.homeworkkun.top',
      },
      {
        img: 'assets/sites/site_resource_8.webp',
        nameKey: 'ui.moreSites.site_resource_8.name',
        url: 'https://4mjn51dag8kt5.doubao.link/app/app_17jj7f6ejem',
        source: 'https://v.douyin.com/BY6SadnAAsM',
      },
      {
        img: 'assets/sites/site_resource_11.webp',
        nameKey: 'ui.moreSites.site_resource_11.name',
        url: 'https://id5.shinyichi.com',
        source: 'https://xhslink.cn/o/4M6SA8heaC7',
      },
      {
        img: 'assets/sites/site_resource_12.webp',
        nameKey: 'ui.moreSites.site_resource_12.name',
        url: 'https://skin.moonset.top/#tools',
        source: 'https://xhslink.cn/o/iChjPMtWjY',
      },
      {
        img: 'assets/sites/site_resource_14.webp',
        nameKey: 'ui.moreSites.site_resource_14.name',
        url: 'https://www.xiaohongshu.com/s/poster?bgimg=https%3A%2F%2Fsns-redskillhub-s1.xhscdn.com%2Fred_app_image%2F1040g4m83287qlhkgmc305o8ntngg90ap43vmedo%3Fsign%3Ddcadc4a1aa6b016dd49f05bf5abe8ee9%26t%3D6cefb01f&xhsshare=&appuid=6117ede10000000001008159&apptime=1796111518&deeplink=xhsdiscover%3A%2F%2FminiTool%2F6a86e6bbb7bd4900156a3cdb%3Fsource%3Dh5%26page_key%3D28%26xhsMpScreenMode%3Dfull%26share_id%3Da47d08e22ac44bfd9e5de01c9e85734c%26share_channel%3Dcopy_link',
        source: 'https://xhslink.cn/o/9sphbZ7pvg2',
      },
      {
        img: 'assets/sites/site_resource_16.webp',
        nameKey: 'ui.moreSites.site_resource_16.name',
        url: 'https://xhslink.cn/o/12y4StwsJWV',
        source: 'https://xhslink.cn/o/12y4StwsJWV',
      }, 
      {
        img: 'assets/sites/site_resource_21.webp',
        nameKey: 'ui.moreSites.site_resource_21.name',
        url: 'https://idv.ethan0ne.com/tools/associations',
        source: 'https://idv.ethan0ne.com',
      }, 
    ],
  },
  {
    id: 'entertainment',
    titleKey: 'ui.moreSites.category.entertainment.title',
    sites: [
      {
        img: 'assets/sites/site_entertainment_10.webp',
        nameKey: 'ui.moreSites.site_entertainment_10.name',
        url: 'https://website.homeworkkun.top/WIKI/%E5%9B%BE%E7%89%87%E8%8E%B7%E5%8F%96/cangtou',
        source: 'https://website.homeworkkun.top',
      }, 
      {
        img: 'assets/sites/site_entertainment_11.webp',
        nameKey: 'ui.moreSites.site_entertainment_11.name',
        url: 'https://www.bilibili.com/toy/dwrgdraw',
        source: 'https://www.bilibili.com/video/BV1YxhU6BEei',
      },
      {
        img: 'assets/sites/site_entertainment_12.webp',
        nameKey: 'ui.moreSites.site_entertainment_12.name',
        url: 'https://www.bilibili.com/toy/dwrgck',
        source: 'https://www.bilibili.com/video/BV18T1MzzEoY',
      },
      {
        img: 'assets/sites/site_entertainment_16.webp',
        nameKey: 'ui.moreSites.site_entertainment_16.name',
        url: 'https://www.bilibili.com/video/BV1gCJD6yESK',
        source: 'https://www.bilibili.com/video/BV1gCJD6yESK',
      },
      {
        img: 'assets/sites/site_entertainment_17.webp',
        nameKey: 'ui.moreSites.site_entertainment_17.name',
        url: 'https://xhslink.cn/o/10kIL0MdZhR',
        source: 'https://xhslink.cn/o/10kIL0MdZhR',
      },
      {
        img: 'assets/sites/site_entertainment_21.webp',
        nameKey: 'ui.moreSites.site_entertainment_21.name',
        url: 'https://xhslink.cn/o/5syrmsgIvbb',
        source: 'https://xhslink.cn/o/5syrmsgIvbb',
      },
    ],
  },
];
