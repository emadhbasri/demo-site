const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.POSTGRES_HOST || 'db',
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB,
});

// Prices are in toman. sort_order is the position inside the whole menu (categories keep this order).
const ITEMS = [
  ['قهوه گرم', 'اسپرسو', 95000, 'شات غلیظ و خوش‌عطر قهوه با کِرمای طلایی.'],
  ['قهوه گرم', 'آمریکانو', 105000, 'اسپرسو با آب داغ، سبک و ملایم برای جرعه‌نوشی طولانی.'],
  ['قهوه گرم', 'کاپوچینو', 145000, 'اسپرسو، شیر بخار‌داده و فوم کرمی به‌نسبت مساوی.'],
  ['قهوه گرم', 'لاته', 155000, 'اسپرسو با شیر بخار‌داده فراوان و لایه‌ی نازکی از فوم.'],
  ['نوشیدنی سرد', 'آیس لاته', 175000, 'اسپرسو و شیر سرد روی یخ، خنک و روان.'],
  ['نوشیدنی سرد', 'کلد برو', 165000, 'قهوه‌ی دم‌شده با آب سرد در ۱۲ ساعت، صاف و کم‌اسید.'],
  ['نوشیدنی سرد', 'لیموناد نعنا', 135000, 'لیموی تازه و نعنای معطر با یخ فراوان.'],
  ['کیک و دسر', 'کیک هویج', 140000, 'کیک نرم هویج و گردو با روکش کرم پنیر.'],
  ['کیک و دسر', 'چیزکیک نیویورکی', 185000, 'چیزکیک کرمی و غنی روی پایه‌ی بیسکویتی.'],
  ['کیک و دسر', 'براونی', 130000, 'براونی شکلاتی و مرطوب با تکه‌های گردو.'],
  ['صبحانه', 'املت سنتی', 220000, 'تخم‌مرغ و گوجه‌فرنگی تازه، سرو شده با نان داغ.'],
  ['صبحانه', 'صبحانه‌ی کافه', 280000, 'تخم‌مرغ، پنیر، کره، مربا، زیتون و چای برای شروعی کامل.'],
];

async function seed() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS menu_items (
      id          SERIAL PRIMARY KEY,
      category    TEXT NOT NULL,
      name        TEXT NOT NULL,
      price       INTEGER NOT NULL CHECK (price >= 0),
      description TEXT,
      sort_order  INTEGER NOT NULL DEFAULT 0,
      UNIQUE (category, name)
    )
  `);

  // DO NOTHING: re-running never duplicates rows and never overwrites manual edits made in the database.
  let inserted = 0;
  for (const [i, [category, name, price, description]] of ITEMS.entries()) {
    const { rowCount } = await pool.query(
      `INSERT INTO menu_items (category, name, price, description, sort_order)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (category, name) DO NOTHING`,
      [category, name, price, description, i + 1],
    );
    inserted += rowCount;
  }
  console.log(`menu_items: ${inserted} inserted, ${ITEMS.length - inserted} already present`);
}

seed()
  .catch((err) => {
    console.error('seed failed', err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
