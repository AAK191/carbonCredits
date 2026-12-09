import * as challengeService from './challenge.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';

export const list = asyncHandler(async (req, res) => {
  const data = await challengeService.listChallenges(req.user, req.validatedQuery);
  sendSuccess(res, 200, 'Challenges retrieved', data);
});

export const getOne = asyncHandler(async (req, res) => {
  const challenge = await challengeService.getChallenge(req.user, req.params.id);
  sendSuccess(res, 200, 'Challenge retrieved', { challenge });
});

export const create = asyncHandler(async (req, res) => {
  const challenge = await challengeService.createChallenge(req.user, req.body);
  sendSuccess(res, 201, 'Challenge created', { challenge });
});

export const update = asyncHandler(async (req, res) => {
   const challenge = await challengeService.updateChallenge(req.user, req.params.id, req.body);  sendSuccess(res, 200, 'Challenge updated', { challenge });
});