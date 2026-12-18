# Retail supply chain architecture

Draw a five-layer overview of how a retail chain replenishes its stores. Give each layer a distinct color and use icons for the modules. Put shared governance functions on the right and trace one replenishment order across the bottom.

- **Applications** include store ordering, a buyer workspace, a supplier portal, warehouse operations, a driver app and an operations dashboard. Show a shared access point for the web portal, mobile apps and partner API.
- **Operations** cover three business domains. Purchasing combines demand from stores, compares supplier quotes and issues purchase orders. Inventory covers incoming inspections, lot tracking and stock counts. Logistics assigns shipments, tracks them in transit and collects signed delivery receipts.
- **Services** support replenishment decisions with sales forecasts and safety stock levels. Fulfillment assigns warehouses and plans routes. Billing calculates freight charges and reconciles invoices. Exception handling flags stockouts and routes returns for approval. A shared event bus announces when a purchase order is issued, goods are received or a delivery is confirmed.
- **Data** includes master records for products, suppliers and stores. Transactional storage holds orders, the stock ledger and shipment records. Analytics storage includes a metrics store and an archive of delivery receipts.
- **IT resources** include compute nodes, a container cluster, a cache, object storage, a private network and offsite backups.

Show identity and access management with single sign-on and role assignments. Include data quality checks for invalid and duplicate IDs, API quotas and versioning, monitoring with metrics and alerts, and an audit trail for compliance.

A store requests stock, a buyer places the order and the supplier ships the goods. Warehouse staff inspect and store the goods, then pick and ship the order. The store confirms delivery.
