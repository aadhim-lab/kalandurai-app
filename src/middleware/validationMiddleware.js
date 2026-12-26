const Joi = require('joi');

const validateUser = (req, res, next) => {
  const schema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    first_name: Joi.string().required(),
    last_name: Joi.string().required()
  });

  const { error } = schema.validate(req.body);
  
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }
  
  next();
};

const validateMeeting = (req, res, next) => {
  const schema = Joi.object({
    title: Joi.string().required(),
    scheduled_start: Joi.date().required(),
    scheduled_end: Joi.date().required(),
    is_locked: Joi.boolean(),
    is_recorded: Joi.boolean()
  });

  const { error } = schema.validate(req.body);
  
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }
  
  next();
};

const validateJoinMeeting = (req, res, next) => {
  const schema = Joi.object({
    meeting_id: Joi.string().required(),
    passcode: Joi.string().required()
  });

  const { error } = schema.validate(req.body);
  
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }
  
  next();
};

const validateAdminUserUpdate = (req, res, next) => {
  const schema = Joi.object({
    role_id: Joi.number().required()
  });

  const { error } = schema.validate(req.body);
  
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }
  
  next();
};

const validateAuditLogQuery = (req, res, next) => {
  const schema = Joi.object({
    user_id: Joi.number(),
    action: Joi.string(),
    start_date: Joi.date(),
    end_date: Joi.date()
  });

  const { error } = schema.validate(req.query);
  
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }
  
  next();
};

module.exports = {
  validateUser,
  validateMeeting,
  validateJoinMeeting,
  validateAdminUserUpdate,
  validateAuditLogQuery
};
