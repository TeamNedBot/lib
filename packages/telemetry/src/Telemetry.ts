import { metrics, trace, type Meter, type Tracer } from '@opentelemetry/api';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { NodeSDK, type NodeSDKConfiguration } from '@opentelemetry/sdk-node';
import { PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { BatchSpanProcessor } from '@opentelemetry/sdk-trace-base';
import type { Logger } from '@teamnedbot/logger';

export interface TelemetryOptions {
    logger: Logger;
    serviceName: string;
    serviceVersion?: string;
    environment?: string;
    endpoint?: string;
    traceEndpoint?: string;
    metricsEndpoint?: string;
    headers?: Record<string, string>;
    metricExportInterval?: number;
    enabled?: boolean;
    sdk?: Omit<NodeSDKConfiguration, 'resource' | 'traceExporter' | 'metricReader' | 'metricReaders' | 'spanProcessors'>;
}

export class Telemetry {
    private readonly logger: Logger;
    private readonly options: TelemetryOptions;
    private sdk: NodeSDK | null = null;
    private spanProcessor: BatchSpanProcessor | null = null;
    private metricReader: PeriodicExportingMetricReader | null = null;
    private started = false;
    private startPromise: Promise<void> | null = null;
    private shutdownPromise: Promise<void> | null = null;

    public constructor(options: TelemetryOptions) {
        this.logger = options.logger;
        this.options = options;
    }

    public get active(): boolean {
        return this.started;
    }

    /**
     * Starts OpenTelemetry metrics and tracing
     */
    public start(): Promise<void> {
        if (this.started) return Promise.resolve();
        if (this.startPromise) return this.startPromise;
        if (this.options.enabled === false) {
            this.logger.debug('Telemetry disabled');
            return Promise.resolve();
        }

        this.startPromise = this.startSDK();

        return this.startPromise;
    }

    /**
     * Returns an OpenTelemetry tracer
     */
    public getTracer(name = this.options.serviceName, version?: string): Tracer {
        return trace.getTracer(name, version);
    }

    /**
     * Returns an OpenTelemetry meter
     */
    public getMeter(name = this.options.serviceName, version?: string): Meter {
        return metrics.getMeter(name, version);
    }

    /**
     * Flushes pending telemetry data
     */
    public async flush(): Promise<void> {
        if (!this.sdk || !this.started) return;

        await Promise.all([
            this.spanProcessor?.forceFlush(),
            this.metricReader?.forceFlush()
        ]);
    }

    /**
     * Flushes pending telemetry data and shuts down OpenTelemetry
     */
    public shutdown(): Promise<void> {
        if (!this.sdk || !this.started) return Promise.resolve();
        if (this.shutdownPromise) return this.shutdownPromise;

        this.shutdownPromise = this.sdk.shutdown().then(() => {
            this.started = false;
            this.sdk = null;
            this.spanProcessor = null;
            this.metricReader = null;
            this.startPromise = null;
            this.shutdownPromise = null;
            this.logger.info('Telemetry shut down');
        });

        return this.shutdownPromise;
    }

    private async startSDK(): Promise<void> {
        try {
            const endpoint = this.options.endpoint;
            const traceExporter = new OTLPTraceExporter({
                ...(this.options.traceEndpoint === undefined && endpoint === undefined ? {} : {
                    url: this.options.traceEndpoint ?? `${endpoint?.replace(/\/$/, '')}/v1/traces`
                }),
                ...(this.options.headers === undefined ? {} : { headers: this.options.headers })
            });
            const metricExporter = new OTLPMetricExporter({
                ...(this.options.metricsEndpoint === undefined && endpoint === undefined ? {} : {
                    url: this.options.metricsEndpoint ?? `${endpoint?.replace(/\/$/, '')}/v1/metrics`
                }),
                ...(this.options.headers === undefined ? {} : { headers: this.options.headers })
            });
            this.spanProcessor = new BatchSpanProcessor(traceExporter);
            this.metricReader = new PeriodicExportingMetricReader({
                exporter: metricExporter,
                ...(this.options.metricExportInterval === undefined ? {} : {
                    exportIntervalMillis: this.options.metricExportInterval
                })
            });
            const resourceAttributes: Record<string, string> = {
                'service.name': this.options.serviceName,
                ...(this.options.serviceVersion === undefined ? {} : { 'service.version': this.options.serviceVersion }),
                ...(this.options.environment === undefined ? {} : { 'deployment.environment.name': this.options.environment })
            };

            this.sdk = new NodeSDK({
                ...this.options.sdk,
                resource: resourceFromAttributes(resourceAttributes),
                metricReader: this.metricReader,
                spanProcessors: [this.spanProcessor]
            });

            await this.sdk.start();
            this.started = true;
            this.logger.info('Telemetry initialised');
        } catch (error) {
            this.sdk = null;
            this.spanProcessor = null;
            this.metricReader = null;
            this.startPromise = null;
            throw error;
        }
    }
}