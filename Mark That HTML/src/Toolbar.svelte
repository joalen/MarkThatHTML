<script lang="ts">
    // phosphor icons...I know there's a lot to import because of Phosphor having only a community support to Svelte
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
    import IconUploadSimpleRegular from "phosphor-icons-svelte/IconUploadSimpleRegular.svelte";
    import IconListRegular from "phosphor-icons-svelte/IconListRegular.svelte";
    import IconImageRegular from "phosphor-icons-svelte/IconImageRegular.svelte";
    import IconPanoramaRegular from "phosphor-icons-svelte/IconPanoramaRegular.svelte";
    import IconLinkRegular from "phosphor-icons-svelte/IconLinkRegular.svelte";
    import IconCopyRegular from "phosphor-icons-svelte/IconCopyRegular.svelte";
    
    import { markedElements, history, redoStack } from './lib/state.svelte';
    import { modes, toggleMarkMode, toggleEditMode, toggleAddMode, toggleDeleteMode, toggleCopyMode, resetModes } from './lib/modes.svelte';
    import { applyMarkSilent, unmarkElement, clearAll, restore } from './lib/marks';
    import { pushHistory, performUndo, performRedo } from './lib/history';
    import { exportHTML, exportJSON, importJSON, exportScreenshot, exportFullPageScreenshot, restoreFromHash, exportToHash } from './lib/export';
    import MarkListPanel from './MarkListPanel.svelte';
    import { getSelector } from "./lib/selectors";

    const colorLabels: Record<string, string> = {
        '#ef4444': 'Errors',
        '#f59e0b': 'Warnings',
        '#3b82f6': 'Notes',
        '#a78bfa': 'Questions',
        '#22c55e': 'Fixed',
    };

    // UI-only state (stays in Toolbar)
    let showModifyDropdown = $state(false);
    let showExportDropdown = $state(false);
    let showLabelPopup = $state(false);
    let showEditPopup = $state(false);
    let showAddPopup = $state(false);
    let showMarkList = $state(false);
    let labelPopupPos = $state({ x: 0, y: 0 });
    let editPopupPos = $state({ x: 0, y: 0 });
    let addPopupPos = $state({ x: 0, y: 0 });
    let selectedColor = $state('#ef4444');
    let labelValue = $state('');
    let editValue = $state('');
    let editType = $state<'innerHTML' | 'outerHTML'>('innerHTML');
    let editError = $state(false);
    let addValue = $state('');
    let addPosition = $state<'before' | 'after' | 'inside'>('before');

    let hoveredEl = $state<HTMLElement | null>(null);
    let pendingEl = $state<HTMLElement | null>(null);
    let editingEl = $state<HTMLElement | null>(null);
    let addTargetEl = $state<HTMLElement | null>(null);

    let toolbar: HTMLDivElement;
    let dragging = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;
    let toolbarLeft = $state('50%');
    let toolbarTop = $state('20px');
    let toolbarTransform = $state('translateX(-50%)');

    let undoDisabled = $derived(history.length === 0);
    let redoDisabled = $derived(redoStack.length === 0);
    let markCounts = $derived.by(() => {
        const counts: Record<string, number> = {};
        markedElements.forEach(({ color }) => {
            counts[color] = (counts[color] || 0) + 1;
        });
        return counts;
    });

    let showCopied = $state(false);

    function handleShareURL() {
        exportToHash();
        showCopied = true;
        setTimeout(() => showCopied = false, 2000);
        showExportDropdown = false;
    }

    $effect(() => {
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
        document.addEventListener('mouseover', onHover);
        document.addEventListener('mouseout', onHoverOut);
        document.addEventListener('click', onClick, true);
        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            document.removeEventListener('mouseover', onHover);
            document.removeEventListener('mouseout', onHoverOut);
            document.removeEventListener('click', onClick, true);
            document.removeEventListener('keydown', onKeyDown);
        };
    });

    restore(); // localstorage (client)
    restoreFromHash(); // shareable URL from another person

    function onMouseMove(e: MouseEvent) {
        if (!dragging) return;
        toolbarTransform = 'none';
        toolbarLeft = `${e.clientX - dragOffsetX}px`;
        toolbarTop = `${e.clientY - dragOffsetY}px`;
    }

    function onMouseUp() { dragging = false; }

    function startDrag(e: MouseEvent) {
        const target = e.target as HTMLElement;
        if (target.tagName === 'BUTTON' || target.tagName === 'INPUT') return;
        if (!toolbar) return;
        dragging = true;
        const rect = toolbar.getBoundingClientRect();
        dragOffsetX = e.clientX - rect.left;
        dragOffsetY = e.clientY - rect.top;
    }

    function onHover(e: MouseEvent) {
        const target = e.target as HTMLElement;
        if (!modes.mark && !modes.edit && !modes.delete && !modes.add && !modes.copy) return;
        if (isUIElement(target)) return;
        if (hoveredEl) hoveredEl.classList.remove('hm-hover-outline');
        hoveredEl = target;
        hoveredEl.classList.add('hm-hover-outline');
    }

    function onHoverOut(e: MouseEvent) {
        if (!modes.mark && !modes.edit && !modes.delete && !modes.add && !modes.copy) return;
        (e.target as HTMLElement).classList.remove('hm-hover-outline');
    }

    function onClick(e: MouseEvent) {
        const target = e.target as HTMLElement;

        if (!target.closest('.hm-dropdown')) {
            showExportDropdown = false;
            if (!modes.edit && !modes.add && !modes.delete) showModifyDropdown = false;
        }

        if (isUIElement(target)) return;
        if (!modes.mark && !modes.edit && !modes.delete && !modes.add && !modes.copy) return;
        e.preventDefault();
        e.stopPropagation();

        const el = target;
        el.classList.remove('hm-hover-outline');

        if (modes.copy) {
            navigator.clipboard.writeText(el.outerHTML.replace(/></g, '>\n<'));

            showCopied = true;
            setTimeout(() => showCopied = false, 2000);

            return;
        }

        if (modes.delete) {
            pushHistory({ type: 'delete', el, parent: el.parentNode as HTMLElement, nextSibling: el.nextSibling as HTMLElement });
            el.remove();
            return;
        }

        if (modes.edit) {
            openEditPopup(el, e.clientX, e.clientY);
            return;
        }

        if (modes.add) {
            addTargetEl = el;
            addValue = '';
            addPosition = 'before';
            addPopupPos = clampedPos(e.clientX, e.clientY, 440, 300);
            showAddPopup = true;
            setTimeout(() => document.getElementById('hm-add-textarea')?.focus(), 50);
            return;
        }

        if (el.classList.contains('hm-marked')) {
            const entry = markedElements.find(m => m.el === el);
            unmarkElement(el);
            pushHistory({ type: 'unmark', el, label: entry?.label, color: entry?.color });
            return;
        }

        pendingEl = el;
        labelValue = '';
        labelPopupPos = clampedPos(e.clientX, e.clientY);
        showLabelPopup = true;
        setTimeout(() => document.getElementById('hm-label-input')?.focus(), 50);
    }

    function onKeyDown(e: KeyboardEvent) {
        const active = document.activeElement as HTMLElement;
        if (['INPUT', 'TEXTAREA'].includes(active?.tagName)) return;
        const isMac = navigator.platform.toUpperCase().includes('MAC');
        const ctrl = isMac ? e.metaKey : e.ctrlKey;

        if (!ctrl) {
            switch (e.key.toLowerCase()) {
                case 'm': toggleMarkMode(); break;
                case 'e': toggleEditMode(); break;
                case 'a': toggleAddMode(); break;
                case 'd': toggleDeleteMode(); break;
                case 'c': toggleCopyMode(); break;
                case 'escape':
                    showLabelPopup = false;
                    showEditPopup = false;
                    showAddPopup = false;
                    break;
            }
            return;
        }

        if (e.key === 'z' && !e.shiftKey) { e.preventDefault(); performUndo(); }
        if (e.key === 'y' || (e.key === 'z' && e.shiftKey)) { e.preventDefault(); performRedo(); }
    }


    function isUIElement(el: HTMLElement) {
        const ids = ['html-marker-toolbar', 'hm-label-popup', 'hm-edit-popup', 'hm-add-popup'];
        return ids.some(id => document.getElementById(id)?.contains(el))
            || el.closest('[data-hm-badge-root]') !== null
            || el.closest('.hm-badge') !== null;
    }

    function clampedPos(x: number, y: number, width = 320, height = 120) {
        return {
            x: Math.min(x, window.innerWidth - width),
            y: Math.min(y + 10, window.innerHeight - height)
        };
    }

    function confirmMark() {
        if (!pendingEl) return;
        const label = labelValue.trim() || 'Broken';
        applyMarkSilent(pendingEl, label, selectedColor);
        pushHistory({ type: 'mark', el: pendingEl, label, color: selectedColor });
        showLabelPopup = false;
        pendingEl = null;
    }

    function openEditPopup(el: HTMLElement, x: number, y: number) {
        editingEl = el;
        editType = 'innerHTML';
        editValue = el.innerHTML.trim();
        editError = false;
        editPopupPos = clampedPos(x, y, 440, 300);
        showEditPopup = true;
        setTimeout(() => document.getElementById('hm-edit-textarea')?.focus(), 50);
    }

    function switchEditType(type: 'innerHTML' | 'outerHTML') {
        if (!editingEl || editType === type) return;
        editType = type;
        editValue = type === 'innerHTML' ? editingEl.innerHTML.trim() : editingEl.outerHTML.trim();
    }

    function applyEdit() {
        if (!editingEl) return;
        try {
            const before = editType === 'innerHTML' ? editingEl.innerHTML : editingEl.outerHTML;
            if (editType === 'innerHTML') {
                editingEl.innerHTML = editValue;
                pushHistory({ type: 'edit', el: editingEl, editType: 'innerHTML', before, after: editValue });
            } else {
                const temp = document.createElement('div');
                temp.innerHTML = editValue;
                const newEl = temp.firstElementChild as HTMLElement;
                if (newEl) {
                    const originalSelector = getSelector(editingEl);
                    editingEl.parentNode?.replaceChild(newEl, editingEl);
                    pushHistory({ type: 'edit', el: newEl, editType: 'outerHTML', before, after: editValue, originalSelector});
                    editingEl = newEl;
                }
            }
            showEditPopup = false;
            editError = false;
        } catch (_) {
            editError = true;
        }
    }

    function applyAdd() {
        if (!addTargetEl || !addValue.trim()) return;
        try {
            const temp = document.createElement('div');
            temp.innerHTML = addValue;
            const newEl = temp.firstElementChild as HTMLElement;
            if (!newEl) return;
            if (addPosition === 'before') addTargetEl.parentNode?.insertBefore(newEl, addTargetEl);
            else if (addPosition === 'after') addTargetEl.parentNode?.insertBefore(newEl, addTargetEl.nextSibling);
            else if (addPosition === 'inside') addTargetEl.appendChild(newEl);
            pushHistory({ type: 'add', el: newEl, parent: newEl.parentNode as HTMLElement, nextSibling: newEl.nextSibling as HTMLElement });
            showAddPopup = false;
            addTargetEl = null;
        } catch (_) {}
    }

    function closeExtension() {
        resetModes();
        showLabelPopup = false;
        showEditPopup = false;
        showAddPopup = false;
        showExportDropdown = false;
        showModifyDropdown = false;
        clearAll();
        if (hoveredEl) hoveredEl.classList.remove('hm-hover-outline');

        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        document.removeEventListener('mouseover', onHover);
        document.removeEventListener('mouseout', onHoverOut);
        document.removeEventListener('click', onClick, true);
        document.removeEventListener('keydown', onKeyDown);

        document.getElementById('html-marker-toolbar')?.remove();
        document.getElementById('hm-label-popup')?.remove();
        document.getElementById('hm-edit-popup')?.remove();
        document.getElementById('hm-add-popup')?.remove();
    }

    function onLabelKeydown(e: KeyboardEvent) {
        if (e.key === 'Enter') confirmMark();
        if (e.key === 'Escape') showLabelPopup = false;
    }

    function onEditKeydown(e: KeyboardEvent) {
        if (e.key === 'Escape') showEditPopup = false;
        if (e.key === 'Tab') {
            e.preventDefault();
            const ta = e.target as HTMLTextAreaElement;
            const s = ta.selectionStart;
            editValue = editValue.substring(0, s) + '  ' + editValue.substring(s);
            setTimeout(() => { ta.selectionStart = ta.selectionEnd = s + 2; }, 0);
        }
    }
