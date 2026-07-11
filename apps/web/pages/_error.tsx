import type { NextPageContext } from 'next';

interface ErrorPageProps {
  statusCode?: number;
}

function ErrorPage({ statusCode }: ErrorPageProps) {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#030712',
      color: 'white',
      fontFamily: 'system-ui, sans-serif',
      flexDirection: 'column',
      textAlign: 'center',
      padding: '1rem'
    }}>
      <h1 style={{ fontSize: '4rem', fontWeight: 900, marginBottom: '0.5rem' }}>
        {statusCode || 'Error'}
      </h1>
      <p style={{ color: '#9ca3af', fontSize: '1rem' }}>
        {statusCode === 404
          ? 'Page not found.'
          : statusCode === 500
          ? 'Internal server error.'
          : 'An unexpected error occurred.'}
      </p>
      <a
        href="/"
        style={{
          marginTop: '1.5rem',
          padding: '0.75rem 1.5rem',
          background: '#4f46e5',
          color: 'white',
          borderRadius: '0.75rem',
          textDecoration: 'none',
          fontWeight: 600,
          fontSize: '0.875rem'
        }}
      >
        Return Home
      </a>
    </div>
  );
}

ErrorPage.getInitialProps = ({ res, err }: NextPageContext) => {
  const statusCode = res?.statusCode ?? err?.statusCode ?? 404;
  return { statusCode };
};

export default ErrorPage;
