
import { dedAlert, dedAlertText, dedChainSvg, dedConclusion, dedLawBtn, dedLawBtnDouyin, dedLayouts, dedLegend, dedMapImage, dedMapTitle, dedMapTitleEn, dedMapWrap, dedProgress, dedResetBtn, dedRuleList, dedSteps, deduceView } from '../core/dom.js';
import { saveRegionSel, tacDisplay } from '../core/persist.js';
import { S } from '../core/state.js';
import { promptExternalNavigation, tryToyNavigation } from '../core/toy-navigation.js';
import { bindCardSwitcher } from '../core/card-switcher.js';
import { $, cnNum, loadImageWithStatus, mountImageOverlays } from '../core/utils.js';
import { MAPS_DATA, getImageUrl } from '../data/maps.js';
import { makeDeduction } from '../data/deduction.js';
import { applyMapRotation, bindMapRotation } from './map-rotation.js';

import { translate } from '../core/i18n.js';

export const { loading: dedLoading, error: dedImageError } =
  mountImageOverlays(dedMapWrap)
const dedRot = $('dedRot');
const dedRotateButton = $('dedRotateBtn');
let dedImageSize;

function rotateDedMap() {
  applyMapRotation(dedMapWrap, dedRot, dedRotateButton, dedImageSize ?? S.dedMap.mapSize);
}

bindMapRotation(dedRotateButton, rotateDedMap);




export function isValidLawUrl(url) {
  return typeof url === 'string' && /^https?:\/\/\S+$/.test(url.trim())
}

export function getLawUrls() {
  const urls = MAPS_DATA[S.currentMapId].law_urls
  return Array.isArray(urls) ? urls : []
}


export function updateLawBtn() {
  const urls = getLawUrls()
  dedLawBtn.classList.toggle('disabled', !isValidLawUrl(urls[0]))
  dedLawBtnDouyin.classList.toggle('disabled', !isValidLawUrl(urls[1]))
}

export function bindLawBtn(btn, idx) {
  btn.addEventListener('click', (e) => {
    e.stopPropagation()
    const url = getLawUrls()[idx]
    if (isValidLawUrl(url) && !tryToyNavigation(e, url.trim())) {
      if (!promptExternalNavigation(url.trim())) window.open(url.trim(), '_blank')
    }
  })
}

bindLawBtn(dedLawBtn, 0)

bindLawBtn(dedLawBtnDouyin, 1)

const dedToolbar = $('dedToolbar');
const duoMaps = new WeakMap();
let standardCard;
let activeDuo = false;
bindCardSwitcher(dedToolbar);


// ------------------------------------------------------------

// ------------------------------------------------------------
export const posName = (map, id) => (map.ciphers[id] ? map.ciphers[id].name : `#${id}`);


