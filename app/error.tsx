'use client';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className='wrap'>
      <header className='page-head' role='alert'>
        <h1>Algo saiu do lugar.</h1>
        <p>Um erro inesperado aconteceu. Tente de novo; se continuar, volte mais tarde.</p>
        <button className='btn btn-pen' onClick={reset} style={{ marginTop: 20 }}>
          Tentar de novo
        </button>
      </header>
    </div>
  );
}
