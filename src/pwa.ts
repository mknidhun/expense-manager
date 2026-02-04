export function registerPwa() {
  // `virtual:pwa-register` is injected by vite-plugin-pwa at build time.
  // We keep this as a small wrapper so the rest of the app doesn't need to
  // care whether PWA is enabled.
  // eslint-disable-next-line @typescript-eslint/no-floating-promises
  import('virtual:pwa-register')
    .then(({ registerSW }) => registerSW({ immediate: true }))
    .catch(() => {});
}