export function deduce(map, marks) {
  const N = map.ciphers.length;
  const state = new Array(N).fill(null);
  const sources = new Array(N).fill(null);
  const steps = [];
  let contradiction = null;
  let contraFrozen = null; 

  
  const set = (id, value) => {
    if (state[id] !== null) return false;
    state[id] = value;
    return true;
  };

  
  const record = (rule, newly, value, scope) => {
    const stepNo = steps.length + 1;
    newly.forEach((p) => { sources[p] = stepNo; });
    steps.push({
      rule: rule.name,
      detail: rule.list,
      conclusions: newly.map((p) => ({ id: p, value, inferred: true })),
      scope,
    });
  };

  
  const flush = (rule, targets, value, scope) => {
    const newly = targets.filter((p) => set(p, value));
    if (newly.length === 0) return false;
    record(rule, newly, value, scope || { kind: 'circle', positions: [...rule.positions] });
    return true;
  };

  
  const pick = (ps, v) => ps.filter((p) => state[p] === v);

  
  for (const [k, v] of Object.entries(marks)) {
    const id = Number(k);
    if (map.ciphers[id] && !map.ciphers[id].locked && !map.ciphers[id].dedHidden) state[id] = v;
  }

  
  
  
  const runChain = (rule) => {
    const chain = rule.positions;
    if (!chain || chain.length < 2) return false;
    const edgeCount = rule.cyclic ? chain.length : chain.length - 1;
    
    for (let k = 0; k < edgeCount; k++) {
      const [a, b] = [chain[k], chain[(k + 1) % chain.length]];
      if (!contraFrozen && rule.mode === 'yes'
        && state[a] === 'yes' && state[b] === 'yes') {
        contradiction = translate("ui.zonesAndCiphers.deduce.contradict.runChain.yes", { name: rule.name, nameSecondary: posName(map, a), nameTertiary: posName(map, b) });
      }
      if (!contraFrozen && rule.mode === 'no'
        && state[a] === 'no' && state[b] === 'no') {
        contradiction = translate("ui.zonesAndCiphers.deduce.contradict.runChain.no", { name: rule.name, nameSecondary: posName(map, a), nameTertiary: posName(map, b) });
      }
    }
    
    const want = rule.mode === 'yes' ? 'yes' : 'no';
    const give = rule.mode === 'yes' ? 'no' : 'yes';
    const targets = chain.filter((id, idx) => {
      const prev = chain[(idx - 1 + chain.length) % chain.length];
      const next = chain[(idx + 1) % chain.length];
      const hitPrev = (rule.cyclic || idx > 0) && state[prev] === want;
      const hitNext = (rule.cyclic || idx < chain.length - 1) && state[next] === want;
      return hitPrev || hitNext;
    });
    const newly = targets.filter((p) => set(p, give));
    if (newly.length === 0) return false;
    record(rule, newly, give, {
      kind: 'chain',
      positions: [...chain],
      cyclic: !!rule.cyclic,
    });
    return true;
  };

  
  const propagateCount = (rule, min, max, overNo, overYes, yesFirst = false) => {
    const yesIdx = pick(rule.positions, 'yes');
    const noIdx = pick(rule.positions, 'no');
    const unknown = pick(rule.positions, null);
    const checks = [
      [noIdx.length > rule.positions.length - min, overNo, noIdx.length],
      [yesIdx.length > max, overYes, yesIdx.length],
    ];
    if (yesFirst) checks.reverse();
    for (const [hit, msg, count] of checks) {
      if (hit) {
        if (!contraFrozen) contradiction = msg(count);
        return false;
      }
    }
    if (unknown.length === 0) return false;
    if (yesIdx.length === max) return flush(rule, unknown, 'no');
    if (noIdx.length === rule.positions.length - min) return flush(rule, unknown, 'yes');
    return false;
  };

  
  const propagate = () => {
    let anyNew = false;
    contraFrozen = contradiction;
    for (const rule of map.rules) {
      let changed = false;
      if (rule.kind === 'fixed') {
        changed = flush(rule, pick(rule.positions, null), 'yes');
      } else if (rule.kind === 'chain') {
        changed = runChain(rule);
      } else if (rule.kind === 'region') {
        
        changed = propagateCount(
          rule, rule.min, rule.max,
          (c) => translate("ui.zonesAndCiphers.deduce.contradict.region.atLeast", { list: rule.list, value: cnNum(rule.min), count: c }),
          (c) => translate("ui.zonesAndCiphers.deduce.contradict.region.atMost", { list: rule.list, value: cnNum(rule.max), count: c }),
        );
      } else if (rule.kind === 'exactly') {
        
        changed = propagateCount(
          rule, rule.n, rule.n,
          (c) => translate("ui.zonesAndCiphers.deduce.contradict.exactly.no", { list: rule.list, n: rule.n, count: c }),
          (c) => translate("ui.zonesAndCiphers.deduce.contradict.exactly.yes", { list: rule.list, n: rule.n, count: c }),
          true,
        );
      } else if (rule.kind === 'atLeast1') {
        
        const [a, b] = rule.positions;
        if (state[a] === 'no' && state[b] === 'no') {
          if (!contraFrozen) {
            contradiction = translate("ui.zonesAndCiphers.deduce.contradict.atLeast.no", { list: rule.list, value: cnNum(rule.n) });
          }
        } else {
          const other = state[a] === 'no' ? b : state[b] === 'no' ? a : null;
          if (other !== null) changed = flush(rule, [other], 'yes');
        }
      } else if (rule.kind === 'same') {
        
        const [a, b] = rule.positions;
        if (state[a] !== null && state[b] !== null && state[a] !== state[b]) {
          if (!contraFrozen) {
            contradiction = translate("ui.zonesAndCiphers.deduce.contradict.same", { list: rule.list });
          }
        } else if (state[a] !== null && state[b] === null) {
          changed = flush(rule, [b], state[a]);
        } else if (state[b] !== null && state[a] === null) {
          changed = flush(rule, [a], state[b]);
        }
      } else if (rule.kind === 'atMost1') {
        
        const yesIdx = pick(rule.positions, 'yes');
        if (yesIdx.length > rule.n) {
          if (!contraFrozen) {
            contradiction = translate("ui.zonesAndCiphers.deduce.contradict.atMost.yes", { list: rule.list, value: cnNum(rule.n), count: yesIdx.length });
          }
        } else if (yesIdx.length === rule.n) {
          changed = flush(rule, pick(rule.positions, null), 'no');
        }
      } else if (rule.kind === 'allAbsent') {
        
        if (rule.pres.every((p) => state[p] === 'no')) {
          changed = flush(rule,
            rule.targets.filter((p) => state[p] === null), 'yes');
        }
      } else if (rule.kind === 'implies') {
        
        const c = rule.cons[0];
        if (state[c] === 'no' && rule.pres.some((p) => state[p] === 'yes')) {
          if (!contraFrozen) {
            contradiction = translate("ui.zonesAndCiphers.deduce.contradict.link", { name: rule.name, list: rule.list });
          }
        }
        if (rule.pres.some((p) => state[p] === 'yes') && state[c] === null) {
          changed = flush(rule, [c], 'yes');
        }
        if (state[c] === 'no') {
          changed = flush(rule, rule.pres.filter((p) => state[p] === null), 'no')
            || changed;
        }
      } else if (rule.kind === 'chainThree') {
        
        const ps = rule.positions;
        const chainScope = { kind: 'chainThree', positions: [...ps] };
        for (let k = 0; k + 2 < ps.length; k++) {
          if (state[ps[k]] === 'yes' && state[ps[k + 1]] === 'yes'
            && state[ps[k + 2]] === 'yes') {
            if (!contraFrozen) {
              contradiction = translate("ui.zonesAndCiphers.deduce.contradict.chainThree", { name: rule.name, nameSecondary: posName(map, ps[k]), nameTertiary: posName(map, ps[k + 1]), nameQuaternary: posName(map, ps[k + 2]) });
            }
          }
        }
        for (let k = 0; k + 2 < ps.length; k++) {
          if (state[ps[k]] === 'yes' && state[ps[k + 1]] === 'yes'
            && state[ps[k + 2]] === null) {
            changed = flush(rule, [ps[k + 2]], 'no', chainScope) || changed;
          }
          if (state[ps[k + 1]] === 'yes' && state[ps[k + 2]] === 'yes'
            && state[ps[k]] === null) {
            changed = flush(rule, [ps[k]], 'no', chainScope) || changed;
          }
        }
      } else if (rule.kind === 'link') {
        
        const m = rule.marker;
        const mIn = rule.region.includes(m);
        const others = rule.region.filter((p) => p !== m);
        const cnt = pick(others, 'yes').length;   
        const unknown = pick(others, null);
        if (state[m] !== null) {
          
          const match = (state[m] === 'yes') === rule.positive;
          const target = match ? 3 : 2;
          const need = target - cnt - (mIn && state[m] === 'yes' ? 1 : 0);
          if (unknown.length === 0 && need !== 0 && !contraFrozen) {
            contradiction = translate("ui.zonesAndCiphers.deduce.contradict.link", { name: rule.name, list: rule.list });
          }
          if (need === 0 && unknown.length > 0) {
            changed = flush(rule, unknown, 'no') || changed;
          } else if (need > 0 && need === unknown.length) {
            changed = flush(rule, unknown, 'yes') || changed;
          }
        } else if (unknown.length === 0) {
          
          
          
          
          const totalIfYes = cnt + (mIn ? 1 : 0); 
          const okYes = (totalIfYes === 3) === rule.positive; 
          const okNo = (cnt === 3) !== rule.positive;         
          if (okYes && !okNo) changed = flush(rule, [m], 'yes') || changed;
          else if (okNo && !okYes) changed = flush(rule, [m], 'no') || changed;
        }
      }
      if (changed) anyNew = true;
    }
    return anyNew;
  };

  
  const consistent = (cfg) =>
    state.every((s, i) => s === null || (s === 'yes') === cfg.includes(i));

  
  const runGlobal = () => {
    if (contradiction) return false;
    const candidates = map.configs
      .map((_, i) => i)
      .filter((i) => consistent(map.configs[i]));
    if (candidates.length === 0) return false;
    const groups = { yes: [], no: [] };
    for (let p = 0; p < N; p++) {
      if (map.ciphers[p].dedHidden || state[p] !== null) continue;
      const inAll = candidates.every((ci) => map.configs[ci].includes(p));
      const inNone = candidates.every((ci) => !map.configs[ci].includes(p));
      if (inAll) groups.yes.push(p);
      else if (inNone) groups.no.push(p);
    }
    let anyNew = false;
    const rule = { name: translate("deduction.rule.type.default"), list: translate("deduction.rule.type.default.list") };
    for (const [value, group] of Object.entries(groups)) {
      if (group.length === 0) continue;
      group.forEach((p) => set(p, value));
      record(rule, group, value, { kind: 'circle', positions: [...group] });
      anyNew = true;
    }
    return anyNew;
  };

  
  
  
  let guard = 0;
  while (guard++ < 50) {
    let changed = false;
    while (propagate()) changed = true;
    if (runGlobal()) changed = true;
    if (!changed) break;
  }

  
  const candidates = map.configs
    .map((_, i) => i)
    .filter((i) => consistent(map.configs[i]));
  if (!contradiction && candidates.length === 0) {
    contradiction = translate("ui.zonesAndCiphers.deduce.contradict.noLayout", { count: cnNum(map.configs.length) });
  }

  return { state, marks, steps, contradiction, candidates, sources };
}

