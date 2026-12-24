'use client';

import { createContext, useContext, useMemo, useState } from 'react';
import type { MomentsStyle, MomentsStyleId } from '../types';
import { DEFAULT_STYLE_ID, getMomentsStyle } from '../utils/styles';

interface StyleSelection {
  /** The style to order: the chosen one, or the default until there is one */
  style: MomentsStyle;
  /** Null until the visitor chooses, so no style is marked as chosen for them */
  chosenId: MomentsStyleId | null;
  selectStyle: (id: MomentsStyleId) => void;
}

const StyleSelectionContext = createContext<StyleSelection | null>(null);

/** Holds the style chosen in the picker, which the order form orders */
export function StyleSelectionProvider({ children }: { children: React.ReactNode }) {
  const [chosenId, selectStyle] = useState<MomentsStyleId | null>(null);
  const value = useMemo(
    () => ({ style: getMomentsStyle(chosenId ?? DEFAULT_STYLE_ID), chosenId, selectStyle }),
    [chosenId],
  );
  return <StyleSelectionContext.Provider value={value}>{children}</StyleSelectionContext.Provider>;
}

export function useStyleSelection(): StyleSelection {
  const value = useContext(StyleSelectionContext);
  if (!value) throw new Error('useStyleSelection needs a StyleSelectionProvider');
  return value;
}
