'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/api/admin';
import { masterAdminApi, type MasterAdminStats } from '@/api/master';
import { queryKeys } from '@/hooks/queryKeys';
import { useMasterBootstrap, useMasterCategories } from '@/hooks/useLocal';
import { downloadCsvRows, parseCsvText } from '@/lib/exportUtils';
import { formatDate } from '@/lib/formatters';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import type { AuditLog, MasterCategory, MasterItem } from '@/types/local.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/design-system/components/Table';
import { Typography } from '@/design-system/components/Typography';
import { MasterGeoPanel } from './MasterGeoPanel';
import {
  MasterBlueprintsPanel,
  MasterCategoriesPanel,
  MasterMappingsPanel,
  MasterPoliciesPanel,
  MasterRegionsFxPanel,
} from './MasterConfigPanels';
import {
  CATEGORY_METADATA_HINTS,
  extractErrorMessage,
  invalidateAllMasterCaches,
  MASTER_WORKSPACE_TABS,
  masterItemFormSchema,
  type MasterWorkspaceTab,
} from './masterEntities.config';

type SortField = 'sortOrder' | 'name' | 'slug' | 'isActive';
type StatusFilter = 'all' | 'true' | 'false';

interface VisibleColumns {
  category: boolean;
  icon: boolean;
  metadata: boolean;
  sortOrder: boolean;
  status: boolean;
}

interface CsvPreviewRow {
  rowIndex: number;
  valid: boolean;
  error?: string;
  payload?: {
    masterCategoryId: string;
    slug: string;
    name: string;
    description?: string;
    icon?: string;
    sortOrder: number;
    isActive: boolean;
    metadata?: Record<string, unknown>;
  };
}

