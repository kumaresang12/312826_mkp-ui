import * as React from 'react';
import { useState } from 'react';
import { 
  Server, Plus, Cloud, Cpu,Save
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useTranslation } from "react-i18next";

/** @typedef {'langgraph'|'crewai'|'autogen'|'semantic-kernel'|'custom'} RuntimeType */
/** @typedef {'aws'|'azure'|'gcp'|'aws-native'|'azure-native'|'gcp-native'} CloudProvider */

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

const MOCK_RUNTIMES = [
  { id: '1', name: 'Grid LangGraph Prod', runtime: 'langgraph', cloud: 'aws', region: 'us-east-1', endpoint: 'https://lg-grid.prod.internal', status: 'active', registeredAt: '2025-12-10' },
  { id: '2', name: 'Safety CrewAI Staging', runtime: 'crewai', cloud: 'azure', region: 'westeurope', endpoint: 'https://crew-safety.staging.internal', status: 'active', registeredAt: '2026-01-15' },
  { id: '3', name: 'Finance AutoGen', runtime: 'autogen', cloud: 'gcp-native', region: 'us-central1', endpoint: 'https://ag-fin.vertex.internal', status: 'provisioning', registeredAt: '2026-02-28' },
];

export function RuntimeSettings() {
  const [runtimes, setRuntimes] = useState(MOCK_RUNTIMES);
  const [registering, setRegistering] = useState(false);
  const [formData, setFormData] = useState({ name: '', runtime: '', cloud: '', region: '', endpoint: '' });
  const { t: tr } = useTranslation();

  const handleRegister = () => {
    if (!formData.name || !formData.runtime || !formData.cloud || !formData.region) return;
    const newEntry = {
      id: Date.now().toString(),
      name: formData.name,
      runtime: formData.runtime,
      cloud: formData.cloud,
      region: formData.region,
      endpoint: formData.endpoint || `https://${formData.name.toLowerCase().replace(/\s+/g, '-')}.internal`,
      status: 'provisioning',
      registeredAt: new Date().toISOString().split('T')[0],
    };
    setRuntimes(prev => [...prev, newEntry]);
    setFormData({ name: '', runtime: '', cloud: '', region: '', endpoint: '' });
    setRegistering(false);
  };

  const removeRuntime = (id) => setRuntimes(prev => prev.filter(r => r.id !== id));

  const statusColors = {
    active: 'bg-green-500/10 text-green-600 border-green-500/20',
    provisioning: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20',
    error: 'bg-destructive/10 text-destructive border-destructive/20',
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Server className="h-5 w-5" />
                {tr("settings.runtime.title", { defaultValue: "Runtime Registration" })}
              </CardTitle>
              <CardDescription>
                {tr("settings.runtime.subtitle", { defaultValue: "Register and manage AI agent runtimes across cloud providers" })}
              </CardDescription>
            </div>
            {!registering && (
              <Button onClick={() => setRegistering(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                {tr("settings.runtime.registerRuntime", { defaultValue: "Register Runtime" })}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {registering && (
            <div className="rounded-xl border-2 border-dashed border-primary/30 p-5 space-y-4 bg-primary/5">
              <p className="text-sm font-semibold text-foreground">{tr("settings.runtime.newRegistration", { defaultValue: "New Runtime Registration" })}</p>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">{tr("settings.runtime.runtimeName", { defaultValue: "Runtime Name" })}</Label>
                  <Input value={formData.name} onChange={e => setFormData(p => ({ ...p, name: e.target.value }))} placeholder={tr("settings.runtime.runtimeNamePlaceholder", { defaultValue: "e.g. Grid LangGraph Prod" })} className="h-9 text-sm" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{tr("settings.runtime.endpointOptional", { defaultValue: "Endpoint URL (optional)" })}</Label>
                  <Input value={formData.endpoint} onChange={e => setFormData(p => ({ ...p, endpoint: e.target.value }))} placeholder={tr("settings.runtime.endpointPlaceholder", { defaultValue: "https://..." })} className="h-9 text-sm" />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-medium">{tr("settings.runtime.framework", { defaultValue: "Runtime Framework" })}</Label>
                <div className="grid grid-cols-5 gap-2">
                  {RUNTIME_OPTIONS.map(opt => (
                    <button key={opt.value} onClick={() => setFormData(p => ({ ...p, runtime: opt.value }))}
                      className={`p-3 rounded-xl border text-center transition-all ${formData.runtime === opt.value ? 'border-primary bg-primary/10 ring-1 ring-primary/30' : 'border-border hover:border-primary/40 hover:bg-muted/40'}`}>
                      <Cpu className="h-5 w-5 mx-auto mb-1.5 text-primary" />
                      <p className="text-xs font-semibold text-foreground">{opt.label}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{opt.description}</p>
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-medium">{tr("settings.runtime.cloudProvider", { defaultValue: "Cloud Provider" })}</Label>
                <div className="grid grid-cols-3 gap-2">
                  {CLOUD_OPTIONS.map(opt => (
                    <button key={opt.value} onClick={() => setFormData(p => ({ ...p, cloud: opt.value, region: '' }))}
                      className={`p-3 rounded-xl border text-left transition-all ${formData.cloud === opt.value ? 'border-primary bg-primary/10 ring-1 ring-primary/30' : 'border-border hover:border-primary/40 hover:bg-muted/40'}`}>
                      <div className="flex items-center gap-2 mb-1">
                        <opt.icon className="h-4 w-4 text-primary" />
                        <p className="text-xs font-semibold text-foreground">{opt.label}</p>
                      </div>
                      <p className="text-[10px] text-muted-foreground">{opt.description}</p>
                    </button>
                  ))}
                </div>
              </div>
              {formData.cloud && (
                <div className="space-y-1.5">
                  <Label className="text-xs">{tr("common.region", { defaultValue: "Region" })}</Label>
                  <Select value={formData.region} onValueChange={v => setFormData(p => ({ ...p, region: v }))}>
                    <SelectTrigger className="bg-background h-9 text-sm"><SelectValue placeholder={tr("settings.runtime.selectRegion", { defaultValue: "Select region" })} /></SelectTrigger>
                    <SelectContent className="bg-card">
                      {(REGION_MAP[formData.cloud] || []).map(r => (
                        <SelectItem key={r} value={r}>{r}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="flex gap-2 pt-2">
                <Button onClick={handleRegister} disabled={!formData.name || !formData.runtime || !formData.cloud || !formData.region} className="gap-2">
                  <Plus className="h-4 w-4" />
                  {tr("common.register", { defaultValue: "Register" })}
                </Button>
                <Button variant="ghost" onClick={() => { setRegistering(false); setFormData({ name: '', runtime: '', cloud: '', region: '', endpoint: '' }); }}>{tr("common.cancel", { defaultValue: "Cancel" })}</Button>
              </div>
            </div>
          )}
          <div className="space-y-2">
            <Label className="text-sm font-medium">{tr("settings.runtime.registeredRuntimes", { defaultValue: "Registered Runtimes ({{value}})", value: runtimes.length })}</Label>
            <div className="rounded-xl border border-border overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">{tr("common.name", { defaultValue: "Name" })}</th>
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">{tr("settings.runtime.runtimeColumn", { defaultValue: "Runtime" })}</th>
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">{tr("settings.runtime.cloudColumn", { defaultValue: "Cloud" })}</th>
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">{tr("common.region", { defaultValue: "Region" })}</th>
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">{tr("common.status", { defaultValue: "Status" })}</th>
                    <th className="text-left p-3 text-xs font-medium text-muted-foreground">{tr("settings.runtime.registeredColumn", { defaultValue: "Registered" })}</th>
                    <th className="p-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {runtimes.map(rt => (
                    <tr key={rt.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                      <td className="p-3">
                        <p className="text-xs font-semibold text-foreground">{rt.name}</p>
                        <p className="text-[10px] text-muted-foreground truncate max-w-[200px]">{rt.endpoint}</p>
                      </td>
                      <td className="p-3">
                        <Badge variant="outline" className="text-[10px]">{RUNTIME_OPTIONS.find(o => o.value === rt.runtime)?.label}</Badge>
                      </td>
                      <td className="p-3">
                        <Badge variant="secondary" className="text-[10px]">{CLOUD_OPTIONS.find(o => o.value === rt.cloud)?.label}</Badge>
                      </td>
                      <td className="p-3 text-xs text-muted-foreground">{rt.region}</td>
                      <td className="p-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${statusColors[rt.status]}`}>
                          {rt.status === 'active' && <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5" />}
                          {rt.status === 'provisioning' && <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 mr-1.5 animate-pulse" />}
                          {rt.status === 'error' && <span className="w-1.5 h-1.5 rounded-full bg-destructive mr-1.5" />}
                          {tr(`settings.runtime.status.${rt.status}`, { defaultValue: rt.status.charAt(0).toUpperCase() + rt.status.slice(1) })}
                        </span>
                      </td>
                      <td className="p-3 text-xs text-muted-foreground">{rt.registeredAt}</td>
                      <td className="p-3">
                        <button onClick={() => removeRuntime(rt.id)} className="text-destructive hover:text-destructive/80 transition-colors p-1" title={tr("common.remove", { defaultValue: "Remove" })}>
                          <Plus className="h-3.5 w-3.5 rotate-45" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </CardContent>
      </Card>
      <div className="flex justify-end">
        <Button
          className="gap-2"
          style={{ opacity: 0.5, cursor: "not-allowed" }}
        >
          <Save className="h-4 w-4" />
          Save Runtime Settings
        </Button>
      </div>
    </div>
  );
}
