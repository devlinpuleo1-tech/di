// Fills in the publisher details and writes the files that link the website to the Quest app.
import fs from 'node:fs';
const c = JSON.parse(fs.readFileSync('config.json', 'utf8'));
const owner = process.env.OWNER, host = process.env.HOST, build = Number(process.env.BUILD || 1), sha = (process.env.SHA256 || '').trim();
const die = m => { console.error('\n::error::' + m); process.exit(1); };
if (/YOUR /.test(c.publisherName + c.contactEmail)) die('Open config.json and fill in publisherName and contactEmail first.');
if (!/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(sha)) die('The signing key could not be read. Check the KEYSTORE_BASE64 and KEYSTORE_PASSWORD secrets.');
let o = owner.toLowerCase().replace(/[^a-z0-9]/g, '_'); if (/^[0-9_]/.test(o)) o = 'dev' + o;
const packageId = `io.github.${o}.stormzombiesvr`, esc = s => s.replace(/[&<>"]/g, x => `&#${x.charCodeAt(0)};`);
fs.rmSync('out', {recursive: true, force: true}); fs.cpSync('site', 'out', {recursive: true}); fs.mkdirSync('out/.well-known'); fs.mkdirSync('app', {recursive: true});
const sub = (f, r) => { let s = fs.readFileSync('out/' + f, 'utf8'); for (const k in r) s = s.replaceAll(k, r[k]); fs.writeFileSync('out/' + f, s); };
sub('privacy.html', {__PUBLISHER__: esc(c.publisherName), __EMAIL__: esc(c.contactEmail), __DATE__: new Date().toISOString().slice(0, 10)});
sub('sw.js', {__BUILD__: String(build)});
fs.writeFileSync('out/.well-known/assetlinks.json', JSON.stringify([{relation: ['delegate_permission/common.handle_all_urls'], target: {namespace: 'android_app', package_name: packageId, sha256_cert_fingerprints: [sha]}}], null, 2));
const base = process.env.BASE_URL || `https://${host}`;
fs.writeFileSync('app/twa-manifest.json', JSON.stringify({
  packageId, applicationId: '0', host, name: c.appName, launcherName: c.appName, display: 'standalone', orientation: 'landscape',
  themeColor: '#0B1513', themeColorDark: '#0B1513', navigationColor: '#0B1513', navigationColorDark: '#0B1513', navigationDividerColor: '#0B1513', navigationDividerColorDark: '#0B1513', backgroundColor: '#0B1513',
  enableNotifications: false, enableSiteSettingsShortcut: false, startUrl: '/', iconUrl: `${base}/icon-512.png`, maskableIconUrl: `${base}/icon-512.png`, splashScreenFadeOutDuration: 300,
  signingKey: {path: './android.keystore', alias: 'storm'}, appVersion: `${c.versionName}.${build}`, appVersionCode: build, shortcuts: [], generatorApp: 'bubblewrap-cli',
  webManifestUrl: `${base}/manifest.webmanifest`, fallbackType: 'customtabs', features: {}, alphaDependencies: {enabled: false}, isChromeOSOnly: false, isMetaQuest: true, horizonOSAppMode: 'immersive',
  fullScopeUrl: `${base}/`, minSdkVersion: 29, fingerprints: [{name: 'release', value: sha}]}, null, 2));
console.log('Package name:', packageId, '\nWebsite:', base);
