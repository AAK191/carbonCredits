import mongoose from 'mongoose';

const auditEventSchema = new mongoose.Schema(
  {
    sequence: { type: Number, required: true, unique: true, min: 1 },
    entityType: {
      type: String,
      required: true,
      enum: [
        'USER',
        'ASSIGNMENT',
        'SUBMISSION',
        'EVIDENCE',
        'LISTING',
        'TRANSACTION',
        'CHALLENGE',
        'EMISSION_FACTOR',
        'AUDITOR_ORGANIZATION',
        'AUDITOR_INVITE',
      ],
      index: true,
    },
    entityId: { type: String, required: true, index: true },
    action: { type: String, required: true, trim: true, maxlength: 80 },
    actorId: { type: String, default: null },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    timestamp: { type: String, required: true },
    previousHash: { type: String, required: true, match: /^[a-f0-9]{64}$/ },
    hash: { type: String, required: true, unique: true, match: /^[a-f0-9]{64}$/ },
  },
  { versionKey: false }
);

// Append-only. Events can be created but never changed or removed through Mongoose.
// Append-only. Events can be created but never changed or removed through Mongoose.
const rejectChange = function () {
  throw new Error('Audit events are append-only and cannot be modified or deleted');
};

auditEventSchema.pre(
  [
    'updateOne',
    'updateMany',
    'findOneAndUpdate',
    'findOneAndReplace',
    'replaceOne',
    'deleteOne',
    'deleteMany',
    'findOneAndDelete',
  ],
  rejectChange
);

auditEventSchema.pre('save', function () {
  if (!this.isNew) {
    throw new Error('Audit events are append-only and cannot be modified');
  }
});

export const AuditEvent = mongoose.model('AuditEvent', auditEventSchema);

