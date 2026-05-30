<script>
  import { onDestroy, onMount } from 'svelte';
  import { sendReaction, subscribeReactions } from '$lib/responses.js';

  export let sessionId;
  export let participantId;
  export let mode = 'participant'; // 'presenter' | 'participant'

  const EMOJIS = ['👍', '❤️', '😂', '🤔', '🎉', '🔥'];
  let flying = [];
  let nextId = 0;
  let unsub;

  onMount(() => {
    unsub = subscribeReactions(sessionId, incoming => {
      incoming.forEach(r => spawnFlyer(r.emoji));
    });
  });

  onDestroy(() => unsub?.());

  function spawnFlyer(emoji) {
    const id = nextId++;
    const x = 10 + Math.random() * 80; // % from left
    flying = [...flying, { id, emoji, x }];
    setTimeout(() => { flying = flying.filter(f => f.id !== id); }, 2500);
  }

  async function react(emoji) {
    await sendReaction(sessionId, emoji, participantId);
  }
</script>

<div class="relative">
  <!-- Flying reactions -->
  {#each flying as f (f.id)}
    <div
      class="pointer-events-none fixed bottom-20 text-2xl select-none animate-reaction-fly"
      style="left: {f.x}%;"
    >
      {f.emoji}
    </div>
  {/each}

  {#if mode === 'participant'}
    <div class="flex items-center gap-1.5 justify-center flex-wrap">
      {#each EMOJIS as emoji}
        <button
          class="text-xl p-2 rounded-xl hover:bg-sol-base2 transition-all duration-100 active:scale-125"
          on:click={() => react(emoji)}
          title="React with {emoji}"
        >
          {emoji}
        </button>
      {/each}
    </div>
  {/if}
</div>

<style>
  @keyframes reactionFly {
    0%   { transform: translateY(0) scale(1); opacity: 1; }
    70%  { transform: translateY(-120px) scale(1.3); opacity: 0.8; }
    100% { transform: translateY(-200px) scale(0.6); opacity: 0; }
  }
  :global(.animate-reaction-fly) {
    animation: reactionFly 2.4s ease-out forwards;
  }
</style>
