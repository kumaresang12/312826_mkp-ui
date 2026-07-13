import React, { useEffect, useMemo, useState } from "react";
import { useQuery } from "@apollo/client/react";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
// import { ListVectorConfigurations } from "../../../../helpers/GraphQL/Queries";
// import { getImage } from "../../../../helpers/util-common";
import AddEditVectorStore from "./AddEditVectorStore";
import { ListVectorConfigurations } from "../../../helpers/GraphQL/Queries";
import "@/styles/settings_css/objectstore.css";


function truncateUrl(url, maxLen = 46) {
  const s = String(url || "").trim();
  if (!s || s.length <= maxLen) return s;
  return `${s.slice(0, 18)}...${s.slice(-22)}`;
}

function mapVectorConfigs(items) {
  if (!Array.isArray(items)) return [];

  return items.map((item, idx) => {
    const id =
      item?.id ??
      item?.vectorId ??
      item?.vector_id ??
      `vector-${idx}`;

    return {
      id: String(id),
      vectorId: item?.vectorId ?? item?.vector_id ?? item?.id,
      vectorType: item?.vectorType ?? item?.type ?? "Milvus",
      url: item?.url ?? item?.host ?? "",
      port: item?.port ?? "",
      username: item?.username ?? item?.user ?? "",
      password: item?.password ?? "",
      raw: item,
    };
  });
}

