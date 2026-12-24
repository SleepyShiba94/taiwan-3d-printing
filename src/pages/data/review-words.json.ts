import { GET as reviews } from './reviews.json';

/** Only the searchable words of each review, in the same form the filter on /reviews/ uses, so that the site search can count matches without loading every card. */
export const GET = async () => new Response(JSON.stringify(((await (await reviews()).json()) as { k: string }[]).map((r) => r.k)), { headers: { 'content-type': 'application/json' } });
