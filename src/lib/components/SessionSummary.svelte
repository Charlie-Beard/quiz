<script>
  import { exportSessionCSV } from '$lib/responses.js';

  export let session;
  export let participants = [];
  export let allResponses = [];

  $: topSlide = (() => {
    const counts = (session?.slides || []).map((_, i) =>
      allResponses.filter(r => r.slideIndex === i).length
    );
    const max = Math.max(0, ...counts);
    const idx = counts.indexOf(max);
    return idx >= 0 ? { slide: session.slides[idx], index: idx, count: max } : null;
  })();

  $: totalResponses = allResponses.length;
  $: avgResponsesPerSlide = session?.slides?.length
    ? Math.round(totalResponses / session.slides.length)
    : 0;

  $: topScorer = [...participants].sort((a, b) => b.score - a.score)[0];

  async function download() {
    await exportSessionCSV(session.sessionId, session.slides);
  }
</script>

<div class="space-y-5 animate-fade-in">
  <div class="text-center">
    <div class="text-4xl mb-2">🏁</div>
    <h2 class="text-xl font-semibold mb-1" style="color: var(--heading)">Session complete</h2>
    <p class="text-sm" style="color: var(--text)">Code: <span class="font-mono font-bold text-sol-coral">{session?.code}</span></p>
  </div>

  <!-- Stats grid -->
  <div class="grid grid-cols-2 gap-3">
    {#each [
      { label: 'Participants', value: participants.length, icon: '👥' },
      { label: 'Slides', value: session?.slides?.length || 0, icon: '📋' },
      { label: 'Total responses', value: totalResponses, icon: '✍️' },
      { label: 'Avg per slide', value: avgResponsesPerSlide, icon: '📊' },
    ] as stat}
      <div class="rounded-xl p-4 text-center border border-[var(--border)]/30" style="background: var(--surface)">
        <div class="text-2xl mb-1">{stat.icon}</div>
        <div class="text-2xl font-bold font-mono text-sol-coral">{stat.value}</div>
        <div class="text-xs mt-0.5" style="color: var(--text)">{stat.label}</div>
      </div>
    {/each}
  </div>

  {#if topSlide}
    <div class="rounded-xl p-4 border border-sol-blue/20 bg-sol-blue/5">
      <p class="text-xs font-medium text-sol-blue mb-1">Most engaged slide</p>
      <p class="text-sm font-medium" style="color: var(--heading)">{topSlide.slide.question}</p>
      <p class="text-xs mt-0.5 text-sol-blue">{topSlide.count} responses</p>
    </div>
  {/if}

  {#if topScorer && topScorer.score > 0}
    <div class="rounded-xl p-4 border border-sol-amber/30 bg-sol-amber/5">
      <p class="text-xs font-medium text-sol-amber mb-1">Top scorer 🥇</p>
      <p class="text-sm font-medium" style="color: var(--heading)">{topScorer.displayName || 'Anonymous'}</p>
      <p class="text-xs mt-0.5 text-sol-amber">{topScorer.score.toLocaleString()} points</p>
    </div>
  {/if}

  <button class="btn-secondary w-full gap-2 justify-center" on:click={download}>
    <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
      <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
    Export results as CSV
  </button>

  <p class="text-xs text-center" style="color: var(--text)">Session data auto-deletes in 24 hours</p>
</div>
