import { useState } from 'react';
import { SkillOffer } from '@skillswap/shared-types';
import { ShieldCheck, Award, Trash2, FileText, CheckCircle2, AlertTriangle } from 'lucide-react';
import { CertificateUploadModal } from '../trust/CertificateUploadModal.js';
import { QuizRunner } from './QuizRunner.js';

interface SkillCardProps {
  offer: SkillOffer;
  onDelete?: (id: string) => void;
  onVerified?: () => void;
}

export function SkillCard({ offer, onDelete, onVerified }: SkillCardProps) {
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);

  return (
    <div className="card-surface flex flex-col justify-between space-y-4 hover:border-slate transition-all">
      {/* Header */}
      <div>
        <div className="flex items-start justify-between gap-2 mb-2">
          <div>
            <div className="text-[11px] font-semibold text-slate uppercase tracking-wider">
              {offer.skill?.category || 'General'}
            </div>
            <h3 className="font-display font-semibold text-base text-ink mt-0.5">
              {offer.skill?.name || offer.headline}
            </h3>
          </div>

          {/* Verification Badge */}
          {offer.isVerified ? (
            <span className="inline-flex items-center space-x-1 px-2.5 py-1 bg-exchange-light text-exchange rounded-full text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Tier 2+ Verified</span>
            </span>
          ) : (
            <span className="inline-flex items-center space-x-1 px-2.5 py-1 bg-alert-light text-alert rounded-full text-xs font-semibold">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Unverified (Inactive)</span>
            </span>
          )}
        </div>

        <p className="text-xs text-slate line-clamp-2 leading-relaxed">
          {offer.description}
        </p>
      </div>

      {/* Metrics Row */}
      <div className="pt-3 border-t border-slate-border flex items-center justify-between text-xs">
        <div>
          <span className="text-slate">Proficiency: </span>
          <span className="font-semibold text-ink">Level {offer.proficiency}/5</span>
        </div>
        <div>
          <span className="text-slate">Session Cost: </span>
          <span className="tabular-nums font-bold text-credit">{offer.creditCost} Credits</span>
        </div>
      </div>

      {/* C1 Competence Actions */}
      {!offer.isVerified ? (
        <div className="p-3 bg-paper-subtle border border-slate-border rounded-btn space-y-2">
          <div className="text-[11px] font-semibold text-ink flex items-center space-x-1">
            <Award className="w-3.5 h-3.5 text-exchange" />
            <span>Unlock & Activate This Offer:</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setQuizOpen(true)}
              className="btn-primary text-xs py-1.5 flex items-center justify-center space-x-1"
            >
              <Award className="w-3.5 h-3.5" />
              <span>Take Quiz</span>
            </button>
            <button
              onClick={() => setCertModalOpen(true)}
              className="btn-secondary text-xs py-1.5 flex items-center justify-center space-x-1"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Upload Cert</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="p-2 bg-exchange-light/50 rounded-btn flex items-center justify-between text-xs text-exchange">
          <div className="flex items-center space-x-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span className="font-medium">Live for matching & session requests</span>
          </div>
          {onDelete && (
            <button
              onClick={() => onDelete(offer.id)}
              className="text-slate hover:text-alert p-1"
              title="Delete Offer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Modals */}
      <CertificateUploadModal
        skillId={offer.skillId}
        skillName={offer.skill?.name || offer.headline}
        isOpen={certModalOpen}
        onClose={() => setCertModalOpen(false)}
        onSuccess={onVerified}
      />

      <QuizRunner
        skillId={offer.skillId}
        skillName={offer.skill?.name || offer.headline}
        isOpen={quizOpen}
        onClose={() => setQuizOpen(false)}
        onPassed={onVerified}
      />
    </div>
  );
}
