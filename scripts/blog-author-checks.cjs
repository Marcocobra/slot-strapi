// Called only by the disposable SQLite integration suite.
const assert = require('node:assert/strict');
const path = require('node:path');
const { initializeBlogAuthorReaders } = require('../dist/src/extensions/blog-author-readers');

module.exports = async ({ app, check, origin, byId, bySlug, blog, media, read }) => {
  assert.equal(process.env.NODE_ENV, 'test');
  assert.equal(app.config.get('database.connection.client'), 'sqlite');
  assert.equal(app.config.get('database.connection.connection.filename'), path.resolve('.tmp/seo-test/data.db'));
  const uid = 'api::blog-author.blog-author';
  const authors = app.documents(uid);
  const posts = app.documents('api::blog.blog');
  const list = origin + '/api/blog-authors';
  const populate = 'populate[author][populate][0]=photo&populate[author][populate][1]=external_links';
  const post = byId + '?' + populate;
  const data = {
    name: 'Autore di prova', slug: 'autore-di-prova', bio: 'Breve biografia di prova.',
    photo: media.id, external_links: [
      { url: 'https://example.org/profilo', label: 'Sito' },
      { url: 'https://social.example.org/@profilo' },
    ],
  };
  let documentId, detail;
  await check('Autori: layout CMS, accesso legato al blog e nessuna scrittura REST', async () => {
    const config = app.plugin('content-manager').service('content-types');
    for (const [type, fields] of [[uid, Object.keys(data)], ['api::blog.blog', ['author', 'author_name']]]) {
      const { layouts, metadatas } = await config.findConfiguration(app.contentTypes[type]);
      for (const field of fields) {
        assert.ok(metadatas[field].edit.visible && layouts.edit.flat().some(f => f.name === field));
      }
    }
    // On first boot this fresh SQLite database had no public blog readers.
    assert.equal((await fetch(list)).status, 403);
    await app.store({ type: 'core', name: 'blog_author' }).delete({ key: 'readers_initialized' });
    await initializeBlogAuthorReaders(app);
    assert.deepEqual(await read(list), []);
    assert.equal((await read(post)).author, null);
    assert.equal((await fetch(list, { method: 'POST' })).status, 405);
  });
  await check('Autori: nome e bio obbligatori, link HTTPS, slug unico', async () => {
    for (const invalid of [{ name: ' ' }, { bio: '' }, { external_links: [{ url: 'http://example.org/' }] }]) {
      await assert.rejects(authors.create({ status: 'published', data: { ...data, ...invalid } }),
        error => error.name === 'ValidationError');
    }
    ({ documentId } = await authors.create({ data }));
    detail = list + '/' + documentId;
    assert.equal((await fetch(detail + '?status=draft')).status, 404);
    assert.deepEqual(await read(list + '?status=draft'), []);
    await authors.publish({ documentId });
    await assert.rejects(authors.create({ data, status: 'published' }), error => error.name === 'ValidationError');
    assert.equal((await fetch(detail, { method: 'PUT' })).status, 405);
    assert.equal((await fetch(detail, { method: 'DELETE' })).status, 405);
  });
  await check('Autori: collegamento in bozza privato, cinque campi via populate su elenco e dettaglio', async () => {
    await posts.update({ documentId: blog.documentId, data: { author: documentId } });
    assert.equal((await read(post + '&status=draft')).author, null);
    await posts.publish({ documentId: blog.documentId });
    const item = await read(post);
    assert.equal(item.author_name, null);
    assert.equal(item.slug, blog.slug);
    assert.equal((await read(byId + '?populate=*')).author.slug, data.slug);
    const [listed] = await read(bySlug + '&' + populate);
    const [profile] = await read(list + '?filters[slug][$eq]=' + data.slug + '&populate=*');
    for (const a of [item.author, listed.author, profile]) {
      assert.equal(a.documentId, documentId);
      for (const field of ['name', 'slug', 'bio']) assert.equal(a[field], data[field]);
      assert.equal(a.photo.url, media.url);
      assert.deepEqual(a.external_links.map(link => link.url), data.external_links.map(link => link.url));
      assert.ok(!a.createdBy && !a.updatedBy && a.publishedAt);
    }
  });
  await check('Autori: profilo condiviso, modifiche private e aggiornamento di tutti i post', async () => {
    const second = await posts.create({ status: 'published', data: {
      title: 'Secondo articolo', slug: 'secondo-articolo', description: 'Prova', thumbnail: media.id, author: documentId,
    } });
    const other = origin + '/api/blogs/' + second.documentId + '?' + populate;
    const bio = 'Revisione del profilo';
    await authors.update({ documentId, data: { bio } });
    assert.equal((await read(detail + '?status=draft')).bio, data.bio);
    for (const url of [post, other]) assert.equal((await read(url)).author.bio, data.bio);
    await authors.publish({ documentId });
    for (const url of [post, other]) assert.equal((await read(url)).author.bio, bio);
    await authors.unpublish({ documentId });
    for (const url of [post, other]) assert.equal((await read(url)).author, null);
    assert.equal((await fetch(detail)).status, 404);
    await posts.delete({ documentId: second.documentId });
    await posts.update({ documentId: blog.documentId, status: 'published', data: { author: null } });
    await authors.delete({ documentId });
  });
  await check('Autori: il riavvio rispetta la revoca della lettura pubblica', async () => {
    const query = app.db.query('plugin::users-permissions.permission');
    const permission = await query.findOne({ where: { action: uid + '.findOne', role: { type: 'public' } } });
    await query.delete({ where: { id: permission.id } });
    await initializeBlogAuthorReaders(app);
    assert.equal((await fetch(detail)).status, 403);
    await query.create({ data: { action: permission.action, role: (await app.db.query('plugin::users-permissions.role')
      .findOne({ where: { type: 'public' } })).id } });
  });
};
