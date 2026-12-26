import { showToyLinkPrompt } from './toy-link-prompt.js';
import { getSupportedToySdk, isBilibiliApp, isMobileBrowser, isToyPage, TOY_HOSTS } from './toy-sdk.js';
const VIDEO_HOSTS = new Set(['www.bilibili.com', 'm.bilibili.com', 'bilibili.com']);
// 这些域名属于站内（含 wiki.biligame.com 等可蓝链域名），B站 App 可直接打开，不走复制兜底。
const BILIBILI_LINK_HOSTS = /(^|\.)(bilibili\.com|bilibili\.tv|bilibilitoy\.com|biligame\.com|b23\.tv)$/i;

let navigationSdk;
let appOnlyCapability = false;

function isMobileBilibiliContainer() {
  return isBilibiliApp() || (appOnlyCapability && isMobileBrowser());
}

export async function initToyNavigation() {
  const toyPage = isToyPage();

  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download') || link.id === 'toyLinkOpen') return;
    if (tryToyNavigation(event, link.href)) return;
    tryToyLinkPrompt(event, link.href, link.target || '_self');
  }, { capture: true });

  if (!toyPage) return;
  navigationSdk = await getSupportedToySdk('navigate');
  if (!isBilibiliApp()) {
    // 少数定制 UA 不带 BiliApp：再用仅 App 支持的能力兜底识别容器。
    void Promise.all([
      getSupportedToySdk('closeBrowser'),
      getSupportedToySdk('saveImageToAlbum'),
      getSupportedToySdk('getContainerState'),
    ]).then(([closeSdk, albumSdk, containerSdk]) => {
      appOnlyCapability = Boolean(closeSdk || albumSdk || containerSdk);
    }).catch(() => {});
  }
}

async function navigate(sdk, destination, href) {
  try {
    // 先在点击调用栈中调用 SDK，保留客户端要求的用户手势。
    await sdk.navigate(destination);
  } catch {
    // Promise 失败后窗口可能已失去用户激活，走当前页链接。
    window.location.assign(href);
  }
}

export function getToyDestination({ protocol, hostname, pathname }) {
  if (protocol !== 'https:') return null;
  if (hostname === 'space.bilibili.com') {
    const id = /^\/(\d+)\/?$/.exec(pathname)?.[1];
    if (id) return { type: 'space', id };
  }
  if (TOY_HOSTS.has(hostname)) {
    const id = /^\/toy\/([A-Za-z0-9_-]+)(?:\/index\.html|\/)?$/.exec(pathname)?.[1];
    if (id) return { type: 'toy', id };
  }
  if (hostname === 'www.bilibili.com') {
    const id = /^\/opus\/(\d+)\/?$/.exec(pathname)?.[1];
    if (id) return { type: 'opus', id };
  }
  if (VIDEO_HOSTS.has(hostname)) {
    const id = /^\/video\/(BV[A-Za-z0-9]{10})\/?$/.exec(pathname)?.[1];
    if (id) return { type: 'video', id };
  }
  return null;
}

export function tryToyNavigation(event, href) {
  if (!navigationSdk || !isMobileBilibiliContainer() || event.defaultPrevented || event.button !== 0
    || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return false;
  let url;
  try { url = new URL(href); } catch { return false; }
  const destination = getToyDestination(url);
  if (!destination) return false;

  event.preventDefault();
  void navigate(navigationSdk, destination, url.href);
  return true;
}

export function promptExternalNavigation(href, target = '_blank') {
  let url;
  try { url = new URL(href, window.location.href); } catch { return false; }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
  const { origin, pathname, search } = window.location;
  if (url.origin === origin && url.pathname === pathname && url.search === search) return false;
  const copyOnly = isMobileBilibiliContainer();
  if (copyOnly && BILIBILI_LINK_HOSTS.test(url.hostname)) return false;
  return showToyLinkPrompt(url.href, { copyOnly, target });
}

function tryToyLinkPrompt(event, href, target) {
  if (event.defaultPrevented || event.button !== 0
    || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return false;
  if (!promptExternalNavigation(href, target)) return false;
  event.preventDefault();
  return true;
}
