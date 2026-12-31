import { StrictMode } from 'react'
import { App } from './App'
import { startPage } from './lib/page'

/** Begins what lives as long as the tab, and gives what is drawn, which may break. */
export const openPage = () => ({ stop: startPage(), page: <StrictMode><App /></StrictMode> })
