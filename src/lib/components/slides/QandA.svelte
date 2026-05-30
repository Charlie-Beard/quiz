<script>
  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher();

  export let questions = [];
  export let mode = 'participant';
  export let isOpen = false;
  export let participantId = null;
  export let slide;

  let inputVal = '';
  let submitting = false;
  let submitError = '';

  $: sorted = [...questions].sort((a, b) => b.upvotes - a.upvotes);

  async function submit() {
    const text = inputVal.trim();
    if (!text || !isOpen || submitting) return;
    submitting = true;
    submitError = '';
    try {
      dispatch('submitQuestion', text);
      inputVal = '';
    } catch (e) {
      submitError = e.message;
      setTimeout(() => (submitError = ''), 5000);
    } finally {
      submitting = false;
    }
  }

  function upvote(q) {
    if (!participantId || q.upvoters?.[participantId] || q.authorId === participantId) return;
    dispatch('upvote', q.id);
  }
</script>

<div class="space-y-4">
  <h2 class="text-xl font-semibold text-sol-base02 leading-snug">{slide?.question || 'Questions & Answers'}</h2>

  {#if mode === 'participant' || mode === 'presenter'}
    {#if mode === 'participant'}
      <div class="flex gap-2">
        <input
          class="input flex-1"
          type="text"
          placeholder={isOpen ? 'Ask a question…' : 'Waiting for presenter to open Q&A…'}
          maxlength="200"
          bind:value={inputVal}
          disabled={!isOpen || submitting}
          on:keydown={e => e.key === 'Enter' && submit()}
        />
        <button class="btn-blue px-4 flex-shrink-0" disabled={!isOpen || !inputVal.trim() || submitting} on:click={submit}>
          Ask
        </button>
      </div>
      {#if submitError}
        <p class="text-xs text-sol-amber mt-1">{submitError}</p>
      {/if}
    {/if}

    <div class="space-y-2 max-h-96 overflow-y-auto pr-1">
      {#if sorted.length === 0}
        <div class="text-center py-8 text-sol-base1 text-sm">
          {isOpen ? 'No questions yet — be the first!' : 'No questions submitted'}
        </div>
      {:else}
        {#each sorted as q (q.id)}
          {@const alreadyVoted = q.upvoters?.[participantId]}
          {@const isOwn = q.authorId === participantId}
          <div class="flex items-start gap-3 p-3 rounded-xl bg-white border border-sol-base2 animate-slide-up hover:shadow-card transition-shadow">
            <div class="flex-1 min-w-0">
              <p class="text-sm text-sol-base02 leading-relaxed">{q.text}</p>
            </div>
            <button
              class="flex-shrink-0 flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-lg transition-all duration-150
                {alreadyVoted || isOwn || mode === 'presenter'
                  ? 'text-sol-blue bg-sol-blue/10 cursor-default'
                  : 'text-sol-base1 hover:text-sol-blue hover:bg-sol-blue/10 cursor-pointer active:scale-95'}"
              on:click={() => upvote(q)}
              disabled={alreadyVoted || isOwn || mode === 'presenter'}
              title={isOwn ? "Can't upvote your own question" : alreadyVoted ? 'Already upvoted' : 'Upvote'}
            >
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" d="m4.5 15.75 7.5-7.5 7.5 7.5" />
              </svg>
              <span class="text-xs font-mono font-bold">{q.upvotes}</span>
            </button>
          </div>
        {/each}
      {/if}
    </div>

    {#if mode === 'presenter'}
      <p class="text-xs text-sol-base1">{questions.length} question{questions.length !== 1 ? 's' : ''} submitted</p>
    {/if}
  {/if}
</div>