export function GenericMasterManager() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { bootstrap } = useMasterBootstrap();
  const categoriesQuery = useMasterCategories();
  const categories: MasterCategory[] = useMemo(() => {
    const raw =
      categoriesQuery.data && categoriesQuery.data.length > 0
        ? categoriesQuery.data
        : bootstrap.categories || [];
    return [...raw].sort(
      (a, b) => (a.sortOrder ?? a.order ?? 0) - (b.sortOrder ?? b.order ?? 0),
    );
  }, [categoriesQuery.data, bootstrap.categories]);

  const [activeTab, setActiveTab] = useState<MasterWorkspaceTab>('items');
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('sortOrder');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [permissionWarning, setPermissionWarning] = useState<string | null>(null);
  const [visibleCols, setVisibleCols] = useState<VisibleColumns>({
    category: true,
    icon: true,
    metadata: true,
    sortOrder: true,
    status: true,
  });
  const [showColumnMenu, setShowColumnMenu] = useState(false);

  // Item Modal state
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MasterItem | null>(null);
  const [formCategoryId, setFormCategoryId] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formIcon, setFormIcon] = useState('');
  const [formSortOrder, setFormSortOrder] = useState('0');
  const [formActive, setFormActive] = useState(true);
  const [formMetadataText, setFormMetadataText] = useState('{}');
  const [formError, setFormError] = useState<string | null>(null);

  // CSV Import Modal state
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvRawText, setCsvRawText] = useState('');
  const [csvDefaultCategoryId, setCsvDefaultCategoryId] = useState('');
  const [csvImporting, setCsvImporting] = useState(false);

  // Audit Log Drawer / Modal
  const [auditModalOpen, setAuditModalOpen] = useState(false);

  const statsQuery = useQuery<MasterAdminStats>({
    queryKey: queryKeys.masterAdmin.stats,
    queryFn: async () => {
      try {
        const res = await masterAdminApi.getStats();
        return res;
      } catch (err: unknown) {
        const parsed = extractErrorMessage(err, '');
        if (parsed.isForbidden) setPermissionWarning(parsed.message);
        return {};
      }
    },
    retry: false,
  });

  const itemQueryFilters = useMemo(
    () => ({
      categorySlug: selectedCategorySlug === 'all' ? undefined : selectedCategorySlug,
      isActive: statusFilter === 'all' ? undefined : statusFilter,
    }),
    [selectedCategorySlug, statusFilter],
  );

  const itemsQueryKey = queryKeys.masterAdmin.items(itemQueryFilters);

  const itemsQuery = useQuery<MasterItem[]>({
    queryKey: itemsQueryKey,
    queryFn: async () => {
      try {
        const res = await masterAdminApi.listItems({
          categorySlug: itemQueryFilters.categorySlug,
          isActive: itemQueryFilters.isActive,
        });
        setPermissionWarning(null);
        return res.data || [];
      } catch (err: unknown) {
        const parsed = extractErrorMessage(err, 'Unable to load master items.');
        if (parsed.isForbidden) setPermissionWarning(parsed.message);
        throw err;
      }
    },
    retry: false,
  });

  const auditLogsQuery = useQuery<AuditLog[]>({
    queryKey: queryKeys.local.adminAuditLogs(1),
    queryFn: async () => {
      const res = await adminApi.getAuditLogs(1);
      return res.data || [];
    },
    enabled: auditModalOpen,
  });

  const allItems: MasterItem[] = useMemo(
    () => itemsQuery.data || [],
    [itemsQuery.data],
  );

  const categoryNameById = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach((c) => {
      if (c.id) map[c.id] = c.name;
    });
    return map;
  }, [categories]);

  const categorySlugById = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach((c) => {
      if (c.id) map[c.id] = c.slug;
    });
    return map;
  }, [categories]);

  const filteredAndSortedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allItems.filter((item) => {
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        String(item.description || '')
          .toLowerCase()
          .includes(q) ||
        String(item.categorySlug || '')
          .toLowerCase()
          .includes(q)
      );
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'sortOrder') {
        cmp = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
      } else if (sortField === 'name') {
        cmp = a.name.localeCompare(b.name);
      } else if (sortField === 'slug') {
        cmp = a.slug.localeCompare(b.slug);
      } else {
        cmp = Number(a.isActive !== false) - Number(b.isActive !== false);
      }
      return sortAsc ? cmp : -cmp;
    });
    return list;
  }, [allItems, searchQuery, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredAndSortedItems.slice(start, start + pageSize);
  }, [filteredAndSortedItems, safePage, pageSize]);

  const checkedIds = Object.entries(selectedIds)
    .filter(([, checked]) => checked)
    .map(([id]) => id);

  const syncAfterMutation = () => {
    invalidateAllMasterCaches(queryClient);
    void itemsQuery.refetch();
    void statsQuery.refetch();
    router.refresh();
  };

  const openCreateModal = () => {
    setFormError(null);
    setEditingItem(null);
    const defaultCat =
      categories.find((c) => c.slug === selectedCategorySlug) || categories[0];
    setFormCategoryId(defaultCat?.id || '');
    setFormSlug('');
    setFormName('');
    setFormDesc('');
    setFormIcon('');
    setFormSortOrder(String(allItems.length * 10));
    setFormActive(true);
    setFormMetadataText('{}');
    setItemModalOpen(true);
  };

  const openEditModal = (item: MasterItem) => {
    setFormError(null);
    setEditingItem(item);
    setFormCategoryId(item.masterCategoryId || item.categoryId || '');
    setFormSlug(item.slug);
    setFormName(item.name);
    setFormDesc(item.description || '');
    setFormIcon(item.icon || '');
    setFormSortOrder(String(item.sortOrder ?? 0));
    setFormActive(item.isActive !== false);
    setFormMetadataText(
      item.metadata ? JSON.stringify(item.metadata, null, 2) : '{}',
    );
    setItemModalOpen(true);
  };

  const saveItemMutation = useMutation({
    mutationFn: async () => {
      let metadata: Record<string, unknown> | undefined;
      if (formMetadataText.trim() && formMetadataText.trim() !== '{}') {
        try {
          const raw = JSON.parse(formMetadataText) as unknown;
          if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
            throw new Error('Metadata must be a JSON object.');
          }
          metadata = raw as Record<string, unknown>;
        } catch (parseErr) {
          throw new Error(
            parseErr instanceof Error ? parseErr.message : 'Invalid JSON metadata.',
          );
        }
      }

      const parsed = masterItemFormSchema.safeParse({
        masterCategoryId: formCategoryId,
        slug: formSlug.trim().toLowerCase(),
        name: formName.trim(),
        description: formDesc.trim() || undefined,
        icon: formIcon.trim() || undefined,
        sortOrder: Number.parseInt(formSortOrder || '0', 10) || 0,
        isActive: formActive,
      });

      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message || 'Validation failed.');
      }

      if (editingItem) {
        return masterAdminApi.updateItem(editingItem.id, {
          name: parsed.data.name,
          description: parsed.data.description,
          icon: parsed.data.icon,
          sortOrder: parsed.data.sortOrder,
          metadata,
        });
      }

      return masterAdminApi.createItem({
        masterCategoryId: parsed.data.masterCategoryId,
        slug: parsed.data.slug,
        name: parsed.data.name,
        description: parsed.data.description,
        icon: parsed.data.icon,
        sortOrder: parsed.data.sortOrder,
        isActive: parsed.data.isActive,
        metadata,
      });
    },
    onSuccess: () => {
      syncAfterMutation();
      setItemModalOpen(false);
      showToast.success(
        editingItem ? 'Updated' : 'Created',
        editingItem ? 'Master item updated.' : 'New master item added.',
      );
    },
    onError: (err: unknown) => {
      const parsed = extractErrorMessage(err, 'Unable to save master item.');
      if (parsed.isForbidden) setPermissionWarning(parsed.message);
      setFormError(parsed.message);
      showToast.error('Save Failed', parsed.message);
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async (input: { item: MasterItem; nextActive: boolean }) =>
      masterAdminApi.setItemStatus(input.item.id, input.nextActive),
    onSuccess: (_res, vars) => {
      syncAfterMutation();
      if (!vars.nextActive) {
        showToast.info(
          'Deactivated',
          `"${vars.item.name}" is now inactive.`,
          {
            visibilityTime: 8000,
            action: {
              label: 'Undo',
              onPress: () => {
                void masterAdminApi
                  .setItemStatus(vars.item.id, true)
                  .then(() => {
                    syncAfterMutation();
                    showToast.success('Restored', `"${vars.item.name}" is active again.`);
                  });
              },
            },
          },
        );
      } else {
        showToast.success('Activated', `"${vars.item.name}" is active.`);
      }
    },
    onError: (err: unknown) => {
      const parsed = extractErrorMessage(err, 'Failed to change item status.');
      if (parsed.isForbidden) setPermissionWarning(parsed.message);
      showToast.error('Update Failed', parsed.message);
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async (input: {
      current: MasterItem;
      neighbor: MasterItem;
      nextCurrentOrder: number;
      nextNeighborOrder: number;
    }) => {
      await Promise.all([
        masterAdminApi.updateItem(input.current.id, {
          sortOrder: input.nextCurrentOrder,
        }),
        masterAdminApi.updateItem(input.neighbor.id, {
          sortOrder: input.nextNeighborOrder,
        }),
      ]);
    },
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: itemsQueryKey });
      const previous = queryClient.getQueryData<MasterItem[]>(itemsQueryKey);
      queryClient.setQueryData<MasterItem[]>(itemsQueryKey, (old) =>
        (old || []).map((row) => {
          if (row.id === input.current.id) {
            return { ...row, sortOrder: input.nextCurrentOrder };
          }
          if (row.id === input.neighbor.id) {
            return { ...row, sortOrder: input.nextNeighborOrder };
          }
          return row;
        }),
      );
      return { previous };
    },
    onError: (err: unknown, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(itemsQueryKey, ctx.previous);
      }
      const parsed = extractErrorMessage(err, 'Failed to reorder items.');
      if (parsed.isForbidden) setPermissionWarning(parsed.message);
      showToast.error('Reorder Failed', parsed.message);
    },
    onSuccess: () => {
      syncAfterMutation();
    },
  });

  const bulkStatusMutation = useMutation({
    mutationFn: async (nextActive: boolean) => {
      await Promise.all(
        checkedIds.map((id) => masterAdminApi.setItemStatus(id, nextActive)),
      );
      return { count: checkedIds.length, nextActive };
    },
    onSuccess: (res) => {
      setSelectedIds({});
      syncAfterMutation();
      showToast.success(
        'Bulk Action Complete',
        `${res.count} items ${res.nextActive ? 'activated' : 'deactivated'}.`,
      );
    },
    onError: (err: unknown) => {
      const parsed = extractErrorMessage(err, 'Bulk update failed.');
      if (parsed.isForbidden) setPermissionWarning(parsed.message);
      showToast.error('Bulk Failed', parsed.message);
    },
  });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((v) => !v);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'id',
      'categorySlug',
      'masterCategoryId',
      'slug',
      'name',
      'description',
      'icon',
      'sortOrder',
      'isActive',
      'metadata',
    ];
    const rows = filteredAndSortedItems.map((it) => [
      it.id,
      it.categorySlug || categorySlugById[it.masterCategoryId || ''] || '',
      it.masterCategoryId || it.categoryId || '',
      it.slug,
      it.name,
      it.description || '',
      it.icon || '',
      it.sortOrder ?? 0,
      it.isActive !== false ? 'true' : 'false',
      it.metadata ? JSON.stringify(it.metadata) : '',
    ]);
    downloadCsvRows(
      `master_${selectedCategorySlug}_${new Date().toISOString().split('T')[0]}.csv`,
      headers,
      rows,
    );
    showToast.success('Export Ready', `Downloaded ${rows.length} rows as CSV.`);
  };

  const csvPreviewRows: CsvPreviewRow[] = useMemo(() => {
    if (!csvRawText.trim()) return [];
    const { rows } = parseCsvText(csvRawText);
    const catBySlug: Record<string, string> = {};
    categories.forEach((c) => {
      if (c.slug && c.id) catBySlug[c.slug.toLowerCase()] = c.id;
    });

    return rows.map((row, idx) => {
      const catSlug = (row.categorySlug || row.category || '').trim().toLowerCase();
      const masterCategoryId =
        row.masterCategoryId?.trim() ||
        (catSlug ? catBySlug[catSlug] : '') ||
        csvDefaultCategoryId;
      let metadata: Record<string, unknown> | undefined;
      if (row.metadata && row.metadata.trim()) {
        try {
          const parsedMeta = JSON.parse(row.metadata) as unknown;
          if (parsedMeta && typeof parsedMeta === 'object' && !Array.isArray(parsedMeta)) {
            metadata = parsedMeta as Record<string, unknown>;
          }
        } catch {
          return {
            rowIndex: idx + 1,
            valid: false,
            error: 'Invalid JSON in metadata column',
          };
        }
      }

      const candidate = {
        masterCategoryId,
        slug: (row.slug || '').trim().toLowerCase(),
        name: (row.name || '').trim(),
        description: row.description?.trim() || undefined,
        icon: row.icon?.trim() || undefined,
        sortOrder: Number.parseInt(row.sortOrder || '0', 10) || 0,
        isActive: row.isActive?.toLowerCase() !== 'false',
      };

      const res = masterItemFormSchema.safeParse(candidate);
      if (!res.success) {
        return {
          rowIndex: idx + 1,
          valid: false,
          error: res.error.issues[0]?.message || 'Invalid row',
        };
      }
      return {
        rowIndex: idx + 1,
        valid: true,
        payload: { ...res.data, metadata },
      };
    });
  }, [csvRawText, categories, csvDefaultCategoryId]);

  const handleRunCsvImport = async () => {
    const validRows = csvPreviewRows.filter(
      (r): r is CsvPreviewRow & { payload: NonNullable<CsvPreviewRow['payload']> } =>
        r.valid && Boolean(r.payload),
    );
    if (validRows.length === 0) {
      showToast.warning('Nothing to Import', 'No valid CSV rows detected.');
      return;
    }
    setCsvImporting(true);
    let created = 0;
    let failed = 0;
    for (const row of validRows) {
      try {
        await masterAdminApi.createItem(row.payload);
        created += 1;
      } catch (err: unknown) {
        failed += 1;
        const parsed = extractErrorMessage(err, '');
        if (parsed.isForbidden) {
          setPermissionWarning(parsed.message);
          break;
        }
      }
    }
    setCsvImporting(false);
    syncAfterMutation();
    setCsvModalOpen(false);
    setCsvRawText('');
    showToast.info(
      'CSV Import Finished',
      `Created ${created} item(s)${failed > 0 ? `, ${failed} failed or duplicate` : ''}.`,
    );
  };

  const handleCsvFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvRawText(text);
  };

  const applyMetadataHint = (key: string, value: string) => {
    let base: Record<string, unknown> = {};
    try {
      const parsed = JSON.parse(formMetadataText) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        base = parsed as Record<string, unknown>;
      }
    } catch {
      base = {};
    }
    const next = { ...base, [key]: value };
    setFormMetadataText(JSON.stringify(next, null, 2));
  };

  const activeMetadataHints = useMemo(() => {
    const catSlug =
      categorySlugById[formCategoryId] ||
      (selectedCategorySlug !== 'all' ? selectedCategorySlug : '');
    return CATEGORY_METADATA_HINTS[catSlug] || [];
  }, [categorySlugById, formCategoryId, selectedCategorySlug]);

  const parsedMetadataPreview = useMemo(() => {
    try {
      const parsed = JSON.parse(formMetadataText) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // ignore invalid live draft
    }
    return {};
  }, [formMetadataText]);

  const activeStats = statsQuery.data || {};
  const businessCategoryItems = useMemo(
    () =>
      bootstrap.businessCategories?.length
        ? bootstrap.businessCategories
        : allItems.filter((i) => i.categorySlug === 'business_categories'),
    [bootstrap.businessCategories, allItems],
  );

  return (
    <div className="mx-auto flex h-full min-h-0 max-w-6xl flex-col gap-3 overflow-hidden">
      {/* Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            Master Data & Lists
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Central governance for categories, geo hierarchy, blueprints, cancellation policies & regional configs.
          </Typography>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAuditModalOpen(true)}
            leftIcon={<AppIcon name="clock" size={14} />}
          >
            Audit Trail
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={syncAfterMutation}
            leftIcon={<AppIcon name="refresh-cw" size={14} />}
          >
            Sync Caches
          </Button>
        </div>
      </div>

      {/* Backend Permission Banner when Superadmin encounters admin-only route */}
      {permissionWarning && (
        <Card variant="outlined" padding="md" className="shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AppIcon name="alert-triangle" size={18} color="warning" />
              <div>
                <Typography variant="body" weight="bold" color="textPrimary">
                  Backend Role Notice (403)
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  {permissionWarning} The upstream Wakeru master-admin endpoints authorize
                  <code> admin </code> role tokens explicitly.
                </Typography>
              </div>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setPermissionWarning(null)}
            >
              Dismiss
            </Button>
          </div>
        </Card>
      )}

      {/* Live Master Telemetry */}
      <GlassCard variant="prominent" padding="md" className="shrink-0">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5 tabular-nums">
          <div>
            <Typography variant="caption" color="textSecondary">
              CATEGORIES
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {activeStats.totalCategories ?? activeStats.categoryCount ?? categories.length}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              MASTER ITEMS
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {activeStats.totalItems ?? activeStats.itemCount ?? allItems.length}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              ACTIVE ITEMS
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {activeStats.activeItems ??
                allItems.filter((it) => it.isActive !== false).length}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              BLUEPRINTS
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {activeStats.totalBlueprints ?? bootstrap.blueprints?.length ?? 0}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              POLICIES
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {bootstrap.cancellationPolicies?.length ?? 0}
            </Typography>
          </div>
        </div>
      </GlassCard>

      {/* Workspace Tabs */}
      <div
        role="tablist"
        aria-label="Master data sections"
        className="flex shrink-0 flex-nowrap gap-2 overflow-x-auto pb-1"
      >
        {MASTER_WORKSPACE_TABS.map((tab) => {
          const isCurrent = tab.id === activeTab;
          return (
            <Button
              key={tab.id}
              id={`master-tab-${tab.id}`}
              role="tab"
              aria-selected={isCurrent}
              aria-controls="master-content-panel"
              size="sm"
              className="shrink-0"
              variant={isCurrent ? 'primary' : 'outline'}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </Button>
          );
        })}
      </div>

      {/* Tab Contents */}
      <div
        id="master-content-panel"
        role="tabpanel"
        aria-labelledby={`master-tab-${activeTab}`}
        className={`min-h-0 flex-1 ${
          activeTab === 'items' ? 'flex flex-col overflow-hidden' : 'overflow-y-auto'
        }`}
      >
      {activeTab === 'items' && (
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          {/* Category Filter Chips */}
          <Card variant="outlined" padding="md" className="shrink-0 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Typography variant="caption" weight="semibold" color="textSecondary">
                MASTER CATEGORY LIST ({categories.length})
              </Typography>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleExportCsv}
                  leftIcon={<AppIcon name="download" size={14} />}
                >
                  Export CSV
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const fallbackCat =
                      categories.find((c) => c.slug === selectedCategorySlug) ||
                      categories[0];
                    setCsvDefaultCategoryId(fallbackCat?.id || '');
                    setCsvModalOpen(true);
                  }}
                >
                  Import CSV
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={openCreateModal}
                  leftIcon={<AppIcon name="plus" size={14} />}
                >
                  Add Item
                </Button>
              </div>
            </div>

            <div
              role="group"
              aria-label="Filter by master category"
              className="flex flex-nowrap gap-1.5 overflow-x-auto pb-1"
            >
              <Button
                size="sm"
                className="shrink-0 whitespace-nowrap"
                variant={selectedCategorySlug === 'all' ? 'primary' : 'outline'}
                onClick={() => {
                  setSelectedCategorySlug('all');
                  setPage(1);
                }}
              >
                All Lists
              </Button>
              {categories.map((cat) => (
                <Button
                  key={cat.id || cat.slug}
                  size="sm"
                  className="shrink-0 whitespace-nowrap"
                  variant={selectedCategorySlug === cat.slug ? 'primary' : 'outline'}
                  onClick={() => {
                    setSelectedCategorySlug(cat.slug);
                    setPage(1);
                  }}
                >
                  {cat.name}
                </Button>
              ))}
            </div>

            {/* Search, Filter & Column Controls */}
            <div className="grid grid-cols-1 gap-3 pt-1 md:grid-cols-4">
              <div className="md:col-span-2">
                <Input
                  placeholder="Search by name, slug, description..."
                  value={searchQuery}
                  onChangeText={(val) => {
                    setSearchQuery(val);
                    setPage(1);
                  }}
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as StatusFilter);
                  setPage(1);
                }}
                className="w-full rounded-xl border px-3 py-2.5 text-sm"
                style={{
                  borderColor: 'var(--token-semantic-colors-border-default)',
                  backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                  color: 'var(--token-semantic-colors-text-primary)',
                }}
              >
                <option value="all">Status: All</option>
                <option value="true">Status: Active Only</option>
                <option value="false">Status: Inactive Only</option>
              </select>

              <div className="relative flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowColumnMenu((v) => !v)}
                  leftIcon={<AppIcon name="sliders" size={14} />}
                >
                  Columns
                </Button>
                <select
                  value={String(pageSize)}
                  onChange={(e) => {
                    setPageSize(Number.parseInt(e.target.value, 10) || 20);
                    setPage(1);
                  }}
                  className="rounded-xl border px-3 py-2 text-sm"
                  style={{
                    borderColor: 'var(--token-semantic-colors-border-default)',
                    backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                    color: 'var(--token-semantic-colors-text-primary)',
                  }}
                >
                  <option value="15">15 / page</option>
                  <option value="30">30 / page</option>
                  <option value="60">60 / page</option>
                </select>

                {showColumnMenu && (
                  <GlassCard
                    variant="prominent"
                    padding="sm"
                    className="absolute right-0 top-12 z-20 w-52 space-y-2"
                  >
                    {(Object.keys(visibleCols) as Array<keyof VisibleColumns>).map(
                      (colKey) => (
                        <label
                          key={colKey}
                          className="flex items-center justify-between text-xs text-text-primary"
                        >
                          <span className="capitalize">{colKey}</span>
                          <input
                            type="checkbox"
                            checked={visibleCols[colKey]}
                            onChange={(e) =>
                              setVisibleCols((prev) => ({
                                ...prev,
                                [colKey]: e.target.checked,
                              }))
                            }
                          />
                        </label>
                      ),
                    )}
                  </GlassCard>
                )}
              </div>
            </div>
          </Card>

          {/* Bulk Action Bar */}
          {checkedIds.length > 0 && (
            <Card variant="outlined" padding="sm" className="shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Typography variant="body" weight="semibold" color="textPrimary">
                  {checkedIds.length} item(s) selected
                </Typography>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    isLoading={bulkStatusMutation.isPending}
                    onClick={() => bulkStatusMutation.mutate(true)}
                  >
                    Bulk Activate
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    isLoading={bulkStatusMutation.isPending}
                    onClick={() =>
                      showConfirmDialog({
                        title: 'Bulk Deactivate Items',
                        message: `Deactivate ${checkedIds.length} selected master item(s)? User forms will stop offering inactive options.`,
                        confirmLabel: 'Deactivate',
                        destructive: true,
                        onConfirm: () => bulkStatusMutation.mutate(false),
                      })
                    }
                  >
                    Bulk Deactivate
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedIds({})}
                  >
                    Clear
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {/* Items Table */}
          {itemsQuery.isLoading ? (
            <Skeleton height="100%" className="min-h-0 flex-1" />
          ) : pagedItems.length === 0 ? (
            <Card variant="outlined" padding="lg" className="flex min-h-0 flex-1 items-center justify-center">
              <EmptyState
                icon="layers"
                title="No Master Items"
                description="Try clearing search filters or add a new item to this list."
                actionLabel="Add Item"
                onAction={openCreateModal}
              />
            </Card>
          ) : (
            <Card variant="outlined" padding="sm" className="flex min-h-0 flex-1 flex-col space-y-3 overflow-hidden">
              <Table containerClassName="min-h-0 flex-1 overflow-y-auto">
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      <input
                        type="checkbox"
                        aria-label="Select all visible rows"
                        checked={
                          pagedItems.length > 0 &&
                          pagedItems.every((r) => Boolean(selectedIds[r.id]))
                        }
                        onChange={(e) => {
                          const checked = e.target.checked;
                          const next = { ...selectedIds };
                          pagedItems.forEach((r) => {
                            next[r.id] = checked;
                          });
                          setSelectedIds(next);
                        }}
                      />
                    </TableHead>
                    <TableHead>
                      <button
                        type="button"
                        onClick={() => handleSort('name')}
                        className="font-semibold"
                      >
                        Name {sortField === 'name' ? (sortAsc ? '↑' : '↓') : ''}
                      </button>
                    </TableHead>
                    <TableHead>
                      <button
                        type="button"
                        onClick={() => handleSort('slug')}
                        className="font-semibold"
                      >
                        Slug {sortField === 'slug' ? (sortAsc ? '↑' : '↓') : ''}
                      </button>
                    </TableHead>
                    {visibleCols.category && <TableHead>Category</TableHead>}
                    {visibleCols.icon && <TableHead>Icon</TableHead>}
                    {visibleCols.metadata && <TableHead>Metadata</TableHead>}
                    {visibleCols.sortOrder && (
                      <TableHead>
                        <button
                          type="button"
                          onClick={() => handleSort('sortOrder')}
                          className="font-semibold"
                        >
                          Order {sortField === 'sortOrder' ? (sortAsc ? '↑' : '↓') : ''}
                        </button>
                      </TableHead>
                    )}
                    {visibleCols.status && (
                      <TableHead>
                        <button
                          type="button"
                          onClick={() => handleSort('isActive')}
                          className="font-semibold"
                        >
                          Status {sortField === 'isActive' ? (sortAsc ? '↑' : '↓') : ''}
                        </button>
                      </TableHead>
                    )}
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {pagedItems.map((item, idx) => {
                    const isActiveItem = item.isActive !== false;
                    const catLabel =
                      categoryNameById[item.masterCategoryId || item.categoryId || ''] ||
                      item.categorySlug ||
                      '—';
                    const metaCount = item.metadata
                      ? Object.keys(item.metadata).length
                      : 0;
                    const prevRow = idx > 0 ? pagedItems[idx - 1] : null;
                    const nextRow =
                      idx < pagedItems.length - 1 ? pagedItems[idx + 1] : null;

                    return (
                      <TableRow key={item.id}>
                        <TableCell>
                          <input
                            type="checkbox"
                            aria-label={`Select ${item.name}`}
                            checked={Boolean(selectedIds[item.id])}
                            onChange={(e) =>
                              setSelectedIds((prev) => ({
                                ...prev,
                                [item.id]: e.target.checked,
                              }))
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body" weight="semibold" color="textPrimary">
                            {item.name}
                          </Typography>
                          {item.description && (
                            <Typography variant="caption" color="textSecondary">
                              {item.description}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption" color="textSecondary">
                            {item.slug}
                          </Typography>
                        </TableCell>
                        {visibleCols.category && (
                          <TableCell>
                            <Badge variant="neutral" size="sm">
                              {catLabel}
                            </Badge>
                          </TableCell>
                        )}
                        {visibleCols.icon && (
                          <TableCell>
                            <Typography variant="caption" color="textSecondary">
                              {item.icon || '—'}
                            </Typography>
                          </TableCell>
                        )}
                        {visibleCols.metadata && (
                          <TableCell>
                            <Typography variant="caption" color="textSecondary">
                              {metaCount > 0 ? `${metaCount} key(s)` : '—'}
                            </Typography>
                          </TableCell>
                        )}
                        {visibleCols.sortOrder && (
                          <TableCell className="tabular-nums">
                            <div className="flex items-center gap-1">
                              <span>{item.sortOrder ?? 0}</span>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={!prevRow || reorderMutation.isPending}
                                onClick={() => {
                                  if (!prevRow) return;
                                  reorderMutation.mutate({
                                    current: item,
                                    neighbor: prevRow,
                                    nextCurrentOrder: prevRow.sortOrder ?? 0,
                                    nextNeighborOrder: item.sortOrder ?? 0,
                                  });
                                }}
                                aria-label="Move item up"
                              >
                                <AppIcon name="chevron-up" size={14} />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={!nextRow || reorderMutation.isPending}
                                onClick={() => {
                                  if (!nextRow) return;
                                  reorderMutation.mutate({
                                    current: item,
                                    neighbor: nextRow,
                                    nextCurrentOrder: nextRow.sortOrder ?? 0,
                                    nextNeighborOrder: item.sortOrder ?? 0,
                                  });
                                }}
                                aria-label="Move item down"
                              >
                                <AppIcon name="chevron-down" size={14} />
                              </Button>
                            </div>
                          </TableCell>
                        )}
                        {visibleCols.status && (
                          <TableCell>
                            <Badge
                              variant={isActiveItem ? 'success' : 'neutral'}
                              size="sm"
                            >
                              {isActiveItem ? 'ACTIVE' : 'INACTIVE'}
                            </Badge>
                          </TableCell>
                        )}
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEditModal(item)}
                            >
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant={isActiveItem ? 'danger' : 'primary'}
                              onClick={() =>
                                toggleStatusMutation.mutate({
                                  item,
                                  nextActive: !isActiveItem,
                                })
                              }
                            >
                              {isActiveItem ? 'Deactivate' : 'Activate'}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {/* Pagination Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-2 py-1">
                <Typography variant="caption" color="textSecondary" className="tabular-nums">
                  Showing {(safePage - 1) * pageSize + 1}–
                  {Math.min(safePage * pageSize, filteredAndSortedItems.length)} of{' '}
                  {filteredAndSortedItems.length}
                </Typography>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {activeTab === 'geo' && (
        <MasterGeoPanel
          categories={categories}
          onPermissionError={setPermissionWarning}
        />
      )}

      {activeTab === 'categories' && (
        <MasterCategoriesPanel
          categories={categories}
          onPermissionError={setPermissionWarning}
        />
      )}

      {activeTab === 'mappings' && (
        <MasterMappingsPanel
          businessCategories={businessCategoryItems}
          allItems={allItems}
          onPermissionError={setPermissionWarning}
        />
      )}

      {activeTab === 'blueprints' && (
        <MasterBlueprintsPanel
          blueprints={bootstrap.blueprints || []}
          onPermissionError={setPermissionWarning}
        />
      )}

      {activeTab === 'policies' && (
        <MasterPoliciesPanel
          policies={bootstrap.cancellationPolicies || []}
          onPermissionError={setPermissionWarning}
        />
      )}

      {activeTab === 'regions' && <MasterRegionsFxPanel />}
      </div>

      {/* Create / Edit Master Item Modal */}
      <Modal
        isOpen={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={
          editingItem
            ? `Edit Master Item · ${editingItem.slug}`
            : 'Add Master Item'
        }
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setItemModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={saveItemMutation.isPending}
              onClick={() => saveItemMutation.mutate()}
            >
              {editingItem ? 'Save Changes' : 'Create Item'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {formError && (
            <Typography variant="caption" color="danger">
              {formError}
            </Typography>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-text-secondary">
              Master Category *
            </label>
            <select
              disabled={Boolean(editingItem)}
              value={formCategoryId}
              onChange={(e) => setFormCategoryId(e.target.value)}
              className="w-full rounded-xl border px-3 py-2.5 text-sm"
              style={{
                borderColor: 'var(--token-semantic-colors-border)',
                backgroundColor: 'var(--token-semantic-colors-surface)',
                color: 'var(--token-semantic-colors-text-primary)',
              }}
            >
              <option value="">Select category...</option>
              {categories.map((c) => (
                <option key={c.id || c.slug} value={c.id || ''}>
                  {c.name} ({c.slug})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Slug *"
              disabled={Boolean(editingItem)}
              placeholder="wifi_high_speed"
              value={formSlug}
              onChangeText={(v) => setFormSlug(v.toLowerCase())}
            />
            <Input
              label="Display Name *"
              placeholder="High-Speed Wi-Fi"
              value={formName}
              onChangeText={setFormName}
            />
          </div>

          <Input
            label="Description"
            value={formDesc}
            onChangeText={setFormDesc}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Icon Name"
              placeholder="wifi"
              value={formIcon}
              onChangeText={setFormIcon}
            />
            <Input
              label="Sort Order"
              type="number"
              min="0"
              value={formSortOrder}
              onChangeText={setFormSortOrder}
            />
            {!editingItem && (
              <div className="flex items-end pb-1">
                <Button
                  type="button"
                  variant={formActive ? 'primary' : 'outline'}
                  onClick={() => setFormActive((v) => !v)}
                >
                  {formActive ? 'Active on Create' : 'Inactive on Create'}
                </Button>
              </div>
            )}
          </div>

          {activeMetadataHints.length > 0 && (
            <div className="space-y-2 rounded-xl border p-3" style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}>
              <Typography variant="caption" weight="semibold" color="textSecondary">
                Structured Metadata Helper
              </Typography>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {activeMetadataHints.map((hint) => (
                  <Input
                    key={hint.key}
                    label={hint.label}
                    placeholder={hint.placeholder}
                    value={String(parsedMetadataPreview[hint.key] ?? '')}
                    onChangeText={(v) => applyMetadataHint(hint.key, v)}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-text-secondary">
              Metadata JSON
            </label>
            <textarea
              rows={4}
              value={formMetadataText}
              onChange={(e) => setFormMetadataText(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-xs font-mono"
              style={{
                borderColor: 'var(--token-semantic-colors-border)',
                backgroundColor: 'var(--token-semantic-colors-surface)',
                color: 'var(--token-semantic-colors-text-primary)',
              }}
            />
          </div>
        </div>
      </Modal>

      {/* CSV Import Modal */}
      <Modal
        isOpen={csvModalOpen}
        onClose={() => setCsvModalOpen(false)}
        title="Bulk Import Master Items (CSV)"
        size="xl"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCsvModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={csvImporting}
              disabled={csvPreviewRows.filter((r) => r.valid).length === 0}
              onClick={() => void handleRunCsvImport()}
            >
              Import {csvPreviewRows.filter((r) => r.valid).length} Valid Row(s)
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-text-secondary">
                Default Target Category (when CSV omits categorySlug)
              </label>
              <select
                value={csvDefaultCategoryId}
                onChange={(e) => setCsvDefaultCategoryId(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
                style={{
                  borderColor: 'var(--token-semantic-colors-border)',
                  backgroundColor: 'var(--token-semantic-colors-surface)',
                  color: 'var(--token-semantic-colors-text-primary)',
                }}
              >
                {categories.map((c) => (
                  <option key={c.id || c.slug} value={c.id || ''}>
                    {c.name} ({c.slug})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-text-secondary">
                Upload .csv File
              </label>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => void handleCsvFileUpload(e)}
                className="block w-full text-xs text-text-secondary"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-text-secondary">
              CSV Content (columns: slug, name, categorySlug, description, icon, sortOrder, isActive, metadata)
            </label>
            <textarea
              rows={6}
              placeholder="slug,name,description,sortOrder,isActive"
              value={csvRawText}
              onChange={(e) => setCsvRawText(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-xs font-mono"
              style={{
                borderColor: 'var(--token-semantic-colors-border)',
                backgroundColor: 'var(--token-semantic-colors-surface)',
                color: 'var(--token-semantic-colors-text-primary)',
              }}
            />
          </div>

          {csvPreviewRows.length > 0 && (
            <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-xl border p-3" style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}>
              {csvPreviewRows.map((row) => (
                <div key={row.rowIndex} className="flex items-center justify-between gap-2 text-xs">
                  <span>
                    Row {row.rowIndex}:{' '}
                    {row.valid
                      ? `${row.payload?.name} (${row.payload?.slug})`
                      : row.error}
                  </span>
                  <Badge variant={row.valid ? 'success' : 'danger'} size="sm">
                    {row.valid ? 'VALID' : 'ERROR'}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      {/* Audit Trail Modal */}
      <Modal
        isOpen={auditModalOpen}
        onClose={() => setAuditModalOpen(false)}
        title="Admin Audit Log"
        size="lg"
      >
        {auditLogsQuery.isLoading ? (
          <Skeleton height={160} />
        ) : !auditLogsQuery.data || auditLogsQuery.data.length === 0 ? (
          <EmptyState
            icon="clock"
            title="No Audit Records"
            description="Administrative audit log events will appear here."
          />
        ) : (
          <div className="max-h-96 divide-y divide-border-light overflow-y-auto">
            {auditLogsQuery.data.map((log) => (
              <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <Typography variant="body" weight="semibold" color="textPrimary">
                    {log.action} · {log.entityType}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {log.adminEmail || log.adminId} · Target {log.entityId}
                  </Typography>
                </div>
                <Typography variant="caption" color="textSecondary">
                  {formatDate(log.createdAt)}
                </Typography>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
