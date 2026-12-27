const assert = require('node:assert/strict');
const test = require('node:test');

process.env.NODE_ENV = 'test';
process.env.DB_NAME = process.env.DB_NAME || 'tidak_dipakai';
process.env.JWT_ACCESS_SECRET = 'rahasia-tes';
process.env.JWT_REFRESH_SECRET = 'rahasia-tes-lain';

let panggilanDatabase = 0;
const dbPath = require.resolve('../config/db');
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: async () => { panggilanDatabase++; },
};

const app = require('../index');

const router = {
  '/auth': require('../routes/authroutes'),
  '/kategori': require('../routes/kategoriroutes'),
  '/artikel': require('../routes/artikelroutes'),
  '/komentar': require('../routes/komentarroutes'),
  '/pengumuman': require('../routes/pengumumanroutes'),
  '/pengguna': require('../routes/penggunaroutes'),
};

test('Swagger UI, openapi.json, dan kecocokan operasi dengan route', async () => {
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
    const base = `http://127.0.0.1:${server.address().port}`;

    const docs = await fetch(base + '/api-docs');
    assert.equal(docs.status, 200);
    assert.match(await docs.text(), /SwaggerUIBundle/);
    const res = await fetch(base + '/openapi.json');
    assert.equal(res.status, 200);
    const spec = await res.json();
    assert.equal(spec.openapi, '3.0.3');
    assert.equal(spec.servers[0].url, '/api');
    assert.equal(panggilanDatabase, 0);

    const nyata = Object.entries(router).flatMap(([awalan, r]) =>
      r.stack
        .filter((l) => l.route)
        .flatMap((l) =>
          Object.keys(l.route.methods).map((m) => {
            const path = (awalan + (l.route.path === '/' ? '' : l.route.path)).replace(/:(\w+)/g, '{$1}');
            return `${m} ${path}`;
          })
        )
    );
    const terdokumentasi = Object.entries(spec.paths).flatMap(([p, ops]) =>
      Object.keys(ops).map((m) => `${m} ${p}`)
    );
    assert.deepEqual(terdokumentasi.sort(), nyata.sort());
    assert.equal(terdokumentasi.length, 31);

    const periksaRef = (v) => {
      if (!v || typeof v !== 'object') return;
      if (v.$ref) {
        const [, , jenis, nama] = v.$ref.split('/');
        assert.ok(spec.components[jenis] && spec.components[jenis][nama], v.$ref);
      }
      Object.values(v).forEach(periksaRef);
    };
    periksaRef(spec);

    const tanpaToken = await fetch(base + '/api/pengguna');
    assert.equal(tanpaToken.status, 401);
    assert.equal(panggilanDatabase, 1);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