// ------------------------------------------------------------

// ------------------------------------------------------------
export const STEP_NUMS = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩',
  '⑪', '⑫', '⑬', '⑭', '⑮'];

export const stepNum = (n) => (n >= 1 && n <= STEP_NUMS.length ? STEP_NUMS[n - 1] : `${n}`);


export const DED_LEGEND = [
  { label: translate("ui.zonesAndCiphers.deduce.nav.legend.mark.yes"), dot: 'lg-yes' },
  { label: translate("ui.zonesAndCiphers.deduce.nav.legend.mark.no"), dot: 'lg-no' },
  { label: translate("ui.zonesAndCiphers.deduce.nav.legend.mark.infer.yes"), dot: 'lg-inf-yes' },
  { label: translate("ui.zonesAndCiphers.deduce.nav.legend.mark.infer.no"), dot: 'lg-inf-no' },
];


export const ICON_BOLT = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'
  + '<path d="M13.2 2.3 5.4 13.4c-.3.4 0 1 .5 1h4.6l-1.7 7c-.1.5.5.8.9.4'
  + 'l8.6-11.4c.3-.4 0-1-.5-1h-4.7l1.5-6.7c.1-.5-.5-.8-.9-.4Z"/></svg>';

export const ICON_CROSS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"'
  + ' stroke-width="3" stroke-linecap="round" aria-hidden="true">'
  + '<path d="M6 6l12 12M18 6L6 18"/></svg>';

