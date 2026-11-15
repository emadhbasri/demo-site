# demo-site

## Run locally

Prerequisite: Docker with the Compose plugin.

1. Create your `.env` from the example (`-n` never overwrites an existing `.env`), then edit the values:

   ```sh
   cp -n .env.example .env
   ```

   `.env` must define `POSTGRES_USER`, `POSTGRES_PASSWORD` and `POSTGRES_DB`.

2. Build and start everything:

   ```sh
   docker compose up --build
   ```

   The `api` service starts only after the `db` healthcheck (`pg_isready`) passes.

3. Open <http://localhost:3000>. Only `web` publishes a port; `api` and `db` are reachable only inside the Compose network.

4. Optional API check:

   ```sh
   docker compose exec api wget -qO- localhost:4000/health
   ```

   Menu data: `docker compose exec api wget -qO- localhost:4000/api/menu`

### Seed the menu

`api/seed.js` creates the `menu_items` table if it is missing and inserts the 12 menu items (4 categories). It is safe to run any number of times: existing rows are skipped, so no duplicates are created and manual edits in the database are kept. With the stack running:

```sh
docker compose exec api node seed.js
```

If the `api` container was built before `seed.js` existed, rebuild first: `docker compose up --build -d api`.

### Tests

The API tests need no database or Docker (the database calls are mocked). One command:

```sh
cd api && npm install && npm test
```

### Stopping: `down` vs `down -v`

- `docker compose down` stops and removes the containers and network. The `db-data` volume is **kept**, so the database contents are still there on the next `docker compose up`.
- `docker compose down -v` does the same **and deletes the `db-data` volume**. All data in PostgreSQL (menu and feedback) is permanently lost. On the next `up`, Postgres starts a brand-new empty database.

`POSTGRES_USER`, `POSTGRES_PASSWORD` and `POSTGRES_DB` are only read when the database is first created. Changing them in `.env` while the volume exists has no effect; run `docker compose down -v` (which erases the data) to apply new values.
