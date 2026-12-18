# Storefront microservices

Show how the web store and mobile app reach an Nginx load balancer over HTTPS. Nginx forwards requests to the API gateway. The gateway calls the OAuth 2.0 authentication service, applies rate limits and routes requests to the catalog, orders and inventory services.

The catalog service checks Redis for product details. On a cache miss, it reads directly from the PostgreSQL product database. When an order is created or canceled, the orders service asks the inventory service to reserve or release stock. Both services write to a primary MySQL database that replicates to a read replica.

The orders service publishes events to RabbitMQ asynchronously. RabbitMQ pushes the events to the notification service, which sends text messages and emails. Use dashed arrows for asynchronous messages.

Show the CI/CD pipeline along the bottom. Each commit triggers automated tests and a Maven build. The pipeline then pushes the image to a registry and deploys it to the cluster.
