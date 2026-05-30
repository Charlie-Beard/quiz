<script>
  import { createEventDispatcher, onMount } from 'svelte';
  import { getTemplates, saveTemplate, deleteTemplate } from '$lib/templates.js';
  const dispatch = createEventDispatcher();

  export let currentSlides = [];

  let templates = [];
  let saving = false;
  let saveName = '';
  let showSave = false;

  onMount(() => { templates = getTemplates(); });

  function doSave() {
    if (!saveName.trim() || !currentSlides.length) return;
    saveTemplate(saveName.trim(), currentSlides);
    templates = getTemplates();
    saveName = '';
    showSave = false;
  }

  function load(t) {
    dispatch('load', t.slides);
  }

  function remove(name) {
    deleteTemplate(name);
    templates = getTemplates();
  }
</script>

<div class="space-y-3">
  <div class="flex items-center justify-between">
    <h3 class="text-sm font-semibold" style="color: var(--heading)">Templates</h3>
    {#if currentSlides.length > 0}
      <button class="btn-ghost text-xs gap-1" on:click={() => (showSave = !showSave)}>
        + Save current
      </button>
    {/if}
  </div>

  {#if showSave}
    <div class="flex gap-2 animate-slide-up">
      <input class="input flex-1 text-xs py-2" type="text" placeholder="Template name…" bind:value={saveName}
        on:keydown={e => e.key === 'Enter' && doSave()} />
      <button class="btn-blue px-3 text-xs" disabled={!saveName.trim()} on:click={doSave}>Save</button>
    </div>
  {/if}

  {#if templates.length === 0}
    <p class="text-xs" style="color: var(--text)">No saved templates yet</p>
  {:else}
    <div class="space-y-1.5">
      {#each templates as t}
        <div class="flex items-center gap-2 p-2.5 rounded-lg border border-[var(--border)]/30" style="background: var(--surface)">
          <div class="flex-1 min-w-0">
            <p class="text-xs font-medium truncate" style="color: var(--heading)">{t.name}</p>
            <p class="text-xs" style="color: var(--text)">{t.slides.length} slides</p>
          </div>
          <button class="btn-blue text-xs px-2.5 py-1 rounded-lg" on:click={() => load(t)}>Load</button>
          <button class="btn-ghost text-xs p-1.5 rounded-lg text-sol-red/60 hover:text-sol-red" on:click={() => remove(t.name)}>
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      {/each}
    </div>
  {/if}
</div>
