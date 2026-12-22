import type { SVGProps } from 'react'

const I = ({ d, ...p }: { d: string } & SVGProps<SVGSVGElement>) => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d={d} />
  </svg>
)

export const Undo = () => <I d="M5.5 4 2.5 7l3 3M3 7h6.5a3.5 3.5 0 0 1 0 7H8" />
export const Redo = () => <I d="M10.5 4l3 3-3 3M13 7H6.5a3.5 3.5 0 0 0 0 7H8" />
export const Search = () => <I d="M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10Zm3.6-1.4L14 14" />
export const Chevron = () => <I d="m4.5 6 3.5 3.5L11.5 6" width="12" height="12" />
export const Reset = () => <I d="M3 8a5 5 0 1 0 1.5-3.5M3 3v2.5h2.5" width="12" height="12" />
export const Play = () => <I d="M5 3.5v9l7-4.5z" />
export const Pause = () => <I d="M5.5 3.5v9M10.5 3.5v9" />
export const Plus = () => <I d="M8 3v10M3 8h10" />
export const Trash = () => <I d="M3 4.5h10M6.5 4.5v-2h3v2M4.5 4.5l.6 9h5.8l.6-9M7 7v4M9 7v4" />
export const Check = () => <I d="m3.5 8.5 3 3 6-7" />
export const X = () => <I d="M4 4l8 8M12 4l-8 8" />
export const Sun = () => <I d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1" />
export const Moon = () => <I d="M13 9.5A5.5 5.5 0 0 1 6.5 3a5.5 5.5 0 1 0 6.5 6.5Z" />
export const PanelLeft = () => <I d="M2.5 3.5h11v9h-11zM6 3.5v9" />
export const Agent = () => <I d="M8 2.5v2M8 11.5v2M2.5 8h2M11.5 8h2M4.2 4.2l1.4 1.4M10.4 10.4l1.4 1.4M4.2 11.8l1.4-1.4M10.4 5.6l1.4-1.4" />
export const Slant = () => <I d="M7 3h5M4 13h5M9.5 3l-3 10" />
export const Copy = () => <I d="M5.5 5.5h7v7h-7zM3.5 10.5v-7h7" />
export const Download = () => <I d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" />
export const Eye = () => <I d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Zm6.5 2a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
export const Brood = () => <I d="M2.5 2.5h3v3h-3zM6.5 2.5h3v3h-3zM10.5 2.5h3v3h-3zM2.5 6.5h3v3h-3zM6.5 6.5h3v3h-3zM10.5 6.5h3v3h-3zM2.5 10.5h3v3h-3zM6.5 10.5h3v3h-3zM10.5 10.5h3v3h-3z" />
export const Dice = () => <I d="M3 3h10v10H3zM6 6h.01M10 10h.01M10 6h.01M6 10h.01" />
export const Camera = () => <I d="M2.5 5.5h2l1-1.5h5l1 1.5h2v7h-11zM8 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
export const Link = () => <I d="M7 9a2.5 2.5 0 0 0 3.5 0l2-2A2.5 2.5 0 0 0 9 3.5l-.5.5M9 7a2.5 2.5 0 0 0-3.5 0l-2 2A2.5 2.5 0 0 0 7 12.5l.5-.5" />
export const Cursor = () => <I d="M4 2.5v10l2.8-2.6 1.8 3.9 1.7-.8-1.8-3.8 3.7-.3z" />
export const Pen = () => <I d="M3 13l1.2-5L10 2.5 13.5 6 8 11.8zM3 13l4-4M8.3 7.7h.01" />
export const Stroke = () => <I d="M2.5 11.5c2-7 4-7 5.5-3.5s3.5 3.5 5.5-3.5M2.5 11.5h.01M13.5 4.5h.01" strokeWidth="2" />
export const Rect = () => <I d="M3 4h10v8H3z" />
export const Ellipse = () => <I d="M8 12.5c3 0 5.5-2 5.5-4.5S11 3.5 8 3.5 2.5 5.5 2.5 8 5 12.5 8 12.5Z" />
export const Image = () => <I d="M2.5 3.5h11v9h-11zM2.5 10.5l3-3 3 3 2-2 3 3M10.5 6h.01" />
export const FlipH = () => <I d="M8 2.5v11M6 5v6H2zM10 5v6h4z" width="14" height="14" />
export const FlipV = () => <I d="M2.5 8h11M5 6h6V2zM5 10h6v4z" width="14" height="14" />
export const Mark = () => (
  <svg width="14" height="14" viewBox="0 0 32 32" aria-hidden="true">
    <path d="M7 26V6h3.6v20zM13 26c0-7.6 4.6-11.5 12-11.5v3.6c-5 0-8.4 2.6-8.4 7.9z" fill="var(--cyan)" />
  </svg>
)
