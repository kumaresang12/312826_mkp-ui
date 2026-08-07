import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery } from "@apollo/client/react";
import { useSelector } from 'react-redux';
import { useLocation, useNavigate } from "react-router-dom";
import { Building2, CheckCircle2, XCircle, Clock, Filter, Download, Search, RefreshCw, CircleCheck, Loader2 } from 'lucide-react';
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { fetchAssetTypesQuery, fetchContributionByDepartment, fetchContributionCount, fetchContributions, fetchContributionSkill, fetchDepartmentsQuery, fetchMcpContributions, FETCH_DATA_PRODUCT_CONTRIBUTIONS, fetchPluginContributions } from "@/helpers/GraphQL/Queries";
import { reviewContribution, reviewSkillContribution, reviewPluginContribution } from "@/helpers/GraphQL/Mutations";
import { DepartmentSummaryCard } from './DepartmentSummaryCard';
import { ContributionStatusTable } from './ContributionStatusTable';

const statusOptions = [
  { value: '_all', labelKey: 'ppl.registerActivate.dashboard.filters.status.all', defaultLabel: 'All Statuses' },
  { value: 'submitted', labelKey: 'ppl.registerActivate.dashboard.status.submitted', defaultLabel: 'Submitted' },
  { value: 'validating', labelKey: 'ppl.registerActivate.dashboard.status.validating', defaultLabel: 'Validating' },
  { value: 'in_review', labelKey: 'ppl.registerActivate.dashboard.status.in_review', defaultLabel: 'In Review' },
  { value: 'validated', labelKey: 'ppl.registerActivate.dashboard.status.validated', defaultLabel: 'Validated' },
  { value: 'packaged', labelKey: 'ppl.registerActivate.dashboard.status.packaged', defaultLabel: 'Packaged' },
  { value: 'draft', labelKey: 'ppl.registerActivate.dashboard.status.draft', defaultLabel: 'Draft' },
  { value: 'needs_changes', labelKey: 'ppl.registerActivate.dashboard.status.needs_changes', defaultLabel: 'Needs Changes' },
  { value: 'approved', labelKey: 'ppl.registerActivate.dashboard.status.approved', defaultLabel: 'Approved' },
  { value: 'failed', labelKey: 'ppl.registerActivate.dashboard.status.failed', defaultLabel: 'Failed' },
  { value: 'rejected', labelKey: 'ppl.registerActivate.dashboard.status.rejected', defaultLabel: 'Rejected' },
];

