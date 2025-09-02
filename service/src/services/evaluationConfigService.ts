import pool from '../config/database';
import { SiteEvaluationConfig, BehaviorRule} from '../types';
import { ConfigBasedEvaluator } from '../utils/evaluation';
import fs from 'fs';
export class EvaluationConfigService {
  /**
   * Get evaluation configuration for a site
   */
  static async getConfig(siteKey: string): Promise<SiteEvaluationConfig | null> {
    // Get the base config
    const configQuery = 'SELECT * FROM site_evaluation_configs WHERE site_key = $1';
    const configResult = await pool.query(configQuery, [siteKey]);

    if (configResult.rows.length === 0) {
      return null;
    }

    const config = configResult.rows[0];

    // Get all enabled global rules with conditions
    const rulesQuery = `
      SELECT 
        br.id,
        br.name,
        br.enabled,
        br.weight,
        br.action,
        br.priority,
        jsonb_agg(
          jsonb_build_object(
            'field', brc.field,
            'operator', brc.operator,
            'value', brc.value,
            'description', brc.description,
            'order_index', brc.order_index
          ) ORDER BY brc.order_index
        ) as conditions
      FROM behavior_rules br
      LEFT JOIN behavior_rule_conditions brc ON br.id = brc.rule_id
      WHERE br.enabled = true
      GROUP BY br.id, br.name, br.enabled, br.weight, br.action, br.priority
      ORDER BY br.priority, br.weight DESC
    `;

    const rulesResult = await pool.query(rulesQuery);
    
    // If no rules exist in database, populate with defaults
    if (rulesResult.rows.length === 0) {
      console.log('No rules found in database, populating with defaults...');
      await this.populateDefaultRules();
      
      // Query again after populating
      const updatedRulesResult = await pool.query(rulesQuery);
      const rules: BehaviorRule[] = updatedRulesResult.rows.map(row => ({
        name: row.name,
        enabled: row.enabled,
        weight: parseFloat(row.weight),
        priority: row.priority,
        action: row.action,
        conditions: row.conditions.map((cond: any) => ({
          field: cond.field,
          operator: cond.operator,
          value: this.parseConditionValue(cond.value),
          description: cond.description
        }))
      }));
      
      return {
        id: config.id,
        site_key: config.site_key,
        rules,
        default_action: config.default_action,
        require_all_rules: config.require_all_rules,
        created_at: config.created_at,
        updated_at: config.updated_at
      };
    }
    
    const rules: BehaviorRule[] = rulesResult.rows.map(row => ({
      name: row.name,
      enabled: row.enabled,
      weight: parseFloat(row.weight),
      priority: row.priority,
      action: row.action,
      conditions: row.conditions.map((cond: any) => ({
        field: cond.field,
        operator: cond.operator,
        value: this.parseConditionValue(cond.value),
        description: cond.description
      }))
    }));

    return {
      id: config.id,
      site_key: config.site_key,
      rules,
      default_action: config.default_action,
      require_all_rules: config.require_all_rules,
      created_at: config.created_at,
      updated_at: config.updated_at
    };
  }

  /**
   * Create or update evaluation configuration for a site
   */
  static async upsertConfig(
    siteKey: string,
    config: Partial<SiteEvaluationConfig>
  ): Promise<SiteEvaluationConfig> {
    const existingConfig = await this.getConfig(siteKey);

    if (existingConfig) {
      // Update existing configuration
      await this.updateConfig(siteKey, config);
    } else {
      // Create new configuration
      await this.createConfig(siteKey, config);
    }

    return this.getConfig(siteKey) as Promise<SiteEvaluationConfig>;
  }

