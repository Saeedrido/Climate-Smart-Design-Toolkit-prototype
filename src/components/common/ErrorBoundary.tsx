import { Component, ErrorInfo, ReactNode } from 'react'

interface Props {
  children: ReactNode
  fallback?: (error: Error, reset: () => void) => ReactNode
}

interface State {
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(_error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', errorInfo)
  }

  reset = () => {
    this.setState({ error: null })
  }

  render() {
    if (this.state.error) {
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.reset)
      }
      return (
        <div className="flex flex-col items-center justify-center p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M60 12V9c0-2.21-1.79-4-4-4H9c-2.21 0-4 1.79-4 4v12c0 2.21 1.79 4 4 4h47c2.21 0 4-1.79 4-4z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M60 18H9" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-navy-900 mb-2">Something went wrong</h2>
          <p className="text-sm text-neutral-500 mb-6">
            {this.state.error.message}
          </p>
          <button
            onClick={this.reset}
            className="px-4 py-2 bg-navy-900 text-white rounded-lg text-sm font-medium hover:bg-navy-800 transition-colors"
          >
            Try again
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
