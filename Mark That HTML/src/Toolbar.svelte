<script lang="ts">
    import IconPencilRegular from "phosphor-icons-svelte/IconPencilRegular.svelte";
    import IconFileHtmlRegular from "phosphor-icons-svelte/IconFileHtmlRegular.svelte";
    import IconArrowsCounterClockwiseRegular from "phosphor-icons-svelte/IconArrowsCounterClockwiseRegular.svelte";
    import IconArrowsClockwiseRegular from "phosphor-icons-svelte/IconArrowsClockwiseRegular.svelte";
    import IconEraserRegular from "phosphor-icons-svelte/IconEraserRegular.svelte";
    import IconExportRegular from "phosphor-icons-svelte/IconExportRegular.svelte";
    import IconBracketsCurlyRegular from "phosphor-icons-svelte/IconBracketsCurlyRegular.svelte";
    import IconBracketsAngleRegular from "phosphor-icons-svelte/IconBracketsAngleRegular.svelte";
    import IconTrashRegular from "phosphor-icons-svelte/IconTrashRegular.svelte";
    import IconPlusRegular from 'phosphor-icons-svelte/IconPlusRegular.svelte';
    import IconCodeRegular from 'phosphor-icons-svelte/IconCodeRegular.svelte';
    import IconXRegular from "phosphor-icons-svelte/IconXRegular.svelte";
    import { mount, unmount } from 'svelte';
    import Badge from './Badge.svelte';


    let colorLabels = {
        '#ef4444': 'Errors',
        '#f59e0b': 'Warnings',
        '#3b82f6': 'Notes',
        '#a78bfa': 'Questions',
        '#22c55e': 'Fixed',
    };

    let markMode = $state(false);
    let editMode = $state(false);
    let deleteMode = $state(false);
    let selectedForDelete = $state([]);
    let _markMode = false;
    let _editMode = false;
    let _deleteMode = false;
    let showModifyDropdown = $state(false);
    let _selectedForDelete: HTMLElement[] = [];
    
    $effect(() => { _markMode = markMode; });
    $effect(() => { _editMode = editMode; });
    $effect(() => { _deleteMode = deleteMode; });

    let markedElements = $state([]);
    let hoveredEl = $state(null);
    let pendingEl = $state(null);
    let editingEl = $state(null);
    let editType = $state("innerHTML");
    let editValue = $state("");
    let editError = $state(false);
    let labelValue = $state("");
    let showLabelPopup = $state(false);
    let showEditPopup = $state(false);
    let labelPopupPos = $state({ x: 0, y: 0 });
    let editPopupPos = $state({ x: 0, y: 0 });
    let selectedColor = $state('#ef4444');
    let addMode = $state(false);
    let _addMode = false;
    let showAddPopup = $state(false);
    let addPopupPos = $state({ x: 0, y: 0 });
    let addValue = $state('');
    let addPosition = $state('before');
    let addTargetEl = $state(null);

    let history = $state([]);
    let redoStack = $state([]);

    let showExportDropdown = $state(false);

    const STORAGE_KEY = `hm_marks_${location.hostname}${location.pathname}`;

    let toolbar: HTMLDivElement;
    let dragging = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;
    let toolbarLeft = $state("50%");
    let toolbarTop = $state("20px");
    let toolbarTransform = $state("translateX(-50%)");

    let undoDisabled = $derived(history.length === 0);
    let redoDisabled = $derived(redoStack.length === 0);
    let markCounts = $derived.by(() => {
        const counts = {};
        markedElements.forEach(({ color }) => {
            counts[color] = (counts[color] || 0) + 1;
        });
        return counts;
    });

    $effect(() => {
        try {
            console.log("Toolbar mounted");
            document.addEventListener("mousemove", onMouseMove);
            document.addEventListener("mouseup", onMouseUp);
            document.addEventListener("mouseover", onHover);
            document.addEventListener("mouseout", onHoverOut);
            document.addEventListener("click", onClick, true);
            document.addEventListener("keydown", onKeyDown);

            return () => {
                document.removeEventListener("mousemove", onMouseMove);
                document.removeEventListener("mouseup", onMouseUp);
                document.removeEventListener("mouseover", onHover);
                document.removeEventListener("mouseout", onHoverOut);
                document.removeEventListener("click", onClick, true);
                document.removeEventListener("keydown", onKeyDown);
            };
        } catch (err) {
            console.error("effect crashed:", err);
        }
    });

    restore();

    function onMouseMove(e) {
        if (!dragging) return;
        toolbarTransform = "none";
        toolbarLeft = `${e.clientX - dragOffsetX}px`;
        toolbarTop = `${e.clientY - dragOffsetY}px`;
    }

    function onMouseUp() {
        dragging = false;
    }

    function startDrag(e) {
        if (e.target.tagName === "BUTTON" || e.target.tagName === "INPUT")
            return;
        if (!toolbar) return;
        dragging = true;
        const rect = toolbar.getBoundingClientRect();
        dragOffsetX = e.clientX - rect.left;
        dragOffsetY = e.clientY - rect.top;
    }

    function onHover(e) {
        if (!_markMode && !_editMode && !_deleteMode && !_addMode) return;
        if (isUIElement(e.target)) return;
        if (hoveredEl) hoveredEl.classList.remove("hm-hover-outline");
        hoveredEl = e.target;
        hoveredEl.classList.add("hm-hover-outline");
    }

    function onHoverOut(e) {
        if (!_markMode && !_editMode && !_deleteMode && !_addMode) return;
        e.target.classList.remove("hm-hover-outline");
    }

    function onClick(e) {
        console.log('capture click on:', e.target.className, e.target.tagName);
        if (!e.target.closest('.hm-dropdown')) {
            showExportDropdown = false;
            if (!editMode && !addMode && !deleteMode) showModifyDropdown = false;
        }

        if (isUIElement(e.target)) return;
        if (!_markMode && !_editMode && !_deleteMode && !_addMode) return;
        e.preventDefault();
        e.stopPropagation();

        const el = e.target;
        el.classList.remove("hm-hover-outline");

        if (deleteMode) {
            const parent = el.parentNode;
            pushHistory({ type: 'delete', el, parent, nextSibling: el.nextSibling });
            el.remove();
            return;
        }

        if (editMode) {
            openEditPopup(el, e.clientX, e.clientY);
            return;
        }

        if (_addMode) {
            addTargetEl = el;
            addValue = '';
            addPosition = 'before';
            addPopupPos = {
                x: Math.min(e.clientX, window.innerWidth - 440),
                y: Math.min(e.clientY + 10, window.innerHeight - 300)
            };
            showAddPopup = true;
            setTimeout(() => document.getElementById('hm-add-textarea')?.focus(), 50);
            return;
        }

        if (el.classList.contains("hm-marked")) {
            const entry = markedElements.find((m) => m.el === el);
            el.classList.remove("hm-marked");
            removeBadge(entry);
            markedElements = markedElements.filter((m) => m.el !== el);
            pushHistory({ type: "unmark", el, label: entry?.label, color: entry?.color });
            persist();
            return;
        }

        pendingEl = el;
        labelValue = "";
        labelPopupPos = {
            x: Math.min(e.clientX, window.innerWidth - 320),
            y: Math.min(e.clientY + 10, window.innerHeight - 120),
        };
        showLabelPopup = true;
        setTimeout(
            () => document.getElementById("hm-label-input")?.focus(),
            50,
        );
    }

    function onKeyDown(e) {
        if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
        const isMac = navigator.platform.toUpperCase().includes("MAC");
        const ctrl = isMac ? e.metaKey : e.ctrlKey;
        if (!ctrl)
        { 
            switch (e.key.toLowerCase()) {
                case 'm': toggleMarkMode(); break;
                case 'e': toggleEditMode(); break;
                case 'a': toggleAddMode(); break;
                case 'd': toggleDeleteMode(); break;
                case 'Escape':
                    showLabelPopup = false;
                    showEditPopup = false;
                    showAddPopup = false;
                    break;
            }
            return;
        }

        if (e.key === "z" && !e.shiftKey) { e.preventDefault(); performUndo(); }
        if (e.key === "y" || (e.key === "z" && e.shiftKey)) { e.preventDefault(); performRedo(); }
    }

    function isUIElement(el) {
        const ids = ['html-marker-toolbar', 'hm-label-popup', 'hm-edit-popup', 'hm-add-popup'];
        return ids.some(id => document.getElementById(id)?.contains(el)) 
            || el.closest('.hm-badge') !== null
            || el.closest('[data-hm-copy]') !== null;
    }

    function toggleMarkMode() {
        if (editMode) toggleEditMode(false);
        markMode = !markMode;
        document.body.style.cursor = markMode ? "crosshair" : "";
    }

    function toggleAddMode(on = !addMode) {
        if (markMode) { markMode = false; _markMode = false; document.body.style.cursor = ''; }
        if (editMode) { editMode = false; _editMode = false; showEditPopup = false; }
        if (deleteMode) { deleteMode = false; _deleteMode = false; selectedForDelete.forEach(el => el.style.outline = ''); selectedForDelete = []; }
        addMode = on;
        _addMode = on;
        document.body.style.cursor = addMode ? 'copy' : '';
        if (!addMode) showAddPopup = false;
    }

    function toggleEditMode(on = !editMode) {
        if (markMode) {
            markMode = false;
            document.body.style.cursor = "";
        }
        editMode = on;
        document.body.style.cursor = editMode ? "cell" : "";
        if (!editMode && !addMode && !deleteMode) showModifyDropdown = false;
        if (!editMode) showEditPopup = false;
    }

    function toggleDeleteMode(on = !deleteMode) {
        if (markMode) { markMode = false; document.body.style.cursor = ''; }
        if (editMode) { editMode = false; showEditPopup = false; }
        if (!editMode && !addMode && !deleteMode) showModifyDropdown = false;
        deleteMode = on;
        document.body.style.cursor = deleteMode ? 'not-allowed' : '';
    }

    function confirmMark() {
        if (!pendingEl) return;
        const label = labelValue.trim() || 'Broken';
        applyMarkSilent(pendingEl, label, selectedColor);
        pushHistory({ type: 'mark', el: pendingEl, label, color: selectedColor });
        showLabelPopup = false;
        pendingEl = null;
    }

    function applyMarkSilent(el, label, color = '#ef4444') {
        el.classList.add('hm-marked');
        el.style.outline = `2px solid ${color}`;
        el.style.outlineOffset = '2px';

        const badgeRoot = document.createElement('span');
        badgeRoot.setAttribute('data-hm-badge-root', 'true');
        el.appendChild(badgeRoot);

        const instance = mount(Badge, {
            target: badgeRoot,
            props: { label, color, el, getSelector, getXPath }
        });

        markedElements = [...markedElements, { el, label, color, badgeRoot, instance }];
        persist();
    }

    function removeBadge(entry) {
        if (entry.instance) unmount(entry.instance);
        entry.badgeRoot?.remove();
    }
    
    function applyAdd() {
        if (!addTargetEl || !addValue.trim()) return;
        try {
            const temp = document.createElement('div');
            temp.innerHTML = addValue;
            const newEl = temp.firstElementChild;
            if (!newEl) return;

            if (addPosition === 'before') {
            addTargetEl.parentNode.insertBefore(newEl, addTargetEl);
            } else if (addPosition === 'after') {
            addTargetEl.parentNode.insertBefore(newEl, addTargetEl.nextSibling);
            } else if (addPosition === 'inside') {
            addTargetEl.appendChild(newEl);
            }

            pushHistory({ type: 'add', el: newEl, parent: newEl.parentNode, nextSibling: newEl.nextSibling });
            showAddPopup = false;
            addTargetEl = null;
        } catch (_) {}
    }

    function openEditPopup(el, x, y) {
        editingEl = el;
        editType = "innerHTML";
        editValue = el.innerHTML.trim();
        editError = false;
        editPopupPos = {
            x: Math.min(x, window.innerWidth - 440),
            y: Math.min(y + 10, window.innerHeight - 300),
        };
        showEditPopup = true;
        setTimeout(
            () => document.getElementById("hm-edit-textarea")?.focus(),
            50,
        );
    }

    function switchEditType(type) {
        if (!editingEl || editType === type) return;
        editType = type;
        editValue =
            type === "innerHTML"
                ? editingEl.innerHTML.trim()
                : editingEl.outerHTML.trim();
    }

    function applyEdit() {
        if (!editingEl) return;
        try {
            const before =
                editType === "innerHTML"
                    ? editingEl.innerHTML
                    : editingEl.outerHTML;
            if (editType === "innerHTML") {
                editingEl.innerHTML = editValue;
                pushHistory({
                    type: "edit",
                    el: editingEl,
                    editType: "innerHTML",
                    before,
                    after: editValue,
                });
            } else {
                const temp = document.createElement("div");
                temp.innerHTML = editValue;
                const newEl = temp.firstElementChild;
                if (newEl) {
                    editingEl.parentNode.replaceChild(newEl, editingEl);
                    pushHistory({
                        type: "edit",
                        el: newEl,
                        editType: "outerHTML",
                        before,
                        after: editValue,
                    });
                    editingEl = newEl;
                }
            }
            showEditPopup = false;
            editError = false;
        } catch (_) {
            editError = true;
        }
    }

    function pushHistory(entry) {
        history.push(entry);
        redoStack.length = 0;
    }

    function performUndo() {
        const entry = history.pop();
        if (!entry) return;
        redoStack.push(entry);
        if (entry.type === "mark") {
            entry.el.classList.remove("hm-marked");
            entry.el.style.outline = '';
            entry.el.style.outlineOffset = '';
            const badgeEntry = markedElements.find(m => m.el === entry.el);
            if (badgeEntry) removeBadge(badgeEntry);
            markedElements = markedElements.filter((m) => m.el !== entry.el);
            persist();
        } else if (entry.type === "unmark") {
            applyMarkSilent(entry.el, entry.label, entry.color);
        } else if (entry.type === 'delete') {
            if (entry.nextSibling) {
                entry.parent.insertBefore(entry.el, entry.nextSibling);
            } else {
                entry.parent.appendChild(entry.el);
            } 
        } else if (entry.type === "edit") {
            if (entry.editType === "innerHTML") {
                entry.el.innerHTML = entry.before;
            } else {
                const temp = document.createElement("div");
                temp.innerHTML = entry.before;
                const restored = temp.firstElementChild;
                if (restored)
                    entry.el.parentNode.replaceChild(restored, entry.el);
            }
        } else if (entry.type === 'add') {
            entry.el.remove();
        } else if (entry.type === 'clear-all') {
            entry.snapshot.forEach(({ el, label, color }) => {
                applyMarkSilent(el, label, color);
            });
        }
    }

    function performRedo() {
        const entry = redoStack.pop();
        if (!entry) return;
        history.push(entry);
        if (entry.type === "mark") {
            applyMarkSilent(entry.el, entry.label);
        } else if (entry.type === "unmark") {
            entry.el.classList.remove("hm-marked");
            entry.el.style.outline = '';
            entry.el.style.outlineOffset = '';
            const badgeEntry = markedElements.find(m => m.el === entry.el);
            if (badgeEntry) removeBadge(badgeEntry);
            markedElements = markedElements.filter((m) => m.el !== entry.el);
            persist();
        } else if (entry.type === "edit") {
            if (entry.editType === "innerHTML") {
                entry.el.innerHTML = entry.after;
            } else {
                const temp = document.createElement("div");
                temp.innerHTML = entry.after;
                const newEl = temp.firstElementChild;
                if (newEl) entry.el.parentNode.replaceChild(newEl, entry.el);
            }
        } else if (entry.type === 'delete') {
            entry.el.remove();
        } else if (entry.type === 'add') {
            if (entry.nextSibling) entry.parent.insertBefore(entry.el, entry.nextSibling);
            else entry.parent.appendChild(entry.el);
        } else if (entry.type === 'clear-all') {
            entry.snapshot.forEach(({ el }) => {
                el.classList.remove('hm-marked');
                el.style.outline = '';
                el.style.outlineOffset = '';
                el.querySelector('.hm-badge')?.remove();
            });
            markedElements = markedElements.filter(m => !entry.snapshot.find(s => s.el === m.el));
            persist();
        }
    }

    function persist() {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(
                markedElements.map(({ el, label, color }) => ({
                    selector: getSelector(el),
                    label,
                    color,
                })),
            ),
        );
    }

    function restore() {
        try {
            const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
            if (Array.isArray(parsed)) {
                parsed.forEach(({ selector, label, color }) => {
                    if (typeof selector !== 'string' || typeof label !== 'string') return;
                    const el = document.querySelector(selector);
                    if (el) applyMarkSilent(el, label, color || '#ef4444');
                });
            }
        } catch (_) {}
    }

    function getSelector(el) {
        if (el.id) return `#${el.id}`;
        const path = [];
        let current = el;
        while (current && current.nodeType === Node.ELEMENT_NODE) {
            let selector = current.nodeName.toLowerCase();
            if (current.id) {
                selector += `#${current.id}`;
                path.unshift(selector);
                break;
            }
            let sib = current;
            let nth = 1;
            while ((sib = sib.previousElementSibling)) {
                if (sib.nodeName === current.nodeName) nth++;
            }
            if (nth > 1) selector += `:nth-of-type(${nth})`;
            path.unshift(selector);
            current = current.parentNode;
        }
        return path.join(" > ");
    }

    function getXPath(el) {
        if (el.id) return `//*[@id="${el.id}"]`;
        const parts = [];
        let current = el;
        while (current && current.nodeType === Node.ELEMENT_NODE) {
            let index = 1;
            let sib = current.previousElementSibling;
            while (sib) {
                if (sib.nodeName === current.nodeName) index++;
                sib = sib.previousElementSibling;
            }
            parts.unshift(`${current.nodeName.toLowerCase()}[${index}]`);
            current = current.parentNode;
        }
        return '/' + parts.join('/');
    }

    function getTestIdSelector(el) {
        const testId = el.getAttribute('data-testid') || el.getAttribute('data-cy') || el.getAttribute('data-qa');
        if (testId) return `[data-testid="${testId}"]`;
        return null;
    }

    function clearAll() {
        if (markedElements.length === 0) return;
        
        const snapshot = markedElements.map(({ el, label, color }) => ({ el, label, color }));
        pushHistory({ type: 'clear-all', snapshot });
        
        markedElements.forEach((badgeEntry) => {
            badgeEntry.el.classList.remove('hm-marked');
            badgeEntry.el.style.outline = '';
            badgeEntry.el.style.outlineOffset = '';
            removeBadge(badgeEntry);
        });

        markedElements = [];
        persist();
    }

    function closeExtension() {
        markMode = false;
        editMode = false;
        addMode = false;
        deleteMode = false;
        _markMode = false;
        _editMode = false;
        _addMode = false;
        _deleteMode = false;

        showLabelPopup = false;
        showEditPopup = false;
        showAddPopup = false;
        showExportDropdown = false;

        clearAll();
        if (hoveredEl) hoveredEl.classList.remove("hm-hover-outline");
        document.body.style.cursor = "";

        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);
        document.removeEventListener("mouseover", onHover);
        document.removeEventListener("mouseout", onHoverOut);
        document.removeEventListener("click", onClick, true);
        document.removeEventListener("keydown", onKeyDown);

        document.getElementById("html-marker-toolbar")?.remove();
    }

    function exportHTML() {
        const injected = markedElements.map(({ el, label }, i) => {
            const comment = document.createComment(` ❌ [${i + 1}]: ${label} `);
            el.parentNode.insertBefore(comment, el);
            return comment;
        });
        const html = "<!DOCTYPE html>\n" + document.documentElement.outerHTML;
        injected.forEach((c) => c.parentNode.removeChild(c));
        download("marked-page.html", html, "text/html");
    }

    function exportJSON() {
        const data = markedElements.map(({ el, label }, i) => ({
            index: i + 1,
            label,
            selector: getSelector(el),
            tagName: el.tagName.toLowerCase(),
            innerHTML: el.innerHTML.slice(0, 200),
        }));
        download(
            "marked-page.json",
            JSON.stringify(data, null, 2),
            "application/json",
        );
    }

    function download(filename, content, type) {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([content], { type }));
        a.download = filename;
        a.click();
    }

    function onLabelKeydown(e) {
        if (e.key === "Enter") confirmMark();
        if (e.key === "Escape") showLabelPopup = false;
    }

    function onEditKeydown(e) {
        if (e.key === "Escape") showEditPopup = false;
        if (e.key === "Tab") {
            e.preventDefault();
            const ta = e.target;
            const s = ta.selectionStart;
            editValue =
                editValue.substring(0, s) + "  " + editValue.substring(s);
            setTimeout(() => {
                ta.selectionStart = ta.selectionEnd = s + 2;
            }, 0);
        }
    }
