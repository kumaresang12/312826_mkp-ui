import React, { useEffect, useState } from "react";
import "@/styles/settings_css/ObjectStoreStyle.css";
import { useTranslation } from "react-i18next";
import { useQuery } from "@apollo/client/react";
import UpdateObjectStore from "./UpdateExistingStore";
import NewStoreConfig from "./NewStoreConfig";

import { FETCH_OBJECT_STORE_CONFIGS } from "../../../helpers/GraphQL/Queries";

function truncateUrl(url, maxLen = 46) {
  const s = String(url || "").trim();
  if (!s || s.length <= maxLen) return s;
  return `${s.slice(0, 18)}...${s.slice(-22)}`;
}

const ObjectStoreConfiguration = () => {
  const { t: tr } = useTranslation();
  const [selectedId, setSelectedId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);

  const {
    data: ObjectStoreData,
    error: ObjectStoreDataError,
    loading: ObjectStoreDataLoading,
    networkStatus: ObjectStoreNetworkStatus,
    refetch: refetchObjectStoreConfigs,
  } = useQuery(FETCH_OBJECT_STORE_CONFIGS, {
    notifyOnNetworkStatusChange: true,
    fetchPolicy: "cache-and-network",
  });

  const isLoading = ObjectStoreDataLoading || ObjectStoreNetworkStatus === 4;


  let loadError = null;
  let objectStoreList = [];

  if (ObjectStoreDataError) {
    loadError =
      ObjectStoreDataError.message ||
      tr("settings.integrations.objectStore.errors.failedToLoadConfigs", {
        defaultValue: "Failed to load object store configs.",
      });
  } else {
    const response = ObjectStoreData?.fetchObjectStoredata;
    if (response) {
      if (Number(response.statusCode) !== 200) {
        loadError =
          response.statusMessage ||
          tr("settings.integrations.objectStore.errors.failedToLoadConfigs", {
            defaultValue: "Failed to load object store configs.",
          });
      } else {
        objectStoreList = Array.isArray(response.data) ? response.data : [];
        // if (objectStoreList?.length>0){
        //     setShowEditForm(true)
        // }

      }
    }
  }

  useEffect(() => {
  const response = ObjectStoreData?.fetchObjectStoredata;

  if (response && Number(response.statusCode) === 200) {
    const list = Array.isArray(response.data) ? response.data : [];

    if (list.length > 0) {
      setShowEditForm(true);
      console.log("list first data",list[0])
      setSelectedId(list[0])
    //   const selectedStore = objectStoreList.find((v) => v.objectStorageId === selectedId);
    }
  }
}, [ObjectStoreData]);


  const openAdd = () => setShowForm(true);
  const closeAdd = () => setShowForm(false);

  const submitAdd = async () => {
    setShowForm(false);
    await refetchObjectStoreConfigs();
  };

  const submitEdit = async () => {
    await refetchObjectStoreConfigs();
  };

  
 console.log("selectedId",selectedId)
  return !showEditForm ? (
    <NewStoreConfig
      onClose={closeAdd}
      onSubmit={submitAdd}
      objectStoreList={objectStoreList}

    />
  ) :  
    <UpdateObjectStore
      onSubmit={submitEdit}
      onClose={() => setShowEditForm(false)}
      objectStoreList={objectStoreList}
      existingData={selectedId}
    />
}

export default ObjectStoreConfiguration;