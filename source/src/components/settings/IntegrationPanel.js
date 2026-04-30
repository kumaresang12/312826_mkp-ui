import React from "react";
import "@/styles/settings_css/integrations.css";
import CollapsibleIntegrationSection from "./CollapsibleIntegrationSection";
import SCMAddEdit from "./integrations/SCMAddEdit";
import AddEditVectorStore from "./integrations/AddEditVectorStore";
import AddEditDbStore from "./integrations/AddEditDbStore";
import AddEditLLm from "./integrations/AddEditLLM";
import { useTranslation } from "react-i18next";
import SecretStoreConfiguration from "./integrations/SecretStore";
import ObjectStoreConfiguration from "./integrations/Objectstore";
import ContainerRegistry from "./integrations/ContainerRegistry";

export default function IntegrationsPanel() {
  const { t: tr } = useTranslation();

  const integrationSections = [
    {
      id: "llm",
      label: tr("settings.integrations.tabs.llm", { defaultValue: "LLM" }),
      subtitle: tr("settings.integrations.llm.subtitle", {
        defaultValue: "Configure LLM providers and models",
      }),
      component: <AddEditLLm />,
      defaultExpanded: true,
    },
    {
      id: "scm",
      label: tr("settings.integrations.tabs.scm", { defaultValue: "SCM" }),
      subtitle: tr("settings.integrations.scm.subtitle", {
        defaultValue: "Configure Source Control Management systems",
      }),
      component: <SCMAddEdit user="demo-user" />,
      defaultExpanded: false,
    },
    {
      id: "vector",
      label: tr("settings.integrations.tabs.vectorStore", { defaultValue: "Vector Store" }),
      subtitle: tr("settings.integrations.vectorStore.subtitle", {
        defaultValue: "Configure and validate your Vector store connection",
      }),
      component: <AddEditVectorStore />,
      defaultExpanded: false,
    },
    {
      id: "db",
      label: tr("settings.integrations.tabs.dbStore", { defaultValue: "DB Store" }),
      subtitle: tr("settings.integrations.dbStore.subtitle", {
        defaultValue: "Configure Database systems",
      }),
      component: <AddEditDbStore />,
      defaultExpanded: false,
    },
    {
      id: "secret",
      label: tr("settings.integrations.tabs.secretStore", { defaultValue: "Secret Store" }),
      subtitle: tr("settings.integrations.secretStore.subtitle", {
        defaultValue: "Configure Secret systems",
      }),
      component: <SecretStoreConfiguration />,
      defaultExpanded: false,
    },
    {
      id: "object",
      label: tr("settings.integrations.tabs.objectStore", { defaultValue: "Object Store" }),
      subtitle: tr("settings.integrations.objectStore.subtitle", {
        defaultValue: "Configure Object Store systems",
      }),
      component: <ObjectStoreConfiguration />,
      defaultExpanded: false,
    },
     {
      id: "container_registry",
      label: tr("settings.integrations.tabs.containerStore", { defaultValue: "Container Registry" }),
      subtitle: tr("settings.integrations.containerStore.subtitle", {
        defaultValue: "Configure Container Registry",
      }),
      component: <ContainerRegistry />,
      defaultExpanded: false,
    },
  ];

  return (
    <div className="settings-integrations-wrap">
      {integrationSections.map((section) => (
        <CollapsibleIntegrationSection
          key={section.id}
          title={section.label}      //  string
          subtitle={section.subtitle} //  string
          defaultExpanded={section.defaultExpanded}
        >
          {section.component}
        </CollapsibleIntegrationSection>
      ))}
    </div>
  );
}