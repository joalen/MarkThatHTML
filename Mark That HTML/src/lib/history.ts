import { history, redoStack, markedElements } from './state.svelte';
import { applyMarkSilent, removeBadge, unmarkElement } from './marks';

export function pushHistory(entry) {
    history.push(entry);
    redoStack.length = 0;
}

export function performUndo() {
    const entry = history.pop();
    if (!entry) return;
    redoStack.push(entry);

    switch (entry.type) {
        case 'mark':
            if (entry.el) unmarkElement(entry.el);
            break;
        case 'unmark':
            if (entry.el) applyMarkSilent(entry.el, entry.label!, entry.color);
            break;
        case 'delete':
            if (entry.parent && entry.el) {
                if (entry.nextSibling) entry.parent.insertBefore(entry.el, entry.nextSibling);
                else entry.parent.appendChild(entry.el);
            }
            break;
        case 'edit':
            if (!entry.el) break;
            if (entry.editType === 'innerHTML') {
                entry.el.innerHTML = entry.before!;
            } else {
                const temp = document.createElement('div');
                temp.innerHTML = entry.before!;
                const restored = temp.firstElementChild;
                if (restored) entry.el.parentNode?.replaceChild(restored, entry.el);
            }
            break;
        case 'add':
            entry.el?.remove();
            break;
        case 'clear-all':
            entry.snapshot?.forEach(({ el, label, color }) => applyMarkSilent(el, label, color));
            break;
    }
}

export function performRedo() {
    const entry = redoStack.pop();
    if (!entry) return;
    history.push(entry);

    switch (entry.type) {
        case 'mark':
            if (entry.el) applyMarkSilent(entry.el, entry.label!, entry.color);
            break;
        case 'unmark':
            if (entry.el) unmarkElement(entry.el);
            break;
        case 'edit':
            if (!entry.el) break;
            if (entry.editType === 'innerHTML') {
                entry.el.innerHTML = entry.after!;
            } else {
                const temp = document.createElement('div');
                temp.innerHTML = entry.after!;
                const newEl = temp.firstElementChild;
                if (newEl) entry.el.parentNode?.replaceChild(newEl, entry.el);
            }
            break;
        case 'delete':
            entry.el?.remove();
            break;
        case 'add':
            if (entry.parent && entry.el) {
                if (entry.nextSibling) entry.parent.insertBefore(entry.el, entry.nextSibling);
                else entry.parent.appendChild(entry.el);
            }
            break;
        case 'clear-all':
            entry.snapshot?.forEach(({ el }) => unmarkElement(el));
            break;
    }
}