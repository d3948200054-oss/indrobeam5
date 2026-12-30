import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import {
  ApiClientError,
  clearStoredToken,
  createCategoryRequest,
  createItemRequest,
  decodeTokenPayload,
  deleteCategoryRequest,
  deleteItemRequest,
  fetchCategories,
  fetchItems,
  fetchUserProfile,
  getStoredToken,
  loginRequest,
  patchItemRequest,
  setStoredToken,
} from './lib/api.js';
import { buildItemsQueryString } from './shared/pagination.js';
import { ItemsView } from './components/ItemsView.jsx';
import { CategoriesView } from './components/CategoriesView.jsx';
import { ApiDocsView } from './components/ApiDocsView.jsx';
import { CurlGuideView } from './components/CurlGuideView.jsx';
import { ItemFormModal } from './components/ItemFormModal.jsx';
import { ItemDetailModal } from './components/ItemDetailModal.jsx';
import { DeleteConfirmModal } from './components/DeleteConfirmModal.jsx';

const EMPTY_PAGINATION = {
  page: 1, limit: 10, total: 0, totalPages: 1,
  hasNextPage: false, hasPrevPage: false, offset: 0,
};

const EMPTY_SUMMARY = {
  totalItems: 0, totalUnits: 0, inventoryValueCents: 0, activeCount: 0,
};

const NAV_TABS = [
  { id: 'items', label: 'Items' },
  { id: 'categories', label: 'Categories' },
  { id: 'docs', label: 'API Docs' },
  { id: 'curl', label: 'curl Guide' },
];

