import React, { useEffect, useState } from "react";
import { Download, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { downloadRepositoryZip } from "@/helpers/downloadRepositoryZip";

export function RepoDownloadForm({ initialRepoUrl = "", initialBranch = "main", tr }) {
  const [repoUrl, setRepoUrl] = useState(initialRepoUrl);
  const [branch, setBranch] = useState(initialBranch || "main");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setRepoUrl(initialRepoUrl || "");
    setBranch(initialBranch || "main");
  }, [initialRepoUrl, initialBranch]);

  async function handleDownload(event) {
    event.preventDefault();

    if (!repoUrl.trim()) {
      setError("Repository URL is required");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await downloadRepositoryZip({
        repo_url: repoUrl.trim(),
        branch: branch.trim() || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed");
    } finally {
      setLoading(false);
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