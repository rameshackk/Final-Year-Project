import React, { useState } from 'react';
import { useSkills } from '../../features/skills/useSkills.js';
import { Plus, X, AlertCircle } from 'lucide-react';

interface SkillFormProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

export function SkillForm({ isOpen, onClose, onCreated }: SkillFormProps) {
  const { skills, createOffer, isCreatingOffer, createOfferError } = useSkills();
  const [skillId, setSkillId] = useState(skills[0]?.id || '');
  const [headline, setHeadline] = useState('');
  const [description, setDescription] = useState('');
  const [proficiency, setProficiency] = useState(3);
  const [creditCost, setCreditCost] = useState(2);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createOffer({
        skillId: skillId || skills[0]?.id,
        headline,
        description,
        proficiency,
        creditCost,
        isActive: false, // Created as unverified until Tier 2 is achieved
      });
      onCreated?.();
      onClose();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-xs p-4">
      <div className="modal-panel bg-paper-pure border border-slate-border rounded-card max-w-lg w-full p-6 shadow-overlay relative animate-in fade-in zoom-in-95 duration-150">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-btn text-slate hover:text-ink hover:bg-paper-subtle transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <h2 className="font-display font-bold text-lg text-ink mb-1">
          Create New Skill Listing
        </h2>
        <p className="text-xs text-slate mb-4">
          Add a skill you can teach. Once created, complete Tier 2 verification to activate it for peer matching.
        </p>

        {createOfferError && (
          <div className="mb-4 p-3 bg-alert-light text-alert rounded-btn text-xs font-medium border border-alert/20 flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{(createOfferError as any).response?.data?.error || 'Failed to create skill listing.'}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Select Skill Category
            </label>
            <select
              value={skillId || skills[0]?.id}
              onChange={(e) => setSkillId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-paper-pure border border-slate-border rounded-input text-ink focus:outline-none focus:ring-1 focus:ring-exchange"
            >
              {skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.category})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Session Headline
            </label>
            <input
              type="text"
              required
              minLength={5}
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Building Production-Ready Microservices in Go"
              className="w-full px-3 py-2 text-xs bg-paper-pure border border-slate-border rounded-input text-ink focus:outline-none focus:ring-1 focus:ring-exchange"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Teaching Scope & Description (Vector Embedded)
            </label>
            <textarea
              rows={3}
              required
              minLength={15}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your teaching format, curriculum topics, and prerequisite knowledge..."
              className="w-full px-3 py-2 text-xs bg-paper-pure border border-slate-border rounded-input text-ink focus:outline-none focus:ring-1 focus:ring-exchange"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Your Proficiency (1 to 5)
              </label>
              <input
                type="number"
                min={1}
                max={5}
                value={proficiency}
                onChange={(e) => setProficiency(parseInt(e.target.value, 10))}
                className="w-full px-3 py-2 text-xs bg-paper-pure border border-slate-border rounded-input text-ink focus:ring-1 focus:ring-exchange"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Session Cost (Credits)
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={creditCost}
                onChange={(e) => setCreditCost(parseInt(e.target.value, 10))}
                className="w-full px-3 py-2 text-xs bg-paper-pure border border-slate-border rounded-input text-ink focus:ring-1 focus:ring-exchange font-semibold text-credit"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-border flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary text-xs py-2 px-3"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreatingOffer}
              className="btn-primary text-xs flex items-center space-x-1.5 py-2 px-4"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isCreatingOffer ? 'Saving Listing...' : 'Create Skill Listing'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
