<script lang="ts">
    import IconArrowSquareOutRegular from "phosphor-icons-svelte/IconArrowSquareOutRegular.svelte";
    import IconTrashRegular from "phosphor-icons-svelte/IconTrashRegular.svelte";
    import IconXRegular from "phosphor-icons-svelte/IconXRegular.svelte";
    import { markedElements } from './lib/state.svelte';
    import { unmarkElement } from './lib/marks';

    let { onclose } = $props();

    function scrollTo(el: HTMLElement) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        // flash the outline to draw attention
        const original = el.style.outline;
        el.style.outline = '4px solid white';
        setTimeout(() => el.style.outline = original, 800);
    }
</script>

<div id="hm-mark-list-panel">
    <div class="hm-panel-header">
        <span class="hm-panel-title">Marks ({markedElements.length})</span>
        <button onclick={onclose}><IconXRegular size={14} /></button>
    </div>

    {#if markedElements.length === 0}
        <p class="hm-panel-empty">No marks yet.</p>
    {:else}
        <ul class="hm-panel-list">
            {#each markedElements as entry, i}
                <li class="hm-panel-item">
                    <span class="hm-panel-dot" style="background:{entry.color}"></span>
                    <div class="hm-panel-info">
                        <span class="hm-panel-label">{entry.label}</span>
                        <span class="hm-panel-tag">&lt;{entry.el.tagName.toLowerCase()}&gt;</span>
                    </div>
                    <div class="hm-panel-actions">
                        <button title="Scroll to" onclick={() => scrollTo(entry.el)}>
                            <IconArrowSquareOutRegular size={13} />
                        </button>
                        <button title="Remove" onclick={() => unmarkElement(entry.el)}>
                            <IconTrashRegular size={13} />
                        </button>
                    </div>
                </li>
            {/each}
        </ul>
    {/if}
</div>