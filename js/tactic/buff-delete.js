// 加成明细表格：窄屏横向溢出时把删除列移到每行行首，保证 × 不用横滚就能点到；能完整显示时留在最右。
export function syncBuffDeleteColumn(table) {
  if (!table) return;
  const scroller = table.closest('.tac-detail-body');
  if (!scroller) return;
  const overflowing = scroller.scrollWidth > scroller.clientWidth + 1;
  for (const row of table.querySelectorAll('tr')) {
    const cell = row.querySelector(':scope > .tac-col-del');
    if (!cell) continue;
    if (overflowing) {
      if (row.firstElementChild !== cell) row.insertBefore(cell, row.firstElementChild);
    } else if (row.lastElementChild !== cell) {
      row.appendChild(cell);
    }
  }
}

export function syncBuffDeleteColumns() {
  for (const table of document.querySelectorAll('.tac-detail-tbl')) {
    const scroller = table.closest('.tac-detail-body');
    if (scroller && scroller.clientWidth) syncBuffDeleteColumn(table);
  }
}

if (typeof window !== 'undefined') window.addEventListener('resize', syncBuffDeleteColumns);