/** Simple sign-in modal — takes uid + email, calls POST /api/auth/login */
function SignInModal({ onClose, onSignedIn }) {
  const [uid, setUid] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!uid.trim() || !email.trim()) {
      setError('User ID and email are required.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { token } = await loginRequest(uid.trim(), email.trim(), displayName.trim() || undefined);
      setStoredToken(token);
      const payload = decodeTokenPayload(token);
      onSignedIn({ uid: payload.uid, email: payload.email, displayName: payload.name ?? null });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-xl">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Sign in</h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">User ID (uid)</label>
            <input
              className="w-full rounded border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              placeholder="e.g. user123"
              value={uid}
              onChange={(e) => setUid(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Email</label>
            <input
              type="email"
              className="w-full rounded border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Display name (optional)</label>
            <input
              className="w-full rounded border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              placeholder="Your name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-md bg-slate-900 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState('items');
  const [currentUser, setCurrentUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [showSignIn, setShowSignIn] = useState(false);

  // Categories
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  // Items query state
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(EMPTY_PAGINATION);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [itemsLoading, setItemsLoading] = useState(true);
  const [itemsError, setItemsError] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [ownerFilter, setOwnerFilter] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [limit, setLimit] = useState(10);
  const [page, setPage] = useState(1);

  // Modals & toast
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState('create');
  const [editingItem, setEditingItem] = useState(null);
  const [detailItem, setDetailItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const [toast, setToast] = useState(null);

  const toastTimerRef = useRef(null);

  const showToast = useCallback((kind, message) => {
    setToast({ kind, message });
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3500);
  }, []);

  // Restore auth from localStorage on mount
  useEffect(() => {
    const token = getStoredToken();
    if (token) {
      const payload = decodeTokenPayload(token);
      if (payload && payload.exp && payload.exp * 1000 > Date.now()) {
        setCurrentUser({ uid: payload.uid, email: payload.email, displayName: payload.name ?? null });
        // sync profile with server
        fetchUserProfile().then((p) => {
          setCurrentUser({ uid: p.uid, email: p.email, displayName: p.displayName });
        }).catch(() => {
          // token may be expired on server; clear it
          clearStoredToken();
          setCurrentUser(null);
        });
      } else {
        clearStoredToken();
      }
    }
    setAuthReady(true);
  }, []);

  // Debounce search
  useEffect(() => {
    const timer = window.setTimeout(() => { setDebouncedSearch(searchInput); setPage(1); }, 220);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadCategories = useCallback(async () => {
    setCategoriesLoading(true);
    try {
      const data = await fetchCategories();
      setCategories(data);
    } catch (error) {
      showToast('error', error instanceof Error ? error.message : 'Unable to load categories.');
    } finally {
      setCategoriesLoading(false);
    }
  }, [showToast]);

  const loadItems = useCallback(async () => {
    setItemsLoading(true);
    setItemsError(null);
    try {
      const result = await fetchItems({ page, limit, search: debouncedSearch, category: categoryFilter, status: statusFilter, owner: ownerFilter, sortBy, sortOrder });
      setItems(result.data);
      setPagination(result.pagination);
      setSummary(result.summary);
    } catch (error) {
      setItemsError(error instanceof Error ? error.message : 'Unable to load catalog items.');
    } finally {
      setItemsLoading(false);
    }
  }, [page, limit, debouncedSearch, categoryFilter, statusFilter, ownerFilter, sortBy, sortOrder]);

  useEffect(() => { void loadCategories(); }, [loadCategories]);
  useEffect(() => { if (!authReady) return; void loadItems(); }, [authReady, currentUser, loadItems]);

  const handleSignIn = () => setShowSignIn(true);

  const handleSignOut = () => {
    clearStoredToken();
    setCurrentUser(null);
    setOwnerFilter('all');
    showToast('success', 'Signed out.');
  };

  const handleClearFilters = () => {
    setSearchInput(''); setDebouncedSearch('');
    setCategoryFilter('all'); setStatusFilter('all'); setOwnerFilter('all');
    setPage(1);
  };

  const handleConfirmDeleteItem = async () => {
    if (!deletingItem) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await deleteItemRequest(deletingItem.id);
      setDeletingItem(null);
      showToast('success', `Deleted "${deletingItem.name}".`);
      await Promise.all([loadItems(), loadCategories()]);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Unable to delete item.');
    } finally {
      setDeleteBusy(false);
    }
  };

  const userDisplay = currentUser?.displayName || currentUser?.email;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
          <button
            type="button"
            onClick={() => setView('items')}
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
          >
            CatalogAPI
          </button>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
            {NAV_TABS.map((tab) => {
              const active = view === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setView(tab.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded ${active ? 'text-blue-700' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  {tab.label}
                  {active && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700" />}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={handleSignOut}
                title={`Signed in as ${userDisplay ?? ''}. Click to sign out.`}
                className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0 max-w-[140px] truncate cursor-pointer"
              >
                Sign out
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="rounded-md bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign in
              </button>
            )}
          </div>
        </div>

        <nav aria-label="Mobile navigation" className="grid grid-cols-4 border-t border-slate-100 px-2 md:hidden">
          {NAV_TABS.map((tab) => {
            const active = view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setView(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative py-2.5 text-center text-xs font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 ${active ? 'text-blue-700' : 'text-slate-600 hover:text-slate-900'}`}
              >
                {tab.label}
                {active && <span aria-hidden="true" className="absolute inset-x-2 bottom-0 h-0.5 bg-blue-700" />}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8">
        {view === 'items' && (
          <ItemsView
            items={items}
            categories={categories}
            pagination={pagination}
            summary={summary}
            loading={itemsLoading}
            error={itemsError}
            search={searchInput}
            categoryFilter={categoryFilter}
            statusFilter={statusFilter}
            ownerFilter={ownerFilter}
            sortBy={sortBy}
            sortOrder={sortOrder}
            limit={limit}
            isSignedIn={Boolean(currentUser)}
            onSearchChange={setSearchInput}
            onCategoryChange={(value) => { setCategoryFilter(value); setPage(1); }}
            onStatusChange={(value) => { setStatusFilter(value); setPage(1); }}
            onOwnerChange={(value) => { setOwnerFilter(value); setPage(1); }}
            onSortChange={(nextField, nextOrder) => { setSortBy(nextField); setSortOrder(nextOrder); setPage(1); }}
            onLimitChange={(nextLimit) => { setLimit(nextLimit); setPage(1); }}
            onPageChange={setPage}
            onClearFilters={handleClearFilters}
            onRetry={() => void loadItems()}
            onCreateClick={() => { setFormMode('create'); setEditingItem(null); setFormOpen(true); }}
            onViewItem={(item) => setDetailItem(item)}
            onEditItem={(item) => { setFormMode('edit'); setEditingItem(item); setFormOpen(true); }}
            onDeleteItem={(item) => { setDeleteError(null); setDeletingItem(item); }}
          />
        )}

        {view === 'categories' && (
          <CategoriesView
            categories={categories}
            loading={categoriesLoading}
            isSignedIn={Boolean(currentUser)}
            onSignIn={handleSignIn}
            onSelectCategory={(slug) => { setCategoryFilter(slug); setPage(1); setView('items'); }}
            onCreateCategory={async (payload) => {
              const created = await createCategoryRequest(payload);
              showToast('success', `Category "${created.name}" created.`);
              await loadCategories();
            }}
            onDeleteCategory={async (id) => {
              await deleteCategoryRequest(id);
              showToast('success', 'Category deleted.');
              await Promise.all([loadCategories(), loadItems()]);
            }}
          />
        )}

        {view === 'docs' && <ApiDocsView categories={categories} />}
        {view === 'curl' && <CurlGuideView />}
      </main>

      <ItemFormModal
        open={formOpen}
        mode={formMode}
        initialItem={editingItem}
        categories={categories}
        isSignedIn={Boolean(currentUser)}
        onSignIn={handleSignIn}
        onClose={() => setFormOpen(false)}
        onSubmitCreate={async (payload) => {
          const created = await createItemRequest(payload);
          showToast('success', `Created "${created.name}".`);
          await Promise.all([loadItems(), loadCategories()]);
        }}
        onSubmitEdit={async (id, payload) => {
          const updated = await patchItemRequest(id, payload);
          showToast('success', `Updated "${updated.name}".`);
          await Promise.all([loadItems(), loadCategories()]);
        }}
      />

      <ItemDetailModal
        item={detailItem}
        onClose={() => setDetailItem(null)}
        onEdit={(item) => { setFormMode('edit'); setEditingItem(item); setFormOpen(true); }}
        onDelete={(item) => { setDeleteError(null); setDeletingItem(item); }}
      />

      <DeleteConfirmModal
        open={deletingItem !== null}
        title={deletingItem ? `Delete "${deletingItem.name}"?` : 'Delete item?'}
        description="This permanently removes the record from PostgreSQL and cannot be undone."
        busy={deleteBusy}
        error={deleteError}
        onConfirm={handleConfirmDeleteItem}
        onCancel={() => setDeletingItem(null)}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-lg border px-4 py-3 text-sm shadow-md ${toast.kind === 'success' ? 'border-emerald-200 bg-white text-slate-900' : 'border-red-200 bg-red-50 text-red-900'}`}
        >
          {toast.kind === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" aria-hidden="true" />
          )}
          <span>{toast.message}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification" className="ml-1 rounded p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer">
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {showSignIn && (
        <SignInModal
          onClose={() => setShowSignIn(false)}
          onSignedIn={(user) => {
            setCurrentUser(user);
            showToast('success', 'Signed in successfully.');
          }}
        />
      )}
    </div>
  );
}
