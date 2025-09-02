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

export interface ExecuteRequest extends UserBehaviorData {
  action: string;
  domain: string;
  url: string;
  timestamp: number;
}

export interface SiteConfig {
  id: string;
  site_key: string;
  site_secret: string;
  domain: string;
  project_name: string;
  created_at: Date;
  updated_at: Date;
  is_active: boolean;
}

// New config-based evaluation types
export interface BehaviorRule {
  name: string;
  enabled: boolean;
  weight: number; // 0-1, how much this rule affects the final decision
  priority: number; // Order in which rules are evaluated (lower = higher priority)
  conditions: BehaviorCondition[];
  action: 'ALLOW' | 'DENY' | 'CHALLENGE';
}

export interface BehaviorCondition {
  field: keyof UserBehaviorData;
  operator: 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'not_in' | 'regex';
  value: any;
  description?: string;
}

export interface SiteEvaluationConfig {
  id: string;
  site_key: string;
  rules: BehaviorRule[];
  default_action: 'ALLOW' | 'DENY' | 'CHALLENGE';
  require_all_rules: boolean; // true = all rules must pass, false = any rule can pass
  created_at: Date;
  updated_at: Date;
}

export interface EvaluationResult {
  passed: boolean;
  action: 'ALLOW' | 'DENY' | 'CHALLENGE';
  matched_rules: string[];
  failed_rules: string[];
  details: RuleEvaluationDetail[];
}

export interface RuleEvaluationDetail {
  rule_name: string;
  passed: boolean;
  matched_conditions: string[];
  failed_conditions: string[];
}

export interface VerificationRecord {
  id: string;
  site_key: string;
  token: string;
  evaluation_result: EvaluationResult;
  action: string;
  domain: string;
  url: string;
  behavior_data: UserBehaviorData;
  created_at: Date;
  expires_at: Date;
  is_verified: boolean;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface TokenPayload {
  token_id: string;
  site_key: string;
  evaluation_result: EvaluationResult;
  action: string;
  timestamp: number;
  exp: number;
}

export interface SiteVerifyRequest {
  token: string;
  secret: string;
}
