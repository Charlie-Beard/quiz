<script>
  import { createEventDispatcher, onMount } from 'svelte';
  const dispatch = createEventDispatcher();

  export let message = '';
  export let type = 'info'; // 'info' | 'error' | 'success' | 'warning'
  export let duration = 4000;

  const icons = {
    info:    'M11.25 11.25l.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z',
    error:   'M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z',
    success: 'm4.5 12.75 6 6 9-13.5',
    warning: 'M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z',
  };
  const styles = {
    info:    'bg-sol-blue/10 border-sol-blue/30 text-sol-blue',
    error:   'bg-sol-red/10 border-sol-red/30 text-sol-red',
    success: 'bg-sol-green/10 border-sol-green/30 text-sol-green',
    warning: 'bg-sol-amber/10 border-sol-amber/30 text-sol-amber',
  };

  onMount(() => {
    const t = setTimeout(() => dispatch('dismiss'), duration);
    return () => clearTimeout(t);
  });
</script>

<div class="flex items-start gap-3 px-4 py-3 rounded-xl border shadow-card-lg backdrop-blur-sm animate-slide-up max-w-sm {styles[type]}">
  <svg class="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
    <path stroke-linecap="round" stroke-linejoin="round" d={icons[type]} />
  </svg>
  <p class="text-sm font-medium leading-snug flex-1">{message}</p>
  <button class="opacity-60 hover:opacity-100 transition-opacity" on:click={() => dispatch('dismiss')}>
    <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
      <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
    </svg>
  </button>
</div>
