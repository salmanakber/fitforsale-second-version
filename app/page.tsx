'use client';

import { StepByStepQuiz } from '@/components/step-by-step-quiz';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();

  const handleQuizSubmit = async (answers: any) => {
    try {
      const response = await fetch('/api/submit-survey', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(answers),
      });

      if (!response.ok) throw new Error('Senden fehlgeschlagen');

      const data = await response.json();
      const email = data?.email || '';
      const smId = data?.submissionId || '';

      // Use query params and encode the email
      router.push(`/quiz/thank-you?submissionId=${smId}&email=${encodeURIComponent(email)}`);
    } catch (error) {
      console.error('Error submitting survey:', error);
      alert('Senden fehlgeschlagen. Bitte versuchen Sie es erneut.');
    }
  };

  return (
    <main className="min-h-screen bg-background">
      <StepByStepQuiz onSubmit={handleQuizSubmit} />
    </main>
  );
}
