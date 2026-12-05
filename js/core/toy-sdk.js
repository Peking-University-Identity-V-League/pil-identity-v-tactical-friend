const SDK_URL = 'https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
export const TOY_HOSTS = new Set(['www.bilibili.com', 'www.bilibilitoy.com']);

let sdkReady;

export function isToyPage() {
  const { hostname, pathname } = window.location;
  return TOY_HOSTS.has(hostname) && pathname.startsWith('/toy/');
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
