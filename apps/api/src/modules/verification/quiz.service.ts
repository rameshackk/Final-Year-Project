export interface QuizQuestion {
  id: number;
  question: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
  explanation: string;
}

// Assessment Question Bank across core skill domains
const QUESTION_BANK: Record<string, QuizQuestion[]> = {
  default: [
    {
      id: 1,
      question: 'Which of the following describes idempotent operations in REST architecture?',
      options: [
        { id: 'A', text: 'Operations that yield identical server state regardless of repetition' },
        { id: 'B', text: 'Operations that execute in constant O(1) time' },
        { id: 'C', text: 'Operations that bypass authentication' },
        { id: 'D', text: 'Operations that cannot fail' },
      ],
      correctOptionId: 'A',
      explanation: 'An idempotent HTTP method produces the same result on the server whether called once or multiple times.',
    },
    {
      id: 2,
      question: 'In statistical trust estimation, what is the primary benefit of the Wilson score interval over raw mean averages?',
      options: [
        { id: 'A', text: 'It ignores negative reviews completely' },
        { id: 'B', text: 'It prevents low-volume 5.0 ratings from artificially outranking high-volume 4.8 ratings' },
        { id: 'C', text: 'It runs faster on CPUs' },
        { id: 'D', text: 'It requires zero mathematical parameters' },
      ],
      correctOptionId: 'B',
      explanation: 'The Wilson lower bound calculates a conservative 95% confidence lower bound, penalizing small sample sizes.',
    },
    {
      id: 3,
      question: 'What is the purpose of append-only ledgers in credit systems?',
      options: [
        { id: 'A', text: 'To encrypt user emails' },
        { id: 'B', text: 'To guarantee full transaction auditability and prevent direct balance tampering' },
        { id: 'C', text: 'To compress database backups' },
        { id: 'D', text: 'To replace relational foreign keys' },
      ],
      correctOptionId: 'B',
      explanation: 'Append-only ledgers ensure every credit change is an immutable transaction that can be reconstructed.',
    },
    {
      id: 4,
      question: 'In vector embeddings and semantic search, what does cosine similarity measure?',
      options: [
        { id: 'A', text: 'The Euclidean distance between two points' },
        { id: 'B', text: 'The cosine of the angle between two high-dimensional vectors' },
        { id: 'C', text: 'The character count similarity' },
        { id: 'D', text: 'The compression ratio' },
      ],
      correctOptionId: 'B',
      explanation: 'Cosine similarity measures directional orientation rather than vector magnitude in embedding space.',
    },
    {
      id: 5,
      question: 'What does an escrow lock state accomplish in peer-to-peer exchange?',
      options: [
        { id: 'A', text: 'Permanently burns the credits' },
        { id: 'B', text: 'Temporarily reserves credits so they cannot be double-spent until session confirmation' },
        { id: 'C', text: 'Transfers money directly to the platform admin' },
        { id: 'D', text: 'Sends an email to everyone' },
      ],
      correctOptionId: 'B',
      explanation: 'Escrow holds funds securely until service completion or dispute resolution.',
    },
  ],
};

export class QuizService {
  getQuizForSkill(skillName: string, _proficiency: number) {
    const questions = QUESTION_BANK[skillName] || QUESTION_BANK.default;
    
    // Shuffle questions and omit correct answers from client payload
    const shuffled = [...questions].sort(() => 0.5 - Math.random());
    const clientQuestions = shuffled.map((q) => ({
      id: q.id,
      question: q.question,
      options: q.options,
    }));

    return {
      totalQuestions: clientQuestions.length,
      passingScorePct: 70,
      questions: clientQuestions,
    };
  }

  evaluateAnswers(skillName: string, userAnswers: Record<number, string>) {
    const questions = QUESTION_BANK[skillName] || QUESTION_BANK.default;
    let correctCount = 0;

    const breakdown = questions.map((q) => {
      const selected = userAnswers[q.id];
      const isCorrect = selected === q.correctOptionId;
      if (isCorrect) correctCount++;
      return {
        questionId: q.id,
        question: q.question,
        selectedOption: selected,
        correctOption: q.correctOptionId,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const scorePct = Math.round((correctCount / questions.length) * 100);
    const passed = scorePct >= 70;

    return {
      scorePct,
      passed,
      correctCount,
      totalCount: questions.length,
      breakdown,
    };
  }
}

export const quizService = new QuizService();
