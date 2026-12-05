const SDK_URL = 'https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
const TOY_HOSTS = new Set(['www.bilibili.com', 'www.bilibilitoy.com']);
const VIDEO_HOSTS = new Set(['www.bilibili.com', 'm.bilibili.com', 'bilibili.com']);

let navigationSdk;

async function checkNavigationSupport() {
  const sdk = window.toy;
  try {
    if (typeof sdk?.navigate === 'function' && await sdk.isSupport('navigate')) navigationSdk = sdk;
  } catch {
    // 普通链接仍可使用，SDK 初始化失败不影响页面。
  }
}

export function initToyNavigation() {
  const { hostname, pathname } = window.location;
  if (!TOY_HOSTS.has(hostname) || !pathname.startsWith('/toy/')) return;

  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (link) tryToyNavigation(event, link.href);
  });

  if (window.toy) {
    void checkNavigationSupport();
    return;
  }
  const script = document.createElement('script');
  script.src = SDK_URL;
  script.async = true;
  script.addEventListener('load', checkNavigationSupport, { once: true });
  document.head.appendChild(script);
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

function getDestination({ protocol, hostname, pathname }) {
  if (protocol !== 'https:') return null;
  if (hostname === 'space.bilibili.com') {
    const id = /^\/(\d+)\/?$/.exec(pathname)?.[1];
    if (id) return { type: 'space', id };
  }
  if (TOY_HOSTS.has(hostname)) {
    const id = /^\/toy\/([A-Za-z0-9_-]+)(?:\/index\.html|\/)?$/.exec(pathname)?.[1];
    if (id) return { type: 'toy', id };
  }
  if (VIDEO_HOSTS.has(hostname)) {
    const id = /^\/video\/(BV[A-Za-z0-9]{10})\/?$/.exec(pathname)?.[1];
    if (id) return { type: 'video', id };
  }
  return null;
}

export function tryToyNavigation(event, href) {
  if (!navigationSdk || event.defaultPrevented || event.button !== 0
    || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return false;
  let url;
  try { url = new URL(href); } catch { return false; }
  const destination = getDestination(url);
  if (!destination) return false;

  event.preventDefault();
  void navigate(navigationSdk, destination, url.href);
  return true;
}
