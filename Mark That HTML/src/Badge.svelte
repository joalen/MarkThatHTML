<script lang="ts">
    import IconBracketsAngleRegular from "phosphor-icons-svelte/IconBracketsAngleRegular.svelte";
    import IconBracketsCurlyRegular from "phosphor-icons-svelte/IconBracketsCurlyRegular.svelte";
    import IconTreeStructureRegular from "phosphor-icons-svelte/IconTreeStructureRegular.svelte";
    import IconCheckRegular from "phosphor-icons-svelte/IconCheckRegular.svelte";
    import IconCopySimpleRegular from "phosphor-icons-svelte/IconCopySimpleRegular.svelte";
    import IconFlaskRegular from "phosphor-icons-svelte/IconFlaskRegular.svelte";
    import IconPaperPlaneTiltRegular from "phosphor-icons-svelte/IconPaperPlaneTiltRegular.svelte";
    import IconChatRegular from "phosphor-icons-svelte/IconChatRegular.svelte";
    import IconTrashRegular from "phosphor-icons-svelte/IconTrashRegular.svelte";
    import { untrack } from 'svelte';

    let { label, color, el, getSelector, getXPath, initialComments = [] as Comment[], onCommentsChange, initialOffset = { x: 0, y: 0 } as { x: number, y: number }, onOffsetChange } = $props();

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
    
    // manuevering the badge to anywhere for our annotation
    let dragOffset = $state(untrack(() => ({ x: initialOffset.x, y: initialOffset.y })));
    let dragging = $state(false);
    let startMouse = { x: 0, y: 0 };
    let startOffset = { x: 0, y: 0 };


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

    let showComments = $state(false);
    let newComment = $state('');

    type Comment = { id: number; text: string; time: string; };
    let comments = $state<Comment[]>(untrack(() => initialComments));

    function addComment() {
        if (!newComment.trim()) return;
        comments.push({
            id: Date.now(),
            text: newComment.trim(),
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });
        newComment = '';
        onCommentsChange(comments);
    }

    function deleteComment(id: number) {
        const idx = comments.findIndex(c => c.id === id);
        if (idx !== -1) comments.splice(idx, 1);
        onCommentsChange(comments);
    }

    function onCommentKeydown(e: KeyboardEvent) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            addComment();
        }
    }

    function onBadgeMousedown(e: MouseEvent) {
        e.stopPropagation();
        e.preventDefault();
        dragging = true;
        startMouse = { x: e.clientX, y: e.clientY };
        startOffset = { ...dragOffset };

        const onMove = (e: MouseEvent) => {
            if (!dragging) return;
            dragOffset = {
            x: startOffset.x + (e.clientX - startMouse.x),
            y: startOffset.y + (e.clientY - startMouse.y),
            };
        };
        const onUp = () => {
            dragging = false;
            onOffsetChange?.(dragOffset);
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
    }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<span
  class="hm-badge"
  style="background:{color}; transform: translate({dragOffset.x}px, {dragOffset.y}px); cursor: {dragging ? 'grabbing' : 'grab'}"
  onmousedown={onBadgeMousedown}
  onclick={(e) => e.stopPropagation()}
>
    <span class="hm-badge-label">{label}</span>

    <!-- comment toggle -->
    <button
        class="hm-badge-icon-btn"
        class:hm-badge-active={showComments}
        title="Comments"
        onclick={(e) => { e.stopPropagation(); showComments = !showComments; showDropdown = false; }}
    >
        <IconChatRegular />
        {#if comments.length > 0}
            <span class="hm-comment-count">{comments.length}</span>
        {/if}
    </button>

    <!-- copy dropdown -->
    <div class="hm-badge-copy-wrap">
        <button
            class="hm-badge-icon-btn"
            title="Copy selector"
            onclick={(e) => { e.stopPropagation(); showDropdown = !showDropdown; showComments = false; }}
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
                {#if testIdSelector}
                    <button onclick={(e) => { e.stopPropagation(); copy('testid', testIdSelector); }}>
                        <IconFlaskRegular /> Test ID
                    </button>
                {/if}
                <button onclick={(e) => { e.stopPropagation(); copy('js', getJSPath()); }}>
                    <IconBracketsCurlyRegular /> JS (first)
                </button>
                <button onclick={(e) => { e.stopPropagation(); copy('jsall', getJSPath()); }}>
                    <IconBracketsCurlyRegular /> JS (all)
                </button>
            </div>
        {/if}
    </div>

    <!-- comment thread panel -->
    {#if showComments}
        <div class="hm-comment-panel" onclick={(e) => e.stopPropagation()}>
            <div class="hm-comment-list">
                {#if comments.length === 0}
                    <p class="hm-comment-empty">No comments yet</p>
                {:else}
                    {#each comments as comment}
                        <div class="hm-comment-item">
                            <div class="hm-comment-meta">
                                <span class="hm-comment-time">{comment.time}</span>
                                <button
                                    class="hm-comment-delete"
                                    onclick={(e) => { e.stopPropagation(); deleteComment(comment.id); }}
                                >
                                    <IconTrashRegular />
                                </button>
                            </div>
                            <p class="hm-comment-text">{comment.text}</p>
                        </div>
                    {/each}
                {/if}
            </div>
            <div class="hm-comment-input-row">
                <textarea
                    class="hm-comment-input"
                    placeholder="Add a comment..."
                    bind:value={newComment}
                    onkeydown={onCommentKeydown}
                    rows={2}
                ></textarea>
                <button class="hm-comment-submit" onclick={(e) => { e.stopPropagation(); addComment(); }}>
                    <IconPaperPlaneTiltRegular />
                </button>
            </div>
        </div>
    {/if}
</span>