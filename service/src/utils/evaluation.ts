import { UserBehaviorData, BehaviorRule, BehaviorCondition, EvaluationResult, RuleEvaluationDetail, SiteEvaluationConfig } from '../types';

export class ConfigBasedEvaluator {
  /**
   * Evaluate user behavior against configured rules
   */
  static evaluateBehavior(
    behaviorData: UserBehaviorData,
    config: SiteEvaluationConfig
  ): EvaluationResult {
    const details: RuleEvaluationDetail[] = [];
    const matchedRules: string[] = [];
    const failedRules: string[] = [];

    // Evaluate each enabled rule
    for (const rule of config.rules) {
      if (!rule.enabled) continue;

      const ruleResult = this.evaluateRule(behaviorData, rule);
      details.push(ruleResult);

      if (ruleResult.passed) {
        matchedRules.push(rule.name);
      } else {
        failedRules.push(rule.name);
      }
    }

    // Determine overall result based on configuration
    const passed = this.determineOverallResult(config, details);

    // Determine action based on rules and configuration
    const action = this.determineAction(config, details, passed);

    return {
      passed,
      action,
      matched_rules: matchedRules,
      failed_rules: failedRules,
      details
    };
  }

  /**
   * Evaluate a single rule against behavior data
   */
  private static evaluateRule(
    behaviorData: UserBehaviorData,
    rule: BehaviorRule
  ): RuleEvaluationDetail {
    const matchedConditions: string[] = [];
    const failedConditions: string[] = [];

    // Check if all conditions in the rule pass
    let allConditionsPassed = true;

    for (const condition of rule.conditions) {
      const conditionPassed = this.evaluateCondition(behaviorData, condition);
      
      if (conditionPassed) {
        matchedConditions.push(condition.description || `${condition.field} ${condition.operator} ${condition.value}`);
      } else {
        failedConditions.push(condition.description || `${condition.field} ${condition.operator} ${condition.value}`);
        allConditionsPassed = false;
      }
    }

    return {
      rule_name: rule.name,
      passed: allConditionsPassed,
      matched_conditions: matchedConditions,
      failed_conditions: failedConditions
    };
  }

  /**
   * Evaluate a single condition
   */
  private static evaluateCondition(
    behaviorData: UserBehaviorData,
    condition: BehaviorCondition
  ): boolean {
    const fieldValue = behaviorData[condition.field];
    const { operator, value } = condition;

    switch (operator) {
      case 'eq':
        return fieldValue === value;
      case 'ne':
        return fieldValue !== value;
      case 'gt':
        return fieldValue > value;
      case 'gte':
        return fieldValue >= value;
      case 'lt':
        return fieldValue < value;
      case 'lte':
        return fieldValue <= value;
      case 'in':
        return Array.isArray(value) && value.includes(fieldValue);
      case 'not_in':
        return Array.isArray(value) && !value.includes(fieldValue);
      case 'regex':
        if (typeof fieldValue === 'string' && typeof value === 'string') {
          try {
            const regex = new RegExp(value);
            return regex.test(fieldValue);
          } catch {
            return false;
          }
        }
        return false;
      default:
        return false;
    }
  }

  /**
   * Determine overall result based on configuration
   */
  private static determineOverallResult(
    config: SiteEvaluationConfig,
    details: RuleEvaluationDetail[]
  ): boolean {
    const failedRules = details.filter(d => !d.passed);

    // If any rule fails, the overall result fails
    if (failedRules.length > 0) {
      return false;
    }

    // If no rules failed, check if we have any passed rules
    const passedRules = details.filter(d => d.passed);
    return passedRules.length > 0;
  }

  /**
   * Determine the final action based on evaluation results
   */
  private static determineAction(
    config: SiteEvaluationConfig,
    details: RuleEvaluationDetail[],
    passed: boolean
  ): 'ALLOW' | 'DENY' | 'CHALLENGE' {
    if (!passed) {
      return 'DENY';
    }

    // Find the highest priority action from passed rules
    const passedRules = details.filter(d => d.passed);
    let finalAction: 'ALLOW' | 'DENY' | 'CHALLENGE' = config.default_action;

    for (const detail of passedRules) {
      const rule = config.rules.find(r => r.name === detail.rule_name);
      if (rule) {
        // Priority: DENY > CHALLENGE > ALLOW
        if (rule.action === 'DENY') {
          finalAction = 'DENY';
          break;
        } else if (rule.action === 'CHALLENGE' && finalAction !== 'DENY') {
          finalAction = 'CHALLENGE';
        } else if (rule.action === 'ALLOW' && finalAction === 'ALLOW') {
          finalAction = 'ALLOW';
        }
      }
    }

    return finalAction;
  }

  /**
   * Get default evaluation configuration for a new site
   */
  static getDefaultConfig(): BehaviorRule[] {
    return [
      {
        name: 'Mouse Movement Check',
        enabled: true,
        weight: 0.3,
        priority: 0,
        action: 'CHALLENGE',
        conditions: [
          {
            field: 'mouse_move_count',
            operator: 'gte',
            value: 5,
            description: 'At least 5 mouse movements'
          },
          {
            field: 'mouse_avg_speed',
            operator: 'gte',
            value: 1,
            description: 'Average mouse speed at least 1 pixel/second'
          }
        ]
      },

      {
        name: 'Time to First Click Check',
        enabled: true,
        weight: 0.2,
        priority: 1,
        action: 'CHALLENGE',
        conditions: [
          {
            field: 'time_to_first_click',
            operator: 'gte',
            value: 0.5,
            description: 'Time to first click at least 0.5 seconds'
          },
        ]
      },
     
    ];
  }
}
