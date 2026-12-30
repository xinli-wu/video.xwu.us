import { createContext } from 'react';

export interface ColorModeContextValue {
  toggleColorMode: () => void;
}

export const ColorModeContext = createContext<ColorModeContextValue>({
  toggleColorMode: () => {},
});
