import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft, FileText, Users, Clock, Database, BarChart3,
  CheckCircle2, Shield, GitBranch, Layers, AlertTriangle,
  ChevronDown, ChevronRight, Info,
} from "lucide-react";
import { accent, usePPLTheme } from "./PPLThemeContext";
import oneFinancialAutoLoanKycOntologyImage from "@/assets/valuetree/One Financial Auto Loan KYC/One Financial Auto Loan KYC.png";

const _motion = motion;

const ONTOLOGY_LEGEND = [
  { label: "Core", color: "#8b5cf6" },
  { label: "Parties", color: "#3b82f6" },
  { label: "Loan", color: "#22c55e" },
  { label: "Risk-Fraud", color: "#f97316" },
  { label: "Governance", color: "#ec4899" },
];

function OntologyImage({ src, light, t }) {
  return (
    <div className={`rounded-2xl border ${t.border} overflow-hidden ${t.cardBg} p-4`}>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {ONTOLOGY_LEGEND.map((entry) => (
          <span key={entry.label} className={`flex items-center gap-1.5 text-[11px] ${t.textSecondary}`}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: entry.color }} />
            {entry.label}
          </span>
        ))}
      </div>
      <div className="mt-4 flex justify-center">
        <img src={src} alt="Ontology" className="max-w-md w-full h-auto" />
      </div>
    </div>
  );
}

const SECTIONS = [
  { id: "overview", label: "Overview", icon: Info },
  { id: "usecases", label: "Use Cases", icon: Users },
  { id: "ontology", label: "Ontology", icon: Layers },
  { id: "dataelements", label: "Data Elements", icon: Database },
  { id: "dataquality", label: "Data Quality", icon: CheckCircle2 },
  { id: "lineage", label: "Lineage", icon: GitBranch },
  { id: "metrics", label: "Metrics", icon: BarChart3 },
  { id: "governance", label: "Governance", icon: Shield },
];

