/**
 * Prakash Stores — end-to-end demo (Playwright).
 *
 * Walks the full lifecycle across an ADMIN window and a CUSTOMER window:
 *   1. Admin creates a Brand, a Category (with sizes), and a Product (per-size stock + images).
 *   2. Customer signs up, opens the product, picks a size, adds to cart, and checks out.
 *   3. Customer writes a review.
 *   4. Admin approves the review; customer sees it appear on the product page.
 *   5. Customer sees the order in Order History; Admin changes the order status; customer sees the update.
 *
 * Run (headed, watchable — default):
 *   node demo/demo.mjs
 * Options via env:
 *   HEADLESS=1        run headless
 *   SLOWMO=250        ms delay between actions (default 350)
 *   BASE=http://localhost:8080
 *   ADMIN_EMAIL / ADMIN_PASSWORD   (default owner@yourbusiness.com / changeme123)
 *
 * Requires the app running (docker compose up) and the frontend Playwright install.
 */
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';

// Resolve Playwright from the project's frontend install (works regardless of where the repo lives).
const { chromium } = await import(new URL('../frontend/node_modules/playwright-core/index.mjs', import.meta.url).href);

const BASE = process.env.BASE || 'http://localhost:8080';
const HEADLESS = process.env.HEADLESS === '1';
const SLOWMO = Number(process.env.SLOWMO || 350);
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'owner@yourbusiness.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'changeme123';

const here = path.dirname(fileURLToPath(import.meta.url));
const IMG_DIR = path.join(here, '..', 'frontend', 'public', 'product-images');
// Pick a few real image files that exist (filenames vary), falling back to the store logo.
const imgFiles = fs.existsSync(IMG_DIR)
  ? fs.readdirSync(IMG_DIR).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f)).map((f) => path.join(IMG_DIR, f))
  : [];
const fallback = path.join(here, '..', 'frontend', 'public', 'Prakash_store_logo.png');
const MAIN_IMG = imgFiles[0] || fallback;
const ANGLE_IMGS = imgFiles.slice(1, 3).length ? imgFiles.slice(1, 3) : [fallback];

const stamp = Date.now().toString().slice(-6);
const BRAND = `DemoBrand ${stamp}`;
const CATEGORY = `Demo Tees ${stamp}`;
const SIZES = ['S', 'M', 'L'];
const PRODUCT = `Demo Signature Tee ${stamp}`;
const CHOSEN_SIZE = 'M';

const log = (who, msg) => console.log(`[${who}] ${msg}`);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** Pick an option from a shadcn <Select> by its trigger testid and the visible option text. */
async function selectOption(page, triggerTestId, optionText) {
  await page.click(`[data-testid="${triggerTestId}"]`);
  await page.getByRole('option', { name: optionText, exact: true }).click();
}

/** Filter an ag-grid to one row by a column value, then open its kebab menu and click a menu item. */
async function rowAction(page, colId, filterValue, actionLabel) {
  await page.waitForSelector('.ag-row', { timeout: 15000 });
  await page.fill(`.ag-header-cell[col-id="${colId}"] .ag-floating-filter-input input`, String(filterValue));
  await pause(1000);
  await page.locator('[data-testid="row-actions-trigger"]').first().click();
  await page.getByRole('menuitem', { name: actionLabel, exact: true }).click();
}

