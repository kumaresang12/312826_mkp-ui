// Mock data for marketplace
export const SIDEBAR_ITEMS = [
  { id: 'agent', icon: 'agent', label: 'Agent' },
  { id: 'home', icon: 'home', label: 'Home' },
  { id: 'check', icon: 'check', label: 'Check' },
  { id: 'grid', icon: 'grid', label: 'Grid', isActive: true },
  { id: 'chip', icon: 'chip', label: 'Chip' },
  { id: 'speaker', icon: 'speaker', label: 'Speaker' },
  { id: 'layer', icon: 'layer', label: 'Layer' },
];

export const SIDEBAR_FOOTER_ITEMS = [
  { id: 'user', icon: 'user', label: 'User' },
];

export const ICON_MAP = {
  agent: 'index/agent.svg',
  home: 'index/home.svg',
  check: 'index/check.svg',
  grid: 'index/grid.svg',
  chip: 'index/chip.svg',
  speaker: 'index/speaker.svg',
  layer: 'index/layer.svg',
  user: 'index/user.svg',
};

export const CATEGORY_ICONS = {
  engineering: 'engineering.svg',
  electrical: 'electrical.svg',
  heirarchy: 'heirarchy.svg',
  'high-volt': 'high-volt.svg',
  substations: 'substations.svg',
  relays: 'relays.svg',
  breakers: 'breakers.svg',
  lines: 'lines.svg',
  'mid-volt': 'mid-volt.svg',
  mechanical: 'mechanical.svg',
  civil: 'civil.svg',
  customer: 'customer.svg',
  field: 'field.svg',
  finance: 'finance.svg',
  grid: 'grid.svg',
  it: 'it.svg',
};

export const NAV_ICONS = {
  marketplace: 'marketplace.svg',
  myagents: 'my-agent.svg',
  register: 'register.svg',
};

export const MARKETPLACE_ICONS = {
  speed: 'speed.svg',
  scale: 'scale.svg',
  control: 'control.svg',
};

export const MARKETPLACE_CATEGORY_ICONS = {
  analytics: 'analytics.svg',
  data: 'data.svg',
  sales: 'sales.svg',
  solution: 'solution.svg',
  technology: 'technology.svg',
  tool: 'tool.svg',
  commerce: 'commerce.svg',
  business: 'business.svg',
};

export const SUBBAR_NAVIGATION = [
  { id: 'marketplace', label: 'Marketplace', icon: 'marketplace', isActive: true, route: '/riai-marketplace' },
  { id: 'myagents', label: 'My Agents', icon: 'my-agent' },
  { id: 'register', label: 'Register and Activate', icon: 'register' },
];

export const CATEGORIES_TREE = {
  name: 'PPL Functions',
  items: [
    {
      name: 'Engineering',
      icon: 'engineering',
      children: [
        {
          name: 'Electrical',
          icon: 'electrical',
          children: [
            {
              name: 'Transmission',
              icon: 'heirarchy',
              children: [
                {
                  name: 'High Voltage',
                  icon: 'high-volt',
                  children: [
                    {
                      name: 'Substations',
                      icon: 'substations',
                      children: [
                        { name: 'Protection Relays', icon: 'relays', isLeaf: true },
                        { name: 'Breakers & Switches', icon: 'breakers', isLeaf: true },
                      ],
                    },
                    { name: 'Overhead Lines', icon: 'lines', isLeaf: true },
                  ],
                },
                { name: 'Medium Voltage', icon: 'mid-volt', isLeaf: true },
              ],
            },
            { name: 'Distribution', icon: 'heirarchy', isLeaf: true },
          ],
        },
        { name: 'Mechanical', icon: 'mechanical', isLeaf: true },
        { name: 'Civil', icon: 'civil', isLeaf: true },
      ],
    },
    {
      name: 'Customer Service',
      icon: 'customer',
      isCollapsed: true,
      children: [{ name: 'Customer Service', icon: 'customer', isLeaf: true }],
    },
    {
      name: 'Field Services',
      icon: 'field',
      isCollapsed: true,
      children: [{ name: 'Field Services', icon: 'field', isLeaf: true }],
    },
    {
      name: 'Finance',
      icon: 'finance',
      isCollapsed: true,
      children: [{ name: 'Finance', icon: 'finance', isLeaf: true }],
    },
    {
      name: 'Grid Operations',
      icon: 'grid',
      isCollapsed: true,
      children: [{ name: 'Grid Operations', icon: 'grid', isLeaf: true }],
    },
    {
      name: 'IT',
      icon: 'it',
      isCollapsed: true,
      children: [{ name: 'IT', icon: 'it', isLeaf: true }],
    },
  ],
};

