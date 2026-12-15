/**
 * blog controller
 */

import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::blog.blog', () => ({
  // Keep anonymous website reads on the published revision, including the byline.
  async find(ctx) {
    if (!ctx.state.auth?.credentials) ctx.query = { ...ctx.query, status: 'published' };
    return super.find(ctx);
  },
  async findOne(ctx) {
    if (!ctx.state.auth?.credentials) ctx.query = { ...ctx.query, status: 'published' };
    return super.findOne(ctx);
  },
}));