  /**
   * Create new configuration
   */
  private static async createConfig(
    siteKey: string,
    config: Partial<SiteEvaluationConfig>
  ): Promise<void> {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Insert base config
      const configQuery = `
        INSERT INTO site_evaluation_configs (
          site_key, default_action, require_all_rules
        )
        VALUES ($1, $2, $3)
      `;

      await client.query(configQuery, [
        siteKey,
        config.default_action || 'CHALLENGE',
        config.require_all_rules !== undefined ? config.require_all_rules : false
      ]);

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Update existing configuration
   */
  private static async updateConfig(
    siteKey: string,
    config: Partial<SiteEvaluationConfig>
  ): Promise<void> {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Update base config
      if (config.default_action !== undefined || config.require_all_rules !== undefined) {
        const updateQuery = `
          UPDATE site_evaluation_configs 
          SET 
            default_action = COALESCE($1, default_action),
            require_all_rules = COALESCE($2, require_all_rules),
            updated_at = NOW()
          WHERE site_key = $3
        `;

        await client.query(updateQuery, [
          config.default_action,
          config.require_all_rules,
          siteKey
        ]);
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Delete evaluation configuration for a site
   */
  static async deleteConfig(siteKey: string): Promise<boolean> {
    const query = 'DELETE FROM site_evaluation_configs WHERE site_key = $1';
    const result = await pool.query(query, [siteKey]);
    return (result.rowCount ?? 0) > 0;
  }

  /**
   * Get all evaluation configurations
   */
  static async getAllConfigs(): Promise<SiteEvaluationConfig[]> {
    const query = 'SELECT DISTINCT site_key FROM site_evaluation_configs';
    const result = await pool.query(query);
    
    const configs: SiteEvaluationConfig[] = [];
    for (const row of result.rows) {
      const config = await this.getConfig(row.site_key);
      if (config) {
        configs.push(config);
      }
    }
    
    return configs;
  }

  /**
   * Get all global rules
   */
  static async getAllRules(): Promise<BehaviorRule[]> {
    const query = `
      SELECT 
        br.id,
        br.name,
        br.enabled,
        br.weight,
        br.action,
        br.priority,
        jsonb_agg(
          jsonb_build_object(
            'field', brc.field,
            'operator', brc.operator,
            'value', brc.value,
            'description', brc.description,
            'order_index', brc.order_index
          ) ORDER BY brc.order_index
        ) as conditions
      FROM behavior_rules br
      LEFT JOIN behavior_rule_conditions brc ON br.id = brc.rule_id
      GROUP BY br.id, br.name, br.enabled, br.weight, br.action, br.priority
      ORDER BY br.priority, br.weight DESC
    `;

    const result = await pool.query(query);
    
    // If no rules exist, populate with defaults
    if (result.rows.length === 0) {
      console.log('No rules found in getAllRules, populating with defaults...');
      await this.populateDefaultRules();
      
      // Query again after populating
      const updatedResult = await pool.query(query);
      return updatedResult.rows.map(row => ({
        name: row.name,
        enabled: row.enabled,
        weight: parseFloat(row.weight),
        priority: row.priority,
        action: row.action,
        conditions: row.conditions.map((cond: any) => ({
          field: cond.field,
          operator: cond.operator,
          value: this.parseConditionValue(cond.value),
          description: cond.description
        }))
      }));
    }
    
    return result.rows.map(row => ({
      name: row.name,
      enabled: row.enabled,
      weight: parseFloat(row.weight),
      priority: row.priority,
      action: row.action,
      conditions: row.conditions.map((cond: any) => ({
        field: cond.field,
        operator: cond.operator,
        value: this.parseConditionValue(cond.value),
        description: cond.description
      }))
    }));
  }

  /**
   * Create or update a global rule
   */
  static async upsertRule(rule: Partial<BehaviorRule>): Promise<BehaviorRule> {
    if (!rule.name) {
      throw new Error('Rule name is required');
    }

    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Check if rule exists
      const existingRuleQuery = 'SELECT id FROM behavior_rules WHERE name = $1';
      const existingRuleResult = await client.query(existingRuleQuery, [rule.name]);

      if (existingRuleResult.rows.length > 0) {
        // Update existing rule
        const ruleId = existingRuleResult.rows[0].id;
        
        const updateRuleQuery = `
          UPDATE behavior_rules 
          SET 
            enabled = COALESCE($1, enabled),
            weight = COALESCE($2, weight),
            action = COALESCE($3, action),
            priority = COALESCE($4, priority),
            updated_at = NOW()
          WHERE id = $5
        `;

        await client.query(updateRuleQuery, [
          rule.enabled,
          rule.weight,
          rule.action,
          rule.priority,
          ruleId
        ]);

        // Update conditions if provided
        if (rule.conditions !== undefined) {
          // Delete existing conditions
          await client.query('DELETE FROM behavior_rule_conditions WHERE rule_id = $1', [ruleId]);
          
          // Insert new conditions
          for (let j = 0; j < rule.conditions.length; j++) {
            const condition = rule.conditions[j];
            
            const conditionQuery = `
              INSERT INTO behavior_rule_conditions (
                rule_id, field, operator, value, description, order_index
              )
              VALUES ($1, $2, $3, $4, $5, $6)
            `;

            await client.query(conditionQuery, [
              ruleId,
              condition.field,
              condition.operator,
              this.serializeConditionValue(condition.value),
              condition.description,
              j
            ]);
          }
        }
      } else {
        // Create new rule
        const insertRuleQuery = `
          INSERT INTO behavior_rules (
            name, enabled, weight, action, priority
          )
          VALUES ($1, $2, $3, $4, $5)
          RETURNING id
        `;

        const ruleResult = await client.query(insertRuleQuery, [
          rule.name,
          rule.enabled !== undefined ? rule.enabled : true,
          rule.weight !== undefined ? rule.weight : 0.5,
          rule.action || 'CHALLENGE',
          rule.priority !== undefined ? rule.priority : 0
        ]);

        const ruleId = ruleResult.rows[0].id;

        // Insert conditions
        if (rule.conditions && rule.conditions.length > 0) {
          for (let j = 0; j < rule.conditions.length; j++) {
            const condition = rule.conditions[j];
            
            const conditionQuery = `
              INSERT INTO behavior_rule_conditions (
                rule_id, field, operator, value, description, order_index
              )
              VALUES ($1, $2, $3, $4, $5, $6)
            `;

            await client.query(conditionQuery, [
              ruleId,
              condition.field,
              condition.operator,
              this.serializeConditionValue(condition.value),
              condition.description,
              j
            ]);
          }
        }
      }

      await client.query('COMMIT');
      
      // Return the updated/created rule
      const allRules = await this.getAllRules();
      return allRules.find(r => r.name === rule.name)!;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Delete a global rule
   */
  static async deleteRule(ruleName: string): Promise<boolean> {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Get rule ID
      const ruleQuery = 'SELECT id FROM behavior_rules WHERE name = $1';
      const ruleResult = await client.query(ruleQuery, [ruleName]);

      if (ruleResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return false;
      }

      const ruleId = ruleResult.rows[0].id;

      // Delete conditions first
      await client.query('DELETE FROM behavior_rule_conditions WHERE rule_id = $1', [ruleId]);
      
      // Delete rule
      const result = await client.query('DELETE FROM behavior_rules WHERE id = $1', [ruleId]);

      await client.query('COMMIT');
      return (result.rowCount ?? 0) > 0;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Parse condition value from database
   */
  private static parseConditionValue(value: string): any {
    // Try to parse as JSON first
    try {
      return JSON.parse(value);
    } catch {
      // If not JSON, try to parse as number
      const num = parseFloat(value);
      if (!isNaN(num)) {
        return num;
      }
      // Return as string
      return value;
    }
  }

  /**
   * Serialize condition value for database storage
   */
  private static serializeConditionValue(value: any): string {
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    return String(value);
  }

  /**
   * Validate a configuration
   */
  static validateConfig(config: Partial<SiteEvaluationConfig>): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (config.default_action && !['ALLOW', 'DENY', 'CHALLENGE'].includes(config.default_action)) {
      errors.push('default_action must be one of: ALLOW, DENY, CHALLENGE');
    }

    if (config.rules) {
      if (!Array.isArray(config.rules)) {
        errors.push('rules must be an array');
      } else {
        config.rules.forEach((rule, index) => {
          if (!rule.name) {
            errors.push(`Rule ${index}: name is required`);
          }
          if (typeof rule.enabled !== 'boolean') {
            errors.push(`Rule ${index}: enabled must be a boolean`);
          }
          if (rule.weight && (rule.weight < 0 || rule.weight > 1)) {
            errors.push(`Rule ${index}: weight must be between 0 and 1`);
          }
          if (!['ALLOW', 'DENY', 'CHALLENGE'].includes(rule.action)) {
            errors.push(`Rule ${index}: action must be one of: ALLOW, DENY, CHALLENGE`);
          }
          if (!Array.isArray(rule.conditions) || rule.conditions.length === 0) {
            errors.push(`Rule ${index}: conditions must be a non-empty array`);
          } else {
            rule.conditions.forEach((condition, condIndex) => {
              if (!condition.field) {
                errors.push(`Rule ${index}, Condition ${condIndex}: field is required`);
              }
              if (!['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'in', 'not_in', 'regex'].includes(condition.operator)) {
                errors.push(`Rule ${index}, Condition ${condIndex}: invalid operator`);
              }
              if (condition.value === undefined || condition.value === null) {
                errors.push(`Rule ${index}, Condition ${condIndex}: value is required`);
              }
            });
          }
        });
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Get default configuration template
   */
  static getDefaultConfigTemplate(): BehaviorRule[] {
    return ConfigBasedEvaluator.getDefaultConfig();
  }

  /**
   * Populate the database with default rules if they don't exist.
   */
  private static async populateDefaultRules(): Promise<void> {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Check if default rules already exist
      const existingRulesQuery = `
        SELECT COUNT(*) FROM behavior_rules WHERE name IN ($1, $2, $3)
      `;
      const existingRulesResult = await client.query(existingRulesQuery, [
        'Mouse Movement Check', 'Interaction Duration Check', 'Suspicious Behavior Detection'
      ]);

      if (parseInt(existingRulesResult.rows[0].count) === 0) {
        console.log('Populating default rules...');
        const defaultRules = this.getDefaultConfigTemplate();
        for (const rule of defaultRules) {
          await this.upsertRule(rule);
        }
        console.log('Default rules populated successfully.');
      } else {
        console.log('Default rules already exist, skipping population.');
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Initialize the database with default rules and configurations.
   * Call this method when the service starts to ensure the database is properly populated.
   */
  static async initializeDatabase(): Promise<void> {
    try {
      console.log('Initializing database with default rules...');
      
      // Ensure default rules exist
      await this.populateDefaultRules();
      
      // Check if demo site exists, if not create it
      const demoSiteQuery = 'SELECT COUNT(*) FROM sites WHERE site_key = $1';
      const demoSiteResult = await pool.query(demoSiteQuery, ['demo-site-key-12345']);
      
      if (parseInt(demoSiteResult.rows[0].count) === 0) {
        console.log('Creating demo site...');
        const createSiteQuery = `
          INSERT INTO sites (site_key, site_secret, domain, project_name, is_active)
          VALUES ($1, $2, $3, $4, $5)
        `;
        await pool.query(createSiteQuery, [
          'demo-site-key-12345',
          'demo-site-secret-67890',
          'localhost',
          'Demo Project',
          true
        ]);
      }
      
      // Check if demo site has evaluation config, if not create it
      const demoConfigQuery = 'SELECT COUNT(*) FROM site_evaluation_configs WHERE site_key = $1';
      const demoConfigResult = await pool.query(demoConfigQuery, ['demo-site-key-12345']);
      
      if (parseInt(demoConfigResult.rows[0].count) === 0) {
        console.log('Creating demo site evaluation config...');
        const createConfigQuery = `
          INSERT INTO site_evaluation_configs (site_key, default_action, require_all_rules)
          VALUES ($1, $2, $3)
        `;
        await pool.query(createConfigQuery, ['demo-site-key-12345', 'CHALLENGE', false]);
      }
      
      console.log('Database initialization completed successfully.');
    } catch (error) {
      console.error('Database initialization failed:', error);
      throw error;
    }
  }
}
