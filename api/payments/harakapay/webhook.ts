import {
  BackendRequest,
  BackendResponse,
  handleHarakaPayWebhook,
} from '../../../server/backend.js';

export default async function handler(req: BackendRequest, res: BackendResponse) {
  await handleHarakaPayWebhook(req, res);
}
