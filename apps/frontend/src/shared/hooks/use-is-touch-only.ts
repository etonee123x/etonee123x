import { useMediaQuery } from '@reactuses/core';

/** Uses the same initial value during SSR and hydration, then reads the pointer capability. */
export const useIsTouchOnly = () => {
  return useMediaQuery('(pointer: coarse) and (hover: none)', false);
};
