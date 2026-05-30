<script>
  import { onMount, onDestroy } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { base } from '$app/paths';
  import {
    subscribeSession, updateSlides, setCurrentSlide,
    setSlideOpen, startSession, endSession,
    isPresenter, subscribeParticipants, recoverPresenterAuth
  } from '$lib/session.js';
  import { subscribeResponses, subscribeQAQuestions, exportSessionCSV } from '$lib/responses.js';
  import { theme } from '$lib/theme.js';
  import SlideBuilder from '$lib/components/SlideBuilder.svelte';
  import MultipleChoice from '$lib/components/slides/MultipleChoice.svelte';
  import WordCloud from '$lib/components/slides/WordCloud.svelte';
  import Quiz from '$lib/components/slides/Quiz.svelte';
  import QandA from '$lib/components/slides/QandA.svelte';
  import Leaderboard from '$lib/components/Leaderboard.svelte';
  import JoinCode from '$lib/components/JoinCode.svelte';
  import QRCode from '$lib/components/QRCode.svelte';
  import ReactionBar from '$lib/components/ReactionBar.svelte';
  import SessionSummary from '$lib/components/SessionSummary.svelte';
  import TemplateManager from '$lib/components/TemplateManager.svelte';
  import Toast from '$lib/components/Toast.svelte';

  const sessionId = $page.params.sessionId;

  let session = null;
  let participants = [];
  let responses = [];
  let qaQuestions = [];
  let allResponses = [];
  let authorized = false;
  let loading = true;
  let view = 'builder'; // 'builder' | 'live' | 'leaderboard' | 'summary'
  let openedAt = null;
  let toasts = [];
  let nextToastId = 0;
  // D5: fullscreen join code
  let fullscreenCode = false;
  // P8: team mode
  let teamMode = false;
  // P7: anon poll toggle (per-slide in slide data)

  let unsubSession, unsubParticipants, unsubResponses, unsubQA;

  function addToast(message, type = 'info', duration = 4000) {
    const id = nextToastId++;
    toasts = [...toasts, { id, message, type, duration }];
    setTimeout(() => { toasts = toasts.filter(t => t.id !== id); }, duration + 200);
    return id;
  }

  onMount(async () => {
    // E10: attempt presenter auth recovery
    await recoverPresenterAuth();

    unsubSession = subscribeSession(sessionId, s => {
      session = s;
      loading = false;
      if (!s) return;
      if (!isPresenter(s)) { goto(`${base}/`); return; }
      authorized = true;
      if (s.status === 'active') view = 'live';
      subscribeCurrentSlide();
    }, err => {
      // E6: connection error
      addToast('Connection issue — retrying…', 'warning');
    });

    unsubParticipants = subscribeParticipants(sessionId, p => (participants = p));
  });

  onDestroy(() => {
    unsubSession?.();
    unsubParticipants?.();
    unsubResponses?.();
    unsubQA?.();
  });

  function subscribeCurrentSlide() {
    unsubResponses?.();
    unsubQA?.();
    if (!session || session.currentSlide < 0) return;
    const slide = session.slides[session.currentSlide];
    if (!slide) return;
    unsubResponses = subscribeResponses(sessionId, session.currentSlide, r => (responses = r));
    if (slide.type === 'qa') {
      unsubQA = subscribeQAQuestions(sessionId, session.currentSlide, q => (qaQuestions = q));
    }
  }

  $: if (session) subscribeCurrentSlide();
  $: currentSlide = session?.slides?.[session.currentSlide] ?? null;
  $: isOpen = currentSlide?.isOpen ?? false;
  $: hasQuizSlides = session?.slides?.some(s => s.type === 'quiz') ?? false;
  $: isPrevDisabled = !session || session.currentSlide <= 0;
  $: isNextDisabled = !session || session.currentSlide >= (session.slides?.length ?? 0) - 1;
  $: isLastSlide = session && session.currentSlide === (session.slides?.length ?? 0) - 1;

  // D3: live response count for button label
  $: openBtnLabel = isOpen
    ? `Close (${responses.length} response${responses.length !== 1 ? 's' : ''})`
    : 'Open responses';

  async function handleSlidesUpdate(e) {
    await updateSlides(sessionId, e.detail);
  }

  async function handleStart() {
    if (!(session?.slides?.length)) return;
    await startSession(sessionId);
    view = 'live';
    openedAt = null;
  }

  async function handleNext() {
    const nextIndex = (session.currentSlide ?? -1) + 1;
    if (nextIndex >= session.slides.length) return;
    if (currentSlide?.isOpen) await setSlideOpen(sessionId, session.currentSlide, false);
    await setCurrentSlide(sessionId, nextIndex);
    openedAt = null; responses = []; qaQuestions = [];
  }

  async function handleOpenToggle() {
    if (!currentSlide) return;
    const next = !isOpen;
    if (next) openedAt = Date.now();
    await setSlideOpen(sessionId, session.currentSlide, next);
  }

  async function handleEnd() {
    if (!confirm('End this session? This cannot be undone.')) return;
    if (currentSlide?.isOpen) await setSlideOpen(sessionId, session.currentSlide, false);
    await endSession(sessionId);
    view = 'summary';
  }

  async function handleExportCSV() {
    try {
      await exportSessionCSV(sessionId, session?.slides || []);
      addToast('Results exported', 'success');
    } catch (e) {
      addToast('Export failed: ' + e.message, 'error');
    }
  }

  // P1: load template
  async function handleLoadTemplate(e) {
    await updateSlides(sessionId, e.detail);
    addToast('Template loaded', 'success');
  }

  // P5: add slide mid-session
  async function handleMidSessionAdd(e) {
    const newSlides = [...(session.slides || []), ...e.detail];
    await updateSlides(sessionId, newSlides);
  }

  // D10: keyboard shortcuts
  function handleKeydown(e) {
    if (view !== 'live' || !session || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === ' ' || e.key === 'o') { e.preventDefault(); handleOpenToggle(); }
    if (e.key === 'ArrowRight' && !isNextDisabled) handleNext();
    if (e.key === 'ArrowLeft' && !isPrevDisabled) handlePrev();
    if (e.key === 'l') view = view === 'leaderboard' ? 'live' : 'leaderboard';
    if (e.key === 'Escape' && fullscreenCode) fullscreenCode = false;
  }

  async function handlePrev() {
    if (currentSlide?.isOpen) await setSlideOpen(sessionId, session.currentSlide, false);
    await setCurrentSlide(sessionId, session.currentSlide - 1);
    responses = []; qaQuestions = []; openedAt = null;
  }

  $: isDark = false;
  $: theme.subscribe(v => (isDark = v === 'dark'));

  const ICONS = { 'multiple-choice': '📊', 'word-cloud': '☁️', 'quiz': '⚡', 'qa': '💬' };
  const SLIDE_BADGES = { 'multiple-choice': 'badge-green', 'word-cloud': 'badge-blue', 'quiz': 'badge-coral', 'qa': 'badge-violet' };
  const SLIDE_LABELS = { 'multiple-choice': '📊 Poll', 'word-cloud': '☁️ Word Cloud', 'quiz': '⚡ Quiz', 'qa': '💬 Q&A' };
