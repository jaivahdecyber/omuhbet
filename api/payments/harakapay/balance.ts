import {
  BackendRequest,
  BackendResponse,
  handleHarakaPayBalance,
} from '../../../server/backend.js';

export default async function handler(req: BackendRequest, res: BackendResponse) {
  await handleHarakaPayBalance(req, res);
}
