import { AccountRevokedError, revokedResponse } from './_lib/auth';
// getSession() throws AccountRevokedError for revoked non-owner accounts; map it to 403 for every endpoint.
export async function onRequest(context: { next: () => Promise<Response> }): Promise<Response> {
  try { return await context.next(); }
  catch (error) {
    if (error instanceof AccountRevokedError) return revokedResponse();
    throw error;
  }
}
