import { translate } from '../core/i18n.js';
import { TAC_TALENT_TYPES } from '../data/talents.js';

// Each branch lists the four main nodes, the two branch points, then their
// respective leaves. Game IDs are shared by both camps; talent names are not.
const branches = [
  [1, 3, 5, 8, 4, 2, 6, 7, 33, 37],
  [9, 11, 13, 16, 12, 10, 14, 15, 34, 38],
  [17, 19, 21, 24, 18, 20, 35, 39, 22, 23],
  [25, 27, 29, 32, 26, 28, 36, 40, 30, 31],
];
const positions = [
  [62, 0], [126, 0], [190, 0], [256, 0],
  [113, -53], [113, 53], [178, -57], [147, -105], [178, 57], [147, 105],
];
const parents = [-1, 0, 1, 2, 0, 0, 4, 4, 5, 5];
const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const treeIds = new Set(branches.flat());
const size = 600, center = size / 2;
const svgNS = 'http://www.w3.org/2000/svg';
const byCamp = { survivor: new Map(), hunter: new Map() };
for (const talent of Object.values(TAC_TALENT_TYPES)) {
  if (Number.isInteger(talent.game_id)) byCamp[talent.camp]?.set(talent.game_id, talent);
}

const $ = key => document.getElementById('tacReplayTalent' + key);
const tr = (key, params) => translate('ui.replay.' + key, params);
let opener = null;

function place(node, [x, y]) {
  node.style.left = (100 * x / size) + '%';
  node.style.top = (100 * y / size) + '%';
}

function coordinates(branch, index) {
  const [forward, sideways] = positions[index], [dx, dy] = directions[branch];
  return [center + dx * forward + Math.abs(dy) * sideways, center + dy * forward + Math.abs(dx) * sideways];
}

function drawConnection(svg, from, to, learned) {
  const line = document.createElementNS(svgNS, 'line');
  for (const [key, value] of [['x1', from[0]], ['y1', from[1]], ['x2', to[0]], ['y2', to[1]]]) {
    line.setAttribute(key, value);
  }
  if (learned) line.classList.add('is-learned');
  svg.append(line);
}

function hideDialog() {
  const dialog = $('Dialog');
  if (typeof dialog.showModal === 'function' && dialog.open) dialog.close();
  else {
    dialog.removeAttribute('open');
    $('Mask').hidden = true;
    restoreFocus();
  }
}

function restoreFocus() {
  if (opener?.isConnected && opener.getClientRects().length) opener.focus();
  opener = null;
}

export function closeReplayTalentTree() {
  if (opener) hideDialog();
}

export function bindReplayTalentTree() {
  const dialog = $('Dialog');
  $('Close').addEventListener('click', hideDialog);
  $('Mask').addEventListener('click', hideDialog);
  dialog.addEventListener('close', restoreFocus);
  dialog.addEventListener('click', event => { if (event.target === dialog) hideDialog(); });
  dialog.addEventListener('keydown', event => {
    // Older WebViews can display an open dialog without supporting showModal().
    if (typeof dialog.showModal === 'function') return;
    if (event.key === 'Escape') { event.preventDefault(); hideDialog(); }
    if (event.key !== 'Tab') return;
    const buttons = Array.from(dialog.querySelectorAll('button'));
    const next = buttons.indexOf(document.activeElement) + (event.shiftKey ? -1 : 1);
    if (next < 0 || next >= buttons.length) {
      event.preventDefault();
      buttons[event.shiftKey ? buttons.length - 1 : 0]?.focus();
    }
  });
}

export function openReplayTalentTree(player, label, button) {
  if (opener) return;
  const dialog = $('Dialog'), tree = $('Tree'), detail = $('Detail');
  const registry = byCamp[player.camp];
  const camp = translate('common.' + player.camp);
  const learned = new Map();
  for (const [id, level] of player.talents) {
    if (level > (learned.get(id) ?? 0)) learned.set(id, level);
  }
  const nodeLabel = (id, level) => tr('player.talentLevel', {
    name: registry?.get(id)?.name ?? tr('player.talentId', { id }), level,
  });
  $('Player').textContent = label;
  detail.textContent = tr('tree.inspect');
  const unknown = [...learned].filter(([id]) => !treeIds.has(id) || !registry?.has(id));
  $('Notice').textContent = unknown.length
    ? tr('tree.unknown', { list: unknown.map(([id, level]) => nodeLabel(id, level)).join(' · ') })
    : learned.size ? '' : tr('tree.empty');

  tree.dataset.camp = player.camp;
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + size + ' ' + size);
  svg.setAttribute('aria-hidden', 'true');
  const origin = document.createElement('span');
  origin.className = 'tac-replay-tree-center';
  origin.textContent = camp;
  place(origin, [center, center]);
  tree.replaceChildren(svg, origin);

  branches.forEach((ids, branch) => ids.forEach((id, index) => {
    const point = coordinates(branch, index);
    const parent = parents[index];
    const level = learned.get(id) ?? 0;
    drawConnection(svg, parent < 0 ? [center, center] : coordinates(branch, parent), point,
      level > 0 && (parent < 0 || learned.has(ids[parent])));

    const node = document.createElement('button');
    node.type = 'button';
    node.className = 'tac-replay-tree-node';
    node.dataset.talentId = String(id);
    const name = registry?.get(id)?.name ?? tr('player.talentId', { id });
    const accessibleLabel = level ? nodeLabel(id, level) : tr('tree.unlearned', { name });
    node.title = accessibleLabel;
    node.setAttribute('aria-label', accessibleLabel);
    if (level) node.classList.add('is-learned');
    place(node, point);
    const icon = registry?.get(id)?.icon;
    if (icon) {
      const image = document.createElement('img');
      image.alt = '';
      image.draggable = false;
      image.src = icon;
      image.addEventListener('error', () => image.replaceWith(document.createTextNode(String(id))), { once: true });
      node.append(image);
    } else node.textContent = String(id);
    if (level) {
      const rank = document.createElement('span');
      rank.className = 'tac-replay-tree-rank';
      rank.textContent = String(level);
      rank.setAttribute('aria-hidden', 'true');
      node.append(rank);
    }
    const inspect = () => { detail.textContent = accessibleLabel; };
    node.addEventListener('click', inspect);
    node.addEventListener('focus', inspect);
    tree.append(node);
  }));

  opener = button;
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else {
    $('Mask').hidden = false;
    dialog.dataset.fallback = '';
    dialog.setAttribute('open', '');
  }
  $('Close').focus();
}
