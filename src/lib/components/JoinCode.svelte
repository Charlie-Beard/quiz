<script>
  export let code = '';
  export let large = false;

  let copied = false;

  async function copyLink() {
    const url = `${window.location.origin}${window.location.pathname.replace(/\/(present|join).*/, '')}/join/${code}`;
    await navigator.clipboard.writeText(url);
    copied = true;
    setTimeout(() => (copied = false), 2000);
  }
</script>

<div class="text-center">
  <p class="text-xs uppercase tracking-widest text-sol-base1 mb-2 font-mono">Join code</p>
  <div class="font-mono font-bold tracking-[0.2em] text-sol-base02 {large ? 'text-5xl' : 'text-3xl'} select-all mb-3">
    {code}
  </div>
  <p class="text-xs text-sol-base1 mb-3">
    Go to <span class="font-mono text-sol-blue">{typeof window !== 'undefined' ? window.location.host : 'live-poll'}</span> and enter this code
  </p>
  <button class="btn-secondary text-xs gap-1.5" on:click={copyLink}>
    {#if copied}
      <svg class="w-3.5 h-3.5 text-sol-green" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" />
      </svg>
      Copied!
    {:else}
      <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 1 1.242 7.244" />
      </svg>
      Copy link
    {/if}
  </button>
</div>
