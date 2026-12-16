import { factories } from '@strapi/strapi';

// Drafts are managed in Content Manager, never through the website API.
export default factories.createCoreController('api::blog-author.blog-author', () => ({
  async find(ctx) {
    ctx.query = { ...ctx.query, status: 'published' };
    return super.find(ctx);
  },
  async findOne(ctx) {
    ctx.query = { ...ctx.query, status: 'published' };
    return super.findOne(ctx);
  },
}));
