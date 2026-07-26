/** WOW.js reveal configuration, shared by init and re-sync. */
export const WOW_CONFIG: WowOptions = {
  boxClass: 'wow',
  // animate.css v4 prefixes its classes with `animate__`.
  animateClass: 'animate__animated',
  offset: 40,
  mobile: true,
};

/** Per-card entrance stagger, kept short so a grid reveal feels snappy. */
export const CARD_STAGGER_MS = 45;
export const CARD_STAGGER_MAX = 5;

/** Cards above this index start out of view, so they can defer loading. */
export const EAGER_IMAGE_COUNT = 4;
