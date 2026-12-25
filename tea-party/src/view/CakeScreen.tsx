import { useRef, useState } from 'react'
import { TOPPINGS, TOPPINGS_MAX, settle, type Cake, type Place, type ToppingId } from '../rules/cake'
import { Room } from './Room'
import { ToppingArt } from './art'
import { CakeArt } from './CakeArt'
import { Carried } from './Carried'
import { centreOf, toppingLook } from './geometry'
import { GuideHand, type Gesture } from './GuideHand'
import { PartyHeader } from './PartyHeader'
import { Bell } from './PartyScreen'
import { playBell, playBoing, playPlace, playTakeOff } from './sounds'
import { S, TOPPING_NAMES } from './strings'
import { createTouches } from './useCarry'
import { useIdleHint } from './useIdleHint'
import { Visitor } from './Visitor'

interface Props {
  cake: Cake
  onAdd: (id: ToppingId, at?: Place) => void
  onMove: (index: number, at: Place | null) => void
  onDone: () => void
  onHome: () => void
}

/** Nothing to count here and nothing to get right. */
export function CakeScreen({ cake, onAdd, onMove, onDone, onHome }: Props) {
  const [touches] = useState(createTouches)
  const cakeRef = useRef<HTMLDivElement>(null)
  const { toppings } = cake
  const hint = useIdleHint(String(toppings.length))
  const gesture: Gesture | null = !hint ? null : toppings.length === 0 ? { kind: 'carry', from: '[data-topping="strawberry"]', to: '.cake' } : { kind: 'tap', at: '.party-bell' }

  const placeOf = (id: ToppingId, el: HTMLElement) => {
    const box = cakeRef.current?.getBoundingClientRect()
    if (!box?.width) return null
    const { x, y } = centreOf(el)
    return settle(id, { x: (x - box.left) / box.width, y: (y - box.top) / box.height })
  }
  const add = (id: ToppingId, at?: Place) => {
    if (toppings.length >= TOPPINGS_MAX) {
      playBoing()
      return false
    }
    playPlace(toppings.length % 7)
    onAdd(id, at)
    return true
  }

  return (
    <div className="screen party cake-making">
      <PartyHeader onHome={onHome}>
        {/* Up here, where nothing on the table can cover it. */}
        <Bell
          onRing={() => {
            playBell()
            onDone()
          }}
        />
      </PartyHeader>
      <div className="cake-place">
        <Room className="cake-room" />
        <div className="cake-scene">
          <div className="cake-guests">
            {cake.guests.map((guest, i) => (
              <span key={i} className="cake-guest">
                <Visitor guest={guest} />
              </span>
            ))}
          </div>
          <CakeArt cake={cake} ref={cakeRef}>
            {toppings.map((topping, i) => (
              <Carried
                key={i}
                touches={touches}
                slack={6}
                {...toppingLook(topping)}
                label={S.placed(TOPPING_NAMES[topping.id])}
                onTap={() => {}}
                onDrop={(el) => {
                  const at = placeOf(topping.id, el)
                  if (!at) playTakeOff()
                  onMove(i, at)
                  return true
                }}
              >
                <ToppingArt id={topping.id} />
              </Carried>
            ))}
          </CakeArt>
        </div>
      </div>
      <div className="party-tray-place">
        <div className="party-tray cake-tray">
          {TOPPINGS.map((id) => (
            <Carried
              key={id}
              touches={touches}
              className="party-treat"
              label={TOPPING_NAMES[id]}
              data={{ 'data-topping': id }}
              onTap={() => add(id)}
              onDrop={(el) => {
                const at = placeOf(id, el)
                return at !== null && add(id, at)
              }}
            >
              <ToppingArt id={id} />
            </Carried>
          ))}
        </div>
      </div>
      {gesture && <GuideHand key={JSON.stringify(gesture)} gesture={gesture} />}
    </div>
  )
}
