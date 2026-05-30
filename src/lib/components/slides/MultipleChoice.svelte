<script>
  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher();

  export let slide;
  export let responses = [];
  export let mode = 'participant'; // 'presenter' | 'participant'
  export let isOpen = false;
  export let myResponse = null;
  // P7: when true, participants see no results until slide is closed
  export let anonymousMode = false;

  const COLORS = ['bg-sol-blue', 'bg-sol-cyan', 'bg-sol-green', 'bg-sol-coral', 'bg-sol-violet', 'bg-sol-amber'];
  const BARS   = ['bg-sol-blue', 'bg-sol-cyan', 'bg-sol-green', 'bg-sol-coral', 'bg-sol-violet', 'bg-sol-amber'];
  const ACTIVE = ['bg-sol-blue/10 border-sol-blue/40 text-sol-blue',
                  'bg-sol-cyan/10 border-sol-cyan/40 text-sol-cyan',
                  'bg-sol-green/10 border-sol-green/40 text-sol-green',
                  'bg-sol-coral/10 border-sol-coral/40 text-sol-coral',
                  'bg-sol-violet/10 border-sol-violet/40 text-sol-violet',
                  'bg-sol-amber/10 border-sol-amber/40 text-sol-amber'];

  $: total = responses.length;
  $: counts = (slide.options || []).map(opt => ({
    label: opt,
    count: responses.filter(r => r.value === opt).length,
  }));
  $: maxCount = Math.max(1, ...counts.map(c => c.count));

  // P7: show results to participant only when slide is closed OR anonymousMode is off
  $: showResults = mode === 'presenter' || (!anonymousMode) || !isOpen;

  function select(opt) {
    if (!isOpen || myResponse) return;
    dispatch('respond', opt);
  }
</script>

<div class="space-y-3">
  <h2 class="text-xl font-semibold leading-snug mb-5" style="color: var(--heading)">{slide.question}</h2>

  {#if mode === 'participant' && anonymousMode && isOpen && !myResponse}
    <p class="text-xs text-sol-amber text-center mb-2">Results hidden until presenter closes this poll</p>
  {/if}

  {#if mode === 'participant'}
    {#if myResponse}
      <div class="text-sm text-center mb-3" style="color: var(--text)">
        Your answer: <strong style="color: var(--heading)">{myResponse.value}</strong>
      </div>
    {/if}
    <div class="space-y-2.5">
      {#each (slide.options || []) as opt, i}
        {@const selected = myResponse?.value === opt}
        <button
          class="w-full text-left px-5 py-3.5 rounded-xl border-2 font-medium text-sm transition-all duration-150
            {selected ? ACTIVE[i % ACTIVE.length] :
             myResponse ? 'border-[var(--border)]/20 opacity-50 cursor-default' :
             isOpen ? 'border-[var(--border)]/40 hover:border-sol-blue/50 hover:bg-sol-blue/5 cursor-pointer active:scale-[0.98]' :
             'border-[var(--border)]/20 opacity-50 cursor-default'}"
          style="{!selected ? 'background: var(--surface); color: var(--heading)' : ''}"
          on:click={() => select(opt)}
          disabled={!isOpen || !!myResponse}
        >
          <span class="flex items-center gap-3">
            <span class="w-6 h-6 rounded-full {COLORS[i % COLORS.length]} text-white text-xs flex items-center justify-center font-mono flex-shrink-0">
              {String.fromCharCode(65 + i)}
            </span>
            {opt}
            {#if selected}
              <svg class="w-4 h-4 ml-auto flex-shrink-0 text-current" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" />
              </svg>
            {/if}
          </span>
        </button>
      {/each}
    </div>
    {#if !isOpen && !myResponse}
      <p class="text-xs text-center pt-2" style="color: var(--text)">Waiting for the presenter to open this question…</p>
    {/if}
  {/if}

  <!-- Results bar chart -->
  {#if showResults && (mode === 'presenter' || myResponse)}
    <div class="space-y-2.5 {mode === 'participant' && myResponse ? 'mt-4 pt-4 border-t border-[var(--border)]/30' : ''}">
      {#if mode === 'presenter'}
        <div class="flex items-center justify-between text-xs mb-1" style="color: var(--text)">
          <span>{total} response{total !== 1 ? 's' : ''}</span>
          {#if slide.anonymous}<span class="badge-amber">Anonymous mode</span>{/if}
        </div>
      {/if}
      {#each counts as c, i}
        {@const p = total > 0 ? Math.round(c.count / total * 100) : 0}
        <div class="space-y-1">
          <div class="flex items-center justify-between text-sm">
            <span class="flex items-center gap-2 font-medium" style="color: var(--heading)">
              <span class="w-5 h-5 rounded-full {COLORS[i % COLORS.length]} text-white text-xs flex items-center justify-center font-mono">{String.fromCharCode(65 + i)}</span>
              {c.label}
            </span>
            <span class="font-mono text-xs" style="color: var(--text)">{p}% · {c.count}</span>
          </div>
          <div class="h-2.5 rounded-full overflow-hidden" style="background: var(--surface)">
            <div class="h-full {BARS[i % BARS.length]} rounded-full transition-all duration-500 ease-out" style="width: {p}%"></div>
          </div>
        </div>
      {/each}
    </div>
  {:else if mode === 'participant' && myResponse && anonymousMode && isOpen}
    <div class="mt-4 pt-4 border-t border-[var(--border)]/30 text-sm text-center" style="color: var(--text)">
      Results will appear when the presenter closes this poll
    </div>
  {/if}
</div>
