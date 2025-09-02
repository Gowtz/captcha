import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import pool from '../config/database';
import redisClient from '../config/redis';
import { SiteConfig } from '../types';

export class SiteService {
  /**
   * Create a new site configuration with keys
   */
  static async createSite(domain: string, projectName: string): Promise<SiteConfig> {
    const id = uuidv4();
    const siteKey = `gk_site_${crypto.randomBytes(16).toString('hex')}`;
    const siteSecret = `gk_secret_${crypto.randomBytes(32).toString('hex')}`;

    const query = `
      INSERT INTO sites (id, site_key, site_secret, domain, project_name, created_at, updated_at, is_active)
      VALUES ($1, $2, $3, $4, $5, NOW(), NOW(), true)
      RETURNING *
    `;

    const result = await pool.query(query, [id, siteKey, siteSecret, domain, projectName]);
    const site = result.rows[0];

    // Cache the site configuration
    await this.cacheSiteConfig(site);

    return site;
  }

  /**
   * Get site configuration by site key
   */
  static async getSiteBySiteKey(siteKey: string): Promise<SiteConfig | null> {
    // Try cache first
    const cached = await redisClient.get(`site:${siteKey}`);
    if (cached) {
      return JSON.parse(cached);
    }

    // Query database
    const query = 'SELECT * FROM sites WHERE site_key = $1 AND is_active = true';
    const result = await pool.query(query, [siteKey]);

    if (result.rows.length === 0) {
      return null;
    }

    const site = result.rows[0];
    await this.cacheSiteConfig(site);
    return site;
  }

  /**
   * Get site configuration by site secret
   */
  static async getSiteBySiteSecret(siteSecret: string): Promise<SiteConfig | null> {
    // Try cache first
    const cached = await redisClient.get(`site_secret:${siteSecret}`);
    if (cached) {
      return JSON.parse(cached);
    }

    // Query database
    const query = 'SELECT * FROM sites WHERE site_secret = $1 AND is_active = true';
    const result = await pool.query(query, [siteSecret]);

    if (result.rows.length === 0) {
      return null;
    }

    const site = result.rows[0];
    await this.cacheSiteConfig(site);
    return site;
  }

  /**
   * Verify domain matches site configuration
   */
  static async verifyDomain(siteKey: string, domain: string): Promise<boolean> {
    const site = await this.getSiteBySiteKey(siteKey);
    if (!site) return false;

    // Allow exact match or subdomain
    return domain === site.domain || domain.endsWith(`.${site.domain}`);
  }

  /**
   * Get all sites for management
   */
  static async getAllSites(limit: number = 50, offset: number = 0): Promise<SiteConfig[]> {
    const query = `
      SELECT * FROM sites 
      WHERE is_active = true 
      ORDER BY created_at DESC 
      LIMIT $1 OFFSET $2
    `;
    
    const result = await pool.query(query, [limit, offset]);
    return result.rows;
  }

  /**
   * Update site configuration
   */
  static async updateSite(id: string, updates: Partial<Pick<SiteConfig, 'domain' | 'project_name' | 'is_active'>>): Promise<SiteConfig | null> {
    const updateFields = [];
    const values = [];
    let paramIndex = 1;

    if (updates.domain !== undefined) {
      updateFields.push(`domain = $${paramIndex++}`);
      values.push(updates.domain);
    }

    if (updates.project_name !== undefined) {
      updateFields.push(`project_name = $${paramIndex++}`);
      values.push(updates.project_name);
    }

    if (updates.is_active !== undefined) {
      updateFields.push(`is_active = $${paramIndex++}`);
      values.push(updates.is_active);
    }

    if (updateFields.length === 0) {
      throw new Error('No fields to update');
    }

    updateFields.push(`updated_at = NOW()`);
    values.push(id);

    const query = `
      UPDATE sites 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    
    if (result.rows.length === 0) {
      return null;
    }

    const site = result.rows[0];
    
    // Update cache
    await this.cacheSiteConfig(site);
    
    return site;
  }

  /**
   * Delete site (soft delete)
   */
  static async deleteSite(id: string): Promise<boolean> {
    const query = 'UPDATE sites SET is_active = false, updated_at = NOW() WHERE id = $1';
    const result = await pool.query(query, [id]);
    
    if ((result.rowCount ?? 0) === 0) {
      return false;
    }

    // Remove from cache
    const site = await pool.query('SELECT site_key, site_secret FROM sites WHERE id = $1', [id]);
    if (site.rows.length > 0) {
      const { site_key, site_secret } = site.rows[0];
      await redisClient.del(`site:${site_key}`);
      await redisClient.del(`site_secret:${site_secret}`);
    }

    return true;
  }

  /**
   * Cache site configuration
   */
  private static async cacheSiteConfig(site: SiteConfig): Promise<void> {
    const cacheData = JSON.stringify(site);
    const ttl = 3600; // 1 hour

    await Promise.all([
      redisClient.setEx(`site:${site.site_key}`, ttl, cacheData),
      redisClient.setEx(`site_secret:${site.site_secret}`, ttl, cacheData)
    ]);
  }

  /**
   * Get site statistics
   */
  static async getSiteStatistics(siteKey: string, days: number = 30): Promise<any> {
    const query = `
      SELECT 
        COUNT(*) as total_verifications,
        COUNT(CASE WHEN evaluation_result->>'action' = 'ALLOW' THEN 1 END) as allowed_count,
        COUNT(CASE WHEN evaluation_result->>'action' = 'DENY' THEN 1 END) as denied_count,
        COUNT(CASE WHEN evaluation_result->>'action' = 'CHALLENGE' THEN 1 END) as challenged_count,
        DATE_TRUNC('day', created_at) as date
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
