import { AccountClient } from '@/components/account/AccountClient';
import { pageMeta } from '@/lib/site';

export const metadata = { ...pageMeta('Você', 'Seu personagem, suas conquistas, o acerto por área e o histórico.', '/conta'), robots: { index: false } };

/** Asks who is here, and then for what is theirs, while the scripts are still on their way. Read by `adiantada`. */
const CEDO = `try{(function(){var c=window.__qmCedo={},j=function(u){return fetch(u).then(function(r){return r.ok?r.json():null}).catch(function(){return null})},e=c['/api/auth/me']=j('/api/auth/me');['/api/progress','/api/perfil','/api/revisao','/api/favoritos'].forEach(function(u){c[u]=e.then(function(d){return d&&d.user?j(u):null})})})()}catch(e){}`;

export default function ContaPage() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: CEDO }} />
      <AccountClient />
    </>
  );
}