export default function DataProductDetailPanel({ agent, light, t, onBack, manifestData }) {
  const { t: tr } = useTranslation();
  const { theme } = usePPLTheme();
  const a = accent(theme);
  const [activeSection, setActiveSection] = useState("overview");
  const [expandedLineageRow, setExpandedLineageRow] = useState(null);

  // Use the manifest data passed from AgentDetailPanel (already fetched from S3)
  const data = manifestData || {};

  const classification = data.classification || {};
  const governance = data.governance || {};
  const schema = data.schema || {};
  const dataElements = schema.dataElements || [];
  const dataQualityRules = schema.dataQualityRules || [];
  const lineage = schema.lineage || [];
  const metrics = schema.metrics || [];
  const audience = data.audience || {};
  const usecases = audience.usecases || [];
  const ontologyImage = (data.name || agent?.name) === "One Financial Auto Loan KYC"
    ? oneFinancialAutoLoanKycOntologyImage
    : (schema.ontologyImage || data.ontologyImage || null);

  const EmptyState = ({ icon: Icon, title, message }) => (
    <div className={`${t.cardBg} rounded-2xl border ${t.border} p-12 flex flex-col items-center justify-center`}>
      <Icon className={`h-10 w-10 ${t.textMuted} mb-3`} />
      <p className={`text-sm font-medium ${t.textPrimary} mb-1`}>{title}</p>
      <p className={`text-xs ${t.textMuted}`}>{message}</p>
    </div>
  );

  return (
    <>
      {/* Back + Header */}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={onBack} className={`h-9 w-9 rounded-xl flex items-center justify-center ${t.cardBg} border ${t.border} ${t.textSecondary} hover:${t.textPrimary} transition-colors`}>
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className={`text-2xl font-medium ${t.textPrimary}`}>
              {data.name || agent?.name || "Data Product Details"}
            </h1>
            {/* Tag Pill: classification.dataType[0] → dataProductType fallback */}
            {(classification.dataType?.[0] || data.dataProductType) && (
              <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-medium uppercase whitespace-nowrap ${a.softBg} ${a.softText}`}>
                {classification.dataType?.[0] || data.dataProductType}
              </span>
            )}
          </div>
          {/* Subtitle: valueProposition */}
          <p className={`text-sm ${t.textSecondary} mt-1`}>
            {data.valueProposition || agent?.description || "No description available"}
          </p>
        </div>
      </div>

      {/* Section Nav */}
      <div className={`flex gap-1 p-1 rounded-xl ${t.cardBg} border ${t.border} mb-6 overflow-x-auto`}>
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            onClick={() => setActiveSection(s.id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              activeSection === s.id
                ? `${a.solidBg} text-white shadow-md`
                : `${t.textSecondary} hover:${t.textPrimary} ${a.softHover}`
            }`}
          >
            <s.icon className="h-3.5 w-3.5" />
            {s.label}
          </button>
        ))}
      </div>

      {/* Section Content */}
      <AnimatePresence mode="wait">
        <motion.div key={activeSection} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>

          {/* ─── Overview ─── */}
          {activeSection === "overview" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className={`lg:col-span-2 ${t.cardBg} rounded-2xl border ${t.border} p-6`}>
                <h2 className={`text-lg font-medium ${t.textPrimary} mb-4`}>Overview</h2>
                <p className={`text-sm ${t.textSecondary} leading-relaxed mb-4`}>
                  {data.description || agent?.description || "No description available."}
                </p>
                {data.valueProposition && (
                  <div className={`mt-4 p-4 rounded-xl ${light ? "bg-[hsl(200_15%_97%)]" : "bg-[hsl(200_25%_9%)]"} border ${t.border}`}>
                    <h3 className={`text-sm font-medium ${t.textPrimary} mb-2`}>Value Proposition</h3>
                    <p className={`text-sm ${t.textSecondary} leading-relaxed`}>{data.valueProposition}</p>
                  </div>
                )}
                {/* Data Type tags */}
                {classification.dataType?.filter(Boolean).length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-6">
                    {(classification.dataType || []).filter(Boolean).map((tag) => (
                      <span key={tag} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[16px] text-xs font-medium ${a.metadataBadgeBg} ${a.metadataBadgeText}`}>
                        <Database className="h-3.5 w-3.5" />{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Product Summary sidebar */}
              <div className={`${t.cardBg} rounded-2xl border ${t.border} p-5`}>
                <h3 className={`text-sm font-medium ${t.textPrimary} mb-3`}>Product Summary</h3>
                {[
                  { label: "Type", value: data.dataProductType || data.assetType || null },
                  { label: "Domain", value: data.domain?.filter(Boolean).join(", ") || null },
                  { label: "Industry", value: classification.industry?.filter(Boolean).join(", ") || null },
                  { label: "Function", value: classification.function || null },
                  { label: "Reinvention Partner", value: classification.reinventionPartner },
                  { label: "Department", value: data.department },
                  { label: "Refresh", value: data.refresh?.frequency || data.refresh?.customFrequency || null },
                  { label: "Version", value: data.version },
                  { label: "Status", value: governance.status },
                ].map((f) => (
                  <div key={f.label} className={`flex justify-between py-2 border-b last:border-0 ${t.border}`}>
                    <span className={`text-xs ${t.textMuted}`}>{f.label}</span>
                    <span className={`text-xs font-medium ${t.textPrimary} text-right max-w-[160px] truncate`} title={f.value || "N/A"}>
                      {f.value || "N/A"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ─── Use Cases ─── */}
          {activeSection === "usecases" && (
            usecases.filter((uc) => uc.title || uc.description).length > 0 || audience.consumers ? (
              <div className="space-y-6">
                {/* Intended Consumers */}
                {audience.consumers && (
                  <div className={`${t.cardBg} rounded-2xl border ${t.border} p-6`}>
                    <h3 className={`text-sm font-medium ${t.textPrimary} mb-2`}>Intended Consumers/Audience</h3>
                    <p className={`text-sm ${t.textSecondary} leading-relaxed`}>{audience.consumers}</p>
                  </div>
                )}
                {/* Use Case Cards */}
                {usecases.filter((uc) => uc.title || uc.description).length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {usecases.filter((uc) => uc.title || uc.description).map((uc, i) => (
                      <motion.div key={uc.title || i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                        className={`${t.cardBg} rounded-2xl border ${t.border} p-6`}>
                        <div className={`h-10 w-10 rounded-xl flex items-center justify-center mb-4 ${a.softBg}`}>
                          <Users className={`h-5 w-5 ${a.softText}`} />
                        </div>
                        <h3 className={`text-sm font-medium ${t.textPrimary} mb-2`}>{uc.title}</h3>
                        <p className={`text-xs ${t.textSecondary} leading-relaxed`}>{uc.description}</p>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <EmptyState icon={Users} title="No use cases available" message="Use case information has not been provided for this data product." />
            )
          )}

          {/* ─── Ontology ─── */}
          {activeSection === "ontology" && (
            ontologyImage ? (
              <OntologyImage src={ontologyImage} light={light} t={t} />
            ) : (
              <EmptyState icon={Layers} title="No ontology information available" message="Ontology mapping has not been provided for this data product." />
            )
          )}

          {/* ─── Data Elements ─── */}
          {activeSection === "dataelements" && (
            dataElements.filter((de) => de.businessTerm || de.description).length > 0 ? (
              <div className={`${t.cardBg} rounded-2xl border ${t.border} overflow-hidden`}>
                <div className="p-6 pb-3">
                  <h2 className={`text-lg font-medium ${t.textPrimary}`}>Data Elements</h2>
                  <p className={`text-xs ${t.textMuted} mt-1`}>{dataElements.length} element{dataElements.length !== 1 ? "s" : ""} defined</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className={`border-b ${t.border}`}>
                        {["Business Term", "Description", "CDE", "System of Record", "Default Value", "Valid Values", "Derived"].map((h) => (
                          <th key={h} className={`text-left text-xs font-semibold ${t.textMuted} px-3 py-3 whitespace-nowrap`}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {dataElements.filter((de) => de.businessTerm || de.description).map((de, i) => (
                        <motion.tr key={de.businessTerm || i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}
                          className={`border-b last:border-0 ${t.border}`}>
                          <td className={`px-3 py-3 font-medium ${t.textPrimary} whitespace-nowrap`}>{de.businessTerm || "—"}</td>
                          <td className={`px-3 py-3 ${t.textSecondary} max-w-[200px] truncate`} title={de.description}>{de.description || "—"}</td>
                          <td className="px-3 py-3">
                            {de.criticalDataElement ? (
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${light ? "text-[hsl(0_72%_45%)] bg-[hsl(0_72%_50%/0.08)]" : "text-[hsl(0_72%_55%)] bg-[hsl(0_72%_50%/0.12)]"}`}>
                                <AlertTriangle className="h-3 w-3" /> Yes
                              </span>
                            ) : (
                              <span className={`text-xs ${t.textMuted}`}>No</span>
                            )}
                          </td>
                          <td className={`px-3 py-3 ${t.textSecondary} max-w-[140px] truncate`} title={de.systemOfRecord}>{de.systemOfRecord || "—"}</td>
                          <td className={`px-3 py-3 ${t.textSecondary} max-w-[100px] truncate`} title={de.defaultValue}>{de.defaultValue || "—"}</td>
                          <td className={`px-3 py-3 ${t.textSecondary} max-w-[140px] truncate`} title={de.validValues}>{de.validValues || "—"}</td>
                          <td className={`px-3 py-3 ${t.textMuted}`}>{de.derived ? "Yes" : "No"}</td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <EmptyState icon={Database} title="No data elements available" message="Data element information has not been provided for this data product." />
            )
          )}

          {/* ─── Data Quality ─── */}
          {activeSection === "dataquality" && (
            dataQualityRules.filter((dq) => dq.elementName || dq.rule).length > 0 ? (
              <div className={`${t.cardBg} rounded-2xl border ${t.border} overflow-hidden`}>
                <div className="p-6 pb-3">
                  <h2 className={`text-lg font-medium ${t.textPrimary}`}>Data Quality Rules</h2>
                  <p className={`text-xs ${t.textMuted} mt-1`}>{dataQualityRules.length} rule{dataQualityRules.length !== 1 ? "s" : ""} defined</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className={`border-b ${t.border}`}>
                        {["Element", "Attribute Type", "Dimension", "Rule", "PII", "Source System"].map((h) => (
                          <th key={h} className={`text-left text-xs font-semibold ${t.textMuted} px-3 py-3 whitespace-nowrap`}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {dataQualityRules.filter((dq) => dq.elementName || dq.rule).map((dq, i) => (
                        <motion.tr key={dq.elementName || i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}
                          className={`border-b last:border-0 ${t.border}`}>
                          <td className={`px-3 py-3 font-medium ${t.textPrimary} whitespace-nowrap`}>{dq.elementName || "—"}</td>
                          <td className={`px-3 py-3 ${t.textSecondary} whitespace-nowrap`}>{dq.attributeType || "—"}</td>
                          <td className={`px-3 py-3 ${t.textSecondary} whitespace-nowrap`}>{dq.dimension || "—"}</td>
                          <td className={`px-3 py-3 ${t.textSecondary} max-w-[200px] truncate`} title={dq.rule}>{dq.rule || "—"}</td>
                          <td className="px-3 py-3">
                            {dq.pii ? (
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${light ? "text-[hsl(38_80%_40%)] bg-[hsl(38_80%_50%/0.08)]" : "text-[hsl(38_80%_55%)] bg-[hsl(38_80%_50%/0.12)]"}`}>
                                <Shield className="h-3 w-3" /> PII
                              </span>
                            ) : (
                              <span className={`text-xs ${t.textMuted}`}>No</span>
                            )}
                          </td>
                          <td className={`px-3 py-3 ${t.textSecondary} whitespace-nowrap`}>{dq.sourceSystem || "—"}</td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <EmptyState icon={CheckCircle2} title="No data quality rules available" message="Data quality information has not been provided for this data product." />
            )
          )}

          {/* ─── Lineage ─── */}
          {activeSection === "lineage" && (
            lineage.filter((l) => l.sourceSystem || l.sourceTable || l.targetTable).length > 0 ? (
              <div className={`${t.cardBg} rounded-2xl border ${t.border} overflow-hidden`}>
                <div className="p-6 pb-3">
                  <h2 className={`text-lg font-medium ${t.textPrimary}`}>Data Lineage</h2>
                  <p className={`text-xs ${t.textMuted} mt-1`}>{lineage.length} lineage mapping{lineage.length !== 1 ? "s" : ""}</p>
                </div>
                <div className="space-y-2 px-6 pb-6">
                  {lineage.filter((l) => l.sourceSystem || l.sourceTable || l.targetTable).map((l, i) => {
                    const isExpanded = expandedLineageRow === i;
                    return (
                      <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}
                        className={`rounded-xl border ${t.border} overflow-hidden`}>
                        <button
                          onClick={() => setExpandedLineageRow(isExpanded ? null : i)}
                          className={`w-full flex items-center gap-4 p-4 text-left transition-colors ${light ? "hover:bg-[hsl(200_15%_97%)]" : "hover:bg-[hsl(200_25%_11%)]"}`}
                        >
                          {isExpanded ? <ChevronDown className={`h-4 w-4 ${t.textMuted} shrink-0`} /> : <ChevronRight className={`h-4 w-4 ${t.textMuted} shrink-0`} />}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`text-xs font-medium ${t.textPrimary}`}>{l.sourceSystem || "Source"}</span>
                              <span className={`text-xs ${t.textMuted}`}>{l.sourceSchema ? `${l.sourceSchema}.` : ""}{l.sourceTable || "—"}</span>
                              <span className={`text-xs ${a.softText}`}>→</span>
                              <span className={`text-xs ${t.textMuted}`}>{l.targetSchema ? `${l.targetSchema}.` : ""}{l.targetTable || "—"}</span>
                            </div>
                            {l.sourceField && (
                              <span className={`text-[11px] ${t.textMuted} mt-0.5 block`}>{l.sourceField} → {l.targetTechnicalFieldName || l.targetBusinessFieldName || "—"}</span>
                            )}
                          </div>
                          {l.pii && (
                            <span className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${light ? "text-[hsl(38_80%_40%)] bg-[hsl(38_80%_50%/0.08)]" : "text-[hsl(38_80%_55%)] bg-[hsl(38_80%_50%/0.12)]"}`}>
                              <Shield className="h-3 w-3" /> PII
                            </span>
                          )}
                        </button>
                        {isExpanded && (
                          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                            className={`border-t ${t.border} p-4`}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {/* Source */}
                              <div>
                                <h4 className={`text-xs font-medium ${a.softText} mb-3 uppercase tracking-wide`}>Source</h4>
                                <div className="space-y-1.5">
                                  {[
                                    { label: "System", value: l.sourceSystem },
                                    { label: "Schema", value: l.sourceSchema },
                                    { label: "Table", value: l.sourceTable },
                                    { label: "Field", value: l.sourceField },
                                    { label: "Functional Name", value: l.sourceFunctionalName },
                                    { label: "Metric Name", value: l.sourceMetricName },
                                    { label: "Data Type", value: l.sourceDataType },
                                    { label: "Precision", value: l.sourcePrecision },
                                    { label: "Is Key", value: l.sourceIsKey ? "Yes" : "No" },
                                    { label: "Not Null", value: l.sourceNotNull ? "Yes" : "No" },
                                  ].map((f) => (
                                    <div key={f.label} className={`flex justify-between py-1 border-b last:border-0 ${t.border}`}>
                                      <span className={`text-[11px] ${t.textMuted}`}>{f.label}</span>
                                      <span className={`text-[11px] font-medium ${t.textPrimary}`}>{f.value || "—"}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                              {/* Target */}
                              <div>
                                <h4 className={`text-xs font-medium ${a.softText} mb-3 uppercase tracking-wide`}>Target</h4>
                                <div className="space-y-1.5">
                                  {[
                                    { label: "Schema", value: l.targetSchema },
                                    { label: "Table", value: l.targetTable },
                                    { label: "Business Field", value: l.targetBusinessFieldName },
                                    { label: "Technical Field", value: l.targetTechnicalFieldName },
                                    { label: "Description", value: l.targetDescription },
                                    { label: "Technical Alias", value: l.targetTechnicalAlias },
                                    { label: "Format", value: l.targetFormat },
                                    { label: "Length", value: l.targetLength },
                                    { label: "Data Type", value: l.targetDataType },
                                    { label: "Precision", value: l.targetPrecision },
                                    { label: "Is Key", value: l.targetIsKey ? "Yes" : "No" },
                                    { label: "Not Null", value: l.targetNotNull ? "Yes" : "No" },
                                  ].map((f) => (
                                    <div key={f.label} className={`flex justify-between py-1 border-b last:border-0 ${t.border}`}>
                                      <span className={`text-[11px] ${t.textMuted}`}>{f.label}</span>
                                      <span className={`text-[11px] font-medium ${t.textPrimary}`}>{f.value || "—"}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                            {/* Transformation */}
                            {(l.transformationLogic || l.transformationComments || l.errorHandling || l.joinKey) && (
                              <div className={`mt-4 p-3 rounded-lg ${light ? "bg-[hsl(200_15%_97%)]" : "bg-[hsl(200_25%_9%)]"} border ${t.border}`}>
                                <h4 className={`text-xs font-medium ${a.softText} mb-2 uppercase tracking-wide`}>Transformation</h4>
                                <div className="space-y-1.5">
                                  {[
                                    { label: "Logic", value: l.transformationLogic },
                                    { label: "Error Handling", value: l.errorHandling },
                                    { label: "Join Key", value: l.joinKey },
                                    { label: "Comments", value: l.transformationComments },
                                  ].filter((f) => f.value).map((f) => (
                                    <div key={f.label} className={`flex justify-between py-1 border-b last:border-0 ${t.border}`}>
                                      <span className={`text-[11px] ${t.textMuted}`}>{f.label}</span>
                                      <span className={`text-[11px] font-medium ${t.textPrimary} text-right max-w-[60%]`}>{f.value}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                            {/* Security */}
                            {(l.pii || l.piiHandling || l.securityComments) && (
                              <div className={`mt-3 p-3 rounded-lg ${light ? "bg-[hsl(38_80%_50%/0.04)]" : "bg-[hsl(38_80%_50%/0.06)]"} border ${t.border}`}>
                                <h4 className={`text-xs font-medium ${light ? "text-[hsl(38_80%_40%)]" : "text-[hsl(38_80%_55%)]"} mb-2 uppercase tracking-wide`}>Security</h4>
                                <div className="space-y-1.5">
                                  {[
                                    { label: "PII", value: l.pii ? "Yes" : "No" },
                                    { label: "PII Handling", value: l.piiHandling },
                                    { label: "Comments", value: l.securityComments },
                                  ].filter((f) => f.value).map((f) => (
                                    <div key={f.label} className={`flex justify-between py-1 border-b last:border-0 ${t.border}`}>
                                      <span className={`text-[11px] ${t.textMuted}`}>{f.label}</span>
                                      <span className={`text-[11px] font-medium ${t.textPrimary}`}>{f.value}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </motion.div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <EmptyState icon={GitBranch} title="No lineage data available" message="Lineage information has not been provided for this data product." />
            )
          )}

          {/* ─── Metrics ─── */}
          {activeSection === "metrics" && (
            metrics.filter((m) => m.name || m.description).length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {metrics.filter((m) => m.name || m.description).map((m, i) => (
                  <motion.div key={m.name || i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                    className={`${t.cardBg} rounded-2xl border ${t.border} p-5`}>
                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center mb-3 ${a.softBg}`}>
                      <BarChart3 className={`h-5 w-5 ${a.softText}`} />
                    </div>
                    <h3 className={`text-sm font-medium ${t.textPrimary} mb-1`}>{m.name}</h3>
                    {m.category && (
                      <span className={`inline-block px-2 py-0.5 rounded-lg text-[11px] font-medium mb-2 ${a.softBg} ${a.softText}`}>
                        {m.category}
                      </span>
                    )}
                    <p className={`text-xs ${t.textSecondary} leading-relaxed mb-3`}>{m.description || "—"}</p>
                    <div className="space-y-1.5">
                      {[
                        { label: "Granularity", value: m.granularity },
                        { label: "Derived From", value: m.derivedFrom },
                        { label: "Computation Logic", value: m.computationLogic },
                      ].filter((f) => f.value).map((f) => (
                        <div key={f.label} className={`flex justify-between py-1 border-b last:border-0 ${t.border}`}>
                          <span className={`text-[11px] ${t.textMuted}`}>{f.label}</span>
                          <span className={`text-[11px] font-medium ${t.textPrimary} text-right max-w-[55%] truncate`} title={f.value}>{f.value}</span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <EmptyState icon={BarChart3} title="No metrics available" message="Metrics information has not been provided for this data product." />
            )
          )}

          {/* ─── Governance ─── */}
          {activeSection === "governance" && (
            (governance.dataProductOwnerEnterpriseId || governance.dataOwnerEnterpriseId || governance.dataStewardEnterpriseId || governance.status || data.publisher) ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className={`lg:col-span-2 space-y-6`}>
                  {/* Roles */}
                  <div className={`${t.cardBg} rounded-2xl border ${t.border} p-6`}>
                    <h2 className={`text-lg font-medium ${t.textPrimary} mb-4`}>Governance Roles</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {[
                        { label: "Data Product Owner", value: governance.dataProductOwnerEnterpriseId, icon: Users },
                        { label: "Data Owner", value: governance.dataOwnerEnterpriseId, icon: Shield },
                        { label: "Data Steward", value: governance.dataStewardEnterpriseId, icon: FileText },
                      ].map((role) => (
                        <div key={role.label} className={`p-4 rounded-xl overflow-hidden ${light ? "bg-[hsl(200_15%_97%)]" : "bg-[hsl(200_25%_9%)]"} border ${t.border}`}>
                          <role.icon className={`h-5 w-5 ${a.softText} mb-2`} />
                          <span className={`text-xs ${t.textMuted} block mb-1`}>{role.label}</span>
                          <span className={`text-xs font-medium ${t.textPrimary} block truncate`} title={role.value || "N/A"}>{role.value || "N/A"}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Sensitive Data Types */}
                  {governance.sensitiveDataTypes?.filter(Boolean).length > 0 && (
                    <div className={`${t.cardBg} rounded-2xl border ${t.border} p-6`}>
                      <h3 className={`text-sm font-medium ${t.textPrimary} mb-3`}>Sensitive Data Types</h3>
                      <div className="flex flex-wrap gap-2">
                        {governance.sensitiveDataTypes.filter(Boolean).map((sdt) => (
                          <span key={sdt} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${light ? "bg-[hsl(38_80%_50%/0.08)] text-[hsl(38_80%_40%)]" : "bg-[hsl(38_80%_50%/0.12)] text-[hsl(38_80%_55%)]"}`}>
                            <Shield className="h-3.5 w-3.5" />{sdt}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                {/* Governance Details sidebar */}
                <div className={`${t.cardBg} rounded-2xl border ${t.border} p-5`}>
                  <h3 className={`text-sm font-medium ${t.textPrimary} mb-3`}>Governance Details</h3>
                  {[
                    { label: "Status", value: governance.status },
                    { label: "Credentialed", value: governance.credentialed },
                    { label: "Publisher", value: data.publisher },
                    { label: "License", value: data.license },
                    { label: "Version", value: data.version },
                    { label: "Refresh Frequency", value: data.refresh?.frequency },
                    { label: "Custom Frequency", value: data.refresh?.customFrequency },
                    { label: "Last Updated", value: data.lastUpdated ? new Date(data.lastUpdated).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : null },
                  ].map((f) => (
                    <div key={f.label} className={`flex justify-between py-2 border-b last:border-0 ${t.border}`}>
                      <span className={`text-xs ${t.textMuted}`}>{f.label}</span>
                      <span className={`text-xs font-medium ${t.textPrimary}`}>{f.value || "N/A"}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <EmptyState icon={Shield} title="No governance data available" message="Governance information has not been provided for this data product." />
            )
          )}

        </motion.div>
      </AnimatePresence>
    </>
  );
}
