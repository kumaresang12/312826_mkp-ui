import * as React from 'react';
import { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client/react';
import { useSelector } from 'react-redux';
import {
  Server, Plus, Cloud, Cpu, Save, Edit2
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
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
  { value: 'custom', label: 'Custom Runtime', description: 'Bring your own runtime' },
];

const CLOUD_OPTIONS = [
  { value: 'aws', label: 'AWS', icon: Cloud, description: 'Amazon Web Services (managed)' },
  { value: 'azure', label: 'Azure', icon: Cloud, description: 'Microsoft Azure (managed)' },
  { value: 'gcp', label: 'GCP', icon: Cloud, description: 'Google Cloud Platform (managed)' },
  { value: 'aws-native', label: 'AWS Native', icon: Server, description: 'AWS Bedrock + Lambda native' },
  { value: 'azure-native', label: 'Azure Native', icon: Server, description: 'Azure AI + Functions native' },
  { value: 'gcp-native', label: 'GCP Native', icon: Server, description: 'Vertex AI + Cloud Run native' },
];

const REGION_MAP = {
  aws: ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-southeast-1'],
  azure: ['eastus', 'westeurope', 'southeastasia', 'centralindia'],
  gcp: ['us-central1', 'europe-west1', 'asia-east1', 'australia-southeast1'],
  'aws-native': ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-southeast-1'],
  'azure-native': ['eastus', 'westeurope', 'southeastasia', 'centralindia'],
  'gcp-native': ['us-central1', 'europe-west1', 'asia-east1', 'australia-southeast1'],
};

const INITIAL_FORM_DATA = {
  name: '',
  runtime: '',
  cloud: '',
  region: '',
  endpoint: '',
  description: '',
  status: 'ACTIVE',
  isActive: true,
};

export function RuntimeSettings() {
  const [registering, setRegistering] = useState(false);
  const [editingRuntime, setEditingRuntime] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [submitError, setSubmitError] = useState('');
  const { t: tr } = useTranslation();
  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);

  const { data, loading, error, refetch } = useQuery(FETCH_RUNTIMES, {
    variables: {lang: selectedLanguage},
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
      name: runtime.runtimeName || '',
      endpoint: runtime.endpoint || '',
      description: runtime.description || '',
      runtime: runtime.runtimeFrameworkName || '',
      cloud: runtime.cloudProvider ? runtime.cloudProvider.toLowerCase() : '',
      region: runtime.region || '',
      status: runtime.status || 'ACTIVE',
      isActive: runtime.isActive === undefined ? true : runtime.isActive,
    });
  };

  const handleRegister = async () => {
    setSubmitError('');

    if (!formData.name || !formData.runtime || !formData.cloud || !formData.region) {
      setSubmitError(
        tr('settings.runtime.errors.requiredFields', {
          defaultValue: 'Please fill all required fields.',
        })
      );
      return;
    }

    if (editingRuntime) {
      try {
        const response = await updateRuntime({
          variables: {
            runtimeId: Number(editingRuntime.runtimeId),
            input: {
              runtimeName: formData.name,
              endpoint: formData.endpoint || '',
              description: formData.description || '',
              runtimeFrameworkName: formData.runtime,
              cloudProvider: formData.cloud.toUpperCase(),
              region: formData.region,
              status: formData.status,
              isActive: formData.isActive,
            },
          },
        });

        const result = response?.data?.updateRuntime;

        if (result?.statusCode === 200 || result?.statusCode === 201) {
          await refetch();
          resetForm();
          setRegistering(false);
          return;
        }

        setSubmitError(
          result?.statusMessage ||
            tr('settings.runtime.errors.failedToUpdate', {
              defaultValue: 'Failed to update runtime.',
            })
        );
        console.error('Update runtime failed:', result?.statusMessage);
        return;
      } catch (err) {
        const graphQLError =
          err?.graphQLErrors?.[0]?.message ||
          err?.networkError?.message ||
          err?.message ||
          tr('settings.runtime.errors.updateUnexpected', {
            defaultValue: 'Something went wrong while updating runtime.',
          });
        setSubmitError(graphQLError);
        console.error('Update runtime error:', err);
        return;
      }
    }

    try {
      const response = await addRuntime({
        variables: {
          input: {
            runtimeName: formData.name,
            endpoint: formData.endpoint || '',
            description: formData.description || '',
            runtimeFrameworkName: formData.runtime,
            cloudProvider: formData.cloud.toUpperCase(),
            region: formData.region,
            status: formData.status,
            isActive: formData.isActive,
          },
        },
      });

      const result = response?.data?.addRuntime;

      if (result?.statusCode === 200 || result?.statusCode === 201) {
        await refetch();
        resetForm();
        setRegistering(false);
      } else {
        setSubmitError(
          result?.statusMessage ||
            tr('settings.runtime.errors.failedToRegister', {
              defaultValue: 'Failed to register runtime.',
            })
        );
        console.error('Add runtime failed:', result?.statusMessage);
      }
    } catch (err) {
      const graphQLError =
        err?.graphQLErrors?.[0]?.message ||
        err?.networkError?.message ||
        err?.message ||
        tr('settings.runtime.errors.registerUnexpected', {
          defaultValue: 'Something went wrong while registering runtime.',
        });
      setSubmitError(graphQLError);
      console.error('Add runtime error:', err);
    }
  };

  const removeRuntime = (id) => {
    console.log('Remove runtime:', id);
  };

  const statusColors = {
    ACTIVE: 'bg-green-500/10 text-green-600 border-green-500/20',
    INACTIVE: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20',
    ERROR: 'bg-destructive/10 text-destructive border-destructive/20',
  };

  const formatDate = (date) => {
    if (!date) return '-';
    return new Date(date).toISOString().split('T')[0];
  };

  const getRuntimeStatusLabel = (status) => {
    const normalized = String(status || '').toUpperCase();
    if (normalized === 'ACTIVE') {
      return tr('settings.runtime.status.active', { defaultValue: 'Active' });
    }
    if (normalized === 'INACTIVE') {
      return tr('settings.runtime.status.inactive', { defaultValue: 'Inactive' });
    }
    if (normalized === 'ERROR') {
      return tr('settings.runtime.status.error', { defaultValue: 'Error' });
    }
    return status || '-';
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
        <td colSpan={7} className="p-4 text-sm text-muted-foreground text-center">
          {tr('settings.runtime.loadingRuntimes', { defaultValue: 'Loading runtimes...' })}
        </td>
      </tr>
    );
  } else if (error) {
    runtimeRows = (
      <tr>
        <td colSpan={7} className="p-4 text-sm text-destructive text-center">
          {tr('settings.runtime.errors.failedToLoadRuntimes', {
            defaultValue: 'Failed to load runtimes',
          })}
        </td>
      </tr>
    );
  } else if (runtimes.length === 0) {
    runtimeRows = (
      <tr>
        <td colSpan={7} className="p-4 text-sm text-muted-foreground text-center">
          {tr('settings.runtime.messages.noRuntimesFound', {
            defaultValue: 'No runtimes found',
          })}
        </td>
      </tr>
    );
  } else {
    runtimeRows = runtimes.map((rt) => (
      <tr
        key={rt.runtimeId}
        className="border-b border-border/50 hover:bg-muted/20 transition-colors"
      >
        <td className="p-3">
          <p className="text-xs font-semibold text-foreground">{rt.runtimeName}</p>
          <p className="text-[10px] text-muted-foreground truncate max-w-[200px]">{rt.endpoint}</p>
        </td>

        <td className="p-3">
          <Badge variant="outline" className="text-[10px]">{rt.runtimeFrameworkName || '-'}</Badge>
        </td>

        <td className="p-3">
          <Badge variant="secondary" className="text-[10px]">{rt.cloudProvider || '-'}</Badge>
        </td>

        <td className="p-3 text-xs text-muted-foreground">{rt.region || '-'}</td>

        <td className="p-3">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${
              statusColors[rt.status] || 'bg-muted text-muted-foreground border-border'
            }`}
          >
            {rt.status === 'ACTIVE' && (
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5" />
            )}
            {rt.status === 'INACTIVE' && (
              <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 mr-1.5" />
            )}
            {rt.status === 'ERROR' && (
              <span className="w-1.5 h-1.5 rounded-full bg-destructive mr-1.5" />
            )}
            {getRuntimeStatusLabel(rt.status)}
          </span>
        </td>

        <td className="p-3 text-xs text-muted-foreground">{formatDate(rt.createdAt)}</td>

        <td className="p-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleEditRuntime(rt)}
            className="text-primary hover:text-primary/80 transition-colors p-1"
            title={tr('common.edit', { defaultValue: 'Edit' })}
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => removeRuntime(rt.runtimeId)}
            className="text-destructive hover:text-destructive/80 transition-colors p-1"
            title={tr('common.remove', { defaultValue: 'Remove' })}
          >
            <Plus className="h-3.5 w-3.5 rotate-45" />
          </button>
        </td>
      </tr>
    ));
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
              <div className="space-y-2">
                <Label className="text-xs font-medium">
                  {tr('settings.runtime.cloudProvider', { defaultValue: 'Cloud Provider' })}
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  {CLOUD_OPTIONS.map((opt) => (
                    <button
                      type="button"
                      key={opt.value}
                      onClick={() => setFormData((p) => ({ ...p, cloud: opt.value, region: '' }))}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        formData.cloud === opt.value
                          ? 'border-primary bg-primary/10 ring-1 ring-primary/30'
                          : 'border-border hover:border-primary/40 hover:bg-muted/40'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <opt.icon className="h-4 w-4 text-primary" />
                        <p className="text-xs font-semibold text-foreground">{opt.label}</p>
                      </div>
                      <p className="text-[10px] text-muted-foreground">
                        {tr(`settings.runtime.cloudProviders.${opt.value}.description`, {
                          defaultValue: opt.description,
                        })}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {formData.cloud && (
                <div className="space-y-1.5">
                  <Label className="text-xs">
                    {tr('common.region', { defaultValue: 'Region' })}
                  </Label>
                  <Select
                    value={formData.region}
                    onValueChange={(v) => setFormData((p) => ({ ...p, region: v }))}
                  >
                    <SelectTrigger className="bg-background h-9 text-sm">
                      <SelectValue
                        placeholder={tr('settings.runtime.selectRegion', { defaultValue: 'Select region' })}
                      />
                    </SelectTrigger>
                    <SelectContent className="bg-card">
                      {(REGION_MAP[formData.cloud] || []).map((r) => (
                        <SelectItem key={r} value={r}>
                          {r}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {submitError && (
                <div className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {submitError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">
                    {tr('settings.runtime.runtimeName', { defaultValue: 'Runtime Name' })}
                  </Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                    placeholder={tr('settings.runtime.runtimeNamePlaceholder', {
                      defaultValue: 'e.g. Grid LangGraph Prod',
                    })}
                    className="h-9 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">
                    {tr('settings.runtime.endpointOptional', {
                      defaultValue: 'Endpoint URL (optional)',
                    })}
                  </Label>
                  <Input
                    value={formData.endpoint}
                    onChange={(e) => setFormData((p) => ({ ...p, endpoint: e.target.value }))}
                    placeholder={tr('settings.runtime.endpointPlaceholder', { defaultValue: 'https://...' })}
                    className="h-9 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">
                  {tr('common.description', { defaultValue: 'Description' })}
                </Label>
                <Input
                  value={formData.description}
                  onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                  placeholder={tr('settings.runtime.descriptionPlaceholder', {
                    defaultValue: 'Enter runtime description',
                  })}
                  className="h-9 text-sm"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium">
                  {tr('settings.runtime.framework', { defaultValue: 'Runtime Framework' })}
                </Label>
                <div className="grid grid-cols-5 gap-2">
                  {RUNTIME_OPTIONS.map((opt) => (
                    <button
                      type="button"
                      key={opt.value}
                      onClick={() => setFormData((p) => ({ ...p, runtime: opt.label }))}
                      className={`p-3 rounded-xl border text-center transition-all ${
                        formData.runtime === opt.label
                          ? 'border-primary bg-primary/10 ring-1 ring-primary/30'
                          : 'border-border hover:border-primary/40 hover:bg-muted/40'
                      }`}
                    >
                      <Cpu className="h-5 w-5 mx-auto mb-1.5 text-primary" />
                      <p className="text-xs font-semibold text-foreground">{opt.label}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {tr(`settings.runtime.frameworks.${opt.value}.description`, {
                          defaultValue: opt.description,
                        })}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              

              <div className="flex gap-2 pt-2">
                <Button
                  type="button"
                  onClick={handleRegister}
                  disabled={!formData.name || !formData.runtime || !formData.cloud || !formData.region || savingRuntime}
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
                      {tr('settings.runtime.runtimeColumn', { defaultValue: 'Runtime' })}
                    </th>
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">
                      {tr('settings.runtime.cloudColumn', { defaultValue: 'Cloud' })}
                    </th>
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">
                      {tr('common.region', { defaultValue: 'Region' })}
                    </th>
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">
                      {tr('common.status', { defaultValue: 'Status' })}
                    </th>
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">
                      {tr('settings.runtime.registeredColumn', { defaultValue: 'Registered' })}
                    </th>
                    <th className="p-3"></th>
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

      {/* <div className="flex justify-end">
        <Button
          type="button"
          className="gap-2"
          style={{ opacity: 0.5, cursor: 'not-allowed' }}
          disabled
        >
          <Save className="h-4 w-4" />
          Save Runtime Settings
        </Button>
      </div> */}
    </div>
  );
}