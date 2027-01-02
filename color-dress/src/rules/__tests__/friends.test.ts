import { expect, it } from 'vitest'
import { FRIENDS, PLACES, friendsAt, isNewAt } from '../friends'

it('brings one more friend to every ball, and everybody by turns after that', () => {
  const met = new Set<string>()
  for (let ball = 1; ball <= FRIENDS.length; ball++) {
    const friends = friendsAt(ball)
    expect(isNewAt(ball)).toBe(true)
    expect(met.has(friends[0])).toBe(false)
    friends.forEach((friend) => met.add(friend))
    expect(met.size).toBe(ball)
    expect(friends).toHaveLength(Math.min(ball, PLACES))
  }
  expect(isNewAt(FRIENDS.length + 1)).toBe(false)
  for (let ball = 1; ball < 40; ball++) expect(new Set(friendsAt(ball)).size).toBe(Math.min(ball, PLACES))
})
