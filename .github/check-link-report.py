"""Check Lychee's results and explicitly report publisher access challenges."""
import json
import os
import sys
from pathlib import Path

report = json.loads(Path(sys.argv[1]).read_text())
exit_code = int(os.environ["LYCHEE_EXIT"])
if exit_code not in (0, 2) or not report["successful"]:
    sys.exit(f"Link scan did not complete successfully (exit {exit_code}).")

known = set(Path(__file__).with_name("publisher-challenges.txt").read_text().splitlines())
failures = []
challenged = set()
for source, entries in report["error_map"].items():
    for entry in entries:
        url = entry["url"]
        status = entry["status"]
        if status.get("code") == 403 and url in known:
            challenged.add(url)
        else:
            failures.append(f"{source}: {url} ({status['text']})")
for source, entries in report["timeout_map"].items():
    failures.extend(f"{source}: {entry['url']} (timeout)" for entry in entries)

if any(report[key] for key in ("timeouts", "unknown", "unsupported")):
    failures.append("The scan reports a timeout, unknown status, or unsupported link.")
if (exit_code or report["errors"]) and not report["error_map"]:
    failures.append("The scan failed without identifying the affected link.")
print(f"{report['total']} link occurrences checked, {report['successful']} successful.")
for url in sorted(challenged):
    print(f"Publisher returned 403 to the runner: {url}")
if failures:
    sys.exit("\n".join(failures))
