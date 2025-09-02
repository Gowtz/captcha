import { Router, Request, Response } from 'express';
import { managementRateLimit, authenticateApiKey } from '../middleware';
import { validateCreateSiteRequest } from '../middleware/validation';
import { SiteService } from '../services/siteService';
import { VerificationService } from '../services/verificationService';
import { EvaluationConfigService } from '../services/evaluationConfigService';
import { ApiResponse } from '../types';

const router = Router();

// Apply authentication and rate limiting to all management routes
router.use(managementRateLimit);
router.use(authenticateApiKey);

/**
 * POST /api/sites
 * Create a new site configuration
 */
router.post('/sites',
  validateCreateSiteRequest,
  async (req: Request, res: Response) => {
    try {
      const { domain, project_name } = req.body;

      const site = await SiteService.createSite(domain, project_name);

      res.status(201).json({
        success: true,
        data: {
          id: site.id,
          site_key: site.site_key,
          site_secret: site.site_secret,
          domain: site.domain,
          project_name: site.project_name,
          created_at: site.created_at,
          is_active: site.is_active
        }
      } as ApiResponse);

    } catch (error) {
      console.error('Create site error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create site'
      } as ApiResponse);
    }
  }
);

/**
 * GET /api/sites
 * Get all sites
 */
router.get('/sites', async (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;

    const sites = await SiteService.getAllSites(limit, offset);

    res.json({
      success: true,
      data: sites.map(site => ({
        id: site.id,
        site_key: site.site_key,
        domain: site.domain,
        project_name: site.project_name,
        created_at: site.created_at,
        updated_at: site.updated_at,
        is_active: site.is_active
      }))
    } as ApiResponse);

  } catch (error) {
    console.error('Get sites error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch sites'
    } as ApiResponse);
  }
});

/**
 * PUT /api/sites/:id
 * Update site configuration
 */
router.put('/sites/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const site = await SiteService.updateSite(id, updates);

    if (!site) {
      return res.status(404).json({
        success: false,
        error: 'Site not found'
      } as ApiResponse);
    }

    res.json({
      success: true,
      data: {
        id: site.id,
        site_key: site.site_key,
        domain: site.domain,
        project_name: site.project_name,
        created_at: site.created_at,
        updated_at: site.updated_at,
        is_active: site.is_active
      }
    } as ApiResponse);

  } catch (error) {
    console.error('Update site error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update site'
    } as ApiResponse);
  }
});

/**
 * DELETE /api/sites/:id
 * Delete (deactivate) site
 */
router.delete('/sites/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const success = await SiteService.deleteSite(id);

    if (!success) {
      return res.status(404).json({
        success: false,
        error: 'Site not found'
      } as ApiResponse);
    }

    res.json({
      success: true,
      message: 'Site deleted successfully'
    } as ApiResponse);

  } catch (error) {
    console.error('Delete site error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete site'
    } as ApiResponse);
  }
});

/**
 * GET /api/sites/:siteKey/analytics
 * Get analytics for a specific site
 */
router.get('/sites/:siteKey/analytics', async (req: Request, res: Response) => {
  try {
    const { siteKey } = req.params;
    const days = parseInt(req.query.days as string) || 30;

    const [stats, analytics] = await Promise.all([
      VerificationService.getVerificationStats(siteKey, days),
      VerificationService.getAnalyticsData(siteKey, days)
    ]);

    res.json({
      success: true,
      data: {
        stats,
        analytics
      }
    } as ApiResponse);

  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch analytics'
    } as ApiResponse);
  }
});

/**
 * GET /api/sites/:siteKey/verifications
 * Get recent verifications for a site
 */
router.get('/sites/:siteKey/verifications', async (req: Request, res: Response) => {
  try {
    const { siteKey } = req.params;
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;

    const verifications = await VerificationService.getRecentVerifications(siteKey, limit, offset);

    res.json({
      success: true,
      data: verifications
    } as ApiResponse);

  } catch (error) {
    console.error('Get verifications error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch verifications'
    } as ApiResponse);
  }
});

/**
 * GET /api/sites/:siteKey/evaluation-config
 * Get evaluation configuration for a site
 */
router.get('/sites/:siteKey/evaluation-config', async (req: Request, res: Response) => {
  try {
    const { siteKey } = req.params;

    const config = await EvaluationConfigService.getConfig(siteKey);

    if (!config) {
      return res.status(404).json({
        success: false,
        error: 'Evaluation configuration not found'
      } as ApiResponse);
    }

    res.json({
      success: true,
      data: config
    } as ApiResponse);

  } catch (error) {
    console.error('Get evaluation config error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch evaluation configuration'
    } as ApiResponse);
  }
});

/**
 * PUT /api/sites/:siteKey/evaluation-config
 * Update evaluation configuration for a site
 */
router.put('/sites/:siteKey/evaluation-config', async (req: Request, res: Response) => {
  try {
    const { siteKey } = req.params;
    const configData = req.body;

    // Validate configuration
    const validation = EvaluationConfigService.validateConfig(configData);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: 'Invalid configuration',
        details: validation.errors
      } as ApiResponse);
    }

    const config = await EvaluationConfigService.upsertConfig(siteKey, configData);

    res.json({
      success: true,
      data: config
    } as ApiResponse);

  } catch (error) {
    console.error('Update evaluation config error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update evaluation configuration'
    } as ApiResponse);
  }
});

/**
 * DELETE /api/sites/:siteKey/evaluation-config
 * Delete evaluation configuration for a site
 */
router.delete('/sites/:siteKey/evaluation-config', async (req: Request, res: Response) => {
  try {
    const { siteKey } = req.params;

    const success = await EvaluationConfigService.deleteConfig(siteKey);

    if (!success) {
      return res.status(404).json({
        success: false,
        error: 'Evaluation configuration not found'
      } as ApiResponse);
    }

    res.json({
      success: true,
      message: 'Evaluation configuration deleted successfully'
    } as ApiResponse);

  } catch (error) {
    console.error('Delete evaluation config error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete evaluation configuration'
    } as ApiResponse);
  }
});

/**
 * GET /api/evaluation-configs/template
 * Get default evaluation configuration template
 */
router.get('/evaluation-configs/template', async (req: Request, res: Response) => {
  try {
    const template = EvaluationConfigService.getDefaultConfigTemplate();

    res.json({
      success: true,
      data: template
    } as ApiResponse);

  } catch (error) {
    console.error('Get template error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch template'
    } as ApiResponse);
  }
});

/**
 * GET /api/health
 * Health check endpoint
 */
router.get('/health', async (req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: '1.0.0'
    }
  } as ApiResponse);
});

export default router;
