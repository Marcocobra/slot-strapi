import type { Core } from '@strapi/strapi';
import { registerComeValutiamoEditorialDate } from './extensions/come-valutiamo-editorial-date';
import { initializeBlogAuthorReaders } from './extensions/blog-author-readers';

export default {
  /**
   * An asynchronous register function that runs before
   * your application is initialized.
   *
   * This gives you an opportunity to extend code.
   */
  register({ strapi }: { strapi: Core.Strapi }) {
    registerComeValutiamoEditorialDate(strapi);
  },

  /**
   * An asynchronous bootstrap function that runs before
   * your application gets started.
   *
   * This gives you an opportunity to set up your data model,
   * run jobs, or perform some special logic.
   */
  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await initializeBlogAuthorReaders(strapi);
  },
};
