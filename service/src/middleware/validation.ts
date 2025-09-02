import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';

const executeSchema = Joi.object({
  mouse_move_count: Joi.number().integer().min(0).required(),
  mouse_avg_speed: Joi.number().min(0).required(),
  scroll_distance: Joi.number().min(0).required(),
  scroll_events: Joi.number().integer().min(0).required(),
  keypress_count: Joi.number().integer().min(0).required(),
  keypress_interval_var: Joi.number().min(0).required(),
  interaction_duration_sec: Joi.number().min(0).required(),
  time_to_first_click: Joi.number().min(0).required(),
  screen_resolution: Joi.string().pattern(/^\d{3,4}x\d{3,4}$/).required(),
  navigator_platform: Joi.string().max(100).required(),
  action: Joi.string().max(50).required(),
  domain: Joi.string().max(255).required(),
  url: Joi.string().uri().max(2000).required(),
  timestamp: Joi.number().integer().positive().required()
});

const siteVerifySchema = Joi.object({
  token: Joi.string().required(),
  secret: Joi.string().required()
});

const siteKeySchema = Joi.object({
  siteKey: Joi.string().required()
});

export const validateExecuteRequest = (req: Request, res: Response, next: NextFunction) => {
  const { error } = executeSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      error: 'Invalid request data',
      details: error.details.map(detail => detail.message)
    });
  }

  // Validate query parameters
  const { error: queryError } = siteKeySchema.validate(req.query);
  if (queryError) {
    return res.status(400).json({
      success: false,
      error: 'Invalid site key',
      details: queryError.details.map(detail => detail.message)
    });
  }

  next();
};

export const validateSiteVerifyRequest = (req: Request, res: Response, next: NextFunction) => {
  const { error } = siteVerifySchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      error: 'Invalid request data',
      details: error.details.map(detail => detail.message)
    });
  }

  next();
};

export const validateCreateSiteRequest = (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    domain: Joi.string().domain().required(),
    project_name: Joi.string().min(1).max(100).required()
  });

  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      error: 'Invalid request data',
      details: error.details.map(detail => detail.message)
    });
  }

  next();
};
