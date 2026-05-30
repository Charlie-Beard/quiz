<script>
  import { onMount } from 'svelte';
  export let code = '';
  export let size = 180;

  let canvas;
  let QRCode;
  let mounted = false;

  onMount(async () => {
    const mod = await import('qrcode');
    QRCode = mod.default;
    mounted = true;
    renderQR();
  });

  $: if (mounted && code) renderQR();

  function renderQR() {
    if (!canvas || !QRCode || !code) return;
    const url = `${window.location.origin}${window.location.pathname.replace(/\/(present|join).*/, '')}/join/${code}`;
    QRCode.toCanvas(canvas, url, {
      width: size,
      margin: 1,
      color: { dark: '#073642', light: '#FDF6E3' },
    });
  }
</script>

<canvas bind:this={canvas} width={size} height={size} class="rounded-xl"></canvas>
