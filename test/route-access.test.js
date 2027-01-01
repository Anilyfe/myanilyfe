const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const guard = require('../js/route-access.js');
const { resolveRouteAccess, sellerWorkspaceSection, dashboardFor, initialRoute, destinationAfterLogin } = guard;

const PROTECTED_SAMPLES = ['#/seller-center', '#/seller/orders', '#/profile', '#/orders', '#/cart', '#/checkout', '#/wishlist', '#/notifications'];

test('a still-loading session blocks every protected route before any user or role check', () => {
  for (const hash of PROTECTED_SAMPLES) {
    assert.deepEqual(resolveRouteAccess(hash, { loading: true, user: null }).kind, 'loading', hash);
    assert.deepEqual(resolveRouteAccess(hash, { loading: true, user: { id: '1', role: 'BUYER' } }).kind, 'loading', hash);
    assert.deepEqual(resolveRouteAccess(hash, { loading: true, user: { id: '1', role: 'SELLER' } }).kind, 'loading', hash);
  }
});

test('the loading answer never hides a redirect target from the caller', () => {
  const decision = resolveRouteAccess('#/seller-center', { loading: true, user: null });
  assert.equal(decision.kind, 'loading');
  assert.equal(decision.route, '#/seller-center');
});

test('a signed-out visitor is sent to the sign-in page that fits the route', () => {
  const session = { loading: false, user: null };
  assert.equal(resolveRouteAccess('#/seller-center', session).kind, 'redirect');
  assert.equal(resolveRouteAccess('#/seller-center', session).to, '#/auth');
  assert.equal(resolveRouteAccess('#/profile', session).to, '#/auth');
});

test('legacy open admin routes are never treated as valid staff portals',()=>{
  const guest={loading:false,user:null};
  assert.equal(resolveRouteAccess('#/admin/dashboard',guest).kind,'public');
  assert.equal(resolveRouteAccess('#/admin-dashboard/products',guest).kind,'public');
  assert.equal(resolveRouteAccess('#/administrator',guest).kind,'public');
  assert.equal(resolveRouteAccess('#/admin-console',guest).kind,'public');
});

test('a signed-in account with the wrong role gets the 403 answer instead of a silent redirect', () => {
  const buyer = { loading: false, user: { id: '7', role: 'BUYER' } };
  assert.equal(resolveRouteAccess('#/seller-center', buyer).kind, 'forbidden');
});

test('the matching role is allowed through', () => {
  assert.equal(resolveRouteAccess('#/seller-center', { loading: false, user: { id: '8', role: 'SELLER' } }).kind, 'allow');
  assert.equal(resolveRouteAccess('#/orders', { loading: false, user: { id: '11', role: 'BUYER' } }).kind, 'allow');
});

test('public routes stay public for guests and are never gated by role', () => {
  const guests = ['#/', '#/marketplace', '#/product/abc', '#/store/slug', '#/seller/signup', '#/seller/application', '#/help', '#/anilyfe-admin-console', '#/admin/activate'];
  for (const hash of guests) {
    assert.deepEqual(resolveRouteAccess(hash, { loading: false, user: null }).kind, 'public', hash);
    assert.deepEqual(resolveRouteAccess(hash, { loading: true, user: null }).kind, 'public', `${hash} while loading`);
  }
});

test('public routes remain renderable when the session probe fails, while protected routes stay blocked', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'navigation.js'), 'utf8');
  assert.match(source, /authLoading\s*&&\s*access\.kind\s*!==\s*'public'/);
  assert.match(source, /sessionError\s*&&\s*!sessionState\.user\s*&&\s*access\.kind\s*!==\s*'public'/);
});

test('unknown routes remain public for the router to send to its not-found fallback', () => {
  assert.equal(resolveRouteAccess('#/this-page-does-not-exist', { loading: false, user: null }).kind, 'public');
});

test('seller workspace prefixes are protected while storefront slugs are not', () => {
  assert.equal(sellerWorkspaceSection('#/seller-center'), 'dashboard');
  assert.equal(sellerWorkspaceSection('#/seller-center/orders'), 'dashboard');
  assert.equal(sellerWorkspaceSection('#/seller/earnings'), 'earnings');
  assert.equal(sellerWorkspaceSection('#/seller/products/new'), 'products');
  assert.equal(sellerWorkspaceSection('#/seller/messages'), 'messages');
  assert.equal(sellerWorkspaceSection('#/seller/anime-shrine'), '');
  assert.equal(sellerWorkspaceSection('#/seller/signup'), '');
});

test('account routes cover nested and query variants', () => {
  const session = { loading: false, user: null };
  for (const hash of ['#/profile', '#/profile/settings', '#/orders?status=all', '#/cart', '#/notifications']) {
    assert.equal(resolveRouteAccess(hash, session).kind, 'redirect', hash);
  }
});

