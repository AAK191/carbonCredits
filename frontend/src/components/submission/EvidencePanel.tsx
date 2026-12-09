import { useState } from 'react';
import type { EvidenceFile } from '../../types/submission';
import { formatBytes, formatDate, shortHash } from '../../utils/format';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

interface EvidencePanelProps {
  documentTypes: string[];
  evidence: EvidenceFile[];
  editable: boolean;
  onUpload: (documentType: string, file: File) => Promise<void>;
  onDownload: (file: EvidenceFile) => Promise<void>;
}

export function EvidencePanel({ documentTypes, evidence, editable, onUpload, onDownload }: EvidencePanelProps) {
  const [pending, setPending] = useState<Record<string, File | null>>({});
  const [uploading, setUploading] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const handleUpload = async (documentType: string) => {
    const file = pending[documentType];
    if (!file) return;
    setUploading(documentType);
    try {
      await onUpload(documentType, file);
      setPending((p) => ({ ...p, [documentType]: null }));
    } finally {
      setUploading(null);
    }
  };

  const handleDownload = async (file: EvidenceFile) => {
    setDownloadingId(file._id);
    try {
      await onDownload(file);
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {documentTypes.map((type) => {
        const versions = evidence
          .filter((e) => e.documentType === type)
          .sort((a, b) => b.version - a.version);
        const current = versions.find((v) => v.status === 'ACTIVE');

        return (
          <div key={type} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-medium text-brand-ink">{type}</p>
                <p className="text-xs text-slate-500">
                  {current ? `Current version ${current.version}` : 'Not uploaded yet'}
                </p>
              </div>
              {current ? <Badge tone="emerald">Uploaded</Badge> : <Badge tone="amber">Required</Badge>}
            </div>

            {versions.length > 0 && (
              <ul className="mt-4 divide-y divide-slate-100 text-sm">
                {versions.map((v) => (
                  <li key={v._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0 space-y-0.5">
                      <p className="flex items-center gap-2 font-medium">
                        v{v.version} · {v.originalName}
                        {v.status === 'SUPERSEDED' && <Badge tone="slate">Superseded</Badge>}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatBytes(v.sizeBytes)} · uploaded {formatDate(v.uploadedAt)} · SHA-256{' '}
                        <span className="font-mono" title={v.sha256}>
                          {shortHash(v.sha256)}
                        </span>
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      loading={downloadingId === v._id}
                      onClick={() => handleDownload(v)}
                    >
                      Download
                    </Button>
                  </li>
                ))}
              </ul>
            )}

            {editable && (
              <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                <input
                  key={versions.length}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.csv"
                  className="text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-forest/10 file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand-forest"
                  onChange={(e) =>
                    setPending((p) => ({ ...p, [type]: e.target.files?.[0] ?? null }))
                  }
                />
                <Button
                  variant="secondary"
                  disabled={!pending[type]}
                  loading={uploading === type}
                  onClick={() => handleUpload(type)}
                >
                  {current ? 'Upload new version' : 'Upload'}
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}