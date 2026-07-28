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

export const FEATURED_AGENTS = [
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
];

export const AGENT_TYPES = ['All', 'Agent', 'MCP', 'Skills', 'Workflows'];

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