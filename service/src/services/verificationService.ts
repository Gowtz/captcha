import { v4 as uuidv4 } from 'uuid';
import pool from '../config/database';
import redisClient from '../config/redis';
import { VerificationRecord, ExecuteRequest, UserBehaviorData, SiteEvaluationConfig, EvaluationResult } from '../types';
import { ConfigBasedEvaluator } from '../utils/evaluation';
import { JWTUtils } from '../utils/jwt';

export class VerificationService {
  /**
   * Create a new verification record and return a token
   */
  static async createVerification(
    siteKey: string,
    behaviorData: ExecuteRequest
  ): Promise<{ token: string; evaluation_result: EvaluationResult }> {
    const id = uuidv4();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    // Get site evaluation configuration
    const configQuery = 'SELECT * FROM site_evaluation_configs WHERE site_key = $1';
    const configResult = await pool.query(configQuery, [siteKey]);
    
    let config: SiteEvaluationConfig;
    if (configResult.rows.length === 0) {
      // Use default configuration if none exists
      config = {
        id: '',
        site_key: siteKey,
        rules: ConfigBasedEvaluator.getDefaultConfig(),
        default_action: 'CHALLENGE',
        require_all_rules: false,
        created_at: new Date(),
        updated_at: new Date()
      };
    } else {
      config = {
        ...configResult.rows[0],
        rules: configResult.rows[0].rules
      };
    }

    // Evaluate behavior using config-based system
    const evaluationResult = ConfigBasedEvaluator.evaluateBehavior(behaviorData, config);

    // Store verification in database
    const query = `
      INSERT INTO verifications (
        id, site_key, token, evaluation_result, action, domain, url, 
        behavior_data, created_at, expires_at, is_verified
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), $9, false)
      RETURNING *
    `;

    const behaviorDataJson = JSON.stringify({
      mouse_move_count: behaviorData.mouse_move_count,
      mouse_avg_speed: behaviorData.mouse_avg_speed,
      scroll_distance: behaviorData.scroll_distance,
      scroll_events: behaviorData.scroll_events,
      keypress_count: behaviorData.keypress_count,
      keypress_interval_var: behaviorData.keypress_interval_var,
      interaction_duration_sec: behaviorData.interaction_duration_sec,
      time_to_first_click: behaviorData.time_to_first_click,
      screen_resolution: behaviorData.screen_resolution,
      navigator_platform: behaviorData.navigator_platform
    });

    // Generate JWT token
    const token = JWTUtils.generateToken({
      token_id: id,
      site_key: siteKey,
      evaluation_result: evaluationResult,
      action: behaviorData.action,
      timestamp: Date.now()
    });

    await pool.query(query, [
      id, siteKey, token, JSON.stringify(evaluationResult), behaviorData.action,
      behaviorData.domain, behaviorData.url, behaviorDataJson,
      expiresAt
    ]);

    // Cache the verification for quick lookup
    await redisClient.setEx(
      `verification:${id}`,
      300, // 5 minutes
      JSON.stringify({
        id,
        site_key: siteKey,
        evaluation_result: evaluationResult,
        action: behaviorData.action,
        created_at: new Date(),
        expires_at: expiresAt
      })
    );

    return { token, evaluation_result: evaluationResult };
  }

