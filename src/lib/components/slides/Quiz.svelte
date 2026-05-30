<script>
  import { createEventDispatcher, onMount, onDestroy } from 'svelte';
  import { calcQuizPoints } from '$lib/responses.js';
  const dispatch = createEventDispatcher();

  export let slide;
  export let responses = [];
  export let mode = 'participant'; // 'presenter' | 'participant'
  export let isOpen = false;
  export let myResponse = null;
  export let openedAt = null; // millis timestamp when slide opened

  const COLORS = ['bg-sol-blue', 'bg-sol-cyan', 'bg-sol-green', 'bg-sol-coral'];
  const BORDER  = ['border-sol-blue/40 bg-sol-blue/10 text-sol-blue',
                   'border-sol-cyan/40 bg-sol-cyan/10 text-sol-cyan',
                   'border-sol-green/40 bg-sol-green/10 text-sol-green',
                   'border-sol-coral/40 bg-sol-coral/10 text-sol-coral'];

  const timeLimit = (slide.timeLimit || 30) * 1000;

  let timeLeft = slide.timeLimit || 30;
  let elapsed = 0;
  let timer;
  // D7: score flash state
  let scoreFlash = null;
  // D6: reveal state
  let revealing = false;

  $: total = responses.length;
  $: counts = (slide.options || []).map(opt => ({
    label: opt,
    count: responses.filter(r => r.value === opt).length,
    correct: opt === slide.correct,
  }));
  $: maxCount = Math.max(1, ...counts.map(c => c.count));

  onMount(startTimer);
  onDestroy(() => clearInterval(timer));

  function startTimer() {
    clearInterval(timer);
    if (!isOpen || myResponse) return;
    const start = openedAt ?? Date.now();
    timer = setInterval(() => {
      elapsed = Date.now() - start;
      timeLeft = Math.max(0, Math.ceil((timeLimit - elapsed) / 1000));
      if (timeLeft <= 0) clearInterval(timer);
    }, 100);
  }

  $: if (isOpen && !myResponse) startTimer();
  $: if (!isOpen || myResponse) {
    clearInterval(timer);
    // D6: trigger reveal animation when slide closes
    if (mode === 'presenter' && !isOpen && myResponse === null && responses.length > 0) {
      revealing = true;
      setTimeout(() => (revealing = false), 600);
    }
  }

  $: pct = Math.max(0, Math.min(100, ((slide.timeLimit || 30) - timeLeft) / (slide.timeLimit || 30) * 100));
  $: timerColor = timeLeft > 10 ? 'bg-sol-green' : timeLeft > 5 ? 'bg-sol-amber' : 'bg-sol-red';

  function select(opt) {
    if (!isOpen || myResponse) return;
    const ms = Date.now() - (openedAt ?? Date.now());
    const correct = opt === slide.correct;
    const points = calcQuizPoints(ms, timeLimit, correct);
    // D7: trigger score flash
    if (correct && points > 0) {
      scoreFlash = `+${points}`;
      setTimeout(() => (scoreFlash = null), 1200);
    }
    dispatch('respond', { value: opt, timeMs: ms, points });
  }
</script>