async function run() {
  const browser = await chromium.launch({ headless: HEADLESS, slowMo: SLOWMO });
  const adminCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const custCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const admin = await adminCtx.newPage();
  const cust = await custCtx.newPage();

  // ─────────────────────────────────────────────────────────────────────────
  // 1. ADMIN: log in
  // ─────────────────────────────────────────────────────────────────────────
  log('ADMIN', 'Logging in…');
  await admin.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
  await admin.fill('[data-testid="login-username"]', ADMIN_EMAIL);
  await admin.fill('[data-testid="login-password"]', ADMIN_PASSWORD);
  await admin.click('[data-testid="login-submit"]');
  await admin.waitForTimeout(1500);

  // 1a. Create a Brand
  log('ADMIN', `Creating brand "${BRAND}"…`);
  await admin.goto(`${BASE}/admin/brands`, { waitUntil: 'networkidle' });
  await admin.click('[data-testid="create-brand-cta"]');
  await admin.fill('[data-testid="brand-name"]', BRAND);
  await admin.click('[data-testid="brand-form-submit"]');
  await admin.waitForTimeout(1200);

  // 1b. Create a Category with sizes
  log('ADMIN', `Creating category "${CATEGORY}" with sizes ${SIZES.join('/')}…`);
  await admin.goto(`${BASE}/admin/categories`, { waitUntil: 'networkidle' });
  await admin.click('[data-testid="create-category-cta"]');
  await admin.fill('[data-testid="category-name"]', CATEGORY);
  for (const s of SIZES) {
    await admin.fill('[data-testid="sizes-input-field"]', s);
    await admin.click('[data-testid="sizes-input-add"]');
  }
  await admin.click('[data-testid="category-form-submit"]');
  await admin.waitForTimeout(1200);

  // 1c. Create the Product (image + extra angles + per-size stock)
  log('ADMIN', `Creating product "${PRODUCT}"…`);
  await admin.goto(`${BASE}/admin/products`, { waitUntil: 'networkidle' });
  await admin.click('[data-testid="create-product-cta"]');
  await admin.fill('[data-testid="product-name"]', PRODUCT);
  await admin.fill('[data-testid="product-description"]', 'A premium demo t-shirt used to showcase the full store flow.');
  await admin.fill('[data-testid="product-price"]', '1299');

  log('ADMIN', 'Uploading main image…');
  await admin.click('[data-testid="product-image-url"]');
  await admin.setInputFiles('[data-testid="image-picker-file"]', MAIN_IMG);
  await admin.waitForSelector('[data-testid="image-picker-file"]', { state: 'detached', timeout: 20000 });

  log('ADMIN', 'Adding additional (multi-angle) images…');
  await admin.click('[data-testid="multi-image-add"]');
  for (const img of ANGLE_IMGS) {
    await admin.setInputFiles('[data-testid="multi-image-file"]', img);
    await admin.waitForTimeout(1500);
  }
  await admin.getByRole('button', { name: 'Done', exact: true }).click();
  await admin.waitForTimeout(400);

  await selectOption(admin, 'product-brand-select', BRAND);
  await selectOption(admin, 'product-category-select', CATEGORY);
  await admin.waitForTimeout(600); // size table appears once a sized category is chosen

  // Per-size stock — leave XL-style variety: give M plenty, and make the sizes clearly stocked.
  const stockBySize = { S: '4', M: '10', L: '6' };
  for (const s of SIZES) {
    await admin.fill(`[data-testid="size-stock-${s}"]`, stockBySize[s]);
  }
  await admin.click('[data-testid="product-form-submit"]');
  await admin.waitForTimeout(1500);
  log('ADMIN', 'Product created ✔');

  // Resolve the new product's id (used for direct navigation + admin filters).
  const catalogue = (await (await fetch(`${BASE}/api/v1/products?size=500`)).json()).content;
  const created = catalogue.find((p) => p.name === PRODUCT);
  if (!created) throw new Error('Created product not found in catalogue');
  const productId = created.id;
  log('ADMIN', `New product id = ${productId}, sizeStock = ${JSON.stringify(created.sizeStock)}`);

  // ─────────────────────────────────────────────────────────────────────────
  // 2. CUSTOMER: sign up, find product, pick size, add to cart, checkout
  // ─────────────────────────────────────────────────────────────────────────
  const custEmail = `demo_customer_${stamp}@example.com`;
  const custPhone = '9' + String(Date.now()).slice(-9);
  log('CUSTOMER', `Signing up as ${custEmail}…`);
  await cust.goto(`${BASE}/signup`, { waitUntil: 'networkidle' });
  await cust.fill('[data-testid="signup-firstName"]', 'Demo');
  await cust.fill('[data-testid="signup-lastName"]', 'Customer');
  await cust.fill('[data-testid="signup-email"]', custEmail);
  await cust.fill('[data-testid="signup-phone"]', custPhone);
  await cust.fill('[data-testid="signup-password"]', 'Password123!');
  await cust.click('[data-testid="signup-submit"]');
  await cust.waitForTimeout(1500);

  log('CUSTOMER', 'Searching the store for the new product…');
  await cust.goto(`${BASE}/products`, { waitUntil: 'networkidle' });
  await cust.fill('[data-testid="search-term-input"]', PRODUCT);
  await cust.waitForTimeout(1000);
  await cust.click(`[data-testid="product-card-name-${productId}"]`);
  await cust.waitForTimeout(1200);

  log('CUSTOMER', `Selecting size ${CHOSEN_SIZE} and adding to cart…`);
  await cust.click(`[data-testid="product-size-${CHOSEN_SIZE}"]`);
  await cust.click('[data-testid="add-to-cart-cta"]');
  await cust.waitForTimeout(1000);

  log('CUSTOMER', 'Checking out…');
  await cust.goto(`${BASE}/cart`, { waitUntil: 'networkidle' });
  await cust.click('[data-testid="cart-checkout"]');
  await cust.waitForTimeout(1000);
  for (const [f, v] of [['name', 'Demo Customer'], ['addressLine1', '12 MG Road'], ['city', 'Pune'], ['state', 'Maharashtra'], ['pincode', '411001'], ['phone', '9876543210']]) {
    await cust.fill(`[data-testid="shipping-${f}"]`, v);
  }
  await cust.click('[data-testid="shipping-method-click-and-collect"]');
  await cust.click('[data-testid="shipping-next-cta"]');
  await cust.waitForTimeout(700);
  await cust.click('[data-testid="pay-now-button"]');
  await cust.waitForTimeout(3000);
  const orderUrl = cust.url();
  const orderId = new URL(orderUrl).searchParams.get('orderId');
  log('CUSTOMER', `Order placed ✔  (order #${orderId})`);

  // ─────────────────────────────────────────────────────────────────────────
  // 3. CUSTOMER: write a review
  // ─────────────────────────────────────────────────────────────────────────
  log('CUSTOMER', 'Writing a review…');
  await cust.goto(`${BASE}/product/${productId}`, { waitUntil: 'networkidle' });
  await cust.waitForTimeout(800);
  await cust.fill('[data-testid="review-rating"]', '5');
  await cust.fill('[data-testid="review-comment"]', `Fantastic quality! (demo review ${stamp})`);
  await cust.click('[data-testid="review-submit"]');
  await cust.waitForTimeout(1500);
  log('CUSTOMER', 'Review submitted (pending admin approval) ✔');

  // ─────────────────────────────────────────────────────────────────────────
  // 4. ADMIN: approve the review
  // ─────────────────────────────────────────────────────────────────────────
  log('ADMIN', 'Approving the pending review…');
  await admin.goto(`${BASE}/admin/reviews`, { waitUntil: 'networkidle' });
  await admin.waitForTimeout(800);
  await rowAction(admin, 'productId', productId, 'Approve');
  await admin.waitForTimeout(1200);
  log('ADMIN', 'Review approved ✔');

  // Customer re-checks the product page — the approved review is now visible.
  await cust.goto(`${BASE}/product/${productId}`, { waitUntil: 'networkidle' });
  await cust.waitForTimeout(800);
  const reviewVisible = await cust.getByText(`demo review ${stamp}`).count();
  log('CUSTOMER', `Approved review visible on product page: ${reviewVisible > 0 ? 'YES ✔' : 'no'}`);

  // ─────────────────────────────────────────────────────────────────────────
  // 5. Orders: customer views, admin changes status, customer sees update
  // ─────────────────────────────────────────────────────────────────────────
  log('CUSTOMER', 'Viewing Order History…');
  await cust.goto(`${BASE}/order-history`, { waitUntil: 'networkidle' });
  await cust.waitForTimeout(1000);

  log('ADMIN', `Changing order #${orderId} status → PROCESSING…`);
  await admin.goto(`${BASE}/admin/orders`, { waitUntil: 'networkidle' });
  await admin.waitForTimeout(800);
  await rowAction(admin, 'id', orderId, 'View details');
  await admin.waitForTimeout(600);
  await selectOption(admin, 'order-status-select', 'PROCESSING');
  await admin.click('[data-testid="order-status-save"]');
  await admin.waitForTimeout(1200);
  log('ADMIN', 'Order status updated ✔');

  log('CUSTOMER', 'Refreshing Order History to see the new status…');
  await cust.reload({ waitUntil: 'networkidle' });
  await cust.waitForTimeout(1000);
  const statusShown = (await cust.locator('table').innerText().catch(() => '')).includes('PROCESSING');
  log('CUSTOMER', `Order shows PROCESSING: ${statusShown ? 'YES ✔' : 'check manually'}`);

  console.log('\n✅ Demo complete.');
  if (!HEADLESS) {
    console.log('Windows stay open for 15s so you can review…');
    await pause(15000);
  }
  await browser.close();
}

run().catch(async (e) => {
  console.error('\n❌ Demo failed:', e.message);
  process.exit(1);
});
