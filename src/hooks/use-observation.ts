import { create } from 'zustand';
import { ObservationAnswer, ObservationSession, LocationData } from '@/src/types/observation';
import { Question, SkipCondition } from '@/src/types/question';

interface ObservationState {
  session: ObservationSession | null;
  currentQuestionIndex: number;
  questions: Question[];
  activeQuestions: Question[]; // questions after skip conditions applied

  // Actions
  startSession: (questions: Question[]) => void;
  setPhoto: (uri: string) => void;
  setLocation: (location: LocationData) => void;
  answerQuestion: (questionId: string, value: any) => void;
  skipQuestion: (questionId: string) => void;
  goToQuestion: (index: number) => void;
  goNext: () => void;
  goPrevious: () => void;
  completeSession: () => void;
  setSelectedSpecies: (speciesId: string) => void;
  setAiFeedback: (feedback: string) => void;
  reset: () => void;
}

function evaluateSkipCondition(
  condition: SkipCondition,
  answers: ObservationAnswer[]
): boolean {
  const answer = answers.find(a => a.question_id === condition.question_id);
  if (!answer || answer.skipped) return false;

  const value = answer.value;

  switch (condition.operator) {
    case 'equals':
      return String(value) === String(condition.answer_value);
    case 'not_equals':
      return String(value) !== String(condition.answer_value);
    case 'includes':
      if (Array.isArray(value) && typeof condition.answer_value === 'string') {
        return (value as string[]).includes(condition.answer_value);
      }
      if (Array.isArray(condition.answer_value)) {
        return (condition.answer_value as string[]).includes(String(value));
      }
      return false;
    default:
      return false;
  }
}

function shouldSkipQuestion(
  question: Question,
  answers: ObservationAnswer[]
): boolean {
  if (!question.skip_conditions || question.skip_conditions.length === 0) {
    return false;
  }
  // Skip if ANY skip condition is met
  return question.skip_conditions.some(condition =>
    evaluateSkipCondition(condition, answers)
  );
}

function computeActiveQuestions(
  allQuestions: Question[],
  answers: ObservationAnswer[]
): Question[] {
  return allQuestions.filter(q => !shouldSkipQuestion(q, answers));
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
}

export const useObservation = create<ObservationState>((set, get) => ({
  session: null,
  currentQuestionIndex: 0,
  questions: [],
  activeQuestions: [],

  startSession: (questions: Question[]) => {
    const session: ObservationSession = {
      id: generateId(),
      started_at: Date.now(),
      answers: [],
      matches: [],
    };
    set({
      session,
      questions,
      activeQuestions: computeActiveQuestions(questions, []),
      currentQuestionIndex: 0,
    });
  },

  setPhoto: (uri: string) => {
    const { session } = get();
    if (!session) return;
    set({ session: { ...session, photo_uri: uri } });
  },

  setLocation: (location: LocationData) => {
    const { session } = get();
    if (!session) return;
    set({ session: { ...session, location } });
  },

  answerQuestion: (questionId: string, value: any) => {
    const { session, questions } = get();
    if (!session) return;

    const existingIndex = session.answers.findIndex(a => a.question_id === questionId);
    const answer: ObservationAnswer = {
      question_id: questionId,
      value,
      skipped: false,
      timestamp: Date.now(),
    };

    let newAnswers: ObservationAnswer[];
    if (existingIndex >= 0) {
      newAnswers = [...session.answers];
      newAnswers[existingIndex] = answer;
    } else {
      newAnswers = [...session.answers, answer];
    }

    const newSession = { ...session, answers: newAnswers };
    const activeQuestions = computeActiveQuestions(questions, newAnswers);

    set({ session: newSession, activeQuestions });
  },

  skipQuestion: (questionId: string) => {
    const { session, questions } = get();
    if (!session) return;

    const existingIndex = session.answers.findIndex(a => a.question_id === questionId);
    const answer: ObservationAnswer = {
      question_id: questionId,
      value: '',
      skipped: true,
      timestamp: Date.now(),
    };

    let newAnswers: ObservationAnswer[];
    if (existingIndex >= 0) {
      newAnswers = [...session.answers];
      newAnswers[existingIndex] = answer;
    } else {
      newAnswers = [...session.answers, answer];
    }

    const newSession = { ...session, answers: newAnswers };
    const activeQuestions = computeActiveQuestions(questions, newAnswers);

    set({ session: newSession, activeQuestions });
  },

  goToQuestion: (index: number) => {
    const { activeQuestions } = get();
    if (index >= 0 && index < activeQuestions.length) {
      set({ currentQuestionIndex: index });
    }
  },

  goNext: () => {
    const { currentQuestionIndex, activeQuestions } = get();
    if (currentQuestionIndex < activeQuestions.length - 1) {
      set({ currentQuestionIndex: currentQuestionIndex + 1 });
    }
  },

  goPrevious: () => {
    const { currentQuestionIndex } = get();
    if (currentQuestionIndex > 0) {
      set({ currentQuestionIndex: currentQuestionIndex - 1 });
    }
  },

  completeSession: () => {
    const { session } = get();
    if (!session) return;
    set({ session: { ...session, completed_at: Date.now() } });
  },

  setSelectedSpecies: (speciesId: string) => {
    const { session } = get();
    if (!session) return;
    set({ session: { ...session, selected_species_id: speciesId } });
  },

  setAiFeedback: (feedback: string) => {
    const { session } = get();
    if (!session) return;
    set({ session: { ...session, ai_feedback: feedback } });
  },

  reset: () => {
    set({
      session: null,
      currentQuestionIndex: 0,
      questions: [],
      activeQuestions: [],
    });
  },
}));
