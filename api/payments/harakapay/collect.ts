import {
  BackendRequest,
  BackendResponse,
  handleHarakaPayCollect,
} from '../../../server/backend.js';

export default async function handler(req: BackendRequest, res: BackendResponse) {
  await handleHarakaPayCollect(req, res);
}
