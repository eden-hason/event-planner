'use client';

import { createContext, useContext, useMemo, useState } from 'react';
import type { MomentsStyle, MomentsStyleId } from '../types';
import { DEFAULT_STYLE_ID, getMomentsStyle } from '../utils/styles';

interface StyleSelection {
  style: MomentsStyle;
  selectStyle: (id: MomentsStyleId) => void;
}

const StyleSelectionContext = createContext<StyleSelection | null>(null);

/** Holds the style chosen in the picker, which the order form orders */
export function StyleSelectionProvider({ children }: { children: React.ReactNode }) {
  const [styleId, selectStyle] = useState<MomentsStyleId>(DEFAULT_STYLE_ID);
  const value = useMemo(() => ({ style: getMomentsStyle(styleId), selectStyle }), [styleId]);
  return <StyleSelectionContext.Provider value={value}>{children}</StyleSelectionContext.Provider>;
}

export function useStyleSelection(): StyleSelection {
  const value = useContext(StyleSelectionContext);
  if (!value) throw new Error('useStyleSelection needs a StyleSelectionProvider');
  return value;
}
