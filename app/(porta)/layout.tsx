import { Door } from '@/components/account/Door';

/** Shared, so going from one to the other keeps what was typed and the class walks across. */
export default function PortaLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Door />
      {children}
    </>
  );
}
