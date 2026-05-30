<script>
  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher();

  function accept() {
    localStorage.setItem('livepoll_privacy_ok', '1');
    dispatch('accept');
  }
</script>

<div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-sol-base02/30 backdrop-blur-sm animate-fade-in">
  <div class="card-lg max-w-md w-full p-6 animate-slide-up">
    <div class="flex items-start gap-3 mb-4">
      <div class="w-9 h-9 rounded-xl bg-sol-blue/10 flex items-center justify-center flex-shrink-0">
        <svg class="w-5 h-5 text-sol-blue" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.955 11.955 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
        </svg>
      </div>
      <div>
        <h2 class="text-base font-semibold text-sol-base02 mb-1">Privacy first</h2>
        <p class="text-sm text-sol-base00 leading-relaxed">
          Live Poll collects <strong>no personal data</strong>. Sessions are anonymous, temporary, and auto-deleted after 24 hours. No tracking, no accounts, no cookies.
        </p>
      </div>
    </div>

    <div class="bg-sol-base2 rounded-xl p-3 mb-4 space-y-1.5 text-xs text-sol-base00">
      <div class="flex items-center gap-2">
        <div class="w-1.5 h-1.5 rounded-full bg-sol-green flex-shrink-0"></div>
        Firebase stores only session data (responses, votes) — nothing personal
      </div>
      <div class="flex items-center gap-2">
        <div class="w-1.5 h-1.5 rounded-full bg-sol-green flex-shrink-0"></div>
        Display names are optional and expire with the session
      </div>
      <div class="flex items-center gap-2">
        <div class="w-1.5 h-1.5 rounded-full bg-sol-green flex-shrink-0"></div>
        All session data deleted automatically after 24 hours
      </div>
      <div class="flex items-center gap-2">
        <div class="w-1.5 h-1.5 rounded-full bg-sol-green flex-shrink-0"></div>
        No Google Analytics, no external tracking scripts
      </div>
    </div>

    <button class="btn-primary w-full" on:click={accept}>Got it — continue</button>
  </div>
</div>