export const ICON_LOCK = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'
  + '<path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0'
  + ' 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 8V7a3 3 0 1 1 6 0v3H9Z"/></svg>';


export function markKind(pos, value, userMark) {
  if (pos.locked) return ['locked', ICON_LOCK, translate("deduction.status.guaranteed")];
  const inferred = value !== null && userMark === undefined;
  if (value === 'yes') {
    return inferred
      ? ['inf-yes', ICON_BOLT, translate("ui.zonesAndCiphers.deduce.cipher.status.infer.yes")]
      : ['user-yes', ICON_BOLT, translate("ui.zonesAndCiphers.deduce.cipher.status.mark.yes")];
  }
  if (value === 'no') {
    return inferred
      ? ['inf-no', ICON_CROSS, translate("ui.zonesAndCiphers.deduce.cipher.status.infer.no")]
      : ['user-no', ICON_CROSS, translate("ui.zonesAndCiphers.deduce.cipher.status.mark.no")];
  }
  return ['unknown', '', translate("ui.zonesAndCiphers.deduce.cipher.status.unknown")];
}


export const dedImageState = { url: null, timer: null };

export function loadDedMapImage() {
  const url = getImageUrl(S.currentMapId, tacDisplay.mapPalette);
  if (url === dedImageState.url) return;
  dedImageSize = null;
  rotateDedMap();
  loadImageWithStatus({
    url,
    img: dedMapImage,
    loading: dedLoading,
    error: dedImageError,
    state: dedImageState,
    onReady: (w, h) => {
      dedImageSize = [w, h];
      rotateDedMap();
    },
  });
}


