import { BehaviorTracker } from "./behavior-tracker";
import { ExecuteOptions, GateKeeperConfig } from "./types";

class GateKeeper {
  private behaviorTracker: BehaviorTracker;
  private config: GateKeeperConfig;
  private isReady: boolean = false;
  private readyCallbacks: (() => void)[] = [];

  constructor(config: GateKeeperConfig = {}) {
    this.config = {
      baseUrl: config.baseUrl || "http://localhost:8001",
      timeout: config.timeout || 10000,
      ...config,
    };

    this.behaviorTracker = new BehaviorTracker();
    this.initialize();
  }

  private initialize(): void {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => {
        this.setReady();
      });
    } else {
      // DOM is already loaded
      setTimeout(() => this.setReady(), 100);
    }
  }

  private setReady(): void {
    this.isReady = true;
    this.readyCallbacks.forEach((callback) => {
      try {
        callback();
      } catch (error) {
        console.error("GateKeeper ready callback error:", error);
      }
    });
    this.readyCallbacks = [];
  }

  public ready(callback: () => void): void {
    if (this.isReady) {
      setTimeout(callback, 0);
    } else {
      this.readyCallbacks.push(callback);
    }
  }

  public async execute(
    siteKey: string,
    options: ExecuteOptions,
  ): Promise<string> {
    if (!this.isReady) {
      throw new Error("GateKeeper is not ready. Use gateKeeper.ready() first.");
    }

    if (!siteKey) {
      throw new Error("Site key is required");
    }

    if (!options.action) {
      throw new Error("Action is required");
    }

    try {
      const behaviorData = this.behaviorTracker.getBehaviorData();

      const response = await fetch(
        `${this.config.baseUrl}/execute?siteKey=${encodeURIComponent(siteKey)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...behaviorData,
            action: options.action,
            domain: window.location.hostname,
            url: window.location.href,
            timestamp: Date.now(),
          }),
          signal: AbortSignal.timeout(this.config.timeout!),
        },
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.message || `HTTP error! status: ${response.status}`,
        );
      }

      const {data}= await response.json();

      if (!data.token) {
        throw new Error("Invalid response: missing token");
      }

      // Reset behavior tracker for next execution
      this.behaviorTracker.reset();

      return data.token;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error("Failed to execute GateKeeper verification");
    }
  }

  public reset(): void {
    this.behaviorTracker.reset();
  }

  public getConfig(): GateKeeperConfig {
    return { ...this.config };
  }

  public updateConfig(newConfig: Partial<GateKeeperConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }
}

// Global instance
const gateKeeper = new GateKeeper();

// Explicitly attach to window for UMD builds
if (typeof window !== "undefined") {
  (window as any).gateKeeper = gateKeeper;
}

// Export for module systems
export default gateKeeper;
