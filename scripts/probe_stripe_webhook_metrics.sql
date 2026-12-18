-- Metric probe query for Prometheus sql_exporter, Datadog Database Monitoring, and Grafana dashboards.
-- Evaluates webhook failure status over the last 1 hour without aborting or throwing exceptions.
-- Usage: psql "$DATABASE_URL" -f scripts/probe_stripe_webhook_metrics.sql

SELECT
    CASE WHEN COUNT(*) = 0 THEN 0 ELSE 1 END AS is_unhealthy,
    COUNT(*) AS failed_last_1h
FROM stripe_webhook_events
WHERE status = 'failed'
  AND received_at >= NOW() - INTERVAL '1 hour';
