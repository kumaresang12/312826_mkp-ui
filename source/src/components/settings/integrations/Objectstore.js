import React, { useEffect, useState } from "react";
import "@/styles/settings_css/ObjectStoreStyle.css";
import { useTranslation } from "react-i18next";
import { useLazyQuery } from "@apollo/client/react";
import UpdateObjectStore from "./UpdateExistingStore";
import NewStoreConfig from "./NewStoreConfig";
import { FETCH_CONFIG_BY_TYPE_AND_NAME } from "../../../helpers/GraphQL/Queries";

const OBJECT_STORE_OPTIONS = [
  { value: "AWSS3", label: "AWS S3" },
];

function parseData(raw) {
  if (!raw) return {};
  if (typeof raw === "object") return raw;
  try { return JSON.parse(raw); } catch { return {}; }
}

const ObjectStoreConfiguration = () => {
  const { t: tr } = useTranslation();
  const objectStoreType = OBJECT_STORE_OPTIONS[0].value;
  const [existingData, setExistingData] = useState(null);
  const [isFetching, setIsFetching] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  const [fetchObjectStoreConfig] = useLazyQuery(
    FETCH_CONFIG_BY_TYPE_AND_NAME,
    { fetchPolicy: "network-only" }
  );

  const runFetch = (configName) => {
    setIsFetching(true);
    setFetchError(null);
    setExistingData(null);
    fetchObjectStoreConfig({
      variables: { configType: "OBJECTSTORE", configName },
    }).then(({ data, error }) => {
      if (error) {
        setFetchError(error);
        return;
      }
      const res = data?.fetchConfigByTypeAndName;
      if (res && Number(res.statusCode) === 200 && res.data) {
        const row = res.data;
        const configData = parseData(row.configData);
        setExistingData({
          objectStorageId: row.id,
          storageType: configData.storage_type || "",
          bucketName: configData.bucket_name || "",
          region: configData.region || "",
          configName: row.configName,
        });
      }
    }).finally(() => {
      setIsFetching(false);
    });
  };

  useEffect(() => {
    if (!objectStoreType) return;
    runFetch(objectStoreType);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [objectStoreType]);

  const handleDone = () => {
    runFetch(objectStoreType);
  };

  return (
    <div className="objectstorage-page">
      {isFetching ? (
        <div className="objectstorage-card" style={{ background: "white" }}>
          <div className="objectstorage-card-body">
            <div className="objectstorage-field-label">
              {tr("settings.integrations.objectStore.loadingConfig", {
                defaultValue: "Loading configuration...",
              })}
            </div>
          </div>
        </div>
      ) : fetchError ? (
        <div className="objectstorage-card">
          <div className="objectstorage-card-body">
            <div className="objectstorage-error">
              {tr("settings.integrations.objectStore.errors.failedToLoadConfigs", {
                defaultValue: "Failed to load object store configs.",
              })}
            </div>
          </div>
        </div>
      ) : existingData ? (
        <UpdateObjectStore
          onSubmit={handleDone}
          onClose={handleDone}
          existingData={existingData}
          configName={existingData.configName}
        />
      ) : (
        <NewStoreConfig
          objectStoreType={objectStoreType}
          onClose={handleDone}
          onSubmit={handleDone}
          objectStoreList={[]}
        />
      )}
    </div>
  );
};

export default ObjectStoreConfiguration;