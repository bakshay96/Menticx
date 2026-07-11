db.createUser({
  user: 'menticx_user',
  pwd: 'menticx_secret',
  roles: [{ role: 'readWrite', db: 'menticx' }],
});
