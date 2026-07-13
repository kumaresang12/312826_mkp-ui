import i18n from "@/i18n";

const providers = ["Google", "Accenture", "Microsoft", "AWS", "OpenAI", "Anthropic"];
const models = ["Gemini", "GPT-4o", "Claude 3.5", "Bedrock", "Llama 3", "Mistral"];
const statuses = ["installed", "available", "beta", "certified"];

const deptCapabilities = {
  "Grid Operations": ["Real-time Monitoring", "Predictive Analytics", "SCADA Integration"],
  "Customer Service": ["Natural Language Processing", "Case Routing", "Sentiment Analysis"],
  "Field Services": ["GPS Routing", "Work Order Automation", "Mobile Dispatch"],
  "Engineering": ["Predictive Maintenance", "Asset Analytics", "Reliability Modeling"],
  "Safety & Compliance": ["Regulatory Monitoring", "Audit Automation", "Evidence Packaging"],
  "IT": ["Threat Detection", "Ticket Triage", "Identity Management"],
  "Finance": ["Revenue Analysis", "Cost Modeling", "Regulatory Filing"],
  "HR": ["Workforce Scheduling", "Training Compliance", "Certification Tracking"],
  "Strategy & Consulting": ["Problem Framing", "Market Analysis", "Strategic Planning"],
  "Experience Design": ["Journey Mapping", "UX Research", "Service Design"],
  "Technology & Engineering": ["Architecture Design", "Cloud Migration", "Data Engineering"],
  "Delivery & Operations": ["Program Governance", "Risk Management", "Quality Assurance"],
  "Change & Transformation": ["Change Impact Analysis", "Adoption Planning", "Training Design"],
};

/** Enrich agents with computed extended fields */
export function enrichAgent(ag, index) {
  const perMonth = i18n.t("common.perMonth", { defaultValue: "per month" });

  const catalogName = Array.isArray(ag.catalog_data_names)
    ? ag.catalog_data_names.join(", ")
    : ag.catalog_data_names;

  return {
    ...ag,
    about: ag.about || `${ag.name} is an enterprise-grade AI agent designed for ${catalogName} operations. It leverages advanced analytics, automation, and domain-specific intelligence to streamline workflows, reduce manual effort, and deliver measurable outcomes.`,
    capabilities: ag.capabilities || (deptCapabilities[ag.department] || ["Process Automation", "Compliance Tracking"]).concat(["NERC Compliant", "IT Verified", "Audit Enabled"].slice(0, 2)),   // ag.badges : ["NERC Compliant", "IT Verified", "Audit Enabled"]
    useCases: ag.useCases || [
      `Automated ${catalogName?.toLowerCase()} workflow optimization`,
      `Real-time ${"SCADA" || "system"} data analysis and alerting`,
      `Cross-functional reporting for ${catalogName} leadership`,
    ],
    performanceStats: ag.performanceStats || [
      { label: "Accuracy", value: `${Math.min(99, 90 + Math.round(4.9 * 2))}%` },   // ag.rating : 4.9
      { label: "Speed", value: `${(1.2 + (index % 5) * 0.6).toFixed(1)}s` },
      { label: "Reliability", value: `${(98 + (4.9 - 4.5) * 2).toFixed(1)}%` },   // // ag.rating : 4.9
    ],
    provider: ag.provider || providers[index % providers.length],
    model: ag.model || models[index % models.length],
    tag: ag.tag || ["SCADA", "OMS", "Weather API"].slice(0, 2).map(t => t.toLowerCase()),  // ag.integrations : ["SCADA", "OMS", "Weather API"]
    status: ag.status || statuses[index % statuses.length],
    cost: (ag.est_net_val_per_month || ag.est_net_val_per_month === 0)
      ? `${ag.est_net_val_per_month} ${perMonth}`
      : `$${Math.round(28400 / 1000) + 10} ${perMonth}`,     // ag.usageCount : 28400
    inputs: ag.inputs || [
      { title: "Department", description: "Target department or business unit", options: [catalogName, "Enterprise-wide"] },
      { title: "Data Source", description: "Primary data integration", options: "SCADA" },  // options: ag.integrations
    ],
    outputs: ag.outputs || [
      { title: "Analytics Report", description: "Generated insights and recommendations", options: [`${catalogName} performance improved by ${Math.round(4.9 * 5)}%`] },   // ag.rating : 4.9
      { title: "Action Items", description: "Automated next steps", options: [`${28400} actions processed this quarter`] },   // ag.usageCount.toLocaleString() : 28400
    ],
  };
}

