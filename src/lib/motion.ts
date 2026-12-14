// Motion tokens derived from the craft reference videos:
// - Ease-out for entrances
// - Ease-in-out for on-screen moves
// - Exits ~20% shorter than entrances
// - 30ms stagger for list rows, 50ms trailing settle for details
// - Popovers start at scale 0.95 -> 1
// - Buttons scale to 0.97 on press
// - No bouncy wobble on everyday UI transitions

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_IN_OUT = [0.4, 0, 0.2, 1] as const;

export const DURATION_ENTER = 0.26;
export const DURATION_EXIT = 0.2; // ~23% shorter than enter
export const DURATION_DROPDOWN = 0.2; // within 150-250ms
export const DURATION_STAGE_ENTER = 0.48;
export const DURATION_STAGE_EXIT = 0.36; // ~25% shorter than enter

export const STAGGER_ROW = 0.03; // 30ms
export const DETAIL_TRAIL = 0.05; // 50ms

export const BUTTON_TAP = {
  scale: 0.97,
  transition: { duration: 0.12, ease: EASE_OUT },
};

export const POPOVER_VARIANTS = {
  initial: { opacity: 0, scale: 0.95, y: -4 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: DURATION_DROPDOWN, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: -3,
    transition: { duration: DURATION_DROPDOWN * 0.78, ease: EASE_OUT },
  },
};

export const ERROR_SHAKE = {
  x: [0, -7, 6, -4, 2, 0],
  transition: { duration: 0.38, ease: EASE_IN_OUT },
};
