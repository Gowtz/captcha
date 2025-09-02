import { UserBehaviorData } from './types';

export class BehaviorTracker {
  private startTime: number;
  private mouseMovements: { x: number; y: number; timestamp: number }[] = [];
  private scrollEvents: number = 0;
  private scrollDistance: number = 0;
  private keypressEvents: { timestamp: number }[] = [];
  private firstClickTime: number | null = null;
  private lastScrollY: number = 0;

  constructor() {
    this.startTime = Date.now();
    this.initializeListeners();
  }

  private initializeListeners(): void {
    // Mouse movement tracking
    document.addEventListener('mousemove', (e) => {
      this.mouseMovements.push({
        x: e.clientX,
        y: e.clientY,
        timestamp: Date.now()
      });
      
      // Keep only recent movements to avoid memory issues
      if (this.mouseMovements.length > 1000) {
        this.mouseMovements = this.mouseMovements.slice(-500);
      }
    }, { passive: true });

    // Click tracking
    document.addEventListener('click', () => {
      if (this.firstClickTime === null) {
        this.firstClickTime = Date.now();
      }
    }, { passive: true });

    // Scroll tracking
    document.addEventListener('scroll', () => {
      this.scrollEvents++;
      const currentScrollY = window.scrollY;
      this.scrollDistance += Math.abs(currentScrollY - this.lastScrollY);
      this.lastScrollY = currentScrollY;
    }, { passive: true });

    // Keypress tracking
    document.addEventListener('keydown', () => {
      this.keypressEvents.push({ timestamp: Date.now() });
      
      // Keep only recent keypresses
      if (this.keypressEvents.length > 100) {
        this.keypressEvents = this.keypressEvents.slice(-50);
      }
    }, { passive: true });
  }

  public getBehaviorData(): UserBehaviorData {
    const currentTime = Date.now();
    const interactionDuration = (currentTime - this.startTime) / 1000;

    // Calculate mouse average speed
    let totalDistance = 0;
    let totalTime = 0;
    for (let i = 1; i < this.mouseMovements.length; i++) {
      const prev = this.mouseMovements[i - 1];
      const curr = this.mouseMovements[i];
      const distance = Math.sqrt(
        Math.pow(curr.x - prev.x, 2) + Math.pow(curr.y - prev.y, 2)
      );
      const timeDiff = (curr.timestamp - prev.timestamp) / 1000;
      if (timeDiff > 0) {
        totalDistance += distance;
        totalTime += timeDiff;
      }
    }
    const mouseAvgSpeed = totalTime > 0 ? totalDistance / totalTime : 0;

    // Calculate keypress interval variance
    let keypressIntervalVar = 0;
    if (this.keypressEvents.length > 1) {
      const intervals: number[] = [];
      for (let i = 1; i < this.keypressEvents.length; i++) {
        intervals.push(
          (this.keypressEvents[i].timestamp - this.keypressEvents[i - 1].timestamp) / 1000
        );
      }
      
      if (intervals.length > 0) {
        const avgInterval = intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length;
        const variance = intervals.reduce((sum, interval) => sum + Math.pow(interval - avgInterval, 2), 0) / intervals.length;
        keypressIntervalVar = Math.sqrt(variance);
      }
    }

    // Time to first click
    const timeToFirstClick = this.firstClickTime 
      ? (this.firstClickTime - this.startTime) / 1000 
      : interactionDuration;

    return {
      mouse_move_count: this.mouseMovements.length,
      mouse_avg_speed: Math.round(mouseAvgSpeed * 10) / 10,
      scroll_distance: Math.round(this.scrollDistance),
      scroll_events: this.scrollEvents,
      keypress_count: this.keypressEvents.length,
      keypress_interval_var: Math.round(keypressIntervalVar * 100) / 100,
      interaction_duration_sec: Math.round(interactionDuration * 10) / 10,
      time_to_first_click: Math.round(timeToFirstClick * 10) / 10,
      screen_resolution: `${screen.width}x${screen.height}`,
      navigator_platform: navigator.platform
    };
  }

  public reset(): void {
    this.startTime = Date.now();
    this.mouseMovements = [];
    this.scrollEvents = 0;
    this.scrollDistance = 0;
    this.keypressEvents = [];
    this.firstClickTime = null;
    this.lastScrollY = window.scrollY;
  }
}
