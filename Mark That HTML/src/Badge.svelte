<script lang="ts">
    import IconBracketsAngleRegular from "phosphor-icons-svelte/IconBracketsAngleRegular.svelte";
    import IconBracketsCurlyRegular from "phosphor-icons-svelte/IconBracketsCurlyRegular.svelte";
    import IconTreeStructureRegular from "phosphor-icons-svelte/IconTreeStructureRegular.svelte";
    import IconCheckRegular from "phosphor-icons-svelte/IconCheckRegular.svelte";
    import IconCopySimpleRegular from "phosphor-icons-svelte/IconCopySimpleRegular.svelte";
    import IconFlaskRegular from "phosphor-icons-svelte/IconFlaskRegular.svelte";

    let { label, color, el, getSelector, getXPath } = $props();

    let showDropdown = $state(false);
    let copied = $state<string | null>(null);
    let testIdSelector = $derived.by(() => {
        const testId = el.getAttribute('data-testid') || 
                       el.getAttribute('data-cy') || 
                       el.getAttribute('data-qa');
        if (!testId) return null;
        const attr = el.hasAttribute('data-testid') ? 'data-testid' : 
                     el.hasAttribute('data-cy') ? 'data-cy' : 'data-qa';
        return `[${attr}="${testId}"]`;
    });

    function copy(type: string, text: string) {
        navigator.clipboard.writeText(text).then(() => {
            copied = type;
            setTimeout(() => { copied = null; }, 1500);
        });
        showDropdown = false;
    }

    function getJSPath() {
        return `document.querySelector('${getSelector(el)}')`;
    }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<span class="hm-badge" style="background:{color}" onclick={(e) => e.stopPropagation()}>
    <span class="hm-badge-label">{label}</span>
    <div class="hm-badge-copy-wrap">
        <button 
            class="hm-badge-copy-btn" 
            onclick={(e) => { e.stopPropagation(); showDropdown = !showDropdown; }}
            title="Copy selector"
        >
            {#if copied}
                <IconCheckRegular />
            {:else}
                <IconCopySimpleRegular />
            {/if}
        </button>
        {#if showDropdown}
            <div class="hm-badge-menu">
                <button onclick={(e) => { e.stopPropagation(); copy('css', getSelector(el)); }}>
                    <IconBracketsAngleRegular /> CSS
                </button>
                <button onclick={(e) => { e.stopPropagation(); copy('xpath', getXPath(el)); }}>
                    <IconTreeStructureRegular /> XPath
                </button>
                <button onclick={(e) => { e.stopPropagation(); copy('js', getJSPath()); }}>
                    <IconBracketsCurlyRegular /> JS (first)
                </button>
                <button onclick={(e) => { e.stopPropagation(); copy('jsall', `document.querySelectorAll('${getSelector(el)}')`); }}>
                    <IconBracketsCurlyRegular /> JS (all)
                </button>
                {#if testIdSelector}
                    <button onclick={(e) => { e.stopPropagation(); copy('testid', testIdSelector); }}>
                        <IconFlaskRegular /> Test ID
                    </button>
                {/if}
            </div>
        {/if}
    </div>
</span>