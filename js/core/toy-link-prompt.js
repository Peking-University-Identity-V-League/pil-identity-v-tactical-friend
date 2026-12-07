import { showToast } from './dom.js';
import { translate } from './i18n.js';

// B站 App 的 WebView 会拦截站外链接的默认跳转（含 target=_blank），
// 点击后没有任何反馈。此时改为弹出提示，让用户复制链接到系统浏览器打开。

let overlay;
let urlInput;
let copyButton;
let previousFocus;

function closePrompt() {
  if (!overlay || overlay.hidden) return;
  overlay.hidden = true;
  if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  previousFocus = null;
}

function selectURL() {
  if (!urlInput) return;
  urlInput.focus({ preventScroll: true });
  urlInput.select();
  try {
    urlInput.setSelectionRange(0, urlInput.value.length);
  } catch {
    // 部分旧内核不支持在 readonly input 上设置选区，长按仍可手动复制。
  }
}

async function copyURL() {
  const value = urlInput?.value || '';
  if (!value) return;

  let copied = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      copied = true;
    }
  } catch {
    // 剪贴板权限被 WebView 拒绝时走 execCommand 兜底。
  }
  if (!copied) {
    try {
      selectURL();
      copied = document.execCommand?.('copy') === true;
    } catch {
      copied = false;
    }
  }

  if (copied) {
    closePrompt();
    showToast(translate('ui.toyLink.copied'));
  } else {
    // 复制失败时保留弹窗并选中链接，用户可长按手动复制。
    selectURL();
    showToast(translate('ui.toyLink.copyFailed'));
  }
}

function buildPrompt() {
  if (overlay || !document.body) return;

  overlay = document.createElement('div');
  overlay.className = 'toy-link-overlay';
  overlay.id = 'toyLinkOverlay';
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="toy-link-box" role="dialog" aria-modal="true" aria-labelledby="toyLinkTitle">
      <div class="toy-link-head">
        <span class="toy-link-title" id="toyLinkTitle"></span>
        <button type="button" class="toy-link-close"></button>
      </div>
      <p class="toy-link-desc"></p>
      <input class="toy-link-url" id="toyLinkUrl" type="text" readonly inputmode="url"
        spellcheck="false" autocomplete="off" />
      <p class="toy-link-hint"></p>
      <div class="toy-link-actions">
        <button type="button" class="toy-link-copy" id="toyLinkCopy"></button>
      </div>
    </div>`;

  const closeButton = overlay.querySelector('.toy-link-close');
  closeButton.setAttribute('aria-label', translate('common.close'));
  closeButton.textContent = '×';
  overlay.querySelector('.toy-link-title').textContent = translate('ui.toyLink.title');
  overlay.querySelector('.toy-link-desc').textContent = translate('ui.toyLink.desc');
  overlay.querySelector('.toy-link-hint').textContent = translate('ui.toyLink.hint');
  copyButton = overlay.querySelector('.toy-link-copy');
  copyButton.textContent = translate('ui.toyLink.copy');
  urlInput = overlay.querySelector('.toy-link-url');

  closeButton.addEventListener('click', closePrompt);
  copyButton.addEventListener('click', () => { void copyURL(); });
  urlInput.addEventListener('focus', selectURL);
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) closePrompt();
  });
  overlay.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const focusable = [...overlay.querySelectorAll('button, input')];
    if (!focusable.length) return;
    const index = focusable.indexOf(document.activeElement);
    const next = index + (event.shiftKey ? -1 : 1);
    if (next < 0 || next >= focusable.length) {
      event.preventDefault();
      focusable[event.shiftKey ? focusable.length - 1 : 0].focus();
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !overlay.hidden) {
      event.preventDefault();
      closePrompt();
    }
  });

  document.body.appendChild(overlay);
}

export function showToyLinkPrompt(href) {
  buildPrompt();
  if (!overlay) return false;
  if (overlay.hidden) previousFocus = document.activeElement;
  urlInput.value = href;
  urlInput.title = href;
  overlay.hidden = false;
  // 不直接聚焦输入框，避免移动端自动弹出键盘；长按输入框仍可复制。
  copyButton.focus({ preventScroll: true });
  return true;
}
