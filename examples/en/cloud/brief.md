# Multi-tenant cloud platform

Draw the cloud architecture for a business campus. Show how tenants access shared services and how the platform manages resources. Stack four layers in the center. Draw a downward arrow from access to cloud services, then upward arrows from infrastructure to resource management and from resource management to cloud services.

Put the four entry points on the left. Campus staff use the staff portal, tenant companies use the tenant console, service providers use the public API, and IoT devices connect through the device gateway.

1. **Access** includes DNS resolution, CDN delivery, a web application firewall (WAF), a load balancer and an API gateway.
2. **Cloud services** fall into three groups. Core services provide virtual machines, SSD storage, private networks (VPCs) and managed MySQL databases. Platform services use Kubernetes for container orchestration, RabbitMQ for message queues, Redis for distributed caching and Argo CD for continuous delivery. The two business applications handle space leasing and visitor access.
3. **Resource management** covers scheduling, VM image management, tenant quotas, usage-based billing, autoscaling, and backup and recovery.
4. **Infrastructure** groups hardware into three pools. Compute includes general-purpose, GPU and edge nodes. Storage includes block, file and object storage. Networking includes switches, routers and firewalls. Add a strip for rack power, precision cooling, integrated fire protection and physical access control in the data center.

Put two panels on the right. Operations covers monitoring and alerts, configuration changes and versions, ticket intake and assignment, and cost analysis based on usage and invoices. Security covers single sign-on and MFA, role and policy enforcement, activity logs for audits, data masking and backups.

At the bottom, trace a staff member looking up a lease. The staff portal resolves the domain through DNS. The request passes through the CDN, WAF, load balancer and API gateway. The leasing application reads the record from the database.
