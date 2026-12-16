import type { Core } from '@strapi/strapi';

// Strapi requires find permission on the target of a populated relation.
// Mirror only anonymous blog reads once. Respect later revocations.
export async function initializeBlogAuthorReaders(strapi: Core.Strapi) {
  const store = strapi.store({ type: 'core', name: 'blog_author' });
  const key = 'readers_initialized';
  if (await store.get({ key })) return;

  const role = await strapi.db.query('plugin::users-permissions.role').findOne({
    where: { type: 'public' },
    populate: { permissions: true },
  });
  if (!role) return;

  const actions = new Set(role.permissions.map(permission => permission.action));
  for (const method of ['find', 'findOne']) {
    const action = `api::blog-author.blog-author.${method}`;
    if (actions.has(`api::blog.blog.${method}`) && !actions.has(action)) {
      await strapi.db.query('plugin::users-permissions.permission').create({
        data: { action, role: role.id },
      });
    }
  }
  await store.set({ key, value: true });
}