  /**
   * Verify a token and return the verification details
   */
  static async verifyToken(token: string, siteSecret: string): Promise<{
    success: boolean;
    evaluation_result: EvaluationResult;
    action: string;
    hostname: string;
    challenge_ts: string;
    'error-codes'?: string[];
  }> {
    try {
      // Decode and verify JWT
      const decoded = JWTUtils.verifyToken(token);
      if (!decoded) {
        return {
          success: false,
          evaluation_result: {
            passed: false,
            action: 'DENY',
            matched_rules: [],
            failed_rules: [],
            details: []
          },
          action: '',
          hostname: '',
          challenge_ts: '',
          'error-codes': ['invalid-input-response']
        };
      }

      // Check cache first
      let verification = await redisClient.get(`verification:${decoded.token_id}`);
      let verificationData;

      if (verification) {
        verificationData = JSON.parse(verification);
      } else {
        // Query database
        const query = 'SELECT * FROM verifications WHERE id = $1';
        const result = await pool.query(query, [decoded.token_id]);

        if (result.rows.length === 0) {
          return {
            success: false,
            evaluation_result: {
              passed: false,
              action: 'DENY',
              matched_rules: [],
              failed_rules: [],
              details: []
            },
            action: '',
            hostname: '',
            challenge_ts: '',
            'error-codes': ['invalid-input-response']
          };
        }

        verificationData = result.rows[0];
      }

      // Check if token is expired
      if (new Date() > new Date(verificationData.expires_at)) {
        return {
          success: false,
          evaluation_result: {
            passed: false,
            action: 'DENY',
            matched_rules: [],
            failed_rules: [],
            details: []
          },
          action: '',
          hostname: '',
          challenge_ts: '',
          'error-codes': ['timeout-or-duplicate']
        };
      }

      // Mark as verified in database
      await pool.query(
        'UPDATE verifications SET is_verified = true WHERE id = $1',
        [decoded.token_id]
      );

      // Remove from cache to prevent reuse
      await redisClient.del(`verification:${decoded.token_id}`);

      const evaluationResult = typeof verificationData.evaluation_result === 'string' 
        ? JSON.parse(verificationData.evaluation_result) 
        : verificationData.evaluation_result;

      return {
        success: evaluationResult.passed,
        evaluation_result: evaluationResult,
        action: verificationData.action,
        hostname: verificationData.domain,
        challenge_ts: new Date(verificationData.created_at).toISOString()
      };
    } catch (error) {
      console.error('Token verification error:', error);
      return {
        success: false,
        evaluation_result: {
          passed: false,
          action: 'DENY',
          matched_rules: [],
          failed_rules: [],
          details: []
        },
        action: '',
        hostname: '',
        challenge_ts: '',
        'error-codes': ['invalid-input-response']
      };
    }
  }

  /**
   * Get verification statistics
   */
  static async getVerificationStats(siteKey: string, days: number = 7): Promise<{
    total: number;
    successful: number;
    action_distribution: { allow: number; deny: number; challenge: number };
  }> {
    const query = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN is_verified = true THEN 1 END) as successful,
        COUNT(CASE WHEN evaluation_result->>'action' = 'ALLOW' THEN 1 END) as allow_count,
        COUNT(CASE WHEN evaluation_result->>'action' = 'DENY' THEN 1 END) as deny_count,
        COUNT(CASE WHEN evaluation_result->>'action' = 'CHALLENGE' THEN 1 END) as challenge_count
      FROM verifications 
      WHERE site_key = $1 
        AND created_at >= NOW() - INTERVAL '${days} days'
    `;

    const result = await pool.query(query, [siteKey]);
    const row = result.rows[0];

    return {
      total: parseInt(row.total),
      successful: parseInt(row.successful),
      action_distribution: {
        allow: parseInt(row.allow_count),
        deny: parseInt(row.deny_count),
        challenge: parseInt(row.challenge_count)
      }
    };
  }

  /**
   * Get recent verifications for a site
   */
  static async getRecentVerifications(
    siteKey: string, 
    limit: number = 50, 
    offset: number = 0
  ): Promise<VerificationRecord[]> {
    const query = `
      SELECT * FROM verifications 
      WHERE site_key = $1 
      ORDER BY created_at DESC 
      LIMIT $2 OFFSET $3
    `;

    const result = await pool.query(query, [siteKey, limit, offset]);
    return result.rows.map(row => ({
      ...row,
      evaluation_result: typeof row.evaluation_result === 'string' 
        ? JSON.parse(row.evaluation_result) 
        : row.evaluation_result
    }));
  }

  /**
   * Clean up expired verifications
   */
  static async cleanupExpiredVerifications(): Promise<number> {
    const query = 'DELETE FROM verifications WHERE expires_at < NOW()';
    const result = await pool.query(query);
    return (result.rowCount ?? 0);
  }

  /**
   * Get analytics data for a site
   */
  static async getAnalyticsData(siteKey: string, days: number = 30): Promise<any[]> {
    const query = `
      SELECT 
        DATE_TRUNC('day', created_at) as date,
        COUNT(*) as total_verifications,
        COUNT(CASE WHEN is_verified = true THEN 1 END) as successful_verifications,
        COUNT(CASE WHEN evaluation_result->>'action' = 'ALLOW' THEN 1 END) as allowed_count,
        COUNT(CASE WHEN evaluation_result->>'action' = 'DENY' THEN 1 END) as denied_count,
        COUNT(CASE WHEN evaluation_result->>'action' = 'CHALLENGE' THEN 1 END) as challenged_count
      FROM verifications 
      WHERE site_key = $1 
        AND created_at >= NOW() - INTERVAL '${days} days'
      GROUP BY DATE_TRUNC('day', created_at)
      ORDER BY date DESC
    `;

    const result = await pool.query(query, [siteKey]);
    return result.rows;
  }
}
