import { showToast } from './dom.js';
import { translate } from './i18n.js';

let overlay;
let urlInput;
let copyButton;
let openLink;
let previousFocus;
let currentPrompt;

function closePrompt() {
  if (!overlay || overlay.hidden) return;
  overlay.hidden = true;
  currentPrompt = null;
  openLink.removeAttribute('href');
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
  const prompt = currentPrompt;
  if (!prompt) return;
  const { value, messages } = prompt;

  let copied = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      copied = true;
    }
  } catch {
    // 剪贴板权限被 WebView 拒绝时走 execCommand 兜底。
  }
  if (currentPrompt !== prompt) return;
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
    showToast(translate(`${messages}.copied`));
  } else {
    // 复制失败时保留弹窗并选中链接，用户可长按手动复制。
    selectURL();
    showToast(translate(`${messages}.copyFailed`));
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
        <a class="toy-link-open" id="toyLinkOpen" rel="noopener noreferrer" hidden></a>
      </div>
    </div>`;

  const closeButton = overlay.querySelector('.toy-link-close');
  closeButton.setAttribute('aria-label', translate('common.close'));
  closeButton.textContent = '×';
  copyButton = overlay.querySelector('.toy-link-copy');
  openLink = overlay.querySelector('.toy-link-open');
  urlInput = overlay.querySelector('.toy-link-url');

  closeButton.addEventListener('click', closePrompt);
  copyButton.addEventListener('click', () => { void copyURL(); });
  openLink.addEventListener('click', () => {
    // Let the confirmed anchor finish its default navigation before clearing href.
    const prompt = currentPrompt;
    setTimeout(() => { if (currentPrompt === prompt) closePrompt(); }, 0);
  });
  urlInput.addEventListener('focus', selectURL);
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) closePrompt();
  });
  overlay.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const focusable = [...overlay.querySelectorAll('button, input, a[href]')];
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

function showCopyPrompt(value, messages, inputMode, openTarget) {
  if (!value) return false;
  buildPrompt();
  if (!overlay) return false;
  if (overlay.hidden) previousFocus = document.activeElement;
  currentPrompt = { value, messages };
  for (const part of ['title', 'desc', 'hint']) {
    overlay.querySelector(`.toy-link-${part}`).textContent = translate(`${messages}.${part}`);
  }
  copyButton.textContent = translate(`${messages}.copy`);
  openLink.hidden = !openTarget;
  if (openTarget) {
    openLink.href = value;
    openLink.target = openTarget;
    openLink.textContent = translate('ui.webLink.open');
  } else {
    openLink.removeAttribute('href');
  }
  urlInput.value = value;
  urlInput.title = value;
  urlInput.inputMode = inputMode;
  overlay.hidden = false;
  // 不直接聚焦输入框，避免移动端自动弹出键盘；长按输入框仍可复制。
  copyButton.focus({ preventScroll: true });
  return true;
}

export function showToyLinkPrompt(href, { copyOnly, target }) {
  return showCopyPrompt(href, copyOnly ? 'ui.toyLink' : 'ui.webLink', 'url', copyOnly ? null : target);
}

export function showWechatSearchPrompt(name) {
  return showCopyPrompt(name, 'ui.moreSites.wechat', 'text');
}
