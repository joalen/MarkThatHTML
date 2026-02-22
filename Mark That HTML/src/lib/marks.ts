import { mount, unmount } from 'svelte';
import { markedElements, history, redoStack } from './state.svelte';
import { getSelector, getXPath } from './selectors';
import Badge from '../Badge.svelte';
import type { MarkedEntry, Comment } from './state.svelte';

const STORAGE_KEY = `hm_marks_${location.hostname}${location.pathname}`;

export function applyMarkSilent(el: HTMLElement, label: string, color = '#ef4444', comments: Comment[] = [], offset = { x: 0, y: 0 }) {
    el.classList.add('hm-marked');
    el.style.outline = `2px solid ${color}`;
    el.style.outlineOffset = '2px';

    const badgeRoot = document.createElement('span');
    badgeRoot.setAttribute('data-hm-badge-root', 'true');
    el.appendChild(badgeRoot);

    const entry: MarkedEntry = { el, label, color, badgeRoot, instance: null, comments, offset };
    
    const instance = mount(Badge, {
        target: badgeRoot,
        props: {
            label, color, el, getSelector, getXPath,
            initialComments: comments,
            initialOffset: offset,
            onCommentsChange: (updated: Comment[]) => {
                entry.comments = updated;
                persist();
            },
            onOffsetChange: (updated: { x: number, y: number }) => {
                entry.offset = updated;
                persist();
            }
        }
    });

    entry.instance = instance;
    markedElements.push(entry);
    persist();
}

export function removeBadge(entry) {
    if (entry.instance) unmount(entry.instance);
    entry.badgeRoot?.remove();
}

export function unmarkElement(el: HTMLElement) {
    const badgeEntry = markedElements.find(m => m.el === el);
    if (badgeEntry) removeBadge(badgeEntry);
    el.classList.remove('hm-marked');
    el.style.outline = '';
    el.style.outlineOffset = '';
    const idx = markedElements.findIndex(m => m.el === el);
    if (idx !== -1) markedElements.splice(idx, 1);
    persist();
}

export function clearAll() {
    const hadModifications = history.some(h => ['edit', 'add', 'delete'].includes(h.type));
    if (markedElements.length === 0 && !hadModifications) return;

    if (markedElements.length === 0) return;
    const snapshot = markedElements.map(({ el, label, color }) => ({ el, label, color }));
    window.history.replaceState(null, '', location.pathname + location.search);
    history.push({ type: 'clear-all', snapshot });
    redoStack.length = 0;
    markedElements.forEach(badgeEntry => {
        badgeEntry.el.classList.remove('hm-marked');
        badgeEntry.el.style.outline = '';
        badgeEntry.el.style.outlineOffset = '';
        removeBadge(badgeEntry);
    });
    markedElements.length = 0;
    persist();

    if (hadModifications) location.reload();
}

export function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(
        markedElements.map(({ el, label, color, comments, offset }) => ({
            selector: getSelector(el),
            label,
            color,
            comments: comments ?? [],
            offset: offset ?? { x: 0, y: 0 },
        }))
    ));
}

export function restore() {
    if (location.hash.includes('#hm=')) return;
    try {
        const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        if (Array.isArray(parsed)) {
            parsed.forEach(({ selector, label, color, comments, offset }) => {
                const el = document.querySelector(selector) as HTMLElement;
                if (el) applyMarkSilent(el, label, color || '#ef4444', comments || [], offset || { x: 0, y: 0 });
            });
        }
    } catch (_) {}
}