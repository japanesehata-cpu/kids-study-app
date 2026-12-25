/** When each guest cheers: one after the other, then all together. */
export const TOGETHER_MS = 2100
export const CHEERS = [0, 1, 2].map((i) => [500 + i * 480, TOGETHER_MS])
/** They have been seen; a tap meant for the bell would otherwise lead straight on. */
export const CELEBRATED_MS = 2600
