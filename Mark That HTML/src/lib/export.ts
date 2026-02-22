import { markedElements } from './state.svelte';
import { getSelector } from './selectors';
import { applyMarkSilent } from './marks';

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
    const data = markedElements.map(({ el, label, color }, i) => ({
        index: i + 1,
        label,
        color,
        selector: getSelector(el),
        tagName: el.tagName.toLowerCase(),
        innerHTML: el.innerHTML.slice(0, 200),
    }));
    download('marked-page.json', JSON.stringify(data, null, 2), 'application/json');
}

export function exportScreenshot() {
    const toolbar = document.getElementById('html-marker-toolbar');
    if (toolbar) toolbar.style.visibility = 'hidden';
  
    setTimeout(() => {
      chrome.runtime.sendMessage({ type: 'CAPTURE_SCREENSHOT' }).then(({ dataUrl }) => {
        if (toolbar) toolbar.style.visibility = 'visible';
  
        fetch(dataUrl)
          .then(r => r.blob())
          .then(blob => {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `screenshot-viewport-${Date.now()}.png`;
            a.click();
            URL.revokeObjectURL(url);
          });
      });
    }, 100);
}

export async function exportFullPageScreenshot() {
    const totalWidth = document.documentElement.scrollWidth;
    const totalHeight = document.documentElement.scrollHeight;
    const viewW = window.innerWidth;
    const viewH = window.innerHeight;
  
    const canvas = document.createElement('canvas');
    canvas.width = totalWidth;
    canvas.height = totalHeight;
    const ctx = canvas.getContext('2d')!;
  
    const origX = window.scrollX;
    const origY = window.scrollY;
  
    const toolbar = document.getElementById('html-marker-toolbar');
    const labelPopup = document.getElementById('hm-label-popup');
    const editPopup = document.getElementById('hm-edit-popup');
    const addPopup = document.getElementById('hm-add-popup');
    [toolbar, labelPopup, editPopup, addPopup].forEach(el => {
      if (el) el.style.visibility = 'hidden';
    });
    
    try { 
        for (let y = 0; y < totalHeight; y += viewH) {
            for (let x = 0; x < totalWidth; x += viewW) {
              window.scrollTo(x, y);
              await new Promise(r => setTimeout(r, 150)); // let paint settle
        
              const dataUrl: string = await new Promise(res =>
                chrome.runtime.sendMessage({ type: 'CAPTURE_SCREENSHOT' }, ({ dataUrl }) => res(dataUrl))
              );
        
              const img = await loadImage(dataUrl);
              ctx.drawImage(img, x, y);
            }
          }
    } finally { 
        [toolbar, labelPopup, editPopup, addPopup].forEach(el => {
            if (el) el.style.visibility = 'visible';
        });

        window.scrollTo(origX, origY);
        canvas.toBlob((blob) => {
            if (!blob) return;
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `screenshot-fullpage-${Date.now()}.png`;
            a.click();
            URL.revokeObjectURL(url);
        }, 'image/png');
    }
}
  
function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = rej;
      img.src = src;
    });
}

export function importJSON(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
        try {
            const parsed = JSON.parse(ev.target?.result as string);
            if (!Array.isArray(parsed)) return;
            parsed.forEach(({ selector, label, color }) => {
                if (typeof selector !== 'string' || typeof label !== 'string') return;
                const el = document.querySelector(selector) as HTMLElement;
                if (el && !el.classList.contains('hm-marked')) {
                    applyMarkSilent(el, label, color || '#ef4444');
                }
            });
        } catch (_) {
            console.error('Failed to import JSON');
        }
        (e.target as HTMLInputElement).value = '';
    };
    reader.readAsText(file);
}

export function exportToHash() {
    const data = markedElements.map(({ el, label, color }) => ({
        selector: getSelector(el),
        label,
        color,
    }));
    const hash = btoa(encodeURIComponent(JSON.stringify(data)));
    const url = `${location.href.split('#')[0]}#hm=${hash}`;
    navigator.clipboard.writeText(url);
}

export function restoreFromHash() {
    const match = location.hash.match(/^#hm=(.+)$/);
    if (!match) return;
    try {
        const parsed = JSON.parse(decodeURIComponent(atob(match[1])));
        parsed.forEach(({ selector, label, color }: any) => {
            const el = document.querySelector(selector) as HTMLElement;
            if (el && !el.classList.contains('hm-marked')) {
                applyMarkSilent(el, label, color || '#ef4444');
            }
        });
    } catch (_) {
        console.error('Failed to restore from URL');
    }
}