// Domain models for the Tiered Marketplace UI.
// These mirror the canonical `federated_asset` / `tenant_connection` shapes
// from the architecture spec. Adjust field names to match your API responses.

export type AssetType = 'agent' | 'mcp' | 'skill' | 'workflow';

export type SyncState = 'ok' | 'warn' | 'err' | 'off';
// ok = live & synced, warn = sync lag, err = auth/connection error, off = disabled

export type LifecycleState =
  | 'active'
  | 'updated'      // version bumped at source (transient UI state)
  | 'pending'      // awaiting approval (Review-first tenants)
  | 'deprecated'
  | 'removed';     // tombstoned at source

export type TrustTier = 'trusted' | 'review';
export type SyncSchedule = 'live' | 'scheduled' | 'stream'; // stream = Kafka topic

export interface Tenant {
  id: string;
  key: string;                 // sap | oracle | pega ...
  name: string;
  abbr: string;                // 2-letter logo text
  color: string;               // brand color (hex)
  enabled: boolean;
  sync: SyncState;
  statusLabel: string;         // "Live · synced 2 min ago"
  assetCount: number;
  categoryCount: number;
  typeCounts: Record<AssetType, number>;
  mcpEndpoint: string;
  authMethod: string;          // "OIDC · Keycloak"
  trustTier: TrustTier;
  syncSchedule: SyncSchedule;
  lastSyncAt?: string;         // ISO
}

export interface CategoryNode {
  name: string;
  level: number;               // 1..n (L1–Ln)
  count: number;               // assets under this node
  children: CategoryNode[];
}

export interface Asset {
  urn: string;                 // urn:rai:{tenant}:{type}:{remoteId}
  tenantKey: string;
  name: string;
  description: string;
  type: AssetType;
  categoryPath: string[];      // ["Finance & Risk","Billing","Invoicing"]
  version: string;
  previousVersion?: string;    // set transiently on an update to show old → new
  status: LifecycleState;
  enabled: boolean;            // shown in catalog?
  rating?: number;
  users?: number;
  successorUrn?: string;       // for deprecated assets
}

export interface ChangeEvent {
  id: string;
  action: 'updated' | 'new' | 'deprecated' | 'deleted' | 'approved';
  assetName: string;
  detail: string;              // "v2.3 → v2.4"
  at: string;                  // ISO
}

export interface TaxonomySuggestion {
  tenantCategoryPath: string[];
  suggestedNodeId: string;
  suggestedNodeLabel: string;
  confidence: number;          // 0..1
}

// Catalog page (end-user) card shape — a projection of Asset + source badge.
export interface CatalogCard extends Asset {
  sourceLabel: string;         // "SAP", "PPL (org)"
  sourceColor: string;
  domain: string;              // display domain tag e.g. "Finance"
  flag?: 'used' | 'new' | 'trending' | null;
}
