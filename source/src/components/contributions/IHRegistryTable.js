import React, { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useLazyQuery, useMutation, useQuery } from '@apollo/client/react';
import { CheckCircle2, XCircle, Trash2, Globe, RefreshCw, Bot, Cpu, Zap, UploadCloud, ToggleLeft, ToggleRight, FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { fetchAgentQuery, fetchMCPsQuery, fetchSkillsQuery, fetchDataHubFileContent, fetchIHRegisteredAssetsQuery } from '@/helpers/GraphQL/Queries';
import { UninstallAgentFromIH, InstallAgentToIH, ToggleIHAgentStatus } from '@/helpers/GraphQL/Mutations';
import { normalizeAgentsData, normalizeMcpsData, normalizeSkillsData } from '@/components/ppl/PPLReInventedUtils';
import { usePPLTheme } from '@/components/ppl/PPLThemeContext';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  Pagination, PaginationContent, PaginationEllipsis,
  PaginationItem, PaginationLink, PaginationNext, PaginationPrevious,
} from '@/components/ui/pagination';

const PAGE_SIZE = 10;

const ASSET_TYPE_TO_FOLDER = { Agent: 'agent', MCP: 'mcp', Skill: 'skill' };

function buildIHPayload(raw, assetType) {
  return {
    assetType,
    contributionId:   raw.contribution_id  || '',
    contributionType: raw.agent_type        || '',
    assetName:        raw.name              || '',
    description:      raw.description       || '',
    version:          raw.version           || '',
    publisher:        raw.created_by        || '',
    active:           raw.is_active         ?? true,
    capabilities:     raw.capabilities      || '',
    integration:      raw.integration       || '',
    a2acompliant:     raw.a2a_compliant     ?? false,
    agentasMCP:       raw.agentasmcp        ?? false,
    authType:         '',
    hasUI:            raw.has_ui            ?? false,
    usecases:         [],
    input_output:     {},
    agentdetails:     { url: raw.agent_endpoint || '', method: 'POST' },
    agentcarddetails: { agentAsA2A: { enabled: raw.a2a_compliant ?? false, server: {} } },
  };
}

const assetTypeIcon = (type) => {
  if (type === 'MCP')   return <Cpu   className="h-3.5 w-3.5" />;
  if (type === 'Skill') return <Zap   className="h-3.5 w-3.5" />;
  return                       <Bot   className="h-3.5 w-3.5" />;
};

const assetTypeBadgeClass = (type) => {
  if (type === 'MCP')   return 'bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-950 dark:text-violet-300 dark:border-violet-800';
  if (type === 'Skill') return 'bg-amber-100  text-amber-700  border-amber-200  dark:bg-amber-950  dark:text-amber-300  dark:border-amber-800';
  return                       'bg-blue-100   text-blue-700   border-blue-200   dark:bg-blue-950   dark:text-blue-300   dark:border-blue-800';
};

