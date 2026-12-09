import { randomUUID } from 'node:crypto';
import { EvidenceFile } from '../../models/EvidenceFile.js';
import { Submission } from '../../models/Submission.js';
import { ApiError } from '../../utils/ApiError.js';
import { sha256Hex } from '../../utils/crypto.js';
import { validateEvidenceFile } from '../../utils/fileSignature.js';
import { findCompanyByOwner } from '../companies/company.service.js';
import {
  assertEditable,
  getCompanyAssignment,
  getOrCreateDraft,
} from '../submissions/submission.service.js';
import { appendAuditEvent } from '../audit/audit.service.js';
import { createTemporaryDownloadUrl, storePrivateFile } from './evidence.storage.js';

export const uploadEvidence = async ({ company, user, assignmentId, documentType, file }) => {
  if (!file) throw new ApiError(400, 'Choose a file to upload');

  const { assignment, challenge } = await getCompanyAssignment(company, assignmentId);
  if (!challenge.requiredDocuments.includes(documentType)) {
    throw new ApiError(400, 'This document type is not required for this challenge');
  }

  const submission = await getOrCreateDraft(company, assignment);
  assertEditable(assignment, submission);

  const detected = validateEvidenceFile(file.buffer, file.originalname);
  const sha256 = sha256Hex(file.buffer);

  // Versions are counted per assignment, so evidence carries across review cycles.
  const previous = await EvidenceFile.findOne({ assignment: assignment._id, documentType })
    .sort({ version: -1 })
    .lean();
  const version = previous ? previous.version + 1 : 1;

  const publicId = `carbonbridge/evidence/${company._id}/${assignment._id}/${randomUUID()}.${detected.ext}`;
  const uploaded = await storePrivateFile(file.buffer, publicId);

  const evidence = await EvidenceFile.create({
    submission: submission._id,
    assignment: assignment._id,
    company: company._id,
    uploadedBy: user._id,
    documentType,
    originalName: file.originalname,
    mimeType: detected.mime,
    sizeBytes: file.size,
    sha256,
    version,
    supersedes: previous?._id ?? null,
    storage: { provider: 'cloudinary', publicId: uploaded.public_id, resourceType: 'raw' },
  });

  await EvidenceFile.updateMany(
    {
      assignment: assignment._id,
      documentType,
      status: 'ACTIVE',
      _id: { $ne: evidence._id },
    },
    { status: 'SUPERSEDED' }
  );

  await appendAuditEvent({
    entityType: 'EVIDENCE',
    entityId: evidence._id,
    action: version > 1 ? 'DOCUMENT_VERSION_CREATED' : 'DOCUMENT_UPLOADED',
    actorId: user._id,
    details: {
      assignmentId: String(assignment._id),
      documentType,
      version,
      supersedes: previous ? String(previous._id) : null,
      sha256,
      sizeBytes: file.size,
    },
  });

  return EvidenceFile.findById(evidence._id).select('-storage').lean();
};

export const getDownloadTarget = async (user, evidenceId) => {
  const evidence = await EvidenceFile.findById(evidenceId);
  if (!evidence) throw new ApiError(404, 'Evidence not found');

  if (user.role === 'COMPANY') {
    const company = await findCompanyByOwner(user._id);
    if (!company || String(company._id) !== String(evidence.company)) {
      throw new ApiError(404, 'Evidence not found');
    }
  }

  if (user.role === 'AUDITOR') {
    // Auditors can open files only for assignments they are reviewing.
    const assigned = await Submission.exists({ assignment: evidence.assignment, auditor: user._id });
    if (!assigned) throw new ApiError(404, 'Evidence not found');

    await appendAuditEvent({
      entityType: 'EVIDENCE',
      entityId: evidence._id,
      action: 'DOCUMENT_ACCESSED',
      actorId: user._id,
      details: { documentType: evidence.documentType, version: evidence.version },
    });
  }

  return evidence;
};

export const fetchEvidenceFile = async (evidence) => {
  const url = createTemporaryDownloadUrl(evidence.storage.publicId);
  const response = await fetch(url);
  if (!response.ok) {
    throw new ApiError(502, 'The file could not be retrieved from storage');
  }
  return Buffer.from(await response.arrayBuffer());
};