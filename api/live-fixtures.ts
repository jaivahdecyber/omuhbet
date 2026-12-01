import {
  BackendRequest,
  BackendResponse,
  handleLiveFixtures,
} from '../server/backend.js';

export default async function handler(req: BackendRequest, res: BackendResponse) {
  await handleLiveFixtures(req, res);
}
