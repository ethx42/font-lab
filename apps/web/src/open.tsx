import { StrictMode } from 'react'
import { App } from './App'

/** The page as it is drawn, and the way back from what was begun for it. */
export const openPage = () => ({ stop: () => {}, page: <StrictMode><App /></StrictMode> })