function formatDate(isoStr) {
  if (!isoStr) return '—';
  try {
    return new Date(isoStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  } catch {
    return isoStr;
  }
}

const ASSET_TYPE_FILTERS = [
  { value: 'All',   labelKey: 'common.all',        defaultLabel: 'All' },
  { value: 'Agent', labelKey: 'common.agent',       defaultLabel: 'Agent' },
  { value: 'MCP',   labelKey: 'common.mcp',         defaultLabel: 'MCP' },
  { value: 'Skill', labelKey: 'common.skill',       defaultLabel: 'Skill' },
];

export function IHRegistryTable({ user = '' }) {
  const { t: tr } = useTranslation();
  const { toast } = useToast();
  const { refetchAllAgents, refetchAllMcps, refetchAllSkills } = useSelector((state) => state?.commonReducer);
  const { theme } = usePPLTheme();
  const dark = theme === 'dark';
  const [removingId, setRemovingId] = useState(null);
  const [reinstallingId, setReinstallingId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [pendingToggle, setPendingToggle] = useState(null);
  const [pendingReinstall, setPendingReinstall] = useState(null);
  const [reportAsset, setReportAsset] = useState(null);
  const [selectedType, setSelectedType] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);

  const { data: agentData, refetch: refetchAgents } = useQuery(fetchAgentQuery, { fetchPolicy: 'network-only', errorPolicy: 'ignore' });
  const { data: mcpData,   refetch: refetchMcps   } = useQuery(fetchMCPsQuery,  { fetchPolicy: 'network-only', errorPolicy: 'ignore' });
  const { data: skillData, refetch: refetchSkills } = useQuery(fetchSkillsQuery, { fetchPolicy: 'network-only', errorPolicy: 'ignore' });

  const {
    data: ihRegistryData,
    loading: ihRegistryLoading,
    error: ihRegistryError,
    refetch: refetchIHRegistry,
  } = useQuery(fetchIHRegisteredAssetsQuery, { fetchPolicy: 'network-only' });

  const loading = ihRegistryLoading;
  const refetch = () => {
    refetchAgents();
    refetchMcps();
    refetchSkills();
    refetchIHRegistry();
    if (typeof refetchAllAgents === 'function') refetchAllAgents();
    if (typeof refetchAllMcps   === 'function') refetchAllMcps();
    if (typeof refetchAllSkills === 'function') refetchAllSkills();
  };

  const _ihRefetchQueries = [
    { query: fetchAgentQuery },
    { query: fetchMCPsQuery },
    { query: fetchSkillsQuery },
    { query: fetchIHRegisteredAssetsQuery },
  ];

  const [uninstall]    = useMutation(UninstallAgentFromIH, { refetchQueries: _ihRefetchQueries, awaitRefetchQueries: true });
  const [installToIH]  = useMutation(InstallAgentToIH,     { refetchQueries: _ihRefetchQueries, awaitRefetchQueries: true });
  const [toggleStatus] = useMutation(ToggleIHAgentStatus,  { refetchQueries: _ihRefetchQueries, awaitRefetchQueries: true });
  const [fetchManifest] = useLazyQuery(fetchDataHubFileContent, { fetchPolicy: 'no-cache' });

  // Keep raw asset lookup by asset_id for reinstall
  const rawAssetMap = useMemo(() => {
    const map = {};
    normalizeAgentsData(agentData?.fetchAgents?.data).forEach(r => { map[String(r.asset_id)] = { raw: r, assetType: 'Agent' }; });
    normalizeMcpsData(mcpData?.fetchMCPs?.data).forEach(r => { map[String(r.asset_id)] = { raw: r, assetType: 'MCP' }; });
    normalizeSkillsData(skillData?.fetchSkills?.data).forEach(r => { map[String(r.asset_id)] = { raw: r, assetType: 'Skill' }; });
    return map;
  }, [agentData, mcpData, skillData]);

  const assets = useMemo(() => {
    const all = (ihRegistryData?.fetchIHRegisteredAssets?.data || []).map((item) => ({
      assetId:            String(item.assetId            || ''),
      name:               String(item.name              || ''),
      assetType:          String(item.assetType         || ''),
      ihInstalledBy:      String(item.ihInstalledBy     || ''),
      ihInstalledAt:      String(item.ihInstalledAt     || ''),
      ihInstalledVersion: String(item.ihInstalledVersion || ''),
      currentVersion:     String(item.currentVersion    || ''),
      isIhActive:         item.isIhActive != null ? Boolean(item.isIhActive) : true,
      isIhRegistered:     item.isIhRegistered != null ? Boolean(item.isIhRegistered) : false,
      uninstalledAt:      String(item.uninstalledAt     || ''),
      uninstalledBy:      String(item.uninstalledBy     || ''),
    }));
    return selectedType === 'All' ? all : all.filter(a => a.assetType === selectedType);
  }, [ihRegistryData, selectedType]);

  const totalPages = Math.max(1, Math.ceil(assets.length / PAGE_SIZE));
  const pagedAssets = assets.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // Build page numbers with ellipsis markers (null = ellipsis)
  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const core = new Set([1, totalPages, currentPage, currentPage - 1, currentPage + 1].filter(p => p >= 1 && p <= totalPages));
    const sorted = Array.from(core).sort((a, b) => a - b);
    const result = [];
    for (let i = 0; i < sorted.length; i++) {
      if (i > 0 && sorted[i] - sorted[i - 1] > 1) result.push(null);
      result.push(sorted[i]);
    }
    return result;
  }, [totalPages, currentPage]);

  const handleToggleStatus = async (asset) => {
    const nextEnabled = !asset.isIhActive;
    setTogglingId(asset.assetId);
    try {
      const result = await toggleStatus({
        variables: {
          assetId:   asset.assetId,
          assetType: asset.assetType,
          enabled:   nextEnabled,
        },
      });
      const res = result?.data?.toggleIHAgentStatus;
      if (res?.statusCode === 200) {
        toast({
          title: nextEnabled
            ? tr('ppl.ihRegistry.enableSuccess', { defaultValue: 'Enabled in IntegrationHub' })
            : tr('ppl.ihRegistry.disableSuccess', { defaultValue: 'Disabled in IntegrationHub' }),
          description: `${asset.name || asset.assetId} has been ${nextEnabled ? 'activated' : 'deactivated'}.`,
        });
        refetch();
      } else {
        toast({
          title: tr('ppl.ihRegistry.toggleFailed', { defaultValue: 'Status update failed' }),
          description: res?.statusMessage || 'Unknown error',
          variant: 'destructive',
        });
      }
    } catch (err) {
      toast({
        title: tr('ppl.ihRegistry.toggleFailed', { defaultValue: 'Status update failed' }),
        description: String(err?.message ?? err),
        variant: 'destructive',
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleReinstall = async (asset) => {
    const entry = rawAssetMap[asset.assetId];
    if (!entry) {
      toast({ title: 'Asset not found', variant: 'destructive' });
      return;
    }
    const { raw, assetType } = entry;
    setReinstallingId(asset.assetId);

    // Try to fetch manifest from object store (optional — falls back gracefully)
    let manifest = null;
    const contributionId = raw.contribution_id;
    if (contributionId) {
      const folder = ASSET_TYPE_TO_FOLDER[assetType] || 'agent';
      try {
        const res = await fetchManifest({
          variables: {
            filePath: `contribution/${folder}/${contributionId}/manifest/manifest.json`,
            fileName: 'manifest.json',
          },
        });
        const payload = res?.data?.fetchDataHubFileContent;
        if (Number(payload?.statusCode) === 200 && payload?.data) {
          const parsed = typeof payload.data === 'string' ? JSON.parse(payload.data) : payload.data;
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) manifest = parsed;
        }
      } catch (e) {
        console.warn('[IHRegistryTable] manifest fetch failed; continuing without it.', e);
      }
    }

    const ihPayload = buildIHPayload(raw, assetType);
    if (manifest) {
      if (Array.isArray(manifest.usecases))   ihPayload.usecases    = manifest.usecases;
      if (manifest.input_output && typeof manifest.input_output === 'object') ihPayload.input_output = manifest.input_output;
    }

    try {
      const result = await installToIH({
        variables: { assets: [{ assetId: asset.assetId, type: assetType, ihPayload }] },
      });
      const res = result?.data?.installAgentToIH;
      if (res?.statusCode === 200 || res?.statusCode === 207) {
        toast({
          title: tr('ppl.ihRegistry.reinstallSuccess', { defaultValue: 'Updated successfully' }),
          description: `${asset.name || asset.assetId} has been updated to version ${asset.currentVersion}.`,
        });
        refetch();
      } else {
        toast({
          title: tr('ppl.ihRegistry.reinstallFailed', { defaultValue: 'Update failed' }),
          description: res?.statusMessage || 'Unknown error',
          variant: 'destructive',
        });
      }
    } catch (err) {
      toast({
        title: tr('ppl.ihRegistry.reinstallFailed', { defaultValue: 'Reinstall failed' }),
        description: String(err?.message ?? err),
        variant: 'destructive',
      });
    } finally {
      setReinstallingId(null);
    }
  };

  const handleRemove = async (asset) => {
    setRemovingId(asset.assetId);
    try {
      const result = await uninstall({
        variables: {
          assetId:       asset.assetId,
          assetType:     asset.assetType,
          uninstalledBy: user,
        },
      });
      const res = result?.data?.uninstallAgentFromIH;
      if (res?.statusCode === 200) {
        toast({
          title: tr('ppl.ihRegistry.removeSuccess', { defaultValue: 'Removed from IntegrationHub' }),
          description: `${asset.name || asset.assetId} has been removed successfully.`,
        });
        refetch();
      } else {
        toast({
          title: tr('ppl.ihRegistry.removeFailed', { defaultValue: 'Removal failed' }),
          description: res?.statusMessage ?? 'Unknown error',
          variant: 'destructive',
        });
      }
    } catch (err) {
      toast({
        title: tr('ppl.ihRegistry.removeFailed', { defaultValue: 'Removal failed' }),
        description: String(err?.message ?? err),
        variant: 'destructive',
      });
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header row */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            {tr('ppl.ihRegistry.title', { defaultValue: 'IntegrationHub Registry' })}
          </h2>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={loading} className="dark:text-foreground dark:border-border">
          <RefreshCw className={`h-4 w-4 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          {tr('common.refresh', { defaultValue: 'Refresh' })}
        </Button>
      </div>

      {/* Asset type filter */}
      <div className="flex items-center gap-2">
        {ASSET_TYPE_FILTERS.map((f) => (
          <Button
            key={f.value}
            variant={selectedType === f.value ? 'default' : 'outline'}
            size="sm"
            className={`gap-1.5 ${selectedType !== f.value ? 'dark:text-foreground dark:border-border' : ''}`}
            onClick={() => { setSelectedType(f.value); setCurrentPage(1); }}
          >
            {f.value !== 'All' && assetTypeIcon(f.value)}
            {tr(f.labelKey, { defaultValue: f.defaultLabel })}
          </Button>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-lg border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead className="w-[220px]">
                {tr('common.asset', { defaultValue: 'Asset' })}
              </TableHead>
              <TableHead className="w-[90px]">
                {tr('common.type', { defaultValue: 'Type' })}
              </TableHead>
              <TableHead>
                {tr('ppl.ihRegistry.installedBy', { defaultValue: 'Installed By' })}
              </TableHead>
              <TableHead>
                {tr('ppl.ihRegistry.installedAt', { defaultValue: 'Installed At' })}
              </TableHead>
              <TableHead className="w-[100px]">
                {tr('ppl.ihRegistry.ihStatus', { defaultValue: 'IH Status' })}
              </TableHead>
              <TableHead className="w-[130px]">
                {tr('ppl.ihRegistry.version', { defaultValue: 'Version' })}
              </TableHead>
              <TableHead className="w-[80px] text-center">
                {tr('common.actions', { defaultValue: 'Actions' })}
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {loading && (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-muted-foreground text-sm">
                  <RefreshCw className="h-4 w-4 animate-spin inline mr-2" />
                  {tr('common.loading', { defaultValue: 'Loading…' })}
                </TableCell>
              </TableRow>
            )}

            {!loading && ihRegistryError && (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10">
                  <Globe className="h-8 w-8 mx-auto mb-2 text-destructive/40" />
                  <p className="text-sm text-destructive font-medium mb-1">
                    {tr('ppl.ihRegistry.fetchError', { defaultValue: 'Failed to load IH registry data.' })}
                  </p>
                  <p className="text-xs text-muted-foreground">{String(ihRegistryError.message || '')}</p>
                  <button
                    type="button"
                    onClick={refetch}
                    className="mt-3 text-xs text-primary underline"
                  >
                    {tr('common.retry', { defaultValue: 'Retry' })}
                  </button>
                </TableCell>
              </TableRow>
            )}

            {!loading && !ihRegistryError && assets.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10">
                  <Globe className="h-8 w-8 mx-auto mb-2 text-muted-foreground/40" />
                  <p className="text-sm text-muted-foreground">
                    {tr('ppl.ihRegistry.empty', {
                      defaultValue: 'No assets are registered in IntegrationHub yet.',
                    })}
                  </p>
                </TableCell>
              </TableRow>
            )}

            {!loading && pagedAssets.map((asset) => {
              const isRemoving = removingId === asset.assetId;
              return (
                <TableRow key={asset.assetId}>
                  {/* Asset name */}
                  <TableCell>
                    <div className="font-medium text-sm leading-snug text-foreground">{asset.name || '\u2014'}</div>
                  </TableCell>

                  {/* Type badge */}
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={`flex items-center gap-1 w-fit text-[11px] font-medium ${assetTypeBadgeClass(asset.assetType)}`}
                    >
                      {assetTypeIcon(asset.assetType)}
                      {asset.assetType}
                    </Badge>
                  </TableCell>

                  {/* Installed by */}
                  <TableCell className="text-sm text-muted-foreground">
                    {asset.ihInstalledBy || '—'}
                  </TableCell>

                  {/* Installed at */}
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDate(asset.ihInstalledAt)}
                  </TableCell>

                  {/* Active status */}
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      {asset.uninstalledAt ? (
                        <span className="flex items-center gap-1 text-destructive text-xs font-medium">
                          <Trash2 className="h-3.5 w-3.5" />
                          {tr('common.deleted', { defaultValue: 'Deleted' })}
                        </span>
                      ) : asset.isIhActive ? (
                        <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {tr('common.active', { defaultValue: 'Active' })}
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-muted-foreground text-xs font-medium">
                          <XCircle className="h-3.5 w-3.5" />
                          {tr('common.inactive', { defaultValue: 'Inactive' })}
                        </span>
                      )}

                    </div>
                  </TableCell>

                  {/* Installed version */}
                  <TableCell>
                    {asset.ihInstalledVersion ? (
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-mono text-foreground">{asset.ihInstalledVersion}</span>
                        {!asset.uninstalledAt && asset.isIhActive && asset.currentVersion && asset.currentVersion !== asset.ihInstalledVersion && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium rounded-md border bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-700 pointer-events-none select-none whitespace-nowrap"
                            style={{ cursor: 'default' }}
                          >
                            <UploadCloud className="h-3 w-3" />
                            {`Update to ${asset.currentVersion}`}
                          </span>
                          /* Clickable update button — kept for future reference
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={reinstallingId === asset.assetId}
                            onClick={() => setPendingReinstall(asset)}
                            className="h-6 px-2 text-[10px] gap-1 bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-700 dark:hover:bg-amber-900"
                          >
                            {reinstallingId === asset.assetId
                              ? <RefreshCw className="h-3 w-3 animate-spin" />
                              : <UploadCloud className="h-3 w-3" />
                            }
                            {reinstallingId === asset.assetId ? 'Updating…' : `Update to ${asset.currentVersion}`}
                          </Button>
                          */
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>

                  {/* Actions */}
                  <TableCell className="text-center">
                    <TooltipProvider delayDuration={300}>
                      <div className="flex items-center justify-center gap-1">
                        {asset.uninstalledAt ? (
                          /* Deleted asset — show report icon only */
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setReportAsset(asset)}
                                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                              >
                                <FileText className="h-3.5 w-3.5" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent side="top">Deletion Report</TooltipContent>
                          </Tooltip>
                        ) : (
                          <>
                            {/* Enable / Disable */}
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  disabled={togglingId === asset.assetId}
                                  onClick={() => setPendingToggle(asset)}
                                  className={`h-7 w-7 ${
                                    asset.isIhActive
                                      ? 'text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950'
                                      : 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950'
                                  }`}
                                >
                                  {togglingId === asset.assetId
                                    ? <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                                    : asset.isIhActive
                                      ? <ToggleRight className="h-5 w-5" />
                                      : <ToggleLeft className="h-5 w-5" />
                                  }
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent side="top">
                                {asset.isIhActive ? 'Deactivate' : 'Activate'}
                              </TooltipContent>
                            </Tooltip>

                            {/* Delete */}
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  disabled={isRemoving}
                                  onClick={() => setPendingDelete(asset)}
                                  className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                                >
                                  {isRemoving
                                    ? <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                                    : <Trash2 className="h-3.5 w-3.5" />
                                  }
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent side="top">Delete</TooltipContent>
                            </Tooltip>
                          </>
                        )}
                      </div>
                    </TooltipProvider>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {!loading && assets.length > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            {tr('ppl.ihRegistry.totalCount', {
              defaultValue: '{{count}} asset(s) registered',
              count: assets.filter((a) => !a.uninstalledAt).length,
            })}
          </p>
          {totalPages > 1 && (
            <Pagination className="w-auto mx-0 justify-end">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    aria-disabled={currentPage === 1}
                    className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>
                {pageNumbers.map((n, i) =>
                  n === null ? (
                    <PaginationItem key={`ellipsis-${i}`}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  ) : (
                    <PaginationItem key={n}>
                      <PaginationLink
                        isActive={n === currentPage}
                        onClick={() => setCurrentPage(n)}
                        className="cursor-pointer"
                      >
                        {n}
                      </PaginationLink>
                    </PaginationItem>
                  )
                )}
                <PaginationItem>
                  <PaginationNext
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    aria-disabled={currentPage === totalPages}
                    className={currentPage === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </div>
      )}

      {/* Delete confirmation dialog */}
      <Dialog open={pendingDelete !== null} onOpenChange={(open) => { if (!open) setPendingDelete(null); }}>
        <DialogContent
          className={`max-w-md rounded-[16px] ${dark ? 'border-[hsl(183_26%_18%)] text-[hsl(0_0%_96%)]' : 'border-slate-200 text-slate-900'}`}
          style={{ backgroundColor: dark ? 'hsl(183, 32%, 10%)' : '#ffffff' }}
        >
          <DialogHeader>
            <DialogTitle className="text-[16px] font-semibold">
              Remove from IntegrationHub
            </DialogTitle>
            <DialogDescription className={`text-[13px] mt-1 leading-relaxed ${dark ? 'text-[hsl(174_12%_62%)]' : 'text-slate-500'}`}>
              You're deleting{' '}
              <span className="font-semibold">{pendingDelete?.name || pendingDelete?.assetId || 'this asset'}</span>
              {pendingDelete?.assetType && <span> ({pendingDelete.assetType})</span>}{' '}from IntegrationHub.
              It will be marked as <span className="font-semibold text-destructive">Deleted</span> and removed from all active integrations.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => setPendingDelete(null)}
              className={`inline-flex h-9 items-center justify-center rounded-[8px] border px-5 text-[12px] font-medium transition-colors ${
                dark ? 'border-[hsl(183_26%_24%)] text-[hsl(174_12%_62%)] hover:bg-[hsl(183_30%_16%)]' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => { const asset = pendingDelete; setPendingDelete(null); handleRemove(asset); }}
              className="inline-flex h-9 items-center justify-center rounded-[8px] bg-[#53c0c8] px-5 text-[12px] font-medium text-white transition-colors hover:bg-[#40aeb6]"
            >
              Proceed
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deletion report dialog */}
      <Dialog open={reportAsset !== null} onOpenChange={(open) => { if (!open) setReportAsset(null); }}>
        <DialogContent
          className={`max-w-md rounded-[16px] ${dark ? 'border-[hsl(183_26%_18%)] text-[hsl(0_0%_96%)]' : 'border-slate-200 text-slate-900'}`}
          style={{ backgroundColor: dark ? 'hsl(183, 32%, 10%)' : '#ffffff' }}
        >
          <DialogHeader>
            <DialogTitle className="text-[16px] font-semibold flex items-center gap-2">
              <FileText className="h-4 w-4 text-destructive" />
              Deletion Report
            </DialogTitle>
            <DialogDescription className={`text-[13px] mt-1 ${dark ? 'text-[hsl(174_12%_62%)]' : 'text-slate-500'}`}>
              Details about when and by whom this asset was deleted from IntegrationHub.
            </DialogDescription>
          </DialogHeader>
          <div className={`mt-2 space-y-3 rounded-lg border p-4 text-sm ${
            dark ? 'border-[hsl(183_26%_22%)] bg-[hsl(183_32%_8%)]' : 'border-slate-100 bg-slate-50'
          }`}>
            <div className="flex justify-between">
              <span className={`font-medium ${dark ? 'text-[hsl(174_12%_62%)]' : 'text-slate-500'}`}>Asset</span>
              <span className="font-semibold">{reportAsset?.name || reportAsset?.assetId || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className={`font-medium ${dark ? 'text-[hsl(174_12%_62%)]' : 'text-slate-500'}`}>Type</span>
              <span>{reportAsset?.assetType || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className={`font-medium ${dark ? 'text-[hsl(174_12%_62%)]' : 'text-slate-500'}`}>Deleted By</span>
              <span>{reportAsset?.uninstalledBy || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className={`font-medium ${dark ? 'text-[hsl(174_12%_62%)]' : 'text-slate-500'}`}>Deleted At</span>
              <span>{reportAsset?.uninstalledAt ? formatDate(reportAsset.uninstalledAt) : '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className={`font-medium ${dark ? 'text-[hsl(174_12%_62%)]' : 'text-slate-500'}`}>Installed By</span>
              <span>{reportAsset?.ihInstalledBy || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className={`font-medium ${dark ? 'text-[hsl(174_12%_62%)]' : 'text-slate-500'}`}>Installed At</span>
              <span>{reportAsset?.ihInstalledAt ? formatDate(reportAsset.ihInstalledAt) : '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className={`font-medium ${dark ? 'text-[hsl(174_12%_62%)]' : 'text-slate-500'}`}>Version</span>
              <span className="font-mono">{reportAsset?.ihInstalledVersion || '—'}</span>
            </div>
          </div>
          <DialogFooter className="mt-4">
            <button
              type="button"
              onClick={() => setReportAsset(null)}
              className="inline-flex h-9 items-center justify-center rounded-[8px] bg-[#53c0c8] px-5 text-[12px] font-medium text-white transition-colors hover:bg-[#40aeb6]"
            >
              Close
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={pendingToggle !== null} onOpenChange={(open) => { if (!open) setPendingToggle(null); }}>
        <DialogContent
          className={`max-w-md rounded-[16px] ${dark ? 'border-[hsl(183_26%_18%)] text-[hsl(0_0%_96%)]' : 'border-slate-200 text-slate-900'}`}
          style={{ backgroundColor: dark ? 'hsl(183, 32%, 10%)' : '#ffffff' }}
        >
          <DialogHeader>
            <DialogTitle className="text-[16px] font-semibold">
              {pendingToggle?.isIhActive ? 'Deactivate in IntegrationHub' : 'Activate in IntegrationHub'}
            </DialogTitle>
            <DialogDescription className={`text-[13px] mt-1 leading-relaxed ${dark ? 'text-[hsl(174_12%_62%)]' : 'text-slate-500'}`}>
              {pendingToggle?.isIhActive
                ? <>You're deactivating <span className="font-semibold">{pendingToggle?.name || pendingToggle?.assetId || 'this asset'}</span>{pendingToggle?.assetType && <span> ({pendingToggle.assetType})</span>} in IntegrationHub. It will no longer be available until reactivated.</>
                : <>You're activating <span className="font-semibold">{pendingToggle?.name || pendingToggle?.assetId || 'this asset'}</span>{pendingToggle?.assetType && <span> ({pendingToggle.assetType})</span>} in IntegrationHub. It will become available across your integrations.</>
              }
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => setPendingToggle(null)}
              className={`inline-flex h-9 items-center justify-center rounded-[8px] border px-5 text-[12px] font-medium transition-colors ${
                dark ? 'border-[hsl(183_26%_24%)] text-[hsl(174_12%_62%)] hover:bg-[hsl(183_30%_16%)]' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => { const asset = pendingToggle; setPendingToggle(null); handleToggleStatus(asset); }}
              className="inline-flex h-9 items-center justify-center rounded-[8px] bg-[#53c0c8] px-5 text-[12px] font-medium text-white transition-colors hover:bg-[#40aeb6]"
            >
              Proceed
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reinstall (update version) confirmation dialog */}
      <Dialog open={pendingReinstall !== null} onOpenChange={(open) => { if (!open) setPendingReinstall(null); }}>
        <DialogContent
          className={`max-w-md rounded-[16px] ${dark ? 'border-[hsl(183_26%_18%)] text-[hsl(0_0%_96%)]' : 'border-slate-200 text-slate-900'}`}
          style={{ backgroundColor: dark ? 'hsl(183, 32%, 10%)' : '#ffffff' }}
        >
          <DialogHeader>
            <DialogTitle className="text-[16px] font-semibold">
              Update in IntegrationHub
            </DialogTitle>
            <DialogDescription className={`text-[13px] mt-1 leading-relaxed ${dark ? 'text-[hsl(174_12%_62%)]' : 'text-slate-500'}`}>
              You're updating{' '}
              <span className="font-semibold">{pendingReinstall?.name || pendingReinstall?.assetId || 'this asset'}</span>
              {pendingReinstall?.assetType && <span> ({pendingReinstall.assetType})</span>}{' '}
              from version <span className="font-mono font-semibold">{pendingReinstall?.ihInstalledVersion}</span> to <span className="font-mono font-semibold">{pendingReinstall?.currentVersion}</span> in IntegrationHub.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => setPendingReinstall(null)}
              className={`inline-flex h-9 items-center justify-center rounded-[8px] border px-5 text-[12px] font-medium transition-colors ${
                dark ? 'border-[hsl(183_26%_24%)] text-[hsl(174_12%_62%)] hover:bg-[hsl(183_30%_16%)]' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => { const asset = pendingReinstall; setPendingReinstall(null); handleReinstall(asset); }}
              className="inline-flex h-9 items-center justify-center rounded-[8px] bg-[#53c0c8] px-5 text-[12px] font-medium text-white transition-colors hover:bg-[#40aeb6]"
            >
              Proceed
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
