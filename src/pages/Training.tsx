import { useState, useEffect } from 'react';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import {
  BookOpen, Clock, CheckCircle,
  Award, ChevronRight, X, AlertCircle, Zap,
  List, FileText
} from 'lucide-react';

interface TrainingModule {
  id: string;
  title: string;
  description: string;
  category: string;
  content_type: string;
  content: string;
  duration_minutes: number;
  difficulty: string;
}

interface Assignment {
  id: string;
  status: string;
  score: number | null;
  assigned_at: string;
  completed_at: string | null;
  module_id: string;
  training_modules: TrainingModule;
}

function renderBodyText(text: string) {
  const paragraphs = text.split('\n\n');
  return paragraphs.map((para, pi) => {
    const trimmed = para.trim();
    if (!trimmed) return null;

    const lines = trimmed.split('\n');
    return (
      <div key={pi} className="mb-4 last:mb-0">
        {lines.map((line, li) => {
          const trimmedLine = line.trim();
          if (!trimmedLine) return <br key={li} />;

          if (/^\d+\.\s/.test(trimmedLine)) {
            return (
              <div key={li} className="flex gap-2 ml-2 mb-1.5">
                <span className="text-emerald-400 font-medium shrink-0">{trimmedLine.match(/^(\d+\.)\s/)?.[1]}</span>
                <span>{trimmedLine.replace(/^\d+\.\s/, '')}</span>
              </div>
            );
          }

          if (/^[-•]\s/.test(trimmedLine)) {
            return (
              <div key={li} className="flex gap-2 ml-2 mb-1">
                <span className="text-emerald-400 shrink-0">-</span>
                <span>{trimmedLine.replace(/^[-•]\s/, '')}</span>
              </div>
            );
          }

          if (trimmedLine === trimmedLine.toUpperCase() && trimmedLine.length > 3 && trimmedLine.includes(':')) {
            return (
              <p key={li} className="font-semibold text-white mt-4 mb-1.5 text-[15px]">{trimmedLine}</p>
            );
          }

          return <p key={li} className="leading-relaxed">{trimmedLine}</p>;
        })}
      </div>
    );
  });
}

