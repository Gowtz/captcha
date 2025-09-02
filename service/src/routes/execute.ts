import { Router, Request, Response } from 'express';
import { validateExecuteRequest, executeRateLimit } from '../middleware';
import { SiteService } from '../services/siteService';
import { VerificationService } from '../services/verificationService';
import { ExecuteRequest, ApiResponse } from '../types';

const router = Router();

/**
 * OPTIONS /execute
 * Handle preflight CORS request
 */
router.options('/execute', (req: Request, res: Response) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, X-API-Key');
  res.status(204).end();
});

/**
 * POST /execute
 * Generate verification token based on user behavior
 */
router.post('/execute', 
  executeRateLimit,
  validateExecuteRequest,
  async (req: Request, res: Response) => {
    try {
      const siteKey = req.query.siteKey as string;
      const behaviorData: ExecuteRequest = req.body;

      // Verify site key exists and is active
      const site = await SiteService.getSiteBySiteKey(siteKey);
      if (!site) {
        return res.status(400).json({
          success: false,
          error: 'Invalid site key'
        } as ApiResponse);
      }

      // Verify domain matches
      const isDomainValid = await SiteService.verifyDomain(siteKey, behaviorData.domain);
      if (!isDomainValid) {
        return res.status(400).json({
          success: false,
          error: 'Domain mismatch'
        } as ApiResponse);
      }

      // Validate timestamp (should be recent)
      const now = Date.now();
      const timeDiff = Math.abs(now - behaviorData.timestamp);
      if (timeDiff > 5 * 60 * 1000) { // 5 minutes tolerance
        return res.status(400).json({
          success: false,
          error: 'Invalid timestamp'
        } as ApiResponse);
      }

      // Create verification and generate token
      const { token, evaluation_result } = await VerificationService.createVerification(
        siteKey,
        behaviorData
      );

      // Set CORS headers
      res.header('Access-Control-Allow-Origin', '*');
      res.header('Access-Control-Allow-Methods', 'POST, OPTIONS');
      res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, X-API-Key');

      res.json({
        success: true,
        data: {
          token,
          evaluation_result: {
            passed: evaluation_result.passed,
            action: evaluation_result.action,
            matched_rules: evaluation_result.matched_rules,
            failed_rules: evaluation_result.failed_rules
          }
        }
      } as ApiResponse);

    } catch (error) {
      console.error('Execute endpoint error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      } as ApiResponse);
    }
  }
);

export default router;
