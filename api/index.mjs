import { handleApiRequest } from '../server/app.mjs';

/**
 * Single Vercel Serverless Function entry point handling all `/api/*` routes.
 * Reuses the exact backend router and services used on localhost.
 */
export default async function handler(req, res) {
  return handleApiRequest(req, res);
}
