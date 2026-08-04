import React from 'react';
import styles from './ErrorBoundary.module.css';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // In production, send this to a real error-tracking service
    // (Sentry, etc.) instead of just logging it.
    console.error('Unhandled error in the app:', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className={styles.container}>
          <p className={styles.title}>Something went wrong</p>
          <p className={styles.subtitle}>The app hit an unexpected error. Reloading usually fixes it.</p>
          <button className={styles.button} onClick={this.handleReload}>
            Reload App
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
