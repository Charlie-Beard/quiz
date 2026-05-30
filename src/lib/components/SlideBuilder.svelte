<script>
  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher();

  export let slides = [];

  let editingIndex = null;
  let draft = null;

  const SLIDE_TYPES = [
    { value: 'multiple-choice', label: 'Multiple Choice', icon: '📊', desc: 'Vote on options, live bar chart' },
    { value: 'word-cloud',      label: 'Word Cloud',      icon: '☁️',  desc: 'Words appear in real-time' },
    { value: 'quiz',            label: 'Quiz',            icon: '⚡',  desc: 'Timed question with scoring' },
    { value: 'qa',              label: 'Q&A',             icon: '💬',  desc: 'Audience submits and upvotes questions' },
  ];

  function startNew(type) {
    draft = {
      type,
      question: '',
      options: type === 'multiple-choice' || type === 'quiz' ? ['', ''] : [],
      correct: '',
      timeLimit: 30,
      isOpen: false,
      anonymous: false, // P7
    };
    editingIndex = null;
  }

  function editSlide(i) {
    draft = { ...slides[i], options: [...(slides[i].options || [])] };
    editingIndex = i;
  }

  function removeOption(i) {
    if (draft.options.length <= 2) return;
    draft.options = draft.options.filter((_, idx) => idx !== i);
  }

  function addOption() {
    if (draft.options.length >= 6) return;
    draft.options = [...draft.options, ''];
  }

  function save() {
    if (!draft.question.trim()) return;
    const slide = {
      ...draft,
      options: draft.options?.filter(o => o.trim()) || [],
    };
    if (editingIndex !== null) {
      const updated = [...slides];
      updated[editingIndex] = slide;
      dispatch('update', updated);
    } else {
      dispatch('update', [...slides, slide]);
    }
    draft = null;
    editingIndex = null;
  }

  function remove(i) {
    dispatch('update', slides.filter((_, idx) => idx !== i));
  }

  function cancel() {
    draft = null;
    editingIndex = null;
  }

  $: typeLabel = type => SLIDE_TYPES.find(t => t.value === type)?.label || type;
  $: typeIcon  = type => SLIDE_TYPES.find(t => t.value === type)?.icon || '📋';
</script>

<div class="space-y-3">
  <!-- Existing slides -->
  {#if slides.length > 0}
    <div class="space-y-2">
      {#each slides as slide, i}
        <div class="flex items-center gap-3 p-3 bg-white rounded-xl border border-sol-base2 hover:shadow-card transition-shadow">
          <span class="text-lg">{typeIcon(slide.type)}</span>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium text-sol-base02 truncate">{slide.question || '(no question)'}</p>
            <p class="text-xs text-sol-base1">{typeLabel(slide.type)}</p>
          </div>
          <div class="flex gap-1.5 flex-shrink-0">
            <button class="btn-ghost p-1.5 rounded-lg" title="Edit" on:click={() => editSlide(i)}>
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125" />
              </svg>
            </button>
            <button class="btn-ghost p-1.5 rounded-lg text-sol-red/70 hover:text-sol-red hover:bg-sol-red/10" title="Delete" on:click={() => remove(i)}>
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
              </svg>
            </button>
          </div>
        </div>
      {/each}
    </div>
  {:else}
    <div class="text-center py-6 text-sol-base1 text-sm">Add your first slide below</div>
  {/if}

  <!-- Draft editor -->
  {#if draft}
    <div class="bg-sol-base2/40 rounded-2xl p-4 border border-sol-base1/30 space-y-3 animate-slide-up">
      <div class="flex items-center justify-between">
        <span class="text-sm font-medium text-sol-base02">
          {typeIcon(draft.type)} {typeLabel(draft.type)}
        </span>
        <button class="btn-ghost p-1.5 rounded-lg text-sol-base1" on:click={cancel}>
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div>
        <label for="slide-question" class="block text-xs text-sol-base1 mb-1">Question</label>
        <input id="slide-question" class="input" type="text" placeholder="Enter your question…" bind:value={draft.question} />
      </div>

      {#if draft.type === 'multiple-choice' || draft.type === 'quiz'}
        <div>
          <p class="text-xs text-sol-base1 mb-1">Options</p>
          <div class="space-y-2">
            {#each draft.options as opt, i}
              <div class="flex gap-2 items-center">
                {#if draft.type === 'quiz'}
                  <input
                    type="radio"
                    name="correct"
                    class="accent-sol-green flex-shrink-0"
                    checked={draft.correct === opt}
                    on:change={() => (draft.correct = opt)}
                    title="Mark as correct answer"
                  />
                {/if}
                <input class="input flex-1" type="text" placeholder="Option {String.fromCharCode(65+i)}"
                  bind:value={draft.options[i]} />
                <button class="btn-ghost p-1.5 text-sol-red/60 hover:text-sol-red hover:bg-sol-red/10 rounded-lg"
                  disabled={draft.options.length <= 2} on:click={() => removeOption(i)}>
                  <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            {/each}
          </div>
          <button class="btn-ghost text-xs mt-2 gap-1" disabled={draft.options.length >= 6} on:click={addOption}>
            + Add option
          </button>
          {#if draft.type === 'quiz'}
            <p class="text-xs text-sol-base1 mt-1">Select the radio button next to the correct answer</p>
          {/if}
        </div>

        <!-- P7: anonymous mode for multiple choice -->
        {#if draft.type === 'multiple-choice'}
          <div class="flex items-center gap-2">
            <input type="checkbox" id="anon-mode" bind:checked={draft.anonymous} class="accent-sol-amber" />
            <label for="anon-mode" class="text-xs" style="color: var(--text)">
              Anonymous mode — hide results until closed
            </label>
          </div>
        {/if}

        {#if draft.type === 'quiz'}
          <div>
            <label for="time-limit" class="block text-xs text-sol-base1 mb-1">Time limit</label>
            <select id="time-limit" class="input" bind:value={draft.timeLimit}>
              <option value={10}>10 seconds</option>
              <option value={20}>20 seconds</option>
              <option value={30}>30 seconds</option>
              <option value={60}>60 seconds</option>
            </select>
          </div>
        {/if}
      {/if}

      <div class="flex gap-2 justify-end pt-1">
        <button class="btn-secondary" on:click={cancel}>Cancel</button>
        <button class="btn-primary" disabled={!draft.question.trim()} on:click={save}>
          {editingIndex !== null ? 'Update slide' : 'Add slide'}
        </button>
      </div>
    </div>
  {:else}
    <!-- Add slide type picker -->
    <div>
      <p class="text-xs text-sol-base1 mb-2">Add slide</p>
      <div class="grid grid-cols-2 gap-2">
        {#each SLIDE_TYPES as t}
          <button
            class="flex items-start gap-2 p-3 rounded-xl border border-sol-base2 bg-white hover:shadow-card hover:border-sol-blue/30 transition-all text-left active:scale-[0.98]"
            on:click={() => startNew(t.value)}
          >
            <span class="text-lg">{t.icon}</span>
            <div>
              <div class="text-xs font-medium text-sol-base02">{t.label}</div>
              <div class="text-xs text-sol-base1 leading-tight mt-0.5">{t.desc}</div>
            </div>
          </button>
        {/each}
      </div>
    </div>
  {/if}
</div>
