import * as React from 'react';
import { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client/react';
import {
  Server, Plus, Cloud, Save, Edit2
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useTranslation } from 'react-i18next';
import { FETCH_RUNTIMES } from '../../../helpers/GraphQL/Queries';
import { ADD_RUNTIME, UPDATE_RUNTIME } from '../../../helpers/GraphQL/Mutations';

const RUNTIME_OPTIONS = [
  { value: 'langgraph', label: 'LangGraph', description: 'LangChain orchestration framework' },
  { value: 'crewai', label: 'CrewAI', description: 'Multi-agent orchestration' },
  { value: 'autogen', label: 'AutoGen', description: 'Microsoft multi-agent framework' },
  { value: 'semantic-kernel', label: 'Semantic Kernel', description: 'Microsoft AI orchestration SDK' },
  { value: 'common', label: 'Common Runtime', description: 'Bring your own runtime' },
];

const CLOUD_OPTIONS = [
  { value: 'aws', label: 'AWS', icon: Cloud, description: 'Amazon Web Services (managed)' },
  { value: 'azure', label: 'Azure', icon: Cloud, description: 'Microsoft Azure (managed)' },
  { value: 'gcp', label: 'GCP', icon: Cloud, description: 'Google Cloud Platform (managed)' },
  { value: 'aws-native', label: 'AWS Native', icon: Server, description: 'AWS Bedrock + Lambda native' },
  { value: 'azure-native', label: 'Azure Native', icon: Server, description: 'Azure AI + Functions native' },
  { value: 'gcp-native', label: 'GCP Native', icon: Server, description: 'Vertex AI + Cloud Run native' },
];

const MANAGED_CLOUD_OPTIONS = CLOUD_OPTIONS.slice(0, 3);

const AWS_RUNTIME_OPTIONS = [
  { value: 'lambda', label: 'Lambda', description: 'AWS Lambda serverless compute' },
  { value: 'ec2', label: 'EC2', description: 'Amazon EC2 instances' },
  { value: 'fargate', label: 'Fargate', description: 'AWS Fargate container service' },
  { value: 'bedrock', label: 'Bedrock', description: 'Amazon Bedrock foundation models' },
];

const MANAGED_RUNTIME_MAP = {
  aws: AWS_RUNTIME_OPTIONS.map((opt) => opt.value),
  azure: ['autogen', 'semantic-kernel'],
  gcp: ['langgraph', 'semantic-kernel'],
};

const INITIAL_FORM_DATA = {
  runtimeName: '',
  runtimeService: '',
  cloudProvider: '',
  region: '',
  description: '',
  namespace: '',
  commonRuntimeType: '',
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

  const awsMatch = AWS_RUNTIME_OPTIONS.find(
    (item) => item.value.toLowerCase() === String(value).toLowerCase()
  );
  if (awsMatch) return awsMatch.label;

  const runtimeMatch = RUNTIME_OPTIONS.find(
    (item) => item.value.toLowerCase() === String(value).toLowerCase()
  );
  if (runtimeMatch) return runtimeMatch.label;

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

export function RuntimeSettings() {
  const [registering, setRegistering] = useState(false);
  const [editingRuntime, setEditingRuntime] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [submitError, setSubmitError] = useState('');
  const [jsonPairs, setJsonPairs] = useState([
    { key: 'runtimeName', value: 'Sample Runtime' },
    { key: 'runtimeType', value: 'managed' },
    { key: 'cloudProvider', value: 'AWS' },
    { key: 'runtimeFramework', value: 'LangGraph' },
  ]);
  const [uploadedJson, setUploadedJson] = useState(null);
  const { t: tr } = useTranslation();

  const { data, loading, error, refetch } = useQuery(FETCH_RUNTIMES, {
    fetchPolicy: 'network-only',
  });

  const [addRuntime, { loading: addRuntimeLoading }] = useMutation(ADD_RUNTIME);
  const [updateRuntime, { loading: updateRuntimeLoading }] = useMutation(UPDATE_RUNTIME);
  const savingRuntime = addRuntimeLoading || updateRuntimeLoading;

  const runtimes = data?.fetchRuntimes?.data ?? [];

  const resetForm = () => {
    setFormData(INITIAL_FORM_DATA);
    setSubmitError('');
    setEditingRuntime(null);
  };

  const handleEditRuntime = (runtime) => {
    setEditingRuntime(runtime);
    setRegistering(true);
    setSubmitError('');

    setFormData({
      runtimeName: runtime.runtimeName || '',
      description: runtime.description || '',
      namespace: runtime.namespace || '',
      runtimeService: runtime.runtimeService || '',
      cloudProvider: normalizeCloudProvider(runtime.cloudProvider || ''),
      commonRuntimeType: runtime.commonRuntimeType || '',
      status: normalizeStatus(runtime.status, runtime.isActive),
      isActive: runtime.isActive === undefined ? true : runtime.isActive,
      runtimeType: runtime.runtimeType || 'managed',
      runtimeInputRegistrationDetails: runtime.runtimeInputRegistrationDetails || '',
      region: runtime.region || '',
    });
  };

  const downloadJson = () => {
    const jsonObj = jsonPairs.reduce((acc, pair) => {
      if (pair.key.trim()) {
        acc[pair.key] = pair.value;
      }
      return acc;
    }, {});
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
      const pairs = Object.entries(parsed).map(([key, value]) => ({
        key,
        value: typeof value === 'string' ? value : JSON.stringify(value),
      }));
      setJsonPairs(pairs);
      setSubmitError('');
    } catch (err) {
      setSubmitError('Invalid JSON file uploaded.');
    }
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
    } else {
      if (!formData.namespace || !formData.commonRuntimeType) {
        setSubmitError('For common runtime, namespace and common runtime type are required.');
        return;
      }
    }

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
        input.runtimeService = formData.runtimeService;
        input.cloudProvider = normalizeCloudProvider(formData.cloudProvider);
        input.commonRuntimeType = null;
        input.namespace = null;
      } else {
        input.commonRuntimeType = formData.commonRuntimeType;
        input.namespace = formData.namespace;
        input.runtimeService = null;
        input.cloudProvider = normalizeCloudProvider(formData.cloudProvider);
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

      if (formData.runtimeType === 'managed') {
        if (formData.runtimeService) {
          input.runtimeService = formData.runtimeService;
        }
        if (formData.cloudProvider) {
          input.cloudProvider = normalizeCloudProvider(formData.cloudProvider);
        }
      }

      if (formData.runtimeType === 'common') {
        if (formData.namespace) {
          input.namespace = formData.namespace;
        }
        if (formData.commonRuntimeType) {
          input.commonRuntimeType = formData.commonRuntimeType;
        }
      }

      return input;
    };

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

        setSubmitError(result?.statusMessage || 'Failed to update runtime.');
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
        setSubmitError(result?.statusMessage || 'Failed to register runtime.');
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
              {formatRuntimeService(rt.runtimeService)}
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
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 px-2"
              onClick={() => handleEditRuntime(rt)}
            >
              <Edit2 className="h-3.5 w-3.5 mr-1" />              
            </Button>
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
              <CardTitle className="flex items-center gap-2">
                <Server className="h-5 w-5" />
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
                className="gap-2"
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
                    {tr('settings.runtime.runtimeName', { defaultValue: 'Runtime Name' })} <span className="text-destructive">*</span>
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
                          setFormData((p) => ({
                            ...p,
                            runtimeType: 'managed',
                            cloudProvider: '',
                            runtimeService: '',
                            namespace: '',
                            commonRuntimeType: ''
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
                          setFormData((p) => ({
                            ...p,
                            runtimeType: 'common',
                            cloudProvider: '',
                            runtimeService: '',
                            namespace: '',
                            commonRuntimeType: ''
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
                        const isDisabled = opt.value !== 'aws';
                        return (
                          <button
                            type="button"
                            key={opt.value}
                            onClick={() => {
                              if (!isDisabled && !editingRuntime) {
                                setFormData((p) => ({ ...p, cloudProvider: opt.value, runtimeService: '' }));
                              }
                            }}
                            disabled={isDisabled || !!editingRuntime}
                            className={`p-3 rounded-xl border text-left transition-all ${
                              formData.cloudProvider === opt.value
                                ? 'border-primary bg-primary/10 ring-1 ring-primary/30'
                                : isDisabled
                                  ? 'border-border/30 bg-muted/20 hover:bg-muted/30 opacity-50 cursor-not-allowed'
                                  : 'border-border hover:border-primary/40 hover:bg-muted/40'
                            }`}
                          >
                            <div className="flex items-center gap-2 mb-1">
                              <opt.icon className={`h-4 w-4 ${
                                formData.cloudProvider === opt.value ? 'text-primary' : isDisabled ? 'text-muted-foreground' : 'text-primary'
                              }`} />
                              <p className={`text-xs font-semibold ${
                                isDisabled ? 'text-muted-foreground' : 'text-foreground'
                              }`}>{opt.label}</p>
                            </div>
                            <p className={`text-[10px] ${
                              isDisabled ? 'text-muted-foreground/60' : 'text-muted-foreground'
                            }`}>
                              {isDisabled ? 'Coming Soon' : opt.description}
                            </p>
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
                        onValueChange={(v) => setFormData((p) => ({ ...p, runtimeService: v }))}
                        disabled={!!editingRuntime}
                      >
                        <SelectTrigger className="bg-background h-9 text-sm">
                          <SelectValue
                            placeholder={tr('settings.runtime.selectService', { defaultValue: 'Select runtime service' })}
                          />
                        </SelectTrigger>
                        <SelectContent className="bg-card">
                          {formData.cloudProvider === 'aws' ? (
                            AWS_RUNTIME_OPTIONS.map((opt) => (
                              <SelectItem key={opt.value} value={opt.value}>
                                {opt.label}
                              </SelectItem>
                            ))
                          ) : (
                            (MANAGED_RUNTIME_MAP[formData.cloudProvider] || []).map((runtimeValue) => {
                              const opt = RUNTIME_OPTIONS.find((item) => item.value === runtimeValue);
                              if (!opt) return null;
                              return (
                                <SelectItem key={opt.value} value={opt.value}>
                                  {opt.label}
                                </SelectItem>
                              );
                            })
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </>
              )}

              {formData.runtimeType === 'common' && (
                <>
                  <div className="space-y-1.5">
                    <Label className="text-xs">
                      Common Runtime Type <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      value={formData.commonRuntimeType}
                      onChange={(e) => setFormData((p) => ({ ...p, commonRuntimeType: e.target.value }))}
                      placeholder="E.g. External"
                      className="h-9 text-sm"
                      disabled={!!editingRuntime}
                    />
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
                    {JSON.stringify(
                      jsonPairs.reduce((acc, pair) => {
                        if (pair.key.trim()) {
                          acc[pair.key] = pair.value;
                        }
                        return acc;
                      }, {}),
                      null,
                      2
                    )}
                  </pre>
                </div>

                <div className="flex items-center gap-2 pt-3">
                  <Button type="button" onClick={downloadJson} className="gap-2" size="sm">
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
                <div className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {submitError}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <Button
                  type="button"
                  onClick={handleRegister}
                  disabled={
                    savingRuntime ||
                    !formData.runtimeName ||
                    !formData.description ||
                    (formData.runtimeType === 'managed'
                      ? !formData.runtimeService || !formData.cloudProvider
                      : !formData.namespace || !formData.commonRuntimeType)
                  }
                  className="gap-2"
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
                      {tr('settings.runtime.serviceColumn', { defaultValue: 'Runtime Service' })}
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

                <tbody>
                  {runtimeRows}
                </tbody>
              </table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}