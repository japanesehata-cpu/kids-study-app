import { useState } from 'react'
import { BigButton } from '../lib/BigButton'
import { loadSave } from '../state/save'
import { Backdrop } from './Backdrop'
import { DressArt } from './DressArt'
import { Header } from './Header'
import { IconArt } from './IconArt'
import { S } from './strings'

const PAGE = 6

/** All the dresses of her own, the newest first. */
export function ClosetScreen({ onHome }: { onHome: () => void }) {
  const [closet] = useState(() => [...loadSave().closet].reverse())
  const [page, setPage] = useState(0)
  const pages = Math.max(1, Math.ceil(closet.length / PAGE))
  const shown = closet.slice(page * PAGE, (page + 1) * PAGE)
  return (
    <div className="screen closet">
      <Backdrop name="workshop" />
      <Header onHome={onHome} />
      <div className="dresses">
        {Array.from({ length: PAGE }, (_, i) => (
          <span key={`${page}-${i}`} className={`hanger${shown[i] ? '' : ' bare'}`}>
            {shown[i] && <DressArt wearer="coco" colors={shown[i]} />}
          </span>
        ))}
      </div>
      <div className="pager">
        <BigButton className={`icon${page > 0 ? '' : ' gone'}`} label={S.before} onClick={() => setPage(page - 1)}>
          <IconArt icon="arrow" back />
        </BigButton>
        <BigButton className={`icon${page < pages - 1 ? '' : ' gone'}`} label={S.after} onClick={() => setPage(page + 1)}>
          <IconArt icon="arrow" />
        </BigButton>
      </div>
    </div>
  )
}
