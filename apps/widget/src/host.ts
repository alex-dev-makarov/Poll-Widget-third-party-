const script = document.currentScript as HTMLScriptElement | null;

if (script) {
  const origin = new URL(script.src).origin;
  
  window.addEventListener("message", (event) => {
    if (event.origin !== origin) return;

    const data = event.data as { type?: unknown; height?: unknown } | null;

    if (data?.type !== "poll-widget:resize" || typeof data.height !== "number")
      return;

    const frame = [...document.querySelectorAll("iframe")].find(
      (f) => f.contentWindow === event.source,
    );
    if (!frame) return;

    frame.style.height = `${Math.min(Math.max(data.height, 40), 2100)}px`;
  });
}