export const OTHER_CATEGORIES = [
  {
    name: 'Accenture Skills',
    icon: 'mechanical',
    children: [{ name: 'Accenture Skills Container', icon: 'mechanical', isLeaf: true }],
  },
  {
    name: 'Accenture Tools',
    icon: 'mechanical',
    children: [{ name: 'Accenture Tools Container', icon: 'mechanical', isLeaf: true }],
  },
  {
    name: 'PPL System',
    icon: 'mechanical',
    children: [{ name: 'PPL System Container', icon: 'mechanical', isLeaf: true }],
  },
  {
    name: 'Service Areas',
    icon: 'mechanical',
    children: [{ name: 'Service Areas Container', icon: 'mechanical', isLeaf: true }],
  },
  {
    name: 'SAP BOB',
    icon: 'mechanical',
    children: [{ name: 'SAP BOB container', icon: 'mechanical', isLeaf: true }],
  },
];

export const FEATURED_ASSETS = [
  {
    id: 1,
    category: 'HR',
    title: 'Talent Matcher',
    description: 'Matches project requirements with internal talent and skills',
    type: 'Agent',
    source: 'SAP',
    version: 'v1.2',
    rating: 4.0,
    isSecured: true,
    isVerified: true,
    trend: null,
  },
  {
    id: 2,
    category: 'Sales',
    title: 'Delivery Tracker',
    description: 'Monitors delivery progress, risks, and generates leadership reports',
    type: 'Agent',
    source: 'SAP',
    version: 'v1.2',
    rating: 4.0,
    isSecured: true,
    isVerified: true,
    trend: 'Used in your team',
  },
  {
    id: 3,
    category: 'Analytics',
    title: 'Data Story Writer',
    description: 'Converts analytics outputs into executive-ready narratives',
    type: 'Agent',
    source: 'SAP',
    version: 'v1.2',
    rating: 4.0,
    isSecured: true,
    isVerified: true,
    trend: null,
  },
  {
    id: 4,
    category: 'Data',
    title: 'Global Data Retrieval Assistant',
    description: 'Fetches structured and unstructured data across enterprise systems',
    type: 'Agent',
    source: 'SAP',
    version: 'v1.2',
    rating: 4.0,
    isSecured: true,
    isVerified: true,
    trend: null,
  },
  {
    id: 5,
    category: 'Supply chain',
    title: 'Supply Chain Intelligence',
    description: 'Aggregates supply chain signals and generates operational insights',
    type: 'Agent',
    source: 'SAP',
    version: 'v1.2',
    rating: 4.0,
    isSecured: true,
    isVerified: true,
    trend: null,
  },
  {
    id: 6,
    category: 'Sales',
    title: 'RFP Response Builder',
    description: 'Generates tailored RFP responses for client opportunities',
    type: 'Agent',
    source: 'SAP',
    version: 'v1.2',
    rating: 4.0,
    isSecured: true,
    isVerified: true,
    trend: 'Trending',
  },
  {
    id: 7,
    category: 'Platform',
    title: 'Knowledge Gateway',
    description: 'Connects approved enterprise tools through a managed MCP endpoint.',
    type: 'MCP',
    source: 'Internal',
    version: 'v1.0',
    rating: 4.1,
    isSecured: true,
    isVerified: true,
    trend: null,
  },
  {
    id: 8,
    category: 'Developer',
    title: 'Code Review Pack',
    description: 'Bundles reusable review skills for quality, security, and standards checks.',
    type: 'Skills',
    source: 'SAP',
    version: 'v1.3',
    rating: 4.3,
    isSecured: true,
    isVerified: true,
    trend: 'Used in your team',
  },
];
export const ASSET_TYPES = ['All', 'Agent', 'MCP', 'Skills', 'Workflows'];

