import { markedElements } from './state.svelte';
import { getSelector } from './selectors';

function download(filename: string, content: string, type: string) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type }));
    a.download = filename;
    a.click();
}

export function exportHTML() {
    const injected = markedElements.map(({ el, label }, i) => {
        const comment = document.createComment(`Annotated [${i + 1}]: ${label} `);
        el.parentNode?.insertBefore(comment, el);
        return comment;
    });
    const html = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
    injected.forEach(c => c.parentNode?.removeChild(c));
    download('marked-page.html', html, 'text/html');
}

export function exportJSON() {
    const data = markedElements.map(({ el, label }, i) => ({
        index: i + 1,
        label,
        selector: getSelector(el),
        tagName: el.tagName.toLowerCase(),
        innerHTML: el.innerHTML.slice(0, 200),
    }));
    download('marked-page.json', JSON.stringify(data, null, 2), 'application/json');
}