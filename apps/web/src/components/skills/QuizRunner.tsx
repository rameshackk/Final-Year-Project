import { useState, useEffect } from 'react';
import { skillsApi, QuizResponse, QuizSubmitResult } from '../../features/skills/skillsApi.js';
import { Award, X, CheckCircle2, AlertCircle, ArrowRight, RotateCcw } from 'lucide-react';

interface QuizRunnerProps {
  skillId: string;
  skillName: string;
  isOpen: boolean;
  onClose: () => void;
  onPassed?: () => void;
}

export function QuizRunner({ skillId, skillName, isOpen, onClose, onPassed }: QuizRunnerProps) {
  const [quizData, setQuizData] = useState<QuizResponse | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [result, setResult] = useState<QuizSubmitResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && skillId) {
      setIsLoading(true);
      setResult(null);
      setSelectedAnswers({});
      setCurrentQuestionIndex(0);
      skillsApi
        .getQuiz(skillId)
        .then((data) => setQuizData(data))
        .catch((err) => console.error('Failed to load quiz:', err))
        .finally(() => setIsLoading(false));
    }
  }, [isOpen, skillId]);

  if (!isOpen) return null;

  const currentQ = quizData?.questions[currentQuestionIndex];
  const totalQ = quizData?.questions.length || 0;
  const isLastQuestion = currentQuestionIndex === totalQ - 1;

  const handleSelectOption = (questionId: number, optionId: string) => {
    setSelectedAnswers({
      ...selectedAnswers,
      [questionId]: optionId,
    });
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const res = await skillsApi.submitQuiz(skillId, selectedAnswers);
      setResult(res);
      if (res.passed) {
        onPassed?.();
      }
    } catch (err) {
      console.error('Quiz submission error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-ink/50 backdrop-blur-xs p-4">
      <div className="modal-panel bg-paper-pure border border-slate-border rounded-card max-w-xl w-full p-6 shadow-overlay relative animate-in fade-in zoom-in-95 duration-150">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-btn text-slate hover:text-ink hover:bg-paper-subtle transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center space-x-2 text-exchange mb-1">
          <Award className="w-5 h-5" />
          <span className="text-xs font-semibold uppercase tracking-wider">AI Skill Assessment (Tier 3)</span>
        </div>
        <h2 className="font-display font-bold text-lg text-ink">
          {skillName} Competence Evaluation
        </h2>
        <p className="text-xs text-slate mt-0.5 mb-5">
          Pass with ≥ 70% to achieve Tier 3 status and activate your skill listings.
        </p>

        {isLoading ? (
          <div className="py-12 text-center text-xs text-slate">
            Generating assessment questions with AI...
          </div>
        ) : result ? (
          /* Results View */
          <div className="space-y-5">
            <div
              className={`p-6 rounded-card text-center space-y-2 ${
                result.passed ? 'bg-exchange-light text-exchange' : 'bg-alert-light text-alert'
              }`}
            >
              {result.passed ? (
                <>
                  <CheckCircle2 className="w-10 h-10 mx-auto" />
                  <div className="font-display font-bold text-lg">
                    Assessment Passed! ({result.scorePct}%)
                  </div>
                  <p className="text-xs text-slate">
                    Congratulations! Your competence for <strong>{skillName}</strong> is verified at Tier 3 ($V = 1.00$).
                  </p>
                </>
              ) : (
                <>
                  <AlertCircle className="w-10 h-10 mx-auto" />
                  <div className="font-display font-bold text-lg">
                    Score: {result.scorePct}% (Passing: 70%)
                  </div>
                  <p className="text-xs text-slate">
                    You answered {result.correctCount} of {result.totalCount} correctly. You can re-attempt or upload a certificate.
                  </p>
                </>
              )}
            </div>

            {/* Questions review */}
            <div className="max-h-60 overflow-y-auto space-y-2 pr-1 text-xs">
              {result.breakdown.map((item, idx) => (
                <div key={idx} className="p-3 bg-paper-subtle border border-slate-border rounded-btn space-y-1">
                  <div className="font-medium text-ink">
                    {idx + 1}. {item.question}
                  </div>
                  <div className="flex items-center space-x-2 text-[11px]">
                    <span className={item.isCorrect ? 'text-exchange font-semibold' : 'text-alert font-semibold'}>
                      {item.isCorrect ? '✓ Correct' : `✗ Incorrect (Selected: ${item.selectedOption})`}
                    </span>
                    {!item.isCorrect && (
                      <span className="text-slate">· Correct Answer: {item.correctOption}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end space-x-3 pt-3 border-t border-slate-border">
              {!result.passed && (
                <button
                  onClick={() => setResult(null)}
                  className="btn-secondary text-xs flex items-center space-x-1.5 py-2 px-3"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retry Quiz</span>
                </button>
              )}
              <button
                onClick={onClose}
                className="btn-primary text-xs py-2 px-4"
              >
                Close Assessment
              </button>
            </div>
          </div>
        ) : currentQ ? (
          /* Active Question View */
          <div className="space-y-5">
            {/* Progress indicator */}
            <div className="flex items-center justify-between text-xs text-slate">
              <span>Question {currentQuestionIndex + 1} of {totalQ}</span>
              <span className="tabular-nums font-semibold text-exchange">
                {Math.round(((currentQuestionIndex + 1) / totalQ) * 100)}%
              </span>
            </div>
            <div className="w-full bg-paper-subtle h-1.5 rounded-full overflow-hidden border border-slate-border/50">
              <div
                className="bg-exchange h-full transition-all duration-300"
                style={{ width: `${((currentQuestionIndex + 1) / totalQ) * 100}%` }}
              />
            </div>

            {/* Question Text */}
            <div className="p-4 bg-paper-subtle border border-slate-border rounded-card">
              <p className="text-sm font-semibold text-ink leading-relaxed">
                {currentQ.question}
              </p>
            </div>

            {/* Options List */}
            <div className="space-y-2">
              {currentQ.options.map((opt) => {
                const isSelected = selectedAnswers[currentQ.id] === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => handleSelectOption(currentQ.id, opt.id)}
                    className={`w-full text-left p-3 rounded-btn border text-xs font-medium transition-all flex items-center space-x-3 ${
                      isSelected
                        ? 'bg-exchange-light text-exchange border-exchange ring-1 ring-exchange'
                        : 'bg-paper-pure border-slate-border text-ink hover:bg-paper-subtle'
                    }`}
                  >
                    <span className="w-6 h-6 rounded-full border border-slate-border flex items-center justify-center font-bold text-xs shrink-0">
                      {opt.id}
                    </span>
                    <span>{opt.text}</span>
                  </button>
                );
              })}
            </div>

            {/* Nav Footer */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-border">
              <button
                type="button"
                disabled={currentQuestionIndex === 0}
                onClick={() => setCurrentQuestionIndex((prev) => prev - 1)}
                className="btn-secondary text-xs py-2 px-3 disabled:opacity-40"
              >
                Previous
              </button>

              {isLastQuestion ? (
                <button
                  type="button"
                  disabled={isSubmitting || Object.keys(selectedAnswers).length < totalQ}
                  onClick={handleSubmit}
                  className="btn-primary text-xs py-2 px-4 disabled:opacity-40"
                >
                  {isSubmitting ? 'Grading Answers...' : 'Submit Assessment'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCurrentQuestionIndex((prev) => prev + 1)}
                  className="btn-primary text-xs flex items-center space-x-1.5 py-2 px-4"
                >
                  <span>Next Question</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