export function enterDeduce(duo = false) {
  const boardMap = MAPS_DATA[S.currentMapId];
  if (duo && !duoMaps.has(boardMap)) {
    duoMaps.set(boardMap, makeDeduction({
      ...boardMap,
      cipherAll: boardMap.cipherAllDuoHunters,
      cipherCombinations: boardMap.cipherCombinationsDuoHunters,
      rules: [],
    }));
  }
  const map = duo ? duoMaps.get(boardMap) : boardMap.deduction;
  if (!map) return;
  if (activeDuo !== duo) {
    if (duo) {
      standardCard = dedToolbar.querySelector('.active');
      dedToolbar.querySelector('[aria-controls="dedLayoutsCard"]').click();
    } else {
      standardCard?.click();
    }
    dedToolbar.closest('.ded-card').hidden = duo;
    activeDuo = duo;
  }
  if (!duo) updateLawBtn();
  if (S.dedMap !== map) {
    S.dedMap = map;
    S.dedSelectedStep = null;
    S.dedLayoutView = null;
    dedMapTitle.textContent = MAPS_DATA[S.currentMapId].mapName;
    dedMapTitleEn.textContent = MAPS_DATA[S.currentMapId].mapNameEn;
    
    dedLegend.innerHTML = DED_LEGEND.map((item) =>
      `<div class="legend-item">
        <span class="legend-dot ${item.dot}"></span><span>${item.label}</span>
      </div>`).join('');
    dedRuleList.innerHTML = map.ruleBook.map((r) =>
      `<li><span class="rule-title">${r.title}</span>`
      + `<span class="rule-text"> — ${r.text}</span></li>`).join('');
  }
  
  loadDedMapImage();
  rotateDedMap();
  renderDeduction();
}


export function toggleDedMark(id) {
  const pos = S.dedMap.ciphers[id];
  if (!pos || pos.locked || pos.dedHidden) return;
  const marks = activeDuo ? S.dedDuoMarks : S.dedMarks;
  const cur = marks[id];
  if (cur === undefined) marks[id] = 'yes';
  else if (cur === 'yes') marks[id] = 'no';
  else delete marks[id];
  S.dedSelectedStep = null;
  renderDeduction();
  saveRegionSel() 
}

export function renderDeduction() {
  const d = deduce(S.dedMap, activeDuo ? S.dedDuoMarks : S.dedMarks);
  deduceView.classList.toggle('dimmed', !!d.contradiction);
  dedAlert.style.display = d.contradiction ? '' : 'none';
  dedAlertText.textContent = d.contradiction || '';
  renderDedTopBar(d);
  renderDedMap(d);
  if (!activeDuo) renderDedSteps(d);
  renderDedLayouts(d);
}


