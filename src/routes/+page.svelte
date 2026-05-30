<script>
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { base } from '$app/paths';
  import { createSession, getSessionByCode } from '$lib/session.js';
  import { isConfigured } from '$lib/firebase.js';
  import { theme } from '$lib/theme.js';
  import PrivacyNotice from '$lib/components/PrivacyNotice.svelte';

  let isDark = false;
  theme.subscribe(v => (isDark = v === 'dark'));

  let showPrivacy = false;
  let joinCode = '';
  let creating = false;
  let joining = false;
  let joinError = '';

  onMount(() => {
    if (!localStorage.getItem('livepoll_privacy_ok')) {
      showPrivacy = true;
    }
  });

  async function handleCreate() {
    creating = true;
    try {
      const { sessionId } = await createSession();
      goto(`${base}/present/${sessionId}`);
    } catch (e) {
      console.error(e);
      creating = false;
    }
  }

  async function handleJoin() {
    const code = joinCode.trim().toUpperCase();
    if (!code) return;
    joining = true;
    joinError = '';
    try {
      const session = await getSessionByCode(code);
      if (!session) {
        joinError = 'Session not found. Check the code and try again.';
        joining = false;
        return;
      }
      goto(`${base}/join/${code}`);
    } catch (e) {
      joinError = 'Something went wrong. Please try again.';
      joining = false;
    }
  }
</script>

<svelte:head>
  <title>Live Poll — Private, ephemeral polling</title>
</svelte:head>

{#if showPrivacy}
  <PrivacyNotice on:accept={() => (showPrivacy = false)} />
{/if}

<main class="min-h-screen flex flex-col" style="background: var(--bg)">
  <!-- Header -->
  <header class="px-6 py-5 flex items-center justify-between max-w-5xl mx-auto w-full">
    <div class="flex items-center gap-2.5">
      <div class="w-8 h-8 bg-sol-coral rounded-xl flex items-center justify-center">
        <svg class="w-4.5 h-4.5 text-white" viewBox="0 0 20 20" fill="currentColor">
          <path d="M10 2a8 8 0 1 0 0 16A8 8 0 0 0 10 2Zm0 3a1 1 0 0 1 1 1v3.586l2.707 2.707a1 1 0 0 1-1.414 1.414l-3-3A1 1 0 0 1 9 10V6a1 1 0 0 1 1-1Z"/>
        </svg>
      </div>
      <span class="font-semibold text-sol-base02 text-base tracking-tight">Live Poll</span>
    </div>
    <div class="flex items-center gap-2">
      <span class="badge-green text-xs">Private</span>
      <span class="badge-blue text-xs">Ephemeral</span>
      <button class="btn-ghost p-1.5 rounded-lg text-xs" on:click={() => theme.toggle()} title="Toggle dark mode">{isDark ? '☀️' : '🌙'}</button>
    </div>
  </header>

  <!-- Setup notice when Firebase not configured -->
  {#if !isConfigured}
    <div class="bg-sol-amber/10 border-b border-sol-amber/30 px-6 py-3 text-center">
      <p class="text-sm text-sol-amber font-medium">
        Firebase not configured — copy <code class="font-mono text-xs bg-sol-amber/20 px-1.5 py-0.5 rounded">.env.example</code> to <code class="font-mono text-xs bg-sol-amber/20 px-1.5 py-0.5 rounded">.env.local</code> and add your Firebase credentials to use this app.
        {#if typeof window !== 'undefined' && window.location.hostname === 'localhost'}
          Or start the <a href="https://firebase.google.com/docs/emulator-suite/connect_and_prototype" target="_blank" rel="noopener noreferrer" class="underline">Firebase emulator</a> on port 8080/9099.
        {/if}
      </p>
    </div>
  {/if}

  <!-- Hero -->
  <section class="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center">
    <div class="max-w-xl mx-auto">
      <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-sol-coral/10 text-sol-coral rounded-full text-xs font-medium mb-6 border border-sol-coral/20">
        <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.955 11.955 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
        </svg>
        No accounts · No tracking · Data auto-deleted after 24 hours
      </div>

      <h1 class="text-4xl sm:text-5xl font-bold text-sol-base02 mb-4 leading-tight tracking-tight">
        Live polling,<br/>
        <span class="text-sol-coral">the private way</span>
      </h1>
      <p class="text-sol-base00 text-lg mb-10 leading-relaxed">
        Create a session in seconds. Polls, word clouds, quizzes, and live Q&A — all ephemeral and anonymous.
      </p>

      <!-- Action cards -->
      <div class="grid sm:grid-cols-2 gap-4 text-left">
        <!-- Create -->
        <div class="card-lg p-6">
          <div class="w-10 h-10 bg-sol-coral/10 rounded-xl flex items-center justify-center mb-4">
            <svg class="w-5 h-5 text-sol-coral" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
          </div>
          <h2 class="text-base font-semibold text-sol-base02 mb-1">Present</h2>
          <p class="text-sm text-sol-base00 mb-4 leading-relaxed">Create a session and add polls, quizzes, and Q&A slides. Share a join code with your audience.</p>
          <button class="btn-primary w-full" on:click={handleCreate} disabled={creating}>
            {#if creating}
              <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
              Creating…
            {:else}
              Create session
            {/if}
          </button>
        </div>

        <!-- Join -->
        <div class="card-lg p-6">
          <div class="w-10 h-10 bg-sol-blue/10 rounded-xl flex items-center justify-center mb-4">
            <svg class="w-5 h-5 text-sol-blue" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l-3 3m0 0 3 3m-3-3h12.75" />
            </svg>
          </div>
          <h2 class="text-base font-semibold text-sol-base02 mb-1">Join</h2>
          <p class="text-sm text-sol-base00 mb-4 leading-relaxed">Enter the code from the presenter to join their live session and participate.</p>
          <div class="flex gap-2">
            <input
              class="input flex-1 font-mono uppercase tracking-wider"
              type="text"
              placeholder="AZURE01"
              maxlength="8"
              bind:value={joinCode}
              on:keydown={e => e.key === 'Enter' && handleJoin()}
              on:input={e => (joinCode = e.target.value.toUpperCase())}
            />
            <button class="btn-blue flex-shrink-0 px-4" on:click={handleJoin} disabled={joining || !joinCode.trim()}>
              {#if joining}
                <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                </svg>
              {:else}
                Join
              {/if}
            </button>
          </div>
          {#if joinError}
            <p class="text-xs text-sol-red mt-2">{joinError}</p>
          {/if}
        </div>
      </div>
    </div>
  </section>

  <!-- Feature strip -->
  <section class="border-t border-sol-base2 px-6 py-8">
    <div class="max-w-3xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
      {#each [
        { icon: '📊', label: 'Multiple choice', sub: 'Live bar charts' },
        { icon: '☁️', label: 'Word cloud',      sub: 'Real-time words' },
        { icon: '⚡', label: 'Quiz mode',        sub: 'Timed + scored' },
        { icon: '💬', label: 'Live Q&A',         sub: 'Crowd upvoting' },
      ] as f}
        <div class="space-y-1">
          <div class="text-2xl">{f.icon}</div>
          <div class="text-xs font-medium text-sol-base02">{f.label}</div>
          <div class="text-xs text-sol-base1">{f.sub}</div>
        </div>
      {/each}
    </div>
  </section>

  <footer class="text-center pb-6 text-xs text-sol-base1">
    Sessions auto-delete after 24 hours · Built with Firebase & SvelteKit
  </footer>
</main>
