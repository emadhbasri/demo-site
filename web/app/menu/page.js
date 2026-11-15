import Link from 'next/link';

export const metadata = { title: 'منو | کافه بهار' };

// Prices change by hand in the database and the build has no access to the api service.
export const dynamic = 'force-dynamic';

const toman = new Intl.NumberFormat('fa-IR');

async function getMenu() {
  try {
    const res = await fetch('http://api:4000/api/menu', { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()).categories;
  } catch {
    return null;
  }
}

export default async function MenuPage() {
  const categories = await getMenu();

  return (
    <main className="page">
      <h1>منو</h1>

      {categories === null && (
        <div className="notice" role="alert">
          <p>منو الان در دسترس نیست. لطفاً کمی بعد دوباره تلاش کنید.</p>
        </div>
      )}

      {categories?.length === 0 && (
        <div className="notice">
          <p>منو به‌زودی اضافه می‌شود.</p>
        </div>
      )}

      {categories?.length > 0 && (
        <>
          <nav className="menu-nav" aria-label="دسته‌های منو">
            {categories.map((category, i) => (
              <a key={category.name} href={`#cat-${i + 1}`}>
                {category.name}
              </a>
            ))}
          </nav>

          {categories.map((category, i) => (
            <section key={category.name} id={`cat-${i + 1}`} className="menu-section">
              <h2>{category.name}</h2>
              <ul>
                {category.items.map((item) => (
                  <li key={item.id} className="menu-item">
                    <div className="menu-text">
                      <span className="menu-name">{item.name}</span>
                      {item.description && <p className="menu-desc">{item.description}</p>}
                    </div>
                    <span className="menu-price">{toman.format(item.price)} تومان</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}

      <Link href="/" className="back-link">
        بازگشت به صفحه‌ی اصلی
      </Link>
    </main>
  );
}
