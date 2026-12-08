"""Explicit local TODO -> issue/Project sync. Run only through the approved credential runner."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import time

ROOT = Path(__file__).resolve().parents[1]
TODO = ROOT / "TODO"
MAPPING = TODO / "tracking.json"


def gh(*arguments: str) -> object:
    result = subprocess.run(["gh", *arguments], check=True, capture_output=True, text=True, encoding="utf-8")
    return json.loads(result.stdout) if result.stdout.strip() else None


def graphql(query: str, **variables: str) -> dict:
    result = gh("api", "graphql", "-f", "query=" + query, *[part for key, value in variables.items() for part in ("-f", key + "=" + value)])
    if not isinstance(result, dict) or result.get("errors"):
        raise RuntimeError(f"GitHub GraphQL request failed: {result}")
    return result["data"]


def digest(body: str) -> str:
    return hashlib.sha256(body.encode("utf-8")).hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    if gh("api", "user")["login"].lower() != "zanark":
        raise RuntimeError("Only verified Zanark credentials may synchronize this repository.")
    config = json.loads(MAPPING.read_text(encoding="utf-8"))
    remote = gh("issue", "list", "--repo", config["repository"], "--state", "all", "--limit", "100", "--json", "number,id,url,body,title,state,stateReason")
    field_query = "query($id:ID!){node(id:$id){... on ProjectV2{items(first:100){nodes{id fieldValues(first:10){nodes{... on ProjectV2ItemFieldSingleSelectValue{name field{... on ProjectV2SingleSelectField{id}}}}} content{... on Issue{id}}}}}}}"
    project = graphql(field_query, id=config["projectId"])["node"]["items"]["nodes"]
    for path in sorted(TODO.glob("*.todo")):
        if path.name in config["excluded"]:
            continue
        text = path.read_text(encoding="utf-8")
        key = re.search(r"^ID: (MT-\d+)$", text, re.M)[1]
        title = re.search(r"^Title: (.+)$", text, re.M)[1]
        status = re.search(r"^Status: (\w+)$", text, re.M)[1]
        required = ("Milestone:", "Dependencies:", "Purpose:", "Tasks:", "Acceptance criteria:", "Completion evidence:", "Completion log:")
        if any(section not in text for section in required) or status not in config["statusOptions"]:
            raise RuntimeError(f"{path.name}: incomplete schema/status")
        marker = f"<!-- market-tea-workstream:{key} -->"
        matches = [issue for issue in remote if marker in issue["body"]]
        if len(matches) > 1:
            raise RuntimeError(f"Duplicate remote identity: {key}")
        mapped = config["items"].get(key, {})
        issue = matches[0] if matches else None
        if mapped and (not issue or mapped["number"] != issue["number"]):
            raise RuntimeError(f"Missing/changed mapped issue: {key}")
        if issue and mapped.get("bodyHash") and digest(issue["body"]) != mapped["bodyHash"]:
            raise RuntimeError(f"Unexpected remote body edit: {key}; reconcile before overwriting.")
        if not args.apply:
            print(f"{key}: {'reuse #' + str(issue['number']) if issue else 'create issue'} -> {status}")
            continue
        if not issue:
            issue = gh("api", f"repos/{config['repository']}/issues", "-f", "title=" + key + ": " + title, "-f", "body=" + marker)
            issue = {"number":issue["number"],"id":issue["node_id"],"url":issue["html_url"],"body":marker}
        url = issue["url"]
        if re.search(r"^Issue: .+$", text, re.M):
            text = re.sub(r"^Issue: .+$", "Issue: " + url, text, flags=re.M)
        else:
            text = text.replace("Title: ", "Issue: " + url + "\nTitle: ", 1)
        path.write_text(text, encoding="utf-8", newline="\n")
        body = marker + "\n\n```text\n" + text.rstrip() + "\n```\n"
        # GitHub stores body text without requiring a final newline; baseline the read-back.
        payload = {"title":key + ": " + title, "body":body, "state":"closed" if status == "DONE" else "open"}
        if status == "DONE":
            payload["state_reason"] = "completed"
        result = subprocess.run(["gh","api",f"repos/{config['repository']}/issues/{issue['number']}","--method","PATCH","--input","-"],input=json.dumps(payload),capture_output=True,text=True,encoding="utf-8",check=True)
        updated = json.loads(result.stdout)
        items = [item for item in project if item.get("content", {}).get("id") == issue["id"]]
        if len(items) > 1:
            raise RuntimeError(f"Duplicate Project issue-item: {key}")
        if items:
            item_id = items[0]["id"]
        else:
            item_id = graphql("mutation($p:ID!,$i:ID!){addProjectV2ItemById(input:{projectId:$p,contentId:$i}){item{id}}}",p=config["projectId"],i=issue["id"])["addProjectV2ItemById"]["item"]["id"]
        config["items"][key] = {"number":issue["number"],"url":url,"itemId":item_id,"bodyHash":digest(updated["body"]),"status":status}
        MAPPING.write_text(json.dumps(config,indent=2)+"\n",encoding="utf-8",newline="\n")
        graphql("mutation($p:ID!,$i:ID!,$f:ID!,$o:String!){updateProjectV2ItemFieldValue(input:{projectId:$p,itemId:$i,fieldId:$f,value:{singleSelectOptionId:$o}}){projectV2Item{id}}}",p=config["projectId"],i=item_id,f=config["statusFieldId"],o=config["statusOptions"][status])
        check = gh("issue","view",str(issue["number"]),"--repo",config["repository"],"--json","body,state,stateReason")
        if check["body"] != updated["body"] or check["state"] != payload["state"].upper() or (status == "DONE" and check["stateReason"] != "COMPLETED"):
            raise RuntimeError(f"Issue read-back failed: {key}")
        print(f"{key}: verified issue #{issue['number']} -> {status}")
    if args.apply:
        expected_names = {"NOT_STARTED":"Todo","IN_PROGRESS":"In Progress","BLOCKED":"Todo","DONE":"Done"}
        for attempt in range(4):
            project = graphql(field_query,id=config["projectId"])["node"]["items"]["nodes"]
            failures = []
            for key, mapped in config["items"].items():
                item = next((item for item in project if item["id"] == mapped["itemId"]),None)
                values = item["fieldValues"]["nodes"] if item else []
                if not any(value.get("field",{}).get("id") == config["statusFieldId"] and value.get("name") == expected_names[mapped["status"]] for value in values):
                    failures.append(key)
            if not failures:
                print(f"Verified {len(config['items'])} issue backlinks and Project memberships/statuses.")
                break
            if attempt == 3:
                raise RuntimeError(f"Project read-back failed: {failures}")
            time.sleep(2)


if __name__ == "__main__":
    main()
