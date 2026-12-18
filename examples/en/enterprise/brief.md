# Enterprise data platform

Draw a blue-and-white architecture matrix for a manufacturing group. Show how data moves from the factory floor to executive reporting. Keep product names as written and list platform operations tools separately on the right.

Arrange the layers from top to bottom in this order.

1. **Applications** cover three domains. Corporate reporting compares production with sales and includes cost accounting, a delivery dashboard and monthly reports. Plant managers track production lines, yield, energy use and downtime. Quality teams trace lots and process history, analyze defect patterns and receive anomaly alerts.
2. **Data services** include unified queries (ad hoc SQL, semantic queries and self-service access), metrics (definitions, dimensional modeling and publishing) and data delivery (public APIs, report subscriptions and event feeds). All three groups share a catalog for asset search, field definitions, data lineage and access requests.
3. **Compute and storage** use Spark SQL and dbt for batch processing, Flink and Kafka Streams for stream processing, Iceberg and MinIO for lakehouse storage, and ClickHouse and Redis for online analytics.
4. **Ingestion** synchronizes business data through change data capture (CDC), batch snapshots and file exchange. Industrial telemetry comes from OPC UA, MQTT and edge gateways. Message ingestion uses Kafka and includes event validation and retries.
5. **Data sources** include business systems (ERP, MES, WMS and QMS) and equipment on the factory floor (CNC machines, production line PLCs, energy meters and test equipment).

The platform operations team uses Apache Airflow for job scheduling, Kubernetes for container orchestration, Argo CD for continuous delivery, Prometheus for metrics, Grafana Loki for log analysis and Alertmanager for alert routing.
