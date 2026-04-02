import React, { useEffect, useMemo, useState } from "react";
import { useQuery } from "@apollo/client/react";
import { useSelector } from "react-redux";
// import { ListVectorConfigurations } from "../../../../helpers/GraphQL/Queries";
// import { getImage } from "../../../../helpers/util-common";
import AddEditVectorStore from "./AddEditVectorStore";
import { ListVectorConfigurations } from "../../../helpers/GraphQL/Queries";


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
      setLoadError(getVectorDataError?.message || "Failed to load vector configs.");
      setVectors([]);
      return;
    }

    const out = getVectorData?.listVectorConfig;
    if (!out) return;

    const statusCode = out?.statusCode;
    if (statusCode != null && Number(statusCode) !== 200) {
      setLoadError(out?.statusMessage || "Failed to load vector configs.");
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
        aria-label="Vector Store Configuration"
      >
        <div className="settings-vectorstore-configuration-head">
          <div>
            <div className="settings-vectorstore-configuration-title">Vector Store</div>
            <div className="settings-vectorstore-configuration-subtitle">
              A vector store stores embeddings and enables fast similarity-based search and retrieval.
            </div>
          </div>

          <button
            type="button"
            className="settings-vectorstore-configuration-newBtn"
            onClick={openAdd}
          >
            Add Vector Config <span className="settings-vectorstore-configuration-plus">+</span>
          </button>
        </div>

        <div className="settings-vectorstore-configuration-table-header">
          <span
            className="settings-vectorstore-configuration-th settings-vectorstore-configuration-th-radio"
            aria-hidden="true"
          />
          <span className="settings-vectorstore-configuration-th">Vector Type</span>
          <span className="settings-vectorstore-configuration-th">URL</span>
          <span className="settings-vectorstore-configuration-th">User</span>
          <span className="settings-vectorstore-configuration-th settings-vectorstore-configuration-th-actions">
            Actions
          </span>
        </div>

        <div className="settings-vectorstore-configuration-list">
          {isLoading ? (
            <div className="settings-vectorstore-configuration-empty-row">Loading...</div>
          ) : loadError ? (
            <div className="settings-vectorstore-configuration-empty-row">{loadError}</div>
          ) : vectors.length === 0 ? (
            <div className="settings-vectorstore-configuration-empty-row">
              No vector configs yet. Click “Add Vector Config +” to add one.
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
                      aria-label="Edit vector config"
                      title="Edit"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEdit(vector);
                      }}
                    >
                      <img
                        className="settings-vectorstore-configuration-icon"
                        // src={getImage("edit.svg")}
                        height={20}
                        alt="Edit"
                      />
                    </button>

                    <button
                      type="button"
                      className="settings-vectorstore-configuration-deleteBtn"
                      aria-label="Delete vector config"
                      title="Coming soon"
                      style={{ cursor: "default" }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <img
                        className="settings-vectorstore-configuration-icon"
                        // src={getImage("removefile.svg")}
                        height={20}
                        alt="Delete"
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