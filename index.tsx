import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './public/animations.css';
import './public/entrada-animacao.css';
import './public/melhorias.css';

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, any> {
  // @ts-ignore
  public state: any;
  // @ts-ignore
  public props: any;
  
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errInfo: any) {
    console.error("ErrorBoundary caught an error", error, errInfo);
  }

  render() {
    if (this.state?.hasError) {
      return (
        <div style={{ padding: 20, color: 'red', fontFamily: 'sans-serif' }}>
          <h2>Erro Crítico na Renderização</h2>
          <pre style={{ background: '#ffeeee', padding: 10, borderRadius: 4 }}>
            {(this.state?.error as Error)?.toString()}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);