</script>

<svelte:head><title>Presenter · Live Poll</title></svelte:head>
<svelte:window on:keydown={handleKeydown} />

<!-- Toast notifications -->
<div class="fixed bottom-4 right-4 z-50 flex flex-col gap-2 items-end">
  {#each toasts as t (t.id)}
    <Toast message={t.message} type={t.type} duration={t.duration} on:dismiss={() => { toasts = toasts.filter(x => x.id !== t.id); }} />
  {/each}
</div>

<!-- D5: Fullscreen join code overlay -->
{#if fullscreenCode && session}
  <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
  <div class="fixed inset-0 z-40 flex flex-col items-center justify-center gap-8 bg-sol-base02/95 animate-fade-in" role="dialog" aria-modal="true" on:click={() => (fullscreenCode = false)} on:keydown={e => e.key === 'Escape' && (fullscreenCode = false)}>
    <div class="text-white text-center">
      <p class="text-sm uppercase tracking-widest opacity-60 mb-3 font-mono">Join this session</p>
      <p class="font-mono font-bold tracking-[0.25em] text-8xl text-white">{session.code}</p>
      <p class="text-sm opacity-60 mt-4">Tap or press Esc to close</p>
    </div>
    <div class="bg-sol-base3 rounded-3xl p-4">
      <QRCode code={session.code} size={220} />
    </div>
  </div>
{/if}

{#if loading}
  <div class="min-h-screen flex items-center justify-center" style="background: var(--bg)">
    <svg class="w-8 h-8 animate-spin text-sol-coral" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
    </svg>
  </div>

{:else if !session || (session.status === 'ended' && view !== 'summary')}
  <div class="min-h-screen flex flex-col items-center justify-center gap-4 p-6" style="background: var(--bg)">
    <div class="card p-8 text-center max-w-sm w-full">
      <div class="text-4xl mb-3">🏁</div>
      <h2 class="text-lg font-semibold mb-2" style="color: var(--heading)">Session ended</h2>
      <a href="{base}/" class="btn-primary w-full text-center mt-4">Start a new session</a>
    </div>
  </div>

{:else if view === 'summary'}
  <div class="min-h-screen flex flex-col items-center justify-center p-6" style="background: var(--bg)">
    <div class="card-lg p-7 max-w-md w-full">
      <SessionSummary {session} {participants} allResponses={responses} />
      {#if hasQuizSlides}
        <div class="mt-5 border-t border-[var(--border)]/30 pt-5">
          <Leaderboard {participants} title="Final Leaderboard" />
        </div>
      {/if}
      <a href="{base}/" class="btn-secondary w-full text-center mt-5">Start a new session</a>
    </div>
  </div>

{:else if session?.status === 'lobby'}
  <div class="min-h-screen flex flex-col" style="background: var(--bg)">
    <!-- Header -->
    <header class="border-b border-[var(--border)]/40 px-6 py-4 flex items-center justify-between" style="background: var(--surface)">
      <div class="flex items-center gap-3">
        <a href="{base}/" class="btn-ghost p-1.5 rounded-lg">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"/></svg>
        </a>
        <div>
          <h1 class="text-sm font-semibold" style="color: var(--heading)">Presenter — Lobby</h1>
          <p class="text-xs" style="color: var(--text)">{participants.length} joined</p>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <!-- D8: dark mode toggle -->
        <button class="btn-ghost p-2 rounded-xl" on:click={() => theme.toggle()} title="Toggle dark mode">
          {isDark ? '☀️' : '🌙'}
        </button>
        <button class="btn-primary" disabled={!session.slides?.length} on:click={handleStart}>
          Start session →
        </button>
      </div>
    </header>

    <div class="flex-1 flex flex-col lg:flex-row max-w-5xl mx-auto w-full">
      <!-- Slide builder + templates -->
      <div class="flex-1 p-6 overflow-y-auto">
        <!-- P1: Template manager -->
        <details class="mb-4 rounded-xl border border-[var(--border)]/30 overflow-hidden">
          <summary class="px-4 py-3 text-sm font-medium cursor-pointer" style="background: var(--surface); color: var(--heading)">
            📂 Templates
          </summary>
          <div class="p-4">
            <TemplateManager currentSlides={session.slides || []} on:load={handleLoadTemplate} />
          </div>
        </details>

        <h2 class="text-base font-semibold mb-4" style="color: var(--heading)">Slides</h2>
        <SlideBuilder slides={session.slides || []} on:update={handleSlidesUpdate} />
      </div>

      <!-- Join panel -->
      <div class="lg:w-72 p-6 lg:border-l border-[var(--border)]/30 space-y-4 flex-shrink-0">
        <div class="card p-5 text-center">
          <JoinCode code={session.code} large />
          <button class="btn-ghost text-xs mt-3 gap-1.5 w-full justify-center" on:click={() => (fullscreenCode = true)}>
            ⛶ Fullscreen
          </button>
        </div>
        <div class="card p-4 flex flex-col items-center gap-2">
          <QRCode code={session.code} size={160} />
        </div>
        <!-- P3: Participant count -->
        {#if participants.length > 0}
          <div class="card p-4">
            <p class="text-xs mb-2" style="color: var(--text)">In the lobby ({participants.length})</p>
            <div class="space-y-1.5">
              {#each participants.slice(0, 6) as p}
                <div class="flex items-center gap-2 text-sm">
                  <div class="w-6 h-6 rounded-full bg-sol-blue/20 flex items-center justify-center text-xs font-medium text-sol-blue">
                    {(p.displayName || 'A')[0].toUpperCase()}
                  </div>
                  <span class="truncate" style="color: var(--heading)">{p.displayName || 'Anonymous'}</span>
                </div>
              {/each}
              {#if participants.length > 6}
                <p class="text-xs" style="color: var(--text)">+{participants.length - 6} more</p>
              {/if}
            </div>
          </div>
        {/if}
      </div>
    </div>
  </div>

{:else if session?.status === 'active'}
  <div class="min-h-screen flex flex-col" style="background: var(--bg)">
    <header class="border-b border-[var(--border)]/40 px-4 py-3 flex items-center justify-between" style="background: var(--surface)">
      <div class="flex items-center gap-2 text-xs" style="color: var(--text)">
        <span class="font-mono font-bold text-sol-coral">{session.code}</span>
        <span>·</span>
        <span>Slide {(session.currentSlide ?? 0) + 1}/{session.slides?.length ?? 0}</span>
        <span>·</span>
        <!-- D3: live count -->
        <span class="flex items-center gap-1">
          <span class="w-1.5 h-1.5 rounded-full {isOpen ? 'bg-sol-green animate-pulse' : 'bg-sol-base1'}"></span>
          {participants.length} live
        </span>
        <span>·</span>
        <span>{responses.length} responses</span>
      </div>
      <div class="flex items-center gap-1.5">
        <!-- D5: fullscreen -->
        <button class="btn-ghost p-1.5 rounded-lg text-xs" on:click={() => (fullscreenCode = true)} title="Fullscreen join code (F)">⛶</button>
        {#if hasQuizSlides}
          <button class="btn-secondary text-xs py-1.5 px-3" on:click={() => (view = view === 'leaderboard' ? 'live' : 'leaderboard')}>
            {view === 'leaderboard' ? '← Back' : '🏆 Board (L)'}
          </button>
        {/if}
        <button class="btn-ghost p-1.5 rounded-lg" on:click={() => theme.toggle()} title="Dark mode">{isDark ? '☀️' : '🌙'}</button>
        <button class="btn-danger text-xs py-1.5 px-3" on:click={handleEnd}>End</button>
      </div>
    </header>

    <div class="flex-1 flex flex-col lg:flex-row max-w-6xl mx-auto w-full overflow-hidden">
      <!-- Main view -->
      <div class="flex-1 p-5 overflow-y-auto">
        {#if view === 'leaderboard'}
          <div class="card-lg p-6 max-w-lg mx-auto">
            <Leaderboard {participants} title="Live Leaderboard" />
          </div>
        {:else if currentSlide}
          <div class="card-lg p-6 max-w-2xl mx-auto animate-fade-in">
            <div class="flex items-center justify-between mb-4">
              <span class="{SLIDE_BADGES[currentSlide.type] || 'badge-blue'} badge">
                {SLIDE_LABELS[currentSlide.type] || currentSlide.type}
              </span>
              <!-- P7: anonymous mode badge -->
              {#if currentSlide.anonymous}
                <span class="badge-amber">Anonymous mode</span>
              {/if}
            </div>
            {#if currentSlide.type === 'multiple-choice'}
              <MultipleChoice slide={currentSlide} {responses} mode="presenter" {isOpen} anonymousMode={currentSlide.anonymous} />
            {:else if currentSlide.type === 'word-cloud'}
              <WordCloud slide={currentSlide} {responses} mode="presenter" {isOpen} />
            {:else if currentSlide.type === 'quiz'}
              <Quiz slide={currentSlide} {responses} mode="presenter" {isOpen} {openedAt} />
            {:else if currentSlide.type === 'qa'}
              <QandA slide={currentSlide} questions={qaQuestions} mode="presenter" {isOpen} />
            {/if}
          </div>
        {/if}

        <!-- P6: Reaction bar (presenter view - floating reactions only) -->
        <div class="mt-4 max-w-2xl mx-auto">
          <ReactionBar {sessionId} participantId="presenter" mode="presenter" />
        </div>
      </div>

      <!-- Controls sidebar -->
      <div class="lg:w-60 p-4 lg:border-l border-[var(--border)]/30 flex flex-col gap-3 flex-shrink-0">
        <!-- D3: Open/Close with live count -->
        <button class="w-full {isOpen ? 'btn-secondary' : 'btn-green'} justify-center text-sm" on:click={handleOpenToggle} disabled={!currentSlide}>
          {#if isOpen}
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"/></svg>
            Close · {responses.length}
          {:else}
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 10.5V6.75a4.5 4.5 0 1 1 9 0v3.75M3.75 21.75h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H3.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"/></svg>
            Open (Space)
          {/if}
        </button>

        <div class="grid grid-cols-2 gap-2">
          <button class="btn-secondary justify-center text-sm" disabled={isPrevDisabled} on:click={handlePrev}>← (←)</button>
          <button class="btn-blue justify-center text-sm" disabled={isNextDisabled} on:click={handleNext}>Next (→)</button>
        </div>

        <!-- P4: Export CSV -->
        <button class="btn-ghost text-xs justify-center gap-1.5 w-full" on:click={handleExportCSV}>
          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"/></svg>
          Export CSV
        </button>

        <!-- Slide list -->
        <div class="border-t border-[var(--border)]/30 pt-3 flex-1">
          <p class="text-xs mb-2" style="color: var(--text)">Slides <span class="text-xs opacity-60">(click to jump)</span></p>
          <div class="space-y-1 overflow-y-auto max-h-48">
            {#each (session.slides || []) as s, i}
              <button
                class="w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors
                  {session.currentSlide === i ? 'bg-sol-blue/15 text-sol-blue font-medium' : 'hover:bg-[var(--surface)]'}"
                style="{session.currentSlide !== i ? 'color: var(--text)' : ''}"
                on:click={async () => {
                  if (currentSlide?.isOpen) await setSlideOpen(sessionId, session.currentSlide, false);
                  await setCurrentSlide(sessionId, i);
                  responses = []; qaQuestions = []; openedAt = null;
                }}
              >
                {ICONS[s.type] || '📋'} {s.question?.substring(0, 25) || '(no question)'}{s.question?.length > 25 ? '…' : ''}
              </button>
            {/each}
          </div>
        </div>

        <!-- Join code -->
        <div class="border-t border-[var(--border)]/30 pt-3">
          <JoinCode code={session.code} />
        </div>
      </div>
    </div>
  </div>
{/if}