export default function Training() {
  const { profile } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [modules, setModules] = useState<TrainingModule[]>([]);
  const [activeModule, setActiveModule] = useState<TrainingModule | null>(null);
  const [activeAssignment, setActiveAssignment] = useState<Assignment | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [loading, setLoading] = useState(true);
  const [autoAssignLoading, setAutoAssignLoading] = useState(false);
  const [_startingModule] = useState(false);
  const [showToc, setShowToc] = useState(false);

  const isAdmin = profile?.role === 'admin' || profile?.role === 'manager';

  useEffect(() => {
    if (profile?.organization_id) fetchData();
  }, [profile]);

  async function fetchData() {
    setLoading(true);
    try {
      const [assignRes, modRes] = await Promise.all([
        supabase.from('training_assignments').select('id, status, score, assigned_at, completed_at, module_id, training_modules(*)').eq('user_id', profile!.id).order('assigned_at', { ascending: false }),
        supabase.from('training_modules').select('*').eq('organization_id', profile!.organization_id).order('created_at', { ascending: false }),
      ]);
      setAssignments((assignRes.data || []).map((a: any) => ({
        ...a,
        training_modules: Array.isArray(a.training_modules) ? a.training_modules[0] : a.training_modules,
      })));
      setModules(modRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function openTraining(m: TrainingModule) {
    const existing = assignments.find(a => a.module_id === m.id);
    if (existing) {
      startModule(existing);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('training_assignments')
        .insert({
          user_id: profile!.id,
          module_id: m.id,
          assigned_by: profile!.id,
          status: 'assigned',
        })
        .select()
        .single();

      if (error) throw error;

      const newAssignment: Assignment = {
        ...data,
        training_modules: m,
      };
      setAssignments(prev => [newAssignment, ...prev]);
      startModule(newAssignment);
    } catch (err) {
      console.error(err);
      setActiveModule(m);
      setActiveAssignment(null);
      setQuizAnswers({});
      setQuizSubmitted(false);
      setQuizScore(0);
      setShowToc(false);
    }
  }

  async function startModule(assignment: Assignment) {
    setActiveModule(assignment.training_modules);
    setActiveAssignment(assignment);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setQuizScore(0);
    setShowToc(false);

    if (assignment.status === 'assigned') {
      await supabase
        .from('training_assignments')
        .update({ status: 'in_progress' })
        .eq('id', assignment.id);
      setAssignments(prev => prev.map(a =>
        a.id === assignment.id ? { ...a, status: 'in_progress' } : a
      ));
    }
  }

  function closeModule() {
    setActiveModule(null);
    setActiveAssignment(null);
    setQuizSubmitted(false);
    setShowToc(false);
  }

  function scrollToSection(index: number) {
    const el = document.getElementById(`section-${index}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setShowToc(false);
  }

  async function submitQuiz() {
    if (!activeModule) return;

    const content = typeof activeModule.content === 'string' ? JSON.parse(activeModule.content) : activeModule.content;
    const quiz = content.quiz || [];
    let correct = 0;
    quiz.forEach((q: any, i: number) => {
      if (quizAnswers[i] === q.correct) correct++;
    });
    const score = quiz.length > 0 ? Math.round((correct / quiz.length) * 100) : 100;
    setQuizScore(score);
    setQuizSubmitted(true);

    if (!activeAssignment) return;

    try {
      const token = (await supabase.auth.getSession()).data.session?.access_token;
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/training/complete`;
      await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          assignment_id: activeAssignment.id,
          score,
        }),
      });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  }

  async function autoAssignTraining() {
    setAutoAssignLoading(true);
    try {
      const token = (await supabase.auth.getSession()).data.session?.access_token;
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/training/auto-assign`;
      await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ risk_threshold: 70 }),
      });
      fetchData();
    } catch (err) {
      console.error(err);
    } finally {
      setAutoAssignLoading(false);
    }
  }

  const categoryLabel: Record<string, string> = {
    phishing: 'Phishing',
    password_security: 'Passwords',
    social_engineering: 'Social Engineering',
    data_protection: 'Data Protection',
    mobile_security: 'Mobile Security',
    remote_work: 'Remote Work',
    incident_response: 'Incident Response',
  };

  const difficultyBadge = (d: string) => {
    const styles: Record<string, string> = {
      beginner: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      intermediate: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
      advanced: 'bg-red-500/10 text-red-400 border-red-500/20',
    };
    return styles[d] || styles.beginner;
  };

  const statusBadge = (s: string) => {
    const styles: Record<string, string> = {
      assigned: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
      in_progress: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
      completed: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    };
    return styles[s] || styles.assigned;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  const activeContent = activeModule
    ? (typeof activeModule.content === 'string' ? JSON.parse(activeModule.content) : activeModule.content)
    : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Awareness Training</h1>
          <p className="text-slate-400 mt-1">Personalized cybersecurity education informed by simulation results</p>
        </div>
        {isAdmin && (
          <button
            onClick={autoAssignTraining}
            disabled={autoAssignLoading}
            className="flex items-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-500 disabled:bg-amber-600/50 text-white font-medium rounded-lg transition-all"
          >
            <Zap className="w-4 h-4" />
            {autoAssignLoading ? 'Assigning...' : 'Auto-Assign High Risk'}
          </button>
        )}
      </div>

      {assignments.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-white mb-4">My Assignments</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {assignments.map((a) => (
              <div
                key={a.id}
                onClick={() => startModule(a)}
                className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-all cursor-pointer group"
              >
                <div className="flex items-start justify-between mb-3">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${difficultyBadge(a.training_modules.difficulty)}`}>
                    {a.training_modules.difficulty}
                  </span>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${statusBadge(a.status)}`}>
                    {a.status.replace('_', ' ')}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-white mb-1">{a.training_modules.title}</h3>
                <p className="text-xs text-slate-400 mb-4 line-clamp-2">{a.training_modules.description}</p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{a.training_modules.duration_minutes}m</span>
                    <span>{categoryLabel[a.training_modules.category] || a.training_modules.category}</span>
                  </div>
                  {a.status === 'completed' ? (
                    <div className="flex items-center gap-1">
                      {a.score !== null && a.score !== undefined && (
                        <span className={`text-sm font-bold ${Number(a.score) >= 80 ? 'text-emerald-400' : 'text-amber-400'}`}>
                          {a.score}%
                        </span>
                      )}
                      <CheckCircle className="w-4 h-4 text-emerald-400" />
                    </div>
                  ) : (
                    <span className="flex items-center gap-1 text-xs font-medium text-emerald-400 group-hover:text-emerald-300">
                      {a.status === 'in_progress' ? 'Continue' : 'Start'}
                      <ChevronRight className="w-3 h-3" />
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-lg font-semibold text-white mb-4">Available Training Modules</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules.map((m) => {
            const assigned = assignments.find(a => a.module_id === m.id);
            return (
              <div
                key={m.id}
                onClick={() => openTraining(m)}
                className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-all cursor-pointer group"
              >
                <div className="flex items-start justify-between mb-3">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${difficultyBadge(m.difficulty)}`}>
                    {m.difficulty}
                  </span>
                  {assigned && (
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${statusBadge(assigned.status)}`}>
                      {assigned.status.replace('_', ' ')}
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-semibold text-white mb-1">{m.title}</h3>
                <p className="text-xs text-slate-400 mb-4 line-clamp-2">{m.description}</p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{m.duration_minutes}m</span>
                    <span>{categoryLabel[m.category] || m.category}</span>
                  </div>
                  {assigned?.status === 'completed' ? (
                    <div className="flex items-center gap-1">
                      {assigned.score !== null && assigned.score !== undefined && (
                        <span className={`text-sm font-bold ${Number(assigned.score) >= 80 ? 'text-emerald-400' : 'text-amber-400'}`}>
                          {assigned.score}%
                        </span>
                      )}
                      <CheckCircle className="w-4 h-4 text-emerald-400" />
                    </div>
                  ) : (
                    <span className="flex items-center gap-1 text-xs font-medium text-emerald-400 group-hover:text-emerald-300">
                      {assigned?.status === 'in_progress' ? 'Continue' : 'Start Training'}
                      <ChevronRight className="w-3 h-3" />
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {!modules.length && (
          <div className="text-center py-16">
            <BookOpen className="w-12 h-12 text-slate-700 mx-auto mb-3" />
            <p className="text-slate-400">No training modules available</p>
          </div>
        )}
      </div>

      {activeModule && activeContent && (
        <div className="fixed inset-0 bg-slate-950/90 z-50 flex items-center justify-center p-0 sm:p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-none sm:rounded-2xl w-full sm:max-w-4xl h-full sm:max-h-[92vh] sm:overflow-y-auto overflow-y-auto relative">
            {/* Header */}
            <div className="sticky top-0 bg-slate-900/95 backdrop-blur-sm border-b border-slate-800 px-6 py-4 flex items-center justify-between z-20">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <FileText className="w-4 h-4 text-emerald-400" />
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${difficultyBadge(activeModule.difficulty)}`}>
                    {activeModule.difficulty}
                  </span>
                  <span className="text-xs text-slate-500">{categoryLabel[activeModule.category] || activeModule.category}</span>
                  <span className="flex items-center gap-1 text-xs text-slate-500"><Clock className="w-3 h-3" />{activeModule.duration_minutes} min</span>
                  <span className="text-xs text-slate-500">{(activeContent.sections || []).length} sections</span>
                </div>
                <h2 className="text-lg font-bold text-white truncate">{activeModule.title}</h2>
              </div>
              <div className="flex items-center gap-2 ml-4">
                <button
                  onClick={() => setShowToc(!showToc)}
                  className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all"
                  title="Table of Contents"
                >
                  <List className="w-5 h-5" />
                </button>
                <button onClick={closeModule} className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Table of Contents dropdown */}
            {showToc && (
              <div className="sticky top-[73px] z-10 bg-slate-850 border-b border-slate-800 px-6 py-3">
                <div className="flex items-center gap-2 mb-2">
                  <List className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Table of Contents</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                  {(activeContent.sections || []).map((section: any, i: number) => (
                    <button
                      key={i}
                      onClick={() => scrollToSection(i)}
                      className="text-left text-sm text-slate-300 hover:text-emerald-400 py-1.5 px-2 rounded hover:bg-slate-800/50 transition-all truncate"
                    >
                      <span className="text-emerald-500/60 mr-2">{i + 1}.</span>
                      {section.title}
                    </button>
                  ))}
                  {activeContent.quiz && activeContent.quiz.length > 0 && (
                    <button
                      onClick={() => scrollToSection(activeContent.sections.length)}
                      className="text-left text-sm text-amber-400 hover:text-amber-300 py-1.5 px-2 rounded hover:bg-slate-800/50 transition-all truncate"
                    >
                      <Award className="w-3 h-3 inline mr-2" />
                      Knowledge Check
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Content */}
            <div className="px-6 py-8">
              {!quizSubmitted ? (
                <div className="max-w-3xl mx-auto">
                  {/* Module intro */}
                  <div className="mb-10 pb-8 border-b border-slate-800">
                    <p className="text-base text-slate-300 leading-relaxed">{activeModule.description}</p>
                  </div>

                  {/* Sections */}
                  <div className="space-y-10">
                    {(activeContent.sections || []).map((section: any, i: number) => (
                      <div key={i} id={`section-${i}`} className="scroll-mt-24">
                        <div className="flex items-center gap-3 mb-4">
                          <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-sm font-bold text-emerald-400 shrink-0">
                            {i + 1}
                          </span>
                          <h3 className="text-xl font-bold text-white">{section.title}</h3>
                        </div>
                        <div className="text-[15px] text-slate-300 leading-[1.8] pl-11">
                          {renderBodyText(section.body)}
                        </div>
                      </div>
                    ))}

                    {/* Quiz */}
                    {activeContent.quiz && activeContent.quiz.length > 0 && (
                      <div id={`section-${activeContent.sections.length}`} className="scroll-mt-24 pt-8 border-t border-slate-800">
                        <div className="flex items-center gap-3 mb-6">
                          <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 shrink-0">
                            <Award className="w-4 h-4 text-amber-400" />
                          </span>
                          <h3 className="text-xl font-bold text-white">Knowledge Check</h3>
                        </div>
                        <div className="space-y-6 pl-11">
                          {activeContent.quiz.map((q: any, qi: number) => (
                            <div key={qi} className="bg-slate-800/40 rounded-xl p-5 border border-slate-700/50">
                              <p className="text-[15px] font-medium text-white mb-4">{qi + 1}. {q.question}</p>
                              <div className="space-y-2">
                                {q.options.map((opt: string, oi: number) => (
                                  <label
                                    key={oi}
                                    className={`flex items-center gap-3 p-3.5 rounded-lg cursor-pointer transition-all text-[15px] ${
                                      quizAnswers[qi] === oi
                                        ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
                                        : 'bg-slate-800/60 border border-slate-700/50 hover:border-slate-600 text-slate-300'
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`quiz-${qi}`}
                                      checked={quizAnswers[qi] === oi}
                                      onChange={() => setQuizAnswers({ ...quizAnswers, [qi]: oi })}
                                      className="text-emerald-500 focus:ring-emerald-500/50"
                                    />
                                    <span>{opt}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Submit bar */}
                  <div className="mt-12 pt-6 border-t border-slate-800 flex gap-3">
                    {(() => {
                      const hasQuiz = activeContent.quiz && activeContent.quiz.length > 0;
                      const allAnswered = hasQuiz && Object.keys(quizAnswers).length >= activeContent.quiz.length;
                      return hasQuiz ? (
                        <button
                          onClick={submitQuiz}
                          disabled={!allAnswered}
                          className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-600/50 disabled:text-emerald-300/50 text-white font-semibold rounded-xl transition-all text-base"
                        >
                          Submit Answers
                        </button>
                      ) : (
                        <button
                          onClick={submitQuiz}
                          className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl transition-all text-base"
                        >
                          Mark as Complete
                        </button>
                      );
                    })()}
                    <button
                      onClick={closeModule}
                      className="px-8 py-3.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl transition-all"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : (
                <div className="max-w-lg mx-auto text-center py-16">
                  {quizScore >= 80 ? (
                    <>
                      <div className="w-24 h-24 rounded-full bg-emerald-500/10 border-2 border-emerald-500/30 flex items-center justify-center mx-auto mb-8">
                        <CheckCircle className="w-12 h-12 text-emerald-400" />
                      </div>
                      <h3 className="text-3xl font-bold text-white mb-3">Excellent Work!</h3>
                      <p className="text-lg text-slate-400 mb-2">You scored {quizScore}% on this module</p>
                      <p className="text-sm text-emerald-400/70">Your risk score has been reduced</p>
                    </>
                  ) : quizScore >= 60 ? (
                    <>
                      <div className="w-24 h-24 rounded-full bg-amber-500/10 border-2 border-amber-500/30 flex items-center justify-center mx-auto mb-8">
                        <Award className="w-12 h-12 text-amber-400" />
                      </div>
                      <h3 className="text-3xl font-bold text-white mb-3">Good Effort!</h3>
                      <p className="text-lg text-slate-400 mb-2">You scored {quizScore}% on this module</p>
                      <p className="text-sm text-amber-400/70">Review the material to improve your score</p>
                    </>
                  ) : (
                    <>
                      <div className="w-24 h-24 rounded-full bg-red-500/10 border-2 border-red-500/30 flex items-center justify-center mx-auto mb-8">
                        <AlertCircle className="w-12 h-12 text-red-400" />
                      </div>
                      <h3 className="text-3xl font-bold text-white mb-3">Keep Learning</h3>
                      <p className="text-lg text-slate-400 mb-2">You scored {quizScore}% on this module</p>
                      <p className="text-sm text-red-400/70">Review the material and try again to improve</p>
                    </>
                  )}
                  <button
                    onClick={closeModule}
                    className="mt-10 px-10 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl transition-all text-base"
                  >
                    Done
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
