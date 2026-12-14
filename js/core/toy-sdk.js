const SDK_URL = 'https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
export const TOY_HOSTS = new Set(['www.bilibili.com', 'www.bilibilitoy.com']);
const BILIBILI_APP_UA = /biliapp|bilibili/i;
const MOBILE_UA = /android|iphone|ipad|ipod|mobile/i;

let sdkReady;

export function isToyPage() {
  const { hostname, pathname } = window.location;
  return TOY_HOSTS.has(hostname) && pathname.startsWith('/toy/');
}

// B站 App 内置 WebView 的 UA 带 BiliApp/版本号；只对移动端生效，
// 桌面浏览器 / 桌面客户端保持原有链接行为。iPadOS 的桌面版 UA 靠触点数量识别。
export function isMobileBrowser() {
  return MOBILE_UA.test(navigator.userAgent || '') || navigator.maxTouchPoints > 1;
}

export function isBilibiliApp() {
  return BILIBILI_APP_UA.test(navigator.userAgent || '') && isMobileBrowser();
}

function loadToySdk() {
  if (window.toy) return Promise.resolve(window.toy);
  sdkReady ??= new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = SDK_URL;
    script.async = true;
    script.addEventListener('load', () => resolve(window.toy), { once: true });
    script.addEventListener('error', () => resolve(null), { once: true });
    document.head.appendChild(script);
  });
  return sdkReady;
}

export async function getSupportedToySdk(ability) {
  if (!isToyPage()) return null;
  try {
    const sdk = await loadToySdk();
    if (typeof sdk?.[ability] === 'function' && await sdk.isSupport(ability)) return sdk;
  } catch {
    // SDK 加载或能力检测失败时，调用方继续使用网页流程。
  }
  return null;
}
