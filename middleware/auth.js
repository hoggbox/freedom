function ensureAuth(req, res, next) {
  if (req.isAuthenticated()) return next();
  res.redirect('/auth/login');
}

function ensureModerator(req, res, next) {
  if (req.isAuthenticated() && (req.user.role === 'moderator' || req.user.email === 'imhoggbox@gmail.com')) return next();
  res.status(403).send('Moderator access required');
}

function ensureAdmin(req, res, next) {
  if (req.isAuthenticated() && req.user.email === 'imhoggbox@gmail.com') return next();
  res.status(403).send('Admin access only');
}

module.exports = { ensureAuth, ensureModerator, ensureAdmin };