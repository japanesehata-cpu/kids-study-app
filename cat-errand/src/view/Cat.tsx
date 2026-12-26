import { PictureArt } from './PictureArt'
import type { Pose } from './pictures'

export const Cat = ({ pose }: { pose: Pose }) => <PictureArt name={`cat-${pose}`} emoji="🐱" className="cat" />