export function renderDedTopBar(d) {
  const total = S.dedMap.configs[0].length;
  const yesCount = d.state.filter((s) => s === 'yes').length;
  const bars = Array.from({ length: total }, (_, i) =>
    `<i class="${i < yesCount ? 'on' : ''}"></i>`).join('');
  dedProgress.innerHTML =
    `<span class="ded-progress-num">${yesCount}<small> / ${total}</small></span>`
    + `<span class="ded-progress-bars">${bars}</span>`;

  const locked = !d.contradiction && d.candidates.length === 1;
  dedConclusion.className = 'ded-conclusion'
    + (d.contradiction ? ' bad' : locked ? ' gold' : '');
  if (d.contradiction) {
    dedConclusion.textContent = translate("ui.zonesAndCiphers.deduce.nav.result.false");
  } else if (S.dedLayoutView !== null) {
    dedConclusion.className = 'ded-conclusion gold';
    dedConclusion.textContent = translate("ui.zonesAndCiphers.deduce.nav.result.true", { value: S.dedLayoutView + 1 });
  } else if (locked) {
    dedConclusion.textContent = translate("ui.zonesAndCiphers.deduce.nav.result.true", { value: d.candidates[0] + 1 });
  } else {
    dedConclusion.innerHTML = translate("ui.zonesAndCiphers.deduce.nav.result.pend1")
      + `<small>${translate("ui.zonesAndCiphers.deduce.nav.result.pend2", { count: d.candidates.length, countSecondary: S.dedMap.configs.length })}</small>`;
  }
}


export function renderDedMap(d) {
  const [mw, mh] = S.dedMap.mapSize;

  
  dedMapWrap.querySelectorAll('.ded-marker, .scope-ring').forEach((el) => el.remove());
  dedChainSvg.innerHTML = '';
  dedChainSvg.setAttribute('viewBox', `0 0 ${mw} ${mh}`);

  
  const scope = S.dedSelectedStep !== null && d.steps[S.dedSelectedStep]
    ? d.steps[S.dedSelectedStep].scope
    : null;
  
  if (scope && (scope.kind === 'chain' || scope.kind === 'chainThree')
    && scope.positions) {
    const pts = scope.positions
      .map((id) => S.dedMap.ciphers[id].location.join(','));
    if (scope.cyclic) pts.push(pts[0]); 
    const points = pts.join(' ');
    dedChainSvg.innerHTML =
      `<polyline points="${points}" fill="none" stroke="rgba(244, 114, 182, 0.8)"
        stroke-width="3" stroke-dasharray="8 6" stroke-linecap="round"
        stroke-linejoin="round" class="chain-line"/>`;
  }

  
  const ringIds = scope && scope.kind === 'circle' ? scope.positions : [];
  for (const id of ringIds) {
    const [x, y] = S.dedMap.ciphers[id].location;
    const ring = document.createElement('span');
    ring.className = 'scope-ring';
    ring.setAttribute('aria-hidden', 'true');
    ring.style.left = `${(x / mw) * 100}%`;
    ring.style.top = `${(y / mh) * 100}%`;
    dedRot.appendChild(ring);
  }

  
  S.dedMap.ciphers.forEach((pos, id) => {
    if (pos.dedHidden) return;
    const eff = S.dedLayoutView !== null
      ? (S.dedMap.configs[S.dedLayoutView].includes(id) ? 'yes' : 'no')
      : d.state[id];
    const [kind, icon, stateText] = markKind(pos, eff, d.marks[id]);
    const [x, y] = pos.location;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `ded-marker ${kind}`;
    btn.disabled = !!pos.locked;
    btn.style.left = `${(x / mw) * 100}%`;
    btn.style.top = `${(y / mh) * 100}%`;
    btn.title = `${pos.name}·${stateText}`;
    btn.setAttribute('aria-label', translate("ui.zonesAndCiphers.deduce.map.cipher.ariaLabel", { name: pos.name, stateText: stateText }));
    btn.innerHTML =
      `<span class="ded-marker-circle">${icon}</span>`
      + `<span class="ded-marker-label">${pos.name}</span>`;
    btn.addEventListener('click', () => toggleDedMark(id));
    dedRot.appendChild(btn);
  });
}


export function splitDedRule(step) {
  const sep = step.rule.indexOf(' · ');
  return sep > 0
    ? { kind: step.rule.slice(0, sep), rest: step.rule.slice(sep + 3) }
    : { kind: step.rule, rest: step.detail || null };
}