export default function VectorStore() {
  const { t: tr } = useTranslation();
  const [selectedId, setSelectedId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [vectors, setVectors] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);

  const {
    data: getVectorData,
    error: getVectorDataError,
    loading: getVectorDataLoading,
    networkStatus: getVectorNetworkStatus,
    refetch: refetchVectorConfigs,
  } = useQuery(ListVectorConfigurations, {
    variables: {lang: selectedLanguage},
    notifyOnNetworkStatusChange: true,
    fetchPolicy: "cache-and-network",
  });

  const isLoading = getVectorDataLoading || getVectorNetworkStatus === 4;

  useEffect(() => {
    if (getVectorDataError) {
      setLoadError(
        getVectorDataError?.message ||
          tr("settings.integrations.vectorStore.errors.failedToLoadConfigs", {
            defaultValue: "Failed to load vector configs.",
          })
      );
      setVectors([]);
      return;
    }

    const out = getVectorData?.listVectorConfig;
    if (!out) return;

    const statusCode = out?.statusCode;
    if (statusCode != null && Number(statusCode) !== 200) {
      setLoadError(
        out?.statusMessage ||
          tr("settings.integrations.vectorStore.errors.failedToLoadConfigs", {
            defaultValue: "Failed to load vector configs.",
          })
      );
      setVectors([]);
      return;
    }

    const list = mapVectorConfigs(out?.data);
    setVectors(list);
    setLoadError(null);

    if (list.length > 0) {
      setSelectedId((prev) => prev ?? list[0].id);
    } else {
      setSelectedId(null);
    }
  }, [getVectorData, getVectorDataError]);

  const selectedVector = useMemo(() => {
    return vectors.find((v) => v.id === selectedId) || null;
  }, [vectors, selectedId]);

  const openAdd = () => {
    setSelectedId(null);
    setShowForm(true);
  };

  const openEdit = (vector) => {
    setSelectedId(vector.id);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
  };

  const submitSave = async () => {
    await refetchVectorConfigs();
    setShowForm(false);
  };

  if (showForm) {
    return (
      <AddEditVectorStore
        onClose={closeForm}
        onSubmit={submitSave}
        oldData={selectedVector}
        emptyData={!selectedVector}
      />
    );
  }

  return (
    <div className="settings-vectorstore-configuration-wrap">
      <section
        className="settings-vectorstore-configuration-card"
        aria-label={tr("settings.integrations.vectorStore.list.ariaLabel", {
          defaultValue: "Vector Store Configuration",
        })}
      >
        <div className="settings-vectorstore-configuration-head">
          <div>
            <div className="settings-vectorstore-configuration-title">
              {tr("settings.integrations.vectorStore.list.title", {
                defaultValue: "Vector Store",
              })}
            </div>
            <div className="settings-vectorstore-configuration-subtitle">
              {tr("settings.integrations.vectorStore.list.subtitle", {
                defaultValue:
                  "A vector store stores embeddings and enables fast similarity-based search and retrieval.",
              })}
            </div>
          </div>

          <button
            type="button"
            className="settings-vectorstore-configuration-newBtn"
            onClick={openAdd}
          >
            {tr("settings.integrations.vectorStore.buttons.addVectorConfig", {
              defaultValue: "Add Vector Config",
            })}{" "}
            <span className="settings-vectorstore-configuration-plus">+</span>
          </button>
        </div>

        <div className="settings-vectorstore-configuration-table-header">
          <span
            className="settings-vectorstore-configuration-th settings-vectorstore-configuration-th-radio"
            aria-hidden="true"
          />
          <span className="settings-vectorstore-configuration-th">
            {tr("settings.integrations.vectorStore.labels.vectorType", {
              defaultValue: "Vector Type",
            })}
          </span>
          <span className="settings-vectorstore-configuration-th">
            {tr("settings.integrations.vectorStore.labels.url", { defaultValue: "URL" })}
          </span>
          <span className="settings-vectorstore-configuration-th">
            {tr("settings.integrations.vectorStore.labels.username", {
              defaultValue: "User",
            })}
          </span>
          <span className="settings-vectorstore-configuration-th settings-vectorstore-configuration-th-actions">
            {tr("common.actions", { defaultValue: "Actions" })}
          </span>
        </div>

        <div className="settings-vectorstore-configuration-list">
          {isLoading ? (
            <div className="objectstorage-card" style={{ background: "white" }}>
              <div className="objectstorage-card-body">
                <div className="objectstorage-field-label">
                  {tr("settings.integrations.objectStore.loadingConfig", {
                    defaultValue: "Loading configuration...",
                  })}
                </div>
              </div>
            </div>
          ) : loadError ? (
            <div className="settings-vectorstore-configuration-empty-row">{loadError}</div>
          ) : vectors.length === 0 ? (
            <div className="settings-vectorstore-configuration-empty-row">
              {tr("settings.integrations.vectorStore.list.emptyNoConfigs", {
                defaultValue:
                  "No vector configs yet. Click \"{{action}}\" to add one.",
                action: `${tr("settings.integrations.vectorStore.buttons.addVectorConfig", {
                  defaultValue: "Add Vector Config",
                })} +`,
              })}
            </div>
          ) : (
            vectors.map((vector) => {
              const isSelected = vector.id === selectedId;

              return (
                <div
                  key={vector.id}
                  className={`settings-vectorstore-configuration-horizontal-box ${
                    isSelected ? "is-selected" : ""
                  }`}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedId(vector.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedId(vector.id);
                    }
                  }}
                  aria-pressed={isSelected}
                >
                  <span className="settings-vectorstore-configuration-box-radio-cell">
                    <span className="settings-vectorstore-configuration-radio" aria-hidden="true">
                      {isSelected && (
                        <span className="settings-vectorstore-configuration-radio-dot" />
                      )}
                    </span>
                  </span>

                  <span className="settings-vectorstore-configuration-box-cell">
                    {vector.vectorType || "—"}
                  </span>

                  <span
                    className="settings-vectorstore-configuration-box-cell settings-vectorstore-configuration-box-url"
                    title={vector.url || ""}
                  >
                    {truncateUrl(vector.url) || "—"}
                  </span>

                  <span className="settings-vectorstore-configuration-box-cell">
                    {vector.username || "—"}
                  </span>

                  <span className="settings-vectorstore-configuration-box-actions">
                    <button
                      type="button"
                      className="settings-vectorstore-configuration-editBtn"
                      aria-label={tr("settings.integrations.vectorStore.aria.editVectorConfig", {
                        defaultValue: "Edit vector config",
                      })}
                      title={tr("common.edit", { defaultValue: "Edit" })}
                      onClick={(e) => {
                        e.stopPropagation();
                        openEdit(vector);
                      }}
                    >
                      <img
                        className="settings-vectorstore-configuration-icon"
                        // src={getImage("edit.svg")}
                        height={20}
                        alt={tr("common.edit", { defaultValue: "Edit" })}
                      />
                    </button>

                    <button
                      type="button"
                      className="settings-vectorstore-configuration-deleteBtn"
                      aria-label={tr("settings.integrations.vectorStore.aria.deleteVectorConfig", {
                        defaultValue: "Delete vector config",
                      })}
                      title={tr("common.comingSoon", { defaultValue: "Coming soon" })}
                      style={{ cursor: "default" }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <img
                        className="settings-vectorstore-configuration-icon"
                        // src={getImage("removefile.svg")}
                        height={20}
                        alt={tr("settings.integrations.vectorStore.actions.delete", {
                          defaultValue: "Delete",
                        })}
                      />
                    </button>
                  </span>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}