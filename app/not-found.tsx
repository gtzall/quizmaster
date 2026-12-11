import Link from 'next/link';

export default function NotFound() {
  return (
    <div className='wrap'>
      <header className='page-head'>
        <p className='hand' style={{ fontSize: 40, color: 'var(--red)', transform: 'rotate(-4deg)', margin: 0 }}>
          questão anulada
        </p>
        <h1>Esta página não existe.</h1>
        <p>O endereço pode ter mudado, ou o quiz é privado. Volte para o começo e escolha um modo.</p>
        <Link className='btn btn-pen' href='/' style={{ marginTop: 20 }}>
          Ir para o início
        </Link>
      </header>
    </div>
  );
}
