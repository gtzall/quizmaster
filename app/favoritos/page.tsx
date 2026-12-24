import { FavoritosClient } from '@/components/favoritos/FavoritosClient';
import { pageMeta } from '@/lib/site';

export const metadata = { ...pageMeta('Favoritos', 'As provas, as questões e os quizzes que você marcou com a fita.', '/favoritos'), robots: { index: false } };

/** Asks for the cards while the scripts are still on their way. The page is the same for everyone, so it also opens without internet. */
const CEDO = `try{window.__qmFavoritos=fetch('/api/favoritos/cartoes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({conta:true,chaves:JSON.parse(localStorage.getItem('qm.favoritos.v1')||'[]').map(function(f){return f.k})})}).then(function(r){return r.ok?r.json():null},function(){return null})}catch(e){}`;

export default function FavoritosPage() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: CEDO }} />
      <FavoritosClient />
    </>
  );
}
