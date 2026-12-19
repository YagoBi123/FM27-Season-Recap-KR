# addon1 checks (GPT-138 build1: A1 overlay layout, A2 condition alerts, B4 entry weight)
Run from the repo root: `node dev/checks/cases/addon1/<test> .` and `python3 dev/checks/cases/addon1/native_contract.py .`
Basic edition: copy with `sed 's#ai/SeasonRecapAI#basic/SeasonRecap#g; s#SeasonRecapAI#SeasonRecap#g'` and run the copies.

## GPT-142 · condition alerts

From the repository root run each file with Node and the repository root as the first argument.
The isolated tests need no live endpoints. The dialog test uses an existing Playwright and Chromium
(PW_CHROME may name the executable) and writes its temporary profile under ./qa.

- node dev/checks/cases/addon1/alerts-rules.js .
- node dev/checks/cases/addon1/alerts-injcard.js .
- node dev/checks/cases/addon1/alerts-extra.js .
- node dev/checks/cases/addon1/alerts-delivery.js .
- node dev/checks/cases/addon1/bridges.cjs .
- node dev/checks/cases/addon1/backup-addon.js .
- node dev/checks/cases/addon1/alerts-dialog.cjs . qa/shots

The raw tick exposes all detected edges. Only run selects a physical destination.
Do not interpret several same-tick detector results as multiple visible messages.
