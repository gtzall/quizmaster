import { rua, servir } from '@/components/site/cena';

export const dynamic = 'force-static';
export const GET = () => servir(rua());
