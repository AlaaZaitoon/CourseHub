const crypto = require('crypto');

function generateCertificateId() {
  return `CERT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

module.exports = {
  generateCertificateId,
};
