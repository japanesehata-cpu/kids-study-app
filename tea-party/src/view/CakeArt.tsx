import type { ReactNode, Ref } from 'react'
import { CAKE_BOX, type Cake } from '../rules/cake'
import { CakeBase, ToppingArt } from './art'
import { percent, toppingLook } from './geometry'

/** A cake with the table around it; while it is being laid, `children` are its toppings. */
export function CakeArt({ cake, children, ref }: { cake: Cake; children?: ReactNode; ref?: Ref<HTMLDivElement> }) {
  return (
    <div className="cake-table" ref={ref}>
      <span className="cake" style={{ left: percent(CAKE_BOX.left), top: percent(CAKE_BOX.top), width: percent(CAKE_BOX.size), height: percent(CAKE_BOX.size) }}>
        <CakeBase color={cake.color} />
      </span>
      {children ??
        cake.toppings.map((topping, i) => (
          <span key={i} {...toppingLook(topping)}>
            <ToppingArt id={topping.id} />
          </span>
        ))}
    </div>
  )
}
