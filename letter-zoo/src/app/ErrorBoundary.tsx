import { Component, type ReactNode } from 'react'
import { BigButton } from '../lib/BigButton'
import { AnimalArt } from '../view/AnimalArt'
import { IconArt } from '../view/IconArt'
import { S } from '../view/strings'

interface Props {
  onReset: () => void
  children: ReactNode
}

/** A bug in drawing must not leave the child with a blank screen and no way out. */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error(error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="screen error">
        <span className="error-art">
          <AnimalArt animal="cat" />
        </span>
        <BigButton
          className="icon"
          label={S.home}
          onClick={() => {
            this.props.onReset()
            this.setState({ failed: false })
          }}
        >
          <IconArt icon="home" />
        </BigButton>
      </div>
    )
  }
}
