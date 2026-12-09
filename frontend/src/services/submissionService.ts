import { api } from './api';
import type { ApiResponse } from '../types/auth';
import type { CalculationResult, EvidenceFile, MeasurementEntry, Submission, Workspace } from '../types/submission';

export const submissionService = {
  workspace: (assignmentId: string) =>
    api
      .get<ApiResponse<Workspace>>(`/submissions/assignment/${assignmentId}`)
      .then((r) => r.data.data),

  saveDraft: (assignmentId: string, measurements: MeasurementEntry[]) =>
    api
      .put<ApiResponse<{ submission: Submission; calculation: CalculationResult }>>(
        `/submissions/assignment/${assignmentId}/measurements`,
        { measurements }
      )
      .then((r) => r.data.data),

  submit: (assignmentId: string) =>
    api
      .post<ApiResponse<{ submission: Submission }>>(`/submissions/assignment/${assignmentId}/submit`)
      .then((r) => r.data.data.submission),

  uploadEvidence: (assignmentId: string, documentType: string, file: File) => {
    const form = new FormData();
    form.append('documentType', documentType);
    form.append('file', file);

    // Leave Content-Type unset so the browser adds the multipart boundary.
    return api
      .post<ApiResponse<{ evidence: EvidenceFile }>>(
        `/submissions/assignment/${assignmentId}/evidence`,
        form,
        { headers: { 'Content-Type': undefined } }
      )
      .then((r) => r.data.data.evidence);
  },

  // Downloads through the API with the auth header, then saves the blob locally.
  download: async (file: EvidenceFile) => {
    const response = await api.get(`/evidence/${file._id}/download`, { responseType: 'blob' });
    const url = URL.createObjectURL(response.data as Blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.originalName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};