import { FormEvent, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, GraduationCap, Plus, Save, Scale, Trash2, User } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.js';
import { apiClient } from '../../lib/apiClient.js';
import { useSkills } from '../../features/skills/useSkills.js';
import { useAuthStore } from '../../stores/authStore.js';
import { getCreditPolicy } from '../../features/credits/policyApi.js';
import { UserProfile } from '@skillswap/shared-types';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const LEVELS = ['Complete beginner', 'Beginner', 'Intermediate', 'Advanced', 'Expert'];

type Slot = { dayOfWeek: number; startMin: number; endMin: number };

const toHHMM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const fromHHMM = (v: string) => {
  const [h, m] = v.split(':').map(Number);
  return Math.min(1439, h * 60 + (m || 0));
};

/**
 * Profile & preferences (paper objective 1): what I can teach lives on the Dashboard,
 * what I want to learn and when I am available live here, because both feed the matcher.
 */
export function ProfileSettings() {
  const qc = useQueryClient();
  const { updateUser } = useAuthStore();
  const { skills, wants } = useSkills();
  const me = useQuery({ queryKey: ['me'], queryFn: async () => (await apiClient.get<UserProfile>('/users/me')).data });
  const policy = useQuery({ queryKey: ['credits', 'policy'], queryFn: getCreditPolicy });

  // ---- profile ----
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [slots, setSlots] = useState<Slot[]>([]);
  const [flash, setFlash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!me.data) return;
    setName(me.data.name ?? '');
    setBio(me.data.bio ?? '');
    setTimezone(me.data.timezone ?? 'Asia/Kolkata');
    setSlots(
      (me.data.availability ?? [])
        .map((s) => ({ dayOfWeek: s.dayOfWeek, startMin: s.startMin, endMin: s.endMin }))
        .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startMin - b.startMin)
    );
  }, [me.data]);

  const show = (msg: string) => {
    setError(null);
    setFlash(msg);
    setTimeout(() => setFlash(null), 3000);
  };
  const fail = (err: any) => setError(err?.response?.data?.error ?? err?.response?.data?.issues?.[0]?.message ?? 'Something went wrong');

  const saveProfile = useMutation({
    mutationFn: async () => (await apiClient.patch('/users/me', { name, bio, timezone })).data,
    onSuccess: (u: any) => {
      updateUser({ name: u.name, bio: u.bio, timezone: u.timezone } as any);
      qc.invalidateQueries({ queryKey: ['me'] });
      show('Profile saved');
    },
    onError: fail,
  });

  const saveSlots = useMutation({
    mutationFn: async () => (await apiClient.post('/skills/availability', { slots })).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['me'] });
      qc.invalidateQueries({ queryKey: ['matches'] });
      show('Availability saved');
    },
    onError: fail,
  });

  // ---- learning goals ----
  const [wantSkill, setWantSkill] = useState('');
  const [wantDesc, setWantDesc] = useState('');
  const [wantLevel, setWantLevel] = useState(2);
  const addWant = useMutation({
    mutationFn: async () =>
      (await apiClient.post('/skills/wants', { skillId: wantSkill, description: wantDesc, targetLevel: wantLevel })).data,
    onSuccess: () => {
      setWantDesc('');
      setWantSkill('');
      qc.invalidateQueries({ queryKey: ['my-wants'] });
      show('Learning goal added');
    },
    onError: fail,
  });
  const delWant = useMutation({
    mutationFn: async (id: string) => (await apiClient.delete(`/skills/wants/${id}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-wants'] }),
    onError: fail,
  });

  const slotInvalid = slots.some((s) => s.endMin <= s.startMin);
  const p = policy.data;

  return (
    <AppShell title="Profile Settings">
      <div className="space-y-6 max-w-5xl">
        {(flash || error) && (
          <div role="status" className={`p-3 rounded-xl text-xs border ${error ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
            {error ?? flash}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Profile */}
          <form
            className="card-surface space-y-3"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              saveProfile.mutate();
            }}
          >
            <h2 className="font-display font-bold text-base text-ink flex items-center gap-2">
              <User className="w-4 h-4 text-teal-700" /> Your profile
            </h2>
            <label className="block text-xs space-y-1">
              <span className="font-semibold text-slate-700">Name</span>
              <input className="input w-full text-sm" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={60} required />
            </label>
            <label className="block text-xs space-y-1">
              <span className="font-semibold text-slate-700">Bio</span>
              <textarea className="input w-full text-sm min-h-[80px]" value={bio} maxLength={500} onChange={(e) => setBio(e.target.value)} />
            </label>
            <label className="block text-xs space-y-1">
              <span className="font-semibold text-slate-700">Time zone</span>
              <input className="input w-full text-sm" value={timezone} onChange={(e) => setTimezone(e.target.value)} placeholder="Asia/Kolkata" />
              <span className="text-[11px] text-slate">Used to line up your availability with teachers in other time zones.</span>
            </label>
            <button className="btn-primary text-xs flex items-center gap-1.5" disabled={saveProfile.isPending}>
              <Save className="w-3.5 h-3.5" /> Save profile
            </button>
          </form>

          {/* Credit policy */}
          <div className="card-surface space-y-3 text-xs">
            <h2 className="font-display font-bold text-base text-ink flex items-center gap-2">
              <Scale className="w-4 h-4 text-teal-700" /> Barter economy rules
            </h2>
            {p ? (
              <>
                <Row label="Credit balance" value={`${p.balance} / ${p.maxBalance} cap`} />
                <div className="h-2 rounded-full bg-slate-100">
                  <div className="h-2 rounded-full bg-amber-500" style={{ width: `${Math.min(100, (p.balance / p.maxBalance) * 100)}%` }} />
                </div>
                <Row label="Sessions taught" value={p.taught} />
                <Row label="Sessions learned" value={p.learned} />
                <Row label="Teach-to-learn ratio" value={p.ratio === null ? 'n/a' : p.ratio.toFixed(2)} />
                <ul className="list-disc pl-4 text-slate-600 space-y-1 pt-1">
                  <li>New members start with {p.onboardingGrant} credits so nobody is stuck at zero.</li>
                  <li>
                    After {p.freeLearningSessions} learning sessions you need to teach at least{' '}
                    {Math.round(p.minTeachToLearnRatio * 100)}% as many sessions as you learn.
                  </li>
                  <li>Balances are capped at {p.maxBalance} credits so credits keep circulating.</li>
                </ul>
                <div className={`p-2.5 rounded-lg ${p.canLearn ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
                  {p.canLearn ? 'You can request learning sessions.' : p.reason}
                  {p.atCap && ' You are at the balance cap: spend credits before accepting new teaching requests.'}
                </div>
              </>
            ) : (
              <p className="text-slate">Loading...</p>
            )}
          </div>
        </div>

        {/* Learning goals */}
        <section className="card-surface space-y-4">
          <h2 className="font-display font-bold text-base text-ink flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-teal-700" /> What I want to learn
          </h2>
          <div className="space-y-2">
            {wants.length === 0 && <p className="text-xs text-slate">No learning goals yet. They pre-fill your matches.</p>}
            {wants.map((w) => (
              <div key={w.id} className="flex items-start justify-between gap-3 p-3 rounded-xl border border-slate-border bg-paper-subtle/60 text-xs">
                <div>
                  <div className="font-bold text-ink">
                    {w.skill?.name} <span className="font-normal text-slate">· target {LEVELS[w.targetLevel - 1]}</span>
                  </div>
                  <p className="text-slate-600 mt-0.5">{w.description}</p>
                </div>
                <button onClick={() => delWant.mutate(w.id)} className="text-slate hover:text-rose-600" aria-label="Remove learning goal">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
          <form
            className="grid grid-cols-1 md:grid-cols-[200px_1fr_170px_auto] gap-2 text-xs"
            onSubmit={(e) => {
              e.preventDefault();
              addWant.mutate();
            }}
          >
            <select className="input text-xs" value={wantSkill} onChange={(e) => setWantSkill(e.target.value)} required aria-label="Skill">
              <option value="">Choose a skill</option>
              {skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              className="input text-xs"
              placeholder="Describe it in your own words (min 15 characters)"
              value={wantDesc}
              minLength={15}
              onChange={(e) => setWantDesc(e.target.value)}
              required
              aria-label="Learning goal description"
            />
            <select className="input text-xs" value={wantLevel} onChange={(e) => setWantLevel(Number(e.target.value))} aria-label="Target level">
              {LEVELS.map((l, i) => (
                <option key={l} value={i + 1}>
                  Target: {l}
                </option>
              ))}
            </select>
            <button className="btn-primary text-xs flex items-center gap-1" disabled={addWant.isPending}>
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </form>
        </section>

        {/* Availability */}
        <section className="card-surface space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-ink flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-teal-700" /> Weekly availability
            </h2>
            <button
              type="button"
              className="btn-secondary text-xs flex items-center gap-1"
              onClick={() => setSlots([...slots, { dayOfWeek: 6, startMin: 600, endMin: 720 }])}
            >
              <Plus className="w-3.5 h-3.5" /> Add slot
            </button>
          </div>
          <p className="text-xs text-slate">Times are in your time zone ({timezone}). Matching only shows teachers who share at least one window with you.</p>
          <div className="space-y-2">
            {slots.length === 0 && <p className="text-xs text-slate">No slots yet.</p>}
            {slots.map((s, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  className="input text-xs"
                  value={s.dayOfWeek}
                  onChange={(e) => setSlots(slots.map((x, j) => (j === i ? { ...x, dayOfWeek: Number(e.target.value) } : x)))}
                  aria-label="Day"
                >
                  {DAYS.map((d, k) => (
                    <option key={d} value={k}>
                      {d}
                    </option>
                  ))}
                </select>
                <input
                  type="time"
                  className="input text-xs"
                  value={toHHMM(s.startMin)}
                  onChange={(e) => setSlots(slots.map((x, j) => (j === i ? { ...x, startMin: fromHHMM(e.target.value) } : x)))}
                  aria-label="Start time"
                />
                <span className="text-slate">to</span>
                <input
                  type="time"
                  className="input text-xs"
                  value={toHHMM(s.endMin)}
                  onChange={(e) => setSlots(slots.map((x, j) => (j === i ? { ...x, endMin: fromHHMM(e.target.value) } : x)))}
                  aria-label="End time"
                />
                {s.endMin <= s.startMin && <span className="text-rose-600">End must be after start</span>}
                <button onClick={() => setSlots(slots.filter((_, j) => j !== i))} className="text-slate hover:text-rose-600" aria-label="Remove slot">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
          <button className="btn-primary text-xs flex items-center gap-1.5" disabled={saveSlots.isPending || slotInvalid} onClick={() => saveSlots.mutate()}>
            <Save className="w-3.5 h-3.5" /> Save availability
          </button>
        </section>
      </div>
    </AppShell>
  );
}

function Row({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex justify-between">
      <span className="text-slate-600">{label}</span>
      <span className="font-semibold text-ink tabular-nums">{value}</span>
    </div>
  );
}
