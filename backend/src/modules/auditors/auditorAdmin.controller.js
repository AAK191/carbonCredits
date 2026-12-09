import * as invites from './auditorInvite.service.js';
import * as organizations from './auditorOrganization.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';

export const invite = asyncHandler(async (req, res) => {
  const data = await invites.createInvite(req.user, req.body);
  sendSuccess(
    res,
    201,
    'Invitation issued. Share the activation link with the auditor now. It is shown only once.',
    data
  );
});

export const listInvites = asyncHandler(async (req, res) => {
  const data = await invites.listInvites(req.validatedQuery);
  sendSuccess(res, 200, 'Invitations retrieved', data);
});

export const revokeInvite = asyncHandler(async (req, res) => {
  const data = await invites.revokeInvite(req.user, req.params.id);
  sendSuccess(res, 200, 'Invitation revoked', { invite: data });
});

export const listOrganizations = asyncHandler(async (req, res) => {
  const data = await organizations.listOrganizations();
  sendSuccess(res, 200, 'Contracted organizations retrieved', { organizations: data });
});

export const createOrganization = asyncHandler(async (req, res) => {
  const data = await organizations.createOrganization(req.user, req.body);
  sendSuccess(res, 201, 'Contracted organization added', { organization: data });
});

export const updateOrganization = asyncHandler(async (req, res) => {
  const data = await organizations.updateOrganization(req.user, req.params.id, req.body);
  sendSuccess(res, 200, 'Contracted organization updated', { organization: data });
});