import { cleanup, moderate, moderationQueue } from './admin.ts';
import { currentUser, devLogin, devLoginAllowed, enabledProviders, finishOAuth, logout, type Provider, startOAuth } from './auth.ts';
import * as community from './community.ts';
import * as reviews from './reviews.ts';
import * as models from './models.ts';
import { creatorPage, modelPage, modelSitemap } from './pages.ts';
import { type Ctx, crossOrigin, type Env, HttpError, isAdmin, json } from './util.ts';

const ID = '([0-9a-f-]{36})';
type Handler = (ctx: Ctx, ...params: string[]) => Promise<Response> | Response;
const routes: [string, RegExp, Handler][] = ([
  ['GET', '/api/session', async (ctx) => json({
    user: ctx.user ? { ...(await community.ensureProfile(ctx.env, ctx.user)), admin: isAdmin(ctx.env, ctx.user) } : null,
    providers: enabledProviders(ctx.env), devLogin: devLoginAllowed(ctx),
  })],
  ['GET', '/api/auth/start/(google|github)', (ctx, p) => startOAuth(ctx, p as Provider)],
  ['GET', '/api/auth/callback/(google|github)', (ctx, p) => finishOAuth(ctx, p as Provider)],
  ['POST', '/api/auth/logout', logout],
  ['POST', '/api/auth/dev', devLogin],
  ['PUT', '/api/me', community.updateMe],
  ['DELETE', '/api/me', community.deleteMe],
  ['GET', '/api/me/export', community.exportMe],
  ['GET', '/api/models', models.listModels],
  ['POST', '/api/models', models.createModel],
  ['GET', `/api/models/${ID}`, models.getModel],
  ['PATCH', `/api/models/${ID}`, models.updateModel],
  ['DELETE', `/api/models/${ID}`, models.deleteModel],
  ['POST', `/api/models/${ID}/submit`, models.submitModel],
  ['POST', `/api/models/${ID}/files`, models.addFiles],
  ['GET', `/api/models/${ID}/files/(main|[0-9a-f-]{36})`, models.getFile],
  ['PUT', `/api/models/${ID}/files/(main|[0-9a-f-]{36})`, models.putFile],
  ['DELETE', `/api/models/${ID}/files/(main|[0-9a-f-]{36})`, models.deleteFile],
  ['POST', `/api/models/${ID}/images`, models.addImage],
  ['GET', `/api/models/${ID}/images/${ID}`, models.getImage],
  ['DELETE', `/api/models/${ID}/images/${ID}`, models.deleteImage],
  ['POST', `/api/models/${ID}/favorite`, (ctx, id) => community.setFavorite(ctx, id, true)],
  ['DELETE', `/api/models/${ID}/favorite`, (ctx, id) => community.setFavorite(ctx, id, false)],
  ['POST', `/api/models/${ID}/rating`, community.rate],
  ['GET', `/api/models/${ID}/comments`, community.listComments],
  ['POST', `/api/models/${ID}/comments`, community.addComment],
  ['DELETE', `/api/comments/${ID}`, community.deleteComment],
  ['POST', `/api/models/${ID}/report`, community.report],
  ['GET', `/api/models/${ID}/makes`, community.listMakes],
  ['POST', `/api/models/${ID}/makes`, community.addMake],
  ['PUT', `/api/makes/${ID}/image`, community.putMakeImage],
  ['GET', `/api/makes/${ID}/image`, community.getMakeImage],
  ['GET', '/api/creators', community.listCreators],
  ['GET', '/api/creators/([a-z0-9_-]{3,24})', async (ctx, handle) => {
    const creator = await community.getCreator(ctx.env, handle, ctx.user);
    if (!creator) throw new HttpError(404, '找不到這位創作者。');
    return json(creator);
  }],
  ['GET', '/api/filament-reviews', reviews.listFilamentReviews],
  ['GET', '/api/filament-reviews/stats', reviews.filamentReviewStats],
  ['POST', '/api/filament-reviews', reviews.addFilamentReview],
  ['PATCH', `/api/filament-reviews/${ID}`, reviews.editFilamentReview],
  ['DELETE', `/api/filament-reviews/${ID}`, reviews.deleteFilamentReview],
  ['POST', `/api/filament-reviews/${ID}/helpful`, (ctx, id) => reviews.voteHelpful(ctx, id, true)],
  ['DELETE', `/api/filament-reviews/${ID}/helpful`, (ctx, id) => reviews.voteHelpful(ctx, id, false)],
  ['POST', `/api/filament-reviews/${ID}/report`, reviews.reportFilamentReview],
  ['GET', '/api/admin/moderation', moderationQueue],
  ['POST', '/api/admin/moderation', moderate],
] as [string, string, Handler][]).map(([method, path, handler]) => [method, new RegExp(`^${path}$`), handler]);

async function api(ctx: Ctx): Promise<Response> {
  const { request, url } = ctx;
  const method = request.method === 'HEAD' ? 'GET' : request.method;
  const matches = routes.filter(([, pattern]) => pattern.test(url.pathname));
  if (!matches.length) throw new HttpError(404, '找不到這個功能。');
  const route = matches.find(([m]) => m === method);
  if (!route) throw new HttpError(405, '不支援的操作方式。');
  if (method !== 'GET' && crossOrigin(request)) throw new HttpError(403, '請從本站頁面操作。');
  if (!/^\/api\/auth\/(start|callback)/.test(url.pathname)) ctx.user = await currentUser(request, ctx.env);
  return route[2](ctx, ...url.pathname.match(route[1])!.slice(1));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const ctx: Ctx = { request, env, url, user: null };
    try {
      if (url.pathname.startsWith('/api/')) return await api(ctx);
      if (url.pathname === '/sitemap-models.xml') return await modelSitemap(ctx);
      const page = url.pathname.match(/^\/(?:models\/([0-9a-f-]{36})|creators\/((?!view\/?$)[a-z0-9_-]{3,24}))(\/?)$/);
      if (page) {
        if (!page[3]) return Response.redirect(`${url.origin}${url.pathname}/${url.search}`, 301);
        ctx.user = await currentUser(request, env);
        return page[1] ? await modelPage(ctx, page[1]) : await creatorPage(ctx, page[2]);
      }
      return await env.ASSETS.fetch(request);
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message }, error.status);
      console.error(error);
      return json({ error: '系統暫時發生問題，請稍後再試。' }, 500);
    }
  },
  async scheduled(_event, env, context) { context.waitUntil(cleanup(env)); },
} satisfies ExportedHandler<Env>;
