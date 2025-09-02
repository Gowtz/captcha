export interface UserBehaviorData {
  mouse_move_count: number;
  mouse_avg_speed: number;
  scroll_distance: number;
  scroll_events: number;
  keypress_count: number;
  keypress_interval_var: number;
  interaction_duration_sec: number;
  time_to_first_click: number;
  screen_resolution: string;
  navigator_platform: string;
}

export interface ExecuteOptions {
  action: string;
}

export interface GateKeeperConfig {
  baseUrl?: string;
  timeout?: number;
}
