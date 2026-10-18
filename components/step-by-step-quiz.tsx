'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock,
  Mail,
  Loader2,
  Check,
  User,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  return parts
    .map((part) => part[0] || '')
    .join('')
    .substring(0, 2)
    .toUpperCase() || '?'
}

interface CustomerAuth {
  id: string;
  email: string;
  title: string | null;
  first_name: string | null;
  last_name: string | null;
  full_name: string | null;
}

// --- Interfaces ---
interface QuizOption {
  id: string;
  option_text: string;
  option_value: string;
}

interface Question {
  id: string;
  question_text: string;
  question_type: 'radio' | 'checkbox' | 'textarea';
  order_index: number;
  group_code?: string | null;
  group_name?: string | null;
  subgroup_code?: string | null;
  subgroup_name?: string | null;
  quiz_answer_options: QuizOption[];
}

interface IntroSettings {
  title: string;
  description: string;
  estimated_time: string;
  button_text?: string;
  additional_text?: string;
}

interface QuizData {
  intro: IntroSettings;
  questions: Question[];
}

interface Answers {
  [questionId: string]: string | string[];
}

export function StepByStepQuiz({ onSubmit }: { onSubmit: (answers: any) => void }) {
  const router = useRouter();

  // --- State ---
  const [quizData, setQuizData] = useState<QuizData | null>(null);
  const [loading, setLoading] = useState(true);
  const [customer, setCustomer] = useState<CustomerAuth | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  // Navigation State
  const [currentStep, setCurrentStep] = useState<'intro' | 'contact' | number>('intro');

  // Data State
  const [answers, setAnswers] = useState<Answers>({});

  // Contact Form State
  const [title, setTitle] = useState<'Herr' | 'Frau' | ''>('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');

  // UI State
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const [loadError, setLoadError] = useState<string | null>(null);

  // --- Fetch Data ---
  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        const response = await fetch('/api/quiz');
        if (!response.ok) throw new Error('Failed to fetch quiz');
        const data = await response.json();
        if (!data?.intro || !Array.isArray(data?.questions)) {
          throw new Error('Ungültige Quiz-Daten vom Server');
        }
        setQuizData({
          intro: data.intro,
          questions: data.questions.map((q: Question) => ({
            ...q,
            quiz_answer_options: Array.isArray(q.quiz_answer_options)
              ? q.quiz_answer_options
              : [],
          })),
        });
        setLoadError(null);
      } catch (error) {
        console.error('Error fetching quiz:', error);
        setLoadError('Quiz konnte nicht geladen werden. Bitte Seite neu laden.');
      } finally {
        setLoading(false);
      }
    };
    fetchQuiz();
  }, []);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/customer/check-auth', {
          credentials: 'include',
        });
        if (response.ok) {
          const data = await response.json();
          if (data.authenticated && data.customer) {
            setCustomer(data.customer);
            if (data.customer.title === 'Herr' || data.customer.title === 'Frau') {
              setTitle(data.customer.title);
            }
            if (data.customer.first_name) setFirstName(data.customer.first_name);
            if (data.customer.last_name) setLastName(data.customer.last_name);
            if (data.customer.email) setEmail(data.customer.email);
          } else {
            // Must sign in before starting the quiz
            router.replace('/login?returnTo=/');
            return;
          }
        } else {
          router.replace('/login?returnTo=/');
          return;
        }
      } catch {
        router.replace('/login?returnTo=/');
        return;
      } finally {
        setAuthChecked(true);
      }
    };
    checkAuth();
  }, [router]);

  const handleLogout = async () => {
    try {
      await fetch('/api/customer/logout', { method: 'POST', credentials: 'include' });
      setCustomer(null);
      router.push('/login?returnTo=/');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const displayName =
    customer?.full_name ||
    [customer?.first_name, customer?.last_name].filter(Boolean).join(' ') ||
    [firstName, lastName].filter(Boolean).join(' ') ||
    '';

  // --- Handlers ---
  const handleAnswerChange = (questionId: string, value: string, isMultiple: boolean) => {
    if (isMultiple) {
      const currentAnswers = (answers[questionId] as string[]) || [];
      if (currentAnswers.includes(value)) {
        setAnswers({ ...answers, [questionId]: currentAnswers.filter((a) => a !== value) });
      } else {
        setAnswers({ ...answers, [questionId]: [...currentAnswers, value] });
      }
    } else {
      setAnswers({ ...answers, [questionId]: value });
      // Optional: Auto-advance for radio buttons
      // setTimeout(() => handleNext(), 250);
    }
  };

  const validateEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

  const handleNext = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (currentStep === 'intro') {
      // If profile is already complete from account, skip contact form
      const hasCompleteProfile =
        Boolean(title) &&
        Boolean(firstName.trim()) &&
        Boolean(lastName.trim()) &&
        Boolean(email.trim()) &&
        validateEmail(email);
      setCurrentStep(hasCompleteProfile ? 0 : 'contact');
    }
    else if (currentStep === 'contact') {
      // Validate Contact Form
      const errors: { [key: string]: string } = {};

      if (!title) errors.title = "Bitte wählen";
      if (!firstName.trim()) errors.firstName = "Vorname fehlt";
      if (!lastName.trim()) errors.lastName = "Nachname fehlt";
      if (!email.trim()) errors.email = "E-Mail fehlt";
      else if (!validateEmail(email)) errors.email = "Ungültige E-Mail";

      setFormErrors(errors);

      if (Object.keys(errors).length === 0) {
        setCurrentStep(0); // Start questions
      }
    }
    else if (typeof currentStep === 'number') {
      const nextStep = currentStep + 1;
      if (quizData && nextStep < quizData.questions.length) {
        setCurrentStep(nextStep);
      }
    }
  };

  const handlePrevious = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (currentStep === 'contact') {
      setCurrentStep('intro');
    } else if (typeof currentStep === 'number') {
      const prevStep = currentStep - 1;
      if (prevStep >= 0) {
        setCurrentStep(prevStep);
      } else {
        // Return to intro if profile was complete; otherwise contact
        const hasCompleteProfile =
          Boolean(title) &&
          Boolean(firstName.trim()) &&
          Boolean(lastName.trim()) &&
          Boolean(email.trim());
        setCurrentStep(hasCompleteProfile ? 'intro' : 'contact');
      }
    }
  };

  const handleSubmit = async () => {
    if (!customer) {
      router.push('/login?returnTo=/');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        participant_email: email || customer.email,
        title: title || customer.title,
        first_name: firstName || customer.first_name,
        last_name: lastName || customer.last_name,
        answers,
      });
    } catch (error) {
      console.error('Error submitting quiz:', error);
    } finally {
      setSubmitting(false);
    }
  };

  // --- Loading State ---
  if (loading || !authChecked || !customer) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-blue-900" />
        <p className="text-slate-500 font-medium">
          {!authChecked || !customer ? 'Anmeldung wird geprüft...' : 'Lade Quiz...'}
        </p>
      </div>
    );
  }

  if (loadError || !quizData) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 gap-4 px-4 text-center">
        <p className="text-lg font-semibold text-slate-800">
          {loadError || 'Quiz nicht verfügbar'}
        </p>
        <Button onClick={() => window.location.reload()} className="rounded-xl bg-blue-900">
          Neu laden
        </Button>
      </div>
    );
  }

  // --- Progress Logic ---
  const questions = quizData.questions || [];
  const intro = quizData.intro || {
    title: 'Fit4Sale Sales-Check',
    description: '',
    estimated_time: '',
    button_text: 'Jetzt Starten',
  };
  const totalSteps = questions.length;
  const isIntro = currentStep === 'intro';
  const isContactStep = currentStep === 'contact';
  const questionIndex = typeof currentStep === 'number' ? currentStep : -1;
  const currentQuestion = typeof currentStep === 'number' ? questions[currentStep] : null;
  const groupedQuestions = questions.reduce<Array<{ code: string; name: string; questions: Question[] }>>((groups, question) => {
    const code = question.group_code || 'ALLGEMEIN';
    const name = question.group_name || 'Fragen';
    const existing = groups.find((group) => group.code === code);
    if (existing) existing.questions.push(question);
    else groups.push({ code, name, questions: [question] });
    return groups;
  }, []);
  const currentGroup = currentQuestion?.group_code
    ? groupedQuestions.find((group) => group.code === currentQuestion.group_code)
    : undefined;
  const currentGroupQuestionIndex = currentGroup && currentQuestion
    ? currentGroup.questions.findIndex((question) => question.id === currentQuestion.id) + 1
    : 0;
  const isLastQuestion = typeof currentStep === 'number' && currentStep === totalSteps - 1;

  let progressPercent = 0;
  if (!isIntro) {
    if (isContactStep) progressPercent = 5;
    else progressPercent = 5 + (((questionIndex + 1) / totalSteps) * 95);
  }

  return (
    <div className="min-h-screen bg-[#f5f8fb] flex flex-col items-center p-4 sm:p-6 lg:p-8 font-sans">

      {/* Mobile Header Logo */}
      <div className="mb-8 w-full max-w-3xl flex items-center justify-between gap-4">
        <Link href="https://kmu-beratungen.ch" target="_blank" rel="noreferrer" aria-label="KMU Beratungen öffnen" className="relative flex h-12 w-32 items-center rounded-lg transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://static.wixstatic.com/media/1e62fc_f1c82ba099ea4969ba74031c70a9628a~mv2.png"
            alt="Fit4Sale Logo"
            className="h-12 w-auto max-w-full object-contain object-left"
          />
        </Link>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline text-sm text-slate-600 truncate max-w-[180px]">
            {displayName || customer.email}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="text-slate-500 hover:text-slate-900"
          >
            <LogOut className="h-4 w-4 mr-1" />
            Abmelden
          </Button>
        </div>
      </div>

      <div className="w-full max-w-3xl relative">

        {/* Floating Progress Bar */}
        {!isIntro && (
          <div className="mb-8 px-1 animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex justify-between items-center mb-2 text-xs font-bold text-slate-400 uppercase tracking-widest">
              <span>
                {isContactStep ? "Ihre Daten" : `Frage ${questionIndex + 1} von ${totalSteps}`}
              </span>
              <span>{Math.round(progressPercent)}%</span>
            </div>
            <div className="h-2.5 w-full bg-slate-200/50 rounded-full overflow-hidden shadow-inner">
              <div
                className="h-full bg-blue-900 rounded-full transition-all duration-700 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Main Card */}
        <Card className="overflow-hidden rounded-3xl border-0 shadow-2xl shadow-blue-900/5 bg-white">
          <div className="p-6 md:p-10 lg:p-12 min-h-[400px] flex flex-col justify-center">

            {/* --- SCREEN 1: INTRO --- */}
            {isIntro && (
              <div className="flex flex-col items-center text-center space-y-8 animate-in zoom-in-95 duration-500">
                <div className="space-y-4 max-w-lg">
                  <h1 className="text-3xl md:text-5xl font-bold text-blue-950 tracking-tight leading-tight">
                    {intro.title}
                  </h1>
                  <p className="text-lg text-slate-600 leading-relaxed">
                    {intro.description}
                  </p>
                </div>

                {/* Logged-in customer details */}
                <div className="w-full max-w-md rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-slate-50 p-5 text-left shadow-sm">
                  <p className="mb-3 text-xs font-bold uppercase tracking-wider text-blue-700">
                    Angemeldet als
                  </p>
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-900 text-sm font-bold text-white">
                      {getInitials(displayName || customer.email || '?')}
                    </div>
                    <div className="min-w-0 space-y-1">
                      {displayName && (
                        <p className="truncate text-lg font-semibold text-blue-950">
                          {title ? `${title} ` : ''}
                          {displayName}
                        </p>
                      )}
                      <p className="flex items-center gap-1.5 truncate text-sm text-slate-600">
                        <Mail className="h-3.5 w-3.5 shrink-0" />
                        {email || customer.email}
                      </p>
                      {(!firstName || !lastName) && (
                        <p className="pt-1 text-xs text-amber-700">
                          Bitte ergänzen Sie im nächsten Schritt noch Ihre Kontaktdaten.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 border border-blue-100 px-6 py-2.5 text-blue-800 font-semibold text-sm">
                  <Clock className="h-4 w-4" />
                  <span>{intro.estimated_time}</span>
                </div>

                <Button
                  onClick={handleNext}
                  size="lg"
                  className="mt-4 w-full md:w-auto min-w-[200px] h-14 text-lg font-bold bg-blue-900 hover:bg-blue-800 text-white shadow-xl shadow-blue-900/20 rounded-2xl transition-transform active:scale-95"
                >
                  {intro.button_text || "Jetzt Starten"}
                </Button>
              </div>
            )}

            {/* --- SCREEN 2: CONTACT FORM --- */}
            {isContactStep && (
              <div className="space-y-8 animate-in slide-in-from-right-8 duration-500">
                <div className="text-center md:text-left space-y-2 border-b border-slate-100 pb-6">
                  <h2 className="text-2xl md:text-3xl font-bold text-blue-950">
                    Ihre Kontaktdaten
                  </h2>
                  <p className="text-slate-500 text-lg">
                    Für Ihre persönliche Auswertung.
                  </p>
                </div>

                <div className="space-y-6">
                  {/* Title Selection */}
                  <div>
                    <label className="text-sm font-bold text-slate-700 mb-2 block uppercase tracking-wide">Anrede</label>
                    <div className="grid grid-cols-2 gap-4">
                      {['Herr', 'Frau'].map((option) => (
                        <div
                          key={option}
                          onClick={() => {
                            setTitle(option as any);
                            setFormErrors(prev => ({ ...prev, title: '' }));
                          }}
                          className={cn(
                            "cursor-pointer rounded-xl border-2 py-3 px-4 text-center font-medium transition-all duration-200",
                            title === option
                              ? "border-blue-600 bg-blue-50 text-blue-900 shadow-sm"
                              : "border-slate-100 bg-slate-50 text-slate-500 hover:bg-white hover:border-blue-200",
                            formErrors.title && !title && "border-red-300 bg-red-50"
                          )}
                        >
                          {option}
                        </div>
                      ))}
                    </div>
                    {formErrors.title && <p className="text-xs text-red-500 mt-1.5 font-medium ml-1">{formErrors.title}</p>}
                  </div>

                  {/* Name Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="text-sm font-bold text-slate-700 mb-2 block uppercase tracking-wide">Vorname</label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                        <input
                          type="text"
                          value={firstName}
                          onChange={(e) => {
                            setFirstName(e.target.value);
                            setFormErrors(prev => ({ ...prev, firstName: '' }));
                          }}
                          className={cn(
                            "w-full pl-12 pr-4 h-14 bg-slate-50 border-2 rounded-xl focus:outline-none transition-all text-lg font-medium text-slate-900",
                            formErrors.firstName ? "border-red-300 bg-red-50" : "border-slate-100 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-50/50"
                          )}
                          placeholder="Max"
                        />
                      </div>
                      {formErrors.firstName && <p className="text-xs text-red-500 mt-1.5 font-medium ml-1">{formErrors.firstName}</p>}
                    </div>

                    <div>
                      <label className="text-sm font-bold text-slate-700 mb-2 block uppercase tracking-wide">Nachname</label>
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => {
                          setLastName(e.target.value);
                          setFormErrors(prev => ({ ...prev, lastName: '' }));
                        }}
                        className={cn(
                          "w-full px-4 h-14 bg-slate-50 border-2 rounded-xl focus:outline-none transition-all text-lg font-medium text-slate-900",
                          formErrors.lastName ? "border-red-300 bg-red-50" : "border-slate-100 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-50/50"
                        )}
                        placeholder="Mustermann"
                      />
                      {formErrors.lastName && <p className="text-xs text-red-500 mt-1.5 font-medium ml-1">{formErrors.lastName}</p>}
                    </div>
                  </div>

                  {/* Email Field */}
                  <div>
                    <label className="text-sm font-bold text-slate-700 mb-2 block uppercase tracking-wide">E-Mail-Adresse</label>
                    <div className="relative group">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-blue-600 transition-colors" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setFormErrors(prev => ({ ...prev, email: '' }));
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && handleNext()}
                        className={cn(
                          "w-full pl-12 pr-4 h-14 bg-slate-50 border-2 rounded-xl focus:outline-none transition-all text-lg font-medium text-slate-900",
                          formErrors.email ? "border-red-300 bg-red-50" : "border-slate-100 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-50/50"
                        )}
                        placeholder="name@beispiel.de"
                      />
                    </div>
                    {formErrors.email && <p className="text-xs text-red-500 mt-1.5 font-medium ml-1">{formErrors.email}</p>}
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Wir geben Ihre Daten nicht weiter.
                    </p>
                  </div>
                </div>

                <div className="pt-6 flex gap-3">
                  <Button
                    variant="ghost"
                    onClick={handlePrevious}
                    className="h-14 px-6 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl font-medium"
                  >
                    Zurück
                  </Button>
                  <Button
                    onClick={handleNext}
                    className="flex-1 h-14 bg-blue-900 hover:bg-blue-800 text-white text-lg font-bold rounded-xl shadow-lg shadow-blue-900/10 transition-transform active:scale-[0.98]"
                  >
                    Weiter <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </div>
              </div>
            )}

            {/* --- SCREEN 3: QUESTIONS --- */}
            {currentQuestion && (
              <div className="space-y-8 animate-in slide-in-from-right-8 fade-in duration-500" key={currentQuestion.id}>

                {/* Question Header */}
                <div className="space-y-4">
                  {currentQuestion.group_name && (
                    <div className="relative overflow-hidden rounded-[28px] border border-[#18347f] bg-gradient-to-br from-[#1b347d] via-[#203f99] to-[#00627d] px-7 py-7 text-white shadow-[0_18px_34px_rgba(22,52,127,0.22)] sm:px-9 sm:py-8">
                      <div className="absolute inset-x-0 bottom-0 h-2 bg-[#08718a]" />
                      <div className="absolute bottom-0 left-0 h-2 bg-[#38d9f4] transition-all duration-500" style={{ width: `${(currentGroupQuestionIndex / (currentGroup?.questions.length || 1)) * 100}%` }} />
                      <div className="relative flex items-center gap-5">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-2xl font-bold backdrop-blur-sm">
                          {currentQuestion.group_code || 'Q'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#8de9f5]">Ihr Themenbereich</p>
                          <p className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{currentQuestion.subgroup_name || currentQuestion.group_name}</p>
                          <p className="mt-2 text-sm text-blue-100 sm:text-base">Beantworten Sie die Fragen in diesem Bereich der Reihe nach.</p>
                        </div>
                        <div className="hidden shrink-0 rounded-2xl border border-white/10 bg-white/10 px-5 py-3 text-right sm:block">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#9deaf3]">Fortschritt</p>
                          <p className="mt-1 text-xl font-bold">{currentGroupQuestionIndex} <span className="text-sm font-medium text-blue-100">/ {currentGroup?.questions.length || 1}</span></p>
                        </div>
                      </div>
                    </div>
                  )}
                  <span className="inline-block text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-full uppercase tracking-wide border border-blue-100">
                    {currentQuestion.question_type === 'radio' ? 'Einzelauswahl' : (currentQuestion.question_type === 'textarea' ? 'Freitext' : 'Mehrfachauswahl')}
                  </span>
                  <h2 className="text-2xl md:text-3xl font-bold text-blue-950 leading-snug">
                    {currentQuestion.question_text}
                  </h2>
                </div>

                {/* Options / Input Area */}
                <div className="space-y-3">
                  {currentQuestion.question_type === 'textarea' ? (
                    <textarea
                      value={typeof answers[currentQuestion.id] === 'string' ? answers[currentQuestion.id] as string : ''}
                      onChange={(e) => setAnswers({ ...answers, [currentQuestion.id]: e.target.value })}
                      autoFocus
                      placeholder="Tippen Sie hier..."
                      rows={6}
                      className="w-full p-5 text-lg bg-slate-50 border-2 border-slate-100 rounded-2xl focus:outline-none focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-50 transition-all resize-none text-slate-900 placeholder:text-slate-400"
                    />
                  ) : (
                    <div className="grid grid-cols-1 gap-3">
                      {(currentQuestion.quiz_answer_options || []).map((option) => {
                        const isSelected = Array.isArray(answers[currentQuestion.id])
                          ? (answers[currentQuestion.id] as string[]).includes(option.option_value)
                          : answers[currentQuestion.id] === option.option_value;

                        return (
                          <div
                            key={option.id}
                            onClick={() => handleAnswerChange(currentQuestion.id, option.option_value, currentQuestion.question_type !== 'radio')}
                            className={cn(
                              "group relative flex min-h-[72px] items-center p-4 md:p-5 border-2 rounded-2xl cursor-pointer transition-all duration-200 select-none active:scale-[0.99]", 
                              isSelected
                                ? "border-blue-600 bg-blue-50/60 shadow-inner"
                                : "border-slate-100 bg-white hover:border-blue-200 hover:bg-slate-50 hover:shadow-sm"
                            )}
                          >
                            {/* Custom Checkbox/Radio UI */}
                            <div className={cn(
                              "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-all duration-200 mr-4",
                              isSelected
                                ? "border-blue-600 bg-blue-600 text-white"
                                : "border-slate-200 bg-slate-50 group-hover:border-blue-300"
                            )}>
                              {currentQuestion.question_type === 'radio' ? (
                                isSelected && <Circle className="h-2.5 w-2.5 fill-current" />
                              ) : (
                                isSelected && <Check className="h-4 w-4" />
                              )}
                            </div>

                            <span className={cn(
                              "text-lg font-medium transition-colors leading-snug",
                              isSelected ? "text-blue-900" : "text-slate-700"
                            )}>
                              {option.option_text}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* Navigation Footer */}
                <div className="flex gap-3 pt-6 border-t border-slate-100 mt-8">
                  <Button
                    variant="ghost"
                    onClick={handlePrevious}
                    className="h-14 w-14 p-0 rounded-2xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                  >
                    <ArrowLeft className="h-6 w-6" />
                  </Button>

                  {isLastQuestion ? (
                    <Button
                      onClick={handleSubmit}
                      disabled={submitting}
                      className="flex-1 h-14 bg-emerald-600 hover:bg-emerald-700 text-white text-lg font-bold rounded-2xl shadow-lg shadow-emerald-900/20 transition-all hover:-translate-y-0.5"
                    >
                      {submitting ? (
                        <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Verarbeite...</>
                      ) : (
                        <><CheckCircle2 className="mr-2 h-5 w-5" /> Auswertung anfordern</>
                      )}
                    </Button>
                  ) : (
                    <Button
                      onClick={handleNext}
                      className="flex-1 h-14 bg-blue-900 hover:bg-blue-800 text-white text-lg font-bold rounded-2xl shadow-lg shadow-blue-900/20 transition-all hover:-translate-y-0.5"
                    >
                      Weiter
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
