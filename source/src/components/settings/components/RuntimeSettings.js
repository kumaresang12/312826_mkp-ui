import * as React from 'react';
import { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client/react';
import { useSelector } from 'react-redux';
import { Server, Plus, Cloud, Save, Edit2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useTranslation } from 'react-i18next';
import { FETCH_RUNTIMES } from '../../../helpers/GraphQL/Queries';
import { ADD_RUNTIME, UPDATE_RUNTIME } from '../../../helpers/GraphQL/Mutations';

const CLOUD_OPTIONS = [
  { value: 'aws', label: 'AWS', icon: Cloud, description: 'Amazon Web Services' },
  { value: 'azure', label: 'Azure', icon: Cloud, description: 'Microsoft Azure' },
  { value: 'gcp', label: 'GCP', icon: Cloud, description: 'Google Cloud Platform' },
  { value: 'aws-native', label: 'AWS Native', icon: Server, description: 'AWS Bedrock + Lambda native' },
  { value: 'azure-native', label: 'Azure Native', icon: Server, description: 'Azure AI + Functions native' },
  { value: 'gcp-native', label: 'GCP Native', icon: Server, description: 'Vertex AI + Cloud Run native' },
];

const MANAGED_CLOUD_OPTIONS = CLOUD_OPTIONS.slice(0, 3);

const AWS_RUNTIME_OPTIONS = [
  {
    value: 'bedrock-agentcore',
    label: 'AWS_Bedrock_AgentCore',
    description: 'AWS Bedrock AgentCore serverless compute',
  },
];

const AZURE_RUNTIME_OPTIONS = [
  {
    value: 'microsoftfoundry',
    label: 'Microsoft_Foundry',
    description: 'Microsoft Foundry runtime',
  },
];

const GCP_RUNTIME_OPTIONS = [
  {
    value: 'google_vertex_ai',
    label: 'Google_Vertex_AI',
    description: 'Google Vertex AI runtime',
  },
];

const MANAGED_RUNTIME_OPTIONS_MAP = {
  aws: AWS_RUNTIME_OPTIONS,
  azure: AZURE_RUNTIME_OPTIONS,
  gcp: GCP_RUNTIME_OPTIONS,
};

const AWS_BEDROCK_AGENTCORE_TEMPLATE = {
  AWS_ACCOUNT_ID: 'AWS account ID',
  AWS_ACCESS_KEY: 'AWS access key',
  AWS_SECRET_KEY: 'AWS secret key',
  REGION: 'AWS region (e.g., eu-central-1)',
  ECR_REPOSITORY_ARN: 'ECR repository ARN for container image',
  AGENTCORE_EXECUTION_ROLE: 'IAM role ARN for Bedrock Agent execution',
  CODEBUILD_SERVICE_ROLE: 'IAM role ARN for AWS CodeBuild service',
};

const GCP_VERTEX_AI_TEMPLATE = {
  PROJECT_ID: 'GCP project ID',
  LOCATION: 'GCP region',
  GOOGLE_APPLICATION_CREDENTIALS: 'Service account JSON key path',
  AGENT_HANDLER: 'Agent import spec (module.path:callable)',
  AGENT_CODE_PATH: 'Path to agent source file/package',
  AGENT_ENGINE_REQUIREMENTS_FILE: 'Path to pip requirements file',
  AGENT_ENGINE_PYTHON_VERSION: 'Python version',
  AGENT_RUNTIME_NAME: 'Display name for the runtime',
};

const AZURE_FOUNDRY_TEMPLATE = {
  PROVIDER: 'Cloud provider type (e.g., azure_foundry)',
  AUTHENTICATION: {
    TYPE: 'Authentication type (e.g., api_key or oauth)',
    API_KEY: 'Azure Foundry API key',
    CLIENT_ID: 'Azure client ID',
    CLIENT_SECRET: 'Azure client secret',
    TENANT_ID: 'Azure tenant ID',
  },
  RESOURCE: {
    ACCOUNT_NAME: 'Azure Foundry account name',
    PROJECT_NAME: 'Azure project name',
    ENDPOINT: 'Azure Foundry project endpoint URL',
  },
  AGENT: {
    AGENT_NAME: 'Agent name',
    MODEL_NAME: 'Model name (e.g., gpt-4o)',
    PROTOCOL: 'Communication protocol (e.g., responses)',
    PROTOCOL_VERSION: 'Protocol version (e.g., v1)',
  },
  DEPLOYMENT: {
    IMAGE: 'Container image URI',
    MIN_REPLICAS: 'Minimum number of replicas',
    MAX_REPLICAS: 'Maximum number of replicas',
    PORT: 'Application port',
  },
  ENVIRONMENT_VARIABLES: {
    LOG_LEVEL: 'Logging level (e.g., INFO, DEBUG)',
  },
};

const COMMON_INTERNAL_JSON_TEMPLATE = {
  runtimeName: 'Sample Runtime',
  runtimeType: 'common',
  runtimeService: 'Internal',
  commonRuntimeType: 'Internal',
  namespace: 'Demo',
};

const COMMON_EXTERNAL_JSON_TEMPLATE = {
  runtimeName: 'Sample Runtime',
  runtimeType: 'common',
  runtimeService: 'External',
  commonRuntimeType: 'External',
  namespace: 'Demo',
};

const INITIAL_FORM_DATA = {
  runtimeName: '',
  runtimeService: '',
  cloudProvider: 'aws',
  region: '',
  description: '',
  namespace: '',
  commonRuntimeType: 'Internal',
  status: 'Active',
  isActive: true,
  runtimeType: 'managed',
  runtimeInputRegistrationDetails: '',
};

function normalizeCloudProvider(value = '') {
  const normalized = String(value).trim().toLowerCase();
  if (normalized === 'aws') return 'aws';
  if (normalized === 'azure') return 'azure';
  if (normalized === 'gcp') return 'gcp';
  if (normalized === 'aws-native') return 'aws-native';
  if (normalized === 'azure-native') return 'azure-native';
  if (normalized === 'gcp-native') return 'gcp-native';
  return normalized;
}

function normalizeRuntimeService(value = '') {
  return String(value).trim().toLowerCase().replace(/\s+/g, '_');
}

function formatCloudProvider(value = '') {
  const normalized = normalizeCloudProvider(value);
  const option = CLOUD_OPTIONS.find((item) => item.value === normalized);
  return option?.label || value || '-';
}

function formatRuntimeType(value = '') {
  const normalized = String(value).trim().toLowerCase();
  if (normalized === 'managed') return 'Managed';
  if (normalized === 'common') return 'Common';
  return value || '-';
}

function formatRuntimeService(value = '') {
  if (!value) return '-';

  const normalized = normalizeRuntimeService(value);
  const allOptions = [
    ...AWS_RUNTIME_OPTIONS,
    ...AZURE_RUNTIME_OPTIONS,
    ...GCP_RUNTIME_OPTIONS,
  ];

  const match = allOptions.find(
    (item) => normalizeRuntimeService(item.value) === normalized,
  );

  if (match) return match.label;

  if (normalized === 'internal') return 'Internal';
  if (normalized === 'external') return 'External';

  return value;
}

function normalizeStatus(value = '', isActive) {
  const normalized = String(value).trim().toLowerCase();

  if (normalized === 'active') return 'Active';
  if (normalized === 'inactive') return 'Inactive';
  if (normalized === 'error') return 'ERROR';

  if (typeof isActive === 'boolean') {
    return isActive ? 'Active' : 'Inactive';
  }

  return value || '-';
}

function getJsonTemplate(runtimeType, runtimeService, commonRuntimeType) {
  if (runtimeType === 'common') {
    return commonRuntimeType === 'External'
      ? COMMON_EXTERNAL_JSON_TEMPLATE
      : COMMON_INTERNAL_JSON_TEMPLATE;
  }

  const normalizedService = normalizeRuntimeService(runtimeService);

  if (normalizedService === 'bedrock-agentcore') {
    return AWS_BEDROCK_AGENTCORE_TEMPLATE;
  }

  if (normalizedService === 'microsoftfoundry') {
    return AZURE_FOUNDRY_TEMPLATE;
  }

  if (normalizedService === 'google_vertex_ai') {
    return GCP_VERTEX_AI_TEMPLATE;
  }

  return {};
}

export function RuntimeSettings() {
  const [registering, setRegistering] = useState(false);
  const [editingRuntime, setEditingRuntime] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [submitError, setSubmitError] = useState('');
  const [uploadedJson, setUploadedJson] = useState(null);
  const { t: tr } = useTranslation();
  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);

  const { data, loading, error, refetch } = useQuery(FETCH_RUNTIMES, {
    variables: {lang: selectedLanguage},
    fetchPolicy: 'network-only',
  });

  const runtimes = data?.fetchRuntimes?.data ?? [];

  const [addRuntime, { loading: addRuntimeLoading }] = useMutation(ADD_RUNTIME);
  const [updateRuntime, { loading: updateRuntimeLoading }] = useMutation(UPDATE_RUNTIME);
  const savingRuntime = addRuntimeLoading || updateRuntimeLoading;

  const currentRuntimeOptions =
    MANAGED_RUNTIME_OPTIONS_MAP[normalizeCloudProvider(formData.cloudProvider)] || [];

  const resetForm = () => {
    setFormData(INITIAL_FORM_DATA);
    setSubmitError('');
    setEditingRuntime(null);
    setUploadedJson(null);
  };

  const handleEditRuntime = (runtime) => {
    setEditingRuntime(runtime);
    setRegistering(true);
    setSubmitError('');
    setUploadedJson(null);

    const runtimeType = runtime.runtimeType || 'managed';
    const cloudProvider = normalizeCloudProvider(runtime.cloudProvider || 'aws');
    const runtimeService =
      runtimeType === 'common'
        ? (runtime.runtimeService || runtime.commonRuntimeType || 'Internal')
        : (runtime.runtimeService || '');

    setFormData({
      runtimeName: runtime.runtimeName || '',
      description: runtime.description || '',
      namespace: runtime.namespace || '',
      runtimeService,
      cloudProvider,
      commonRuntimeType: runtime.commonRuntimeType || runtime.runtimeService || 'Internal',
      status: normalizeStatus(runtime.status, runtime.isActive),
      isActive: runtime.isActive === undefined ? true : runtime.isActive,
      runtimeType,
      runtimeInputRegistrationDetails: runtime.runtimeInputRegistrationDetails || '',
      region: runtime.region || '',
    });
  };

  const downloadJson = () => {
    const jsonObj =
      uploadedJson ||
      getJsonTemplate(
        formData.runtimeType,
        formData.runtimeService,
        formData.commonRuntimeType,
      );

    const jsonStr = JSON.stringify(jsonObj, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'sample-runtime.json';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleJsonUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      setUploadedJson(parsed);
      setSubmitError('');
    } catch (err) {
      setSubmitError('Invalid JSON file uploaded.');
    }
  };

  const buildAddRuntimeInput = () => {
    const input = {
      runtimeName: formData.runtimeName,
      description: formData.description,
      status: formData.status,
      isActive: formData.isActive,
      runtimeType: formData.runtimeType,
    };

    if (formData.runtimeInputRegistrationDetails) {
      input.runtimeInputRegistrationDetails = formData.runtimeInputRegistrationDetails;
    }

    if (formData.runtimeType === 'managed') {
      input.runtimeService = formData.runtimeService || null;
      input.cloudProvider = normalizeCloudProvider(formData.cloudProvider) || null;
      input.commonRuntimeType = null;
      input.namespace = null;
    } else {
      input.runtimeService = formData.commonRuntimeType || 'Internal';
      input.cloudProvider = null;
      input.commonRuntimeType = formData.commonRuntimeType || 'Internal';
      input.namespace = formData.namespace || null;
    }

    return input;
  };

  const buildUpdateRuntimeInput = () => {
    const input = {};

    if (formData.description) {
      input.description = formData.description;
    }

    if (formData.runtimeType) {
      input.runtimeType = formData.runtimeType;
    }

    if (formData.status) {
      input.status = formData.status;
    }

    if (typeof formData.isActive === 'boolean') {
      input.isActive = formData.isActive;
    }

    if (formData.runtimeInputRegistrationDetails) {
      input.runtimeInputRegistrationDetails = formData.runtimeInputRegistrationDetails;
    }

    if (formData.runtimeType === 'managed') {
      input.runtimeService = formData.runtimeService || null;
      input.cloudProvider = normalizeCloudProvider(formData.cloudProvider) || null;
      input.namespace = null;
      input.commonRuntimeType = null;
    }

    if (formData.runtimeType === 'common') {
      input.runtimeService = formData.commonRuntimeType || 'Internal';
      input.cloudProvider = null;
      input.namespace = formData.namespace || null;
      input.commonRuntimeType = formData.commonRuntimeType || 'Internal';
    }

    return input;
  };

  const handleRegister = async () => {
    setSubmitError('');

    if (!formData.runtimeName || !formData.description) {
      setSubmitError('Runtime name and description are required.');
      return;
    }

    if (formData.runtimeType === 'managed') {
      if (!formData.runtimeService || !formData.cloudProvider) {
        setSubmitError('For managed runtime, cloud provider and runtime service are required.');
        return;
      }
    } else if (!formData.namespace || !formData.commonRuntimeType) {
      setSubmitError('For common runtime, namespace and common runtime type are required.');
      return;
    }

    if (editingRuntime) {
      try {
        const response = await updateRuntime({
          variables: {
            runtimeId: Number(editingRuntime.runtimeId),
            input: buildUpdateRuntimeInput(),
          },
        });

        const result = response?.data?.updateRuntime;

        if (result?.statusCode === 200 || result?.statusCode === 201) {
          await refetch();
          resetForm();
          setRegistering(false);
          return;
        }

        setSubmitError(result?.data || result?.statusMessage || 'Failed to update runtime.');
        return;
      } catch (err) {
        const graphQLError =
          err?.graphQLErrors?.[0]?.message ||
          err?.networkError?.message ||
          err?.message ||
          'Something went wrong while updating runtime.';
        setSubmitError(graphQLError);
        return;
      }
    }

    try {
      const response = await addRuntime({
        variables: {
          input: buildAddRuntimeInput(),
        },
      });

      const result = response?.data?.addRuntime;

      if (result?.statusCode === 200 || result?.statusCode === 201) {
        await refetch();
        resetForm();
        setRegistering(false);
      } else {
        setSubmitError(result?.data || result?.statusMessage || 'Failed to register runtime.');
      }
    } catch (err) {
      const graphQLError =
        err?.graphQLErrors?.[0]?.message ||
        err?.networkError?.message ||
        err?.message ||
        'Something went wrong while registering runtime.';
      setSubmitError(graphQLError);
    }
  };

  const statusColors = {
    Active: 'bg-green-500/10 text-green-600 border-green-500/20',
    Inactive: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20',
    ERROR: 'bg-destructive/10 text-destructive border-destructive/20',
  };

  const formatDate = (date) => {
    if (!date) return '-';
    return new Date(date).toISOString().split('T')[0];
  };

  const previewJsonObject =
    uploadedJson ||
    getJsonTemplate(
      formData.runtimeType,
      formData.runtimeService,
      formData.commonRuntimeType,
    );

  let registerButtonLabel;
  if (savingRuntime) {
    registerButtonLabel = tr('common.registering', { defaultValue: 'Registering...' });
  } else if (editingRuntime) {
    registerButtonLabel = tr('common.update', { defaultValue: 'Update' });
  } else {
    registerButtonLabel = tr('common.register', { defaultValue: 'Register' });
  }

  let runtimeRows;
  if (loading) {
    runtimeRows = (
      <tr>
        <td colSpan={8} className="p-4 text-sm text-muted-foreground text-center">
          Loading runtimes...
        </td>
      </tr>
    );
  } else if (error) {
    runtimeRows = (
      <tr>
        <td colSpan={8} className="p-4 text-sm text-destructive text-center">
          Failed to load runtimes
        </td>
      </tr>
    );
  } else if (runtimes.length === 0) {
    runtimeRows = (
      <tr>
        <td colSpan={8} className="p-4 text-sm text-muted-foreground text-center">
          No runtimes found
        </td>
      </tr>
    );
  } else {
    runtimeRows = runtimes.map((rt) => {
      const normalizedStatus = normalizeStatus(rt.status, rt.isActive);

      return (
        <tr
          key={rt.runtimeId}
          className="border-b border-border/50 hover:bg-muted/20 transition-colors"
        >
          <td className="p-3">
            <p className="text-xs font-semibold text-foreground">{rt.runtimeName}</p>
          </td>

          <td className="p-3">
            <Badge variant="outline" className="text-[10px]">
              {formatRuntimeType(rt.runtimeType)}
            </Badge>
          </td>

          <td className="p-3">
            <p className="text-xs text-muted-foreground">
              {formatCloudProvider(rt.cloudProvider)}
            </p>
          </td>

          <td className="p-3">
            <p className="text-xs text-muted-foreground">
              {rt.runtimeType === 'common'
                ? (rt.commonRuntimeType || rt.runtimeService || '-')
                : formatRuntimeService(rt.runtimeService)}
            </p>
          </td>

          <td className="p-3">
            <p className="text-[10px] text-muted-foreground">{rt.description || '-'}</p>
          </td>

          <td className="p-3">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                statusColors[normalizedStatus] || 'bg-muted text-muted-foreground border-border'
              }`}
            >
              {normalizedStatus === 'Active' && (
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5" />
              )}
              {normalizedStatus === 'Inactive' && (
                <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 mr-1.5" />
              )}
              {normalizedStatus === 'ERROR' && (
                <span className="w-1.5 h-1.5 rounded-full bg-destructive mr-1.5" />
              )}
              {normalizedStatus}
            </span>
          </td>

          <td className="p-3 text-xs text-muted-foreground">{formatDate(rt.createdAt)}</td>

         <td className="p-3">
          <div className="group relative inline-flex">
            <div className="inline-flex items-center justify-center rounded-md border border-border bg-muted/40 p-2 opacity-60 cursor-not-allowed">
              <Edit2 className="h-4 w-4 text-muted-foreground" />
            </div>
                    
            <div className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 rounded-md border border-border bg-background px-2 py-1 text-[10px] text-muted-foreground opacity-0 shadow-md transition-opacity whitespace-nowrap group-hover:opacity-100">
              {tr('common.comingSoon', { defaultValue: 'Coming Soon' })}
            </div>
          </div>
        </td>
        </tr>
      );
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="fmt-4 text-[15px] font-semibold leading-[1.2] md:text-[17px] text-foreground flex items-center gap-2">
                <Server className="h-5 w-5 text-[var(--brand-primary)]" />
                {tr('settings.runtime.title', { defaultValue: 'Runtime Registration' })}
              </CardTitle>
              <CardDescription>
                {tr('settings.runtime.subtitle', {
                  defaultValue: 'Register and manage AI agent runtimes across cloud providers',
                })}
              </CardDescription>
            </div>

            {!registering && (
              <Button
                type="button"
                onClick={() => {
                  setRegistering(true);
                  setEditingRuntime(null);
                  resetForm();
                }}
                className="gap-2 bg-[var(--brand-primary)] hover:opacity-80 text-white"
              >
                <Plus className="h-4 w-4" />
                {tr('settings.runtime.registerRuntime', { defaultValue: 'Register Runtime' })}
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {registering && (
            <div className="rounded-xl border-2 border-dashed border-primary/30 p-5 space-y-4 bg-primary/5">
              <p className="text-sm font-semibold text-foreground">
                {editingRuntime
                  ? tr('settings.runtime.editRegistration', { defaultValue: 'Edit Runtime Registration' })
                  : tr('settings.runtime.newRegistration', { defaultValue: 'New Runtime Registration' })}
              </p>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">
                    {tr('settings.runtime.runtimeName', { defaultValue: 'Runtime Name' })}{' '}
                    <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    value={formData.runtimeName}
                    onChange={(e) => setFormData((p) => ({ ...p, runtimeName: e.target.value }))}
                    placeholder={tr('settings.runtime.runtimeNamePlaceholder', {
                      defaultValue: 'e.g. mycloudruntime',
                    })}
                    className="h-9 text-sm"
                    disabled={!!editingRuntime}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">
                    Runtime Description <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    value={formData.description}
                    onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                    placeholder="E.g. my cloud based runtime"
                    className="h-9 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium">
                  Runtime Type <span className="text-destructive">*</span>
                </Label>
                <div className="flex gap-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="managed"
                      checked={formData.runtimeType === 'managed'}
                      onCheckedChange={(checked) => {
                        if (checked && !editingRuntime) {
                          setUploadedJson(null);
                          setFormData((p) => ({
                            ...p,
                            runtimeType: 'managed',
                            cloudProvider: 'aws',
                            runtimeService: '',
                            namespace: '',
                            commonRuntimeType: 'Internal',
                          }));
                        }
                      }}
                      disabled={!!editingRuntime}
                    />
                    <Label htmlFor="managed" className="text-xs">
                      Managed Runtime
                    </Label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="common"
                      checked={formData.runtimeType === 'common'}
                      onCheckedChange={(checked) => {
                        if (checked && !editingRuntime) {
                          setUploadedJson(null);
                          setFormData((p) => ({
                            ...p,
                            runtimeType: 'common',
                            cloudProvider: '',
                            runtimeService: 'Internal',
                            namespace: '',
                            commonRuntimeType: 'Internal',
                          }));
                        }
                      }}
                      disabled={!!editingRuntime}
                    />
                    <Label htmlFor="common" className="text-xs">
                      Common Runtime
                    </Label>
                  </div>
                </div>
              </div>

              {formData.runtimeType === 'managed' && (
                <>
                  <div className="space-y-2">
                    <Label className="text-xs font-medium">
                      {tr('settings.runtime.cloudProvider', { defaultValue: 'Cloud Provider' })}
                      <span className="text-destructive">*</span>
                    </Label>
                    <div className="grid grid-cols-3 gap-2">
                      {MANAGED_CLOUD_OPTIONS.map((opt) => {
                        const isSelected = formData.cloudProvider === opt.value;

                        return (
                          <button
                            type="button"
                            key={opt.value}
                            onClick={() => {
                              if (!editingRuntime) {
                                setUploadedJson(null);
                                setFormData((p) => ({
                                  ...p,
                                  cloudProvider: opt.value,
                                  runtimeService: '',
                                }));
                              }
                            }}
                            disabled={!!editingRuntime}
                            className={`p-3 rounded-xl border text-left transition-all ${
                              isSelected
                                ? 'border-primary bg-primary/10 ring-1 ring-primary/30'
                                : 'border-border hover:border-primary/40 hover:bg-muted/40'
                            } ${editingRuntime ? 'opacity-60 cursor-not-allowed' : ''}`}
                          >
                            <div className="fmt-4 text-[15px] font-semibold leading-[1.2] md:text-[17px] text-[#111827] mb-1">
                              <opt.icon className="h-4 w-4 text-primary" />
                              <p className="text-xs font-semibold text-foreground">{opt.label}</p>
                            </div>
                            <p className="text-[10px] text-muted-foreground">{opt.description}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {formData.cloudProvider && (
                    <div className="space-y-1.5">
                      <Label className="text-xs">
                        {tr('settings.runtime.runtimeService', { defaultValue: 'Runtime Service' })}
                        <span className="text-destructive">*</span>
                      </Label>
                      <Select
                        value={formData.runtimeService}
                        onValueChange={(v) =>
                          setFormData((p) => ({ ...p, runtimeService: v }))
                        }
                        disabled={!!editingRuntime}
                      >
                        <SelectTrigger className="bg-background h-9 text-sm">
                          <SelectValue
                            placeholder={tr('settings.runtime.selectService', {
                              defaultValue: 'Select runtime service',
                            })}
                          />
                        </SelectTrigger>
                        <SelectContent className="bg-card">
                          {currentRuntimeOptions.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </>
              )}

              {formData.runtimeType === 'common' && (
                <>
                  <div className="space-y-2">
                    <Label className="text-xs font-medium">
                      Common Runtime Type <span className="text-destructive">*</span>
                    </Label>

                    <RadioGroup
                      value={formData.commonRuntimeType}
                      onValueChange={(value) =>
                        setFormData((p) => ({
                          ...p,
                          commonRuntimeType: value,
                          runtimeService: value,
                        }))
                      }
                      className="flex gap-4"
                      disabled={!!editingRuntime}
                    >
                      <div className="flex items-center space-x-2 rounded-md border border-border px-3 py-2">
                        <RadioGroupItem value="Internal" id="internal-runtime-type" />
                        <Label htmlFor="internal-runtime-type" className="text-xs cursor-pointer">
                          Internal
                        </Label>
                      </div>

                      <div className="flex items-center space-x-2 rounded-md border border-border bg-muted/40 px-3 py-2 opacity-60 cursor-not-allowed">
                        <RadioGroupItem value="External" id="external-runtime-type" disabled />
                        <Label
                          htmlFor="external-runtime-type"
                          className="text-xs text-muted-foreground cursor-not-allowed"
                        >
                          External
                        </Label>
                        <span className="text-[10px] text-muted-foreground">(Coming Soon)</span>
                      </div>
                    </RadioGroup>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">
                      Runtime Namespace <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      value={formData.namespace}
                      onChange={(e) => setFormData((p) => ({ ...p, namespace: e.target.value }))}
                      placeholder="E.g. Demo"
                      className="h-9 text-sm"
                      disabled={!!editingRuntime}
                    />
                  </div>
                </>
              )}

              <div className="space-y-2 rounded-lg border border-border p-3 bg-background">
                <p className="text-xs font-medium text-muted-foreground mb-2">JSON Preview</p>
                <div className="bg-muted/30 rounded-md p-3 border border-border max-h-64 overflow-auto font-mono text-xs">
                  <pre className="text-muted-foreground whitespace-pre-wrap break-words">
                    {JSON.stringify(previewJsonObject, null, 2)}
                  </pre>
                </div>

                <div className="fmt-4 text-[15px] font-semibold leading-[1.2] md:text-[17px] text-[#111827] pt-3">
                  <Button type="button" onClick={downloadJson} className="gap-2 bg-[var(--brand-primary)] hover:opacity-80 text-white" size="sm">
                    Download JSON
                  </Button>
                  <label className="inline-flex cursor-pointer items-center rounded-md border border-border px-3 py-1 text-xs hover:bg-muted/50 transition-colors">
                    Upload JSON
                    <input
                      type="file"
                      accept="application/json"
                      className="sr-only"
                      onChange={handleJsonUpload}
                    />
                  </label>
                </div>
              </div>

              {submitError && (
                <div className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive whitespace-pre-wrap break-words">
                  {submitError}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <Button
                  type="button"
                  onClick={handleRegister}
                  disabled={savingRuntime || !formData.runtimeName || !formData.description || (formData.runtimeType === 'managed' ? !formData.runtimeService || !formData.cloudProvider : !formData.namespace || !formData.commonRuntimeType)}
                  className="gap-2 bg-[var(--brand-primary)] hover:opacity-80 text-white"
                >
                  {editingRuntime ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  {registerButtonLabel}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setRegistering(false);
                    setEditingRuntime(null);
                    resetForm();
                  }}
                >
                  {tr('common.cancel', { defaultValue: 'Cancel' })}
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label className="text-sm font-medium">
              {tr('settings.runtime.registeredRuntimes', {
                defaultValue: 'Registered Runtimes ({{value}})',
                value: runtimes.length,
              })}
            </Label>

            <div className="rounded-xl border border-border overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">
                      {tr('common.name', { defaultValue: 'Name' })}
                    </th>
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">
                      {tr('settings.runtime.typeColumn', { defaultValue: 'Runtime Type' })}
                    </th>
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">
                      {tr('settings.runtime.cloudColumn', { defaultValue: 'Cloud' })}
                    </th>
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">
                      {tr('settings.runtime.serviceColumn', {
                        defaultValue: 'Runtime Service',
                      })}
                    </th>
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">
                      {tr('settings.runtime.configColumn', { defaultValue: 'Description' })}
                    </th>
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">
                      {tr('common.status', { defaultValue: 'Status' })}
                    </th>
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">
                      {tr('settings.runtime.registeredColumn', { defaultValue: 'Registered' })}
                    </th>
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody>{runtimeRows}</tbody>
              </table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}