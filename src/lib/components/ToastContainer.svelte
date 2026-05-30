<script>
  import Toast from './Toast.svelte';

  let toasts = [];
  let nextId = 0;

  export function toast(message, type = 'info', duration = 4000) {
    const id = nextId++;
    toasts = [...toasts, { id, message, type, duration }];
    return id;
  }

  function dismiss(id) {
    toasts = toasts.filter(t => t.id !== id);
  }
</script>

<div class="fixed bottom-4 right-4 z-50 flex flex-col gap-2 items-end">
  {#each toasts as t (t.id)}
    <Toast message={t.message} type={t.type} duration={t.duration} on:dismiss={() => dismiss(t.id)} />
  {/each}
</div>
