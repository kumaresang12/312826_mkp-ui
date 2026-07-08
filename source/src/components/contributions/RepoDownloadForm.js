import React, { useEffect, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { useMutation } from "@apollo/client/react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CLONE_AND_DOWNLOAD_REPO } from "@/helpers/GraphQL/Mutations";

export function RepoDownloadForm({ initialRepoUrl = "", initialBranch = "main", skillName, tr }) {
  const [repoUrl, setRepoUrl] = useState(initialRepoUrl);
  const [branch, setBranch] = useState(initialBranch || "main");
  const [error, setError] = useState("");

  const [cloneAndDownload, { loading }] = useMutation(CLONE_AND_DOWNLOAD_REPO);

  useEffect(() => {
    
    setBranch(initialBranch || "main");
  }, [initialRepoUrl, initialBranch]);

  async function handleDownload(event) {
    event.preventDefault();

    if (!repoUrl.trim()) {
      setError("Repository URL is required");
      return;
    }

    setError("");

    try {
      const { data } = await cloneAndDownload({
        variables: { skillName, branch: branch.trim() || null },
      });

      const result = data?.cloneAndDownloadRepo;
     
      if (!result?.success) throw new Error(result?.error || "Download failed");
// zip file stored in memory
      const bytes = Uint8Array.from(atob(result.fileContent), (c) => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: "application/zip" });
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = result.filename || "repository.zip";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed");
    }
  }

  return (
    <form className="space-y-3 rounded-md border border-border bg-muted/20 p-4" onSubmit={handleDownload}>
      <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Download className="h-4 w-4" />
        Download Repository
      </div>

      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px]">
        <div className="space-y-2">
          <Label htmlFor="repo-download-url">
            {tr("ppl.registerActivate.source.repoUrl", { defaultValue: "Repository URL" })}
          </Label>
          <Input
            id="repo-download-url"
            value={repoUrl}
            onChange={(event) => {
              setRepoUrl(event.target.value);
              setError("");
            }}
            placeholder="https://github.com/org/repository.git"
            disabled={loading}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="repo-download-branch">
            {tr("ppl.registerActivate.source.branch", { defaultValue: "Branch" })}
          </Label>
          <Input
            id="repo-download-branch"
            value={branch}
            onChange={(event) => setBranch(event.target.value)}
            placeholder="main"
            disabled={loading}
          />
        </div>
      </div>

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <Button type="submit" disabled={loading || !repoUrl.trim()}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
        {loading ? "Downloading..." : "Download Repository"}
      </Button>
    </form>
  );
}