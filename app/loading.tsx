import { QuestionSkeleton } from '@/components/quiz/States';

export default function Loading() {
  return (
    <div className='wrap'>
      <div className='page-head'>
        <div className='skel' style={{ height: 64, width: 'min(520px, 80%)' }} />
      </div>
      <QuestionSkeleton />
    </div>
  );
}
