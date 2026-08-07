import { useEffect, useState } from "react";
import { useSelector } from "react-redux";

/**
 * Loads compliance checks (fetchActiveValidations) when runtime and department are set.
 * Uses the parent lazy query so normalizedChecks / AudienceSelector counts stay in sync.
 */
export function useDeployedAgentRuntimeCompliance({
  tr,
  toast,
  fetchComplianceChecks,
  selectedDepartmentApiId,
  selectedRuntime,
  setValidationErrors,
}) {
  const [complianceLoaded, setComplianceLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");

  const selectedLanguage = useSelector((state) => state?.commonReducer?.currentLang);

  useEffect(() => {
    if (!String(selectedRuntime || "").trim()) {
      setComplianceLoaded(false);
      setLoadError("");
      return;
    }
    const departmentId = Number(selectedDepartmentApiId);
    if (!Number.isFinite(departmentId) || departmentId <= 0) {
      setComplianceLoaded(false);
      setLoadError("");
      return;
    }

    let cancelled = false;
    setLoadError("");

    (async () => {
      try {
        const result = await fetchComplianceChecks({
          variables: {
            departmentId,
            assetType: "Agent",
            contributionType: "source_code",
            lang:selectedLanguage
          },
        });
        if (cancelled) return;
        if (result?.error) {
          setComplianceLoaded(false);
          const msg =
            result.error.message ||
            tr("ppl.registerActivate.runtime.errors.loadFailed", { defaultValue: "Could not load compliance checks." });
          setLoadError(msg);
          toast({
            title: tr("ppl.registerActivate.runtime.errors.loadFailedTitle", { defaultValue: "Load failed" }),
            description: msg,
            variant: "destructive",
          });
          return;
        }
        setComplianceLoaded(true);
        setValidationErrors((prev) => ({ ...prev, runtime: "" }));
        toast({
          title: tr("ppl.registerActivate.runtime.loadSuccessTitle", { defaultValue: "Compliance checks loaded" }),
          description: tr("ppl.registerActivate.runtime.loadSuccessDesc", {
            defaultValue: "Compliance data is ready for this department.",
          }),
        });
      } catch (e) {
        if (cancelled) return;
        setComplianceLoaded(false);
        const msg =
          e?.message || tr("ppl.registerActivate.runtime.errors.loadFailed", { defaultValue: "Could not load compliance checks." });
        setLoadError(msg);
        toast({
          title: tr("ppl.registerActivate.runtime.errors.loadFailedTitle", { defaultValue: "Load failed" }),
          description: msg,
          variant: "destructive",
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedRuntime, selectedDepartmentApiId, fetchComplianceChecks, setValidationErrors, toast, tr]);

  return {
    deployedRuntimeComplianceLoaded: complianceLoaded,
    deployedRuntimeLoadError: loadError,
  };
}
