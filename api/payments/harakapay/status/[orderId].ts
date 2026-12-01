import {
  BackendRequest,
  BackendResponse,
  handleHarakaPayStatus,
} from '../../../../server/backend.js';

export default async function handler(req: BackendRequest, res: BackendResponse) {
  const q = req.query?.orderId;
  let orderId = Array.isArray(q) ? q[0] : q;
  if (!orderId && req.url) {
    const cleanPath = req.url.split('?')[0];
    const segments = cleanPath.split('/').filter(Boolean);
    orderId = segments[segments.length - 1];
  }
  await handleHarakaPayStatus(req, res, orderId);
}
