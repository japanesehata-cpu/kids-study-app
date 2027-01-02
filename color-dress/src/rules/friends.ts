/* Who comes to the ball (docs/functional-design.md 3.13): one more every time. */
export const FRIENDS = ['strawberryFairy', 'flowerFairy', 'ballerina', 'bubbleFairy', 'shoemaker', 'sunFairy', 'mermaid', 'grapeWitch', 'angel', 'starWizard', 'smallPrincess', 'rainbowQueen'] as const
export type Friend = (typeof FRIENDS)[number]

/** So many fit in front of the dancers. */
export const PLACES = 5

/** The friends at the nth ball (from 1), the newest first. Once everybody has come, they take
 * turns. */
export const friendsAt = (ball: number): Friend[] => Array.from({ length: Math.min(ball, PLACES) }, (_, i) => FRIENDS[(ball - 1 - i) % FRIENDS.length])

export const isNewAt = (ball: number): boolean => ball >= 1 && ball <= FRIENDS.length
