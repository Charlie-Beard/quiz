<script>
  export let participants = [];
  export let myParticipantId = null;
  export let title = 'Leaderboard';
  // P8: team mode aggregation
  export let teamMode = false;

  $: displayItems = teamMode ? aggregateTeams() : sorted;

  function aggregateTeams() {
    const teams = {};
    participants.forEach(p => {
      const key = p.teamName || p.displayName || 'Anonymous';
      if (!teams[key]) teams[key] = { displayName: key, score: 0, id: key };
      teams[key].score += p.score || 0;
    });
    return Object.values(teams).sort((a, b) => b.score - a.score).slice(0, 10);
  }

  $: sorted = [...participants]
    .filter(p => p.score > 0 || participants.some(x => x.score > 0))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  const medals = ['🥇', '🥈', '🥉'];
  const podiumColors = ['bg-sol-amber/20 border-sol-amber/40', 'bg-sol-base1/15 border-sol-base1/30', 'bg-sol-coral/10 border-sol-coral/20'];
</script>

<div class="animate-fade-in">
  <h3 class="text-lg font-semibold text-sol-base02 mb-4 text-center">{title}</h3>

  {#if teamMode}
    <p class="text-xs text-center text-sol-blue mb-3">Team scores</p>
  {/if}
  {#if (teamMode ? displayItems : sorted).length === 0}
    <div class="text-center py-8 text-sm" style="color: var(--text)">No scores yet</div>
  {:else}
    <div class="space-y-2">
      {#each (teamMode ? displayItems : sorted) as p, i (p.id)}
        <div class="flex items-center gap-3 px-4 py-3 rounded-xl border transition-all duration-300 animate-slide-up
          {p.id === myParticipantId ? 'bg-sol-blue/10 border-sol-blue/40 ring-1 ring-sol-blue/30' :
           i < 3 ? podiumColors[i] : 'bg-sol-base2/50 border-sol-base2'}"
             style="animation-delay: {i * 40}ms">
          <span class="text-xl w-8 text-center flex-shrink-0">
            {i < 3 ? medals[i] : `#${i + 1}`}
          </span>
          <span class="flex-1 font-medium text-sol-base02 truncate">
            {p.displayName || 'Anonymous'}
            {#if p.id === myParticipantId}<span class="text-xs text-sol-blue ml-1">(you)</span>{/if}
          </span>
          <span class="font-mono font-bold text-sol-base02 text-sm">{p.score.toLocaleString()}</span>
        </div>
      {/each}
    </div>
  {/if}
</div>
