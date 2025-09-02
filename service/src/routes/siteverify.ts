import { Router, Request, Response } from 'express';
import { validateSiteVerifyRequest, siteVerifyRateLimit } from '../middleware';
import { SiteService } from '../services/siteService';
import { VerificationService } from '../services/verificationService';
import { SiteVerifyRequest } from '../types';

const router = Router();

/**
 * POST /siteverify
 * Verify a token from user's server
 */
router.post('/siteverify',
  siteVerifyRateLimit,
  validateSiteVerifyRequest,
  async (req: Request, res: Response) => {
    try {
      const { token, secret }: SiteVerifyRequest = req.body;

      // Verify site secret
      const site = await SiteService.getSiteBySiteSecret(secret);
      if (!site) {
        return res.json({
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
          'error-codes': ['invalid-input-secret']
        });
      }

      // Verify the token
      const verificationResult = await VerificationService.verifyToken(token, secret);

      // Return response in reCAPTCHA-compatible format
      res.json(verificationResult);

    } catch (error) {
      console.error('Siteverify endpoint error:', error);
      res.json({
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
      });
    }
  }
);

export default router;
