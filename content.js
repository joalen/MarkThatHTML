console.log('[HTML Marker] content.js loaded ✅');

window.__htmlMarkerInit = function () {
  if (document.getElementById('html-marker-toolbar')) return;  // Don't inject twice

  let markMode = false;
  let markedElements = [];
  let hoveredEl = null;

  // Building Toolbar
  const toolbar = document.createElement('div');
  toolbar.id = 'html-marker-toolbar';
  toolbar.innerHTML = `
    <span class="hm-label">⬡ HTML Marker</span>
    <button id="hm-toggle">Mark Mode</button>
    <button id="hm-clear">Clear All</button>
    <button id="hm-export">Export HTML</button>
    <span class="hm-count" id="hm-count">0 marked</span>
  `;
  document.body.appendChild(toolbar);

  // Drag Logic
  let dragging = false;
  let dragOffsetX = 0;
  let dragOffsetY = 0;

  toolbar.addEventListener('mousedown', (e) => {
    if (e.target.tagName === 'BUTTON') return; // Don't drag if clicking a button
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

  document.addEventListener('mouseup', () => {
    dragging = false;
  });

  const toggleBtn = document.getElementById('hm-toggle');
  const clearBtn  = document.getElementById('hm-clear');
  const exportBtn = document.getElementById('hm-export');
  const countEl   = document.getElementById('hm-count');

  toggleBtn.addEventListener('click', () => {
    markMode = !markMode;
    toggleBtn.classList.toggle('active', markMode);
    toggleBtn.textContent = markMode ? '✕ Stop Marking' : 'Mark Mode';
    document.body.style.cursor = markMode ? 'crosshair' : '';
  });

  clearBtn.addEventListener('click', () => {
    markedElements.forEach(el => el.classList.remove('hm-marked'));
    markedElements = [];
    updateCount();
  });

  exportBtn.addEventListener('click', exportHTML);

  document.addEventListener('mouseover', (e) => {
    if (!markMode) return;
    if (toolbar.contains(e.target)) return;
    if (hoveredEl) hoveredEl.classList.remove('hm-hover-outline');
    hoveredEl = e.target;
    hoveredEl.classList.add('hm-hover-outline');
  });

  document.addEventListener('mouseout', (e) => {
    if (!markMode) return;
    if (e.target !== toolbar) {
      e.target.classList.remove('hm-hover-outline');
    }
  });

  document.addEventListener('click', (e) => {
    if (!markMode) return;
    if (toolbar.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();

    const el = e.target;
    el.classList.remove('hm-hover-outline');

    if (el.classList.contains('hm-marked')) {
      el.classList.remove('hm-marked');
      markedElements = markedElements.filter(m => m !== el);
    } else {
      el.classList.add('hm-marked');
      markedElements.push(el);
    }
    updateCount();
  }, true);

  function updateCount() {
    countEl.textContent = `${markedElements.length} marked`;
  }

  function exportHTML() {
    const injected = [];
    markedElements.forEach((el, i) => {
      const comment = document.createComment(`Annotated [${i + 1}] `); // Inject comment markers before each marked element
      el.parentNode.insertBefore(comment, el);
      injected.push({ comment, el });
    });

    const html = '<!DOCTYPE html>\n' + document.documentElement.outerHTML; // Grab the full HTML
    injected.forEach(({ comment }) => comment.parentNode.removeChild(comment)); // clean up and tidying of DOM

    const blob = new Blob([html], { type: 'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'marked-page.html';
    a.click();
  }
};

window.__htmlMarkerInit();