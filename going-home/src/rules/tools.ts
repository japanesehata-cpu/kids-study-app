/* What every tool is good for (docs/functional-design.md 3.3). A tool behaves the same way at
 * every place, so that what was learned at one can be thought through at the next. */

export const PLACES = ['river', 'cliff', 'rain', 'drop', 'hole'] as const
export type Place = (typeof PLACES)[number]

export const TOOLS = ['boat', 'ring', 'bridge', 'stairs', 'sprout', 'umbrella', 'slide', 'balloon'] as const
export type Tool = (typeof TOOLS)[number]

const GOOD_AT: Record<Tool, readonly Place[]> = {
  boat: ['river'],
  ring: ['river'],
  bridge: ['river', 'hole'],
  stairs: ['cliff', 'drop'],
  sprout: ['cliff'],
  umbrella: ['river', 'rain', 'drop'],
  slide: ['drop'],
  balloon: PLACES,
}

export const fits = (tool: Tool, place: Place): boolean => GOOD_AT[tool].includes(place)

/** A tool that works at a place: what the album collects. */
export type Way = `${Place}:${Tool}`
export const wayOf = (place: Place, tool: Tool): Way => `${place}:${tool}`

/** In the order of the album: everything for one place stands together. */
export const WAYS: readonly { place: Place; tool: Tool; way: Way }[] = PLACES.flatMap((place) =>
  TOOLS.filter((tool) => fits(tool, place)).map((tool) => ({ place, tool, way: wayOf(place, tool) })),
)