export function renderDedSteps(d) {
  if (d.steps.length === 0) {
    dedSteps.innerHTML = `<p class="ded-empty">${S.dedMap.emptyHint}</p>`;
    return;
  }
  dedSteps.innerHTML = '';
  d.steps.forEach((step, i) => {
    const { kind, rest } = splitDedRule(step);
    const li = document.createElement('li');
    li.className = 'ded-step' + (S.dedSelectedStep === i ? ' active' : '');
    const conclusions = step.conclusions.map((c, j) =>
      `${j > 0 ? `<span class="sep">${translate("ui.zonesAndCiphers.deduce.basis.separator.deduce")}</span>` : ''}`
      + `<span class="${c.value === 'yes' ? 'c-yes' : 'c-no'}">`
      + `${posName(S.dedMap, c.id)} ${c.value === 'yes' ? translate("deduction.status.present") : translate("deduction.status.absent")}</span>`
    ).join('');
    li.innerHTML =
      `<button type="button" class="ded-step-btn" aria-pressed="${S.dedSelectedStep === i}">`
        + `<span class="ded-step-num">${stepNum(i + 1)}</span>`
        + `<span style="min-width:0;flex:1">`
        + `<span class="ded-step-rule"><span class="ded-step-kind">${kind}</span>`
        + `${rest ? `<span class="ded-step-rest">${rest}</span>` : ''}</span>`
        + `<p class="ded-step-result">${translate("ui.zonesAndCiphers.deduce.basis.result", { conclusions: conclusions })}</p>`
        + `</span></button>`;
    li.querySelector('button').addEventListener('click', () => {
      S.dedSelectedStep = S.dedSelectedStep === i ? null : i;
      renderDeduction();
    });
    dedSteps.appendChild(li);
  });
}


export function renderDedLayouts(d) {
  dedLayouts.innerHTML = '';
  const resetLi = document.createElement('li');
  resetLi.className = 'ded-layout ded-layout-btn ded-layout-all'
    + (S.dedLayoutView === null ? ' active' : '');
  resetLi.textContent = translate("ui.zonesAndCiphers.deduce.layout.title");
  resetLi.addEventListener('click', () => {
    S.dedLayoutView = null;
    S.dedSelectedStep = null;
    renderDeduction();
  });
  dedLayouts.appendChild(resetLi);
  S.dedMap.configs.forEach((cfg, ci) => {
    const excluded = !!d.contradiction || !d.candidates.includes(ci);
    const unique = !d.contradiction
      && d.candidates.length === 1 && d.candidates[0] === ci;
    const li = document.createElement('li');
    li.className = 'ded-layout ded-layout-btn'
      + (excluded ? ' excluded' : '')
      + (S.dedLayoutView === ci ? ' active' : '');
    const names = cfg.map((p) => {
      const userMark = d.marks[p];
      const s = d.state[p];
      
      const cls = userMark === 'yes' ? 'm-yes'
        : userMark === 'no' ? 'm-no'
        : s === 'yes' ? 'i-yes'
        : s === 'no' ? 'i-no' : '';
      return `<span class="${cls}"${userMark ? ` title="${translate("deduction.names")}"` : ''}>`
        + `${posName(S.dedMap, p)}</span>`;
    }).join('');
    li.innerHTML =
      `<span class="ded-layout-badge${unique ? ' unique' : ''}">${translate("ui.zonesAndCiphers.deduce.layout.name", { valueSecondary: ci + 1 })}</span>`
      + `<span class="ded-layout-names"
          style="grid-template-columns:repeat(${cfg.length}, minmax(0, 1fr))">
          ${names}</span>`;
    li.addEventListener('click', () => {
      S.dedLayoutView = S.dedLayoutView === ci ? null : ci;
      S.dedSelectedStep = null;
      renderDeduction();
    });
    dedLayouts.appendChild(li);
  });
}


export function resetDedMarks() {
  if (activeDuo) S.dedDuoMarks = {};
  else S.dedMarks = {};
  S.dedSelectedStep = null;
  S.dedLayoutView = null;
  renderDeduction();
  saveRegionSel();
}

dedResetBtn.addEventListener('click', resetDedMarks);