test('the legacy control room alias is treated as a public/honeypot route rather than an open admin workspace', () => {
  const buyer = { loading: false, user: { id: '7', role: 'BUYER' } };
  assert.equal(resolveRouteAccess('#/control-room', buyer).kind, 'public');
  assert.equal(resolveRouteAccess('#/control-room/users', buyer).kind, 'public');
});

test('a malformed percent-escape in a typed URL cannot throw inside the guard', () => {
  assert.equal(sellerWorkspaceSection('#/seller/%E0%A4%A'), '');
  assert.equal(resolveRouteAccess('#/seller/%E0%A4%A', { loading: false, user: null }).kind, 'public');
  assert.equal(resolveRouteAccess('#/seller/%', { loading: true, user: null }).kind, 'public');
});

test('dashboardFor sends each account type to its own home without exposing staff URLs', () => {
  assert.equal(dashboardFor({ role: 'SUPER_ADMIN' }), '#/anilyfe-admin-console');
  assert.equal(dashboardFor({ role: 'ADMIN' }), '#/anilyfe-admin-console');
  assert.equal(dashboardFor({ role: 'DEVELOPER' }), '#/');
  assert.equal(dashboardFor({ role: 'SELLER' }), '#/seller-center');
  assert.equal(dashboardFor({ role: 'BUYER' }), '#/marketplace');
  assert.equal(dashboardFor(null), '#/auth');
});

test('bare site URLs open the home route while explicit deep links remain intact', () => {
  assert.equal(initialRoute(''), '#/');
  assert.equal(initialRoute('#/product/anime-figure'), '#/product/anime-figure');
  assert.equal(initialRoute('#/unknown'), '#/unknown');
});

test('direct hidden gate URLs are rewritten to the SPA before hash routing', () => {
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8'));
  const frontendPackage = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  const apiRewrite = config.rewrites.findIndex(rewrite => rewrite.source === '/api/:path*');
  const appFallback = config.rewrites.findIndex(rewrite => rewrite.source === '/(.*)' && rewrite.destination === '/index.html');
  const navigation = fs.readFileSync(path.join(__dirname, '..', 'js', 'navigation.js'), 'utf8');
  const localDev = fs.readFileSync(path.join(__dirname, '..', '..', 'tools', 'dev.js'), 'utf8');

  assert.ok(apiRewrite >= 0);
  assert.ok(appFallback > apiRewrite);
  assert.match(frontendPackage.scripts.dev, /serve --single/);
  assert.match(localDev, /run\('npx',\['--yes','serve','--single'/);
  assert.match(navigation, /const path = String\(location\.pathname/);
});

test('developer dashboard exposes the shared logout action', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  const start = app.indexOf('window.viewDeveloper=function(){');
  const end = app.indexOf('window.viewSecurityGate=function', start);
  const developerView = app.slice(start, end);
  const navigation = fs.readFileSync(path.join(__dirname, '..', 'js', 'navigation.js'), 'utf8');

  assert.ok(start >= 0 && end > start);
  assert.match(developerView, /data-action="logout"/);
  assert.match(navigation, /case 'logout'/);
});

test('a passed gate shows the matching login when the current session has another role', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  const start = app.indexOf('window.viewGatePortal=function(portal){');
  const end = app.indexOf('\n};', start) + 3;
  assert.ok(start >= 0 && end > start);

  function renderPortal(portal, user) {
    const window = {
      currentUser: () => user,
      viewAdminLogin: () => 'admin-login',
      viewAdminDash: () => 'admin-dashboard',
      viewDeveloperGateLogin: () => 'developer-login',
      viewDeveloper: () => 'developer-dashboard',
      ANILyfeUI: { NotFoundPage: () => 'not-found' }
    };
    vm.runInNewContext(app.slice(start, end), { window });
    return window.viewGatePortal(portal);
  }

  assert.equal(renderPortal('admin', { role: 'DEVELOPER' }), 'admin-login');
  assert.equal(renderPortal('developer', { role: 'SUPER_ADMIN' }), 'developer-login');
  assert.equal(renderPortal('admin', { role: 'SUPER_ADMIN' }), 'admin-dashboard');
});

test('the static not-found page returns to home after displaying its friendly fallback',()=>{
  const html=fs.readFileSync(path.join(__dirname,'../404.html'),'utf8');
  assert.match(html,/Returning you to the home page in a few seconds/);
  const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);
  let redirect=null,delay=0,callback=null;
  vm.runInNewContext(script,{
    window:{setTimeout(fn,ms){callback=fn;delay=ms;}},
    location:{replace(path){redirect=path;}}
  });
  assert.equal(delay,5000);
  callback();
  assert.equal(redirect,'/#/');
});

test('login returns to the requested protected page only when the authenticated role is allowed', () => {
  assert.equal(destinationAfterLogin({ role: 'SELLER' }, '#/seller/products'), '#/seller/products');
  assert.equal(destinationAfterLogin({ role: 'BUYER' }, '#/seller/products'), '#/marketplace');
  assert.equal(destinationAfterLogin({ role: 'BUYER' }, 'https://example.com'), '#/marketplace');
});
