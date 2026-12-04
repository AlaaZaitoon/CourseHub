const { AppError } = require('../middleware/errorHandler');

function parsePositiveId(rawId, label = 'ID') {
  const parsed = Number(rawId);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new AppError(`Invalid ${label}.`, 400);
  }
  return parsed;
}

module.exports = {
  parsePositiveId,
};
