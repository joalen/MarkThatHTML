import { getSelector } from './selectors';
import { history, markedElements } from './state.svelte';
import { applyMarkSilent, unmarkElement } from './marks';

export function serializeHistory() {
  return history.map(entry => {
    switch (entry.type) {
      case 'mark':
        const markedEntry = markedElements.find(m => m.el === entry.el);
        return { type: 'mark', selector: getSelector(entry.el), label: entry.label, color: entry.color, offset: markedEntry?.offset ?? { x: 0, y: 0 }, };
      case 'unmark':
        return { type: 'unmark', selector: getSelector(entry.el) };
      case 'edit':
        return {
            type: 'edit',
            selector: entry.editType === 'outerHTML' ? entry.originalSelector : getSelector(entry.el),
            editType: entry.editType,
            after: entry.after,
        };
      case 'delete':
        return {
          type: 'delete',
          selector: getSelector(entry.el),
          outerHTML: entry.el.outerHTML,
          parentSelector: getSelector(entry.parent),
          nextSiblingSelector: entry.nextSibling ? getSelector(entry.nextSibling as HTMLElement) : null,
        };
      case 'add':
        return {
          type: 'add',
          outerHTML: entry.el.outerHTML,
          parentSelector: getSelector(entry.parent),
          nextSiblingSelector: entry.nextSibling ? getSelector(entry.nextSibling as HTMLElement) : null,
        };
    }
  }).filter(Boolean);
}

export function replayHistory(entries: any[]) {
  for (const entry of entries) {
    try {
      switch (entry.type) {
        case 'mark': {
          const el = document.querySelector(entry.selector) as HTMLElement;
          if (el) applyMarkSilent(el, entry.label, entry.color, [], entry.offset ?? { x: 0, y: 0 });
          break;
        }
        case 'unmark': {
          const el = document.querySelector(entry.selector) as HTMLElement;
          if (el) unmarkElement(el);
          break;
        }
        case 'edit': {
          const el = document.querySelector(entry.selector) as HTMLElement;
          if (!el) break;
          if (entry.editType === 'innerHTML') {
            el.innerHTML = entry.after;
          } else {
            const temp = document.createElement('div');
            temp.innerHTML = entry.after;
            const newEl = temp.firstElementChild;
            if (newEl) el.parentNode?.replaceChild(newEl, el);
          }
          break;
        }
        case 'delete': {
          const el = document.querySelector(entry.selector) as HTMLElement;
          if (el) el.remove();
          break;
        }
        case 'add': {
          const parent = document.querySelector(entry.parentSelector) as HTMLElement;
          if (!parent) break;
          const temp = document.createElement('div');
          temp.innerHTML = entry.outerHTML;
          const newEl = temp.firstElementChild;
          if (!newEl) break;
          const nextSibling = entry.nextSiblingSelector
            ? document.querySelector(entry.nextSiblingSelector)
            : null;
          parent.insertBefore(newEl, nextSibling);
          break;
        }
      }
    } catch (_) {
      console.warn('Failed to replay history entry', entry);
    }
  }
}