export const MAX_ASSETS_PER_PAGE = 6;

export const DEFAULT_QUERY_VARIABLES = {
  lang: 'en',
  page: null,
  limit: null,
  catalogId: null,
  catalogDataId: null,
  audience: null,
  assetIds: null,
};

export const MCP_QUERY_VARIABLES = {
  lang: 'en',
  page: null,
  limit: null,
  assetId: null,
  assetIds: null,
  catalogId: null,
  catalogDataId: null,
};

export const normalizeApiData = (rawData) => {
  if (!rawData) {
    return [];
  }

  if (Array.isArray(rawData)) {
    return rawData;
  }

  if (typeof rawData === 'string') {
    try {
      return normalizeApiData(JSON.parse(rawData));
    } catch (error) {
      return [];
    }
  }

  if (Array.isArray(rawData?.data)) {
    return rawData.data;
  }

  if (Array.isArray(rawData?.items)) {
    return rawData.items;
  }

  return [];
};

export const normalizeTypeLabel = (value) => {
  if (!value || typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim().toLowerCase();

  if (normalized === 'agent' || normalized === 'agents') {
    return 'Agent';
  }

  if (normalized === 'mcp' || normalized === 'mcps' || normalized.includes('mcp')) {
    return 'MCP';
  }

  if (normalized === 'skill' || normalized === 'skills') {
    return 'Skills';
  }

  if (normalized === 'workflow' || normalized === 'workflows') {
    return 'Workflows';
  }

  return null;
};

export const inferAssetType = (item) => {
  const title = String(item?.name || item?.title || item?.assetName || '').toLowerCase();

  if (title.includes('mcp')) {
    return 'MCP';
  }
  if (title.includes('workflow')) {
    return 'Workflows';
  }
  if (title.includes('skill')) {
    return 'Skills';
  }
  if (title.includes('agent')) {
    return 'Agent';
  }

  const typeCandidates = [
    item?.type,
    item?.assetType,
    item?.asset_type,
    item?.assetCategory,
    item?.category,
    item?.entityType,
    item?.templateType,
  ];

  for (const candidate of typeCandidates) {
    const normalized = normalizeTypeLabel(candidate);
    if (normalized) {
      return normalized;
    }
  }

  return null;
};

const parseRating = (value) => {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const parseCategory = (value) => {
  const normalized = String(value ?? '').trim();
  if (!normalized) {
    return '';
  }

  // API sometimes sends numeric category ids (e.g. 1, 6, 9); do not render those as labels.
  return /^\d+(\.\d+)?$/.test(normalized) ? '' : normalized;
};

export const mapToAssetCardModel = (items, sourceType) => {
  return items.map((item, index) => {
    const inferredType = inferAssetType(item);
    const resolvedType = inferredType || (sourceType === 'SkillsAPI' ? 'Skills' : null);
    const title = item?.name || item?.title || item?.assetName || 'Untitled Asset';
    const rawId = item?.asset_id || item?.assetId || item?.id || index;
    const stableCardKey = `${sourceType}|${String(rawId)}|${String(title).trim().toLowerCase()}`;

    return {
      id: item?.id || item?.assetId || item?.asset_id || `asset-${index}`,
      stableCardKey,
      title,
      description: item?.description || item?.shortDescription || item?.desc || '',
      type: resolvedType,
      inferredType: resolvedType,
      category: parseCategory(item?.category || item?.domain || item?.function),
      source: item?.source || item?.provider || item?.vendor || '',
      version: item?.version || item?.assetVersion || null,
      rating: parseRating(item?.rating),
      isSecured: Boolean(item?.isSecured ?? true),
      isVerified: Boolean(item?.isVerified ?? true),
      trend: item?.trend || null,
    };
  });
};

export const buildAssetsByType = ({ agentResponse, mcpResponse, skillsResponse }) => {
  const queryAgentAssets = mapToAssetCardModel(normalizeApiData(agentResponse?.fetchAgents?.data), 'AgentAPI');
  const queryMcpAssets = mapToAssetCardModel(normalizeApiData(mcpResponse?.fetchMCPs?.data), 'MCPAPI');
  const querySkillAssets = mapToAssetCardModel(normalizeApiData(skillsResponse?.fetchSkills?.data), 'SkillsAPI');

  const bucketed = {
    Agent: [],
    MCP: [],
    Skills: [],
    Workflows: [],
  };

  const dedupe = new Set();
  const allFetchedAssets = [...queryAgentAssets, ...queryMcpAssets, ...querySkillAssets];

  allFetchedAssets.forEach((asset) => {
    const normalizedTitle = String(asset.title || '').trim().toLowerCase();
    const normalizedDescription = String(asset.description || '').trim().toLowerCase();
    const key = normalizedTitle || `${normalizedDescription}|${String(asset.id)}`;

    if (dedupe.has(key)) {
      return;
    }

    dedupe.add(key);
    const bucketType = asset.inferredType || asset.type;

    if (bucketed[bucketType]) {
      bucketed[bucketType].push({ ...asset, type: bucketType });
    }
  });

  return bucketed;
};

export const createBalancedAssets = (agents, mcps, skills, maxVisible = MAX_ASSETS_PER_PAGE) => {
  const pools = [agents, mcps, skills];
  const pointers = [0, 0, 0];
  const mixed = [];

  while (mixed.length < maxVisible) {
    let addedInCycle = false;

    for (let i = 0; i < pools.length && mixed.length < maxVisible; i += 1) {
      if (pointers[i] < pools[i].length) {
        mixed.push(pools[i][pointers[i]]);
        pointers[i] += 1;
        addedInCycle = true;
      }
    }

    if (!addedInCycle) {
      break;
    }
  }

  return mixed;
};

export const getAssetsForType = (assetsByType, selectedType) => {
  if (selectedType === 'All') {
    return [
      ...assetsByType.Agent,
      ...assetsByType.MCP,
      ...assetsByType.Skills,
      ...assetsByType.Workflows,
    ];
  }

  return assetsByType[selectedType] || [];
};

export const paginateAssets = (assets, page, pageSize = MAX_ASSETS_PER_PAGE) => {
  const safePage = Math.max(1, page);
  const start = (safePage - 1) * pageSize;
  return assets.slice(start, start + pageSize);
};

export const POPULAR_CATEGORIES = [
  { id: 1, name: 'Analytics', icon: 'analytics' },
  { id: 2, name: 'Data', icon: 'data' },
  { id: 3, name: 'Sales', icon: 'sales' },
  { id: 4, name: 'Solution Architect', icon: 'solution' },
  { id: 5, name: 'Technology', icon: 'technology' },
  { id: 6, name: 'Developer tools', icon: 'tool' },
  { id: 7, name: 'Commerce', icon: 'commerce' },
  { id: 8, name: 'Business Intelligence', icon: 'business' },
];

export const WHY_MARKETPLACE = [
  {
    id: 1,
    title: 'Speed over scratch',
    icon: 'speed',
    description: 'Quickly deploy ready-made AI agents to accelerate delivery and reduce build effort.',
    points: [
      'Launch solutions without starting from zero',
      'Lower development cost and effort',
      'Speed up time-to-value',
    ],
  },
  {
    id: 2,
    title: 'Mix, match, scale',
    icon: 'scale',
    description: 'Flexibly combine and expand agents to meet evolving business needs at scale.',
    points: [
      'Tailor solutions for different use cases',
      'Reuse components across teams',
      'Scale without reengineering',
    ],
  },
  {
    id: 3,
    title: 'One place, full control',
    icon: 'control',
    description: 'Manage, govern, and monitor all agents centrally for consistency and risk control.',
    points: [
      'Enforce standards and compliance',
      'Gain visibility across deployments',
      'Simplify operations and oversight',
    ],
  },
];

export const BANNER_PROMPTS = [
  'Automate onboarding',
  'Create RFP response',
  'Review code quality',
];

export const DETAILS_HEADER_DATA = {
  title: 'Accounts Payable Analytics',
  description:
    'Holiday Information Agent is an enterprise-grade AI agent designed to help HR teams and',
  category: 'Protection Relays',
  rating: '4.0',
  provider: 'Microsoft',
  version: 'v1.2',
};

export const DETAILS_TABS = [
  { id: 'analytics-overview', label: 'Overview' },
  { id: 'analytics-roi', label: 'ROI & Value' },
  { id: 'analytics-price', label: 'Pricing' },
  { id: 'analytics-tech', label: 'Technical' },
  { id: 'analytics-compliance', label: 'Compliance' },
  { id: 'analytics-wiki', label: 'Wiki' },
  { id: 'analytics-docs', label: 'Tech Docs' },
];

export const ROI_TAB_DATA = {
  introText: 'Value metrics and ROI breakdown for this agent',
  summaryCards: [
    { value: '638%', label: 'ROI Score', variant: 'roi' },
    { value: '$21,380', label: 'Net Value/mo', variant: 'roi' },
    { value: '412h', label: 'Time Saved/mo' },
    { value: '$24,720', label: 'Cost avoided/mo' },
  ],
  performance: {
    title: 'ROI Performance',
    baselineText: '638% of baseline',
    progressPercent: 60,
    scaleLabels: ['0%', '500%', '1000%'],
  },
  businessContextTitle: 'Business Context',
  businessContextBlocks: [
    {
      header: 'Problem Solved',
      lines: ['Marketing Teams spends 2+ days', 'manually analyzing customer data'],
    },
    {
      header: 'Expected Outcome',
      lines: ['Marketing Teams spends 2+ days', 'manually analyzing customer data'],
    },
    {
      header: 'Manual Process Replaced',
      lines: ['Manual Customer Data analysis and report creation'],
    },
  ],
  comparison: {
    title: 'Expected vs Actual Performance',
    headers: ['Metric', 'Expected', 'Actual', 'Variance'],
    rows: [
      {
        metric: 'Time saved (hrs/mo)',
        expected: '480',
        actual: '412',
        variance: '-14%',
        varianceClass: '-green',
      },
      {
        metric: 'Cost avoided ($/mo)',
        expected: '$28,000',
        actual: '$24,720',
        variance: '-14%',
        varianceClass: '-green',
      },
      {
        metric: 'Agent Cost ($/mo)',
        expected: '-',
        actual: '$3,340',
        variance: '-',
        varianceClass: '',
      },
    ],
  },
  tags: [
    {
      icon: 'target.svg',
      alt: 'Target',
      label: 'Target Users:',
      value: 'Business',
    },
    {
      icon: 'graph.svg',
      alt: 'Graph',
      label: 'Usage:',
      value: 'High',
    },
    {
      icon: 'dept.svg',
      alt: 'Dept',
      label: 'Departments:',
      value: 'Marketing, Sales, Products',
    },
  ],
};

export const TECH_DOCS_TAB_DATA = {
  introText: 'All releases for Holiday Information Agent',
  statusText: 'Coming Soon',
  statusIcon: 'clock1.svg',
  statusAlt: 'clock',
  cards: [
    {
      icon: 'api.svg',
      iconAlt: 'api',
      title: 'API & Reference',
      description: 'Knowledge base for Holiday Information Agent',
    },
    {
      icon: 'notes.svg',
      iconAlt: 'notes',
      title: 'Integration Guide',
      description: 'Connect to systems',
    },
    {
      icon: 'data.svg',
      iconAlt: 'data',
      title: 'Configuration Schema',
      description: 'YAML/JSON config parameters',
    },
    {
      icon: 'runbook.svg',
      iconAlt: 'runbook',
      title: 'Runbook',
      description: 'Operational procedures & troubleshooting',
    },
    {
      icon: 'schema.svg',
      iconAlt: 'schema',
      title: 'Data Dictionary',
      description: 'Input/output field definitions',
    },
    {
      icon: 'guide.svg',
      iconAlt: 'guide',
      title: 'Release Notes',
      description: 'Changelog & migration guides',
    },
  ],
};

export const COMPLIANCE_TAB_DATA = {
  introText: 'All releases for Holiday Information Agent',
  summaryCards: [
    { value: '1', label: 'Passed', variant: 'roi' },
    { value: '0', label: 'Warnings' },
    { value: '0', label: 'N/A' },
  ],
  table: {
    headers: ['Check', 'Status', 'Standard/Version', 'Last Audit'],
    rows: [
      {
        check: 'A2A Compliance Agent',
        status: 'Current',
        statusClass: '-status',
        standardVersion: 'v2.1',
        lastAudit: '2026-02-25',
      },
    ],
  },
};

export const ANALYTICS_AGENT_DATA = {
  pricing: {
    perRunLabel: 'Per Run',
    perRunValue: '$0.023',
    monthlyCostLabel: 'Estimated monthly cost',
    monthlyCostValue: '$3,340',
    runButtonText: 'Run Agent',
  },
  roiSummary: {
    title: 'ROI Summary',
    metrics: [
      { icon: 'savings.svg', alt: 'Monthly Savings', label: 'Monthly Savings', value: '$5,000', valueClass: '-green' },
      { icon: 'hours-saved.svg', alt: 'Hours Saved', label: 'Hours Saved', value: '200', unit: 'hr' },
      { icon: 'error-reduction.svg', alt: 'Error Reduction', label: 'Error Reduction', value: '60%' },
      { icon: 'payback-period.svg', alt: 'Payback Period', label: 'Payback Period', value: '1 month' },
      { icon: 'adoption-rate.svg', alt: 'Adoption Rate', label: 'Adoption Rate', value: '50%' },
    ],
  },
  integrations: {
    title: 'Integrations',
    chips: ['Workday', 'HRMS', 'SPDC', 'Calendar Systems'],
  },
};

export const OVERVIEW_TAB_DATA = {
  introText:
    "The agent provides visibility into mandatory holidays, floating holidays, regional observances, and organization-specific leave policies, enabling employees to plan time off effectively and stay aligned with corporate schedules. By centralizing holiday data and simplifying access, it reduces dependency on manual lookup and improves workforce planning efficiency.",
  subtitles: {
    capabilities: "Key Capabilities",
    preview: "Preview",
    useCases: "Example Use Cases",
  },
  capabilities: [
    {
      icon: "efficiency.svg",
      alt: "Efficiency",
      title: "Efficiency Gain",
      description: "Analyzes data to predict customer purchase patterns",
    },
    {
      icon: "pattern.svg",
      alt: "Pattern",
      title: "Pattern Recognition",
      description: "Analyzes data to identify recurring trends",
    },
    {
      icon: "report.svg",
      alt: "Report",
      title: "Report Generation",
      description: "Generates reports with key metrics and insights",
    },
    {
      icon: "analysis.svg",
      alt: "Analysis",
      title: "Real-Time Analysis",
      description: "Provides real-time insights into customer actions",
    },
  ],
  previews: [
    { poster: "video1.png", src: "#", type: "video/mp4" },
    { poster: "video2.png", src: "#", type: "video/mp4" },
    { poster: "video3.png", src: "#", type: "video/mp4" },
  ],
  useCases: [
    "Customer segmentation for targeted marketing",
    "Churn prediction and prevention strategies",
    "Personalized engine for product reccomendations",
  ],
};

export const PRICING_TAB_DATA = {
  cards: [
    { label: "Pricing Model", value: "Subscription Based" },
    { label: "Base Price", value: "$10" },
    { label: "Per Run", value: "$0.00" },
    { label: "Est Monthly Cost", value: "$10" },
  ],
  tier: {
    title: "Enterprise Tier",
    featureIcon: "check.svg",
    featureAlt: "check",
    features: ["Unlimited Users", "HR Policy Support", "Audit Logging"],
  },
  breakdown: {
    title: "Cost Breakdown",
    items: [
      { label: "Compute", valueText: "30%", progress: 78 },
      { label: "API Calls", valueText: "30%", progress: 35 },
      { label: "Storage", valueText: "30%", progress: 55 },
      { label: "Support", valueText: "30%", progress: 48 },
    ],
  },
};

export const TECHNICAL_TAB_DATA = {
  introText: "Simulated run pipeline for Holiday Information Agent",
  progress: {
    title: "Estimated Total Duration",
    percent: 60,
  },
  stepIcon: "check-filled.svg",
  stepIconAlt: "check",
  steps: [
    { title: "Step 1: Initialize", info: "Load Customer Insights Analyzer Information", duration: "0.3s" },
    { title: "Step 2: Authenticate", info: "Validate Credentials & Permissions", duration: "0.5s" },
    { title: "Step 3: Connect", info: "Connect to API", duration: "1.2s" },
    { title: "Step 4: Process", info: "Execute Primary analysis pipeline", duration: "0.3s" },
    { title: "Step 5: Validate", info: "Run Compliance & quality checks", duration: "0.3s" },
    { title: "Step 6: Output", info: "Generate Results & notifications", duration: "0.3s" },
  ],
};
export const FILTER_DROPDOWNS = [
  {
    key: 'partner',
    icon: 'partner.svg',
    label: 'Partner',
    title: 'Partners',
    badge: '01',
    options: [
      { value: 'microsoft', label: 'Microsoft' },
      { value: 'aws', label: 'Amazon web service' },
      { value: 'servicenow', label: 'Service Now' },
      { value: 'zendesk', label: 'Zendesk' },
      { value: 'chatgpt', label: 'ChatGPT' },
      { value: 'jira', label: 'Atlassian JIRA' },
      { value: 'asana', label: 'Asana' },
      { value: 'freshdesk', label: 'Fresh desk' },
      { value: 'tcs', label: 'TCS' },
      { value: 'google', label: 'Google' },
      { value: 'ibm', label: 'IBM' },
      { value: 'hubspot', label: 'Hubspot' },
      { value: 'salesforce', label: 'Salesforce' },
    ],
  },
  {
    key: 'compliance',
    icon: 'shield.svg',
    label: 'Compliance',
    title: 'Compliance',
    badge: '01',
    options: [
      { value: 'enterprise-verified', label: 'Enterprise Verified', defaultChecked: true },
      { value: 'gdpr', label: 'GDPR' },
      { value: 'soc-2', label: 'SOC 2' },
      { value: 'responsible-ai', label: 'Responsible AI' },
      { value: 'human-review', label: 'Human Review' },
      { value: 'internal-only', label: 'Internal Only' },
      { value: 'audit-ready', label: 'Audit Ready' },
    ],
  },
  {
    key: 'agent-capabilities',
    icon: 'agent.svg',
    label: 'Agent capabilities',
    title: 'Agent capabilities',
    badge: '01',
    options: [
      { value: 'enterprise-verified', label: 'Enterprise Verified', defaultChecked: true },
      { value: 'gdpr', label: 'GDPR' },
      { value: 'soc-2', label: 'SOC 2' },
      { value: 'responsible-ai', label: 'Responsible AI' },
      { value: 'human-review', label: 'Human Review' },
      { value: 'internal-only', label: 'Internal Only' },
      { value: 'audit-ready', label: 'Audit Ready' },
    ],
  },
];