export function getSelector(el: HTMLElement): string {
    if (el.id) return `#${el.id}`;
    const path: string[] = [];
    let current: HTMLElement | null = el;
    while (current && current.nodeType === Node.ELEMENT_NODE) {
        let selector = current.nodeName.toLowerCase();
        if (current.id) {
            selector += `#${current.id}`;
            path.unshift(selector);
            break;
        }
        let sib = current.previousElementSibling;
        let nth = 1;
        while (sib) {
            if (sib.nodeName === current.nodeName) nth++;
            sib = sib.previousElementSibling;
        }
        if (nth > 1) selector += `:nth-of-type(${nth})`;
        path.unshift(selector);
        current = current.parentNode as HTMLElement | null;
    }
    return path.join(' > ');
}

export function getXPath(el: HTMLElement): string {
    if (el.id) return `//*[@id="${el.id}"]`;
    const parts: string[] = [];
    let current: HTMLElement | null = el;
    while (current && current.nodeType === Node.ELEMENT_NODE) {
        let index = 1;
        let sib = current.previousElementSibling;
        while (sib) {
            if (sib.nodeName === current.nodeName) index++;
            sib = sib.previousElementSibling;
        }
        parts.unshift(`${current.nodeName.toLowerCase()}[${index}]`);
        current = current.parentNode as HTMLElement | null;
    }
    return '/' + parts.join('/');
}

export function getTestIdSelector(el: HTMLElement): string | null {
    const attr = ['data-testid', 'data-cy', 'data-qa'].find(a => el.hasAttribute(a));
    if (!attr) return null;
    return `[${attr}="${el.getAttribute(attr)}"]`;
}