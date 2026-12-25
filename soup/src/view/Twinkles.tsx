const PLACES = [[28, 40], [172, 52], [22, 128], [180, 120], [40, 196], [164, 196]]

/** Around a friend from a soup of one single ingredient. In the units of its drawing, 200 x 220. */
export function Twinkles() {
  return PLACES.map(([x, y], i) => (
    <path key={i} className="soup-twinkle" style={{ animationDelay: `${i * 0.23}s` }} d={`M${x} ${y - 13}l3.5 9.5 9.5 3.5-9.5 3.5-3.5 9.5-3.5-9.5-9.5-3.5 9.5-3.5z`} fill="#fff6c2" stroke="#ffc93c" strokeWidth={2} />
  ))
}
