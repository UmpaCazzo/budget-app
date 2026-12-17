// Service worker: tiene in cache i file dell'app per usarla offline.
// A ogni rilascio aumentare CACHE_VERSION e aggiornare APP_FILES.

const CACHE_VERSION = 'v33';
const CACHE_NAME = `budget-${CACHE_VERSION}`;

const APP_FILES = [
  './',
  'index.html',
  'manifest.json',
  'css/skins/base.css',
  'css/components.css',
  'css/app.css',
  'fonts/nunito.woff',
  'js/app.js',
  'js/db/db.js',
  'js/db/schema.js',
  'js/ui/screens.js',
  'js/ui/components/dom.js',
  'js/ui/components/form.js',
  'js/ui/components/tilePicker.js',
  'js/ui/components/toast.js',
  'js/ui/components/wizard.js',
  'js/ui/components/icons.js',
  'js/ui/components/navbar.js',
  'js/ui/components/sheet.js',
  'js/ui/components/controls.js',
  'js/ui/components/pageHead.js',
  'js/ui/more/previewScreen.js',
  'js/themes/mode.js',
  'js/themes/tokens.js',
  'js/logic/color.js',
  'js/ui/month/monthScreen.js',
  'js/ui/month/dueSection.js',
  'js/ui/month/doneScreen.js',
  'js/ui/month/dueSheets.js',
  'js/ui/month/askSheet.js',
  'js/ui/month/moveRows.js',
  'js/ui/month/movesScreen.js',
  'js/ui/month/addSheet.js',
  'js/logic/month.js',
  'js/logic/backup.js',
  'js/logic/monthMath.js',
  'js/logic/monthText.js',
  'js/ui/categories/categoriesScreen.js',
  'js/logic/dues.js',
  'js/logic/dueText.js',
  'js/logic/categories.js',
  'js/logic/defaultCategories.js',
  'js/logic/plan.js',
  'js/logic/planMath.js',
  'js/logic/goalMath.js',
  'js/logic/dueMath.js',
  'js/logic/goalWizard.js',
  'js/logic/goals.js',
  'js/logic/goalText.js',
  'js/ui/progress/cushionViews.js',
  'js/ui/progress/goalWizard.js',
  'js/ui/progress/goalDetail.js',
  'js/themes/themes.js',
  'js/ui/plan/fixedSection.js',
  'js/ui/progress/cushionScreen.js',
  'js/ui/year/yearScreen.js',
  'js/ui/year/monthsScreen.js',
  'js/ui/year/savingsCards.js',
  'js/logic/year.js',
  'js/logic/yearMath.js',
  'js/logic/yearText.js',
  'js/ui/plan/itemWizard.js',
  'js/ui/plan/budgetWizard.js',
  'js/logic/itemText.js',
  'js/logic/itemWizard.js',
  'js/logic/budgetWizard.js',
  'js/ui/plan/variableSection.js',
  'js/logic/planOverview.js',
  'js/logic/itemDraft.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Prima la cache, poi la rete (i file dell'app cambiano solo con un nuovo rilascio).
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => cached || fetch(event.request))
  );
});