export const accPplDepartments = [
  "All", "Grid Operations", "Customer Service", "Field Services",
  "Engineering", "Safety & Compliance", "IT", "Finance", "HR",
  "Strategy & Consulting", "Experience Design", "Technology & Engineering",
  "Delivery & Operations", "Change & Transformation",
];

export const accPplAgents = [
  // PPL Utility Agents (function category)
  {
    id: "ap-1", name: "Outage Detection & Response Agent",
    description: "Automatically detect, classify, and prioritize outages using smart meter data and weather feeds.",
    department: "Grid Operations", category: "function", categoryValue: "Grid Operations",
    rating: 4.9, usageCount: 28400, integrations: ["SCADA", "OMS", "Weather API"],
    badges: ["NERC Compliant", "IT Verified", "Audit Enabled"],
  },
  {
    id: "ap-2", name: "Load Forecasting Copilot",
    description: "Generate 24-hour and seasonal load forecasts using historical demand, temperature, and event data.",
    department: "Grid Operations", category: "function", categoryValue: "Grid Operations",
    rating: 4.8, usageCount: 15200, integrations: ["EMS", "Weather API"],
    badges: ["IT Verified", "Audit Enabled"],
  },
  {
    id: "ap-3", name: "Distribution Fault Locator",
    description: "Pinpoint fault locations on distribution feeders using impedance analysis and sensor telemetry.",
    department: "Grid Operations", category: "function", categoryValue: "Grid Operations",
    rating: 4.7, usageCount: 11800, integrations: ["SCADA", "GIS"],
    badges: ["IT Verified", "NERC Compliant"],
  },
  {
    id: "ap-4", name: "Customer Billing Inquiry Agent",
    description: "Resolve billing questions, payment arrangements, and account disputes with intelligent case routing.",
    department: "Customer Service", category: "function", categoryValue: "Customer Service",
    rating: 4.9, usageCount: 42300, integrations: ["CIS", "IVR", "Salesforce"],
    badges: ["PUC Approved", "IT Verified", "Audit Enabled"],
  },
  {
    id: "ap-5", name: "Outage Communication Bot",
    description: "Send proactive ETR updates, restoration notifications, and safety alerts to affected customers.",
    department: "Customer Service", category: "function", categoryValue: "Customer Service",
    rating: 4.8, usageCount: 35600, integrations: ["OMS", "CIS", "SMS Gateway"],
    badges: ["IT Verified", "PUC Approved"],
  },
  {
    id: "ap-6", name: "Work Order Dispatch Optimizer",
    description: "Optimize crew assignments, routing, and scheduling for field work based on priority and location.",
    department: "Field Services", category: "function", categoryValue: "Field Services",
    rating: 4.9, usageCount: 22100, integrations: ["WMS", "GIS", "Fleet GPS"],
    badges: ["IT Verified", "Safety Certified", "Audit Enabled"],
  },
  {
    id: "ap-7", name: "Vegetation Management Agent",
    description: "Identify high-risk vegetation encroachment using LiDAR data and satellite imagery analysis.",
    department: "Field Services", category: "function", categoryValue: "Field Services",
    rating: 4.8, usageCount: 9800, integrations: ["GIS", "LiDAR", "SAP"],
    badges: ["IT Verified", "NERC Compliant"],
  },
  {
    id: "ap-8", name: "Asset Health Predictor",
    description: "Predict transformer and switchgear failure probability using dissolved gas analysis and load history.",
    department: "Engineering", category: "function", categoryValue: "Engineering",
    rating: 4.9, usageCount: 8900, integrations: ["SCADA", "SAP PM", "GIS"],
    badges: ["IT Verified", "NERC Compliant", "Audit Enabled"],
  },
  {
    id: "ap-9", name: "Grid Reliability Analyzer",
    description: "Calculate SAIDI, SAIFI, and CAIDI metrics with root cause decomposition and improvement recommendations.",
    department: "Engineering", category: "function", categoryValue: "Engineering",
    rating: 4.8, usageCount: 6700, integrations: ["OMS", "GIS"],
    badges: ["IT Verified", "NERC Compliant"],
  },
  {
    id: "ap-10", name: "NERC CIP Compliance Monitor",
    description: "Continuously audit critical infrastructure protection controls and generate evidence packages.",
    department: "Safety & Compliance", category: "function", categoryValue: "Safety & Compliance",
    rating: 4.9, usageCount: 5400, integrations: ["ServiceNow", "Active Directory"],
    badges: ["IT Verified", "NERC Compliant", "Audit Enabled"],
  },
  {
    id: "ap-11", name: "Cybersecurity Threat Monitor",
    description: "Detect OT/IT network anomalies, phishing attempts, and unauthorized access to grid control systems.",
    department: "IT", category: "function", categoryValue: "IT",
    rating: 4.9, usageCount: 12100, integrations: ["SIEM", "Active Directory", "Firewall"],
    badges: ["IT Verified", "NERC Compliant", "Audit Enabled"],
  },
  {
    id: "ap-12", name: "Rate Case Analysis Agent",
    description: "Compile rate case exhibits, cost-of-service studies, and revenue requirement calculations.",
    department: "Finance", category: "function", categoryValue: "Finance",
    rating: 4.8, usageCount: 3200, integrations: ["SAP", "Oracle"],
    badges: ["IT Verified", "PUC Approved", "Audit Enabled"],
  },

  // Accenture MethodOne Skills
  {
    id: "ap-s1", name: "Strategic Problem Framing",
    description: "Structure complex utility challenges into hypothesis-driven problem statements with clear success criteria and decision points.",
    department: "Strategy & Consulting", category: "skill", categoryValue: "Strategy & Consulting",
    rating: 4.9, usageCount: 9200, integrations: ["PowerBI", "Miro"],
    badges: ["MethodOne", "Accenture Verified"],
  },
  {
    id: "ap-s2", name: "Stakeholder Mapping & Alignment",
    description: "Identify key decision-makers, influencers, and blockers across client organizations and build alignment strategies.",
    department: "Strategy & Consulting", category: "skill", categoryValue: "Strategy & Consulting",
    rating: 4.8, usageCount: 7100, integrations: ["Microsoft 365", "Miro"],
    badges: ["MethodOne", "Accenture Verified"],
  },
  {
    id: "ap-s3", name: "Journey & Experience Mapping",
    description: "Map end-to-end service journeys, identify pain points, and design future-state experiences grounded in user research.",
    department: "Experience Design", category: "skill", categoryValue: "Experience Design",
    rating: 4.8, usageCount: 6300, integrations: ["Figma", "Adobe XD"],
    badges: ["MethodOne", "Accenture Verified"],
  },
  {
    id: "ap-s4", name: "Service Blueprint Design",
    description: "Create detailed service blueprints connecting frontstage interactions, backstage processes, and supporting systems.",
    department: "Experience Design", category: "skill", categoryValue: "Experience Design",
    rating: 4.7, usageCount: 5100, integrations: ["Figma", "Miro"],
    badges: ["MethodOne", "Accenture Verified"],
  },
  {
    id: "ap-s5", name: "Solution Architecture",
    description: "Design target-state architectures, define integration patterns, and evaluate build-vs-buy tradeoffs for enterprise systems.",
    department: "Technology & Engineering", category: "skill", categoryValue: "Technology & Engineering",
    rating: 4.9, usageCount: 8200, integrations: ["Azure", "AWS", "SAP"],
    badges: ["MethodOne", "Accenture Verified"],
  },
  {
    id: "ap-s6", name: "Data & Analytics Design",
    description: "Design data models, analytics pipelines, and insight frameworks that turn raw operational data into decision-ready intelligence.",
    department: "Technology & Engineering", category: "skill", categoryValue: "Technology & Engineering",
    rating: 4.8, usageCount: 6800, integrations: ["Databricks", "PowerBI"],
    badges: ["MethodOne", "Accenture Verified"],
  },
  {
    id: "ap-s7", name: "Rapid Prototyping & Validation",
    description: "Build functional prototypes and run structured validation sprints to de-risk solutions before full-scale implementation.",
    department: "Technology & Engineering", category: "skill", categoryValue: "Technology & Engineering",
    rating: 4.7, usageCount: 4500, integrations: ["Figma", "GitHub"],
    badges: ["MethodOne", "Accenture Verified"],
  },
  {
    id: "ap-s8", name: "Delivery Planning & Governance",
    description: "Structure delivery waves, define governance cadences, and establish quality gates for large-scale transformation programs.",
    department: "Delivery & Operations", category: "skill", categoryValue: "Delivery & Operations",
    rating: 4.9, usageCount: 11200, integrations: ["Jira", "ServiceNow"],
    badges: ["MethodOne", "Accenture Verified", "Audit Enabled"],
  },
  {
    id: "ap-s9", name: "Risk & Issue Management",
    description: "Identify, assess, and mitigate project risks using structured RAID frameworks and escalation protocols.",
    department: "Delivery & Operations", category: "skill", categoryValue: "Delivery & Operations",
    rating: 4.8, usageCount: 6800, integrations: ["Jira", "Microsoft 365"],
    badges: ["MethodOne", "Accenture Verified"],
  },
  {
    id: "ap-s10", name: "Change Impact Assessment",
    description: "Evaluate organizational readiness, quantify change impact across roles, and design targeted adoption interventions.",
    department: "Change & Transformation", category: "skill", categoryValue: "Change & Transformation",
    rating: 4.8, usageCount: 5600, integrations: ["Microsoft 365", "Workday"],
    badges: ["MethodOne", "Accenture Verified"],
  },
  {
    id: "ap-s11", name: "Communications & Enablement",
    description: "Craft change narratives, build training curricula, and design enablement programs that drive sustained adoption.",
    department: "Field Services", category: "skill", categoryValue: "Change & Transformation",
    rating: 4.7, usageCount: 4100, integrations: ["LMS", "Microsoft 365"],
    badges: ["MethodOne", "Accenture Verified"],
  },

  // Distribution Agents
  {
    id: "ap-d1", name: "Feeder Load Balancing Agent",
    description: "Analyze real-time feeder loading and recommend switching operations to balance distribution circuit loads and reduce losses.",
    department: "Grid Operations", category: "serviceArea", categoryValue: "Distribution",
    rating: 4.8, usageCount: 12400, integrations: ["SCADA", "DMS", "GIS"],
    badges: ["NERC Compliant", "IT Verified", "Audit Enabled"],
  },
  {
    id: "ap-d2", name: "Capacitor Bank Controller",
    description: "Optimize capacitor bank switching schedules to maintain power factor and voltage profiles across distribution feeders.",
    department: "Grid Operations", category: "serviceArea", categoryValue: "Distribution",
    rating: 4.7, usageCount: 8900, integrations: ["SCADA", "DMS"],
    badges: ["IT Verified", "NERC Compliant"],
  },
  {
    id: "ap-d3", name: "Distribution Transformer Monitor",
    description: "Track transformer loading, oil temperature, and dissolved gas levels to predict failures before they cause outages.",
    department: "Engineering", category: "serviceArea", categoryValue: "Distribution",
    rating: 4.9, usageCount: 10200, integrations: ["SCADA", "SAP PM", "IoT Sensors"],
    badges: ["IT Verified", "NERC Compliant", "Audit Enabled"],
  },
  {
    id: "ap-d4", name: "Secondary Network Analyzer",
    description: "Model low-voltage secondary networks, detect overloaded service drops, and recommend infrastructure upgrades.",
    department: "Engineering", category: "serviceArea", categoryValue: "Distribution",
    rating: 4.6, usageCount: 5300, integrations: ["GIS", "CIS", "AMI"],
    badges: ["IT Verified"],
  },
  {
    id: "ap-d5", name: "DER Interconnection Manager",
    description: "Process distributed energy resource applications, run hosting capacity analysis, and manage interconnection queues.",
    department: "Engineering", category: "serviceArea", categoryValue: "Distribution",
    rating: 4.8, usageCount: 7600, integrations: ["GIS", "CIS", "DMS"],
    badges: ["IT Verified", "PUC Approved", "NERC Compliant"],
  },

  // Metering (AMI) Agents
  {
    id: "ap-m1", name: "Meter Data Validation Agent",
    description: "Validate, estimate, and edit meter reads from AMI headend systems using statistical analysis and neighbor comparison.",
    department: "Field Services", category: "serviceArea", categoryValue: "Metering (AMI)",
    rating: 4.9, usageCount: 31200, integrations: ["MDMS", "AMI", "CIS"],
    badges: ["IT Verified", "PUC Approved", "Audit Enabled"],
  },
  {
    id: "ap-m2", name: "Revenue Protection Agent",
    description: "Detect energy theft, meter tampering, and unauthorized usage through consumption pattern anomaly detection.",
    department: "Field Services", category: "serviceArea", categoryValue: "Metering (AMI)",
    rating: 4.8, usageCount: 14800, integrations: ["AMI", "MDMS", "CIS"],
    badges: ["IT Verified", "Audit Enabled"],
  },
  {
    id: "ap-m3", name: "AMI Network Health Monitor",
    description: "Track mesh network performance, identify communication failures, and schedule firmware updates across meter populations.",
    department: "IT", category: "serviceArea", categoryValue: "Metering (AMI)",
    rating: 4.7, usageCount: 9400, integrations: ["AMI Headend", "NMS"],
    badges: ["IT Verified", "Audit Enabled"],
  },
  {
    id: "ap-m4", name: "Interval Data Analytics Agent",
    description: "Analyze 15-minute interval data to identify demand response opportunities, time-of-use optimization, and load shape insights.",
    department: "Engineering", category: "serviceArea", categoryValue: "Metering (AMI)",
    rating: 4.8, usageCount: 8100, integrations: ["MDMS", "PowerBI", "CIS"],
    badges: ["IT Verified", "PUC Approved"],
  },

  // Storm Response Agents
  {
    id: "ap-sr1", name: "Storm Damage Prediction Agent",
    description: "Forecast outage counts, pole damage, and wire-down events using weather models, vegetation data, and infrastructure age.",
    department: "Grid Operations", category: "serviceArea", categoryValue: "Storm Response",
    rating: 4.9, usageCount: 18700, integrations: ["Weather API", "GIS", "OMS"],
    badges: ["NERC Compliant", "IT Verified", "Audit Enabled"],
  },
  {
    id: "ap-sr2", name: "Mutual Aid Coordination Agent",
    description: "Manage incoming mutual aid crews, assign staging areas, track resource deployments, and coordinate logistics during storms.",
    department: "Field Services", category: "serviceArea", categoryValue: "Storm Response",
    rating: 4.8, usageCount: 6200, integrations: ["WMS", "Fleet GPS", "OMS"],
    badges: ["IT Verified", "Safety Certified"],
  },
  {
    id: "ap-sr3", name: "Estimated Restoration Time Agent",
    description: "Calculate and continuously update ETR for each outage event based on damage assessment, crew availability, and access conditions.",
    department: "Grid Operations", category: "serviceArea", categoryValue: "Storm Response",
    rating: 4.9, usageCount: 22400, integrations: ["OMS", "WMS", "Weather API"],
    badges: ["IT Verified", "PUC Approved", "Audit Enabled"],
  },
  {
    id: "ap-sr4", name: "Critical Facility Priority Agent",
    description: "Identify and prioritize restoration for hospitals, water treatment plants, shelters, and life-support customers during major events.",
    department: "Grid Operations", category: "serviceArea", categoryValue: "Storm Response",
    rating: 4.9, usageCount: 11300, integrations: ["OMS", "CIS", "GIS"],
    badges: ["NERC Compliant", "IT Verified", "PUC Approved"],
  },
  {
    id: "ap-sr5", name: "Storm Cost Tracking Agent",
    description: "Capture major storm costs in real-time including labor, materials, contractor expenses, and mutual aid for regulatory recovery filings.",
    department: "Finance", category: "serviceArea", categoryValue: "Storm Response",
    rating: 4.7, usageCount: 4800, integrations: ["SAP", "WMS", "Oracle"],
    badges: ["IT Verified", "PUC Approved", "Audit Enabled"],
  },

  // Substation Agents
  {
    id: "ap-sub1", name: "Substation Monitoring Agent",
    description: "Continuously monitor breaker status, bus voltages, transformer loading, and alarm conditions across all substations.",
    department: "Grid Operations", category: "serviceArea", categoryValue: "Substations",
    rating: 4.9, usageCount: 19600, integrations: ["SCADA", "EMS", "SAP PM"],
    badges: ["NERC Compliant", "IT Verified", "Audit Enabled"],
  },
  {
    id: "ap-sub2", name: "Relay Protection Coordinator",
    description: "Verify protective relay coordination, detect miscoordination risks, and recommend settings changes for fault isolation.",
    department: "Engineering", category: "serviceArea", categoryValue: "Substations",
    rating: 4.8, usageCount: 7200, integrations: ["SCADA", "Relay Management"],
    badges: ["NERC Compliant", "IT Verified"],
  },
  {
    id: "ap-sub3", name: "Battery & DC Systems Monitor",
    description: "Track station battery health, charger status, and DC system integrity critical for protective relay operation during faults.",
    department: "Engineering", category: "serviceArea", categoryValue: "Substations",
    rating: 4.7, usageCount: 5100, integrations: ["SCADA", "SAP PM"],
    badges: ["NERC Compliant", "IT Verified"],
  },
  {
    id: "ap-sub4", name: "Substation Inspection Scheduler",
    description: "Generate risk-based inspection schedules, track completed rounds, and flag overdue maintenance items for substation equipment.",
    department: "Field Services", category: "serviceArea", categoryValue: "Substations",
    rating: 4.8, usageCount: 8400, integrations: ["SAP PM", "WMS", "GIS"],
    badges: ["IT Verified", "NERC Compliant", "Safety Certified"],
  },

  // Transmission Agents
  {
    id: "ap-t1", name: "Transmission Line Rating Agent",
    description: "Calculate dynamic line ratings using ambient temperature, wind speed, and conductor sag to maximize transfer capacity.",
    department: "Grid Operations", category: "serviceArea", categoryValue: "Transmission",
    rating: 4.9, usageCount: 9800, integrations: ["EMS", "Weather API", "SCADA"],
    badges: ["NERC Compliant", "IT Verified", "Audit Enabled"],
  },
  {
    id: "ap-t2", name: "Congestion Management Agent",
    description: "Identify transmission congestion points, model contingency scenarios, and recommend redispatch or curtailment actions.",
    department: "Grid Operations", category: "serviceArea", categoryValue: "Transmission",
    rating: 4.8, usageCount: 7300, integrations: ["EMS", "Market Systems"],
    badges: ["NERC Compliant", "IT Verified"],
  },
  {
    id: "ap-t3", name: "Tower & Structure Inspector",
    description: "Analyze drone imagery and LiDAR scans to detect corrosion, foundation erosion, and structural defects on transmission towers.",
    department: "Field Services", category: "serviceArea", categoryValue: "Transmission",
    rating: 4.8, usageCount: 6100, integrations: ["GIS", "LiDAR", "Drone Platform"],
    badges: ["IT Verified", "NERC Compliant", "Safety Certified"],
  },
  {
    id: "ap-t4", name: "Right-of-Way Encroachment Agent",
    description: "Monitor transmission corridors for unauthorized encroachments, new construction, and land-use changes using satellite imagery.",
    department: "Safety & Compliance", category: "serviceArea", categoryValue: "Transmission",
    rating: 4.7, usageCount: 4600, integrations: ["GIS", "Satellite Imagery", "SAP"],
    badges: ["NERC Compliant", "IT Verified", "Audit Enabled"],
  },
  {
    id: "ap-t5", name: "NERC FAC Compliance Agent",
    description: "Automate NERC FAC-003 vegetation management and FAC-008 facility ratings compliance documentation and evidence gathering.",
    department: "Safety & Compliance", category: "serviceArea", categoryValue: "Transmission",
    rating: 4.9, usageCount: 5800, integrations: ["SharePoint", "SAP", "GIS"],
    badges: ["NERC Compliant", "IT Verified", "Audit Enabled"],
  },

  // Vegetation Management Agents
  {
    id: "ap-v1", name: "Trim Cycle Optimizer",
    description: "Prioritize vegetation trimming schedules based on growth rates, species data, circuit reliability, and historical outage patterns.",
    department: "Field Services", category: "serviceArea", categoryValue: "Vegetation Mgmt",
    rating: 4.9, usageCount: 13200, integrations: ["GIS", "OMS", "SAP"],
    badges: ["NERC Compliant", "IT Verified", "Audit Enabled"],
  },
  {
    id: "ap-v2", name: "Hazard Tree Identification Agent",
    description: "Detect hazard trees outside the right-of-way using LiDAR, aerial imagery, and species-specific failure probability models.",
    department: "Field Services", category: "serviceArea", categoryValue: "Vegetation Mgmt",
    rating: 4.8, usageCount: 8700, integrations: ["LiDAR", "GIS", "Drone Platform"],
    badges: ["IT Verified", "NERC Compliant", "Safety Certified"],
  },
  {
    id: "ap-v3", name: "Contractor Performance Tracker",
    description: "Monitor tree trimming contractor quality, production rates, safety incidents, and contract compliance across service territory.",
    department: "Field Services", category: "serviceArea", categoryValue: "Vegetation Mgmt",
    rating: 4.7, usageCount: 6400, integrations: ["SAP", "WMS", "GIS"],
    badges: ["IT Verified", "Audit Enabled", "Safety Certified"],
  },
  {
    id: "ap-v4", name: "Vegetation-Caused Outage Analyzer",
    description: "Correlate vegetation-caused outages with species, weather conditions, and maintenance history to improve program targeting.",
    department: "Engineering", category: "serviceArea", categoryValue: "Vegetation Mgmt",
    rating: 4.8, usageCount: 5900, integrations: ["OMS", "GIS", "Weather API"],
    badges: ["IT Verified", "NERC Compliant"],
  },

  // SynOps O2C Agents
  {
    id: "ap-syn1", name: "O2C Controller Agent",
    description: "Triggers, manages the workflow and orchestrates the Agentic flow.",
    department: "Finance", category: "accenture", categoryValue: "SynOps",
    rating: 4.9, usageCount: 18200, integrations: ["SAP", "SynOps", "Workflow Engine"],
    badges: ["Orchestrator", "Accenture Verified"],
  },
  {
    id: "ap-syn2", name: "Core Collection Agent",
    description: "Responsible for next action and plan for an account.",
    department: "Finance", category: "accenture", categoryValue: "SynOps",
    rating: 4.9, usageCount: 15400, integrations: ["SAP", "SynOps", "CRM"],
    badges: ["Super", "Accenture Verified"],
  },
  {
    id: "ap-syn3", name: "Call Preparation Agent",
    description: "Prepares call scripts and relevant information for an account to help Collector.",
    department: "Customer Service", category: "accenture", categoryValue: "SynOps",
    rating: 4.7, usageCount: 9800, integrations: ["SynOps", "CRM", "IVR"],
    badges: ["Utility", "Accenture Verified"],
  },
  {
    id: "ap-syn4", name: "Email Preparation Agent",
    description: "Prepares email as per relevant information for each requirement.",
    department: "Customer Service", category: "accenture", categoryValue: "SynOps",
    rating: 4.7, usageCount: 11200, integrations: ["SynOps", "Microsoft 365"],
    badges: ["Utility", "Accenture Verified"],
  },
  {
    id: "ap-syn5", name: "Escalation Agent",
    description: "Identifies next step in the escalation matrix and takes appropriate actions.",
    department: "Customer Service", category: "accenture", categoryValue: "SynOps",
    rating: 4.8, usageCount: 7600, integrations: ["SynOps", "ServiceNow"],
    badges: ["Utility", "Accenture Verified"],
  },
  {
    id: "ap-syn6", name: "Helpdesk Agent",
    description: "Maintains tickets of all open items (Based on GenAI Helpdesk).",
    department: "IT", category: "accenture", categoryValue: "SynOps",
    rating: 4.9, usageCount: 14300, integrations: ["SynOps", "ServiceNow", "GenAI"],
    badges: ["Super", "Accenture Verified"],
  },
  {
    id: "ap-syn7", name: "Dispute Resolver Agent",
    description: "Oversees dispute resolution and escalation steps.",
    department: "Finance", category: "accenture", categoryValue: "SynOps",
    rating: 4.8, usageCount: 8900, integrations: ["SynOps", "SAP", "CRM"],
    badges: ["Utility", "Accenture Verified"],
  },
  {
    id: "ap-syn8", name: "Data Steward",
    description: "Responsible for extracting the customer data from email and sending to master data update team.",
    department: "IT", category: "accenture", categoryValue: "SynOps",
    rating: 4.7, usageCount: 6200, integrations: ["SynOps", "Microsoft 365", "MDM"],
    badges: ["Utility", "Accenture Verified"],
  },
  {
    id: "ap-syn9", name: "Finance Assistance Agent",
    description: "Responsible for extracting finance related data and update customer notes.",
    department: "Finance", category: "accenture", categoryValue: "SynOps",
    rating: 4.7, usageCount: 5800, integrations: ["SynOps", "SAP", "Oracle"],
    badges: ["Utility", "Accenture Verified"],
  },
  {
    id: "ap-syn10", name: "Remittance Agent",
    description: "Responsible for handling remittance request and forward email to cash apps team.",
    department: "Finance", category: "accenture", categoryValue: "SynOps",
    rating: 4.8, usageCount: 7100, integrations: ["SynOps", "SAP", "Microsoft 365"],
    badges: ["Utility", "Accenture Verified"],
  },
  {
    id: "ap-syn11", name: "Document Dispatcher Agent",
    description: "Responsible for handling customer document requests.",
    department: "Customer Service", category: "accenture", categoryValue: "SynOps",
    rating: 4.6, usageCount: 5400, integrations: ["SynOps", "SharePoint"],
    badges: ["Utility", "Accenture Verified"],
  },
  {
    id: "ap-syn12", name: "Email Categorizer Agent",
    description: "Responsible for categorization of helpdesk emails.",
    department: "IT", category: "accenture", categoryValue: "SynOps",
    rating: 4.7, usageCount: 8300, integrations: ["SynOps", "Microsoft 365", "GenAI"],
    badges: ["Utility", "Accenture Verified"],
  },
  {
    id: "ap-syn13", name: "Refund Processor Agent",
    description: "Responsible for updating and filling refund forms.",
    department: "Finance", category: "accenture", categoryValue: "SynOps",
    rating: 4.6, usageCount: 4700, integrations: ["SynOps", "SAP"],
    badges: ["Utility", "Accenture Verified"],
  },
  {
    id: "ap-syn14", name: "Cash Anomaly Agent",
    description: "Responsible for identifying and matching customer details to unapplied and unidentified cash.",
    department: "Finance", category: "accenture", categoryValue: "SynOps",
    rating: 4.8, usageCount: 6800, integrations: ["SynOps", "SAP", "Oracle"],
    badges: ["Utility", "Accenture Verified"],
  },
  {
    id: "ap-syn15", name: "Cash Apps Agent",
    description: "Responsible for accurately matching customer payments to invoices.",
    department: "Finance", category: "accenture", categoryValue: "SynOps",
    rating: 4.8, usageCount: 9200, integrations: ["SynOps", "SAP", "Oracle"],
    badges: ["Utility", "Accenture Verified"],
  },
];

