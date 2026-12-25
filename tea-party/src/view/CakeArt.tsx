import type { ReactNode, Ref } from 'react'
import type { Cake } from '../rules/cake'
import { CakeBase, ToppingArt } from './art'

/** A finished cake; while it is being decorated, `children` are its toppings. */
export function CakeArt({ cake, children, ref }: { cake: Cake; children?: ReactNode; ref?: Ref<HTMLDivElement> }) {
  return (
    <div className="cake" ref={ref}>
      <CakeBase color={cake.color} />
      {children ??
        cake.toppings.map(({ id, x, y }, i) => (
          <span key={i} className="cake-topping" style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>
            <ToppingArt id={id} />
          </span>
        ))}
    </div>
  )
}
