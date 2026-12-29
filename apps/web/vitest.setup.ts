// jsdom has no layout, so it has no ResizeObserver. Radix needs one to mount.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
