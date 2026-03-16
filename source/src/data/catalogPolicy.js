export const DEFAULT_CATALOG_POLICY = [
  // Media
  { key: 'cover_image', label: 'Cover Image', description: 'Primary image or screenshot of the asset', category: 'media', mandatory: true, enabled: true },
  { key: 'gallery_images', label: 'Gallery Images', description: 'Additional screenshots or visual previews', category: 'media', mandatory: false, enabled: true },
  { key: 'demo_video', label: 'Demo Video', description: 'Video walkthrough or demonstration', category: 'media', mandatory: false, enabled: true },
  { key: 'architecture_diagram', label: 'Architecture Diagram', description: 'Technical architecture or flow diagram', category: 'media', mandatory: false, enabled: true },

  // Documentation
  { key: 'wiki', label: 'Wiki / Documentation', description: 'Detailed documentation or wiki page link', category: 'documentation', mandatory: true, enabled: true },
  { key: 'how_to_use', label: 'How to Use Guide', description: 'Step-by-step usage instructions', category: 'documentation', mandatory: true, enabled: true },
  { key: 'api_reference', label: 'API Reference', description: 'API endpoints and parameter documentation', category: 'documentation', mandatory: false, enabled: true },
  { key: 'changelog', label: 'Changelog', description: 'Version history and release notes', category: 'documentation', mandatory: false, enabled: false },
  { key: 'faq', label: 'FAQ', description: 'Frequently asked questions', category: 'documentation', mandatory: false, enabled: false },

  // Metrics
  { key: 'roi_metrics', label: 'ROI Metrics', description: 'Expected return on investment calculations', category: 'metrics', mandatory: true, enabled: true },
  { key: 'usage_analytics', label: 'Usage Analytics Config', description: 'Analytics tracking and usage reporting setup', category: 'metrics', mandatory: true, enabled: true },
  { key: 'sla_definition', label: 'SLA Definition', description: 'Service level agreement and uptime commitments', category: 'metrics', mandatory: false, enabled: true },
  { key: 'cost_model', label: 'Cost Model', description: 'Pricing and cost-per-invocation details', category: 'metrics', mandatory: true, enabled: true },

  // Metadata
  { key: 'tags', label: 'Tags & Keywords', description: 'Searchable tags for discovery', category: 'metadata', mandatory: true, enabled: true },
  { key: 'owner_contact', label: 'Owner Contact', description: 'Maintainer or team contact information', category: 'metadata', mandatory: true, enabled: true },
  { key: 'support_channel', label: 'Support Channel', description: 'Slack channel, email, or ticketing link', category: 'metadata', mandatory: false, enabled: true },
  { key: 'related_assets', label: 'Related Assets', description: 'Links to related agents, MCPs, or tools', category: 'metadata', mandatory: false, enabled: false },
];

export const POLICY_CATEGORIES = [
  { key: 'media', label: 'Media & Visuals', icon: 'image' },
  { key: 'documentation', label: 'Documentation', icon: 'file-text' },
  { key: 'metrics', label: 'Metrics & Analytics', icon: 'bar-chart' },
  { key: 'metadata', label: 'Metadata', icon: 'tag' },
];
