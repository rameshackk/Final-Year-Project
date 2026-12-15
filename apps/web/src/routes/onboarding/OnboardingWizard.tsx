import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../features/auth/useAuth.js';
import { skillsApi } from '../../features/skills/skillsApi.js';
import { CheckCircle2, ArrowRight, ArrowLeft, Plus, Trash2, Smartphone, Sparkles, Wand2 } from 'lucide-react';

const FALLBACK_SKILLS = [
  { id: 'react-ts', name: 'React & TypeScript', category: 'Frontend Web' },
  { id: 'python-fastapi', name: 'Python & FastAPI', category: 'Backend & AI' },
  { id: 'docker-k8s', name: 'Docker & Kubernetes', category: 'DevOps & Cloud' },
  { id: 'pg-vector', name: 'PostgreSQL & pgvector', category: 'Database & Data' },
  { id: 'sys-design', name: 'System Design & Architecture', category: 'Engineering' },
  { id: 'ui-ux', name: 'UI/UX & Design Systems', category: 'Design' },
];

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function OnboardingWizard() {
  const { user, completeOnboarding, isOnboarding } = useAuth();
  const [step, setStep] = useState(1);

  const { data: remoteSkills } = useQuery({
    queryKey: ['skills'],
    queryFn: skillsApi.getAllSkills,
    staleTime: 10 * 60 * 1000,
  });

  const skillsList = remoteSkills && remoteSkills.length > 0 ? remoteSkills : FALLBACK_SKILLS;

  // Step 1: Profile
  const [bio, setBio] = useState(
    user?.bio ||
      'Senior Full-Stack Engineer specializing in TypeScript, React, and Python FastAPI. Passionate about system design, AI agents, and mentoring developers.'
  );
  const [timezone, setTimezone] = useState(user?.timezone || 'Asia/Kolkata');

  // Step 2: Offer
  const [offers, setOffers] = useState([
    {
      skillId: skillsList[0]?.id || 'react-ts',
      headline: 'Full-stack application development & state management',
      description: 'I can guide you through component patterns, hooks, and clean UI design.',
      proficiency: 4,
      creditCost: 2,
    },
  ]);

  // Step 3: Want
  const [wants, setWants] = useState([
    {
      skillId: skillsList[2]?.id || 'docker-k8s',
      description: 'I want to learn container orchestration, Docker multi-stage builds, and deployment workflows.',
      targetLevel: 3,
    },
  ]);

  // Synchronize initial skill IDs once remote skills load
  useEffect(() => {
    if (remoteSkills && remoteSkills.length > 0) {
      setOffers((prev) => [
        {
          ...prev[0],
          skillId: remoteSkills[0].id,
        },
      ]);
      setWants((prev) => [
        {
          ...prev[0],
          skillId: remoteSkills[Math.min(2, remoteSkills.length - 1)].id,
        },
      ]);
    }
  }, [remoteSkills]);

  // Step 4: Availability & Phone
  const [slots, setSlots] = useState([
    { dayOfWeek: 1, startMin: 600, endMin: 720 }, // Mon 10:00 - 12:00
    { dayOfWeek: 3, startMin: 840, endMin: 960 }, // Wed 14:00 - 16:00
  ]);
  const [phone, setPhone] = useState('+91 98765 43210');
  const [otp, setOtp] = useState('123456');
  const [otpSent, setOtpSent] = useState(true);

  const handleFillDemoData = () => {
    const s1 = skillsList[0]?.id || 'react-ts';
    const s2 = skillsList[1]?.id || 'python-fastapi';
    const s3 = skillsList[2]?.id || 'docker-k8s';

    setBio(
      'Senior Full-Stack Engineer specializing in TypeScript, React, and Python FastAPI. Passionate about system design, AI agents, and mentoring developers in microservice architecture.'
    );
    setTimezone('Asia/Kolkata');
    setOffers([
      {
        skillId: s1,
        headline: 'Advanced React 19, TypeScript & High-Performance UI Architecture',
        description: 'Mentoring peers in enterprise state management, compound components, and Tailwind CSS design systems.',
        proficiency: 5,
        creditCost: 2,
      },
      {
        skillId: s2,
        headline: 'FastAPI, LangChain & pgvector RAG Systems',
        description: 'Building production-grade AI endpoints with vector embeddings and asynchronous background tasks.',
        proficiency: 4,
        creditCost: 2,
      },
    ]);
    setWants([
      {
        skillId: s3,
        description: 'Looking to master Kubernetes cluster management, Helm charts, and CI/CD deployment pipelines.',
        targetLevel: 4,
      },
    ]);
    setSlots([
      { dayOfWeek: 1, startMin: 600, endMin: 720 }, // Monday 10:00 - 12:00
      { dayOfWeek: 3, startMin: 840, endMin: 960 }, // Wednesday 14:00 - 16:00
      { dayOfWeek: 5, startMin: 600, endMin: 720 }, // Friday 10:00 - 12:00
    ]);
    setPhone('+91 98765 43210');
    setOtpSent(true);
    setOtp('123456');
  };

  const handleAddSlot = () => {
    setSlots([...slots, { dayOfWeek: 2, startMin: 600, endMin: 720 }]);
  };

  const handleRemoveSlot = (index: number) => {
    setSlots(slots.filter((_, i) => i !== index));
  };

  const handleFinish = async () => {
    await completeOnboarding({
      bio,
      timezone,
      skillsOffer: offers,
      skillsWant: wants,
      availability: slots,
      phone,
      otp,
    });
  };

  return (
    <div className="min-h-screen bg-paper py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Step Indicator Header Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white via-white to-teal-50/50 border border-slate-200/80 p-6 sm:p-7 shadow-xs text-center">
          <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl pointer-events-none -mr-16 -mt-16" />

          <div className="inline-flex items-center space-x-2 bg-teal-500/10 text-teal-800 border border-teal-600/25 px-3 py-1 rounded-full text-xs font-semibold mb-3 shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Setup Your Skill Profile</span>
          </div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-ink tracking-tight">
            Welcome to SkillSwap, {user?.name || 'Explorer'}
          </h1>
          <p className="text-slate-500 text-xs mt-1.5 max-w-md mx-auto">
            Complete the 4-step profile setup to start exchanging knowledge and unlock matching.
          </p>

          {/* Quick Demo Autofill Button */}
          <div className="mt-3.5">
            <button
              type="button"
              onClick={handleFillDemoData}
              className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-900 border border-amber-500/30 hover:bg-amber-100/80 transition-all shadow-2xs"
            >
              <Wand2 className="w-3 h-3 text-credit" />
              <span>⚡ Auto-Fill All 4 Steps with Demo Details</span>
            </button>
          </div>

          {/* Stepper Bar */}
          <div className="flex items-center justify-center space-x-3 mt-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center space-x-2">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all shadow-2xs ${
                    step === i
                      ? 'bg-teal-700 text-white ring-2 ring-teal-600 ring-offset-2 scale-105'
                      : step > i
                      ? 'bg-teal-50 text-teal-700 border border-teal-600/30'
                      : 'bg-slate-100 border border-slate-200 text-slate-500'
                  }`}
                >
                  {step > i ? <CheckCircle2 className="w-4 h-4 text-teal-600" /> : i}
                </div>
                {i < 4 && <div className={`w-8 h-0.5 ${step > i ? 'bg-teal-600' : 'bg-slate-200'}`} />}
              </div>
            ))}
          </div>
        </div>

        {/* Wizard Card Container */}
        <div className="card-surface p-6 sm:p-7 shadow-xs">
          {/* STEP 1: Bio & Goals */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display font-semibold text-base text-ink">
                  Step 1: Introduce Yourself
                </h2>
                <p className="text-xs text-slate mt-0.5">
                  Your bio helps peers understand your background and learning objectives.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Bio / Learning Mission
                </label>
                <textarea
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="I am a software engineer focused on distributed computing and modern web design..."
                  className="w-full px-3 py-2 text-sm bg-paper-pure border border-slate-border rounded-input text-ink focus:outline-none focus:ring-2 focus:ring-exchange focus:border-transparent transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Preferred Timezone
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-paper-pure border border-slate-border rounded-input text-ink focus:outline-none focus:ring-2 focus:ring-exchange focus:border-transparent transition-all"
                >
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="UTC">UTC (Universal Time)</option>
                  <option value="America/New_York">America/New_York (EST)</option>
                  <option value="Europe/London">Europe/London (GMT)</option>
                </select>
              </div>
            </div>
          )}

          {/* STEP 2: Skills to Offer */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display font-semibold text-base text-ink">
                  Step 2: Skills You Can Teach
                </h2>
                <p className="text-xs text-slate mt-0.5">
                  List skills you are proficient in. To activate sessions, you will complete Tier 2 verification.
                </p>
              </div>

              {offers.map((offer, idx) => (
                <div key={idx} className="p-4 bg-paper-subtle border border-slate-border rounded-card space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1">Skill</label>
                      <select
                        value={offer.skillId}
                        onChange={(e) => {
                          const updated = [...offers];
                          updated[idx].skillId = e.target.value;
                          setOffers(updated);
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-paper-pure border border-slate-border rounded-input text-ink focus:ring-1 focus:ring-exchange"
                      >
                        {skillsList.map((s) => (
                          <option key={s.id} value={s.id}>{s.name} ({s.category})</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1">
                        Proficiency (1 to 5)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={offer.proficiency}
                        onChange={(e) => {
                          const updated = [...offers];
                          updated[idx].proficiency = parseInt(e.target.value, 10) || 1;
                          setOffers(updated);
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-paper-pure border border-slate-border rounded-input text-ink focus:ring-1 focus:ring-exchange"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">Session Headline</label>
                    <input
                      type="text"
                      value={offer.headline}
                      onChange={(e) => {
                        const updated = [...offers];
                        updated[idx].headline = e.target.value;
                        setOffers(updated);
                      }}
                      className="w-full px-2.5 py-1.5 text-xs bg-paper-pure border border-slate-border rounded-input text-ink focus:ring-1 focus:ring-exchange"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">Detailed Description (Used for Vector Matching)</label>
                    <textarea
                      rows={2}
                      value={offer.description}
                      onChange={(e) => {
                        const updated = [...offers];
                        updated[idx].description = e.target.value;
                        setOffers(updated);
                      }}
                      className="w-full px-2.5 py-1.5 text-xs bg-paper-pure border border-slate-border rounded-input text-ink focus:ring-1 focus:ring-exchange"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-slate">Session Cost:</span>
                    <span className="tabular-nums font-bold text-credit text-xs">{offer.creditCost} Credits / session</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* STEP 3: Skills Wanted */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display font-semibold text-base text-ink">
                  Step 3: What Do You Want to Learn?
                </h2>
                <p className="text-xs text-slate mt-0.5">
                  Our vector matching engine uses this free text to find your highest-compatibility teachers.
                </p>
              </div>

              {wants.map((want, idx) => (
                <div key={idx} className="p-4 bg-paper-subtle border border-slate-border rounded-card space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">Target Skill</label>
                    <select
                      value={want.skillId}
                      onChange={(e) => {
                        const updated = [...wants];
                        updated[idx].skillId = e.target.value;
                        setWants(updated);
                      }}
                      className="w-full px-2.5 py-1.5 text-xs bg-paper-pure border border-slate-border rounded-input text-ink focus:ring-1 focus:ring-exchange"
                    >
                      {skillsList.map((s) => (
                        <option key={s.id} value={s.id}>{s.name} ({s.category})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">What specifically do you want to learn?</label>
                    <textarea
                      rows={3}
                      value={want.description}
                      onChange={(e) => {
                        const updated = [...wants];
                        updated[idx].description = e.target.value;
                        setWants(updated);
                      }}
                      placeholder="I am trying to learn how to design distributed event-driven systems..."
                      className="w-full px-2.5 py-1.5 text-xs bg-paper-pure border border-slate-border rounded-input text-ink focus:ring-1 focus:ring-exchange"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* STEP 4: Availability & Phone Verification */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display font-semibold text-base text-ink">
                  Step 4: Availability & Verification
                </h2>
                <p className="text-xs text-slate mt-0.5">
                  Set recurring weekly slots for peer matching and verify your phone for Tier 1 status.
                </p>
              </div>

              {/* Slots List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink">Weekly Available Time Slots</span>
                  <button
                    type="button"
                    onClick={handleAddSlot}
                    className="inline-flex items-center space-x-1 text-xs text-exchange font-medium hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Slot</span>
                  </button>
                </div>

                {slots.map((slot, idx) => (
                  <div key={idx} className="flex items-center space-x-2 p-2.5 bg-paper-subtle border border-slate-border rounded-btn text-xs">
                    <select
                      value={slot.dayOfWeek}
                      onChange={(e) => {
                        const updated = [...slots];
                        updated[idx].dayOfWeek = parseInt(e.target.value, 10);
                        setSlots(updated);
                      }}
                      className="px-2 py-1 bg-paper-pure border border-slate-border rounded text-xs text-ink"
                    >
                      {DAYS.map((d, dIdx) => (
                        <option key={dIdx} value={dIdx}>{d}</option>
                      ))}
                    </select>

                    <span className="text-slate font-medium">10:00 AM – 12:00 PM</span>

                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(idx)}
                      className="ml-auto p-1 text-slate hover:text-alert transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Phone OTP Stub */}
              <div className="p-4 bg-paper-subtle border border-slate-border rounded-card space-y-3">
                <div className="flex items-center space-x-2 text-xs font-semibold text-ink">
                  <Smartphone className="w-4 h-4 text-exchange" />
                  <span>Phone Verification (Tier 1 Upgrade)</span>
                </div>
                <p className="text-[11px] text-slate">
                  Tier 1 verification increases your trust score contribution ($V = 0.30$) and unlocks instant peer session confirmations.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="px-2.5 py-1.5 text-xs bg-paper-pure border border-slate-border rounded-input text-ink"
                  />
                  {!otpSent ? (
                    <button
                      type="button"
                      onClick={() => setOtpSent(true)}
                      className="btn-secondary text-xs py-1.5"
                    >
                      Send Demo OTP
                    </button>
                  ) : (
                    <input
                      type="text"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="Enter OTP (Use: 123456)"
                      className="px-2.5 py-1.5 text-xs bg-paper-pure border border-slate-border rounded-input text-ink font-mono"
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Wizard Action Footer */}
          <div className="mt-8 pt-5 border-t border-slate-border flex items-center justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="btn-secondary text-xs flex items-center space-x-1.5 py-2 px-3"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="btn-primary text-xs flex items-center space-x-1.5 py-2 px-4 ml-auto"
              >
                <span>Continue to Step {step + 1}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={isOnboarding}
                onClick={handleFinish}
                className="btn-primary text-xs flex items-center space-x-1.5 py-2 px-5 ml-auto"
              >
                <span>{isOnboarding ? 'Finalizing profile...' : 'Complete Profile & Enter Platform'}</span>
                {!isOnboarding && <CheckCircle2 className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