<div class="space-y-4 relative">
  <h2 class="text-xl font-semibold leading-snug" style="color: var(--heading)">{slide.question}</h2>

  <!-- D7: Score flash overlay -->
  {#if scoreFlash}
    <div class="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
      <span class="text-4xl font-bold text-sol-green animate-score-fly select-none">{scoreFlash}</span>
    </div>
  {/if}

  <!-- Timer -->
  {#if isOpen && (mode === 'participant' ? !myResponse : true)}
    <div class="space-y-1">
      <div class="flex justify-between text-xs" style="color: var(--text)">
        <span>Time remaining</span>
        <span class="font-mono font-bold {timeLeft <= 5 ? 'text-sol-red' : timeLeft <= 10 ? 'text-sol-amber' : 'text-sol-green'}">{timeLeft}s</span>
      </div>
      <div class="h-2 rounded-full overflow-hidden" style="background: var(--surface)">
        <div class="h-full {timerColor} rounded-full transition-all duration-100" style="width: {100 - pct}%"></div>
      </div>
    </div>
  {/if}

  {#if mode === 'participant'}
    {#if myResponse}
      {@const correct = myResponse.value === slide.correct}
      <!-- D6: reveal with animation -->
      <div class="rounded-2xl p-4 text-center border {correct ? 'bg-sol-green/10 border-sol-green/30 animate-correct-flash' : 'bg-sol-red/10 border-sol-red/30'} animate-pop">
        <div class="text-2xl mb-1">{correct ? '✓' : '✗'}</div>
        <div class="font-semibold {correct ? 'text-sol-green' : 'text-sol-red'}">
          {correct ? 'Correct!' : 'Wrong answer'}
        </div>
        <div class="text-xs mt-1" style="color: var(--text)">Correct: <strong style="color: var(--heading)">{slide.correct}</strong></div>
      </div>

      <!-- Options with correct highlighted -->
      <div class="space-y-2">
        {#each (slide.options || []) as opt, i}
          {@const isCorrect = opt === slide.correct}
          {@const mine = myResponse.value === opt}
          <div class="px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all duration-300
            {isCorrect ? 'bg-sol-green/10 border-sol-green/40 text-sol-green' :
             mine ? 'bg-sol-red/10 border-sol-red/40 text-sol-red' :
             'border-[var(--border)]/30'}"
            style="{!isCorrect && !mine ? 'color: var(--text)' : ''}">
            <span class="flex items-center gap-3">
              <span class="w-6 h-6 rounded-full {COLORS[i % COLORS.length]} text-white text-xs flex items-center justify-center font-mono flex-shrink-0">
                {String.fromCharCode(65 + i)}
              </span>
              {opt}
              {#if isCorrect}
                <svg class="w-4 h-4 ml-auto flex-shrink-0 text-sol-green" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                </svg>
              {/if}
            </span>
          </div>
        {/each}
      </div>
    {:else}
      {#if !isOpen}
        <p class="text-xs text-center" style="color: var(--text)">Waiting for presenter…</p>
      {/if}
      <div class="space-y-2.5">
        {#each (slide.options || []) as opt, i}
          <button
            class="w-full text-left px-5 py-3.5 rounded-xl border-2 font-medium text-sm transition-all duration-150
              {isOpen ? 'border-[var(--border)]/40 hover:border-sol-blue/50 hover:bg-sol-blue/5 cursor-pointer active:scale-[0.98]'
               : 'border-[var(--border)]/20 cursor-default opacity-50'}"
            style="background: var(--surface); color: var(--heading)"
            on:click={() => select(opt)}
            disabled={!isOpen}
          >
            <span class="flex items-center gap-3">
              <span class="w-6 h-6 rounded-full {COLORS[i % COLORS.length]} text-white text-xs flex items-center justify-center font-mono flex-shrink-0">
                {String.fromCharCode(65 + i)}
              </span>
              {opt}
            </span>
          </button>
        {/each}
      </div>
    {/if}
  {/if}

  {#if mode === 'presenter'}
    <div class="space-y-2.5">
      <div class="flex items-center justify-between text-xs mb-1" style="color: var(--text)">
        <span>{total} answer{total !== 1 ? 's' : ''}</span>
        <span class="badge-green">Correct: {slide.correct}</span>
      </div>
      {#each counts as c, i}
        {@const p = total > 0 ? Math.round(c.count / total * 100) : 0}
        <div class="space-y-1">
          <div class="flex items-center justify-between text-sm">
            <span class="flex items-center gap-2 font-medium {c.correct ? 'text-sol-green' : ''}" style="{!c.correct ? 'color: var(--heading)' : ''}">
              <span class="w-5 h-5 rounded-full {COLORS[i % COLORS.length]} text-white text-xs flex items-center justify-center font-mono">{String.fromCharCode(65 + i)}</span>
              {c.label}
              {#if c.correct}<span class="text-xs">(correct)</span>{/if}
            </span>
            <span class="font-mono text-xs" style="color: var(--text)">{p}% · {c.count}</span>
          </div>
          <!-- D6: bar reveal animation -->
          <div class="h-2.5 rounded-full overflow-hidden" style="background: var(--surface)">
            <div
              class="h-full {c.correct ? 'bg-sol-green' : COLORS[i % COLORS.length]} rounded-full transition-all duration-700 ease-out {revealing ? 'animate-bar-reveal' : ''}"
              style="width: {p}%; --bar-w: {p}%"
            ></div>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>
