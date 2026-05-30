<script>
  import '../app.css';
  import { onMount } from 'svelte';
  import { theme } from '$lib/theme.js';

  onMount(() => theme.init());
</script>

<slot />
