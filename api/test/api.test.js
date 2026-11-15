const { test, before, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const { app, pool } = require('../index');

let server;
let base;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

// pool.query is replaced per test, so no database is needed.
let query;
beforeEach(() => {
  mock.restoreAll();
  query = mock.method(pool, 'query', async () => ({ rows: [] }));
  mock.method(console, 'error', () => {});
});

const post = (body) =>
  fetch(`${base}/api/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

test('GET /api/menu groups items by category in menu order', async () => {
  query.mock.mockImplementation(async () => ({
    rows: [
      { id: 1, category: 'قهوه گرم', name: 'اسپرسو', price: 95000, description: 'الف' },
      { id: 2, category: 'قهوه گرم', name: 'لاته', price: 155000, description: null },
      { id: 3, category: 'کیک و دسر', name: 'براونی', price: 130000, description: 'ب' },
    ],
  }));
  const res = await fetch(`${base}/api/menu`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), {
    categories: [
      {
        name: 'قهوه گرم',
        items: [
          { id: 1, name: 'اسپرسو', price: 95000, description: 'الف' },
          { id: 2, name: 'لاته', price: 155000, description: null },
        ],
      },
      { name: 'کیک و دسر', items: [{ id: 3, name: 'براونی', price: 130000, description: 'ب' }] },
    ],
  });
});

test('GET /api/menu returns no categories for an empty table', async () => {
  const res = await fetch(`${base}/api/menu`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { categories: [] });
});

test('GET /api/menu treats a missing table (not seeded) as an empty menu', async () => {
  query.mock.mockImplementation(async () => {
    throw Object.assign(new Error('relation "menu_items" does not exist'), { code: '42P01' });
  });
  const res = await fetch(`${base}/api/menu`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { categories: [] });
});

test('GET /api/menu answers 500 with a Persian message on other database errors', async () => {
  query.mock.mockImplementation(async () => {
    throw new Error('connection refused');
  });
  const res = await fetch(`${base}/api/menu`);
  assert.equal(res.status, 500);
  assert.match((await res.json()).error, /منو در دسترس نیست/);
});

test('POST /api/messages stores a valid message', async () => {
  const res = await post({ name: ' علی ', phone: '', message: 'عالی بود' });
  assert.equal(res.status, 201);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(query.mock.callCount(), 1);
  assert.deepEqual(query.mock.calls[0].arguments[1], ['علی', null, 'عالی بود']);
});

test('POST /api/messages converts Persian digits and separators in the phone', async () => {
  const res = await post({ name: 'علی', phone: '۰۹۱۲ ۳۴۵-۶۷۸۹', message: 'سلام' });
  assert.equal(res.status, 201);
  assert.equal(query.mock.calls[0].arguments[1][1], '09123456789');
});

test('POST /api/messages rejects an empty name and message without inserting', async () => {
  const res = await post({ name: '', message: '   ' });
  assert.equal(res.status, 400);
  const { errors } = await res.json();
  assert.equal(errors.name, 'لطفاً نام خود را بنویسید.');
  assert.equal(errors.message, 'لطفاً متن نظر را بنویسید.');
  assert.equal(query.mock.callCount(), 0);
});

test('POST /api/messages rejects an invalid phone and an over-long message', async () => {
  const res = await post({ name: 'علی', phone: 'abc', message: 'x'.repeat(2001) });
  assert.equal(res.status, 400);
  const { errors } = await res.json();
  assert.equal(errors.phone, 'شماره‌ی تلفن معتبر نیست.');
  assert.ok(errors.message);
  assert.equal(query.mock.callCount(), 0);
});

test('POST /api/messages answers 500 with a Persian message when the insert fails', async () => {
  query.mock.mockImplementation(async () => {
    throw new Error('db down');
  });
  const res = await post({ name: 'علی', message: 'سلام' });
  assert.equal(res.status, 500);
  assert.match((await res.json()).error, /ثبت نظر انجام نشد/);
});
