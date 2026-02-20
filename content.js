window.__htmlMarkerInit = function () {
    if (document.getElementById('html-marker-toolbar')) return;
  
    let markMode = false;
    let markedElements = [];
    let hoveredEl = null;
    let pendingEl = null;
  
    const STORAGE_KEY = `hm_marks_${location.hostname}${location.pathname}`;
  
    const toolbar = document.createElement('div');
    toolbar.id = 'html-marker-toolbar';
    toolbar.innerHTML = `
      <span class="hm-label">HTML Marker</span>
      <button id="hm-toggle">Mark Mode</button>
      <button id="hm-undo">↩ Undo</button>
      <button id="hm-clear">Clear All</button>
      <button id="hm-export-html">Export HTML</button>
      <button id="hm-export-json">Export JSON</button>
      <span class="hm-count" id="hm-count">0 marked</span>
    `;
    document.body.appendChild(toolbar);
  
    const labelPopup = document.createElement('div');
    labelPopup.id = 'hm-label-popup';
    labelPopup.innerHTML = `
      <p class="hm-popup-title">What's wrong here?</p>
      <input id="hm-label-input" type="text" placeholder="e.g. missing alt tag, unclosed div..." />
      <div class="hm-popup-actions">
        <button id="hm-label-confirm">Mark it</button>
        <button id="hm-label-cancel">Cancel</button>
      </div>
    `;
    labelPopup.style.display = 'none';
    document.body.appendChild(labelPopup);
  
    const toggleBtn     = document.getElementById('hm-toggle');
    const undoBtn       = document.getElementById('hm-undo');
    const clearBtn      = document.getElementById('hm-clear');
    const exportHtmlBtn = document.getElementById('hm-export-html');
    const exportJsonBtn = document.getElementById('hm-export-json');
    const countEl       = document.getElementById('hm-count');
    const labelInput    = document.getElementById('hm-label-input');
    const labelConfirm  = document.getElementById('hm-label-confirm');
    const labelCancel   = document.getElementById('hm-label-cancel');
  
    let dragging = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;
  
    toolbar.addEventListener('mousedown', (e) => {
      if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT') return;
      dragging = true;
      dragOffsetX = e.clientX - toolbar.getBoundingClientRect().left;
      dragOffsetY = e.clientY - toolbar.getBoundingClientRect().top;
      toolbar.style.transform = 'none';
    });
  
    document.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      toolbar.style.left = `${e.clientX - dragOffsetX}px`;
      toolbar.style.top  = `${e.clientY - dragOffsetY}px`;
    });
  
    document.addEventListener('mouseup', () => { dragging = false; });
  
    toggleBtn.addEventListener('click', () => {
      markMode = !markMode;
      toggleBtn.classList.toggle('active', markMode);
      toggleBtn.textContent = markMode ? '✕ Stop Marking' : 'Mark Mode';
      document.body.style.cursor = markMode ? 'crosshair' : '';
    });
  
    undoBtn.addEventListener('click', () => {
      const last = markedElements.pop();
      if (!last) return;
      last.el.classList.remove('hm-marked');
      last.el.querySelector('.hm-badge')?.remove();
      updateCount();
      persist();
    });
  
    clearBtn.addEventListener('click', () => {
      markedElements.forEach(({ el }) => {
        el.classList.remove('hm-marked');
        el.querySelector('.hm-badge')?.remove();
      });
      markedElements = [];
      updateCount();
      persist();
    });
  
    exportHtmlBtn.addEventListener('click', exportHTML);
    exportJsonBtn.addEventListener('click', exportJSON);
    labelConfirm.addEventListener('click', confirmMark);
    labelCancel.addEventListener('click', hideLabelPopup);
    labelInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') confirmMark();
      if (e.key === 'Escape') hideLabelPopup();
    });
  
    document.addEventListener('mouseover', (e) => {
      if (!markMode || toolbar.contains(e.target) || labelPopup.contains(e.target)) return;
      if (hoveredEl) hoveredEl.classList.remove('hm-hover-outline');
      hoveredEl = e.target;
      hoveredEl.classList.add('hm-hover-outline');
    });
  
    document.addEventListener('mouseout', (e) => {
      if (!markMode) return;
      e.target.classList.remove('hm-hover-outline');
    });
  
    document.addEventListener('click', (e) => {
      if (!markMode || toolbar.contains(e.target) || labelPopup.contains(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
  
      const el = e.target;
      el.classList.remove('hm-hover-outline');
  
      if (el.classList.contains('hm-marked')) {
        el.classList.remove('hm-marked');
        el.querySelector('.hm-badge')?.remove();
        markedElements = markedElements.filter(m => m.el !== el);
        updateCount();
        persist();
        return;
      }
  
      pendingEl = el;
      labelPopup.style.display = 'block';
      labelPopup.style.left = `${Math.min(e.clientX, window.innerWidth - 320)}px`;
      labelPopup.style.top  = `${Math.min(e.clientY + 10, window.innerHeight - 120)}px`;
      labelInput.value = '';
      labelInput.focus();
    }, true);
  
    function hideLabelPopup() {
      labelPopup.style.display = 'none';
      pendingEl = null;
    }
  
    function confirmMark() {
      if (!pendingEl) return;
      applyMark(pendingEl, labelInput.value.trim() || 'Broken');
      hideLabelPopup();
    }
  
    function applyMark(el, label) {
      el.classList.add('hm-marked');
      const badge = document.createElement('span');
      badge.className = 'hm-badge';
      badge.textContent = label;
      el.appendChild(badge);
      markedElements.push({ el, label });
      updateCount();
      persist();
    }
  
    function updateCount() {
      countEl.textContent = `${markedElements.length} marked`;
    }
  
    function getSelector(el) {
      if (el.id) return `#${el.id}`;
      const path = [];
      let current = el;
      while (current && current.nodeType === Node.ELEMENT_NODE) {
        let selector = current.nodeName.toLowerCase();
        if (current.id) { selector += `#${current.id}`; path.unshift(selector); break; }
        let sib = current;
        let nth = 1;
        while ((sib = sib.previousElementSibling)) {
          if (sib.nodeName === current.nodeName) nth++;
        }
        if (nth > 1) selector += `:nth-of-type(${nth})`;
        path.unshift(selector);
        current = current.parentNode;
      }
      return path.join(' > ');
    }
  
    function persist() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(
        markedElements.map(({ el, label }) => ({ selector: getSelector(el), label }))
      ));
    }
  
    function restore() {
      try {
        JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
          .forEach(({ selector, label }) => {
            const el = document.querySelector(selector);
            if (el) applyMark(el, label);
          });
      } catch (_) {}
    }
  
    function exportHTML() {
      const injected = markedElements.map(({ el, label }, i) => {
        const comment = document.createComment(`Annotation [${i + 1}]: ${label} `);
        el.parentNode.insertBefore(comment, el);
        return comment;
      });
      const html = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
      injected.forEach(c => c.parentNode.removeChild(c));
      download('marked-page.html', html, 'text/html');
    }
  
    function exportJSON() {
      const data = markedElements.map(({ el, label }, i) => ({
        index: i + 1,
        label,
        selector: getSelector(el),
        tagName: el.tagName.toLowerCase(),
        innerHTML: el.innerHTML.slice(0, 200),
      }));
      download('marked-page.json', JSON.stringify(data, null, 2), 'application/json');
    }
  
    function download(filename, content, type) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([content], { type }));
      a.download = filename;
      a.click();
    }
  
    restore();
  };
  
  window.__htmlMarkerInit();