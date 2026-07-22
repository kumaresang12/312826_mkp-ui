import dataproductManifestTemplate from "../../../helpers/asset/files/dataproduct-manifest-template.json";

export const downloadDataProductManifest = () => {
  const blob = new Blob(
    [JSON.stringify(dataproductManifestTemplate, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "dataproduct-manifest-template.json";
  anchor.click();

  URL.revokeObjectURL(url);
};