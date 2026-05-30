<script>
  import { createEventDispatcher, onMount, afterUpdate } from 'svelte';
  const dispatch = createEventDispatcher();

  export let slide;
  export let responses = [];
  export let mode = 'participant';
  export let isOpen = false;
  export let myResponse = null;

  let inputVal = '';
  let canvas;
  let placed = [];

  // D9: canvas-based spiral word placement
  $: wordCounts = responses.reduce((acc, r) => {
    const word = (r.value || '').toLowerCase().trim();
    if (word) acc[word] = (acc[word] || 0) + 1;
    return acc;
  }, {});

  $: maxCount = Math.max(1, ...Object.values(wordCounts));
  $: sortedWords = Object.entries(wordCounts)
    .map(([word, count]) => ({ word, count, size: Math.round(14 + (count / maxCount) * 36) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 50);

  const COLORS = ['#268BD2', '#2AA198', '#CB4B16', '#859900', '#6C71C4', '#D33682', '#B58900'];

  afterUpdate(() => { if (canvas && sortedWords.length) drawCloud(); });
  onMount(() => { if (canvas && sortedWords.length) drawCloud(); });

  function drawCloud() {
    if (!canvas) return;
    const W = canvas.offsetWidth || 500;
    const H = canvas.offsetHeight || 280;
    canvas.width = W * devicePixelRatio;
    canvas.height = H * devicePixelRatio;
    const ctx = canvas.getContext('2d');
    ctx.scale(devicePixelRatio, devicePixelRatio);
    ctx.clearRect(0, 0, W, H);

    const occupied = [];
    const cx = W / 2, cy = H / 2;

    for (let i = 0; i < sortedWords.length; i++) {
      const { word, size, count } = sortedWords[i];
      ctx.font = `${size}px InterVariable, Inter, system-ui, sans-serif`;
      const tw = ctx.measureText(word).width;
      const th = size;
      const color = COLORS[i % COLORS.length];

      // Archimedean spiral search
      let placed = false;
      for (let a = 0, r = 0; r < Math.max(W, H); a += 0.15, r = 0.04 * a) {
        const x = cx + r * Math.cos(a) - tw / 2;
        const y = cy + r * Math.sin(a) + th / 3;
        const rect = { x, y: y - th, w: tw, h: th };
        if (rect.x < 0 || rect.x + rect.w > W || rect.y < 0 || rect.y + rect.h > H) continue;
        const overlap = occupied.some(o =>
          rect.x < o.x + o.w && rect.x + rect.w > o.x &&
          rect.y < o.y + o.h && rect.y + rect.h > o.y
        );
        if (!overlap) {
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.75 + (count / maxCount) * 0.25;
          ctx.fillText(word, x, y);
          ctx.globalAlpha = 1;
          occupied.push(rect);
          placed = true;
          break;
        }
      }
    }
  }

  function submit() {
    const val = inputVal.trim();
    if (!val || myResponse || !isOpen) return;
    dispatch('respond', val);
    inputVal = '';
  }
</script>

<div class="space-y-4">
  <h2 class="text-xl font-semibold leading-snug mb-4" style="color: var(--heading)">{slide.question}</h2>

  {#if mode === 'participant'}
    {#if !myResponse}
      <div class="flex gap-2">
        <input
          class="input flex-1"
          type="text"
          placeholder={isOpen ? 'Type a word or phrase…' : 'Waiting for presenter…'}
          maxlength="40"
          bind:value={inputVal}
          disabled={!isOpen}
          on:keydown={e => e.key === 'Enter' && submit()}
        />
        <button class="btn-blue px-4" disabled={!isOpen || !inputVal.trim()} on:click={submit}>Send</button>
      </div>
    {:else}
      <div class="text-sm text-center" style="color: var(--text)">
        You said: <strong style="color: var(--heading)">{myResponse.value}</strong>
      </div>
    {/if}
  {/if}

  {#if sortedWords.length > 0}
    <div class="rounded-2xl p-2 relative" style="background: var(--surface); min-height: 200px">
      <canvas
        bind:this={canvas}
        class="w-full"
        style="height: 200px; display: block;"
      ></canvas>
    </div>
    {#if mode === 'presenter'}
      <p class="text-xs text-center" style="color: var(--text)">{responses.length} response{responses.length !== 1 ? 's' : ''}</p>
    {/if}
  {:else}
    <div class="rounded-2xl p-8 flex flex-col items-center justify-center gap-3" style="background: var(--surface); min-height: 200px">
      <svg class="w-10 h-10 opacity-30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <path stroke-linecap="round" stroke-linejoin="round" d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25S3 7.444 3 12c0 2.104.859 4.023 2.273 5.48.432.447.74 1.04.586 1.641a4.483 4.483 0 0 1-.923 1.785A5.969 5.969 0 0 0 6 21c1.282 0 2.47-.402 3.445-1.087.81.22 1.668.337 2.555.337Z" />
      </svg>
      <p class="text-sm text-center" style="color: var(--text)">
        {isOpen ? 'Words will appear as participants respond' : 'Open this slide to collect words'}
      </p>
    </div>
  {/if}
</div>