export const accPplActiveAgents = [
  { agent: "Outage Detection & Response Agent", department: "Grid Operations", status: "Running", lastRun: "Just now", riskLevel: "Low" },
  { agent: "Utility Strategy Advisor", department: "Strategy & Consulting", status: "Running", lastRun: "3 min ago", riskLevel: "Low" },
  { agent: "NERC CIP Compliance Monitor", department: "Safety & Compliance", status: "Awaiting Input", lastRun: "12 min ago", riskLevel: "Medium" },
  { agent: "Program Delivery Tracker", department: "Delivery & Operations", status: "Running", lastRun: "5 min ago", riskLevel: "Low" },
  { agent: "SCADA Modernization Agent", department: "Technology & Engineering", status: "Completed", lastRun: "1 hr ago", riskLevel: "Low" },
  { agent: "Cybersecurity Threat Monitor", department: "IT", status: "Running", lastRun: "2 min ago", riskLevel: "High" },
];

export const languageOptions = [
  { id: "en", label: "English", shortLabel: "EN" },
  { id: "es", label: "Español", shortLabel: "ES" },
  { id: "fr", label: "Français", shortLabel: "FR" },
  { id: "de", label: "Deutsch", shortLabel: "DE" },
  { id: "pt", label: "Português", shortLabel: "PT" },
  { id: "it", label: "Italiano", shortLabel: "IT" },
  { id: "ar", label: "العربية", shortLabel: "AR" },
  { id: "ja", label: "日本語", shortLabel: "JA" },
  { id: "ko", label: "한국어", shortLabel: "KO" },
];

export const langNames = {
  en: "English",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  pt: "Português",
  it: "Italiano",
  ar: "العربية",
  ja: "日本語",
  ko: "한국어",
};