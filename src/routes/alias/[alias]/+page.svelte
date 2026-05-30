<script>
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { base } from '$app/paths';
  import { goto } from '$app/navigation';
  import { doc, getDoc } from 'firebase/firestore';
  import { db } from '$lib/firebase.js';

  const alias = $page.params.alias;
  let error = '';

  onMount(async () => {
    try {
      const snap = await getDoc(doc(db, 'aliases', alias.toUpperCase()));
      if (!snap.exists()) { error = 'Alias not found'; return; }
      const { code } = snap.data();
      goto(`${base}/join/${code}`);
    } catch (e) {
      error = 'Failed to resolve alias: ' + e.message;
    }
  });
</script>

<div class="min-h-screen flex items-center justify-center" style="background: var(--bg)">
  {#if error}
    <div class="card p-8 text-center max-w-sm">
      <p class="text-sol-red mb-4">{error}</p>
      <a href="{base}/" class="btn-primary">Go home</a>
    </div>
  {:else}
    <svg class="w-8 h-8 animate-spin text-sol-coral" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
    </svg>
  {/if}
</div>
