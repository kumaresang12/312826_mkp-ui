import React, { useEffect, useState } from "react";
import "@/styles/settings_css/SecretStoreConfig.css";
import { useQuery } from "@apollo/client/react";
import { useTranslation } from "react-i18next";

import ConfigureNewSecretStore from "./SecretStoreConfig";
import { FETCH_SECRET_STORE_CONFIGURATIONS } from "../../../helpers/GraphQL/Queries";
import { getImage } from "../../../helpers/util-common";

const SecretStoreConfiguration = () => {
  const { t: tr } = useTranslation();
  const [selectedId, setSelectedId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [secretStoreList, setSecretStoreList] = useState([]);
  const [loadError, setLoadError] = useState(null);

  const {
    data: secretStoreData,
    error: secretStoreDataError,
    loading: secretStoreDataLoading,
    networkStatus: secretStoreNetworkStatus,
    refetch: refetchSecretStoreConfigs,
  } = useQuery(FETCH_SECRET_STORE_CONFIGURATIONS, {
    notifyOnNetworkStatusChange: true,
    fetchPolicy: "cache-and-network",
  });

  const isLoading = secretStoreDataLoading || secretStoreNetworkStatus === 4;

  useEffect(() => {
    if (secretStoreDataError) {
      setLoadError(
        secretStoreDataError?.message ||
          tr("settings.integrations.secretStore.errors.failedToLoadConfigs", {
            defaultValue: "Failed to load secret store configs.",
          })
      );
      setSecretStoreList([]);
      return;
    }

    const res = secretStoreData?.fetchSecretStoreConfiguration;
    if (!res) return;

    const statusCode = res?.statusCode;
    if (statusCode != null && Number(statusCode) !== 200) {
      setLoadError(
        tr("settings.integrations.secretStore.errors.failedToLoadConfigs", {
          defaultValue: "Failed to load secret store configs.",
        })
      );
      setSecretStoreList([]);
      return;
    }

    const mapped = res?.data;
    const list = Array.isArray(mapped) ? mapped : [];
    setSecretStoreList(list);
    setLoadError(null);

    if (!selectedId && list.length) setSelectedId(list[0].id);
  }, [secretStoreData, secretStoreDataError, selectedId]);

  const openAdd = () => setShowForm(true);
  const closeAdd = () => setShowForm(false);

  const submitAdd = async () => {
    setShowForm(false);
    await refetchSecretStoreConfigs();
  };

  const selectedStore = secretStoreList.find((v) => v.id === selectedId);

  return (
    <ConfigureNewSecretStore
      onClose={closeAdd}
      onSubmit={submitAdd}
      oldData={secretStoreList}
      emptyData={!selectedId}
    />
  ) 
}

export default SecretStoreConfiguration;