</script>

<div
    id="html-marker-toolbar"
    role="toolbar"
    tabindex="0"
    bind:this={toolbar}
    onmousedown={startDrag}
    style="left:{toolbarLeft}; top:{toolbarTop}; transform:{toolbarTransform}"
>
    <span class="hm-label">Mark That HTML!</span>

    <button class:active={markMode} onclick={toggleMarkMode}>
        {#if markMode}
            <span class="icon"><IconXRegular /></span>
            Stop Marking
        {:else}
          <span class="icon"><IconPencilRegular /></span>
          Mark
        {/if}
    </button>

    <div class="hm-dropdown">
        <button 
            class:active={editMode || addMode || deleteMode}
            onclick={() => showModifyDropdown = !showModifyDropdown}
        >
            <span class="icon"><IconCodeRegular /></span>
            Modify
        </button>
        {#if showModifyDropdown}
            <div class="hm-dropdown-menu">
                <button class:active={editMode} onclick={() => toggleEditMode()}>
                    <span class="icon">
                        {#if editMode}<IconXRegular />{:else}<IconFileHtmlRegular />{/if}
                    </span>
                    {editMode ? 'Stop Editing' : 'Edit'}
                </button>
                <button class:active={addMode} onclick={() => toggleAddMode()}>
                    <span class="icon">
                        {#if addMode}<IconXRegular />{:else}<IconPlusRegular />{/if}
                    </span>
                    {addMode ? 'Stop Adding' : 'Add'}
                </button>
                <button class:active={deleteMode} onclick={() => toggleDeleteMode()}>
                    <span class="icon">
                        {#if deleteMode}<IconXRegular />{:else}<IconTrashRegular />{/if}
                    </span>
                    {deleteMode ? 'Stop Deleting' : 'Delete'}
                </button>
            </div>
        {/if}
    </div>

    <button
        onclick={performUndo}
        disabled={undoDisabled}
        style="opacity:{undoDisabled ? 0.4 : 1}">
        <IconArrowsCounterClockwiseRegular />
    </button>

    <button
        onclick={performRedo}
        disabled={redoDisabled}
        style="opacity:{redoDisabled ? 0.4 : 1}">
        <IconArrowsClockwiseRegular />    
    </button>

    <button onclick={clearAll}><span><IconEraserRegular /></span>Clear All</button>
    <div class="hm-dropdown">
        <button onclick={() => showExportDropdown = !showExportDropdown}>
          <span class="icon"><IconExportRegular /></span>
          Export
        </button>
        {#if showExportDropdown}
          <div class="hm-dropdown-menu">
            <button onclick={() => { exportHTML(); showExportDropdown = false; }}>
              <span class="icon"><IconBracketsAngleRegular /></span>
              HTML
            </button>
            <button onclick={() => { exportJSON(); showExportDropdown = false; }}>
              <span class="icon"><IconBracketsCurlyRegular /></span>
              JSON
            </button>
          </div>
        {/if}
    </div>

    <span class="hm-count">
        {#if markedElements.length === 0}
            0 marked
        {:else}
            {#each Object.entries(markCounts) as [color, count]}
                <span class="hm-count-pip" style="background:{color}" title={colorLabels[color] || 'Custom'}>
                    {count}
                </span>
            {/each}
        {/if}
    </span>
    <button class="hm-close" onclick={closeExtension}>✕</button>
</div>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
{#if showLabelPopup}
  <div id="hm-label-popup" style="left:{labelPopupPos.x}px; top:{labelPopupPos.y}px" onmousedown={(e) => e.stopPropagation()} onclick={(e) => e.stopPropagation()}>
    <p class="hm-popup-title">What's wrong here?</p>
    <input
      id="hm-label-input"
      type="text"
      placeholder="e.g. missing alt tag, unclosed div..."
      bind:value={labelValue}
      onkeydown={onLabelKeydown}
    />

    <p class="hm-popup-title" style="margin-top:8px;">Color</p>
    <div class="hm-color-row">
        {#each [
            { color: '#ef4444', label: 'Error' },
            { color: '#f59e0b', label: 'Warning' },
            { color: '#3b82f6', label: 'Note' },
            { color: '#a78bfa', label: 'Question' },
            { color: '#22c55e', label: 'Fixed' },
        ] as preset}
            <button
                class="hm-color-swatch"
                title={preset.label}
                style="background:{preset.color}; outline: {selectedColor === preset.color ? '2px solid white' : 'none'}"
                onclick={() => selectedColor = preset.color}
            ></button>
      {/each}
      <input
        type="color"
        class="hm-color-picker"
        bind:value={selectedColor}
        title="Custom color"
      />
    </div>

    <div class="hm-popup-actions">
      <button onclick={confirmMark}>Mark it</button>
      <button onclick={() => showLabelPopup = false}>Cancel</button>
    </div>
  </div>
{/if}

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
{#if showEditPopup}
    <div
        id="hm-edit-popup"
        style="left:{editPopupPos.x}px; top:{editPopupPos.y}px"
        onmousedown={(e) => e.stopPropagation()}
        onclick={(e) => e.stopPropagation()}
    >
        <div class="hm-edit-header">
            <span class="hm-popup-title">
                {editError
                    ? "⚠ Invalid HTML"
                    : `Edit <${editingEl?.tagName.toLowerCase()}>${editType === "outerHTML" ? " (full)" : ""}`}
            </span>
            <div class="hm-edit-toggle">
                <button
                    class:active={editType === "innerHTML"}
                    onclick={() => switchEditType("innerHTML")}
                    >innerHTML</button
                >
                <button
                    class:active={editType === "outerHTML"}
                    onclick={() => switchEditType("outerHTML")}
                    >outerHTML</button
                >
            </div>
        </div>
        <textarea
            id="hm-edit-textarea"
            spellcheck="false"
            bind:value={editValue}
            onkeydown={onEditKeydown}
        ></textarea>
        <div class="hm-popup-actions">
            <button onclick={applyEdit}>Apply</button>
            <button onclick={() => (showEditPopup = false)}>Cancel</button>
        </div>
    </div>
{/if}

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
{#if showAddPopup}
  <div
    id="hm-add-popup"
    style="left:{addPopupPos.x}px; top:{addPopupPos.y}px"
    onmousedown={(e) => e.stopPropagation()}
    onclick={(e) => e.stopPropagation()}
  >
    <div class="hm-edit-header">
      <span class="hm-popup-title">Add HTML</span>
      <div class="hm-edit-toggle">
        <button class:active={addPosition === 'before'} onclick={() => addPosition = 'before'}>Before</button>
        <button class:active={addPosition === 'after'} onclick={() => addPosition = 'after'}>After</button>
        <button class:active={addPosition === 'inside'} onclick={() => addPosition = 'inside'}>Inside</button>
      </div>
    </div>
    <textarea
      id="hm-add-textarea"
      spellcheck="false"
      placeholder="<div>Your HTML here</div>"
      bind:value={addValue}
      onkeydown={(e) => {
        if (e.key === 'Escape') showAddPopup = false;
        if (e.key === 'Tab') {
            e.preventDefault();
            const ta = e.target as HTMLTextAreaElement;
            const s = ta.selectionStart;
            addValue = addValue.substring(0, s) + '  ' + addValue.substring(s);
            setTimeout(() => { ta.selectionStart = ta.selectionEnd = s + 2; }, 0);
        }
    }}
    ></textarea>
    <div class="hm-popup-actions">
      <button onclick={applyAdd}>Add it</button>
      <button onclick={() => showAddPopup = false}>Cancel</button>
    </div>
  </div>
{/if}