import { Component, type ReactNode } from 'react'
import { BigButton } from '../shared/BigButton'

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
        <p>ちょっと ひとやすみ</p>
        <BigButton
          className="main"
          onClick={() => {
            this.props.onReset()
            this.setState({ failed: false })
          }}
        >
          おうちへ
        </BigButton>
      </div>
    )
  }
}
