# Config-Based Evaluation System

This document describes the new config-based evaluation system that replaces the previous score-based approach.

## Overview

The system now uses a rule-based configuration approach where each site can define custom rules for evaluating user behavior. Instead of calculating a numerical score, the system evaluates behavior against configured rules and determines actions (ALLOW, DENY, CHALLENGE).

## Key Components

### 1. Behavior Rules

Each rule consists of:
- **name**: Human-readable name for the rule
- **enabled**: Whether the rule is active
- **weight**: Importance of the rule (0-1)
- **action**: What action to take if rule passes (ALLOW, DENY, CHALLENGE)
- **conditions**: Array of conditions that must be met

### 2. Behavior Conditions

Each condition specifies:
- **field**: The behavior data field to check
- **operator**: Comparison operator (eq, ne, gt, gte, lt, lte, in, not_in, regex)
- **value**: The value to compare against
- **description**: Human-readable description

### 3. Available Fields

- `mouse_move_count`: Number of mouse movements
- `mouse_avg_speed`: Average mouse movement speed
- `scroll_distance`: Total scroll distance
- `scroll_events`: Number of scroll events
- `keypress_count`: Number of keypresses
- `keypress_interval_var`: Variance in keypress intervals
- `interaction_duration_sec`: Total interaction duration
- `time_to_first_click`: Time to first click
- `screen_resolution`: Screen resolution string
- `navigator_platform`: Browser platform

## Configuration Management

### Get Configuration
```http
GET /api/sites/{siteKey}/evaluation-config
```

### Update Configuration
```http
PUT /api/sites/{siteKey}/evaluation-config
Content-Type: application/json

{
  "rules": [
    {
      "name": "Mouse Movement Check",
      "enabled": true,
      "weight": 0.3,
      "action": "CHALLENGE",
      "conditions": [
        {
          "field": "mouse_move_count",
          "operator": "gte",
          "value": 5,
          "description": "At least 5 mouse movements"
        }
      ]
    }
  ],
  "default_action": "CHALLENGE",
  "require_all_rules": false
}
```

### Get Template
```http
GET /api/evaluation-configs/template
```

## Default Configuration

The system includes a default configuration with these rules:

1. **Mouse Movement Check**: Ensures minimum mouse activity
2. **Interaction Duration Check**: Validates reasonable interaction time
3. **Time to First Click Check**: Ensures natural response time
4. **Platform Consistency Check**: Validates platform information
5. **Suspicious Behavior Detection**: Detects obvious bot behavior

## Evaluation Logic

1. **Rule Evaluation**: Each enabled rule is evaluated against the behavior data
2. **Condition Matching**: All conditions in a rule must pass for the rule to pass
3. **Overall Result**: Determined by `require_all_rules` setting:
   - `true`: All rules must pass
   - `false`: At least one rule must pass
4. **Action Determination**: Highest priority action from passed rules (DENY > CHALLENGE > ALLOW)

## API Response Changes

### Execute Endpoint
```json
{
  "success": true,
  "data": {
    "token": "jwt_token_here",
    "evaluation_result": {
      "passed": true,
      "action": "CHALLENGE",
      "matched_rules": ["Mouse Movement Check"],
      "failed_rules": ["Interaction Duration Check"]
    }
  }
}
```

### Siteverify Endpoint
```json
{
  "success": true,
  "evaluation_result": {
    "passed": true,
    "action": "CHALLENGE",
    "matched_rules": ["Mouse Movement Check"],
    "failed_rules": ["Interaction Duration Check"]
  },
  "action": "login",
  "hostname": "example.com",
  "challenge_ts": "2024-01-01T12:00:00.000Z"
}
```

## Migration from Score-Based System

The system automatically migrates existing sites to use the default configuration. No manual intervention is required.

## Benefits

1. **Flexibility**: Each site can define custom evaluation criteria
2. **Transparency**: Clear rules and conditions for evaluation
3. **Maintainability**: Easy to modify and update rules
4. **Granular Control**: Fine-grained control over behavior evaluation
5. **Action-Based**: Direct action determination instead of score interpretation
