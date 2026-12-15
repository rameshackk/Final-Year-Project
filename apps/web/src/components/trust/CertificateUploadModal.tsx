import React, { useState } from 'react';
import { useSkills } from '../../features/skills/useSkills.js';
import { Upload, X, CheckCircle2, ShieldCheck } from 'lucide-react';

interface CertificateUploadModalProps {
  skillId: string;
  skillName: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function CertificateUploadModal({
  skillId,
  skillName,
  isOpen,
  onClose,
  onSuccess,
}: CertificateUploadModalProps) {
  const { submitCertificate, isSubmittingCertificate } = useSkills();
  const [fileData, setFileData] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onloadend = () => {
        setFileData(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileData) return;

    await submitCertificate({
      skillId,
      fileData,
      note,
    });

    setSubmitted(true);
    setTimeout(() => {
      onSuccess?.();
      onClose();
    }, 1500);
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

        <div className="flex items-center space-x-2 text-exchange mb-2">
          <ShieldCheck className="w-5 h-5" />
          <span className="text-xs font-semibold uppercase tracking-wider">Tier 2 Verification Gate</span>
        </div>

        <h2 className="font-display font-bold text-lg text-ink">
          Verify Competence: {skillName}
        </h2>
        <p className="text-xs text-slate mt-1 mb-5">
          Upload certificates, degrees, GitHub repo links, or portfolio documents to prove teaching competence.
        </p>

        {submitted ? (
          <div className="p-6 bg-exchange-light text-exchange rounded-card text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 mx-auto animate-bounce" />
            <div className="font-semibold text-sm">Certificate Submitted to Admin Queue</div>
            <p className="text-xs text-slate">
              Your credentials are under review. Once approved, your skill offer will go live immediately.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="border-2 border-dashed border-slate-border rounded-card p-6 text-center hover:border-exchange transition-colors cursor-pointer relative bg-paper-subtle">
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                onChange={handleFileChange}
                required
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <Upload className="w-8 h-8 text-slate mx-auto mb-2" />
              <div className="text-xs font-semibold text-ink">
                {fileName ? fileName : 'Click to select or drag and drop certificate file'}
              </div>
              <p className="text-[10px] text-slate mt-1">PDF, PNG, or JPG up to 10MB</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Context / Notes for Reviewer (Optional)
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Certified Kubernetes Administrator (CKA) ID #104958, 4 years hands-on production experience."
                className="w-full px-3 py-2 text-xs bg-paper-pure border border-slate-border rounded-input text-ink focus:outline-none focus:ring-1 focus:ring-exchange"
              />
            </div>

            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-border">
              <button
                type="button"
                onClick={onClose}
                className="btn-secondary text-xs py-2 px-3"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmittingCertificate || !fileData}
                className="btn-primary text-xs py-2 px-4"
              >
                {isSubmittingCertificate ? 'Uploading Proof...' : 'Submit for Admin Verification'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
