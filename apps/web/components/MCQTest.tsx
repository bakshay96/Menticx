'use client';

import { useState, useEffect, useCallback } from 'react';
import { Clock, AlertCircle, CheckCircle2, XCircle, ChevronLeft, ChevronRight, Send } from 'lucide-react';

interface MCQOption {
  label: 'A' | 'B' | 'C' | 'D';
  text: string;
}

interface MCQQuestion {
  _id: string;
  questionText: string;
  options: MCQOption[];
  marks: number;
}

interface TestData {
  _id: string;
  title: string;
  instructions?: string;
  questions: MCQQuestion[];
  totalMarks: number;
  passMark: number;
  timeLimitMinutes?: number;
}

interface AnswerRecord {
  questionId: string;
  selectedOption: 'A' | 'B' | 'C' | 'D' | null;
}

interface MCQTestProps {
  test: TestData;
  onSubmit: (answers: AnswerRecord[], timeTakenSeconds: number) => Promise<void>;
  isSubmitting?: boolean;
}

export default function MCQTest({ test, onSubmit, isSubmitting }: MCQTestProps) {
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerRecord[]>(
    test.questions.map((q) => ({ questionId: q._id, selectedOption: null }))
  );
  const [timeLeft, setTimeLeft] = useState(
    test.timeLimitMinutes ? test.timeLimitMinutes * 60 : null
  );
  const [startTime] = useState(Date.now());
  const [isSubmitted, setIsSubmitted] = useState(false);

  const currentQ = test.questions[currentQIndex];
  const answeredCount = answers.filter((a) => a.selectedOption !== null).length;

  // ── Timer ────────────────────────────────────────────────
  useEffect(() => {
    if (timeLeft === null) return;
    if (timeLeft <= 0) {
      handleSubmit();
      return;
    }

    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft]);

  const formatTime = (s: number): string => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const handleOptionSelect = (option: 'A' | 'B' | 'C' | 'D') => {
    setAnswers((prev) =>
      prev.map((a) =>
        a.questionId === currentQ._id ? { ...a, selectedOption: option } : a
      )
    );
  };

  const handleSubmit = useCallback(async () => {
    if (isSubmitted) return;
    setIsSubmitted(true);
    const timeTaken = Math.round((Date.now() - startTime) / 1000);
    await onSubmit(answers, timeTaken);
  }, [answers, isSubmitted, onSubmit, startTime]);

  const currentAnswer = answers.find((a) => a.questionId === currentQ._id);
  const timerDanger = timeLeft !== null && timeLeft < 60;

  return (
    <div className="max-w-3xl mx-auto">
      {/* ── Header ──────────────────────────────────────── */}
      <div className="card p-6 mb-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-white mb-1">{test.title}</h1>
            {test.instructions && (
              <p className="text-gray-400 text-sm">{test.instructions}</p>
            )}
          </div>

          {/* Timer */}
          {timeLeft !== null && (
            <div
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-mono font-bold text-lg
                         ${timerDanger
                           ? 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse'
                           : 'bg-gray-800 text-white border border-white/10'}`}
            >
              <Clock size={18} />
              {formatTime(timeLeft)}
            </div>
          )}
        </div>

        {/* Progress bar */}
        <div className="mt-4">
          <div className="flex justify-between text-xs text-gray-400 mb-1.5">
            <span>{answeredCount} of {test.questions.length} answered</span>
            <span>Q{currentQIndex + 1} / {test.questions.length}</span>
          </div>
          <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full transition-all duration-300"
              style={{ width: `${(answeredCount / test.questions.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* ── Question Navigation ──────────────────────────── */}
      <div className="flex flex-wrap gap-2 mb-4">
        {test.questions.map((q, idx) => {
          const ans = answers.find((a) => a.questionId === q._id);
          const isAnswered = ans?.selectedOption !== null;
          const isCurrent = idx === currentQIndex;
          return (
            <button
              key={q._id}
              onClick={() => setCurrentQIndex(idx)}
              className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all duration-150
                         ${isCurrent
                           ? 'bg-indigo-600 text-white ring-2 ring-indigo-400'
                           : isAnswered
                             ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/30'
                             : 'bg-gray-800 text-gray-400 border border-white/5 hover:border-indigo-500/50'}`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {/* ── Question Card ────────────────────────────────── */}
      <div className="card p-6 mb-4">
        <div className="flex items-start gap-3 mb-6">
          <span className="badge badge-indigo shrink-0">{currentQIndex + 1}/{test.questions.length}</span>
          <p className="text-white text-base font-medium leading-relaxed">{currentQ.questionText}</p>
          <span className="badge badge-amber shrink-0 ml-auto">{currentQ.marks} mark{currentQ.marks !== 1 ? 's' : ''}</span>
        </div>

        {/* Options */}
        <div className="grid gap-3">
          {currentQ.options.map((option) => {
            const isSelected = currentAnswer?.selectedOption === option.label;
            return (
              <button
                key={option.label}
                onClick={() => handleOptionSelect(option.label)}
                className={`option-btn ${isSelected ? 'selected' : ''}`}
                disabled={isSubmitting}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`w-8 h-8 rounded-lg border-2 flex items-center justify-center text-sm font-bold shrink-0
                               ${isSelected
                                 ? 'border-indigo-500 bg-indigo-500 text-white'
                                 : 'border-gray-600 text-gray-400'}`}
                  >
                    {option.label}
                  </span>
                  <span>{option.text}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Navigation & Submit ──────────────────────────── */}
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={() => setCurrentQIndex((p) => Math.max(0, p - 1))}
          disabled={currentQIndex === 0}
          className="btn btn-secondary"
        >
          <ChevronLeft size={18} /> Previous
        </button>

        <div className="flex items-center gap-3">
          {currentQIndex < test.questions.length - 1 ? (
            <button
              onClick={() => setCurrentQIndex((p) => p + 1)}
              className="btn btn-secondary"
            >
              Next <ChevronRight size={18} />
            </button>
          ) : null}

          {/* Submit button — visible on last question or always */}
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || isSubmitted}
            className="btn btn-primary"
          >
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Send size={16} />
            )}
            {isSubmitting ? 'Submitting...' : 'Submit Test'}
          </button>
        </div>
      </div>

      {/* ── Unanswered Warning ───────────────────────────── */}
      {answeredCount < test.questions.length && (
        <div className="flex items-center gap-2 mt-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
          <AlertCircle size={16} className="text-amber-400 shrink-0" />
          <p className="text-amber-300 text-sm">
            {test.questions.length - answeredCount} question{test.questions.length - answeredCount !== 1 ? 's' : ''} unanswered. You can submit anyway.
          </p>
        </div>
      )}
    </div>
  );
}
