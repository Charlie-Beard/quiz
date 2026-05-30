<script>
  import { onMount, onDestroy } from 'svelte';
  import { page } from '$app/stores';
  import { base } from '$app/paths';
  import { fly } from 'svelte/transition';
  import { getSessionByCode, subscribeSession, joinSession, subscribeParticipants } from '$lib/session.js';
  import { getParticipantId } from '$lib/participant.js';
  import { theme } from '$lib/theme.js';
  import {
    subscribeResponses, subscribeQAQuestions,
    submitResponse, submitQuestion, upvoteQuestion,
    getMyResponse, addScore
  } from '$lib/responses.js';
  import MultipleChoice from '$lib/components/slides/MultipleChoice.svelte';
  import WordCloud from '$lib/components/slides/WordCloud.svelte';
  import Quiz from '$lib/components/slides/Quiz.svelte';
  import QandA from '$lib/components/slides/QandA.svelte';
  import Leaderboard from '$lib/components/Leaderboard.svelte';
  import ReactionBar from '$lib/components/ReactionBar.svelte';

  const code = $page.params.code.toUpperCase();
  const participantId = getParticipantId();

  let session = null;
  let sessionId = null;
  let loading = true;
  let notFound = false;
  let displayName = '';
  let teamName = '';
  let hasJoined = false;
  let joining = false;
  let participants = [];
  let responses = [];
  let qaQuestions = [];
  let myResponse = null;
  // P2: countdown timer
  let countdown = null;
  let countdownTimer;
  // E2: optimistic response
  let optimisticResponse = null;
  // D1: slide transition direction
  let slideDir = 1;
  let prevSlideIndex = -1;

  let unsubSession, unsubResponses, unsubQA, unsubParticipants;

  onMount(async () => {
    const found = await getSessionByCode(code);
    if (!found) { notFound = true; loading = false; return; }
    sessionId = found.sessionId;
    session = found;
    loading = false;

    unsubSession = subscribeSession(sessionId, async s => {
      if (!s) return;
      if (s.currentSlide !== prevSlideIndex) {
        slideDir = s.currentSlide > prevSlideIndex ? 1 : -1;
        prevSlideIndex = s.currentSlide;
        myResponse = null;
        optimisticResponse = null;
        subscribeCurrentSlide(s);
        startCountdown(s);
      }
      session = s;
    });

    unsubParticipants = subscribeParticipants(sessionId, p => (participants = p));
  });

  onDestroy(() => {
    unsubSession?.(); unsubParticipants?.(); unsubResponses?.(); unsubQA?.();
    clearInterval(countdownTimer);
  });

  function subscribeCurrentSlide(s) {
    unsubResponses?.(); unsubQA?.();
    if (!s || s.currentSlide < 0) return;
    const slide = s.slides?.[s.currentSlide];
    if (!slide) return;
    unsubResponses = subscribeResponses(sessionId, s.currentSlide, r => {
      responses = r;
      const mine = r.find(x => x.participantId === participantId);
      if (mine && !myResponse) myResponse = mine;
    });
    if (slide.type === 'qa') {
      unsubQA = subscribeQAQuestions(sessionId, s.currentSlide, q => (qaQuestions = q));
    }
    getMyResponse(sessionId, s.currentSlide, participantId).then(r => { if (r) myResponse = r; });
  }

  // P2: countdown for timed quiz slides
  function startCountdown(s) {
    clearInterval(countdownTimer);
    countdown = null;
    const slide = s?.slides?.[s.currentSlide];
    if (slide?.type === 'quiz' && slide?.isOpen && slide?.timeLimit) {
      const openedAt = slide.openedAt ?? Date.now();
      countdownTimer = setInterval(() => {
        const left = Math.max(0, slide.timeLimit - Math.floor((Date.now() - openedAt) / 1000));
        countdown = left;
        if (left <= 0) clearInterval(countdownTimer);
      }, 200);
    }
  }

  async function join() {
    if (joining) return;
    joining = true;
    await joinSession(sessionId, participantId, displayName.trim(), teamName.trim() || null);
    hasJoined = true;
    joining = false;
  }

  // E2: optimistic UI — show answer immediately before Firestore confirms
  async function handleRespond(e) {
    const slide = currentSlide;
    const slideIndex = session.currentSlide;
    if (!slide?.isOpen || myResponse || optimisticResponse) return;

    if (slide.type === 'quiz') {
      const { value, timeMs, points } = e.detail;
      optimisticResponse = { value, timeMs, participantId, slideIndex };
      await submitResponse(sessionId, slideIndex, participantId, value, timeMs);
      await addScore(sessionId, participantId, points);
    } else {
      optimisticResponse = { value: e.detail, participantId, slideIndex };
      await submitResponse(sessionId, slideIndex, participantId, e.detail);
    }
    myResponse = optimisticResponse;
  }

  async function handleSubmitQuestion(e) {
    try {
      await submitQuestion(sessionId, session.currentSlide, participantId, e.detail);
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleUpvote(e) {
    await upvoteQuestion(sessionId, e.detail, participantId);
  }

  $: currentSlide = session?.slides?.[session.currentSlide] ?? null;
  $: isOpen = currentSlide?.isOpen ?? false;
  $: sessionEnded = session?.status === 'ended';
  $: inLobby = session?.status === 'lobby' || (session?.currentSlide ?? -1) < 0;
  $: effectiveResponse = myResponse || optimisticResponse;
  // P3: participant count excluding self
  $: othersCount = Math.max(0, participants.length - 1);

  $: isDark = false;
  $: theme.subscribe(v => (isDark = v === 'dark'));

  const SLIDE_BADGES = { 'multiple-choice': 'badge-green', 'word-cloud': 'badge-blue', 'quiz': 'badge-coral', 'qa': 'badge-violet' };
  const SLIDE_LABELS = { 'multiple-choice': '📊 Poll', 'word-cloud': '☁️ Word Cloud', 'quiz': '⚡ Quiz', 'qa': '💬 Q&A' };
</script>

<svelte:head><title>Join · Live Poll</title></svelte:head>

<div class="min-h-screen flex flex-col" style="background: var(--bg)">
  <header class="px-5 py-3.5 flex items-center justify-between border-b border-[var(--border)]/40" style="background: var(--surface)">
    <div class="flex items-center gap-2">
      <div class="w-7 h-7 bg-sol-coral rounded-lg flex items-center justify-center">
        <svg class="w-4 h-4 text-white" viewBox="0 0 20 20" fill="currentColor">
          <path d="M10 2a8 8 0 1 0 0 16A8 8 0 0 0 10 2Zm0 3a1 1 0 0 1 1 1v3.586l2.707 2.707a1 1 0 0 1-1.414 1.414l-3-3A1 1 0 0 1 9 10V6a1 1 0 0 1 1-1Z"/>
        </svg>
      </div>
      <span class="font-semibold text-sm" style="color: var(--heading)">Live Poll</span>
    </div>
    <div class="flex items-center gap-2">
      {#if session}
        <span class="font-mono text-xs font-bold text-sol-coral tracking-widest">{session.code}</span>
      {/if}
      <!-- P3: show participant count -->
      {#if hasJoined && participants.length > 1}
        <span class="text-xs" style="color: var(--text)">
          {othersCount} other{othersCount !== 1 ? 's' : ''}
        </span>
      {/if}
      <button class="btn-ghost p-1.5 rounded-lg text-xs" on:click={() => theme.toggle()}>{isDark ? '☀️' : '🌙'}</button>
    </div>
  </header>

  <main class="flex-1 flex flex-col items-center justify-start p-4">
    {#if loading}
      <div class="flex-1 flex items-center justify-center">
        <svg class="w-8 h-8 animate-spin text-sol-coral" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
      </div>

    {:else if notFound}
      <div class="max-w-sm w-full card p-8 text-center mt-8">
        <div class="text-4xl mb-3">🔍</div>
        <h2 class="text-lg font-semibold mb-2" style="color: var(--heading)">Session not found</h2>
        <p class="text-sm mb-5" style="color: var(--text)">No active session with code <strong class="font-mono">{code}</strong>.</p>
        <a href="{base}/" class="btn-primary w-full text-center">Go home</a>
      </div>

    {:else if sessionEnded}
      <div class="max-w-sm w-full mt-8">
        <div class="card-lg p-6">
          {#if participants.some(p => p.score > 0)}
            <Leaderboard {participants} myParticipantId={participantId} title="Final Results" />
          {:else}
            <div class="text-center py-4">
              <div class="text-4xl mb-3">🏁</div>
              <h2 class="text-lg font-semibold mb-2" style="color: var(--heading)">Session ended</h2>
            </div>
          {/if}
          <a href="{base}/" class="btn-primary w-full text-center mt-4">Join another session</a>
        </div>
      </div>

    {:else if !hasJoined}
      <!-- Name + team entry -->
      <div class="max-w-sm w-full card-lg p-7 mt-8 animate-slide-up">
        <h2 class="text-lg font-semibold mb-1" style="color: var(--heading)">You're joining</h2>
        <p class="font-mono text-2xl font-bold text-sol-coral tracking-widest mb-5">{code}</p>
        <div class="space-y-3 mb-4">
          <div>
            <label for="display-name" class="block text-sm mb-1.5" style="color: var(--text)">Display name <span style="color: var(--border)">(optional)</span></label>
            <input id="display-name" class="input" type="text" placeholder="Anonymous" maxlength="30"
              bind:value={displayName} on:keydown={e => e.key === 'Enter' && join()} />
          </div>
          <!-- P8: team name field -->
          <div>
            <label for="team-name" class="block text-sm mb-1.5" style="color: var(--text)">Team name <span style="color: var(--border)">(optional)</span></label>
            <input id="team-name" class="input" type="text" placeholder="Red Team" maxlength="20"
              bind:value={teamName} on:keydown={e => e.key === 'Enter' && join()} />
          </div>
        </div>
        <p class="text-xs mb-4" style="color: var(--text)">Names expire when the session ends</p>
        <button class="btn-primary w-full" on:click={join} disabled={joining}>
          {joining ? 'Joining…' : 'Join session'}
        </button>
      </div>

    {:else if inLobby}
      <!-- P2: Lobby with participant count -->
      <div class="max-w-sm w-full text-center mt-12 animate-fade-in">
        <div class="w-16 h-16 bg-sol-blue/10 rounded-2xl flex items-center justify-center mx-auto mb-5">
          <svg class="w-8 h-8 text-sol-blue animate-pulse-soft" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9.348 14.652a3.75 3.75 0 0 1 0-5.304m5.304 0a3.75 3.75 0 0 1 0 5.304m-7.425 2.121a6.75 6.75 0 0 1 0-9.546m9.546 0a6.75 6.75 0 0 1 0 9.546M5.106 18.894c-3.808-3.808-3.808-9.98 0-13.789m13.788 0c3.808 3.808 3.808 9.981 0 13.79M12 12h.008v.007H12V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
          </svg>
        </div>
        <h2 class="text-lg font-semibold mb-2" style="color: var(--heading)">Waiting for presenter</h2>
        <p class="text-sm" style="color: var(--text)">
          Welcome{displayName ? `, ${displayName}` : ''}!
          {#if teamName}<span class="text-sol-blue"> · Team: {teamName}</span>{/if}
        </p>
        <!-- P3: live participant count in lobby -->
        {#if participants.length > 1}
          <p class="text-xs mt-2" style="color: var(--text)">
            <span class="text-sol-green font-medium">{participants.length}</span> people in the lobby
          </p>
        {/if}
        <p class="text-xs mt-3 font-mono text-sol-coral">{code}</p>
      </div>

    {:else if currentSlide}
      <!-- D1: slide transitions with fly -->
      {#key session.currentSlide}
        <div class="max-w-lg w-full mt-4"
          in:fly={{ x: slideDir * 40, duration: 250, delay: 50 }}
          out:fly={{ x: -slideDir * 40, duration: 200 }}>
          <div class="card-lg p-6">
            <!-- Slide header -->
            <div class="flex items-center justify-between mb-4">
              <span class="{SLIDE_BADGES[currentSlide.type] || 'badge-blue'} badge">
                {SLIDE_LABELS[currentSlide.type] || currentSlide.type}
              </span>
              <div class="flex items-center gap-2">
                {#if isOpen}
                  <span class="flex items-center gap-1.5 text-xs text-sol-green">
                    <span class="w-1.5 h-1.5 bg-sol-green rounded-full animate-pulse"></span>
                    Live
                  </span>
                {:else if effectiveResponse}
                  <span class="text-xs" style="color: var(--text)">Submitted</span>
                {:else}
                  <span class="text-xs text-sol-amber">Opening soon…</span>
                {/if}
                <!-- P2: countdown for quiz -->
                {#if currentSlide.type === 'quiz' && isOpen && !effectiveResponse && countdown !== null}
                  <span class="font-mono text-xs font-bold {countdown <= 5 ? 'text-sol-red' : countdown <= 10 ? 'text-sol-amber' : 'text-sol-green'}">{countdown}s</span>
                {/if}
              </div>
            </div>

            {#if currentSlide.type === 'multiple-choice'}
              <MultipleChoice slide={currentSlide} {responses} mode="participant" {isOpen} myResponse={effectiveResponse}
                anonymousMode={currentSlide.anonymous} on:respond={handleRespond} />
            {:else if currentSlide.type === 'word-cloud'}
              <WordCloud slide={currentSlide} {responses} mode="participant" {isOpen} myResponse={effectiveResponse}
                on:respond={handleRespond} />
            {:else if currentSlide.type === 'quiz'}
              <Quiz slide={currentSlide} {responses} mode="participant" {isOpen} myResponse={effectiveResponse}
                openedAt={currentSlide.openedAt} on:respond={handleRespond} />
            {:else if currentSlide.type === 'qa'}
              <QandA slide={currentSlide} questions={qaQuestions} mode="participant" {isOpen}
                {participantId} on:submitQuestion={handleSubmitQuestion} on:upvote={handleUpvote} />
            {/if}
          </div>
        </div>
      {/key}

      <!-- P6: Reaction bar (D2: always visible at bottom on mobile) -->
      {#if hasJoined && sessionId}
        <div class="max-w-lg w-full mt-4">
          <div class="card px-4 py-3">
            <p class="text-xs text-center mb-2" style="color: var(--text)">React</p>
            <ReactionBar {sessionId} {participantId} mode="participant" />
          </div>
        </div>
      {/if}

      <!-- P3: live count at bottom -->
      {#if participants.length > 1}
        <p class="text-xs mt-3" style="color: var(--text)">
          {participants.length} participants in this session
        </p>
      {/if}
    {/if}
  </main>
</div>