</script>

<input
    id="hm-import-input"
    type="file"
    accept=".json"
    style="display:none"
    onchange={importJSON}
/>

<div
    id="html-marker-toolbar"
    role="toolbar"
    tabindex="0"
    bind:this={toolbar}
    onmousedown={startDrag}
    style="left:{toolbarLeft}; top:{toolbarTop}; transform:{toolbarTransform}"
>
    <span class="hm-label">Mark That HTML!</span>

    <button class:active={modes.mark} onclick={toggleMarkMode}>
        {#if modes.mark}
            <span class="icon"><IconXRegular /></span>
            Stop Marking
        {:else}
          <span class="icon"><IconPencilRegular /></span>
          Mark
        {/if}
    </button>

    <div class="hm-dropdown">
        <button 
            class:active={modes.edit || modes.add || modes.delete}
            onclick={() => showModifyDropdown = !showModifyDropdown}
        >
            <span class="icon"><IconCodeRegular /></span>
            Modify
        </button>
        {#if showModifyDropdown}
            <div class="hm-dropdown-menu">
                <button class:active={modes.copy} onclick={toggleCopyMode}>
                    <span class="icon">
                        {#if modes.copy}
                            <IconXRegular />
                        {:else}
                            <IconCopyRegular />
                        {/if}
                    </span>
                    {modes.copy ? "Stop Copying" : "Copy"}
                </button>
                <button class:active={modes.edit} onclick={() => toggleEditMode()}>
                    <span class="icon">
                        {#if modes.edit}<IconXRegular />{:else}<IconFileHtmlRegular />{/if}
                    </span>
                    {modes.edit ? 'Stop Editing' : 'Edit'}
                </button>
                <button class:active={modes.add } onclick={() => toggleAddMode()}>
                    <span class="icon">
                        {#if modes.add }<IconXRegular />{:else}<IconPlusRegular />{/if}
                    </span>
                    {modes.add  ? 'Stop Adding' : 'Add'}
                </button>
                <button class:active={modes.delete} onclick={() => toggleDeleteMode()}>
                    <span class="icon">
                        {#if modes.delete}<IconXRegular />{:else}<IconTrashRegular />{/if}
                    </span>
                    {modes.delete ? 'Stop Deleting' : 'Delete'}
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
    <button onclick={() => showMarkList = !showMarkList}>
        <span class="icon"><IconListRegular /></span>
        Marks
    </button>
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
            <button onclick={() => { document.getElementById('hm-import-input')?.click(); showExportDropdown = false; }}>
                <span class="icon"><IconUploadSimpleRegular /></span>
                Import JSON
            </button>
            <button onclick={() => { exportScreenshot(); showExportDropdown = false; }}>
                <span class="icon"><IconImageRegular /></span>
                Screenshot (Viewport)
              </button>
              <button onclick={() => { exportFullPageScreenshot(); showExportDropdown = false; }}>
                <span class="icon"><IconPanoramaRegular /></span>
                Screenshot (Full Page)
            </button>
            <button onclick={handleShareURL}>
                <span class="icon"><IconLinkRegular /></span>
                Copy Share URL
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

{#if showMarkList}
    <MarkListPanel onclose={() => showMarkList = false} />
{/if}

{#if showCopied}
  <div id="hm-toast">🔗 Copied!</div>
{/if}