const failureTypeOptions = [
  { value: '_all', labelKey: 'ppl.registerActivate.dashboard.filters.failure.all', defaultLabel: 'All Failure Types' },
  { value: 'a2a_non_compliance', labelKey: 'ppl.registerActivate.dashboard.failureTypes.a2a_non_compliance', defaultLabel: 'A2A Non-Compliance' },
  { value: 'mcp_non_compliance', labelKey: 'ppl.registerActivate.dashboard.failureTypes.mcp_non_compliance', defaultLabel: 'MCP Non-Compliance' },
  { value: 'security_vulnerability', labelKey: 'ppl.registerActivate.dashboard.failureTypes.security_vulnerability', defaultLabel: 'Security Vulnerability' },
  { value: 'responsible_ai_violation', labelKey: 'ppl.registerActivate.dashboard.failureTypes.responsible_ai_violation', defaultLabel: 'Responsible AI Violation' },
  { value: 'build_failure', labelKey: 'ppl.registerActivate.dashboard.failureTypes.build_failure', defaultLabel: 'Build Failure' },
  { value: 'deployment_failure', labelKey: 'ppl.registerActivate.dashboard.failureTypes.deployment_failure', defaultLabel: 'Deployment Failure' },
];
export function ContributionDashboard({ user = "", baseRoute = "/reinv-engineering" }) {
  const { t: tr, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const queryAssetType = new URLSearchParams(location.search).get("assetType");
  const [selectedDept, setSelectedDept] = useState('_all');
  const [selectedStatus, setSelectedStatus] = useState('_all');
  const [selectedFailure, setSelectedFailure] = useState('_all');
  const [selectedAssetType, setSelectedAssetType] = useState(() => {
    const normalized = String(queryAssetType || "agent").trim().toLowerCase();
    if (normalized === "mcp" || normalized === "skill" || normalized === "dataproduct" || normalized === "plugin") return normalized;
    return "agent";
  });
  const [search, setSearch] = useState('');
  const { groups = [] } = useSelector((state) => state.UserReducer);
  const selectedLanguage = useSelector((state) => state?.commonReducer?.currentLang);
  const usergroups = groups;
  const { toast } = useToast();
  const [runReviewContribution, { loading: reviewFromDashboardLoading }] = useMutation(reviewContribution);
  const [runReviewSkillContribution, { loading: reviewSkillFromDashboardLoading }] = useMutation(reviewSkillContribution);
  const [runReviewPluginContribution, { loading: reviewPluginFromDashboardLoading }] = useMutation(reviewPluginContribution);
  const { data: countResponse, error: countError, loading: countLoading } = useQuery(fetchContributionCount, { fetchPolicy: "no-cache" });
  const { data: departmentResponse, error: departmentError, loading: departmentLoading, refetch: refetchByDepartment } = useQuery(fetchContributionByDepartment, {
    fetchPolicy: "no-cache",
    variables: { lang: selectedLanguage },
  });
  const { data: departmentsResponse } = useQuery(fetchDepartmentsQuery, {
    fetchPolicy: "no-cache",
    variables: { lang: selectedLanguage },
  });
  const { data: assetTypesResponse } = useQuery(fetchAssetTypesQuery, {
    fetchPolicy: "no-cache",
    variables: { lang: selectedLanguage },
  });
  const activeAssetTypeOptions = useMemo(() => {
    const rows = assetTypesResponse?.fetchAssetTypes?.data;
    const list = Array.isArray(rows) ? rows : (rows && typeof rows === "object" ? Object.values(rows) : []);
    return list
      .filter((assetType) => assetType?.isEnabled === true)
      .map((assetType) => {
        const raw = String(assetType?.assetTypeName || "").trim();
        const displayName = String(assetType?.display_name || assetType?.displayName || raw).trim();
        const normalized = raw.toLowerCase();
        const value =
          normalized === "agents" ? "agent"
            : normalized === "mcps" ? "mcp"
              : normalized === "skills" ? "skill"
                : normalized === "dataproducts" || normalized === "data product" || normalized === "data products" ? "dataproduct"
                  : normalized;
        const label = displayName || raw;
        return { value, label };
      })
      .filter((option) => option.value && option.label);
  }, [assetTypesResponse]);
  const {
    data: agentContributionsResponse,
    error: agentContributionsError,
    loading: agentContributionsLoading,
    refetch: refetchAgentContributions,
  } = useQuery(fetchContributions, {
    variables: {
      agentName: search || null,
      departments: selectedDept !== "_all" ? [selectedDept] : null,
      statuses: selectedStatus !== "_all" ? [selectedStatus] : null,
      failureTypes: selectedFailure !== "_all" ? [selectedFailure] : null,
      lang:selectedLanguage
    },
    fetchPolicy: "no-cache",
    skip: selectedAssetType !== "agent",
  });
  const {
    data: mcpContributionsResponse,
    error: mcpContributionsError,
    loading: mcpContributionsLoading,
    refetch: refetchMcpContributions,
  } = useQuery(fetchMcpContributions, {
    variables: {
      mcpName: search || null,
      departments: selectedDept !== "_all" ? [selectedDept] : null,
      statuses: selectedStatus !== "_all" ? [selectedStatus] : null,
      lang:selectedLanguage
    },
    fetchPolicy: "no-cache",
    skip: selectedAssetType !== "mcp",
  });
  const {
    data: skillContributionsResponse,
    error: skillContributionsError,
    loading: skillContributionsLoading,
    refetch: refetchSkillContributions,
  } = useQuery(fetchContributionSkill, {
    variables: {
      skillName: search || null,
      departments: selectedDept !== "_all" ? [selectedDept] : null,
      statuses: selectedStatus !== "_all" ? [selectedStatus] : null,
    },
    fetchPolicy: "no-cache",
    skip: selectedAssetType !== "skill",
  });
  const {
    data: pluginContributionsResponse,
    error: pluginContributionsError,
    loading: pluginContributionsLoading,
    refetch: refetchPluginContributions,
  } = useQuery(fetchPluginContributions, {
    variables: {
      pluginName: search || null,
      departments: selectedDept !== "_all" ? [selectedDept] : null,
      statuses: selectedStatus !== "_all" ? [selectedStatus] : null,
    },
    fetchPolicy: "no-cache",
    skip: selectedAssetType !== "plugin",
  });
  const {
    data: dataProductContributionsResponse,
    error: dataProductContributionsError,
    loading: dataProductContributionsLoading,
    refetch: refetchDataProductContributions,
  } = useQuery(FETCH_DATA_PRODUCT_CONTRIBUTIONS, {
    fetchPolicy: "no-cache",
    skip: selectedAssetType !== "dataproduct",
  });
  const departmentRows = departmentResponse?.fetchContributionByDepartment?.data || [];
  const contributionRows = selectedAssetType === "mcp"
    ? (mcpContributionsResponse?.fetchMcpContributions?.data || [])
    : selectedAssetType === "skill"
      ? (skillContributionsResponse?.fetchContributionSkill?.data || [])
      : selectedAssetType === "plugin"
        ? (pluginContributionsResponse?.fetchPluginContributions?.data || [])
      : selectedAssetType === "dataproduct"
        ? (Array.isArray(dataProductContributionsResponse?.fetchDataProductContribution?.data)
          ? dataProductContributionsResponse?.fetchDataProductContribution?.data
          : [])
        : selectedAssetType === "agent"
          ? (agentContributionsResponse?.fetchContributions?.data || [])
          : [];
  const shownContributionApiFailureToastsRef = useRef(new Set());
  const toastContributionApiFailure = (operation, fallbackTitle, fallbackMessage, statusMessage = "", errorMessage = "") => {
    const resolvedMessage = String(statusMessage || "").trim() || String(errorMessage || "").trim() || fallbackMessage;
    const key = `${operation}::${resolvedMessage}`;
    if (shownContributionApiFailureToastsRef.current.has(key)) return;
    shownContributionApiFailureToastsRef.current.add(key);
    toast({
      title: fallbackTitle,
      description: resolvedMessage,
      variant: "destructive",
    });
  };
  const contributionsLoading = selectedAssetType === "mcp"
    ? mcpContributionsLoading
    : selectedAssetType === "skill"
      ? skillContributionsLoading
      : selectedAssetType === "plugin"
        ? pluginContributionsLoading
      : selectedAssetType === "dataproduct"
        ? dataProductContributionsLoading
        : agentContributionsLoading;
  useEffect(() => {
    const normalized = String(new URLSearchParams(location.search).get("assetType") || "agent").trim().toLowerCase();
    const nextAssetType = normalized === "mcp"
      ? "mcp"
      : normalized === "skill"
        ? "skill"
        : normalized === "dataproduct"
          ? "dataproduct"
          : normalized === "plugin"
            ? "plugin"
            : "agent";
    setSelectedAssetType(nextAssetType);
    if (nextAssetType === "mcp" || nextAssetType === "skill" || nextAssetType === "dataproduct" || nextAssetType === "plugin") {
      setSelectedFailure("_all");
    }
  }, [location.search]);
  useEffect(() => {
    if (!activeAssetTypeOptions.length) return;
    const availableValues = new Set(activeAssetTypeOptions.map((option) => option.value));
    if (!availableValues.has(selectedAssetType)) {
      setSelectedAssetType(activeAssetTypeOptions[0].value);
      setSelectedFailure("_all");
    }
  }, [activeAssetTypeOptions, selectedAssetType]);
  useEffect(() => {
    const payload = countResponse?.fetchContributionCount;
    if (Number(payload?.statusCode) === 200) return;
    if (payload) {
      toastContributionApiFailure(
        "fetchContributionCount",
        tr("Unable to load data"),
        tr("ppl.registerActivate.dashboard.errors.countFetchFailed", { defaultValue: "Unable to load contribution counts." }),
        payload?.statusMessage
      );
    } else if (countError) {
      toastContributionApiFailure(
        "fetchContributionCount",
        tr("Unable to load data"),
        tr("ppl.registerActivate.dashboard.errors.countFetchFailed", { defaultValue: "Unable to load contribution counts." }),
        "",
        countError?.message
      );
    }
  }, [countResponse, countError]);
  useEffect(() => {
    const payload = departmentResponse?.fetchContributionByDepartment;
    if (Number(payload?.statusCode) === 200) return;
    if (payload) {
      toastContributionApiFailure(
        "fetchContributionByDepartment",
        tr("Unable to load data"),
        tr("ppl.registerActivate.dashboard.errors.departmentFetchFailed", { defaultValue: "Unable to load department overview." }),
        payload?.statusMessage
      );
    } else if (departmentError) {
      toastContributionApiFailure(
        "fetchContributionByDepartment",
        tr("Unable to load data"),
        tr("ppl.registerActivate.dashboard.errors.departmentFetchFailed", { defaultValue: "Unable to load department overview." }),
        "",
        departmentError?.message
      );
    }
  }, [departmentResponse, departmentError]);
  useEffect(() => {
    const payload = agentContributionsResponse?.fetchContributions;
    if (Number(payload?.statusCode) === 200) return;
    if (payload) {
      toastContributionApiFailure(
        "fetchContributions",
        tr("Unable to load data"),
        tr("ppl.registerActivate.dashboard.errors.contributionsFetchFailed", { defaultValue: "Unable to load contributions." }),
        payload?.statusMessage
      );
    } else if (agentContributionsError && selectedAssetType === "agent") {
      toastContributionApiFailure(
        "fetchContributions",
        tr("Unable to load data"),
        tr("ppl.registerActivate.dashboard.errors.contributionsFetchFailed", { defaultValue: "Unable to load contributions." }),
        "",
        agentContributionsError?.message
      );
    }
  }, [agentContributionsResponse, agentContributionsError, selectedAssetType]);
  useEffect(() => {
    const payload = mcpContributionsResponse?.fetchMcpContributions;
    if (Number(payload?.statusCode) === 200) return;
    if (payload) {
      toastContributionApiFailure(
        "fetchMcpContributions",
        tr("Unable to load data"),
        tr("ppl.registerActivate.dashboard.errors.mcpContributionsFetchFailed", { defaultValue: "Unable to load MCP contributions." }),
        payload?.statusMessage
      );
    } else if (mcpContributionsError && selectedAssetType === "mcp") {
      toastContributionApiFailure(
        "fetchMcpContributions",
        tr("Unable to load data"),
        tr("ppl.registerActivate.dashboard.errors.mcpContributionsFetchFailed", { defaultValue: "Unable to load MCP contributions." }),
        "",
        mcpContributionsError?.message
      );
    }
  }, [mcpContributionsResponse, mcpContributionsError, selectedAssetType]);
  useEffect(() => {
    const payload = skillContributionsResponse?.fetchContributionSkill;
    if (Number(payload?.statusCode) === 200) return;
    if (payload) {
      toastContributionApiFailure(
        "fetchContributionSkill",
        tr("Unable to load data"),
        tr("ppl.registerActivate.dashboard.errors.skillContributionsFetchFailed", { defaultValue: "Unable to load Skill contributions." }),
        payload?.statusMessage
      );
    } else if (skillContributionsError && selectedAssetType === "skill") {
      toastContributionApiFailure(
        "fetchContributionSkill",
        tr("Unable to load data"),
        tr("ppl.registerActivate.dashboard.errors.skillContributionsFetchFailed", { defaultValue: "Unable to load Skill contributions." }),
        "",
        skillContributionsError?.message
      );
    }
  }, [skillContributionsResponse, skillContributionsError, selectedAssetType]);
  useEffect(() => {
    const payload = pluginContributionsResponse?.fetchPluginContributions;
    if (Number(payload?.statusCode) === 200) return;
    if (payload) {
      toastContributionApiFailure(
        "fetchPluginContributions",
        tr("Unable to load data"),
        tr("ppl.registerActivate.dashboard.errors.pluginContributionsFetchFailed", { defaultValue: "Unable to load Plugin contributions." }),
        payload?.statusMessage
      );
    } else if (pluginContributionsError && selectedAssetType === "plugin") {
      toastContributionApiFailure(
        "fetchPluginContributions",
        tr("Unable to load data"),
        tr("ppl.registerActivate.dashboard.errors.pluginContributionsFetchFailed", { defaultValue: "Unable to load Plugin contributions." }),
        "",
        pluginContributionsError?.message
      );
    }
  }, [pluginContributionsResponse, pluginContributionsError, selectedAssetType]);
  useEffect(() => {
    const payload = dataProductContributionsResponse?.fetchDataProductContribution;
    if (Number(payload?.statusCode) === 200) return;
    if (payload) {
      toastContributionApiFailure(
        "fetchDataProductContribution",
        tr("Unable to load data"),
        tr("ppl.registerActivate.dashboard.errors.dataProductContributionsFetchFailed", { defaultValue: "Unable to load Data Product contributions." }),
        payload?.statusMessage
      );
    } else if (dataProductContributionsError && selectedAssetType === "dataproduct") {
      toastContributionApiFailure(
        "fetchDataProductContribution",
        tr("Unable to load data"),
        tr("ppl.registerActivate.dashboard.errors.dataProductContributionsFetchFailed", { defaultValue: "Unable to load Data Product contributions." }),
        "",
        dataProductContributionsError?.message
      );
    }
  }, [dataProductContributionsResponse, dataProductContributionsError, selectedAssetType]);
  const statusOptionsForAssetType = useMemo(() => {
    if (selectedAssetType === "mcp") {
      return statusOptions;
    }
    return statusOptions.filter((option) => option.value !== "draft");
  }, [selectedAssetType]);
  useEffect(() => {
    const allowedValues = new Set(statusOptionsForAssetType.map((option) => option.value));
    if (!allowedValues.has(selectedStatus)) {
      setSelectedStatus("_all");
    }
  }, [selectedStatus, statusOptionsForAssetType]);

  const stats = useMemo(() => {
    const countData = countResponse?.fetchContributionCount?.data || [];
    const byStatus = Object.fromEntries(countData.map((item) => [item.status, item.count]));
    return {
      total: countResponse?.fetchContributionCount?.totalCount || 0,
      approved: byStatus.approved || 0,
      inReview: byStatus.in_review || 0,
      validating: byStatus.validating || 0,
      failed: byStatus.failed || 0,
      validated: byStatus.validated || 0,
    };
  }, [countResponse]);

  const filtered = useMemo(() => {
    if (selectedAssetType === "mcp") {
      return contributionRows.map((row) => ({
        id: String(row.id || row.assetId || row.name || ""),
        contributionId: row.id || row.assetId || "",
        agentId: row.assetId || null,
        agentName: row.name,
        version: row.version,
        assetType: "mcp",
        contributionType: String(row.mcpType || "mcp").trim().toLowerCase(),
        status: row.contributionStatus,
        durationInStatus: row.duration || 0,
        owner: row.publisher || tr("common.unknown", { defaultValue: "Unknown" }),
        department: row.departmentName || tr("common.unknown", { defaultValue: "Unknown" }),
        data: [],
        branch: "",
        mergeRef: row.mergeRef,
        enabledUser: row.enabledUser,
        enabledForUser: row.enabledForUser,
      }));
    }
    if (selectedAssetType === "skill") {
      return contributionRows.map((row) => ({
        id: String(row.id || ""),
        contributionId: row.contributionId || row.id || "",
        agentId: row.id || null,
        agentName: row.name,
        version: row.version,
        assetType: "skill",
        contributionType: String(row.skillType || "source_code").trim().toLowerCase().includes("source") ? "source" : String(row.skillType || "").trim().toLowerCase(),
        status: (() => {
          const normalizedStatus = String(row?.contributionStatus || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
          const normalizedType = String(row?.skillType || "source_code").trim().toLowerCase().includes("source")
            ? "source"
            : String(row?.skillType || "").trim().toLowerCase();
          if (normalizedType === "source" && (normalizedStatus === "draft" || normalizedStatus === "saved")) {
            return "submitted";
          }
          return row.contributionStatus;
        })(),
        durationInStatus: row.duration || 0,
        owner: row.publisher || "Unknown",
        department: row.departmentName || "Unknown",
        data: [],
        branch: row.branch || "",
        repoUrl: row.repoUrl || row.repo_url || "",
        mergeRef: row.mergeRef,
        enabledUser: row.enabledUser,
        enabledForUser: row.enabledForUser,
      }));
    }
    if (selectedAssetType === "plugin") {
      return contributionRows.map((row) => {
        const rawPluginType = String(row.pluginType || "platform_specific").trim().toLowerCase();
        const normalizedPluginType = (() => {
          if (!rawPluginType) return "platform_specific";
          if (rawPluginType === "platformspecific" || rawPluginType === "platform_specific" || rawPluginType === "platform-specific") {
            return "platform_specific";
          }
          if (rawPluginType === "generic") return "generic";
          return rawPluginType.replace(/[\s-]+/g, "_");
        })();
        return {
          id: String(row.id || row.assetId || row.contributionId || row.name || ""),
          contributionId: row.contributionId || row.id || "",
          pluginId: row.id || row.assetId || null,
          agentId: row.id || row.assetId || null,
          agentName: row.name,
          version: row.version,
          contributionType: normalizedPluginType,
          status: row.contributionStatus,
          durationInStatus: row.duration || 0,
          owner: row.publisher || tr("common.unknown", { defaultValue: "Unknown" }),
          department: row.departmentName || tr("common.unknown", { defaultValue: "Unknown" }),
          data: [],
          branch: row.branch || "",
          repoUrl: row.repoUrl || row.repo_url || "",
          mergeRef: row.mergeRef,
          enabledUser: row.enabledUser,
          enabledForUser: row.enabledForUser,
          platform: row.platform || "",
        };
      });
    }
    if (selectedAssetType === "dataproduct") {
      return contributionRows
        .map((row, index) => {
          const contributionId = String(row?.contributionId ?? row?.id ?? "").trim();
          const parsedDataProductId = Number.parseInt(String(row?.dataProductId ?? row?.id ?? "").trim(), 10);
          const agentName = String(row?.name ?? "").trim() || tr("common.unknown", { defaultValue: "Unknown" });
          const department = String(row?.departmentName ?? "").trim() || "-";
          const owner = String(row?.publisher ?? "").trim() || "-";
          const status = String(row?.contributionStatus ?? "").trim() || "-";
          const normalizedType = String(row?.dataProductType || "dataproduct").trim().toLowerCase() || "dataproduct";
          return {
            id: contributionId || String(row?.id ?? row?.assetId ?? index),
            contributionId,
            agentId: row?.id ?? null,
            agentName,
            version: String(row?.version ?? "").trim() || "-",
            assetType: "dataproduct",
            contributionType: normalizedType,
            status,
            durationInStatus: String(row?.duration ?? "").trim() || "-",
            owner,
            department,
            data: [],
            branch: "",
            repoUrl: "",
            mergeRef: row?.mergeRef,
            enabledUser: row?.enabledUser,
            enabledForUser: row?.enabledForUser,
            assetId: String(row?.assetId ?? "").trim() || "-",
            description: String(row?.description ?? "").trim() || "",
            dataProductId: Number.isFinite(parsedDataProductId) ? parsedDataProductId : null,
          };
        })
        .filter((row) => {
          const matchesSearch = !search ||
            String(row?.agentName || "").toLowerCase().includes(search.toLowerCase()) ||
            String(row?.owner || "").toLowerCase().includes(search.toLowerCase()) ||
            String(row?.department || "").toLowerCase().includes(search.toLowerCase());
          const normalizedRowStatus = String(row?.status || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
          const normalizedSelectedStatus = String(selectedStatus || "").trim().toLowerCase();
          const matchesStatus = normalizedSelectedStatus === "_all" || normalizedRowStatus === normalizedSelectedStatus;
          const matchesDepartment = selectedDept === "_all" || String(row?.department || "") === String(selectedDept || "");
          return matchesSearch && matchesStatus && matchesDepartment;
        });
    }
    return contributionRows.map((row) => ({
      id: String(row.contributionId),
      contributionId: row.contributionId,
      agentId: row.agentId,
      agentName: row.name,
      version: row.version,
      assetType: "agent",
      contributionType: (row.agentType || "").toLowerCase().includes("source") ? "source" : (row.agentType || "").toLowerCase(),
      status: row.contributionStatus,
      durationInStatus: row.duration || 0,
      owner: row.createdBy || tr("common.unknown", { defaultValue: "Unknown" }),
      department: row.departmentName || tr("common.unknown", { defaultValue: "Unknown" }),
      data: row.data || [],
      branch: row.branch || "",
      repoUrl: row.repoUrl || row.repo_url || "",
      mergeRef: row.mergeRef,
      enabledUser: row.enabledUser,
      enabledForUser: row.enabledForUser,
      deployed: row.deployed,
      a2a_compliant: row.a2aCompliant ?? row.a2a_compliant,
      mcp_compliant: row.mcpCompliant ?? row.mcp_compliant,
      a2aCompliant: row.a2aCompliant ?? row.a2a_compliant,
      mcpCompliant: row.mcpCompliant ?? row.mcp_compliant,
      protocol: row.protocol || row.communicationProtocol || "",
    }));
  }, [contributionRows, search, selectedAssetType, selectedStatus, selectedDept, tr]);

  const departmentOptions = useMemo(() => {
    const fromGroups = Array.isArray(usergroups)
      ? usergroups
        .map((group) => String(group || "").replace(/^\/+/, "").trim())
        .filter(Boolean)
      : [];
    if (fromGroups.length > 0) {
      return [...new Set(fromGroups)].map((name) => ({ value: name, label: name }));
    }
    const fromDepartmentsApi = (departmentsResponse?.fetchDepartments?.data || [])
      .filter((department) => department?.isActive !== false)
      .map((department) => {
        const value = String(department?.departmentName || "").replace(/^\/+/, "").trim();
        const label = String(department?.display_name || department?.displayName || department?.departmentName || "").replace(/^\/+/, "").trim();
        return { value, label: label || value };
      })
      .filter((opt) => opt.value);
    const seen = new Set();
    return fromDepartmentsApi.filter((opt) => {
      if (seen.has(opt.value)) return false;
      seen.add(opt.value);
      return true;
    });
  }, [departmentsResponse, usergroups]);

  const departmentSummaries = useMemo(() => departmentRows.map((item) => {
    const statusMap = Object.fromEntries((item.statuses || []).map((s) => [s.status, s.count]));
    return {
      department: item.departmentName,
      total: item.totalCount || 0,
      approved: statusMap.approved || 0,
      inReview: statusMap.in_review || 0,
      failed: statusMap.failed || 0,
      validated: statusMap.validated || 0,
      trend: 'stable',
      trendPercentage: 0,
    };
  }), [departmentRows]);

  const action = (msg) => toast({ title: msg });
  const getSourceFlowRouteSegment = (assetType) => (assetType === "plugin" ? "platformspecific" : "sourcecode");
  const encodeContributionIdForUrl = (value) => {
    const raw = String(value || "");
    if (!raw) return "";
    try {
      return btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    } catch {
      return raw;
    }
  };
  const handlePackage = (contribution) => {
    const contributionIdRaw = String(contribution?.contributionId || "").trim();
    const agentIdRaw = String(contribution?.agentId || "").trim();
    const normalizedAssetType = String(selectedAssetType || "agent").trim().toLowerCase();
    const packageAssetType = normalizedAssetType === "skill" ? "skill" : normalizedAssetType === "plugin" ? "plugin" : "agent";
    const sourceFlowSegment = getSourceFlowRouteSegment(packageAssetType);
    if (!contributionIdRaw) {
      toast({
        title: tr("ppl.registerActivate.package.failedTitle", { defaultValue: "Package failed" }),
        description: tr("ppl.registerActivate.package.missingContributionDesc", {
          defaultValue: "Unable to identify contribution for packaging.",
        }),
        variant: "destructive",
      });
      return;
    }
    const packageRoutePayload = `${contributionIdRaw}::${agentIdRaw}`;
    const encodedContributionId = encodeContributionIdForUrl(packageRoutePayload);
    navigate(`${baseRoute}/register/asset/${packageAssetType}/catalog/${sourceFlowSegment}/package:${encodeURIComponent(encodedContributionId)}`);
  };
  const handleValidate = (contribution) => {
    const contributionIdRaw = String(contribution?.contributionId || "").trim();
    const contributionType = String(contribution?.contributionType || "").trim().toLowerCase();
    const normalizedSelectedAssetType = String(selectedAssetType || "agent").trim().toLowerCase();
    const normalizedAssetType =
      normalizedSelectedAssetType === "skill"
        ? "skill"
        : normalizedSelectedAssetType === "plugin"
          ? "plugin"
          : "agent";
    const sourceFlowSegment = getSourceFlowRouteSegment(normalizedAssetType);
    if (!contributionIdRaw) {
      toast({
        title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.validation.missingContributionDesc", {
          defaultValue: "Unable to identify contribution for validation.",
        }),
        variant: "destructive",
      });
      return;
    }
    const isPluginValidateType = normalizedAssetType === "plugin"
      ? (contributionType === "platform_specific" || contributionType === "platformspecific")
      : contributionType === "source";
    if (!isPluginValidateType) {
      toast({
        title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.validation.sourceOnlyDesc", {
          defaultValue: "Validate action is available only for source code contributions.",
        }),
        variant: "destructive",
      });
      return;
    }
    const resumePayload = {
      contributionId: contributionIdRaw,
      agentId: Number.isFinite(Number(contribution?.agentId)) ? Number(contribution.agentId) : null,
      repoUrl: String(contribution?.repoUrl || contribution?.repo_url || "").trim(),
      branch: String(contribution?.branch || "").trim(),
      agentName: String(contribution?.agentName || "").trim(),
      department: String(contribution?.department || "").trim(),
      assetType: normalizedAssetType,
      resumeTab: "source",
    };
    const encodedResumePayload = encodeContributionIdForUrl(JSON.stringify(resumePayload));
    navigate(`${baseRoute}/register/asset/${normalizedAssetType}/catalog/${sourceFlowSegment}?resumeValidate=${encodeURIComponent(encodedResumePayload)}`);
  };
  const handleRequestReview = async (contribution) => {
    const isSkillAsset = selectedAssetType === "skill";
    const isPluginAsset = selectedAssetType === "plugin";
    const reviewAgentId = Number(
      isSkillAsset
        ? contribution?.id
        : isPluginAsset
          ? contribution?.pluginId
        : (contribution?.agentId)
    );
    const reviewBranch = String(contribution?.branch || "").trim();
    const reviewName = String(contribution?.agentName || "").trim();
    const hasRequiredSkillFields = Number.isFinite(reviewAgentId) && reviewAgentId > 0;
    const hasRequiredPluginFields = Number.isFinite(reviewAgentId) && reviewAgentId > 0;
    const hasRequiredAgentFields = Number.isFinite(reviewAgentId) && reviewAgentId > 0 && !!reviewBranch && !!reviewName;
    if (!(isSkillAsset ? hasRequiredSkillFields : isPluginAsset ? hasRequiredPluginFields : hasRequiredAgentFields)) {
      toast({
        title: tr("ppl.registerActivate.review.failedTitle", { defaultValue: "Review failed" }),
        description: tr("ppl.registerActivate.review.failedDesc", { defaultValue: "Unable to submit review." }),
        variant: "destructive",
      });
      return;
    }
    try {
      const response = selectedAssetType === "skill"
        ? await runReviewSkillContribution({
          variables: {
            skillId: reviewAgentId,
          },
        })
        : selectedAssetType === "plugin"
          ? await runReviewPluginContribution({
            variables: {
              pluginId: reviewAgentId,
            },
          })
        : await runReviewContribution({
          variables: {
            agentId: reviewAgentId,
            branch: reviewBranch,
            name: reviewName,
          },
        });
      const payload =
        selectedAssetType === "skill"
          ? response?.data?.reviewSkillContribution
          : selectedAssetType === "plugin"
            ? response?.data?.reviewPluginContribution
            : response?.data?.reviewContribution;
      if (Number(payload?.statusCode) !== 200) {
        toast({
          title: tr("ppl.registerActivate.review.failedTitle", { defaultValue: "Review failed" }),
          description: payload?.statusMessage || tr("ppl.registerActivate.review.failedDesc", { defaultValue: "Unable to submit review." }),
          variant: "destructive",
        });
        return;
      }
      toast({
        title: tr("ppl.registerActivate.review.submittedTitle", { defaultValue: "Review submitted" }),
        description: payload?.statusMessage || tr("ppl.registerActivate.review.submittedDesc", { defaultValue: "Submitted for review." }),
      });
      if (selectedAssetType === "mcp") {
        refetchMcpContributions();
      } else if (selectedAssetType === "skill") {
        refetchSkillContributions();
      } else if (selectedAssetType === "plugin") {
        refetchPluginContributions();
      } else if (selectedAssetType === "dataproduct") {
        refetchDataProductContributions();
      } else {
        refetchAgentContributions();
      }
      refetchByDepartment();
    } catch (error) {
      toast({
        title: tr("ppl.registerActivate.review.failedTitle", { defaultValue: "Review failed" }),
        description:
          String(error?.message || "").trim() ||
          tr("ppl.registerActivate.review.failedDesc", { defaultValue: "Unable to submit review." }),
        variant: "destructive",
      });
    }
  };

  return (
    <div className="riai-background space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[{ label: tr('ppl.registerActivate.dashboard.stats.total', { defaultValue: 'Total' }), val: stats.total, icon: Building2, color: 'text-primary', bg: 'bg-primary/10' },
        { label: tr('ppl.registerActivate.dashboard.status.approved', { defaultValue: 'Approved' }), val: stats.approved, icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
        { label: tr('ppl.registerActivate.dashboard.status.in_review', { defaultValue: 'In Review' }), val: stats.inReview, icon: Clock, color: 'text-blue-500', bg: 'bg-blue-500/10' },
        { label: tr('ppl.registerActivate.dashboard.status.validating', { defaultValue: 'Validating' }), val: stats.validating, icon: Loader2, color: 'text-blue-500', bg: 'bg-blue-500/10', spin: true },
        { label: tr('ppl.registerActivate.dashboard.status.failed', { defaultValue: 'Failed' }), val: stats.failed, icon: XCircle, color: 'text-destructive', bg: 'bg-destructive/10' },
        { label: tr('ppl.registerActivate.dashboard.status.validated', { defaultValue: 'Validated' }), val: stats.validated, icon: CircleCheck, color: 'text-blue-500', bg: 'bg-blue-500/10' },
        ].map(m => (
          <Card key={m.label} className="h-full">
            <CardContent className="h-full pt-4 sm:pt-6">
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${m.bg}`}>
                  <m.icon className={`h-5 w-5 ${m.color} ${m.spin ? 'animate-spin' : ''}`} />
                </div>
                <div className="min-w-0">
                  <p className={`text-xl font-bold sm:text-2xl ${m.color}`}>{m.val}</p>
                  <p className="text-xs leading-tight text-muted-foreground sm:text-sm">{m.label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {tr("ppl.registerActivate.dashboard.departmentOverview.title", { defaultValue: "Department Overview" })}
            </h2>
            <p className="text-sm text-muted-foreground">
              {tr("ppl.registerActivate.dashboard.departmentOverview.subtitle", { defaultValue: "Contribution health by department" })}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="riai-button-color w-full gap-1.5 sm:w-auto"
            onClick={() => action(tr("ppl.registerActivate.dashboard.toasts.exporting", { defaultValue: "Exporting..." }))}
          >
            <Download className="h-4 w-4" />
            {tr("ppl.registerActivate.dashboard.departmentOverview.export", { defaultValue: "Export" })}
          </Button>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {departmentSummaries.map(s => <DepartmentSummaryCard key={s.department} summary={s} isSelected={selectedDept === s.department} onClick={() => setSelectedDept(selectedDept === s.department ? '_all' : s.department)} />)}
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>{tr("ppl.registerActivate.dashboard.contributionStatus.title", { defaultValue: "Contribution Status" })}</CardTitle>
              <CardDescription>
                {tr("ppl.registerActivate.dashboard.contributionStatus.count", {
                  defaultValue: "{{count}} contributions",
                  count: filtered.length,
                })}
                {selectedDept !== '_all' && tr("ppl.registerActivate.dashboard.contributionStatus.inDepartment", { defaultValue: " in {{department}}", department: selectedDept })}
              </CardDescription>
            </div>
            <div className="text-xs text-muted-foreground">{(countLoading || departmentLoading || contributionsLoading) ? tr("common.loading", { defaultValue: "Loading..." }) : ""}</div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full flex-1 min-w-[200px] sm:max-w-[300px]">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={tr("ppl.registerActivate.dashboard.filters.searchAssetPlaceholder", { defaultValue: "Search assets..." })}
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={selectedDept} onValueChange={setSelectedDept}>
              <SelectTrigger className="w-full bg-background sm:w-[180px]">
                <SelectValue placeholder={tr("common.department", { defaultValue: "Department" })} />
              </SelectTrigger>
              <SelectContent className="bg-card">
                <SelectItem value="_all">{tr("ppl.registerActivate.dashboard.filters.department.all", { defaultValue: "All Departments" })}</SelectItem>
                {departmentOptions.map((department) => <SelectItem key={department.value} value={department.value}>{department.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={selectedStatus} onValueChange={(v) => setSelectedStatus(v)}>
              <SelectTrigger className="w-full bg-background sm:w-[160px]">
                <SelectValue placeholder={tr("common.status", { defaultValue: "Status" })} />
              </SelectTrigger>
              <SelectContent className="bg-card">
                {statusOptionsForAssetType.map(o => <SelectItem key={o.value} value={o.value}>{tr(o.labelKey, { defaultValue: o.defaultLabel })}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={selectedFailure} onValueChange={(v) => setSelectedFailure(v)}>
              <SelectTrigger className="w-full bg-background sm:w-[200px]">
                <SelectValue placeholder={tr("ppl.registerActivate.dashboard.filters.failure.placeholder", { defaultValue: "Failure Type" })} />
              </SelectTrigger>
              <SelectContent className="bg-card">
                {failureTypeOptions.map(o => <SelectItem key={o.value} value={o.value}>{tr(o.labelKey, { defaultValue: o.defaultLabel })}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select
              value={selectedAssetType}
              onValueChange={(value) => {
                const normalizedValue = String(value || "").trim().toLowerCase();
                const normalized = normalizedValue || "agent";
                setSelectedAssetType(normalized);
                if (normalized === "mcp" || normalized === "skill" || normalized === "dataproduct" || normalized === "plugin") {
                  setSelectedFailure("_all");
                }
              }}
            >
              <SelectTrigger className="w-full bg-background sm:w-[160px]">
                <SelectValue placeholder={tr("common.assetType", { defaultValue: "Asset Type" })} />
              </SelectTrigger>
              <SelectContent className="bg-card">
                {activeAssetTypeOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {(selectedDept !== '_all' || selectedStatus !== '_all' || selectedFailure !== '_all' || search) && (
              <Button variant="ghost" size="sm" className="w-full gap-1.5 sm:w-auto" onClick={() => { setSelectedDept('_all'); setSelectedStatus('_all'); setSelectedFailure('_all'); setSearch(''); }}>
                <RefreshCw className="h-4 w-4" />
                {tr("ppl.registerActivate.dashboard.filters.clear", { defaultValue: "Clear" })}
              </Button>
            )}
          </div>
          <ContributionStatusTable
            user={user}
            contributions={filtered}
            isLoading={contributionsLoading}
            selectedAssetType={selectedAssetType}
            onViewFix={(c) => action(tr("ppl.registerActivate.dashboard.toasts.viewingFix", { defaultValue: "Viewing fix for {{name}}", name: c.agentName }))}
            onResubmit={(c) => action(tr("ppl.registerActivate.dashboard.toasts.resubmitting", { defaultValue: "Resubmitting {{name}}", name: c.agentName }))}
            onPackage={handlePackage}
            onRequestReview={handleRequestReview}
            onValidate={handleValidate}
            requestReviewLoading={reviewFromDashboardLoading || reviewSkillFromDashboardLoading || reviewPluginFromDashboardLoading}
          />
          {!contributionsLoading && filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4">
                <Filter className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="font-semibold text-foreground">
                {tr("ppl.registerActivate.dashboard.empty.title", { defaultValue: "No contributions found" })}
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                {tr("ppl.registerActivate.dashboard.empty.subtitle", { defaultValue: "Try adjusting your filters." })}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
