"""Check Lychee's results and explicitly report publisher access challenges."""
import json
import os
import subprocess
import sys
from pathlib import Path
from tempfile import NamedTemporaryFile

report = json.loads(Path(sys.argv[1]).read_text())
exit_code = int(os.environ["LYCHEE_EXIT"])
if exit_code not in (0, 2) or not report["successful"]:
    sys.exit(f"Link scan did not complete successfully (exit {exit_code}).")

known = set(Path(__file__).with_name("publisher-challenges.txt").read_text().splitlines())
failures = []
challenged = set()
timed_out = {entry["url"] for entries in report["timeout_map"].values() for entry in entries}
retry_urls = set(timed_out)
for source, entries in report["error_map"].items():
    for entry in entries:
        url = entry["url"]
        status = entry["status"]
        text = status.get("text", "")
        if url in known and (status.get("code") == 403 or text == "Error (cached)"):
            challenged.add(url)
        elif status.get("code") in (408, 500, 502, 503, 504) or (
            status.get("code") is None and ("HTTP/2 protocol error" in text or text.startswith("Network error:"))
        ):
            retry_urls.add(url)
        else:
            failures.append(f"{source}: {url} ({text})")
# Retry transient transport and server errors separately, with a small HTTP/1.1 request.
for url in sorted(retry_urls):
    with NamedTemporaryFile() as body:
        retry = subprocess.run(
            ["curl", "--ipv4", "--http1.1", "--silent", "--show-error", "--location", "--max-redirs", "20",
             "--proto", "=http,https", "--proto-redir", "=http,https", "--connect-timeout", "15",
             "--max-time", "30", "--retry", "3", "--retry-delay", "3", "--retry-all-errors",
             "--retry-max-time", "90", "--range", "0-1023", "--output", body.name,
             "--write-out", "%{http_code}", "--", url],
            capture_output=True, text=True,
        )
    status = retry.stdout.strip()
    if retry.returncode == 0 and status == "403" and url in known:
        challenged.add(url)
    elif retry.returncode == 0 and status.isdigit() and 200 <= int(status) < 300:
        print(f"Retry received HTTP {status}: {url}")
    else:
        failures.append(f"{url}: retry failed (curl {retry.returncode}, HTTP {status}).")

if report["unknown"] or report["unsupported"] or (report["timeouts"] and not timed_out):
    failures.append("The scan reports an unresolved timeout, unknown status, or unsupported link.")
if (exit_code or report["errors"]) and not (report["error_map"] or timed_out):
    failures.append("The scan failed without identifying the affected link.")
print(f"{report['total']} link occurrences checked, {report['successful']} successful.")
for url in sorted(challenged):
    print(f"Publisher returned 403 to the runner: {url}")
if failures:
    sys.exit("\n".join(failures))
