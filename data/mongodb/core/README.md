# Core MongoDB (intentionally not exported)
The Core MongoDB contains ledger_blocks, ledger_items, ledger_locks,
ledger_admin_actions, audit_blocks, audit_items, audit_locks, audit_admin_actions,
alerts, signals_security, signals_ml and ml_predictions, among other operational data.
These records were not queried or exported because they can contain sensitive
information or link to protected records. The Core backend's
src/config/mongo.js calls ensureIndexes during connectMongo, and the existing
application creates records as needed. See the parent README for restoration.
