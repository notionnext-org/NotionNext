import { createContext, useContext } from 'react'

export const ThemeGlobalEditorial = createContext({
  searchModal: { current: null },
  tocVisible: false,
  changeTocVisible: () => {}
})

export const useEditorialGlobal = () => useContext(ThemeGlobalEditorial)
