import { handleRevalidate } from '../../lib/revalidate';

// POST med "Authorization: Bearer <REVALIDATE_SECRET>" bygger om /lediga-rum direkt.
// Anropas varje timme av GitHub Actions (.github/workflows/revalidate-lediga-rum.yml).
export default function handler(req, res) {
  return handleRevalidate(req, res);
}
